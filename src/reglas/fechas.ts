// Fechas como texto, AAAA-MM-DD. Aquí no se mira el reloj: el día de hoy llega siempre de fuera.

/** Días desde el principio del calendario, solo con enteros: el año empieza en marzo para que febrero no estorbe. */
export function diasDe(fecha: string): number {
  const [a = 0, m = 0, d = 0] = fecha.split('-').map(Number), y = m > 2 ? a : a - 1, n = (m + 9) % 12;
  return y * 365 + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + Math.floor((n * 306 + 5) / 10) + d - 1;
}
export function fechaDe(dias: number): string {
  let y = Math.floor((10000 * dias + 14780) / 3652425), r = dias - diasDe(`${y}-03-01`); if (r < 0) { y--; r = dias - diasDe(`${y}-03-01`); }
  const n = Math.floor((100 * r + 52) / 3060), m = ((n + 2) % 12) + 1, dos = (x: number): string => String(x).padStart(2, '0');
  return `${y + (m <= 2 ? 1 : 0)}-${dos(m)}-${dos(r - Math.floor((n * 306 + 5) / 10) + 1)}`;
}
/** Un día que existe de verdad: ni 30 de febrero ni texto suelto. */
export const esFecha = (t: unknown): t is string => typeof t === 'string' && /^[12]\d{3}-\d\d-\d\d$/.test(t) && fechaDe(diasDe(t)) === t;

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** 2026-12-24 → 24 de diciembre. */
export function fechaCorta(f: string): string { const [, m, d] = f.split('-').map(Number); return `${d} de ${MESES[(m ?? 1) - 1]}`; }
/** 2026-12-24 → 24 de diciembre de 2026. */
export const fechaLarga = (f: string): string => `${fechaCorta(f)} de ${f.split('-')[0]}`;
