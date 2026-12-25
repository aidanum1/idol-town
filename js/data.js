// Idol Town – oyun verisi. Üye biçimi: "Ad:saçModeli+saçRengi"
// Saç modelleri: a düz uzun, b dalgalı uzun, c küt, d at kuyruğu, e iki kuyruk, f topuz
//                m kâkül, n ortadan ayrık, o yukarı taranmış, q kıvırcık, t uzun ense
export const HAIR = {
  k: '#25222f', d: '#43302c', b: '#6f4933', l: '#ab7a52', y: '#efcf8a', s: '#d3d9e6',
  p: '#f29bb4', r: '#c4403f', u: '#4d7cc9', v: '#9479cc', o: '#e2834a', g: '#63b59b',
};

const G = (id, name, gen, color, members) => ({
  id, name, gen, color,
  members: members.split(' ').map((m) => {
    const cut = m.lastIndexOf(':'), n = m.slice(0, cut), h = m.slice(cut + 1);
    const label = n.replace(/_/g, ' ');
    return { key: `${id}.${label.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')}`, name: label, group: id, style: h[0], hair: h[1] };
  }),
});

export const GROUPS = [
  G('snsd', "Girls' Generation", 3, '#f27ba5', 'Taeyeon:ay Sunny:cb Tiffany:bd Hyoyeon:ay Yuri:ak Sooyoung:bb Yoona:ad Seohyun:bk'),
  G('exo', 'EXO', 3, '#8a8f9c', 'Xiumin:ml Suho:nk Lay:od Baekhyun:ms Chen:nd Chanyeol:qr D.O.:mk Kai:nk Sehun:oy'),
  G('got7', 'GOT7', 3, '#4faf5b', 'Jay_B:tk Mark:or Jackson:ok Jinyoung:nk Youngjae:mb BamBam:ns Yugyeom:md'),
  G('mamamoo', 'MAMAMOO', 3, '#5fae8c', 'Solar:ab Moonbyul:cs Wheein:cd Hwasa:bk'),
  G('redvelvet', 'Red Velvet', 3, '#e4604e', 'Irene:ak Seulgi:do Wendy:cy Joy:br Yeri:bv'),
  G('monstax', 'MONSTA X', 3, '#8d6bb8', 'Shownu:mk Minhyuk:ns Kihyun:mp Hyungwon:nb Joohoney:od I.M:tk'),
  G('bts', 'BTS', 3, '#7a5cc2', 'RM:os Jin:mb Suga:nk J-Hope:qo Jimin:ny V:qd Jungkook:tk'),
  G('twice', 'TWICE', 3, '#ff8a5c', 'Nayeon:db Jeongyeon:cy Momo:ak Sana:bp Jihyo:bd Mina:ak Dahyun:cb Chaeyoung:cr Tzuyu:ad'),
  G('blackpink', 'BLACKPINK', 3, '#ef6c9c', 'Jisoo:ak Jennie:fd Rosé:ay Lisa:cl'),
  G('seventeen', 'SEVENTEEN', 3, '#7fa3d8', 'S.Coups:ok Jeonghan:ty Joshua:nl Jun:nd Hoshi:ms Wonwoo:mk Woozi:mp DK:nb Mingyu:ok The8:tr Seungkwan:mo Vernon:qb Dino:nk'),
  G('skz', 'Stray Kids', 4, '#d94a4a', 'Bang_Chan:qy Lee_Know:nb Changbin:ok Hyunjin:tk Han:mu Felix:ty Seungmin:md I.N:ns'),
  G('ateez', 'ATEEZ', 4, '#e0913a', 'Hongjoong:tr Seonghwa:nk Yunho:mb Yeosang:ny San:ok Mingi:or Wooyoung:tv Jongho:md'),
  G('idle', 'i-dle', 4, '#b04a6e', 'Miyeon:ab Minnie:bk Soyeon:er Yuqi:cy Shuhua:ak'),
  G('itzy', 'ITZY', 4, '#e85a87', 'Yeji:ao Lia:bb Ryujin:cu Chaeryeong:dr Yuna:al'),
  G('txt', 'TOMORROW X TOGETHER', 4, '#58b4c9', 'Yeonjun:tp Soobin:mk Beomgyu:tb Taehyun:or HueningKai:qy'),
  G('enhypen', 'ENHYPEN', 4, '#5a6b8f', 'Jungwon:mk Heeseung:np Jay:oy Jake:qb Sunghoon:nk Sunoo:mo Ni-ki:tk'),
  G('aespa', 'aespa', 4, '#6f86e0', 'Karina:ak Giselle:cv Winter:cy Ningning:bd'),
  G('ive', 'IVE', 4, '#e0567a', 'Gaeul:cd Yujin:ak Rei:ep Wonyoung:bk Liz:ay Leeseo:db'),
  G('nmixx', 'NMIXX', 4, '#4bb3a7', 'Lily:br Haewon:ak Sullyoon:ab Bae:bp Jiwoo:cd Kyujin:dk'),
  G('lesserafim', 'LE SSERAFIM', 4, '#5b7fb5', 'Sakura:cp Chaewon:ck Yunjin:br Kazuha:ak Eunchae:db'),
  G('newjeans', 'NewJeans', 4, '#6aa6e8', 'Minji:ak Hanni:bk Danielle:al Haerin:ad Hyein:db'),
  G('kiof', 'KISS OF LIFE', 5, '#c95a4b', 'Julie:by Natty:ak Belle:bo Haneul:ab'),
  G('riize', 'RIIZE', 5, '#f08b3e', 'Shotaro:mb Eunseok:nk Sungchan:od Wonbin:tk Sohee:mk Anton:qd'),
  G('bnd', 'BOYNEXTDOOR', 5, '#4a8fd9', 'Sungho:nd Riwoo:tk Jaehyun:mb Taesan:nk Leehan:tu Woonhak:qb'),
  G('tws', 'TWS', 5, '#69c0e0', 'Shinyu:nk Dohoon:mb Youngjae:nl Hanjin:mk Jihoon:od Kyungmin:qb'),
  G('illit', 'ILLIT', 5, '#f0a0c0', 'Yunah:ay Minju:bk Moka:cb Wonhee:ed Iroha:ak'),
  // 2. ve 3. nesil
  G('tvxq', 'TVXQ!', 3, '#c8453f', 'U-Know:od Max:nk'),
  G('suju', 'Super Junior', 3, '#4a74c4', 'Leeteuk:nl Heechul:tk Yesung:nk Shindong:md Eunhyuk:oy Donghae:nb Siwon:ok Ryeowook:ml Kyuhyun:mk'),
  G('bigbang', 'BIGBANG', 3, '#e3b52e', 'G-Dragon:tr Taeyang:ok Daesung:ny'),
  G('shinee', 'SHINee', 3, '#4fc0b5', 'Onew:mb Key:oy Minho:nk Taemin:ts Jonghyun:oy'),
  G('2ne1', '2NE1', 3, '#d8488e', 'CL:ay Bom:br Dara:fk Minzy:cd'),
  G('kara', 'KARA', 3, '#e889ae', 'Gyuri:bd Seungyeon:cb Nicole:do Jiyoung:al Youngji:ck'),
  G('infinite', 'INFINITE', 3, '#b8963e', 'Sunggyu:nb Dongwoo:oo Woohyun:nk Sungyeol:ml Myungsoo:nk Sungjong:nl'),
  G('highlight', 'Highlight', 3, '#77808f', 'Doojoon:ok Yoseob:my Gikwang:nk Dongwoon:nd'),
  G('apink', 'Apink', 3, '#f59db8', 'Chorong:bd Bomi:cb Eunji:ck Namjoo:ab Hayoung:bl'),
  G('exid', 'EXID', 3, '#a85bb0', 'Solji:ck LE:cr Hani:ak Hyelin:bd Jeonghwa:bb'),
  G('btob', 'BTOB', 3, '#4c8ed0', 'Eunkwang:mk Minhyuk:ok Changsub:nb Hyunsik:nd Peniel:os Sungjae:mb'),
  G('winner', 'WINNER', 3, '#5178bd', 'Jinu:mb Hoony:ok Mino:tk Yoon:ny'),
  G('ikon', 'iKON', 3, '#d8523c', 'Jay:nd Song:ok Bobby:or DK:mb Ju-ne:tk Chan:nk'),
  G('gfriend', 'GFRIEND', 3, '#62a9d8', 'Sowon:ak Yerin:bb Eunha:ck Yuju:ad SinB:bk Umji:cd'),
  G('omg', 'OH MY GIRL', 3, '#ee8fa0', 'Hyojung:cb Mimi:eb YooA:al Seunghee:bd Yubin:ak Arin:bl'),
  G('astro', 'ASTRO', 3, '#8a6fc6', 'MJ:mb Jinjin:od Cha_Eun-woo:nk Yoon_San-ha:nl Moonbin:nk'),
  G('nct127', 'NCT 127', 3, '#7ebf4a', 'Johnny:nb Taeyong:tp Yuta:tr Doyoung:mk Jaehyun:nl Jungwoo:ny Mark:md Haechan:qb'),
  G('nctdream', 'NCT DREAM', 3, '#8fcc55', 'Mark:md Renjun:nl Jeno:mk Haechan:qb Jaemin:mp Chenle:oy Jisung:nk'),
  G('wayv', 'WayV', 3, '#58a95f', 'Kun:nd Ten:tk WinWin:mb Xiaojun:nk Hendery:qb YangYang:oy'),
  G('dreamcatcher', 'Dreamcatcher', 3, '#8c3f55', 'JiU:ap SuA:bk Siyeon:cs Handong:bd Yoohyeon:as Dami:ck Gahyeon:er'),
  G('momoland', 'MOMOLAND', 3, '#ef8d4a', 'Hyebin:cb Jane:ak Nayun:bd JooE:eo Ahin:cu Nancy:bl'),
  // 4. nesil
  G('theboyz', 'THE BOYZ', 4, '#c8434f', 'Sangyeon:ok Jacob:mb Younghoon:nk Hyunjae:nd Juyeon:nk Kevin:ny New:ml Q:tb Sunwoo:od Eric:qy'),
  G('treasure', 'TREASURE', 4, '#4b9fc9', 'Choi_Hyunsuk:os Jihoon:nk Yoshi:tr Junkyu:mb Jaehyuk:nd Asahi:ny Doyoung:mk Haruto:tk Jeongwoo:ml Junghwan:ok'),
  G('everglow', 'EVERGLOW', 4, '#7b57b5', 'E:U:cy Sihyeon:ak Mia:bk Onda:dp Aisha:ab Yiren:bd'),
  G('stayc', 'STAYC', 4, '#f0716c', 'Sumin:ck Sieun:bd Isa:ay Seeun:bl Yoon:cp J:db'),
  G('cravity', 'CRAVITY', 4, '#5c7eae', 'Serim:ok Allen:nb Jungmo:nk Woobin:mb Wonjin:nd Minhee:ny Hyeongjun:qb Taeyoung:mk Seongmin:mp'),
  G('p1h', 'P1Harmony', 4, '#4d9d8f', 'Keeho:oy Theo:nk Jiung:nd Intak:tr Soul:ts Jongseob:mu'),
  G('fromis', 'fromis_9', 4, '#55b4c8', 'Hayoung:ak Jiwon:cb Chaeyoung:bl Nagyung:ad Jiheon:bk'),
  G('kepler', 'Kep1er', 4, '#a68ad0', 'Yujin:ck Xiaoting:ak Chaehyun:bb Dayeon:eo Hikaru:cp Huening_Bahiyyih:by Seoyoung:dd'),
  G('viviz', 'VIVIZ', 4, '#d67fc0', 'Eunha:cp SinB:bk Umji:ad'),
  G('billlie', 'Billlie', 4, '#6d62b8', 'Moon_Sua:ck Suhyeon:bd Haram:ab Tsuki:ay Siyoon:cr Haruna:eb'),
  // 5. nesil
  G('zb1', 'ZEROBASEONE', 5, '#4c7fd6', 'Sung_Hanbin:nk Kim_Jiwoong:ok Zhang_Hao:nd Seok_Matthew:my Kim_Taerae:mb Ricky:ty Kim_Gyuvin:nk Park_Gunwook:md Han_Yujin:mk'),
  G('babymonster', 'BABYMONSTER', 5, '#c9403c', 'Ruka:ck Pharita:ab Asa:cs Ahyeon:ak Rami:bd Rora:bk Chiquita:eb'),
  G('katseye', 'KATSEYE', 5, '#e6589a', 'Sophia:ak Manon:bd Daniela:bb Lara:bk Megan:co Yoonchae:dk'),
  G('meovv', 'MEOVV', 5, '#8f7a55', 'Sooin:ak Gawon:cs Anna:bl Narin:bk Ella:ay'),
  G('h2h', 'Hearts2Hearts', 5, '#8b8fe0', 'Jiwoo:ak Carmen:bd Yuha:cb Stella:bl Juun:ck A-na:dd Ian:ay Ye-on:ek'),
  G('adp', 'ALLDAY PROJECT', 5, '#6a9a3f', 'Annie:ak Tarzzan:qd Bailey:by Woochan:mk Youngseo:bl'),
  G('cortis', 'CORTIS', 5, '#3f9ec0', 'Martin:qb James:tk Juhoon:nk Seonghyeon:mb Keonho:od'),
  G('qwer', 'QWER', 5, '#e07fb0', 'Chodan:ck Magenta:br Hina:eu Siyeon:ab'),
  G('lngshot', 'LNGSHOT', 5, '#3b6fd4', 'Ohyul:nd Ryul:ok Woojin:mk Louis:qb'),
];

