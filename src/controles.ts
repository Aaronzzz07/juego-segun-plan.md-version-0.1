// Traduce ratón y dedos a tres acciones: golpear, girar y acercar.
import { CARGA, GESTOS } from './config.ts';

export interface Destino {
  /** ¿Hay piedra en ese punto de la pantalla? */
  hayPiedra(x: number, y: number): boolean;
  /** ¿Se puede golpear ahora? Con la piedra abierta, un toque pide otra. */
  puedeGolpear(): boolean;
  apuntar(x: number, y: number, nivel: number, conLupa: boolean): void;
  soltarPunteria(): void;
  golpear(x: number, y: number, nivel: number): void;
  tocar(): void;
  girar(dx: number, dy: number): void;
  finGiro(): void;
  /** Un dedo se posa: si la piedra venía girando, se para. */
  agarrar(): void;
  acercar(factor: number): void;
  flotar(x: number, y: number): void;
  despertar(): void;
}

export const nivelDe = (ms: number): number => { let n = 1; for (let i = 1; i < CARGA.umbrales.length; i++) if (ms >= CARGA.umbrales[i]!) n = i + 1; return n; };

type Modo = 'nada' | 'espera' | 'apunta' | 'gira' | 'pellizca' | 'agotado';

export class Controles {
  private modo: Modo = 'nada';
  private dedos = new Map<number, { x: number; y: number }>();
  private principal = -1;
  private x0 = 0; private y0 = 0; private x = 0; private y = 0; private t0 = 0; private raton = false; private enPiedra = false;
  private separacion = 0;
  private d: Destino;

  constructor(lienzo: HTMLElement, d: Destino) {
    this.d = d;
    const op = { passive: false } as const;
    lienzo.addEventListener('pointerdown', (e) => this.baja(e, lienzo), op);
    lienzo.addEventListener('pointermove', (e) => this.mueve(e), op);
    lienzo.addEventListener('pointerup', (e) => this.sube(e), op);
    lienzo.addEventListener('pointercancel', (e) => this.cancela(e));
    lienzo.addEventListener('lostpointercapture', (e) => { if (this.dedos.has(e.pointerId)) this.cancela(e); });
    lienzo.addEventListener('contextmenu', (e) => e.preventDefault());
    lienzo.addEventListener('wheel', (e) => { e.preventDefault(); d.acercar(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * 0.0018)); }, op);
    // Safari: ni zoom de página con dos dedos ni doble toque.
    for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (e) => e.preventDefault(), op);
    lienzo.addEventListener('touchstart', (e) => e.preventDefault(), op);
    lienzo.addEventListener('touchmove', (e) => e.preventDefault(), op);
    addEventListener('blur', () => this.anular());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.anular(); });
  }

  get cargando(): boolean { return this.modo === 'apunta'; }
  /** Olvida el gesto en curso: ese dedo ya no hará nada hasta que se levante. */
  soltarTodo(): void { if (this.modo !== 'nada') this.modo = 'agotado'; }
  private anular(): void {
    if (this.modo === 'apunta' || this.modo === 'espera') this.d.soltarPunteria();
    if (this.modo === 'gira') this.d.finGiro();
    this.dedos.clear(); this.modo = 'nada'; this.principal = -1;
  }

  private baja(e: PointerEvent, lienzo: HTMLElement): void {
    e.preventDefault();
    this.d.despertar(); this.d.agarrar();
    try { lienzo.setPointerCapture(e.pointerId); } catch { /* puntero ya soltado */ }
    this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.dedos.size === 2) {
      if (this.modo === 'apunta' || this.modo === 'espera') this.d.soltarPunteria();
      if (this.modo === 'gira') this.d.finGiro();
      this.modo = 'pellizca'; this.separacion = this.distancia();
      return;
    }
    if (this.dedos.size > 2 || this.modo !== 'nada') return;
    this.principal = e.pointerId; this.raton = e.pointerType === 'mouse';
    this.x0 = this.x = e.clientX; this.y0 = this.y = e.clientY; this.t0 = this.hora(e);
    this.enPiedra = this.d.hayPiedra(this.x, this.y);
    if (this.raton && e.button !== 0) { this.modo = 'gira'; return; }
    if (this.d.puedeGolpear() && this.enPiedra) {
      // Con ratón se apunta desde el primer momento; con el dedo hay que esperar por si quiere girar.
      this.modo = this.raton ? 'apunta' : 'espera';
      if (this.raton) this.d.apuntar(this.x, this.y, 1, false);
    } else this.modo = 'espera';
  }

  private mueve(e: PointerEvent): void {
    if (!this.dedos.has(e.pointerId)) { if (e.pointerType === 'mouse') this.d.flotar(e.clientX, e.clientY); return; }
    const dx = e.clientX - this.x, dy = e.clientY - this.y;
    this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.modo === 'pellizca') {
      if (this.dedos.size >= 2) { const s = this.distancia(); if (this.separacion > 0 && s > 0) this.d.acercar(s / this.separacion); this.separacion = s; }
      return;
    }
    if (e.pointerId !== this.principal) return;
    this.x = e.clientX; this.y = e.clientY;
    if (this.modo === 'espera' && Math.hypot(this.x - this.x0, this.y - this.y0) > GESTOS.margenArrastre) { this.modo = 'gira'; this.d.girar(this.x - this.x0, this.y - this.y0); }
    else if (this.modo === 'gira') this.d.girar(dx, dy);
  }

  /** Se llama en cada fotograma: hace avanzar la carga aunque el dedo esté quieto. */
  actualizar(): void {
    const ms = performance.now() - this.t0;
    if (this.modo === 'espera' && !this.raton && this.enPiedra && this.d.puedeGolpear() && ms > GESTOS.esperaLupa) this.modo = 'apunta';
    if (this.modo === 'apunta') {
      if (!this.d.puedeGolpear()) { this.d.soltarPunteria(); this.modo = 'agotado'; return; }
      this.d.apuntar(this.x, this.y, nivelDe(ms), !this.raton);
    }
  }

  private sube(e: PointerEvent): void {
    e.preventDefault();
    if (!this.dedos.delete(e.pointerId)) return;
    this.d.despertar();
    if (this.modo === 'pellizca') { this.modo = this.dedos.size ? 'agotado' : 'nada'; return; }
    if (this.modo === 'agotado') { if (!this.dedos.size) this.modo = 'nada'; return; }
    if (e.pointerId !== this.principal) return;
    const modo = this.modo, ms = this.hora(e) - this.t0;
    this.modo = 'nada'; this.principal = -1;
    if (modo === 'gira') this.d.finGiro();
    else if (modo === 'apunta' || (modo === 'espera' && this.enPiedra && this.d.puedeGolpear())) {
      this.d.soltarPunteria();
      if (this.d.hayPiedra(this.x, this.y) && this.d.puedeGolpear()) this.d.golpear(this.x, this.y, nivelDe(ms));
    } else if (modo === 'espera') this.d.tocar();
  }
  /** Hora a la que tocó el dedo, no a la que el juego lo atiende: en un móvil lento no es lo mismo. */
  private hora(e: PointerEvent): number { const a = performance.now(); return e.timeStamp > 0 && e.timeStamp <= a && a - e.timeStamp < 5000 ? e.timeStamp : a; }
  private cancela(e: PointerEvent): void { if (this.dedos.has(e.pointerId)) this.anular(); }
  private distancia(): number { const [a, b] = [...this.dedos.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }
}
