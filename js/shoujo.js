// Boyutlar model uzayında. Y yukarı, +Z ön. Profiller tepeden aşağıya
// [yükseklik, yarı genişlik, yarı derinlik, öne kayma] sırasını kullanır.
import * as T from 'three';
import { P, mesh } from './models.js';
import { portrait, SKINS } from './portrait.js';
import { signaturePortrait, sculpt } from './signature.js';
import { textile, inked, finishPieces, bindFabric, fabric } from './textiles.js';
import { tailoredLook, seam } from './tailoring.js';
import { wardrobe } from './wardrobe.js';
import { BODIES, NA, NY } from './govde.js';

// Blender'da modellenen vücutlar: kesitler, kas ve kemik kabartması, el.
const unpack = (s, As) => new As(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
const anatomy = ([sex, scale]) => {
  const b = BODIES[sex],
    relief = {};
  for (const [part, { top, end, data }] of Object.entries(b.relief)) {
    const grid = unpack(data, Int16Array);
    relief[part] = (an, y) => {
      if (y > top || y < end) return 0;
      const v = Math.min(NY - 1e-4, ((top - y) / (top - end)) * NY),
        u = (((an / (2 * Math.PI)) % 1) + 1) % 1 * NA,
        i = Math.floor(v),
        j = Math.floor(u) % NA,
        n = (j + 1) % NA,
        s = u - Math.floor(u),
        t = v - i,
        o = i * NA;
      return ((grid[o + j] * (1 - s) + grid[o + n] * s) * (1 - t) + (grid[o + NA + j] * (1 - s) + grid[o + NA + n] * s) * t) / 6000;
    };
  }
  return { ...b, scale, relief, hand: { points: Array.from(unpack(b.hand.points, Int16Array), (v) => v / 6000), faces: unpack(b.hand.faces, Uint16Array) } };
};
const [WOMAN, MAN] = [['f', 0.257], ['m', 0.268]].map(anatomy);
// Kasaba dansçılarının sade gövdesi.
const BASES = {
  female: {
    shoulder: 1.09,
    hip: 0.443,
    arm: 0.258,
    neck: 0.323,
    scale: 0.257,
    torso: [
      [10.62, 0.377, 0.353],
      [10.39, 0.722, 0.412],
      [10.215, 1.135, 0.46],
      [9.72, 0.96, 0.595, 0.054],
      [9.34, 0.89, 0.602, 0.055],
      [8.87, 0.775, 0.5],
      [8.16, 0.705, 0.45],
      [7.69, 0.803, 0.515],
      [7.17, 0.947, 0.57],
      [6.67, 0.93, 0.55],
      [6.25, 0.81, 0.46],
    ],
  },
  male: {
    shoulder: 1.26,
    hip: 0.46,
    arm: 0.32,
    neck: 0.387,
    scale: 0.268,
    torso: [
      [10.64, 0.435, 0.425],
      [10.397, 0.83, 0.437],
      [10.21, 1.271, 0.506],
      [9.72, 1.21, 0.625, 0.021],
      [9.34, 1.15, 0.61, 0.018],
      [8.87, 1.05, 0.55],
      [8.16, 0.92, 0.506],
      [7.69, 0.924, 0.51],
      [7.17, 0.96, 0.54],
      [6.67, 0.963, 0.54],
      [6.25, 0.87, 0.472],
    ],
  },
};
const sides = [-1, 1],
  ink = '#242033',
  pearl = '#fff9f1';
const tint = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
const ring = (y, w, d, z, angle, fold) => [w * Math.sin(angle) * fold, y, z + d * Math.cos(angle) * fold];

// Kapalı kesitler ve öne oturan kumaş panelleri için ortak yüzey.
function surface(rows, cols, point, color, smoothJoin = false) {
  const xyz = [],
    rgb = [],
    idx = [],
    c = new T.Color();
  for (let i = 0; i < rows; i++)
    for (let j = 0; j <= cols; j++) {
      const t = j / cols;
      xyz.push(...point(i, t));
      c.set(typeof color === 'function' ? color(i, t) : color);
      rgb.push(c.r, c.g, c.b);
      if (i && j) {
        const b = i * (cols + 1) + j,
          a = b - cols - 1;
        idx.push(a - 1, b - 1, a, a, b - 1, b);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (smoothJoin) {
    const a = new T.Vector3(),
      b = new T.Vector3();
    const { position, normal } = g.attributes;
    for (let row = 0; row < rows; row++) {
      const first = row * (cols + 1),
        last = first + cols;
      if (a.fromBufferAttribute(position, first).distanceToSquared(b.fromBufferAttribute(position, last)) > 1e-10) continue;
      a.fromBufferAttribute(normal, first).add(b.fromBufferAttribute(normal, last)).normalize();
      for (const j of [first, last]) normal.setXYZ(j, a.x, a.y, a.z);
    }
  }
  const out = g.toNonIndexed();
  out.userData.sheet = true;
  return out;
}
function shell(rows, color, folds = 0, segments = 24) {
  return surface(
    rows.length,
    folds ? 80 : segments,
    (i, t) => {
      const [y, w, d = w, z = 0] = rows[i],
        a = 2 * Math.PI * t;
      return ring(y, w, d, z, a, 1 + ((folds * i) / (rows.length - 1)) * Math.cos(16 * a));
    },
    color
  );
}
function section(profile, y) {
  const n = profile.findIndex((row) => row[0] <= y);
  if (n <= 0) return profile[n === 0 ? 0 : profile.length - 1];
  const a = profile[n - 1],
    b = profile[n];
  return [y, ...[1, 2, 3].map((k) => T.MathUtils.lerp(a[k] ?? 0, b[k] ?? 0, (a[0] - y) / (a[0] - b[0])))];
}
// Kesitler arasında taşma yapmayan yumuşak eğri (tekdüze kübik).
function smoothRows(rows) {
  const n = rows.length,
    y = rows.map((q) => q[0]),
    fit = [1, 2, 3].map((c) => {
      const v = rows.map((q) => q[c] ?? (c === 2 ? q[1] : 0)),
        d = v.slice(1).map((x, i) => (x - v[i]) / (y[i + 1] - y[i] || -1e-4));
      const m = v.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
      return { v, m };
    });
  return (h) => {
    let i = 0;
    while (i < n - 2 && y[i + 1] > h) i++;
    const step = y[i + 1] - y[i] || -1e-4,
      t = T.MathUtils.clamp((h - y[i]) / step, 0, 1),
      a = t * t * (3 - 2 * t);
    return { i, t, q: fit.map(({ v, m }) => v[i] * (1 - a) + v[i + 1] * a + step * (t * (1 - t) ** 2 * m[i] - t * t * (1 - t) * m[i + 1])) };
  };
}
const bump = (x, w) => Math.exp(-((x / w) ** 2));
const crease = (s, w) => bump(s, w) - 0.79 * bump(s + 0.95 * w, 0.56 * w);
/** Ayrıntılı kumaş kabuğu: kesitleri sıklaştırır, kıvrımları hem biçime hem gölgeye işler. */
function draped(rows, color, fold, { cols = 72, step = 0.055, lift = 0 } = {}) {
  const at = smoothRows(rows),
    levels = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const n = Math.max(1, Math.ceil((rows[i][0] - rows[i + 1][0]) / step));
    for (let j = 0; j < n; j++) levels.push([rows[i][0] + ((rows[i + 1][0] - rows[i][0]) * j) / n, i, j / n]);
  }
  levels.push([rows.at(-1)[0], rows.length - 2, 1]);
  const a = new T.Color();
  const g = surface(
    levels.length,
    cols,
    (i, t) => {
      const y = levels[i][0],
        an = 2 * Math.PI * t,
        [w, d, z] = at(y).q,
        k = fold(an, y) + lift;
      return [(w + k) * Math.sin(an), y, z + (d + k) * Math.cos(an)];
    },
    (i, t) => {
      const [y, row] = levels[i];
      a.set(typeof color === 'function' ? color(row, t, y) : color);
      return a.multiplyScalar(1 + T.MathUtils.clamp(fold(2 * Math.PI * t, y) * 4.4, -0.32, 0.13));
    },
    true
  );
  g.userData.wrap = (rows[0][1] + rows.at(-1)[1]) / 2 || 0.5;
  return g;
}
const CLOTH = { knit: 'knit', denim: 'denim', overall: 'denim', gown: 'satin', dress: 'satin', disco: 'satin', royal: 'satin', hanbok: 'satin', bomber: 'satin', runway: 'wool',
  leather: 'vinyl', racer: 'vinyl', cyber: 'vinyl', pirate: 'vinyl', puffer: 'vinyl', hoodie: 'jersey', jersey: 'jersey', track: 'jersey', varsity: 'jersey', cheer: 'jersey', sailor: 'jersey' };
/** Üçgen üçgen malzeme seçer: ten, metal, iplik ya da giysinin kendi kumaşı. */
function dress(parts, main, L) {
  const [skin, shade] = SKINS[L.skin].map((c) => new T.Color(c));
  const near = (c, x, y, z) => Math.abs(c.r - x) + Math.abs(c.g - y) + Math.abs(c.b - z) < 0.004;
  for (const g of parts) {
    if (g.hasAttribute('tailoring')) continue;
    const shaped = g.userData.sheet;
    let kind = g.userData.kind ?? main;
    if (!shaped) {
      g.computeBoundingSphere();
      if (g.boundingSphere.radius < 0.13) kind = fabric.metal;
    }
    bindFabric(g, kind, g.userData.wrap ?? 0);
    const c = g.attributes.color,
      m = g.attributes.tailoring;
    for (let i = 0; i < c.count; i += 3) {
      let n = 0;
      for (let j = i; j < i + 3; j++) if (near(skin, c.getX(j), c.getY(j), c.getZ(j)) || near(shade, c.getX(j), c.getY(j), c.getZ(j))) n++;
      if (n > 1) for (let j = i; j < i + 3; j++) m.setZ(j, fabric.skin);
    }
  }
}
function suit(L, r, base, low) {
  const { kind, fem } = L,
    [a, b, trim] = L.pal,
    [skin, shadow] = SKINS[L.skin];
  const dark = tint(a, ink, 0.48),
    metal = r === 3 && !L.title ? trim : '#e1dced';
  const is = (...names) => names.includes(kind);
  const gown = is('gown'),
    skirt =
      fem && !L.shorts && is('gown', 'dress', 'royal', 'hanbok', 'sailor', 'cheer', 'tweed', 'pirate', 'blazer', 'varsity', 'disco');
  const soft = is('bomber', 'hoodie', 'puffer', 'knit', 'varsity', 'track', 'flannel', 'jersey');
  const tailored = is('blazer', 'trench', 'denim', 'tweed', 'suit', 'tux', 'leather', 'pirate', 'disco', 'flannel', 'racer');
  const formal = is('tux', 'suit', 'blazer', 'trench'),
    uniform = is('military', 'chef', 'royal', 'pirate');
  const sleeveless = is('gown', 'dress', 'cheer', 'jersey', 'disco') || L.diadem;
  const hem = skirt ? 7.68 : is('trench', 'tux') ? 5.45 : soft ? 6.67 : formal ? 6.26 : 7.04;
  const bulk = is('puffer') ? 0.21 : soft ? 0.125 : tailored ? 0.075 : 0.025;
  const top = base.torso.filter(([y]) => y > hem);
  top.push(section(base.torso, hem));
  const profile = top.map(([y, w, d, z], i) => {
    const extra = i === 0 ? 0 : bulk + (formal ? 0.122 * T.MathUtils.smoothstep(7.78 - y, 0, 1.38) : 0);
    return [y, w + extra, d + extra, z ?? 0];
  });
  if (hem < 6) profile.push([hem, 1.196, 0.795, 0]);
  const torso = [],
    arms = [],
    legs = [];
  // Koltuk altı, bel ve göğüs hizasında kumaşın çekiştiği yerler.
  const stiff = is('puffer') ? 0 : is('gown', 'dress', 'cheer') ? 0.42 : formal || uniform ? 0.62 : is('leather', 'cyber', 'racer') ? 1.05 : is('hoodie', 'track', 'jersey') ? 1.25 : 0.9;
  const fold = low
    ? () => 0
    : (an, y) => {
        const u = Math.sin(an),
          l = Math.abs(u),
          fade = T.MathUtils.smoothstep(10.32 - y, 0, 0.55) * (is('gown', 'dress') ? T.MathUtils.smoothstep(9.9 - y, 0, 0.25) : 1);
        if (is('puffer')) return fade * (0.075 * Math.abs(Math.sin(((9.69 - y) * Math.PI) / 0.56)) ** 0.6 + 0.01 * Math.sin(an * 11 + y * 5) - 0.03);
        const arm = y - 9.47 + 0.59 * (1 - l) + 0.109 * u,
          pull = y - 7.83 - 0.74 * (1 - l) - 0.089 * u;
        let h = bump(l - 0.721, 0.216) * (0.055 * crease(arm, 0.133) + 0.034 * crease(arm - 0.216, 0.091));
        h += bump(l - 0.622, 0.341) * (0.055 * crease(pull, 0.123) + 0.03 * crease(pull + 0.366, 0.157));
        h += bump(y - 8.09, 0.62) * Math.sin(13 * y - 5.56 * l + 1.53 * u + 1.2 * Math.sin(y * 4.3 + u)) * (0.006 + 0.016 * l);
        h += 0.007 * Math.cos(9 * an + 2.86 * y) * bump(y - 9.2, 0.62);
        if (hem < 7.2) h += 0.02 * Math.sin(5 * an + 0.7 * Math.sin(3 * an)) * T.MathUtils.smoothstep(7.5 - y, 0, 1.1);
        return Math.max(h * stiff * fade, 0.012 - Math.max(bulk, 0.05)) + base.relief.torso(an, y) * (bulk < 0.05 ? 1 : 0.3);
      };
  let smooth = null;
  const pt = (x, y, dz = 0.028) => {
    if (low) {
      const [, w, d, z] = section(profile, y);
      return [x, y, z + dz + d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2))];
    }
    const [w, d, z] = (smooth ??= smoothRows(profile))(y).q,
      an = Math.asin(T.MathUtils.clamp(x / w, -0.995, 0.995));
    return [x, y, z + dz + (d + fold(an, y)) * Math.cos(an)];
  };
  const panel = (color, y1, y2, left, right, dz = 0.025) =>
    torso.push(
      surface(
        low ? 17 : 49,
        low ? 8 : 14,
        (i, t) => {
          const v = i / (low ? 16 : 48);
          return pt(T.MathUtils.lerp(left(v), right(v), t), T.MathUtils.lerp(y1, y2, v), dz);
        },
        color
      )
    );
  const strip = (color, y1, y2, x, width, dz) =>
    panel(
      color,
      y1,
      y2,
      (v) => x(v) - width,
      (v) => x(v) + width,
      dz
    );
  const band = (y1, y2, color) => {
    if (!low) {
      const rib = soft && y1 - y2 > 0.15 && y1 < 8.6;
      const g = draped(
        [y1, (y1 + y2) / 2, y2].map((y) => [y, ...(smooth ??= smoothRows(profile))(y).q]),
        color,
        (an, y) => fold(an, y) + (rib ? 0.007 * Math.sin(an * 74) : 0),
        { cols: rib ? 222 : 72, lift: 0.024 }
      );
      torso.push(g);
      return;
    }
    torso.push(
      shell(
        [y1, y2].map((y) => {
          const [, w, d, z] = section(profile, y);
          return [y, w + 0.022, d + 0.022, z];
        }),
        color
      )
    );
  };
  const pin = (x, y, color, size = 0.055) => torso.push(P('sph', color, pt(x, y, 0.068), [size, size, 0.039]));
  const neck = base.neck * (low ? 1 : 0.93);
  torso.push(
    shell(
      [
        [11.56, neck * 1.04, neck, 0.02],
        [11.12, neck * 0.96, neck, -0.027],
        [10.81, neck, neck, -0.043],
        [10.65, neck * 1.11, neck * 1.05, -0.038],
        [10.49, neck * 1.29, neck * 1.15],
      ],
      (i) => (i < 2 ? shadow : skin)
    )
  );
  if (gown || is('dress')) {
    const edge = section(profile, 9.98);
    profile.splice(3, 0, edge, [9.971, ...edge.slice(1)]);
    smooth = null;
  }
  const body = (rows, color) => (low ? shell(rows, color) : draped(rows, color, fold));
  const knitCut = !low && is('knit') && !L.stripe ? L.seed % 3 : -1;
  const fabricMain = is('overall') ? '#547097' : a;
  const fabricKind = fabric[CLOTH[kind] ?? 'wool'];
  const trousersKind = ['overall', 'denim', 'flannel', 'knit', 'hoodie'].includes(kind) ? fabric.denim : is('track', 'jersey', 'varsity', 'runway') ? fabric.jersey : is('leather', 'cyber', 'racer', 'pirate') ? fabric.vinyl : fabric.wool;
  torso.push(
    body(profile, (i, t) => {
      const y = profile[i][0];
      if (gown || is('dress')) return i < 4 ? skin : fabricMain;
      if (is('cyber', 'racer') && Math.abs(t - 0.5) < 0.32) return b;
      if (is('overall') && y > 9.3) return b;
      return fabricMain;
    })
  );
  if (gown || is('dress')) {
    for (const k of sides) {
      strip(shadow, 10.295, 10.22, (v) => k * (0.76 - 0.64 * v), 0.012, 0.016);
      strip(tint(a, pearl, 0.16), 9.955, 9.764, (v) => k * (0.849 - 0.79 * v), 0.04, 0.042);
    }
    for (let i = 0; i < 3; i++) strip(dark, 9.45 - i * 0.276, 8.78 - i * 0.275, (t) => -0.746 + 1.41 * t, 0.021, 0.035);
  }
  if (is('hoodie')) {
    torso.push(
      P('sph', dark, [0, 10, -0.5], [1, 0.69, 0.53]),
      P(new T.TorusGeometry(0.71, 0.22, 8, 32), a, [0, 10.38, 0], [1.18, 1, 1], [1.34, 0, 0])
    );
    panel(
      dark,
      8.03,
      7.08,
      (v) => -0.41 - 0.31 * v,
      (v) => 0.41 + 0.31 * v
    );
    for (const k of sides) strip(pearl, 10.35, 9.03, (t) => k * (0.24 + 0.05 * t), 0.024);
  } else if (knitCut > 0) {
    if (knitCut === 1) {
      // Kıvrılmış balıkçı yaka.
      torso.push(
        draped([[11.02, neck + 0.05, neck + 0.05], [10.96, neck + 0.105, neck + 0.1], [10.72, neck + 0.12, neck + 0.105, -0.02], [10.62, neck + 0.1, neck + 0.09, -0.01], [10.46, neck + 0.17, neck + 0.12]], a, (an) => 0.007 * Math.sin(an * 44), { cols: 132 })
      );
    } else {
      // V yakalı, düğmeli hırka ve içindeki tişört.
      const vee = (t) => 0.36 * (1 - t) + 0.012;
      panel(tint(b, pearl, 0.45), 10.49, 8.95, (t) => -vee(t), vee, 0.035);
      for (const k of sides) strip(tint(a, ink, 0.2), 10.5, 8.95, (t) => k * vee(t), 0.052, 0.06);
      strip(tint(a, ink, 0.2), 8.97, hem, () => 0, 0.075, 0.05);
      for (let i = 0; i < 5; i++) pin(0, 8.75 - i * 0.43, pearl, 0.042);
      for (const k of sides) strip(tint(a, ink, 0.2), 7.72, 7.6, () => k * 0.56, 0.2, 0.04);
    }
    band(hem + 0.22, hem, tint(a, ink, 0.2));
  } else if (is('runway', 'military', 'chef', 'track', 'cyber', 'racer', 'knit', 'bomber', 'royal', 'puffer', 'jersey')) {
    const high = is('runway', 'military', 'chef', 'track', 'cyber', 'racer', 'puffer');
    torso.push(
      shell(
        [
          [high ? 10.88 : 10.61, neck + 0.072, neck + 0.072],
          [10.47, neck + 0.14, neck + 0.1],
        ],
        is('knit', 'jersey') ? dark : a
      )
    );
    if (!high && !is('bomber', 'royal') && !L.stripe) band(9.6, 9.51, trim);
    if (L.stripe) {
      band(9.69, 9.56, b);
      band(9.55, 9.43, trim);
    }
    if (is('puffer')) for (let y = 9.69; y > 7; y -= 0.56) band(y, y - 0.04, dark);
    if (is('cyber', 'racer'))
      for (const k of sides) {
        strip(b, 10.33, 8.08, (t) => k * (0.75 - 0.62 * t), 0.115);
        strip(trim, 10.28, 8.03, (t) => k * (0.57 - 0.52 * t), 0.029, 0.055);
        strip(b, 8.08, hem, (t) => k * (0.12 + 0.6 * t), 0.085);
      }
    if (is('track', 'racer', 'bomber', 'puffer') || (low && is('knit') && !L.stripe)) strip(metal, 10.51, hem, () => 0, 0.023);
    if (soft) band(hem + 0.2, hem, dark);
  }
  if (tailored || is('varsity')) {
    const end = formal ? 8.02 : hem;
    const opening = (t) => (formal ? 0.41 * (1 - t) + 0.02 : 0.29 + 0.055 * t);
    panel(b, 10.47, end, (t) => -opening(t), opening);
    if (formal) {
      torso.push(
        shell(
          [
            [10.785, neck + 0.04, neck + 0.038, -0.021],
            [10.512, neck + 0.123, neck + 0.102],
          ],
          b
        )
      );
      for (const k of sides)
        panel(
          tint(b, pearl, 0.28),
          10.5,
          10.027,
          (t) => k * (0.038 + 0.235 * t),
          (t) => k * (0.423 - 0.151 * t),
          0.082
        );
      panel(
        is('tux') ? ink : dark,
        10.53,
        8.41,
        (t) => -0.074 - 0.044 * t,
        (t) => 0.074 + 0.044 * t,
        0.065
      );
      torso.push(P('box', dark, pt(0, 10.41, 0.092), [0.224, 0.212, 0.107], [0.13, 0, 0.785]));
      if (is('tux'))
        panel(
          b,
          7.52,
          hem,
          (t) => -0.18 - 0.42 * t,
          (t) => 0.18 + 0.42 * t
        );
    }
    for (const k of sides) {
      if (tailored) {
        const lapel = is('disco') ? trim : dark;
        strip(lapel, 10.4, formal ? 8.18 : 9.17, (t) => k * (0.49 - (formal ? 0.4 : 0.17) * t), 0.135, 0.052);
        panel(
          lapel,
          10.42,
          9.82,
          (t) => k * (0.34 + 0.27 * t),
          (t) => k * (0.6 + 0.12 * t),
          0.054
        );
        strip(is('tweed') ? trim : tint(a, pearl, 0.33), 10.37, end, (t) => k * opening(t), 0.019, 0.08);
      }
      if (is('denim', 'leather', 'flannel', 'trench')) {
        strip(dark, 9.41, 9.29, () => k * 0.615, 0.196);
        pin(k * 0.605, 9.295, metal, 0.04);
      }
      if (is('flannel', 'tweed'))
        for (let i = 0; i < 4; i++) {
          strip(trim, 10.31, hem, () => k * (0.4 + i * 0.135), 0.014);
          band(9.8 - i * 0.59, 9.76 - i * 0.59, dark);
        }
    }
    if (formal || is('denim', 'leather')) {
      if (formal) strip(dark, 8.18, hem, () => 0, 0.019);
      for (const k of sides) {
        strip(dark, 7.7, 7.62, () => k * 0.637, 0.213);
        strip(tint(a, pearl, 0.172), 7.705, 7.677, () => k * 0.637, 0.219, 0.056);
      }
      band(hem + 0.054, hem, dark);
    }
    if (formal) for (const y of [7.89, 7.39, 6.89]) if (y > hem) pin(0, y, metal);
  }
  if (is('overall'))
    for (const k of sides) {
      strip(fabricMain, 10.32, 9.05, (t) => k * (0.64 - 0.14 * t), 0.105);
      pin(k * 0.51, 9.12, trim, 0.073);
    }
  if (uniform || is('hanbok', 'sailor')) {
    for (const k of sides) {
      if (uniform) {
        strip(trim, 10.33, 10.24, () => k * 0.82, 0.23);
        for (let i = 0; i < 4; i++) pin(k * 0.37, 9.56 - i * 0.44, trim, 0.067);
      }
      if (is('sailor')) strip(b, 10.36, 9, (t) => k * (0.81 - 0.76 * t), 0.114);
    }
    if (is('hanbok')) {
      strip(b, 10.36, 8.78, (t) => -0.52 + 1.14 * t, 0.13);
      strip(b, 10.36, 9.57, (t) => 0.52 - 0.53 * t, 0.13, 0.069);
      band(8.88, 8.61, trim);
    }
  }
  if (is('sailor', 'hanbok', 'cheer')) {
    const x = is('hanbok') ? 0.49 : 0,
      y = is('hanbok') ? 8.67 : 9.11;
    for (const k of sides) {
      torso.push(P('sph', trim, pt(x + 0.158 * k, y, 0.14), [0.22, 0.137, 0.073], [0, 0, k * 0.25]));
      strip(trim, y, y - 0.58, (t) => x + k * (0.046 + 0.19 * t), 0.065, 0.084);
    }
    pin(x, y, pearl, 0.096);
  }
  if (is('gown', 'dress', 'royal') || L.acc === 'choker' || L.jewel) {
    const choker = L.acc === 'choker';
    torso.push(
      shell(
        [
          [10.77, neck + 0.026, neck + 0.023, -0.032],
          [choker ? 10.64 : 10.719, neck + 0.053, neck + 0.055, -0.02],
        ],
        choker ? ink : metal
      )
    );
    if (!formal) {
      for (const k of sides) {
        strip(metal, 10.54, 9.99, (t) => k * 0.319 * (1 - t), 0.014, 0.046);
        if (!low)
          for (let i = 0; i < 12; i++) {
            const v = i / 12;
            pin(k * 0.319 * (1 - v), 10.54 - v * 0.55, i % 2 ? pearl : metal, 0.024);
          }
      }
      torso.push(
        P(new T.OctahedronGeometry(1), trim, pt(0, 9.91, 0.105), [0.086, 0.149, 0.074]),
        P('sph', pearl, pt(0.019, 9.957, 0.183), [0.019, 0.034, 0.014])
      );
    }
  }
  if (L.flower || is('blazer', 'varsity', 'tweed', 'military')) {
    for (let i = 0; i < 7; i++) {
      const v = (i * Math.PI * 2) / 7;
      pin(0.62 + 0.118 * Math.sin(v), 9.68 + 0.118 * Math.cos(v), trim, 0.083);
    }
    pin(0.62, 9.68, pearl, 0.08);
  }
  if (!low && (formal || is('leather', 'bomber', 'military'))) {
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const x = 0.345 + 0.552 * t;
      torso.push(P(new T.SphereGeometry(0.024, 6, 5), metal, pt(x, 9.465 + 0.123 * t - 0.214 * Math.sin(t * Math.PI), 0.103)));
    }
    pin(0.345, 9.465, metal, 0.052);
    pin(0.89, 9.588, metal, 0.052);
  }
  if (!low && (L.crystals || L.lace || is('royal', 'cyber', 'disco', 'gown', 'runway'))) {
    for (let i = 0; i < 23; i++) {
      const x = (((i * 17) % 23) / 23 - 0.5) * 1.52;
      const y = 9.58 - (((i * 13) % 23) / 23) * 1.46 + 0.2 * Math.abs(x);
      torso.push(P(new T.OctahedronGeometry(i % 5 ? 0.03 : 0.059), i % 2 ? pearl : trim, pt(x, y, 0.063)));
    }
  }
  if (!low && gown) {
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 34; j++) {
        const t = j / 33;
        const x = 0.825 * (2 * t - 1);
        const y = 8.04 - (0.34 + i * 0.204) * Math.sin(t * Math.PI);
        const z = 0.692 * Math.sqrt(1 - 0.88 * x * x);
        torso.push(P(new T.SphereGeometry(0.023, 6, 5), i ? trim : metal, [x, y, z]));
      }
  }
  if (!low && (gown || L.diadem || L.crystals)) {
    // Satenin üstündeki kristal dikişler.
    for (let k of sides)
      for (let j = 0; j < 19; j++) {
        const y = 9.54 - j * 0.073;
        const x = k * (0.702 - (9.54 - y) * 0.154 + 0.051 * Math.sin(j * 0.67));
        torso.push(P(new T.OctahedronGeometry(j % 3 ? 0.024 : 0.04), j % 2 ? metal : trim, pt(x, y, 0.067)));
      }
  }
  if (skirt) {
    const end = gown ? 0.38 : is('hanbok') ? 4.01 : 5.1;
    const w = gown ? 2.09 : is('dress', 'hanbok', 'royal') ? 1.69 : 1.38;
    const sk = is('sailor', 'hanbok', 'varsity', 'blazer', 'cheer') ? b : a;
    torso.push(
      shell(
        [
          [7.96, 0.81, 0.546],
          [7.55, 0.967, 0.64],
          [6.95, 1.14, 0.77],
          [end + 0.44, w * 0.965, w * 0.78],
          [end + 0.18, w * 0.988, w * 0.79],
          [end + 0.13, w * 0.991, w * 0.795],
          [end, w, w * 0.8],
        ],
        (i, t) =>
          i === 5 ? (L.lace ? b : trim) : i === 6 ? dark : tint(sk, ink, ((0.11 + 0.11 * Math.cos(t * 32 * Math.PI)) * i) / 6),
        gown ? 0.066 : 0.069,
        low ? 24 : 160
      )
    );
  } else if (low) {
    const pants = trouserColor(L);
    torso.push(
      shell(
        [
          [Math.max(hem + 0.15, 6.91), 0.89, 0.47],
          [6.61, 0.932, 0.527],
          [6.14, 0.887, 0.474],
          [5.937, 0.716, 0.391],
        ],
        pants
      )
    );
  }
  if ((skirt && !gown) || (!skirt && !soft && !formal)) {
    const y = skirt ? 8.02 : hem + 0.22;
    band(y, y - 0.26, skirt ? dark : ink);
    torso.push(
      P('box', trim, pt(0, y - 0.13, 0.062), [0.315, 0.196, 0.05]),
      P('box', ink, pt(0, y - 0.13, 0.097), [0.213, 0.103, 0.03])
    );
  }
  // Omuzdan bileğe, üst kol ve dirsek kalınlıkları ayrı.
  const u = base.arm + (sleeveless ? 0.012 : bulk * 0.68);
  const sleeve = sleeveless ? skin : is('varsity', 'overall', 'hanbok') ? b : a;
  const cuff = is('hanbok') ? 0.54 : soft ? 0.32 : sleeveless ? 0.142 : 0.218;
  const armRows = [
    [u * 0.94, 0.015],
    [u * 0.77, u * 0.62],
    [u * 0.49, u * 0.89],
    [0, u],
    [-0.48, u * 0.975],
    [-1.45, u * 0.79],
    [-1.79, u * 0.77],
    [-1.89, u * 0.78],
    [-2.01, u * 0.81],
    [-2.24, u * 0.87, 0.0],
    [-2.65, (cuff + u) * 0.47, 0.07],
    [-3.36, cuff, 0.175],
    [-3.45, cuff * 0.94, 0.19],
    [-3.64, cuff * 0.89, 0.21],
    [-3.675, 0.14, 0.21],
  ];
  // Dirsek içinde ve bilek üstünde toplanan kumaş.
  const sleeveFold = (an, y) => {
    if (sleeveless) return base.relief.arm(an, y);
    if (y > 0.1) return 0;
    if (is('puffer')) return y < -3.3 ? 0 : 0.055 * Math.abs(Math.sin(y * 5.4)) ** 0.6;
    const f1 = y + 1.762 - 0.231 * Math.sin(an) - 0.097 * Math.cos(an),
      f2 = y + 2.031 + 0.176 * Math.sin(an) + 0.048 * Math.cos(an),
      f3 = y + 3.05 + 0.098 * Math.sin(an);
    let h = 0.06 * bump(f1, 0.153) - 0.044 * bump(f1 + 0.147, 0.079) + 0.041 * bump(f2, 0.153) + 0.036 * bump(f3, 0.137) - 0.031 * bump(f3 - 0.128, 0.084);
    h += 0.008 * Math.sin(an * 7 + 1.9 * Math.sin(y * 4)) * T.MathUtils.smoothstep(-y, 0.1, 1.3);
    return h * Math.max(0.5, stiff) * T.MathUtils.smoothstep(y, -3.44, -3.2) + 0.4 * base.relief.arm(an, y);
  };
  arms.push(
    (low ? shell : (rows, color) => draped(rows, color, sleeveFold, { cols: 40 }))(
      sleeveless && !low ? base.armRows : armRows.map(([y, w, z]) => [y, w, w * 1.04, z ?? 0]),
      (i, t, y) => {
        if (L.gloves && i >= 7) return a;
        if (sleeveless) return skin;
        if (i === 12 || i === 13) return formal ? b : r > 0 ? trim : dark;
        if (is('track', 'jersey', 'racer', 'runway') && Math.abs(t - 0.25) < 0.054) return trim;
        if (is('military', 'royal', 'varsity') && i === 4 && (low || (y < -0.8 && y > -1.02))) return trim;
        return sleeve;
      },
      0,
      low ? 10 : 20
    )
  );
  addHand(arms, L, skin, low ? null : base.hand);
  if (r > 0 && sleeveless)
    arms.push(
      shell(
        [
          [-3.29, 0.185, 0.196, 0.18],
          [-3.39, 0.18, 0.19, 0.184],
        ],
        trim
      )
    );
  // Kalçadan ayak bileğine.
  const bare = skirt || L.shorts,
    pants = trouserColor(L),
    boot = !gown && ((r === 2 && skirt) || is('leather', 'military', 'pirate', 'cyber'));
  const cut = is('tux', 'denim', 'knit', 'flannel', 'overall', 'runway', 'hoodie', 'jersey', 'track', 'trench')
    ? 0.412
    : formal
      ? 0.353
      : 0.302;
  const legRows = [
    [0.39, 0.21, 0.23],
    [0.17, 0.425, 0.49],
    [0, 0.465, 0.535],
    [-0.41, 0.444, 0.521],
    [-1.09, 0.389, 0.445],
    [-1.19, 0.383, 0.423],
    [-2.42, 0.275, 0.32, 0.032],
    [-2.89, 0.244, 0.269, 0.061],
    [-3.12, 0.235, 0.255, 0.05],
    [-3.47, 0.249, 0.276, 0.005],
    [-3.99, 0.298, 0.322, -0.049],
    [-4.43, 0.268, 0.289, -0.052],
    [-5.27, 0.169, 0.185, -0.006],
    [-5.68, 0.151, 0.17],
    [-5.94, 0.167, 0.193],
  ];
  if (!low) {
    const natural = smoothRows(base.legRows);
    for (const row of legRows.slice(1)) row.splice(1, 3, ...natural(row[0]).q);
  }
  const rows = legRows.map(([y, w, d, z = 0], i) => {
    if (!bare && i > 2 && (!boot || i < 8)) {
      const radius = low ? cut * (i === 8 ? 0.9 : i === 13 ? 1.069 : 1) : cut * T.MathUtils.lerp(1.1, 0.81, T.MathUtils.smoothstep(-y, 0.2, 3));
      return [y, Math.max(w, radius), Math.max(d, radius * 1.09), z];
    }
    if (boot && i >= 8) return [y, Math.max(0.215, w + 0.05), Math.max(0.23, d + 0.04), z];
    return [y, w, d, z];
  });
  // Keskin çizgiler için kumaş sınırında aynı kesiti tekrarla.
  const boundary = boot ? 8 : bare ? 5 : -1;
  if (boundary > 0) {
    const [y, w, d, z] = rows[boundary];
    rows.splice(boundary, 0, [y + 0.008, w, d, z]);
  }
  const kneeFold = (an, y) =>
    bare || (boot && y < -3)
      ? low ? 0 : base.relief.leg(an, y) * (boot && y < -3 ? 0.5 : 1)
      : (0.02 * bump(y + 3, 0.5) + 0.03 * bump(y + 5.4, 0.36)) * Math.sin(y * 15 + 3 * Math.sin(an) + 1.3 * Math.cos(2 * an)) +
        0.007 * Math.sin(5 * an + 2 * y) * T.MathUtils.smoothstep(-y, 0.3, 1.2) +
        0.012 * bump(Math.sin(an), 0.09) * T.MathUtils.smoothstep(-y, 0.4, 1.4) * (formal || uniform ? 1 : 0.2);
  // Belden paçaya tek yüzey: üst kenar kalçanın yarısını sarar, ağda iki bacağa ayrılır.
  const legShape = smoothRows(rows),
    hipShape = smoothRows([[7.62, fem ? 0.85 : 0.94, 0.53], [7.17, 0.95, 0.565], [6.65, 0.957, 0.568], [6.1, 0.935, 0.53]]);
  const leg = (an, y, dz = 0) => {
    const [w, d, z] = legShape(y).q,
      flare = L.shorts ? 0.05 * T.MathUtils.smoothstep(-y, -0.2, 0.7) * (y > -1.16 ? 1 : 0) : 0,
      k = kneeFold(an, y) * T.MathUtils.smoothstep(-y, 0.5, 1.2) + dz + flare;
    const x = (w + k) * Math.sin(an),
      depth = z + (d + k) * Math.cos(an);
    if (skirt || y < -0.889) return [x, y, depth];
    const half = (an + Math.PI / 2) / 2,
      [hw, hd] = hipShape(y + 6.5).q,
      t = T.MathUtils.smoothstep(y, -0.889, 0.165);
    const across = (hw + dz) * Math.sin(half) - base.hip,
      deep = (hd + dz - 0.026 * bump(Math.sin(half), 0.059)) * Math.cos(half);
    return [T.MathUtils.lerp(x, across, t), y, T.MathUtils.lerp(depth, deep, t)];
  };
  if (!low && !skirt) {
    const start = T.MathUtils.clamp(hem + 0.17 - 6.5, 0.44, 1.05),
      count = 112;
    const g = surface(
      count,
      56,
      (i, t) => leg(2 * Math.PI * t - Math.PI / 2, T.MathUtils.lerp(start, -5.94, i / (count - 1))),
      (i, t) => {
        const y = T.MathUtils.lerp(start, -5.94, i / (count - 1)),
          an = 2 * Math.PI * t - Math.PI / 2;
        if (boot && y < -3.1) return ink;
        if (bare && y < -1.16) return skin;
        if (is('track', 'racer') && Math.abs(an - Math.PI / 2) < 0.27) return trim;
        return new T.Color(tint(pants, ink, 0.03)).multiplyScalar(1 + T.MathUtils.clamp(kneeFold(an, y) * 4.4, -0.32, 0.13) - 0.2 * bump(y + 0.15, 0.3) * bump(Math.cos(an / 2 + Math.PI / 4) , 0.3));
      },
      true
    );
    g.userData.wrap = 0.4;
    legs.push(g);
  } else legs.push(
    (low ? shell : (q, color) => draped(q, color, kneeFold, { cols: 48 }))(
      rows,
      (row, t) => {
        const i = boundary > 0 && row >= boundary ? row - 1 : row;
        if (boot && i >= 8) return ink;
        if (bare && i > 4) return is('sailor', 'cheer', 'varsity') && i >= 9 ? (i === 9 ? a : pearl) : skin;
        if (is('track', 'racer') && Math.abs(t - 0.25) < 0.049) return trim;
        const crease = (0.5 + 0.5 * Math.cos(t * Math.PI * 8)) ** 3;
        return tint(pants, ink, low ? 0.105 + 0.28 * crease : 0.03);
      },
      0,
      low ? 12 : 32
    )
  );
  if (boot)
    legs.push(
      shell(
        [
          [-3.12, 0.3, 0.31, 0.05],
          [-3.2, 0.304, 0.312, 0.04],
        ],
        trim
      )
    );
  if (!low) {
    // Görünen dikişler: omuz, yan, kol, paça ve kemer hizası.
    const line = (dst, fn, color, w = 0.008, n = 40, st = false) => seam(dst, fn, color, w, n, st);
    const on = (an, y, dz = 0.012) => {
      const [w, d, z] = smooth(y).q,
        k = fold(an, y) + dz;
      return [(w + k) * Math.sin(an), y, z + (d + k) * Math.cos(an)];
    };
    smooth ??= smoothRows(profile);
    const thread = is('denim', 'overall') ? '#dcbf95' : tint(fabricMain, ink, 0.45),
      stitched = is('denim', 'overall', 'leather', 'varsity', 'bomber');
    const topY = is('gown', 'dress') ? 9.8 : 10.05;
    for (const k of sides) {
      line(torso, (t) => on(k * 1.571, topY - (topY - hem - 0.05) * t), thread);
      if (!is('gown', 'dress', 'puffer', 'hoodie', 'knit')) line(torso, (t) => on(k * (2.2 + 0.94 * t), 9.86 - 0.07 * Math.sin(t * 1.57)), thread, 0.008, 40, stitched);
    }
    if (!skirt && !is('puffer')) for (const d of [0.05, 0.1]) line(torso, (t) => on(2 * Math.PI * t, hem + d + (soft ? 0.18 : 0)), thread, 0.006, 90, stitched);
    if (!sleeveless) {
      const sl = smoothRows(armRows.map(([y, w, z]) => [y, w, w * 1.04, z ?? 0]));
      const arm = (an, y, dz = 0.01) => {
        const [w, d, z] = sl(y).q,
          k = sleeveFold(an, y) + dz;
        return [(w + k) * Math.sin(an), y, z + (d + k) * Math.cos(an)];
      };
      for (const y of [-3.3, -3.6]) line(arms, (t) => arm(2 * Math.PI * t, y), thread, 0.007, 40, stitched);
      line(arms, (t) => arm(2.2, 0.1 - 3.4 * t), thread, 0.007, 60, stitched);
      line(arms, (t) => arm(2 * Math.PI * t, 0.16 + 0.1 * Math.sin(2 * Math.PI * t), 0.012), thread, 0.007, 40);
    }
    if (!bare && !boot) {
      const jean = trousersKind === fabric.denim,
        c = jean ? '#d3b78f' : tint(pants, ink, 0.4);
      line(legs, (t) => leg(1.571, 0.4 - 6 * t, 0.008), c, 0.007, 80, jean);
      line(legs, (t) => leg(0.1 + 1.0 * t, 0.36 - 0.3 * Math.sin(1.5 * t), 0.01), c, 0.008, 24, jean);
      for (const y of [-5.72, -5.8]) line(legs, (t) => leg(2 * Math.PI * t, y, 0.008), c, 0.007, 40, jean);
    }
  }
  if (!low) {
    dress(torso, fabricKind, L);
    dress(arms, sleeveless ? fabric.skin : fabricKind, L);
    dress(legs, bare ? fabric.skin : trousersKind, L);
  }
  const from = legs.length;
  addShoes(legs, L, r, dark, low);
  if (!low) {
    for (const g of legs.slice(from)) bindFabric(g, fabric.vinyl);
    if (boot)
      for (const g of legs.slice(0, from)) {
        const p = g.attributes.position,
          m = g.attributes.tailoring;
        for (let i = 0; i < p.count; i++) if (p.getY(i) < -3.08) m.setZ(i, fabric.vinyl);
      }
  }
  return { torso, arms, legs, skirt };
}

