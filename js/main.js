import { wardrobe } from './wardrobe.js';
import { GROUPS, GROUP, IDOLS, RAR, EGGS, BUILD, TOURS, QUESTS, ACHS, DAILY, DECOR, DECOR_MAX, STALL, TRAIN_MAX } from './data.js';
import * as E from './engine.js';
import { idolSVG, eggSVG, buildingSVG, icon } from './art.js';
import { game, now, online, boot, startGuest, signUp, signIn, signOut, createPlayer, deleteAccount, doAct, social, hooks } from './backend.js';
import { sound, beep, jingle } from './concert.js';
import { webgl, Town, Viewer } from './scene3d.js';
import { play } from './play.js';

const $ = (q, r = document) => r.querySelector(q);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nf = (n) => (n >= 1e6 ? (n / 1e6).toLocaleString('tr', { maximumFractionDigits: 1 }) + ' Mn' : n >= 1e5 ? (n / 1e3).toLocaleString('tr', { maximumFractionDigits: 0 }) + ' B' : Math.floor(n).toLocaleString('tr'));
const dur = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); const x = s % 60; return h ? `${h} sa${m ? ` ${m} dk` : ''}` : m ? `${m} dk${x ? ` ${x} sn` : ''}` : `${s} sn`; };
const cost = (r) => ['coins', 'snacks', 'stars'].filter((k) => r[k]).map((k) => `${icon(k)}<span class="num">${nf(r[k])}</span>`).join(' ');
const loot = (r) => cost(r) + (r.egg ? ` + ${EGGS[r.egg].n}` : '');
const pic = (k, r = 0) => (webgl ? `<img class="idol" data-th="i|${k}|${r}" alt="${esc(IDOLS[k].name)}">` : idolSVG(k, r));
const egg = (t) => (webgl ? `<img class="egg" data-th="e|${t}" alt="">` : eggSVG(t));
const bld = (t, l = 1) => (webgl ? `<img class="bld" data-th="b|${t}|${l}" alt="">` : buildingSVG(t, l));
const deco = (id, l = 1) => (webgl ? `<img class="bld" data-th="d|${id}|${l}" alt="">` : '');
const gname = (k) => GROUP[IDOLS[k].group].name;

let tab = null, sub = {}, town, visit = null, market = null, fans = null, board = null, dlgFn = null;
const S = () => game.state;
const toast = (m) => { const d = document.createElement('div'); d.textContent = m; $('#toasts').append(d); setTimeout(() => d.remove(), 3400); };
const confetti = () => { const c = ['#ff5a4e', '#ffd53d', '#35b793', '#8ecbf2', '#fff']; for (let i = 0; i < 44; i++) { const d = document.createElement('i'); d.className = 'conf'; d.style.cssText = `left:${Math.random() * 100}vw;background:${c[i % 5]};--r:${Math.random() * 1400 - 700}deg;animation-delay:${Math.random() * 0.5}s`; document.body.append(d); setTimeout(() => d.remove(), 3100); } };

/* ---------- parçalar ---------- */
function card(k, r, o = {}) {
  const el = o.a ? 'button' : 'div', at = o.a ? `data-a="${o.a}" ${Object.entries(o.d ?? {}).map(([x, y]) => `data-${x}="${y}"`).join(' ')}` : '';
  return `<${el} class="pc r${r} ${o.no ? 'no' : ''}" style="--c:${RAR[r].c}" ${at} ${o.on != null ? `aria-pressed="${o.on}"` : ''}><span class="pic">${pic(k, r)}</span>${o.l ? `<span class="l">Sv ${o.l}</span>` : ''}${o.z ? `<span class="z">${o.z}</span>` : ''}${o.x ?? ''}<b>${esc(IDOLS[k].name)}</b><small>${esc(gname(k))}</small><small style="color:${RAR[r].c};filter:brightness(.72);font-weight:800">${RAR[r].n}</small></${el}>`;
}
const oddsBar = (o) => `<div class="odds">${o.map((x, i) => `<i style="width:${x}%;background:${RAR[i].c}"></i>`).join('')}</div><div class="oddt">${o.map((x, i) => (x ? `<span>${RAR[i].n} %${x}</span>` : '')).join('')}</div>`;
const tabs = (key, list) => `<div class="tabs">${list.map(([id, n]) => `<button data-a="sub" data-k="${key}" data-v="${id}" aria-pressed="${(sub[key] ?? list[0][0]) === id}">${n}</button>`).join('')}</div>`;
const left = (end) => `<span class="num" data-end="${end}">${dur(end - now())}</span>`;
const groupOpts = (v, first) => `${first ? `<option value="">${first}</option>` : ''}${[...GROUPS].sort((a, b) => a.name.localeCompare(b.name, 'tr')).map((g) => `<option value="${g.id}" ${g.id === v ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}`;

const was = {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Bakiye değişince sayı akar, yanında artı ya da eksi belirir. */
function flow() {
  const s = S(); for (const k of ['coins', 'snacks', 'stars']) { const a = was[k], b = Math.floor(s[k]); was[k] = b; if (a == null || a === b) continue; const el = $(`#hud [data-w=${k}]`); if (!el) continue;
    const d = document.createElement('i'); d.className = `delta ${b > a ? 'up' : 'down'}`; d.textContent = `${b > a ? '+' : '−'}${nf(Math.abs(b - a))}`; const r = el.getBoundingClientRect(); d.style.left = `${r.left + r.width / 2}px`; d.style.top = `${r.bottom + 4}px`; document.body.append(d); setTimeout(() => d.remove(), 1300);
    if (calm) continue; if (b > a) el.classList.add('gain'); const t0 = performance.now(), run = () => { const p = Math.min(1, (performance.now() - t0) / 600), n = $(`#hud [data-w=${k}] b`); if (!n || was[k] !== b) return; n.textContent = nf(a + (b - a) * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(run); }; run(); }
}
function hud() {
  const s = S(), lv = E.levelOf(s.xp), a = E.xpFor(lv), b = E.xpFor(lv + 1);
  $('#hud').innerHTML = `<button class="who" data-a="tab" data-t="fans" data-s="acc" aria-label="Profil, seviye ${lv}"><span class="lv">${lv}</span><span><b>${esc(game.name)}</b><span class="bar" style="display:block"><i style="width:${((s.xp - a) / (b - a)) * 100}%"></i></span></span></button><div class="wal num">${[['coins', 'Işık'], ['snacks', 'Tteok'], ['stars', 'Yıldız']].map(([k, n]) => `<button data-a="tab" data-t="market" data-s="day" aria-label="${n}: ${nf(s[k])}, markete git" title="${n}" data-w="${k}">${icon(k)}<b>${nf(s[k])}</b></button>`).join('')}</div>`; flow();
}
const DOCK = [['town', 'Kasaba'], ['egg', 'Yumurta'], ['idols', 'İdoller'], ['sets', 'Gruplar'], ['stage', 'Sahne'], ['market', 'Market'], ['fans', 'Fandom']];
function alerts() {
  const s = S(), t = now();
  return {
    egg: s.eggs.some((e) => e.end && e.end <= t) || (s.eggs.some((e) => !e.end) && s.eggs.filter((e) => e.end).length < E.slots(s)),
    sets: GROUPS.some((g) => canClaim(g.id)), stage: (s.tour && s.tour.end <= t) || (s.studio && s.studio.end <= t) || P.alert(), market: !E.dealsOf(t, s).some((d) => s.shop?.b[d.id]) && s.shop?.day === E.dayOf(t) && s.coins >= 1300 && localStorage.getItem('it.deal') !== String(E.dayOf(t)),
    fans: s.login.day !== E.dayOf(t) || Object.entries(QUESTS).some(([k, q]) => !s.q.c[k] && (s.q.p[k] ?? 0) >= q.t) || ACHS.some((a) => !s.ach[a.id] && E.stat(s, a.stat) >= a.t),
  };
}
function dock() { const a = alerts(); $('#dock').innerHTML = DOCK.map(([id, n]) => `<button data-a="tab" data-t="${id}" ${(tab ?? 'town') === id ? 'aria-current="page"' : ''}>${icon(id)}<span>${n}</span>${a[id] ? '<i class="dot"></i>' : ''}</button>`).join(''); }
const canClaim = (g) => { const f = E.setInfo(S(), g), c = S().sets[g] ?? 0; return (c === 0 && f.have === f.total) || (c === 1 && f.gold === f.total); };

