import { Escena } from './dibujo/escena.ts';
import { VistaPiedra } from './dibujo/vista.ts';
import { aplicarPostura, posturasAbiertas } from './dibujo/postura.ts';
import { crearPiedra } from './reglas/piedra.ts';
import * as THREE from 'three';
const q = new URLSearchParams(location.search);
const e = new Escena(document.querySelector('#lienzo')!, (q.get('c') ?? 'media') as never);
(globalThis as any).geoda = { e, THREE, ver(semilla: number, abierta: boolean, golpes = 0, fijos = {}, op: any = {}) {
  const g = (globalThis as any).geoda; g.v?.liberar();
  const p = crearPiedra(semilla, fijos), v = g.v = new VistaPiedra(e.contexto, p);
  for (const _ of v.construir()) { /* */ }
  e.escena.add(v.raiz);
  for (let i = 0; i < golpes; i++) { const d = v.aLocal(new THREE.Vector3(Math.sin(i * 2.1) * .5, v.centro.y + Math.cos(i * 1.7) * .4, 1)); v.grietas.golpe(d, 1 + (i * 2) % 5, i % 3, (i + 1) / (golpes + 1), i, 1); }
  const pr = golpes / (golpes + 1); v.uRoca.uProgreso.value = pr; v.uRoca.uFuga.value = golpes ? .12 + 1.1 * pr * pr : 0;
  e.luzPiedra.color.copy(v.colores.luz); e.luzPiedra2.color.copy(v.colores.luz);
  e.medir(innerWidth, innerHeight);
  const r = v.forma.escala;
  e.mira.set(0, v.centro.y * .95, 0); e.distancia = e.distanciaPara(1.05, .8); e.elevacion = .27;
  e.mesa.u.uSombra.value.set(0, 0, r, .85);
  e.luzPiedra.position.copy(v.centro); e.luzPiedra.intensity = v.uRoca.uFuga.value * 4;
  if (abierta) {
    v.verInterior(true); v.encendido = 1; v.uRoca.uFuga.value = 0;
    const ps = posturasAbiertas(v, e); ps.forEach((x) => aplicarPostura(v, x, 1));
    const a = ps[0]!, b = ps[1]!;
    e.mira.copy(a.c1); if (e.camara.aspect > .95) e.mira.x += .45 * r; else { e.mira.z += .2; e.mira.y -= .1; }
    e.distancia = e.distanciaPara(r * 1.02, .84);
    const n = a.mitad.boca.clone().applyQuaternion(a.q1);
    e.luzPiedra.position.copy(a.c1).addScaledVector(n, r * .75); e.luzPiedra.intensity = 5;
    const n2 = b.mitad.boca.clone().applyQuaternion(b.q1); e.luzPiedra2.position.copy(b.c1).addScaledVector(n2, r * .8); e.luzPiedra2.intensity = 1.6;
    e.mesa.u.uSombra.value.set(a.c1.x, a.c1.z, r * .8, .85); e.mesa.u.uSombra2.value.set(b.c1.x, b.c1.z, r * .8, .85);
  }
  if (op.dist) e.distancia *= op.dist;
  e.colocarCamara(); const t = performance.now(); e.pintar(v, op.t ?? 3); 
  const px = new Uint8Array(4); const gl = e.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return JSON.stringify({ p, ms: Math.round(performance.now() - t) });
} };
