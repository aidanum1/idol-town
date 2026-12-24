// Bütün çizimler kodla üretilir; fotoğraf, logo ya da resmî görsel kullanılmaz.
import { IDOLS, GROUP, HAIR, EGGS } from './data.js';

const INK = '#1b2559';
const mix = (hex, to, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(to);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const BACK = {
  a: '<path d="M22 56C18 18 102 18 98 56l3 48c-6 7-17 6-21 2H40c-4 4-15 5-21-2z"/>',
  b: '<path d="M22 54C18 18 102 18 98 54c1 12 9 14 6 26-2 8 4 14-3 22-7 7-17 5-22 2H41c-5 3-15 5-22-2-7-8-1-14-3-22-3-12 5-14 6-26z"/>',
  c: '<path d="M21 54C17 18 103 18 99 54c0 10 3 20 0 29-6 6-13 6-19 4H40c-6 2-13 2-19-4-3-9 0-19 0-29z"/>',
  d: '<path d="M88 24c22-6 30 14 25 36-3 14-1 22-10 28-8-6-7-18-9-28zM22 54C18 18 102 18 98 54v18H22z"/>',
  e: '<path d="M24 38C4 36 0 60 6 78c2 8 0 14 8 18 9-6 10-22 14-36zM96 38c20-2 24 22 18 40-2 8 0 14-8 18-9-6-10-22-14-36zM22 54C18 18 102 18 98 54v14H22z"/>',
  f: '<circle cx="60" cy="13" r="14"/><path d="M22 54C18 18 102 18 98 54v22H22z"/>',
  m: '<path d="M22 54C18 18 102 18 98 54v14H22z"/>',
  n: '<path d="M21 54C17 16 103 16 99 54v16H21z"/>',
  o: '<path d="M23 54C16 14 104 14 97 54v10H23z"/>',
  q: '<path d="M22 58c-8-6-6-16 0-20 0-10 10-14 16-14 6-8 18-8 24-3 8-5 18 0 20 6 10 0 16 8 15 14 7 6 6 14 1 18v12H22z"/>',
  t: '<path d="M22 54C18 16 102 16 98 54c0 12 6 20 5 32-6 4-12 2-16-2H33c-4 4-10 6-16 2-1-12 5-20 5-32z"/>',
};
const FRONT = {
  a: '<path d="M24 58c-3-34 22-38 36-38s39 4 36 38c-6-8-9-16-11-23-12 7-30 8-44 1-3 8-9 16-17 22z"/>',
  b: '<path d="M24 60C20 24 46 20 60 20s40 4 36 40c-9-6-16-16-20-27-8 14-30 24-52 27z"/>',
  c: '<path d="M24 56C20 22 48 20 60 20s40 2 36 36c-2-3-4-6-5-10H29c-1 4-3 7-5 10z"/><path d="M40 46l3-12M60 46V33M80 46l-3-12" stroke="#0002" stroke-width="2" fill="none"/>',
  d: '<path d="M24 56C20 22 48 20 60 20s40 2 36 36c-5-5-8-12-9-20-18 6-38 5-53-1-2 8-5 15-10 21z"/>',
  e: '<path d="M24 56C20 22 48 20 60 20s40 2 36 36c-3-3-5-7-6-11-6 2-12 2-17 0-8 3-18 3-26 0-5 2-11 2-17 0-1 4-3 8-6 11z"/>',
  f: '<path d="M24 60C18 24 48 20 60 20s42 4 36 40c-3-16-14-24-30-28-4 6-6 8-6 8s-2-2-6-8c-16 4-27 12-30 28z"/>',
  m: '<path d="M23 60C18 22 46 18 60 18s42 4 37 42c-3-4-5-8-6-13-5 2-9 1-13-2-6 4-14 5-20 1-6 4-14 4-19 0-3 3-6 4-10 3-1 4-3 6-6 9z"/>',
  n: '<path d="M23 60C18 22 46 18 60 18s42 4 37 42c-9-5-24-12-34-31-8 18-28 26-40 31z"/>',
  o: '<path d="M24 54c-6-18 2-28 12-30C42 10 66 8 76 16c14-2 25 16 20 38-3-6-5-10-6-15-14 2-22-1-30-7-6 6-20 8-30 6-1 6-3 11-6 16z"/>',
  q: '<path d="M23 58c-6-10-2-18 4-22 0-8 10-14 17-11 6-8 18-7 22-1 10-4 18 2 20 9 8 2 14 14 10 25-5 0-7-4-8-8-6 4-12 1-13-4-6 6-14 5-18-1-6 6-14 5-17 0-4 5-9 6-13 4 0 5-1 7-4 9z"/>',
  t: '<path d="M23 60C18 22 46 18 60 18s42 4 37 42c-6-4-10-11-12-19-10 4-22 2-30-6-6 10-20 20-32 25z"/>',
};
const FEM = 'abcdef';

function outfit(r, c, fem, seed) {
  const d = mix(c, '#101535', 0.35), l = mix(c, '#ffffff', 0.6);
  const legs = (col, shoe) => `<path d="M47 128h10v16H47zM63 128h10v16H63z" fill="${col}"/><path d="M43 142h15v6H43zM62 142h15v6H62z" fill="${shoe}"/>`;
  const arms = (col) => `<path d="M39 101c-8 4-11 14-12 23h9l6-14zM81 101c8 4 11 14 12 23h-9l-6-14z" fill="${col}"/><circle cx="31" cy="126" r="5" fill="#ffdcc4"/><circle cx="89" cy="126" r="5" fill="#ffdcc4"/>`;
  if (r === 0) return legs('#4a5a8a', '#fff') + arms(c) + `<path d="M39 100h42l3 32H36z" fill="${c}"/><path d="M48 99c4 8 20 8 24 0l2 5c-6 8-22 8-28 0z" fill="${l}"/><path d="M50 116h20v9H50z" fill="${d}" opacity=".35"/>`;
  if (r === 1) return legs(fem ? '#ffdcc4' : INK, INK) + arms('#fff') + `<path d="M40 100h40l2 20H38z" fill="#fff"/><path d="M40 100h11l-2 21H38zM69 100h11l2 21H71z" fill="${c}"/>${fem ? `<path d="M38 119h44l6 14H32z" fill="${d}"/>` : `<path d="M38 119h44v12H38z" fill="${INK}"/>`}<path d="M56 101h8l-2 14-2 3-2-3z" fill="${d}"/>`;
  if (r === 2) return legs(d, '#fff') + arms(d) + `<path d="M39 100h42l4 33H35z" fill="${d}"/><path d="M52 100h16l-3 33H55z" fill="${l}"/><path d="M39 104l13-4M81 104l-13-4M37 121h17M66 121h17" stroke="#ffd53d" stroke-width="3"/><circle cx="44" cy="112" r="2.4" fill="#ffd53d"/><circle cx="76" cy="112" r="2.4" fill="#ffd53d"/>`;
  return `<path d="M36 102c-16 10-22 30-20 46h88c2-16-4-36-20-46z" fill="${c}"/><path d="M36 102c-16 10-22 30-20 46h10c0-18 6-32 14-44zM84 102c16 10 22 30 20 46H94c0-18-6-32-14-44z" fill="${d}"/>` + legs('#fff', '#ffd53d') + `<path d="M40 100h40l4 34H36z" fill="#fff"/><path d="M52 100l8 12 8-12z" fill="${c}"/><path d="M38 122h44" stroke="#ffd53d" stroke-width="4"/><circle cx="60" cy="118" r="3" fill="#ffd53d"/>`;
}

export function idolSVG(key, r = 0, cls = '') {
  const m = IDOLS[key], g = GROUP[m.group], h = hash(key), fem = FEM.includes(m.style);
  const base = HAIR[m.hair], hair = r === 3 ? mix(base, g.color, 0.22) : base;
  const eye = ['#4a3327', '#33405f', '#5b4030', '#2c2c3c'][h % 4], smile = (h >> 3) % 3;
  const ey = 67;
  const eyes = [44, 76].map((x, i) => (r === 2 && i === 1 && (h >> 5) % 2)
    ? `<path d="M${x - 7} ${ey + 1}q7-8 14 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
    : `<ellipse cx="${x}" cy="${ey}" rx="6.2" ry="7.6" fill="${eye}"/><circle cx="${x + 2}" cy="${ey - 3}" r="2.5" fill="#fff"/><circle cx="${x - 2}" cy="${ey + 3}" r="1.3" fill="#fff"/><path d="M${x - 8} ${ey - 5}q8-7 16 0" fill="none" stroke="${INK}" stroke-width="${fem ? 3 : 2.4}" stroke-linecap="round"/>`).join('');
  const mouth = ['<path d="M54 80q6 6 12 0" fill="none" stroke="#a8433f" stroke-width="2.6" stroke-linecap="round"/>',
    '<path d="M53 79h14q-1 8-7 8t-7-8z" fill="#a8433f"/>',
    '<path d="M55 81q3 3 5 0 2 3 5 0" fill="none" stroke="#a8433f" stroke-width="2.4" stroke-linecap="round"/>'][smile];
  const acc = r === 3 ? '<path d="M42 20l3-15 9 8 6-11 6 11 9-8 3 15q-18-6-36 0z" fill="#ffd53d" stroke="#b97f00" stroke-width="2"/><circle cx="60" cy="13" r="2.5" fill="#ff5a4e"/>'
    : r === 2 ? '<path d="M94 66v12q0 6-14 8" fill="none" stroke="#1b2559" stroke-width="3"/><circle cx="79" cy="86" r="3" fill="#1b2559"/>'
    : (h >> 7) % 3 === 0 ? (fem ? `<path d="M78 30l12-6v14zM90 31l12-7v14z" fill="${g.color}" stroke="#fff" stroke-width="2"/>` : '<circle cx="22" cy="78" r="2.6" fill="#d3d9e6"/>') : '';
  return `<svg class="idol ${cls}" viewBox="-4 -6 128 158" role="img" aria-label="${m.name}">
<g fill="${mix(hair, '#101535', 0.18)}">${BACK[m.style]}</g>
<path d="M53 88h14v14H53z" fill="#f6c6a8"/>${outfit(r, g.color, fem, h)}
<circle cx="24" cy="68" r="6" fill="#f6c6a8"/><circle cx="96" cy="68" r="6" fill="#f6c6a8"/>
<path d="M24 60c0-24 16-34 36-34s36 10 36 34c0 22-16 34-36 34S24 82 24 60z" fill="#ffdcc4"/>
<ellipse cx="35" cy="78" rx="6" ry="3.6" fill="#ff9d8f" opacity=".55"/><ellipse cx="85" cy="78" rx="6" ry="3.6" fill="#ff9d8f" opacity=".55"/>
${eyes}${mouth}<g fill="${hair}">${FRONT[m.style]}</g><path d="M42 30q12-6 26-4" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".35"/>${acc}</svg>`;
}

export function eggSVG(t, crack = 0) {
  const [a, b] = EGGS[t].c;
  const deco = {
    caylak: `<circle cx="34" cy="50" r="8"/><circle cx="66" cy="66" r="10"/><circle cx="58" cy="34" r="5"/><circle cx="36" cy="86" r="6"/>`,
    sahne: `<path d="M12 62l12-10 12 10 13-10 13 10 13-10 13 10v14L75 66 62 76 49 66 36 76 24 66 12 76z"/>`,
    gen3: `<path d="M10 58h80v9H10zM12 76h76v6H12z"/>`, gen4: `<path d="M20 34l60 60-7 7L12 58zM46 10l42 48v14L36 16z"/>`,
    gen5: `<path d="M50 34q14-14 20 0t-20 28Q24 48 30 34t20 0z"/><circle cx="30" cy="84" r="6"/><circle cx="70" cy="84" r="6"/>`,
    kristal: `<path d="M50 24l20 34-20 38-20-38z"/><path d="M50 24v72M30 58h40" stroke="#fff" stroke-width="2.5"/>`,
    fandom: `<path d="M50 88C10 62 26 36 50 52c24-16 40 10 0 36z"/>`,
    proje: `<path d="M50 6v106C74 112 90 92 90 68 90 38 70 6 50 6z"/><circle cx="34" cy="62" r="7"/>`,
    fest: `<path d="M10 34h27v27H10zM64 34h27v27H64zM37 61h27v27H37z"/>`, yayin: `<path d="M8 60q14-16 28 0t28 0 28 0v13q-14 16-28 0t-28 0-28 0z"/>`,
  }[t];
  const id = `e${t}`;
  return `<svg class="egg" viewBox="0 0 100 118" aria-hidden="true"><defs><clipPath id="${id}"><path d="M50 6C70 6 90 38 90 68s-16 44-40 44-40-14-40-44S30 6 50 6z"/></clipPath></defs>
<g clip-path="url(#${id})"><path fill="${a}" d="M0 0h100v118H0z"/><g fill="${b}">${deco}</g><path d="M72 0c26 30 24 90-20 118h50V0z" fill="#1b2559" opacity=".1"/></g>
<ellipse cx="34" cy="36" rx="6" ry="12" transform="rotate(24 34 36)" fill="#fff" opacity=".75"/>
<path d="M50 6C70 6 90 38 90 68s-16 44-40 44-40-14-40-44S30 6 50 6z" fill="none" stroke="${INK}" stroke-width="4"/>
${crack > 0 ? `<path d="M50 40l-8 14 12 8-9 14" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` : ''}${crack > 1 ? `<path d="M54 62l18-6 6 12 11-5M42 54l-16 4-6 12-9-3" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` : ''}</svg>`;
}

const win = (x, y, w = 22, h = 24, c = '#ffe9a3') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}" stroke="${INK}" stroke-width="3"/><path d="M${x + w / 2} ${y}v${h}" stroke="${INK}" stroke-width="2"/>`;
const box = (x, y, w, h, c, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${INK}" stroke-width="3.5"/>`;
export function buildingSVG(t, l = 1) {
  const B = {
    dorm: () => { const f = Math.min(l, 4), top = 118 - f * 20; return box(34, top, 132, 170 - top, '#ff8f6b') + `<path d="M24 ${top}h152l-14-22H38z" fill="#3856b0" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>` + Array.from({ length: f }, (_, i) => win(48, top + 12 + i * 20, 24, 14) + win(88, top + 12 + i * 20, 24, 14, '#bfe8ff') + win(128, top + 12 + i * 20, 24, 14)).join('') + box(86, 134, 28, 36, '#fff') + '<circle cx="107" cy="153" r="2.5" fill="#1b2559"/>'; },
    snack: () => box(40, 104, 120, 66, '#ffd53d') + box(50, 112, 100, 26, '#7a3f2a', 3) + [62, 82, 102, 122].map((x) => `<rect x="${x}" y="118" width="14" height="9" rx="4.5" fill="#fff3e4"/><rect x="${x}" y="126" width="14" height="6" rx="3" fill="#ff5a4e"/>`).join('') + [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${28 + i * 24} 72h24v26a12 9 0 0 1-24 0z" fill="${i % 2 ? '#fff' : '#ff5a4e'}" stroke="${INK}" stroke-width="3"/>`).join('') + '<path d="M66 60q-6-8 0-14t0-14M100 60q-6-8 0-14t0-14M134 60q-6-8 0-14t0-14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" class="steam"/>',
    hatch: () => `<path d="M36 170V104C36 50 164 50 164 104v66z" fill="#d9f3ec" stroke="${INK}" stroke-width="3.5"/><path d="M36 112h128M100 64v106M64 76l-6 94M136 76l6 94" stroke="#35b793" stroke-width="3" fill="none"/>` + [58, 100, 142].map((x, i) => `<ellipse cx="${x}" cy="148" rx="13" ry="17" fill="${['#ffd53d', '#ff8f6b', '#8ecbf2'][i]}" stroke="${INK}" stroke-width="3"/><path d="M${x - 11} 146q11 7 22 0" stroke="#fff" stroke-width="4" fill="none"/>`).join('') + `<circle cx="100" cy="54" r="10" fill="#ffd53d" stroke="${INK}" stroke-width="3"/>`,
    stage: () => `<path d="M24 170V66q76-46 152 0v104z" fill="#26367d" stroke="${INK}" stroke-width="3.5"/><path d="M60 60L36 150h50zM140 60l24 90h-50z" fill="#ffd53d" opacity=".4"/><path d="M100 50L72 150h56z" fill="#fff" opacity=".28"/>` + box(18, 146, 164, 24, '#ff5a4e') + `<path d="M100 128v18M92 146h16" stroke="#fff" stroke-width="4"/><circle cx="100" cy="122" r="7" fill="#fff"/>` + [40, 60, 80, 100, 120, 140, 160].map((x, i) => `<circle cx="${x}" cy="${62 - 14 * Math.sin((i + 1) / 8 * Math.PI)}" r="4.5" fill="${i % 2 ? '#fff' : '#ffd53d'}" class="bulb"/>`).join(''),
    studio: () => box(32, 66, 136, 104, '#35b793') + box(46, 82, 66, 46, '#1b2559') + '<path d="M52 106h6l4-12 6 24 6-30 6 28 5-16 4 6h15" fill="none" stroke="#ffd53d" stroke-width="3"/>' + box(124, 102, 30, 68, '#fff') + '<path d="M132 112h14v22h-14z" fill="#8ecbf2"/>' + `<path d="M66 66V44h68v22" fill="none" stroke="${INK}" stroke-width="4"/>` + box(54, 34, 92, 24, '#ff5a4e') + '<circle cx="74" cy="46" r="5" fill="#fff"/><path d="M88 46h44" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' + '<path d="M50 144h58M50 156h58" stroke="#1b2559" stroke-width="3" opacity=".3"/>',
    shop: () => box(38, 60, 124, 110, '#8ecbf2') + box(50, 104, 62, 50, '#fff') + `<circle cx="81" cy="129" r="19" fill="${INK}"/><circle cx="81" cy="129" r="7" fill="#ff5a4e"/><circle cx="81" cy="129" r="2" fill="#fff"/>` + box(122, 108, 28, 62, '#ff8f6b') + `<path d="M34 80h132v14H34z" fill="#ffd53d" stroke="${INK}" stroke-width="3.5"/><circle cx="100" cy="46" r="26" fill="${INK}"/><circle cx="100" cy="46" r="17" fill="none" stroke="#fff" opacity=".35"/><circle cx="100" cy="46" r="9" fill="#ffd53d"/><circle cx="100" cy="46" r="2.5" fill="#1b2559"/>`,
    park: () => [[62, 92, 1], [132, 84, 1.15]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-6 74V20H6v54z" fill="#8a5a3c" stroke="${INK}" stroke-width="3"/><circle cx="-18" cy="10" r="22" fill="#ffb3c4"/><circle cx="18" cy="8" r="24" fill="#ffb3c4"/><circle cx="0" cy="-12" r="26" fill="#ffc9d5"/><circle cx="-10" cy="-14" r="4" fill="#fff"/><circle cx="16" cy="2" r="4" fill="#fff"/><circle cx="-20" cy="12" r="3" fill="#fff"/></g>`).join('') + `<path d="M74 150h52M80 150v18M120 150v18M74 140h52" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  };
  return `<svg class="bld" viewBox="0 0 200 172" aria-hidden="true">${B[t]()}</svg>`;
}

const I = {
  coins: '<circle cx="12" cy="12" r="10" fill="#ffd53d" stroke="#b97f00" stroke-width="2"/><path d="M13 5l-5 8h4l-1 6 5-8h-4z" fill="#b97f00"/>',
  snacks: '<rect x="3" y="4" width="18" height="7" rx="3.5" fill="#fff3e4" stroke="#1b2559" stroke-width="1.8"/><rect x="3" y="12.500" width="18" height="7" rx="3.5" fill="#ff5a4e" stroke="#1b2559" stroke-width="1.8"/>',
  stars: '<path d="M12 1.500l3.200 6.700 7.300 1-5.300 5.100 1.300 7.300L12 18.100l-6.500 3.500 1.300-7.300L1.500 9.200l7.300-1z" fill="#8f7bea" stroke="#1b2559" stroke-width="1.6" stroke-linejoin="round"/>',
  town: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', egg: '<path d="M12 2c4 0 8 6 8 12a8 8 0 0 1-16 0C4 8 8 2 12 2z"/>',
  idols: '<circle cx="12" cy="8" r="5"/><path d="M2 22c0-6 4-8 10-8s10 2 10 8z"/>', sets: '<rect x="2" y="5" width="9" height="14" rx="2"/><rect x="13" y="5" width="9" height="14" rx="2"/>',
  stage: '<path d="M15 2a5 5 0 0 1 5 8L9 15l-1-1 4-10a5 5 0 0 1 3-2zM7 15l2 2-5 5-2-2z"/>', trade: '<path d="M7 3v4h13v4H7v4L1 9zM17 11v4H4v4h13v4l6-6z" transform="translate(0 -1)"/>',
  fans: '<path d="M12 21C1 14 2 4 8 4c2.500 0 4 2 4 3 0-1 1.500-3 4-3 6 0 7 10-4 17z"/>', gift: '<path d="M3 8h8v4H3zM13 8h8v4h-8zM4 14h7v8H4zM13 14h7v8h-7zM12 7C6 7 5 2 8 2s4 5 4 5 1-5 4-5 2 5-4 5z"/>',
};
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${I[n]}</svg>`;
