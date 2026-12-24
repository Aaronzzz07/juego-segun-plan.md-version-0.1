// Interior de galaxia: una espiral con volumen que gira dentro del hueco, con estrellas de verdad en 3D.
import * as THREE from 'three';
import { soltar } from './programas.ts';
import { Azar } from '../reglas/azar.ts';
import { GLSL_RUIDO } from './ruido.ts';

const FRAG = /* glsl */ `
precision highp float; precision highp int;
${GLSL_RUIDO}
uniform vec3 uC0,uC1,uC2,uCam; uniform float uTiempo,uEncendido,uGiro,uVueltas,uFase; uniform vec3 uS;
varying vec3 vP;
vec4 gas(vec3 p){
  float r=length(p.xz); if(r>1.) return vec4(0.);
  float an=atan(p.z,p.x)+uGiro/(.35+r);
  float brazo=.5+.5*cos(2.*an-uVueltas*log(r+.09)*2.+uFase);
  vec3 q=vec3(cos(-uGiro/(.35+r))*p.x-sin(-uGiro/(.35+r))*p.z,p.y*1.8,sin(-uGiro/(.35+r))*p.x+cos(-uGiro/(.35+r))*p.z);
  float n=ruido(q*3.1+uS)+.5*ruido(q*6.7+uS*2.);
  brazo=pow(clamp(brazo+.5*n,0.,1.3),3.2);
  float grueso=mix(.05,.13,smoothstep(.9,.1,r));
  float disco=exp(-pow(p.y/grueso,2.))*smoothstep(1.,.55,r);
  float nucleo=exp(-dot(p*vec3(1.,1.55,1.),p*vec3(1.,1.55,1.))*70.);
  float velo=exp(-pow(p.y/.34,2.))*smoothstep(1.,.2,r)*max(0.,.25+.75*n)*.22;
  float polvo=smoothstep(.15,.75,ruido(q*4.3+uS.zxy+5.))*disco*.8;
  vec3 c=mix(uC2,uC0,smoothstep(.03,.34,r+.1*n)); c=mix(c,uC1,smoothstep(.34,.85,r+.25*n));
  c=mix(c,vec3(1.),smoothstep(1.2,2.3,brazo)*.35);
  float hilos=.35+1.3*smoothstep(-.35,.7,ruido(q*9.+uS.yzx)+.5*ruido(q*19.));
  vec3 luz=c*(disco*(brazo*2.4*hilos+.14)*(1.-.8*polvo)+velo*.35)+mix(uC2,vec3(1.,.93,.82),.6)*nucleo*4.2;
  return vec4(luz,disco*(.7+brazo*2.6+polvo*4.)+nucleo*6.+velo*1.2);
}
void main(){
  vec3 d=normalize(vP-uCam); float b=dot(uCam,d), c=dot(uCam,uCam)-1.; float h=b*b-c; if(h<0.) discard;
  h=sqrt(h); float t0=max(0.,-b-h), t1=-b+h; float paso=(t1-t0)/float(PASOS);
  // Se empieza en un punto distinto por píxel para que no se vean capas.
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 suma=vec3(0.); float tapa=1.;
  for(int i=0;i<PASOS;i++){ vec3 p=uCam+d*(t0+paso*(float(i)+j)); vec4 g=gas(p);
    suma+=tapa*g.rgb*paso*3.1; tapa*=exp(-g.a*paso*1.3); }
  gl_FragColor=vec4(suma*uEncendido,(1.-tapa)*uEncendido);
}`;

export class Galaxia {
  readonly grupo = new THREE.Group();
  private volumen: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private estrellas: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private inversa = new THREE.Matrix4();

