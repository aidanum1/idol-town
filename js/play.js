// Sahne sekmesinin Oyunlar ve Etkinlik ekranları, seviye haritası ve oyun pencereleri.
import { GROUP, IDOLS, IDOL_KEYS, EGGS, GAME, LEVELS, WHEEL, MOVES, FESTS, FEST_STEPS } from './data.js';
import * as E from './engine.js';
import { icon } from './art.js';
import { wardrobe } from './wardrobe.js';
import { beep, jingle, playConcert, concertSpec } from './concert.js';
import { playMemory, playCatch, memSpec, catchSpec } from './games.js';

export function play(c) {
  const { S, now, pic, cost, loot, esc, nf, left, run, openOnce, open, paint } = c;
  const pct = (a, b) => `<div class="bar"><i style="width:${Math.min(100, (a / b) * 100)}%"></i></div>`, rnd = (n) => Math.floor(Math.random() * n);
  const stars3 = (n, cls = '') => `<span class="st3 ${cls}" role="img" aria-label="${n} yıldız">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}" style="--i:${i}">${icon('stars')}</i>`).join('')}</span>`;
  /** Oyunlarda görünecek idoller: en iyi kartların, eksik kalırsa oyundaki bütün idoller. */
  const cast = (n, seed = 0) => { const xs = [...S().idols].sort((a, b) => b.r - a.r || b.l - a.l), seen = new Map(); for (const i of xs) if (!seen.has(i.k)) seen.set(i.k, i.r); const a = [...seen]; for (let i = 0; a.length < Math.max(n, 6); i++) { const k = IDOL_KEYS[(i * 67 + 11) % IDOL_KEYS.length]; if (!seen.has(k)) a.push([k, 1]); } const m = Math.min(a.length, 12); return Array.from({ length: n }, (_, i) => a[(seed * 3 + i) % m]); };

  /* ---------- oyun listesi ---------- */
  const ART = {
    concert: (a) => `<span class="beam"></span><span class="beam"></span><span class="beam"></span>${a.map((x) => pic(...x)).join('')}<span class="crowd"></span>`,
    quiz: (a) => `<span class="disk"></span>${pic(...a[0])}<span class="ask">?</span>`,
    mem: (a) => a.map((x) => `<span class="mc">${pic(...x)}</span>`).join(''),
    catch: (a) => `<span class="lt"></span><span class="lt"></span><span class="lt"></span><span class="lt"></span>${pic(...a[1])}`,
    shadow: (a) => `<span class="moon"></span>${pic(...a[2])}`,
    duel: (a) => `${pic(...a[0])}<b>VS</b>${pic(...a[1])}`,
    wheel: () => '<span class="mini-wheel"></span>',
  };
  const DESC = {
    concert: 'Notalar davula gelince vur, şarkının ezgisini sen çal.', quiz: 'Şarkı, grup ve üye soruları. On soruda ne kadar iyisin?',
    mem: 'Kartlara bak, aklında tut, süre dolmadan eşlerini bul.', catch: 'Gökten yağan lightstickleri topla, kara bulutlardan kaç.',
    shadow: 'Beş gölgeden idolleri tanı.', duel: 'Üç idolünle rakip kadronun hamlesini oku ve üstün gel.',
  };
  const going = (s, g) => (g === 'quiz' ? s.mini.quiz : g === 'shadow' ? s.mini.shadow : g === 'duel' ? s.mini.duel : null);
  const block = (s, g) => (going(s, g) ? '' : g === 'concert' ? (!E.building(s, 'stage') ? 'Önce Konser Alanı kur' : !s.idols.length ? 'Önce bir idol kazan' : s.concert.next > now() ? `Sahne hazırlanıyor ${left(s.concert.next)}` : '') : s.mini.left[g] < 1 ? 'Yarın yenilenir' : g === 'duel' && s.idols.length < 3 ? 'En az 3 idol gerekiyor' : '');
  function games() {
    const s = S(), t = now(), mul = E.gameMul(t), day = E.dayOf(t), tot = Object.values(s.gl).flat().reduce((a, b) => a + b, 0);
    const card = (g, i) => { const l = E.openLv(s, g), off = block(s, g), n = s.mini.left[g], a = cast(3, day + i);
      return `<button class="gcard g-${g}" data-a="lv" data-g="${g}"><span class="gart" aria-hidden="true">${ART[g](a)}</span><span class="gtx"><span class="row"><b class="x">${GAME[g].n}</b><span class="glv">Seviye ${l}</span></span><span class="mut">${DESC[g]}</span><span class="gft">${off ? `<span class="mut">${off}</span>` : going(s, g) ? '<b>Yarım kalan oyunun var</b>' : `<span>En çok ${cost({ coins: E.payout(s, g, l, 1, t) })}</span>`}<span class="mut num">${g === 'concert' ? `${n} tam ödül` : `${n} hak`}</span></span></span></button>`; };
    return `<p class="box note">Her oyunun ${LEVELS} seviyesi var. Üst seviyeler zorlaşır ve daha çok ışık kazandırır. İlk kez aldığın her yıldız sana bir ${icon('stars')} verir. Topladığın: <b class="num">${tot}/${LEVELS * 18}</b>${mul > 1 ? ` <b>Şu an mini oyun kârı ${mul} kat!</b>` : ' Her akşam 20.00-22.00 arasında mini oyun kârı iki katına çıkar.'}</p><br><div class="gamegrid">`
      + Object.keys(GAME).map(card).join('') + `<button class="gcard g-wheel" data-a="wheel" ${s.mini.wheel ? '' : 'disabled'}><span class="gart" aria-hidden="true">${ART.wheel()}</span><span class="gtx"><b>Şans Çarkı</b><span class="mut">Günde bir kez bedava çevir. Kristal Yumurta bile çıkabilir.</span><span class="gft">${s.mini.wheel ? '<b>Bugünkü çevirişin hazır</b>' : '<span class="mut">Yarın yine gel</span>'}</span></span></button></div>`;
  }

  /* ---------- seviye haritası ---------- */
  const sel = {};
  const pc = (x) => `%${Math.round(x * 100)}`;
  const RULE = {
    concert: (l) => { const p = concertSpec(l); return [`${Math.round(60 / p.beat)} vuruş`, p.pair ? 'Çift notalar' : 'Tek notalar', `Nota ${p.fall.toLocaleString('tr', { maximumFractionDigits: 1 })} sn'de gelir`, 'İsabet: %60, %80, %95']; },
    quiz: (l) => ['10 soru', `Soru başına ${secs(l)} sn`, l < 4 ? 'Karışık gruplar' : l < 9 ? 'Aynı nesilden şıklar' : 'Birbirine çok yakın şıklar', 'Doğru: 6, 8, 10'],
    mem: (l) => { const p = memSpec(l); return [`${p.n} çift`, `${p.sec} sn`, p.twin ? `${p.twin} idolün iki ayrı kostümü var` : 'Her idol tek kostümle', 'Az hamle, çok yıldız']; },
    catch: (l) => { const p = catchSpec(l); return ['25 sn', `Hız ${pc(p.v / catchSpec(1).v)}`, `Işıkların ${pc(p.goal)} kadarını topla`, '3 kez ıslanırsan biter']; },
    shadow: (l) => ['5 gölge', `Gölge başına ${secs(l) + 2} sn`, l < 7 ? 'Şarkı ipucu var' : 'İpucu yok', l < 5 ? 'Karışık şıklar' : l < 9 ? 'Aynı nesilden şıklar' : 'Aynı gruptan şıklar', 'Doğru: 3, 4, 5'],
    duel: (l) => ['3 raunt', `Rakip gücü ${pc(0.82 + 0.014 * l)}-${pc(0.98 + 0.022 * l)}`, 'İki galibiyet yeter', `Günün grubu ${esc(E.starGroup(now()).name)} %20 güçlü`],
  };
  const secs = (l) => Math.round(15 - 0.3 * l);
  function lvDlg(g) {
    const s0 = S(); if (going(s0, g)) return H.goon({ g }); sel[g] = Math.min(sel[g] ?? 99, E.openLv(s0, g));
    open(() => { const s = S(), max = E.openLv(s, g), pas = E.passed(s, g), l = Math.min(sel[g], max), arr = s.gl[g] ?? [], fee = E.entry(s, g, l), off = block(s, g), poor = s.coins < fee;
      return `<div class="mid"><h2>${GAME[g].n}</h2><p class="mut">${DESC[g]}</p></div><div class="lvmap">${Array.from({ length: LEVELS }, (_, i) => { const n = i + 1, ok = n <= max; return `<button data-a="lvsel" data-g="${g}" data-l="${n}" aria-pressed="${n === l}" ${ok ? '' : 'disabled'} class="${arr[i] ? 'done' : ''}"><b class="num">${n}</b>${ok ? stars3(arr[i] ?? 0) : icon('lock')}</button>`; }).join('')}</div>${pas > max ? `<p class="mut mid">${max + 1}. seviye için oyuncu seviyen ${E.needLv(max + 1)} olmalı.</p>` : ''}
<div class="box lvinfo"><h3>${l}. seviye</h3><div class="chips">${RULE[g](l).map((x) => `<span>${x}</span>`).join('')}</div><div class="pay"><span>Geçersen <b>${cost({ coins: E.payout(s, g, l, 0.6, now()) })}</b></span><span>3 yıldızla <b>${cost({ coins: E.payout(s, g, l, 1, now()) })}</b></span></div><p class="mut small">${g === 'concert' && s.mini.left.concert < 1 ? 'Bugünün tam ödüllü konserleri bitti: giriş ve ödül azaldı.' : 'Geçemezsen girişinin bir kısmı geri döner, başka ışık kaybetmezsin.'}</p></div><div class="stack"><button class="btn" data-a="lvgo" data-g="${g}" data-l="${l}" ${off || poor ? 'disabled' : ''}>${off || (poor ? 'Işığın yetmiyor' : `Oyna <span class="fee">${cost({ coins: fee })}</span>`)}</button></div>`; });
  }
  /** Bütün oyunların ortak sonuç ekranı */
  function result(x, text = '') {
    if (!x) return paint(); const g = x.g, s = S(), next = x.st && x.lv < LEVELS ? x.lv + 1 : x.lv, can = next <= E.openLv(s, g); if (can) sel[g] = next;
    jingle(x.st ? [523, 659, 784, 1047].slice(0, 1 + x.st) : [330, 262]); if (x.st) c.confetti();
    openOnce(`<div class="mid ${x.st ? 'win' : ''}"><p class="mut">${GAME[g].n} · ${x.lv}. seviye</p><h2>${['Az kaldı!', 'Seviyeyi geçtin!', 'Çok iyiydi!', 'Kusursuz!'][x.st]}</h2>${stars3(x.st, 'big')}<p>${text}</p><p class="big2">${loot(x.r)}</p>${x.up ? `<p class="unlock">${E.needLv(x.lv + 1) <= E.levelOf(s.xp) ? `${x.lv + 1}. seviye açıldı!` : `${x.lv + 1}. seviye, oyuncu seviyen ${E.needLv(x.lv + 1)} olunca açılacak.`}</p>` : x.st ? '' : '<p class="mut">Seviyeyi geçmek için en az bir yıldız gerekiyor.</p>'}<div class="stack">${block(s, g) && g !== 'concert' ? '' : `<button class="btn" data-a="lv" data-g="${g}">${x.st && can && next > x.lv ? 'Sıradaki seviye' : 'Yeniden oyna'}</button>`}<button class="btn w" data-a="close">Tamam</button></div></div>`);
  }
  const over = (ev, text) => { const x = ev.find((y) => y.e === 'game'); return x && result(x, typeof text === 'function' ? text(x) : text); };

  function fest() {
    const s = S(), t = now(), f = E.festOf(t), nx = FESTS[(FESTS.indexOf(f) + 1) % FESTS.length], sg = E.starGroup(t), h = E.lightHour(t), next = FEST_STEPS.find((x) => x.p > s.fest.p);
    return `<div class="fest"><div class="x"><h2>${f.n}</h2><p>${f.d}</p><p>Bitmesine ${left(E.weekEnd(t))}</p></div><div class="pts"><b class="num">${s.fest.p}</b><span>puan</span></div></div>
<p class="mut">Yumurta aç, konser ver, mini oyun oyna, turneye çık: hepsi puan kazandırır.${next ? ` Sıradaki ödüle ${next.p - s.fest.p} puan kaldı.` : ''} Puanlar ve alınmamış ödüller pazartesi sıfırlanır.</p><br><div class="list">${FEST_STEPS.map((x, n) => `<div class="box row"><div class="x"><b>${x.p} puan: ${loot(E.worth(s, x.r)).replace(/^ \+ /, '')}</b>${pct(s.fest.p, x.p)}</div>${s.fest.c[n] ? '<b class="mut">Alındı</b>' : `<button class="btn sm" data-a="act" data-type="claimFest" data-n="${n}" ${s.fest.p >= x.p ? '' : 'disabled'}>Al</button>`}</div>`).join('')}</div>
<h3 class="sec">Bugün</h3><div class="grid big"><div class="box"><h3>Günün grubu: ${esc(sg.name)}</h3><p class="mut">Sahne Düellosu'nda üyeleri %20 daha güçlü.</p><div class="minis">${sg.members.slice(0, 5).map((m) => `<span>${pic(m.key, 1)}${esc(m.name)}</span>`).join('')}</div></div><div class="box"><h3>Işık Saati ${h ? 'başladı!' : '20.00-22.00'}</h3><p class="mut">Mini oyun kârı ${h ? 'şu an artmış durumda' : 'her akşam bu saatlerde artar'}.</p></div><div class="box"><h3>Haftaya: ${nx.n}</h3><p class="mut">${nx.d}</p></div></div>`;
  }

  /* ---------- sorulu oyunlar ---------- */
  let clock = 0, hist = [];
  const dots = (m) => `<div class="dots" role="img" aria-label="${m.n + 1}. soru, ${m.ok} doğru">${m.q.map((_, i) => `<i class="${i < m.n ? (hist[i] === false ? 'no' : hist[i] ? 'yes' : 'past') : i === m.n ? 'cur' : ''}"></i>`).join('')}</div>`;
  /** Süre çubuğu: dolunca soru yanlış sayılır. Pencere kapanırsa durur, dönünce soru baştan başlar. */
  const timed = (sec, out) => { clearTimeout(clock); const el = document.querySelector('.qtime'); clock = setTimeout(() => { if (el?.isConnected) out(); }, sec * 1000); return el; };
  const qbar = (sec) => `<div class="qtime"><i style="animation-duration:${sec}s"></i></div>`;
  function quizDlg() {
    const m = S().mini.quiz; if (!m) return; const q = m.q[m.n], t = secs(m.lv); if (!m.n) hist = [];
    const head = q.kind === 'song' ? `<h2>Bu şarkı kimin?</h2><div class="record"><i></i><b>${esc(q.t)}</b></div>` : q.kind === 'group' ? `<h2>${esc(IDOLS[q.k].name)} hangi grupta?</h2><div class="hero one">${pic(q.k, 1)}</div>` : `<h2>Hangisi ${esc(GROUP[q.g].name)} üyesi değil?</h2>`;
    openOnce(`<div class="mid qz">${dots(m)}${qbar(t)}${head}<div class="quizopts ${q.kind === 'odd' ? 'faces' : ''}">${q.opts.map((o, n) => `<button class="btn w" data-a="ans" data-n="${n}">${q.kind === 'odd' ? pic(o, 1) : ''}${esc(q.kind === 'odd' ? IDOLS[o].name : GROUP[o].name)}</button>`).join('')}</div><div id="res"></div></div>`); timed(t, () => H.ans({ n: -1 }).catch(c.fail));
  }
  function shadowDlg() {
    const m = S().mini.shadow; if (!m) return; const q = m.q[m.n], t = secs(m.lv) + 2; if (!m.n) hist = [];
    openOnce(`<div class="mid qz">${dots(m)}${qbar(t)}<h2>Bu kim?</h2><div class="screen shade">${pic(q.k, q.r)}</div>${m.lv < 7 ? `<p class="clue">İpucu: <b>${esc(wardrobe(q.k, q.r).title)}</b></p>` : ''}<div class="quizopts">${q.opts.map((o, n) => `<button class="btn w" data-a="shans" data-n="${n}">${esc(IDOLS[o].name)}${m.lv < 12 ? `<small class="mut">${esc(GROUP[IDOLS[o].group].name)}</small>` : ''}</button>`).join('')}</div><div id="res"></div></div>`); timed(t, () => H.shans({ n: -1 }).catch(c.fail));
  }
  async function answer(type, d, right, again) {
    clearTimeout(clock); document.querySelector('.qtime')?.classList.add('stop'); const bs = [...document.querySelectorAll('.quizopts .btn')]; bs.forEach((b) => { b.disabled = true; });
    const ev = await run({ type, n: +d.n }), x = ev.find((y) => y.e === 'quiz' || y.e === 'shadow'); if (!x || !bs[0]?.isConnected) return; hist.push(x.ok);
    bs[right(x)].classList.add('right'); if (!x.ok) { if (bs[x.n]) bs[x.n].classList.add('wrong'); bs[0].closest('.dlg').classList.add('shake'); } document.querySelector('.shade')?.classList.remove('shade'); jingle(x.ok ? [659, 988] : [220, 165]);
    document.querySelector('.dots .cur')?.classList.add(x.ok ? 'yes' : 'no'); document.querySelector('#res').innerHTML = `<p class="${x.ok ? 'yes' : 'no'}"><b>${x.ok ? 'Doğru!' : x.n < 0 ? 'Süre doldu' : 'Olmadı, doğrusu yeşil olan'}</b></p>`;
    setTimeout(() => { if (!bs[0].isConnected) return; if (x.end) over(ev, (y) => `${y.of} sorudan ${y.ok} doğru.`); else again(); }, x.ok ? 900 : 1700);
  }

  /* ---------- düello ---------- */
  let who = null;
  const FORM = ['#ff9dbb', '#7db8ff', '#ffc94d'];
  const chip = (f) => `<span class="form" style="--c:${FORM[f]}">${MOVES[f]}</span>`;
  function duelDlg() {
    const d = S().mini.duel; if (!d) return; const foe = d.foe[d.n]; if (d.me[who]?.u != null || !d.me[who]) who = d.me.findIndex((x) => x.u == null); const me = d.me[who];
    const verdict = (m) => { const rel = (m - foe.f + 3) % 3; return rel === 1 ? 'üstün gelir' : rel === 2 ? 'yenilir' : 'eşit kalır'; };
    openOnce(`<div class="mid"><h2>${d.n + 1}. raunt</h2><p class="mut">${d.lv}. seviye · ${d.w} galibiyet</p><div class="duel"><div class="fig">${pic(me.k, me.r)}<b>${esc(IDOLS[me.k].name)}</b><span class="num mut">Güç ${me.p}</span>${chip(me.f)}</div><b class="vs">VS</b><div class="fig">${pic(foe.k, foe.r)}<b>${esc(IDOLS[foe.k].name)}</b><span class="num mut">Güç ${foe.p}</span>${chip(foe.f)}</div></div>
<div class="bench">${d.me.map((x, i) => `<button data-a="dwho" data-i="${i}" aria-pressed="${i === who}" ${x.u != null ? 'disabled' : ''}>${pic(x.k, x.r)}<span class="num">${x.p}</span>${chip(x.f)}</button>`).join('')}</div><p>Rakip bugün <b>${MOVES[foe.f]}</b> formunda, büyük ihtimalle onu oynar.</p><div class="moves">${MOVES.map((m, i) => `<button class="btn" data-a="dmove" data-m="${i}"><b>${m}</b><small>${i === me.f ? 'formda +%20<br>' : ''}${MOVES[foe.f]} karşısında ${verdict(i)}</small></button>`).join('')}</div><p class="mut small">Dans vokali, rap dansı, vokal rapi yener. Üstün hamle gücünü %40 artırır.</p></div>`);
  }
  const H = {
    lv: (d) => lvDlg(d.g), lvsel: (d) => { sel[d.g] = +d.l; paint(); },
    goon: (d) => (d.g === 'quiz' ? quizDlg() : d.g === 'shadow' ? shadowDlg() : duelDlg()),
    concert: () => lvDlg('concert'), quiz: () => lvDlg('quiz'),
    async lvgo(d) {
      const g = d.g, lv = +d.l;
      if (g === 'concert') { const band = cast(3).map((x) => pic(...x)).join(''); await run({ type: 'concertStart', lv }); const r = await playConcert(lv, band); if (!r) return c.close(); return over(await run({ type: 'concertEnd', acc: r.acc }), `İsabet ${pc(r.acc)}, en uzun seri ${r.best}.`); }
      if (g === 'mem') { const p = memSpec(lv), have = [...new Set(S().idols.map((i) => i.k))].sort(() => Math.random() - 0.5), pool = have.slice(0, p.n - p.twin); while (pool.length < p.n - p.twin) { const k = IDOL_KEYS[rnd(IDOL_KEYS.length)]; if (!pool.includes(k)) pool.push(k); }
        const cards = pool.flatMap((k, i) => { const r = rnd(4); return i < p.twin ? [[k, r], [k, (r + 1 + rnd(3)) % 4]] : [[k, r]]; }); await run({ type: 'gameStart', g, lv }); const r = await playMemory(lv, cards, pic, (k) => esc(IDOLS[k].name)); return r ? over(await run({ type: 'gameEnd', score: r.score }), r.all ? `${r.moves} hamlede bitirdin.` : 'Süre doldu.') : c.close(); }
      if (g === 'catch') { const me = pic(...cast(1)[0]); await run({ type: 'gameStart', g, lv }); const r = await playCatch(lv, me); return r ? over(await run({ type: 'gameEnd', score: r.score }), r.lives > 0 ? `Hedef ${r.goal}, topladığın ${r.pts} puan.` : 'Üç kez ıslandın.') : c.close(); }
      if (g === 'quiz') { await run({ type: 'quizNext', lv }); return quizDlg(); }
      if (g === 'shadow') { await run({ type: 'shadowNext', lv }); return shadowDlg(); }
      c.pickDlg('Düello kadrosu', 3, async (p) => { await run({ type: 'duelStart', ids: [...p.sel], lv }); who = null; duelDlg(); }, () => `<p class="mut">Farklı formlardan seçersen her rakibe cevabın olur. Üstlerindeki renk bugünkü formlarını gösterir.</p>`, `Sahneye çık <span class="fee">${cost({ coins: E.entry(S(), 'duel', lv) })}</span>`, true, (i) => chip(E.formOf(i.k, now())));
    },
    ans: (d) => answer('quizAnswer', d, (x) => x.q.ans, quizDlg), shans: (d) => answer('shadowAnswer', d, (x) => x.opts.indexOf(x.k), shadowDlg),
    dwho: (d) => { who = +d.i; duelDlg(); }, duelnext: () => duelDlg(),
    async dmove(d) {
      document.querySelectorAll('.moves .btn').forEach((b) => { b.disabled = true; }); const ev = await run({ type: 'duelPlay', m: +d.m, i: who }), x = ev.find((y) => y.e === 'duel'); if (!x) return; who = null; jingle(x.win ? [659, 880] : [262, 220]);
      const side = (y, m, n, on) => `<div class="fig ${on ? 'on' : ''}">${pic(y.k, y.r)}<b>${esc(IDOLS[y.k].name)}</b>${chip(m)}<span class="score num">${nf(n)}</span></div>`, top = Math.max(x.x, x.y);
      openOnce(`<div class="mid"><h2>${x.win ? 'Raunt senin!' : 'Raunt rakibin'}</h2><div class="duel clash">${side(x.me, x.m, x.x, x.win)}<b class="vs">VS</b>${side(x.foe, x.f, x.y, !x.win)}</div><div class="power"><i class="${x.win ? 'on' : ''}" style="width:${(x.x / top) * 50}%"></i><i class="${x.win ? '' : 'on'}" style="width:${(x.y / top) * 50}%"></i></div><p>${x.rel === 1 ? `${MOVES[x.m]}, ${MOVES[x.f]} hamlesini yendi.` : x.rel === 2 ? `Rakibin ${MOVES[x.f]} hamlesi ${MOVES[x.m]} hamlesine üstün geldi.` : 'Aynı hamle: güçler konuştu.'}</p><div class="stack"><button class="btn" id="dn">${x.end ? 'Sonucu gör' : 'Sıradaki raunt'}</button></div></div>`);
      document.querySelector('#dn').onclick = () => (x.end ? over(ev, `${x.w} raunt kazandın.`) : duelDlg());
    },
    wheel() {
      const seg = 360 / WHEEL.length, cols = ['#ff8f86', '#ffe07a', '#7fe0c1', '#a9dbf7'], s = S();
      openOnce(`<div class="mid"><h2>Şans Çarkı</h2><div class="wheel"><i class="pin"></i><div class="disc" style="background:conic-gradient(${WHEEL.map((_, i) => `${cols[i % 4]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})">${WHEEL.map((w, i) => `<span style="transform:rotate(${(i + 0.5) * seg}deg) translateY(-92px)">${w.egg ? `${icon('egg')}<small>${EGGS[w.egg].n.split(' ')[0]}</small>` : cost(E.worth(s, w))}</span>`).join('')}</div></div><div id="res"><button class="btn block" data-a="spin">Çevir</button></div></div>`);
    },
    async spin() {
      const b = document.querySelector('[data-a=spin]'); b.disabled = true; let x;
      try { x = (await run({ type: 'wheel' })).find((y) => y.e === 'wheel'); } catch (e) { b.disabled = false; throw e; }
      const disc = document.querySelector('.disc'); if (!disc) return; const seg = 360 / WHEEL.length, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      disc.style.transform = `rotate(${(calm ? 0 : 2160) - (x.n + 0.5) * seg}deg)`; for (let i = 0; i < 14 && !calm; i++) beep(700, 0.05 + i * i * 0.017, 0.04, 'square', 0.04);
      setTimeout(() => { if (disc.isConnected) c.rewardDlg('Çark durdu!', x.r); }, calm ? 200 : 3900);
    },
  };
  return { H, views: { games, fest }, alert: () => { const s = S(); return !!s.mini?.wheel || FEST_STEPS.some((x, n) => s.fest && s.fest.p >= x.p && !s.fest.c[n]); } };
}
