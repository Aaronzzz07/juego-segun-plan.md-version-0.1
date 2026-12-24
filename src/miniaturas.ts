// Los retratos de las piezas: se dibujan una vez, con su vitrina, y se guardan en el navegador para la próxima.
import { VERSION_JUEGO } from './config.ts';
import type { Juego } from './juego.ts';
import { codigoDe, idDe } from './reglas/codigo.ts';
import type { Pieza } from './reglas/pieza.ts';

export type Formato = 'ficha' | 'estrella';
const MEDIDAS: Record<Formato, [number, number]> = { ficha: [400, 500], estrella: [880, 1100] };
/** Lo que tapará el rótulo por abajo. */
const PIE: Record<Formato, number> = { ficha: 0, estrella: 0.2 };
interface Guardado { firma: string; tipo: string; datos: ArrayBuffer }

let base: Promise<IDBDatabase | null> | null = null;
const abrir = (): Promise<IDBDatabase | null> => base ??= new Promise((bien) => {
  try {
    const r = indexedDB.open('geoda-retratos', 1); r.onupgradeneeded = () => { r.result.createObjectStore('retratos'); };
    r.onsuccess = () => bien(r.result); r.onerror = () => bien(null); r.onblocked = () => bien(null); setTimeout(() => bien(null), 3000);
  } catch { bien(null); }
});
async function pedir<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const d = await abrir(); if (!d) return null;
  return new Promise((bien) => { try { const r = f(d.transaction('retratos', modo).objectStore('retratos')); r.onsuccess = () => bien(r.result); r.onerror = () => bien(null); } catch { bien(null); } });
}
/** Con jpg pesa poco y lo leen todos los navegadores. */
export const aFichero = (c: HTMLCanvasElement, tipo: string, q?: number): Promise<Blob | null> => new Promise((r) => c.toBlob(r, tipo, q));

export class Miniaturas {
  private j: Juego;
  private urls = new Map<string, { firma: string; url: string }>();
  private cola: { pieza: Pieza; formato: Formato; pon: (url: string) => void }[] = [];
  private trabajando = false; private parada = true;
  constructor(j: Juego) { this.j = j; }

  private clave = (x: Pieza, f: Formato): string => `${idDe(x)}/${f}`;
  /** Cambia si cambia la vitrina o si una versión nueva dibuja las piedras de otra forma. */
  private firma = (x: Pieza): string => `${VERSION_JUEGO} ${codigoDe(x)}`;

  /** Pide el retrato de una pieza. Si ya existe, llega enseguida; si no, se dibuja cuando le toque. */
  async pedir(pieza: Pieza, formato: Formato, pon: (url: string) => void): Promise<void> {
    const k = this.clave(pieza, formato), firma = this.firma(pieza), ya = this.urls.get(k);
    if (ya?.firma === firma) { pon(ya.url); return; }
    const g = await pedir<Guardado>('readonly', (s) => s.get(k));
    if (g?.firma === firma) { pon(this.apuntar(k, firma, new Blob([g.datos], { type: g.tipo }))); return; }
    // La grande de la sala central va primero.
    if (formato === 'estrella') this.cola.unshift({ pieza, formato, pon }); else this.cola.push({ pieza, formato, pon });
    void this.trabajar();
  }
  olvidarCola(): void { this.cola = []; }
  /** Mientras se mira una pieza en 3D no se dibujan retratos: es el mismo lienzo. */
  parar(): void { this.parada = true; }
  seguir(): void { this.parada = false; void this.trabajar(); }
  get libre(): boolean { return !this.trabajando; }

  private apuntar(k: string, firma: string, b: Blob): string { const v = this.urls.get(k); if (v) setTimeout(() => URL.revokeObjectURL(v.url), 5000); const url = URL.createObjectURL(b); this.urls.set(k, { firma, url }); return url; }
  private async trabajar(): Promise<void> {
    if (this.trabajando || this.parada || !this.cola.length) return;
    this.trabajando = true;
    try {
      while (this.cola.length && !this.parada) {
        const t = this.cola.shift()!, k = this.clave(t.pieza, t.formato), firma = this.firma(t.pieza), ya = this.urls.get(k);
        if (ya?.firma === firma) { t.pon(ya.url); continue; }
        if (!(await this.j.vitrina.montar(t.pieza, () => !this.parada))) { this.cola.unshift(t); break; }
        const b = await this.revelar(t.pieza, t.formato); if (b) t.pon(b);
        await new Promise((r) => setTimeout(r, 16));
      }
    } finally { this.trabajando = false; if (!this.parada) { if (this.cola.length) void this.trabajar(); else this.j.medir(); } }
  }
  /** Retrata lo que hay ahora mismo en la vitrina y lo guarda. Deja la vitrina vacía. */
  private async revelar(x: Pieza, f: Formato): Promise<string | null> {
    const [w, h] = MEDIDAS[f], c = this.j.vitrina.retratar(w, h, PIE[f], 'frente'); this.j.vitrina.quitar();
    return this.archivar(x, f, c);
  }
  private async archivar(x: Pieza, f: Formato, c: HTMLCanvasElement): Promise<string | null> {
    const b = await aFichero(c, 'image/jpeg', 0.86); if (!b) return null;
    const k = this.clave(x, f), firma = this.firma(x), url = this.apuntar(k, firma, b);
    void b.arrayBuffer().then((datos) => pedir('readwrite', (s) => s.put({ firma, tipo: b.type, datos } satisfies Guardado, k)));
    return url;
  }
  /** Aprovecha que la pieza ya está tallada en la vitrina para rehacer sus retratos. */
  async refrescar(x: Pieza): Promise<void> {
    const c = (['ficha', 'estrella'] as const).map((f) => [f, this.j.vitrina.retratar(...MEDIDAS[f], PIE[f], 'frente')] as const);
    for (const [f, l] of c) await this.archivar(x, f, l);
  }
}
