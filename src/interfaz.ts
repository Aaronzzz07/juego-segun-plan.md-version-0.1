// Textos, botones, lupa y panel de opciones.
import { Color } from 'three';
import { type Calidad, PARTIDA } from './config.ts';
import type { Juego } from './juego.ts';
import { cifra } from './cifras.ts';
import { tarjeta } from './dia.ts';
import { MINAS, minaDe } from './datos/minas.ts';
import { esInventada } from './datos/inventos.ts';
import { NOMBRE_RAREZA, type Mutacion } from './datos/mutaciones.ts';
import type { Opciones } from './opciones.ts';
import { type Partida, piedraEnMesa, surtidoDe } from './reglas/partida.ts';
import { elegirVentaja, mineralesEntre } from './museo-partes.ts';
import { idDe } from './reglas/codigo.ts';
import { type Intento, estadoDe } from './reglas/dia.ts';
import { fechaCorta } from './reglas/fechas.ts';
import { fichaDe } from './reglas/ficha.ts';
import { nivelMuseo } from './reglas/museo.ts';
import { nombreDe } from './reglas/nombre.ts';
import type { Pieza } from './reglas/pieza.ts';
import { crearPiedra } from './reglas/piedra.ts';
import { MEJORAS } from './reglas/mejoras.ts';
import { ONDAS } from './sonido.ts';
import { FICHAS, Tienda } from './tienda.ts';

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

const BLANCO = new Color(1, 1, 1);
const GESTOS_PIEDRA: Record<string, { texto: string; siempre?: true }> = {
  dormida: { texto: 'Ni se inmuta: parece dormida. Cuidado con cómo la despiertas.', siempre: true },
  despierta: { texto: 'Se ha despertado. Ahora sí lo nota todo.', siempre: true },
  susto: { texto: 'La has despertado de un susto: ahora aguanta menos.', siempre: true },
  cascara: { texto: 'Ha soltado una cáscara. Debajo está entera, y aguanta lo suyo: vuelve a leerla.', siempre: true },
  cambia: { texto: 'Algo ha cambiado dentro: ya no se porta igual.', siempre: true },
  mecha: { texto: '¡Se ha encendido! Ábrela o suéltala antes de que reviente.', siempre: true },
  dos: { texto: 'Laten dos corazones, uno a cada lado. Quédate con uno.' },
  corazon: { texto: 'Has pasado al otro corazón: abrir uno le hace daño al otro.' },
  rencor: { texto: 'Ese golpe fuerte no lo olvida: aguantará menos hasta el final.' },
  gracias: { texto: 'En plena veta, este golpe la ha aliviado.' },
  crece: { texto: 'Las grietas siguen creciendo solas: no te lo pienses mucho.' },
  cura: { texto: 'Si esperas, se cura sola. Pero las vetas se le mueven.' },
  calla: { texto: 'No se ve ni una grieta. Escucha, o mira las ondas: cuantas más, más abierta.' },
};

export interface Hueco { lado: number; centro: number; alto: number }
export class Interfaz {
  juego!: Juego;
  tienda!: Tienda;
  private pista = $('#pista'); private ficha = $('#ficha'); private otra = $<HTMLButtonElement>('#otra'); private guardar = $<HTMLButtonElement>('#guardar');
  /** Guardar no tiene vuelta atrás: hay que pulsarlo dos veces. */
  private seguro = 0; private pistaAntes = '';
  /** Acabada la piedra del día, el botón grande copia el resultado. */
  private copiar: (() => void) | null = null;
  private lup = $('#lupa'); private lupCtx = $<HTMLCanvasElement>('#lupa canvas').getContext('2d')!; private lupSvg = $<SVGElement>('#lupa svg'); private mir = $<SVGElement>('#mira');
  /** Piedras que ya se han tenido en la mesa: las primeras traen pistas. */
  piedras = 0; private vistas = new Set<string>();
  private saldo = -1; private cuentaDinero = 0;
  private precio = $('#precio'); private cuenta = 0; private mostrado = 0;
  private ultLupa = ''; private ultMira = '';
  private abierto = false; private finSorpresa = 0;

