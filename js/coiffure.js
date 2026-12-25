// Her saç tutamı boyunca bir kesit taşınır. Yerel teğet ve uzunlamasına
// koordinatlar saten yansımayı, ince telleri ve koyu dipleri yönlendirir.
import * as T from 'three';
import { LIGHT } from './isik.js';
const { sin, cos, PI, abs, exp, max, min } = Math;
const V = (...p) => new T.Vector3(...p);
export const silk = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  vertexShader: `
    attribute float strand;
    varying vec3 n, base, eye;
    varying vec2 st;
    varying float seed;
    void main(){
      base=color; st=uv;seed=strand;
      vec4 p=modelViewMatrix*vec4(position,1.);
      eye=-p.xyz;
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader: `
    varying vec3 n,base,eye;
    varying vec2 st;
    varying float seed;
    ${LIGHT}
    void main(){
      vec3 N=normalize(n);
      if(dot(N,eye)<0.)N=-N;
      vec3 V=normalize(eye);
      // Mat saç: tutam boyunca kayan gölge, tepede yumuşak ve geniş bir açık kuşak.
      float wave=.07*sin(st.x*6.+seed*2.4);
      vec3 bent=normalize(N+vec3(wave*.8,wave,0.));
      // Dipte serin ve koyu, uca doğru ılık ve açık.
      vec3 dye=base*mix(vec3(.74,.68,.84),vec3(1.),smoothstep(.0,.42,st.y));
      dye*=mix(vec3(1.),vec3(1.12,1.05,1.),smoothstep(.55,1.,st.y));
      vec3 col=lit(dye,bent,V,vec3(.8,.72,.8),.2);
      float crown=exp(-pow((dot(bent,normalize(vec3(-.22,.62,.75)))-.93)/.07,2.));
      col+=(base*.16+vec3(.014,.012,.018))*crown;
      col+=(base*.3+vec3(.03,.026,.042))*rimOf(N,V);
      col*=.9+.1*smoothstep(.0,.1,min(st.x,1.-st.x));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.965,.985),.06);
    }`,
});

/** Başın arkasını doldurur, uzun saçı omuzların gerisine ve dışa akıtır. cy: baş merkezinin yüksekliği. */
export function flowing(p, cy) {
  const ease = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1] - cy,
      back = ease((0.25 - p[i + 2]) / 0.9),
      crown = ease((y + 0.75) / 0.9),
      fall = Math.max(0, -0.35 - y);
    p[i + 2] -= back * (0.12 * crown + 0.24 * (1 - Math.exp(-fall * 0.6)));
    p[i] *= 1 + 0.035 * crown * back + 0.16 * (1 - Math.exp(-fall * 0.55)) * (0.35 + 0.65 * back);
    if (y > 0.2) p[i + 1] += 0.05 * ease((y - 0.2) / 0.6);
  }
}
export function coiffure(L, r) {
  const f = L.fem,
    blond = f && r === 1,
    purple = !f && r === 2,
    loose = f && r < 2;
  const tone = new T.Color(blond ? '#fecb85' : purple ? '#614197' : f ? '#252038' : '#251f31');
  const end = new T.Color(blond ? '#ffdfaf' : purple ? '#ac83dc' : f ? (r === 2 ? '#514378' : '#423655') : '#392c3b');
  const root = new T.Color(blond ? '#6b4141' : purple ? '#36244c' : '#161322');
  const positions = [],
    normals = [],
    tangents = [],
    indices = [],
    uvs = [],
    colors = [],
    seeds = [];
  let count = 0,
    state = f ? 1237 : 8941;
  const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  function emit(p, n, t, u, v, color, seed) {
    positions.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    tangents.push(t.x, t.y, t.z);
    uvs.push(u, v);
    colors.push(color.r, color.g, color.b);
    seeds.push(seed);
  }
  function quad(n, m) {
    indices.push(n - m - 1, n - 1, n, n - m - 1, n, n - m);
  }
  // Saç çizgisi şakaklara ve enseye doğru iner.
  const cols = 72,
    rows = 22;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols - 0.5) * 2 * PI;
      const cut =
        T.MathUtils.lerp(0.814, -0.813, T.MathUtils.smoothstep(abs(a), 0.02, 2.48)) -
        0.061 * exp((-a * a) / 0.05) +
        0.006 * sin(67 * a);
      const b = T.MathUtils.lerp(PI / 2, cut, i / rows);
      const N = V(sin(a) * cos(b), sin(b), cos(a) * cos(b));
      const p = N.clone().multiply(V(0.925, 1.004, 1.056));
      p.z -= 0.053;
      emit(p, N, V(sin(b) * sin(a), -cos(b), sin(b) * cos(a)), j / cols, i / rows, root, 0);
      if (i && j) quad(positions.length / 3 - 1, cols + 1);
    }
  // Bir tutamın kesitini merkez eğrisi, kalınlık, ve dışa bakan yön belirler.
  function lock(path, { front, depth = 0.37, value = 1, tip = end, detail = 0 } = {}) {
    const id = ++count,
      samples = detail ? 26 : max(32, path.length * 6);
    const curve = new T.CatmullRomCurve3(path.map((p) => V(...p.slice(0, 3))));
    const widths = path.map((p) => p[3]);
    const frames = [];
    let last;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples,
        s = t * (path.length - 1),
        j = min(path.length - 2, Math.floor(s));
      const p = curve.getPoint(t),
        tangent = curve.getTangent(t);
      const aim = front ? V(...front) : V(p.x, max(0, p.y), p.z);
      let across = tangent.clone().cross(aim);
      if (across.lengthSq() < 1e-5) across = last?.clone() ?? V(1, 0, 0);
      across.normalize();
      if (last && last.dot(across) < 0) across.negate();
      last = across;
      const normal = across.clone().cross(tangent).normalize();
      const b = s - j,
        w = max(0.0007, T.MathUtils.lerp(widths[j], widths[j + 1], b));
      frames.push({ p, tangent, across, normal, w });
    }
    {
      const m = 12,
        seed = id + rnd(),
        scatter = 0.87 + 0.21 * rnd();
      const hue = tone.clone().multiplyScalar(value * scatter);
      for (let i = 0; i <= samples; i++) {
        const { p, tangent, across, normal, w } = frames[i],
          t = i / samples;
        const width = w,
          thick = w * depth,
          center = p.clone();
        const c = hue
          .clone()
          .lerp(root, 0.3 * (1 - T.MathUtils.smoothstep(t, 0, 0.321)))
          .lerp(tip, 0.73 * T.MathUtils.smoothstep(t, 0.56, 1));
        for (let j = 0; j <= m; j++) {
          const a = (2 * PI * j) / m;
          const v = center
            .clone()
            .addScaledVector(across, cos(a) * width)
            .addScaledVector(normal, sin(a) * thick);
          const N = normal
            .clone()
            .multiplyScalar(sin(a))
            .addScaledVector(across, (cos(a) * thick) / width)
            .normalize();
          emit(v, N, tangent, (1 - cos(a)) * 0.5, t, c, seed);
          if (i && j) quad(positions.length / 3 - 1, m + 1);
        }
      }
    }
  }
  const mirror = (k, path, opts) =>
    lock(
      path.map(([x, ...p]) => [x * k, ...p]),
      opts
    );
  // Sırt boyunca ana katlar, ardından ense ve ince dış teller.
  const N = loose ? 27 : 24;
  for (let i = 0; i <= N; i++) {
    const a = 1.135 + ((PI * 2 - 2.27) * i) / N,
      x = sin(a),
      z = cos(a);
    const amount = rnd(),
      k = x > 0 ? 1 : -1;
    const path = [
      [x * 0.073, 0.974, z * 0.101, 0.112],
      [x * 0.54, 0.868, z * 0.614 - 0.026, 0.18],
      [x * 0.865, 0.54 + amount * 0.057, z * 0.921 - 0.074, 0.185],
      [x * (0.969 + amount * 0.065), 0.148, z * 1.071 - 0.058, 0.192],
    ];
    if (loose) {
      const h = 3.75 + amount * 1.58,
        wave = blond ? 0.234 : 0.137;
      for (let t = 0; t <= 7; t++) {
        const u = t / 7,
          waveX = wave * sin(8 * u + i * 0.334 + 0.136 * amount) * u;
        path.push([
          x * (1.036 + 0.266 * u) + waveX,
          -0.212 - h * u,
          z * 0.998 - 0.192 - 0.37 * T.MathUtils.smoothstep(u, 0, 0.29) + waveX * 0.39,
          (0.199 + 0.067 * u) * (1 - u ** 6),
        ]);
      }
    } else if (f) {
      path.push(
        [x * 0.924, -0.235, z * 0.957 - 0.12, 0.153],
        [x * 0.696, -0.553, z * 0.736 - 0.17, 0.143],
        [x * 0.356, -0.584, z * 0.483 - 0.215, 0.012]
      );
    } else {
      const len = (r === 0 ? 1.078 : 0.769) - 0.42 * max(0, z) + 0.205 * (amount - 0.5);
      path.push(
        [x * (1.005 + amount * 0.09), -0.214, z * 0.999 - 0.123, 0.174],
        [x * 0.954, -len * 0.543, z * 0.875 - 0.16, 0.14],
        [x * 0.784, -len * 0.823, z * 0.761 - 0.239, 0.089],
        [x * (0.764 + amount * 0.11) + k * 0.041, -len, z * 0.604 - 0.262, 0.001]
      );
    }
    lock(path, { value: 0.74 + 0.28 * rnd(), detail: i % 3 ? 1 : 0 });
  }
  if (f) {
    for (const k of [-1, 1]) {
      const part = 0.042 * k;
      // İnce ayrım çizgisinden dışarı doğru açılan saç kökleri.
      for (let i = 0; i < 9; i++) {
        const u = i / 8,
          shift = 0.079 * cos(i * 2.1);
        mirror(
          k,
          [
            [part - 0.028, 0.713 + 0.315 * u, 0.743 - 0.741 * u, 0.079],
            [part + 0.249, 0.778 + 0.228 * u, 0.722 - 0.639 * u, 0.121],
            [0.542 + 0.12 * u, 0.637 + 0.158 * u, 0.717 - 0.611 * u, 0.175],
            [0.753 + 0.162 * u, 0.391 + 0.164 * u, 0.612 - 0.611 * u, 0.152],
            [0.824 + 0.143 * u, 0.081 + 0.063 * u, 0.474 - 0.631 * u, 0.136],
            [0.837 + 0.119 * u, -0.271, 0.331 - 0.731 * u, 0.112],
            [0.741 + 0.117 * u, -0.51 + shift, 0.212 - 0.774 * u, 0.063],
            loose ? [0.763, -0.879 + shift, 0.185 - 0.751 * u, 0.001] : [0.595, -0.615 + shift, -0.527 - 0.101 * u, 0.001],
          ],
          { depth: 0.41, value: 0.91 + 0.08 * (i % 3), detail: i % 3 }
        );
      }
      // Ayrı dalga boyları ve yüzün önüne düşen asimetrik ince bukleler.
      const n = loose ? 9 : 2;
      for (let i = 0; i < n; i++) {
        const u = i / n,
          delta = rnd() - 0.5;
        const length = loose ? 3.91 + 0.82 * delta + u * 0.35 : 1.529 + 0.48 * delta;
        const wave = blond ? 0.31 : loose ? 0.214 : 0.112;
        const phase = u * 3.3 + delta * 0.317 + 0.51 * k;
        const width = (loose ? 0.144 : 0.052) * (0.74 + 0.32 * rnd());
        const path = [
          [part, 0.669, 0.767, 0.049],
          [0.33 + part, 0.722 + 0.151 * u, 0.806 - 0.32 * u, 0.149],
          [0.615 + 0.163 * u, 0.518 + 0.129 * u, 0.786 - 0.359 * u, 0.127],
          [0.785 + 0.17 * u, 0.162, 0.694 - 0.358 * u, width],
        ];
        for (let j = 0; j <= 10; j++) {
          const t = j / 10,
            y = -0.192 - length * t,
            over = T.MathUtils.smoothstep(-y, 0.84, 1.772);
          const dx = wave * sin(phase + t * (blond ? 13.3 : 9.2));
          const x = 0.763 + 0.32 * u + 0.187 * over + dx * (0.561 + 0.773 * over) + u * 0.344 * over + 0.204 * t * t;
          const z = 0.659 - 0.236 * u + 0.434 * over + 0.132 * cos(phase + t * 9.9) + 0.118 * t;
          path.push([x, y, z, width * (1 - t ** 3)]);
        }
        mirror(k, path, { front: [k * 0.26, 0, 1], value: 1.1 - u * 0.214, depth: 0.382 });
      }
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        mirror(
          k,
          [
            [part, 0.632, 0.789, 0.021],
            [0.235 + part, 0.639, 0.852, 0.063],
            [0.468 + 0.174 * u, 0.465, 0.857, 0.059],
            [0.632 + 0.155 * u, 0.213, 0.791, 0.05],
            [0.658 + 0.155 * u, -0.085, 0.754, 0.029],
            [0.646 + 0.158 * u, -0.361 - 0.09 * u, 0.721, 0.021],
            [0.721 + 0.116 * u, -0.742 - 0.429 * u + 0.111 * k, 0.73, 0.001],
          ],
          { front: [k * 0.48, 0, 1], depth: 0.312, value: 1.18, detail: i % 2 }
        );
      }
    }
    // Alında ayrım çizgisi ve elmacık kemiği önündeki serbest teller.
    for (const k of [-1, 1]) {
      const p = 0.037 * k;
      for (let i = 0; i < 4; i++) {
        const u = i / 3;
        mirror(
          k,
          [
            [p, 0.692, 0.77, 0.012],
            [p + 0.124, 0.682, 0.879, 0.021],
            [p + 0.28, 0.562 + 0.088 * u, 0.888, 0.022],
            [p + 0.427 + 0.097 * u, 0.395 + 0.091 * u, 0.839, 0.014],
            [p + 0.553 + 0.119 * u, 0.23 + 0.096 * u, 0.741, 0.006],
            [p + 0.614 + 0.142 * u, 0.108 + 0.177 * u, 0.713, 0.001],
          ],
          { front: [k * 0.3, 0.2, 1], depth: 0.32, detail: 1 }
        );
      }
      for (let i = 0; i < 3; i++) {
        const u = i / 3,
          a = k < 0 ? 0.054 : 0.009;
        mirror(
          k,
          [
            [p, 0.664, 0.764, 0.018],
            [p + 0.246, 0.678, 0.891, 0.034],
            [0.509 + 0.127 * u, 0.433 + 0.109 * u, 0.914, 0.047],
            [0.667 + 0.092 * u - a, 0.087, 0.821, 0.034],
            [0.689 + 0.131 * u - a, -0.261, 0.816, 0.024],
            [0.629 + 0.174 * u - a, -0.537 - 0.173 * u, 0.832, 0.011],
            [0.656 + 0.218 * u - a, -0.828 - 0.349 * u, 0.901, 0.008],
            [0.754 + 0.257 * u, -1.186 - 0.617 * u, 0.858, 0.001],
          ],
          { front: [k * 0.21, 0, 1], depth: 0.46, value: 1.21, detail: i }
        );
      }
    }
    for (const k of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const u = j / 4,
          part = 0.038 * k;
        mirror(
          k,
          [
            [part, 0.746, 0.704, 0.035],
            [part + 0.158, 0.8, 0.822, 0.086],
            [0.453, 0.679, 0.855, 0.115],
            [0.656 + 0.1 * u, 0.509, 0.762, 0.087],
            [0.744 + 0.103 * u, 0.279, 0.728, 0.062],
            [0.787 + 0.083 * u, 0.083, 0.698, 0.044],
            [0.741 + 0.166 * u, -0.327, 0.673, 0.012],
            [0.699 + 0.144 * u, -0.697, 0.742, 0.001],
          ],
          { front: [0.31 * k, 0, 1], value: 1.15, detail: j % 2 }
        );
      }
    }
    if (!loose) {
      for (let i = 0; i < 18; i++) {
        const a = (2 * PI * i) / 18,
          path = [];
        for (let j = 0; j <= 10; j++) {
          const u = j / 10,
            b = a + u * 3.5;
          if (r === 3) {
            const v = PI * (u - 0.43);
            path.push([cos(b) * cos(v) * 0.483, 0.838 + 0.481 * sin(v), -0.599 + sin(b) * cos(v) * 0.45, 0.14 * (1 - u ** 7)]);
          } else {
            path.push([
              cos(b) * (0.14 + u * 0.41) + 0.57 * sin(u * 4.6) + 0.537 * u,
              0.793 + 0.541 * sin(u * PI * 1.4) - u * u * 4.581,
              -0.633 - 0.776 * sin(u * 2.11) + 0.292 * sin(b),
              0.149 * (1 - u ** 6),
            ]);
          }
        }
        lock(path, { detail: i % 3 });
      }
    }
  } else {
    // Asimetrik ayrım, üstte hacim ve yanlarda geriye dönen katlar.
    for (const k of [-1, 1]) {
      const part = (r === 3 ? 0.263 : r === 2 ? 0.219 : r === 0 ? 0.128 : -0.124) * k;
      for (let i = 0; i < 12; i++) {
        const u = i / 11,
          q = rnd(),
          wave = (r === 0 ? 0.094 : 0.074) * sin(i * 0.894);
        const l = (r === 0 ? 0.782 : r === 3 ? 0.472 : 0.639) - q * 0.232;
        mirror(
          k,
          [
            [part, 0.994, 0.108 - 0.24 * u, 0.102],
            [0.354, 0.96 + 0.096 * q, 0.187 - 0.412 * u, 0.214],
            [0.762, 0.707 + 0.091 * q, 0.422 - 0.801 * u, 0.218],
            [0.939 + 0.127 * q, 0.384, 0.426 - 0.946 * u, 0.215],
            [1.004 + 0.034 * q, -0.045, 0.294 - 0.964 * u, 0.164],
            [0.911 + wave, -l * 0.51, 0.212 - 0.862 * u, 0.133],
            [0.832, -l * 0.84, 0.07 - 0.828 * u, 0.07],
            [0.892 + wave, -l, -0.054 - 0.867 * u, 0.002],
          ],
          { value: 0.85 + q * 0.292, depth: 0.446, detail: i % 3 }
        );
      }
      if (r === 3) {
        // Ödül gecesinde sağ tarafı şakağa tarayıp solda tek bir virgül bırak.
        for (let j = 0; j < 13; j++) {
          const t = j / 12,
            q = rnd(),
            root = part - 0.07 * t;
          const wave = k < 0 ? 0.134 : 0.373;
          const drop = k < 0 ? 0.208 : 0.004;
          mirror(
            k,
            [
              [root, 0.927, 0.258 - 0.15 * t, 0.082],
              [root + 0.16, 0.987 + 0.057 * q, 0.648 - 0.169 * t, 0.146],
              [0.324 + 0.431 * t, 0.866 + 0.149 * q, 0.898 - 0.262 * t, 0.174],
              [0.476 + 0.419 * t, 0.619 + 0.236 * t, 0.96 - 0.405 * t, 0.146],
              [0.414 + 0.438 * t + wave, 0.353 + 0.245 * t, 0.858 - 0.396 * t, 0.128],
              [0.416 + 0.435 * t + wave, 0.234 + 0.106 * t - drop, 0.821 - 0.513 * t, 0.078],
              [0.295 + 0.529 * t + wave + 0.05 * sin(j), 0.192 - 0.291 * t - drop + 0.049 * sin(j * 2.3), 0.898 - 0.667 * t, 0.002],
            ],
            { front: [k * 0.49, 0.12, 1], value: 0.9 + 0.286 * q, depth: 0.52, detail: j % 3 }
          );
        }
        for (let j = 0; j < 4; j++) {
          const u = j / 4,
            root = part;
          mirror(
            k,
            [
              [root, 0.854, 0.626, 0.026],
              [root + 0.088, 0.849, 0.907, 0.056],
              [0.31 + 0.214 * u, 0.679, 1.066, 0.041],
              [0.442 + 0.216 * u, 0.505, 1.085, 0.039],
              [0.473 + 0.19 * u, 0.339, 1.05, 0.022],
              [0.421 + 0.196 * u, 0.233 - 0.083 * u, 1.005, 0.012],
              [0.326 + 0.216 * u, 0.174 - 0.146 * u, 0.963, 0.001],
            ],
            { front: [k * 0.1, 0.061, 1], depth: 0.39, value: 1.24, detail: j % 2 }
          );
        }
        if (k < 0)
          for (let j = 0; j < 8; j++) {
            const t = j / 7;
            lock(
              [
                [0.263, 0.788, 0.699, 0.047],
                [0.061, 0.922, 0.866, 0.134],
                [-0.211 - 0.142 * t, 0.764 + 0.101 * t, 1.032, 0.172],
                [-0.323 - 0.144 * t, 0.501 + 0.067 * t, 1.096, 0.149],
                [-0.312 - 0.116 * t, 0.279 + 0.041 * t, 1.111, 0.088],
                [-0.202 - 0.108 * t, 0.136 + 0.046 * t, 1.072, 0.053],
                [-0.128 - 0.046 * t, 0.083 + 0.065 * t + 0.038 * sin(j * 1.823), 1.008, 0.001],
              ],
              { front: [-0.34, 0.02, 1], depth: 0.441, detail: j % 3 }
            );
          }
      } else {
        for (let i = 0; i < 11; i++) {
          const u = i / 10,
            q = rnd(),
            big = k === (r === 2 ? -1 : 1);
          const start = part * (1 - 0.54 * u);
          const tip = 0.194 + 0.71 * u + 0.109 * sin(i * 1.92);
          const y = (big ? 0.291 : 0.232) - 0.681 * u * u - 0.154 * q + (r === 0 ? -0.066 : 0) + 0.052 * cos(i * 3.05);
          const bend = (big ? 0.063 : 0.087) * (1 - u);
          const w = (0.114 + 0.073 * q) * (big ? 1 : 0.884);
          mirror(
            k,
            [
              [start, 0.916 + 0.051 * u, 0.326 - 0.19 * u, 0.046],
              [start + 0.079 + 0.232 * u, 0.967 + 0.107 * q, 0.601 - 0.26 * u, w * 0.73],
              [start + 0.268 + 0.305 * u, 0.836 + 0.124 * q, 0.823 - 0.275 * u, w],
              [start + 0.313 + 0.507 * u, 0.596 + 0.083 * q, 0.974 - 0.461 * u, w * 0.96],
              [start + 0.291 + 0.626 * u, 0.282 + 0.117 * q, 0.981 - 0.498 * u, w * 0.781],
              [start + 0.216 + 0.695 * u, 0.135 + y * 0.756, 0.964 - 0.442 * u, w * 0.398],
              [start * 0.753 + tip - bend, y, 0.914 - 0.488 * u, 0.001],
            ],
            { front: [k * (0.146 + u * 0.593), 0.1, 1], value: 0.798 + 0.582 * q, depth: 0.491, detail: i % 3 }
          );
        }
        // Kaynak çizgisini kapatan küçük, farklı yönlerde açılan perçemler.
        for (let j = 0; j < 7; j++) {
          const q = j / 6;
          const spread = (k < 0 ? 0.316 : 0.186) + 0.126 * q;
          const y = (k < 0 ? 0.031 : 0.097) + 0.103 * q + 0.047 * sin(11 * q);
          mirror(
            k,
            [
              [part, 0.765, 0.703, 0.026],
              [part + spread * 0.556, 0.893, 0.833, 0.084],
              [part + spread, 0.656 + 0.046 * q, 0.983, 0.105],
              [part + spread + 0.034, 0.439, 1.036, 0.086],
              [part + spread - 0.061, 0.301 + 0.068 * q, 1.079, 0.061],
              [part + spread - 0.117, y + 0.106, 1.086, 0.023],
              [part + spread - 0.083 + 0.058 * cos(6 * q), y, 1.046, 0.001],
            ],
            { front: [k * 0.22, 0, 1], depth: 0.372, value: 0.93 + 0.4 * q, detail: j % 2 }
          );
        }
        for (let j = 0; j < 3; j++) {
          const q = j / 3,
            x = 0.217 + q * 0.396;
          mirror(
            k,
            [
              [part, 0.773, 0.771, 0.016],
              [part + x * 0.611, 0.74, 0.974, 0.039],
              [part + x, 0.493, 1.064 - 0.206 * q, 0.038],
              [part + x - 0.082, 0.266, 1.116 - 0.117 * q, 0.025],
              [part + x - 0.148, 0.144 - 0.079 * q, 1.082 - 0.106 * q, 0.011],
              [part + x - 0.093, 0.061 - 0.046 * q + 0.054 * sin(2 * j + k), 1.054 - 0.122 * q, 0.001],
            ],
            { front: [k * 0.142, 0, 1], depth: 0.5, value: 1.24, detail: 1 }
          );
        }
        // Ayrımdan alna doğru düşen S biçimli perçem.
        if (k < 0)
          for (let j = 0; j < 6; j++) {
            const u = j / 5,
              lift = r === 2 ? 0.081 : 0,
              x = -part;
            lock(
              [
                [x + 0.021, 0.837, 0.679, 0.052],
                [x - 0.052, 0.844, 0.923, 0.117],
                [x - 0.11 - 0.132 * u, 0.683, 1.087, 0.133],
                [x - 0.118 - 0.166 * u, 0.444 + 0.066 * u, 1.153, 0.105],
                [x - 0.069 - 0.169 * u, 0.271 + lift * 0.46, 1.169, 0.069],
                [x - 0.014 - 0.143 * u, 0.153 + lift + 0.073 * u, 1.134, 0.029],
                [x - 0.062 - 0.117 * u, 0.012 + lift + 0.116 * u + 0.034 * sin(j * 2.4), 1.099, 0.001],
              ],
              { front: [-0.2, 0.09, 1], depth: 0.44, value: 1.09 + 0.17 * u, detail: j % 3 }
            );
          }
      }
      // Gevşek şakak telleri.
      for (let i = 0; i < 7; i++) {
        const u = i / 7;
        mirror(
          k,
          [
            [0.456, 0.937, 0.481, 0.042],
            [0.719, 0.622, 0.715, 0.08],
            [0.89, 0.332, 0.624, 0.073],
            [0.809 + 0.084 * u, 0.032, 0.569, 0.071],
            [0.773 + 0.089 * u, -0.255, 0.435, 0.045],
            [0.805 + 0.14 * u, -0.468 + 0.227 * sin(i * 1.406), 0.318, 0.001],
          ],
          { front: [k * 0.49, 0, 1], detail: i % 2 }
        );
      }
    }
  }
  flowing(positions, 0);
  const g = new T.BufferGeometry();
  for (const [attr, arr, size] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['fibre', tangents, 3],
    ['strand', seeds, 1],
    ['uv', uvs, 2],
    ['color', colors, 3],
  ])
    g.setAttribute(attr, new T.Float32BufferAttribute(arr, size));
  g.setIndex(indices);
  const hair = new T.Mesh(g, silk);
  hair.name = L.style;
  hair.castShadow = true;
  return hair;
}
