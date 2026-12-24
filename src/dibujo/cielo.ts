// Lo que se ve detrás de la mesa. Normalmente, penumbra; con piedras muy raras, un cielo entero.
// Cada modo es un trozo de receta que solo se calcula si su peso no es cero.
import * as THREE from 'three';
import { GLSL_RUIDO, enrollado } from './ruido.ts';

export const MODOS = ['estrellas', 'nebulosa', 'aurora', 'tormenta', 'meteoros', 'sol', 'lava', 'hielo', 'vacio', 'latido', 'abismo', 'tierra'] as const;
export type Modo = (typeof MODOS)[number];

const FRAG = /* glsl */ `
precision highp float; precision highp int;
${GLSL_RUIDO}
varying vec2 vP; uniform vec3 uFondo,uC0,uC1,uC2; uniform vec2 uCentro,uPunto; uniform float uT,uRayo,uPulso,${MODOS.map((m) => `k_${m}`).join(',')};
vec3 campo(vec2 p, float esc, float dens, int capa){
  vec2 q=p*esc; ivec2 c=ivec2(floor(q)); vec2 f=fract(q); vec3 r=azar3(ivec3(c,capa)); float d=length(f-(r.xy*.7+.15))/esc, m=pow(fract(r.z*91.7),4.);
  return step(1.-dens,r.z)*mix(vec3(.7,.83,1.),vec3(1.,.84,.68),r.y)*(.22+2.6*m)*(.7+.3*sin(uT*(.8+3.*r.x)+r.y*40.))*exp(-d*d*(2900.-2100.*m)); }
void main(){
  vec2 p=vP, w=p-uCentro; float r=length(w), an=atan(w.y,w.x); vec2 g=p*vec2(.0425,.1045); float lejos=length(g);
  vec3 c=mix(uFondo*2.1,uFondo*.2,smoothstep(0.,.6,lejos));
  if(k_abismo>0.){ float v=ruido(vec3(p.x*.7+p.y*.28,uT*.09,1.))+.5*ruido(vec3(p.x*1.9+p.y*.6,uT*.14,5.));
    c+=k_abismo*(vec3(.03,.16,.20)*smoothstep(-.15,.75,v)*exp((p.y-4.)*.42)*.9+campo(p+vec2(.4*sin(uT*.13),uT*.10),1.6,.35,31)*vec3(.2,.7,.65)*.5); }
  if(k_estrellas>0.) c+=k_estrellas*(campo(p,1.7,.34,3)*1.2+campo(p+7.,4.4,.34,5)*.5);
  if(k_tierra>0.){ vec2 t=(p-vec2(1.5,1.72))/.5; float d=length(t); if(d<1.){ vec3 n=vec3(t,sqrt(1.-d*d)); float l=smoothstep(-.12,.7,dot(n,normalize(vec3(-.75,.35,.45)))), s=fbm(n*1.9+vec3(uT*.01,3.,9.),4), nb=smoothstep(.02,.4,fbm(n*3.1+vec3(uT*.02,8.,2.),4)+.1);
      c=mix(c,(mix(vec3(.02,.09,.30),vec3(.10,.20,.07),smoothstep(.02,.12,s))*(1.-nb)+nb*vec3(.8))*l*1.1+vec3(.12,.3,.7)*pow(1.-n.z,3.)*l,k_tierra); } else c+=k_tierra*vec3(.05,.13,.3)*exp(-(d-1.)*9.)*smoothstep(.6,-.6,t.x*.8-t.y*.3); }
  if(k_nebulosa>0.){ vec2 q=mat2(.86,-.5,.5,.86)*p; float n=fbm(vec3(q*.42,uT*.02),4), b=exp(-pow((q.y-.3-.9*n)*.55,2.)), h=smoothstep(-.1,.6,fbm(vec3(q*.9+4.,uT*.03),4)+.18);
    c+=k_nebulosa*(mix(uC0,uC1,smoothstep(-.3,.4,n))*b*(.10+.42*h)+uC2*b*h*h*.22+campo(p+3.,5.5,.5*b,9)*b*1.3); }
  if(k_aurora>0.) for(int i=0;i<3*UNO;i++){ float f=float(i), pie=-.2+f*1.05+.6*sin(p.x*.42+uT*.17+f*2.1)+.28*sin(p.x*1.15-uT*.23+f), y=(p.y-pie)/(2.3+f*.6);
    float ray=.3+1.*smoothstep(-.4,.6,ruido(vec3(p.x*1.6+f*9.,uT*.22,f))+.5*ruido(vec3(p.x*5.2,uT*.36+f*3.,p.y*.12)));
    float k=smoothstep(-.03,.06,y)*exp(-max(y,0.)*2.5)*ray*clamp(.7+1.1*ruido(vec3(p.x*.33,uT*.1,f*4.)),0.,1.4); c+=k_aurora*mix(uC0,uC1,smoothstep(.1,.75,y))*k*(.75-.16*f); }
  if(k_tormenta>0.){ float n=fbm(vec3(p*.34+vec2(uT*.07,0.),uT*.04),5), v=smoothstep(-.35,.45,n+.05*p.y); vec2 e=p-uPunto; c=mix(c,uC1*.17*(.12+1.5*v*v),k_tormenta*.9); c+=k_tormenta*uRayo*uC0*(.12+1.1*v*v)*exp(-dot(e,e)*.045); }
  if(k_meteoros>0.) for(int i=0;i<15*UNO;i++){ vec3 a=azar3(ivec3(i,1,2)); float t=uT/(.75+1.1*a.x)+a.y*9., n=floor(t), u=t-n; vec3 q=azar3(ivec3(i,int(n),3)); vec2 di=normalize(vec2(-1.,-.62)), s=p-(vec2(mix(-7.,16.,q.x),4.5+5.*q.y)+di*u*(15.+8.*q.z)); float l=-dot(s,di), e=dot(s,vec2(-di.y,di.x)), la=1.4+3.4*q.z*q.z, co=l>0.?max(0.,1.-l/la):exp(l*l*-60.), gr=.012+.055*q.z*q.z;
    c+=k_meteoros*mix(uC2*vec3(1.,.55,.3),vec3(1.,.96,.88),co*co*co)*co*co*exp(-e*e/(gr*gr*(.25+co)))*(1.6+3.*q.z); }
  if(k_sol>0.){ float ra=.5+.6*ruido(vec3(cos(an)*2.6,sin(an)*2.6,uT*.16))+.35*ruido(vec3(cos(an)*8.,sin(an)*8.,uT*.3)); c+=k_sol*(mix(uC1,uC0,exp(-r*.32))*(1.9*exp(-r*.44)*(.40+1.05*ra)+.05)+uC1*.35*exp(-pow((r-2.6-.25*ra)*1.7,2.))*smoothstep(.45,.9,ra)); }
  if(k_lava>0.){ float n=fbm(vec3(p.x*.55,p.y*.42-uT*.32,uT*.12),4), h=exp(-(p.y+1.6)*.55); c+=k_lava*(uC0*uC0*h*(.10+.75*smoothstep(-.1,.55,n))+campo(p+vec2(.25*sin(p.y*1.5+uT),-uT*1.05),1.5,.5,17)*uC0*1.6*h); }
  if(k_hielo>0.){ float n=ruido(vec3(p.x*.5+p.y*.2,uT*.06,2.)); c+=k_hielo*(uC0*uC0*(.035+.05*n)*exp(-abs(p.y-1.)*.3)+(campo(p+vec2(.35*sin(uT*.4+p.y),uT*.62),1.25,.7,11)+campo(p+vec2(.2*sin(uT*.6+p.y*2.),uT*.95),2.3,.6,13)*.7)*1.2); }
  if(k_vacio>0.){ float tw=an+2.6/(r*.6+.35)+uT*.22, l=log(r+.12); vec3 q=vec3(cos(tw)*1.6,sin(tw)*1.6,l*2.2+uT*.42); float n=ruido(q)+.55*ruido(q*2.6+4.)+.3*ruido(q*6.);
    vec3 est=campo(uCentro+w*(1.-2.4/(r*r+2.4))*1.3,2.2,.5,23); c=c*.15+k_vacio*(est*.9+mix(uC1,uC0,exp(-r*.4))*pow(max(0.,n+.12),1.6)*exp(-r*.34)*1.1*smoothstep(.5,1.7,r));
    float an2=(r-3.05-.12*n)*(r<3.05?1.6:4.5); c+=k_vacio*(uC1*exp(-an2*an2)*(.55+.45*sin(an*2.+uT*.3))*.8+vec3(1.,.93,.82)*exp(-an2*an2*22.)*(.55+.45*sin(an-.6-uT*.2))*1.1); }
  if(k_latido>0.){ float f=fract(uT/1.05)*1.05; vec2 z=vec2(f,max(0.,f-.284)); vec2 a=exp(-pow((vec2(r)-z*7.5)*1.1,vec2(2.)))*exp(-z*2.6)*vec2(1.,step(.284,f)); c=c*.4+k_latido*uC0*(a.x*.34+a.y*.24+(.03+.22*uPulso)*exp(-r*.42)); }
  gl_FragColor=vec4(c,1.);
}`;

export class Cielo {
  readonly malla: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  readonly u: Record<string, THREE.IUniform>;
  static readonly Z = -9;
  constructor() {
    this.u = {
      uFondo: { value: new THREE.Color('#151a2a') }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() },
      uCentro: { value: new THREE.Vector2() }, uPunto: { value: new THREE.Vector2(0, 3) }, uT: { value: 0 }, uRayo: { value: 0 }, uPulso: { value: 0 },
      ...Object.fromEntries(MODOS.map((m) => [`k_${m}`, { value: 0 }])),
    };
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(48, 30), new THREE.ShaderMaterial({
      defines: enrollado(), depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: FRAG,
    }));
    this.malla.position.set(0, 1.5, Cielo.Z); this.malla.renderOrder = -10; this.malla.frustumCulled = false;
  }
}
