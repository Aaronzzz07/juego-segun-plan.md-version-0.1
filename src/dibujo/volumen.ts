// Lo que flota dentro del hueco: niebla, aurora, un sol, una tormenta o un agujero negro.
// Todos comparten la misma esfera; cada uno trae su propia receta. Añadir otro es añadir una entrada.
import * as THREE from 'three';
import { soltar } from './programas.ts';
import { Azar } from '../reglas/azar.ts';
import { GLSL_RUIDO, enrollado } from './ruido.ts';

const CABEZA = /* glsl */ `
precision highp float; precision highp int;
${GLSL_RUIDO}
uniform vec3 uC0,uC1,uC2,uCam,uS,uChispa; uniform float uTiempo,uEncendido,uRayo;
varying vec3 vP;
float azarPx(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }
`;
/** Recorre la esfera a pasos: `gas` da la luz (rgb) y lo que tapa (a) en cada punto. */
const NUBE = (gas: string, tapa: string): string => /* glsl */ `${CABEZA}
${gas}
void main(){
  vec3 d=normalize(vP-uCam); float b=dot(uCam,d), c=dot(uCam,uCam)-1.; float h=b*b-c; if(h<0.) discard;
  h=sqrt(h); float t0=max(0.,-b-h), t1=-b+h, paso=(t1-t0)/float(PASOS), j=azarPx();
  vec3 suma=vec3(0.); float tapa=1.;
  for(int i=0;i<PASOS;i++){ vec3 p=uCam+d*(t0+paso*(float(i)+j)); vec4 g=gas(p); suma+=tapa*g.rgb*paso; tapa*=exp(-g.a*paso*${tapa}); if(tapa<.02) break; }
  gl_FragColor=vec4(suma*uEncendido,(1.-tapa)*uEncendido);
}`;