/* ---------- kasaba ---------- */
function paintTown() {
  const st = visit?.state ?? S();
  if (!town) { if (!$('#fallback')) $('#town').insertAdjacentHTML('beforeend', '<div id="fallback"></div>'); $('#fallback').innerHTML = `<p>Tarayıcın 3D görüntüyü desteklemiyor. Kasabayı buradan yönetebilirsin.</p><div class="grid">${st.lots.map((b, i) => `<button class="box" data-a="lot" data-i="${i}">${b ? buildingSVG(b.t, b.l) + BUILD[b.t].n : 'Boş arsa'}</button>`).join('')}</div>`; return; }
  town.update(st); labels(); sides();
  let v = $('#visit'); if (visit && !v) { v = document.createElement('div'); v.id = 'visit'; $('#town').append(v); }
  if (v) { if (!visit) v.remove(); else v.innerHTML = `<b>${esc(visit.name)} kasabası</b><button class="btn sm" data-a="like" data-n="${esc(visit.name)}">${icon('fans')} Beğen</button><button class="btn w sm" data-a="leave">Kasabana dön</button>`; }
}
function labels() {
  if (!town) return; const st = visit?.state ?? S(), t = now(), out = [];
  st.lots.forEach((b, i) => {
    if (!b) return; out.push({ kind: 't', i, cls: 'tag', html: `${BUILD[b.t].n} · ${b.l}` }); if (visit) return;
    const add = (html, a, hot, label) => out.push({ kind: 'b', i, cls: `bub ${hot ? 'hot' : ''}`, html, data: { a, i, t: { eggs: 'egg', stagego: 'stage' }[a] ?? '' }, label });
    if (b.at != null) { const n = E.pending(st, i, t), cap = E.capOf(st, i); if (n >= Math.max(5, cap * 0.02)) add(`${icon(b.t === 'dorm' ? 'coins' : 'snacks')} <span class="num">${nf(n)}</span>`, 'collect', n >= cap * 0.98, 'Topla'); }
    if (b.t === 'hatch') { const r = st.eggs.filter((e) => e.end && e.end <= t).length; if (r) add(`${icon('egg')} ${r} hazır`, 'eggs', true); }
    if (b.t === 'studio' && st.studio?.end <= t) add('Proje hazır', 'stagego', true);
    if (b.t === 'stage' && st.tour?.end <= t) add('Turne bitti', 'stagego', true);
  });
  town.labels(out);
}

/** Kasabanın iki yanındaki düğmeler: haftanın etkinliği, sıradaki görev, arsa ve bakım. */
function sides() {
  const s = S(), t = now(); for (const id of ['left', 'right']) if (!$(`#${id}`)) $('#town').insertAdjacentHTML('beforeend', `<div class="side" id="${id}"></div>`);
  const q = Object.entries(QUESTS).map(([k, x]) => [k, x, Math.min(x.t, s.q.p[k] ?? 0)]).filter(([k]) => !s.q.c[k]).sort((a, b) => (b[2] >= b[1].t) - (a[2] >= a[1].t))[0], put = (id, h) => { const e = $(`#${id}`); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };
  put('left', `<button class="btn w sm" data-a="tab" data-t="stage" data-s="fest">${E.festOf(t).n}</button>` + (q ? `<button class="goal" data-a="tab" data-t="fans" data-s="q"><small class="mut">${q[2] >= q[1].t ? 'Ödülün hazır' : 'Sıradaki görev'}</small>${q[1].n}<span class="bar"><i style="width:${(q[2] / q[1].t) * 100}%"></i></span></button>` : ''));
  put('right', (s.lots.length < 24 ? '<button class="btn w sm" data-a="expand">Arsa aç</button>' : '') + (s.care?.on || E.levelOf(s.xp) < 3 ? '' : `<button class="btn g sm" data-a="care">${icon('care')} Köy bakımı</button>`));
}

