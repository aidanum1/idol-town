// Shoujo portreleri. Saç ve aksesuarlar yüz ile aynı yerel uzayda.
import * as THREE from 'three';
import { P, mesh, toon } from './models.js';
import { silk, flowing } from './coiffure.js';
import { castOnto, shade } from './isik.js';
import { textile, finishPieces, fabric, inked } from './textiles.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const SKINS = {
  fair: ['#ffe0cd', '#f7b9a0'],
  warm: ['#fbd3b5', '#eda585'],
  tan: ['#dda578', '#bd7c55'],
  deep: ['#a86f4b', '#83503a'],
};
const GOLD = '#f5bf3c',
  C = V(0, 2.2, 0);

// Sabit stüdyo ışığı. Saç ve kumaşta iki gölge bandı ve ince kenar ışığı.
export const cel = toon.clone();
cel.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float key = dot(normal,normalize(vec3(-0.68,0.73,0.65)));
    float edge = 1.0-smoothstep(0.0,0.48,abs(normal.z));
    vec3 shade = mix(vec3(.48,.43,.60),vec3(.79,.74,.83),smoothstep(-.62,.21,key));
    shade = mix(shade, vec3(1.055,1.015,1.02), smoothstep(-.08,.76,key));
    outgoingLight = diffuseColor.rgb*shade + vec3(.105,.078,.123)*edge
      + vec3(.039,.029,.043)*pow(max(key,0.),12.);
    #include <opaque_fragment>
  `
  );
};

// Çene, elmacık kemiği, burun köprüsü ve profil.
function head(d, k = 1) {
  const y = d.y,
    low = Math.max(0, -y);
  const x = d.x * 0.925 * (1 - 0.37 * low ** 1.6);

  const z = 0.44 * low ** 3 + (d.z < 0 ? d.z * 0.91 : 0.835 * d.z ** 0.78);
  return V(x * k, y * k * (y < 0 ? 1 : 0.91), z * k).add(C);
}
const dir = (az, el) => V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
// Kesitler başın tepesinden çeneye [y, en, ön, arka]. Ön yüz ve ense
// aynı yarıçaplı değil. Çene ve ağız öne doğru ayrı ayrı şekillenir.
const skull = [
  [0.92, 0.001, 0.01, -0.01],
  [0.86, 0.376, 0.35, -0.413],
  [0.7, 0.624, 0.611, -0.687],
  [0.5, 0.772, 0.758, -0.865],
  [0.3, 0.848, 0.82, -0.943],
  [0.12, 0.873, 0.847, -0.96],
  [0, 0.867, 0.85, -0.946],
  [-0.15, 0.854, 0.813, -0.906],
  [-0.28, 0.834, 0.804, -0.835],
  [-0.4, 0.789, 0.796, -0.718],
  [-0.52, 0.726, 0.771, -0.525],
  [-0.65, 0.641, 0.747, -0.28],
  [-0.77, 0.508, 0.694, 0.004],
  [-0.889, 0.329, 0.653, 0.239],
  [-0.973, 0.154, 0.591, 0.385],
  [-1, 0.001, 0.49, 0.487],
];
const bell = (x, w) => Math.exp(-((x / w) ** 2));
/* ---------- makyaj ---------- */
const LENS = {
  brown: ['#3a2018', '#a8653a'],
  hazel: ['#4a3216', '#c99a4b'],
  gray: ['#2b2f3e', '#94a3bd'],
  blue: ['#1f3560', '#74b4ee'],
  green: ['#1f4031', '#7cc490'],
  violet: ['#3a2560', '#b08ae6'],
};
const SHADE = { pink: '#f0769b', peach: '#f59a72', gold: '#dba23c', brown: '#a0644a', silver: '#9fb0dd', violet: '#a47be0' };
const LIP = { red: '#cf2f45', rose: '#d95a78', coral: '#ee6d5e', nude: '#c9786a' };
// Aynı kesitleri yüz, kaş ve makyaj için örnekle.
const outline = new THREE.CatmullRomCurve3(
  skull.map(([y, w, f]) => V(w, y, f)),
  false,
  'catmullrom'
);
const back = new THREE.CatmullRomCurve3(
  skull.map(([y, , , z]) => V(0, y, z)),
  false,
  'catmullrom'
);
const slices = Array.from({ length: 601 }, (_, i) => {
  const { x: w, y, z: f } = outline.getPoint(i / 600);
  return { w, y, f, c: (f + back.getPoint(i / 600).z) * 0.5 };
});
export function slice(y) {
  let l = 0,
    h = slices.length - 1;
  while (h - l > 1) {
    const m = (l + h) >> 1;
    if (slices[m].y > y) l = m;
    else h = m;
  }
  const a = slices[l],
    b = slices[h],
    t = (y - a.y) / (b.y - a.y);
  return { w: a.w + (b.w - a.w) * t, f: a.f + (b.f - a.f) * t, c: a.c + (b.c - a.c) * t };
}

// Parametrik yüzey. Koordinatlar baş merkezine göre, renkler doğrusal RGB.
function patch(nx, ny, fn, indexed = false) {
  const xyz = [],
    rgb = [],
    idx = [];
  const color = new THREE.Color();
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, y, z, c] = fn(i / nx, j / ny);
      xyz.push(x, C.y + y, z);
      color.set(c);
      rgb.push(color.r, color.g, color.b);
      if (i && j) {
        const a = j * (nx + 1) + i,
          b = a - nx - 1;
        idx.push(b - 1, b, a, a, j * (nx + 1) + i - 1, b - 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return indexed ? g : g.toNonIndexed();
}
const complexion = toon.clone();
complexion.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float key=dot(normal,normalize(vec3(-.57,.71,.73)));
    float side=smoothstep(-.86,.64,key);
    float bounce=1.-smoothstep(0.,.58,abs(normal.z));
    vec3 shade=mix(vec3(.68,.48,.55),vec3(1.07,1.025,1.04),side);
    float spec=pow(max(0.,dot(normal,normalize(vec3(-.25,.38,1.)))),35.);
    outgoingLight=diffuseColor.rgb*shade + vec3(.085,.055,.062)*spec
      +vec3(.08,.055,.065)*bounce;
    #include <opaque_fragment>
  `
  );
};
const enamel = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
function sculpt(L, r, low) {
  const F = L.face,
    fem = L.fem,
    [skin, sh] = SKINS[L.skin];
  const skinColor = new THREE.Color(skin),
    blush = new THREE.Color(F.blush);
  const shade = new THREE.Color(L.shadow ? SHADE[L.shadow] : sh),
    warm = new THREE.Color('#b44b56');
  const features = [],
    eyes = [],
    faceInk = '#281623';
  const center = F.gap,
    ey = -0.134 + F.y;
  const height = 1.015 * { cat: 0.101, sharp: 0.092, sleepy: 0.082, round: 0.117, soft: 0.1 }[L.eye] * F.s * (fem ? 1 : 0.815);
  const lift = { cat: 0.041, sharp: 0.046, sleepy: 0.001, round: 0.013, soft: -0.008 }[L.eye];
  const width = fem ? 0.203 : 0.207,
    radius = 0.304;
  // Göz küresi, yüzün eğimini izleyen yerel eksende.
  const globeZ = (u, v) => 0.535 - 0.335 * u + Math.sqrt(Math.max(0, radius ** 2 - u ** 2 - v ** 2));
  const lid = (t, upper) =>
    ey +
    lift * t * 0.72 +
    0.012 * t +
    (upper ? height : -0.71 * height) * Math.max(0, 1 - t * t) ** (upper ? 0.76 : 0.85) +
    0.012 * (t * t - 1);
  const jaw = (y) => 1 + ((fem ? -0.072 : 0.03) + F.m * 2) * bell(y + 0.69, 0.22);
  const smile = [0.045, 0.025, 0.006, 0.034][L.mouth],
    my = -0.628 + F.m;
  const mouthY = (t) => my + smile * t * t - 0.003 * bell(t, 0.23);
  function depth(x, y, q = slice(y)) {
    const ax = Math.abs(x),
      dx = ax - center;
    const cos = Math.sqrt(Math.max(0, 1 - (x / (q.w * jaw(y))) ** 2));
    const orbit =
      0.034 * bell(dx, 0.23) * bell(y - 0.022, 0.067) -
      0.039 * bell(dx, 0.172) * bell(y - ey, 0.109) +
      0.038 * bell(dx - 0.104, 0.206) * bell(y + 0.299, 0.142);
    const nose =
      (fem ? 0.086 : 0.113) * bell(x, 0.078) * bell(y + 0.277, 0.229) +
      0.082 * bell(x, 0.092) * bell(y + 0.408, 0.062) +
      0.043 * bell(ax - 0.092, 0.049) * bell(y + 0.437, 0.045) -
      0.019 * bell(ax - 0.061, 0.043) * bell(y + 0.471, 0.017);
    let z =
      q.c +
      (q.f - q.c) * cos ** 0.736 +
      cos * (orbit + nose + 0.019 * bell(x, 0.196) * bell(y - my, 0.09) + 0.031 * bell(x, 0.144) * bell(y + 0.825, 0.063));
    if (Math.abs(dx) < 0.29 && Math.abs(y - ey) < 0.276) {
      const t = THREE.MathUtils.clamp(dx / width, -1, 1);
      const edge = Math.max(y - lid(t, true), lid(t, false) - y, Math.abs(dx) - width);
      const surface = globeZ(dx, y - ey);
      const inside = THREE.MathUtils.smoothstep(edge, -0.027, 0.014);
      z = THREE.MathUtils.lerp(surface - 0.039, Math.max(z, surface + 0.009), inside) + 0.002 * bell(edge - 0.024, 0.022);
    }
    return z;
  }
  const shell = patch(
    low ? 52 : 192,
    low ? 44 : 142,
    (u, v) => {
      const y = -1 + v * 1.92,
        q = slice(y),
        a = (u - 0.5) * 2 * Math.PI,
        cs = Math.cos(a);
      const x = q.w * jaw(y) * Math.sin(a),
        dx = Math.abs(x) - center;
      const z = cs < 0 ? q.c + cs * (q.f - q.c) : depth(x, y, q);
      const color = skinColor.clone();
      if (cs > 0) {
        color.lerp(warm, 0.125 * bell(y - 0.53, 0.26) + 0.123 * (1 - cs));
        color.lerp(blush, (fem ? 0.34 : 0.19) * bell(dx - 0.114, 0.236) * bell(y + 0.314, 0.126));
        color.lerp(warm, 0.225 * bell(x, 0.122) * bell(y + 0.449, 0.062) + 0.23 * bell(x, 0.167) * bell(y - my + 0.061, 0.048));
        color.lerp(shade, (L.shadow ? 0.52 : 0.26) * bell(dx, 0.206) * bell(y - ey - 0.095, 0.089));
        color.lerp(warm, 0.066 * bell(dx, 0.17) * bell(y - ey + 0.085, 0.038));
      }
      return [x, y, z, color];
    },
    true
  );
  const headMesh = new THREE.Mesh(shell, toon);
  headMesh.castShadow = true;
  // Göz akının arka kısmı da kapalıdır, üst ve alt kapağı cilt örter.
  for (const k of [-1, 1]) {
    const [dark, light] = LENS[L.lens].map((c) => new THREE.Color(c));
    const white = new THREE.Color('#fffbfe'),
      lilac = new THREE.Color('#97869e');
    const ball = new THREE.SphereGeometry(radius, low ? 20 : 56, low ? 14 : 42);
    const p = ball.attributes.position,
      rgb = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i);
      p.setXYZ(i, k * center + u, C.y + ey + v, 0.535 + p.getZ(i) - 0.335 * k * u);
      const c = white.clone().lerp(lilac, THREE.MathUtils.smoothstep(v, -0.01, height) * 0.85);
      rgb.push(c.r, c.g, c.b);
    }
    ball.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    ball.deleteAttribute('uv');
    eyes.push(ball.toNonIndexed());
    const R = (fem ? 0.117 : 0.102) * F.s;
    const disk = (rad, z, color) =>
      patch(low ? 24 : 48, low ? 4 : 14, (t, v) => {
        const an = t * 2 * Math.PI,
          x = Math.cos(an) * v * rad - 0.014,
          y = -Math.sin(an) * v * rad;
        return [k * (center + x), ey + y, globeZ(x, y) + z, color(v, an)];
      });
    eyes.push(
      disk(R, 0.003, (d, a) => {
        const c = dark.clone().lerp(light, Math.max(0, Math.sin(a) * 0.939 + 0.18));
        c.lerp(new THREE.Color('#fff4dd'), 0.38 * bell(d - 0.693, 0.098) * Math.max(0, Math.sin(a)));
        return c.multiplyScalar((1 - 0.82 * THREE.MathUtils.smoothstep(d, 0.77, 0.98)) * (1 + 0.16 * Math.sin(a * 19)));
      }),
      disk(R * 0.394, 0.005, () => '#180f22')
    );
    for (const [sx, sy, size] of [
      [-0.043, 0.028, 0.026],
      [0.045, -0.048, 0.013],
      [0.024, 0.049, 0.007],
      [-0.031, -0.056, 0.007],
    ]) {
      const x = -0.014 + k * sx;
      eyes.push(P(new THREE.SphereGeometry(size, 10, 7), '#ffffff', [k * (center + x), C.y + ey + sy, globeZ(x, sy) + 0.007]));
    }
    for (const upper of [false, true]) {
      // Her iki kapağın da kalınlığı ve göz küresini saran bir kenarı var.
      features.push(
        patch(low ? 18 : 48, 6, (u, v) => {
          const t = 2 * u - 1,
            x = center + width * t,
            e = lid(t, upper);
          const y = e + (upper ? 1 : -1) * (0.046 * v - 0.007) * (1 - 0.78 * t * t);
          const z = THREE.MathUtils.lerp(globeZ(x - center, e - ey) + 0.005, depth(x, y), v) + 0.009 * Math.sin(v * Math.PI);
          return [k * x, y, z, upper ? mix(sh, skin, v) : mix(sh, skin, 0.4 + v * 0.6)];
        })
      );
      eyes.push(
        patch(low ? 20 : 48, 4, (u, v) => {
          const t = 2 * u - 1,
            taper = Math.max(0, 1 - t * t) ** 0.55;
          const h = upper ? (fem ? 0.029 : 0.021) * taper * (1 + 0.52 * t) : 0.009 * taper * (1 + t) * 0.53;
          const x = center + width * t,
            e = lid(t, upper),
            y = e + (upper ? 1 : -1) * (v - 0.44) * h;
          return [k * x, y, globeZ(x - center, e - ey) + 0.018 + 0.009 * Math.sin(v * Math.PI), upper ? faceInk : '#9f5b59'];
        })
      );
    }
    const brow = mix(L.hair, '#3c1e26', 0.769);
    features.push(
      patch(30, 5, (u, v) => {
        const t = 2 * u - 1,
          x = center + t * 0.224;
        const y =
          ey +
          height +
          0.061 +
          0.046 * Math.sin(2.95 * u) -
          0.019 * u +
          (F.brow - 1.5) * t * 0.011 +
          (fem ? 0.032 : 0.041) * F.bw * (v - 0.5) * (1 - u ** 3) * (0.5 + 0.5 * Math.sin(u * 3.2));
        return [k * x, y, depth(x, y) + 0.006 + 0.007 * Math.sin(v * Math.PI), brow];
      })
    );
    if (!low) {
      // Konik kirpikler.
      for (let i = 0; i < (fem ? 7 : 3); i++) {
        const t = 0.42 + i * (fem ? 0.086 : 0.242),
          x = center + t * width,
          y = lid(t, true);
        const z = globeZ(t * width, y - ey) + 0.016;
        eyes.push(
          patch(9, 4, (u, v) => {
            const len = (fem ? 0.052 : 0.035) * (0.5 + t),
              dx = len * u;
            return [
              k * (x + dx),
              y + 0.014 + dx * (u * 0.76 - 0.14) + (v - 0.5) * 0.019 * (1 - u),
              z + dx * (0.63 - u * 0.54) + 0.006 * Math.sin(v * Math.PI),
              faceInk,
            ];
          })
        );
      }
      if (F.lid)
        features.push(
          patch(28, 2, (u, v) => {
            const t = 2 * u - 1,
              x = center + 0.178 * t,
              y = lid(t * 0.89, true) + 0.048 + 0.008 * v * (1 - t * t);
            return [k * x, y, depth(x, y) + 0.005, mix(sh, '#71303d', 0.39)];
          })
        );
      if (fem && (L.gem || L.stars || r === 2))
        for (let i = 0; i < 3; i++) {
          const x = center + 0.121 + i * 0.036,
            y = ey - 0.136 + i * 0.021;
          eyes.push(
            P(new THREE.OctahedronGeometry(0.016 - i * 0.002), i === 1 ? '#fff' : '#fff0b9', [k * x, C.y + y, depth(x, y) + 0.013])
          );
        }
      if (L.freckle)
        for (let i = 0; i < 18; i++) {
          const x = 0.144 + 0.38 * ((i * 0.618 + k * 0.12 + 1) % 1),
            y = -0.294 - 0.074 * Math.sin(2 * i + k);
          eyes.push(P(new THREE.SphereGeometry(0.005 + (i % 3) * 0.0016, 6, 5), '#aa6a50', [k * x, C.y + y, depth(x, y)]));
        }
    }
    features.push(
      patch(12, 4, (u, v) => {
        const x = 0.037 + 0.057 * u,
          y = -0.47 + 0.011 * Math.sin(u * 3.14) * v + 0.012 * u;
        return [k * x, y, depth(x, y) + 0.003, mix(sh, '#713036', 0.57)];
      })
    );
  }
  if (L.mole) {
    const x = L.seed % 2 ? 0.226 : -0.254,
      y = L.seed % 3 ? -0.424 : -0.347;
    eyes.push(P(new THREE.SphereGeometry(0.011, 8, 6), '#603b40', [x, C.y + y, depth(x, y)]));
  }
  // Üst dudak yayı, alt dudak ve aralarındaki ağız çizgisi.
  const lip = mix(LIP[L.lip], skin, fem ? 0.239 : 0.48);
  for (const upper of [true, false])
    features.push(
      patch(48, 10, (u, v) => {
        const t = 2 * u - 1,
          x = t * 0.196,
          f = Math.max(0, 1 - t * t);
        const size = upper ? 0.048 - 0.019 * bell(t, 0.235) : -0.064;
        const y = mouthY(t) + v * size * f * (fem ? 0.913 : 0.71);
        const z = depth(x, y) + f * (0.008 + 0.04 * Math.sin((0.8 * v + 0.2) * Math.PI));
        return [x, y, z, mix(lip, upper ? '#842337' : skin, upper ? 0.28 : 0.28 * v)];
      })
    );
  eyes.push(
    patch(36, 3, (u, v) => {
      const t = 2 * u - 1,
        x = t * 0.199,
        y = mouthY(t) + 0.014 * (v - 0.5) * (1 - t * t);
      return [x, y, depth(x, y) + 0.006 + 0.034 * (1 - t * t), '#762135'];
    })
  );
  const face = new THREE.Group();
  face.add(headMesh, mesh(features, toon), mesh(eyes, enamel, false));
  return face;
}
/* ---------- geometri araçları ---------- */
const paint = (g, fn) => {
  const p = g.attributes.position,
    a = new Float32Array(p.count * 3),
    c = new THREE.Color(),
    v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    fn(c, v.fromBufferAttribute(p, i), i);
    a.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
};
let Q = 1; // ayrıntı düzeyi
// Ayrıntılı tutam: gövde, üstünde ayrı düşen iki kat ve ince teller. Saten gölgelendirici
// için her noktada lif yönü, tutam boyunca konum ve tutam kimliği taşınır.
let serial = 0;
function silkLock(pts, w, th, col, tip, o) {
  const id = ++serial,
    n = Math.round(o.seg ?? 16),
    cu = new THREE.CatmullRomCurve3(pts),
    frames = [];
  const wob = (k) => {
    const x = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      p = cu.getPoint(t),
      T = cu.getTangent(t),
      N = p.clone().sub(o.c ?? C);
    if (o.c === undefined && p.y < 2.31) N.y *= THREE.MathUtils.smoothstep(p.y, 1.81, 2.31);
    N.addScaledVector(T, -N.dot(T)).normalize();
    frames.push({ p, T, N, B: V(0, 0, 0).crossVectors(T, N).normalize() });
  }
  const hold = o.hold ?? 0.55;
  const taper = (t) =>
    o.even ? 1 : t < 0.3 ? 0.5 + 0.5 * Math.sin((t / 0.3) * 1.5708) : t < hold ? 1 : Math.max(0.012, 1 - ((t - hold) / (1 - hold)) ** 1.58);
  const base = new THREE.Color(col),
    lum = base.r * 0.25 + base.g * 0.5 + base.b * 0.25,
    root = new THREE.Color(o.root ?? mix(col, '#1d1226', lum > 0.25 ? 0.16 : 0.2)),
    end = new THREE.Color(tip ?? mix(col, lum > 0.25 ? '#fff0dc' : '#6b5265', 0.16));
  const pos = [],
    nor = [],
    fib = [],
    uv = [],
    rgb = [],
    seed = [],
    idx = [],
    c = new THREE.Color();
  const strand = ({ shift = 0, lift = 0, width = 1, m = 8, value = 1, spread = 0, reach = 1 }) => {
    const start = pos.length / 3,
      s = id + wob(shift * 7);
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        k = Math.min(n, u * reach * n),
        a = Math.floor(k),
        f = frames[a],
        g = frames[Math.min(n, a + 1)],
        q = k - a;
      const size = w * taper(u * 0.999);
      const half = size * width;
      const deep = th * width * (0.08 + 0.92 * taper(u));
      const across = shift * size * (1 + spread * u);
      const px = f.p.clone().lerp(g.p, q).addScaledVector(f.B, across).addScaledVector(f.N, th * lift * taper(u));
      // Boyalı kökte renk başın yüksekliğine bağlıdır, komşu tutamlar aynı çizgide döner.
      c.copy(root).lerp(base, o.root ? 1 - THREE.MathUtils.smoothstep(px.y - C.y, 0.1, 0.72) : THREE.MathUtils.smoothstep(u, 0, 0.3));
      c.lerp(end, (tip ? 0.95 : 0.7) * THREE.MathUtils.smoothstep(u, 0.45, 1)).multiplyScalar(value);
      for (let j = 0; j <= m; j++) {
        const an = (j / m) * 2 * Math.PI,
          cs = Math.cos(an),
          sn = Math.sin(an);
        const v = px.clone().addScaledVector(f.B, cs * half).addScaledVector(f.N, sn * deep);
        const nn = f.N.clone().multiplyScalar(sn).addScaledVector(f.B, (cs * deep) / half).normalize();
        pos.push(v.x, v.y, v.z);
        nor.push(nn.x, nn.y, nn.z);
        fib.push(f.T.x, f.T.y, f.T.z);
        uv.push((1 - cs) * 0.5, u);
        rgb.push(c.r, c.g, c.b);
        seed.push(s);
        if (i && j) {
          const e = start + i * (m + 1) + j,
            b = e - m - 1;
          idx.push(b - 1, e - 1, e, b - 1, e, b);
        }
      }
    }
  };
  const v = 0.94 + 0.1 * wob(1);
  strand({ value: v });
  if (o.layered) {
    for (const k of [-1, 1])
      strand({ shift: k * (0.4 + 0.16 * wob(k + 3)), lift: 0.36 + 0.3 * wob(k + 5), width: 0.4 + 0.16 * wob(k + 9), m: 6,
        value: v * (0.97 + 0.08 * wob(k + 11)), spread: 0.3 * wob(k + 13), reach: 0.9 + 0.1 * wob(k + 15) });
  }
  const g = new THREE.BufferGeometry();
  for (const [name, arr, size] of [['position', pos, 3], ['normal', nor, 3], ['fibre', fib, 3], ['uv', uv, 2], ['color', rgb, 3], ['strand', seed, 1]])
    g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
  g.setIndex(idx);
  return g;
}
/** Noktalar boyunca uzanan, uca doğru incelen yassı tutam. */
function ribbon(pts, w, th, col, tip, o = {}) {
  if (Q === 1) return silkLock(pts, w, th, col, tip, o);
  const n = Math.round((o.seg ?? 16) * Q),
    m = Q < 1 ? 6 : 9,
    cu = new THREE.CatmullRomCurve3(pts),
    pos = [],
    idx = [],
    ts = [],
    T = V(0, 0, 0),
    N = V(0, 0, 0),
    B = V(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      p = cu.getPoint(t);
    cu.getTangent(t, T);
    N.copy(p).sub(o.c ?? C);
    if (o.c === undefined && p.y < 2.31) N.y *= THREE.MathUtils.smoothstep(p.y, 1.81, 2.31);
    N.addScaledVector(T, -N.dot(T)).normalize();
    B.crossVectors(T, N).normalize();
    const f = o.even
      ? 1
      : t < 0.3
        ? 0.5 + 0.5 * Math.sin((t / 0.3) * 1.5708)
        : t < (o.hold ?? 0.55)
          ? 1
          : Math.max(0.012, 1 - ((t - (o.hold ?? 0.55)) / (1 - (o.hold ?? 0.55))) ** 1.58);
    for (let j = 0; j < m; j++) {
      const a = (j / m) * 6.2832;
      pos.push(
        ...p
          .clone()
          .addScaledVector(B, Math.cos(a) * w * f)
          .addScaledVector(N, Math.sin(a) * th * (0.08 + 0.92 * f))
          .toArray()
      );
      ts.push(t);
    }
    if (i < n)
      for (let j = 0; j < m; j++) {
        const a = i * m + j,
          b = i * m + ((j + 1) % m);
        idx.push(a, a + m, b, b, a + m, b + m);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const a = new THREE.Color(col),
    dk = new THREE.Color(o.root ?? mix(col, '#2a1838', 0.3)),
    e = new THREE.Color(tip ?? mix(col, '#2a1838', 0.12)),
    hi = new THREE.Color(mix(col, new THREE.Color(col).getHSL({}).l < 0.12 ? '#c79aa6' : '#ffe9d6', o.dark ? 0 : 0.158));
  return paint(g, (c, v, i) => {
    const t = ts[i];
    c.copy(dk).lerp(a, Math.min(1, t * (o.root ? 1.7 : 3.2)));
    if (t > 0.45) c.lerp(e, ((t - 0.45) / 0.55) ** 0.8);
    const y = v.y - 2.2;
    const glint = 0.51 + 0.085 * Math.cos(v.x * 5.8 + v.z * 0.51);
    if (!o.dark) c.lerp(hi, 0.85 * bell(y - glint, 0.112) + 0.27 * bell(y + 0.29, 0.26));
    c.multiplyScalar(0.843 + 0.16 * Math.sin(((i % m) * Math.PI * 2) / m) + 0.074 * Math.cos((i % m) * 4));
  });
}
const slerp = (a, b, t) => {
  const w = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
  return w < 0.01
    ? a.clone()
    : a
        .clone()
        .multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w))
        .addScaledVector(b, Math.sin(t * w) / Math.sin(w));
};

