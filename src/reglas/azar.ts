// Azar con semilla. Solo usa enteros y operaciones que dan el mismo resultado
// en cualquier navegador. Prohibido Math.random en todo el juego.

export function mezclar(a: number, b: number): number {
  let h = Math.imul((a ^ 0x9e3779b9) >>> 0, 0x85ebca6b) ^ Math.imul((b + 0x7f4a7c15) >>> 0, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return h >>> 0;
}

function numeroDeTexto(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}

export class Azar {
  private s: number;
  /** Cada canal es una secuencia independiente: añadir una no cambia las demás. */
  constructor(semilla: number, canal: string) {
    this.s = mezclar(semilla >>> 0, numeroDeTexto(canal));
  }
  entero32(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }
  /** Entre 0 (incluido) y 1 (excluido). */
  fraccion(): number { return this.entero32() / 4294967296; }
  /** Entero entre 0 y n-1. */
  entero(n: number): number { return Math.floor(this.fraccion() * n); }
  entre(a: number, b: number): number { return a + (b - a) * this.fraccion(); }
  elegir<T>(lista: readonly T[]): T { return lista[this.entero(lista.length)]!; }
  /** true en `miles` de cada 1000 casos. */
  suerte(miles: number): boolean { return this.entero(1000) < miles; }
  porPeso<T extends { peso: number }>(lista: readonly T[]): T {
    let total = 0;
    for (const x of lista) total += x.peso;
    let r = this.entero(total);
    for (const x of lista) { r -= x.peso; if (r < 0) return x; }
    return lista[lista.length - 1]!;
  }
  /** Dirección uniforme sobre la esfera, solo con raíz cuadrada. */
  direccion(): Vec3 {
    for (;;) {
      const x = this.entre(-1, 1), y = this.entre(-1, 1), z = this.entre(-1, 1);
      const q = x * x + y * y + z * z;
      if (q > 0.01 && q <= 1) { const l = Math.sqrt(q); return [x / l, y / l, z / l]; }
    }
  }
}

export type Vec3 = [number, number, number];
export const punto = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function unidad(a: Vec3): Vec3 { const l = Math.sqrt(punto(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
