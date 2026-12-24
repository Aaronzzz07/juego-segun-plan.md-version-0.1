// Cristales facetados. Cada uno es un poliedro definido por planos: los mismos planos sirven
// para construir la malla y para seguir la luz por dentro (refracción real en calidad alta).
import * as THREE from 'three';
import { soltar } from './programas.ts';
import type { Habito } from '../datos/minerales.ts';
import { Azar, type Vec3, cruz, punto, unidad } from '../reglas/azar.ts';
import type { Forma } from './forma.ts';

type Plano = [number, number, number, number];
export const MAX_PLANOS = 16;
const VARIANTES = 4;

function planosDe(h: Habito, a: Azar): Plano[] {
  const P: Plano[] = [];
  const pon = (x: number, y: number, z: number, d: number): void => { const l = Math.hypot(x, y, z); P.push([x / l, y / l, z / l, d]); };
  const G = Math.PI / 180;
  if (h === 'puntas') {
    const alto = a.entre(2.5, 4.4), giro = a.entre(0, 60) * G;
    for (let i = 0; i < 6; i++) { const g = giro + i * 60 * G; pon(Math.cos(g), a.entre(-0.03, 0.05), Math.sin(g), 0.86 * a.entre(0.8, 1.08)); }
    for (let i = 0; i < 6; i++) { const g = giro + i * 60 * G; pon(0.786 * Math.cos(g), 0.618, 0.786 * Math.sin(g), 0.618 * alto - (i % 2 ? a.entre(0.05, 0.42) : a.entre(-0.1, 0.12))); }
  } else if (h === 'laminas') {
    const alto = a.entre(2.2, 3.4), fino = a.entre(0.42, 0.62);
    for (const s of [1, -1]) {
      pon(s, 0, 0, fino); pon(0.18, 0, s, a.entre(1.0, 1.25));
      pon(s * 0.62, 0, 0.78, a.entre(0.92, 1.08)); pon(s * 0.62, 0, -0.78, a.entre(0.92, 1.08));
      pon(0, 0.72, s * 0.69, 0.72 * alto - a.entre(0, 0.25));
      pon(s * 0.7, 0.71, 0, 0.71 * alto + a.entre(-0.1, 0.18));
    }
  } else if (h === 'cubos') {
    const e = (): number => a.entre(0.82, 1.0);
    for (const s of [1, -1]) { pon(s, 0, 0, e()); pon(0, s, 0, e()); pon(0, 0, s, e()); }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) pon(x, y, z, a.entre(1.4, 1.62));
  } else if (h === 'colmillos') {
    const alto = a.entre(2.7, 4.1), giro = a.entre(0, 120) * G, k = a.entre(0.3, 0.38);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const g = giro + i * 120 * G + s * 23 * G; pon(Math.cos(g), k, Math.sin(g), (k * alto) / Math.hypot(1, k) - a.entre(0, 0.09)); }
    for (let i = 0; i < 3; i++) { const g = giro + (60 + i * 120) * G; pon(Math.cos(g), -0.12, Math.sin(g), a.entre(0.86, 1.0)); }
    for (let i = 0; i < 3; i++) { const g = giro + i * 120 * G; pon(0.5 * Math.cos(g), 0.86, 0.5 * Math.sin(g), 0.86 * alto * a.entre(0.86, 0.98)); }
  } else if (h === 'prismas') {
    const alto = a.entre(1.7, 2.7), giro = a.entre(0, 60) * G;
    for (let i = 0; i < 6; i++) { const g = giro + i * 60 * G; pon(Math.cos(g), 0, Math.sin(g), 0.88 * a.entre(0.86, 1.06)); }
    for (let i = 0; i < 3; i++) { const g = giro + (30 + i * 120) * G; pon(0.79 * Math.cos(g), 0.61, 0.79 * Math.sin(g), 0.61 * alto + a.entre(-0.12, 0.1)); }
    for (let i = 0; i < 3; i++) { const g = giro + (90 + i * 120) * G; pon(0.52 * Math.cos(g), 0.85, 0.52 * Math.sin(g), 0.85 * alto + a.entre(-0.1, 0.05)); }
  } else if (h === 'agujas') {
    // Hebras finísimas, a veces en haces, que cruzan el hueco de lado a lado.
    const alto = a.entre(13, 21), giro = a.entre(0, 90) * G, r = a.entre(0.5, 0.72);
    for (let i = 0; i < 4; i++) { const g = giro + i * 90 * G; pon(Math.cos(g), 0.012, Math.sin(g), r * a.entre(0.8, 1.1)); }
    for (let i = 0; i < 2; i++) { const g = giro + (45 + i * 180) * G; pon(0.94 * Math.cos(g), 0.34, 0.94 * Math.sin(g), 0.34 * alto); }
  } else if (h === 'barras') {
    // Prisma de seis lados con la tapa plana y los cantos matados.
    const alto = a.entre(2.1, 3.9), giro = a.entre(0, 60) * G;
    for (let i = 0; i < 6; i++) { const g = giro + i * 60 * G; pon(Math.cos(g), a.entre(-0.02, 0.02), Math.sin(g), 0.84 * a.entre(0.86, 1.08)); }
    pon(a.entre(-0.05, 0.05), 1, a.entre(-0.05, 0.05), alto);
    for (let i = 0; i < 6; i++) { const g = giro + i * 60 * G; pon(0.72 * Math.cos(g), 0.69, 0.72 * Math.sin(g), 0.69 * alto + 0.72 * 0.84 * a.entre(0.72, 0.92)); }
  } else if (h === 'tablas') {
    // Placas cuadradas y finas, de canto, con las esquinas cortadas.
    const alto = a.entre(1.7, 2.3), fino = a.entre(0.2, 0.34), ancho = a.entre(0.95, 1.2);
    for (const s of [1, -1]) {
      pon(s, 0, 0, fino); pon(0, 0, s, ancho);
      pon(s * 0.6, 0, 0.8, 0.8 * ancho + 0.6 * fino * 0.45); pon(s * 0.6, 0, -0.8, 0.8 * ancho + 0.6 * fino * 0.45);
      pon(0, 0.707, s * 0.707, 0.707 * (alto + ancho) - a.entre(0.1, 0.42));
      pon(s * 0.6, 0.8, 0, 0.8 * alto + 0.6 * fino * 0.45);
    }
    pon(0, 1, 0, alto);
  } else if (h === 'octaedros') {
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) pon(x, y, z, a.entre(0.74, 0.84));
    for (const s of [1, -1]) { pon(s, 0, 0, a.entre(1.12, 1.34)); pon(0, s, 0, a.entre(1.12, 1.34)); pon(0, 0, s, a.entre(1.12, 1.34)); }
  } else if (h === 'dodecaedros') {
    for (const s of [1, -1]) for (const t of [1, -1]) { pon(s, t, 0, a.entre(0.92, 1.02)); pon(s, 0, t, a.entre(0.92, 1.02)); pon(0, s, t, a.entre(0.92, 1.02)); }
  } else if (h === 'astillas') {
    // Varillas largas que se van afilando, en haces.
    const alto = a.entre(5.2, 8.4), giro = a.entre(0, 60) * G, r = a.entre(0.44, 0.62);
    for (let i = 0; i < 6; i++) { const g = giro + i * 60 * G; pon(Math.cos(g), a.entre(0.02, 0.05), Math.sin(g), r * a.entre(0.82, 1.12)); }
    for (let i = 0; i < 3; i++) { const g = giro + (30 + i * 120) * G; pon(0.9 * Math.cos(g), 0.44, 0.9 * Math.sin(g), 0.44 * alto); }
  } else {
    const c = Math.cos(46 * G), s = Math.sin(46 * G), giro = a.entre(0, 120) * G;
    for (let i = 0; i < 3; i++) { const g = giro + i * 120 * G; for (const q of [1, -1]) pon(q * s * Math.cos(g), q * c, q * s * Math.sin(g), a.entre(0.82, 0.98)); }
    pon(0, 1, 0, a.entre(1.05, 1.3)); pon(0, -1, 0, 1.2);
  }
  return P;
}

