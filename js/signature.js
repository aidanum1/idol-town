// Karina ve Jungkook için, baş merkezi etrafında modellenen iki portre.
import * as T from 'three';
import { mesh, P } from './models.js';
import { SKINS } from './portrait.js';
import { HEADS, NX, NY } from './kafa.js';
import { faceOf } from './faces.js';
import { coiffure } from './coiffure.js';
import { inked } from './textiles.js';
import { LIGHT, castOnto, shade } from './isik.js';

const { sin, cos, PI, sqrt, exp, abs, max, min } = Math;
const rgb = (c) => new T.Color(c);
const bell = (x, w) => exp(-((x / w) ** 2));
const sat = (x) => min(1, max(0, x));
const flat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const skin = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
skin.onBeforeCompile = (s) => {
  s.vertexShader =
    'attribute vec3 calm;varying float vFine;varying vec3 nCalm;varying vec3 nSkin;varying vec3 vViewPosition0;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nnSkin = normalMatrix * normal;vFine = 1. - smoothstep(.13, .24, abs(position.x));nCalm = dot(calm, calm) > .1 ? normalMatrix * calm : nSkin;vViewPosition0 = -(modelViewMatrix * vec4(position, 1.)).xyz;');
  s.fragmentShader =
    'varying float vFine;varying vec3 nCalm;varying vec3 nSkin;varying vec3 vViewPosition0;\n' +
    LIGHT +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 n=normalize(nSkin);
    vec3 V=normalize(vViewPosition0);
    // Büyük gölge kafanın yuvarlağından, hatların gölgesi yüzeyin ondan ayrıldığı yerden gelir.
    vec3 calm=normalize(nCalm);
    vec3 round0=normalize(vec3(calm.x,calm.y*.55+.12,calm.z*1.15));
    outgoingLight=lit(diffuseColor.rgb,round0,V,vec3(.95,.8,.8),.1);
    float key=dot(round0,SUN);
    outgoingLight+=diffuseColor.rgb*vec3(.05,-.012,-.008)*exp(-pow((key-.06)/.12,2.));
    float relief=dot(n,SUN)-dot(calm,SUN);
    float sharp=mix(.3,1.,vFine);
    float dip=smoothstep(.04,.34,-relief)*sharp;
    outgoingLight*=mix(vec3(1.),vec3(.91,.71,.7),dip);
    outgoingLight+=diffuseColor.rgb*vec3(.075,.07,.065)*smoothstep(.04,.2,relief)*sharp;
    outgoingLight+=diffuseColor.rgb*.07*rimOf(n,V);
    #include <opaque_fragment>`
    );
};
const contour = new T.MeshBasicMaterial({ side: T.BackSide, color: '#7c4a55' });
contour.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position+normal*.011;');
};

