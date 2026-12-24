// Lo que se guarda en el navegador: la partida, tras cada golpe y cada compra; el museo, que va aparte y sobrevive a la ruina,
// y el intento de la piedra del día.
import { hoy } from './reloj.ts';
import { type Intento, leerIntento, queToca } from './reglas/dia.ts';
import { MUSEO_VACIO, type Museo, aCopia, leerCopia } from './reglas/museo.ts';
import { type Partida, leerPartida } from './reglas/partida.ts';

const CLAVE = 'geoda-partida', CLAVE_MUSEO = 'geoda-museo', APARTE = 'geoda-museo-aparte', CLAVE_DIA = 'geoda-dia';

export function cargarPartida(desbloqueados = 0): Partida | null { try { return leerPartida(localStorage.getItem(CLAVE), desbloqueados); } catch { return null; } }
/** false si este navegador no deja guardar: el juego sigue, pero hay que decirlo. */
export function guardarPartida(p: Partida): boolean { try { localStorage.setItem(CLAVE, JSON.stringify(p)); return true; } catch { return false; } }
/** Avisa si otra pestaña con el juego abierto ha seguido la partida. */
export function siCambiaFuera(f: () => void): void { addEventListener('storage', (e) => { if (e.key === CLAVE || e.key === null) f(); }); }

// ───────────── la piedra del día ─────────────
export class Diario {
  /** Lo último que se jugó, sea del día que sea. */
  private ultimo: Intento | null = null; private avisos: (() => void)[] = [];
  constructor() { this.leer(); addEventListener('storage', (e) => { if (e.key === CLAVE_DIA || e.key === null) { this.leer(); this.avisar(); } }); }
  private leer(): void { try { this.ultimo = leerIntento(localStorage.getItem(CLAVE_DIA)); } catch { /* vale lo que haya en memoria */ } }
  private avisar(): void { this.avisos.forEach((f) => f()); }
  alCambiar(f: () => void): void { this.avisos.push(f); }
  /** El intento que toca: el que está a medias, el de hoy ya hecho o uno sin empezar. */
  toca(): Intento { return queToca(this.ultimo, hoy()); }
  /** Se guarda en el acto, tras cada golpe: cerrar la página no lo repite. */
  apuntar(i: Intento): void { this.ultimo = i; try { localStorage.setItem(CLAVE_DIA, JSON.stringify(i)); } catch { /* solo dura mientras no se cierre */ } this.avisar(); }
}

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