/* ---------- paneller ---------- */
/** Ekran başlığı: kiremit saçaklı tabela, kırmızı mühürde ekranın Korece adı. */
const SEAL = { egg: '알', idols: '별', sets: '팀', stage: '무대', market: '시장', fans: '팬' };
const head = (t, x = '') => `<header class="eave"><span class="seal" lang="ko" aria-hidden="true">${SEAL[tab]}</span><h2 class="x">${t}</h2>${x}</header>`;
const pips = (l, m) => `<span class="pips" role="img" aria-label="Seviye ${l}/${m}">${Array.from({ length: m }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
const fee = (n) => `<span class="fee">${n ? cost({ coins: n }) : 'Bedava'}</span>`;
const V = {
  egg() {
    const s = S(), inc = s.eggs.filter((e) => e.end), bag = s.eggs.filter((e) => !e.end), n = E.slots(s);
    return head('Kuluçka Evi', `<span class="mut">Comeback ya da üstü garantisine ${12 - s.pity} yumurta</span>`)
      + `<div class="grid">${Array.from({ length: n }, (_, i) => { const e = inc[i]; if (!e) return '<div class="box nest off">Boş yuva</div>'; const r = e.end <= now(); return `<div class="box nest ${r ? 'rdy' : ''}">${egg(e.t)}<b>${EGGS[e.t].n}</b>${r ? `<button class="btn" data-a="open" data-u="${e.u}">Yumurtayı aç</button>` : `<span class="mut">${left(e.end)}</span><button class="btn w sm" data-a="act" data-type="skipEgg" data-u="${e.u}">Hemen bitir ${cost({ stars: E.skipCost(e.end - now()) })}</button>`}</div>`; }).join('')}</div>`
      + `<h3 class="sec">Sepetin (${bag.length}/30)</h3>` + (bag.length ? `<div class="grid">${bag.map((e) => `<div class="box row">${egg(e.t)}<div class="x"><b>${EGGS[e.t].n}</b><p class="mut">${e.g ? e.g.map((g) => esc(GROUP[g].name)).join(' ve ') : dur(EGGS[e.t].time)}</p><button class="btn sm" data-a="act" data-type="incubate" data-u="${e.u}" ${inc.length >= n ? 'disabled' : ''}>Yuvaya koy</button></div></div>`).join('')}</div>` : '<p class="mut">Sepetin boş. Marketten bir yumurta al.</p>')
      + '<br><button class="btn" data-a="tab" data-t="market" data-s="egg">Yumurta satın al</button>';
  },
  idols() {
    const s = S(), sort = sub.sort ?? 'r', g = sub.ig ?? '', xs = s.idols.filter((i) => !g || IDOLS[i.k].group === g).sort((a, b) => (sort === 'r' ? b.r - a.r || b.l - a.l : sort === 'l' ? b.l - a.l : IDOLS[a.k].name.localeCompare(IDOLS[b.k].name, 'tr')) || a.k.localeCompare(b.k));
    return head(`İdollerin (${s.idols.length})`, `<select data-ch="ig" aria-label="Gruba göre süz">${groupOpts(g, 'Bütün gruplar')}</select><select data-ch="sort" aria-label="Sırala">${[['r', 'Versiyona göre'], ['l', 'Seviyeye göre'], ['n', 'Ada göre']].map(([v, n]) => `<option value="${v}" ${sort === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`)
      + (xs.length ? `<div class="cards">${xs.map((i) => card(i.k, i.r, { a: 'idol', d: { u: i.u }, l: i.l, z: E.busy(s, i) ? 'Meşgul' : i.h < 0 ? 'Yurtsuz' : '' })).join('')}</div>` : `<div class="box mid"><p>${g ? 'Bu gruptan henüz idolün yok.' : 'Henüz idolün yok. İlk yumurtanı açarak başla.'}</p><br><button class="btn" data-a="tab" data-t="egg">Kuluçka Evi'ne git</button></div>`);
  },
  sets() {
    const s = S(), f = sub.gen ?? 'all', found = Object.keys(s.disc).length, tot = Object.keys(IDOLS).length;
    const gs = GROUPS.filter((g) => (f === 'all' ? true : f === 'on' ? E.setInfo(s, g.id).have : g.gen === +f)).map((g) => ({ g, i: E.setInfo(s, g.id) })).sort((a, b) => canClaim(b.g.id) - canClaim(a.g.id) || b.i.have / b.i.total - a.i.have / a.i.total);
    return head('Gruplar', `<b class="num">${found}/${tot} idol</b>`) + tabs('gen', [['all', 'Hepsi'], ['on', 'Başladıklarım'], ['3', '2. ve 3. nesil'], ['4', '4. nesil'], ['5', '5. nesil']])
      + '<br><p class="mut">Bir grubu tamamlayınca ödül ve kalıcı +%1,5 ışık geliri kazanırsın. Bütün üyeleri Ödül Gecesi versiyonuna çıkarırsan bonus %3 olur.</p><br><div class="list">'
      + (gs.map(({ g, i }) => { const c = s.sets[g.id] ?? 0, r = E.setReward(g.id, c > 0); return `<article class="box set ${c ? 'ok' : ''}" style="--c:${g.color}"><div class="row wrap"><div class="x"><h3>${esc(g.name)}</h3><span class="mut num">${c === 2 ? 'Altın kadro tamam' : c ? `Kadro tamam, altın ${i.gold}/${i.total}` : `${i.have}/${i.total} üye`}</span></div>${c < 2 ? (canClaim(g.id) ? `<button class="btn" data-a="act" data-type="claimSet" data-g="${g.id}">Ödülü al ${cost(r)}</button>` : `<span>${cost(r)}</span>`) : ''}</div><div class="minis">${g.members.map((m) => (s.disc[m.key] ? `<button data-a="closet" data-k="${m.key}" aria-label="${esc(m.name)} kostümleri">${pic(m.key, s.disc[m.key] - 1)}${esc(m.name)}</button>` : `<span class="no">${pic(m.key, 0)}${esc(m.name)}</span>`)).join('')}</div></article>`; }).join('') || '<p class="mut">Burada gösterilecek grup yok.</p>') + '</div>';
  },
  stage() {
    const s = S(), t = now(), sd = E.building(s, 'studio'), need = (b, k) => (b ? '' : `<p class="mut">Önce kasabada boş bir arsaya ${BUILD[k].n} kur (${BUILD[k].lv}. seviye).</p>`);
    const mini = (ids) => `<div class="hero">${ids.map((u) => { const i = s.idols.find((x) => x.u === u); return i ? pic(i.k, i.r) : ''; }).join('')}</div>`;
    sub.stage ??= 'games'; const top = head('Sahne') + tabs('stage', [['games', 'Oyunlar'], ['show', 'Turne ve Proje'], ['fest', 'Etkinlik']]) + '<br>'; if (sub.stage !== 'show') return top + P.views[sub.stage]();
    return top + `<div class="grid big"><div class="box eggbox"><h3>Turne</h3>${s.tour ? `${mini(s.tour.ids)}<p>${TOURS[s.tour.t].n}: ${s.tour.end <= t ? 'tamamlandı' : left(s.tour.end)}</p><button class="btn block" data-a="act" data-type="tourDone" ${s.tour.end <= t ? '' : 'disabled'}>Ödülü al ${cost({ coins: E.tourCoins(s), stars: s.tour.stars })}</button>` : `<p class="mut">3 idol gönder, dönüşte ışık ve yıldız getirsinler. Aynı gruptan üç üye %25 fazla kazandırır.</p><button class="btn block" data-a="tourdlg" ${s.idols.length < 3 ? 'disabled' : ''}>${s.idols.length < 3 ? 'En az 3 idol gerekiyor' : 'Turneye çık'}</button>`}</div>
<div class="box eggbox"><h3>Ortak Proje</h3>${s.studio ? `${mini(s.studio.ids)}<p>${s.studio.end <= t ? 'Kayıt tamamlandı' : left(s.studio.end)}</p><button class="btn block" data-a="act" data-type="studioDone" ${s.studio.end <= t ? '' : 'disabled'}>Yumurtayı al</button>` : `<p class="mut">İki idol birlikte şarkı hazırlasın. Çıkan yumurtadan iki gruptan birinin üyesi gelir; versiyonlar yükseldikçe şans artar.</p>${need(sd, 'studio')}<button class="btn block" data-a="studiodlg" ${!sd || s.idols.length < 2 ? 'disabled' : ''}>Proje başlat ${cost({ coins: 800 })}</button>`}</div></div>`;
  },
  market() {
    const s = S(), t = now(), v = sub.market ?? 'day', n = (id) => s.shop?.b[id] ?? 0, can = (c) => s.coins >= (c.coins ?? 0) && s.stars >= (c.stars ?? 0);
    const top = head('Köy Pazarı', `<span class="mut">Yenilenmesine ${left(t + 864e5 - ((t + 108e5) % 864e5))}</span>`) + '<div class="awn" aria-hidden="true"></div>' + tabs('market', [['day', 'Bugün'], ['egg', 'Yumurtalar'], ['decor', 'Süslemeler'], ['trade', 'Takas']]) + '<br>';
    if (v === 'trade') return top + V.trade();
    const buy = (a, d, c, off, was) => `<button class="btn block ${can(c) ? '' : 'poor'}" data-a="${a}" ${Object.entries(d).map(([k, x]) => `data-${k}="${x}"`).join(' ')} ${off ? 'disabled' : ''}>${off || `${was ? `<s class="num">${nf(was)}</s>` : ''}${cost(c)}`}</button>`;
    if (v === 'egg') { const more = E.eggCost(s, 'caylak').coins > E.eggBase(s, 'caylak');
      return top + `<p class="mut">${more ? 'Bugün çok yumurta aldın, ışıklı yumurtaların fiyatı yükseldi. Gece yarısı normale döner.' : 'Işıkla alınan ilk beş yumurta günün normal fiyatından. Koleksiyonun büyüdükçe bu fiyat da yavaş yavaş artar.'}</p><br><div class="grid">${Object.entries(EGGS).filter(([, e]) => !e.hidden).map(([k, e]) => `<div class="box eggbox ware"><div class="row">${egg(k)}<div class="x"><h3>${e.n}</h3><p class="mut">${e.d}</p><p class="mut">Süre: ${dur(e.time)}</p></div></div><div>${oddsBar(e.odds)}</div>${e.pick ? `<select data-ch="bias" aria-label="Grup seç">${groupOpts(sub.bias, 'Grup seç')}</select>` : ''}${buy('buyEgg', { t: k }, E.eggCost(s, k), s.eggs.length >= 30 && 'Sepetin dolu')}</div>`).join('')}</div>`; }
    if (v === 'decor') { const lv = E.levelOf(s.xp);
      return top + `<p class="mut">Süslemeler kasabanın meydanında belirir. Her seviye ışık gelirini kalıcı olarak %1 artırır.</p><br><div class="grid">${Object.entries(DECOR).map(([k, d]) => { const l = s.decor?.[k] ?? 0; return `<div class="box eggbox ware ${lv < d.lv ? 'lock' : ''}">${deco(k, Math.max(1, l))}<div class="row"><h3 class="x">${d.n}</h3>${pips(l, DECOR_MAX)}</div><p class="mut">${d.d}</p>${buy('decor', { id: k }, { coins: E.decorCost(s, k) }, lv < d.lv ? `${d.lv}. seviyede açılır` : l >= DECOR_MAX ? 'En yüksek seviye' : '')}</div>`; }).join('')}</div>`; }
    const art = (x) => (x.egg ? egg(x.egg) : `<span class="ware-ic">${icon(x.ticket ? 'gift' : Object.keys(x.get)[0])}</span>`), on = s.care?.on, cc = E.careCost(s);
    return top + `<h3 class="sec">Günün fırsatları</h3><div class="grid">${E.dealsOf(t, s).map((d) => `<div class="box eggbox ware deal"><span class="off">%${Math.round((1 - d.coins / d.was) * 100)} indirim</span><div class="row">${art(d)}<div class="x"><h3>${d.egg ? EGGS[d.egg].n : `${nf(d.get.snacks)} tteok`}</h3><p class="mut">${d.egg ? EGGS[d.egg].d : 'Bugün taze çıktı.'}</p></div></div>${buy('shop', { id: d.id }, d, n(d.id) && 'Bugün alındı', d.was)}</div>`).join('')}</div>
<h3 class="sec">Raf</h3><div class="grid">${Object.entries(STALL).map(([k, x]) => `<div class="box eggbox ware"><div class="row">${art(x)}<div class="x"><h3>${x.n}</h3><p class="mut">${x.d}</p><p><b>${x.ticket ? '4 oyuna +1 hak' : cost(x.get)}</b></p></div></div>${x.limit ? `<p class="mut num">Bugün ${n(k)}/${x.limit}</p>` : ''}${buy('shop', { id: k }, x, x.limit && n(k) >= x.limit && 'Yarın yeniden gelir')}</div>`).join('')}</div>
<h3 class="sec">Köy bakımı</h3><div class="box row wrap carebox"><span class="ware-ic">${icon('care')}</span><div class="x"><h3>${on ? 'Bugün köy pırıl pırıl' : 'Köyü bakıma al'}</h3><p class="mut">Binalar onarılır, yollar süpürülür. Gece yarısına kadar bütün yurtlar %15 fazla ışık üretir.</p></div>${buy('act', { type: 'care' }, { coins: cc }, on && 'Bugün yapıldı').replace(' block', '')}</div>`;
  },
  trade() {
    const s = S(), v = sub.trade ?? 'npc';
    const box = (w, g, foot, who) => `<div class="box"><b>${who}</b><div class="swap">${card(w.k, w.r)}${icon('trade')}${card(g.k, g.r, { l: g.l })}</div><p class="mut mid">Verirsin / alırsın</p>${foot}</div>`;
    const has = (w) => s.idols.some((i) => i.k === w.k && i.r === w.r && !E.busy(s, i));
    let h = tabs('trade', [['npc', 'Köy esnafı'], ['open', 'Oyuncular'], ['mine', 'Tekliflerim']]) + '<br>';
    if (v === 'npc') return h + '<p class="mut">Esnaf her gün üç yeni teklif getirir.</p><br>' + (s.npc.offers.length ? `<div class="grid big">${s.npc.offers.map((o, n) => box(o.want, o.give, `<button class="btn block" data-a="npc" data-n="${n}" ${o.done || !has(o.want) ? 'disabled' : ''}>${o.done ? 'Takas yapıldı' : has(o.want) ? 'Takas et' : 'Bu kart sende yok'}</button>`, o.name)).join('')}</div>` : '<div class="box">En az 3 idolün olunca esnaf teklif getirmeye başlar.</div>');
    if (game.mode !== 'cloud') return h + needAcc('Oyuncularla takas yapmak');
    if (!market) { loadMarket(); return h + '<p>Teklifler yükleniyor…</p>'; }
    h += `<div class="head"><button class="btn" data-a="offerdlg">Teklif oluştur</button><button class="btn w" data-a="refresh">Yenile</button></div>`;
    if (v === 'open') return h + (market.open.length ? `<div class="grid big">${market.open.map((o) => box({ k: o.want_k, r: o.want_r }, o.give, `<button class="btn block" data-a="take" data-id="${o.id}" ${has({ k: o.want_k, r: o.want_r }) ? '' : 'disabled'}>${has({ k: o.want_k, r: o.want_r }) ? 'Takas et' : 'Bu kart sende yok'}</button>`, esc(o.owner_name) + (o.to_me ? ' (sana özel)' : ''))).join('')}</div>` : '<div class="box">Şu an açık teklif yok. İlk teklifi sen oluşturabilirsin.</div>');
    return h + (market.mine.length ? `<div class="grid big">${market.mine.map((o) => box(o.give, o.got ?? { k: o.want_k, r: o.want_r }, o.status === 'done' ? `<button class="btn block" data-a="claimtrade" data-id="${o.id}">Kartını al</button>` : `<button class="btn w block" data-a="canceltrade" data-id="${o.id}">Teklifi geri çek</button>`, o.status === 'done' ? 'Kabul edildi!' : o.to_name ? `${esc(o.to_name)} için` : 'Herkese açık')).join('')}</div>` : '<div class="box">Bekleyen teklifin yok.</div>');
  },
  fans() {
    const s = S(), v = sub.fans ?? 'q', d = E.dayOf(now());
    const h = head('Fandom') + tabs('fans', [['q', 'Görevler'], ['ach', 'Başarımlar'], ['fr', 'Arkadaşlar'], ['top', 'Sıralama'], ['acc', 'Hesap']]) + '<br>';
    const line = (n, p, t, r, done, btn) => `<div class="box row"><div class="x"><b>${n}</b><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, (p / t) * 100)}%"></i></div><span class="mut num">${Math.min(p, t)}/${t}</span></div>${done ? '<b class="mut">Alındı</b>' : p >= t ? btn : `<span>${cost(r)}</span>`}</div>`;
    if (v === 'q') { const got = s.login.day === d, next = got ? s.login.streak % 7 : s.login.day === d - 1 ? s.login.streak % 7 : 0, all = Object.keys(QUESTS).filter((k) => s.q.c[k]).length;
      return h + `<div class="box row wrap"><div class="x"><h3>Günlük hediye</h3><p>${got ? `Yarın: ${loot(E.worth(s, DAILY[next]))}` : `Bugün: ${loot(E.worth(s, DAILY[next]))}`}</p></div><button class="btn" data-a="act" data-type="login" ${got ? 'disabled' : ''}>${got ? 'Bugün alındı' : 'Hediyeyi al'}</button></div><h3 class="sec">Bugünün görevleri</h3><div class="list">${Object.entries(QUESTS).map(([k, q]) => line(q.n, s.q.p[k] ?? 0, q.t, E.worth(s, q), s.q.c[k], `<button class="btn sm" data-a="act" data-type="claimQuest" data-k="${k}">Al ${cost(E.worth(s, q))}</button>`)).join('')}${line('Bütün görevleri tamamla', all, Object.keys(QUESTS).length, { stars: 10 }, s.q.c.all, `<button class="btn sm" data-a="act" data-type="claimQuest" data-k="all">Al ${cost({ stars: 10 })}</button>`)}</div>`; }
    if (v === 'ach') return h + `<div class="list">${ACHS.map((a) => line(`${a.n}: <span class="mut">${a.d}</span>`, E.stat(s, a.stat), a.t, a, s.ach[a.id], `<button class="btn sm" data-a="act" data-type="claimAch" data-id="${a.id}">Al ${cost(a)}</button>`)).join('')}</div>`;
    if (v === 'acc') return h + `<div class="box stack"><h3>${esc(game.name)}</h3><p>${game.mode === 'cloud' ? 'İlerlemen hesabına kaydediliyor.' : 'Misafir oynuyorsun. İlerlemen yalnızca bu tarayıcıda duruyor.'}</p><button class="btn w" data-a="sound">Sesler: ${sound.on ? 'açık' : 'kapalı'}</button>${game.mode === 'cloud' ? '<button class="btn w" data-a="out">Çıkış yap</button><button class="btn r" data-a="del">Hesabımı sil</button>' : '<button class="btn" data-a="auth">Hesap aç ya da giriş yap</button><button class="btn r" data-a="resetguest">Misafir kaydını sıfırla</button>'}</div><br><div class="box"><h3>Bu oyun hakkında</h3><p>Idol Town ücretsiz ve kâr amacı gütmeyen bir hayran oyunudur. Hiçbir sanatçı, grup ya da şirketle bağlantısı yoktur. Karakterler kodla çizilmiş temsili figürlerdir. Kadrolar grupların bilinen dönemlerinden seçilmiştir, güncel kadroyu yansıtmayabilir.</p></div>`;
    if (game.mode !== 'cloud') return h + needAcc(v === 'fr' ? 'Arkadaş eklemek' : 'Sıralamaya girmek');
    if (v === 'fr') { if (!fans) { load('friends', (o) => { fans = o.friends; }); return h + '<p>Yükleniyor…</p>'; }
      return h + `<form class="row" data-f="friend"><input class="x" name="n" placeholder="Oyuncu adı" aria-label="Oyuncu adı" required maxlength="16"><button class="btn">Ekle</button></form><br><div class="list">${fans.map((f) => person(f, `<button class="btn w sm" data-a="visit" data-n="${esc(f.name)}">Ziyaret et</button>`)).join('') || '<div class="box">Henüz arkadaş eklemedin. Oyuncu adını yazarak ekleyebilirsin.</div>'}</div>`; }
    if (!board) { load('board', (o) => { board = o.board; }); return h + '<p>Yükleniyor…</p>'; }
    return h + `<div class="list">${board.map((f, i) => person(f, `<button class="btn w sm" data-a="visit" data-n="${esc(f.name)}">Ziyaret et</button>`, i + 1)).join('')}</div>`;
  },
};
const person = (f, b, n) => `<div class="box row">${n ? `<span class="lv">${n}</span>` : ''}<div class="x"><b>${esc(f.name)}</b><p class="mut num">Sv ${f.level} · ${f.cards} idol · ${f.sets} grup · ${f.likes} beğeni</p></div>${f.name === game.name ? '' : b}</div>`;
const needAcc = (w) => `<div class="box mid"><p>${w} için ${online ? 'ücretsiz bir hesap açman gerekiyor.' : 'çevrimiçi sunucu gerekiyor. Sunucu henüz bağlanmadı.'}</p>${online ? '<br><button class="btn" data-a="auth">Hesap aç</button>' : ''}</div>`;
const load = (type, fn) => social({ type }).then((o) => { fn(o); paint(); }).catch(fail);
const loadMarket = () => load('trades', (o) => { market = o; });

