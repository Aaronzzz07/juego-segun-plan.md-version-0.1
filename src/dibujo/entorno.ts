// El «estudio fotográfico» que se refleja en los cristales: oscuro, con pocas luces bien puestas.
import * as THREE from 'three';
import { GLSL_CARA, type Horno, cuboDestino, materialDeHorno } from './horno.ts';

const ESTUDIO = /* glsl */ `
precision highp float;
${GLSL_CARA}
float panel(vec3 d, vec3 c, vec2 t, float borde){
  float k=dot(d,c); if(k<=.02) return 0.;
  vec3 u=normalize(cross(vec3(0,1,0),c)), v=cross(c,u); vec2 q=vec2(dot(d,u),dot(d,v))/k;
  vec2 m=smoothstep(t+borde,t-borde,abs(q)); return m.x*m.y*(.18+.82*pow(clamp(q.y/t.y*.5+.5,0.,1.),1.6))*(.6+.4*(q.x/t.x*.5+.5));
}
float foco(vec3 d, vec3 c, float r){ return smoothstep(r,r*.45,acos(clamp(dot(d,normalize(c)),-1.,1.))); }
void main(){
  vec3 d=direccionDeCara(vUv);
  vec3 c=mix(vec3(.016,.017,.024),vec3(.05,.056,.08),smoothstep(-.3,1.,d.y));
  c+=vec3(.05,.045,.05)*pow(max(0.,1.-abs(d.y)),6.);
  c+=vec3(1.,.95,.88)*6.5*panel(d,normalize(vec3(-.62,.66,.52)),vec2(.44,.27),.035);
  c+=vec3(.72,.86,1.)*5.*panel(d,normalize(vec3(.95,.22,.22)),vec2(.075,.62),.02);
  c+=vec3(.80,.9,1.)*7.*panel(d,normalize(vec3(.12,.52,-.95)),vec2(.7,.075),.025);
  c+=vec3(1.,.82,.66)*2.6*panel(d,normalize(vec3(-.95,.05,-.25)),vec2(.05,.4),.02);
  c+=vec3(1.,.97,.92)*46.*(foco(d,vec3(.35,.95,.45),.035)+foco(d,vec3(-.15,.62,.95),.024)+foco(d,vec3(.62,.55,.72),.022)+foco(d,vec3(-.75,.32,.7),.018));
  c+=vec3(.85,.92,1.)*34.*(foco(d,vec3(.5,.72,-.5),.028)+foco(d,vec3(-.55,.85,-.3),.024)+foco(d,vec3(.1,.28,1.),.014)+foco(d,vec3(.85,.62,.1),.02));
  gl_FragColor=vec4(c,1.);
}`;

let estudio: THREE.ShaderMaterial | null = null;
export const materialEstudio = (): THREE.ShaderMaterial => estudio ??= materialDeHorno(ESTUDIO, {});

export function crearEntorno(horno: Horno): { nitido: THREE.WebGLCubeRenderTarget; suave: THREE.Texture } {
  const nitido = cuboDestino(256, THREE.HalfFloatType);
  horno.cubo(materialEstudio(), nitido);
  const pmrem = new THREE.PMREMGenerator(horno.renderer);
  const suave = pmrem.fromCubemap(nitido.texture).texture;
  pmrem.dispose();
  return { nitido, suave };
}
