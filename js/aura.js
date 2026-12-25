// İdolün çevresindeki anime efekti. Her idolün bir elementi vardır: su, alev, rüzgâr, şimşek... Efekt beş katmandır:
// arkada amblem, yerde mühür, ayak çevresinde element halkası, gövdeyi saran çizgili şeritler ve uçuşan motifler.
// Birkaç saniyede bir enerji toplanır ve boşalır: motifler içe çekilir, iki kesik parlar, yerden halka yayılır.
// Kostümler: Günlük tek element, Sahne ikinci şerit, Comeback iki elementin birleşimi, Ödül Gecesi altın uyanış.
import * as THREE from 'three';
import { GROUP, IDOLS } from './data.js';

export const SHAPES = ['kalp', 'yildiz', 'sakura', 'kelebek', 'nota', 'kar', 'baloncuk', 'tuy', 'alev', 'simsek', 'akcaagac', 'ay', 'elmas', 'yonca', 'parilti', 'nilufer', 'damla', 'tac', 'gezegen', 'fiyonk'];
export const PATHS = 12;
export const ELEMENTS = ['su', 'alev', 'ruzgar', 'simsek', 'buz', 'ay', 'isik', 'kozmos', 'muzik', 'kristal', 'kelebek', 'orman'];
// Her elementin dört paleti: ana renk, ikinci renk, mürekkep. Gruba yakın ton seçilir, kostüm sıradakine geçer.
const PAL = [
  '4aa8f0 8fe3f5 23407f|3fc4c9 a5f0dc 1c5566|6b8cf5 b5d4ff 2c2f7d|8a86f0 f2b8e6 3a2f78',
  'ff7a3d ffc95c 8a2634|ff5f74 ffab7a 7d2145|4f9bff 9fe6ff 26347f|b06bff ff9fe0 4a237d',
  'ff8fb8 ffc4d9 8c3560|5cc9a7 b8f0d0 1f5f5c|7fb6f5 d0e6ff 34508c|f59a6b ffd9a0 8a4030',
  'ffc52e fff08a 80511a|6aa5ff b8e4ff 2a3a8c|b07cff e6b8ff 47248a|ff7fa6 ffc6d0 85264f',
  '62c4f2 b4ecfa 295c8f|7fa2f5 c9dcff 344590|5fd0cf c0f5ea 226a70|a99cf2 e2d8ff 473b8c',
  '6f74e0 c3b5ff 2a2a6b|5a9be0 bfe0ff 22396e|c07fd8 f7c6e6 4f2668|e0a85a ffe7ad 3d3168',
  'ffb84d ffe3a0 8a5320|ff9ab5 ffd8c4 8c3d58|8fb0ff e0e0ff 3e4a90|c79aff f3d3ff 55348a',
  '7a5cf0 e88be8 251a5c|3f7de8 7fe0f0 161f5c|d65fb8 ffb07f 3f1757|2fa8a8 a7a0ff 12344f',
  'ff6f91 ffc46b 6b2350|5f8dff ff9fd0 28307a|9a6bf5 7fe0e6 3a2278|3fbfa0 ffd870 1d5058',
  'f07fc0 ffc8e4 7d2a66|8f8af5 cfd0ff 3a3488|4fc3e0 b9f2ee 1f5a7a|ff8a7a ffd0b0 86303f',
  'b46bf0 ff9fd8 41226e|4f9cf0 9fe8f5 1f3270|ff7aa0 ffcf8f 701f48|4fc0b0 c8a8ff 1f4a62',
  '5fbf7f b8e890 215a48|4fb0a0 f7b4cc 1f5058|9abf4f ffe08a 4c5a22|e08a4f ffd07f 6b3524',
].map((x) => x.split('|').map((y) => y.split(' ').map((z) => '#' + z)));
const POOL = [['damla', 'baloncuk', 'nilufer'], ['alev', 'parilti', 'yildiz'], ['sakura', 'tuy', 'akcaagac'], ['simsek', 'yildiz', 'parilti'], ['kar', 'elmas', 'parilti'], ['ay', 'yildiz', 'sakura'], ['parilti', 'tuy', 'tac'], ['gezegen', 'yildiz', 'ay'], ['nota', 'kalp', 'yildiz'], ['elmas', 'kalp', 'parilti'], ['kelebek', 'fiyonk', 'sakura'], ['yonca', 'akcaagac', 'nilufer']];
const OF = { damla: 0, baloncuk: 0, nilufer: 0, alev: 1, sakura: 2, tuy: 2, simsek: 3, kar: 4, ay: 5, parilti: 6, tac: 6, gezegen: 7, yildiz: 7, nota: 8, kalp: 9, elmas: 9, kelebek: 10, fiyonk: 10, yonca: 11, akcaagac: 11 };
const N = SHAPES.length, KEYS = Object.keys(IDOLS);
// Hayranların o idolle özdeşleştirdiği motif elementi de belirler, kalanlar sıradan gelir.
const THEME = {
  'aespa.karina': 'kelebek', 'aespa.winter': 'kar', 'aespa.giselle': 'ay', 'aespa.ningning': 'parilti',
  'bts.jungkook': 'gezegen', 'bts.v': 'ay', 'bts.jimin': 'tuy', 'bts.jin': 'damla', 'bts.suga': 'simsek', 'bts.rm': 'yonca', 'bts.jhope': 'yildiz',
  'twice.sana': 'sakura', 'twice.momo': 'fiyonk', 'twice.mina': 'baloncuk', 'twice.nayeon': 'kalp', 'twice.tzuyu': 'nilufer', 'twice.jihyo': 'alev',
  'blackpink.jisoo': 'nilufer', 'blackpink.rose': 'sakura', 'blackpink.lisa': 'simsek', 'blackpink.jennie': 'elmas',
  'exo.kai': 'gezegen', 'exo.baekhyun': 'parilti', 'exo.chanyeol': 'alev', 'exo.sehun': 'tuy', 'exo.do': 'yonca', 'exo.suho': 'damla', 'exo.xiumin': 'kar', 'exo.chen': 'simsek', 'exo.lay': 'yonca',
  'skz.felix': 'yildiz', 'skz.hyunjin': 'akcaagac', 'skz.han': 'nota', 'ive.wonyoung': 'fiyonk', 'ive.yujin': 'yildiz', 'ive.rei': 'kalp',
  'bigbang.gdragon': 'tac', 'shinee.taemin': 'ay', 'shinee.jonghyun': 'nota', 'astro.moonbin': 'ay', '2ne1.cl': 'tac', '2ne1.dara': 'elmas', 'newjeans.haerin': 'yonca', 'lesserafim.kazuha': 'tuy',
};
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** İdol ve kostüm için efekt reçetesi. Aynı girdi hep aynı sonucu verir. */
export function auraOf(key, r) {
  const i = Math.max(0, KEYS.indexOf(key)), id = i * 4 + r, rnd = rng(id * 7919 + 17), base = new THREE.Color(GROUP[IDOLS[key].group].color).getHSL({});
  const th = THEME[key], el = th ? OF[th] : (i * 7 + Math.floor(i / 12)) % 12, el2 = (el + 1 + ((i * 5 + Math.floor(i / 11)) % 11)) % 12;
  const pool = POOL[el], a = SHAPES.indexOf(th ?? pool[(i >> 2) % 3]), rest = pool.filter((x) => x !== SHAPES[a]), b = SHAPES.indexOf(r === 2 ? POOL[el2][i % 3] : rest[(i + r) % rest.length]);
  const hsl = (c) => new THREE.Color(c).getHSL({}, THREE.SRGBColorSpace), far = (p) => { const d = Math.abs(hsl(p[0]).h - base.h) % 1; return Math.min(d, 1 - d); };
  const near = (e, n) => [...PAL[e]].sort((x, y) => far(x) - far(y))[n % 4], sh = rnd() * 0.05 - 0.025, mv = (c, k = 0) => { const { h, s, l } = hsl(c); return '#' + new THREE.Color().setHSL((h + sh + 1) % 1, s, l + (1 - l) * k, THREE.SRGBColorSpace).getHexString(); };
  const p = near(el, (i % 2) + (r === 3 ? 0 : r)), p2 = near(el2, i % 2);
  const colors = r === 3 ? ['#ffb52e', mv(p[0], 0.12), '#fff7da', el === 5 || el === 7 ? p[2] : '#8a4a1c'] : r === 2 ? [mv(p[0]), mv(p2[0], 0.2), mv(p[1], 0.72), mv(p[2])] : [mv(p[0]), mv(p[1]), mv(p[1], 0.72), mv(p[2])];
  return {
    el, el2: r === 2 ? el2 : el, a, b, path: (i * 5 + Math.floor(i / 12) + r * 3) % PATHS, way: (i + Math.floor(i / 7) + r * 5) % 6, colors, count: [18, 26, 34, 44][r], ribbons: [1, 2, 2, 3][r],
    dir: (i + r) % 2 ? 1 : -1, speed: 0.8 + rnd() * 0.35, radius: 0.235 + rnd() * 0.04, tilt: (rnd() - 0.5) * 0.5,
    waves: 2 + Math.floor(rnd() * 5), fold: 5 + ((i * 3 + r * 5) % 8), bloom: rnd(), turns: 1 + rnd() * 1.6, size: 0.85 + rnd() * 0.3, period: 4.6 + rnd() * 2.2, seed: rnd() * 60,
  };
}

