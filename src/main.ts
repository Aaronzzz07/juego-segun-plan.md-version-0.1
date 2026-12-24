import './estilo.css';
import { abrirGaleria } from './galeria.ts';
import { Interfaz } from './interfaz.ts';
import { Juego } from './juego.ts';

const $ = (s: string): HTMLElement => document.querySelector<HTMLElement>(s)!;
const carga = $('#carga'), galeria = $('#galeria');
let juego: Juego | null = null, ui: Interfaz | null = null, hayGaleria = false, altura = 0;

function fallo(e: unknown): void {
  console.error(e);
  carga.classList.remove('fuera');
  carga.innerHTML = '<p>Este navegador no puede dibujar en 3D. Prueba con Safari, Chrome, Edge o Firefox actualizados.</p>';
}

/** Tres direcciones: el juego, #galeria y #piedra-N (una piedra concreta). Se pasa de una a otra sin recargar. */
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
    const fija = /^piedra-(\d{1,10})$/.exec(ruta), semilla = fija ? Number(fija[1]) >>> 0 : undefined;
    if (!juego) {
      ui = new Interfaz();
      juego = new Juego($('#lienzo') as HTMLCanvasElement, ui, crypto.getRandomValues(new Uint32Array(1))[0]!);
      ui.montar(juego);
      juego.empezar(semilla); juego.medir(); juego.arrancar();
      (globalThis as unknown as { geoda: Juego }).geoda = juego;
    } else { juego.medir(); if (semilla !== undefined) juego.empezar(semilla); }
  }
  carga.classList.add('fuera');
}

let espera = 0;
addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(() => { if (juego && !juego.manual) juego.medir(); }, 60); });
addEventListener('hashchange', () => { try { ir(); } catch (e) { fallo(e); } });
// Deja que se pinte el texto de carga antes de empezar a trabajar.
requestAnimationFrame(() => setTimeout(() => { try { ir(); } catch (e) { fallo(e); } }, 30));