export const IDOLS = Object.fromEntries(GROUPS.flatMap((g) => g.members.map((m) => [m.key, m])));
export const GROUP = Object.fromEntries(GROUPS.map((g) => [g.id, g]));
export const IDOL_KEYS = Object.keys(IDOLS);

export const RAR = [
  { n: 'Günlük', c: '#7f8fb0', inc: 12, max: 10 },
  { n: 'Sahne', c: '#1fa67f', inc: 22, max: 15 },
  { n: 'Comeback', c: '#e8612c', inc: 40, max: 20 },
  { n: 'Ödül Gecesi', c: '#d69a00', inc: 75, max: 30 },
];

const S = 1000, M = 60 * S, H = 60 * M;
export const EGGS = {
  caylak: { n: 'Çaylak Yumurtası', d: 'Bütün idoller çıkabilir. Hızlı açılır.', coins: 450, time: 20 * S, odds: [80, 17, 3, 0], c: ['#fff', '#7ecbef'] },
  sahne: { n: 'Sahne Yumurtası', d: 'Sahne ve Comeback versiyonu şansı yüksek.', coins: 3500, time: 5 * M, odds: [50, 35, 13, 2], c: ['#ffe07a', '#ff7a59'] },
  gen3: { n: '2. ve 3. Nesil Yumurtası', d: "Super Junior'dan BLACKPINK'e.", coins: 9000, time: 10 * M, odds: [45, 37, 15, 3], gen: 3, c: ['#ffc6d4', '#c43d64'] },
  gen4: { n: '4. Nesil Yumurtası', d: "Stray Kids'ten NewJeans'e.", coins: 9000, time: 10 * M, odds: [45, 37, 15, 3], gen: 4, c: ['#bfe3ff', '#3f66cf'] },
  gen5: { n: '5. Nesil Yumurtası', d: "BABYMONSTER'dan CORTIS'e.", coins: 9000, time: 10 * M, odds: [45, 37, 15, 3], gen: 5, c: ['#d6f5e3', '#24a37d'] },
  kristal: { n: 'Kristal Yumurta', d: 'En az Sahne versiyonu garanti.', stars: 30, time: 15 * M, odds: [0, 55, 35, 10], c: ['#e9f7ff', '#8f7bea'] },
  fandom: { n: 'Fandom Yumurtası', d: 'Seçtiğin gruptan bir üye kesin çıkar.', stars: 40, time: 20 * M, odds: [30, 45, 20, 5], pick: true, c: ['#fff1b8', '#ef4f72'] },
  proje: { n: 'Ortak Proje Yumurtası', d: 'Stüdyodaki iki idolün gruplarından biri çıkar.', time: 5 * M, odds: [40, 38, 18, 4], hidden: true, c: ['#dfd2ff', '#ff9d3c'] },
  fest: { n: 'Festival Yumurtası', d: 'Haftalık etkinliğin büyük ödülü. En az Sahne versiyonu garanti.', time: 10 * M, odds: [0, 50, 38, 12], hidden: true, c: ['#fff1b8', '#35b793'] },
  yayin: { n: 'Özel Yumurta', d: 'En az Sahne versiyonu garanti.', time: 5 * M, odds: [0, 60, 32, 8], hidden: true, c: ['#d9ffd0', '#1b2559'] },
};