/* ---------- saç ---------- */
// Saç çizgisi: alın, şakak, kulak üstü ve ense [açı, yükseklik].
const EDGE = [[0, 0.56], [0.45, 0.535], [0.8, 0.44], [1.1, 0.24], [1.4, 0.06], [1.75, -0.04], [2.15, -0.4], [2.6, -0.64], [3.2, -0.7]];
function edge(z) {
  let i = 0;
  while (i < EDGE.length - 2 && EDGE[i + 1][0] < z) i++;
  const [a, b] = [EDGE[i], EDGE[i + 1]];
  return THREE.MathUtils.lerp(a[1], b[1], THREE.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1));
}
const wobble = (n) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const blend = (x, a, b, lo, hi) => THREE.MathUtils.lerp(lo, hi, THREE.MathUtils.smoothstep(x, a, b));
function hair(L) {
  const o = [],
    col = L.hair,
    tip = L.tip;
  let sd = L.seed;
  const rnd = () => (sd = (Math.imul(sd, 1103515245) + 12345) >>> 0) / 4294967296,
    j = (a) => (rnd() - 0.5) * 2 * a;
  // kafa derisi örtüsü
  {
    const line = (a) => {
        const z = Math.abs(a);
        if (Q === 1) return edge(z) + (L.style === 'slick' ? 0.05 : 0.1) * (1 - THREE.MathUtils.smoothstep(z, 0.7, 1.2));
        return z < 0.75
          ? 0.72 - z * 0.2
          : z < 1.25
            ? 0.57 - (z - 0.75) * 0.75
            : z < 1.75
              ? 0.195 - (z - 1.25) * 0.7
              : Math.max(-0.72, -0.155 - (z - 1.75) * 0.9);
      },
      A = Q === 1 ? 80 : 44,
      E = 12,
      pos = [],
      idx = [];
    for (let i = 0; i <= A; i++) {
      const a = -Math.PI + (i / A) * 2 * Math.PI,
        e1 = line(a);
      for (let k = 0; k <= E; k++) pos.push(...head(dir(a, 1.5708 + (e1 - 1.5708) * (k / E)), 1.055 - 0.035 * (k / E) ** 6).toArray());
    }
    for (let i = 0; i < A; i++)
      for (let k = 0; k < E; k++) {
        const a = i * (E + 1) + k,
          b = a + E + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const c0 = new THREE.Color(mix(col, '#2a1838', 0.24));
    const c1 = new THREE.Color(mix(L.half ?? col, '#2a1838', 0.24)),
      cr = L.root && new THREE.Color(L.root);
    if (Q === 1) {
      const p = g.attributes.position,
        rgb = [],
        fib = [],
        uv = [],
        n = V(0, 0, 0);
      for (let i = 0; i < p.count; i++) {
        const c = (cr ?? (p.getX(i) > 0 ? c1 : c0)).clone().multiplyScalar(0.8);
        rgb.push(c.r, c.g, c.b);
        n.set(p.getX(i), 0, p.getZ(i)).normalize().multiplyScalar((p.getY(i) - 2.2) * 0.9).setY(-1).normalize();
        fib.push(n.x, n.y, n.z);
        uv.push(0.2 + 0.6 * Math.abs(((Math.floor(i / (E + 1)) / A) * 8) % 1 - 0.5), (i % (E + 1)) / E);
      }
      for (const [name, arr, size] of [['fibre', fib, 3], ['uv', uv, 2], ['color', rgb, 3], ['strand', new Array(p.count).fill(-1), 1]])
        g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
      o.push(g);
    } else o.push(paint(g, (c, v) => c.copy(cr ?? (v.x > 0 ? c1 : c0))));
  }
  let cnt = 0;
  const hue = (x) => (L.half && x > 0 ? L.half : L.hl && cnt++ % 3 === 1 ? L.hl : col);
  /** [az, el] -> [az, el] kafayı izler; sonra hang kadar aşağı sarkar. */
  const trace = (a, b, p = {}) => {
    const A = dir(...a),
      B = dir(...b),
      pts = [];
    const k0 = p.k0 ?? 1.06,
      k1 = p.k1 ?? 1.1,
      bow = p.bow ?? 0.035;
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      pts.push(head(slerp(A, B, t), k0 + (k1 - k0) * t + Math.sin(t * Math.PI) * bow));
    }
    if (p.hang) {
      const q = pts.at(-1),
        out = V(Math.sin(b[0]), 0, Math.cos(b[0])),
        side = V(out.z, 0, -out.x),
        n = Math.max(4, Math.round(p.hang * 7));
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          w = (p.wave ?? 0) * Math.min(1, t * 2.5) * Math.sin(t * p.hang * (p.freq ?? 5.2) + (p.ph ?? 0));
        pts.push(
          q
            .clone()
            .add(V(0, -p.hang * t, 0))
            .addScaledVector(out, (p.out ?? -0.05) * t + (p.flip ?? 0) * t ** 4 + w * 0.8)
            .addScaledVector(side, w + (p.sw ?? 0) * t)
        );
      }
    }
    return pts;
  };
  const S = (a, b, p = {}) => {
    const pts = trace(a, b, p);
    o.push(
      ribbon(pts, p.w ?? 0.17, p.th ?? 0.05, p.c ?? hue(Math.sin(b[0]) || a[0]), p.tip ?? tip, {
        root: L.root,
        seg: p.hang ? 14 + p.hang * 10 : 11,
        hold: p.hold,
      })
    );
  };
  /**
   * Tek parça saç kütlesi. Köklerde kesintisiz bir yüzeydir, uca doğru n sivri tutama ayrılır.
   * at(i, clump): i kesirli sütun, clump tutamın tam sayısı. [a, b, ayar] ya da hazır nokta dizisi döndürür.
   */
  const sheet = (n, at, opt = {}) => {
    if (Q !== 1) {
      for (let i = 0; i < n; i++) S(...at(i, i));
      return;
    }
    const top = 8,
      under = 4,
      ring = top + under,
      v = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const made = [-0.5, 0, 0.5].map((c) => at(i + c, i)),
        q = { ...opt, ...(made[1][0].isVector3 ? {} : made[1][2]) },
        curves = made.map((m) => new THREE.CatmullRomCurve3(m[0].isVector3 ? m : trace(...m)));
      const id = ++serial,
        rows = q.rows ?? Math.round(15 + (q.hang ?? 0) * 7),
        hold = q.hold ?? 0.55,
        th = q.th ?? 0.055;
      const side = curves[1].getPoint(0.7).x,
        base = new THREE.Color(q.c ?? hue(side)),
        lum = base.r * 0.25 + base.g * 0.5 + base.b * 0.25,
        dyed = q.root ?? L.root,
        root = new THREE.Color(dyed ?? mix('#' + base.getHexString(), '#1d1226', lum > 0.25 ? 0.12 : 0.18)),
        end = new THREE.Color(q.tip ?? tip ?? mix('#' + base.getHexString(), lum > 0.25 ? '#fff0dc' : '#6b5265', 0.16)),
        value = 0.96 + 0.07 * wobble(id),
        c = new THREE.Color();
      const pos = [],
        fib = [],
        uv = [],
        rgb = [],
        idx = [];
      for (let r = 0; r <= rows; r++) {
        const t = r / rows,
          [A, M, D] = curves.map((k) => k.getPoint(t)),
          T = curves[1].getTangent(t),
          N = M.clone().sub(q.axis ? q.axis(t) : C);
        if (!q.axis && M.y < 2.31) N.y *= THREE.MathUtils.smoothstep(M.y, 1.81, 2.31);
        N.addScaledVector(T, -N.dot(T)).normalize();
        const tail = t < hold ? 1 : Math.max(0.012, 1 - ((t - hold) / (1 - hold)) ** 1.7),
          wide = (q.over ?? 1.12) * tail * (q.neat ? THREE.MathUtils.lerp(q.neat, 1, THREE.MathUtils.smoothstep(t, 0, 0.3)) : 1),
          grow = q.even ? 1 : 0.12 + 0.88 * THREE.MathUtils.smoothstep(t, 0, 0.5),
          deep = th * grow * tail ** 0.6,
          layer = (i % 2 ? 0.28 : -0.12) * th * grow;
        c.copy(root).lerp(base, dyed ? 1 - THREE.MathUtils.smoothstep(M.y - C.y, 0.1, 0.72) : THREE.MathUtils.smoothstep(t, 0, 0.3));
        c.lerp(end, (tip ? 0.95 : 0.7) * THREE.MathUtils.smoothstep(t, 0.45, 1)).multiplyScalar(value);
        for (let j = 0; j < ring; j++) {
          const s = j <= top ? (2 * j) / top - 1 : 1 - (2 * (j - top)) / under,
            x = s * wide,
            dome = 1 - Math.abs(s) ** 2.4;
          v.set(0, 0, 0)
            .addScaledVector(M, 1 - x * x)
            .addScaledVector(A, (x * x - x) / 2)
            .addScaledVector(D, (x * x + x) / 2)
            .addScaledVector(N, layer + deep * dome * (j <= top ? 1 : -0.45));
          pos.push(v.x, v.y, v.z);
          fib.push(T.x, T.y, T.z);
          uv.push((s + 1) / 2, t);
          rgb.push(c.r, c.g, c.b);
          if (r) {
            const e = r * ring + j,
              f = r * ring + ((j + 1) % ring);
            idx.push(e - ring, e, f - ring, f - ring, e, f);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      for (const [name, arr, size] of [['position', pos, 3], ['fibre', fib, 3], ['uv', uv, 2], ['color', rgb, 3], ['strand', new Array(pos.length / 3).fill(id), 1]])
        g.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
      g.setIndex(idx);
      g.computeVertexNormals();
      o.push(g);
    }
  };
  // --- kâküller
  const B = {
    side() {
      const k = L.seed % 2 ? 1 : -1;
      sheet(6, (i) => [[k * 0.42, 0.98 + i * 0.06], [-k * (-0.06 + i * 0.21), 0.34 - i * 0.1], { w: 0.18, k0: 1.05, k1: 1.13, bow: 0.1, hold: 0.62, th: 0.065 }]);
      sheet(3, (i) => [[k * 0.46, 0.98 + i * 0.1], [k * (0.7 + i * 0.2), 0.36 - i * 0.18], { w: 0.17, k1: 1.12, bow: 0.06, hold: 0.62 }]);
    },
    none() {
      if (L.style !== 'slick') {
        // Kâkülsüz saç ortadan ayrılır, alnı iki yandan çerçeveler.
        for (const k of [-1, 1])
          sheet(4, (i) => [[k * 0.02, 0.66 + i * 0.17], [k * (0.7 + i * 0.17), 0.22 - i * 0.14], { w: 0.17, k0: 1.03, k1: 1.12, bow: 0.06, hold: 0.62 }]);
        return;
      }
      // Geriye taranmış saç, saç çizgisinden çıkıp tepeye tek yüzey olarak akar.
      sheet(17, (i) => {
        const a = -1.36 + i * 0.17,
          z = Math.abs(a);
        return [[a, edge(z) - 0.01 + 0.012 * Math.cos(i * 2.1)], [Math.PI - a * 0.55, 0.3], { w: 0.12, k0: 0.985, k1: 1.05, bow: 0.13, hold: 0.8, th: 0.035, over: 1.18, tip: col, rows: 26 }];
      });
      if (L.fem)
        for (const k of [-1, 1])
          for (let i = 0; i < 2; i++) S([k * (0.62 + i * 0.16), 0.6], [k * (1.02 + i * 0.1), 0.1 - i * 0.05], { hang: 0.7 + i * 0.35, w: 0.05, k0: 1.03, k1: 1.13, bow: 0.05, wave: 0.03, hold: 0.4 });
    },
    full() {
      sheet(9, (i, n) => {
        const a = -0.92 + i * 0.23;
        return [[a * 0.45, 1.2], [a, 0.125 - Math.abs(a) * 0.09 + 0.03 * (wobble(n + L.seed) - 0.5)], { w: 0.155, k1: 1.1, bow: 0.05, hold: 0.86, th: 0.045 }];
      });
    },
    see() {
      sheet(7, (i, n) => {
        const a = -0.6 + i * 0.2;
        return [[a * 0.4, 1.15], [a + 0.05 * Math.sin(n * 5), 0.2 + 0.09 * wobble(n * 3 + L.seed)], { w: 0.085, k1: 1.09, bow: 0.045, hold: 0.3, th: 0.04, over: 0.98 }];
      });
      B.curtain(0.74);
    },
    curtain(from = 0.34) {
      for (const k of [-1, 1])
        sheet(4, (i) => {
          const a = from + i * 0.21;
          return [[k * 0.02, 0.95 + i * 0.12], [k * (a + 0.12), 0.2 - i * 0.17], { w: 0.17, k0: 1.05, k1: 1.13, bow: 0.085, hold: 0.55, th: 0.065 }];
        });
    },
    comma() {
      const k = L.seed % 2 ? 1 : -1;
      sheet(6, (i, n) => [[k * 0.34, 0.95 + i * 0.07], [-k * (0.05 + i * 0.2) + k * 0.24, 0.19 + n * 0.01], { w: 0.17, k1: 1.11, bow: 0.1, hold: 0.48, th: 0.065 }]);
      sheet(3, (i) => [[k * 0.38, 0.98 + i * 0.1], [k * (0.62 + i * 0.23), 0.36 - i * 0.18], { w: 0.17, k1: 1.13, bow: 0.1, hold: 0.55 }]);
    },
    fringe() {
      const k = L.seed % 2 ? 1 : -1;
      sheet(9, (i, n) => {
        const a = -0.94 + i * 0.235;
        return [[a * 0.35 + k * 0.12, 1.22], [a - k * 0.08, 0.125 + 0.075 * Math.sin(n * 4.1) - Math.abs(a) * 0.1], { w: 0.15, k1: 1.11, bow: 0.065, hold: 0.42, th: 0.065 }];
      });
    },
    up() {
      sheet(Q === 1 ? 14 : 10, (i, n) => {
        const a = Q === 1 ? -1.14 + i * 0.175 : -1.1 + i * 0.245;
        return [[a, edge(Math.abs(a)) + 0.01], [a * 1.15 + 0.12 + 0.12 * (wobble(n) - 0.5), 1.14 + 0.3 * (wobble(n + 9) - 0.5)], {
          w: 0.17, th: 0.075, k0: 1.0, k1: 1.25 + 0.06 * (wobble(n + 5) - 0.5), bow: 0.13 - Math.abs(a) * 0.04, hold: 0.32,
        }];
      });
      for (const [a, e] of [
        [-0.35, 0.3],
        [-0.55, 0.36],
      ])
        S([-0.1, 0.95], [a, e], { w: 0.055, k1: 1.08, bow: 0.12 });
    },
  };
  // --- tepeden inen ana tutamlar
  const crown = (p, from = 0.95, n = 13) =>
    sheet(n, (i, m) => {
      const a = from + (i / (n - 1)) * (2 * Math.PI - 2 * from),
        z = a > Math.PI ? a - 2 * Math.PI : a,
        b = Math.abs(z),
        r = wobble(m * 7 + L.seed) - 0.5;
      // Ense ortasında açı işareti döner; aynı tutamın sütunları kesintisiz kalsın diye a kullanılır.
      return [[a > Math.PI ? 2 * Math.PI + z * 0.93 : a * 0.93 + (b > 3 ? 0.07 * a : 0), 1.36], [a, p.el(b) + 2 * r * (p.jit ?? 0.03)], {
        ...p,
        hang: p.hang ? p.hang * (1 + 0.12 * r) * (p.fall?.(b) ?? 1) : 0,
        ph: p.freq > 8 ? m * 1.7 : i * 0.5,
        w: p.w ?? 0.21,
        k1: (p.k1 ?? 1.13) + (Q === 1 ? 0 : (m % 2) * 0.025),
      }];
    });
  const short = (o2 = {}) => {
    crown({ el: (b) => (b < 1.68 ? blend(b, 1.3, 1.6, -0.31, -0.43) : blend(b, 1.75, 2.2, -0.43, -0.71)), w: 0.2, k1: 1.09, jit: 0.09, hold: 0.62, th: 0.065, ...o2, ...(Q === 1 ? { jit: 0.1, hold: 0.66 } : {}) }, 0.95, Q === 1 ? 19 : 13);
    // Üst kat: daha kısa, ucu serbest tutamlar.
    if (Q === 1 && !o2.flat) crown({ el: (b) => blend(b, 1.4, 2.4, 0.12, -0.14), jit: 0.16, w: 0.16, k1: (o2.k1 ?? 1.09) + 0.05, hold: 0.36, th: 0.05 }, 1.12, 14);
  };
  const long = (len, p = {}) => {
    len *= 4.89;
    sheet(7, (i, m) => {
      const a = Math.PI + (i - 3) * 0.33;
      return [[a, 0.2], [a, -0.5], { ...p, k0: 1.03, k1: 1.0, hang: len * 0.9, w: 0.23, hold: 0.75, c: L.inner ?? mix(col, '#2a1838', 0.2), tip: L.inner, ph: i * 0.5 }];
    });
    crown({ el: (b) => blend(b, 1.5, 2.1, -0.1, -0.35), hang: len, w: 0.235, out: 0.02, hold: 0.74, th: 0.07, ...p }, 1.02, 13);
  };
  const locks = (len, p = {}) => {
    len *= 3.965;
    for (const k of [-1, 1])
      S([k * 0.35, 1.2], [k * 1.12, -0.02], {
        hang: len,
        w: 0.13,
        k1: 1.12,
        bow: 0.1,
        out: 0.05,
        hold: 0.6,
        ...p,
        ...(L.streak ? { c: L.streak, tip: L.streak } : {}),
      });
  };
  const tie = (az, el, k = 1.1) => {
    const t = head(dir(az, el), k),
      out = t.clone().sub(C).normalize();
    if (Q === 1) {
      // Bütün saç çizgisinden bağ noktasına gerilen tek yüzey.
      const half = Math.abs(az) < 2.4 && Math.abs(az) > 0.5,
        n = half ? 24 : 20;
      sheet(n, (i) => {
        if (half) {
          // Yarısı saç çizgisinden, yarısı ortadaki ayrımdan bağa gider.
          const s = (((i / n) % 1) + 1) % 1,
            g = Math.sign(az);
          const from = s < 0.5 ? [g * s * 6.2, edge(s * 6.2)] : [g * 0.03, THREE.MathUtils.lerp(3.84, 0.56, s * 2 - 1)];
          return [from, [az, el], { w: 0.15, k0: s < 0.5 ? 1.0 : 1.05, k1: k, bow: 0.04, hold: 0.97, th: 0.032, over: 1.16 }];
        }
        const z = (i / n) * 2 * Math.PI - Math.PI + 0.157,
          b = Math.abs(z > Math.PI ? z - 2 * Math.PI : z);
        return [[z, edge(b)], [az, el], { w: 0.15, k0: 1.0, k1: k, bow: 0.04, hold: 0.97, th: 0.032, over: 1.16 }];
      });
      return { t, out };
    }
    for (let i = 0; i < 15; i++) {
      const a = 0.95 + (i / 14) * (2 * Math.PI - 1.9),
        z = a > Math.PI ? a - 2 * Math.PI : a,
        b = Math.abs(z);
      if (Math.abs(az) !== Math.PI && Math.sign(z) !== Math.sign(az) && b < 3) continue;
      S([z, b < 1.4 ? 0.3 : b < 1.9 ? -0.1 : -0.62], [az, el], { w: 0.19, k0: 1.05, k1: k, hold: 0.6 });
    }
    return { t, out };
  };
  const tail = ({ t, out }, len, p = {}) => {
    len *= 3.6;
    o.push(P('ring', L.pal[2], t.toArray(), [0.16, 0.16, 0.6], [0, Math.atan2(out.x, out.z), 0]));
    if (Q === 1) {
      // At kuyruğu: bağdan dolgunlaşıp uca incelen, sivri tutamlara ayrılan kütle.
      const s = V(out.z, 0, -out.x).normalize(),
        fwd = V(out.x, 0, out.z).normalize();
      const axis = (u) =>
        t.clone()
          .addScaledVector(out, 0.36 * Math.sin(Math.min(1, u * 1.7) * 1.57) - 0.05)
          .addScaledVector(s, (p.wave ?? 0.03) * 1.6 * Math.sin(u * 7))
          .add(V(0, 0.12 * Math.sin(u * 3.1) - len * u ** 1.5, 0));
      sheet(8, (i, m) => {
        const a = (i / 8) * 2 * Math.PI,
          reach = 0.88 + 0.12 * wobble(m * 3 + 1);
        return Array.from({ length: 9 }, (_, q) => {
          const u = (q / 8) * reach,
            r = 0.1 + 0.17 * Math.sin(Math.min(1, u * 2.6) * 1.57) - 0.1 * THREE.MathUtils.smoothstep(u, 0.45, 1);
          return axis(u).addScaledVector(fwd, Math.cos(a) * r).addScaledVector(s, Math.sin(a) * r);
        });
      }, { axis, rows: 30, hold: 0.62, th: 0.06, over: 1.15, even: true, ...(L.inner ? { tip: L.inner } : {}) });
      return;
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.14 * Math.sqrt(i / 8),
        s = V(out.z, 0, -out.x).normalize(),
        pts = [t.clone().addScaledVector(out, -0.05)];
      for (let q = 1; q <= 6; q++) {
        const u = q / 6,
          w = (p.wave ?? 0.03) * Math.sin(u * 7 + i * 0.6);
        pts.push(
          t
            .clone()
            .addScaledVector(out, 0.36 * Math.sin(Math.min(1, u * 1.7) * 1.57) + Math.cos(a) * r * 1.3 + w)
            .addScaledVector(s, Math.sin(a) * r * 1.7 + w)
            .add(V(0, 0.12 * Math.sin(u * 3.1) - len * u ** 1.5, 0))
        );
      }
      o.push(
        ribbon(pts, 0.14, 0.09, L.inner && i % 2 ? L.inner : hue(t.x), tip, {
          seg: 16,
          hold: 0.6,
          c: t.clone().addScaledVector(out, -0.3),
        })
      );
    }
  };
  const coil = (p, R, up) => {
    if (Q === 1) {
      // Topuz: kutuptan kutba burularak sarılan tutamlar.
      const s = V(up.z, up.x, up.y).cross(up).normalize(),
        w = up.clone().cross(s);
      sheet(7, (i) =>
        Array.from({ length: 9 }, (_, q) => {
          const e = -1.35 + (q / 8) * 2.8,
            a = (i / 7) * 2 * Math.PI + e * 1.25;
          return p.clone().addScaledVector(up, Math.sin(e) * R * 0.86).addScaledVector(s, Math.cos(a) * Math.cos(e) * R).addScaledVector(w, Math.sin(a) * Math.cos(e) * R);
        }), { axis: () => p.clone(), rows: 18, hold: 0.98, th: R * 0.2, over: 1.1, even: true });
      o.push(P('sph', mix(col, '#2a1838', 0.2), p.toArray(), R * 0.9));
      return;
    }
    for (let q = 0; q < 3; q++) {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14,
          a = u * 8 + q * 2.09,
          e = -0.7 + u * 2.1;
        pts.push(
          p
            .clone()
            .addScaledVector(up, Math.sin(e) * R * 0.85)
            .add(V(Math.cos(a) * Math.cos(e) * R, 0, Math.sin(a) * Math.cos(e) * R))
        );
      }
      o.push(ribbon(pts, R * 0.42, R * 0.32, col, tip, { seg: 26, hold: 0.8, c: p }));
    }
    o.push(P('sph', mix(col, '#2a1838', 0.2), p.toArray(), R * 0.86));
  };
  const bang = (d) => B[L.bang ?? d]();
  const spikes = (n, len, from = 0.5) => {
    for (let i = 0; i < n; i++) {
      const e = from + ((i * 0.618) % 1) * (1.5 - from),
        a = i * 2.4,
        d = dir(a, e),
        q = head(d, 1.0);
      o.push(
        ribbon(
          [q, head(d, 1.12).add(V(0, 0.06, 0)), head(d, 1.12 + len).add(V(j(0.09), 0.12 + j(0.05), j(0.09)))],
          0.17,
          0.12,
          hue(q.x),
          tip,
          { seg: 9, hold: 0.25, root: L.root }
        )
      );
    }
  };
  const hanging = { wave: 0.135, freq: 4.6 };
  ({
    long() {
      long(1.0);
      bang('curtain');
      locks(0.85);
    },
    bangs() {
      long(1.0);
      bang('see');
      locks(0.8);
    },
    hime() {
      long(1.08);
      B.full();
      for (const k of [-1, 1])
        for (const a of [1.08, 1.3])
          S([k * 0.5, 1.2], [k * a, 0.05], { hang: 0.91, w: 0.15, k1: 1.13, hold: 0.94, ...(L.streak ? { c: L.streak } : {}) });
    },
    wavy() {
      long(0.95, hanging);
      bang('curtain');
      locks(0.82, hanging);
    },
    curlylong() {
      long(0.82, { wave: 0.13, freq: 10, w: 0.2, k1: 1.2, out: 0.16 });
      bang('curtain');
      locks(0.66, { wave: 0.11, freq: 10 });
      sheet(13, (i, m) => {
        const a = 1.12 + i * 0.337;
        return [[a, 1.25], [a, 0.1 + 0.2 * (wobble(m) - 0.5)], { hang: 0.75 + 0.5 * wobble(m + 4), wave: 0.1, freq: 9, k0: 1.08, k1: 1.2, w: 0.15, ph: m * 1.9, hold: 0.42, th: 0.07 }];
      });
    },
    bob() {
      crown({ el: (b) => (b < 1.7 ? -0.1 : -0.3), hang: 1.06, w: 0.235, k1: 1.17, flip: -0.22, out: 0.02, hold: 0.8 }, 1, 15);
      bang(L.seed % 3 ? 'see' : 'full');
      locks(0.3, { flip: -0.16, k1: 1.17 });
    },
    lob() {
      crown({ el: (b) => (b < 1.7 ? -0.1 : -0.3), hang: 1.62, w: 0.22, k1: 1.17, wave: 0.07, freq: 9, flip: 0.16, hold: 0.7 }, 1, 15);
      bang('curtain');
      locks(0.42, { wave: 0.05, flip: 0.12 });
    },
    pony() {
      tail(tie(Math.PI * 0.8, 0.85, 1.1), 1.35, { wave: 0.06 });
      bang('see');
      locks(0.5);
    },
    twin() {
      for (const k of [-1, 1]) tail(tie(k * 1.75, 0.42, 1.12), 1.25, { wave: 0.05 });
      bang('see');
      locks(0.32, { w: 0.09 });
    },
    braid() {
      for (const k of [-1, 1]) {
        const { t } = tie(k * 1.85, -0.2, 1.1);
        for (let i = 0; i < 7; i++)
          for (const s of [-1, 1]) {
            const y = t.y - 0.02 - i * 0.16,
              w = 0.15 - i * 0.009,
              q = V(t.x * 1.02, y, t.z + 0.12);
            o.push(
              ribbon(
                [
                  q.clone().add(V(s * w * 1.1, 0.12, 0)),
                  q.clone().add(V(s * w * 0.8, 0, 0.07)),
                  q.clone().add(V(-s * w * 0.35, -0.13, 0.05)),
                ],
                0.095,
                0.075,
                col,
                tip,
                { seg: 8, hold: 0.7, c: q.clone().add(V(0, 0, -0.4)), dark: 1 }
              )
            );
          }
        o.push(
          P('ring', L.pal[2], [t.x * 1.02, t.y - 1.14, t.z + 0.12], [0.08, 0.08, 0.6], [1.57, 0, 0]),
          P('sph', tip ?? col, [t.x * 1.02, t.y - 1.26, t.z + 0.12], [0.08, 0.13, 0.08])
        );
      }
      bang('see');
      locks(0.35, { w: 0.09 });
    },
    bun() {
      const { t, out } = tie(Math.PI, 1.02, 1.1);
      coil(t.addScaledVector(out, 0.2), 0.36, V(0, 1, 0));
      bang('curtain');
      locks(0.55, { w: 0.08 });
    },
    halfup() {
      long(0.95, { wave: 0.03 });
      const t = head(dir(Math.PI, 1.0), 1.14),
        out = t.clone().sub(C).normalize();
      for (const k of [-1, 1])
        sheet(4, (i) => [[k * (0.72 + i * 0.28), 0.42 - i * 0.1], [Math.PI * k, 1.0], { w: 0.17, k0: 1.1, k1: 1.17, hold: 0.95, th: 0.045 }]);
      tail({ t, out }, 0.75, { wave: 0.05 });
      bang('see');
      locks(0.75);
    },
    fringe() {
      short();
      B.fringe();
    },
    comma() {
      short();
      B.curtain(0.32);
    },
    curtain() {
      short();
      B.curtain(0.32);
    },
    updo() {
      short({ k1: 1.06, w: 0.18 });
      B.up();
      sheet(7, (i) => [[(i - 3) * 0.3, 1.0], [Math.PI + (i - 3) * -0.25, 0.45], { w: 0.2, th: 0.06, k0: 1.12, k1: 1.05, bow: 0.09, hold: 0.4 }]);
    },
    curly() {
      // Üst üste üç kat dalgalı, dolgun perma.
      const tier = (n, top, end, k, amp) =>
        sheet(n, (i, m) => {
          const z = (i / n) * 2 * Math.PI - Math.PI,
            b = Math.min(Math.abs(z), 2 * Math.PI - Math.abs(z)),
            ph = m * 2.3 + k * 9,
            low = end(b) + 0.16 * (wobble(m * 5 + L.seed + n) - 0.5);
          return Array.from({ length: 13 }, (_, q) => {
            const t = q / 12,
              w = amp * THREE.MathUtils.smoothstep(t, 0, 0.35);
            return head(dir(z + w * 1.5 * Math.sin(t * 10.5 + ph), top + (low - top) * t), 1.07 + (k - 1.07) * Math.min(1, t * 2.2) + w * 0.55 * Math.cos(t * 10.5 + ph));
          });
        }, { rows: 24, hold: 0.62, th: 0.08, over: 1.2 });
      tier(17, 1.4, (b) => (b < 1 ? 0.36 : blend(b, 1.0, 2.3, 0.0, -0.66)), 1.12, 0.07);
      tier(15, 1.42, (b) => (b < 1 ? 0.3 : blend(b, 1.0, 2.3, 0.12, -0.2)), 1.18, 0.085);
      tier(12, 1.5, (b) => blend(b, 0.6, 1.6, 0.62, 0.45), 1.22, 0.085);
    },
    wolf() {
      short({ w: 0.19, k1: 1.13 });
      sheet(9, (i, m) => {
        const a = Math.PI + (i - 4) * 0.36;
        return [[a, 0.5], [a, -0.45], { hang: 1.0 + 0.16 * wobble(m + L.seed), flip: 0.2, w: 0.2, k0: 1.08, k1: 1.07, hold: 0.42, th: 0.065 }];
      });
      L.seed % 2 ? B.curtain(0.32) : B.fringe();
      for (const k of [-1, 1]) S([k * 0.6, 1.0], [k * 1.24, -0.05], { hang: 0.5, w: 0.1, flip: 0.1 });
    },
    longm() {
      crown({ el: (b) => (b < 1.7 ? -0.1 : -0.35), hang: 1.43, w: 0.2, flip: 0.12, wave: 0.03, hold: 0.55 }, 1.05, 14);
      B.curtain(0.42);
      locks(0.42, { w: 0.1, flip: 0.08 });
    },
    spacebuns() {
      for (const k of [-1, 1]) {
        const { t, out } = tie(k * 1.35, 0.92, 1.1);
        coil(t.addScaledVector(out, 0.17), 0.3, V(0, 1, 0));
      }
      bang('see');
      locks(0.5, { w: 0.09 });
    },
    lowpony() {
      tail(tie(Math.PI, -0.2, 1.08), 0.85, { wave: 0.05 });
      bang('curtain');
      locks(0.45, { w: 0.08 });
    },
    slick() {
      if (Q !== 1) {
        long(1.05, { w: 0.2, k1: 1.08 });
        B.none();
        return;
      }
      // Alından ve şakaktan geriye taranıp sırttan aşağı inen tek akış.
      const len = 5.1;
      sheet(7, (i) => {
        const a = Math.PI + (i - 3) * 0.33;
        return [[a, 0.2], [a, -0.5], { k0: 1.03, k1: 1.0, hang: len * 0.9, w: 0.23, hold: 0.75, c: L.inner ?? mix(col, '#2a1838', 0.2), tip: L.inner }];
      });
      sheet(21, (i, m) => {
        const a = -1.9 + i * 0.19,
          z = Math.abs(a);
        return [[a, edge(z) - 0.01 + 0.012 * Math.cos(i * 2.1)], [Math.PI - a * 0.62, 0.05 - 0.12 * z], {
          hang: len * (0.96 + 0.08 * wobble(m + L.seed)), k0: 0.985, k1: 1.1, bow: 0.09, hold: 0.76, th: 0.05, over: 1.18, out: 0.02,
        }];
      });
      for (const k of [-1, 1])
        for (let i = 0; i < 2; i++) S([k * (0.62 + i * 0.16), 0.6], [k * (1.02 + i * 0.1), 0.1 - i * 0.05], { hang: 0.7 + i * 0.35, w: 0.05, k0: 1.03, k1: 1.13, bow: 0.05, wave: 0.03, hold: 0.4 });
    },
    apple() {
      sheet(20, (i) => {
        const a = (i / 20) * 6.283 - Math.PI + 0.157;
        return [[a, edge(Math.abs(a > Math.PI ? a - 6.283 : a))], [a, 1.45], { w: 0.17, k0: 1.0, k1: 1.13, hold: 0.95, th: 0.035 }];
      });
      o.push(P('ring', L.pal[2], [0, 3.2, 0], [0.2, 0.2, 0.7], [1.57, 0, 0]));
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4,
          q = Math.sqrt(i / 13);
        o.push(
          ribbon(
            [
              V(0, 3.12, 0),
              V(Math.sin(a) * 0.12 * q, 3.36, Math.cos(a) * 0.12 * q),
              V(Math.sin(a) * 0.36 * q, 3.56 - q * 0.08, Math.cos(a) * 0.36 * q),
              V(Math.sin(a) * 0.62 * q, 3.56 - q * 0.3, Math.cos(a) * 0.62 * q),
            ],
            0.11,
            0.08,
            hue(Math.sin(a)),
            tip,
            { seg: 12, hold: 0.5, c: V(0, 3, 0) }
          )
        );
      }
      locks(0.4, { w: 0.07 });
    },
    side() {
      long(0.95, { wave: 0.05, freq: 5 });
      B.side();
      locks(0.7, { wave: 0.05 });
    },
    bowl() {
      short({ k1: 1.13, w: 0.21, hold: 0.8, flat: true });
      B.full();
    },
    spiky() {
      short({ k1: 1.07 });
      if (Q === 1) {
        // Tepeden dışa açılan, uçları havada kat kat dik tutamlar.
        for (const [n, top, end, k, th] of [[15, 1.35, 0.5, 1.21, 0.07], [12, 1.45, 0.86, 1.29, 0.08], [7, 1.52, 1.2, 1.34, 0.08]])
          sheet(n, (i, m) => {
            const a = (i / n) * 2 * Math.PI - Math.PI + n * 0.3;
            return [[a, top], [a + 0.12, end + 0.2 * (wobble(m * 3 + n) - 0.5)], { k0: 1.07, k1: k + 0.07 * (wobble(m + n) - 0.5), bow: -0.02, hold: 0.18, th }];
          });
      } else spikes(30, 0.26);
      sheet(8, (i, m) => {
        const a = -0.84 + i * 0.24;
        return [[a * 0.7, 1.1], [a + 0.1, 0.3 + (m % 2) * 0.1], { w: 0.12, k1: 1.15, bow: 0.1, hold: 0.3, th: 0.065 }];
      });
    },
    mullet() {
      short({ w: 0.18, k1: 1.08 });
      B.fringe();
      sheet(10, (i, m) => {
        const a = Math.PI + (i - 4.5) * 0.29;
        return [[a, 0.3], [a, -0.5], {
          hang: 1.2 + 0.2 * wobble(m + L.seed),
          w: 0.15,
          k0: 1.07,
          k1: 1.04,
          flip: 0.12,
          hold: 0.55,
          c: L.inner,
        }];
      });
    },
    part() {
      short({ k1: 1.07 });
      const k = L.seed % 2 ? 1 : -1;
      sheet(7, (i) => [[k * 0.5, 0.72 + i * 0.09], [-k * (0.0 + i * 0.2), 0.4 - i * 0.075], { w: 0.17, k0: 1.03, k1: 1.16, bow: 0.13, hold: 0.6, th: 0.065 }]);
      sheet(4, (i) => [[k * 0.52, 0.74 + i * 0.12], [k * (0.8 + i * 0.19), 0.3 - i * 0.14], { w: 0.16, k0: 1.03, k1: 1.09, hold: 0.6 }]);
    },
  })[L.style]();
  // Yüzü çerçeveleyen farklı uzunlukta, uca doğru incelen katlar.
  // İnce teller ana tutamın eğrisinden ayrılıp yeniden yaklaşır.
  const sweep = (k, path, width, color, fine = true) => {
    const pts = path.map(([x, y, z]) => V(k * x, y + C.y, z));
    o.push(ribbon(pts, width, width * 0.383, color, tip, { seg: 25, hold: 0.33, root: L.root }));
    if (Q < 1 || !fine) return;
    // Kontur zaten çizgiyi verir. İnce ek çizgiler yalnız düşük ayrıntıda kalır.
    for (let j = 0; j < 2 && Q < 1; j++) {
      const line = pts.map((v, i) => {
        const u = i / (pts.length - 1),
          a = Math.sin(u * Math.PI);
        return v.clone().add(V(k * ((j ? 1 : -1) * width * a * 0.61 + 0.022 * u), 0.03 * a - 0.054 * u, width * 0.24 * a + 0.016));
      });
      o.push(ribbon(line, j ? 0.011 : 0.007, 0.006, j ? color : mix(color, '#ecbcba', 0.104), tip, { seg: 22, hold: 0.55 }));
    }
  };
  const part = L.style === 'part' ? 0.132 : L.style === 'comma' ? -0.146 : L.style === 'side' ? 0.186 : 0;
  const straight = L.bang === 'full' || ['hime', 'bowl', 'bob'].includes(L.style);
  for (const k of [-1, 1]) {
    const tone = L.half && k > 0 ? L.half : col;
    if (!straight && !['slick', 'updo', 'spiky', 'apple'].includes(L.style)) {
      if (!L.fem) {
        const depth = L.style === 'fringe' || L.style === 'mullet' ? -0.098 : 0;
        const offset = part * k * 0.7;
        for (let i = 0; i < 5; i++) {
          const j = i * 0.105;
          const length = [0.025, 0.091, 0.123, 0.218, 0.324][i];
          sweep(
            k,
            [
              [offset, 0.946, 0.254],
              [offset + 0.126, 0.877, 0.627],
              [offset + 0.21 + j, 0.676, 0.872 - j * 0.52],
              [offset + 0.243 + j * 1.23, 0.418, 0.948 - j * 0.592],
              [offset + 0.226 + j * 1.51, 0.207 - j * 0.55, 0.978 - j * 0.671],
              [offset + 0.125 + j * 1.703, 0.138 - length + depth + 0.047 * k, 0.946 - j * 0.702],
            ].map((q) => (i === 0 && L.streak ? q.map((v) => v * 1.045) : q)),
            0.158 + i * 0.002,
            i === 0 && L.streak ? L.streak : tone,
            i % 3 === 0
          );
        }
      } else {
        const wave = L.style === 'wavy' || L.style === 'curlylong';
        const l = wave ? 2.38 : 1.57;
        sweep(
          k,
          [
            [0.02, 0.983, 0.238],
            [0.27, 0.815, 0.66],
            [0.563, 0.565, 0.816],
            [0.737, 0.222, 0.69],
            [0.825, -0.242, 0.605],
            [0.919, -0.665, 0.509],
            [wave ? 0.855 : 1.079, -l * 0.81, 0.49],
            [wave ? 1.158 : 0.981, -l, 0.37],
          ],
          0.119,
          L.streak ?? tone
        );
        sweep(
          k,
          [
            [0.11, 0.901, 0.413],
            [0.429, 0.651, 0.837],
            [0.618, 0.295, 0.827],
            [0.671, -0.005, 0.777],
            [0.646, -0.327, 0.728],
            [0.78, -0.68, 0.633],
          ],
          0.042,
          tone
        );
      }
    }
    if (L.fem && ['long', 'wavy', 'side', 'curlylong', 'halfup', 'bangs', 'hime'].includes(L.style)) {
      for (let i = 0; i < 5; i++) {
        const q = i * 0.072,
          b = (k < 0 ? 0.41 : 0) + 0.21 * Math.sin(i * 2.3);
        sweep(
          k,
          [
            [0.49, 0.862, 0.07 - q],
            [0.947, 0.323, 0.164 - q],
            [1.024, -0.469, 0.21 - q],
            [1.073 + q, -1.347, 0.331 - q * 0.42],
            [1.061 + q, -2.08 + q, 0.501 - q * 0.48],
            [1.231 + q, -2.876 + b, 0.52 - q * 0.15],
            [1.071 + q, -3.726 + b + q, 0.418 - q * 0.17],
            [1.283 + q, -4.49 + b + q * 1.4, 0.332 - q * 0.2],
          ],
          0.137,
          tone,
          i < 3
        );
      }
    }
    if (!L.fem && !['spiky', 'updo'].includes(L.style)) {
      for (let i = 0; i < 5; i++) {
        const a = i * 0.16;
        sweep(
          k,
          [
            [0.31, 0.871, 0.281 - a],
            [0.759, 0.601, 0.347 - a],
            [0.968, 0.205, 0.369 - a],
            [0.934, -0.113, 0.332 - a],
            [0.91, -0.43, 0.264 - a],
            [0.815, -0.526 + 0.099 * Math.cos(i * 2), 0.131 - a],
          ],
          0.147,
          tone,
          false
        );
      }
    }
  }
  return o;
}

