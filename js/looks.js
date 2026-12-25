// İdole özel görünümler. Biçim: "saç renk [tip:uç st:ön-tutam in:iç] göz lens:x sh:far lip:ruj işaretler acc:x pal:ana,ikinci,vurgu fit:günlük/sahne/comeback/gala"
// Saç renkleri ve dönem konseptleri idollerin bilinen görünümlerinden esinlenir; kıyafet kesimleri özgündür.
// half: iki yarım renk, hl: kalın röfle, in: iç katman, root: koyu dip, bang: kâkül (full/see/curtain/side/none)
import { IDOLS, GROUP, HAIR } from './data.js';

export const COLORS = { ...HAIR, k: '#2a2533', d: '#4a3029', b: '#7a4c34', l: '#b0794c', y: '#f3d28a', w: '#f7ead0', s: '#cfd6e6', p: '#f7a3bd', r: '#c93f45', u: '#4c7fd0', v: '#9a80d2', o: '#e9874a', g: '#74c9ae', n: '#8d7a6f', m: '#b8276a', e: '#a6dc48', a: '#a9b0c4', c: '#8c2f4b' };
const L = {
  'bts.rm': 'comma n soft lens:brown lip:nude acc:glasses pal:#5d7a5a,#efe6d2,#c98b4f fit:knit/blazer/hanbok/suit',
  'bts.jin': 'fringe b soft lens:brown lip:rose pal:#f3a6bd,#ffffff,#7fb4e6 fit:hoodie/blazer/military/royal',
  'bts.suga': 'wolf k cat lens:gray lip:nude acc:earring pal:#2c2f3d,#e9ecf4,#74c9ae fit:denim/track/leather/suit',
  'bts.jhope': 'curly d round lens:brown lip:rose acc:cap pal:#ff8a3d,#ffe15c,#3fae74 fit:overall/varsity/military/royal',
  'bts.jimin': 'curtain y cat lens:gray sh:pink lip:coral acc:earring pal:#e9d9f2,#8a78c8,#f4c84d fit:knit/leather/hanbok/royal',
  'bts.v': 'curly b soft lens:brown lip:rose mole acc:beret pal:#8a5a3c,#f1e4cc,#3f6b55 fit:knit/blazer/hanbok/suit',
  'bts.jungkook': 'wolf k round lens:brown lip:coral acc:earring mole pal:#262433,#8b5cc7,#d9dce8 fit:hoodie/track/leather/suit',
  'blackpink.jisoo': 'long k soft lens:brown sh:pink lip:red acc:pins pal:#c42f4d,#fff3f1,#f0c04a fit:knit/blazer/hanbok/gown',
  'blackpink.jennie': 'halfup d st:y cat lens:brown sh:brown lip:rose acc:bow pal:#25232e,#f7f2ea,#e75c86 fit:knit/blazer/leather/gown',
  'blackpink.rose': 'long y tip:w round lens:brown sh:pink lip:coral pal:#f8b8c6,#ffffff,#8a94b8 fit:denim/varsity/leather/gown',
  'blackpink.lisa': 'hime y cat lens:gray sh:gold lip:coral acc:earring pal:#ffd23f,#2b2934,#4fc3a1 fit:hoodie/track/military/royal',
  'twice.nayeon': 'pony b round lens:brown sh:peach lip:coral acc:ribbon pal:#8fd0f2,#ffffff,#ff7d8c fit:overall/sailor/dress/gown',
  'twice.jeongyeon': 'bob y soft lens:brown lip:rose pal:#9ed06a,#ffffff,#35506b fit:denim/varsity/military/suit',
  'twice.momo': 'hime k cat lens:gray sh:pink lip:rose pal:#ffb3cd,#2d2a3a,#ffffff fit:hoodie/track/leather/gown',
  'twice.sana': 'wavy p round lens:hazel sh:pink lip:rose gem acc:pins pal:#b9a0ea,#fff0f7,#ff8fb1 fit:knit/sailor/dress/gown',
  'twice.jihyo': 'wavy d round lens:brown sh:peach lip:red pal:#ff9a4d,#fff2dc,#b8324a fit:denim/blazer/dress/royal',
  'twice.mina': 'long k soft lens:brown sh:peach lip:rose mole pal:#6fd0c0,#ffffff,#28455c fit:knit/blazer/hanbok/gown',
  'twice.dahyun': 'bob s tip:u soft lens:blue lip:coral pal:#ffffff,#8fc4ff,#ffc94d fit:hoodie/sailor/dress/gown',
  'twice.chaeyoung': 'lob r round lens:brown lip:red mole acc:beret pal:#d8433f,#fff3e2,#33324a fit:overall/varsity/leather/gown',
  'twice.tzuyu': 'long d cat lens:brown sh:brown lip:rose pal:#3f63c8,#ffffff,#f1c75b fit:denim/blazer/hanbok/gown',
  'aespa.karina': 'long k st:u cat lens:gray sh:silver lip:rose mole gem pal:#4d5bd0,#dfe5ff,#25243a fit:hoodie/leather/dress/gown',
  'aespa.giselle': 'lob v tip:p cat lens:violet sh:violet lip:rose pal:#b06fd6,#2b2738,#d6f05a fit:denim/track/leather/gown',
  'aespa.winter': 'bob w round lens:blue sh:silver lip:coral stars pal:#a7d8f5,#ffffff,#6b7fd7 fit:knit/sailor/dress/gown',
  'aespa.ningning': 'bangs d round lens:hazel sh:gold lip:red pal:#e84f5f,#ffe8b8,#2c2a3b fit:hoodie/blazer/hanbok/royal',
  'ive.wonyoung': 'long k round lens:brown sh:pink lip:rose acc:ribbon gem pal:#ffb6d0,#ffffff,#f3c960 fit:knit/sailor/dress/gown',
  'ive.yujin': 'bangs k round lens:brown sh:peach lip:coral pal:#3e74d1,#ffffff,#ffb347 fit:varsity/blazer/military/royal',
  'ive.rei': 'twin p round lens:hazel sh:pink lip:coral stars acc:pins pal:#c9f0a8,#fff5fb,#ff9ac0 fit:overall/sailor/dress/gown',
  'ive.gaeul': 'lob d soft lens:brown lip:nude pal:#4a5270,#efe7da,#a53f52 fit:denim/leather/blazer/suit',
  'ive.liz': 'wavy y soft lens:blue sh:gold lip:rose pal:#9fd8cf,#ffffff,#f2b84b fit:knit/blazer/dress/gown',
  'ive.leeseo': 'halfup b round lens:brown lip:coral acc:bow pal:#ffd766,#ffffff,#6fa8e8 fit:overall/sailor/military/gown',
  'newjeans.minji': 'long k soft lens:brown lip:nude pal:#3565b5,#f7f7fa,#f4c542 fit:varsity/blazer/hanbok/gown',
  'newjeans.hanni': 'hime k round lens:brown lip:coral pal:#ff8fb0,#fffbe9,#53b7a0 fit:hoodie/sailor/dress/gown',
  'newjeans.danielle': 'wavy l round lens:hazel lip:rose freckle pal:#ffcf5a,#ffffff,#e8734a fit:overall/varsity/dress/gown',
  'newjeans.haerin': 'bangs k cat lens:green lip:nude acc:cat pal:#6fbf73,#ffffff,#3a3a4c fit:knit/track/hanbok/gown',
  'newjeans.hyein': 'braid d soft lens:brown lip:coral pal:#a5b8ff,#ffffff,#ff9966 fit:denim/sailor/military/gown',
  'lesserafim.sakura': 'bob p round lens:violet sh:pink lip:rose pal:#f58fb0,#33304a,#ffffff fit:knit/sailor/leather/gown',
  'lesserafim.chaewon': 'bob k cat lens:gray sh:silver lip:rose pal:#23242f,#d3dcea,#d94a5b fit:hoodie/leather/military/suit',
  'lesserafim.yunjin': 'wavy r cat lens:hazel sh:brown lip:red mole pal:#a9364a,#fbe9d8,#2f3247 fit:denim/varsity/leather/royal',
  'lesserafim.kazuha': 'bun k soft lens:brown sh:peach lip:rose pal:#a8c4e6,#ffffff,#3b4364 fit:knit/track/dress/gown',
  'lesserafim.eunchae': 'pony d round lens:brown lip:coral acc:pins pal:#ffd85a,#ffffff,#61b0e6 fit:overall/varsity/military/gown',
  'illit.yunah': 'long y round lens:blue sh:pink lip:coral pal:#bfe3ff,#ffffff,#ff9dbb fit:knit/sailor/dress/gown',
  'illit.minju': 'wavy k soft lens:hazel sh:pink lip:rose gem pal:#d7b8f3,#ffffff,#ffd36b fit:denim/blazer/dress/gown',
  'illit.moka': 'bob d round lens:brown lip:coral acc:ribbon pal:#ffb09c,#fff8ec,#79c2b0 fit:overall/sailor/dress/gown',
  'illit.wonhee': 'twin d round lens:brown lip:rose pal:#ff9fc0,#ffffff,#8ea9f0 fit:hoodie/varsity/hanbok/gown',
  'illit.iroha': 'bangs k cat lens:gray lip:nude pal:#4a4f76,#eef0ff,#ff8aa8 fit:knit/track/leather/gown',
  'itzy.yeji': 'pony o cat lens:hazel sh:gold lip:red pal:#e8533f,#2a2a35,#ffcb45 fit:track/varsity/leather/royal',
  'itzy.lia': 'wavy b soft lens:brown sh:pink lip:rose pal:#f5c2d6,#ffffff,#9a86d6 fit:knit/blazer/dress/gown',
  'itzy.ryujin': 'bob k tip:u cat lens:gray lip:nude acc:earring pal:#3d78d8,#22232e,#ffffff fit:hoodie/leather/military/suit',
  'itzy.chaeryeong': 'halfup r cat lens:brown sh:peach lip:coral pal:#ff8f5c,#fff4e6,#53406b fit:denim/sailor/dress/gown',
  'itzy.yuna': 'long d tip:l round lens:hazel sh:pink lip:rose gem pal:#ff6fa3,#ffffff,#5ed0e0 fit:hoodie/track/dress/gown',
  'redvelvet.irene': 'long k cat lens:brown sh:pink lip:red pal:#e75a87,#fff2f4,#efc75e fit:knit/blazer/hanbok/gown',
  'redvelvet.seulgi': 'bangs o cat lens:brown sh:gold lip:coral pal:#f6b73c,#3a3044,#ffffff fit:denim/leather/military/gown',
  'redvelvet.wendy': 'bob y round lens:blue sh:silver lip:rose pal:#5f9de8,#ffffff,#ffc3d2 fit:knit/sailor/dress/gown',
  'redvelvet.joy': 'wavy r round lens:brown sh:peach lip:red pal:#4fb079,#fff7dc,#e8504a fit:overall/blazer/dress/gown',
  'redvelvet.yeri': 'halfup v round lens:violet sh:violet lip:rose stars pal:#a689e6,#fff6ff,#ffd65c fit:hoodie/varsity/leather/gown',
  'idle.miyeon': 'long d round lens:brown sh:pink lip:rose gem pal:#ffa9c6,#ffffff,#d9b04c fit:knit/blazer/dress/gown',
  'idle.minnie': 'hime k cat lens:gray sh:violet lip:red pal:#5b3f86,#efe5fb,#e14f74 fit:denim/leather/hanbok/gown',
  'idle.soyeon': 'twin r tip:y cat lens:hazel sh:gold lip:red pal:#26242f,#ff5c4f,#ffd34d fit:track/varsity/leather/royal',
  'idle.yuqi': 'lob y cat lens:blue sh:brown lip:coral pal:#4a8a6e,#fff0d2,#e8763c fit:hoodie/track/military/suit',
  'idle.shuhua': 'long k soft lens:brown lip:rose mole pal:#8db7e8,#ffffff,#c93f58 fit:overall/sailor/hanbok/gown',
  'nmixx.haewon': 'long k soft lens:brown sh:pink lip:coral pal:#58b8e0,#ffffff,#ff7f7f fit:hoodie/varsity/military/gown',
  'nmixx.sullyoon': 'wavy d round lens:hazel sh:pink lip:rose gem pal:#c6b2f5,#ffffff,#ffc75f fit:knit/sailor/dress/gown',
  'nmixx.lily': 'curlylong l round lens:blue freckle lip:rose pal:#f27c53,#fff1df,#4a6da8 fit:denim/leather/dress/royal',
  'nmixx.bae': 'halfup p round lens:hazel sh:pink lip:coral pal:#ff8fc0,#ffffff,#73d0b5 fit:overall/sailor/dress/gown',
  'nmixx.jiwoo': 'bob d tip:o cat lens:brown lip:coral pal:#ff9d3f,#2f3044,#ffffff fit:hoodie/track/leather/royal',
  'nmixx.kyujin': 'bun k round lens:brown lip:rose acc:pins pal:#7ddb9d,#ffffff,#5a5fc0 fit:track/varsity/military/gown',
  'babymonster.ahyeon': 'wavy k cat lens:gray sh:brown lip:rose pal:#d23b46,#262530,#f4e6d8 fit:hoodie/leather/military/royal',
  'babymonster.pharita': 'long d round lens:hazel sh:pink lip:rose pal:#f7c4d0,#ffffff,#b84a63 fit:knit/blazer/dress/gown',
  'babymonster.ruka': 'bob k st:r cat lens:gray lip:red pal:#2a2833,#d9414b,#dfe3ee fit:track/leather/military/suit',
  'katseye.manon': 'curlylong d soft lens:brown skin:deep lip:rose pal:#f28a4b,#fff0d9,#6b4bb0 fit:denim/varsity/dress/gown',
  'katseye.lara': 'long k cat lens:hazel skin:tan sh:gold lip:red pal:#b8324f,#ffe2b8,#2d2b45 fit:hoodie/leather/hanbok/royal',
  'katseye.daniela': 'curlylong b round lens:brown sh:gold lip:red pal:#ff6a55,#fff3e0,#3d5fb0 fit:overall/track/dress/gown',
  'katseye.sophia': 'long d round lens:brown sh:pink lip:rose pal:#ff8fb7,#ffffff,#7a6ad0 fit:knit/blazer/dress/gown',
  'katseye.megan': 'lob o cat lens:hazel lip:coral pal:#76cfa8,#ffffff,#ff8748 fit:hoodie/track/leather/gown',
  'katseye.yoonchae': 'hime k round lens:gray lip:coral pal:#9cc3ff,#ffffff,#ff94ae fit:denim/sailor/military/gown',
  'skz.bangchan': 'curly w soft lens:brown lip:nude dimple pal:#23222c,#d64545,#eceef5 fit:hoodie/track/leather/suit',
  'skz.leeknow': 'curtain b cat lens:hazel lip:rose acc:cat pal:#6f8fd8,#ffffff,#2f3148 fit:knit/blazer/military/suit',
  'skz.changbin': 'updo k cat lens:brown lip:nude pal:#1f2029,#e0a43a,#d9dbe6 fit:hoodie/varsity/leather/royal',
  'skz.hyunjin': 'longm k soft lens:gray sh:pink lip:red mole acc:earring pal:#a72f3f,#fdf1e4,#24222c fit:knit/leather/hanbok/royal',
  'skz.han': 'fringe b round lens:brown lip:coral acc:phones pal:#5c86d6,#ffe38a,#ffffff fit:hoodie/varsity/military/suit',
  'skz.felix': 'longm w cat lens:blue sh:gold lip:rose freckle pal:#ffd873,#ffffff,#7f9bea fit:denim/blazer/leather/royal',
  'skz.seungmin': 'comma d soft lens:brown lip:nude pal:#89b6e3,#ffffff,#e9b04a fit:knit/blazer/military/suit',
  'skz.in': 'curtain s cat lens:gray lip:coral pal:#c3a9ee,#2f3042,#ffffff fit:overall/track/leather/suit',
  'txt.yeonjun': 'wolf p cat lens:gray sh:pink lip:rose acc:earring pal:#ff7fa4,#262531,#ffe27a fit:denim/leather/military/royal',
  'txt.soobin': 'fringe k round lens:brown lip:coral dimple pal:#a7cdf5,#ffffff,#5b6fc2 fit:hoodie/blazer/hanbok/royal',
  'txt.beomgyu': 'longm b soft lens:brown lip:rose pal:#8a6bc9,#f3e8d5,#46a68c fit:knit/varsity/leather/suit',
  'txt.taehyun': 'comma r round lens:brown lip:coral pal:#e2564c,#fff4e3,#33405f fit:denim/track/military/suit',
  'txt.hueningkai': 'curly y round lens:hazel lip:coral pal:#7bd1c2,#fff7d6,#f28a63 fit:overall/varsity/hanbok/royal',
  'enhypen.jungwon': 'fringe k cat lens:brown lip:coral dimple pal:#5b79c9,#ffffff,#e6b252 fit:hoodie/blazer/hanbok/suit',
  'enhypen.heeseung': 'comma p soft lens:brown lip:rose pal:#c99bd9,#2a2935,#ffffff fit:knit/track/leather/suit',
  'enhypen.jay': 'updo y cat lens:gray lip:nude acc:earring pal:#26262f,#c43c4d,#e6c169 fit:denim/leather/military/royal',
  'enhypen.jake': 'curly b soft lens:brown lip:rose pal:#4d9a7f,#fff3df,#31405f fit:hoodie/varsity/leather/suit',
  'enhypen.sunghoon': 'comma k cat lens:gray lip:rose mole pal:#a9c8ea,#ffffff,#2b3049 fit:knit/blazer/military/royal',
  'enhypen.sunoo': 'fringe o round lens:hazel sh:peach lip:coral pal:#ffc55c,#ffffff,#ff8f8f fit:overall/blazer/hanbok/suit',
  'enhypen.niki': 'wolf k tip:s cat lens:gray lip:nude pal:#22212b,#5ea0ff,#e9ebf5 fit:track/varsity/leather/suit',
  'ateez.hongjoong': 'wolf r tip:o cat lens:hazel sh:gold lip:rose acc:earring pal:#c4483e,#24232d,#eec35b fit:denim/leather/military/royal',
  'ateez.seonghwa': 'curtain k cat lens:gray sh:brown lip:rose pal:#1f2130,#b9c2de,#8c3247 fit:knit/blazer/leather/royal',
  'ateez.yunho': 'fringe b round lens:brown lip:coral pal:#5a8de0,#ffffff,#ffb84d fit:hoodie/varsity/military/suit',
  'ateez.yeosang': 'curtain y soft lens:blue lip:rose pal:#9ad0d8,#ffffff,#43557f fit:knit/blazer/hanbok/royal',
  'ateez.san': 'updo k cat lens:gray sh:brown lip:rose dimple pal:#7a2639,#222230,#e1b85a fit:track/leather/hanbok/suit',
  'ateez.mingi': 'updo r cat lens:brown lip:nude pal:#ee7a3c,#2a2a34,#f7f0df fit:hoodie/varsity/leather/suit',
  'ateez.wooyoung': 'wolf v cat lens:violet lip:rose mole pal:#7a55b5,#f2e8ff,#27263a fit:denim/track/leather/royal',
  'ateez.jongho': 'comma d soft lens:brown lip:nude pal:#4b6a57,#f3ead7,#c8893f fit:knit/blazer/military/suit',
  'seventeen.scoups': 'updo k round lens:brown lip:rose pal:#a93a45,#22232e,#efe6d6 fit:hoodie/varsity/leather/suit',
  'seventeen.jeonghan': 'longm y soft lens:hazel lip:rose pal:#e4d3f3,#ffffff,#9ab6e8 fit:knit/blazer/hanbok/royal',
  'seventeen.joshua': 'curtain l round lens:brown lip:coral pal:#f4b9c4,#ffffff,#7a9ad6 fit:denim/blazer/military/suit',
  'seventeen.hoshi': 'fringe s cat lens:gray lip:coral pal:#ff9233,#23222b,#ffffff fit:track/varsity/leather/royal',
  'seventeen.wonwoo': 'comma k soft lens:brown lip:nude acc:glasses pal:#4d5d87,#eee8dc,#8c98b5 fit:knit/blazer/leather/suit',
  'seventeen.woozi': 'fringe p round lens:gray lip:rose pal:#f79ab5,#ffffff,#46507a fit:hoodie/track/military/suit',
  'seventeen.mingyu': 'updo d round lens:brown lip:rose mole pal:#3f6fb5,#ffffff,#d6a54c fit:denim/varsity/leather/suit',
  'seventeen.the8': 'wolf r cat lens:gray lip:rose acc:earring pal:#2f6a63,#efe3cb,#c34a3a fit:knit/leather/hanbok/royal',
  'seventeen.dk': 'curtain b round lens:brown lip:coral pal:#f3b340,#ffffff,#4a7bc2 fit:overall/varsity/military/suit',
  'seventeen.vernon': 'curly l soft lens:hazel lip:nude acc:cap pal:#6d8f5b,#f0ead9,#3a3c4c fit:hoodie/track/leather/suit',
  'riize.wonbin': 'longm k soft lens:brown lip:rose pal:#d98a3f,#fdf4e3,#2b3350 fit:denim/leather/hanbok/royal',
  'riize.anton': 'curly d round lens:brown lip:coral pal:#5a9bd8,#ffffff,#f3b04a fit:knit/varsity/military/suit',
  'zb1.zhanghao': 'curtain k soft lens:hazel sh:pink lip:rose pal:#f2a5bb,#ffffff,#6a86d8 fit:knit/blazer/hanbok/royal',
  'zb1.sunghanbin': 'fringe b round lens:brown lip:coral dimple pal:#6aa3ea,#ffffff,#ffcf5c fit:hoodie/varsity/military/royal',
  'exo.baekhyun': 'fringe s round lens:gray lip:coral mole pal:#d9dfee,#2b2f45,#7aa7e8 fit:hoodie/blazer/leather/suit',
  'exo.kai': 'comma k cat lens:brown lip:nude pal:#26262f,#b98f55,#f3ede1 fit:knit/leather/hanbok/suit',
  'bigbang.gdragon': 'wolf o tip:y cat lens:gray sh:gold lip:rose acc:ribbon pal:#e8c33a,#1f1f28,#e3567a fit:denim/leather/hanbok/royal',
  'shinee.taemin': 'longm s cat lens:gray sh:silver lip:rose pal:#cfd3e8,#24242f,#8f6fd0 fit:knit/leather/hanbok/royal',
  'shinee.jonghyun': 'updo y root:d round lens:brown lip:rose acc:earring pal:#5fc3bb,#fdf6e6,#26324f fit:knit/denim/leather/suit',
  'astro.moonbin': 'part k in:u cat lens:gray lip:rose pal:#6f7fd6,#f4f1ff,#23233a fit:hoodie/varsity/hanbok/royal',
  'mamamoo.hwasa': 'wavy k cat lens:brown sh:brown lip:red pal:#7c2a3d,#f3dfc9,#26242d fit:denim/leather/hanbok/gown',
  'snsd.taeyeon': 'long y soft lens:blue sh:silver lip:rose pal:#c7b6ee,#ffffff,#f2a7bf fit:knit/blazer/dress/gown',
  'snsd.yoona': 'wavy d round lens:brown sh:peach lip:coral pal:#8fcf9f,#ffffff,#f0b95a fit:denim/sailor/dress/gown',
  'lngshot.ohyul': 'longm d hl:n soft lens:brown lip:nude tall pal:#5a6f8c,#f1ece2,#c98b4f fit:denim/varsity/leather/suit',
  'lngshot.ryul': 'spiky k hl:w cat lens:gray lip:nude acc:earring pal:#23242e,#e9ecf4,#3b6fd4 fit:hoodie/track/leather/suit',
  'lngshot.woojin': 'part k in:u round lens:brown lip:coral acc:beanie pal:#b8433a,#f4eee0,#2c3350 fit:puffer/varsity/leather/royal',
  'lngshot.louis': 'curly l root:d round lens:hazel lip:rose acc:phones pal:#e0a93a,#ffffff,#3f7a68 fit:hoodie/denim/leather/royal',
};
const X = { // araştırmayla güncellenen saçlar: "saç renk ek ek"
  'bts.rm': 'comma s', 'bts.jin': 'fringe p', 'bts.suga': 'longm w root:n', 'bts.jhope': 'curly r', 'bts.jimin': 'curtain y in:p tip:p', 'bts.v': 'wolf g tip:u', 'bts.jungkook': 'part k',
  'blackpink.jisoo': 'halfup k bang:full', 'blackpink.jennie': 'wavy d st:y bang:side', 'blackpink.rose': 'slick w', 'blackpink.lisa': 'hime y root:n',
  'twice.nayeon': 'lowpony b', 'twice.momo': 'hime k in:p', 'twice.sana': 'wavy p root:r', 'twice.dahyun': 'bob v', 'twice.chaeyoung': 'lob o', 'twice.jihyo': 'curlylong d bang:side', 'twice.mina': 'long k bang:side', 'twice.tzuyu': 'slick d',
  'redvelvet.irene': 'long d tip:p', 'redvelvet.yeri': 'spacebuns v', 'itzy.ryujin': 'bob k half:y', 'itzy.yuna': 'long y bang:side', 'itzy.lia': 'wavy b bang:see',
  'skz.bangchan': 'curly s', 'skz.han': 'fringe b hl:y', 'skz.hyunjin': 'longm k hl:s', 'skz.felix': 'mullet w', 'skz.in': 'curtain g tip:u', 'skz.changbin': 'updo k', 'skz.seungmin': 'part d',
  'ateez.wooyoung': 'wolf k half:w', 'ateez.jongho': 'comma m', 'ateez.hongjoong': 'mullet r', 'ateez.san': 'updo k st:s', 'ateez.mingi': 'spiky o', 'ateez.yunho': 'updo u',
  'txt.yeonjun': 'wolf u', 'txt.soobin': 'bowl k', 'txt.beomgyu': 'mullet b', 'txt.taehyun': 'part r', 'enhypen.heeseung': 'comma r', 'enhypen.jungwon': 'bowl a', 'enhypen.jay': 'spiky y root:k', 'enhypen.sunghoon': 'comma a', 'enhypen.niki': 'mullet k in:u',
  'seventeen.mingyu': 'updo o', 'seventeen.the8': 'mullet y root:d', 'seventeen.hoshi': 'fringe u', 'seventeen.wonwoo': 'comma k', 'seventeen.scoups': 'updo k', 'seventeen.woozi': 'bowl p', 'seventeen.jun': 'longm d', 'seventeen.seungkwan': 'comma o', 'seventeen.dino': 'spiky k hl:v',
  'aespa.ningning': 'halfup w bang:see', 'aespa.winter': 'bob y tip:s', 'aespa.karina': 'long k in:u bang:side', 'aespa.giselle': 'lob v in:p',
  'ive.yujin': 'lob k', 'ive.liz': 'wavy y bang:see', 'ive.wonyoung': 'long k bang:none', 'newjeans.minji': 'long k bang:curtain', 'newjeans.hyein': 'braid d', 'newjeans.haerin': 'bangs d',
  'lesserafim.sakura': 'lob p bang:see', 'lesserafim.eunchae': 'spacebuns d', 'katseye.yoonchae': 'hime w', 'katseye.lara': 'long k hl:y', 'katseye.sophia': 'wavy k tip:y', 'katseye.megan': 'lob o half:k',
  'idle.soyeon': 'twin r half:y', 'idle.miyeon': 'side d', 'idle.shuhua': 'long k bang:see', 'babymonster.ruka': 'bob k hl:r', 'babymonster.rora': 'hime d', 'babymonster.asa': 'spacebuns a tip:v', 'babymonster.rami': 'curlylong l bang:full', 'babymonster.chiquita': 'twin l', 'babymonster.ahyeon': 'slick k',
  '2ne1.dara': 'apple k tip:p', '2ne1.cl': 'slick y', '2ne1.bom': 'wavy r bang:full', '2ne1.minzy': 'bob k st:v', 'bigbang.gdragon': 'mullet o tip:y', 'bigbang.taeyang': 'spiky k', 'bigbang.daesung': 'part y',
  'nct127.taeyong': 'spiky g', 'nct127.yuta': 'longm e', 'nct127.doyoung': 'curtain w', 'nct127.jungwoo': 'fringe y', 'nct127.mark': 'curly d', 'nct127.haechan': 'wolf l', 'nct127.jaehyun': 'part b', 'nct127.johnny': 'longm d hl:l',
  'nctdream.mark': 'curly d', 'nctdream.haechan': 'wolf l', 'nctdream.jaemin': 'part p', 'nctdream.jeno': 'part s', 'nctdream.renjun': 'comma l', 'nctdream.chenle': 'bowl y', 'nctdream.jisung': 'curtain u', 'wayv.ten': 'longm k in:r',
  'shinee.key': 'spiky y half:m', 'shinee.onew': 'bowl b', 'shinee.minho': 'fringe k', 'shinee.taemin': 'longm s', 'exo.baekhyun': 'fringe s', 'exo.kai': 'comma n', 'exo.chanyeol': 'spiky r', 'exo.sehun': 'updo v', 'exo.suho': 'comma d', 'exo.do': 'bowl d',
  'mamamoo.moonbyul': 'bob a', 'mamamoo.solar': 'slick b', 'mamamoo.wheein': 'bob d tip:g', 'mamamoo.hwasa': 'curlylong k', 'snsd.taeyeon': 'long y bang:see', 'snsd.hyoyeon': 'pony w', 'snsd.sunny': 'bob o', 'snsd.tiffany': 'wavy m', 'snsd.sooyoung': 'side d tip:l', 'snsd.yuri': 'slick k in:r', 'snsd.seohyun': 'lowpony k',
  'dreamcatcher.jiu': 'long p', 'dreamcatcher.siyeon': 'bob a tip:u', 'zb1.ricky': 'longm y root:k', 'zb1.kimtaerae': 'curly n', 'riize.anton': 'curly d hl:l', 'riize.shotaro': 'bowl b hl:y',
  'redvelvet.wendy': 'bob y in:p',
  'redvelvet.joy': 'side r',
  'zb1.zhanghao': 'curtain d',
  'idle.minnie': 'hime k in:v',
  'nmixx.kyujin': 'bun k bang:see',
  'nmixx.sullyoon': 'wavy d bang:see',
  'seventeen.dk': 'curtain b hl:l',
};
// Grupların tanınan dönem konseptleri; üyelere sırayla dağıtılır
const CON = { bts: ['disco', 'hanbok', 'tweed', 'military'], blackpink: ['hanbok', 'tweed', 'leather', 'racer'], twice: ['cheer', 'disco', 'dress', 'tweed'], skz: ['chef', 'hanbok', 'trench', 'racer'], ateez: ['pirate', 'hanbok', 'cyber', 'leather'], aespa: ['cyber', 'racer', 'leather'], lesserafim: ['racer', 'leather', 'jersey'], newjeans: ['jersey', 'cheer', 'hanbok', 'flannel'], ive: ['tweed', 'dress', 'cheer', 'sailor'], itzy: ['racer', 'cheer', 'cyber'], redvelvet: ['cheer', 'disco', 'tweed', 'dress'], snsd: ['military', 'cheer', 'sailor', 'disco'], exo: ['varsity', 'cyber', 'leather', 'military'], '2ne1': ['military', 'cyber', 'leather', 'disco'], bigbang: ['hanbok', 'military', 'disco'], seventeen: ['disco', 'tweed', 'jersey', 'hanbok', 'pirate'], txt: ['blazer', 'racer', 'tweed', 'trench'], enhypen: ['racer', 'royal', 'leather', 'tweed'], nct127: ['racer', 'cyber', 'jersey', 'chef'], nctdream: ['jersey', 'racer', 'varsity', 'disco'], shinee: ['tweed', 'military', 'disco', 'cyber'], illit: ['tweed', 'cheer', 'dress', 'sailor'], gfriend: ['sailor', 'cheer', 'dress'], dreamcatcher: ['leather', 'cyber', 'pirate', 'military'], idle: ['hanbok', 'leather', 'disco', 'pirate'], babymonster: ['racer', 'leather', 'cyber', 'varsity'], katseye: ['disco', 'racer', 'cheer', 'leather'], suju: ['tweed', 'disco', 'trench', 'military'], lngshot: ['varsity', 'jersey', 'trench', 'racer'], qwer: ['sailor', 'leather', 'cheer'] };
const MORE = { f: ['cheer', 'tweed', 'disco', 'racer', 'dress', 'cyber', 'jersey', 'leather', 'hanbok', 'military'], m: ['disco', 'racer', 'cyber', 'pirate', 'tweed', 'trench', 'jersey', 'hanbok', 'leather', 'military'] };
const STY = { f: ['long', 'bangs', 'wavy', 'curlylong', 'bob', 'lob', 'pony', 'twin', 'braid', 'bun', 'halfup', 'hime', 'spacebuns', 'lowpony', 'slick', 'side'], m: ['fringe', 'curtain', 'comma', 'updo', 'curly', 'wolf', 'longm', 'bowl', 'spiky', 'mullet', 'part'] };
const MAIN = ['#e8566a', '#3f74cf', '#f4b63f', '#4fae86', '#9a7ad6', '#ff8f5c', '#5cc3d6', '#f28bb2', '#2f3350', '#a7cf5a', '#b8324f', '#7fa6ee', '#d98a3f', '#c9b2f0'];
const DAY = ['hoodie', 'knit', 'denim', 'overall', 'puffer', 'flannel', 'jersey'], ACC = { f: [null, 'pins', 'beret', 'choker', 'bow', 'cap', 'flower', 'glasses', 'ribbon', 'phones', 'beanie', 'shades'], m: [null, 'earring', 'cap', 'bandana', 'glasses', 'beanie', 'phones', 'shades', 'choker'] };
const PALS = ['#ffffff,#33405f', '#fff1dc,#c9503f', '#2b2b38,#f2c14e', '#ffffff,#f28ba8', '#f3e6cf,#3f7a68', '#23243a,#8fd0ea', '#ffffff,#8a74cf', '#ffe9b8,#d9643c'];
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const pick = (a, n) => a[(n >>> 0) % a.length];
const parse = (t) => { const o = {}; for (const x of t) { const [a, b] = x.split(':'); o[a] = b ?? 1; } return o; };
/** Herkesi bir kez dağıtır: grupta aynı saç, kadroda aynı saç+renk+efekt birleşimi en aza iner. */
const LATE = new Set(['lngshot', 'shinee.jonghyun', 'astro.moonbin']); // sonradan eklenen, elle tasarlanan gruplar: eski idollerin saçını değiştirmesin
let ALL;
function build() {
  const out = {}, used = {}, bump = (k) => { used[k] = (used[k] ?? 0) + 1; }, n = (k) => used[k] ?? 0;
  const mark = (g, o) => { const fx = ['half', 'hl', 'in', 'tip', 'root', 'st', 'bang'].map((k) => o[k] ?? '').join(); bump(`${o.style}${o.color}${fx}`); bump(`${o.style}${o.color}`); bump(g + o.style); bump(g + '#' + o.color); };
  for (const k in IDOLS) if (L[k] || X[k]) { const t = L[k]?.split(' ') ?? [], x = X[k]?.split(' '), o = parse(t.slice(2)); if (x) for (const q of ['tip', 'st', 'in']) delete o[q]; Object.assign(o, x && parse(x.slice(2)), { style: (x ?? t)[0], color: (x ?? t)[1], cur: !!L[k] }); out[k] = o; if (!LATE.has(IDOLS[k].group) && !LATE.has(k)) mark(IDOLS[k].group, o); }
  for (const k in IDOLS) { if (out[k]) continue; const m = IDOLS[k], h = hash(k), S = STY['abcdef'.includes(m.style) ? 'f' : 'm'], fem = S === STY.f; let best, bs = 1e9;
    S.forEach((style, i) => { [m.hair, m.hair, m.hair, ...'kdblyapru'].forEach((color, j) => { [{}, { hl: 'y' }, { in: 'pvur'[(h >>> 3) % 4] }, { tip: 'pgvo'[(h >>> 5) % 4] }, { half: 'wrk'[(h >>> 7) % 3] }, { root: 'k' }, { bang: 'side' }, { bang: 'full' }].forEach((e, f) => {
      if (Object.values(e)[0] === color || (e.root && 'kd'.includes(color)) || (e.bang && !fem) || (e.bang && ['bob', 'hime', 'slick', 'side'].includes(style))) return;
      const o = { style, color, ...e }, fx = ['half', 'hl', 'in', 'tip', 'root', 'st', 'bang'].map((q) => o[q] ?? '').join();
      const s = n(`${style}${color}${fx}`) * 40 + n(`${style}${color}`) * 9 + n(m.group + style) * 14 + n(m.group + '#' + color) * 4 + (j > 2 ? 7 : 0) + (f ? 3 + (f === 4 ? 5 : 0) : 0) + (hash(k + i + color + f) % 100) / 25; if (s < bs) { bs = s; best = o; } }); }); });
    out[k] = best; mark(m.group, best); }
  return out;
}
const tint = (hex, h) => { const n = parseInt(hex.slice(1), 16), f = 1 + (((h >>> 8) % 21) - 10) / 110, w = (((h >>> 14) % 13) - 6) * 1.2; return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.max(0, Math.min(255, Math.round(v * f + (i === 0 ? w : i === 2 ? -w : 0)))).toString(16).padStart(2, '0')).join(''); };
const memo = {};
// Buğday tenli idoller. Listede olmayanlar açık tenlidir, ten rastgele seçilmez.
const WARM = new Set(('exo.kai mamamoo.hwasa seventeen.mingyu nct127.haechan nctdream.haechan nct127.johnny snsd.yuri snsd.hyoyeon ' +
  'bigbang.taeyang monstax.shownu kiof.natty katseye.daniela katseye.sophia ateez.san bts.rm').split(' '));