let paintQ = false;
function paint() { if (paintQ) return; paintQ = true; queueMicrotask(() => { paintQ = false; draw(); }); }
function draw() {
  if (!S()) return; hud(); dock();
  const sh = $('#sheet'); if (town) town.paused = !!tab;
  if (tab) { const y = sh.scrollTop; sh.hidden = false; sh.innerHTML = `<div class="in">${V[tab]()}</div>`; sh.scrollTop = y; } else { sh.hidden = true; paintTown(); }
  if (dlgFn) { const h = dlgFn(); if (h) setDlg(h); else close(); }
}

/* ---------- pencereler ---------- */
let back = null;
function setDlg(h, wide) { const m = $('#modal'), y = m.scrollTop; if (m.hidden) back = document.activeElement; m.hidden = false; const w = wide ?? m.firstElementChild?.classList.contains('wide'); m.innerHTML = `<div class="dlg ${w ? 'wide' : ''}" role="dialog" aria-modal="true">${S() ? '<button class="close" data-a="close" aria-label="Kapat">×</button>' : ''}${h}</div>`; m.scrollTop = y; }
function open(fn, wide = false) { dlgFn = null; $('#modal').innerHTML = ''; setDlg(fn(), wide); $('.dlg').classList.add('in-anim'); dlgFn = fn; $('#modal .close')?.focus({ preventScroll: true }); }
function openOnce(h, wide = false) { dlgFn = null; $('#modal').innerHTML = ''; setDlg(h, wide); $('.dlg').classList.add('in-anim'); $('#modal .close')?.focus({ preventScroll: true }); }
function close() { dlgFn = null; if (!S()) return; $('#modal').hidden = true; $('#modal').innerHTML = ''; back?.focus?.({ preventScroll: true }); paint(); }

