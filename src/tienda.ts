// La tienda sobre el estante: etiquetas de precio, mejoras y qué se está a punto de comprar.
import { PARTIDA } from './config.ts';
import { minaDe } from './datos/minas.ts';
import { cifra } from './cifras.ts';
import type { Hueco } from './dibujo/estante.ts';
import { MEJORAS, type Mejora, efecto } from './reglas/mejoras.ts';
import { pintaDe } from './reglas/ficha.ts';
import { type Partida, costeMejora, estanteAhora, masBarata, pegaMejora, precioDe, quedan } from './reglas/partida.ts';
import type { Piedra } from './reglas/piedra.ts';

const $ = <T extends Element = HTMLElement>(s: string): T => document.querySelector<T>(s)!;
export type Eleccion = { que: 'piedra'; hueco: number } | { que: 'mejora'; cual: Mejora } | { que: 'tanda' };

const TRAZO = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
export const FICHAS: Record<Mejora, { nombre: string; icono: string; frase: (de: number, a: number) => string }> = {
  martillo: { nombre: 'Martillo', icono: `<svg ${TRAZO}><path d="M13.5 9.5 5 18a2 2 0 0 0 2.8 2.8l8.5-8.5"/><path d="M11.5 7.5 15 4l6 6-3.5 3.5z"/></svg>`, frase: (de, a) => (de ? `Cada golpe abre un ${a} % más. Ahora, un ${de} %.` : `Cada golpe abre un ${a} % más.`) },
  pulso: { nombre: 'Pulso', icono: `<svg ${TRAZO}><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4"/></svg>`, frase: (de, a) => (de ? `Fallar la veta duele un ${a} % menos. Ahora, un ${de} %.` : `Fallar la veta duele un ${a} % menos.`) },
  oido: { nombre: 'Oído', icono: `<svg ${TRAZO}><path d="M7 9.5a5.5 5.5 0 1 1 9.2 4.1c-1.5 1.4-2 2.2-2 3.9a3 3 0 0 1-5.6 1.4"/><path d="M10 10a2.5 2.5 0 1 1 3.6 2.3"/></svg>`, frase: (de, a) => (de ? `Los avisos llegan un ${a} % más claros. Ahora, un ${de} %.` : `Los avisos de peligro llegan un ${a} % más claros.`) },
};
/** El color de la mina, aclarado para que se lea sobre el estante. */
const clara = (h: string): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.6 + 102).toString(16).padStart(2, '0')).join('')}`;
const procede = (p: Piedra): string => `, ${minaDe(p.mina).de || 'de la cantera del pueblo'}`;

export interface Mostrador {
  /** Texto, precio (o nada) y si se puede pulsar. */
  botonTienda(texto: string, precio: number | null, vale: boolean): void;
  comprar(hueco: number): void; mejorar(m: Mejora): void; pasar(): void;
  elegir(hueco: number): void; toque(): void;
}

export class Tienda {
  abierta = false;
  private m: Mostrador;
  private caja = $('#tienda'); private zona = $('#zona-estante'); private rejilla = $('#huecos'); private info = $('#t-info'); private pasar = $<HTMLButtonElement>('#pasar');
  private huecos: HTMLButtonElement[] = []; private cartas = new Map<Mejora, HTMLButtonElement>();
  private p!: Partida; private eleccion: Eleccion = { que: 'piedra', hueco: -1 };
  private aviso = '';

  constructor(m: Mostrador) {
    this.m = m;
    for (let i = 0; i < PARTIDA.piedrasPorTanda; i++) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hueco'; b.innerHTML = '<span><s></s><b></b></span><em></em>';
      b.addEventListener('click', () => this.elegir({ que: 'piedra', hueco: i }));
      this.huecos.push(b); this.rejilla.append(b);
    }
    for (const k of MEJORAS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'mejora';
      b.innerHTML = `${FICHAS[k].icono}<b>${FICHAS[k].nombre}</b><small></small><span class="coste"><i class="moneda" aria-hidden="true"></i><span></span></span>`;
      b.addEventListener('click', () => this.elegir({ que: 'mejora', cual: k }));
      this.cartas.set(k, b); $('#mejoras').append(b);
    }
    this.pasar.addEventListener('click', () => this.elegir({ que: 'tanda' }));
  }

  /** Elige sola la primera piedra que se puede pagar, para poder seguir con un solo toque. */
  abrir(p: Partida, aviso = ''): void {
    this.p = p; this.abierta = true; this.aviso = aviso; this.caja.hidden = false; this.pasar.hidden = false;
    this.eleccion = this.loPrimero(p); this.pintar(p);
  }
  private loPrimero(p: Partida): Eleccion {
    const hueco = quedan(p).find((i) => precioDe(p, i) <= p.dinero);
    return hueco === undefined ? { que: 'tanda' } : { que: 'piedra', hueco };
  }
  /** Tras comprar una mejora: si el nivel siguiente no se puede pagar, vuelve a proponer una piedra. */
  mejorada(p: Partida, m: Mejora): void {
    if (pegaMejora(p, m)) { this.eleccion = this.loPrimero(p); this.aviso = `${FICHAS[m].nombre} al nivel ${p.mejoras[m]}. Elige la siguiente piedra.`; }
    this.pintar(p);
  }
  cerrar(): void { this.abierta = false; this.caja.hidden = true; this.pasar.hidden = true; }

  private elegir(e: Eleccion): void {
    if (!this.abierta) return;
    const x = this.eleccion, misma = JSON.stringify(x) === JSON.stringify(e);
    this.aviso = ''; this.eleccion = e;
    if (!misma) this.m.toque();
    this.pintar(this.p);
  }
  /** El botón grande hace lo que esté elegido. */
  confirmar(): void {
    const e = this.eleccion;
    if (!this.abierta) return;
    if (e.que === 'piedra') this.m.comprar(e.hueco); else if (e.que === 'mejora') this.m.mejorar(e.cual); else this.m.pasar();
  }

  pintar(p: Partida): void {
    this.p = p;
    const e = this.eleccion, estante = estanteAhora(p), libres = quedan(p);
    this.huecos.forEach((b, i) => {
      const x = estante[i]!, precio = precioDe(p, i), rebajada = precio < x.precio, esta = e.que === 'piedra' && e.hueco === i, caro = precio > p.dinero;
      b.classList.toggle('vacio', !libres.includes(i)); b.disabled = !libres.includes(i);
      b.classList.toggle('caro', caro); b.classList.toggle('rebajada', rebajada); b.setAttribute('aria-pressed', String(esta));
      b.querySelector('b')!.textContent = cifra(precio); b.querySelector('s')!.textContent = rebajada ? cifra(x.precio) : '';
      const mina = minaDe(x.mina); b.lastElementChild!.textContent = mina.de ? mina.nombre : ''; b.dataset.mina = mina.id; b.style.setProperty('--mina', clara(mina.ambiente.contra));
      b.setAttribute('aria-label', `${pintaDe(x)}${mina.de ? `, ${mina.de}` : ''}, ${precio} monedas${rebajada ? `, rebajada: antes ${x.precio}` : ''}${caro ? ', no te llega' : ''}`);
    });
    for (const [k, b] of this.cartas) {
      const n = p.mejoras[k], coste = costeMejora(p, k);
      b.querySelector('small')!.textContent = n ? `nivel ${n}` : 'sin mejorar';
      b.querySelector('.coste span')!.textContent = cifra(coste);
      b.classList.toggle('caro', pegaMejora(p, k) !== null); b.setAttribute('aria-pressed', String(e.que === 'mejora' && e.cual === k));
    }
    $('#pasar .corto').textContent = `Tanda ${p.tanda + 1} →`;
    this.pasar.setAttribute('aria-pressed', String(e.que === 'tanda'));
    this.m.elegir(e.que === 'piedra' ? e.hueco : -1);
    if (e.que === 'piedra') {
      const x = estante[e.hueco]!, precio = precioDe(p, e.hueco), falta = precio - p.dinero;
      this.info.textContent = this.aviso || (falta > 0 ? `${pintaDe(x)}${procede(x)}. Te faltan ${cifra(falta)}.` : minaDe(x.mina).de ? `${pintaDe(x)}. ${minaDe(x.mina).frase}` : `${pintaDe(x)}${procede(x)}.`);
      this.m.botonTienda('Comprar por', precio, falta <= 0);
    } else if (e.que === 'mejora') {
      const n = p.mejoras[e.cual], coste = costeMejora(p, e.cual), pega = pegaMejora(p, e.cual), f = FICHAS[e.cual];
      const pct = (k: number): number => { const v = efecto(e.cual, k); return k > 5 ? Math.round(v * 10) / 10 : Math.round(v); };
      const texto = f.frase(pct(n), pct(n + 1)).replace(/(\d)\.(\d)/g, '$1,$2').replace(/ %/g, '\u00a0%');
      this.info.textContent = pega === 'dinero' ? `${texto} Te faltan ${cifra(coste - p.dinero)}.` : pega === 'piedra' ? `${texto} Pero te quedarías sin dinero para otra piedra.` : texto;
      this.m.botonTienda(n ? 'Mejorar por' : 'Comprar por', coste, !pega);
    } else {
      const llega = p.dinero >= masBarata(p).luego, aqui = libres.some((i) => precioDe(p, i) <= p.dinero);
      this.info.textContent = !llega ? 'Todavía no te llega para ninguna piedra de la tanda siguiente.' : aqui ? 'Todo cuesta la mitad más y aguanta algo menos. Las piedras que queden aquí las pierdes.' : 'Aquí ya no te llega para ninguna, pero en la tanda siguiente hay una más barata.';
      this.m.botonTienda(`Pasar a la tanda ${p.tanda + 1}`, null, llega);
    }
  }

  /** Reparte los 12 huecos en el sitio que haya y devuelve dónde caen, para que el estante encaje debajo. */
  medir(): Hueco {
    // Con el resumen de la ruina delante, la tienda está escondida pero su estante sigue detrás.
    this.caja.hidden = false; const r = this.zona.getBoundingClientRect(); this.caja.hidden = !this.abierta;
    let mejor = { columnas: 3, filas: 4, ancho: 0, alto: 0 };
    for (const [columnas, filas] of [[3, 4], [4, 3], [6, 2]] as const) {
      let w = Math.min(r.width / columnas, 250), h = Math.min(r.height / filas, w * 1.12); w = Math.min(w, h * 1.16);
      if (w * h > (mejor.ancho * mejor.alto) / PARTIDA.piedrasPorTanda) mejor = { columnas, filas, ancho: w * columnas, alto: h * filas };
    }
    const s = this.rejilla.style; s.width = `${mejor.ancho}px`; s.height = `${mejor.alto}px`; s.gridTemplateColumns = `repeat(${mejor.columnas}, 1fr)`; s.gridTemplateRows = `repeat(${mejor.filas}, 1fr)`;
    return { x: r.left + (r.width - mejor.ancho) / 2, y: r.top + (r.height - mejor.alto) / 2, ...mejor };
  }
}
