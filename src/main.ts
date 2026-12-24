import './estilo.css';
import './museo.css';
import { abrirGaleria, deMuestra } from './galeria.ts';
import { Interfaz } from './interfaz.ts';
import { Juego } from './juego.ts';
import { PantallaMuseo, esDelMuseo } from './museo.ts';
import { crearPiedra } from './reglas/piedra.ts';

const $ = (s: string): HTMLElement => document.querySelector<HTMLElement>(s)!;
const carga = $('#carga'), galeria = $('#galeria');
let museo: PantallaMuseo | null = null, juego: Juego | null = null, ui: Interfaz | null = null, hayGaleria = false, altura = 0, turno = 0, creando: Promise<Juego> | null = null;

function fallo(e: unknown): void {
  console.error(e);
  carga.classList.remove('fuera');
  carga.innerHTML = '<p>Este navegador no puede dibujar en 3D. Prueba con Safari, Chrome, Edge o Firefox actualizados.</p>';
}

/** El juego, #galeria y una piedra concreta: #piedra-N, #rara-… o #mina-…. Se pasa de una a otra sin recargar. */
async function ir(): Promise<void> {
  const mio = ++turno, ruta = location.hash.slice(1), enGaleria = ruta === 'galeria', enMuseo = esDelMuseo(ruta);
  if (juego) juego.manual = enGaleria;
  if (enGaleria || enMuseo) ui?.cerrarPanel();
  else if (!galeria.hidden) altura = scrollY;
  document.body.classList.toggle('jugando', !enGaleria);
  $('#lienzo').hidden = $('#juego').hidden = enGaleria; galeria.hidden = !enGaleria; if (enMuseo) $('#juego').hidden = true;
  if (!enMuseo) museo?.salir();
  if (enGaleria) {
    if (hayGaleria) scrollTo(0, altura); else { hayGaleria = true; abrirGaleria(galeria, 1).catch(fallo); }
  } else {
    const fija = /^piedra-(\d{1,10})$/.exec(ruta), suelta = fija ? crearPiedra(Number(fija[1]) >>> 0) : deMuestra(ruta) ?? undefined;
    if (!juego) {
      const j = await (creando ??= crear());
      if (enMuseo) { arranca(j); if (mio === turno) await museo!.mostrar(ruta); if (mio === turno) carga.classList.add('fuera'); return; }
      await j.preparar(suelta);
      if (mio !== turno) return;
      j.empezar(suelta); j.medir();
      await j.calentar();
      arranca(j);
      // Si mientras tanto se ha ido a otro sitio, de ese se encarga la otra llamada.
      if (mio !== turno) { j.manual = location.hash === '#galeria'; return; }
    } else if (enMuseo) { juego.medir(); await museo!.mostrar(ruta); if (mio !== turno) return;
    } else if (juego.lugar === 'museo') {
      // El estante o la piedra pueden no haberse dibujado aún si se ha entrado directamente al museo.
      ui!.telon(suelta ? 'Limpiando la piedra…' : 'Volviendo a la tienda…'); juego.medir(); await juego.salirDelMuseo(suelta, () => mio === turno); if (mio !== turno) return;
    } else {
      juego.medir();
      if (suelta) { ui!.telon('Limpiando la piedra…'); await juego.preparar(suelta); if (mio !== turno) return; juego.empezar(suelta); } else if (juego.muestra) juego.continuar();
    }
  }
  carga.classList.add('fuera');
}
function arranca(j: Juego): void { if (juego) return; juego = j; museo = new PantallaMuseo(j); j.arrancar(); (globalThis as unknown as { geoda: Juego }).geoda = j; }
async function crear(): Promise<Juego> {
  ui = new Interfaz();
  const j = await Juego.crear($('#lienzo') as HTMLCanvasElement, ui);
  ui.montar(j);
  return j;
}

let espera = 0;
addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(() => { if (juego && !juego.manual) juego.medir(); }, 60); });
addEventListener('hashchange', () => { ir().catch(fallo); });
if (esDelMuseo(location.hash.slice(1))) carga.innerHTML = '<p>Abriendo el museo…</p>';
// Deja que se pinte el texto de carga antes de empezar a trabajar.
requestAnimationFrame(() => setTimeout(() => { ir().catch(fallo); }, 30));