/* ---------- şekil atlası: R dolgu tonu, A örtü ---------- */
let atlas;
function drawAtlas() {
  const S = 128, cv = document.createElement('canvas'); cv.width = S * 5; cv.height = S * 4;
  const cell = document.createElement('canvas'), edge = document.createElement('canvas'); cell.width = cell.height = edge.width = edge.height = S;
  const out = cv.getContext('2d'), ex = edge.getContext('2d'), x = cell.getContext('2d'); x.lineJoin = x.lineCap = 'round';
  const petals = (n, r1, w, notch = 0) => { for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * Math.PI * 2); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-w, -r1 * 0.35, -w, -r1, -w * 0.18, -r1); x.lineTo(0, -r1 + notch); x.lineTo(w * 0.18, -r1); x.bezierCurveTo(w, -r1, w, -r1 * 0.35, 0, 0); x.fill(); x.restore(); } };
  const poly = (pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  const stars = (n, R, q, rot = 0) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI + rot, k = i % 2 ? q : R; return [Math.sin(a) * k, -Math.cos(a) * k]; }));
  const heart = (k) => { x.beginPath(); x.moveTo(0, 40 * k); x.bezierCurveTo(-62 * k, -4 * k, -34 * k, -50 * k, 0, -20 * k); x.bezierCurveTo(34 * k, -50 * k, 62 * k, -4 * k, 0, 40 * k); x.fill(); };
  const light = () => { x.fillStyle = '#fff'; };
  const draw = {
    kalp() { heart(1); light(); x.beginPath(); x.ellipse(-19, -18, 8, 5, -0.7, 0, 7); x.fill(); },
    yildiz() { x.lineWidth = 12; stars(5, 42, 20); x.stroke(); light(); stars(5, 18, 8); },
    sakura() { petals(5, 48, 26, 11); light(); x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); for (let i = 0; i < 5; i++) { x.save(); x.rotate((i / 5) * 6.283); x.fillRect(-1.5, -22, 3, 15); x.restore(); } },
    kelebek() { for (const k of [-1, 1]) { x.save(); x.scale(k, 1); x.beginPath(); x.moveTo(3, -4); x.bezierCurveTo(14, -54, 60, -46, 47, -12); x.bezierCurveTo(42, 4, 18, 4, 3, 2); x.fill(); x.beginPath(); x.moveTo(3, 2); x.bezierCurveTo(34, 2, 44, 24, 26, 40); x.bezierCurveTo(14, 46, 6, 24, 3, 8); x.fill(); light(); x.beginPath(); x.ellipse(32, -23, 9, 6, -0.6, 0, 7); x.ellipse(23, 24, 5, 7, -0.4, 0, 7); x.fill(); x.restore(); } x.beginPath(); x.ellipse(0, 2, 3.5, 22, 0, 0, 7); x.fill(); },
    nota() { x.beginPath(); x.ellipse(-20, 33, 15, 11, -0.35, 0, 7); x.ellipse(24, 25, 15, 11, -0.35, 0, 7); x.fill(); x.fillRect(-11, -36, 7, 68); x.fillRect(33, -44, 7, 68); poly([[-11, -38], [40, -48], [40, -30], [-11, -20]]); },
    kar() { x.lineWidth = 7; for (let i = 0; i < 6; i++) { x.save(); x.rotate((i / 6) * 6.283); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -47); x.moveTo(-13, -41); x.lineTo(0, -28); x.lineTo(13, -41); x.stroke(); x.restore(); } light(); stars(6, 13, 7); },
    baloncuk() { const g = x.createRadialGradient(0, 0, 24, 0, 0, 46); g.addColorStop(0, 'rgba(200,200,200,.12)'); g.addColorStop(1, 'rgba(200,200,200,.9)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 45, 0, 7); x.fill(); light(); x.beginPath(); x.ellipse(-17, -20, 11, 7, -0.7, 0, 7); x.arc(19, 21, 4, 0, 7); x.fill(); },
    tuy() { x.rotate(0.6); x.beginPath(); x.moveTo(0, 50); x.bezierCurveTo(-30, 18, -22, -32, 4, -52); x.bezierCurveTo(26, -24, 24, 18, 0, 50); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 54); x.quadraticCurveTo(-3, 0, 3, -42); x.stroke(); },
    alev() { x.beginPath(); x.moveTo(2, -54); x.bezierCurveTo(10, -24, 40, -8, 32, 20); x.bezierCurveTo(26, 48, -26, 50, -33, 20); x.bezierCurveTo(-36, 0, -18, -8, -16, -24); x.bezierCurveTo(-6, -18, 2, -32, 2, -54); x.fill(); light(); x.beginPath(); x.moveTo(0, -8); x.bezierCurveTo(6, 8, 18, 14, 13, 28); x.bezierCurveTo(8, 40, -14, 38, -15, 24); x.bezierCurveTo(-14, 10, -2, 8, 0, -8); x.fill(); },
    simsek() { poly([[10, -54], [-28, 8], [-4, 8], [-12, 54], [30, -12], [5, -12]]); light(); poly([[4, -30], [-14, 2], [0, 0], [10, -14]]); },
    akcaagac() { poly([[0, -52], [9, -34], [22, -39], [19, -17], [36, -26], [40, -15], [54, -11], [38, 4], [42, 14], [20, 18], [4, 20], [5, 50], [-5, 50], [-4, 20], [-20, 18], [-42, 14], [-38, 4], [-54, -11], [-40, -15], [-36, -26], [-19, -17], [-22, -39], [-9, -34]]); },
    ay() { x.rotate(-0.35); x.beginPath(); x.arc(0, 0, 45, 0.55, 5.73); x.bezierCurveTo(0, -36, 0, 36, 38, 24); x.fill(); light(); x.save(); x.translate(26, -4); stars(4, 13, 4); x.restore(); },
    elmas() { poly([[-28, -34], [28, -34], [48, -10], [0, 48], [-48, -10]]); light(); poly([[-14, -26], [14, -26], [20, -12], [-20, -12]]); x.globalAlpha = 0.5; poly([[-16, -6], [0, 34], [2, -6]]); },
    yonca() { for (let i = 0; i < 4; i++) { x.save(); x.rotate((i / 4) * 6.283 + 0.785); x.translate(0, -26); heart(0.5); x.restore(); } x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(6, 28, 20, 48); x.stroke(); },
    parilti() { poly(Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * 6.283, k = 52 * Math.max(0.13, Math.abs(Math.cos(2 * a)) ** 5); return [Math.sin(a) * k, Math.cos(a) * k]; })); light(); stars(4, 20, 5); },
    nilufer() { x.translate(0, 18); for (const [a, s] of [[-1.25, 0.8], [1.25, 0.8], [-0.65, 0.95], [0.65, 0.95], [0, 1.05]]) { x.save(); x.rotate(a); x.scale(s, s); x.fillStyle = a ? 'rgb(200,200,200)' : '#fff'; x.beginPath(); x.moveTo(0, 14); x.bezierCurveTo(-24, -10, -14, -42, 0, -60); x.bezierCurveTo(14, -42, 24, -10, 0, 14); x.fill(); x.restore(); } },
    damla() { x.beginPath(); x.moveTo(0, -52); x.bezierCurveTo(12, -22, 34, 0, 34, 19); x.arc(0, 19, 34, 0, Math.PI); x.bezierCurveTo(-34, 0, -12, -22, 0, -52); x.fill(); light(); x.beginPath(); x.ellipse(-14, 22, 6, 12, 0.35, 0, 7); x.fill(); },
    tac() { poly([[-44, 32], [-50, -22], [-24, 2], [0, -40], [24, 2], [50, -22], [44, 32]]); light(); x.fillRect(-42, 22, 84, 8); for (const [a, b] of [[-50, -26], [0, -44], [50, -26]]) { x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); } },
    gezegen() { x.beginPath(); x.arc(0, 0, 29, 0, 7); x.fill(); x.save(); x.rotate(-0.4); x.lineWidth = 7; x.strokeStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 51, 13, 0, -0.35, Math.PI + 0.35); x.stroke(); x.restore(); light(); x.beginPath(); x.ellipse(-10, -13, 8, 5, -0.6, 0, 7); x.fill(); },
    fiyonk() { for (const k of [-1, 1]) { x.save(); x.scale(k, 1); x.beginPath(); x.moveTo(4, -6); x.bezierCurveTo(30, -44, 56, -32, 50, -4); x.bezierCurveTo(52, 22, 28, 22, 4, 4); x.fill(); poly([[3, 4], [30, 46], [14, 44], [4, 50], [-2, 8]]); x.restore(); } light(); x.beginPath(); x.ellipse(0, -1, 9, 11, 0, 0, 7); x.fill(); },
  };
  SHAPES.forEach((s, i) => { x.save(); x.clearRect(0, 0, S, S); x.translate(S / 2, S / 2); x.scale(0.9, 0.9); x.fillStyle = x.strokeStyle = 'rgb(200,200,200)'; draw[s](); x.restore();
    // Koyu dış çizgi: şeklin gölgesi çevresine basılır, üstüne şeklin kendisi gelir.
    ex.globalCompositeOperation = 'source-over'; ex.clearRect(0, 0, S, S); if (s !== 'baloncuk') for (let k = 0; k < 16; k++) ex.drawImage(cell, Math.sin(k * 0.3927) * 5, Math.cos(k * 0.3927) * 5);
    ex.globalCompositeOperation = 'source-in'; ex.fillStyle = 'rgb(60,60,60)'; ex.fillRect(0, 0, S, S);
    const at = [(i % 5) * S, Math.floor(i / 5) * S]; out.drawImage(edge, ...at); out.drawImage(cell, ...at); });
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

