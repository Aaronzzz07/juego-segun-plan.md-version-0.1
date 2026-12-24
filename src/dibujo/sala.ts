// Lo que rodea a una pieza del museo: el pedestal que la sostiene y el telón de detrás.
import * as THREE from 'three';
import { type Fondo, pedestalDe } from '../datos/vitrinas.ts';
import { type Horno, materialDeHorno } from './horno.ts';
import type { Mesa } from './mesa.ts';
import { GLSL_RUIDO, ruido } from './ruido.ts';

// ───────────── pedestal ─────────────
/** Cuatro texturas en una: nubes, vetas de mármol, motas y rayado fino. Se hornea una vez. */
const VETAS = /* glsl */ `
precision highp float; precision highp int; varying vec2 vUv;
${GLSL_RUIDO}
void main(){ vec2 p=vUv*6.; vec4 s=vec4(0.);
  // Un solo bucle para las cuatro: en Windows cada llamada de más al ruido cuesta tiempo de preparación.
  float n0=0.;
  for(int i=0;i<4*UNO;i++){
    vec3 q=i==0?vec3(p*.8,1.):i==1?vec3(p*.55+n0*1.9,7.):i==2?vec3(p*7.,3.):vec3(p.x*2.,p.y*40.,5.);
    float n=fbm(q,i==0?5:4); if(i==0) n0=n;
    s[i]=i==1?pow(1.-min(1.,abs(n)*3.2),7.):n*.8+.5;
  }
  gl_FragColor=s; }`;
let vetas: THREE.ShaderMaterial | null = null;
export const materialVetas = (): THREE.ShaderMaterial => vetas ??= materialDeHorno(VETAS, {}, { ENROLLADO: '' });

interface Aspecto {
  /** Perfil torneado: distancia al eje y altura, de arriba abajo, con el borde del tablero en 1. */
  perfil: [number, number][]; lados: number;
  madera: number; base: string; veta: string; pesos: [number, number, number, number]; sesgo: number; escala: number; rugosidad: [number, number]; metal: number; reflejo: number; bulto: number;
}
const FONDO_Y = -7;
const ASPECTOS: Record<string, Aspecto> = {
  nogal: { perfil: [[0.965, 0], [1, -0.03], [1.005, -0.07], [0.985, -0.115], [0.93, -0.135], [0.9, -0.16], [0.895, -0.2], [0.93, -0.235], [0.945, -0.275], [0.925, -0.315], [0.86, -0.34], [0.84, -0.4], [0.82, -0.7], [0.8, FONDO_Y]], lados: 72, madera: 1, base: '#ffd9b8', veta: '#000000', pesos: [0, 0, 0, 0], sesgo: 0, escala: 0.07, rugosidad: [0.62, 0.62], metal: 0, reflejo: 0.55, bulto: 0 },
  marmol: { perfil: [[0.97, 0], [0.995, -0.02], [1, -0.05], [1, -0.17], [0.985, -0.195], [0.93, -0.205], [0.9, -0.23], [0.905, -0.29], [0.88, -0.33], [0.82, -0.35], [0.8, -0.42], [0.79, FONDO_Y]], lados: 72, madera: 0, base: '#dcd7cf', veta: '#4e4c55', pesos: [0.25, 0.75, 0, 0], sesgo: -0.1, escala: 0.21, rugosidad: [0.24, 0.42], metal: 0, reflejo: 0.8, bulto: 0 },
  basalto: { perfil: [[0.955, 0], [1, -0.045], [1, FONDO_Y]], lados: 6, madera: 0, base: '#1d1e24', veta: '#565a66', pesos: [0.35, 0, 0.75, 0], sesgo: -0.28, escala: 0.34, rugosidad: [0.5, 0.82], metal: 0, reflejo: 0.7, bulto: 0 },
  laton: { perfil: [[0.98, 0], [1, -0.02], [1, -0.055], [0.98, -0.075], [0.5, -0.095], [0.3, -0.15], [0.17, -0.3], [0.13, -0.6], [0.115, FONDO_Y]], lados: 96, madera: 0, base: '#d9a043', veta: '#7a4d17', pesos: [0.5, 0, 0, 0.35], sesgo: -0.2, escala: 0.3, rugosidad: [0.24, 0.5], metal: 1, reflejo: 1.15, bulto: 0 },
  roca: { perfil: [[0.86, 0], [0.96, -0.04], [1.01, -0.13], [1.04, -0.3], [1.0, -0.55], [1.03, -0.9], [1.1, -1.4], [1.2, -2.4], [1.3, FONDO_Y]], lados: 30, madera: 0, base: '#8f7c69', veta: '#3f342c', pesos: [0.6, 0, 0.5, 0], sesgo: -0.15, escala: 0.27, rugosidad: [0.95, 0.85], metal: 0, reflejo: 0.35, bulto: 1 },
};