const RECETAS: Record<string, string> = {
  // La y apunta a la boca del hueco: la niebla se queda en el fondo y rebosa un poco.
  niebla: NUBE(/* glsl */ `vec4 gas(vec3 p){
    float r=length(p); if(r>1.) return vec4(0.);
    vec3 q=p*2.1+uS+vec3(uTiempo*.05,-uTiempo*.03,uTiempo*.04); q+=.4*vec3(ruido(q*1.3),ruido(q*1.3+9.),ruido(q*1.3+21.));
    float n=fbm(q,3), alto=smoothstep(.34,-.45,p.y+.85*n), v=alto*smoothstep(1.,.8,r)*smoothstep(-.22,.42,n+.16);
    float luz=.55+.8*smoothstep(-.7,.3,p.y); vec3 c=mix(uC1,uC0,smoothstep(-.2,.5,n+.3*p.y))*luz+uC2*.25*smoothstep(.0,-.8,p.y);
    return vec4(c*v*1.75,v*2.1); }`, '1.'),

  aurora: NUBE(/* glsl */ `vec4 gas(vec3 p){
    float r=length(p); if(r>1.) return vec4(0.); vec3 s=vec3(0.); float a=0.;
    for(int i=0;i<3;i++){ float f=float(i), g=uS.x+f*1.15; vec2 e=vec2(cos(g),sin(g)); float u=dot(p.xz,e), v=dot(p.xz,vec2(-e.y,e.x));
      // Una cortina que ondea; los rayos suben por ella.
      float pos=(f-1.)*.36+.2*sin(v*2.6+uTiempo*.42+f*2.)+.1*sin(v*6.1-uTiempo*.31+f)+.06*p.y;
      float ancho=.072+.04*sin(v*3.+f+uTiempo*.2), hoja=exp(-pow((u-pos)/ancho,2.));
      float pie=-.42+.16*sin(v*3.7+f*1.7+uTiempo*.25), y=(p.y-pie)/1.05;
      float rayos=.42+.9*smoothstep(-.35,.6,ruido(vec3(v*9.+f*7.,p.y*.7,uTiempo*.32+f))+.5*ruido(vec3(v*23.,p.y*.5,uTiempo*.5)));
      float k=hoja*smoothstep(-.04,.05,y)*exp(-max(0.,y)*1.75)*rayos*smoothstep(1.,.75,r);
      vec3 c=mix(uC0,uC1,smoothstep(.12,.75,y)); c=mix(vec3(1.),c,smoothstep(.0,.1,y)); s+=c*k; a+=k; }
    return vec4(s*7.,a*1.1); }`, '1.'),

  tormenta: NUBE(/* glsl */ `vec4 gas(vec3 p){
    float r=length(p*vec3(1.,1.12,1.)); if(r>1.) return vec4(0.);
    float g=uTiempo*.12/(.5+r), c=cos(g), s=sin(g); vec3 q=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z)*2.5+uS; q+=.35*ruido(q*1.7+uTiempo*.1);
    float n=fbm(q,4), v=smoothstep(-.12,.3,n+.42-r*.62);
    // La luz viene del último rayo; sin él, casi negra con los bordes plateados.
    float fl=uRayo*(.35+2.4*exp(-dot(p-uChispa,p-uChispa)*5.)); vec3 k=uC1*(.30+1.0*smoothstep(-.3,.75,p.y+n*.9))+uC0*fl*(.35+.9*smoothstep(.35,-.1,n));
    return vec4(k*v*4.6,v*7.); }`, '1.'),

  // El sol: superficie que hierve, manchas, corona de rayos y llamaradas.
  sol: /* glsl */ `${CABEZA}
  void main(){
    vec3 d=normalize(vP-uCam); float b=dot(uCam,d), cc=dot(uCam,uCam), h2=cc-b*b, R=.40, h=sqrt(max(h2,0.));
    vec3 luz=vec3(0.); float tapa=0.; vec3 cerca=uCam-d*b;
    if(h<R){ float t=-b-sqrt(R*R-h2); vec3 n=(uCam+d*t)/R, q=n*3.2+uS; float gi=uTiempo*.12; q.xz=mat2(cos(gi),-sin(gi),sin(gi),cos(gi))*q.xz;
      q+=.3*vec3(ruido(q*2.+uTiempo*.25),ruido(q*2.+7.),ruido(q*2.-uTiempo*.2+15.)); float f=fbm(q*1.6,4), g=abs(ruido(q*4.5+uTiempo*.35));
      float mu=max(0.,-dot(n,d)), mancha=smoothstep(.30,.42,ruido(q*.95+30.));
      float cal=clamp(.5+.9*f+.35*(1.-g)-.75*mancha,0.,1.4); luz=mix(uC1*.75,uC0*1.25,smoothstep(.1,.8,cal)); luz=mix(luz,vec3(1.,.94,.75),smoothstep(.75,1.3,cal)); luz*=(.62+1.15*cal*cal)*(.35+.65*mu); tapa=1.; }
    // Corona: rayos que salen del disco, distintos según hacia dónde.
    vec3 u=normalize(cerca+1e-4); float fuera=max(0.,h-R), ray=.55+.75*ruido(u*4.5+vec3(0.,uTiempo*.12,uS.x))+.45*ruido(u*13.+vec3(uTiempo*.2,uS.y,0.)), borde=smoothstep(1.,.62,h);
    float co=exp(-fuera*(7.-3.2*ray))*borde*step(R,h+.004)*step(b,0.);
    float arco=exp(-pow((fuera-.075-.05*ruido(u*3.+uS))*26.,2.))*smoothstep(.12,.4,ruido(u*2.6+uS.yzx+uTiempo*.04));
    luz+=(mix(uC0,vec3(1.,.9,.7),exp(-fuera*16.))*co*(.7+ray)+uC1*2.2*arco*borde)*.62; tapa=max(tapa,clamp(co*.5,0.,1.));
    gl_FragColor=vec4(luz*uEncendido,tapa*uEncendido); }`,

  // Agujero negro: la luz se curva al pasar cerca, así que el disco se ve también por encima.
  agujero: /* glsl */ `${CABEZA}
  void main(){
    vec3 d=normalize(vP-uCam); float b=dot(uCam,d), c=dot(uCam,uCam)-1.; float h=b*b-c; if(h<0.) discard;
    vec3 p=uCam+d*max(0.,-b-sqrt(h)), v=d, suma=vec3(0.); float tapa=1., paso=2.6/float(PASOS*3), min2=9.; p+=v*paso*azarPx()*.5;
    for(int i=0;i<PASOS*3;i++){
      float r2=dot(p,p), r=sqrt(r2); min2=min(min2,r); if(r<.135){ tapa=0.; break; } if(r>1.02&&dot(p,v)>0.) break;
      float dt=paso*clamp(r*1.7,.28,1.); vec3 q=p+v*dt; v=normalize(v-p*(.052/(r2*r))*dt*(1.+.2/r));
      if(p.y*q.y<0.){ vec3 x=mix(p,q,p.y/(p.y-q.y)); float R=length(x.xz);
        if(R>.25&&R<.92){ float an=atan(x.z,x.x), g=an+uTiempo*.5/pow(R,1.5); vec3 e=vec3(cos(g)*R,R*2.,sin(g)*R);
          float n=.55+.6*ruido(e*vec3(3.,9.,3.)+uS)+.4*ruido(e*vec3(7.,21.,7.)+uS.zxy), f=smoothstep(.25,.30,R)*smoothstep(.92,.45,R);
          // Un lado viene hacia nosotros: más brillante y más blanco.
          float dop=1.+.6*dot(normalize(vec3(-x.z,0.,x.x)),-v); vec3 col=mix(uC1*.8,uC0*1.2,smoothstep(.8,.35,R)); col=mix(col,vec3(1.,.95,.88),smoothstep(.42,.26,R));
          float k=f*max(0.,n)*dop*dop; suma+=tapa*col*k*1.05; tapa*=1.-clamp(k*.75,0.,.92); } }
      p=q; if(tapa<.03) break; }
    // Anillo de fotones y penumbra que apaga lo de detrás.
    suma+=tapa*uC2*.7*exp(-pow((min2-.165)*38.,2.)); float som=smoothstep(.75,.16,min2)*.9;
    gl_FragColor=vec4(suma*uEncendido,(1.-tapa*(1.-som))*uEncendido); }`,
};
export type Receta = 'niebla' | 'aurora' | 'tormenta' | 'sol' | 'agujero';

