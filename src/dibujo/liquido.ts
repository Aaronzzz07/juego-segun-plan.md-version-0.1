// Un charco dentro de la geoda: agua, miel o ámbar. Llega hasta el borde del hueco y deja ver el fondo.
import * as THREE from 'three';
import { Azar } from '../reglas/azar.ts';
import type { Forma } from './forma.ts';
import { soltar } from './programas.ts';
import { GLSL_RUIDO } from './ruido.ts';

export type Liquidos = 'agua' | 'miel' | 'ambar';
const CLASE: Record<Liquidos, number> = { agua: 0, miel: 1, ambar: 2 };
/** Lo hundida que queda la superficie respecto al borde. */
export const NIVEL = -0.13;

export class Liquido {
  readonly grupo = new THREE.Group();
  private malla: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private m = new THREE.Matrix4();
  /** `giro` lleva el eje Y hacia la boca; `rm` es el radio del hueco. */
  constructor(cual: Liquidos, semilla: number, colores: readonly THREE.Color[], forma: Forma, rm: number, giro: THREE.Quaternion, entorno: THREE.CubeTexture) {
    const a = new Azar(semilla, 'líquido'), N = 96, pos = [0, NIVEL, 0], borde = [0], idx: number[] = [], v = new THREE.Vector3(), inv = giro.clone().invert();
    for (let i = 0; i <= N; i++) { const d = forma.aro((i / N) * 6.2832), h = (forma.hueco(d) * 1.05) / rm; v.set(...d).multiplyScalar(h).applyQuaternion(inv); pos.push(v.x, NIVEL, v.z); borde.push(1); if (i) idx.push(0, i, i + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBorde', new THREE.Float32BufferAttribute(borde, 1)); g.setIndex(idx);
    this.malla = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uEnt: { value: entorno }, uC0: { value: colores[0] }, uC1: { value: colores[1] }, uC2: { value: colores[2] }, uCam: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector3(a.entre(0, 40), a.entre(0, 40), a.entre(0, 40)) }, uTiempo: { value: 0 }, uEncendido: { value: 0 }, uClase: { value: CLASE[cual] } },
      vertexShader: 'attribute float aBorde; varying float vB; varying vec3 vP; varying mat3 vM; void main(){ vB=aBorde; vP=position; vM=mat3(modelMatrix); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */ `precision highp float; precision highp int;
        ${GLSL_RUIDO}
        uniform samplerCube uEnt; uniform vec3 uC0,uC1,uC2,uCam,uS; uniform float uTiempo,uEncendido,uClase; varying vec3 vP; varying mat3 vM; varying float vB;
        // Una red de luz como la del fondo de una piscina.
        float red(vec2 p, float t){ vec2 q=p; float s=0.; for(int i=0;i<3;i++){ q+=vec2(sin(q.y*1.7+t+float(i)*2.1),cos(q.x*1.5-t*.8+float(i)))*.62; s+=1./length(vec2(sin(q.x+t*.3),cos(q.y-t*.2))/.32+.001); } return clamp(s*.42,0.,3.); }
        void main(){
          vec3 V=normalize(vP-uCam); float agua=step(uClase,.5), solido=step(1.5,uClase), t=uTiempo*(agua>.5?1.:.22);
          vec2 p=vP.xz; vec2 o=vec2(0.);
          // Ondas: vivas en el agua, lentas y gordas en la miel; el ámbar está quieto.
          for(int i=0;i<4;i++){ float f=float(i), g=uS.x+f*1.9, k=(agua>.5?7.:3.4)*(1.+f*.55); vec2 d=vec2(cos(g),sin(g)); o+=d*cos(dot(p,d)*k+t*(1.3+f*.5)+f*2.)*(agua>.5?.030:.050)/(1.+f*.4); }
          float gota=fract(uTiempo*.16), an=length(p-vec2(.18,-.12)); o+=agua*(p-vec2(.18,-.12))/(an+.02)*sin(an*46.-gota*62.)*.12*smoothstep(.05,.0,abs(an-gota*1.3)-.07)*(1.-gota);
          o=mix(o,vec2(ruido(vec3(p*3.,uS.x)),ruido(vec3(p*3.,uS.y)))*.05,solido);
          vec3 N=normalize(vec3(-o.x,1.,-o.y)); if(dot(N,V)>0.) N=-N;
          float fr=.03+.97*pow(1.-clamp(-dot(N,V),0.,1.),5.); vec3 R=normalize(vM*reflect(V,N)), refl=textureLod(uEnt,R,agua>.5?.5:1.4).rgb;
          vec3 D=refract(V,N,1./(agua>.5?1.33:1.5)); // Hasta el fondo: una bola tan ancha como el hueco en esa dirección.
          float ancho=length(p)/max(vB,.02); vec3 w0=vP/ancho; float b=dot(w0,D), L=(-b+sqrt(max(b*b-dot(w0,w0)+1.03,0.)))*min(ancho,1.35); vec3 q=vP+D*L;
          float hondo=1.-exp(-L*(agua>.5?1.15:solido>.5?1.5:2.6)); vec3 c=mix(uC0,uC1,hondo*(agua>.5?.95:.85)); float a=hondo*(agua>.5?.55:solido>.5?.56:.90);
          vec3 luz=c*(.10+uEncendido*(.42+.3*uC2));
          if(agua>.5) luz+=uC2*red(q.xz*3.2+uS.xy,uTiempo*.8)*.30*uEncendido*smoothstep(1.9,.1,L);
          else { // Velos atrapados dentro.
            vec3 m=vP+D*.26; float n=fbm(vec3(m.x*2.2,m.y*3.,m.z*5.5)+uS+vec3(0.,t*.1,0.),4); luz*=.72+.9*smoothstep(-.25,.45,n); luz+=uC2*.5*uEncendido*smoothstep(.55,.0,L)*(1.-solido*.5); }
          // Burbujas a dos profundidades.
          for(int i=0;i<2;i++){ float f=float(i); vec3 z=vP+D*(.10+.24*f); vec2 u=z.xz*(5.2+3.*f)+uS.yz*(1.+f)+vec2(0.,agua*uTiempo*.12); ivec2 k=ivec2(floor(u)); vec3 r=azar3(ivec3(k,i+3)); vec2 w=fract(u)-.3-.4*r.xy; float ra=.06+.16*r.z*r.z, l=length(w)/ra;
            float hay=step(agua>.5?.62:.80,r.x)*step(length(z)/ancho,.93); float aro=smoothstep(1.,.86,l)*smoothstep(.55,.95,l), br=smoothstep(.34,.0,length(w/ra-vec2(-.4,-.45))); luz+=hay*(uC2*aro*.55+vec3(1.)*br*1.2)*(.15+uEncendido); luz*=1.-hay*.35*smoothstep(1.,.5,l); }
          gl_FragColor=vec4(luz*a*1.5+refl*fr*mix(1.2,.45,solido),mix(a,1.,fr)); }`,
    }));
    this.malla.renderOrder = 4; this.malla.frustumCulled = false; this.grupo.add(this.malla);
  }
  actualizar(tiempo: number, encendido: number, camara: THREE.Camera): void {
    const u = this.malla.material.uniforms; this.grupo.updateWorldMatrix(true, false);
    u.uCam!.value.setFromMatrixPosition(camara.matrixWorld).applyMatrix4(this.m.copy(this.grupo.matrixWorld).invert()); u.uTiempo!.value = tiempo; u.uEncendido!.value = Math.min(1.2, encendido);
  }
  liberar(): void { this.malla.geometry.dispose(); soltar(this.malla.material); this.grupo.removeFromParent(); }
}
