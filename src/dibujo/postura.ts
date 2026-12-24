// Dónde acaba cada mitad al abrirse la piedra.
import * as THREE from 'three';
import type { Escena } from './escena.ts';
import type { Mitad, VistaPiedra } from './vista.ts';

export interface Postura {
  /** Hacia dónde se aparta al principio, para que las mitades no se atraviesen, y cuánto salta. */
  fuera: THREE.Vector3; salto: number; reparto: number; lado: number;
  mitad: Mitad; q0: THREE.Quaternion; q1: THREE.Quaternion; c0: THREE.Vector3; c1: THREE.Vector3; protagonista: boolean;
}

const colocar = (m: Mitad, centro: THREE.Vector3, q: THREE.Quaternion): void => {
  m.grupo.quaternion.copy(q); m.grupo.position.copy(m.centro).applyQuaternion(q).negate().add(centro);
};
/** Altura del centro de la mitad para que apoye en la mesa con ese giro. */
export const alturaDe = (v: VistaPiedra, m: Mitad, q: THREE.Quaternion): number => v.soporte(q, [m]) + new THREE.Vector3().copy(m.centro).applyQuaternion(q).y;

export function posturasAbiertas(v: VistaPiedra, e: Escena): Postura[] {
  const cam = new THREE.Vector3(0, 0.35, 1).normalize(), r = v.forma.escala, vertical = e.camara.aspect < 0.95;
  // La mitad cuyo hueco ya mira al jugador se queda de protagonista; la otra cae a un lado.
  const orden = [...v.mitades].sort((a, b) => b.boca.clone().applyQuaternion(b.grupo.quaternion).dot(cam) - a.boca.clone().applyQuaternion(a.grupo.quaternion).dot(cam));
  // Cae hacia el lado en el que ya está: así nunca tiene que cruzar por delante de la otra.
  v.poner(orden[0]!);
  const lado = orden[0]!.boca.clone().applyQuaternion(orden[0]!.grupo.quaternion).x < 0 ? -1 : 1;
  return orden.map((m, i) => {
    const q0 = m.grupo.quaternion.clone(), boca = m.boca.clone().applyQuaternion(q0);
    const meta = (i === 0 ? new THREE.Vector3((vertical ? 0.02 : 0.1) * lado, 0.5, 1) : vertical ? new THREE.Vector3(-0.1 * lado, 0.62, 0.8) : new THREE.Vector3(-0.42 * lado, 0.72, 0.75)).normalize();
    const q1 = new THREE.Quaternion().setFromUnitVectors(boca, meta).multiply(q0);
    const c1 = i === 0 ? new THREE.Vector3(vertical ? 0 : -0.5 * r * lado, 0, vertical ? 0.3 * r : 0) : vertical ? new THREE.Vector3(0.28 * r * lado, 0, -1.5 * r) : new THREE.Vector3(1.5 * r * lado, 0, -0.25 * r);
    c1.y = alturaDe(v, m, q1);
    return { fuera: boca.clone().negate().multiplyScalar(i === 0 ? 0.05 * r : 0.6 * r).add(new THREE.Vector3(i === 0 ? 0 : (vertical ? 2.4 : 0.8) * r * lado, 0, 0)), reparto: vertical ? 0.3 : 1, salto: i === 0 ? 0.06 : 0.5 * r, lado, mitad: m, q0, q1, c0: m.centro.clone().applyQuaternion(q0).add(m.grupo.position), c1, protagonista: i === 0 };
  });
}

export function aplicarPostura(v: VistaPiedra, p: Postura, u: number, vibra = 0): void {
  const s = u * u * (3 - 2 * u);
  // La mitad que cae espera a estar separada antes de darse la vuelta.
  const g = p.protagonista ? s : Math.max(0, (u - 0.12) / 0.88), sg = g * g * (3 - 2 * g);
  const q = p.q0.clone().slerp(p.q1, sg), c = p.c0.clone().lerp(p.c1, p.protagonista ? s : p.reparto * u * (2 - u) + (1 - p.reparto) * u * u);
  if (vibra) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0.4).normalize(), vibra));
  c.addScaledVector(p.fuera, Math.sin(Math.PI * Math.pow(Math.min(1, u), 0.6)));
  c.y += Math.sin(Math.PI * Math.min(1, u)) * p.salto;
  c.y = Math.max(c.y, alturaDe(v, p.mitad, q));
  colocar(p.mitad, c, q);
}
export { colocar };