export const BUILD = {
  dorm: { n: 'Yurt', d: 'İdoller burada kalır ve ışık kazandırır.', cost: 700, grow: 2.5, lv: 1, count: 8, max: 4 },
  snack: { n: 'Tteok Tezgâhı', d: 'İdollerin seviyesini yükselten tteok üretir.', cost: 500, grow: 2.4, lv: 1, count: 4, max: 5 },
  hatch: { n: 'Kuluçka Evi', d: 'Yumurtalar burada ısınır.', cost: 0, grow: 1, lv: 1, count: 1, max: 4 },
  stage: { n: 'Konser Alanı', d: 'Ritim oyununu açar, seviyesi ödülü büyütür.', cost: 1200, grow: 1, lv: 2, count: 1, max: 5 },
  studio: { n: 'Ortak Proje Stüdyosu', d: 'İki idol birlikte çalışır, özel yumurta kazanırsın.', cost: 3500, grow: 1, lv: 3, count: 1, max: 4 },
  shop: { n: 'Plak Dükkânı', d: 'Her seviyesi bütün ışık gelirini %8 artırır.', cost: 12000, grow: 1, lv: 5, count: 1, max: 5 },
  park: { n: 'Kiraz Parkı', d: 'Her park bütün ışık gelirini %3 artırır.', cost: 4000, grow: 4, lv: 2, count: 4, max: 1 },
};

