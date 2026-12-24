// La hoja que sube desde abajo: foto, códigos y resultado del día. Solo hay una abierta a la vez.
import { boton, crear } from './museo-partes.ts';

const $ = (s: string): HTMLElement => document.querySelector<HTMLElement>(s)!;
class Hoja {
  private caja = $('#m-hoja'); private velo = $('#m-velo'); private detras = [$('#juego'), $('#museo'), $('#vitrina')];
  private volverA: HTMLElement | null = null; private alCerrar: (() => void) | null = null;
  constructor() {
    this.velo.addEventListener('click', () => this.cerrar());
    this.caja.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return; const f = [...this.caja.querySelectorAll<HTMLElement>('button:not([hidden]):not(:disabled),textarea')], a = document.activeElement;
      if (e.shiftKey && a === f[0]) { e.preventDefault(); f.at(-1)?.focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0]?.focus(); }
    });
  }
  get abierta(): boolean { return !this.caja.hidden; }
  /** `alCerrar` se llama cuando la cierra quien juega, no cuando la cierra el juego. */
  abrir(titulo: string, dentro: HTMLElement[], alCerrar: (() => void) | null = null): void {
    if (!this.abierta) this.volverA = document.activeElement as HTMLElement | null;
    const h = crear('header'), t = crear('h2', '', titulo), x = boton('', 'cerrar', () => this.cerrar()); t.id = 'm-hoja-titulo'; x.setAttribute('aria-label', 'Cerrar'); x.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; h.append(t, x);
    this.alCerrar = alCerrar; this.caja.replaceChildren(h, ...dentro); this.caja.hidden = this.velo.hidden = false; this.caja.scrollTop = 0; this.detras.forEach((e) => { e.inert = true; }); x.focus({ preventScroll: true });
  }
  cerrar(foco = true): void {
    if (!this.abierta) return; const f = this.alCerrar; this.alCerrar = null;
    this.caja.hidden = this.velo.hidden = true; this.caja.replaceChildren(); this.detras.forEach((e) => { e.inert = false; });
    if (foco) { this.volverA?.focus({ preventScroll: true }); f?.(); } this.volverA = null;
  }
}
export const hoja = new Hoja();