function addHand(arms, L, skin, model) {
  const [a] = L.pal;
  const hand = L.gloves ? a : skin;
  if (model) {
    const g = new T.BufferGeometry(),
      c = new T.Color(hand),
      warm = c.clone().lerp(new T.Color('#e0705f'), 0.3),
      tone = new T.Color(),
      rgb = [];
    // Parmak uçları ve boğumlar hafif pembeleşir.
    for (let i = 0; i < model.points.length; i += 3) {
      const y = model.points[i + 1];
      tone.copy(c).lerp(warm, L.gloves ? 0 : 0.75 * T.MathUtils.smoothstep(-y, 4.2, 4.42) + 0.4 * bump(y + 4.0, 0.035));
      rgb.push(tone.r, tone.g, tone.b);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(model.points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(Array.from(model.faces));
    g.computeVertexNormals();
    const part = g.toNonIndexed();
    part.userData = { sheet: true, kind: L.gloves ? undefined : fabric.skin };
    arms.push(part);
    return;
  }
  arms.push(
    shell(
      [
        [-3.52, 0.128, 0.138, 0.194],
        [-3.72, 0.146, 0.175, 0.23],
        [-3.895, 0.123, 0.217, 0.217],
        [-4.041, 0.097, 0.199, 0.21],
        [-4.079, 0.056, 0.174, 0.21],
      ],
      hand,
      0,
      12
    )
  );
  arms.push(
    P('sph', hand, [-0.083, -3.938, 0.443], [0.075, 0.206, 0.073], [-0.514, 0, -0.26]),
    P('sph', hand, [-0.139, -4.092, 0.528], [0.059, 0.127, 0.059], [-0.22, 0, -0.323])
  );
  for (let j = 0; j < 4; j++) {
    const length = [0.316, 0.415, 0.457, 0.405][j],
      z = 0.066 + j * 0.098,
      y = -3.983;
    const finger = shell(
      [
        [0, 0.052, 0.054],
        [-length * 0.45, 0.051, 0.051],
        [-length * 0.82, 0.043, 0.041],
        [-length * 0.963, 0.034, 0.035],
        [-length, 0.006, 0.006],
      ],
      hand,
      0,
      5
    );
    finger
      .rotateX(0.17 - j * 0.106)
      .rotateZ(-0.23 + j * 0.047)
      .translate(-0.018, y, z);
    arms.push(finger);
  }
}

function addShoes(legs, L, r, dark, low) {
  const is = (...kinds) => kinds.includes(L.kind),
    trim = L.pal[2];
  const shoe = r === 0 || is('runway', 'track', 'jersey') ? pearl : ink;
  legs.push(
    shell(
      [
        [-5.72, 0.206, 0.219, 0.006],
        [-5.951, 0.225, 0.278, 0.028],
        [-6.136, 0.277, 0.414, 0.148],
        [-6.252, 0.318, 0.649, 0.354],
        [-6.334, 0.324, 0.674, 0.373],
        [-6.465, 0.325, 0.674, 0.373],
        [-6.481, 0.001, 0.001, 0.342],
      ],
      (i) => (i >= 5 ? (r === 0 ? dark : ink) : shoe)
    )
  );
  if (!low && r !== 3)
    for (let i = 0; i < 3; i++)
      legs.push(P('box', trim, [0, -6.12 - 0.04 * i, 0.435 + 0.117 * i], [0.305, 0.047, 0.056], [0.3, 0, 0]));
}

function trouserColor({ kind, pal: [a, b] }) {
  if (['overall', 'denim', 'flannel', 'knit', 'hoodie'].includes(kind)) return kind === 'denim' ? a : '#527299';
  if (['runway', 'jersey', 'racer', 'varsity'].includes(kind)) return b;
  if (['suit', 'track', 'military', 'tweed', 'royal'].includes(kind)) return a;
  return ink;
}

// Eksenleri omuz, dirsek ve bilek arasında harmanla. Elin yerel +Z
// ekseni başparmağa bakar. Sol taraf son aşamada aynalanır.
function posedArm(source, pose) {
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  const [elbow, wrist, fingers, roll] = {
    lapel: [vec(0.48, -1.91, -0.48), vec(-0.53, -0.74, 0.87), vec(-0.46, 0.78, -0.14), -0.84],
    waist: [vec(0.88, -1.82, -0.27), vec(-0.34, -2.92, 0.81), vec(-0.82, -0.39, -0.08), -0.55],
    loose: [vec(0.32, -1.98, -0.26), vec(0.19, -3.96, 0.39), vec(-0.14, -0.93, 0.04), 0.14],
    side: [vec(0.37, -1.98, -0.17), vec(0.42, -3.94, 0.32), vec(0.13, -0.95, -0.09), 0.21],
  }[pose];
  const joints = [vec(0, 0, 0), elbow, wrist, wrist.clone().add(fingers)];
  const levels = [0, 1.88, 3.64, 4.45];
  const frames = joints.slice(0, 3).map((origin, i) => {
    const axis = joints[i + 1].clone().sub(origin).normalize();
    // Paralel taşıma, el bileğinin dirsekle ters dönmesini önler.
    const z = vec(0, 0, 1).addScaledVector(axis, -axis.z).normalize();
    const x = z.clone().cross(axis);
    const m = new T.Matrix4().makeBasis(x, axis.negate(), z);
    if (i === 2) m.multiply(new T.Matrix4().makeRotationY(roll));
    return m
      .setPosition(origin)
      .scale(vec(1, joints[i + 1].distanceTo(origin) / (levels[i + 1] - levels[i]), 1))
      .multiply(new T.Matrix4().makeTranslation(0, levels[i], 0));
  });
  return source.map((part) => {
    const g = part.clone(),
      { position: p, normal: n } = g.attributes;
    const v = vec(),
      u = vec(),
      temp = vec();
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j);
      const depth = -v.y,
        i = depth < 2.8 ? 0 : 1,
        joint = levels[i + 1],
        width = i === 0 ? 0.34 : 0.134;
      const t = T.MathUtils.smoothstep(depth, joint - width, joint + width);
      v.z -= 0.21 * T.MathUtils.smoothstep(depth, 1.92, 3.6);
      temp.copy(v).applyMatrix4(frames[i + 1]);
      v.applyMatrix4(frames[i]).lerp(temp, t);
      u.fromBufferAttribute(n, j);
      temp.copy(u).transformDirection(frames[i + 1]);
      u.transformDirection(frames[i]).lerp(temp, t).normalize();
      p.setXYZ(j, v.x, v.y, v.z);
      n.setXYZ(j, u.x, u.y, u.z);
    }
    return g;
  });
}

