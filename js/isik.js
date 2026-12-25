// Bütün figürlerin ortak ışığı: yumuşak üç ton, gök ve zemin yansıması, mat kenar ışığı.
import * as T from 'three';

export const LIGHT = `
  const vec3 SUN=vec3(-.46,.57,.68);
  /** base: boya, N: yüzey, V: göze doğru, cool: gölgenin rengi, soft: geçişin genişliği */
  vec3 lit(vec3 base,vec3 N,vec3 V,vec3 cool,float soft){
    float key=dot(N,SUN);
    float day=smoothstep(.06-soft,.06+soft,key);
    float deep=smoothstep(-.25,-.8,key);
    vec3 c=base*mix(cool,vec3(1.),day);
    c*=1.-.1*deep;
    // Işığa dönük yüzeyler çok hafif açılır, alttan zemin rengi vurur.
    c*=1.+.07*smoothstep(.45,.95,key);
    c*=mix(vec3(1.03,.985,.97),vec3(.99,1.,1.025),N.y*.5+.5);
    return c;
  }
  float rimOf(vec3 N,vec3 V){
    return smoothstep(.55,.95,1.-max(0.,dot(N,V)))*smoothstep(-.1,.6,dot(N,vec3(.72,.5,-.2)));
  }
`;

// Düşen gölge: aynı ağ ekranda biraz aşağı ve geriye kaydırılıp yalnız koyulaştırarak çizilir.
// En küçük değer alındığı için üst üste binen tutamlar gölgeyi iki kez karartmaz.
const cache = new Map();
export function castOnto(geometry, tone, [x, y, z]) {
  const id = [tone, x, y, z].join();
  if (!cache.has(id))
    cache.set(
      id,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: T.CustomBlending,
        blendEquation: T.MinEquation,
        blendEquationAlpha: T.MaxEquation,
        uniforms: { tone: { value: new T.Color(tone) }, slide: { value: new T.Vector3(x, y, z) } },
        vertexShader: `
          uniform vec3 slide;
          void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);
            p.xyz+=slide*length(modelMatrix[0].xyz);
            gl_Position=projectionMatrix*p;
          }`,
        fragmentShader: `
          uniform vec3 tone;
          void main(){
            gl_FragColor=vec4(tone,0.);
            #include <colorspace_fragment>
            gl_FragColor.a=0.;
          }`,
      })
    );
  return new T.Mesh(geometry, cache.get(id));
}
/** Tenin gölgede aldığı renk. */
export const shade = (skin) => {
  const c = new T.Color(skin);
  return '#' + c.setRGB(c.r * 0.95, c.g * 0.78, c.b * 0.78).getHexString();
};
