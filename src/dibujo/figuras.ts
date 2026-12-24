// Miniaturas que se guardan en el hueco: un insecto, un esqueleto, un panal y una ciudad.
// Todas están hechas con las mismas piezas sencillas (bolas, cajas, huesos y celdas) y un solo material.
import * as THREE from 'three';
import { Azar } from '../reglas/azar.ts';
import type { Forma } from './forma.ts';
import { soltar } from './programas.ts';

export type Miniatura = 'insecto' | 'esqueleto' | 'conchas' | 'panal' | 'ciudad';
type Pieza = 'bola' | 'caja' | 'hueso' | 'celda' | 'tapa';
/** Cómo se pinta cada pieza. */
const MATE = 0, EDIFICIO = 1, CALLES = 2, CERA = 3, LACA = 4, LUZ = 5;

let geos: Record<Pieza, THREE.BufferGeometry> | null = null;
/** Un hueso: caña fina con los dos extremos gordos. De -1 a 1 en Y. */
function hueso(): THREE.BufferGeometry { return new THREE.LatheGeometry([[0, -1.06], [0.5, -1.0], [0.72, -0.86], [0.6, -0.7], [0.4, -0.45], [0.36, 0], [0.4, 0.45], [0.6, 0.7], [0.72, 0.86], [0.5, 1.0], [0, 1.06]].map(([x, y]) => new THREE.Vector2(x!, y!)), 9); }
/** Celda de panal: pared de fuera, canto y pared de dentro. De 0 a 1 en Y. */
function celda(): THREE.BufferGeometry {
  const p: number[] = [], k = (r: number, y: number, i: number): number[] => [r * Math.cos((i * Math.PI) / 3), y, r * Math.sin((i * Math.PI) / 3)];
  const cara = (a: number[], b: number[], c: number[], d: number[]): void => { p.push(...a, ...b, ...c, ...b, ...d, ...c); };
  for (let i = 0; i < 6; i++) { cara(k(1, 0, i), k(1, 1, i), k(1, 0, i + 1), k(1, 1, i + 1)); cara(k(1, 1, i), k(0.8, 1.02, i), k(1, 1, i + 1), k(0.8, 1.02, i + 1)); cara(k(0.8, 1.02, i), k(0.74, 0, i), k(0.8, 1.02, i + 1), k(0.74, 0, i + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
function geometrias(): Record<Pieza, THREE.BufferGeometry> {
  return geos ??= { bola: new THREE.SphereGeometry(1, 14, 10), caja: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), hueso: hueso(), celda: celda(), tapa: new THREE.CircleGeometry(0.8, 6).rotateX(-Math.PI / 2) };
}

const VERTICE = /* glsl */ `
attribute vec3 aCol; attribute vec2 aDat; varying vec3 vN,vW,vL,vC; flat varying vec3 vE,vNL; flat varying vec2 vD;
void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); vW=w.xyz; vE=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vL=position*vE; vNL=normal; vN=normalize(mat3(m)*(normal/(vE*vE))); vC=aCol; vD=aDat; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAGMENTO = /* glsl */ `
precision highp float; uniform vec3 uLuz,uLuz2,uCentro; uniform float uTiempo,uEncendido,uRadio;
varying vec3 vN,vW,vL,vC; flat varying vec3 vE,vNL; flat varying vec2 vD;
float az(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vW), S=normalize(vec3(-.5,.75,.5)); if(dot(N,V)<0.) N=-N;
  float clase=vD.x, dif=max(0.,dot(N,S)), mu=clamp(dot(N,V),0.,1.), br=max(0.,dot(reflect(-S,N),V));
  // La luz del hueco viene del centro.
  vec3 al=uCentro-vW; float cerca=1./(1.+dot(al,al)/(uRadio*uRadio)*1.6), dentro=(.35+.65*max(0.,dot(N,normalize(al+1e-4))))*cerca*uEncendido;
  vec3 c=vC*(.05+.10*(.5+.5*N.y)+.62*dif)+vC*uLuz*dentro*.75;
  if(clase<.5){ c+=.10*pow(br,18.)+vC*uLuz2*pow(1.-mu,3.)*.35*uEncendido; }
  else if(clase<1.5){
    // Ventanas: cada una se enciende y se apaga a su aire.
    vec2 u=abs(vNL.x)>.5?vL.zy:vL.xy; float lado=step(abs(vNL.y),.5); vec2 g=u*vec2(1.,.78)/.026, k=floor(g), f=fract(g);
    float hueco=smoothstep(.12,.24,f.x)*smoothstep(.88,.76,f.x)*smoothstep(.16,.30,f.y)*smoothstep(.86,.72,f.y);
    float r=az(k+vD.y*91.+vNL.xz*7.), viva=step(.42,fract(r*7.3+floor(uTiempo*.11+r*9.)*.37));
    vec3 v=mix(uLuz,mix(vec3(1.,.93,.8),uLuz2,step(.72,fract(r*13.))),.35+.4*fract(r*5.)); c=vC*(.03+.16*dif)+uLuz*.05*cerca*uEncendido; c+=lado*hueco*viva*v*(.5+1.5*fract(r*3.7))*uEncendido;
    c+=(1.-lado)*smoothstep(.45,.5,max(abs(vL.x)/vE.x,abs(vL.z)/vE.z))*uLuz2*.55*step(.55,vD.y)*uEncendido; }
  else if(clase<2.5){
    // Las calles vistas desde arriba, con coches que van y vienen.
    vec2 g=vL.xz/.180+.5, f=abs(fract(g)-.5), k=floor(g); float cx=smoothstep(.41,.46,f.x), cz=smoothstep(.41,.46,f.y), m=max(cx,cz);
    float a=step(.72,fract(vL.z*4.6+uTiempo*.16*(mod(k.x,2.)*2.-1.)+az(k.xx)))*cx, b=step(.72,fract(vL.x*4.6-uTiempo*.13*(mod(k.y,2.)*2.-1.)+az(k.yy)))*cz;
    c=vC*.10+m*uLuz*.42*uEncendido+(a+b)*mix(vec3(1.,.95,.85),vec3(1.,.16,.08),step(.5,az(k)))*1.5*uEncendido; }
  else if(clase<3.5){ // Cera: el fondo de cada celda queda en sombra.
    float ao=abs(vNL.y)>.9?1.:mix(.12,1.,pow(clamp(vL.y/vE.y,0.,1.),1.4)); float se=pow(1.-mu,2.); c=vC*(.05+.42*dif)+vC*uLuz*(.06+.55*se+.62*dentro)*uEncendido+.35*pow(br,30.); c*=ao; }
  else if(clase<4.5){ vec3 ir=.5+.5*cos(6.2832*(mu*1.2+vec3(.0,.3,.6))); c=vC*(.08+.5*dif)+vC*ir*pow(1.-mu,2.)*.9+vC*uLuz*(.10+.5*dentro)*uEncendido+1.4*pow(br,60.)+.25*pow(br,8.)*vC; }
  else c=vC*(.75+.25*sin(uTiempo*2.+vD.y*20.))*2.2*uEncendido;
  gl_FragColor=vec4(min(c,vec3(30.)),1.);
}`;

const q0 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

export class Figura {
  readonly grupo = new THREE.Group();
  private lista: Partial<Record<Pieza, { m: THREE.Matrix4; c: THREE.Color; d: [number, number] }[]>> = {};
  private material: THREE.ShaderMaterial;
  private luz: THREE.Vector3;
  private a: Azar;

  /** `boca` es +Y y el hueco tiene radio 1. */
  constructor(cual: Miniatura, semilla: number, colores: readonly THREE.Color[], forma: Forma, rm: number, giro: THREE.Quaternion) {
    this.a = new Azar(semilla, 'miniatura'); this.luz = new THREE.Vector3(0, cual === 'ciudad' ? 0.1 : -0.1, 0);
    if (cual === 'insecto') this.insecto(colores); else if (cual === 'esqueleto') this.esqueleto(colores); else if (cual === 'conchas') this.conchas(colores); else if (cual === 'panal') this.panal(colores, forma, rm, giro); else this.ciudad(colores);
    this.material = new THREE.ShaderMaterial({ vertexShader: VERTICE, fragmentShader: FRAGMENTO, side: THREE.DoubleSide, /* Se pinta después del líquido: el insecto se ve a través del ámbar. */ transparent: true, uniforms: { uLuz: { value: colores[2] }, uLuz2: { value: colores[1] }, uCentro: { value: new THREE.Vector3() }, uRadio: { value: 1 }, uTiempo: { value: 0 }, uEncendido: { value: 0 } } });
    for (const [k, l] of Object.entries(this.lista)) {
      const g = geometrias()[k as Pieza].clone(), malla = new THREE.InstancedMesh(g, this.material, l.length);
      g.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap((x) => [x.c.r, x.c.g, x.c.b])), 3)); g.setAttribute('aDat', new THREE.InstancedBufferAttribute(new Float32Array(l.flatMap((x) => x.d)), 2));
      l.forEach((x, i) => malla.setMatrixAt(i, x.m)); malla.frustumCulled = false; malla.renderOrder = 5; this.grupo.add(malla);
    }
  }

  private pon(k: Pieza, p: THREE.Vector3, q: THREE.Quaternion, e: THREE.Vector3, c: THREE.Color, clase: number, dato = this.a.fraccion()): void { (this.lista[k] ??= []).push({ m: new THREE.Matrix4().compose(p, q, e), c, d: [clase, dato] }); }
  private bola(x: number, y: number, z: number, r: number | [number, number, number], c: THREE.Color, clase = MATE, giro = 0): void { const e = typeof r === 'number' ? [r, r, r] : r; this.pon('bola', v0.set(x, y, z), q0.setFromAxisAngle(Y, giro), v1.set(e[0]!, e[1]!, e[2]!), c, clase); }
  /** Un hueso de un punto a otro. */
  private tira(a: readonly number[], b: readonly number[], g: number, c: THREE.Color, clase = MATE): void {
    const p = new THREE.Vector3(a[0], a[1], a[2]), d = new THREE.Vector3(b[0], b[1], b[2]).sub(p), l = d.length(); this.pon('hueso', p.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(Y, d.normalize()), new THREE.Vector3(g, l / 2, g), c, clase);
  }

  /** Una mosca de hace cuarenta millones de años, vista por la espalda. */
  private insecto(m: readonly THREE.Color[]): void {
    const o = new THREE.Color('#1c0d05'), osc = new THREE.Color('#3a1a08'), oro = m[0]!.clone().lerp(new THREE.Color('#5a2408'), 0.45), h = -0.3, a = this.a, giro = a.entre(0, 6.28), s = 1.6;
    const g = (x: number, z: number): [number, number] => [(x * Math.cos(giro) - z * Math.sin(giro)) * s, (x * Math.sin(giro) + z * Math.cos(giro)) * s];
    const pon = (x: number, y: number, z: number, r: [number, number, number], c: THREE.Color, k = LACA, t = 0): void => { const [X, Z] = g(x, z); this.bola(X, h + y, Z, [r[0] * s, r[1] * s, r[2] * s], c, k, -giro + t); };
    const pata = (x: number, z: number, lado: number, atras: number): void => { const p = [[x, 0, z], [x + lado * 0.13, 0.05, z + atras * 0.4], [x + lado * 0.24, -0.02, z + atras], [x + lado * 0.27, -0.05, z + atras * 1.45]].map(([X, y, Z]) => { const [i, j] = g(X!, Z!); return [i, h + y!, j]; }); for (let i = 0; i < 3; i++) this.tira(p[i]!, p[i + 1]!, 0.017 - i * 0.004, o, LACA); };
    pon(0, 0, 0, [0.1, 0.085, 0.12], osc); pon(0, 0.01, -0.19, [0.085, 0.07, 0.07], o);
    for (const l of [1, -1]) {
      pon(l * 0.062, 0.03, -0.215, [0.05, 0.05, 0.052], new THREE.Color('#7a1206')); pata(l * 0.07, -0.08, l, -0.12); pata(l * 0.08, 0, l, 0.02); pata(l * 0.07, 0.07, l, 0.17);
      const [x0, z0] = g(l * 0.03, -0.25), [x1, z1] = g(l * 0.09, -0.36); this.tira([x0, h + 0.03, z0], [x1, h + 0.07, z1], 0.007, o, LACA);
      pon(l * 0.13, 0.075, 0.19, [0.075, 0.007, 0.235], m[2]!.clone().multiplyScalar(0.8), CERA, -l * 0.42);
    }
    for (let i = 0; i < 5; i++) pon(0, -0.005 - i * 0.004, 0.13 + i * 0.066, [0.094 - i * 0.012, 0.078 - i * 0.01, 0.045], i % 2 ? oro : o);
  }

  /** Un bicho enroscado, tal como se quedó dormido. */
  private esqueleto(m: readonly THREE.Color[]): void {
    const h = m[0]!, osc = m[1]!, giro = this.a.entre(0, 6.28), N = 46, P: [number, number, number][] = [], n2: [number, number][] = [];
    for (let i = 0; i <= N; i++) { const u = i / N, an = giro + u * 5.5, r = 0.68 - 0.05 * Math.sin(u * 9) - 0.34 * Math.max(0, u - 0.62) ** 1.1 * 2; P.push([Math.cos(an) * r, -0.24 + 0.06 * Math.sin(u * 7) - 0.1 * u, Math.sin(an) * r]); n2.push([Math.cos(an), Math.sin(an)]); }
    const gordo = (u: number): number => 0.028 + 0.04 * Math.exp(-(((u - 0.33) / 0.2) ** 2)) - 0.014 * u;
    for (let i = 2; i < N; i++) {
      const u = i / N, p = P[i]!, g = gordo(u), [x, z] = n2[i]!; this.bola(p[0], p[1], p[2], [g * 1.15, g, g * 1.15], h);
      // Apófisis hacia fuera y hacia arriba.
      if (u < 0.86) this.tira(p, [p[0] + x * g * 1.9, p[1] + g * 2.1, p[2] + z * g * 1.9], g * 0.34, h);
      if (u > 0.17 && u < 0.5 && i % 2 === 0) {
        // Costillas: arcos hacia el centro, a los dos lados.
        const l = 0.4 * Math.sin(((u - 0.12) / 0.42) * Math.PI) ** 0.7; for (const arriba of [1, -0.55]) { let a = p; for (let k = 1; k <= 5; k++) { const w = k / 5, ab = Math.sin(w * 2.5) * 0.2 * arriba, d = l * w * (1 - 0.1 * w), b: [number, number, number] = [p[0] - x * d, p[1] + ab, p[2] - z * d]; this.tira(a, b, 0.023 - 0.002 * k, h); a = b; } }
      }
    }
    // Patas: dos delante y dos detrás.
    for (const [i, l] of [[9, 0.3], [23, 0.38]] as const) for (const lado of [1, -1]) {
      const p = P[i]!, [x, z] = n2[i]!, t = [-z, x], y = p[1] + lado * 0.055, a = [p[0], y, p[2]], b = [p[0] - x * l * 0.55 + t[0]! * 0.09 * lado, y + 0.05, p[2] - z * l * 0.55 + t[1]! * 0.09 * lado], c = [b[0]! - x * l * 0.2 + t[0]! * l * 0.55, y + 0.01, b[2]! - z * l * 0.2 + t[1]! * l * 0.55];
      this.tira(a, b, 0.036, h); this.tira(b, c, 0.027, h); for (let k = -1; k <= 1; k++) this.tira(c, [c[0]! + t[0]! * 0.085 - x * k * 0.04, c[1]! - 0.01, c[2]! + t[1]! * 0.085 - z * k * 0.04], 0.013, h);
    }
    // El cráneo, con su hocico, su cuenca y sus dientes.
    const p = P[2]!, [x, z] = n2[2]!, f = [z, -x], ang = Math.atan2(-f[1]!, f[0]!), en = (d: number, y: number, lado: number): [number, number, number] => [p[0] + f[0]! * d - x * lado, p[1] + y, p[2] + f[1]! * d - z * lado];
    this.bola(...en(0.07, 0.035, 0.01), [0.13, 0.088, 0.1], h, MATE, ang); this.bola(...en(0.2, 0.012, 0.015), [0.15, 0.052, 0.062], h, MATE, ang); this.bola(...en(0.17, -0.06, 0.02), [0.16, 0.024, 0.055], h, MATE, ang);
    this.bola(...en(0.105, 0.085, 0.055), 0.042, osc.clone().multiplyScalar(0.12)); this.bola(...en(0.11, 0.105, 0.065), 0.018, m[2]!, LUZ); this.bola(...en(0.31, 0.045, 0.03), 0.015, osc.clone().multiplyScalar(0.15));
    for (let k = 0; k < 7; k++) this.tira(en(0.15 + k * 0.029, -0.008, 0.066 - k * 0.003), en(0.152 + k * 0.029, -0.05, 0.072 - k * 0.003), 0.008, h);
    this.caracola(0.02, -0.4, 0.02, 0.15, h, osc);
  }
  private caracola(x: number, y: number, z: number, r: number, c: THREE.Color, osc: THREE.Color): void {
    const g = this.a.entre(0, 6.28); for (let i = 0; i < 44; i++) { const u = i / 44, an = g + u * 15.5, d = r * Math.pow(1 - u, 1.15), s = d * 0.3 + 0.004; this.bola(x + Math.cos(an) * d, y + 0.05 * u, z + Math.sin(an) * d, [s, s * 0.8, s], i % 2 ? c : c.clone().lerp(osc, 0.45), LACA); }
  }
  private conchas(m: readonly THREE.Color[]): void {
    const a = this.a; this.caracola(0, -0.34, 0, 0.33, m[0]!, m[1]!);
    for (let i = 0; i < 5; i++) { const g = i * 1.26 + a.entre(-0.2, 0.2), d = a.entre(0.5, 0.66); this.caracola(Math.cos(g) * d, -0.36 + 0.1 * a.fraccion(), Math.sin(g) * d, a.entre(0.09, 0.16), m[0]!, m[1]!); }
    for (let i = 0; i < 9; i++) { const g = a.entre(0, 6.28), d = a.entre(0.35, 0.7), h = a.entre(0, 6.28), l = a.entre(0.05, 0.13), y = -0.33 + a.entre(-0.03, 0.06); this.tira([Math.cos(g) * d - Math.cos(h) * l, y, Math.sin(g) * d - Math.sin(h) * l], [Math.cos(g) * d + Math.cos(h) * l, y + 0.03, Math.sin(g) * d + Math.sin(h) * l], a.entre(0.013, 0.024), m[0]!); }
  }

  /** La pared entera cubierta de celdas; unas con miel, otras cerradas y otras vacías. */
  private panal(m: readonly THREE.Color[], forma: Forma, rm: number, giro: THREE.Quaternion): void {
    const w = 0.093, q = new THREE.Quaternion(), d = new THREE.Vector3(), abajo = new THREE.Vector3(0, -1, 0), fuera = new THREE.Vector3(), a = this.a, cera = new THREE.Color('#d8963a'), miel = new THREE.Color('#e06a00');
    for (let i = -14; i <= 14; i++) for (let j = -16; j <= 16; j++) {
      const x = i * w * 1.5, z = (j + (i & 1) / 2) * w * Math.sqrt(3), ro = Math.hypot(x, z); if (ro > 1.3) continue;
      const th = 2 * Math.asin(ro / 2), s = Math.sin(th) / (ro || 1); d.set(x * s, -Math.cos(th), z * s); fuera.copy(d).applyQuaternion(giro); const h = forma.hueco([fuera.x, fuera.y, fuera.z]) / rm;
      q.setFromUnitVectors(abajo, d); const alto = a.entre(0.17, 0.27), p = d.clone().multiplyScalar(h + 0.03), k = a.fraccion(), g = w * h * 0.985;
      this.pon('celda', p, q, new THREE.Vector3(g, alto, g), cera, CERA); this.pon('tapa', p.clone().addScaledVector(d, -(k > 0.74 ? alto * 1.02 : k > 0.24 ? alto * a.entre(0.45, 0.8) : 0.04)), q, new THREE.Vector3(g, g, g), k > 0.74 ? new THREE.Color('#f0c878') : k > 0.24 ? miel : m[1]!.clone().multiplyScalar(0.05), k > 0.74 ? CERA : k > 0.24 ? LACA : MATE);
    }
  }

  /** Manzanas en cuadrícula, con el centro más alto, vistas desde el cielo. */
  private ciudad(m: readonly THREE.Color[]): void {
    const a = this.a, paso = 0.18, suelo = -0.52, gris = ['#2a2f44', '#343a52', '#22283c', '#3c3a4c', '#2c3a4a'].map((x) => new THREE.Color(x)), q = new THREE.Quaternion(), cx = a.entre(-0.12, 0.12), cz = a.entre(-0.12, 0.12), roja = new THREE.Color('#ff3418');
    this.pon('caja', new THREE.Vector3(0, suelo - 0.02, 0), q, new THREE.Vector3(1.26, 0.02, 1.26), gris[2]!, CALLES);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const x = i * paso, z = j * paso;
      const centro = Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.12), u = a.fraccion(); if (u < 0.05) { this.bola(x, suelo + 0.02, z, [0.04, 0.03, 0.04], new THREE.Color('#1c4a2c')); continue; }
      const alto = 0.09 + a.fraccion() * 0.14 + centro * a.entre(0.3, 0.72), l = paso * a.entre(0.5, 0.74), l2 = paso * a.entre(0.5, 0.74), c = gris[a.entero(gris.length)]!;
      this.pon('caja', new THREE.Vector3(x, suelo, z), q, new THREE.Vector3(l, alto, l2), c, EDIFICIO);
      if (alto > 0.24) { const k = a.entre(0.55, 0.75); this.pon('caja', new THREE.Vector3(x, suelo + alto, z), q, new THREE.Vector3(l * k, alto * 0.24, l2 * k), c, EDIFICIO); if (alto > 0.4) { this.tira([x, suelo + alto * 1.2, z], [x, suelo + alto * 1.2 + 0.13, z], 0.0045, gris[1]!); this.bola(x, suelo + alto * 1.2 + 0.13, z, 0.0095, roja, LUZ); } }
      else if (u > 0.9) this.bola(x, suelo + alto, z, [l * 0.42, l * 0.42, l * 0.42], m[2]!.clone().multiplyScalar(0.4), CERA);
    }
  }

  actualizar(tiempo: number, encendido: number): void {
    const u = this.material.uniforms; this.grupo.updateWorldMatrix(true, false); u.uTiempo!.value = tiempo; u.uEncendido!.value = encendido;
    u.uCentro!.value.copy(this.luz).applyMatrix4(this.grupo.matrixWorld); u.uRadio!.value = this.grupo.matrixWorld.getMaxScaleOnAxis();
  }
  liberar(): void { for (const o of this.grupo.children as THREE.InstancedMesh[]) { o.geometry.dispose(); o.dispose(); } soltar(this.material); this.grupo.removeFromParent(); }
}