/** Altura aproximada de cada cristal, en veces su grosor. */
const ALTO: Record<Habito, number> = { puntas: 4.3, laminas: 3.3, colmillos: 4.0, prismas: 2.7, cubos: 1, rombos: 1.1, agujas: 18, barras: 3.8, tablas: 2.3, octaedros: 1.25, dodecaedros: 1.15, astillas: 7.6 };
const ANCHO: Record<Habito, number> = { puntas: 1.05, laminas: 1.3, colmillos: 1.4, prismas: 1.1, cubos: 1.35, rombos: 1.35, agujas: 0.8, barras: 1.05, tablas: 1.25, octaedros: 1.35, dodecaedros: 1.3, astillas: 0.75 };
const cerrado = (h: Habito): boolean => h === 'cubos' || h === 'rombos' || h === 'octaedros' || h === 'dodecaedros';

/** Malla con caras planas a partir de los planos. */
function mallaDe(planos: Plano[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [];
  for (let i = 0; i < planos.length; i++) {
    const A = planos[i]!, n: Vec3 = [A[0], A[1], A[2]], v: Vec3[] = [];
    for (let j = 0; j < planos.length; j++) for (let k = j + 1; k < planos.length; k++) {
      if (j === i || k === i) continue;
      const B = planos[j]!, C = planos[k]!, b: Vec3 = [B[0], B[1], B[2]], c: Vec3 = [C[0], C[1], C[2]];
      const bc = cruz(b, c), det = punto(n, bc);
      if (Math.abs(det) < 1e-5) continue;
      const ca = cruz(c, n), ab = cruz(n, b);
      const p = [0, 1, 2].map((q) => (A[3] * bc[q]! + B[3] * ca[q]! + C[3] * ab[q]!) / det) as Vec3;
      if (planos.every((Q) => p[0] * Q[0] + p[1] * Q[1] + p[2] * Q[2] <= Q[3] + 1e-4) && !v.some((w) => Math.hypot(w[0] - p[0], w[1] - p[1], w[2] - p[2]) < 1e-4)) v.push(p);
    }
    if (v.length < 3) continue;
    const m = v.reduce((s, p) => [s[0] + p[0] / v.length, s[1] + p[1] / v.length, s[2] + p[2] / v.length] as Vec3, [0, 0, 0] as Vec3);
    const t = unidad([v[0]![0] - m[0], v[0]![1] - m[1], v[0]![2] - m[2]]), u = cruz(n, t);
    const ang = (p: Vec3): number => { const q: Vec3 = [p[0] - m[0], p[1] - m[1], p[2] - m[2]]; return Math.atan2(punto(q, u), punto(q, t)); };
    v.sort((a, b) => ang(a) - ang(b));
    for (let k = 1; k < v.length - 1; k++) { pos.push(...v[0]!, ...v[k]!, ...v[k + 1]!); nor.push(...n, ...n, ...n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

const VERTICE = /* glsl */ `
attribute vec4 aVar; attribute float aTono;
flat varying float vTono; flat varying mat3 vR; flat varying vec3 vCamara; flat varying vec4 vVar;
varying vec3 vP; varying vec3 vMundo; flat varying vec3 vN; varying float vHondo;
uniform vec3 uCentro, uBoca; uniform float uRadio, uAparece;
void main(){
  mat4 m=modelMatrix*instanceMatrix;
  float e=length(m[0].xyz); mat3 R=mat3(m[0].xyz/e,m[1].xyz/e,m[2].xyz/e);
  vR=R; vCamara=transpose(R)*(cameraPosition-m[3].xyz)/e; vVar=aVar; vTono=aTono; vP=position; vN=normal;
  vec4 w=m*vec4(position,1.); vMundo=w.xyz;
  vHondo=dot(w.xyz-uCentro,uBoca)/uRadio;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const FRAGMENTO = /* glsl */ `
precision highp float;
uniform samplerCube uEnt; uniform vec4 uPlanos[${MAX_PLANOS}]; uniform int uN;
uniform vec3 uBase,uPunta,uLuz,uBoca,uCentro; uniform float uDensidad,uAltura,uBrillo,uEncendido,uTiempo,uRadio,uCerrado,uLechoso,uMetal;
uniform int uMezcla; uniform vec3 uBase2,uPunta2,uLuzB;
flat varying float vTono; flat varying mat3 vR; flat varying vec3 vCamara; flat varying vec4 vVar;
varying vec3 vP; varying vec3 vMundo; flat varying vec3 vN; varying float vHondo;
const float IOR=1.55;
vec3 cBase,cPunta,cLuz;
vec3 espectro(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
// Los colores de este cristal: los de la piedra, uno de dos o su sitio en el arcoíris.
void colores(){
  cBase=uBase; cPunta=uPunta; cLuz=uLuz;
  if(uMezcla==1&&vTono>.5){ cBase=uBase2; cPunta=uPunta2; cLuz=uLuzB; }
  if(uMezcla==2){ vec3 e=espectro(.97-vTono*.80); e=mix(e,vec3(dot(e,vec3(.3,.6,.1))),.12); cBase=mix(e,vec3(1.),.4); cPunta=e*.82+.03; cLuz=mix(e,vec3(1.),.12); }
}

// Lo que ve un rayo al salir del cristal: el estudio o la pared encendida de la geoda.
vec3 mira(vec3 l, float lod){
  vec3 w=vR*l; vec3 e=textureLod(uEnt,w,lod).rgb;
  float pared=smoothstep(.12,-.55,dot(w,uBoca));
  // La pared se ve a manchas de luz, como si detrás hubiera otros cristales.
  float m=sin(dot(w,vec3(9.,6.,11.))+vVar.x*6.)*sin(dot(w,vec3(-8.,11.,5.))+vVar.y*6.);
  vec3 dentro=mix(cLuz,vec3(1.),.22)*(.10+1.15*uBrillo)*(.16+1.05*smoothstep(-.35,.65,m));
  return mix(e,dentro+e*.2,pared);
}
// Color por zonas: en las puntas crece hacia arriba; en cubos y rombos, en capas paralelas a las caras.
vec3 tinte(float y, float arista){ float k=smoothstep(-.05,.8,clamp(y/uAltura,0.,1.));
  float c=.42+.42*smoothstep(.0,.6,arista)+.07*sin(arista*(9.+9.*vVar.w)+vVar.x*6.)+.25*(vVar.z-.5);
  return mix(cBase,cPunta,clamp(mix(k,c,uCerrado)+(vVar.y-.5)*.35,0.,1.)); }
float nubes(vec3 p){ return sin(p.x*5.1+sin(p.y*3.7+vVar.x*20.)*1.7)*sin(p.z*4.6+sin(p.x*4.3)*1.4)*sin(p.y*3.1+vVar.z*20.+p.x); }

#if REFRACCION==2
// Sigue el rayo por dentro del poliedro, cara a cara, con reflexión total.
vec3 dentroDe(vec3 p, vec3 d, float ior, out float camino){
  vec3 suma=vec3(0.); float queda=1.; camino=0.;
  for(int b=0;b<4;b++){
    float t=1e5; vec3 n=vec3(0,1,0);
    for(int i=0;i<${MAX_PLANOS};i++){ if(i>=uN) break; float c=dot(d,uPlanos[i].xyz); if(c>1e-4){ float q=(uPlanos[i].w-dot(p,uPlanos[i].xyz))/c; if(q<t&&q>-.001){ t=q; n=uPlanos[i].xyz; } } }
    p+=d*max(t,0.); camino+=max(t,0.);
    if(uCerrado<.5&&p.y<.12){ suma+=queda*cLuz*(.10+.75*uBrillo); return suma; }
    vec3 s=refract(d,-n,ior);
    if(dot(s,s)>.01){ float f=.04+.96*pow(1.-abs(dot(s,n)),5.); suma+=queda*(1.-f)*mira(s,.6); queda*=f; if(queda<.06) break; }
    d=reflect(d,n);
  }
  return suma+queda*mira(d,3.)*.8;
}
#endif

void main(){
  colores();
  vec3 V=normalize(vP-vCamara), N=vN;
  // Arista: distancia al siguiente plano. Un canto fino capta la luz.
  float arista=9.; vec3 na=N;
  for(int i=0;i<${MAX_PLANOS};i++){ if(i>=uN) break; float d=uPlanos[i].w-dot(vP,uPlanos[i].xyz); if(dot(uPlanos[i].xyz,vN)<.995&&d<arista){ arista=d; na=uPlanos[i].xyz; } }
  float fw=fwidth(arista), finura=fw*1.7+.024; float canto=(1.-smoothstep(0.,finura,arista))*clamp(.075/fw,.25,1.);
  // Estrías y ondulación leves: ninguna cara es un espejo perfecto.
  float ond=sin(vP.y*7.+vVar.x*40.+sin(vP.x*3.+vVar.z*9.)*1.5);
  N=normalize(N+na*canto*.85+vec3(.0,.014*ond,.0)+.03*vec3(sin(vP.y*4.+vVar.x*30.),0.,cos(vP.y*5.+vVar.z*30.)));
  if(dot(N,V)>-.02) N=normalize(N-V*(dot(N,V)+.04));
  float fres=.075+.925*pow(1.-clamp(-dot(N,V),0.,1.),5.);
  vec3 refl=mira(reflect(V,N),.4+2.2*vVar.z*vVar.z);
  vec3 D=refract(V,N,1./IOR); vec3 cuerpo; float camino;
#if REFRACCION==2
  float c1,c2; vec3 a=dentroDe(vP,D,IOR-.018,c1); vec3 b=dentroDe(vP,refract(V,N,1./(IOR+.03)),IOR+.03,c2);
  cuerpo=vec3(a.r,(a.g+b.g)*.5,b.b); camino=(c1+c2)*.5;
#else
  // Refracción imitada: una sola cara trasera (media) o ninguna (baja).
  float t=1.4; vec3 n2=-N;
  #if REFRACCION==1
  t=1e5; for(int i=0;i<${MAX_PLANOS};i++){ if(i>=uN) break; float c=dot(D,uPlanos[i].xyz); if(c>1e-4){ float q=(uPlanos[i].w-dot(vP,uPlanos[i].xyz))/c; if(q<t&&q>-.001){ t=q; n2=uPlanos[i].xyz; } } }
  vec3 q=vP+D*t; vec3 s=refract(D,-n2,IOR);
  if(dot(s,s)<.01) s=reflect(D,n2);
  cuerpo=mix(mira(s,.8),mira(reflect(D,n2),1.6),.35);
  if(uCerrado<.5) cuerpo=mix(cuerpo,cLuz*(.10+.75*uBrillo),smoothstep(.35,.0,q.y));
  #else
  vec3 fal=normalize(vec3(sin(vVar.x*50.+N.x*3.),.4,cos(vVar.x*50.+N.z*3.)));
  cuerpo=mix(mira(normalize(D+fal*.35),1.),mira(reflect(D,fal),1.5),.45);
  #endif
  camino=t*1.5;
#endif
  vec3 color=tinte(vP.y,arista);
  // Velos y nubes atrapados dentro del cristal.
  float velo=smoothstep(-.1,.8,nubes(vP*.6+D*.9))*vVar.w*mix(1.,.35,smoothstep(.2,.8,vP.y/uAltura));
  vec3 sigma=-log(clamp(color*.97+.018,vec3(.02),vec3(.985)))*uDensidad;
  vec3 absorbe=exp(-sigma*min(camino,4.5)*.44);
  // Luz propia: nace en la base y se va apagando hacia la punta.
  float h=mix(clamp(vP.y/uAltura,0.,1.),.5,uCerrado);
  float onda=clamp(uEncendido*1.6-length(vMundo-uCentro)/uRadio*.6,0.,1.);
  float pulso=.92+.08*sin(uTiempo*1.4+vVar.x*6.3);
  vec3 propia=mix(cLuz,color,.4)*(uBrillo*onda*pulso)*(1.05*exp(-h*3.)+.12);
  float sombra=mix(.5,1.,smoothstep(-1.0,.05,vHondo))*mix(.45,1.,smoothstep(-.1,.45,h+uCerrado*.3));
  vec3 lechoso=color*(.05+.42*max(0.,dot(vR*N,normalize(vec3(-.5,.75,.5)))))*uLechoso;
  float propio=.62+.85*vVar.w*vVar.w;
  vec3 c=(cuerpo*absorbe*1.45*propio*(1.-.3*velo)+lechoso+velo*.10*mix(color,vec3(1.),.35))*sombra+propia*absorbe*(.9+.25*velo);
  // El metal no deja pasar la luz: la devuelve teñida de su color.
  c=mix(c,refl*mix(vec3(1.),color,.12+.8*uMetal)*sombra,max(fres,uMetal*.72));
  c+=refl*canto*.22*sombra+cLuz*canto*.10*uBrillo*onda;
  c*=.25+.75*onda;
  gl_FragColor=vec4(min(c,vec3(40.)),1.);
}`;

/** `mezcla`: 0 = un color, 1 = dos, 2 = todo el arcoíris. Con mezcla, `tono` dice qué parte le toca a cada cristal. */
export interface ColoresCristal { base: THREE.Color; punta: THREE.Color; luz: THREE.Color; densidad: number; lechoso: number; metal?: number; mezcla?: 0 | 1 | 2; tono?: (p: Vec3) => number; base2?: THREE.Color; punta2?: THREE.Color; luz2?: THREE.Color }

export interface Sitio { p: Vec3; q: THREE.Quaternion; s: number; variante: number; v: [number, number, number, number] }

/** Reparte los cristales de una mitad, de mayor a menor. */
export function sembrar(forma: Forma, signo: number, habito: Habito, talla: number, densidad: number, semilla: number, cuantos: number, tapados = 0, pareja = false): Sitio[] {
  const a = new Azar(semilla, signo > 0 ? 'cristales-a' : 'cristales-b');
  const estilo = new Azar(semilla, 'estilo');
  // Cómo ha crecido: es lo que más distingue a dos geodas del mismo mineral.
  const crece = estilo.elegir(['pareja', 'pareja', 'gigantes', 'fina', 'corona', 'fondo'] as const), modo = pareja ? 'pareja' : crece;
  const gigantes = modo === 'gigantes' ? estilo.entre(0.025, 0.06) : modo === 'fina' ? 0.008 : estilo.elegir([0.03, 0.05, 0.02]);
  const factorG = modo === 'gigantes' ? estilo.entre(3, 4.2) : estilo.entre(1.7, 2.5), desorden = estilo.entre(0.2, modo === 'gigantes' ? 0.75 : 0.5);
  const TOTAL = 460, n = Math.min(cuantos, Math.round(TOTAL * Math.min(1.1, densidad)));
  const compensa = Math.pow(TOTAL / Math.max(cuantos, 1), 0.3);
  const base = (cerrado(habito) ? 0.07 : 0.062) * talla * forma.escala * Math.min(1.05, (1 - forma.grosor) / 0.8) * (modo === 'fina' ? 0.76 : 1);
  const boca: Vec3 = [-forma.A[0] * signo, -forma.A[1] * signo, -forma.A[2] * signo];
  const res: Sitio[] = [], Y = new THREE.Vector3(0, 1, 0), eje = new THREE.Vector3(), giro = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const u = i / TOTAL;
    let s = base * compensa * (u < gigantes ? factorG * a.entre(0.8, 1.15) : u < 0.4 ? a.entre(0.95, 1.45) : a.entre(0.5, 0.85));
    let mejor: Vec3 | null = null, hueco = -Infinity, hondura = 0;
    for (let k = 0; k < 14; k++) {
      const g = a.entre(0, 6.2832), b = forma.borde(g), lim = signo > 0 ? b : Math.PI - b;
      // Reparto uniforme en superficie, sin invadir el canto.
      const c = 1 - a.fraccion() * (1 - Math.cos(lim * (u < gigantes ? (modo === 'gigantes' ? 0.66 : 0.82) : 0.985)));
      const f = Math.acos(c), d = forma.dir(g, signo > 0 ? f : Math.PI - f);
      const r = forma.hueco(d), p: Vec3 = [d[0] * r, d[1] * r, d[2] * r];
      let min = 9;
      for (const o of res) { const q = Math.hypot(o.p[0] - p[0], o.p[1] - p[1], o.p[2] - p[2]) / (o.s + s); if (q < min) min = q; }
      if (min > hueco) { hueco = min; mejor = p; hondura = f / lim; }
      if (min > 1.25) break;
    }
    const p = mejor!, d = unidad(p);
    // En corona crecen hacia el borde; de fondo, hacia el centro.
    if (modo === 'corona') s *= 0.62 + 0.85 * hondura * hondura; else if (modo === 'fondo') s *= 1.55 - 0.95 * hondura;
    const nn = forma.normal(d, forma.hueco);
    const f = Math.acos(Math.min(1, Math.abs(punto(d, forma.A)))) / (Math.PI / 2);
    const j = a.direccion(), haciaBoca = 0.55 * f * f * f + tapados;
    const e = unidad([-nn[0] + j[0] * desorden + boca[0] * haciaBoca, -nn[1] + j[1] * desorden + boca[1] * haciaBoca, -nn[2] + j[2] * desorden + boca[2] * haciaBoca]);
    const q = new THREE.Quaternion();
    if (cerrado(habito)) q.set(a.entre(-1, 1), a.entre(-1, 1), a.entre(-1, 1), a.entre(-1, 1)).normalize();
    else q.setFromUnitVectors(Y, eje.set(...e)).multiply(giro.setFromAxisAngle(Y, a.entre(0, 6.283)));
    const hundido = cerrado(habito) ? -0.35 : 0.35;
    // Ni la punta atraviesa la roca de enfrente ni la base asoma por fuera: la geoda tiene que caber cerrada.
    const u1 = unidad(cruz(e, Math.abs(e[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0])), u2 = cruz(e, u1), pie = cerrado(habito) ? 0.5 : -0.8;
    for (let k = 0; k < 14; k++) {
      const l = s * (ALTO[habito] - hundido), t: Vec3 = [p[0] + e[0] * l, p[1] + e[1] * l, p[2] + e[2] * l];
      let cabe = Math.hypot(...t) + s * 0.4 < forma.hueco(unidad(t));
      for (let g = 0; g < 6 && cabe; g++) {
        const c = Math.cos(g * 1.0472) * ANCHO[habito] * s, z = Math.sin(g * 1.0472) * ANCHO[habito] * s, y = pie * s;
        const b: Vec3 = [p[0] + e[0] * y + u1[0] * c + u2[0] * z, p[1] + e[1] * y + u1[1] * c + u2[1] * z, p[2] + e[2] * y + u1[2] * c + u2[2] * z];
        cabe = Math.hypot(...b) < forma.radio(unidad(b)) * 0.965;
      }
      if (cabe) break;
      s *= 0.86;
    }
    res.push({ p: [p[0] - e[0] * s * hundido, p[1] - e[1] * s * hundido, p[2] - e[2] * s * hundido], q, s, variante: a.entero(VARIANTES), v: [a.fraccion(), a.fraccion(), a.fraccion(), a.fraccion()] });
  }
  return res;
}

/** Cristalitos sueltos sobre los que ya hay: posados en sus caras y en sus puntas. */
export function espolvorear(sitios: Sitio[], semilla: number, talla: number): Sitio[] {
  const a = new Azar(semilla, 'espolvoreado'), res: Sitio[] = [], e = new THREE.Vector3(), r = new THREE.Vector3(), eje = new THREE.Vector3();
  for (const s of sitios) for (let i = 0, n = 2 + a.entero(3); i < n; i++) {
    const d = a.direccion(); e.set(0, 1, 0).applyQuaternion(s.q); r.set(...d).cross(e).normalize();
    const y = a.entre(0.9, 3.4), p = eje.set(...s.p).addScaledVector(e, s.s * y).addScaledVector(r, s.s * a.entre(0.5, 0.8) * Math.min(1, (4 - y) * 0.7));
    res.push({ p: [p.x, p.y, p.z], q: new THREE.Quaternion(a.entre(-1, 1), a.entre(-1, 1), a.entre(-1, 1), a.entre(-1, 1)).normalize(), s: Math.max(0.012, s.s * talla * a.entre(0.6, 1.3)), variante: a.entero(VARIANTES), v: [a.fraccion(), a.fraccion(), a.fraccion(), a.fraccion()] });
  }
  return res;
}

export class Cristales {
  readonly grupo = new THREE.Group();
  readonly comunes: Record<string, THREE.IUniform>;
  constructor(sitios: Sitio[], habito: Habito, semilla: number, colores: ColoresCristal, entorno: THREE.CubeTexture, refraccion: number) {
    const a = new Azar(semilla, 'tallas');
    this.comunes = {
      uEnt: { value: entorno }, uBase: { value: colores.base }, uPunta: { value: colores.punta }, uLuz: { value: colores.luz },
      uDensidad: { value: colores.densidad }, uLechoso: { value: colores.lechoso }, uMetal: { value: colores.metal ?? 0 }, uBrillo: { value: 0.5 }, uEncendido: { value: 0 }, uTiempo: { value: 0 },
      uBoca: { value: new THREE.Vector3(0, 0, 1) }, uCentro: { value: new THREE.Vector3() }, uRadio: { value: 1 }, uCerrado: { value: cerrado(habito) ? 1 : 0 },
      uMezcla: { value: colores.mezcla ?? 0 }, uBase2: { value: colores.base2 ?? colores.base }, uPunta2: { value: colores.punta2 ?? colores.punta }, uLuzB: { value: colores.luz2 ?? colores.luz },
    };
    const m = new THREE.Matrix4(), t = new THREE.Vector3(), e = new THREE.Vector3();
    for (let k = 0; k < VARIANTES; k++) {
      const planos = planosDe(habito, a), mios = sitios.filter((s) => s.variante === k);
      if (!mios.length) continue;
      // Los hábitos abiertos llevan una tapa por debajo, enterrada en la roca.
      if (!cerrado(habito)) planos.push([0, -1, 0, 0.45]);
      const geo = mallaDe(planos);
      let alto = 0;
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) alto = Math.max(alto, pos.getY(i));
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTICE, fragmentShader: FRAGMENTO, defines: { REFRACCION: refraccion },
        uniforms: {
          ...this.comunes, uAltura: { value: alto }, uN: { value: planos.length },
          uPlanos: { value: Array.from({ length: MAX_PLANOS }, (_, i) => new THREE.Vector4(...(planos[i] ?? [0, 1, 0, 1e4]))) },
        },
      });
      geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(new Float32Array(mios.flatMap((s) => s.v)), 4));
      geo.setAttribute('aTono', new THREE.InstancedBufferAttribute(new Float32Array(mios.map((s) => colores.tono?.(s.p) ?? 0)), 1));
      const malla = new THREE.InstancedMesh(geo, mat, mios.length);
      mios.forEach((s, i) => malla.setMatrixAt(i, m.compose(t.set(...s.p), s.q, e.setScalar(s.s))));
      malla.frustumCulled = false; malla.userData.variante = k;
      this.grupo.add(malla);
    }
  }
  liberar(): void {
    for (const o of this.grupo.children as THREE.InstancedMesh[]) { o.geometry.dispose(); soltar(o.material as THREE.Material); o.dispose(); }
  }
}
