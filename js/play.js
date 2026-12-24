// Sahne sekmesinin Oyunlar, Etkinlik ve Yayın ekranları.
import { GROUP, GROUPS, IDOLS, IDOL_KEYS, EGGS, GAMES, WHEEL, MOVES, FESTS, FEST_STEPS } from './data.js';
import * as E from './engine.js';
import { icon } from './art.js';
import { beep, jingle } from './concert.js';
import { playMemory, playCatch } from './games.js';

const KINDS = { dalga: ['Lightstick Dalgası', 'Sohbet 2 dakikada hedef sayıya ulaşırsa katılan herkes büyük ödül alır.', '!ışık'], yumurta: ['Yumurta Yağmuru', '60 saniye içinde yazan herkese Yayın Yumurtası. Günde bir yumurta, sonrası ışık.', '!yumurta'], quiz: ['Sohbet Quizi', '60 saniyelik K-pop sorusu. Doğru bilenler ışık ve yıldız alır.', '1, 2, 3 ya da 4'], oylama: ['Bias Oylaması', 'İki idol yarışır. Kazananı seçenler fazladan yıldız alır.', '1 ya da 2'] };

export function play(c) {
  const { S, now, pic, cost, loot, esc, nf, left, run, open, openOnce, paint, social, game, sub } = c;
  let live = null, liveAt = 0, busy = false; const vote = { x: null, y: null }; let goal = 10;
  const pct = (a, b) => `<div class="bar"><i style="width:${Math.min(100, (a / b) * 100)}%"></i></div>`;
  const spoils = (r) => loot(r).replace(/^ \+ /, '');

  function games() {
    const s = S(), m = s.mini, t = now(), mul = E.gameMul(t), sg = E.starGroup(t);
    const box = (n, d, g, btn, a, off) => `<div class="box eggbox"><h3>${n}</h3><p class="mut">${d}</p>${g ? `<p><b class="num">${m.left[g] + (g === 'shadow' && m.shadow ? 1 : 0)}/${GAMES[g]}</b> hak</p>` : ''}<button class="btn block" data-a="${a}" ${off ? 'disabled' : ''}>${off || btn}</button></div>`;
    const out = (g) => (m.left[g] ? '' : 'Yarın yenilenir');
    return `<p class="box note">${mul > 1 ? `<b>Şu an mini oyun ödülleri ${mul} kat!</b> ` : ''}Işık Saati her akşam 20.00-22.00 arasında mini oyun ödüllerini artırır.</p><br><div class="grid big">`
      + box('Şans Çarkı', 'Günde bir kez bedava çevir. Kristal Yumurta bile çıkabilir.', '', 'Çarkı çevir', 'wheel', m.wheel ? '' : 'Yarın yine gel')
      + box('Kart Eşleştirme', 'Sekiz çift kartı en az hamleyle bul.', 'mem', 'Oyna', 'mem', out('mem'))
      + box('Yakala', '25 saniye boyunca lightstick ve yıldız topla, buluttan kaç. Tteok kazandırır.', 'catch', 'Oyna', 'catch', out('catch'))
      + box('Gölge Tahmini', 'Siluetten idolü tanı.', 'shadow', 'Gölgeyi göster', 'shadow', m.shadow ? '' : out('shadow'))
      + box('Sahne Düellosu', `3 idolünle rakip kadroya karşı çık. Günün grubu <b>${esc(sg.name)}</b> %20 daha güçlü.`, 'duel', m.duel ? 'Düelloya dön' : 'Kadro seç', 'duel', m.duel ? '' : s.idols.length < 3 ? 'En az 3 idol gerekiyor' : out('duel')) + '</div>';
  }

  function fest() {
    const s = S(), t = now(), f = E.festOf(t), nx = FESTS[(FESTS.indexOf(f) + 1) % FESTS.length], sg = E.starGroup(t), h = E.lightHour(t), next = FEST_STEPS.find((x) => x.p > s.fest.p);
    return `<div class="fest"><div class="x"><h2>${f.n}</h2><p>${f.d}</p><p>Bitmesine ${left(E.weekEnd(t))}</p></div><div class="pts"><b class="num">${s.fest.p}</b><span>puan</span></div></div>
<p class="mut">Yumurta aç, konser ver, mini oyun oyna, turneye çık: hepsi puan kazandırır.${next ? ` Sıradaki ödüle ${next.p - s.fest.p} puan kaldı.` : ''} Puanlar ve alınmamış ödüller pazartesi sıfırlanır.</p><br><div class="list">${FEST_STEPS.map((x, n) => `<div class="box row"><div class="x"><b>${x.p} puan: ${spoils(x.r)}</b>${pct(s.fest.p, x.p)}</div>${s.fest.c[n] ? '<b class="mut">Alındı</b>' : `<button class="btn sm" data-a="act" data-type="claimFest" data-n="${n}" ${s.fest.p >= x.p ? '' : 'disabled'}>Al</button>`}</div>`).join('')}</div>
<h3 class="sec">Bugün</h3><div class="grid big"><div class="box"><h3>Günün grubu: ${esc(sg.name)}</h3><p class="mut">Sahne Düellosu'nda üyeleri %20 daha güçlü.</p><div class="minis">${sg.members.slice(0, 5).map((m) => `<span>${pic(m.key, 1)}${esc(m.name)}</span>`).join('')}</div></div><div class="box"><h3>Işık Saati ${h ? 'başladı!' : '20.00-22.00'}</h3><p class="mut">Mini oyun ödülleri ${h ? 'şu an artmış durumda' : 'her akşam bu saatlerde artar'}.</p></div><div class="box"><h3>Haftaya: ${nx.n}</h3><p class="mut">${nx.d}</p></div></div>`;
  }

  /* ---------- yayın ---------- */
  const evBox = (x) => {
    const e = x.ev; if (!e) return '';
    const run = !e.done && e.end > now(), v = e.votes ?? [];
    let h = `<div class="live ${run ? 'on' : ''}"><div class="row wrap"><h3 class="x">${esc(e.title)}</h3>${run ? `<b>${left(e.end)}</b>` : '<span class="mut">Bitti</span>'}</div>`;
    if (e.q) h += `<p><b>${esc(e.q)}</b></p>`;
    if (e.opts) h += `<ol class="opts">${e.opts.map((o, i) => `<li class="${e.done && (e.ans === i + 1 || e.win === i + 1) ? 'right' : ''}">${esc(o)}${e.kind === 'oylama' || e.done ? ` <span class="num mut">${v[i] ?? 0} oy</span>` : ''}</li>`).join('')}</ol>`;
    if (e.kind === 'dalga') h += pct(e.count, e.goal) + `<p class="num">${e.count}/${e.goal} kişi${e.done ? (e.count >= e.goal ? ': hedef tamam!' : ': bu sefer olmadı') : ''}</p>`; else h += `<p class="mut num">${e.count} katılım</p>`;
    return h + (run ? `<p>Kick sohbetine <b>${KINDS[e.kind][2]}</b> yaz.</p>` : '') + '</div>';
  };
  const hype = (x) => `<p class="num">Yayın Heyecanı <b>${x.lv}/5</b>${x.lv < 5 ? ` · ${x.hype}/${x.goal}` : ' · tamamlandı'}</p>${pct(x.lv < 5 ? x.hype : 1, x.lv < 5 ? x.goal : 1)}`;
  async function loadLive() { if (busy || game.mode !== 'cloud') return; busy = true; try { live = await social({ type: 'live' }); liveAt = now(); } catch (e) { liveAt = now(); live ??= { err: e.message }; } finally { busy = false; if (document.activeElement?.tagName !== 'SELECT') paint(); } }
  function liveView() {
    if (game.mode !== 'cloud') return c.needAcc('Kick yayınlarına katılmak');
    if (!live) { loadLive(); return '<p>Yayınlar yükleniyor…</p>'; }
    if (live.err) return `<div class="box mid"><p>${esc(live.err)}</p><br><button class="btn" data-a="livego">Yeniden dene</button></div>`;
    if (!live.ready) return '<div class="box mid"><h3>Kick bağlantısı hazırlanıyor</h3><p>Yayın etkinlikleri yakında açılacak.</p></div>';
    let h = '';
    if (live.gifts.length) h += `<div class="list">${live.gifts.map((g) => `<div class="box row note"><div class="x"><b>${esc(g.label)}</b><p>${spoils(g.r)}</p></div><button class="btn sm" data-a="gift" data-id="${g.id}">Ödülü al</button></div>`).join('')}</div><br>`;
    if (!live.link) h += '<div class="box mid"><h3>Kick hesabını bağla</h3><p>Yayın sohbetine yazarak ödül kazanmak ya da kendi yayınını oyuna bağlamak için gerekli. Yalnızca Kick kullanıcı adın okunur.</p><br><button class="btn" data-a="kicklink">Kick ile bağlan</button></div>';
    h += `<div class="head"><h3 class="sec">Bağlı yayınlar</h3><button class="btn w sm" data-a="livego">Yenile</button></div>` + (live.streams.length ? `<div class="grid big">${live.streams.map((x) => `<div class="box stack0"><h3>${esc(x.name)}</h3>${hype(x)}${evBox(x)}<a class="btn block" href="https://kick.com/${encodeURIComponent(x.slug)}" target="_blank" rel="noopener">Yayını Kick'te aç</a></div>`).join('')}</div>` : '<div class="box">Şu an bağlı yayın yok. Bir yayıncı oyunu bağlayınca burada görünür.</div>');
    if (!live.link) return h;
    const x = live.mine, on = x?.on_air, going = x?.ev && !x.ev.done && x.ev.end > now(), wait = on && x.next > now(), off = going || wait ? 'disabled' : '';
    vote.x ??= IDOL_KEYS[Math.floor(Math.random() * IDOL_KEYS.length)]; while (!vote.y || vote.y === vote.x) vote.y = IDOL_KEYS[Math.floor(Math.random() * IDOL_KEYS.length)];
    const sel = (k) => `<select data-ch="v${k}" aria-label="${k === 'x' ? 'Birinci' : 'İkinci'} idol">${GROUPS.map((g) => `<optgroup label="${esc(g.name)}">${g.members.map((m) => `<option value="${m.key}" ${vote[k] === m.key ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;
    h += `<h3 class="sec">Yayıncı paneli</h3><div class="box stack0"><p>Bağlı Kick hesabı: <b>${esc(live.link)}</b></p>`;
    if (!on) h += `<p class="mut">Kick'te yayındayken bağla. Sohbet, takip ve abonelikler yayının heyecan çubuğunu doldurur; çubuk dolunca sohbettekiler ödül alır. Yayın bitince bağlantı kendiliğinden kapanır.</p><button class="btn" data-a="streamon">Yayınımı oyuna bağla</button><button class="btn w" data-a="kickoff">Kick bağlantısını kaldır</button></div>`;
    else {
      h += hype(x) + evBox(x) + (wait && !going ? `<p class="mut">Yeni etkinlik: ${left(x.next)}</p>` : '') + `</div><br><div class="grid big">${Object.entries(KINDS).map(([k, [n, d]]) => `<div class="box eggbox"><h3>${n}</h3><p class="mut">${d}</p>${k === 'dalga' ? `<select data-ch="vg" aria-label="Hedef">${[5, 10, 25, 50, 100].map((v) => `<option value="${v}" ${goal === v ? 'selected' : ''}>${v} kişi</option>`).join('')}</select>` : k === 'oylama' ? sel('x') + sel('y') : ''}<button class="btn block" data-a="streamev" data-k="${k}" ${off}>Başlat</button></div>`).join('')}</div>
<br><div class="box stack0"><h3>OBS katmanı</h3><p class="mut">OBS'te tarayıcı kaynağı olarak ekle (genişlik 480, yükseklik 420). Arka planı saydamdır, etkinlikleri izleyicilere gösterir.</p><input readonly value="${esc(overlay(x.slug))}" aria-label="Katman adresi"><button class="btn w" data-a="copyov">Adresi kopyala</button><button class="btn r" data-a="streamoff">Yayın bağlantısını kapat</button></div>`;
    }
    return h;
  }
  const overlay = (slug) => new URL(`yayin.html?k=${encodeURIComponent(slug)}`, location.href.split(/[?#]/)[0]).href;

  /* ---------- oyun pencereleri ---------- */
  const shadowDlg = () => { const q = S().mini.shadow; if (!q) return; openOnce(`<div class="mid"><h2>Bu kim?</h2><div class="hero one shade">${pic(q.k, 1)}</div><div class="quizopts">${q.opts.map((o, n) => `<button class="btn w" data-a="shans" data-n="${n}">${esc(IDOLS[o].name)}<small class="mut">${esc(GROUP[IDOLS[o].group].name)}</small></button>`).join('')}</div><div id="res"></div></div>`); };
  function duelDlg(last) {
    const d = S().mini.duel ?? last; if (!d) return; const n = last ? last.n : d.n, fin = last?.end;
    const side = (x, on) => `<div class="fig ${on ? 'on' : ''}">${pic(x.k, x.r)}<b>${esc(IDOLS[x.k].name)}</b><span class="num mut">Güç ${x.p}</span></div>`;
    openOnce(`<div class="mid"><h2>Sahne Düellosu</h2><p class="mut">${n + 1}. raunt · sende ${last ? last.w : d.w} galibiyet</p><div class="duel">${side(d.me[n], last?.win)}<b class="vs">VS</b>${side(d.foe[n], last && !last.win)}</div>${last
      ? `<p><b>${last.win ? 'Raunt senin!' : 'Raunt rakibin.'}</b> ${MOVES[last.m]} ${last.x}, rakip ${MOVES[last.f]} ${last.y}</p>${fin ? `<h3>${last.ok ? 'Düelloyu kazandın!' : 'Bu sefer olmadı'}</h3><p class="big2">${cost(last.r)}</p><button class="btn block" data-a="close">Tamam</button>` : '<button class="btn block" data-a="duelnext">Sıradaki raunt</button>'}`
      : `<p>Rakip büyük ihtimalle <b>${MOVES[d.tip]}</b> yapacak.</p><div class="moves">${MOVES.map((m, i) => `<button class="btn" data-a="dmove" data-m="${i}">${m}</button>`).join('')}</div><p class="mut small">Dans vokali, rap dansı, vokal rapi yener.</p>`}</div>`);
  }
  const finish = async (g, r, text) => { if (!r) { paint(); return; } const ev = await run({ type: 'gameEnd', score: r.score }), x = ev.find((y) => y.e === 'game'); if (x) c.rewardDlg(x.q >= 0.9 ? 'Muhteşem!' : x.q >= 0.5 ? 'Çok iyi!' : 'Güzel deneme!', x.r, text); };

  const H = {
    async wheel() {
      const seg = 360 / WHEEL.length, cols = ['#ff8f86', '#ffe07a', '#7fe0c1', '#a9dbf7'];
      openOnce(`<div class="mid"><h2>Şans Çarkı</h2><div class="wheel"><i class="pin"></i><div class="disc" style="background:conic-gradient(${WHEEL.map((_, i) => `${cols[i % 4]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})">${WHEEL.map((w, i) => `<span style="transform:rotate(${(i + 0.5) * seg}deg) translateY(-92px)">${w.egg ? `${icon('egg')}<small>${EGGS[w.egg].n.split(' ')[0]}</small>` : cost(w)}</span>`).join('')}</div></div><div id="res"><button class="btn block" data-a="spin">Çevir</button></div></div>`);
    },
    async spin() {
      const b = document.querySelector('[data-a=spin]'); b.disabled = true; let x;
      try { x = (await run({ type: 'wheel' })).find((y) => y.e === 'wheel'); } catch (e) { b.disabled = false; throw e; }
      const disc = document.querySelector('.disc'); if (!disc) return; const seg = 360 / WHEEL.length, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      disc.style.transform = `rotate(${(calm ? 0 : 2160) - (x.n + 0.5) * seg}deg)`; for (let i = 0; i < 14 && !calm; i++) beep(700, 0.05 + i * i * 0.017, 0.04, 'square', 0.04);
      setTimeout(() => { if (disc.isConnected) c.rewardDlg('Çark durdu!', x.r); }, calm ? 200 : 3900);
    },
    async mem() { const pool = [...new Set(S().idols.map((i) => i.k))].sort(() => Math.random() - 0.5).slice(0, 8); while (pool.length < 8) { const k = IDOL_KEYS[Math.floor(Math.random() * IDOL_KEYS.length)]; if (!pool.includes(k)) pool.push(k); } await run({ type: 'gameStart', g: 'mem' }); const r = await playMemory(pool, pic, (k) => esc(IDOLS[k].name)); await finish('mem', r, r && `${r.moves} hamlede bitirdin.`); },
    async catch() { await run({ type: 'gameStart', g: 'catch' }); const r = await playCatch(); await finish('catch', r, r && `${r.pts} puan topladın.`); },
    async shadow() { if (!S().mini.shadow) await run({ type: 'shadowNext' }); shadowDlg(); },
    async shans(d) {
      const bs = document.querySelectorAll('.quizopts .btn'); bs.forEach((b) => { b.disabled = true; }); const x = (await run({ type: 'shadowAnswer', n: +d.n, next: true })).find((y) => y.e === 'shadow'); if (!x || !bs[0].isConnected) return;
      bs[x.opts.indexOf(x.k)].classList.add('right'); if (!x.ok) bs[x.n].classList.add('wrong'); document.querySelector('.shade').classList.remove('shade'); jingle(x.ok ? [659, 988] : [220, 165]);
      document.querySelector('#res').innerHTML = `<div class="stack"><p><b>${x.ok ? `Doğru! +${nf(x.r.coins)} ışık` : `Bu ${esc(IDOLS[x.k].name)} idi.`}</b></p>${S().mini.shadow ? '<button class="btn" data-a="shadow">Sıradaki gölge</button>' : '<button class="btn w" data-a="close">Bugünlük bitti</button>'}</div>`;
    },
    duel() { if (S().mini.duel) return duelDlg(); c.pickDlg('Düello kadrosu', 3, async (p) => { await run({ type: 'duelStart', ids: [...p.sel] }); duelDlg(); }, () => '', 'Sahneye çık', true); },
    duelnext: () => duelDlg(),
    async dmove(d) { document.querySelectorAll('.moves .btn').forEach((b) => { b.disabled = true; }); const x = (await run({ type: 'duelPlay', m: +d.m })).find((y) => y.e === 'duel'); if (!x) return; duelDlg(x); jingle(x.win ? [659, 880] : [262, 220]); if (x.ok) c.confetti(); },
    livego: () => loadLive(),
    async kicklink() { const o = await social({ type: 'kickLink' }); location.href = o.url; },
    kickoff: () => c.sure('Kick bağlantısı kaldırılsın mı?', 'Yayın etkinliklerinden ödül alamazsın. İstersen yeniden bağlayabilirsin.', 'Kaldır', async () => { await social({ type: 'kickUnlink' }); await loadLive(); }),
    async streamon() { await social({ type: 'streamOn' }); c.toast('Yayının oyuna bağlandı!'); await loadLive(); }, async streamoff() { await social({ type: 'streamOff' }); await loadLive(); },
    async streamev(d) { await social({ type: 'streamEvent', kind: d.k, ...(d.k === 'dalga' ? { goal } : d.k === 'oylama' ? { x: vote.x, y: vote.y } : {}) }); c.toast('Etkinlik başladı'); await loadLive(); document.querySelector('#sheet').scrollTop = 0; },
    async copyov() { await navigator.clipboard.writeText(overlay(live.mine.slug)); c.toast('Adres kopyalandı'); },
    async gift(d) { const o = await social({ type: 'gift', id: +d.id }, paint); live.gifts = live.gifts.filter((g) => g.id !== +d.id); c.rewardDlg(o.label, o.r); },
  };
  return {
    H, views: { games, fest, live: liveView },
    alert: () => { const s = S(); return !!s.mini?.wheel || FEST_STEPS.some((x, n) => s.fest && s.fest.p >= x.p && !s.fest.c[n]); },
    choose(k, v) { if (k === 'vx' || k === 'vy') { vote[k[1]] = v; return true; } if (k === 'vg') { goal = +v; return true; } return false; },
    tick() { if (live && !document.hidden && game.mode === 'cloud' && now() - liveAt > (live.mine?.on_air ? 8e3 : 30e3)) loadLive(); },
    async back(q) { // Kick izin sayfasından dönüş
      if (q.get('error') || !q.get('code')) return c.toast('Kick bağlantısı iptal edildi.');
      const o = await social({ type: 'kickFinish', code: q.get('code'), state: q.get('state') }); live = null; c.toast(`Kick hesabın bağlandı: ${o.link}`);
    },
  };
}
