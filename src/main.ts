import './estilo.css';
import './museo.css';
import { PantallaDia } from './dia.ts';
import { abrirGaleria, deMuestra } from './galeria.ts';
import { Interfaz } from './interfaz.ts';
import { Juego } from './juego.ts';
import { PantallaMuseo, esDelMuseo } from './museo.ts';
import { acabado, piedraDelDia } from './reglas/dia.ts';
import { crearPiedra } from './reglas/piedra.ts';

const $ = (s: string): HTMLElement => document.querySelector<HTMLElement>(s)!;
const carga = $('#carga'), galeria = $('#galeria');
let museo: PantallaMuseo | null = null, delDia: PantallaDia | null = null, juego: Juego | null = null, ui: Interfaz | null = null, hayGaleria = false, altura = 0, turno = 0, creando: Promise<Juego> | null = null;

function fallo(e: unknown): void {
  console.error(e);
  carga.classList.remove('fuera');
  carga.innerHTML = '<p>Este navegador no puede dibujar en 3D. Prueba con Safari, Chrome, Edge o Firefox actualizados.</p>';
}

/** El juego, #galeria, la piedra del día (#dia) y una piedra concreta: #piedra-N, #rara-…, #mina-… o #caracter-…. Se pasa de una a otra sin recargar. */
async function ir(): Promise<void> {
  const mio = ++turno, ruta = location.hash.slice(1), enGaleria = ruta === 'galeria', enMuseo = esDelMuseo(ruta);
  if (juego) juego.manual = enGaleria;
  if (enGaleria || enMuseo) ui?.cerrarPanel();
  else if (!galeria.hidden) altura = scrollY;
  document.body.classList.toggle('jugando', !enGaleria);
  $('#lienzo').hidden = $('#juego').hidden = enGaleria; galeria.hidden = !enGaleria; if (enMuseo) $('#juego').hidden = true;
  if (!enMuseo) museo?.salir(); delDia?.cerrar();
  if (enGaleria) {
    if (hayGaleria) scrollTo(0, altura); else { hayGaleria = true; abrirGaleria(galeria, 1).catch(fallo); }
  } else {
    const nuevo = !juego, j = juego ?? await (creando ??= crear()), intento = ruta === 'dia' ? j.diario.toca() : null, hecha = !!intento && acabado(intento), dia = hecha ? null : intento;
    const fija = /^piedra-(\d{1,10})$/.exec(ruta), suelta = dia ? piedraDelDia(dia.dia) : fija ? crearPiedra(Number(fija[1]) >>> 0) : deMuestra(ruta) ?? undefined;
    if (nuevo) {
      if (enMuseo) { arranca(j); if (mio === turno) await museo!.mostrar(ruta); if (mio === turno) carga.classList.add('fuera'); return; }
      await j.preparar(suelta);
      if (mio !== turno) return;
      j.empezar(suelta, dia); j.medir();
      await j.calentar();
      arranca(j);
      // Si mientras tanto se ha ido a otro sitio, de ese se encarga la otra llamada.
      if (mio !== turno) { j.manual = location.hash === '#galeria'; return; }
    } else if (enMuseo) { j.medir(); await museo!.mostrar(ruta); if (mio !== turno) return;
    } else if (j.lugar === 'museo') {
      // El estante o la piedra pueden no haberse dibujado aún si se ha entrado directamente al museo.
      ui!.telon(suelta ? 'Limpiando la piedra…' : 'Volviendo a la tienda…'); j.medir(); await j.salirDelMuseo(suelta, dia, () => mio === turno); if (mio !== turno) return;
    } else {
      j.medir();
      if (suelta) { ui!.telon('Limpiando la piedra…'); await j.preparar(suelta); if (mio !== turno) return; j.empezar(suelta, dia); } else if (j.muestra) j.continuar();
    }
    if (hecha) delDia!.abrir();
  }
  carga.classList.add('fuera');
}
function arranca(j: Juego): void { if (juego) return; juego = j; museo = new PantallaMuseo(j); delDia = new PantallaDia(j, () => { ir().catch(fallo); }); j.arrancar(); (globalThis as unknown as { geoda: Juego }).geoda = j; }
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