/** Köy süslemeleri: kasabada görünür, her seviyesi ışık gelirini %1 artırır. */
export const DECOR = {
  fener: { n: 'Fener Yolu', d: 'Meydanı akşamları aydınlatan ipek fenerler.', cost: 3000, lv: 2 },
  bekci: { n: 'Köy Bekçileri', d: 'Girişi koruyan ahşap jangseung ikilisi.', cost: 8000, lv: 4 },
  degirmen: { n: 'Su Değirmeni', d: 'Küçük havuzunda durmadan döner.', cost: 25000, lv: 7 },
  pagoda: { n: 'Taş Pagoda', d: 'Üst üste dizilmiş dilek taşlarıyla.', cost: 60000, lv: 10 },
  salincak: { n: 'Geune Salıncağı', d: 'Bahar şenliklerinin yüksek salıncağı.', cost: 120000, lv: 13 },
  can: { n: 'Bronz Çan', d: 'Yeni yılı karşılayan büyük köy çanı.', cost: 300000, lv: 17 },
  ucurtma: { n: 'Uçurtma Tezgâhı', d: 'Rüzgârda süzülen renkli uçurtmalar.', cost: 750000, lv: 22 },
  aykapi: { n: 'Ay Kapısı', d: 'Yuvarlak taş kapı, kiraz dallarıyla çevrili.', cost: 2000000, lv: 28 },
};
export const DECOR_MAX = 7;
/** Market rafı. limit: günde kaç kez alınabilir. */
export const STALL = {
  tteok: { n: 'Tteok Paketi', d: 'Tezgâhı beklemeden idollerini besle.', coins: 700, get: { snacks: 200 } },
  sandik: { n: 'Tteok Sandığı', d: 'Kalabalık kadrolar için toptan.', coins: 3600, get: { snacks: 1200 } },
  yildiz: { n: 'Yıldız Kesesi', d: 'Işığını yıldıza çevir.', coins: 4500, get: { stars: 5 }, limit: 2 },
  bilet: { n: 'Oyun Bileti', d: 'Bütün mini oyunlara birer hak daha.', coins: 2500, get: {}, ticket: true, limit: 1 },
};
/** Ustalık: idolün gelirini kalıcı artıran ışıklı eğitim. */
export const TRAIN_MAX = 10;

