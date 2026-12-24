import test from 'node:test'; import assert from 'node:assert/strict';
import { IDOLS } from '../js/data.js'; import { lookOf } from '../js/looks.js';
const keys = Object.keys(IDOLS), dup = (f) => { const m = {}; for (const k of keys) (m[f(k)] ??= []).push(k); return Object.values(m).filter((x) => x.length > 1); };
test('aynı grupta iki üye aynı saç modeli ve rengini taşımaz', () => assert.deepEqual(dup((k) => { const [s, c] = lookOf(k).sig.split('|'); return IDOLS[k].group + s + c; }), []));
test('iki farklı idol aynı saç + efekt + comeback kıyafetini paylaşmaz', () => { const real = (x) => new Set(x.map((k) => k.split('.')[1])).size > 1; assert.deepEqual(dup((k) => lookOf(k).sig + lookOf(k).fit[2]).filter(real), []); });
