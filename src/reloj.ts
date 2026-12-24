// El reloj de este aparato. Las reglas no lo miran nunca: se les dice qué día es.
const dos = (n: number): string => String(n).padStart(2, '0');
/** El día de hoy, AAAA-MM-DD. */
export function hoy(): string { const h = new Date(); return `${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}`; }
/** Cuánto falta para que empiece un día: «5 h 12 min». Vacío si ya ha empezado. */
export function faltaPara(dia: string): string {
  const [a = 0, m = 1, d = 1] = dia.split('-').map(Number), min = Math.ceil((new Date(a, m - 1, d).getTime() - Date.now()) / 60000);
  return min <= 0 ? '' : min < 60 ? `${min}\u00a0min` : `${Math.floor(min / 60)}\u00a0h${min % 60 ? ` ${min % 60}\u00a0min` : ''}`;
}
