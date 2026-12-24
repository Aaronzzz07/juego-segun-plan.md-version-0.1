// Lo que rodea a la piedra cuando su anomalía asoma: lo que suena, lo que huele o lo que tira de ella, hecho visible.
// Cada una es un cuadro alrededor de la piedra o tumbado en la mesa. Añadir otra es añadir una entrada.
import * as THREE from 'three';
import { GLSL_RUIDO, enrollado } from './ruido.ts';

type Donde = 'frente' | 'suelo';
interface Aura { donde: Donde; /** Medio lado del cuadro, en radios de piedra. */ lado: number; /** Pasa también por delante de la piedra. */ encima?: boolean; /** Anda por ahí: en un pedestal se encoge en vez de cortarse. */ anda?: boolean; glsl: string }

const ESTELAS = (cara: string): string => /* glsl */ `
  vec4 aura(vec2 p){ vec3 c=vec3(0.); for(int i=0;i<6;i++){ float f=float(i); vec3 z=azar3(ivec3(i,2,7)); float y0=(z.x-.5)*1.7, R=1.10+.30*z.y+.18*(1.-abs(y0)); vec2 q=vec2(p.x/R,(p.y-y0)/(R*.24)); float r=length(q), an=atan(q.y,q.x), gordo=.05/(.24+.76*abs(cos(an)));
    float cola=fract(an/6.2832+uT*(.34+.25*z.z)+z.z); c+=mix(uC0,uC1,z.y)*smoothstep(gordo,.0,abs(r-1.))*cola*cola*cola*${cara}; } return vec4(c*.95*K,0.); }`;

