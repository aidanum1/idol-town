// Bütün çizimler kodla üretilir; fotoğraf, logo ya da resmî görsel kullanılmaz.
import { IDOLS, EGGS } from './data.js';
import { wardrobe } from './wardrobe.js';
const INK = '#1b2559';

// WebGL 2 olmayan cihazlarda aynı saç, ten ve kostüm renkleriyle portre.
export function idolSVG(key, r = 0, cls = '') {
  const L = wardrobe(key,r), [a,b,c] = L.pal;
  const skin = {fair:'#ffe0cd',warm:'#fbd3b5',tan:'#dda578',deep:'#a86f4b'}[L.skin];
  const iris = {brown:'#754130',hazel:'#9e7333',blue:'#386ac0',green:'#3d765b',gray:'#586382',violet:'#755899'}[L.lens];
  const long = L.fem && !['bun','bob','spacebuns','pony'].includes(L.style);
  const bangs = ['hime','bob','fringe','bowl','bangs'].includes(L.style) || L.bang==='full';
  const eyes = [-1,1].map(k => `<g transform="translate(60,58) scale(${k},1)">
    <path d="M6 0Q13 -8 21 -3Q15 6 6 0" fill="white"/>
    <ellipse cx="13.6" cy="-1" rx="3.9" ry="3.8" fill="${iris}"/>
    <circle cx="13.6" cy="-1" r="2.1" fill="#291d31"/><circle cx="${13-k}" cy="-2" r="1" fill="white"/>
    <path d="M5 0Q14 -8 24 -5L20 -2Q15 -6 5 0M5 -8Q12 -13 22 -10Q13 -11 5 -7" fill="#3e2433"/>
    <ellipse cx="19" cy="5" rx="6" ry="2" fill="#ff758a" opacity=".24"/>
    <path d="M29 61L12 38L0 66" fill="${b}"/>
    ${r>0 ? `<path d="M29 6l2 5-2 4-2-4Z" fill="${c}"/>` : ''}</g>`).join('');
  return `<svg class="idol ${cls}" viewBox="0 0 120 142" role="img" aria-label="${IDOLS[key].name}">
    <path fill="${L.hair}" d="M26 47C24 2 94 0 94 47L99 ${long?135:73}H23Z"/>
    <path fill="${skin}" d="M49 74H71L73 94L108 114H12L47 94Z"/>
    <path fill="${a}" d="M0 142L6 111Q7 104 45 96L60 123L75 96Q113 104 114 111L120 142Z"/>
    <path fill="${skin}" d="M29 48C29 8 91 8 91 48Q91 73 63 87Q60 89 57 87Q29 73 29 48"/>
    ${eyes}
    <path fill="#c34e65" d="M53 73Q60 75 67 73Q60 79 53 73"/>
    <path fill="${L.hair}" d="${bangs?'M25 55Q23 13 60 13Q96 13 96 55L78 44L76 49L62 45L58 49L36 44Z':'M24 59Q22 11 62 13Q98 12 96 65Q76 53 61 28Q52 46 24 59'}"/>
    ${long ? `<path fill="${L.hair}" d="M35 39Q28 68 40 102L29 141L29 93L24 49ZM85 38Q92 70 81 101L94 135L90 94L96 47Z"/>` : ''}
    <path d="M60 109l4 5-4 7-4-7Z" fill="${c}"/></svg>`;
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
  coins: '<circle cx="12" cy="12.600" r="10.400" fill="#c98514"/><circle cx="12" cy="11.600" r="10.400" fill="#ffc943"/><circle cx="12" cy="11.600" r="7.600" fill="#ffdf86" stroke="#e5a22b" stroke-width="1.2"/><path d="M13.200 5.500L8 12.700h3.600l-.8 5 5.200-7.200h-3.600z" fill="#b8740a"/>',
  snacks: '<rect x="3" y="4" width="18" height="7" rx="3.5" fill="#fff8ec" stroke="#b98d6a" stroke-width="1.4"/><rect x="3" y="12.500" width="18" height="7" rx="3.5" fill="#f0745f" stroke="#a8412f" stroke-width="1.4"/><path d="M6 6.700h7M6 15.200h7" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>',
  stars: '<path d="M12 1.500l3.200 6.700 7.300 1-5.300 5.100 1.300 7.300L12 18.100l-6.500 3.500 1.300-7.300L1.500 9.200l7.300-1z" fill="#a28cf0" stroke="#6a53c4" stroke-width="1.5" stroke-linejoin="round"/><path d="M8.200 10.300l2.500-.5L12 7" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".8"/>',
  lock: '<path d="M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zM9.500 10h5V7a2.500 2.500 0 0 0-5 0z"/>',
  market: '<path d="M3 3h18l2 6a3 3 0 0 1-5 2 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-5-2zM4 13h16v8H4z"/>', care: '<path d="M12 2l10 8h-3v11h-5v-6h-4v6H5V10H2z"/>', town: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', egg: '<path d="M12 2c4 0 8 6 8 12a8 8 0 0 1-16 0C4 8 8 2 12 2z"/>',
  idols: '<circle cx="12" cy="8" r="5"/><path d="M2 22c0-6 4-8 10-8s10 2 10 8z"/>', sets: '<rect x="2" y="5" width="9" height="14" rx="2"/><rect x="13" y="5" width="9" height="14" rx="2"/>',
  stage: '<path d="M15 2a5 5 0 0 1 5 8L9 15l-1-1 4-10a5 5 0 0 1 3-2zM7 15l2 2-5 5-2-2z"/>', trade: '<path d="M7 3v4h13v4H7v4L1 9zM17 11v4H4v4h13v4l6-6z" transform="translate(0 -1)"/>',
  fans: '<path d="M12 21C1 14 2 4 8 4c2.500 0 4 2 4 3 0-1 1.500-3 4-3 6 0 7 10-4 17z"/>', gift: '<path d="M3 8h8v4H3zM13 8h8v4h-8zM4 14h7v8H4zM13 14h7v8h-7zM12 7C6 7 5 2 8 2s4 5 4 5 1-5 4-5 2 5-4 5z"/>',
};
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${I[n]}</svg>`;