const FLAT = ['apple', 'spiky', 'spacebuns', 'updo', 'bun', 'mullet'];
/** Şapka ya da bandın altında kalan saçı içeri bastırır. */
function press(L, part) {
  const [cy, rx, ry, rz, cz] = { cap: [2.5, 1.155, 0.79, 1.12, -0.06], beanie: [2.52, 1.175, 0.92, 1.15, -0.08], bandana: [2.62, 1.06, 0, 1.06, 0] }[L.acc] ?? [];
  if (!cy) return;
  const p = part.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i) - cz,
      y = p.getY(i) - cy - 0.1 * z,
      flat = Math.hypot(x / rx, z / rz);
    if (ry && y > 0) {
      const q = Math.hypot(flat, y / ry);
      if (q > 0.93) p.setXYZ(i, (x * 0.93) / q, cy + (0.1 * z * 0.93) / q + (y * 0.93) / q, cz + (z * 0.93) / q);
    } else {
      const lim = (ry ? 0.93 : 0.96) + Math.max(0, Math.abs(y) - 0.03) * 1.1;
      if (Math.abs(y) < 0.4 && flat > lim) p.setXYZ(i, (x * lim) / flat, p.getY(i), cz + (z * lim) / flat);
    }
  }
}
function extras(L, r) {
  const o = [],
    c = L.pal[0],
    c3 = L.pal[2],
    at = (a, e, k = 1.18) => head(dir(a, e), k).toArray(),
    a = L.acc,
    hat = r < 2 && !FLAT.includes(L.style);
  for (const k of [-1, 1]) o.push(P('sph', r > 1 ? GOLD : '#e4e8f3', [k * 0.883, 1.91, 0.05], 0.036)); // küpeler
  if (a === 'earring' || r === 3)
    for (const k of a === 'earring' && r < 3 ? [1] : [-1, 1])
      o.push(
        P('ring', r === 3 ? GOLD : '#dfe4f0', [k * 0.898, 1.81, 0.06], [0.06, 0.06, 0.05]),
        P('star', r === 3 ? GOLD : '#dfe4f0', [k * 0.897, 1.69, 0.06], 0.045)
      );
  if (a === 'shades' && r === 2) {
    for (const k of [-1, 1]) o.push(P('sph', '#25222f', [k * 0.38, 2.055, 0.94], [0.25, 0.17, 0.06], [0, k * 0.25, k * 0.1]));
    o.push(P('cyl', '#25222f', [0, 2.13, 0.93], [0.02, 0.24, 0.02], [0, 0, 1.5708]));
  }
  const fit = o.length;
  if (a === 'bandana' && hat) {
    o.push(P(new THREE.TorusGeometry(0.99, 0.075, 8, 44), c3, [0, 2.62, 0.0], [0.98, 0.98, 1.4], [1.47, 0, 0]));
    for (const k of [-1, 1]) o.push(P('sph', c3, [0.95, 2.56 + k * 0.09, -0.2], [0.07, 0.15, 0.05], [0, 0, k * 0.7 - 0.6]));
  }
  if (a === 'beanie' && hat) {
    o.push(
      P('dome', c, [0, 2.52, -0.08], [1.1, 0.86, 1.08], [-0.14, 0, 0]),
      P('ring', mix(c, '#ffffff', 0.25), [0, 2.56, -0.08], [1.06, 1.04, 1.2], [1.43, 0, 0]),
      P('sph', '#ffffff', [0, 3.42, -0.2], 0.17)
    );
  }
  if (a === 'flower' && hat) {
    const q = at(1.0, 0.55, 1.2);
    for (let i = 0; i < 5; i++)
      o.push(P('sph', c3, [q[0], q[1] + 0.1 * Math.cos(i * 1.257), q[2] + 0.1 * Math.sin(i * 1.257)], [0.05, 0.08, 0.08]));
    o.push(P('sph', '#ffd84f', [q[0] + 0.03, q[1], q[2]], 0.06));
  }
  if (a === 'glasses' && r !== 2) {
    for (const k of [-1, 1])
      o.push(
        P(new THREE.TorusGeometry(0.22, 0.02, 8, 30), '#3a2f3f', [k * 0.38, 2.055, 0.935], 1, [0, k * 0.2, 0]),
        P('cyl', '#3a2f3f', [k * 0.74, 2.12, 0.6], [0.014, 0.62, 0.014], [1.5708, 0, k * -0.6])
      );
    o.push(P('cyl', '#3a2f3f', [0, 2.13, 0.93], [0.016, 0.36, 0.016], [0, 0, 1.5708]));
  }
  if (a === 'beret' && hat) {
    o.push(
      P('sph', c3, [0.16, 3.1, -0.06], [0.86, 0.24, 0.8], [0.06, 0, -0.24]),
      P('cyl', mix(c3, '#1d1838', 0.25), [0.08, 2.97, 0], [0.68, 0.09, 0.66], [0.06, 0, -0.24]),
      P('cyl', c3, [0.22, 3.36, -0.06], [0.03, 0.14, 0.03], [0, 0, -0.3])
    );
  }
  if (a === 'cap' && hat) {
    o.push(
      P('dome', c, [0, 2.5, -0.06], [1.08, 0.74, 1.05], [-0.1, 0, 0]),
      P('cyl', mix(c, '#1d1838', 0.3), [0, 2.54, -0.06], [1.085, 0.07, 1.055], [-0.1, 0, 0]),
      P('sph', mix(c, '#1d1838', 0.15), [0, 2.66, 1.05], [0.62, 0.045, 0.46], [0.22, 0, 0]),
      P('sph', c, [0, 3.25, -0.13], 0.055),
      P('star', '#ffffff', [0, 2.93, 0.79], [0.13, 0.13, 0.08], [-0.7, 0, 0])
    );
  }
  if (a === 'phones' && hat) {
    o.push(P(new THREE.TorusGeometry(1.08, 0.05, 10, 40, Math.PI), '#ffffff', [0, 2.2, 0], [1, 0.98, 1]));
    for (const k of [-1, 1])
      o.push(
        P('cyl', c, [k * 1.07, 2.12, 0.02], [0.27, 0.17, 0.27], [0, 0, 1.5708]),
        P('cyl', '#ffffff', [k * 1.16, 2.12, 0.02], [0.18, 0.04, 0.18], [0, 0, 1.5708]),
        P('heart', c3, [k * 1.19, 2.12, 0.02], [0.09, 0.09, 0.05], [0, 1.5708, 0])
      );
  }
  if (Q === 1 && hat && ['bandana', 'beanie', 'cap', 'phones'].includes(a))
    for (const part of o.slice(fit)) part.translate(0, -2.5, 0.06).scale(1.07, 1.07, 1.07).translate(0, 2.5, -0.06);
  if (a === 'cat' && hat)
    for (const k of [-1, 1])
      o.push(
        P('cone', L.hair, [k * 0.55, 3.14, 0.02], [0.27, 0.46, 0.13], [0, 0, k * -0.38]),
        P('cone', '#ffb1c3', [k * 0.545, 3.1, 0.1], [0.16, 0.3, 0.08], [0, 0, k * -0.38])
      );
  const bow = (p, s, col) => {
    for (const k of [-1, 1])
      o.push(
        P('sph', col, [p[0] + k * 0.17 * s, p[1] + 0.03, p[2]], [0.19 * s, 0.125 * s, 0.075 * s], [0, 0, k * 0.3]),
        P(
          'sph',
          mix(col, '#1d1838', 0.12),
          [p[0] + k * 0.1 * s, p[1] - 0.17 * s, p[2] - 0.01],
          [0.06 * s, 0.17 * s, 0.03],
          [0, 0, k * 0.35]
        )
      );
    o.push(P('sph', mix(col, '#1d1838', 0.2), p, [0.065 * s, 0.075 * s, 0.075 * s]));
  };
  if (a === 'bow' && hat) bow([0, 3.08, -0.62], 1.7, c3);
  if (a === 'ribbon' && !L.diadem) bow(at(0.78, 0.87, 1.35), 1.05, c3);
  if (a === 'pins') {
    o.push(
      P('star', '#ffd84f', at(0.78, 0.5, 1.2), 0.095, [0, 0.78, 0.2]),
      P('heart', '#ff7f9c', at(0.95, 0.3, 1.2), 0.075, [0, 0.95, 0])
    );
  }
  if (r === 2) {
    o.push(
      P('sph', '#2b2836', [0.99, 2.12, 0.06], [0.07, 0.13, 0.12]),
      ribbon([V(0.99, 2.03, 0.1), V(0.92, 1.8, 0.52), V(0.45, 1.63, 0.9)], 0.018, 0.018, '#2b2836', '#2b2836', {
        seg: 12,
        even: 1,
        dark: 1,
      }),
      P('sph', '#2b2836', [0.44, 1.63, 0.91], 0.05)
    );
  }
  if (L.diadem) {
    const y = 3.21,
      R = 0.36;
    o.push(P(new THREE.TorusGeometry(R, 0.035, 8, 40), GOLD, [0, y, 0.1], 1, [1.38, 0, 0]));
    for (let i = 0; i < 9; i++) {
      const an = (i / 9) * 6.283,
        big = i % 3 === 0;
      const p = [Math.sin(an) * R, y + (big ? 0.13 : 0.08) - Math.cos(an) * 0.07, Math.cos(an) * R + 0.1];
      o.push(
        P('cone', GOLD, p, [0.065, big ? 0.28 : 0.17, 0.035], [0, an, 0]),
        P('sph', big ? c3 : '#ffffff', [p[0], p[1] + (big ? 0.15 : 0.1), p[2]], big ? 0.045 : 0.028)
      );
    }
  }
  return o;
}

