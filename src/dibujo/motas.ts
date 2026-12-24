// Las partículas de cada mutación. Añadir un tipo es añadir una entrada.
import * as THREE from 'three';
import type { Mota } from './particulas.ts';

interface Receta {
  /** Polvo que tapa o brillo que suma luz. */
  tapa?: boolean;
  talla: number; vida: number; gravedad: number; freno: number; alfa: number; crece?: number; titila?: number; forma?: number;
  /** Cuánto brilla su color, cuánto blanco lleva y cuánta prisa. */
  luz: number; blanco?: number; prisa?: number;
}
const RECETAS: Record<string, Receta> = {
  escamas: { talla: 1, vida: 2.6, gravedad: 0.7, freno: 1.5, alfa: 1, titila: 17, forma: 0.5, luz: 2.2 },
  destellos: { talla: 1.5, vida: 1.7, gravedad: 0.35, freno: 2, alfa: 0.9, titila: 13, forma: 1, luz: 1.8 },
  estrellas: { talla: 1.4, vida: 4.5, gravedad: -0.05, freno: 1.1, alfa: 0.9, titila: 4, forma: 0.9, luz: 2, blanco: 0.4 },
  copos: { talla: 1.1, vida: 3.6, gravedad: 0.22, freno: 2.2, alfa: 0.9, titila: 3, forma: 0.35, luz: 1.3, blanco: 0.4, prisa: 0.7 },
  esporas: { talla: 0.9, vida: 4, gravedad: -0.06, freno: 2.4, alfa: 0.85, titila: 2, luz: 1.2, prisa: 0.6 },
  lascas: { talla: 0.8, vida: 1.2, gravedad: 2.6, freno: 0.8, alfa: 0.95, forma: 0.2, luz: 0.9 },
  ascuas: { talla: 1.1, vida: 2.4, gravedad: -0.55, freno: 1.3, alfa: 1, titila: 9, luz: 3.2, prisa: 0.9 },
  niebla: { tapa: true, talla: 13, vida: 3.4, gravedad: -0.05, freno: 1.9, alfa: 0.16, crece: 0.16, luz: 0.8, prisa: 0.35 },
  pompas: { talla: 1.6, vida: 2.8, gravedad: -0.35, freno: 1.6, alfa: 0.55, titila: 2.5, luz: 0.9, prisa: 0.5 },
  arcoiris: { talla: 1.3, vida: 2.4, gravedad: 0.25, freno: 1.5, alfa: 0.95, titila: 8, forma: 0.8, luz: 1.8 },
  velos: { talla: 2.4, vida: 3, gravedad: -0.3, freno: 1.7, alfa: 0.4, titila: 1.6, luz: 1, prisa: 0.6 },
  vaho: { tapa: true, talla: 10, vida: 2.6, gravedad: -0.42, freno: 1.5, alfa: 0.12, crece: 0.2, luz: 0.75, blanco: 0.6, prisa: 0.35 },
  chispazos: { talla: 0.8, vida: 0.4, gravedad: 3, freno: 0.6, alfa: 1, titila: 40, forma: 0.6, luz: 3.4, blanco: 0.4, prisa: 1.7 },
  polvillo: { tapa: true, talla: 7, vida: 1.3, gravedad: 0.5, freno: 2.4, alfa: 0.3, crece: 0.12, luz: 0.5, prisa: 0.7 },
  neon: { talla: 1, vida: 3.2, gravedad: -0.12, freno: 1.7, alfa: 1, titila: 5, luz: 2.4, prisa: 0.8 },
  vuelo: { talla: 1, vida: 3, gravedad: -0.5, freno: 1.4, alfa: 0.8, titila: 3, forma: 0.5, luz: 1.4, prisa: 0.5 },
  latido: { talla: 1.3, vida: 1.5, gravedad: 0, freno: 1.6, alfa: 0.8, luz: 2, prisa: 1.2 },
  humo: { tapa: true, talla: 11, vida: 3.2, gravedad: -0.3, freno: 1.7, alfa: 0.17, crece: 0.2, luz: 0.5, prisa: 0.35 },
  granos: { talla: 0.7, vida: 1.1, gravedad: 2.4, freno: 0.5, alfa: 0.95, forma: 0.3, luz: 1.1 },
  ceniza: { tapa: true, talla: 1.7, vida: 4.4, gravedad: 0.1, freno: 2.2, alfa: 0.75, forma: 0.35, luz: 0.8, prisa: 0.5 },
  arena: { tapa: true, talla: 2.1, vida: 1.1, gravedad: 2.2, freno: 0.6, alfa: 0.8, luz: 0.8 },
  gotitas: { talla: 1, vida: 1.2, gravedad: 2.2, freno: 0.4, alfa: 0.85, luz: 1.3, blanco: 0.3 },
  irisadas: { talla: 1.3, vida: 2.8, gravedad: 0.12, freno: 1.8, alfa: 0.85, titila: 5, forma: 0.7, luz: 1.3, blanco: 0.45, prisa: 0.7 },
  pelusa: { tapa: true, talla: 2, vida: 4.2, gravedad: 0.05, freno: 2.4, alfa: 0.55, luz: 1, prisa: 0.4 },
  perlas: { talla: 1.2, vida: 1.5, gravedad: 2.1, freno: 0.4, alfa: 1, forma: 0.8, luz: 2.2, blanco: 0.5 },
  petalos: { tapa: true, talla: 4.4, vida: 3.6, gravedad: 0.2, freno: 2, alfa: 0.92, forma: 0.55, luz: 1.1, prisa: 0.8 },
  abejas: { talla: 1.1, vida: 1.8, gravedad: 0, freno: 0.3, alfa: 1, titila: 26, luz: 2.4 },
  luciernagas: { talla: 1.4, vida: 4, gravedad: -0.04, freno: 1.6, alfa: 1, titila: 3.2, luz: 2.8, prisa: 0.5 },
  limaduras: { talla: 0.8, vida: 1, gravedad: 0, freno: 0, alfa: 0.95, forma: 0.6, luz: 1.2 },
  plumas: { tapa: true, talla: 7, vida: 4.4, gravedad: 0.1, freno: 2.6, alfa: 0.85, forma: 1, luz: 1.1, blanco: 0.6, prisa: 0.6 },
  notas: { talla: 1.5, vida: 2.6, gravedad: -0.3, freno: 1.4, alfa: 0.9, titila: 6, forma: 0.9, luz: 2, prisa: 0.6 },
  suben: { talla: 1, vida: 2.4, gravedad: -1.1, freno: 0.5, alfa: 1, titila: 5, forma: 0.4, luz: 2.4 },
  segundos: { talla: 1.3, vida: 3, gravedad: 0.4, freno: 1, alfa: 0.95, titila: 1.5, forma: 1, luz: 2, blanco: 0.4 },
  caida: { talla: 0.9, vida: 1.6, gravedad: 0, freno: 0, alfa: 1, titila: 7, luz: 2.6 },
};

export interface MotaDe { mota: Mota; tapa: boolean; prisa: number }
/** `azar` es un número de 0 a 1: el arcoíris lo usa para el color. */
export function motaDe(tipo: string, talla: number, color: THREE.Color, azar: number): MotaDe {
  const r = RECETAS[tipo] ?? RECETAS.destellos!, c = tipo === 'arcoiris' || tipo === 'irisadas' ? new THREE.Color().setHSL(azar * 0.82, 0.95, 0.55) : color.clone();
  c.lerp(new THREE.Color(1, 1, 1), r.blanco ?? 0).multiplyScalar(r.luz);
  return { tapa: r.tapa === true, prisa: r.prisa ?? 1, mota: { talla: talla * r.talla, vida: r.vida, gravedad: r.gravedad, freno: r.freno, color: c, alfa: r.alfa, crece: r.crece ?? 0, titila: r.titila ?? 0, forma: r.forma ?? 0 } };
}
