// Gotas que resbalan por la piedra, se descuelgan y caen a la mesa. De agua o de baba.
import * as THREE from 'three';
import { Azar, type Vec3, unidad } from '../reglas/azar.ts';
import type { VistaPiedra } from './vista.ts';

const N = 34;
interface Gota { d: Vec3; t: number; vida: number; talla: number; cae: boolean; p: THREE.Vector3; v: number; hilo: number }
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(), n = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), abajo = new THREE.Vector3(0, -1, 0);

export class Gotas {
  readonly malla: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private a = new Azar(91, 'gotas'); private lista: (Gota | null)[] = Array.from({ length: N }, () => null); private espera = 0;
  constructor() {
    this.malla = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uVisco: { value: 0 }, uK: { value: 0 } },
      vertexShader: 'varying vec3 vN,vV; void main(){ mat4 k=modelMatrix*instanceMatrix; vec4 w=k*vec4(position,1.); vec3 e=vec3(dot(k[0].xyz,k[0].xyz),dot(k[1].xyz,k[1].xyz),dot(k[2].xyz,k[2].xyz)); vN=normalize(mat3(k)*(normal/max(e,vec3(1e-9)))); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vN,vV; uniform vec3 uC0,uC1; uniform float uVisco,uK; void main(){ vec3 n=normalize(vN), v=normalize(vV); float mu=clamp(dot(n,v),0.,1.), f=pow(1.-mu,3.), br=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.5,.75,.6)))),50.)*2.6;
        vec3 c=mix(uC1*.35,uC0,.35+.5*n.y)*mix(.45,.85,uVisco)+uC0*f*.9+uC0*.45*smoothstep(.2,1.,-n.y); float a=mix(.35+.5*f,.88,uVisco); gl_FragColor=vec4(c*a+br,a)*uK; }`,
    }), N);
    this.malla.frustumCulled = false; this.malla.renderOrder = 6; this.malla.visible = false;
  }
  /** `alCaer` avisa de cada gota que llega a la mesa. */
  actualizar(v: VistaPiedra, abierta: boolean, k: number, dt: number, c: readonly THREE.Color[], visco: boolean, alCaer: (p: THREE.Vector3) => void): void {
    this.malla.visible = k > 0.01; if (!this.malla.visible) return;
    const u = this.malla.material.uniforms, r = v.forma.escala, { a } = this; (u.uC0!.value as THREE.Color).copy(c[0]!); (u.uC1!.value as THREE.Color).copy(c[1]!); u.uVisco!.value = visco ? 1 : 0; u.uK!.value = k;
    this.espera -= dt; const g = v.mitades.reduce((x, y) => (y.grupo.position.z > x.grupo.position.z ? y : x)).grupo;
    if (this.espera <= 0) { const i = this.lista.findIndex((x) => !x); this.espera = a.entre(0.1, visco ? 0.2 : 0.24); if (i >= 0) { const h = a.direccion(); this.lista[i] = { d: unidad([h[0], Math.abs(h[1]) * 0.75 + 0.1, abierta ? h[2] : Math.abs(h[2]) + 0.15]), t: 0, vida: a.entre(1.6, 3) * (visco ? 1.7 : 1), talla: r * a.entre(0.022, 0.046) * (visco ? 1.75 : 1.3), cae: false, p: new THREE.Vector3(), v: 0, hilo: 0 }; } }
    // Sobre la piedra, vista desde fuera: la dirección es del mundo y se baja poco a poco.
    const enPiel = (d: Vec3): THREE.Vector3 => { q.copy(g.quaternion).invert(); n.set(...d).applyQuaternion(q); const R = v.forma.radio([n.x, n.y, n.z]); return e.set(...d).multiplyScalar(R).add(g.position); };
    this.lista.forEach((x, i) => {
      if (!x) { this.malla.setMatrixAt(i, m.makeScale(0, 0, 0)); return; }
      x.t += dt; let largo = 1.25, ancho = 1;
      if (!x.cae) {
        const w = Math.min(1, x.t / x.vida), baja = (0.12 + 0.95 * w * w) * dt; x.d = unidad([x.d[0], x.d[1] - baja * 1.15, x.d[2]]); x.p.copy(enPiel(x.d)); q.setFromUnitVectors(Y, n.set(...x.d)); ancho = Math.min(1, x.t * 2.4); largo = 0.55;
        if (x.d[1] < -0.42 || w >= 1) { x.cae = true; x.v = 0; x.hilo = 0; }
      } else {
        // La baba baja despacio y deja un hilo; el agua cae a plomo.
        x.v += (visco ? 1.1 : 6.5) * dt; if (visco) x.v = Math.min(x.v, 0.75); const d = x.v * dt; x.p.y -= d; x.hilo += d; largo = visco ? 1 + x.hilo / x.talla / 2 : 1.35 + x.v * 0.16; if (visco) ancho = Math.max(0.34, 1 - x.hilo * 1.1 / r); q.setFromUnitVectors(Y, abajo);
        if (x.p.y < x.talla) { this.lista[i] = null; alCaer(x.p); this.malla.setMatrixAt(i, m.makeScale(0, 0, 0)); return; }
      }
      const t = x.talla * ancho; n.copy(x.p); if (x.cae && visco) n.y += x.hilo / 2; this.malla.setMatrixAt(i, m.compose(n, q, e.set(t, x.talla * largo * Math.min(1, x.t * 2.4), t)));
    });
    this.malla.instanceMatrix.needsUpdate = true;
  }
  apagar(): void { this.malla.visible = false; this.lista.fill(null); }
}