export const isTailored = (key) => key === 'aespa.karina' || key === 'bts.jungkook';
/** town: kasabada yürüyüp dans edeceği için kollar düz, gövde belden döner. */
function build(L, r, low, key, town = false) {
  const base = low ? (L.fem ? BASES.female : BASES.male) : L.fem ? WOMAN : MAN;
  const custom = isTailored(key);
  const { torso, arms, legs, skirt } = custom ? tailoredLook(L, r, base, surface) : suit(L, r, base, low);
  if (custom) {
    addHand(arms, L, L.fem ? '#ffdfd9' : '#ffd9c8', base.hand);
    addShoes(legs, L, r, ink, true);
    finishPieces(arms, fabric.skin);
    finishPieces(legs, fabric.leather);
  }
  // Doğal duruş: dizden aşağısı hafifçe açılır, ayak uçları dışa bakar.
  if (!low && !skirt)
    for (const q of legs)
      for (const at of [q.attributes.position, q.attributes.normal])
        for (let i = 0, y = 0; i < at.count; i++) {
          const place = at === q.attributes.position;
          y = place ? at.getY(i) : q.attributes.position.getY(i);
          const a = 0.2 * T.MathUtils.smoothstep(-y, 1.2, 5.6),
            x = at.getX(i),
            z = at.getZ(i);
          at.setX(i, x * Math.cos(a) + z * Math.sin(a) + (place ? 0.036 * Math.max(0, -y - 0.8) : 0));
          at.setZ(i, z * Math.cos(a) - x * Math.sin(a));
        }
  const g = new T.Group(),
    all = new T.Group(),
    body = new T.Group(),
    head = new T.Group();
  const part = (pieces) => {
    return low ? mesh(pieces) : inked(mesh(pieces, textile));
  };
  const gesture = r === 3 || r === 1 ? (custom ? 'side' : 'lapel') : r === 2 ? 'waist' : 'loose';
  const aL = part(low || town ? arms : posedArm(arms, gesture));
  const aR = low || town ? aL.clone() : part(posedArm(arms, skirt ? 'side' : 'loose'));
  const lL = part(legs),
    lR = lL.clone();
  const rest = skirt ? 0.204 : 0.126;
  for (const k of sides) {
    const arm = k < 0 ? aL : aR,
      leg = k < 0 ? lL : lR;
    arm.scale.x = leg.scale.x = k;
    if (low) arm.scale.y = 1.107;
    arm.position.set(k * base.shoulder, low ? 9.97 : 9.95, 0);
    if (low || town) arm.rotation.z = k * rest;
    leg.position.set(k * base.hip, 6.5, 0);
    if (low || skirt) leg.rotation.set(k * 0.059, k * 0.205, k * (k < 0 ? -0.041 : 0.071));
  }
  head.position.set(0, low ? (L.fem ? 11.84 : 11.854) : L.fem ? 11.74 : 11.78, 0.116);
  head.rotation.set(0.033, 0.155, L.fem ? -0.065 : 0.021);
  head.add(custom ? signaturePortrait(L, r, key) : portrait(L, r, low, low ? null : sculpt(L, r, key)));
  if (!low) head.scale.setScalar(1.14);
  body.add(part(torso), head, aL, aR);
  // Dans sırasında gövde belden döner. Ayaklar ayrı kalır.
  const pivot = new T.Group();
  if (low || town) {
    pivot.position.y = 6.5;
    for (const child of body.children) child.position.y -= pivot.position.y;
  } else if (custom) all.rotation.y = -0.157;
  else body.rotation.y = -0.157;
  pivot.add(body);
  all.scale.set(base.scale, base.scale * L.tall, base.scale);
  all.add(pivot, lL, lR);
  g.add(all);
  g.userData = { body, head, aL, aR, lL, lR, seed: L.seed % 100, rest, height: base.scale * L.tall * 12.88 };
  return g;
}

export function idolFigure(key, r = 0, town = false) {
  return build(wardrobe(key, r), r, false, key, town);
}
