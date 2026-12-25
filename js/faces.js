// Her idol için elle yazılmış yüz tarifi. Yazılmayan özellik nötr kalır, uydurulmaz.
// Göz   : big sml | rnd nar long | up dn (dış köşe) | mono hood dbl (kapak) | far near (aralık) | bags (göz altı dolgusu)
// Burun : hi (kemerli köprü) btn (küçük, kalkık) broad slim nlong
// Dudak : full thin heart (belirgin yay) wide small smile (kalkık köşe) pout
// Yüz   : v heart oval round sq lface | chin (belirgin) soft | cheeks bones | D (gamze)
// Kaş   : thick thin str arch
// Ben   : +nose +noseL +noseR +chin +lipL +lipR +eyeL +eyeR +cheekL +cheekR +brow (L: idolün solu)
import { IDOLS } from './data.js';

const TABLE = {
  bts: `rm:nar,long,dn,mono,broad,full,sq,D,str jin:oval,full,hi,broad,rnd,dbl,str suga:sml,nar,up,mono,btn,small,round,soft,cheeks
    jhope:nar,long,hi,slim,nlong,heart,thin,v,chin,lface,bones jimin:sml,long,mono,btn,full,pout,round,cheeks,soft
    v:big,long,hood,hi,oval,heart,wide,thick,+nose,+lipL,+eyeR jungkook:big,rnd,dbl,broad,small,sq,+chin,+noseR`,
  blackpink: `jisoo:rnd,dbl,heart,pout,slim,oval,soft,str jennie:up,long,mono,btn,full,round,cheeks,+eyeR
    rose:nar,long,dbl,slim,small,v,lface,near lisa:big,rnd,dbl,full,btn,v,far,arch`,
  twice: `nayeon:big,rnd,dbl,btn,smile,oval,cheeks jeongyeon:big,dbl,slim,hi,small,v,thick momo:rnd,dbl,full,hi,broad,sq
    sana:rnd,dn,dbl,hi,small,v,smile jihyo:big,rnd,dbl,round,full,cheeks,btn mina:long,hood,slim,hi,oval,small,+nose,+lipL,+eyeL
    dahyun:mono,long,small,round,soft,btn,str chaeyoung:rnd,dbl,round,full,btn,+lipL tzuyu:big,dbl,far,hi,oval,dn,small`,
  aespa: `karina:big,up,dbl,hi,slim,v,heart,+lipL giselle:big,dbl,full,broad,sq,wide winter:rnd,dn,small,v,slim,soft,btn ningning:up,big,dbl,heart,btn,round`,
  ive: `yujin:rnd,dbl,sq,full,D,wide,smile gaeul:mono,long,up,small,oval rei:rnd,dbl,round,cheeks,small,btn
    wonyoung:big,rnd,dbl,slim,v,full,small,lface liz:big,dbl,cheeks,round,heart,btn leeseo:rnd,round,soft,cheeks,small`,
  newjeans: `minji:big,dbl,hi,str,thick,oval,heart hanni:big,rnd,dbl,round,smile,wide,cheeks danielle:big,dbl,hi,wide,full,v,smile
    haerin:up,big,near,dbl,v,small,heart hyein:lface,rnd,dbl,full,slim,oval`,
  lesserafim: `sakura:rnd,dbl,small,v,btn,soft chaewon:rnd,mono,btn,small,v,pout yunjin:big,long,dbl,full,wide,v,hi,arch
    kazuha:nar,long,hood,hi,slim,oval,small eunchae:rnd,dbl,round,cheeks,wide,smile`,
  itzy: `yeji:up,nar,long,mono,slim,v,small lia:rnd,dn,dbl,soft,small,oval,smile ryujin:rnd,mono,sq,full,btn,str
    chaeryeong:nar,hood,slim,lface,v,small,+eyeR yuna:big,rnd,dbl,slim,v,small,smile`,
  nmixx: `lily:big,dbl,hi,wide,oval,full haewon:rnd,dbl,oval,small,smile,btn sullyoon:big,dbl,hi,slim,v,small bae:long,up,hood,full,heart,v
    jiwoo:rnd,dbl,round,small,cheeks kyujin:mono,rnd,oval,small,soft`,
  idle: `miyeon:big,dbl,hi,slim,v,small minnie:big,long,dbl,full,hi,oval soyeon:up,sml,mono,v,small,btn yuqi:big,rnd,dbl,wide,round,smile,cheeks shuhua:big,dbl,hi,small,oval,thick`,
  redvelvet: `irene:big,long,dbl,hi,slim,small,v seulgi:mono,long,up,bones,oval,smile wendy:rnd,dbl,round,cheeks,small joy:rnd,dbl,full,oval,cheeks,wide yeri:rnd,hood,round,full,btn,soft`,
  snsd: `taeyeon:rnd,mono,btn,small,round,soft,+chin sunny:rnd,dn,round,cheeks,small,btn tiffany:rnd,dn,dbl,smile,oval,wide hyoyeon:long,up,full,sq,bones
    yuri:long,dbl,bones,oval,hi,full sooyoung:big,dbl,lface,wide,v yoona:big,dn,dbl,v,wide,smile,slim seohyun:rnd,dbl,oval,small,cheeks`,
  mamamoo: `solar:rnd,mono,small,v,smile,btn moonbyul:up,long,mono,slim,v,thin wheein:rnd,mono,round,D,small,btn hwasa:up,long,mono,full,wide,round,bones`,
  '2ne1': `cl:up,long,mono,full,round,bones bom:big,rnd,dbl,v,small dara:big,rnd,dbl,slim,v,small minzy:mono,long,round,full,cheeks`,
  bigbang: `gdragon:nar,up,mono,slim,v,small,bones taeyang:sml,nar,mono,broad,full,sq,smile daesung:sml,nar,mono,broad,round,wide,smile`,
  exo: `xiumin:up,big,mono,round,cheeks,small suho:rnd,dbl,oval,hi,small lay:rnd,dn,dbl,D,full,heart baekhyun:dn,rnd,mono,small,v,+lipR chen:up,mono,bones,smile,sq
    chanyeol:big,rnd,dbl,wide,smile,lface do:big,rnd,dbl,heart,full,round,thick kai:long,hood,full,broad,sq,bones sehun:nar,long,mono,hi,slim,v,chin,small`,
  shinee: `onew:nar,mono,round,cheeks,smile,full key:up,nar,mono,bones,slim,v,arch,small minho:big,rnd,dbl,thick,hi,sq,full taemin:long,dbl,full,v,slim,pout jonghyun:big,rnd,dn,dbl,hi,sq,full,smile`,
  suju: `leeteuk:long,D,oval,smile,thin heechul:big,dbl,hi,v,small,slim yesung:up,mono,round,full shindong:round,cheeks,sml,wide eunhyuk:nar,mono,v,wide,smile
    donghae:big,dn,dbl,full,oval siwon:big,dbl,thick,sq,hi,D,wide ryeowook:up,mono,slim,v,small kyuhyun:rnd,hood,lface,small`,
  tvxq: `uknow:nar,long,hood,hi,v,small,chin max:big,dbl,hi,sq,full,thick`,
  seventeen: `scoups:big,dbl,thick,full,hi,oval,D jeonghan:long,dn,dbl,slim,v,heart joshua:up,rnd,hood,smile,oval,slim jun:big,dbl,hi,full,oval,+lipR,+cheekL hoshi:nar,up,mono,round,cheeks,smile
    wonwoo:nar,long,up,mono,hi,slim,v,str woozi:sml,mono,btn,round,small,soft dk:dbl,hi,nlong,wide,smile,oval mingyu:long,hood,hi,sq,full,+noseL,+cheekL the8:rnd,mono,v,slim,small,bones
    seungkwan:rnd,mono,round,cheeks,btn,full vernon:big,dbl,thick,hi,v,small dino:nar,mono,oval,full,chin`,
  skz: `bangchan:dbl,rnd,D,broad,full,sq,wide leeknow:up,big,dbl,hi,slim,v,small,+nose changbin:nar,mono,sq,chin,small,str,bones hyunjin:nar,long,hood,full,slim,oval,lface,+eyeL
    han:big,rnd,dbl,cheeks,round,heart,small felix:big,dbl,dn,slim,v,full,heart seungmin:rnd,dn,mono,oval,smile,soft in:nar,up,mono,bones,smile,lface,wide,D`,
  ateez: `hongjoong:rnd,mono,slim,v,small seonghwa:big,long,dbl,hi,full,oval,thick yunho:rnd,dn,dbl,oval,full,smile yeosang:rnd,dbl,hi,slim,oval,small
    san:up,nar,long,mono,hi,D,v,bones,chin mingi:nar,long,mono,broad,full,sq,lface wooyoung:long,hood,full,wide,sq,smile,+eyeL,+lipL jongho:rnd,mono,round,full,cheeks`,
  txt: `yeonjun:up,long,hood,full,pout,v,slim soobin:rnd,dn,dbl,D,round,small,cheeks beomgyu:big,dbl,hi,slim,v,full,thick taehyun:big,rnd,dbl,hi,v,small,bones hueningkai:big,dbl,hi,slim,nlong,oval,thick,full`,
  enhypen: `jungwon:up,rnd,mono,D,round,small,cheeks heeseung:big,rnd,dbl,oval,full,hi jay:nar,up,mono,sq,hi,thin,thick jake:rnd,dn,dbl,hi,full,smile,broad
    sunghoon:long,dbl,hi,slim,v,thick,small,+nose,+cheekR sunoo:up,rnd,hood,cheeks,smile,round,small niki:nar,long,mono,full,lface,sq,+chin`,
  nct127: `johnny:long,hood,hi,full,sq,lface taeyong:big,rnd,dbl,hi,slim,v,bones,small,+eyeR yuta:dbl,rnd,wide,smile,v,bones doyoung:rnd,mono,oval,smile,small,hi
    jaehyun:long,hood,D,hi,sq,full,soft jungwoo:rnd,dn,dbl,hi,full,oval mark:big,rnd,mono,bones,v,small,thick,arch haechan:rnd,dn,mono,full,heart,round,+cheekL,+lipL`,
  nctdream: `mark:big,rnd,mono,bones,v,small,thick,arch renjun:rnd,dbl,oval,small,hi,smile jeno:nar,dn,hood,hi,sq,smile,+eyeR haechan:rnd,dn,mono,full,heart,round,+cheekL,+lipL
    jaemin:big,long,dbl,wide,smile,v,hi chenle:nar,mono,bones,smile,round,wide jisung:sml,nar,mono,full,lface,oval`,
  wayv: `kun:rnd,mono,D,round,small ten:up,rnd,hood,slim,v,small,hi winwin:rnd,dbl,soft,small,oval,up xiaojun:big,dbl,thick,hi,sq,str hendery:big,dbl,hi,v,smile,thick yangyang:rnd,dbl,smile,oval,cheeks`,
  riize: `shotaro:sml,rnd,mono,round,smile,cheeks eunseok:big,dbl,thick,hi,oval,small sungchan:big,rnd,dbl,hi,lface,smile wonbin:big,long,dbl,hi,slim,v,full,thick sohee:rnd,mono,round,cheeks,smile anton:rnd,dn,dbl,round,full,soft`,
  zb1: `sunghanbin:big,dbl,D,smile,v,hi kimjiwoong:long,dbl,hi,sq,thick,full zhanghao:long,up,dbl,slim,v,small seokmatthew:rnd,dn,dbl,round,smile,cheeks kimtaerae:rnd,mono,D,smile,oval ricky:up,long,dbl,slim,v,full
    kimgyuvin:rnd,dbl,wide,smile,lface parkgunwook:rnd,mono,sq,full,broad hanyujin:big,rnd,dbl,oval,small,soft`,
  bnd: `sungho:up,mono,v,small,slim riwoo:sml,mono,round,full,cheeks jaehyun:rnd,dn,dbl,smile,oval taesan:nar,long,mono,hi,v,thick leehan:big,dbl,hi,oval,full,thick woonhak:rnd,mono,round,cheeks,smile`,
  tws: `shinyu:long,dbl,hi,oval,lface dohoon:big,dbl,hi,v,thick youngjae:rnd,dbl,oval,small hanjin:rnd,dbl,full,oval jihoon:rnd,mono,smile,round kyungmin:rnd,dn,mono,round,cheeks`,
  got7: `jayb:nar,long,mono,sq,small,+brow mark:big,dbl,slim,v,small,hi jackson:rnd,dbl,sq,full,broad jinyoung:rnd,mono,full,smile,oval youngjae:rnd,mono,round,smile,+eyeR bambam:rnd,dbl,full,v,lface yugyeom:long,mono,lface,hi,full,+eyeR`,
  monstax: `shownu:nar,mono,broad,full,sq minhyuk:rnd,dbl,wide,smile,v kihyun:nar,mono,round,small,hi hyungwon:big,long,dbl,full,pout,lface,bones joohoney:nar,mono,D,round,cheeks,full im:nar,long,mono,hi,v,slim`,
  astro: `mj:rnd,mono,round,smile jinjin:nar,mono,round,full,cheeks chaeunwoo:big,long,dbl,hi,slim,oval,full,str yoonsanha:rnd,dn,mono,oval,smile moonbin:long,up,dbl,hi,slim,v,full,thick`,
  btob: `eunkwang:nar,mono,round,smile,wide minhyuk:big,dbl,slim,v changsub:nar,mono,lface,full hyunsik:nar,long,mono,D,hi,sq peniel:rnd,dbl,round,full sungjae:long,dn,mono,smile,oval,hi`,
  winner: `jinu:big,rnd,dbl,slim,v,small hoony:nar,up,mono,slim,v mino:long,hood,thick,full,sq,broad yoon:rnd,dbl,oval,full,smile`,
  ikon: `jay:nar,mono,oval,small song:nar,mono,round,smile,cheeks bobby:sml,nar,mono,wide,smile,sq dk:rnd,dbl,D,oval june:long,dbl,hi,full,sq,thick chan:rnd,mono,round,small`,
  infinite: `sunggyu:sml,nar,mono,oval,small dongwoo:rnd,dn,mono,full,wide woohyun:nar,dn,mono,oval,smile sungyeol:big,dbl,lface myungsoo:big,long,dbl,hi,slim,v,thick sungjong:rnd,dbl,v,small,slim`,
  highlight: `doojoon:nar,long,mono,hi,sq,smile yoseob:rnd,mono,round,small,btn gikwang:rnd,dbl,sq,smile dongwoon:big,dbl,hi,lface,thick`,
  babymonster: `ruka:long,dbl,slim,v,small,hi pharita:big,dbl,hi,oval,small,slim asa:rnd,dbl,small,v,btn ahyeon:up,long,dbl,hi,v,small rami:rnd,dbl,full,round,cheeks rora:big,rnd,dbl,slim,oval,small chiquita:big,rnd,dbl,round,full,cheeks`,
  katseye: `sophia:big,dbl,oval,full,smile manon:big,dbl,full,broad,v,bones,arch daniela:big,long,dbl,full,v,arch lara:big,long,dbl,full,thick,oval,hi megan:rnd,dbl,wide,smile,round yoonchae:long,mono,small,oval,soft`,
  illit: `yunah:big,dbl,lface,wide,smile minju:big,dbl,hi,v,small moka:rnd,dbl,round,cheeks,small wonhee:rnd,dbl,round,cheeks,small,btn iroha:rnd,mono,oval,small,soft`,
  stayc: `sumin:rnd,dbl,full,v sieun:big,rnd,dbl,oval,hi isa:up,long,dbl,v,slim seeun:big,dbl,full,oval,hi yoon:big,rnd,dbl,round,wide j:rnd,mono,oval,small`,
  kiof: `julie:long,dbl,full,hi,v,bones natty:big,dbl,full,oval,wide belle:rnd,dbl,oval,small haneul:rnd,mono,round,small`,
  treasure: `choihyunsuk:nar,mono,round,small,thick jihoon:rnd,mono,oval,smile yoshi:long,dbl,v,hi,slim junkyu:big,rnd,dn,dbl,wide,smile jaehyuk:rnd,dn,dbl,hi,oval asahi:big,dbl,slim,v,small doyoung:rnd,dbl,oval,smile haruto:big,long,dbl,hi,lface,thick jeongwoo:rnd,mono,broad,full,smile junghwan:nar,mono,sq,full`,
  theboyz: `sangyeon:nar,mono,sq,broad jacob:rnd,dn,dbl,smile,oval younghoon:big,dbl,hi,lface,small hyunjae:big,dbl,hi,oval,full juyeon:up,long,dbl,hi,sq,full kevin:rnd,dbl,oval,small new:rnd,mono,round,full,soft q:rnd,mono,round,full sunwoo:big,dbl,full,oval,thick eric:rnd,dbl,wide,smile,round`,
  apink: `chorong:rnd,dbl,round,small bomi:rnd,mono,oval,wide,smile eunji:long,mono,round,full namjoo:rnd,mono,sq,small hayoung:big,dbl,oval,full`,
  gfriend: `sowon:big,dbl,lface,v,hi yerin:nar,smile,round,cheeks,mono eunha:big,rnd,dbl,round,cheeks,small yuju:long,dbl,v,slim sinb:up,mono,long,v,small,hi umji:rnd,dbl,round,cheeks,full`,
  viviz: `eunha:big,rnd,dbl,round,cheeks,small sinb:up,mono,long,v,small,hi umji:rnd,dbl,round,cheeks,full`,
  omg: `hyojung:nar,smile,round,mono,wide mimi:rnd,mono,oval,full yooa:big,rnd,dbl,v,slim,small seunghee:rnd,dbl,oval,wide yubin:rnd,dn,mono,round arin:big,rnd,dbl,oval,small,soft`,
  dreamcatcher: `jiu:rnd,dn,dbl,round,smile sua:up,mono,v,small siyeon:long,up,hood,slim,v,hi handong:rnd,dbl,oval,small yoohyeon:big,dbl,lface,wide,smile dami:nar,mono,oval,small,str gahyeon:rnd,dbl,round,cheeks`,
  exid: `solji:rnd,dbl,oval,smile le:up,long,mono,v,full hani:long,mono,dn,smile,oval,full hyelin:rnd,dbl,round,small jeonghwa:big,dbl,oval,full`,
  kara: `gyuri:big,dbl,hi,oval,full seungyeon:rnd,smile,mono,v nicole:nar,mono,smile,wide,oval jiyoung:rnd,mono,round,cheeks youngji:rnd,dbl,wide,smile,round`,
  momoland: `hyebin:rnd,dbl,round,small jane:mono,rnd,round,smile nayun:big,dbl,oval,small jooe:rnd,dbl,wide,smile,v ahin:rnd,dbl,oval,small nancy:big,dbl,hi,full,v,arch`,
  cravity: `serim:rnd,mono,D,sq,full allen:rnd,dbl,oval,smile jungmo:big,dbl,lface,hi,smile woobin:rnd,dbl,oval,hi wonjin:rnd,dn,mono,round,smile minhee:up,long,mono,lface,small hyeongjun:big,rnd,dbl,v,small taeyoung:rnd,dbl,round,smile seongmin:rnd,dbl,round,small,soft`,
  p1h: `keeho:long,up,mono,smile,v,wide theo:long,mono,hi,sq,full jiung:rnd,mono,oval,small intak:long,dbl,full,sq,broad soul:rnd,dbl,v,small jongseob:rnd,mono,oval,small`,
  cortis: `martin:long,hood,lface,full,hi james:long,dbl,hi,v juhoon:rnd,dbl,oval,small seonghyeon:rnd,dbl,oval,full keonho:big,dbl,hi,oval`,
};

