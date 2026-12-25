// İki özel koleksiyonda giysi kalıbı, biyeler ve dikişler aynı yüzeyi örnekler.
import * as T from 'three';
import { bindFabric, finishPieces, fabric as F } from './textiles.js';
import { P } from './models.js';

const { sin, cos, abs, exp, PI, sqrt, max, min } = Math;
const { lerp, smoothstep } = T.MathUtils;
const sides = [-1, 1],
  white = '#fff6f4',
  silver = '#c5d4ed',
  navy = '#1a162a';
const color = (c) => new T.Color(c);
const mix = (a, b, t) => color(a).lerp(color(b), t);
const bell = (x, w) => exp(-((x / w) ** 2));
const v = (p) => new T.Vector3(...p);
// Yüksekliğe göre yumuşak geçişli yarı genişlik, derinlik ve merkez.
function profile(rows) {
  const path = new T.CatmullRomCurve3(
    rows.map(([, w, d = w, z = 0]) => v([w, d, z])),
    false,
    'catmullrom',
    0.39
  );
  return (y) => {
    const i = rows.findIndex(([h]) => h <= y);
    const u = i === -1 ? 1 : i === 0 ? 0 : (i - 1 + (rows[i - 1][0] - y) / (rows[i - 1][0] - rows[i][0])) / (rows.length - 1);
    return path.getPoint(u);
  };
}
function seam(dst, fn, c, width = 0.01, n = 32, stitched=false) {
  const line = new T.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => v(fn(i / n))));
  const tube=new T.TubeGeometry(line,n,width,5,false);
  const piece=bindFabric(P(tube,c),stitched?F.stitch:F.thread);
  if(stitched){
    const length=line.getLength();
    for(let i=0;i<tube.index.count;i++){
      piece.attributes.tailoring.setX(i,tube.attributes.uv.getX(tube.index.getX(i))*length);
    }
  }
  dst.push(piece);
}
function gem(dst, p, c, r, faceted = false) {
  dst.push(bindFabric(P(faceted ? new T.OctahedronGeometry(1) : new T.SphereGeometry(1, 9, 7), c, p, [r, faceted ? r * 1.32 : r, r * 0.63]),F.metal));
}
export function tailoredLook(L, r, base, makeSurface) {
  const surface=(...args)=>makeSurface(...args,true);
  const torso = [],
    arms = [],
    legs = [];
  const f = L.fem,
    [main, lining, accent] = L.pal;
  const knit = f && r === 0,
    spicy = f && r === 1,
    cyber = f && r === 2,
    gown = f && r === 3;
  const denim = !f && r === 0,
    stage = !f && r === 1,
    track = !f && r === 2,
    suit = !f && r === 3;
  const bare = spicy || gown,
    skirt = bare;
  const skin = f ? '#ffdfd9' : '#ffd9c8';
  const hem = bare ? 7.78 : knit ? 7.39 : suit ? 6.17 : cyber ? 7.32 : 7.04;
  const bulk = gown ? 0.042 : bare ? 0.027 : knit ? 0.119 : cyber ? 0.044 : suit ? 0.104 : 0.163;
  const dark = mix(main, navy, 0.58),
    lit = mix(main, white, knit ? 0.46 : 0.126);
  const weave=knit?F.knit:denim?F.denim:suit?F.wool:gown?F.satin:F.jersey;
  const trousers=skirt?F.skin:knit||denim?F.denim:suit?F.wool:F.jersey;
  const neck = base.neck * (f ? 0.948 : 0.928);
  const body = profile([
    [11.52, neck * 0.97, neck, -0.02],
    [11.04, neck * 0.96, neck, -0.044],
    [10.8, neck, neck, -0.042],
    [10.63, neck * 1.13, neck * 1.03, -0.028],
    [10.51, neck * 1.52, neck * 1.18, -0.014],
    ...base.torso.slice(1),
  ]);
  const circular = (y, a, offset = 0) => {
    const { x: w, y: d, z } = body(y);
    return [(w + offset) * sin(a), y, z + (d + offset) * cos(a)];
  };
  const skinPoint = (x, y, dz = 0) => {
    const q = body(y);
    return [x, y, q.z + q.y * sqrt(max(0, 1 - (x / q.x) ** 2)) + dz];
  };
  torso.push(
    surface(
      46,
      64,
      (i, t) => circular(11.48 - i * 0.046, t * PI * 2),
      (i, t) => {
        const y = 11.48 - i * 0.046;
        const x = circular(y, t * 2 * PI)[0];
        const clavicle = bell(y - 10.215 - 0.153 * abs(x), 0.032) * bell(abs(x) - 0.488, 0.273);
        return mix(skin, '#d67975', 0.39 * smoothstep(y, 10.46, 11.05) + 0.14 * clavicle);
      }
    )
  );
  bindFabric(torso.at(-1),F.skin);
  // Hafif büzgüler, beldeki çapraz gerilim çizgileri ve dikiş payı.
  const fold = (a, y) => {
    const u = sin(a),
      l = abs(u),
      front = cos(a);
    const waist = bell(y - 8.093, 0.623);
    const side = bell(l - 0.738, 0.17);
    const diagonal = sin(13 * y - 5.56 * l + 1.53 * u + 1.2 * sin(y * 4.3 + u));
    const pleats = sin(a * 15 + 0.88 * sin(y * 2.6) + 0.86 * cos(7 * a));
    let h = waist * diagonal * (0.011 + 0.032 * l) + side * pleats * 0.022 + 0.013 * cos(9 * a + 2.86 * y) * bell(y - 9.2, 0.62);
    h += bell(y - 9.74 + 0.324 * (1 - l), 0.34) * side * 0.029 * sin(y * 18 + u * 8);
    // İnce girintiyi izleyen kumaş kıvrımı.
    const underarm=y-9.47+.59*(1-l)+.109*u;
    const pull=y-7.83-.74*(1-l)-.089*u;
    const crease=(s,w)=>bell(s,w)-.79*bell(s+.95*w,.56*w);
    if(!bare){
      h*=.61;
      h+=bell(l-.721,.216)*(.061*crease(underarm,.133)+.037*crease(underarm-.216,.091));
      h+=bell(l-.622,.341)*(.062*crease(pull,.123)+.031*crease(pull+.366,.157));
      h*=suit?.67:denim?.8:1;
    }
    if (gown) h = 0.048 * sin(18 * y + 5 * sin(a) + 1.4 * cos(3 * a)) * bell(y - 9.32, 0.725) + 0.009 * pleats;
    if (knit) h += 0.004 * cos(a * 80);
    return h * ((bare && !gown) || cyber ? 0.52 : 1) * smoothstep(10.52 - y, 0, 0.54) * (0.84 + 0.16 * front);
  };
  function dimensions(y) {
    const q = body(y);
    const pad = bulk * smoothstep(10.69 - y, 0, 0.48);
    const tail = (suit ? 0.192 : 0.067) * smoothstep(7.91 - y, 0, 1.42);
    q.x += pad + tail;
    q.y += pad + tail;
    return q;
  }
  function cloth(a, y, dz = 0) {
    const q = dimensions(y);
    // İç katmana yaklaşan kıvrımlarda kumaş kalınlığını koru.
    const crease = fold(a, y);
    const clearance = 0.012 - bulk;
    const d = max(crease, clearance) + dz;
    return [(q.x + d) * sin(a), y, q.z + (q.y + d) * cos(a)];
  }
  function front(x, y, dz = 0.015) {
    const a = Math.asin(T.MathUtils.clamp(x / dimensions(y).x, -0.995, 0.995));
    const p = cloth(a, y);
    p[2] += dz;
    return p;
  }
  const neckY = (a) => {
    const u = max(0, cos(a));
    if (gown) return 9.815 + 0.102 * sin(a) - 0.14 * u ** 4 + 0.067 * sin(3 * a);
    if (spicy) return 10.368 - 0.651 * u ** 6;
    if (knit) return 10.485 - 0.895 * u ** 7;
    if (suit) return 10.634 - 0.059 * u ** 6;
    if (denim) return 10.562 - 0.337 * u ** 6;
    return 10.635 - 0.155 * u ** 4;
  };
  const clothRow = (a, t) => cloth(a, lerp(neckY(a), hem + 0.027 * sin(5 * a), t));
  torso.push(
    surface(
      75,
      knit ? 224 : 102,
      (i, t) => clothRow(t * 2 * PI, i / 74),
      (i, t) => {
        const a = t * 2 * PI,
          y = clothRow(a, i / 74)[1];
        const shade = bell(y - 9.5, 0.95) * bell(abs(sin(a)) - 0.993, 0.112) * 0.23;
        const dye = cyber ? mix(main, lining, smoothstep(abs(sin(a)), 0.78, 0.844)) : color(main);
        const cavity= Math.max(-.36,Math.min(.136,fold(a,y)*4.9));
        return dye.multiplyScalar(1 - shade + cavity + (knit ? 0.043 * cos(80 * a) : 0));
      }
    )
  );
  // Yaka, kol evi ve pat altında temas gölgeleri.
  bindFabric(torso.at(-1),weave, f?.925:1.16,(x,y,z)=>{
    const side=abs(x),front=smoothstep(z,0,.34);
    const armhole=.23*bell(side-(f?.91:1.09),.132)*bell(y-9.65,.508);
    let occlusion=0;
    if(denim){
      occlusion=.54*bell(side-.587,.233)*bell(y-9.977,.28)+.29*bell(side-.459,.08);
      occlusion+=.26*bell(y-9.705-.145*(side-.499),.028)+.24*bell(side-.551,.042)*bell(y-9.223,.33);
    }
    if(suit)occlusion=.58*bell(side-(.09+.259*(y-8)),.166)*bell(y-9.43,1.18);
    if(knit){
      occlusion=.27*bell(side,.138)+.25*bell(side-.77,.253)*bell(y-9.702,.749);
      for(let j=0;j<3;j++)occlusion+=.32*bell(side-.308-.203*j,.062);
    }
    if(stage||track||cyber)occlusion=.32*bell(side,.075);
    if(gown)occlusion=.33*bell(y-9.236-.17*x,.112);
    return max(.31,1-armhole-front*occlusion-.24*bell(y-hem-.206,.096));
  });
  function trim(edge, w, c, pad = 0.025, ribs = 0) {
    torso.push(
      surface(
        7,
        ribs ? 196 : 96,
        (i, t) => {
          const a = t * PI * 2;
          return cloth(a, edge(a) - (i * w) / 6, pad + 0.013 * sin((PI * i) / 6) + (ribs ? 0.006 * sin(86 * a) : 0));
        },
        (i, t) => color(c).multiplyScalar(ribs ? 0.89 + 0.11 * cos(t * PI * 172) : 1)
      )
    );
    bindFabric(torso.at(-1),weave,f?.925:1.16);
  }
  const stitch = (fn, c, w, n) => seam(torso, fn, c, w, n);
  const topstitch = (fn,c,w) => seam(torso,fn,c,w,44,true);
  const band = (fn, c, w) => stitch((t) => cloth(2 * PI * t, fn(2 * PI * t), 0.04), c, w, 86);
  const patch = (fn, c, n = 22, m = 12, kind=weave, shade=null) =>
    torso.push(bindFabric(surface(n + 1, m, (i, u) => fn(u, i / n), c),kind,0,shade));
  const pin = (x, y, size, c = silver, depth = 0.084) => {
    gem(torso, front(x, y, depth), dark, size * 1.15);
    gem(torso, front(x, y, depth + 0.029), c, size);
    gem(torso, front(x - size * 0.28, y + size * 0.28, depth + 0.026 + size * 0.62), white, size * 0.33);
  };
  const necklace = (top, drop, offset, stone) => {
    for (const k of sides) {
      const chain = (t) => skinPoint(k * (0.365 * (1 - t) + 0.098 * sin(t * PI)), top - drop * t, 0.034 + offset);
      stitch(chain, silver, 0.012);
      for (let j = 0; j < 16; j++)
        gem(torso, chain(j / 16), j % 2 ? white : silver, (0.012 + (0.014 * j) / 16) * (gown ? 1.4 : 1), j % 2 === 0);
    }
    const [x, y, z] = skinPoint(0, top - drop, 0.077 + offset);
    gem(torso, [x, y - 0.071, z], silver, gown ? 0.112 : 0.061, true);
    gem(torso, [x, y - 0.071, z + 0.025], stone, gown ? 0.093 : 0.049, true);
    gem(torso, [x - 0.021, y - 0.044, z + 0.078], white, 0.019);
  };
  if (knit || spicy) {
    trim(neckY, spicy ? 0.144 : 0.134, lining, 0.021, 1);
    band(neckY, white, 0.015);
    band((a) => neckY(a) - 0.096, spicy ? accent : '#91a8d9', 0.018);
    trim(() => hem + 0.211, 0.254, knit ? main : lining, 0.018, 1);
    band(() => hem + 0.183, spicy ? accent : '#9bb3df', 0.015);
    necklace(10.576, 0.436, 0, spicy ? main : '#8da6e8');
    if (knit) {
      patch((u, t) => front((u - 0.5) * 0.183, lerp(9.497, hem, t), 0.045 + 0.012 * sin(u * PI)), lit, 44);
      for (const k of sides) {
        stitch((t) => front(k * 0.087, lerp(9.476, hem, t), 0.05), white, 0.011);
        for (let j = 0; j < 3; j++) {
          // Örgü şeritleri kesişimde dönüşümlü olarak alta geçer.
          const start=9.683+.16*j;
          for(const sign of sides){
            patch((u,t)=>{
              const phase=23*t+.52*j;
              const x=k*(.309+.202*j+sign*.044*sin(phase)+.062*(u-.5));
              const rise=.033+.022*sign*cos(phase)+.018*sin(PI*u);
              return front(x,lerp(start,hem+.23,t),rise);
            },(i,u)=>mix(main,white,.073+.223*sin(u*PI)),85,6,F.knit);
          }
        }
      }
      for (let j = 0; j < 6; j++) pin(0, 9.386 - 0.354 * j, 0.044, white, 0.073);
    } else {
      for (const k of sides) {
        stitch((t) => front(k * (0.81 - 0.26 * t), 10.21 - 2.16 * t, 0.031), lining, 0.027);
        stitch((t) => front(k * (0.756 - 0.26 * t), 10.21 - 2.16 * t, 0.031), accent, 0.011);
      }
      for (let j = 0; j < 2; j++) band((a) => 9.56 - 0.134 * j - 0.289 * max(0, cos(a)) ** 3, lining, j ? 0.024 : 0.05);
      torso.push(
        P('heart', accent, front(0, 9.34, 0.082), 0.17),
        P('heart', white, front(0, 9.34, 0.111), 0.14),
        P('heart', main, front(0, 9.34, 0.129), 0.108)
      );
    }
  }
  if (gown) {
    necklace(10.559, 0.592, 0, '#be133a');
    for (let j = 0; j < 3; j++) {
      const lip = (a) => neckY(a) - j * (0.141 + 0.052 * cos(2 * a)) - 0.058 * j * sin(a);
      trim(lip, 0.181, mix(main, lining, 0.84 - j * 0.36), 0.047 - j * 0.009);
      band(lip, '#53445f', 0.011);
    }
    for (const k of sides) {
      for (let j = 0; j < 3; j++)
        stitch((t) => front(k * (0.197 + 0.212 * j + 0.092 * (1 - t) ** 2), 9.158 - 1.231 * t, 0.018), lining, 0.009);
      for (let i = 0; i < 54; i++) {
        const t = i / 54,
          x = k * (0.34 + 0.392 * t + 0.096 * sin(53 * i)),
          y = 8.049 + 0.948 * t + 0.173 * sin(7 * i);
        gem(torso, front(x, y, 0.036), i % 4 ? '#9386ab' : silver, i % 8 ? 0.013 : 0.036, true);
      }
    }
  }
  if (denim || suit) {
    // Arka roba ve omuz dikişleri.
    for (const k of sides) {
      stitch((t) => cloth(k * (1.56 + t * 1.58), 9.838 - 0.168 * sin(t * PI * 0.5), 0.017), denim ? '#d7c0a6' : dark, 0.009);
      stitch((t) => cloth(k * 2.28, 9.665 - t * (9.665 - hem), 0.016), denim ? lit : dark, 0.012);
      stitch((t) => cloth(k * 1.784, 10.491 - 0.621 * t, 0.014), lit, 0.012);
    }
    torso.push(
      surface(
        11,
        58,
        (i, t) => {
          const a = (t - 0.5) * 2 * PI,
            u = i / 10;
          const y = lerp((denim ? 10.615 : 10.699) - (denim ? 0.39 : 0.152) * max(0, cos(a)) ** 4, neckY(a) - 0.026, u);
          return circular(y, a, 0.024 + 0.046 * u);
        },
        denim ? main : lining
      )
    );
    // İçteki üst, pat ve çevrilmiş yakalar ayrı kesimlerdir.
    const opening = (t) => (denim ? 0.328 + 0.068 * sin(PI * t) + 0.038 * t : 0.447 * (1 - t) ** 0.89 + 0.014);
    const end = denim ? hem : 7.715;
    const inner = (u, t) => {
      const x = (u * 2 - 1) * opening(t) * (suit ? 1 - 0.144 * bell(t, 0.06) : 1);
      const y = lerp(suit ? 10.584 - 0.053 * sin(u * PI) : 10.422 - 0.188 * sin(u * PI), end, t);
      return front(x, y, 0.043 + 0.009 * sin(26 * x + t * 6));
    };
    patch(inner, denim?'#f2edeb':lining, 52, 25,F.jersey,(x,y)=>{
      const u=abs(x)/opening((10.422-y)/(10.422-end));
      return .99-.36*smoothstep(u,.48,1.1)-.17*bell(y-10.24,.179);
    });
    if (denim) stitch((t) => inner(t, 0), '#eee4e2', 0.032);
    if (denim) {
      stitch((t) => inner(t, 0.026), '#d6c9d1', 0.008);
      stitch((t) => inner(t, 0.006), white, 0.014);
    } else {
      patch((u, t) => front((u - 0.5) * (0.153 + 0.115 * t), lerp(10.299, 7.939, t), 0.124 + 0.035 * sin(u * PI)), '#233557', 37);
      patch((u, t) => front((u - 0.5) * (0.276 - 0.133 * t), 10.504 - 0.252 * t, 0.166 + 0.045 * sin(u * PI)), '#283f6c');
      stitch((t) => front(-0.029, 10.253 - t * 1.35, 0.158), '#4e6394', 0.007);
      stitch((t) => front(0, 7.708 - t * 1.527), dark, 0.013);
      for (let i = 0; i < 3; i++) pin(-0.037, 7.713 - i * 0.547, 0.066, '#293454', 0.035);
    }
    for (const k of sides) {
      const placket = (u, t) =>
        front(k * (opening(t) + u * (denim ? 0.112 : 0.286 * (1 - t))), lerp(10.41, end, t), 0.079 + 0.022 * sin(PI * u));
      patch(placket, denim ? main : dark, 51);
      stitch((t) => placket(0, t), lit, 0.013);
      if (denim) {
        const thread = '#efd1a6';
        topstitch((t) => placket(0.937, t), thread, 0.0075);
        for (let j = 0; j < 6; j++) {
          if (k > 0) pin(0.39 + 0.056 * sin(j * 0.63), 9.736 - j * 0.476, 0.046, '#dbc5ac', 0.106);
          else stitch((t) => front(-0.4 - 0.06 * sin(j * 0.63), 9.793 - j * 0.476 - 0.094 * t, 0.111), dark, 0.012, 5);
        }
        for (let j = 0; j < 3; j++) {
          const x = 0.596 + j * 0.204;
          stitch((t) => front(k * (x + (j - 1) * 0.074 * t + 0.031 * sin(t * PI)), 8.961 - t * 1.672, 0.024), lit, 0.01);
        }
        for (const d of [0, 0.042]) topstitch((t) => front(k * (0.48 + 0.711 * t), 9.754 + 0.128 * t - d, 0.035), thread, 0.0075);
        const pocket = (u, t) =>
          front(k * (0.534 + u * 0.548), 9.597 - t * (0.569 + 0.095 * sin(u * PI)) + 0.086 * u, 0.047 + 0.012 * sin(u * PI));
        patch(pocket, mix(main,dark,.57),22,16,F.denim,(x,y)=>.99-.42*bell(y-9.435,.102));
        for (const u of [0.04, 0.96]) topstitch((t) => pocket(u, t), thread, 0.008);
        topstitch((t) => pocket(t, 0.95), thread, 0.008);
        const flap = (u, t) =>
          front(k * (0.511 + u * 0.585), 9.626 - 0.137 * t - 0.11 * t * (1 - abs(u * 2 - 1)) + 0.083 * u, 0.093 + 0.037 * t);
        patch(flap, main);
        topstitch((t) => flap(t, 0.875), thread, 0.008);
        pin(k * 0.801, 9.509, 0.042, '#e3c7a8', 0.132);
      }
      // Katlanan büyük yaka, kenar şeridi ve göğüs cebi.
      const collar = (u, t) => {
        const left = suit ? 0.047 + 0.231 * t : 0.279 + 0.167 * t;
        const right = suit ? 0.41 - 0.132 * t : 0.498 + 0.33 * t;
        return front(
          k * lerp(left, right, u),
          (suit ? 10.56 : 10.511) - 0.109 * u - t * (suit ? 0.536 - 0.109 * u : 0.719 - 0.336 * u),
          (suit ? 0.132 : 0.095) * smoothstep(t, -0.39, 0.151) + 0.046 * sin(PI * u) + 0.039 * t
        );
      };
      // Sabit yaka ayağından dışa doğru katlanan kumaşın alt yüzü.
      for (const side of [0, 1])
        patch(
          (u, t) => {
            const p = collar(side, t);
            return [p[0], p[1], lerp(p[2], front(p[0], p[1], 0.004)[2], u)];
          },
          dark,
          21,
          3
        );
      patch(
        (u, t) => {
          const p = collar(u, 1);
          return [p[0], p[1], p[2] - 0.036 * t];
        },
        dark,
        2
      );
      patch(collar, suit ? '#859bc6' : '#7492b4',22,12,suit?F.jersey:F.denim);
      stitch((t) => collar(t, 1), dark, 0.015);
      stitch((t) => collar(0.02, t), lit, 0.012);
      if (denim) {
        topstitch((t) => collar(t, 0.929), '#dec7ac', 0.006);
        topstitch((t) => collar(0.906, t), '#dec7ac', 0.006);
      } else {
        const lapel = (u, t) => {
          const x = lerp(0.447, 0.018, t) + u * (0.345 + 0.078 * sin(t * PI)) * (1 - t ** 1.82);
          const y = 10.227 - t * 2.42 + 0.163 * u * (1 - t);
          return front(k * x, y, 0.114 + 0.073 * sin(PI * u) + 0.042 * (1 - t));
        };
        patch(lapel, '#344d7d', 38,12,F.satin);
        stitch((t) => lapel(1, t), '#718dbc', 0.012);
        stitch((t) => lapel(0, t), '#29385c', 0.018);
        stitch((t) => front(k * (0.384 + 0.534 * t), 7.476 - 0.107 * t, 0.04), dark, 0.036);
        stitch((t) => front(k * (0.384 + 0.534 * t), 7.493 - 0.107 * t, 0.061), lit, 0.009);
      }
    }
    if (denim) {
      for (const k of sides) patch((u, t) => cloth(k * (0.412 + u * (PI - 0.412)), hem + 0.146 - 0.171 * t, 0.047), dark, 4, 46);
    } else {
      stitch((t) => front(0.658 + t * 0.467, 9.29 + t * 0.104, 0.048), dark, 0.044);
      const p = front(0.725, 9.625, 0.17);
      for (let i = 0; i < 19; i++) {
        const a = i * 2.4,
          s = 0.087 * (1 - i * 0.035);
        torso.push(
          P(
            new T.SphereGeometry(1, 10, 6),
            mix('#7296c5', white, i / 19),
            [p[0] + s * cos(a), p[1] + s * sin(a), p[2] + i * 0.004],
            [s * 0.9, s * 1.38, 0.034],
            [0.37, 0.5, a - 0.49]
          )
        );
      }
      gem(torso, [p[0], p[1], p[2] + 0.104], white, 0.042);
      for (const d of [0, 0.082])
        stitch((t) => front(0.742 + 0.332 * t, 9.587 - 0.251 * t - (0.209 + d) * sin(t * PI), 0.118), silver, 0.009);
    }
  }
  if (stage || cyber || track) {
    const trimColor = stage ? silver : accent;
    trim(neckY, 0.145, dark, 0.024, 1);
    band(neckY, trimColor, 0.013);
    trim(() => hem + 0.227, 0.249, dark, 0.035, 1);
    for (const k of sides) {
      const zip = (t) => front(k * 0.033, lerp(10.484, hem, t), 0.053);
      stitch(zip, stage ? '#978fae' : trimColor, 0.013, 60);
      for (let i = 0; i < 65; i++) gem(torso, zip(i / 65), silver, 0.011);
      for (let j = 0; j < 2; j++) {
        const edge = (t) => {
          const x = cyber ? 0.787 - 0.524 * sin(t * PI * 0.87) : 0.577 + 0.321 * sin(t * PI * 0.882);
          return front(k * (x + 0.093 * j), lerp(10.317, hem + 0.234, t), 0.043);
        };
        stitch(edge, j === 0 ? trimColor : cyber ? lining : lit, cyber && j ? 0.052 : j ? 0.009 : 0.018, 65);
        if (stage || cyber)
          for (let i = 0; i < 28; i++) gem(torso, edge(i / 28), i % 3 ? white : trimColor, i % 4 ? 0.012 : 0.033, true);
      }
      if (stage || cyber) {
        for (let i = 0; i < 72; i++) {
          const t = i / 72,
            x = 0.124 + 0.91 * t,
            y = 9.26 + 0.68 * t + 0.391 * sin(12 * i) + 0.173 * cos(i * 3.3);
          gem(torso, front(k * x, y, 0.083), i % 3 ? white : trimColor, i % 6 ? 0.012 : 0.034, true);
        }
      }
      if (!cyber) stitch((t) => front(k * (0.477 + 0.349 * t), 7.594 + 0.596 * t, 0.073), lit, 0.024);
    }
    torso.push(bindFabric(P('ring', trimColor, front(0, 10.281, 0.098), [0.071, 0.107, 0.071]), F.metal));
    if (track) torso.push(P('star', accent, front(0.534, 9.604, 0.077), 0.138));
  }
  // Kolun omuz başı, dirsekteki kumaş yığını, manşet ve bilek.
  const u = base.arm + (bare ? 0 : bulk * 0.535),
    cuff = bare ? 0.133 : knit ? 0.216 : suit ? 0.192 : 0.225;
  const sleeve = profile([
    [u * 0.925, 0.018],
    [u * 0.868, u * 0.335],
    [u * 0.73, u * 0.593],
    [u * 0.424, u * 0.914],
    [0, u],
    [-0.423, u * 1.035],
    [-1.21, u * 0.918],
    [-1.83, u * (bare ? 0.759 : 0.89)],
    [-2.15, u * (bare ? 0.804 : 0.966)],
    [-2.51, u * (bare ? 0.873 : 0.924)],
    [-3.147, cuff * (bare ? 1.216 : knit ? 1.585 : 1.25)],
    [-3.342, cuff],
    [-3.631, cuff * 0.926],
    [-3.642, 0.132],
  ]);
  const arm = (a, y, d = 0) => {
    const q = sleeve(y);
    let b = 0;
    if (!bare) {
      b =
        (0.029 * bell(y + 1.76, 0.491) + 0.036 * bell(y + 3.021, 0.379) + 0.014 * bell(y + 0.784, 0.482)) *
        sin(17.6 * y + 3 * sin(a) + 2 * cos(a * 2 + y * 5));
      b += 0.018 * sin(a * 7 + 1.9 * sin(y * 4)) * smoothstep(-y, 0.11, 1.365);
      // Dirseğin içine doğru toplanan kumaş.
      const fold1=y+1.762-.231*sin(a)-.097*cos(a);
      const fold2=y+2.031+.176*sin(a)+.048*cos(a);
      const fold3=y+3.088+.098*sin(a);
      b*=.44;
      b+=.065*bell(fold1,.153)-.044*bell(fold1+.147,.079)+.043*bell(fold2,.153);
      b+=.038*bell(fold3,.137)-.031*bell(fold3-.128,.084);
      b *= suit ? 0.604 : 0.923;
      if (knit) b += 0.003 * sin(a * 31);
    }
    return [(q.x + d + b) * sin(a)-(bare?0:.149)*smoothstep(y,-.032,u), y, (q.y + b + d) * cos(a) + 0.21 * smoothstep(-y, 1.92, 3.6)];
  };
  arms.push(surface(73, knit ? 80 : 40, (i, t) => arm(t * PI * 2, lerp(u*.925, -3.642, i / 72)), bare ? skin : main));
  bindFabric(arms.at(-1),bare?F.skin:weave,u,(x,y,z)=>{
    const fold= y+1.906-.231*x/u-.097*z/u;
    const under= .316*smoothstep(-x,.012,u)*bell(y+1,1.03);
    return bare ? 1-under : 1-under-.2*bell(y+3.36,.08)-.342*bell(fold,.091)-.196*bell(y+2.18+.176*x/u,.113);
  });
  if (!bare) {
    arms.push(
      surface(
        13,
        64,
        (i, t) => arm(t * PI * 2, lerp(-3.345, -3.64, i / 12), 0.025 + 0.006 * cos(32 * t * PI * 2)),
        suit ? lining : dark
      )
    );
    bindFabric(arms.at(-1),weave,cuff);
    if(denim){
      const joint=t=>arm(.19-1.64*t**1.32,.341-1.259*t,.007);
      seam(arms,joint,dark,.011,42);
      seam(arms,t=>arm(.276-1.64*t**1.32,.343-1.259*t,.014),'#c7b9a6',.007,42,true);
      for(const a of [.892,.967])seam(arms,t=>arm(a+.092*sin(t*4.14),.238-3.59*t,.01),'#c0b6a9',.006,76,true);
    }
    if(suit){
      seam(arms,t=>arm(1.53,.28-3.636*t,.004),dark,.005,64);
    }
    for (const y of [-3.356, -3.578]) seam(arms, (t) => arm(t * 2 * PI, y, 0.038), track ? accent : lit, 0.011);
    if (!knit) for (let j = 0; j < (suit ? 3 : 1); j++) gem(arms, arm(1.13, -3.45 - j * 0.081, 0.047), silver, 0.033);
    if (track || cyber || stage || knit)
      for (const a of [1.024, 1.32, 1.616]) {
        const side = (t) => arm(a + (knit ? 0.135 * sin(t * 27 + a * 9) : 0), 0.215 - 3.56 * t, 0.017);
        seam(arms, side, track ? accent : cyber ? lining : lit, track ? 0.032 : 0.014, 67);
        if (stage) for (let i = 0; i < 30; i++) gem(arms, side(i / 30), white, 0.024, true);
      }
  } else for (const y of [-3.319, -3.407]) seam(arms, (t) => arm(t * PI * 2, y, 0.017), gown ? silver : accent, 0.014);
  // Beli kavrayan pileli mini etek veya yere doğru genişleyen saten etek.
  if (skirt) {
    const dress = (a, t, d = 0) => {
      const phase = (spicy ? 24 : 13) * a + 0.61 * sin(4 * a + t) + 0.6 * t;
      const h = spicy ? 2.941 : 7.823;
      const flare =
        (spicy ? 0.54 : 1.29) * t ** 1.53 +
        0.241 * sin(t * PI * 0.736) +
        0.164 * smoothstep(t, 0, 0.163) * (1 - smoothstep(t, 0.24, 0.81));
      const gather = smoothstep(t, spicy ? 0.041 : 0.022, spicy ? 0.196 : 0.127);
      const pleat = (sin(phase) + 0.31 * cos(2 * phase)) * (0.024 + 0.102 * t) * gather;
      const ease = (spicy ? 0.057 : 0.127) * smoothstep(t, 0, 0.11) * (1 - smoothstep(t, 0.23, 0.6));
      return [
        (0.822 + ease + flare + pleat + d) * sin(a),
        7.994 - t * h + 0.056 * t * t * cos(7 * a),
        (0.568 + ease + 0.83 * flare + pleat + d) * cos(a),
      ];
    };
    torso.push(surface(55, 172, (i, t) => dress(t * PI * 2, i / 54), spicy ? '#f5e9ef' : main));
    bindFabric(torso.at(-1),spicy?F.jersey:F.satin,1.5,(x,y)=>1-.29*bell(y-7.823,.131));
    if (gown) {
      // Üst etek belde sabit, etek ucunda daha serbest ve asimetrik.
      const overskirt = (a, t) => {
        const drop = 0.669 + 0.229 * cos(a + 0.59) + 0.048 * sin(a * 2);
        const ease = 0.019 + 0.064 * t * t * (1 + 0.36 * cos(7 * a + 1.69 * t));
        return dress(a, lerp(0.022, drop, t), ease);
      };
      torso.push(surface(48, 168, (i, u) => overskirt(u * 2 * PI, i / 47), '#272036'));
      bindFabric(torso.at(-1),F.satin,1.51);
      seam(torso, (t) => overskirt(2 * PI * t, 1), '#56495f', 0.013, 189);
      for (let j = 0; j < 96; j++)
        gem(torso, overskirt((PI * j) / 48, 0.981), j % 4 ? '#645474' : silver, j % 4 ? 0.013 : 0.024, true);
    }
    for (const t of [0.938, 0.975])
      seam(torso, (u) => dress(2 * PI * u, t, 0.008), spicy ? main : '#524460', spicy ? 0.024 : 0.013, 186);
    torso.push(
      surface(
        8,
        88,
        (i, t) => {
          const a = t * 2 * PI,
            v = i / 7;
          return [(0.826 + 0.1 * v) * sin(a), 8.088 - 0.257 * v, (0.598 + 0.05 * v) * cos(a)];
        },
        spicy ? accent : lining
      )
    );
    for (let i = 0; i < 2; i++)
      stitch(
        (t) => [(0.836 + 0.09 * i) * sin(t * 2 * PI), 8.073 - 0.228 * i, (0.602 + 0.049 * i) * cos(t * 2 * PI)],
        spicy ? lining : '#776a8c',
        0.009,
        74
      );
  }
  const pants = knit ? '#6383a5' : cyber ? '#2b2543' : suit || denim ? main : lining;
  const hips = profile([
    [7.596, f ? 0.858 : 0.946, 0.528],
    [7.17, 0.957, 0.57],
    [6.65, 0.961, 0.568],
    [6.135, 0.937, 0.53],
  ]);
  if (knit || denim || cyber) {
    const edge = hem - 0.042;
    const belt = (a, y, d = 0) => {
      const q = hips(y);
      return [(q.x + 0.019 + d) * sin(a), y, (q.y + 0.021 + d) * cos(a)];
    };
    torso.push(surface(6, 76, (i, t) => belt(t * 2 * PI, edge + 0.035 - (0.176 * i) / 5), knit ? '#5b6990' : navy));
    for (const a of [-0.856, -0.411, 0.411, 0.856, 2.677, 3.61])
      seam(torso, (t) => belt(a, edge + 0.024 - 0.167 * t, 0.008), pants, 0.033, 6);
    torso.push(bindFabric(P(new T.TorusGeometry(0.069, 0.014, 6, 28), silver, belt(0, edge - 0.065, 0.048), [1.48, 0.813, 1]),F.metal));
  }
  const wide = !skirt && !cyber;
  const trouser = profile([
    [0.435, 0.226, 0.236],
    [0.162, 0.446, 0.502],
    [0, 0.479, 0.534],
    [-0.55, 0.445, 0.509],
    [-1.17, 0.398, 0.45],
    [-2.578, 0.266, 0.309, 0.053],
    [-3.09, 0.237, 0.254, 0.043],
    [-3.974, 0.301, 0.326, -0.037],
    [-4.484, 0.266, 0.289, -0.034],
    [-5.54, 0.161, 0.178],
    [-5.96, 0.168, 0.177],
  ]);
  const leg = (a, y, d = 0) => {
    const p = trouser(y);
    const minR = wide ? (suit ? 0.35 : 0.393) : cyber ? 0.24 : 0;
    const creases = skirt
      ? 0
      : (0.023 * bell(y + 3, 0.54) + 0.033 * bell(y + 5.59, 0.37)) * sin(y * 16 + 3 * sin(a) + 1.3 * cos(2 * a));
    const z = skirt ? 0 : sin(8 * a) * 0.009 + creases;
    const x = (max(p.x, minR) + d + z) * sin(a);
    const depth = p.z + (max(p.y, minR * 1.072) + d + z) * cos(a);
    if (skirt || y < -0.889) return [x, y, depth];
    // Paçanın iç dikişi ağda ikiye ayrılarak ön ve arka orta dikişe bağlanır.
    const b = (a + PI * 0.5) * 0.5,
      q = hips(y + 6.5);
    const t = smoothstep(y, -0.889, 0.165);
    const half = (q.x + d) * sin(b) - base.hip;
    const crease = bell(sin(b), 0.059) * 0.026;
    const center = (q.y + d - crease) * cos(b);
    return [lerp(x, half, t), y, lerp(depth, center, t)];
  };
  legs.push(
    surface(101, 52, (i, t) => leg(t * 2 * PI - PI * 0.5, lerp(skirt ? 0.432 : 1.058, -5.935, i / 100)), skirt ? skin : pants)
  );
  bindFabric(legs.at(-1),trousers,.416,(x,y)=>1-(skirt?.38:.24)*bell(y-(skirt?-1.31:hem-6.63),.26));
  if (!skirt) {
    if (!suit) {
      for (const a of [-1.473, -1.533]) seam(legs, (t) => leg(a, 0.793 - 1.08 * t, 0.009), mix(pants, white, 0.048), 0.007);
      for (const j of [0, 0.044])
        seam(legs, (t) => leg(0.041 + 1.084 * t, 0.729 - 0.349 * sin(PI * t * 0.479) - j, 0.012), mix(pants, white, 0.133), 0.009);
      gem(legs, leg(1.116, 0.364, 0.021), silver, 0.032);
    }
    for (const a of [1.479, 1.568])
      seam(legs, (t) => leg(a, 0.756 - 6.591 * t, 0.005), track ? accent : mix(pants, white, 0.064), track ? 0.026 : 0.009, 89);
    for (const y of [-5.697, -5.768]) seam(legs, (t) => leg(t * PI * 2, y, 0.007), dark, 0.013);
  }
  // Ayakkabı tabanı, saya dikişi ve çapraz bağcıklar.
  const shoeEdge = r === 0 ? '#8795b1' : r === 3 ? '#181522' : silver;
  seam(legs, (t) => [0.325 * sin(2 * PI * t), -6.346, 0.374 + 0.676 * cos(2 * PI * t)], shoeEdge, 0.019, 42);
  for (const k of sides) {
    seam(legs, (t) => [k * (0.229 + 0.074 * t), -6.047 - 0.236 * t, 0.174 + 0.359 * t], shoeEdge, 0.012);
    if (!suit && !gown)
      for (let j = 0; j < 4; j++) {
        seam(
          legs,
          (t) => [k * (0.118 - 0.236 * t), -6.046 - 0.061 * j - 0.039 * t + 0.018 * sin(PI * t), 0.411 + 0.13 * j + 0.097 * t],
          r === 0 ? '#adb4cf' : accent,
          0.017,
          9
        );
      }
  }
  finishPieces(torso,weave);
  finishPieces(arms,weave);
  finishPieces(legs,trousers);
  return { torso, arms, legs, skirt };
}

