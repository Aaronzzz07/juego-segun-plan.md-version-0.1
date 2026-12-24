// La foto para enseñar: la pieza tal como se está mirando y, debajo, su ficha.
import { cifra } from './cifras.ts';
import type { Vitrina } from './dibujo/vitrina.ts';
import { fichaDe } from './reglas/ficha.ts';
import type { Pieza } from './reglas/pieza.ts';

const ANCHO = 1080, ALTO = 1350, PIE = 0.36;
const SERIF = 'ui-serif, "New York", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif', SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
/** Color de cada rareza, de corriente a casi imposible. */
export const COLOR_RAREZA = ['#cfc4b8', '#8fd0b0', '#7fb4ff', '#d59bff', '#ffc65c'] as const;

/** Parte un texto en líneas que quepan. Si no caben todas, la última acaba en puntos suspensivos. */
function lineas(c: CanvasRenderingContext2D, t: string, ancho: number, max: number): string[] {
  const l: string[] = []; let a = '';
  for (const p of t.split(' ')) { const b = a ? `${a} ${p}` : p; if (c.measureText(b).width <= ancho || !a) a = b; else { l.push(a); a = p; } }
  if (a) l.push(a);
  if (l.length > max) { let u = l[max - 1]!; while (u && c.measureText(`${u}…`).width > ancho) u = u.slice(0, -1); return [...l.slice(0, max - 1), `${u.trimEnd()}…`]; }
  return l;
}

export function hacerFoto(v: Vitrina, x: Pieza): HTMLCanvasElement {
  const l = v.retratar(ANCHO, ALTO, PIE, 'actual', 4), c = l.getContext('2d')!, f = fichaDe(x), M = 72, medio = ANCHO / 2;
  const g = c.createLinearGradient(0, ALTO * 0.54, 0, ALTO); g.addColorStop(0, 'rgb(6 5 8 / 0)'); g.addColorStop(0.32, 'rgb(6 5 8 / .72)'); g.addColorStop(1, 'rgb(6 5 8 / .95)');
  c.fillStyle = g; c.fillRect(0, ALTO * 0.54, ANCHO, ALTO * 0.46);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  // De abajo arriba, para que el texto nunca se coma la piedra.
  let y = ALTO - 56;
  c.font = `500 31px ${SANS}`; c.fillStyle = '#b3a89d'; c.fillText(f.delDia ? `Geoda del ${f.fecha}` : `${f.fecha}  ·  Geoda`, medio, y); y -= 72;
  const datos: [string, string][] = [['Mina', f.mina], [f.golpes === 1 ? 'Golpe' : 'Golpes', cifra(f.golpes)], [f.delDia ? 'Marca' : 'Renuncié a', cifra(f.valor)]], hueco = (ANCHO - 2 * M) / 3;
  datos.forEach(([a, b], i) => { const cx = M + hueco * (i + 0.5); let t = 50; do { c.font = `650 ${t}px ${SANS}`; t -= 2; } while (t > 22 && c.measureText(b).width > hueco - 28); c.fillStyle = '#f4ede5'; c.fillText(b, cx, y); c.font = `500 32px ${SANS}`; c.fillStyle = '#b3a89d'; c.fillText(a, cx, y - 58); });
  c.fillStyle = 'rgb(255 255 255 / .16)'; for (const i of [1, 2]) c.fillRect(M + hueco * i - 1, y - 86, 2, 94);
  y -= 86 + 50;
  c.font = `italic 400 42px ${SERIF}`; const det = f.detalle ? lineas(c, f.detalle, ANCHO - 2 * M, 2) : []; c.fillStyle = '#e8d9c6';
  for (const t of [...det].reverse()) { c.fillText(t, medio, y); y -= 52; }
  y -= det.length ? 14 : 4;
  let t = 86; do { c.font = `500 ${t}px ${SERIF}`; t -= 3; } while (t > 40 && c.measureText(f.titulo).width > ANCHO - 2 * M);
  c.fillStyle = '#fbf5ee'; c.fillText(f.titulo, medio, y); y -= 96;
  c.font = `650 38px ${SANS}`; c.fillStyle = COLOR_RAREZA[f.nivel]!; c.fillText(f.rareza, medio, y);
  return l;
}
/** Un nombre de archivo sin acentos ni espacios. */
export const nombreFoto = (x: Pieza, fin: string): string => `geoda-${fichaDe(x).titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}-${x.fecha}.${fin}`;
