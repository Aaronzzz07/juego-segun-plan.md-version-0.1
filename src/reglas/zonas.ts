// La superficie de la piedra se reparte en 162 zonas iguales. Un golpe se guarda
// como «zona + fuerza», así que repetirlo da exactamente el mismo resultado.
import { type Vec3, punto, unidad } from './azar.ts';

function construir(): { zonas: Vec3[]; vecinas: number[][] } {
  const f = (1 + Math.sqrt(5)) / 2;
  const v: Vec3[] = ([[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]] as Vec3[]).map(unidad);
  let caras = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let n = 0; n < 2; n++) {
    const medios = new Map<string, number>();
    const medio = (a: number, b: number): number => {
      const k = a < b ? `${a}-${b}` : `${b}-${a}`;
      let i = medios.get(k);
      if (i === undefined) {
        const p = v[a]!, q = v[b]!;
        i = v.length;
        v.push(unidad([p[0] + q[0], p[1] + q[1], p[2] + q[2]]));
        medios.set(k, i);
      }
      return i;
    };
    const nuevas: number[][] = [];
    for (const [a, b, c] of caras as [number, number, number][]) {
      const x = medio(a, b), y = medio(b, c), z = medio(c, a);
      nuevas.push([a, x, z], [b, y, x], [c, z, y], [x, y, z]);
    }
    caras = nuevas;
  }
  const vecinas: number[][] = v.map(() => []);
  for (const [a, b, c] of caras as [number, number, number][]) {
    for (const [p, q] of [[a, b], [b, c], [c, a]] as [number, number][]) {
      if (!vecinas[p]!.includes(q)) vecinas[p]!.push(q);
      if (!vecinas[q]!.includes(p)) vecinas[q]!.push(p);
    }
  }
  return { zonas: v, vecinas };
}

export const { zonas: ZONAS, vecinas: VECINAS } = construir();

/** Zona a la que pertenece un punto de la piedra (en coordenadas de la piedra). */
export function zonaDe(x: number, y: number, z: number): number {
  const l = Math.sqrt(x * x + y * y + z * z) || 1;
  const d: Vec3 = [Math.round((x / l) * 1024), Math.round((y / l) * 1024), Math.round((z / l) * 1024)];
  let mejor = 0, max = -Infinity;
  for (let i = 0; i < ZONAS.length; i++) {
    const p = punto(d, ZONAS[i]!);
    if (p > max) { max = p; mejor = i; }
  }
  return mejor;
}