## Karina ve Jungkook'un kumaşları

[Stüdyodaki kumaş kadrajı](studio.html?duet&r=0&z=4) omuzdan bele kadar olan dokuyu gösterir. Modeller sabit kalır. Kumaşın duruşu için [ThreadFit'in katman yaklaşımı](https://github.com/ycwdjb599-hub/ThreadFit/blob/main/ThreadFit/docs/LAYERS.md) referans alındı.

Kumaş verileri [Poly Haven'ın CC0 koleksiyonundan](https://polyhaven.com/license) gelir. Hırkada [Knitted Fleece](https://polyhaven.com/a/knitted_fleece), kotta [Denim Fabric 04](https://polyhaven.com/a/denim_fabric_04), takım elbisede [Poly Wool Herringbone](https://polyhaven.com/a/poly_wool_herringbone), tişört ve sahne modellerinde [Cotton Jersey](https://polyhaven.com/a/cotton_jersey), gece elbisesi ile takımın klapalarında [Crepe Satin](https://polyhaven.com/a/crepe_satin) kullanılır.

`assets/fabrics.bin` beş adet 256 × 256 RGBA katman içerir. R ve G normal yönünü, B normalize edilmiş dokuma parlaklığını, A yüzey pürüzlülüğünü saklar. Dosya projeye dahil olduğundan çalışma sırasında dışarıdan doku indirilmez.

Tekrar paketlemek için yukarıdaki beş setin 1K JPG dosyalarını aynı dizine `<set>-Diffuse.jpg`, `<set>-nor_gl.jpg`, `<set>-Rough.jpg` adlarıyla kaydet. Set adı bağlantının son kısmıdır. FFmpeg kurulu bir ortamda proje kökünden `node dev/pack-fabrics.mjs <dizin>` çalıştır.

## 66 grubun dönem kostümleri

Her idolün dört kostümü grubunun dört gerçek dönemine bağlıdır. Kostümler `js/donem.js` içindeki tablodan kurulur, elle modellenmiş Jungkook, Lisa, Karina, Felix ve Nayeon koleksiyonları öncelik taşır. Kostümler dönemin kalıbını, renklerini ve belirgin ayrıntılarını izler; üyeye özel birebir kopya değildir.

Dönemlerin çoğu, resmî klip ve sahne videolarının Dailymotion ve YouTube küçük görsellerine bakılarak yazıldı.

Güvenilir görsel bulunamayan, genel bilgiye ya da dönemin konseptine göre yazılan dönemler:

- RIIZE: Boom Boom Bass
- BOYNEXTDOOR: But Sometimes, Earth Wind & Fire, Nice Guy
- TWS: plot twist, hey! hey!
- TREASURE: DARARI, BOY. JIKJIN ve KING KONG tek kareyle yazıldı.
- THE BOYZ: MAVERICK
- CRAVITY: Adrenaline, Groovy
- P1Harmony: JUMP, Killin' It
- fromis_9: DM, Stay This Way
- Kep1er: We Fresh, Shooting Star
- VIVIZ: MANIAC
- ZEROBASEONE: CRUSH, Feel the POP
- MEOVV: TOXIC, MEOW, HANDS UP
- Hearts2Hearts: Butterflies
- ALLDAY PROJECT: ONE MORE TIME, LOOK AT ME
- CORTIS: FaSHioN, JoyRide
- QWER: Discord, T.B.H, Dear
- LNGSHOT: dört dönemin tamamı
- WayV: Regular
- OH MY GIRL: Dolphin (tek kare)
- WINNER: REALLY REALLY
- ASTRO: Blue Flame, Candy Sugar Pop
- GFRIEND: Rough
- TVXQ: Catch Me
- Super Junior: Mr. Simple
- BIGBANG: FANTASTIC BABY, BANG BANG BANG
- ILLIT: Cherish

## Para ve sunucu ölçümü

`node dev/denge.mjs [oturum] [gün]` ortalama bir oyuncuyu gün gün oynatır; koleksiyonun hızını, oyunların kazandırdığını ve ayda kaç sunucu isteği çıkacağını yazar. Ücret, ödül, yumurta ya da paketleme kuralı değişince yeniden çalıştır.
