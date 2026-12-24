// Láminas de piedras: 100 al azar, para encontrar las feas o repetidas, y una de cada mutación, mina y carácter.
import * as THREE from 'three';
import { MINAS } from './datos/minas.ts';
import { capaDe, esInventada, inventar, mutacion, recetaDe } from './datos/inventos.ts';
import { CAPAS, LISTAS, NOMBRE_RAREZA } from './datos/mutaciones.ts';
import { TEMPERAMENTOS } from './datos/rasgos.ts';
import { Escena, tallarDeFondo } from './dibujo/escena.ts';
import { aplicarPostura, posturasAbiertas } from './dibujo/postura.ts';
import { VistaPiedra } from './dibujo/vista.ts';
import { Espectaculo } from './espectaculo.ts';
import { calidadInicial } from './opciones.ts';
import { Azar } from './reglas/azar.ts';
import { rarezaDe, todasDe } from './reglas/capas.ts';
import { nombreDe } from './reglas/nombre.ts';
import { type Fijos, type Piedra, crearPiedra } from './reglas/piedra.ts';
import { Sonido } from './sonido.ts';

const shows = new WeakMap<Escena, Espectaculo>();
/** Instante en el que se hacen los retratos: el latido está encendido. */
const RETRATO = 3.21;
/** Dibuja una piedra quieta, abierta o cerrada y ya limpia de barro. */
export async function retratar(e: Escena, semilla: number, abierta: boolean, lado: number, fijos: Fijos = {}): Promise<VistaPiedra> {
  const p = crearPiedra(semilla, fijos), v = new VistaPiedra(e.contexto, p);
  await tallarDeFondo(e, v);
  v.asomarTodo();
  const show = shows.get(e) ?? new Espectaculo(e, new Sonido()), m = todasDe(p)[0]; shows.set(e, show);
  show.terminar(); e.ambiente.vaciar(); e.ambiente.ponerMina(p.mina, true);
  if (m && rarezaDe(m) >= 2) e.ambiente.entrar(m.efecto, rarezaDe(m), v.colores.capa[m.capa], 0.55, true);
  e.escena.add(v.raiz);
  e.medir(lado, lado, 1);
  const r = v.forma.escala, a = new Azar(semilla, 'retrato');
  e.luzPiedra.color.copy(v.colores.luz); e.luzPiedra2.color.copy(v.colores.luz2);
  let sitio = v.centro;
  if (abierta) {
    v.verInterior(true); v.encendido = 1.1;
    const ps = posturasAbiertas(v, e); ps.forEach((x) => aplicarPostura(v, x, 1));
    const [h, s] = ps as [typeof ps[0], typeof ps[0]]; sitio = h.c1;
    e.mira.copy(h.c1).add(new THREE.Vector3(0.2 * r * h.lado, 0, 0)); e.distancia = e.distanciaPara(r * 1.05, 0.86); e.elevacion = 0.32;
    e.luzPiedra.position.copy(h.c1).addScaledVector(h.mitad.boca.clone().applyQuaternion(h.q1), r * 0.8); e.luzPiedra.intensity = 4.6;
    e.luzPiedra2.position.copy(s.c1).addScaledVector(s.mitad.boca.clone().applyQuaternion(s.q1), r * 0.8); e.luzPiedra2.intensity = 1.6;
    e.mesa.u.uSombra.value.set(h.c1.x, h.c1.z, r * 0.8, 0.85); e.mesa.u.uSombra2.value.set(s.c1.x, s.c1.z, r * 0.8, 0.85);
  } else {
    // Tres golpes de muestra: se ve la roca, algo de barro y la luz que escapa.
    for (let i = 0; i < 3; i++) v.grietas.golpe(v.aLocal(new THREE.Vector3(a.entre(-0.5, 0.5), v.centro.y + a.entre(-0.35, 0.45), 1)), 3 + (i % 3), i, 0.2 + i * 0.22, i, v.expresion.grietas);
    v.uRoca.uProgreso.value = 0.64; v.uRoca.uFuga.value = 0.6 * v.expresion.luz;
    e.mira.set(0, v.centro.y * 0.95, 0); e.distancia = e.distanciaPara(e.auras.tiene(v.anomalia.efecto) ? 1.32 : 1.08, 0.82); e.elevacion = 0.27;
    e.luzPiedra.position.copy(v.centro); e.luzPiedra.intensity = v.uRoca.uFuga.value * 4.2; e.luzPiedra2.intensity = 0;
    e.mesa.u.uSombra.value.set(0, 0, r, 0.85); e.mesa.u.uSombra2.value.w = 0;
  }
  e.colocarCamara(); show.retrato(v, abierta, sitio);
  if (!abierta && show.alzada > 0.02) { v.posarCerrada(show.alzada); e.mira.y += show.alzada * 0.6; e.mesa.u.uSombra.value.w = 0.45; e.colocarCamara(); } else if (!abierta && show.alzada < 0) v.posarCerrada(show.alzada);
  e.mesa.u.uSombra.value.w *= show.sombra; e.mesa.u.uSombra2.value.w *= show.sombra; if (e.gemela.puesta && !abierta) e.mesa.u.uSombra2.value.set(e.gemela.aparte.x, e.gemela.aparte.z, r, 0.85);
  e.sitio.copy(sitio); if (!abierta) e.sitio.copy(v.centro);
  e.ambiente.actualizar(0, RETRATO, true); e.rayos.actualizar(0, e.camara); e.pintar(v, RETRATO);
  e.polvo.vaciar(); e.brillos.vaciar();
  return v;
}

