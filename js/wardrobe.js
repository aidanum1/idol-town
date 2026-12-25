// Kart, vitrin ve SVG aynı tarifi kullanır. Dizi sırası RAR ile aynıdır.
// Referanslar ve uyarlanan ayrıntılar dev/referanslar.md içinde.
import { lookOf } from './looks.js';
import { eraLook } from './donem.js';
import { IDOLS } from './data.js';

function era(title, style, hair, kind, colors, shadow, lip, acc, detail = {}) {
  return { title, style, hair, kind, pal: colors.split(' ').map((c) => '#' + c), shadow, lip, acc, ...detail };
}

export const COLLECTIONS = {
  'bts.jungkook': [
    era('Calvin Klein · 2023', 'wolf', '#251f2b', 'denim', '536f91 fffaf4 b8d9e7', null, 'nude', 'earring'),
    era('Dreamers · Katar 2022', 'curtain', '#211e29', 'bomber', '201e2b 100f1b e1edff', 'brown', 'coral', 'earring', {
      crystals: true,
    }),
    era('Butter', 'part', '#683ea4', 'track', '302139 251d31 edb64d', 'violet', 'rose', 'earring', {
      tip: '#9964d4',
      root: '#372343',
    }),
    era('Grammy · 2022', 'comma', '#302430', 'suit', '496597 405885 cde5ff', 'brown', 'rose', 'earring', { flower: true }),
  ],
  'blackpink.lisa': [
    era('Paris yolculuğu · 2022', 'hime', '#ebc887', 'hoodie', 'aeb1bd f6f3ee 303140', 'peach', 'nude', null, { root: '#967052' }),
    era('Money · Coachella 2023', 'bangs', '#38232a', 'dress', 'd39539 ffe5ae fff3ca', 'gold', 'coral', 'earring', {
      bang: 'full',
      crystals: true,
      gloves: true,
    }),
    era('LALISA', 'bob', '#241c28', 'royal', 'cf892d 332435 ffe8a6', 'gold', 'red', 'earring', { bang: 'full', diadem: true }),
    era('Oscar · 2025', 'long', '#402b2a', 'tux', '201e28 fffcf6 d52841', 'brown', 'rose', 'earring', { bang: 'see', flower: true }),
  ],
  'aespa.karina': [
    era('Incheon · 2022', 'long', '#242033', 'knit', 'b7c7e9 fbf2e8 6b79ae', 'peach', 'nude', null),
    era('Spicy', 'wavy', '#f5d291', 'cheer', 'eb608f fff3f9 64304c', 'pink', 'coral', 'pins', { root: '#b38966' }),
    era('Supernova', 'pony', '#191a32', 'cyber', '453e70 c5daff ff4ea8', 'pink', 'rose', 'choker', {
      bang: 'none',
      tip: '#514382',
      stars: true,
    }),
    era('Cannes · 2023', 'bun', '#1c1826', 'gown', '211c2d 393248 c01c40', 'silver', 'red', 'earring', { jewel: true }),
  ],
  'skz.felix': [
    era('New York · 2024', 'longm', '#f5dda6', 'knit', 'fcf9f0 283968 cb4b57', null, 'nude', 'phones', { stripe: true }),
    era('Louis Vuitton · Paris 2024', 'longm', '#f8eac9', 'runway', 'faf8ef c0c6d9 92a6c7', 'silver', 'rose', null, {
      tip: '#fff8e8',
      gloves: true,
    }),
    era('S-Class · Music Bank', 'mullet', '#348bef', 'leather', '242131 36425d 9eeeff', 'silver', 'coral', 'earring', {
      tip: '#83e3ff',
      root: '#28377d',
    }),
    era('Met Gala · 2024', 'longm', '#edd6a0', 'suit', 'fffaf1 f0e9dc c8a464', 'gold', 'rose', 'earring', {
      flower: true,
      streak: '#fff6e1',
    }),
  ],
  'twice.nayeon': [
    era('Incheon · 2019', 'long', '#54322e', 'knit', 'b398ce fff2fa 694882', 'peach', 'coral', null),
    era('ABCD', 'wavy', '#37232b', 'jersey', 'fffaf3 5383b2 b7d8ec', 'brown', 'rose', 'earring', { shorts: true }),
    era('POP!', 'halfup', '#f3ca77', 'dress', 'd72444 fff1ea ffd15c', 'pink', 'red', 'ribbon', { bang: 'curtain', crystals: true }),
    era('Dream Concert · 2017', 'side', '#673c32', 'gown', 'fff3eb 292435 e9ab95', 'peach', 'rose', 'earring', { lace: true }),
  ],
};

export function wardrobe(key, r = 0) {
  const base = lookOf(key),
    ref = COLLECTIONS[key]?.[r];
  if (ref)
    return { ...base, bang: undefined, root: null, inner: null, streak: null, half: null, tip: null, hl: null, gem: r >= 2, ...ref };
  // Kıyafet grubun gerçek döneminden, saç üyenin bilinen görünümünden gelir. Aynı yüz ve ten dört kartta da sabit.
  const era = eraLook(IDOLS[key].group, base.no, r, base.fem),
    own = !['suit', 'tux', 'gown', 'royal'].includes(era.kind) || r < 3,
    natural = { tip: null, streak: null, hl: null, half: null, inner: null };
  const look = { ...base, kind: base.fit[r], ...(own ? {} : { acc: 'earring' }), ...era };
  if (r === 0) return { ...look, ...natural, shadow: null, lip: 'nude', gem: false, stars: false, hair: base.root ?? base.hair, root: null };
  if (r === 1)
    return {
      ...look,
      shadow: base.shadow ?? 'brown',
      style: base.fem
        ? ['bob', 'lob', 'hime'].includes(base.style)
          ? 'lob'
          : ['pony', 'twin', 'halfup'][base.no % 3]
        : ['fringe', 'curtain', 'part'][base.no % 3],
      bang: undefined,
    };
  if (r === 2) return { ...look, shadow: base.shadow ?? 'silver', gem: true };
  return {
    ...look,
    shadow: 'gold',
    lip: base.fem ? 'red' : 'rose',
    style: base.fem ? ['bun', 'wavy', 'slick'][base.no % 3] : ['comma', 'updo', 'curtain'][base.no % 3],
    bang: undefined,
  };
}