/** `p` va en radios de piedra desde su centro; hay que devolver luz (rgb) y lo que tapa (a). `K` = cuánto ha asomado. */
const RECETAS: Record<string, Aura> = {
  // Las limaduras se ordenan solas sobre la mesa, siguiendo las líneas del imán.
  iman: { donde: 'suelo', lado: 2.7, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p); vec2 g=p*13.; ivec2 c=ivec2(floor(g)); vec3 z=azar3(ivec3(c,3)); vec2 o=(vec2(c)+.5+.45*(z.xy-.5))/13.; vec2 a=o-vec2(.72,0.), b=o+vec2(.72,0.);
      vec2 B=normalize(a/pow(dot(a,a)+.05,1.5)-b/pow(dot(b,b)+.05,1.5)); B=normalize(B+.10*vec2(sin(uT*9.+z.x*30.),cos(uT*8.+z.y*30.))*(.3+uGolpe)); vec2 d=(p-o)*13.; float l=dot(d,B), e=dot(d,vec2(-B.y,B.x));
      float pelo=smoothstep(.13,.05,abs(e))*smoothstep(.62,.42,abs(l))*step(z.z,1.25-r*.34)*smoothstep(.72,.95,r)*smoothstep(2.6,1.9,r)*K; float br=.35+.65*z.x;
      vec3 polo=mix(vec3(.16,.32,1.),vec3(1.,.14,.10),smoothstep(-.6,.6,p.x)); return vec4((uC0*.32*br+polo*.10)*pelo,pelo*.9); }` },

  // Líneas de fuerza que salen de un polo y entran por el otro.
  'iman-aire': { donde: 'frente', lado: 2.5, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float g=.35; p=mat2(cos(g),-sin(g),sin(g),cos(g))*p; float r=length(p), s=abs(p.y)/max(r,.01), L=log(r/max(s*s,.02)); float n=L*2.6, f=abs(fract(n)-.5), an=atan(p.y,p.x);
      float lin=smoothstep(1.7*fwidth(n)+.012,.0,f)*smoothstep(2.45,1.2,r)*smoothstep(.85,1.05,r); float corre=.25+.75*smoothstep(.55,1.,fract(abs(an)*1.3-uT*.35+floor(n)*.37));
      vec3 polo=mix(vec3(.25,.45,1.),vec3(1.,.22,.16),smoothstep(-.8,.8,p.x)); return vec4(polo*lin*corre*(.5+.8*uGolpe)*K,0.); }` },

  // El aire vibra en aros cada vez más flojos.
  zumbido: { donde: 'frente', lado: 2.3, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p), an=atan(p.y,p.x), s=0.; for(int i=0;i<5;i++){ float f=float(i), R=1.14+f*.21+.02*sin(uT*2.+f), v=sin(an*(26.+f*4.)+uT*(38.-f*5.))*(.030-.003*f)*(.6+.4*sin(uT*3.1+f*1.7)); s+=exp(-pow((r-R-v)*(52.-f*6.),2.))*(1.-f*.17); }
      return vec4(mix(uC0,uC1,smoothstep(1.,2.1,r))*s*.62*(.65+.35*sin(uT*3.1)+uGolpe)*K,0.); }` },

  // Un pentagrama que ondea alrededor de la piedra, con sus notas.
  canto: { donde: 'frente', lado: 2.6, glsl: /* glsl */ `
    float nota(vec2 q, float cual){ vec2 h=mat2(.93,-.36,.36,.93)*q; float d=smoothstep(1.12,.9,length(h*vec2(1.,1.45))/.11); d=max(d,step(abs(q.x-.095),.014)*step(-.0,q.y)*step(q.y,.36));
      if(cual>.5){ vec2 b=q-vec2(.095,.36); float c=b.y+.55*b.x+.9*b.x*b.x; d=max(d,step(0.,b.x)*step(b.x,.13)*step(abs(c+.03),.034)); }
      else { vec2 k=mat2(.93,-.36,.36,.93)*(q-vec2(.30,0.)); d=max(d,smoothstep(1.12,.9,length(k*vec2(1.,1.45))/.11)); d=max(d,step(abs(q.x-.395),.014)*step(0.,q.y)*step(q.y,.36)); d=max(d,step(.08,q.x)*step(q.x,.409)*step(abs(q.y-.355),.028)); } return d; }
    vec4 aura(vec2 p){ float r=length(p), voz=.6+.4*sin(uT*2.3)*sin(uT*3.7+1.), a=atan(p.x,p.y), x=a*1.45, s=0.; float ola=.09*sin(x*2.1-uT*.9)+.04*sin(x*4.3+uT*1.3), y=r-1.46-ola;
      for(int i=0;i<5;i++){ float f=float(i)-2.; s+=smoothstep(.015,.004,abs(y-f*.092-.010*sin(x*19.+uT*13.+f)*voz)); } float cae=smoothstep(3.3,2.,abs(x));
      vec3 c=uC0*s*.42*cae; for(int i=0;i<7;i++){ vec3 z=azar3(ivec3(i,5,9)); float u=fract(uT*.06+float(i)/7.+.05*z.x), g=mix(-2.2,2.2,u), gx=g*1.45, R=1.46+.09*sin(gx*2.1-uT*.9)+.04*sin(gx*4.3+uT*1.3)+(floor(z.z*4.)-2.)*.092+.04*abs(sin(uT*3.+z.y*9.)); vec2 d=p-vec2(sin(g),cos(g))*R; float co=cos(g*.55), si=sin(g*.55); vec2 q=vec2(co*d.x-si*d.y,si*d.x+co*d.y)/(.72+.25*z.y);
        c+=mix(uC0,uC1,step(.5,z.y))*nota(q,step(.5,z.z))*1.7*smoothstep(0.,.14,u)*smoothstep(1.,.86,u); }
      return vec4(c*K,0.); }` },

  // Cada golpe se repite en el aire, más lejos y más flojo.
  eco: { donde: 'frente', lado: 3, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p*vec2(1.,1.06)), an=atan(p.y,p.x), s=0.; float ola=1.+.05*sin(an*3.+1.)+.04*sin(an*5.-2.); r/=ola;
      for(int i=0;i<4;i++){ float f=float(i), u=uEdad-f*.34; if(u<0.) continue; float R=1.+u*1.05, gordo=.020+.05*u; s+=exp(-pow((r-R)/gordo,2.))*exp(-u*1.5)*(1.-f*.2); }
      float quieto=0.; for(int i=0;i<4;i++){ float f=float(i); quieto+=smoothstep(.016,.004,abs(r-1.16-f*.24))*(.34-.075*f); } return vec4(mix(uC0,uC1,smoothstep(1.,2.4,r))*(s*1.1+quieto*(.5+.2*sin(uT*1.3)))*K*smoothstep(2.95,2.2,r),0.); }` },

  // Hebras de voz que salen, se enroscan y se deshacen.
  susurro: { donde: 'frente', lado: 2.7, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p), an=atan(p.y,p.x); vec2 e=vec2(cos(an),sin(an)); vec3 q=vec3(e*1.4,r*.9-uT*.30); float g=ruido(q*1.4+3.); float a=an+g*.9+.35*sin(r*3.-uT*.8), n=ruido(vec3(cos(a)*3.4,sin(a)*3.4,r*.5-uT*.16));
      float h=smoothstep(.16,.0,abs(n))*smoothstep(.95,1.2,r)*smoothstep(2.6,1.3,r); h*=.35+.65*smoothstep(-.2,.4,ruido(vec3(e*1.1,uT*.25-r*.6))); return vec4(mix(uC0,uC1,smoothstep(1.,2.2,r))*h*.75*K,h*.12*K); }` },

  // Cintas de aroma que suben despacio.
  perfume: { donde: 'frente', lado: 2.8, glsl: /* glsl */ `
    vec4 aura(vec2 p){ vec3 c=vec3(0.); float a=0.; for(int i=0;i<4;i++){ float f=float(i), x0=(f-1.5)*.46, y=p.y+.2; float x=x0+.30*sin(y*1.9-uT*.75+f*1.9)*smoothstep(-.4,1.4,y)+.12*sin(y*3.7-uT*1.1+f); float an=.030+.085*smoothstep(0.,2.4,y)*(.6+.4*sin(y*2.3-uT+f*2.));
        float d=(p.x-x)/an, k=exp(-d*d)*(.55+.45*d*sin(y*1.9-uT*.75+f*1.9))*smoothstep(.35,.95,y)*smoothstep(2.75,1.4,y); c+=mix(uC0,uC1,mod(f,2.))*k; a+=k; } return vec4(c*.52*K,a*.10*K); }` },

  // Estelas de lo deprisa que gira: la mitad pasa por detrás y la otra, por delante.
  giro: { donde: 'frente', lado: 2.2, glsl: ESTELAS('smoothstep(-.02,.06,q.y)') },
  'giro-delante': { donde: 'frente', lado: 2.2, encima: true, glsl: ESTELAS('smoothstep(.02,-.06,q.y)') },

  // La escarcha va ganando la mesa desde la piedra.
  helada: { donde: 'suelo', lado: 2.9, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p), an=atan(p.y,p.x), l=1.15+1.15*K+.22*ruido(vec3(cos(an)*2.4,sin(an)*2.4,1.)); vec2 q=p*3.1+.35*vec2(ruido(vec3(p*3.,2.)),ruido(vec3(p*3.,7.))); vec3 c=celdas(vec3(q,4.)); float j=c.y-c.x;
      float hoja=smoothstep(.10,.0,abs(fract(an*3.8+c.z*3.+.6*ruido(vec3(p*4.,3.)))-.5)*.8*r-.02)*.5, aguja=smoothstep(.07,.0,j)+hoja*smoothstep(.4,1.4,r), fino=ruido(vec3(p*17.,1.)); float k=smoothstep(l,l-.55,r)*K;
      float a=k*(.30+.45*aguja+.18*fino); float br=pow(max(0.,sin(c.z*40.+uT*.7)),16.); return vec4((mix(uC1,uC0,.35+.5*aguja)*(.28+.42*aguja)+br*.35*uC0)*k,clamp(a,0.,.92)); }` },

  // La madera se hunde y se raja bajo el peso.
  pesada: { donde: 'suelo', lado: 2.4, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p), an=atan(p.y,p.x); float n=(an/6.2832+.5)*9., k=floor(n), s=0.; vec3 z=azar3(ivec3(int(k),4,1)); float cen=.5+.24*(z.x-.5)+.10*ruido(vec3(r*4.,k,2.))+.05*ruido(vec3(r*13.,k,5.)), an2=abs(fract(n)-cen)*r/9.*6.2832; float largo=1.25+.95*z.y;
      float gordo=.040*smoothstep(largo,.7,r)+.004; s=smoothstep(gordo,gordo*.35,an2)*smoothstep(largo,largo-.12,r); float labio=smoothstep(gordo*3.,gordo,an2)*(1.-s)*smoothstep(largo,largo-.3,r);
      float aro=0.; for(int i=0;i<3;i++){ float R=1.02+.26*float(i)+.05*ruido(vec3(cos(an)*3.,sin(an)*3.,float(i)+uGolpe*0.)); aro=max(aro,smoothstep(.016,.004,abs(r-R))*smoothstep(-.25,.25,ruido(vec3(cos(an)*2.,sin(an)*2.,float(i)*5.)))); }
      float hondo=exp(-r*r*1.1)*.75+.22*smoothstep(1.75,.8,r); float a=clamp(max(s,aro*.8)*.96+hondo*.6,0.,.97)*K; return vec4(uC0*.10*(labio+uGolpe*s)*K,a); }` },

  // Un charco que crece debajo. Las gotas hacen ondas; la baba, bultos.
  charco: { donde: 'suelo', lado: 2.3, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p), an=atan(p.y,p.x); float borde=(.95+.62*K)*(1.+.13*ruido(vec3(cos(an)*1.6,sin(an)*1.6,3.))+.05*ruido(vec3(cos(an)*4.,sin(an)*4.,uT*.12*(1.-uVisco)))); float d=borde-r; if(d<0.) return vec4(0.);
      float o=0.; vec2 n=vec2(0.); for(int i=0;i<5;i++){ vec3 z=azar3(ivec3(i,6,2)); float u=fract(uT*(.55+.2*z.z)*mix(1.,.16,uVisco)+z.x); vec2 q=p-vec2(cos(z.y*6.28),sin(z.y*6.28))*(.75+.55*z.x); float R=length(q); float w=sin((R-u*.8)*mix(44.,16.,uVisco))*exp(-abs(R-u*.8)*9.)*(1.-u); o+=w; n+=q/(R+.02)*w; }
      float canto=smoothstep(.12,.0,d), men=smoothstep(.0,.05,d); vec3 N=normalize(vec3(-n.x*.5-p.x/r*canto*.9,1.,-n.y*.5-p.y/r*canto*.9)); float br=pow(max(0.,dot(N,normalize(vec3(-.35,.85,-.38)))),mix(70.,34.,uVisco));
      vec3 c=mix(uC1*.20,uC0*.55,.22*o); if(uVisco>.5){ float g=ruido(vec3(p*1.7,uT*.07)); c=mix(uC1*uC1*.30,uC0*uC0*.42,clamp(.42+.5*g+.35*o,0.,1.)); br+=.35*smoothstep(.30,.42,g+.2*p.y)*smoothstep(.60,.46,g+.2*p.y); } c+=uC0*.18*canto; float a=mix(.50,.90,uVisco)*men; return vec4((c*a+vec3(1.)*br*.75+uC2*.12*max(0.,o))*men*K,a*K); }` },

  // La sombra se ha soltado y va por su cuenta. Con sus dos piernecitas.
  sombra: { donde: 'suelo', lado: 3.6, anda: true, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float g=uT*.27, R=1.95+.25*sin(uT*.41), anda=uT*5.; vec2 c=vec2(cos(g)*R,sin(g)*R*.62+.35), v=normalize(vec2(-sin(g)*R,cos(g)*R*.62)); vec2 q=p-c; q=vec2(dot(q,v),dot(q,vec2(-v.y,v.x))); q.y-=.03*abs(sin(anda)); float an=atan(q.y,q.x), r=length(q*vec2(1.,1.12));
      float cuerpo=smoothstep(.70,.58,r*(1.+.07*sin(an*3.+1.)+.04*sin(an*5.+2.))); float pies=0.; for(int i=0;i<2;i++){ float f=float(i)*2.-1., paso=sin(anda+f*1.57); vec2 k=q-vec2(.30*paso+.04,f*.24); pies=max(pies,smoothstep(.13,.10,length(k*vec2(.75,1.25))*step(0.,1.)+max(0.,abs(k.y)-.2))); }
      float a=max(cuerpo,pies*smoothstep(.9,.5,abs(q.x)))*K*.86; float ojo=0.; for(int i=0;i<2;i++){ float f=float(i)*2.-1.; float ce=step(.06,fract(uT*.23)); ojo=max(ojo,smoothstep(.055,.04,length((q-vec2(.34,f*.15))*vec2(1.,mix(6.,1.,ce))))); } return vec4(uC2*ojo*.75*K,a*(1.-ojo*.3)); }` },

  // Todo lo suelto cae hacia arriba.
  invertida: { donde: 'frente', lado: 3, glsl: /* glsl */ `
    vec4 aura(vec2 p){ vec3 c=vec3(0.); for(int i=0;i<2;i++){ float f=float(i); vec2 q=vec2(p.x*(3.2+f*2.4),p.y*.55-uT*(.42+.2*f)); float k=floor(q.x); vec3 z=azar3(ivec3(int(k),i,8)); float y=fract(q.y+z.x), x=fract(q.x)-.2-.6*z.y; float l=smoothstep(.045+.02*f,.0,abs(x))*smoothstep(.0,.55,y)*smoothstep(.62,.56,y)*step(.35,z.z); c+=mix(uC0,uC1,z.z)*l*(.8-.3*f); }
      float r=length(p); return vec4(c*.75*K*smoothstep(2.9,1.6,r)*smoothstep(.7,1.05,r),0.); }` },

  // Una esfera de reloj parada: la aguja quiere avanzar y no puede.
  tiempo: { donde: 'frente', lado: 2.6, glsl: /* glsl */ `
    vec4 aura(vec2 p){ float r=length(p), an=atan(p.x,p.y)/6.2832; float s=smoothstep(.013,.004,abs(r-1.22))+.8*smoothstep(.009,.003,abs(r-1.29))+.6*smoothstep(.008,.002,abs(r-1.72));
      float h=abs(fract(an*12.+.5)-.5)/12.*6.2832*r, m=abs(fract(an*60.+.5)-.5)/60.*6.2832*r; s+=smoothstep(.030,.018,h)*smoothstep(1.35,1.36,r)*smoothstep(1.63,1.62,r)*1.3+smoothstep(.011,.005,m)*smoothstep(1.35,1.36,r)*smoothstep(1.45,1.44,r)*.8;
      float tic=.010*exp(-fract(uT*.9)*7.)*sin(fract(uT*.9)*40.), g=(.41+tic)*6.2832; vec2 d=vec2(sin(g),cos(g)); float l=dot(p,d), e=abs(dot(p,vec2(-d.y,d.x))); s+=smoothstep(.020,.008,e)*step(1.,l)*step(l,1.9)*1.6+smoothstep(.045,.03,length(p-d*1.72))*1.4;
      return vec4((uC0*s*.62+uC1*.10*smoothstep(1.9,1.,r))*K,.08*K*smoothstep(1.8,1.7,r)); }` },
};
/** Qué cuadros lleva cada anomalía. */
const DE_ANOMALIA: Record<string, string[]> = { iman: ['iman', 'iman-aire'], pegajosa: ['charco'], goteo: ['charco'], giro: ['giro', 'giro-delante'] };

const FRAG = (glsl: string): string => /* glsl */ `precision highp float; precision highp int;
${GLSL_RUIDO}
varying vec2 vP; uniform float uT,K,uGolpe,uEdad,uVisco,uLimite,uSuelo; uniform vec3 uC0,uC1,uC2;
${glsl}
void main(){ vec4 c=aura(vP)*smoothstep(uLimite,uLimite*.93,length(vP))*smoothstep(uSuelo,uSuelo+.4,vP.y); gl_FragColor=vec4(max(c.rgb,vec3(0.)),clamp(c.a,0.,1.)); }`;

type Cuadro = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
const Y = new THREE.Vector3();
const PLANO = new THREE.PlaneGeometry(2, 2);

export class Auras {
  readonly grupo = new THREE.Group();
  private hechos = new Map<string, Cuadro>(); private efecto = '';
  /** Segundos desde el último golpe. */
  edad = 9;
  /** Los monta (sin enseñarlos) para que se preparen a la vez que la piedra. */
  prever(efecto: string): void {
    for (const id of DE_ANOMALIA[efecto] ?? (RECETAS[efecto] ? [efecto] : [])) if (!this.hechos.has(id)) {
      const m = new THREE.Mesh(PLANO, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: !RECETAS[id]!.encima, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: enrollado(),
        uniforms: { uT: { value: 0 }, K: { value: 0 }, uGolpe: { value: 0 }, uEdad: { value: 9 }, uVisco: { value: 0 }, uLimite: { value: 99 }, uSuelo: { value: -99 }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() } },
        vertexShader: `uniform float uT; varying vec2 vP; void main(){ vP=position.xy*${RECETAS[id]!.lado.toFixed(2)}; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: FRAG(RECETAS[id]!.glsl),
      }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = RECETAS[id]!.donde === 'suelo' ? 1 : 7; this.hechos.set(id, m); this.grupo.add(m);
    }
  }
  tiene(efecto: string): boolean { return efecto in DE_ANOMALIA || efecto in RECETAS; }
  golpe(): void { this.edad = 0; }
  /** `k` = cuánto ha asomado, y sus tres colores. */
  actualizar(efecto: string, k: number, dt: number, tiempo: number, c: readonly THREE.Color[]): void {
    this.edad += dt; if (efecto !== this.efecto) { for (const m of this.hechos.values()) m.visible = false; this.efecto = efecto; }
    if (k > 0) this.prever(efecto);
    for (const id of DE_ANOMALIA[efecto] ?? [efecto]) {
      const m = this.hechos.get(id); if (!m) continue; m.visible = k > 0.002; if (!m.visible) continue; const u = m.material.uniforms;
      u.uT!.value = tiempo; u.K!.value = k; u.uGolpe!.value = Math.exp(-this.edad * 3); u.uEdad!.value = this.edad; u.uVisco!.value = efecto === 'pegajosa' ? 1 : 0; [u.uC0, u.uC1, u.uC2].forEach((x, i) => (x!.value as THREE.Color).copy(c[i]!));
    }
  }
  /** Justo antes de pintar: dónde está la piedra, su tamaño y hasta dónde llega el suelo (un pedestal es pequeño). */
  situar(sitio: THREE.Vector3, r: number, limite: number, camara: THREE.Camera): void {
    for (const [id, m] of this.hechos) {
      if (!m.visible) continue; const { donde, lado, anda } = RECETAS[id]!, corto = limite / r;
      if (donde === 'suelo') { const e = anda ? Math.min(1, corto / 2.75) : 1; m.position.set(sitio.x, 0.006, sitio.z); m.rotation.set(-Math.PI / 2, 0, 0); m.scale.set(r * lado * e, -r * lado * e, 1); m.material.uniforms.uLimite!.value = anda ? 99 : Math.min(99, Math.max(0.1, corto - Math.hypot(sitio.x, sitio.z) / r)); } else { m.position.copy(sitio); m.quaternion.copy(camara.quaternion); m.scale.setScalar(r * lado); /* Se desvanece antes de llegar a la mesa. */ const y = Y.set(0, 1, 0).applyQuaternion(camara.quaternion).y; m.material.uniforms.uSuelo!.value = -sitio.y / (r * Math.max(0.3, y)); }
    }
  }
  apagar(): void { for (const m of this.hechos.values()) m.visible = false; this.efecto = ''; }
}