/** Una casilla de la lámina: qué piedra es, cómo se enseña y a dónde lleva. */
interface Ficha { titulo: string; nota: string; semilla: number; fijos: Fijos; abierta: boolean; va: string }

const DE_CAPA = { recubrimiento: 'Recubrimiento', interior: 'Interior', anomalia: 'Anomalía' };
const NADA = { mina: 'cantera', recubrimiento: 'normal', interior: 'normal', anomalia: 'normal' };
/** Las 75 mutaciones, las 20 minas y los 16 caracteres, una de cada. */
function catalogo(): { titulo: string; fichas: Ficha[] }[] {
  const capas = CAPAS.map((c, k) => ({ titulo: DE_CAPA[c], fichas: LISTAS[c].slice(1).map((m, i): Ficha & { orden: number } => ({ titulo: m.titulo, nota: NOMBRE_RAREZA[rarezaDe(m)]!, semilla: SEMILLAS[k]![i]!, fijos: { ...NADA, [c]: m.id }, abierta: c === 'interior', va: `rara-${m.id}`, orden: rarezaDe(m) })).sort((x, y) => x.orden - y.orden) }));
  return [...capas, { titulo: 'Las 20 minas', fichas: MINAS.map((m, i): Ficha => ({ titulo: m.nombre, nota: m.frase.replace(/^.*?: /, '').replace(/^./, (x) => x.toUpperCase()), semilla: SEMILLAS[3]![i]!, fijos: { ...(m.premia.anomalia || m.premia.interior || m.raras ? {} : NADA), mina: m.id }, abierta: false, va: `mina-${m.id}` })) },
    { titulo: 'Los 16 caracteres', fichas: TEMPERAMENTOS.map((t, i): Ficha => ({ titulo: t.nombre, nota: t.frase.replace(/^./, (x) => x.toUpperCase()), semilla: SEMILLAS[4]![i]!, fijos: { ...NADA, mina: 'cantera', temperamento: t.id }, abierta: false, va: `caracter-${t.id}` })) }];
}
/** Una mutación inventada, sola en una piedra de la cantera. */
function inventada(id: string, semilla: number): Ficha { const c = capaDe(id), m = mutacion(c, id); return { titulo: m.titulo, nota: NOMBRE_RAREZA[rarezaDe(m)]!, semilla, fijos: { ...NADA, [c]: id }, abierta: c === 'interior', va: `rara-${id}-${semilla}` }; }
/** Una tanda de inventadas al azar, tantas de cada capa. */
function inventos(serie: number): { titulo: string; fichas: Ficha[] }[] {
  const a = new Azar(serie, 'inventos'); return CAPAS.map((c) => ({ titulo: DE_CAPA[c], fichas: Array.from({ length: 16 }, (_, i) => inventada(inventar(c, i % 4 === 3 ? 'rara' : 'poco-rara', a), a.entero(100000))) }));
}
/** Elegidas a ojo para que cada una luzca lo suyo. */
const SEMILLAS = [
  [7, 31, 9, 14, 22, 16, 28, 5, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 5, 8, 9, 12],
  [40, 41, 42, 43, 44, 45, 46, 47, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 41, 42, 43, 44],
  [60, 77, 62, 63, 46, 65, 66, 26, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 77, 75, 76],
  [5, 3, 6, 2, 4, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
  [101, 102, 103, 104, 105, 106, 149, 108, 109, 143, 111, 112, 113, 114, 115, 116],
];

/** Una piedra de la lámina para jugarla: aguanta más y lo enseña pronto, que para eso es de muestra. */
export function deMuestra(ruta: string): Piedra | null {
  const [, id = '', n] = /^rara-([ria]~[\d.]+)-(\d{1,10})$/.exec(ruta) ?? [], f = esInventada(id) ? (recetaDe(capaDe(id), id) ? inventada(id, Number(n)) : undefined) : catalogo().flatMap((x) => x.fichas).find((x) => x.va === ruta); if (!f) return null;
  const p = crearPiedra(f.semilla, f.fijos);
  return { ...p, fisura: null, aguante: p.aguante * 2, asoma: { recubrimiento: 20, interior: 32, anomalia: 26 } };
}

export async function abrirGaleria(raiz: HTMLElement, serie: number): Promise<void> {
  raiz.innerHTML = `<div class="cabeza"><h1></h1><div class="tramos" role="group" aria-label="Qué ver"><button type="button" id="g-azar">Al azar</button><button type="button" id="g-raras">Una de cada</button><button type="button" id="g-inventos">Inventadas</button></div><button class="accion" type="button" id="g-modo"></button><button class="accion" type="button" id="g-otras"></button><a class="accion" href="#jugar">Volver al juego</a><p id="g-nota"></p></div><div id="laminas"></div>`;
  const q = <T extends HTMLElement>(s: string): T => raiz.querySelector<T>(s)!, caja = q('#laminas'), nota = q('#g-nota'), modo = q('#g-modo');
  const lienzo = document.createElement('canvas');
  const e = await Escena.crear(lienzo, 'baja');
  const c = calidadInicial(e.renderer.getContext()); e.ponerCalidad(c === 'alta' ? 'media' : c);
  let turno = 0, vuelta = false, cual: 'azar' | 'raras' | 'inventos' = 'azar';
  const lado = Math.min(400, Math.round(190 * Math.min(2, devicePixelRatio || 1)));
  const pintar = async (): Promise<void> => {
    const mio = ++turno, az = new Azar(serie, 'galeria'), sueltas = cual === 'azar';
    const grupos = cual === 'raras' ? catalogo() : cual === 'inventos' ? inventos(serie) : [{ titulo: '', fichas: Array.from({ length: 100 }, (): Ficha => { const s = az.entero32(), n = nombreDe(crearPiedra(s)); return { titulo: n.titulo, nota: n.detalle, semilla: s, fijos: {}, abierta: true, va: `piedra-${s}` }; }) }];
    q('h1').textContent = { azar: '100 piedras al azar', raras: 'Mutaciones, minas y caracteres', inventos: 'Mutaciones inventadas' }[cual];
    for (const x of ['azar', 'raras', 'inventos']) q(`#g-${x}`).setAttribute('aria-pressed', String(x === cual));
    modo.textContent = !sueltas ? (vuelta ? 'Como al principio' : 'Verlas al revés') : vuelta ? 'Ver abiertas' : 'Ver cerradas'; q('#g-otras').hidden = cual === 'raras'; q('#g-otras').textContent = sueltas ? 'Otras 100' : 'Otras 48';
    caja.innerHTML = grupos.map((g) => `${g.titulo ? `<h2>${g.titulo}</h2>` : ''}<div class="rejilla">${g.fichas.map((f) => `<a href="#${f.va}"><canvas width="${lado}" height="${lado}"></canvas><span><b>${f.titulo}</b>${f.nota}</span></a>`).join('')}</div>`).join('');
    const huecos = caja.querySelectorAll('canvas'), fichas = grupos.flatMap((g) => g.fichas);
    for (let i = 0; i < fichas.length; i++) {
      if (mio !== turno) return;
      // Si se ha vuelto al juego, espera sin gastar.
      while (raiz.hidden) await new Promise((r) => setTimeout(r, 300));
      nota.textContent = `Dibujando ${i + 1} de ${fichas.length}…`;
      const f = fichas[i]!, v = await retratar(e, f.semilla, f.abierta !== vuelta, lado, f.fijos);
      huecos[i]!.getContext('2d')!.drawImage(lienzo, 0, 0, lado, lado);
      v.liberar();
      await new Promise((r) => setTimeout(r, 0));
    }
    nota.textContent = !sueltas ? 'Toca una para verla aparecer. Las de muestra aguantan más y no cuentan en tu partida.' : 'Toca una para jugarla.';
    raiz.dataset.lista = String(mio);
  };
  for (const x of ['azar', 'raras', 'inventos'] as const) q(`#g-${x}`).addEventListener('click', () => { if (cual === x) return; cual = x; vuelta = false; void pintar(); });
  modo.addEventListener('click', () => { vuelta = !vuelta; void pintar(); });
  q('#g-otras').addEventListener('click', () => { serie++; void pintar(); });
  await pintar();
}