  constructor(semilla: number, colores: readonly THREE.Color[], pasos: number, dpr: number) {
    const a = new Azar(semilla, 'galaxia');
    this.volumen = new THREE.Mesh(new THREE.SphereGeometry(1.001, 32, 20), new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: FRAG, defines: { PASOS: pasos }, side: THREE.FrontSide, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uC0: { value: colores[0] }, uC1: { value: colores[1] }, uC2: { value: colores[2] }, uCam: { value: new THREE.Vector3() },
        uTiempo: { value: 0 }, uEncendido: { value: 0 }, uGiro: { value: 0 }, uVueltas: { value: a.entre(1.0, 1.7) }, uFase: { value: a.entre(0, 6.28) },
        uS: { value: new THREE.Vector3(a.entre(0, 50), a.entre(0, 50), a.entre(0, 50)) },
      },
    }));
    this.volumen.renderOrder = 5;
    const n = 620, pos = new Float32Array(n * 3), dat = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const disco = i < n * 0.62, r = Math.pow(a.fraccion(), disco ? 0.62 : 0.4) * 0.97, g = a.entre(0, 6.2832);
      if (disco) pos.set([Math.cos(g) * r, a.entre(-1, 1) * 0.09 * (1.2 - r), Math.sin(g) * r], i * 3);
      else { const d = a.direccion(); pos.set([d[0] * r, d[1] * r, d[2] * r], i * 3); }
      const c = a.fraccion();
      const col = c < 0.25 ? colores[0] : c < 0.5 ? colores[1] : new THREE.Color(1, 0.97, 0.92);
      dat.set([col.r * 0.7 + 0.3, col.g * 0.7 + 0.3, col.b * 0.7 + 0.3, Math.pow(a.fraccion(), 5) * 0.9 + 0.16], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aDato', new THREE.BufferAttribute(dat, 4));
    this.estrellas = new THREE.Points(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTiempo: { value: 0 }, uEncendido: { value: 0 }, uPx: { value: dpr }, uGiro: { value: 0 }, uAlto: { value: 800 } },
      vertexShader: /* glsl */ `attribute vec4 aDato; uniform float uTiempo,uPx,uGiro,uAlto; varying vec4 vD;
        void main(){ float r=length(position.xz), g=uGiro/(.35+r), c=cos(g), s=sin(g); vec3 p=vec3(c*position.x-s*position.z,position.y,s*position.x+c*position.z);
          vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float e=length(modelMatrix[0].xyz);
          float tit=.72+.28*sin(uTiempo*(1.5+3.*fract(aDato.w*37.))+position.x*40.); vD=vec4(aDato.rgb,(.25+aDato.w*1.4)*tit);
          gl_PointSize=max(1.6*uPx,uAlto*e*(.012+.040*aDato.w)/-v.z*1.6); }`,
      fragmentShader: /* glsl */ `varying vec4 vD; uniform float uEncendido; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q);
          float cruz=max(0.,1.-abs(q.x)*9.)*max(0.,1.-abs(q.y))+max(0.,1.-abs(q.y)*9.)*max(0.,1.-abs(q.x));
          float f=exp(-d*d*11.)*2.2+cruz*.35*smoothstep(.35,1.,vD.a); gl_FragColor=vec4(vD.rgb*f*vD.a*uEncendido*2.4,1.); }`,
    }));
    this.estrellas.renderOrder = 6;
    this.grupo.add(this.volumen, this.estrellas);
  }
  actualizar(tiempo: number, encendido: number, camara: THREE.Camera, alto: number): void {
    this.grupo.updateWorldMatrix(true, false);
    const u = this.volumen.material.uniforms, e = this.estrellas.material.uniforms;
    u.uCam!.value.setFromMatrixPosition(camara.matrixWorld).applyMatrix4(this.inversa.copy(this.volumen.matrixWorld.copy(this.grupo.matrixWorld)).invert());
    u.uTiempo!.value = e.uTiempo!.value = tiempo;
    u.uEncendido!.value = e.uEncendido!.value = encendido;
    u.uGiro!.value = tiempo * 0.085; e.uGiro!.value = tiempo * 0.085;
    e.uAlto!.value = alto;
  }
  liberar(): void { for (const o of [this.volumen, this.estrellas]) { o.geometry.dispose(); soltar(o.material); } }
}