/** pay: ödülün temeli. Oyuncu seviyesi ve idollerin kalitesiyle ölçülü büyür, dakikalık gelirle çarpılmaz. */
export const TOURS = [
  { n: 'Sokak gösterisi', time: 5 * M, pay: 120, stars: 0, lv: 1 },
  { n: 'Şehir turnesi', time: 1 * H, pay: 600, stars: 2, lv: 4 },
  { n: 'Dünya turnesi', time: 8 * H, pay: 2500, stars: 6, lv: 8 },
];

export const QUESTS = {
  hatch: { n: '3 yumurta aç', t: 3, coins: 500 },
  collect: { n: '8 kez üretim topla', t: 8, coins: 300 },
  feed: { n: '5 kez tteok ver', t: 5, coins: 300 },
  concert: { n: '2 konser ver', t: 2, coins: 500 },
  quiz: { n: "Fan Quiz'de 5 doğru yap", t: 5, coins: 400 },
  mini: { n: '3 mini oyun oyna', t: 3, coins: 500 },
};

export const ACHS = [
  ['a1', 'İlk imza', 'İlk idolünü kuluçkadan çıkar', 'hatched', 1, 5],
  ['a2', 'Hayran buluşması', '25 yumurta aç', 'hatched', 25, 10],
  ['a3', 'Stadyum dolusu', '150 yumurta aç', 'hatched', 150, 40],
  ['a4', 'Koleksiyoncu', '20 farklı idol bul', 'found', 20, 15],
  ['a5', 'Arşivci', '80 farklı idol bul', 'found', 80, 50],
  ['a6', 'Tam kadro', 'Bir grubu tamamla', 'sets', 1, 15],
  ['a7', 'Festival programı', '8 grubu tamamla', 'sets', 8, 80],
  ['a8', 'Encore!', '20 konser ver', 'concerts', 20, 20],
  ['a9', 'Ayaklı ansiklopedi', "Fan Quiz'de 100 doğru yap", 'quiz', 100, 30],
  ['a10', 'Pazarlık ustası', '5 takas yap', 'trades', 5, 15],
  ['a11', 'Ödül konuşması', 'Ödül Gecesi versiyonu elde et', 'legends', 1, 25],
  ['a12', 'Yol arkadaşı', '10 turne tamamla', 'tours', 10, 20],
  ['a13', 'Oyun salonu', '50 mini oyun oyna', 'games', 50, 25],
  ['a14', 'Sahnenin hâkimi', '15 Sahne Düellosu kazan', 'duels', 15, 25],
  ['a30', 'Yıldız avcısı', 'Oyun seviyelerinden 60 yıldız topla', 'gstars', 60, 40],
].map(([id, n, d, stat, t, stars]) => ({ id, n, d, stat, t, stars }));

