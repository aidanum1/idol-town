// OBS katmanı: bağlı yayının etkinliğini ve heyecan çubuğunu saydam zeminde gösterir.
import './scene3d.js';
import { IDOLS } from './data.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const slug = new URLSearchParams(location.search).get('k') ?? '', box = document.querySelector('#ov');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const SAY = { dalga: '!ışık', yumurta: '!yumurta', quiz: '1, 2, 3 ya da 4', oylama: '1 ya da 2' };
let st = null, off = 0, html = '';
const pic = (k) => (Object.hasOwn(IDOLS, k) ? `<img class="idol" data-th="i|${k}|2" alt="">` : '');
const bar = (a, b) => `<div class="bar"><i style="width:${Math.min(100, (a / b) * 100)}%"></i></div>`;

function draw() {
  let h = ''; const t = Date.now() + off, e = st?.ev, run = e && !e.done && e.end > t;
  if (st?.on_air) {
    if (e && (run || t - e.end < 20000)) {
      const v = e.votes ?? [], tot = Math.max(1, (v[0] ?? 0) + (v[1] ?? 0));
      h += `<section class="ovc"><div class="row"><h2 class="x">${esc(e.title)}</h2><b class="ovt num" id="t"></b></div>`;
      if (e.q) h += `<p class="ovq">${esc(e.q)}</p>`;
      if (e.kind === 'oylama') h += `<div class="ovv">${e.ids.map((k, i) => `<div class="${e.done && e.win === i + 1 ? 'right' : ''}">${pic(k)}<b>${i + 1}. ${esc(IDOLS[k]?.name)}</b>${bar(v[i] ?? 0, tot)}<span class="num">${v[i] ?? 0} oy</span></div>`).join('')}</div>`;
      else if (e.opts) h += `<ol class="opts">${e.opts.map((o, i) => `<li class="${e.done && e.ans === i + 1 ? 'right' : ''}">${esc(o)}</li>`).join('')}</ol>`;
      if (e.kind === 'dalga') h += `${bar(e.count, e.goal)}<p class="num">${e.count}/${e.goal} ışık${e.done && e.count >= e.goal ? ': hedef tamam!' : ''}</p>`; else if (e.kind !== 'oylama') h += `<p class="num">${e.count} katılım</p>`;
      h += run ? `<p class="ovs">Sohbete <b>${SAY[e.kind]}</b> yaz</p>` : '<p class="ovs">Ödüller Idol Town\'da!</p>'; h += '</section>';
    }
    h += `<section class="ovh"><b>Yayın Heyecanı ${st.lv}/5</b>${bar(st.lv < 5 ? st.hype : 1, st.lv < 5 ? st.goal : 1)}</section>`;
  }
  if (h !== html) { html = h; box.innerHTML = h; }
  const c = document.querySelector('#t'); if (c) c.textContent = run ? `${Math.max(0, Math.ceil((e.end - t) / 1000))} sn` : 'Bitti';
}
async function load() {
  try { const r = await fetch(`${SUPABASE_URL}/functions/v1/game?yayin=${encodeURIComponent(slug)}`, { headers: { apikey: SUPABASE_KEY } }), o = await r.json(); if (r.ok) { st = o.stream; off = o.now - Date.now(); } else if (r.status === 404) st = null; } catch { /* sonraki denemede düzelir */ }
  draw(); setTimeout(load, st?.on_air ? 4000 : 20000);
}
load(); setInterval(draw, 500);
