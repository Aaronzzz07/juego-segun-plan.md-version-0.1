import './estilo.css';
import { abrirGaleria, deMuestra } from './galeria.ts';
import { Interfaz } from './interfaz.ts';
import { Juego } from './juego.ts';
import { crearPiedra } from './reglas/piedra.ts';

const $ = (s: string): HTMLElement => document.querySelector<HTMLElement>(s)!;
const carga = $('#carga'), galeria = $('#galeria');
let juego: Juego | null = null, ui: Interfaz | null = null, hayGaleria = false, altura = 0, turno = 0, creando: Promise<Juego> | null = null;

function fallo(e: unknown): void {
  console.error(e);
  carga.classList.remove('fuera');
  carga.innerHTML = '<p>Este navegador no puede dibujar en 3D. Prueba con Safari, Chrome, Edge o Firefox actualizados.</p>';
}

/** El juego, #galeria y una piedra concreta: #piedra-N, #rara-… o #mina-…. Se pasa de una a otra sin recargar. */
async function ir(): Promise<void> {
  const mio = ++turno, ruta = location.hash.slice(1), enGaleria = ruta === 'galeria';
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
      const j = await (creando ??= crear());
      await j.preparar(suelta);
      if (mio !== turno) return;
      j.empezar(suelta); j.medir();
      await j.calentar();
      if (!juego) { juego = j; j.arrancar(); (globalThis as unknown as { geoda: Juego }).geoda = j; }
      // Si mientras tanto se ha ido a otro sitio, de ese se encarga la otra llamada.
      if (mio !== turno) { j.manual = location.hash === '#galeria'; return; }
    } else {
      juego.medir();
      if (suelta) { ui!.telon('Limpiando la piedra…'); await juego.preparar(suelta); if (mio !== turno) return; juego.empezar(suelta); } else if (juego.muestra) juego.continuar();
    }
  }
  carga.classList.add('fuera');
}
async function crear(): Promise<Juego> {
  ui = new Interfaz();
  const j = await Juego.crear($('#lienzo') as HTMLCanvasElement, ui);
  ui.montar(j);
  return j;
}

let espera = 0;
addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(() => { if (juego && !juego.manual) juego.medir(); }, 60); });
addEventListener('hashchange', () => { ir().catch(fallo); });
// Deja que se pinte el texto de carga antes de empezar a trabajar.
requestAnimationFrame(() => setTimeout(() => { ir().catch(fallo); }, 30));