function lotDlg(i) {
  open(() => {
    const s = S(), b = s.lots[i];
    if (!b) return `<h2>Ne kuralım?</h2><div class="grid">${Object.entries(BUILD).filter(([k, d]) => E.countOf(s, k) < d.count).map(([k, d]) => { const ok = E.levelOf(s.xp) >= d.lv; return `<div class="box eggbox">${bld(k)}<h3>${d.n}</h3><p class="mut">${d.d}</p><button class="btn block" data-a="build" data-t="${k}" data-i="${i}" ${ok ? '' : 'disabled'}>${ok ? `Kur ${cost({ coins: E.buildCost(s, k) })}` : `${d.lv}. seviyede açılır`}</button></div>`; }).join('')}</div>`;
    const d = BUILD[b.t], res = s.idols.filter((x) => x.h === i), go = { hatch: ['egg', 'Yumurtalara git'], stage: ['stage', 'Sahneye git'], studio: ['stage', 'Projelere git'] }[b.t];
    return `<h2>${d.n}</h2><p class="mut">${d.d}</p><div class="bigbld">${bld(b.t, b.l)}</div><p><b>Seviye ${b.l}/${d.max}</b>${b.at != null ? ` · dakikada <span class="num">${nf(E.rateOf(s, i))}</span> ${icon(b.t === 'dorm' ? 'coins' : 'snacks')} · en çok ${3 + b.l} saat birikir` : ''}</p>`
      + (b.t === 'dorm' ? `<h3 class="sec">Kalanlar (${res.length}/${E.dormCap(b)})</h3><div class="cards">${res.map((x) => card(x.k, x.r, { a: 'idol', d: { u: x.u }, l: x.l })).join('')}</div>` : '')
      + `<div class="stack">${go ? `<button class="btn" data-a="tab" data-t="${go[0]}" ${go[0] === "stage" ? `data-s="show"` : ""}>${go[1]}</button>` : ''}${b.l < d.max ? `<button class="btn g" data-a="act" data-type="upgrade" data-i="${i}">Yükselt ${cost({ coins: E.upCost(b) })}</button>` : ''}</div>`;
  }, true);
}
/** Kostüm dolabı: kazanılan en yüksek versiyon ve altındakiler açılır. */
let skin = null;
const closet = (k, r, top) => `<h3 class="sec">Kostümleri (${top}/4)</h3><div class="skins">${RAR.map((x, i) => { const own = i < top, t = wardrobe(k, i).title; return `<button class="skin ${own ? '' : 'no'}" style="--c:${x.c}" ${own ? `data-a="skin" data-r="${i}" aria-pressed="${i === r}"` : 'disabled'}>${pic(k, i)}<b>${x.n}</b><small>${own ? esc(t) : 'Kilitli'}</small></button>`; }).join('')}</div>`;
function closetDlg(k) {
  const top = S().disc[k] ?? 0; if (!top) return; let shown; skin = { k, r: top - 1 };
  open(() => {
    const { r } = skin, keep = shown === r ? $('#modal .v3') : null; shown = r; if (webgl) queueMicrotask(() => { const v = $('#modal .v3'); if (!v) return; if (keep) v.replaceWith(keep); else new Viewer(v).idol(k, r); });
    return `<h2>${esc(IDOLS[k].name)}</h2><p class="mut">${esc(gname(k))} · <b>${RAR[r].n}</b> · ${esc(wardrobe(k, r).title)}</p>${webgl ? `<div class="v3" style="--c:${RAR[r].c}"></div>` : pic(k, r)}${closet(k, r, top)}`;
  });
}
function idolDlg(u) {
  let shown; const first = S().idols.find((x) => x.u === u); skin = first ? { k: first.k, r: first.r, card: first.r } : null;
  open(() => {
    const s = S(), i = s.idols.find((x) => x.u === u); if (!i) return null;
    if (skin.card !== i.r) skin = { k: i.k, r: i.r, card: i.r }; // kart yükselince yeni kostüm görünür
    const vr = skin.r, look = wardrobe(i.k, vr);
    const max = RAR[i.r].max, same = s.idols.filter((x) => x.k === i.k && x.r === i.r && !E.busy(s, x)).length, busy = E.busy(s, i);
    const dorms = s.lots.map((b, n) => [b, n]).filter(([b]) => b?.t === 'dorm'), sig = `${i.k}|${vr}`;
    // Aynı idol gösteriliyorsa canlı 3D sahneyi yeniden kurma.
    const keep = shown === sig ? $('#modal .v3') : null; shown = sig; if (webgl) queueMicrotask(() => { const v = $('#modal .v3'); if (!v) return; if (keep) v.replaceWith(keep); else new Viewer(v).idol(i.k, vr); });
    return `<h2>${esc(IDOLS[i.k].name)}</h2><p class="mut">${esc(gname(i.k))} · <b>${RAR[vr].n}${vr === i.r ? ' versiyonu' : ' kostümü'}</b>${look.title ? ' · ' + esc(look.title) : ''}</p>${webgl ? `<div class="v3" style="--c:${RAR[vr].c}"></div>` : pic(i.k, vr)}${closet(i.k, vr, Math.max(s.disc[i.k] ?? 0, i.r + 1))}<div class="facts num"><div><b>${i.l}/${max}</b>Seviye</div><div><b>${i.p ?? 0}/${TRAIN_MAX}</b>Ustalık</div><div><b>${nf(E.income(i) * E.boost(s))} ${icon('coins')}</b>${busy ? 'Şu an görevde' : 'Dakikada'}</div></div><div class="stack">
<button class="btn" data-a="act" data-type="feed" data-u="${u}" ${i.l >= max ? 'disabled' : ''}>${i.l >= max ? 'En yüksek seviye' : `Tteok ver ${cost({ snacks: E.feedCost(i) })}`}</button>
<button class="btn ${s.coins >= E.trainCost(i) ? '' : 'poor'}" data-a="act" data-type="train" data-u="${u}" ${(i.p ?? 0) >= TRAIN_MAX ? 'disabled' : ''}>${(i.p ?? 0) >= TRAIN_MAX ? 'Ustalığı tamamlandı' : `Ustalık dersi ${cost({ coins: E.trainCost(i) })}`}</button>
<p class="mut small mid">Her ders idolün ışığını kalıcı olarak %6 artırır, birleştirince de korunur.</p>
${i.r < 3 ? `<button class="btn g" data-a="act" data-type="merge" data-u="${u}" ${same >= 3 && !busy ? '' : 'disabled'}>${RAR[i.r + 1].n} versiyonuna yükselt (${Math.min(3, same)}/3 kart)</button>` : ''}
<label>Yurt<select data-ch="house" data-u="${u}" ${busy ? 'disabled' : ''}><option value="-1">Yurtsuz (kazandırmaz)</option>${dorms.map(([b, n], x) => { const c = s.idols.filter((z) => z.h === n).length; return `<option value="${n}" ${i.h === n ? 'selected' : ''} ${c >= E.dormCap(b) && i.h !== n ? 'disabled' : ''}>${x + 1}. yurt (${c}/${E.dormCap(b)})</option>`; }).join('')}</select></label>
<button class="btn w" data-a="bye" data-u="${u}" ${busy ? 'disabled' : ''}>Başka kasabaya uğurla</button></div>`;
  });
}
function pickDlg(title, n, act, extra = () => '', btn = 'Başlat', any = false, tag = null) {
  const sel = [], sc = { sel, t: 0 };
  const fn = () => { const s = S(), xs = s.idols.filter((i) => any || !E.busy(s, i)).sort((a, b) => b.r - a.r || b.l - a.l); return `<h2>${title}</h2>${extra(sc)}<p class="mut">${sel.length}/${n} seçildi</p><br><div class="cards">${xs.map((i) => card(i.k, i.r, { a: 'pick', d: { u: i.u }, l: i.l, on: sel.includes(i.u), x: tag?.(i) })).join('')}</div><div class="stack"><button class="btn" data-a="pickgo" ${sel.length === n ? '' : 'disabled'}>${btn}</button></div>`; };
  picker = { sel, n, sc, go: () => act(sc) }; open(fn, true);
}
let picker = null;
function offerDlg() {
  const o = { u: null, g: 'bts', k: GROUP.bts.members[0].key, r: 0, to: '' }; offer = o;
  open(() => { const s = S(), xs = s.idols.filter((i) => !E.busy(s, i)).sort((a, b) => a.k.localeCompare(b.k) || a.r - b.r);
    return `<h2>Takas teklifi</h2><div class="stack"><label>İstediğin grup<select data-ch="og">${groupOpts(o.g)}</select></label><label>İstediğin idol<select data-ch="ok">${GROUP[o.g].members.map((m) => `<option value="${m.key}" ${m.key === o.k ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label><label>Versiyon<select data-ch="or">${RAR.map((r, i) => `<option value="${i}" ${i === o.r ? 'selected' : ''}>${r.n}</option>`).join('')}</select></label><label>Kime (boş bırakırsan herkes görür)<input data-ch="oto" value="${esc(o.to)}" maxlength="16" placeholder="Oyuncu adı"></label></div><h3 class="sec">Vereceğin kart</h3><div class="cards">${xs.map((i) => card(i.k, i.r, { a: 'opick', d: { u: i.u }, l: i.l, on: o.u === i.u })).join('')}</div><div class="stack"><button class="btn" data-a="ogo" ${o.u ? '' : 'disabled'}>Teklifi yayınla</button></div>`; }, true);
}
let offer = null;

function hatchDlg(u) {
  const e = S().eggs.find((x) => x.u === u); if (!e) return; let n = 0, view, wait = false;
  openOnce(`<div class="mid"><h2>${EGGS[e.t].n}</h2><p class="mut" id="hint">Kırmak için yumurtaya 3 kez dokun</p><button class="crack" aria-label="Yumurtaya dokun">${webgl ? '<span class="v3 tall"></span>' : eggSVG(e.t)}</button><div id="res"></div></div>`);
  const b = $('.crack'); if (webgl) { view = new Viewer($('.v3', b)); view.egg(e.t); }
  b.onclick = async () => {
    if (wait) return; n++; beep(300 + n * 120, 0, 0.1, 'square', 0.06);
    if (n < 3) { view?.crack(n); if (!view) b.innerHTML = eggSVG(e.t, n); return; }
    wait = true; if (view) view.shake = 2; $('#hint').textContent = 'Kabuk açılıyor…';
    try {
      const ev = await run({ type: 'hatch', u }, true), h = ev.find((x) => x.e === 'hatch'); if (!h) return;
      if (!b.isConnected) return toast(`${IDOLS[h.idol.k].name} kasabana katıldı!`);
      reveal(h.idol, view, EGGS[e.t].c, b); ev.filter((x) => x.e === 'level').forEach(levelUp);
    } catch (x) { fail(x); close(); }
  };
}
function reveal(i, view, cols, b) {
  jingle(i.r >= 2 ? [523, 659, 784, 1047, 1319] : [523, 659, 784]); if (i.r >= 2 || i.isNew) confetti();
  if (view) { view.burst(cols); view.idol(i.k, i.r); b.firstElementChild.style.setProperty('--c', RAR[i.r].c); b.firstElementChild.classList.add('lit'); } else b.innerHTML = pic(i.k, i.r);
  $('#hint').textContent = i.isNew ? 'Koleksiyonuna yeni bir idol katıldı!' : 'Bu idol sende vardı. 3 aynı kart bir üst versiyon eder.';
  $('.dlg h2').textContent = IDOLS[i.k].name; const nx = S().eggs.find((e) => e.end && e.end <= now());
  $('#res').innerHTML = `<p><b>${esc(gname(i.k))}</b> · ${RAR[i.r].n} versiyonu${i.h < 0 ? '<br>Yurtlarda yer yok. Yeni yurt kurunca yerleştirebilirsin.' : ''}</p><div class="stack">${nx ? `<button class="btn" data-a="open" data-u="${nx.u}">Sıradaki yumurta</button>` : ''}<button class="btn w" data-a="close">Harika!</button></div>`;
}
const showIdol = (i, title) => { openOnce(`<div class="mid"><h2>${title}</h2><p class="mut" id="hint"></p><div class="crack"><span class="v3 tall"></span></div><div id="res"></div></div>`); const b = $('.crack'); reveal(i, webgl ? new Viewer($('.v3', b)) : null, ['#ffd53d', '#ff5a4e'], b); };
const levelUp = (x) => (town?.party(), confetti(), 0) || toast(`${x.level}. seviyeye çıktın! +${x.r.stars} yıldız, +${nf(x.r.coins)} ışık`);
const rewardDlg = (t, r, p = '') => { jingle([523, 784, 1047]); confetti(); openOnce(`<div class="mid win"><h2>${t}</h2><p>${p}</p><p class="big2">${loot(r)}</p><button class="btn block" data-a="close">Tamam</button></div>`); };

function authDlg(mode = 'up', err = '') {
  const up = mode === 'up', nm = mode === 'name', heroes = ['bts.jungkook', 'blackpink.lisa', 'aespa.karina', 'skz.felix', 'twice.nayeon'];
  openOnce(`<div class="hero">${heroes.map((k, i) => pic(k, [2, 3, 2, 1, 3][i])).join('')}</div><div class="mid"><h1 class="logo">Idol Town</h1><p>Yumurtaları aç, idollerini topla, grupları tamamla.</p></div>${online ? `${nm ? '' : `<div class="tabs ctr"><button data-a="auth" data-m="up" aria-pressed="${up}">Hesap aç</button><button data-a="auth" data-m="in" aria-pressed="${!up}">Giriş yap</button></div>`}<form class="stack" data-f="${mode}">${up || nm ? '<label>Oyuncu adı<input name="n" required minlength="3" maxlength="16" autocomplete="username" pattern="[A-Za-z0-9_ÇĞİÖŞÜçğıöşü]{3,16}" title="3-16 karakter: harf, rakam ve alt çizgi"></label>' : ''}${nm ? '' : `<label>E-posta<input name="e" type="email" required autocomplete="email"></label><label>Şifre<input name="p" type="password" required minlength="8" autocomplete="${up ? 'new' : 'current'}-password"></label>`}<p class="err" role="alert">${esc(err)}</p><button class="btn">${up ? 'Hesabı aç' : nm ? 'Bu adla başla' : 'Giriş yap'}</button></form>` : ''}<div class="stack"><button class="btn ${online ? 'w' : ''}" data-a="guest">${online ? 'Misafir olarak oyna' : 'Oyuna başla'}</button>${online ? '<p class="mut mid">Misafir ilerlemesi bu tarayıcıda kalır ve hesaba taşınmaz.</p>' : ''}<p class="mut mid small">Resmî olmayan, ücretsiz bir hayran oyunu.</p></div>`);
}

/* ---------- olaylar ---------- */
const fail = (e) => { if (!(e instanceof E.GameError)) console.error(e); toast(e instanceof E.GameError ? e.message : 'Bir şeyler ters gitti. Sayfayı yenilemeyi dene.'); beep(180, 0, 0.18, 'square', 0.05); };
async function run(a, raw) {
  const ev = await doAct(a, paint); if (raw) return ev;
  for (const x of ev) {
    if (x.e === 'level') levelUp(x);
    if (x.e === 'got') { town?.pop(x.i, x.r.coins ? 'coins' : 'snacks'); beep(880, 0, 0.1); beep(1320, 0.06, 0.12); toast(x.r.coins ? `+${nf(x.r.coins)} ışık` : `+${nf(x.r.snacks)} tteok`); }
    if (x.e === 'reward') rewardDlg(x.title, x.r); if (x.e === 'egg') rewardDlg('Proje tamamlandı', { egg: x.t });
    if (x.e === 'set') rewardDlg(x.gold ? 'Altın kadro!' : 'Kadro tamamlandı!', x.r, esc(GROUP[x.g].name));
    if (x.e === 'hatch') showIdol(x.idol, 'Takas tamam'); if (x.e === 'merge') { showIdol(x.idol, 'Yeni versiyon'); $('#hint').textContent = `${RAR[x.idol.r].n} versiyonuna yükseldi!`; }

  }
  if (a.type === 'feed') jingle([660, 880]); if (a.type === 'train') { jingle([523, 659, 880]); toast('Ustalığı arttı, artık daha çok kazandırıyor'); } if (a.type === 'care') { jingle([392, 523, 659, 784]); town?.party(); toast('Köy bakımı yapıldı, bugün gelir %15 fazla'); } return ev;
}
const sure = (t, p, b, fn) => { openOnce(`<h2>${t}</h2><p>${p}</p><div class="stack"><button class="btn ${b === 'Genişlet' || b === 'Bakımı yap' ? 'g' : 'r'}" id="yes">${b}</button><button class="btn w" data-a="close">Vazgeç</button></div>`); $('#yes').onclick = async () => { try { await fn(); close(); } catch (e) { fail(e); } }; };
let fresh = 0; const enterAnim = () => { const el = $('#sheet'); el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); clearTimeout(fresh); fresh = setTimeout(() => el.classList.remove('enter'), 900); };
const go = (t) => { if (t !== 'town') queueMicrotask(enterAnim); tab = t === 'town' ? null : t; visit = null; $('#sheet').scrollTop = 0; if (t === 'market') { market = null; localStorage.setItem('it.deal', String(E.dayOf(now()))); } if (t === 'fans') { fans = board = null; } dlgFn = null; $('#modal').hidden = true; $('#modal').innerHTML = ''; paint(); };
const H = {
  tab: (d) => { if (d.s) sub[d.t] = d.s; go(d.t); }, eggs: () => go('egg'), stagego: () => { sub.stage = 'show'; go('stage'); }, sub: (d) => { sub[d.k] = d.v; paint(); enterAnim(); }, close,
  lot: (d) => (visit ? null : lotDlg(+d.i)), idol: (d) => idolDlg(+d.u), closet: (d) => closetDlg(d.k), skin: (d) => { skin.r = +d.r; paint(); }, open: (d) => hatchDlg(+d.u), collect: (d) => run({ type: 'collect', i: +d.i }),
  act: (d) => { const a = { ...d }; delete a.a; for (const k of ['u', 'i', 'n']) if (k in a) a[k] = +a[k]; return run(a); },
  build: async (d) => { await run({ type: 'build', t: d.t, i: +d.i }); jingle([392, 523, 659]); close(); setTimeout(() => town?.pop(+d.i, 'star', 16), 120); },
  expand: () => sure('Kasabayı genişlet', `4 yeni arsa açılır. Bedeli ${cost({ coins: E.lotCost(S()) })}`, 'Genişlet', () => run({ type: 'expand' })),
  care: () => sure('Köyü bakıma al', `Gece yarısına kadar bütün yurtlar %15 fazla ışık üretir. Bedeli ${cost({ coins: E.careCost(S()) })}`, 'Bakımı yap', () => run({ type: 'care' })),
  shop: async (d) => { await run({ type: 'shop', id: d.id }); jingle([660, 880, 1175]); toast(d.id === 'bilet' ? 'Mini oyun hakların arttı' : 'Alışverişin sepette'); },
  decor: async (d) => { await run({ type: 'decor', id: d.id }); jingle([392, 523, 659, 784]); confetti(); toast(`${DECOR[d.id].n} artık meydanda`); },
  buyEgg: async (d) => { const e = EGGS[d.t]; await run({ type: 'buyEgg', t: d.t, ...(e.pick ? { g: sub.bias } : {}) }); toast(`${e.n} sepetine eklendi`); if (S().eggs.filter((x) => x.end).length < E.slots(S())) await run({ type: 'incubate', u: S().eggs.at(-1).u }); },
  bye: (d) => { const i = S().idols.find((x) => x.u === +d.u); sure('Uğurlamak istiyor musun?', `${esc(IDOLS[i.k].name)} kartı koleksiyonundan ayrılır, geri alınamaz. Karşılığında biraz ışık alırsın. Grup kaydın silinmez.`, 'Uğurla', () => run({ type: 'farewell', u: i.u })); },
  tourdlg: () => pickDlg('Turne', 3, async (c) => { await run({ type: 'tourStart', t: c.t, ids: [...c.sel] }); close(); }, (c) => `<div class="tabs">${TOURS.map((t, i) => `<button data-a="tourt" data-i="${i}" aria-pressed="${c.t === i}" ${E.levelOf(S().xp) < t.lv ? 'disabled' : ''}>${t.n} (${E.levelOf(S().xp) < t.lv ? `${t.lv}. seviye` : dur(t.time)})</button>`).join('')}</div><p>${c.sel.length === 3 ? `Dönüşte kazanacağın: <b>${cost({ coins: E.tourPay(S(), c.t, c.sel.map((u) => S().idols.find((i) => i.u === u)), now()), stars: TOURS[c.t].stars })}</b>` : 'Kazanç idollerin versiyonuna ve seviyesine göre değişir. Aynı gruptan üç idol %25 fazla getirir.'}</p>`, 'Turneye gönder'),
  tourt: (d) => { picker.sc.t = +d.i; paint(); }, studiodlg: () => pickDlg('Ortak Proje', 2, async (c) => { await run({ type: 'studioStart', a: c.sel[0], b: c.sel[1] }); close(); }, () => '', 'Projeyi başlat'),
  pick: (d) => { const u = +d.u, x = picker.sel.indexOf(u); if (x >= 0) picker.sel.splice(x, 1); else { if (picker.sel.length >= picker.n) picker.sel.shift(); picker.sel.push(u); } paint(); }, pickgo: () => picker.go(),
  npc: (d) => run({ type: 'npcTrade', n: +d.n }),
  offerdlg: offerDlg, opick: (d) => { offer.u = +d.u; paint(); },
  ogo: async () => { await social({ type: 'tradeCreate', u: offer.u, k: offer.k, r: offer.r, to: offer.to.trim() }, paint); market = null; sub.trade = 'mine'; close(); toast('Teklifin yayında'); },
  refresh: () => { market = null; paint(); },
  take: async (d) => { const o = await social({ type: 'tradeAccept', id: d.id }, paint); market = null; showIdol(o.idol, 'Takas tamam'); }, claimtrade: async (d) => { const o = await social({ type: 'tradeClaim', id: d.id }, paint); market = null; showIdol(o.idol, 'Takas tamam'); },
  canceltrade: async (d) => { await social({ type: 'tradeCancel', id: d.id }, paint); market = null; paint(); toast('Kartın geri döndü'); },
  visit: async (d) => { const o = await social({ type: 'visit', name: d.n }); tab = null; visit = { name: o.name, state: o.town }; paint(); }, leave: () => { visit = null; paint(); },
  like: async (d) => { await social({ type: 'like', name: d.n }, paint); toast('Beğendin! +150 ışık'); },
  auth: (d) => authDlg(d.m), guest: () => { startGuest(); enter(); }, out: () => signOut(),
  del: () => sure('Hesabın silinsin mi?', 'Bütün idollerin, takasların ve hesap bilgilerin kalıcı olarak silinir.', 'Kalıcı olarak sil', deleteAccount),
  resetguest: () => sure('Baştan başlansın mı?', 'Bu tarayıcıdaki misafir ilerlemen silinir.', 'Sıfırla', () => { localStorage.removeItem('it.guest'); location.reload(); }),
  sound: () => { sound.on = !sound.on; localStorage.setItem('it.sound', sound.on ? '1' : '0'); beep(); paint(); },
};
const P = play({ S, now, pic, cost, loot, esc, nf, left, run, open, openOnce, close, paint, pickDlg, rewardDlg, confetti, fail });
Object.assign(H, P.H);

hooks.paint = paint; hooks.fail = fail;
// Dokunulan yerden kiraz yaprağı saçılır.
if (!calm) document.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('button,.pc,select,a')) return; for (let i = 0; i < 6; i++) { const p = document.createElement('i'), a = Math.random() * 6.283, d = 24 + Math.random() * 34; p.className = 'petal'; p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--r:${Math.random() * 540 - 270}deg`; document.body.append(p); setTimeout(() => p.remove(), 700); } }, { passive: true });
const drift = document.createElement('div'); drift.id = 'drift'; drift.setAttribute('aria-hidden', 'true'); drift.innerHTML = Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;--d:${9 + ((i * 5) % 8)}s;--w:${-((i * 7) % 15)}s;--s:${0.7 + ((i * 3) % 5) / 6}"></i>`).join(''); document.body.append(drift);
const locks = new Set();
document.addEventListener('click', async (e) => {
  if (e.target.id === 'modal') return close(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const d = { ...b.dataset }, k = JSON.stringify(d);
  if (locks.has(k)) return; locks.add(k); try { await H[d.a]?.(d); } catch (x) { fail(x); } finally { locks.delete(k); }
});
document.addEventListener('change', async (e) => {
  const k = e.target.dataset.ch, v = e.target.value; if (!k) return;
  try { if (k === 'house') await run({ type: 'house', u: +e.target.dataset.u, i: +v }); else if (k === 'og') { offer.g = v; offer.k = GROUP[v].members[0].key; } else if (k === 'ok') offer.k = v; else if (k === 'or') offer.r = +v; else if (k === 'oto') { offer.to = v; return; } else sub[k] = v; } catch (x) { fail(x); } paint();
});
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, k = f.dataset.f, x = new FormData(f), b = $('button', f); b.disabled = true;
  try {
    if (k === 'friend') { await social({ type: 'friendAdd', name: x.get('n').trim() }); fans = null; paint(); return; }
    if (k === 'up') await signUp(x.get('e').trim(), x.get('p'), x.get('n').trim()); else if (k === 'in') await signIn(x.get('e').trim(), x.get('p')); else await createPlayer(x.get('n').trim()); enter();
  } catch (err) { if (err.code === 'noname') return authDlg('name'); if (!(err instanceof E.GameError)) console.error(err); const p = $('.err', f), m = err instanceof E.GameError ? err.message : 'Bağlantı kurulamadı. Tekrar dene.'; if (p) p.textContent = m; else toast(m); } finally { b.disabled = false; }
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#concert')) { if (!$('#modal').hidden) close(); else if (tab) go('town'); } });

function enter() {
  $('#modal').hidden = true; $('#modal').innerHTML = ''; dlgFn = null;

  draw(); if (!tab && !S().st.hatched && !S().eggs.some((e) => e.end)) openOnce('<div class="mid"><h2>Kasabana hoş geldin!</h2><p>Sepetinde iki Çaylak Yumurtası var. Onları yuvaya koy, 20 saniye bekle ve ilk idolünle tanış.</p><div class="stack"><button class="btn" data-a="tab" data-t="egg">Kuluçka Evi\'ne git</button></div></div>');
}
let due = 0;
setInterval(() => {
  if (!S()) return; const t = now(); document.querySelectorAll('[data-end]').forEach((e) => { e.textContent = dur(+e.dataset.end - t); });
  const n = S().eggs.filter((e) => e.end && e.end <= t).length + (S().tour?.end <= t) + (S().studio?.end <= t) + (S().concert.next <= t); if (n !== due) { due = n; if (!$('#modal .crack') && document.activeElement?.tagName !== 'SELECT') paint(); } if (!tab) labels();
  if (S().q.day !== E.dayOf(t) && !locks.has('day')) { locks.add('day'); run({ type: 'sync' }).catch(() => {}).finally(() => setTimeout(() => locks.delete('day'), 15000)); }
}, 1000);

if (webgl) { try { town = new Town($('#town'), { lot: (i) => H.lot({ i }), idol: (u) => { town.cheer(u); jingle([784, 988]); if (!visit) setTimeout(() => idolDlg(u), 650); } }); town.update({ lots: [{ t: 'dorm', l: 3 }, { t: 'stage', l: 2 }, { t: 'hatch', l: 1 }, { t: 'snack', l: 1 }, { t: 'studio', l: 1 }, { t: 'shop', l: 1 }, { t: 'park', l: 1 }, { t: 'dorm', l: 2 }], idols: [] }); if (new URLSearchParams(location.search).has('saat')) window.town = town; } catch (e) { console.error(e); } }
boot().then((r) => (r === 'noname' ? authDlg('name') : r ? enter() : authDlg())).catch((e) => { authDlg('in', e instanceof E.GameError ? e.message : 'Sunucuya bağlanılamadı.'); });
