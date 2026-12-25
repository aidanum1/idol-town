// One draw per garment group. Strips share texture data, but not the surface response.
import * as T from 'three';
import { LIGHT } from './isik.js';

export const fabric = Object.freeze({
  vinyl: -6,
  stitch: -5,
  leather: -4,
  thread: -3,
  metal: -2,
  skin: -1,
  knit: 0,
  denim: 1,
  wool: 2,
  jersey: 3,
  satin: 4,
});

function scans(bytes, width) {
  const tex = new T.DataArrayTexture(bytes, width, width, 5);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const neutral = scans(new Uint8Array(Array.from({ length: 5 }, () => [128, 128, 128, 214]).flat()), 1);
const clothMap = { value: neutral };
let pending;
export function loadFabrics() {
  if (!pending)
    pending = fetch(new URL('../assets/fabrics.bin', import.meta.url))
      .then(async (res) => {
        if (!res.ok) throw new Error(res.statusText);
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.length !== 5 * 256 * 256 * 4) throw new Error('Invalid fabric array');
        clothMap.value = scans(bytes, 256);
        neutral.dispose();
      })
      .catch((err) => console.warn('Kumaş dokusu yüklenemedi', err));
  return pending;
}

// Bind in the unposed pattern so the weave follows the elbow and cuff.
export function bindFabric(geometry, kind, wrap = 0, shade = null) {
  const pos = geometry.attributes.position;
  const attr = new T.BufferAttribute(new Float32Array(pos.count * 4), 4);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const u = wrap ? wrap * Math.atan2(x, z) : x;
    const ao = shade ? shade(x, y, z) : 1;
    attr.setXYZW(i, u, y, kind, ao);
  }
  if (wrap) {
    // Split the back seam per triangle, never interpolate across the whole circumference.
    for (let i = 0; i < pos.count; i += 3) {
      if (
        Math.max(attr.getX(i), attr.getX(i + 1), attr.getX(i + 2)) - Math.min(attr.getX(i), attr.getX(i + 1), attr.getX(i + 2)) >
        Math.PI * wrap
      )
        for (let j = i; j < i + 3; j++) if (attr.getX(j) < 0) attr.setX(j, attr.getX(j) + 2 * Math.PI * wrap);
    }
  }
  geometry.setAttribute('tailoring', attr);
  return geometry;
}
export function finishPieces(parts, kind) {
  for (const part of parts) if (!part.hasAttribute('tailoring')) bindFabric(part, kind);
}

export const textile = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  uniforms: { clothMap },
  vertexShader: `
    attribute vec4 tailoring;
    varying vec3 n,eye,base;
    varying vec4 pattern;
    void main(){
      n=normalMatrix*normal;
      base=color;
      pattern=tailoring;
      vec4 p=modelViewMatrix*vec4(position,1.);
      eye=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader: `
    uniform highp sampler2DArray clothMap;
    varying vec3 n,eye,base;
    varying vec4 pattern;
    ${LIGHT}
    void main(){
      vec3 N=normalize(n),V=normalize(eye);
      if(dot(N,V)<0.)N=-N;
      float id=floor(pattern.z+.5);
      float wrap=mix(1.,pattern.w,.55);
      float edge=rimOf(N,V);
      float key=dot(N,SUN);
      vec3 c;
      if(abs(id+1.)<.5){
        // Ten: gölge sınırında sıcak bir geçiş.
        c=lit(base,N,V,vec3(.95,.8,.8),.1);
        c+=base*vec3(.05,-.012,-.008)*exp(-pow((key-.06)/.12,2.));
        c+=base*.07*edge;
      }else if(id> -.5){
        bool knit=id<.5,denim=abs(id-1.)<.5,wool=abs(id-2.)<.5,satin=id>3.5;
        float scale=knit?.566:denim?.61:wool?.733:satin?1.01:1.08;
        float yarn=texture(clothMap,vec3(pattern.xy*scale,id)).b-.502;
        vec3 dye=base*(1.+yarn*(knit?.62:denim?.38:wool?.3:satin?0.:.14));
        if(denim)dye*=1.+.3*(texture(clothMap,vec3(pattern.xy*vec2(.042,.16),1.)).b-.5);
        // Yün ve örgüde geniş geçiş, dokuma kumaşta daha net kıvrım.
        c=lit(dye,N,V,denim?vec3(.7,.7,.84):vec3(.79,.72,.84),knit||wool?.2:satin?.26:.1);
        if(satin)c+=base*.17*smoothstep(.55,.95,key)+base*.08*smoothstep(.1,.0,abs(key+.32));
        c+=(sqrt(base)*.09+.01)*edge*(knit||wool?1.5:.8);
      }else if(id< -5.5||abs(id+4.)<.5){
        // Mat deri: derin gölge, geniş ve sönük bir ışık alanı.
        c=lit(base,N,V,vec3(.56,.52,.68),.12);
        c+=(base*.22+.018)*smoothstep(.62,.9,dot(N,normalize(SUN+V)));
        c+=(base*.25+.03)*edge;
      }else if(abs(id+2.)<.5){
        c=base*mix(vec3(.62,.55,.66),vec3(1.05),smoothstep(-.1,.25,key))+base*.2*smoothstep(.7,.85,key);
      }else c=lit(base,N,V,vec3(.72,.66,.8),.08);
      if(abs(id+5.)<.5){
        float d=pattern.x*24.;
        c*=mix(.85,mix(.45,1.,smoothstep(.08,.19,abs(fract(d)-.5))),1.-smoothstep(.25,.71,fwidth(d)));
      }
      c*=mix(vec3(.7,.62,.76),vec3(1.),wrap);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.972,.975),.07);
    }`,
});

/** Kendi renginin koyusuyla çizilen ince kontur. Takı ve dikişler konturlanmaz. */
export const outline = new T.ShaderMaterial({
  side: T.BackSide,
  vertexColors: true,
  vertexShader: `
    attribute vec4 tailoring;
    varying vec3 ink;
    void main(){
      ink=mix(color*vec3(.3,.23,.32),vec3(.05,.025,.05),.35);
      vec4 p=modelViewMatrix*vec4(position,1.);
      bool plain=abs(tailoring.z+2.)<.5||abs(tailoring.z+3.)<.5||abs(tailoring.z+5.)<.5;
      p.xyz+=normalize(normalMatrix*normal)*(plain?0.:min(.02,-p.z*.0011));
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader: `
    varying vec3 ink;
    void main(){
      gl_FragColor=vec4(ink,1.);
      #include <colorspace_fragment>
    }`,
});
// Saçta kontur daha ince ve saçın kendi rengine yakındır, katmanlar kesilmez.
const hairline = outline.clone();
hairline.vertexShader = outline.vertexShader
  .replace('mix(color*vec3(.3,.23,.32),vec3(.05,.025,.05),.35)', 'mix(color*vec3(.56,.44,.48),vec3(.05,.025,.05),.1)')
  .replace('min(.02,-p.z*.0011)', 'min(.012,-p.z*.0007)');
export function inked(m, soft = false) {
  m.add(new T.Mesh(m.geometry, soft ? hairline : outline));
  return m;
}
