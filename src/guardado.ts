// Lo que se guarda en el navegador: la partida, tras cada golpe y cada compra, y el museo, que va aparte y sobrevive a la ruina.
import { MUSEO_VACIO, type Museo, aCopia, leerCopia } from './reglas/museo.ts';
import { type Partida, leerPartida } from './reglas/partida.ts';

const CLAVE = 'geoda-partida', CLAVE_MUSEO = 'geoda-museo', APARTE = 'geoda-museo-aparte';

export function cargarPartida(): Partida | null { try { return leerPartida(localStorage.getItem(CLAVE)); } catch { return null; } }
/** false si este navegador no deja guardar: el juego sigue, pero hay que decirlo. */
export function guardarPartida(p: Partida): boolean { try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; } catch { return false; } }
/** Avisa si otra pestaña con el juego abierto ha seguido la partida. */
export function siCambiaFuera(f: () => void): void { addEventListener('storage', (e) => { if (e.key === CLAVE || e.key === null) f(); }); }

// ───────────── museo ─────────────
export class Coleccion {
  museo: Museo = MUSEO_VACIO;
  /** false si este navegador no deja guardar. */
  guarda = true;
  private avisos: (() => void)[] = [];
  constructor() { this.leer(); addEventListener('storage', (e) => { if (e.key === CLAVE_MUSEO || e.key === null) { this.leer(); this.avisos.forEach((f) => f()); } }); }
  alCambiar(f: () => void): void { this.avisos.push(f); }
  private leer(): void {
    let texto: string | null; try { texto = localStorage.getItem(CLAVE_MUSEO); } catch { this.guarda = false; return; }
    if (!texto) { this.museo = this.escrito ? MUSEO_VACIO : this.museo; return; }
    const c = leerCopia(texto);
    // Si no se entiende entero (otra versión, o se ha estropeado), se aparta una copia antes de tocar nada.
    if (typeof c === 'string' || c.perdidas) try { localStorage.setItem(APARTE, texto); } catch { /* no cabe */ }
    if (typeof c !== 'string') { this.museo = c.museo; this.escrito = true; }
  }
  private escrito = false;
  /** Cambia el museo partiendo de lo último guardado, por si otra pestaña ha añadido algo. Devuelve si se ha podido guardar. */
  cambiar(f: (m: Museo) => Museo): boolean {
    if (this.guarda) this.leer();
    const m = f(this.museo); if (m === this.museo) return this.guarda;
    this.museo = m;
    try { localStorage.setItem(CLAVE_MUSEO, aCopia(m)); this.guarda = this.escrito = true; } catch { this.guarda = false; }
    this.avisos.forEach((x) => x());
    return this.guarda;
  }
}