  montar(j: Juego): void {
    this.juego = j;
    this.tienda = new Tienda({
      botonTienda: (t, p, v) => this.botonTienda(t, p, v), comprar: (i) => j.comprar(i), mejorar: (m) => j.mejorar(m), pasar: () => j.pasar(),
      elegir: (i) => j.elegir(i), toque: () => { j.despertar(); j.sonido.elegir(); },
    });
    this.otra.addEventListener('click', () => { j.despertar(); if (this.copiar) { j.sonido.boton(); this.copiar(); } else j.accion(); });
    this.guardar.addEventListener('click', () => {
      j.despertar(); if (j.dia) { j.volver(); return; }
      if (this.guardar.dataset.va) { j.sonido.boton(); location.hash = this.guardar.dataset.va; return; }
      if (this.seguro) { this.dudar(false); j.guardar(); } else { j.sonido.boton(); this.dudar(true); }
    });
    $('#ir-museo').addEventListener('click', () => { j.despertar(); j.sonido.boton(); location.hash = 'museo'; });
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
    this.verCalidad();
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
    $('#minas').innerHTML = [...MINAS].sort((a, b) => b.peso - a.peso).map((m) => `<dt>${m.nombre}</dt><dd>${m.frase.replace(/^.*?: /, '').replace(/^./, (x) => x.toUpperCase())}</dd>`).join('');
    $('#gestos').innerHTML = g.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  }

  /** Lo que se tiene: la cifra corre hasta la nueva. */
  dinero(n: number, directo = false): void {
    const e = $('#dinero'), de = this.saldo; this.saldo = n;
    cancelAnimationFrame(this.cuentaDinero);
    $('#bolsa').classList.remove('gana', 'gasta');
    if (de < 0 || de === n || directo || matchMedia('(prefers-reduced-motion: reduce)').matches) { e.textContent = cifra(n); return; }
    void $('#bolsa').offsetWidth; $('#bolsa').classList.add(n > de ? 'gana' : 'gasta');
    const t0 = performance.now(), dura = n > de ? 850 : 380;
    const paso = (): void => { const u = Math.min(1, Math.max(0, (performance.now() - t0) / dura)); e.textContent = cifra(Math.round(de + (n - de) * (1 - Math.pow(1 - u, 3)))); if (u < 1) this.cuentaDinero = requestAnimationFrame(paso); };
    paso();
  }
  /** Arriba: la tanda, lo que costó la piedra o cuántas quedan, y el dinero. Con la piedra del día, de qué día es. */
  cabecera(p: Partida | Intento | null): void {
    $('#cabecera').classList.toggle('suelta', !p || 'dia' in p);
    if (p && 'dia' in p) { $('#tanda').textContent = 'Piedra del día'; $('#lugar-nota').textContent = fechaCorta(p.dia); return; }
    if (!p) { $('#tanda').textContent = 'De muestra'; $('#lugar-nota').textContent = 'No cuenta en tu partida'; return; }
    const x = piedraEnMesa(p), n = PARTIDA.piedrasPorTanda - p.compradas.length;
    $('#tanda').textContent = `Tanda ${p.tanda}`;
    $('#lugar-nota').innerHTML = x ? `${minaDe(x.mina).de ? `${minaDe(x.mina).nombre} · te costó` : 'Te costó'} ${cifra(p.mesa!.precio)}` : `${n === 1 ? 'Queda' : 'Quedan'} ${n}<span class="ancho"> ${n === 1 ? 'piedra' : 'piedras'}</span>`;
  }
  /** Telón con unas palabras mientras algo tarda en prepararse; sin ellas, se levanta. */
  telon(texto?: string): void {
    const c = $('#carga'); if (texto) c.innerHTML = `<p>${texto}</p>`;
    c.classList.toggle('fuera', !texto);
  }
  guardado(bien: boolean): void { $('#guardado').textContent = bien ? 'Se guarda sola en este aparato: puedes cerrar y seguir luego.' : 'Este navegador no deja guardar: si cierras el juego, la partida se pierde.'; }
  botonTienda(texto: string, precio: number | null, vale: boolean): void { this.mostrado = 0; this.boton(texto, precio, true); this.otra.disabled = !vale; }

