// La mesa de trabajo: madera oscura que se pierde en la penumbra.
import * as THREE from 'three';
import { type Horno, materialDeHorno } from './horno.ts';
import { GLSL_RUIDO, enrollado } from './ruido.ts';

const MADERA = /* glsl */ `
precision highp float; precision highp int; varying vec2 vUv; uniform int uSalida; uniform float uLado;
${GLSL_RUIDO}
vec2 madera(vec2 p, out vec3 col){
  float ancho=1.9, fila=floor(p.y/ancho+.37), y=fract(p.y/ancho+.37); float a=azar3(ivec3(int(fila),7,2)).x;
  vec2 g=vec2(p.x+a*37.,p.y+a*11.);
  // Vetas de la madera: anillos muy estirados y deformados.
  float onda=ruido(vec3(g.x*.22,g.y*.9,a*20.))*1.1+.3*ruido(vec3(g.x*.7,g.y*2.6,a*9.));
  float anillo=.5+.5*sin((y*3.+onda*2.6)*6.283);
  float fibra=fbm(vec3(g.x*1.6,g.y*17.,a*30.),4), poro=smoothstep(.2,.5,ruido(vec3(g.x*4.5,g.y*38.,a*9.)));
  float junta=smoothstep(.0,.010,y)*smoothstep(1.,.990,y);
  float mancha=fbm(vec3(p*.5,3.),4);
  float raya=smoothstep(.022,.0,abs(ruido(vec3(p.x*.7+p.y*1.9,p.y*.6-p.x*.4,8.))))*smoothstep(.15,.45,ruido(vec3(p*1.1,2.)));
  float h=.5+.05*anillo+.14*fibra-.10*poro-.05*raya; h*=mix(.3,1.,junta);
  col=mix(vec3(.030,.019,.014),vec3(.105,.062,.038),clamp(.25+.4*anillo+.55*fibra+.4*mancha+.3*(a-.5),0.,1.));
  col*=1.-.38*poro; col*=mix(.15,1.,junta); col*=.8+.5*smoothstep(-.4,.4,mancha); col+=vec3(.02,.014,.01)*raya;
  float r=.66+.12*fibra-.06*anillo-.16*smoothstep(.0,.4,mancha)+.1*poro;
  return vec2(h,clamp(r,.35,.95));
}
void main(){ vec2 p=(vUv-.5)*16.; vec3 c, z; vec2 s; float e=16./uLado, al[3];
  for(int i=0;i<(uSalida==0?1:3);i++){ vec2 x=madera(p+(i==0?vec2(0):i==1?vec2(e,0):vec2(0,e)),z); al[i]=x.x; if(i==0){ s=x; c=z; } }
  gl_FragColor=uSalida==0?vec4(sqrt(c),s.y):vec4(normalize(vec3(al[0]-al[1],al[0]-al[2],e*34.))*.5+.5,1.);
}`;

let madera: THREE.ShaderMaterial | null = null;
export const materialMadera = (): THREE.ShaderMaterial => madera ??= materialDeHorno(MADERA, { uSalida: { value: 0 }, uLado: { value: 1024 } }, enrollado());

export class Mesa {
  readonly malla: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  readonly u = { uSombra: { value: new THREE.Vector4(0, 0, 1, 0.8) }, uSombra2: { value: new THREE.Vector4(0, 0, 1, 0) }, /** Polvo de la mina sobre la madera: color y cuánto hay. */ uPolvo: { value: new THREE.Vector4(0.4, 0.33, 0.25, 0) } };
  private destinos: THREE.WebGLRenderTarget[];
  constructor(horno: Horno, lado: number) {
    const m = materialMadera(); m.uniforms.uLado!.value = lado;
    this.destinos = [0, 1].map((salida) => {
      const r = new THREE.WebGLRenderTarget(lado, lado, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
      r.texture.anisotropy = 8;
      m.uniforms.uSalida!.value = salida; horno.pintar(m, r);
      return r;
    });
    const mat = new THREE.MeshStandardMaterial({ map: this.destinos[0]!.texture, normalMap: this.destinos[1]!.texture, roughness: 1, metalness: 0, envMapIntensity: 0.22, transparent: true, normalScale: new THREE.Vector2(0.8, 0.8) });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMesa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMesa=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMesa; uniform vec4 uSombra,uSombra2,uPolvo;')
        .replace('#include <map_fragment>', /* glsl */ `vec4 mt=texture2D(map,vMapUv); diffuseColor.rgb=mt.rgb*mt.rgb;
          float pv=uPolvo.w*smoothstep(3.4,.4,length(vMesa.xz))*(.35+.9*smoothstep(.45,.85,mt.a)); diffuseColor.rgb=mix(diffuseColor.rgb,uPolvo.rgb*.42,clamp(pv,0.,.85));
          // Sombra de contacto bajo la piedra (o sus dos mitades).
          float dc=length((vMesa.xz-uSombra.xy)/uSombra.z), dc2=length((vMesa.xz-uSombra2.xy)/uSombra2.z);
          float contacto=(1.-uSombra.w*exp(-dc*dc*2.6))*(1.-uSombra2.w*exp(-dc2*dc2*2.6));
          diffuseColor.rgb*=contacto;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mt.a;')
        .replace('#include <opaque_fragment>', /* glsl */ `outgoingLight*=mix(.35,1.,contacto);
          diffuseColor.a*=smoothstep(7.8,2.4,length(vMesa.xz*vec2(1.,1.05)));
          #include <opaque_fragment>`);
    };
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), mat);
    this.malla.rotation.x = -Math.PI / 2;
    this.malla.receiveShadow = true; this.malla.renderOrder = -5;
  }
  liberar(): void { this.destinos.forEach((d) => d.dispose()); this.malla.geometry.dispose(); this.malla.material.dispose(); }
}
