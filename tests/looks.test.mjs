import test from 'node:test'; import assert from 'node:assert/strict';
import { IDOLS } from '../js/data.js'; import { lookOf } from '../js/looks.js';
import { wardrobe, COLLECTIONS } from '../js/wardrobe.js';
import { idolSVG } from '../js/art.js';
const keys = Object.keys(IDOLS), dup = (f) => { const m = {}; for (const k of keys) (m[f(k)] ??= []).push(k); return Object.values(m).filter((x) => x.length > 1); };
test('aynı grupta iki üye aynı saç modeli ve rengini taşımaz', () => assert.deepEqual(dup((k) => { const [s, c] = lookOf(k).sig.split('|'); return IDOLS[k].group + s + c; }), []));
test('iki farklı idol aynı saç + efekt + comeback kıyafetini paylaşmaz', () => { const real = (x) => new Set(x.map((k) => k.split('.')[1])).size > 1; assert.deepEqual(dup((k) => lookOf(k).sig + lookOf(k).fit[2]).filter(real), []); });

test('dört seviye farklı görünümler üretirken yüz ve ten sabit kalır', () => {
  for (const key of keys) {
    const base = lookOf(key);
    const variants = [0, 1, 2, 3].map(r => wardrobe(key, r));
    const styles = variants.map(l => [l.style, l.hair, l.kind, l.shadow, l.lip, ...l.pal].join('|'));
    assert.equal(new Set(styles).size, 4, key);
    variants.forEach((l, r) => {
      assert.equal(l.face, base.face);
      assert.equal(l.skin, base.skin);
      assert.equal(l.fem, base.fem);
      assert.ok(l.style && l.kind);
      assert.equal(l.pal.length, 3);
      for (const color of [l.hair, ...l.pal]) assert.match(color, /^#[\da-f]{6}$/i);
      const svg = idolSVG(key, r);
      assert.doesNotMatch(svg, /undefined|NaN/);
      assert.ok(svg.includes(l.hair));
    });
  }
});

test('özel koleksiyonlar doğru üye ve dönemi kullanır', () => {
  for (const [key, eras] of Object.entries(COLLECTIONS)) {
    assert.ok(IDOLS[key]);
    assert.equal(new Set(eras.map(l => l.title)).size, 4);
    eras.forEach((era, r) => assert.equal(wardrobe(key, r).title, era.title));
  }
  assert.equal(wardrobe('bts.jungkook', 2).title, 'Butter');
  assert.ok(wardrobe('blackpink.lisa', 2).diadem);
  assert.equal(wardrobe('aespa.karina', 3).kind, 'gown');
  assert.equal(wardrobe('skz.felix', 2).hair, '#348bef');
  assert.equal(wardrobe('twice.nayeon', 2).title, 'POP!');
});

test('her grubun dört gerçek dönemi var ve her kostüm adını taşıyor', async () => {
  const { ERAS } = await import('../js/donem.js'), { GROUPS } = await import('../js/data.js'), { wardrobe } = await import('../js/wardrobe.js');
  for (const g of GROUPS) { assert.equal(ERAS[g.id]?.length, 4, g.id); for (const m of g.members) assert.equal(new Set([0, 1, 2, 3].map((r) => wardrobe(m.key, r).title)).size, 4, m.key); }
});
