// Her grubun dört gerçek dönemi. Sıra RAR ile aynıdır: Günlük, Sahne, Comeback, Ödül Gecesi.
// Satır: "şarkı · yıl | kalıp:renkler+ayrıntı kalıp:renkler ..." Üyeler dönemin kıyafetlerini sırayla paylaşır.
// Renk harfleri: ana kumaş, ikinci parça, vurgu. Kaynak ve güven notları dev/referanslar.md içinde.
export const INK = { k: '24222c', w: 'fffaf4', r: 'c93240', n: '27325a', b: '4c7fd0', s: 'a9d3f2', p: 'f6a6c1', h: 'ea4f93', y: 'f6cf4f', o: 'ee8540', g: '3f9a6b', m: '8fd8c0', v: '8a6fd0', l: 'c9b2f0', t: 'c9a477', c: 'f3e6cf', e: '8d93a5', i: 'd4dbea', d: 'd9a43b', u: '7c2a3d', j: '5b7ba6', z: '6b7350', f: '6d4a38', q: '2f8f9d' };
const FLAG = { x: 'crystals', l: 'lace', g: 'gloves', s: 'stripe', f: 'flower', d: 'diadem', t: 'stars', j: 'jewel', h: 'shorts' };
const ACC = { cap: 'cap', shade: 'shades', bow: 'bow', rib: 'ribbon', ear: 'earring', chok: 'choker', beanie: 'beanie', beret: 'beret', pins: 'pins', band: 'bandana' };
const T = `
snsd
Gee · 2009|jersey:wyh jersey:wgp jersey:whg jersey:wrb jersey:wbk jersey:woy
Genie · 2009|military:wwd+h@cap military:wwb+h military:wwr+h@cap military:wwd+h
I Got A Boy · 2013|varsity:hky jersey:wrk@beanie bomber:gyk@cap track:kph flannel:ryk hoodie:wkh@cap
The Boys · 2011|dress:kkd+x leather:kki dress:kui+l dress:kkr+x tux:kkd+x
exo
Love Me Right · 2015|jersey:wkr+s varsity:rwk jersey:kwr varsity:kwi
Growl · 2013|blazer:ewn varsity:ewu blazer:ewu@cap blazer:nwe
Tempo · 2018|leather:krw racer:rkw leather:kwr racer:krw bomber:wkr
Love Shot · 2018|suit:rkd tux:kwr suit:kkr suit:ukd tux:kkd+f
got7
Just Right · 2015|jersey:ywg+s denim:jyr jersey:wsr@cap overall:jwy hoodie:gwy
Hard Carry · 2016|leather:kwi bomber:kke trench:kwr denim:kwk
You Are · 2017|denim:jws knit:nws denim:nsw trench:nws
NOT BY THE MOON · 2020|suit:wwi tux:wkd+f suit:kwi+x suit:wkk
mamamoo
You’re the best · 2016|dress:kwr varsity:ukw dress:rwk blazer:kwr
HIP · 2019|racer:rkw jersey:ykw+h cyber:rkk racer:kry
gogobebe · 2019|dress:rrd blazer:pww denim:pwr jersey:pwh+h
Starry Night · 2018|leather:kkd+x disco:kjd+x leather:dkj+x denim:kwd+x
redvelvet
Russian Roulette · 2016|jersey:wrr+h cheer:wrp jersey:wnr+h knit:kur+s jersey:wpr+h
Red Flavor · 2017|overall:jwr cheer:rwy denim:jry jersey:wrg+h dress:rwg
Psycho · 2019|dress:kkr+l dress:vkd+l tweed:ukd dress:ekk+l dress:rkd+l
Feel My Rhythm · 2022|gown:wwd+j gown:skw+l gown:pwd+f gown:kwi+j gown:wsi+d
monstax
Shoot Out · 2018|denim:zkc leather:fkc trench:gkc bomber:zkt knit:kcg
Beautiful Liar · 2023|military:kik+x tweed:kiw+x@beret leather:kki racer:kik+x
Love Killa · 2020|suit:rkk leather:rkr suit:krr tux:rkk
GAMBLER · 2021|tux:kwk tux:kkw+f tux:wkk tux:kwd
bts
Dynamite · 2020|knit:swp denim:pwj blazer:ows disco:owk+x blazer:sws disco:wog
Butter · 2021|track:ywk@cap track:rwy tux:kwk track:gwy tux:kky
IDOL · 2018|hanbok:rwd suit:ypb hanbok:bwr disco:ogy tweed:rgd suit:pbw
Black Swan · 2020|suit:kkk+l suit:kwk tux:kki+f suit:ekk
twice
TT · 2016|cheer:rwr dress:sww+h pirate:rkd cheer:swp dress:wwp+d
What is Love? · 2018|dress:nwr dress:rwd dress:wwd+f sailor:nwr dress:ywb
FANCY · 2019|dress:kkh+x racer:kvi leather:kky+x dress:hkk+x cheer:nky
Feel Special · 2019|gown:ddw+x gown:wwd+j dress:dwd+x gown:kkd+x gown:wdd+f
blackpink
Lovesick Girls · 2020|denim:jrw jersey:wjr+h knit:ryb denim:kwp
DDU-DU DDU-DU · 2018|tweed:kwp+x dress:hki+x leather:kpw+g cyber:ikh
How You Like That · 2020|hanbok:kpk hanbok:wkp hanbok:pkw hanbok:kwr
Pink Venom · 2022|gown:kkh+l leather:kkh+g gown:khk+x gown:kki+j
seventeen
VERY NICE · 2016|jersey:wnn+s denim:jwr varsity:nwy jersey:wsn+s
Left & Right · 2020|denim:jyw@band disco:osw jersey:lwy flannel:ygk overall:jwp
HOT · 2022|leather:kwr pirate:kwd racer:kro leather:fko denim:kkr@band
Super · 2023|hanbok:krk leather:kkr hanbok:rkd racer:rkk military:krd
skz
MANIAC · 2022|varsity:kwg track:gwk jersey:kwi knit:rkw track:kwr
God’s Menu · 2020|chef:kkr chef:rkk chef:wkr chef:krk
S-Class · 2023|jersey:wjs leather:kwb denim:jkw racer:kwr cyber:kbw
Back Door · 2020|suit:rkk tux:kwr suit:krk suit:kkw
ateez
WAVE · 2019|denim:jwr leather:rwj flannel:wrs jersey:wjr
Say My Name · 2019|trench:nkc puffer:nkt leather:nki bomber:tkn
Pirate King · 2018|pirate:rkd pirate:kwd hanbok:rkd pirate:cfr
BOUNCY · 2023|suit:nkd+x leather:cfd+x suit:kkd+x suit:urd+x@cap
idle
Queencard · 2023|dress:rwr sailor:swp dress:pww dress:wrd denim:swh+h
TOMBOY · 2022|jersey:wkk+h leather:kwr racer:rkw jersey:kwi+h
HWAA · 2021|hanbok:wwi knit:wwi dress:wwe hanbok:wwr
LION · 2019|gown:kkg+x gown:kdr+d gown:wdd+d gown:krd+j gown:ukd+x
itzy
ICY · 2019|jersey:ykh+h denim:rwk track:okw jersey:hwk+h racer:iky
WANNABE · 2020|tweed:gkw leather:kiy dress:kkw tweed:rkw
LOCO · 2021|dress:shi+x cheer:kwb knit:hkw+s dress:vki
DALLA DALLA · 2019|disco:ikh+x disco:hki+x leather:kih+x disco:ikr+x
txt
Blue Hour · 2020|denim:swp denim:jpw@cap knit:pws flannel:wsp
CROWN · 2019|knit:ywq varsity:qwy denim:bwy hoodie:yqw knit:bwo
0X1=LOVESONG · 2021|leather:kwi knit:ckr+s leather:kki+x bomber:kke
Sugar Rush Ride · 2023|leather:kki+l suit:wwi+l royal:kki suit:kkk+l
enhypen
Polaroid Love · 2022|varsity:nwy denim:jcr knit:owg jersey:gwy flannel:bwr
Drunk-Dazed · 2021|blazer:nwr blazer:nwd varsity:nwr blazer:kwu
Given-Taken · 2020|royal:wwd royal:wkd suit:wwk royal:cwr
Bite Me · 2023|suit:kkr suit:wwr+f tux:kwr leather:kkr
aespa
Spicy · 2023|denim:rwj+h cheer:kwp racer:rwk jersey:gwh+h
Next Level · 2021|cyber:wis racer:wik cyber:swi racer:iwl
Supernova · 2024|cyber:bki dress:lii+x cyber:kis dress:wis+x
Drama · 2023|gown:kkr+g gown:rkk+x gown:kki+l gown:kku+j
ive
After LIKE · 2022|disco:kiw+x cheer:wkh dress:kwi+f disco:skw+x
LOVE DIVE · 2022|blazer:kwr sailor:nwr blazer:nwh sailor:kwr
ELEVEN · 2021|dress:hkk tweed:hwk dress:kkh cheer:khw
HEYA · 2024|hanbok:wgr gown:wsi+l hanbok:swr gown:wgd+f
nmixx
Love Me Like This · 2023|knit:ewr+s cheer:rwk overall:jwg jersey:wsr+h
DASH · 2024|racer:kke@cap leather:kki track:kwe cyber:kiv
O.O · 2022|dress:hww+x flannel:rkw dress:wwp tweed:pkw
DICE · 2022|gown:wwr+j royal:rkw gown:rkk+j royal:wrd
lesserafim
Perfect Night · 2023|jersey:wjs+h denim:swi knit:wsi dress:wwi
ANTIFRAGILE · 2022|jersey:kow racer:kiw jersey:wks cyber:wsk
UNFORGIVEN · 2023|denim:jwk jersey:kjw leather:kwf denim:jkd
EASY · 2024|gown:wwi+l gown:kkw+l gown:cwd+x leather:kku+l
newjeans
Attention · 2022|jersey:wgb+h jersey:bwr+s dress:owg jersey:mjw+h dress:swp
Super Shy · 2023|cheer:wbh sailor:wbw cheer:wsb jersey:wbh+h
OMG · 2023|jersey:wjp+h@beanie denim:jwh puffer:wps@beanie knit:gwp
Ditto · 2022|suit:ewn blazer:ewf blazer:few suit:ewu blazer:ekw
kiof
Shhh · 2023|denim:jww jersey:kjw@band denim:jrw jersey:wsk+h
Sticky · 2024|jersey:swb+h dress:pwg jersey:wzb+h denim:swb
Midas Touch · 2024|dress:vkp+l dress:kvd+x leather:kvh+l dress:pkw+l
Igloo · 2024|leather:rkk@shade dress:rkk+x leather:krr dress:krk+x@shade
riize
Love 119 · 2024|knit:rwn varsity:nwr hoodie:ewb denim:jwr
Get A Guitar · 2023|denim:jwf flannel:owj leather:fwj knit:gcf
Fly Up · 2025|varsity:sjw denim:swj jersey:wjs+s flannel:swn
Boom Boom Bass · 2024|disco:kwd+x disco:ukd+x disco:wkb+x disco:nks+x
bnd
One and Only · 2023|varsity:bwr knit:rbw+s varsity:gwy knit:ywb+s
But Sometimes · 2023|denim:jkw leather:kjw flannel:rkw hoodie:kwj
Earth, Wind & Fire · 2024|jersey:wrk racer:swk track:rwb denim:jwy
Nice Guy · 2024|suit:fwd disco:cfr suit:ewr tweed:ufd
tws
plot twist · 2024|blazer:nws knit:swn varsity:wbn blazer:swn
hey! hey! · 2024|jersey:wsb+s track:bwy denim:jwy jersey:ywb
If I’m S, Can You Be My N? · 2024|jersey:swb sailor:wbs denim:swj jersey:wms
Countdown! · 2025|suit:sws blazer:wsb suit:wwb blazer:bws
illit
Tick-Tack · 2024|track:hwk jersey:pwv+h hoodie:pwl jersey:lwp+h
Magnetic · 2024|knit:pww knit:swp dress:swp cheer:lwp
Do the Dance · 2025|sailor:nws denim:swp cheer:wsn jersey:wsb+h
Cherish (My Love) · 2024|gown:wwk+l gown:kkw+l gown:pww+f gown:wwp+j
tvxq
Hug · 2004|knit:cwf blazer:ewk
Catch Me · 2012|leather:kwi military:wki
MIROTIC · 2008|leather:kwr suit:wkr
Something · 2014|suit:kwd tux:fwd
suju
Mr. Simple · 2011|leather:kwd varsity:wkr denim:wkb tweed:rkw bomber:kiy
SORRY, SORRY · 2009|suit:kwk suit:wwk suit:ewk
MAMACITA · 2014|pirate:rkd military:kwd leather:fcd pirate:wkr
Black Suit · 2017|suit:kwk tux:kkw suit:nke suit:kkd tweed:kew
bigbang
Lies · 2007|jersey:rwk jersey:wkr hoodie:kwg
FANTASTIC BABY · 2012|military:rkd cyber:kid pirate:nrd
BANG BANG BANG · 2015|military:krd leather:kdr racer:rkd
LOSER · 2015|suit:dkr+x royal:rkd suit:wkd+x
shinee
View · 2015|denim:jwp jersey:wjk denim:kwr jersey:pwj jersey:wks+s
Ring Ding Dong · 2009|leather:krw military:kwr bomber:kri leather:kwr
Lucifer · 2010|leather:kvi cyber:kik racer:ikv leather:kki
Sherlock · 2012|royal:rnw royal:nrw suit:wrn+s tweed:nwr royal:nwd
2ne1
FALLING IN LOVE · 2013|dress:wmc denim:swo jersey:owg+h dress:gwy
FIRE · 2009|racer:dkh leather:iky track:hky cyber:ykb
I AM THE BEST · 2011|leather:kkd+x cyber:kiv leather:kwh+x racer:kid
COME BACK HOME · 2014|royal:dkr+x puffer:dko cyber:kdo gown:okd+x
kara
Pretty Girl · 2008|tweed:hkw flannel:rwg cheer:ykr knit:gwr+s tweed:nrw
Mister · 2009|jersey:kyw jersey:whk jersey:kow jersey:wvk jersey:wbk
STEP · 2011|cheer:bwd dress:hwy disco:qwy cheer:ywb dress:owb
Lupin · 2010|leather:kku+g dress:kkr+g tux:kwk+g leather:kwd+g dress:kkd+x
infinite
Man In Love · 2013|blazer:pwf knit:wps blazer:swf blazer:wpn
Be Mine · 2011|denim:kwn jersey:bwk leather:kwe
The Chaser · 2012|leather:nki military:kni racer:kin leather:kkw
BAD · 2015|suit:wwi royal:wkd suit:wkk suit:wwb
highlight
Plz Don’t Be Sad · 2017|knit:nwr+s denim:jgw varsity:gwn hoodie:kwr
Shock · 2010|leather:kwi denim:kwe leather:kke racer:kwr
FICTION · 2011|military:zkt trench:tkf leather:fkc suit:kwt
Good Luck · 2014|trench:wkk tux:wkr suit:wwk suit:kwr
apink
NoNoNo · 2013|dress:wps dress:pww sailor:wsn dress:sww
Mr. Chu · 2014|dress:rwp cheer:hwr dress:mwp tweed:pwr
I’m so sick · 2018|dress:rrk dress:vvk dress:nkw dress:rkw
Dumhdurum · 2020|gown:kkr+j gown:kkd+l gown:krk+j gown:kki+g
exid
Ah Yeah · 2015|varsity:rww+h jersey:pwk+h varsity:rwk+h
UP&DOWN · 2014|dress:kwr racer:kwh dress:wkd leather:kwr
DDD · 2017|disco:ikv+x leather:kki+x knit:wkk disco:kkr+x
I LOVE YOU · 2018|suit:pwk+f suit:lww tux:kwh+h suit:wkh+f
btob
Beautiful Pain · 2018|knit:nkw denim:nwj flannel:bkw knit:knw+s
WOW · 2012|disco:rwd suit:wwk disco:ydk bomber:gkd
It’s Okay · 2015|blazer:nws knit:wnk+s blazer:ewn trench:sws
Missing You · 2017|suit:kwf tux:kku trench:kwe suit:fkd
winner
ISLAND · 2017|flannel:bwy jersey:rws denim:swo flannel:wog
REALLY REALLY · 2017|leather:kwk bomber:kwe leather:kwr trench:kww
EVERYDAY · 2018|knit:pww varsity:lkw knit:sww denim:jow
EMPTY · 2014|suit:kwk trench:ekw suit:ekk tux:kwd
ikon
LOVE SCENARIO · 2018|puffer:rwn denim:jcg trench:twk puffer:gwo knit:cbn
RHYTHM TA · 2015|jersey:rrw@cap jersey:wrk jersey:rkw@band jersey:krw
BLING BLING · 2017|bomber:kyw racer:rkw leather:krd varsity:oky
KILLING ME · 2018|suit:kwk suit:ukk trench:bkw leather:kkw
gfriend
Me gustas tu · 2015|dress:ywy dress:yww+f cheer:ywm
Rough · 2016|sailor:nwn blazer:nww sailor:nwe blazer:wnn
MAGO · 2020|disco:rkd+x disco:urd+x disco:gkd+x
Apple · 2020|gown:wwi+l gown:kkg+l gown:rkd+j
omg
Dolphin · 2020|denim:swy overall:owg jersey:wpb+h cheer:mwo
Nonstop · 2020|jersey:wws+h cheer:wsi dress:wws tweed:sww
Secret Garden · 2018|dress:qwd+l dress:uwd+l dress:wgd+f
The fifth season · 2019|gown:nnk+l gown:nkw+j gown:kni+l
astro
Baby · 2017|jersey:wns+s denim:swj flannel:cws knit:wsp
Candy Sugar Pop · 2022|racer:pwb varsity:ywh denim:swp bomber:mwo
Blue Flame · 2019|leather:nkb royal:kbi suit:bkw cyber:kbs
All Night · 2019|suit:wwi+x royal:wwi suit:wwi+f suit:kki+x
nct127
TOUCH · 2018|denim:swp jersey:wjp denim:jww knit:wsl
Cherry Bomb · 2017|racer:rwk bomber:wrk@band leather:krw track:rkw
Kick It · 2020|hanbok:rkd racer:kry hanbok:nrd leather:brk
Sticker · 2021|suit:wkg leather:kwt pirate:wkd suit:wwk
nctdream
Chewing Gum · 2016|flannel:mwp jersey:wmr+s hoodie:gwr overall:jwy
Hot Sauce · 2021|flannel:ory denim:jyr bomber:gkr jersey:ywk
Candy · 2022|knit:rwg@beanie puffer:swy@beanie hoodie:ywb knit:pwm@beanie
BOOM · 2019|suit:kwk blazer:kwp suit:nkw tux:kww
wayv
Kick Back · 2021|leather:kyw racer:kir bomber:kwv tweed:ckk
Regular · 2019|bomber:rkd racer:kwd leather:kkd track:krd
Take Off · 2019|leather:kki leather:kwi military:kki racer:kke
Love Talk · 2019|suit:fwk tweed:cwk suit:ekk suit:ukk
dreamcatcher
Chase Me · 2017|sailor:wrk blazer:kwr sailor:kwr blazer:rwk
GOOD NIGHT · 2017|denim:jwk+h tweed:jww denim:wjk+h military:nwd
Scream · 2020|military:rkd leather:rkk military:krd royal:rkk
BOCA · 2020|gown:kkv+l gown:ykk+l gown:wkk+g gown:kkb+x
momoland
BAAM · 2018|jersey:wgr+h cheer:ywb overall:jwo jersey:ywr+h
BBoom BBoom · 2018|jersey:wgk+h track:gwk denim:pwy blazer:swp
I’m So Hot · 2019|dress:kwr blazer:rkw sailor:lwr dress:rkw
Thumbs Up · 2019|disco:gkd+x disco:rwk+x disco:okw+x
theboyz
THRILL RIDE · 2021|jersey:wrs@cap track:wrb jersey:swr varsity:rww
REVEAL · 2020|leather:kkw knit:kwe+s leather:kwi suit:wwk
THE STEALER · 2020|military:kkd leather:kku racer:kwv trench:kwk
MAVERICK · 2021|suit:rwk suit:wkr tux:kwr royal:kwd
treasure
DARARI · 2022|denim:jwl knit:lwp hoodie:sww flannel:pws
BOY · 2020|bomber:kwb racer:wkb leather:kwi cyber:kbi
JIKJIN · 2022|racer:krw racer:rwk leather:kwr racer:bkw
KING KONG · 2023|suit:gwk+x leather:kkg+x suit:wkg tweed:kwg
everglow
Bon Bon Chocolat · 2019|dress:kwp+l denim:swk cheer:pkw knit:lwk
Adios · 2019|military:nwd military:vkd royal:nwi
DUN DUN · 2020|cyber:kki leather:kkw racer:kwi
LA DI DA · 2020|disco:rkk+x leather:krk+x disco:hkk+x
stayc
Teddy Bear · 2023|varsity:pwk tweed:pwf cheer:kpw knit:pww
ASAP · 2021|denim:jwg racer:gkw jersey:ikg+h dress:vwg
STEREOTYPE · 2021|denim:pwj knit:mwp jersey:ywj+h cheer:swp
SO BAD · 2020|dress:kkh+x leather:kwi+g tux:kwp+h
cravity
Groovy · 2023|jersey:wbo knit:oyw denim:jwo varsity:gwy
My Turn · 2021|racer:kwr leather:kkg racer:wkb racer:rkw
Adrenaline · 2022|jersey:wsb denim:swo hoodie:ywb jersey:rwb
Break all the Rules · 2020|royal:wwi suit:nws royal:nwi suit:wwn
p1h
Do It Like This · 2022|hoodie:lwk varsity:kwr puffer:wbk denim:jwo
JUMP · 2023|racer:kwo bomber:zkw jersey:rwk track:kwb
Killin’ It · 2024|leather:kki cyber:kig racer:kwr tweed:kew
SIREN · 2020|suit:wkk suit:kwr royal:wkr tux:kwk
fromis
LOVE BOMB · 2018|cheer:rwp knit:pkw+s varsity:nwr dress:rwk
WE GO · 2021|jersey:wsb+h denim:swy dress:bwo jersey:ywb+h
Stay This Way · 2022|dress:sww denim:jwo cheer:wbs jersey:wmo+h
DM · 2022|gown:wwd+j gown:pwd+f dress:cwd+x gown:lwi+l
kepler
Up! · 2022|jersey:wsi+h cheer:wbs denim:sww racer:wsr
WA DA DA · 2022|tweed:kwr sailor:kwk dress:wkr leather:kwi
We Fresh · 2022|racer:kwr cyber:rkw track:kry racer:bkw
Shooting Star · 2024|dress:wii+x cyber:wis dress:lwi+x royal:wwi+t
viviz
LOVEADE · 2022|denim:swp jersey:wsk+h dress:swy
BOP BOP! · 2022|dress:rkw denim:swp cheer:wbr
PULL UP · 2023|suit:wwi blazer:wwk racer:wwi
MANIAC · 2023|gown:kkr+l gown:kki+g gown:ukk+x
billlie
RING X RING · 2021|cheer:rwb blazer:kwu sailor:vkw knit:ywk
GingaMingaYo · 2022|flannel:rkw tweed:rkw leather:kwr tweed:ykw
EUNOIA · 2023|knit:pww@beret cheer:swy overall:jwp dress:lwp
DANG! · 2023|gown:kkr+l gown:rkk+j tux:kwr+h
zb1
In Bloom · 2023|knit:wsp blazer:wws jersey:wsw suit:wwp
CRUSH · 2023|leather:kkr racer:kwi military:kki leather:kwb
Feel the POP · 2024|varsity:wbo denim:jwy jersey:owb hoodie:swp
GOOD SO BAD · 2024|suit:wnn suit:nwi+f royal:wnd suit:nnw
babymonster
BATTER UP · 2023|jersey:wkr+h varsity:rkw racer:kow jersey:kwo+h
SHEESH · 2024|dress:rkk leather:kwr tweed:kwk dress:kwr
DRIP · 2024|racer:hky jersey:gkw+h leather:pkd bomber:rkw
LIKE THAT · 2024|tux:kwk+h suit:kww tux:kwd+h suit:kwr+f
katseye
Touch · 2024|denim:jwi jersey:sjw+h dress:sww knit:lwj
Debut · 2024|blazer:ewk dress:wwg track:wgk cheer:ewk
Gnarly · 2025|leather:kkr dress:kwr+l cyber:kig racer:kwk
Gabriela · 2025|gown:rrk+l gown:rrd+f gown:hrk+l gown:urd+j
meovv
TOXIC · 2024|knit:ekw denim:jkw hoodie:ekk jersey:wke+h
MEOW · 2024|racer:kjw leather:kkw cyber:kwi denim:jkw
HANDS UP · 2025|jersey:wjk denim:jwr racer:rkw track:ywk
BODY · 2024|gown:kkp+x leather:kkd+x gown:ekk+x
h2h
STYLE · 2025|track:wwp jersey:wkr+h cheer:wrk denim:jwp
The Chase · 2025|varsity:swr cheer:rwn dress:wwb sailor:kwr
FOCUS · 2025|sailor:nwn blazer:kwe tweed:kwe blazer:nwn
Butterflies · 2025|gown:wws+l gown:lww+f gown:pww+t gown:sww+j
adp
FAMOUS · 2025|jersey:rwk denim:jwk leather:kwi bomber:kwr
WICKED · 2025|track:kwk leather:kkw racer:kkw cyber:kki
ONE MORE TIME · 2025|denim:jwo knit:cwf jersey:wjb hoodie:ekw
LOOK AT ME · 2025|tux:kwd+x suit:wkk suit:kke+x tux:kwr
cortis
GO! · 2025|hoodie:pwj denim:jwb flannel:rkw jersey:kjw@beanie
FaSHioN · 2025|jersey:wjk denim:jwr leather:fjw hoodie:ekj
What You Want · 2025|jersey:swt jersey:pww flannel:ywt jersey:mwc jersey:lwt
JoyRide · 2025|suit:kwk leather:kwf tweed:fwc suit:ewk
qwer
Discord · 2023|jersey:wpk+h varsity:rwk hoodie:bwk varsity:gwk
T.B.H · 2024|sailor:nwp sailor:wsb sailor:swn blazer:nwr
My Name Is Malguem · 2024|dress:wws blazer:swn dress:swn tweed:nws
Dear · 2025|gown:wwd+l gown:cwp+f gown:pww+j gown:lww+l
lngshot
Saucin’ · SHOT CALLERS|hoodie:kwe puffer:kwb jersey:wjk@beanie denim:jkw
Backseat · SHOT CALLERS|flannel:nwc knit:ckf bomber:zkw varsity:kwo
Moonwalkin’ · SHOT CALLERS|leather:kwi track:kwb bomber:ewk racer:kwr
FaceTime · SHOT CALLERS|suit:kwe suit:ewk tux:kwb leather:kkw
`;
const parse = (t) => {
  const [head, acc] = t.split('@'), [, kind, pal, , flags] = head.match(/^(\w+):(\w{3})(\+(\w+))?$/), o = { kind, pal: [...pal].map((c) => '#' + INK[c]) };
  for (const f of flags ?? '') o[FLAG[f]] = true;
  if (acc) o.acc = ACC[acc];
  return o;
};
/** ERAS[grup][sıra] = { title, looks } */
export const ERAS = {};
{ let g; for (const line of T.trim().split('\n')) { const [title, looks] = line.split('|'); if (looks) g.push({ title, looks: looks.split(' ').map(parse) }); else ERAS[title] = g = []; } }
// Karma gruplarda elbise kalıpları erkek üyelerde aynı dönemin takımına döner.
const HIS = { dress: 'suit', gown: 'suit', cheer: 'varsity', sailor: 'blazer' };
export function eraLook(group, no, r, fem) {
  const e = ERAS[group]?.[r]; if (!e) return null;
  const l = { title: e.title, ...e.looks[(no + r) % e.looks.length] };
  if (!fem) { l.kind = HIS[l.kind] ?? l.kind; for (const f of ['shorts', 'jewel', 'diadem']) delete l[f]; }
  return l;
}