  altoBarra(): number { return $('#barra').offsetHeight || 92; }
  private grafica = { c: 'media' as Calidad, auto: true, sinTarjeta: false };
  calidad(c: Calidad, auto: boolean, sinTarjeta: boolean): void { this.grafica = { c, auto, sinTarjeta }; this.verCalidad(); }
  /** La primera calidad llega antes que los botones: `montar` lo repite cuando ya están. */
  private verCalidad(): void {
    const { c, auto, sinTarjeta } = this.grafica, act = auto ? 'auto' : c;
    for (const b of document.querySelectorAll<HTMLElement>('#calidad button')) b.setAttribute('aria-pressed', String(b.dataset.c === act));
    $('#calidad-nota').textContent = auto ? `Ahora mismo: ${NOMBRE[c]}. Se ajusta sola a tu aparato.` : c === 'alta' ? 'Refracción real dentro de cada cristal. Pide un buen aparato.' : '';
    // Se ve al abrir Opciones, que es donde se busca cuando va lento.
    $('#sin-tarjeta').hidden = !sinTarjeta;
  }
  cerrarPanel(): void { if (this.abierto) this.panel(false); }
  private panel(si: boolean): void {
    this.abierto = si; $('#panel').hidden = !si; $('#velo').hidden = !si;
    ($('#juego') as HTMLElement).inert = si;
    if (si) $('#cerrar').focus({ preventScroll: true }); else $('#ajustes').focus({ preventScroll: true });
  }

