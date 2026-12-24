// La piedra del día fuera de la mesa: el botón de la tienda, la tarjeta con el resultado y la cuenta atrás.
import { cifra } from './cifras.ts';
import { hoja } from './hoja.ts';
import type { Juego } from './juego.ts';
import { copiarTexto } from './llevarse.ts';
import { boton, crear } from './museo-partes.ts';
import { faltaPara } from './reloj.ts';
import { idDe } from './reglas/codigo.ts';
import { type Intento, acabado, estadoDe, marcaDe, piezaDelDia, resultadoDe, siguienteA, textoDe } from './reglas/dia.ts';
import { buscarPieza } from './reglas/museo.ts';

function espera(dia: string): string { const falta = faltaPara(siguienteA(dia)); return falta ? `La siguiente, en ${falta}.` : 'Ya hay una piedra nueva en la tienda.'; }

/** El resultado tal como se manda, cuánto falta para la siguiente y qué ha pasado al copiarlo. */
export function tarjeta(i: Intento, antes = ''): { caja: HTMLElement; copiar: () => void } {
  const caja = crear('div', 'del-dia'), r = resultadoDe(i), texto = crear('div', 'resultado'), nota = crear('p', 'nota'), dicho = crear('p', 'dicho'), cuenta = crear('span', '', espera(i.dia));
  texto.append(crear('p', '', r.titulo), crear('p', 'cuadros', r.cuadros), crear('p', 'final', r.final)); cuenta.dataset.espera = i.dia; dicho.setAttribute('role', 'status');
  // El aviso de copiado ocupa el sitio de la cuenta atrás: así nada se mueve.
  const pie = crear('div', 'pie'); let quitar = 0; if (antes) nota.append(crear('span', '', antes), ' '); nota.append(cuenta); pie.append(nota, dicho); caja.append(texto, pie);
  return { caja, copiar: () => { void copiarTexto(textoDe(i), texto).then((si) => {
    dicho.textContent = si ? 'Copiado. Pégalo en el chat.' : 'No se ha podido copiar solo: está seleccionado, cópialo tú.';
    clearTimeout(quitar); if (si) quitar = window.setTimeout(() => { dicho.textContent = ''; }, 4000);
  }); } };
}

export class PantallaDia {
  private j: Juego; private rehacer: () => void; private b = document.querySelector<HTMLButtonElement>('#ir-dia')!; private viendo: Intento | null = null;
  /** `rehacer`: volver a mirar qué toca, porque ha cambiado el día o se ha jugado en otra pestaña. */
  constructor(j: Juego, rehacer: () => void) {
    this.j = j; this.rehacer = rehacer;
    this.b.addEventListener('click', () => { j.despertar(); j.sonido.boton(); location.hash = 'dia'; });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.viendo) hoja.cerrar(); });
    j.diario.alCambiar(() => this.latir()); document.addEventListener('visibilitychange', () => this.latir()); setInterval(() => this.latir(), 10000);
    this.latir();
  }
  /** Pone al día el botón y las cuentas atrás. */
  private latir(): void {
    if (document.hidden) return;
    for (const e of document.querySelectorAll<HTMLElement>('[data-espera]')) { const t = espera(e.dataset.espera!); if (e.textContent !== t) e.textContent = t; }
    const i = this.j.diario.toca(), fin = acabado(i), falta = fin && faltaPara(siguienteA(i.dia)), rota = fin && estadoDe(i).rota;
    const t = fin ? `${rota ? 'Rota' : cifra(marcaDe(i))} · otra en ${falta}` : i.golpes.length ? 'A medias' : 'Por jugar';
    this.b.classList.toggle('falta', !fin); const s = this.b.querySelector('span')!; if (s.textContent !== t) { s.textContent = t; this.b.setAttribute('aria-label', `Piedra del día. ${fin ? `${rota ? 'Se rompió' : `Tu marca: ${cifra(marcaDe(i))}`}. La siguiente, en ${falta}` : t}`); }
    const d = this.j.dia; if (!d || acabado(d)) return;
    // En la mesa hay una sin empezar y ya es otro día, o se ha seguido en otra pestaña.
    if (i.dia !== d.dia || i.golpes.length !== d.golpes.length || fin) this.rehacer();
  }
  /** El resultado del día, desde la tienda. */
  abrir(): void {
    const i = this.j.diario.toca(); if (!acabado(i)) return; this.viendo = i;
    const t = tarjeta(i), fila = crear('div', 'fila'), x = piezaDelDia(i), id = x && idDe(x), toque = (g: () => void) => (): void => { this.j.despertar(); this.j.sonido.boton(); g(); };
    fila.append(boton('Copiar resultado', 'principal', toque(t.copiar))); if (id && buscarPieza(this.j.coleccion.museo, id)) fila.append(boton('Verla', '', toque(() => { location.hash = `pieza-${id}`; })));
    t.caja.querySelector('.resultado')!.after(fila);
    hoja.abrir('Piedra del día', [t.caja], () => { this.viendo = null; if (location.hash === '#dia') location.replace('#jugar'); });
  }
  cerrar(): void { if (this.viendo) { this.viendo = null; hoja.cerrar(false); } }
}