// Uzun tutamları omuzların önünden veya arkasından geçir.
function drape(part, fem) {
  const p = part.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = THREE.MathUtils.smoothstep(2.2 - p.getY(i), 0.66, 1.78);
    if (!t) continue;
    const x = p.getX(i),
      z = p.getZ(i);
    const side = THREE.MathUtils.smoothstep(Math.abs(x), 0.5, 0.92);
    p.setXYZ(
      i,
      x * (1 + t * (fem ? 0.17 : 0.28)),
      p.getY(i),
      z + t * side * (0.99 * THREE.MathUtils.smoothstep(z, -0.27, 0.22) - 0.52)
    );
  }
}
export function portrait(L, r, low, face) {
  const hd = new THREE.Group(),
    [skin, sh] = SKINS[L.skin];
  const h = low ? sculpt(L, r, low) : face;
  if (!low) h.position.y = C.y;
  serial = L.seed % 9973;
  Q = low ? 0.42 : 1;
  const strands = hair(L);
  strands.forEach((part) => {
    drape(part, L.fem);
    part
      .translate(0, -C.y, 0)
      .scale(1.046, L.fem ? 1.054 : 1.115, 1.05)
      .translate(0, C.y, 0);
  });
  if (!low) {
    const worn = extras(L, r);
    if (r < 2 && !FLAT.includes(L.style)) for (const part of strands) press(L, part);
    for (const part of [...strands, ...worn]) flowing(part.attributes.position.array, C.y);
    const hairs = [],
      props = [];
    for (const part of [...strands, ...worn]) (part.hasAttribute('fibre') ? hairs : props).push(part);
    const locks = inked(mesh(hairs.map((part) => part.translate(0, -C.y, 0)), silk), true);
    locks.add(castOnto(locks.geometry, shade(skin), [0.03, -0.075, -0.05]));
    locks.name = L.style;
    locks.position.y = C.y;
    finishPieces(props, fabric.metal);
    hd.add(h, locks, inked(mesh(props, textile)));
    hd.scale.set(L.fem ? 0.735 : 0.745, L.fem ? 0.8 : 0.795, 0.791);
    hd.position.y = -C.y * hd.scale.y;
    return hd;
  }
  const ears = [];
  for (const k of [-1, 1]) {
    ears.push(
      P('sph', skin, [k * 0.857, 2.02, -0.02], [0.093, 0.16, 0.1]),
      P('sph', sh, [k * 0.91, 2.02, 0.03], [0.035, 0.088, 0.054])
    );
  }
  const locks = mesh([...ears, ...strands, ...extras(L, r)], toon);
  hd.add(h, locks);
  hd.scale.set((L.fem ? 0.701 : 0.717) * L.face.w, L.fem ? 0.868 : 0.822, 0.788);
  hd.position.y = -C.y * hd.scale.y;
  return hd;
}