  cerrada(): void {
    this.ficha.classList.remove('ver'); this.sinPrecio(); this.mostrado = 0; $('#cuenta').hidden = true;
    if (this.juego.dia) { this.irse(); this.pista.textContent = 'Hoy todo el mundo tiene esta misma piedra. Un solo intento y sin mejoras: si se rompe, cero.'; return; }
    this.piedras++;
    this.pista.textContent = this.piedras === 1
      ? (tactil() ? 'Toca la piedra para golpearla. Mantén el dedo y suelta para dar más fuerte.' : 'Haz clic en la piedra para golpearla. Mantén pulsado y suelta para dar más fuerte.')
      : this.piedras === 2 ? (tactil() ? 'Arrastra para girarla y busca las líneas claras: por ahí se abre más y sufre menos.' : 'Arrastra con el botón derecho para girarla y busca las líneas claras: por ahí se abre más y sufre menos.') : '';
  }
  /** Tras cada golpe: el precio nuevo y, las primeras veces, qué significa lo que se ve. */
  golpe(n: number, valor: number, luz: number, queja: number, rebota = false, trasluz = '', gesto = ''): void {
    const dia = !!this.juego.dia; this.boton(dia ? 'Plantarse con' : 'Vender por', valor);
    const una = (id: string, t: string): string => { if (this.vistas.has(id)) return ''; this.vistas.add(id); return t; };
    this.pista.textContent = !$('#sorpresa').hidden ? '' : this.queHace(gesto) || (n === 1 && trasluz ? `Al trasluz se adivina lo de dentro: ${trasluz}.` : '') || (rebota && una('rebota', 'Ha rebotado: los golpes flojos casi no le hacen nada.')) || (n === 1 && (dia ? una('plantarse', 'Plántate y esa será tu marca, o sigue: cada golpe la sube.') : una('vender', 'Véndela, guárdala en tu museo o sigue golpeando: cada golpe sube el precio. Si se rompe, lo pierdes todo.')))
      || (queja > 0.45 && una('queja', 'Polvo, temblor y crujidos: está sufriendo. Si te pasas, se rompe.'))
      || (luz > 0.42 && una('luz', 'La luz de las grietas crece: está cerca de abrirse.')) || '';
  }
  /** Lo que ha hecho la piedra, sin decir cómo se llama. Lo que pasa una vez en cada una se dice siempre; lo demás, solo la primera. */
  private queHace(g: string): string {
    const t = GESTOS_PIEDRA[g]; if (!t || (!t.siempre && this.vistas.has(g))) return '';
    this.vistas.add(g); return t.texto;
  }
  /** Lo mismo, pero sin que haya habido un golpe. */
  contar(g: string): void { const t = $('#sorpresa').hidden ? this.queHace(g) : ''; if (t && !this.seguro) this.pista.textContent = t; }
  /** El precio cambia solo, sin golpes: sin alardes. */
  precioVivo(valor: number): void { if (this.otra.hidden || valor === this.mostrado) return; cancelAnimationFrame(this.cuenta); this.mostrado = valor; this.precio.textContent = cifra(valor); this.precio.style.minWidth = ''; this.otra.setAttribute('aria-label', `${$('#otra-texto').textContent} ${cifra(valor)}`); }
  /** Lo que queda de mecha, de 1 a 0. Sin nada, se quita. */
  mecha(queda: number | null): void {
    const m = $('#mecha'); m.hidden = queda === null; if (queda === null) return;
    m.classList.toggle('poca', queda < 0.35); m.style.setProperty('--queda', String(queda)); $('#mecha i').style.transform = `scaleX(${queda})`;
  }
  /** Una onda por cada quinto que lleva abierta, desde ese punto de la pantalla. */
  ondas(x: number, y: number, luz: number, talla: number, color: Color): void {
    const o = $('#ondas'), n = ONDAS(luz); if (o.childElementCount > 14) o.replaceChildren();
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'), d = talla * (0.75 + 0.3 * i); e.style.cssText = `left:${x}px;top:${y}px;--d:${d}px;--t:${i * 170}ms;--quieta:${(0.35 + 0.15 * i).toFixed(2)}`; e.style.setProperty('--suya', `#${color.clone().lerp(BLANCO, 0.35).getHexString()}`);
      e.addEventListener('animationend', () => e.remove()); o.append(e);
    }
  }
  /** ¿Están abiertas las opciones? Entonces el reloj de las piedras se para. */
  get tapado(): boolean { return this.abierto; }
  /** El primer toque avisa de lo que se pierde; el segundo, dentro de unos segundos, guarda. */
  private dudar(si: boolean): void {
    clearTimeout(this.seguro); if (si === !!this.seguro) return;
    this.seguro = si ? window.setTimeout(() => this.dudar(false), 5000) : 0; this.guardar.classList.toggle('seguro', si); this.guardar.innerHTML = si ? '<span>Sí,</span> <span>guardar</span>' : 'Guardar';
    if (si) { this.pistaAntes = this.pista.textContent!; this.pista.textContent = `No cobrarás ${cifra(this.mostrado)}. Será tuya para siempre, en tu museo.`; $('#sorpresa').hidden = true; } else this.pista.textContent = this.pistaAntes;
  }
  sinPrecio(): void { this.mecha(null); $('#ondas').replaceChildren(); this.copiar = null; this.dudar(false); this.guardar.hidden = true; this.otra.hidden = true; cancelAnimationFrame(this.cuenta); }
  private boton(texto: string, valor: number | null, directo = false): void {
    this.copiar = null; this.dudar(false); $('#otra-texto').textContent = texto; this.otra.disabled = false;
    this.guardar.hidden = texto !== 'Vender por' || this.juego.muestra; this.guardar.dataset.va = ''; this.guardar.textContent = 'Guardar'; if (this.juego.dia) this.irse();
    this.otra.hidden = false; this.precio.hidden = valor === null;
    cancelAnimationFrame(this.cuenta);
    if (valor === null) { this.otra.removeAttribute('aria-label'); return; }
    this.otra.setAttribute('aria-label', `${texto} ${cifra(valor)}`);
    if (directo) { this.otra.classList.remove('sube', 'salta'); this.precio.style.minWidth = ''; this.precio.textContent = cifra(valor); return; }
    // La cifra corre hasta su nuevo valor; el hueco ya es el definitivo para que el botón no baile.
    const de = this.mostrado, salto = valor / Math.max(1, de), dura = de && salto > 1.4 ? 1000 : 380, t0 = performance.now(), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.mostrado = valor;
    this.precio.style.minWidth = `${cifra(valor).length}ch`;
    this.otra.classList.remove('sube', 'salta'); void this.otra.offsetWidth; if (de) this.otra.classList.add(salto > 1.4 ? 'salta' : 'sube');
    const paso = (): void => {
      const u = quieto ? 1 : Math.min(1, Math.max(0, (performance.now() - t0) / dura)), k = 1 - Math.pow(1 - u, 3);
      this.precio.textContent = cifra(Math.round(de + (valor - de) * k));
      if (u < 1) this.cuenta = requestAnimationFrame(paso);
    };
    paso();
  }
  private rotulo(clase: string, titulo: string, detalle: string, nota: string, luz: Color): void {
    this.pista.textContent = '';
    document.documentElement.style.setProperty('--luz', `#${luz.clone().getHexString()}`);
    $('#titulo').textContent = titulo; $('#detalle').textContent = detalle; $('#nota').textContent = nota;
    this.ficha.className = `ver ${clase}`; $('#rareza').textContent = ''; $('#rasgos').textContent = ''; $('#sorpresa').hidden = true;
  }
  abierta(titulo: string, detalle: string, caracter: string, luz: Color, rareza = ''): void { this.rotulo('entera', titulo, detalle, caracter, luz); $('#rareza').textContent = rareza; $('#sorpresa').hidden = true; }
  /** Algo raro acaba de aparecer: qué es y cuánto. */
  sorpresa(l: readonly Mutacion[], color: Color, nivel: number): void {
    const s = $('#sorpresa'), resto = l.slice(1).map((m) => m.titulo.toLowerCase());
    s.className = `n${nivel}`; s.style.setProperty('--suya', `#${color.clone().getHexString()}`); this.pista.textContent = '';
    $('#sorpresa small').textContent = NOMBRE_RAREZA[nivel]! + (esInventada(l[0]!.id) ? ', inventada' : ''); $('#sorpresa b').textContent = l[0]!.titulo; $('#sorpresa span').textContent = resto.length ? `y también ${resto.join(' y ')}` : '';
    s.hidden = true; void s.offsetWidth; s.hidden = false;
    clearTimeout(this.finSorpresa);
  }
  /** El rótulo se va cuando lo dice la escena, no un reloj aparte: en un móvil lento duraría de menos. */
  callar(): void {
    const s = $('#sorpresa'); if (s.hidden || s.classList.contains('fuera')) return;
    s.classList.add('fuera'); clearTimeout(this.finSorpresa); this.finSorpresa = window.setTimeout(() => { s.hidden = true; }, 380);
  }
  /** Lo raro que ya se ha visto en la piedra de la mesa. */
  rasgos(l: readonly Mutacion[]): void { $('#rasgos').textContent = l.map((m) => m.titulo).join('\u00a0· '); }
  /** Pantalla completa: se quitan los botones mientras dura. */
  escena(si: boolean): void { $('#juego').classList.toggle('escena', si); if (si) this.sinPrecio(); }
  rota(motivo: string, nota: string, luz: Color): void { this.rotulo('rota', 'Se rompió', motivo, nota, luz); }
  /** La piedra ya ha terminado: venderla entera o, sin precio, pedir otra. */
  salida(valor: number | null, texto = 'Otra piedra'): void { if (valor === null) this.boton(texto, null); else this.boton('Vender por', valor); }
  vendida(valor: number, coste: number, caracter: string, luz: Color): void {
    const g = valor - coste;
    this.sinPrecio(); this.rotulo(g < 0 ? 'vendida pierde' : 'vendida', `Vendida por ${cifra(valor)}`, g > 0 ? `Ganas ${cifra(g)}` : g < 0 ? `Pierdes ${cifra(-g)}` : 'Ni ganas ni pierdes', caracter, luz);
  }
  /** Si con esta pieza el museo sube de nivel, se dice, y qué trae. */
  private subida(de: number, a: number): string { const l = mineralesEntre(de, a); return a > de ? ` Tu museo sube al nivel ${a}.${l ? ` Nuevo en la próxima partida: ${l}.` : ''}` : ''; }
  /** Ya es del museo. `bien`: este navegador ha podido guardarla. */
  guardada(x: Pieza, bien: boolean, ultima: boolean, luz: Color, sube: { de: number; a: number }): void {
    const f = fichaDe(x); this.sinPrecio(); this.rotulo('guardada', 'Ya es tuya', `${f.titulo}${x.abierta && f.detalle ? `, ${f.detalle}` : ''}`, bien ? `Está en tu museo para siempre. Has renunciado a ${cifra(x.valor)}.${this.subida(sube.de, sube.a)}` : 'Pero este navegador no deja guardar: se perderá al cerrar el juego. Haz una copia desde el museo.', luz);
    this.boton(ultima ? 'Seguir' : 'Otra piedra', null); this.guardar.hidden = false; this.guardar.dataset.va = `pieza-${idDe(x)}`; this.guardar.textContent = 'Verla';
  }
  /** Con la piedra del día, el botón de la izquierda deja volver a la tienda en cualquier momento. */
  private irse(): void { this.guardar.hidden = false; this.guardar.textContent = 'Volver'; }
  plantada(luz: Color): void { this.sinPrecio(); this.rotulo('guardada', 'Te has plantado', '', '', luz); }
  /** Se acabó el intento: la tarjeta con el resultado, para mandarla. */
  finDelDia(i: Intento): void {
    const { guarda } = this.juego.coleccion, rota = estadoDe(i).rota, t = tarjeta(i, rota ? '' : guarda ? 'Ya está en tu museo.' : 'Este navegador no deja guardar: al cerrar se perderá.'), l = $('#cuenta');
    this.pista.textContent = ''; l.replaceChildren(t.caja); l.className = 'fin-dia'; l.hidden = false; this.boton('Copiar resultado', null); this.copiar = t.copiar;
  }
  /** El hueco que dejan el nombre y el resultado del día, para poner ahí la piedra: cuánto tapan por la derecha y, en vertical, dónde cae el centro y cuánto mide (todo en partes de la pantalla). */
  hueco(): Hueco | null {
    const l = $('#cuenta'); if (l.hidden || l.className !== 'fin-dia') return null;
    const c = l.getBoundingClientRect(); if (c.left > innerWidth * 0.4) return { lado: (innerWidth - c.left) / innerWidth, centro: 0, alto: 1 };
    const f = $('#ficha').getBoundingClientRect().bottom; return { lado: 0, centro: (f + c.top) / 2 / innerHeight, alto: (c.top - f) / innerHeight };
  }
  /** Lo que el museo ha puesto en esta partida, para decirlo al empezar. */
  ayudaDelMuseo(p: Partida): string {
    if (p.rebaja) return `Tu museo te rebaja ${p.rebaja.huecos.length === 1 ? 'una piedra' : `${p.rebaja.huecos.length} piedras`} de esta tanda.`;
    const { ventaja } = this.juego.coleccion.museo, m = MEJORAS.find((k) => p.mejoras[k] > 0);
    if (m) return `Gracias a tu museo, ${FICHAS[m].nombre.toLowerCase()} al nivel ${p.mejoras[m]}.`;
    return ventaja === 'dinero' && p.dinero > PARTIDA.dinero ? `Gracias a tu museo empiezas con ${cifra(p.dinero)}.` : '';
  }
  /** Tras la ruina: si el museo ya ayuda, primero se elige con qué. */
  otraPartida(): void {
    const { coleccion: c } = this.juego, nivel = nivelMuseo(c.museo), l = $('#cuenta');
    if (nivel < 1 || l.classList.contains('eligiendo')) { this.juego.renacer(); return; }
    this.juego.sonido.boton(); $('#titulo').textContent = '¿Con qué empiezas?'; $('#detalle').textContent = `Tu museo es de nivel ${nivel}.`;
    const q = document.createElement('div'); q.append(elegirVentaja(nivel, c.museo.ventaja, (v) => { this.juego.sonido.elegir(); c.cambiar((x) => ({ ...x, ventaja: v })); }, false));
    l.replaceChildren(q); l.className = 'eligiendo'; this.boton('Empezar', null); l.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true });
  }
  saliendo(): void { $('#rasgos').textContent = ''; $('#sorpresa').hidden = true; this.escena(false); this.ficha.classList.remove('ver'); this.sinPrecio(); $('#cuenta').hidden = true; }
  /** Fin de la partida: qué ha dado de sí y un botón para empezar otra. */
  ruina(p: Partida, luz: Color): void {
    const c = p.cuenta, filas: [string, string][] = [['Llegaste a la', `tanda ${p.tanda}`], ['Piedras abiertas', cifra(c.abiertas)], ['Vendidas a medias', cifra(c.vendidas)], ['Rotas', cifra(c.rotas)], ...(c.guardadas ? [['Guardadas en el museo', cifra(c.guardadas)] as [string, string]] : []), ['Máximo dinero', cifra(c.tope)]];
    this.rotulo('ruina', 'Ruina', p.dinero ? `Con ${cifra(p.dinero)} no llega ni para la más barata.` : 'No queda ni para la más barata.', '', luz);
    if (c.mejor) filas.push(['Tu mejor venta', cifra(c.mejor)]);
    const l = $('#cuenta'); l.innerHTML = ''; l.className = '';
    for (const [a, b] of filas) { const f = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; f.append(dt, dd); l.append(f); }
    if (c.mejorPiedra !== null) { const n = nombreDe(crearPiedra(c.mejorPiedra, {}, 1, surtidoDe(p.desbloqueados))), q = document.createElement('p'); q.textContent = `${n.titulo}${n.detalle ? `, ${n.detalle}` : ''}`; l.append(q); }
    l.hidden = false; this.boton('Empezar otra partida', null);
  }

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