export class Volumen {
  readonly grupo = new THREE.Group();
  readonly u: Record<string, THREE.IUniform>;
  private malla: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private m = new THREE.Matrix4();
  constructor(cual: Receta, semilla: number, colores: readonly THREE.Color[], pasos: number) {
    const a = new Azar(semilla, 'volumen');
    this.u = {
      uC0: { value: colores[0] }, uC1: { value: colores[1] }, uC2: { value: colores[2] }, uCam: { value: new THREE.Vector3() }, uTiempo: { value: 0 }, uEncendido: { value: 0 },
      uS: { value: new THREE.Vector3(a.entre(0, 40), a.entre(0, 40), a.entre(0, 40)) }, uRayo: { value: 0 }, uChispa: { value: new THREE.Vector3() },
    };
    this.malla = new THREE.Mesh(new THREE.SphereGeometry(1.001, 32, 20), new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: RECETAS[cual]!, defines: { PASOS: cual === 'aurora' ? Math.round(pasos * 1.6) : pasos, ...(cual === 'sol' ? enrollado() : {}) }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
    }));
    this.malla.renderOrder = 5; this.grupo.add(this.malla);
  }
  actualizar(tiempo: number, encendido: number, camara: THREE.Camera): void {
    this.grupo.updateWorldMatrix(true, false);
    this.u.uCam!.value.setFromMatrixPosition(camara.matrixWorld).applyMatrix4(this.m.copy(this.grupo.matrixWorld).invert());
    this.u.uTiempo!.value = tiempo; this.u.uEncendido!.value = encendido;
  }
  liberar(): void { this.malla.geometry.dispose(); soltar(this.malla.material); this.grupo.removeFromParent(); }
}