export function lookOf(key) {
  if (memo[key]) return memo[key];
  const m = IDOLS[key], h = hash(key), fem = 'abcdef'.includes(m.style), S = fem ? 'f' : 'm', o = (ALL ??= build())[key], g = GROUP[m.group], no = g.members.findIndex((x) => x.key === key), gh = hash(m.group);
  const con = CON[m.group] ?? [0, 3, 7].map((d) => MORE[S][(gh + d) % 10]), fit = o.fit?.split('/') ?? [DAY[(gh + no * 3) % 7], con[(no + 1) % con.length], '', no % 2 ? (fem ? 'gown' : 'suit') : 'royal']; fit[2] = con[no % con.length]; if (fit[1] === fit[2]) fit[1] = ['blazer', 'varsity', 'track'][h % 3];
  if (fit[1] === fit[2]) fit[1] = 'denim';
  const main = MAIN[(gh + no * 3) % 14], pal = o.pal?.split(',') ?? [main, ...PALS[(h >>> 5) % 8].split(',')], r = (n, a, b) => a + ((((h >>> n) ^ (h >>> (n + 9))) & 63) / 63) * (b - a);
  return (memo[key] = {
    fem, seed: h, no: no + 1, style: o.style, hair: tint(COLORS[o.color], h), tip: COLORS[o.tip], streak: COLORS[o.st], half: COLORS[o.half], hl: COLORS[o.hl], inner: COLORS[o.in], root: COLORS[o.root], bang: o.bang, sig: [o.style, o.color, ...['half', 'hl', 'in', 'tip', 'root', 'st', 'bang'].map((k) => o[k] ?? '')].join('|'),
    eye: o.cat ? (h & 8 ? 'cat' : 'sharp') : o.soft ? (h & 8 ? 'soft' : 'sleepy') : o.round ? 'round' : pick(['round', 'cat', 'soft', 'sharp', 'sleepy'], h >>> 4), lens: o.lens ?? pick(['brown', 'brown', 'hazel', 'gray'], h >>> 7),
    shadow: o.sh ?? (fem ? pick(['pink', 'peach', 'gold', 'brown', 'violet'], h >>> 9) : null), lip: o.lip ?? pick(['coral', 'rose', 'nude'], h >>> 11), skin: o.skin ?? (WARM.has(key) ? 'warm' : 'fair'),
    face: { s: r(1, 0.92, 1.1), gap: r(4, 0.335, 0.385), y: r(7, -0.025, 0.02), m: r(10, -0.02, 0.025), brow: (h >>> 12) % 4, bw: r(2, 0.75, 1.3), lid: (h >>> 16) % 3 > 0, w: r(5, 0.965, 1.035), blush: pick(['#ff6f7d', '#ff8a5c', '#f57bb0'], h >>> 18) }, tall: o.tall ? 1.06 : r(3, 0.95, 1.05),
    freckle: o.freckle ?? (!o.cur && h % 17 === 0), mole: o.mole ?? (!o.cur && h % 7 === 0), dimple: o.dimple, gem: o.gem, stars: o.stars, acc: o.acc ?? (o.cur ? null : ACC[S][(gh + no * 5) % ACC[S].length]), pal, fit, mouth: (h >>> 6) % 4,
  });
}