export const FACES = {};
for (const [g, text] of Object.entries(TABLE))
  for (const row of text.trim().split(/\s+/)) {
    const [name, tokens] = row.split(':');
    FACES[g + '.' + name] = tokens.split(',');
  }
// Aynı kişinin ikinci grubundaki kartı aynı yüzü kullanır.
export const unknownFaces = () => Object.keys(FACES).filter((k) => !IDOLS[k]);

const SPOT = { nose: [0.03, -0.37], noseL: [0.112, -0.36], noseR: [-0.112, -0.36], chin: [-0.02, -0.742], lipL: [0.14, -0.545], lipR: [-0.14, -0.545],
  eyeL: [0.47, -0.34], eyeR: [-0.47, -0.34], cheekL: [0.4, -0.48], cheekR: [-0.4, -0.48], brow: [0.36, 0.19] };

/** Yüz ölçüleri. 1 nötr orandır; uzunluklar baş yarıçapı birimindedir. */
export function faceOf(key, L) {
  const w = new Set(FACES[key] ?? []),
    has = (...a) => a.some((x) => w.has(x)),
    F = L.face,
    f = L.fem;
  const known = w.size > 0,
    // Tarif yoksa mevcut görünüm verisindeki göz biçimi ve ölçüler kullanılır.
    kind = known ? '' : L.eye;
  const S = (n) => (((L.seed >>> n) & 31) / 31 - 0.5) * 2; // küçük kişisel fark
  const pick = (table, base) => Object.entries(table).reduce((v, [k, d]) => (w.has(k) ? v + d : v), base);
  return {
    known,
    eyeW: pick({ big: 0.08, sml: -0.1, long: 0.09, rnd: -0.03, nar: 0.02 }, 1 + 0.015 * S(2)) + (kind === 'cat' ? 0.05 : 0),
    eyeH: pick({ big: 0.14, sml: -0.12, rnd: 0.12, nar: -0.2, long: -0.06, mono: -0.07, dbl: 0.04 }, 1 + 0.03 * S(5)) + ({ round: 0.1, sharp: -0.08, sleepy: -0.14 }[kind] ?? 0),
    tilt: pick({ up: 0.034, dn: -0.027 }, 0.004 * S(8)) + ({ cat: 0.027, sharp: 0.02, sleepy: -0.012, soft: -0.01 }[kind] ?? 0),
    gap: known ? pick({ far: 0.017, near: -0.015 }, 0.36 + 0.004 * S(3)) : 0.36 + (F.gap - 0.36) * 0.6,
    lid: has('mono') ? 0 : has('hood') ? 0.45 : has('dbl') ? 1 : known ? 0.7 : F.lid ? 0.85 : 0.1,
    bags: has('bags', 'cheeks') ? 1 : 0.45,
    noseW: pick({ broad: 0.2, slim: -0.13, btn: 0.03, hi: -0.02 }, 1 + 0.03 * S(6)),
    noseH: pick({ hi: 0.24, slim: 0.06, btn: -0.2 }, 1 + 0.04 * S(9)),
    noseL: pick({ nlong: 0.025, btn: -0.024 }, 0.004 * S(1)),
    lipH: pick({ full: 0.27, thin: -0.24, pout: 0.12 }, 1 + 0.05 * S(4)),
    lipW: pick({ wide: 0.13, small: -0.12, pout: -0.05, smile: 0.05 }, 1 + 0.02 * S(7)),
    bow: has('heart') ? 1.7 : 1,
    smile: has('smile') ? 0.03 : has('pout') ? -0.004 : known ? 0.009 : [0.028, 0.014, 0.002, 0.02][L.mouth],
    jaw: pick({ v: -0.06, heart: 0, sq: 0.07, round: 0.045, lface: -0.02, soft: 0.012 }, 0.012 * S(10)) + (known ? 0 : F.m * 2),
    chin: pick({ v: -0.03, sq: 0.075, round: 0.035, chin: 0.03 }, 0),
    long: pick({ lface: 0.035, round: -0.03, chin: 0.012, sq: -0.004 }, 0.006 * S(11)),
    wide: pick({ round: 0.022, lface: -0.02, v: -0.012, sq: 0.012, cheeks: 0.01 }, known ? 1 : F.w),
    cheeks: has('cheeks') ? 1 : has('bones') ? -0.2 : 0.3,
    bones: has('bones') ? 1 : 0.35,
    browW: has('thick') ? 1.35 : has('thin') ? 0.75 : known ? 1 : F.bw,
    arch: has('arch') ? 0.024 : has('str') ? -0.016 : 0,
    dimple: has('D') || !!L.dimple,
    freckle: !!L.freckle && (!known || key === 'skz.felix'),
    moles: [...w].filter((x) => x[0] === '+').map((x) => SPOT[x.slice(1)]).concat(!known && L.mole ? [L.seed % 2 ? SPOT.eyeL : SPOT.lipR] : []),
    male: !f,
  };
}
