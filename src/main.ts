import './estilo.css';
import { abrirGaleria, deMuestra } from './galeria.ts';
import { Interfaz } from './interfaz.ts';
import { Juego } from './juego.ts';
import { crearPiedra } from './reglas/piedra.ts';

const $ = (s: string): HTMLElement => document.querySelector<HTMLElement>(s)!;
const carga = $('#carga'), galeria = $('#galeria');
let juego: Juego | null = null, ui: Interfaz | null = null, hayGaleria = false, altura = 0;

function fallo(e: unknown): void {
  console.error(e);
  carga.classList.remove('fuera');
  carga.innerHTML = '<p>Este navegador no puede dibujar en 3D. Prueba con Safari, Chrome, Edge o Firefox actualizados.</p>';
}

/** El juego, #galeria y una piedra concreta: #piedra-N, #rara-… o #mina-…. Se pasa de una a otra sin recargar. */
function ir(): void {
  const ruta = location.hash.slice(1), enGaleria = ruta === 'galeria';
  if (juego) juego.manual = enGaleria;
  if (enGaleria) ui?.cerrarPanel();
  else if (!galeria.hidden) altura = scrollY;
  document.body.classList.toggle('jugando', !enGaleria);
  $('#lienzo').hidden = $('#juego').hidden = enGaleria; galeria.hidden = !enGaleria;
  if (enGaleria) {
    if (hayGaleria) scrollTo(0, altura); else { hayGaleria = true; abrirGaleria(galeria, 1).catch(fallo); }
  } else {
    const fija = /^piedra-(\d{1,10})$/.exec(ruta), suelta = fija ? crearPiedra(Number(fija[1]) >>> 0) : deMuestra(ruta) ?? undefined;
    if (!juego) {
      ui = new Interfaz();
      juego = new Juego($('#lienzo') as HTMLCanvasElement, ui);
      ui.montar(juego);
      juego.empezar(suelta); juego.medir(); juego.arrancar();
      (globalThis as unknown as { geoda: Juego }).geoda = juego;
    } else { juego.medir(); if (suelta) juego.empezar(suelta); else if (juego.muestra) juego.continuar(); }
  }
  carga.classList.add('fuera');
}

let espera = 0;
addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(() => { if (juego && !juego.manual) juego.medir(); }, 60); });
addEventListener('hashchange', () => { try { ir(); } catch (e) { fallo(e); } });
// Deja que se pinte el texto de carga antes de empezar a trabajar.
requestAnimationFrame(() => setTimeout(() => { try { ir(); } catch (e) { fallo(e); } }, 30));