export class Pedestal {
  readonly malla: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private u = { tVetas: { value: null as THREE.Texture | null }, uMadera: { value: 0 }, uBase: { value: new THREE.Color() }, uVeta: { value: new THREE.Color() }, uPesos: { value: new THREE.Vector4() }, uSesgo: { value: 0 }, uEscala: { value: 1 }, uRugo: { value: new THREE.Vector2(1, 1) } };
  private hecho = ''; private horno: Horno; private horneada = false; private destino: THREE.WebGLRenderTarget | null = null;

  constructor(horno: Horno, mesa: Mesa) {
    this.horno = horno;
    const mat = new THREE.MeshStandardMaterial({ map: mesa.malla.material.map, roughness: 1, metalness: 0 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u, { uSombra: mesa.u.uSombra, uSombra2: mesa.u.uSombra2 });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSitio, vPropio, vCara;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPropio=position; vCara=normal; vSitio=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vSitio, vPropio, vCara; uniform sampler2D tVetas; uniform vec3 uBase,uVeta; uniform vec4 uPesos,uSombra,uSombra2; uniform float uMadera,uSesgo,uEscala; uniform vec2 uRugo;`)
        .replace('#include <map_fragment>', /* glsl */ `
          // La textura se proyecta por los tres lados y se funde en las esquinas.
          vec3 w3=abs(vCara); w3*=w3; w3*=w3; w3/=w3.x+w3.y+w3.z; vec3 pp=vPropio*uEscala+.37;
          vec4 ma=texture2D(map,pp.yz)*w3.x+texture2D(map,pp.xz)*w3.y+texture2D(map,pp.yx)*w3.z, ve=texture2D(tVetas,pp.zy)*w3.x+texture2D(tVetas,pp.xz)*w3.y+texture2D(tVetas,pp.xy)*w3.z;
          float kv=clamp(dot(ve,uPesos)+uSesgo,0.,1.);
          diffuseColor.rgb=mix(mix(uBase,uVeta,kv),ma.rgb*ma.rgb*uBase*1.5,uMadera);
          // Sombra de contacto bajo la pieza y penumbra hacia abajo.
          float arriba=smoothstep(.5,.9,vCara.y), dc=length((vSitio.xz-uSombra.xy)/uSombra.z), dc2=length((vSitio.xz-uSombra2.xy)/uSombra2.z);
          float contacto=(1.-arriba*uSombra.w*exp(-dc*dc*2.6))*(1.-arriba*uSombra2.w*exp(-dc2*dc2*2.6)), hondo=smoothstep(-3.6,-.1,vSitio.y);
          diffuseColor.rgb*=contacto*hondo*hondo;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(uRugo.x,uRugo.y,kv),ma.a*.85,uMadera);')
        .replace('#include <opaque_fragment>', 'outgoingLight*=mix(.35,1.,contacto)*mix(.1,1.,hondo);\n#include <opaque_fragment>');
    };
    // Sin esto la librería lo toma por el estante y usa su programa.
    mat.customProgramCacheKey = () => 'pedestal';
    // Con normales desde el principio: sin ellas, la librería prepara un programa y luego otro.
    const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    this.malla = new THREE.Mesh(g, mat);
    this.malla.receiveShadow = true; this.malla.visible = false; this.malla.renderOrder = -5;
  }
  /** Empieza a preparar su textura. */
  calentar(): () => boolean { return this.horneada ? () => true : this.horno.preparar(materialVetas()); }

  /** `radio` = hasta dónde llega el tablero; `alto` = tamaño de la pieza, para que las molduras vayan a juego. */
  poner(id: string, radio: number, alto: number): void {
    if (!this.horneada) {
      this.horneada = true; const l = 512;
      this.destino = new THREE.WebGLRenderTarget(l, l, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, depthBuffer: false });
      this.horno.pintar(materialVetas(), this.destino); this.u.tVetas.value = this.destino.texture;
    }
    const clave = `${pedestalDe(id).id}/${radio.toFixed(2)}/${alto.toFixed(2)}`, a = ASPECTOS[pedestalDe(id).id]!, { u, malla: { material: m } } = this;
    u.uMadera.value = a.madera; u.uBase.value.set(a.base); u.uVeta.value.set(a.veta); u.uPesos.value.set(...a.pesos); u.uSesgo.value = a.sesgo; u.uEscala.value = a.escala; u.uRugo.value.set(...a.rugosidad);
    m.metalness = a.metal; m.envMapIntensity = a.reflejo;
    if (this.hecho === clave) return;
    this.hecho = clave; this.malla.geometry.dispose();
    this.malla.geometry = tornear(a, radio, alto);
  }
}
/** Hace la forma a partir del perfil. Con pocos lados sale un prisma de caras planas. */
function tornear(a: Aspecto, radio: number, alto: number): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], ind: number[] = [], n = a.lados, prisma = n < 12, p = [[0, 0], [a.perfil[0]![0] * 0.5, 0], ...a.perfil] as [number, number][];
  const punto = (k: number, i: number): [number, number, number] => {
    const g = ((i + (prisma ? 0.5 : 0)) / n) * 6.283185, x = Math.cos(g), z = Math.sin(g); const r = p[k]![0] * radio, y = p[k]![1] * (p[k]![1] > -1 ? alto : 1);
    return [x * r, y, z * r];
  };
  if (a.bulto) {
    // Roca partida: caras planas y desiguales, con más filas para que no parezca torneada.
    const filas: [number, number][] = [p[0]!, p[1]!]; for (let k = 1; k < p.length - 1; k++) { const [r0, y0] = p[k]!, [r1, y1] = p[k + 1]!, m = Math.min(7, Math.ceil(Math.abs(y1 - y0) / 0.16)); for (let j = 1; j <= Math.max(1, m); j++) filas.push([r0 + ((r1 - r0) * j) / Math.max(1, m), y0 + ((y1 - y0) * j) / Math.max(1, m)]); }
    const v = (k: number, i: number): [number, number, number] => {
      const giro = (((i % n) + (k % 2) * 0.5) / n) * 6.283185, x = Math.cos(giro), z = Math.sin(giro), [f, h] = filas[k]!, y = h * (h > -1 ? alto : 1), s = Math.min(1, Math.max(0, (k - 1) / 3));
      const q = 1 + s * (0.17 * ruido(x * 1.7 + 4, y * 1.1, z * 1.7) + 0.1 * ruido(x * 4.6, y * 3.1 + 9, z * 4.6)) + 0.05 * ruido(x * 5, 2, z * 5) * Math.min(1, k); return [x * f * radio * q, y + s * 0.09 * ruido(x * 5, y * 5, z * 5 + 3), z * f * radio * q];
    };
    for (let k = 0; k < filas.length - 1; k++) for (let i = 0; i < n; i++) { const c = [v(k, i), v(k, i + 1), v(k + 1, i), v(k + 1, i + 1)] as const; for (const t of k % 2 ? [c[0], c[1], c[3], c[0], c[3], c[2]] : [c[0], c[1], c[2], c[1], c[3], c[2]]) pos.push(...t); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  if (prisma) {
    // Cada cara lleva sus propios puntos para que los cantos queden vivos.
    for (let k = 0; k < p.length - 1; k++) for (let i = 0; i < n; i++) {
      const c = [punto(k, i), punto(k, i + 1), punto(k + 1, i), punto(k + 1, i + 1)], o = pos.length / 3;
      const A = new THREE.Vector3(...c[2]!), N = new THREE.Vector3(...c[3]!).sub(A).cross(new THREE.Vector3(...c[1]!).sub(A)).normalize().negate(); if (N.lengthSq() < 0.5) N.set(0, 1, 0);
      if (N.y < -0.01 || (N.y < 0.01 && N.dot(new THREE.Vector3(c[2]![0], 0, c[2]![2])) < 0)) N.negate();
      for (const q of c) { pos.push(...q); nor.push(N.x, N.y, N.z); }
      ind.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  } else {
    for (let k = 0; k < p.length; k++) for (let i = 0; i <= n; i++) pos.push(...punto(k, i));
    for (let k = 0; k < p.length - 1; k++) for (let i = 0; i < n; i++) { const o = k * (n + 1) + i, q = o + n + 1; ind.push(o, o + 1, q, o + 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind);
  if (prisma) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals();
  return g;
}

// ───────────── telón ─────────────
const TELON = /* glsl */ `
precision highp float; varying vec2 vP; uniform vec3 uCentro3,uBorde; uniform vec2 uCentro; uniform float uPliegues,uGrano;
void main(){
  vec2 w=vP-uCentro; float x=vP.x+.4*sin(vP.y*.32+vP.x*.4);
  // Pliegues de una tela que cuelga: unos anchos y otros finos encima.
  float s=sin(x*1.9)+.6*sin(x*4.3+1.3+.2*vP.y)+.28*sin(x*9.7+.5*vP.y), f=mix(1.,.16+.62*smoothstep(-1.5,1.7,s)+.5*pow(smoothstep(.5,1.8,s),3.),uPliegues);
  float m=sin(vP.x*1.3+2.*sin(vP.y*.9))*sin(vP.y*1.7+1.6*sin(vP.x*.7+1.)); f*=1.+uGrano*.05*m;
  float d=length(w*vec2(.092,.12)); vec3 c=mix(uCentro3,uBorde,smoothstep(0.,1.,d)); gl_FragColor=vec4(c*f*2.1,1.); }`;

export class Telon {
  readonly malla: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private meta = { centro: new THREE.Color(), borde: new THREE.Color(), pliegues: 0, grano: 0 };
  private u: Record<string, THREE.IUniform>;
  constructor(uCentro: THREE.IUniform) {
    this.u = { uCentro3: { value: new THREE.Color() }, uBorde: { value: new THREE.Color() }, uCentro, uPliegues: { value: 0 }, uGrano: { value: 0 } };
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(48, 30), new THREE.ShaderMaterial({ depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: TELON }));
    this.malla.renderOrder = -10; this.malla.frustumCulled = false; this.malla.visible = false;
  }
  /** `tinte`: de qué color son los focos que lo iluminan. */
  poner(f: Fondo, tinte: THREE.Color, yaMismo: boolean): void {
    if (!f.centro) return;
    const t = tinte.clone().lerp(new THREE.Color(1, 1, 1), 0.55);
    this.meta = { centro: new THREE.Color(f.centro).multiply(t), borde: new THREE.Color(f.borde).multiply(t), pliegues: f.pliegues, grano: f.grano }; if (yaMismo) this.actualizar(1);
  }
  actualizar(k: number): void {
    const { u, meta: m } = this; u.uCentro3!.value.lerp(m.centro, k); u.uBorde!.value.lerp(m.borde, k); u.uPliegues!.value += (m.pliegues - u.uPliegues!.value) * k; u.uGrano!.value += (m.grano - u.uGrano!.value) * k;
  }
}