// Anime gözü: koyu üst yarı, alta doğru parlayan iris, oval göz bebeği ve iki temiz yansıma.
const EYES = {
  brown: ['#3a1a1c', '#b9713f'], hazel: ['#40240f', '#cf9a4b'], gray: ['#2a3048', '#94a6cc'],
  blue: ['#1b2f63', '#62b4ee'], green: ['#17402f', '#74c48d'], violet: ['#33205c', '#a98be6'], dark: ['#23141a', '#7d4a34'],
};
const corneas = {};
const cornea = (lens) => (corneas[lens] ??= new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  uniforms: { inner: { value: rgb(EYES[lens][1]) }, outer: { value: rgb(EYES[lens][0]) } },
  vertexShader: `
    varying vec3 coord;
    varying vec3 direction;
    void main(){
      coord=color;
      direction=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    uniform vec3 inner,outer;
    varying vec3 coord;
    varying vec3 direction;
    float orb(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.9,1.04,length((p-c)/r));}
    void main(){
      vec2 p=coord.xy+direction.xy*.03;
      float lid=coord.z,d=length(p);
      // Üstte kirpik gölgesi, ortada derin renk, altta açılan ışık.
      vec3 white=mix(vec3(.985,.97,.98),vec3(.78,.74,.87),smoothstep(.62,.74,lid));
      vec3 iris=mix(inner*1.12+.03,inner,smoothstep(-.85,-.1,p.y));
      iris=mix(iris,outer,smoothstep(-.15,.55,p.y)*.88);
      iris=mix(iris,mix(inner,vec3(1.,.93,.88),.42),.8*orb(p,vec2(0.,-.66),vec2(.52,.2)));
      iris=mix(iris,outer*.75,smoothstep(.84,.9,d)*.9);
      iris=mix(iris,outer*.32,orb(p,vec2(0.,.04),vec2(.29,.35)));
      iris*=1.-.3*smoothstep(.66,.76,lid);
      vec3 col=mix(iris,white,smoothstep(.97,1.03,d));
      vec2 g=p-direction.xy*.06;
      col=mix(col,vec3(1.),.96*orb(g,vec2(-.3,.36),vec2(.23,.21)));
      col=mix(col,vec3(1.),.7*orb(g,vec2(.33,-.36),vec2(.1,.09)));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
}));

// Yüzeyler, katman sayısı artsa da malzeme başına tek çizimde birleşir.
function surface(nx, ny, point, indexed = false) {
  const stride = nx + 1,
    count = stride * (ny + 1);
  const p = new Float32Array(count * 3),
    c = new Float32Array(count * 3),
    idx = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const n = j * stride + i,
        [x, y, z, color] = point(i / nx, j / ny);
      p[n * 3] = x;
      p[n * 3 + 1] = y;
      p[n * 3 + 2] = z;
      color.toArray(c, n * 3);
      if (i && j) idx.push(n - stride - 1, n - stride, n, n - stride - 1, n, n - 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return indexed ? g : g.toNonIndexed();
}
// Blender'da modellenen temel kafa: kesitler, hatlar, burun, pişmiş gölge ve kulak.
const unpack = (s, As) => new As(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
const COLUMN = Float32Array.from({ length: 513 }, (_, i) => {
  let s = i / 512;
  for (let n = 0; n < 8; n++) s -= (0.4 * s + 0.6 * s ** 3 - i / 512) / (0.4 + 1.8 * s * s);
  return s * NX;
});
const casts = {};
function cast(sex) {
  if (casts[sex]) return casts[sex];
  const h = HEADS[sex],
    rows = unpack(h.rows, Int16Array),
    ears = unpack(h.ear, Int16Array);
  const tall = 0.92 - h.low;
  const row = (y) => {
    const v = min(NY - 0.0001, max(0, ((y - h.low) / tall) * NY)),
      i = (v | 0) * 4,
      t = v - (v | 0),
      at = (n) => (rows[i + n] * (1 - t) + rows[i + 4 + n] * t) / 20000;
    return { w: at(0), f: at(1), c: at(2), p: at(3) + 2 };
  };
  const layer = (data, unit) => (q, y) => {
    const v = min(NY - 0.0001, max(0, ((y - h.low) / tall) * NY)),
      j = v | 0,
      k = min(1, max(0, q)) * 512,
      n = min(511, k | 0),
      u = min(NX - 0.0001, COLUMN[n] + (COLUMN[n + 1] - COLUMN[n]) * (k - n)),
      i = u | 0,
      a = u - i,
      b = v - j,
      o = j * (NX + 1) + i;
    return ((data[o] * (1 - a) + data[o + 1] * a) * (1 - b) + (data[o + NX + 1] * (1 - a) + data[o + NX + 2] * a) * b) / unit;
  };
  return (casts[sex] = {
    ...h,
    row,
    relief: layer(unpack(h.relief, Int16Array), 20000),
    nose: layer(unpack(h.nose, Int16Array), 20000),
    ao: layer(unpack(h.ao, Uint8Array), 255),
    ears: Array.from(ears, (v) => v / 20000),
    earRim: unpack(h.earRim, Uint8Array),
    earFaces: unpack(h.earFaces, Uint16Array),
  });
}
export function sculpt(L, r, key, custom = false) {
  const q0 = faceOf(key, L);
  const f = L.fem,
    face = new T.Group(),
    pigment = [],
    glass = [],
    gems = [];
  const ivory = rgb(custom ? (f ? '#ffdfd9' : '#ffd9c8') : SKINS[L.skin][0]),
    rose = rgb(f ? '#ee8088' : '#d97862'),
    warm = rgb('#a03952');
  const TINT = { pink: '#d0647c', peach: '#d07658', gold: '#b3802f', brown: '#8f5745', silver: '#8f8fb4', violet: '#8c66b0' };
  const shadow = rgb(f && L.shadow ? TINT[L.shadow] : f ? '#bd6f66' : '#85483f');
  const ink = rgb(f ? '#2a1326' : '#261225'),
    mid = rgb('#884050');
  // Anime oranları: gözler büyük ve alçakta, burun ile ağız küçük. Kişisel farklar yumuşatılır.
  const base = cast(f ? 'f' : 'm');
  const center = (f ? 0.347 : 0.35) + (q0.gap - 0.36) * 0.7,
    ey = base.ey,
    w = (f ? 0.203 : 0.183) * (1 + (q0.eyeW - 1) * 0.7);
  const tall = 1 + (q0.eyeH - 1) * 0.65,
    h = (f ? 0.114 : 0.078) * tall,
    lift = (f ? 0.03 : 0.02) + q0.tilt * 1.05,
    mouthY = base.mouth,
    tipY = base.tip - q0.noseL * 0.4,
    lipH = 1 + (q0.lipH - 1) * 0.7;
  // Kişisel farklar temel kafayı yumuşakça gerer.
  const jaw = (y) =>
    1 +
    (q0.wide - 1) * 0.6 +
    0.45 * max(q0.jaw, -0.08) * bell(y - mouthY + 0.02, 0.22) +
    0.45 * max(q0.chin, -0.05) * bell(y - base.low - 0.1, 0.1);
  /** Yüz yüzeyi. plain: hatlar olmadan, yalnız kafanın yuvarlağı (gölge bununla karşılaştırılır). */
  function depth(x, y, q = base.row(y), plain = false) {
    const ax = abs(x),
      round = q.c + (q.f - q.c) * sqrt(max(0, 1 - min(1, ax / (jaw(y) * q.w)) ** q.p));
    if (plain) return round;
    const m = y - mouthY,
      up = y + q0.noseL * 0.4 * sat((ey - y) / 0.2);
    return (
      round +
      base.relief(ax / q.w, y) +
      base.nose(ax / (q.w * q0.noseW), up) * (1 + 0.7 * (q0.noseH - 1)) +
      0.012 * q0.bones * bell(ax - 0.36, 0.15) * bell(y - ey + 0.19, 0.12) +
      (lipH - 1) * (0.022 * bell(ax, 0.1) * bell(m - 0.022, 0.026) + 0.034 * bell(ax, 0.09) * bell(m + 0.034, 0.032))
    );
  }
  // Boya katmanları tenin kendi rengini çarpar; açık ve koyu tende aynı sıcaklıkta kalır.
  const tint = (c, r1, g1, b1, k) => {
    if (k < 0.004) return;
    c.r = min(1, c.r * (1 + (r1 - 1) * k));
    c.g = min(1, c.g * (1 + (g1 - 1) * k));
    c.b = min(1, c.b * (1 + (b1 - 1) * k));
  };
  function paint(c, x, y, q) {
    const ax = abs(x),
      dx = ax - center,
      m = y - mouthY,
      edge = ax / (jaw(y) * q.w),
      s = f ? 1 : 0.62;
    // Alın: ortada ılık ışık, saç dibine doğru şeftali, sonra morumsu gölge.
    tint(c, 1.05, 1.07, 1.08, 0.6 * bell(x, 0.34) * bell(y - 0.2, 0.2));
    tint(c, 1, 0.86, 0.8, 0.5 * sat((y - 0.24) / 0.4));
    tint(c, 0.88, 0.74, 0.86, 0.6 * sat((y - 0.42) / 0.3));
    // Şakaktan çeneye dönen kenar: önce mercan, en dışta serin leylak.
    tint(c, 1, 0.8, 0.74, 0.5 * sat((edge - 0.62) / 0.3));
    tint(c, 0.86, 0.72, 0.9, 0.35 * sat((edge - 0.86) / 0.14));
    // Göz çukuru: kapakta gül kurusu, iç köşede sıcak kahve, dış köşede erik.
    tint(c, 0.97, 0.7, 0.7, 0.6 * s * bell(dx, 0.2) * bell(y - ey - h - 0.035, 0.05));
    tint(c, 0.9, 0.7, 0.66, 0.5 * bell(ax - 0.13, 0.05) * bell(y - ey - 0.05, 0.1));
    tint(c, 0.92, 0.66, 0.78, 0.5 * s * bell(dx - w * 0.95, 0.07) * bell(y - ey - lift, 0.07));
    // Göz altı: açık dolgun bant, altında ince serin geçiş.
    tint(c, 1.05, 1.07, 1.06, bell(dx, 0.15) * bell(y - ey + h + 0.02, 0.022));
    tint(c, 0.95, 0.8, 0.86, 0.45 * bell(dx, 0.17) * bell(y - ey + h + 0.07, 0.028));
    // Yanak: geniş şeftali, içinde gül, elmacığın tepesinde ışık.
    tint(c, 1, 0.8, 0.7, 0.5 * s * bell(dx - 0.05, 0.22) * bell(y - ey + 0.23, 0.12));
    tint(c, 1, 0.6, 0.63, (f ? 0.42 : 0.16) * bell(dx - 0.05, 0.14) * bell(y - ey + 0.215, 0.06));
    tint(c, 1.05, 1.09, 1.08, 0.4 * bell(dx - 0.12, 0.09) * bell(y - ey + 0.15, 0.03));
    // Burun: sırtta ışık, yanlarda sıcak gölge, uçta ve kanatlarda pembe, tabanda koyu.
    tint(c, 1.05, 1.1, 1.1, 0.4 * bell(x + 0.006, 0.022) * bell(y + 0.29, 0.12));
    tint(c, 0.97, 0.79, 0.75, 0.22 * bell(ax - 0.062, 0.03) * bell(y + 0.33, 0.12));
    tint(c, 1, 0.7, 0.68, 0.45 * bell(ax, 0.075) * bell(y - tipY + 0.005, 0.038));
    tint(c, 1.05, 1.16, 1.14, bell(x + 0.012, 0.018) * bell(y - tipY - 0.018, 0.014));
    tint(c, 0.86, 0.56, 0.58, 0.75 * bell(ax, 0.06 * q0.noseW) * bell(y - tipY + 0.052, 0.015));
    // Dudak çevresi: üstte ışıklı kenar, dışta yayılan pembe, altta serin gölge.
    tint(c, 1, 0.78, 0.77, 0.7 * bell(ax, 0.17) * bell(m, 0.075));
    tint(c, 1.04, 1.12, 1.1, 0.85 * bell(ax - 0.04, 0.04) * bell(m - 0.06 * lipH, 0.011));
    tint(c, 0.9, 0.7, 0.74, 0.7 * bell(ax, 0.085) * bell(m + 0.092, 0.018));
    // Çene: ucunda ışık ve hafif gül, altına doğru mercan ve leylak.
    tint(c, 1, 0.82, 0.8, 0.5 * bell(x, 0.17) * bell(m + 0.21, 0.07));
    tint(c, 1.04, 1.07, 1.06, 0.7 * bell(x + 0.02, 0.07) * bell(m + 0.18, 0.03));
    tint(c, 0.9, 0.72, 0.8, 0.8 * sat((base.low + 0.09 - y) / 0.1));
    // Blender'da pişirilen ortam gölgesi.
    tint(c, 0.86, 0.58, 0.62, sat((0.97 - base.ao(ax / q.w, y)) * 1.5));
  }
  const shell = (plain) => surface(
    136,
    136,
    (u, v) => {
      const y = base.low + (0.92 - base.low) * v,
        s = 2 * u - 1,
        a = PI * (0.34 * s + 0.66 * s ** 3), // köşeler yüzün ortasında sık
        q = base.row(y),
        x = q.w * jaw(y) * sin(a),
        dx = abs(x) - center;
      const z = cos(a) > 0 ? depth(x, y, q, plain) : q.c + cos(a) * (q.f - q.c);
      const c = ivory.clone();
      if (cos(a) > 0 && !plain) {
        paint(c, x, y, q);
        if (f && L.shadow) c.lerp(shadow, 0.2 * bell(dx, 0.2) * bell(y - ey - h, 0.055));
      }
      return [x, y, z, c];
    },
    true
  );
  const head = shell(false);
  head.setAttribute('calm', shell(true).attributes.normal);
  const skull = new T.Mesh(head, skin);
  skull.add(new T.Mesh(head, contour));
  // Çenenin boyna düşen gölgesi.
  skull.add(castOnto(head, shade(ivory), [0.05, -0.2, -0.26]));
  skull.castShadow = true;
  face.add(skull);
  const line = (x, y, color, dx, dy, dz = 0.006) =>
    pigment.push(P(new T.SphereGeometry(1, 12, 9), color, [x, y, depth(x, y) + dz], [dx, dy, 0.005]));
  const upper = (t) => ey + lift * t + h * max(0, 1 - t * t) ** 0.62 * (1 - 0.1 * t);
  const lower = (t) => ey + lift * t - h * (f ? 0.76 : 0.7) * max(0, 1 - t * t) ** 0.8 * (1 + 0.16 * t);
  for (const k of [-1, 1]) {
    // Açıkta kalan kornea bir kubbe. İrisin merkezi kapak eğiminden bağımsız.
    const dome = (t, y) => depth(center + w * t, y) + 0.006 + 0.03 * max(0, 1 - t * t) * max(0, 1 - ((y - ey) / 0.2) ** 2);
    glass.push(
      surface(68, 25, (u, v) => {
        const t = 2 * u - 1,
          x = center + t * w,
          y = lower(t) * (1 - v) + upper(t) * v;
        const rad = (f ? 0.128 : 0.103) * (0.55 + 0.45 * tall);
        const coord = new T.Vector3((k * (t * w + 0.014)) / rad, (y - ey - (f ? 0.022 : 0.016)) / (rad * (f ? 1.14 : 1.06)), v);
        return [k * x, y, dome(t, y), coord];
      })
    );
    // Kapağın dış hattı göz yuvasına doğru yumuşar.
    for (const top of [true, false]) {
      const edge = top ? upper : lower;
      pigment.push(
        surface(68, 8, (u, v) => {
          const t = u * 2 - 1,
            x = center + t * w,
            y0 = edge(t);
          const y = y0 + (top ? 0.03 : -0.016) * v * (1 - t * t);
          const z = depth(x, y) + 0.002 + (dome(t, y0) - depth(x, y0) - 0.001) * (1 - v) ** 2;
          const c = top ? shadow.clone().lerp(ivory, 0.5 + 0.5 * v) : ivory.clone();
          return [k * x, y, z, c];
        })
      );
    }
    // İnce, dış köşeye doğru uzayan eyeliner.
    pigment.push(
      surface(80, 3, (u, v) => {
        const t = -1.06 + u * (f ? 2.44 : 2.2),
          s = max(-1, min(t, 1)),
          x = center + w * t;
        const y0 = upper(s) + max(t - 1, 0) * (f ? 0.17 : 0.07) - max(-1 - t, 0) * 0.12;
        const width = (f ? 0.056 : 0.036) * min(1, u * 3.2) ** 0.9 * min(1, (1 - u) * 3.6) ** 0.9 * (0.62 + u * 0.55);
        const y = y0 + (v - 0.46) * width;
        const z = t < 1 ? dome(t, y0) + 0.006 : depth(x, y) + 0.016;
        return [k * x, y, z, ink];
      })
    );
    pigment.push(
      surface(56, 2, (u, v) => {
        const t = 0.1 + u * 0.88,
          x = center + w * t,
          y = lower(t);
        return [k * x, y - (v - 0.3) * 0.012 * sin(PI * (0.15 + 0.8 * u)), dome(t, y) + 0.004, mid.clone().lerp(ink, u)];
      })
    );
    // Dış köşede üç kalın, sade kirpik.
    if (f)
      for (let n = 0; n < 3; n++) {
        const t = 0.5 + n * 0.21,
          size = 0.056 + n * 0.014;
        pigment.push(
          surface(10, 3, (u, v) => {
            const x = center + t * w + u * size * (0.55 + 0.2 * n),
              y = upper(t) + 0.008 + u * size * (0.8 - 0.22 * n) + 0.018 * u * u + (v - 0.5) * 0.034 * (1 - u) ** 0.8;
            return [k * x, y, dome(t, upper(t)) + 0.008, ink];
          })
        );
      }
    // Kaşlar ve üst göz kapağı kıvrımı.
    const brow = rgb('#3a2230').lerp(rgb(L.hair), 0.42);
    pigment.push(
      surface(48, 5, (u, v) => {
        const t = 2 * u - 1,
          x = center + 0.01 + 0.185 * t;
        const y =
          ey +
          h +
          (f ? 0.098 : 0.078) +
          ((f ? 0.034 : 0.018) + q0.arch * 0.8) * sin(PI * u ** 0.85) +
          t * (0.004 + q0.tilt * 0.6) +
          (v - 0.5) * (f ? 0.018 : 0.029) * (1 + (q0.browW - 1) * 0.8) * (1 - 0.85 * u ** 2.2) * min(1, u * 7 + 0.3);
        return [k * x, y, depth(x, y) + 0.008, brow.clone().lerp(ivory, 0.3 * (1 - u) ** 3)];
      })
    );
    pigment.push(
      surface(56, 2, (u, v) => {
        const t = 1.5 * u - 0.72,
          x = center + t * w;
        const y = upper(t) + 0.04 + 0.01 * q0.lid + 0.008 * (v - 0.5) * sin(PI * u);
        return [k * x, y, depth(x, y) + 0.006, rgb('#b4505f').lerp(ivory, 1 - (0.35 + 0.5 * q0.lid))];
      })
    );
    if (f && (r === 2 || L.gem || L.stars)) {
      for (let j = 0; j < 10; j++) {
        const x = 0.496 + 0.118 * sin(j * 1.82),
          y = ey - 0.112 + 0.039 * cos(j * 4.1) + (0.043 * j) / 10;
        line(k * x, y, '#fff6dc', 0.003 + (j % 3) * 0.001, 0.003 + (j % 3) * 0.001);
      }
    }
  }
  // Burun delikleri: tabanda iki küçük, yumuşak gölge.
  for (const k of [-1, 1]) line(k * 0.026 * q0.noseW, tipY - 0.045, ivory.clone().lerp(warm, 0.62), 0.0125, 0.0055, 0.002);
  if (q0.dimple) for (const k of [-1, 1]) line(k * 0.225, mouthY + 0.015, ivory.clone().lerp(warm, 0.35), 0.006, 0.02);
  for (const [x, y] of q0.moles) line(x, y, '#5a3036', 0.0115, 0.011, 0.004);
  if (q0.freckle)
    for (let i = 0; i < 54; i++) {
      const a = (i * 0.618) % 1,
        x = (a - 0.5) * 1.16,
        y = -0.285 - 0.05 * sin(i * 2.4) - 0.045 * cos(i * 5.1) + 0.03 * cos(x * 6);
      line(x, y, ivory.clone().lerp(rgb('#a4603f'), 0.45 + 0.3 * ((i * 0.37) % 1)), 0.0055 + 0.003 * ((i * 0.71) % 1), 0.005, 0.0015);
    }
  // Dudak çizgisi ve dudak üzerinde kırılan ışık.
  const LIPS = { red: '#c0212f', rose: '#d2566a', coral: '#e06a58', nude: '#d07c70' };
  const lip = rgb(LIPS[L.lip] ?? LIPS.rose).lerp(rgb(f ? '#f0607c' : '#e8877a'), 0.35).lerp(ivory, f ? 0.1 : 0.42),
    core = lip.clone().lerp(rgb('#a8234a'), f ? 0.45 : 0.3),
    glow = lip.clone().lerp(rgb('#ffd3d3'), f ? 0.5 : 0.36);
  const mw = (f ? 0.152 : 0.152) * (1 + (q0.lipW - 1) * 0.9);
  // Ağız aralığı ortada hafif iner, köşelerde yukarı kıvrılır.
  const mouth = (t) => mouthY + (0.02 + 0.9 * q0.smile) * abs(t) ** 2.4 - 0.007 * bell(t, 0.17) + 0.003 * bell(abs(t) - 0.42, 0.2);
  // Üst dudak: iki tepe ve ortada aşk yayı. Alt dudak: ortası dolgun tek kavis.
  const rim = (t, top) =>
    top
      ? 0.05 * (1 - abs(t) ** 1.7) ** 1.05 * (1 - (0.24 + 0.14 * q0.bow) * bell(t, 0.15)) * (1 + 0.1 * bell(abs(t) - 0.27, 0.14))
      : -0.066 * (1 - abs(t) ** 2.3) ** 0.95 * (1 + 0.06 * bell(abs(t) - 0.24, 0.2));
  const lipSize = lipH * (f ? 1 : 0.8);
  for (const top of [true, false])
    pigment.push(
      surface(72, 18, (u, v) => {
        const t = 2 * u - 1,
          x = t * mw,
          body = 1 - t * t;
        const y = mouth(t) + v * lipSize * rim(t, top);
        const z = depth(x, y) + 0.003 + (top ? 0.012 : 0.019) * lipSize * body * sin(min(1, 0.12 + v * 0.88) * PI);
        // İçten dışa: koyu öz, canlı orta ton, tene karışan yumuşak kenar.
        const c = core.clone().lerp(lip, sat(v / 0.42) ** 0.8);
        if (top) c.lerp(core, 0.2 * (1 - v));
        c.lerp(glow, (top ? 0.4 : 0.85) * bell(abs(t) - (top ? 0.24 : 0.13), top ? 0.17 : 0.27) * bell(v - (top ? 0.72 : 0.45), 0.2));
        c.lerp(core, 0.35 * abs(t) ** 4);
        if (!top) c.lerp(core, 0.22 * bell(v - 0.92, 0.12));
        c.lerp(ivory, (f ? 0.5 : 0.75) * sat((v - 0.86) / 0.14) ** 1.6);
        return [x, y, z, c];
      })
    );
  pigment.push(
    surface(60, 3, (u, v) => {
      const t = u * 2 - 1,
        x = t * mw * 1.05,
        y = mouth(t) + 0.0095 * (v - 0.45) * (1 - t * t) ** 0.5 * (1 + 0.5 * bell(t, 0.2));
      return [x, y, depth(x, y) + 0.009 + 0.01 * (1 - t * t), rgb(f ? '#6f1f35' : '#6d2f35')];
    })
  );
  const silver = '#e5deef';
  for (const k of [-1, 1]) {
    const at = base.row(ey - 0.1),
      side = at.w * jaw(ey - 0.1) - 0.035,
      n = base.earFaces.length,
      pos = new Float32Array(n * 3),
      tone = new Float32Array(n * 3),
      c = new T.Color();
    for (let i = 0; i < n; i++) {
      // Aynalanan kulakta üçgen yönü çevrilir.
      const v = base.earFaces[k > 0 ? i : i - (i % 3) + 2 - (i % 3)],
        rim = base.earRim[v] / 255;
      pos.set([k * (side + base.ears[v * 3]), base.ears[v * 3 + 1], base.ears[v * 3 + 2]], i * 3);
      c.copy(ivory);
      tint(c, 0.94, 0.62, 0.62, 0.85 * bell(rim - 0.45, 0.24));
      tint(c, 1, 0.84, 0.82, 0.5);
      c.toArray(tone, i * 3);
    }
    const ear = new T.BufferGeometry();
    ear.setAttribute('position', new T.BufferAttribute(pos, 3));
    ear.setAttribute('color', new T.BufferAttribute(tone, 3));
    ear.computeVertexNormals();
    gems.push(ear);
    if (!custom) continue;
    const gold = f && r === 3 ? '#ffdb96' : silver;
    gems.push(P('sph', gold, [k * 0.847, -0.373, 0.227], 0.036));
    if (f) {
      const len = r === 3 ? 0.39 : 0.213;
      gems.push(
        P('cyl', gold, [k * 0.847, -0.375 - len * 0.5, 0.227], [0.009, len, 0.009]),
        P(new T.OctahedronGeometry(1), r === 3 ? '#bf1947' : '#bda4f9', [k * 0.847, -0.39 - len, 0.227], [0.045, 0.083, 0.045])
      );
      for (let j = 0; j < 3; j++) gems.push(P('sph', gold, [k * 0.847, -0.381 - (len * j) / 3, 0.227], 0.016));
    } else {
      for (let j = 0; j < 2; j++)
        gems.push(
          P(
            new T.TorusGeometry(0.063 - 0.011 * j, 0.011, 8, 28),
            silver,
            [k * (0.889 + j * 0.023), -0.407 + j * 0.058, 0.21 - j * 0.091],
            1,
            [0, k * 0.94, 0]
          )
        );
    }
  }
  if (custom && !f && r !== 0) {
    for (const x of [0.474, 0.513]) line(-x, 0.086, '#fffdf8', 0.012, 0.014, 0.019);
  }
  face.add(mesh(glass, cornea(L.lens === 'brown' && !f ? 'dark' : L.lens)), mesh(pigment, flat), mesh(gems, skin));
  face.scale.y = 1 + 0.4 * q0.long;
  return face;
}
const HAIR_CAST = [0.03, -0.075, -0.05];
export function signaturePortrait(L, r, key) {
  const head = new T.Group();
  head.name = L.fem ? 'Karina' : 'Jungkook';
  head.scale.set(L.fem ? 0.735 : 0.745, L.fem ? 0.8 : 0.795, 0.791);
  const hair = inked(coiffure(L, r), true);
  hair.add(castOnto(hair.geometry, shade(L.fem ? '#ffdfd9' : '#ffd9c8'), HAIR_CAST));
  head.add(sculpt(L, r, key, true), hair);
  if (r === 2) {
    const path = new T.CatmullRomCurve3(
      [
        [0.931, -0.166, 0.127],
        [0.87, -0.443, 0.48],
        [0.564, -0.572, 0.838],
        [0.415, -0.602, 0.903],
      ].map((p) => new T.Vector3(...p))
    );
    head.add(
      mesh(
        [
          P(new T.TubeGeometry(path, 28, 0.012, 8, false), '#211f2a'),
          P('sph', '#262631', [0.408, -0.602, 0.903], [0.058, 0.043, 0.039]),
        ],
        skin
      )
    );
  }
  return head;
}
