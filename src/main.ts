import './estilo.css';
import { Interfaz } from './interfaz.ts';
import { Juego } from './juego.ts';

const carga = document.querySelector<HTMLElement>('#carga')!;
const ruta = location.hash.slice(1);

function fallo(e: unknown): void {
  console.error(e);
  carga.classList.remove('fuera');
  carga.innerHTML = '<p>Este navegador no puede dibujar en 3D. Prueba con Safari, Chrome, Edge o Firefox actualizados.</p>';
}

// Cambiar de sección (juego, galería o una piedra concreta) recarga la página: así nada queda a medias.
addEventListener('hashchange', () => { if (/^(galeria|jugar|piedra-\d+)$/.test(location.hash.slice(1))) location.reload(); });

async function iniciar(): Promise<void> {
  // Deja que se pinte el texto de carga antes de empezar a trabajar.
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
  if (ruta === 'galeria') {
    const g = document.querySelector<HTMLElement>('#galeria')!;
    document.querySelector('#lienzo')!.remove(); document.querySelector('#juego')!.remove(); document.querySelector('#panel')!.remove();
    g.hidden = false; carga.classList.add('fuera');
    const { abrirGaleria } = await import('./galeria.ts');
    await abrirGaleria(g, 1);
    return;
  }
  document.body.classList.add('jugando');
  const ui = new Interfaz(), semilla = crypto.getRandomValues(new Uint32Array(1))[0]!;
  const j = new Juego(document.querySelector('#lienzo')!, ui, semilla);
  ui.montar(j);
  const fija = /^piedra-(\d+)$/.exec(ruta);
  j.empezar(fija ? Number(fija[1]) : undefined);
  let espera = 0;
  addEventListener('resize', () => { clearTimeout(espera); espera = window.setTimeout(() => j.medir(), 60); });
  j.medir();
  j.arrancar();
  carga.classList.add('fuera');
  setTimeout(() => carga.remove(), 700);
  (globalThis as unknown as { geoda: Juego }).geoda = j;
}
iniciar().catch(fallo);