const PATH_GLSL = `
uniform float T,H,R,dir,waves,tilt,turns; uniform int path;
const float TAU=6.2831853;
vec3 spin(float a,float r,float y){return vec3(sin(a)*r,y,cos(a)*r);}
vec3 lean(vec3 p,float a,float y){float c=cos(a),s=sin(a);p.y-=y;p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);p.y+=y;return p;}
// i: sıra 0..1, s: rastgele dörtlü
vec3 orbit(float i,vec4 s){
  float t=T*dir,a=TAU*(i+t*.055);
  if(path==0) return lean(spin(a,R*(1.+.12*s.x),H*(.5+.03*sin(T+s.y*TAU))),tilt,H*.5);
  if(path==1){float k=fract(i+T*.035);return spin(TAU*(i*turns*2.+t*.05),R*(1.05-.35*k),H*k*1.04);}
  if(path==2){float k=fract(i+T*.04),o=step(.5,s.x)*3.1416;return spin(TAU*k*turns+o+t*.3,R*.95,H*k*1.02);}
  if(path==3){float g=floor(s.x*3.);return lean(spin(a*1.4+g,R*1.08,H*.52),1.05*(g-1.),H*.52);}
  if(path==4){float k=fract(s.x+T*.02);return spin(a+k*5.,R*(.45+1.*k),H*(.05+.12*s.y*(1.-k)));}
  if(path==5){float m=step(.55,s.x);vec3 h=lean(spin(a*1.5,R*.72,H*1.03),tilt*.6,H*1.03);vec3 q=spin(a,R*(.9+.3*s.y),H*fract(s.z+T*.05));return mix(h,q,m);}
  if(path==6){float q=a*1.2;return vec3(sin(q)*R*1.35,H*(.5+.13*sin(2.*q)),cos(q)*R);}
  if(path==7){float k=fract(s.x+T*.11);return spin(TAU*s.y+t*.2,R*(.35+.95*k),H*(1.55*k*(1.18-k)*1.5+.03));}
  if(path==8) return spin(a,R*1.08,H*(.5+.2*sin(a*floor(waves)+T*.8)));
  if(path==9){float q=t*(.35+.3*s.w)+s.x*TAU,e=(s.y-.5)*2.4;return spin(q,R*(.95+.3*s.z)*(.55+.45*cos(e)),H*(.52+.45*sin(e+.25*sin(T*.7+s.z*TAU))));}
  if(path==10){float o=step(.5,s.x);return spin(a*(o*2.-1.),R*(1.+.1*s.y),H*mix(.22,.82,o)+H*.02*sin(T*1.5+s.z*TAU));}
  float k=1.-fract(s.x+T*.05);return spin(TAU*s.y+t*.25+sin(T+s.z*TAU)*.35,R*(.75+.55*s.z),H*k*1.08);
}`;
const NOISE = `
float h1(float n){return fract(sin(n*127.1)*4375.85453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.85453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.62+vn(p*2.13+7.)*.26+vn(p*4.3+3.)*.12;}
`;
/* Uçuşan motifler. Boşalma anında dışa savrulur, yapraklar havada takla atar. */
const pv = `${PATH_GLSL}
attribute vec4 seed; attribute float idx; uniform float px,size,age,per; uniform vec3 c0,c1,c2; varying vec3 tint; varying float cell,rot,fade,flip; uniform float A,B;
void main(){
  float out1=exp(-age*1.9)*smoothstep(0.,.14,age), in1=max(smoothstep(per-.8,per,age),exp(-age*9.));
  vec3 p=orbit(idx,seed); p.xz*=(1.+.6*out1*(.5+seed.x))*(1.-.32*in1); p.y+=H*.07*out1*seed.y; vec4 m=modelViewMatrix*vec4(p,1.);
  float tw=.74+.26*sin(T*(1.3+seed.w)+seed.y*TAU), big=step(.7,seed.z), glint=step(.84,fract(seed.w*13.));
  cell=glint>.5?14.:mix(B,A,step(.36,fract(seed.w*7.)));
  tint=glint>.5?c2:seed.z<.5?c0:c1; rot=(seed.x-.5)*1.3+sin(T*.9+seed.y*TAU)*.6; bool leaf=cell==2.||cell==7.||cell==10.||cell==3.||cell==19.;
  flip=leaf?.35+.65*abs(cos(T*(cell==3.?5.:1.5)+seed.x*TAU)):1.; if(cell==3.) rot*=.4; if(glint>.5) rot=0.;
  float y=p.y/H; fade=smoothstep(-.02,.07,y)*(1.-smoothstep(.98,1.14,y)*.8);
  vec4 yuz=modelViewMatrix*vec4(0.,H*.91,0.,1.); if(m.z>yuz.z) fade*=smoothstep(.085,.14,length(m.xy-yuz.xy)/H);
  float g=glint>.5?pow(abs(sin(T*1.7+seed.y*TAU)),3.)*1.2:tw;
  gl_PointSize=size*H*(.044+.05*big+.022*seed.y)*g*(1.+.45*out1)*px*projectionMatrix[1][1]/-m.z;
  gl_Position=projectionMatrix*m;
}`;
const pf = `uniform sampler2D map; varying vec3 tint; varying float cell,rot,fade,flip;
void main(){
  vec2 q=gl_PointCoord-.5; float c=cos(rot),s=sin(rot); q=vec2(c*q.x-s*q.y,s*q.x+c*q.y); q.x/=flip; float halo=exp(-dot(q,q)*19.)*.34;
  vec4 a=vec4(0.); if(max(abs(q.x),abs(q.y))<.49) a=texture2D(map,(vec2(mod(cell,5.),floor(cell/5.))+q+.5)/vec2(5.,4.));
  vec3 col=mix(tint*(q.y+q.x*.4<.05?1.06:.84),vec3(1.),smoothstep(.8,.98,a.r)*.92); col=mix(tint*vec3(.42,.32,.52),col,smoothstep(.3,.7,a.r)); float k=max(a.a,halo*(1.-a.a)); if(k*fade<.01) discard;
  gl_FragColor=vec4(mix(tint,min(col,1.),a.a),k*fade);
}`;
/* Şeritler: which 0-2 gövdeyi sarar, 4 ayak halkası, 5-6 kesik. Genişlik silindir yüzeyindedir, ucu açılır. */
const rv = `${PATH_GLSL}${NOISE}
attribute vec2 strip; attribute float which; uniform int way; uniform float age,per,wide; uniform int el,el2; varying vec2 q; varying float w,ln,pal; varying vec3 vp; varying vec3 yz; flat varying int ek;
vec3 cur(float u){
  float s=T*1.25+w*2.0944;
  if(w>4.5){ float k=w-5.; return lean(spin(dir*(k*2.6+.4+u*4.6),R*(1.25+.5*min(age,1.)+.1*k),H*(.5+.1*k)),mix(.55,-.6,k)+tilt*.4,H*.5); }
  if(w>3.5) return spin(3.14159+u*TAU*dir,R*(1.06+.5*exp(-age*2.)*smoothstep(0.,.15,age)),H*.05);
  if(way==0) return spin(dir*(s-u*6.),R*(1.2+.12*w),H*(.45+.31*sin(T*.55+w*2.1-u*2.3)));
  if(way==1) return lean(spin(dir*(s-u*5.2),R*1.32,H*.47),tilt+.5*(w-.6),H*.47);
  if(way==2) return lean(spin(dir*(s*(mod(w,2.)<.5?1.:-1.)-u*5.*(mod(w,2.)<.5?1.:-1.)),R*(1.2+.1*w),H*.46),mod(w,2.)<.5?.62:-.62,H*.46);
  if(way==3){ float a=s-u*5.8; return spin(dir*a,R*1.24,H*(.46+.17*sin(a*floor(waves*.5+1.)+w*1.6))); }
  if(way==4){ float k=clamp(u,0.,1.); return spin(dir*(T*1.7+w*2.0944-u*9.),R*(.72+.72*k),H*(.05+.68*(1.-k)*(1.-k)+.05*w)); }
  return lean(spin(dir*(s-u*5.4),R*(1.36-.16*w),H*(.24+.25*w+.025*sin(T+w))),tilt*.7,H*.4);
}
void main(){
  w=which; ek=(w>.5&&w<1.5)?el2:el; float u=strip.x; vec3 p=cur(u), t=cur(u+.004)-p, o=normalize(vec3(p.x,0.,p.z)+1e-5), n=normalize(cross(o,t)+vec3(0.,1e-5,0.)); n*=n.y<0.?-1.:1.; n=normalize(n+o*.4);
  float tp=w>4.5?pow(sin(3.14159*clamp(u,0.,1.)),.7):w>3.5?smoothstep(0.,.07,u)*smoothstep(1.,.93,u):smoothstep(0.,.16,u)*pow(max(0.,1.-u),.55);
  float hw=H*wide*(w>4.5?.05:w>3.5?.052*(1.+.5*exp(-age*2.)*smoothstep(0.,.12,age)):.06*(1.-.13*w));
  if(ek==3&&w<4.5){ float x=u*24.,f=fract(x),k=floor(T*11.)+w*7.; p+=n*H*.034*(mix(h2(vec2(floor(x),k)),h2(vec2(floor(x)+1.,k)),f)-.5)*2.; }
  p+=n*hw*tp*(w>3.5&&w<4.5?strip.y+.75:strip.y);
  vec4 m=modelViewMatrix*vec4(p,1.); vp=m.xyz/H; yz=(modelViewMatrix*vec4(0.,H*.905,0.,1.)).xyz/H; q=vec2(u,strip.y); ln=w>3.5?34.:30.; pal=w; gl_Position=projectionMatrix*m;
}`;
/* Çizim dili: düz renk katmanları, koyu mürekkep kenar, beyaz ışık. Desen saniyede 12 kez yenilenir, elle çizilmiş kareler gibi. */
const rf = `${NOISE} uniform float T,age,per; uniform vec3 c0,c1,c2,c3; varying vec2 q; varying float w,ln,pal; varying vec3 vp; varying vec3 yz; flat varying int ek;
float tn(float e,float x){float k=fwidth(x)*.8+.004;return smoothstep(e-k,e+k,x);}
void main(){
  float u=q.x,v=q.y,t=floor(T*12.)/12.,U=u*ln,x=U-t*5.,d=0.,al=1.; vec3 A=c0,B=c1,L=c2,K=c3,c=A; if(pal>.5&&pal<1.5){A=c1;B=c0;}
  float ring=step(3.5,w)*step(w,4.5);
  if(w>4.5){ // kesik
    float s=(age-(w-5.)*.16)/.62; if(s<0.||s>1.) discard; float f=s*1.7, k=smoothstep(f,f-.3,u)*smoothstep(f-1.,f-.3,u), z=(.95*k)*(1.-s*.5)-abs(v); if(z<=0.) discard;
    c=mix(A,B,tn(.2,z)); c=mix(c,vec3(1.),tn(.46,z)); gl_FragColor=vec4(c,smoothstep(0.,.08,z)*(1.-s*s*.6)); 
  } else {
  if(ek==0){ // su: köpük tepeli, akış çizgili dalga
    float sc=fract(x*.34)-.5, top=.5+.2*sin(x*.72)+.2*sqrt(max(0.,1.-sc*sc*4.)), bot=.72+.2*sin(x*.6+1.3); d=min(top-v,v+bot);
    float r=v*1.7+.55*sin(x*.38+w)+.25*sin(x*.9), f=fract(r); c=mix(A,B,tn(.5,f)); c=mix(c,L,tn(.42,f)*(1.-tn(.52,f))); c=mix(c,A*.82,tn(.92,f)); float fo=top-v+.12*sin(x*2.1); c=mix(c,vec3(1.),1.-tn(.34,fo)); 
  } else if(ek==1){ // alev: geriye savrulan diller
    float sx=x*.52+v*.95, tg=1.-abs(fract(sx)-.5)*2., id=floor(sx), top=-.45+1.35*tg*(.5+.5*h1(id+w*9.))+.35*vn(vec2(sx*2.3,t*2.)); d=min(top-v,v+.92);
    float k=(top-v)/(top+.95)+.22*(vn(vec2(x*.8,v*2.+t*3.))-.5); c=mix(A,B,tn(.3,k)); c=mix(c,L,tn(.6,k)); c=mix(c,vec3(1.),tn(.84,k));
  } else if(ek==2){ // rüzgâr: ince, uzun esinti çizgileri ve kıvrımlar
    d=-1.; c=vec3(1.); for(int i=0;i<5;i++){ float fi=float(i), vi=-.76+.38*fi+.16*sin(x*.17+fi*2.1), sg=smoothstep(.22,.5,vn(vec2(x*.11+fi*13.,fi*3.+w))), z=(.1+.13*h1(fi+w))*sg-abs(v-vi); if(z>d){ d=z; c=mod(fi,2.)<.5?A:B; c=mix(c,vec3(1.),tn(.1,z)*.9);} }
    d*=1.6;
  } else if(ek==3){ // şimşek
    float on=h2(vec2(floor(T*11.),w))>.22?1.:.3, fx=fract(x*.21), id=floor(x*.21), z=.2-abs(v), br=.13*(1.-fx)-abs(v-(h1(id)>.5?1.:-1.)*fx*1.15); if(h1(id+3.)<.35) br=-1.; z=max(z,br); d=z*2.6; c=mix(A,B,tn(.03,z)); c=mix(c,vec3(1.),tn(.075,z)); al=on; float gl=exp(-abs(v)*3.2)*.42*on; if(z<0.){ gl_FragColor=vec4(B,gl*smoothstep(1.,.7,abs(v))*smoothstep(0.,.05,u)*smoothstep(1.,.8,u)); if(gl<.01) discard; return; }
  } else if(ek==4||ek==9){ // buz ve kristal: yan yana dizilen yontulmuş taşlar
    float sx=U*(ek==4?.42:.3), id=floor(sx), f=fract(sx)-.5, sk=(h1(id+5.)-.5)*.5, hi=.35+.62*h1(id+w*3.), lo=ek==4?.25+.4*h1(id+9.):hi*.85; float e=1.-abs(f)*2.; d=min(hi*min(1.,e*1.7)-(v-sk*f),lo*min(1.,e*1.5)+(v-sk*f)); d=min(d,e*.8);
    float fa=f+v*.14*sk; c=fa<-.12?B:fa<.16?mix(L,B,.25):A; c=mix(c,A*.86,step(v,-.12)*.55); float gs=fract(U*.05-T*.35); c=mix(c,vec3(1.),smoothstep(.06,.0,abs(gs-.5+v*.05))*.9);
  } else if(ek==5){ // ay: hilal ağzı parlak, altı mürekkep fırçası gibi dağılan kılıç izi
    float br=fb(vec2(x*.09,v*5.+w*4.)); d=min(.9-v,br*1.5-.38+v*.62+.35); float k=v*.5+.5; c=mix(K,A,tn(.3,k+.2*br)); c=mix(c,B,tn(.62,k+.12*br)); c=mix(c,vec3(1.),tn(.88,k)); float sm=length(vec2(fract(x*.12)-.5,(v+.1)*.12*2.4)), sn=length(vec2(fract(x*.12)-.44,(v-.02)*.12*2.4)); if(sm<.085&&sn>.08) c=vec3(1.);
  } else if(ek==6){ // ışık: altın kenarlı ipek
    float y=v+.12*sin(x*.3), f=sin(x*.26+v*1.5+w); d=.86-abs(y); c=mix(B,L,tn(.0,f)); c=mix(c,vec3(1.),tn(.72,f)); c=mix(c,A,tn(.6,abs(y))*(1.-tn(.74,abs(y)))); float g=fract(x*.16), dm=.09-abs(g-.5)*.9-abs(y)*.16; c=mix(c,A,tn(0.,dm)); al=.93;
  } else if(ek==7){ // kozmos: gece kumaşı, bulutsu ve yıldız tozu
    float n=fb(vec2(x*.2,v*1.1+w*5.)); d=.72+.4*(n-.5)-abs(v); c=mix(K*.9,A,tn(.46,n)); c=mix(c,B,tn(.6,n)); c=mix(c,L,tn(.72,n)); vec2 g=vec2(x*.62,v*2.4),i=floor(g),f=fract(g)-.5; float hs=h2(i), st=(.17+.12*sin(T*4.+hs*40.))*step(.66,hs)-(abs(f.x)+abs(f.y)-min(abs(f.x),abs(f.y))*-1.5)*.6; c=mix(c,vec3(1.),tn(0.,st));
  } else if(ek==8){ // müzik: ayakta piyano tuşları, gövdede notalı porte
    if(ring>.5){ float y=v+.1*sin(U*.5-T*2.), kx=U*.9, id=floor(kx), f=abs(fract(kx)-.5), pr=step(.62,vn(vec2(id*3.7,floor(T*5.)*1.3))); d=.86-abs(y); c=pr>.5?mix(B,vec3(1.),.25):vec3(1.); c=mix(c,A,tn(.44,f)); float bi=mod(id,7.); float bk=min(.3-abs(fract(kx+.5)-.5),(y+.08)); if(bi!=2.&&bi!=6.&&fract(kx)>.0) { float nx=fract(kx+.5)-.5; float jd=floor(kx+.5); float jm=mod(jd,7.); if(jm!=0.&&jm!=3.) c=mix(c,K,tn(0.,min(.27-abs(nx),y+.1))); } c=mix(c,A,1.-tn(.14,.86-abs(y))); }
    else { float y=v+.16*sin(U*.26-T*2.2), l=abs(fract(y*2.6+.5)-.5)/2.6; d=.94-abs(y); float ls=(1.-tn(.03,l))*step(abs(y),.86); vec2 g=vec2(x*.24,y); float id=floor(g.x), f=(fract(g.x)-.5)/.24, ny=(floor(h1(id+w*5.)*4.)-2.)*.385+.19; float hd=.2-length(vec2(f*.62-(y-ny)*.25,(y-ny))), st=min(.045-abs(f-.27),min(y-ny,.72-(y-ny))), fg=min(.07-abs(y-ny-.62+(f-.27)*.5),min(f-.27,.95-f)); float nt=max(hd,max(st,fg)); c=mix(L,B,tn(.55,abs(y))*.7); c=mix(c,A,ls*.75); c=mix(c,K,tn(0.,nt)); }
  } else if(ek==10){ // kelebek: dantel kanat tozu
    float sc=abs(sin(x*.5)), y=v; d=.62+.26*sc-abs(y); float hole=length(vec2((fract(x*.159+.25)-.5)*3.1,(abs(y)-.5)*1.5))-.16; float inr=.34+.1*cos(x)-abs(y); c=mix(A,B,tn(0.,inr)); c=mix(c,L,tn(.18,inr)); c=mix(c,vec3(1.),1.-tn(.05,abs(hole))); d=min(d,hole+.1); al=.95;
  } else { // orman: iki sarmaşık, yaprak ve çiçek
    float s1=.42*sin(x*.4), z=.12-min(abs(v-s1),abs(v+s1)); c=mix(K,A,.75); float sx=x*.27, id=floor(sx), f=(fract(sx)-.5)/.27, sg=mod(id,2.)*2.-1.; vec2 lf=vec2(f*.8+(v*sg)*.5,(v*sg-.52)); float le=.34-length(vec2(lf.x*.42,lf.y*1.05))-abs(lf.x)*.05; if(le>0.){ c=lf.y>lf.x*.2?B:A; c=mix(c,L,1.-tn(.03,abs(lf.y-lf.x*.2))); }
    vec2 fl=vec2(f,(v*sg+.45)); float fa=atan(fl.y,fl.x), fr=.27+.09*cos(fa*5.)-length(fl)*.9; if(h1(id)<.5)fr=-1.; if(fr>0.&&fr>le){ c=mix(L,vec3(1.),tn(.1,fr)); c=mix(c,A,tn(.24,fr)); } d=max(z,max(le,fr));
  }
  // kuyruk kopup dağılır
  if(ring<.5) d-=smoothstep(.45,1.,u)*vn(vec2(x*.5,v*2.+3.))*1.1;
  if(d<=0.) discard; float ink=ek==2||ek==3?0.:1.-tn(ring>.5?.1:.12,d); c=mix(c,ek==7?L:K,ink*.92); al*=smoothstep(0.,fwidth(d)*1.4+.01,d);
  if(ring>.5) al*=vp.z>yz.z+.02?.72:.95;
  if(vp.z>yz.z) al*=smoothstep(.075,.13,length(vp.xy-yz.xy)); if(al<.01) discard; gl_FragColor=vec4(c,al); }
}`;
/* Arkadaki amblem: elementin büyük simgesi. Kameraya döner, idolün arkasında kalır. */
const bv = `uniform float H,big; varying vec2 q; void main(){ vec4 m=modelViewMatrix*vec4(0.,H*.6,0.,1.); m.z-=H*.34; m.xy+=position.xy*H*big; q=position.xy; gl_Position=projectionMatrix*m; }`;
const bf = `${NOISE} uniform float T,dir,fold,age,rich,bloom,per; uniform int el2; uniform vec3 c0,c1,c2,c3; varying vec2 q;
const float TAU=6.2831853;
float tn(float e,float x){float k=fwidth(x)*.8+.003;return smoothstep(e-k,e+k,x);}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float petal(vec2 p,float n,float r0,float w){float a=atan(p.x,p.y),k=TAU/n;a=mod(a+k*.5,k)-k*.5;vec2 z=vec2(sin(a),cos(a))*length(p);return w-length(vec2(z.x*1.0,(z.y-r0)*.52));}
void main(){
  float t=floor(T*12.)/12., puls=exp(-age*2.4)*smoothstep(0.,.1,age), r=length(q)*(1.-.09*puls), a=atan(q.x,q.y), d=-1., k=0.; vec2 p=q*(1.-.09*puls); vec3 c=c0;
  if(el2==0){ // seigaiha dalgaları
    d=.74-r; vec2 g=p*vec2(4.6,9.2); float best=9.; for(int i=0;i<3;i++){ float row=floor(g.y)+float(i)-1.; vec2 z=vec2(fract(g.x+mod(row,2.)*.5+T*.05*dir)-.5,(g.y-row)*.5-.5+.5); float l=length(vec2(z.x,(g.y-row)*.5)); if(l<.56&&g.y>=row) best=l; } k=best; c=mix(c1,c0,tn(.5,fract(k*5.4))); c=mix(c,c2,tn(.5,k)); d=min(d,d); float rim=.8+.02*sin(a*24.+T)-r; if(d<0.&&rim>0.){d=rim;c=c2;}
  } else if(el2==1){ float n=11.+floor(fold*.5), s=a*n/TAU-T*.35+r*1.3, tg=1.-abs(fract(s)-.5)*2., o=.52+.4*tg*(.55+.45*h1(mod(floor(s),n)))+.06*vn(vec2(s*3.,t*3.)); d=min(o-r,r-.36); k=(o-r)/(o-.36); c=mix(c0,c1,tn(.34,k)); c=mix(c,c2,tn(.68,k));
  } else if(el2==2){ p=ro(T*.16*dir)*p; float f1=petal(p,5.,.5,.235), f2=petal(ro(.628)*p,5.,.42,.2); d=max(f1,f2); c=f1>0.?mix(c1,c2,tn(.13,f1)):c0; float ct=.17-r; if(ct>0.){ c=mix(c0,c2,tn(.06,ct)); } float ln1=1.-tn(.008,abs(sin(atan(p.x,p.y)*2.5)*r)); if(f1>0.&&r<.5) c=mix(c,c0,ln1*.7);
  } else if(el2==3){ // merkezden fışkıran köşeli yıldırımlar
    for(int j=0;j<2;j++){ float fj=float(j), n=7.-2.*fj, b=a+T*(.1-.22*fj)*dir+fj*.4, k0=TAU/n, i=floor(b/k0+.5), an=b-i*k0, id=h1(mod(i,n)+fj*9.+1.), len=.72+.24*id-.12*fj; vec2 z=vec2(sin(an),cos(an))*r; float zz=(abs(fract(z.y*3.1+id)-.5)*2.-.5)*.15*(1.-.4*z.y), wd=(.115-.03*fj)*pow(max(0.,1.-z.y/len),.6)*smoothstep(.12,.34,z.y); float z1=(wd-abs(z.x-zz))*.8; float fl=step(.18,h2(vec2(mod(i,n)+fj*8.,floor(T*7.)))); if(z1>0.&&z1*2.>d){ d=z1*2.; c=mix(c0,c1,tn(.02,z1)); c=mix(c,vec3(1.),tn(.04,z1)*fl); } }
    float rg=.012-abs(r-.62-.02*sin(a*31.)*step(.4,h2(vec2(floor(a*3.),floor(T*8.))))); if(rg>0.&&d<0.){ d=.03; c=c1; }
  } else if(el2==4){ p=ro(T*.1*dir)*p; float b=atan(p.x,p.y),kk=TAU/6.; b=abs(mod(b+kk*.5,kk)-kk*.5); vec2 z=vec2(sin(b),cos(b))*r; float arm=min(.034-z.x,.86-z.y); for(int i=0;i<4;i++){ float y0=.28+.15*float(i),l=.22-.035*float(i); vec2 e=ro(-1.05)*(z-vec2(0.,y0)); arm=max(arm,min(.024-abs(e.x),min(e.y,l-e.y))); } float hx=.17-max(z.y*.9+z.x*.3,z.x); d=max(arm,hx); c=mix(c1,c2,tn(.012,d)); if(hx>0.) c=mix(c0,c2,tn(.06,hx)); d*=1.7;
  } else if(el2==5){ float ds=.66-r; d=ds; float cr=length(p-vec2(-.2*dir,.14))-.56; c=mix(c2,c1,tn(0.,cr)); c=mix(c,c0,tn(.16,cr)*.8); float cra=max(.1-length(p-vec2(.2,-.22)),max(.06-length(p-vec2(-.18,.3)),.045-length(p-vec2(.34,.12)))); c=mix(c,c1,tn(0.,cra)*.6);
    for(int i=0;i<3;i++){ float fi=float(i),y=p.y+.42-.32*fi, xx=p.x+sin(T*.16+fi*2.)*.24-(fi-1.)*.45, bu=.075+.045*abs(sin(xx*9.+fi))-abs(y*1.15+.02*sin(xx*6.)); bu=min(bu,(.42-abs(xx))*.35); if(bu>0.){ d=max(bu,.0)+.02; c=mix(c1,vec3(1.),tn(.03,bu)); } }
  } else if(el2==6){ // ışık kanatları
    float fl=.06*sin(T*1.5); vec2 z=vec2(abs(p.x)-.07,p.y-.1); z=ro(fl+.0)*z; float an=atan(z.y,z.x), rr=length(z); d=-1.; for(int i=0;i<3;i++){ float fi=float(i), tt=(an+.95-.1*fi)/(2.15-.3*fi), f=abs(fract(tt*(9.-2.*fi))-.5)*2., e=mix(.42,1.02,pow(clamp(tt,0.,1.),.8))*(1.-.27*fi)-.1*f*f; float z1=min(e-rr,min(tt,1.-tt)*rr*1.6); if(z1>0.){ d=z1; c=mix(fi<.5?c0:c1,c2,tn(.3+.2*fi,fract(rr*2.+fi*.3))); c=mix(c,vec3(1.),fi*.4); c=mix(c,c0,tn(.93,f)*.8); } }
    float hl=.03-abs(length(vec2(p.x,(p.y-.62)*2.6))-.22); if(hl>0.){ d=hl*3.; c=mix(c0,vec3(1.),tn(.012,hl)); }
  } else if(el2==7){ p=ro(T*.12*dir)*p; vec2 z=p*vec2(1.,1.45); float rr=length(z), an=atan(z.x,z.y), s=sin(an*2.+dir*log(rr+.05)*4.6), n=fb(p*6.+3.); d=min(.86-rr,s*.5+.28+n*.5-rr*.55); k=s*.5+.5+n*.4-rr*.5; c=mix(c3,c0,tn(.36,k)); c=mix(c,c1,tn(.62,k)); c=mix(c,c2,tn(.84,k)); float core=.17-rr; if(core>0.){ d=1.; c=mix(c2,vec3(1.),tn(.06,core)); } vec2 g=p*11.,i=floor(g),f=fract(g)-.5; float hs=h2(i), st=.2*step(.8,hs)*(.6+.4*sin(T*4.+hs*50.))-(abs(f.x)+abs(f.y)); if(st>0.&&r<.92){ d=1.; c=vec3(1.);} 
  } else if(el2==8){ float n=40., i=floor((a/TAU+.5)*n), f=abs(fract((a/TAU+.5)*n)-.5), hb=.05+.3*pow(vn(vec2(mod(i,n)*2.7,T*3.)),1.5)*(1.+puls); float br=min((.32-f)*TAU/n*r,min(r-.55,.55+hb-r)); d=br*4.; c=mix(c0,c1,tn(.66,r)); for(int j=0;j<3;j++){ float rj=fract(T*.18+float(j)/3.)*.52; float z=.016*(1.-rj)-abs(r-rj); if(z>0.){ d=z*8.; c=c1; } }
  } else if(el2==9){ float n=9.+floor(bloom*4.), b=a+T*.07*dir, i=floor(b*n/TAU), f=fract(b*n/TAU)-.5, e=.5+.5*h1(mod(i,n)*3.+2.); float W=TAU/n*.44*e; float wd=W*min(clamp((e-r)/(.42*e),0.,1.),r/(.58*e))-abs(f)*TAU/n*r; d=min(wd*.7,(r-.1)*.5); c=f<-.08?c1:f<.14?c2:c0; c=mix(c,c0*.9,step(r,.36)*.4); c=mix(c,vec3(1.),smoothstep(.05,.0,abs(fract(T*.24)*1.6-r))*.9);
  } else if(el2==10){ // büyük kelebek kanatları
    float fl=.8+.2*abs(sin(T*1.3)); vec2 z=vec2(abs(p.x)/fl,p.y-.05); vec2 u1=ro(.72)*(z-vec2(.42,.3)), l1=ro(-.6)*(z-vec2(.3,-.34)); float a1=1.-length(u1/vec2(.27,.5)), a2=1.-length(l1/vec2(.2,.36))+.05*cos(atan(l1.x,l1.y)*6.); float up=max(a1,a2); d=up*.3; k=up; float vein=abs(sin(atan(z.y+.04,z.x)*9.)); c=mix(c3,c0,tn(.13,k)); c=mix(c,c1,tn(.4,k)); c=mix(c,c2,tn(.68,k)); if(k>.13) c=mix(c,c3,(1.-tn(.09,vein))*.55); float ds=length(vec2(fract(atan(u1.x,u1.y)*3.2)-.5,(a1-.075)*6.)); if(a1>0.&&a1<.13&&ds<.24) c=vec3(1.);
  } else { // yaprak çelengi
    float n=16., b=a+T*.09*dir; d=-1.; for(int j=0;j<2;j++){ float bj=b+float(j)*.196, i=floor(bj*n/TAU+.5); vec2 z=vec2(sin(bj-i*TAU/n),cos(bj-i*TAU/n)-(.68-.08*float(j))/max(r,.01))*r; z=ro(j==0?.75:-.75)*z; float l=.07-length(vec2(z.x,max(0.,abs(z.y)-.06)*.55))-abs(z.y)*.16; if(l>0.){ d=l*2.; c=z.x>0.?(j==0?c0:c1):(j==0?c1:c2); c=mix(c,c2,1.-tn(.006,abs(z.x))); } } float n2=4., bi=floor(b*n2/TAU+.5); vec2 z=vec2(sin(b-bi*TAU/n2),cos(b-bi*TAU/n2)-.66/max(r,.01))*r; float fl=petal(z,5.,.055,.05); if(fl>0.||length(z)<.03){ d=.2; c=length(z)<.03?c0:mix(c1,vec3(1.),tn(.012,fl)); }
  }
  float glow=(1.-smoothstep(.1,1.,r)); glow*=glow*(.34+.3*puls); float ray=tn(.72,sin(a*(fold*2.)+T*.3*dir))*(1.-smoothstep(.45,1.,r))*(.1+.35*puls); glow+=ray; float al=0.;
  if(d>0.){ float ink=1.-tn(.017,d); c=mix(c,c3,ink*.8); al=smoothstep(0.,fwidth(d)*1.5+.002,d)*(.5+.12*rich); }
  vec3 gc=mix(c0,c1,.4); float o=al+glow*(1.-al); if(o<.01) discard; gl_FragColor=vec4(mix(gc,c,al/max(o,.001)),o*smoothstep(1.,.93,r));
}`;
/* Yerdeki mühür: iç içe halkalar, yıldız çokgen, gezen rünler ve boşalmada yayılan şok halkası. */
const sv = `varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const sf = `uniform float T,fold,bloom,dir,rich,age,per; uniform vec3 c0,c1,c2,c3; varying vec2 q; const float TAU=6.2831853;
float ln(float d,float w){float k=fwidth(d)+.002;return 1.-smoothstep(w,w+k,abs(d));}
float star(vec2 p,float n,float m,float r0){float a=atan(p.x,p.y),k=TAU/n,b=1e9; for(int i=0;i<2;i++){ float s=i==0?1.:-1.; float o=mod(a*s,k); b=min(b,abs(length(p)*cos(o-3.14159*m/n)-r0*cos(3.14159*m/n))); if(m>1.5) b=min(b,abs(length(p)*cos(o+k-3.14159*m/n)-r0*cos(3.14159*m/n))); } return b;}
void main(){
  vec2 z=q*1.5; float r=length(z), puls=exp(-age*2.)*smoothstep(0.,.1,age), ch=smoothstep(per-.9,per,age); if(r>1.5) discard;
  float a=atan(z.x,z.y)+T*.22*dir, b=atan(z.x,z.y)-T*.14*dir, n=floor(fold), k=0.; mat2 m=mat2(cos(T*.22*dir),sin(T*.22*dir),-sin(T*.22*dir),cos(T*.22*dir));
  if(r<1.02){ k+=ln(r-.96,.016)+ln(r-.8,.008)+ln(r-.42,.012); if(r<.81) k+=ln(star(m*z,n,2.,.8),.008); if(rich>1.5&&r<.44) k+=ln(star(z*mat2(cos(T*.3),-sin(T*.3),sin(T*.3),cos(T*.3)),floor(n*.5+2.),1.,.41),.007);
    float cs=n*3., i=floor(b*cs/TAU), f=fract(b*cs/TAU)-.5, y=(r-.88)/.055; float gl=step(abs(y),.8)*step(abs(f),.3); vec2 g=vec2(f/.3,y/.8), gi=floor(g*1.5+1.5); k+=gl*step(.45,fract(sin(dot(vec2(mod(i,cs),gi.x*3.+gi.y),vec2(12.9,78.2)))*437.5)); 
    float e=mod(a+TAU/n*.5,TAU/n)-TAU/n*.5; k+=1.-smoothstep(.05,.058,length(vec2(e*.8,r-.8))); }
  k=min(k,1.); vec3 c=mix(c0,c1,smoothstep(.35,.95,r)); c=mix(c,vec3(1.),.35*puls+.3*ch);
  float sh=age*1.5, w1=ln(r-sh,.05*(1.-min(1.,age)))*step(age,1.), w2=ln(r-sh*.7,.02)*step(age,1.); float glow=(1.-smoothstep(.1,1.05,r))*(.3+.3*ch+.4*puls);
  float o=max(k*(.82+.18*sin(T*1.6)),glow); vec3 col=mix(c0,c,step(glow,k)); float s=max(w1,w2)*(1.-smoothstep(.9,1.45,r)); col=mix(col,vec3(1.),s*.8); o=max(o,s); if(o<.01) discard; gl_FragColor=vec4(col,o);
}`;

/** H: figür boyu. small: kasabadaki sade sürüm. */
export function aura(key, r, H, small = false) {
  const q = auraOf(key, r), g = new THREE.Group(), rnd = rng(Math.floor(q.seed * 1e6)), n = small ? 7 + r * 3 : q.count;
  atlas ??= drawAtlas();
  const col = q.colors.map((c) => { const k = new THREE.Color(c).getRGB({}, THREE.SRGBColorSpace); return new THREE.Vector3(k.r, k.g, k.b); });
  const V = { T: q.seed, H, R: H * q.radius * (small ? 1.5 : 1), dir: q.dir, waves: q.waves, tilt: q.tilt, turns: q.turns, path: q.path, way: q.way, el: q.el, el2: q.el2, px: 600, size: q.size * (small ? 2 : 1), wide: small ? 1.7 : 1, map: atlas, A: q.a, B: q.b, c0: col[0], c1: col[1], c2: col[2], c3: col[3], fold: q.fold, bloom: q.bloom, rich: r, age: 2, per: q.period, big: [0.4, 0.44, 0.48, 0.52][r] };
  const u = Object.fromEntries(Object.entries(V).map(([k, value]) => [k, { value }]));
  const mat = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, ...o });
  const own = (m, order) => { m.frustumCulled = false; m.userData.shader = true; m.renderOrder = order; g.add(m); return m; };
  const pg = new THREE.BufferGeometry(), sd = new Float32Array(n * 4).map(rnd);
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); pg.setAttribute('seed', new THREE.BufferAttribute(sd, 4)); pg.setAttribute('idx', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => i / n), 1));
  const pts = own(new THREE.Points(pg, mat(pv, pf)), 3); pts.onBeforeRender = (R) => { u.px.value = R.domElement.height / 2; };
  const S = small ? 30 : 96, st = [], wh = [], ix = []; let base = 0;
  for (const w of small ? [0] : [...Array(q.ribbons).keys(), 4, 5, 6]) { for (let i = 0; i <= S; i++) { for (const k of [-1, 1]) { st.push(i / S, k); wh.push(w); } if (i) { const e = base + i * 2, p = e - 2; ix.push(p, e, p + 1, p + 1, e, e + 1); } } base += (S + 1) * 2; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(wh.length * 3), 3)); rg.setAttribute('strip', new THREE.Float32BufferAttribute(st, 2)); rg.setAttribute('which', new THREE.Float32BufferAttribute(wh, 1)); rg.setIndex(ix);
  own(new THREE.Mesh(rg, mat(rv, rf, { side: THREE.DoubleSide, forceSinglePass: true })), 2);
  if (!small) own(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(bv, bf)), -2);
  if (!small || r === 3) { const m = own(new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat(sv, sf)), -1); m.scale.setScalar(H * (small ? 0.5 : 0.42)); m.position.y = H * 0.008; }
  g.name = 'aura'; g.tick = (t) => { u.T.value = q.seed + t * q.speed; u.age.value = (((t - 1) % q.period) + q.period) % q.period; };
  return g;
}
export const dropAura = (g) => g?.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); });
