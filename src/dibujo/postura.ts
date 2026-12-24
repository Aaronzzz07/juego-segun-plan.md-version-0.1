// Dónde acaba cada mitad al abrirse la piedra.
import * as THREE from 'three';
import type { Escena } from './escena.ts';
import type { Mitad, VistaPiedra } from './vista.ts';

export interface Postura { mitad: Mitad; q0: THREE.Quaternion; q1: THREE.Quaternion; c0: THREE.Vector3; c1: THREE.Vector3; protagonista: boolean }

const colocar = (m: Mitad, centro: THREE.Vector3, q: THREE.Quaternion): void => {
  m.grupo.quaternion.copy(q); m.grupo.position.copy(m.centro).applyQuaternion(q).negate().add(centro);
};
/** Altura del centro de la mitad para que apoye en la mesa con ese giro. */
export const alturaDe = (v: VistaPiedra, m: Mitad, q: THREE.Quaternion): number => v.soporte(q, [m]) + new THREE.Vector3().copy(m.centro).applyQuaternion(q).y;

export function posturasAbiertas(v: VistaPiedra, e: Escena): Postura[] {
  const cam = new THREE.Vector3(0, 0.35, 1).normalize(), r = v.forma.escala, vertical = e.camara.aspect < 0.95;
  // La mitad cuyo hueco ya mira al jugador se queda de protagonista; la otra cae a un lado.
  const orden = [...v.mitades].sort((a, b) => b.boca.clone().applyQuaternion(b.grupo.quaternion).dot(cam) - a.boca.clone().applyQuaternion(a.grupo.quaternion).dot(cam));
  return orden.map((m, i) => {
    const q0 = m.grupo.quaternion.clone(), boca = m.boca.clone().applyQuaternion(q0);
    const meta = (i === 0 ? new THREE.Vector3(vertical ? 0.02 : 0.1, 0.5, 1) : vertical ? new THREE.Vector3(-0.15, 0.95, 0.55) : new THREE.Vector3(-0.42, 0.72, 0.75)).normalize();
    const q1 = new THREE.Quaternion().setFromUnitVectors(boca, meta).multiply(q0);
    const c1 = i === 0 ? new THREE.Vector3(vertical ? 0 : -0.5 * r, 0, vertical ? -0.35 * r : 0) : vertical ? new THREE.Vector3(0.2 * r, 0, 1.65 * r) : new THREE.Vector3(1.5 * r, 0, -0.25 * r);
    c1.y = alturaDe(v, m, q1);
    return { mitad: m, q0, q1, c0: m.centro.clone().applyQuaternion(q0).add(m.grupo.position), c1, protagonista: i === 0 };
  });
}

export function aplicarPostura(v: VistaPiedra, p: Postura, u: number, vibra = 0): void {
  const s = u * u * (3 - 2 * u), q = p.q0.clone().slerp(p.q1, s), c = p.c0.clone().lerp(p.c1, s);
  if (vibra) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0.4).normalize(), vibra));
  c.y += Math.sin(Math.PI * Math.min(1, u)) * (p.protagonista ? 0.1 : 0.38);
  c.y = Math.max(c.y, alturaDe(v, p.mitad, q));
  colocar(p.mitad, c, q);
}
export { colocar };