export const DAILY = [
  { coins: 500 }, { snacks: 300 }, { stars: 5 }, { coins: 1500 }, { snacks: 800 }, { stars: 10 }, { egg: 'kristal' },
];

/** Mini oyunlar. fee ve top 1. seviyenin girişi ve en yüksek ödülü; left günlük hak (konserde tam ödüllü konser sayısı). */
export const GAME = {
  concert: { n: 'Konser', fee: 150, top: 700, left: 8 },
  quiz: { n: 'Fan Quiz', fee: 200, top: 900, left: 2 },
  mem: { n: 'Kart Eşleştirme', fee: 150, top: 700, left: 4 },
  catch: { n: 'Işık Yağmuru', fee: 150, top: 650, left: 4 },
  shadow: { n: 'Gölge Tahmini', fee: 150, top: 700, left: 3 },
  duel: { n: 'Sahne Düellosu', fee: 150, top: 700, left: 4 },
};
export const GAMES = Object.fromEntries(Object.entries(GAME).map(([k, g]) => [k, g.left]));
/** Her oyunun 20 seviyesi var. Her seviye girişi ve ödülü %20 büyütür. */
export const LEVELS = 20;
export const WHEEL = [
  { coins: 300, w: 22 }, { snacks: 200, w: 20 }, { stars: 2, w: 16 }, { coins: 1000, w: 13 }, { egg: 'caylak', w: 12 }, { snacks: 700, w: 9 }, { stars: 8, w: 6 }, { egg: 'kristal', w: 2 },
];
export const MOVES = ['Vokal', 'Dans', 'Rap'];
/** Her pazartesi sırayla değişen haftalık etkinlikler. */
export const FESTS = [
  { id: 'isik', n: 'Lightstick Festivali', d: 'Mini oyunlar iki kat ışık ve tteok kazandırır.' },
  { id: 'comeback', n: 'Comeback Haftası', d: 'Konserler iki kat ışık kazandırır.' },
  { id: 'kiraz', n: 'Kiraz Çiçeği Şenliği', d: 'Yuvaya konan yumurtalar %30 daha çabuk hazır olur.' },
  { id: 'odul', n: 'Ödül Sezonu', d: 'Turneler %50 fazla ışık kazandırır.' },
];
export const FEST_STEPS = [
  { p: 50, r: { coins: 1000 } }, { p: 120, r: { snacks: 800 } }, { p: 220, r: { stars: 10 } }, { p: 350, r: { egg: 'sahne' } }, { p: 550, r: { stars: 20 } }, { p: 800, r: { egg: 'fest' } },
];
