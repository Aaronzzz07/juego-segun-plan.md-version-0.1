// Textos, botones, lupa y panel de opciones.
import type { Color } from 'three';
import type { Calidad } from './config.ts';
import type { Juego } from './juego.ts';
import type { Opciones } from './opciones.ts';

const $ = <T extends Element = HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const NOMBRE: Record<Calidad, string> = { baja: 'baja', media: 'media', alta: 'alta' };
const tactil = (): boolean => matchMedia('(pointer: coarse)').matches;

/** Cinco tramos de un aro: uno por nivel de fuerza. */
function aro(nivel: number, dentro: boolean, r: number, grosor: number, cruz: boolean): string {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = -90 + i * 72 + 5, b = a + 62, p = (g: number): string => `${(50 + r * Math.cos((g * Math.PI) / 180)).toFixed(2)} ${(50 + r * Math.sin((g * Math.PI) / 180)).toFixed(2)}`;
    const lleno = dentro && i < nivel;
    s += `<path d="M${p(a)}A${r} ${r} 0 0 1 ${p(b)}" fill="none" stroke-linecap="round" stroke-width="${lleno ? grosor : grosor * 0.55}" stroke="${lleno ? (nivel === 5 ? '#ffb45a' : '#fff') : 'rgb(255 255 255 / .28)'}"/>`;
  }
  if (cruz) s += dentro ? '<path d="M50 41v6M50 53v6M41 50h6M53 50h6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="50" cy="50" r="1.3" fill="#fff"/>' : '<path d="M43 43l14 14M57 43L43 57" stroke="#ffb0a0" stroke-width="2.6" stroke-linecap="round"/>';
  return s;
}

export class Interfaz {
  juego!: Juego;
  private pista = $('#pista'); private ficha = $('#ficha'); private otra = $<HTMLButtonElement>('#otra');
  private lup = $('#lupa'); private lupCtx = $<HTMLCanvasElement>('#lupa canvas').getContext('2d')!; private lupSvg = $<SVGElement>('#lupa svg'); private mir = $<SVGElement>('#mira');
  private piedras = 0;
  private ultLupa = ''; private ultMira = '';
  private abierto = false;

  montar(j: Juego): void {
    this.juego = j;
    this.otra.addEventListener('click', () => { j.despertar(); j.otra(); });
    $('#ajustes').addEventListener('click', () => { j.despertar(); j.sonido.boton(); this.panel(true); });
    $('#cerrar').addEventListener('click', () => this.panel(false));
    $('#velo').addEventListener('click', () => this.panel(false));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.abierto) this.panel(false); });
    $('#panel').addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key !== 'Tab') return;
      const f = [...$('#panel').querySelectorAll<HTMLElement>('button,a')], a = document.activeElement;
      if ((e as KeyboardEvent).shiftKey && a === f[0]) { e.preventDefault(); f.at(-1)!.focus(); } else if (!(e as KeyboardEvent).shiftKey && a === f.at(-1)) { e.preventDefault(); f[0]!.focus(); }
    });

    for (const [id, t] of [['auto', 'Auto'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']] as const) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.dataset.c = id;
      b.addEventListener('click', () => { j.opcion('calidad', id); });
      $('#calidad').append(b);
    }
    const lista: [keyof Opciones, string][] = [['sonido', 'Sonido'], ['sacudida', 'Sacudida de la cámara'], ['destellos', 'Destellos de luz']];
    if ('vibrate' in navigator && tactil()) lista.push(['vibracion', 'Vibración']);
    for (const [k, t] of lista) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'interruptor'; b.setAttribute('role', 'switch');
      b.innerHTML = `<span>${t}</span><i aria-hidden="true"></i>`;
      const ver = (): void => b.setAttribute('aria-checked', String(j.opciones[k]));
      b.addEventListener('click', () => { j.opcion(k, !j.opciones[k] as never); ver(); if (k === 'sonido') j.despertar(); j.sonido.boton(); });
      ver(); $('#interruptores').append(b);
    }
    const g = tactil()
      ? [['Toque corto', 'golpe flojo'], ['Mantener y soltar', 'golpe fuerte, hasta cinco niveles'], ['Arrastrar', 'girar la piedra'], ['Pellizcar', 'acercar']]
      : [['Clic corto', 'golpe flojo'], ['Mantener y soltar', 'golpe fuerte, hasta cinco niveles'], ['Botón derecho', 'arrastrar para girar'], ['Rueda', 'acercar']];
    $('#gestos').innerHTML = g.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  }

  altoBarra(): number { return $('#barra').offsetHeight || 92; }
  calidad(c: Calidad, auto: boolean): void {
    const act = auto ? 'auto' : c;
    // La primera llamada llega antes de montar los botones.
    queueMicrotask(() => {
      for (const b of document.querySelectorAll<HTMLElement>('#calidad button')) b.setAttribute('aria-pressed', String(b.dataset.c === act));
      $('#calidad-nota').textContent = auto ? `Ahora mismo: ${NOMBRE[c]}. Se ajusta sola a tu aparato.` : c === 'alta' ? 'Refracción real dentro de cada cristal. Pide un buen aparato.' : '';
    });
  }
  cerrarPanel(): void { if (this.abierto) this.panel(false); }
  private panel(si: boolean): void {
    this.abierto = si; $('#panel').hidden = !si; $('#velo').hidden = !si;
    ($('#juego') as HTMLElement).inert = si;
    if (si) $('#cerrar').focus({ preventScroll: true }); else $('#ajustes').focus({ preventScroll: true });
  }

  cerrada(): void {
    this.piedras++;
    this.ficha.classList.remove('ver'); this.otra.hidden = true;
    this.pista.textContent = this.piedras === 1 ? (tactil() ? 'Toca la piedra para golpearla. Mantén el dedo y suelta para dar más fuerte.' : 'Haz clic en la piedra para golpearla. Mantén pulsado y suelta para dar más fuerte.') : '';
  }
  golpe(n: number): void {
    if (this.piedras === 1 && n === 2) this.pista.textContent = tactil() ? 'Arrastra el dedo para girarla. Busca las vetas claras: por ahí cede antes.' : 'Arrastra con el botón derecho para girarla. Busca las vetas claras: por ahí cede antes.';
    else if (n > 3 || this.piedras > 1) this.pista.textContent = '';
  }
  abierta(titulo: string, detalle: string, luz: Color): void {
    this.pista.textContent = '';
    document.documentElement.style.setProperty('--luz', `#${luz.clone().getHexString()}`);
    $('#titulo').textContent = titulo; $('#detalle').textContent = detalle;
    this.ficha.classList.add('ver');
    setTimeout(() => { if (this.juego.fase === 'abierta') this.otra.hidden = false; }, 900);
  }
  saliendo(): void { this.ficha.classList.remove('ver'); this.otra.hidden = true; }

  /** Con el dedo: una lupa por encima enseña el punto que el dedo tapa. */
  lupa(p: { x: number; y: number; nivel: number; carga: number; dentro: boolean; lienzo: HTMLCanvasElement } | null): void {
    if (!p) { this.lup.style.visibility = 'hidden'; return; }
    const L = 148, arriba = p.y - 96 - L / 2, x = Math.min(innerWidth - L / 2 - 6, Math.max(L / 2 + 6, p.x));
    // Si no cabe arriba, se pone al lado contrario del dedo.
    const y = arriba > L / 2 + 4 ? arriba : Math.max(L / 2 + 4, p.y), xx = arriba > L / 2 + 4 ? x : p.x > innerWidth / 2 ? Math.max(L / 2 + 6, p.x - 128) : Math.min(innerWidth - L / 2 - 6, p.x + 128);
    this.lup.style.visibility = 'visible'; this.lup.style.transform = `translate(${xx - L / 2}px,${y - L / 2}px)`;
    const k = p.lienzo.width / innerWidth, ancho = 74 * k;
    this.lupCtx.fillStyle = '#0a090c'; this.lupCtx.fillRect(0, 0, 300, 300);
    this.lupCtx.drawImage(p.lienzo, p.x * k - ancho / 2, p.y * k - ancho / 2, ancho, ancho, 0, 0, 300, 300);
    const s = `${p.nivel}${p.dentro}`;
    if (s !== this.ultLupa) { this.ultLupa = s; this.lupSvg.innerHTML = aro(p.nivel, p.dentro, 47, 4.6, true); }
  }
  /** Con ratón: un aro alrededor del punto. */
  mira(p: { x: number; y: number; nivel: number; dentro: boolean } | null): void {
    if (!p) { this.mir.style.visibility = 'hidden'; return; }
    this.mir.style.visibility = 'visible'; this.mir.style.transform = `translate(${p.x - 42}px,${p.y - 42}px)`;
    const s = `${p.nivel}${p.dentro}`;
    if (s !== this.ultMira) { this.ultMira = s; this.mir.innerHTML = aro(p.nivel, p.dentro, 44, 6, !p.dentro); }
  }
}
