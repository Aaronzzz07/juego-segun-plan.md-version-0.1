// Las pantallas del museo: la lista de piezas con su sala central y la vitrina, donde se mira una en 3D.
import { cifra } from './cifras.ts';
import { minaDe } from './datos/minas.ts';
import { MUSEO } from './config.ts';
import { FONDOS, LUCES, PEDESTALES } from './datos/vitrinas.ts';
import { COLOR_RAREZA, hacerFoto, nombreFoto } from './foto.ts';
import type { Juego } from './juego.ts';
import { compartir, copiarImagen, copiarTexto, descargar, puedeCompartir, puedeCopiarImagen } from './llevarse.ts';
import { Miniaturas, aFichero } from './miniaturas.ts';
import { boton, catalogo, copia, crear, sePuedeDescargar, ventaja } from './museo-partes.ts';
import { codigoDe, idDe, leerCodigo } from './reglas/codigo.ts';
import { type Ficha, fichaDe } from './reglas/ficha.ts';
import { type Museo, buscarPieza, decorar, estrellaDe } from './reglas/museo.ts';
import type { Pieza, Vitrina as Montaje } from './reglas/pieza.ts';

const $ = <T extends HTMLElement = HTMLElement>(s: string): T => document.querySelector<T>(s)!;
/** Si se llega con un enlace, sin haber tocado nada, no se marca ningún botón. */
const haTocado = (): boolean => (navigator as { userActivity?: { hasBeenActive: boolean } }).userActivity?.hasBeenActive ?? true;
const tactil = (): boolean => matchMedia('(pointer: coarse)').matches;
type Pestana = 'piezas' | 'catalogo' | 'ventaja' | 'copia';
const PESTANAS: [Pestana, string][] = [['piezas', 'Piezas'], ['catalogo', 'Catálogo'], ['ventaja', 'Ventaja'], ['copia', 'Copia']];
/** Rutas que lleva el museo: #museo, #pieza-… y el código de la pieza de un amigo. */
export const esDelMuseo = (ruta: string): boolean => ruta === 'museo' || /^pieza-[0-9a-z]+$/.test(ruta) || /^geoda-[0-9a-z]+$/i.test(ruta);

export class PantallaMuseo {
  private j: Juego; private minis: Miniaturas;
  private lista = $('#museo'); private vit = $('#vitrina'); private ficha = $('#v-ficha'); private hoja = $('#m-hoja'); private velo = $('#m-velo');
  private pestana: Pestana = 'piezas'; private turno = 0; private altura = 0;
  private x: Pieza | null = null; private visita = false; private vistas: IntersectionObserver;
  private pintadas: { museo: Museo; pestana: Pestana } | null = null; private cambiada = false; private decorando = false;
  private volverA: HTMLElement | null = null;

  constructor(j: Juego) {
    this.j = j; this.minis = new Miniaturas(j);
    for (const [id, t] of PESTANAS) { const b = boton(t, '', () => { j.sonido.boton(); this.ir(id); }); b.dataset.p = id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'm-cuerpo'); $('#m-pestanas').append(b); }
    const caja = $('#museo'), barra = $('#m-pestanas'); caja.addEventListener('scroll', () => { barra.classList.toggle('pegada', caja.scrollTop > 4 && barra.getBoundingClientRect().top <= parseFloat(getComputedStyle(barra).top) + 1); }, { passive: true });
    $('#m-pestanas').addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const i = PESTANAS.findIndex(([p]) => p === this.pestana), q = PESTANAS[(i + d + PESTANAS.length) % PESTANAS.length]![0]; this.ir(q); $(`#m-pestanas [data-p=${q}]`).focus(); });
    this.vistas = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { this.vistas.unobserve(e.target); const x = this.deTarjeta.get(e.target); if (x) this.retratoEn(x, 'ficha', e.target.querySelector('img')!); } }, { root: this.lista, rootMargin: '300px 0px' });
    $('#m-estrella').addEventListener('click', () => { const e = estrellaDe(j.coleccion.museo); if (e) this.abrir(e); });
    $('#v-volver').addEventListener('click', () => { j.sonido.boton(); this.cerrarPieza(); });
    $('#v-estrella').addEventListener('click', () => this.ponerEstrella());
    $('#v-antes').addEventListener('click', () => this.pasar(-1)); $('#v-despues').addEventListener('click', () => this.pasar(1));
    this.velo.addEventListener('click', () => this.cerrarHoja());
    this.hoja.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return; const f = [...this.hoja.querySelectorAll<HTMLElement>('button:not([hidden]):not(:disabled),textarea')], a = document.activeElement;
      if (e.shiftKey && a === f[0]) { e.preventDefault(); f.at(-1)?.focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0]?.focus(); }
    });
    addEventListener('keydown', (e) => {
      if (this.lista.hidden && this.vit.hidden) return;
      if (e.key === 'Escape') { if (!this.hoja.hidden) this.cerrarHoja(); else if (this.decorando) this.dejarDeDecorar(); else if (!this.vit.hidden) this.cerrarPieza(); }
      else if (!this.vit.hidden && this.hoja.hidden && !this.decorando && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) this.pasar(e.key === 'ArrowLeft' ? -1 : 1);
    });
    new ResizeObserver(() => this.medir()).observe(this.ficha); addEventListener('resize', () => this.medir());
    // Si otra pestaña guarda una pieza, aparece aquí.
    j.coleccion.alCambiar(() => { if (!this.lista.hidden && this.pintadas?.museo.piezas !== j.coleccion.museo.piezas) this.pintarLista(); });
  }
  private deTarjeta = new WeakMap<Element, Pieza>();

  // ───────────── entrar y salir ─────────────
  /** Enseña lo que pida la ruta. */
  async mostrar(ruta: string): Promise<void> {
    const mio = ++this.turno; this.cerrarHoja(false); this.j.irAlMuseo();
    if (ruta === 'museo') { this.verLista(); return; }
    const m = this.j.coleccion.museo; let x: Pieza | undefined, visita = false;
    if (ruta.startsWith('pieza-')) x = buscarPieza(m, ruta.slice(6));
    else { const c = leerCodigo(ruta); if (typeof c === 'object') { const mia = buscarPieza(m, idDe(c)); x = mia ?? c; visita = !mia; } }
    if (!x) { location.replace('#museo'); return; }
    await this.verPieza(x, visita, () => mio === this.turno);
  }
  salir(): void { this.turno++; this.minis.parar(); this.minis.olvidarCola(); this.cerrarHoja(false); if (!this.lista.hidden) this.altura = this.lista.scrollTop; this.lista.hidden = this.vit.hidden = true; this.x = null; this.decorando = false; }

  // ───────────── lista ─────────────
  private verLista(): void {
    const venia = this.x; this.x = null; this.decorando = false; this.vit.hidden = true; this.lista.hidden = false; this.j.vitrina.quitar();
    this.pintarLista(); this.lista.scrollTop = this.altura; this.minis.seguir();
    if (venia) this.lista.querySelector<HTMLElement>(`[data-id="${idDe(venia)}"]`)?.focus({ preventScroll: true }); else if (haTocado()) $('#m-volver').focus({ preventScroll: true });
  }
  private ir(p: Pestana): void { if (p === this.pestana) return; this.pestana = p; this.pintarLista(); }
  private retratoEn(x: Pieza, f: 'ficha' | 'estrella', img: HTMLImageElement): void { void this.minis.pedir(x, f, (url) => { if (img.src !== url) { img.src = url; img.classList.add('lista'); } }); }

  private pintarLista(): void {
    const m = this.j.coleccion.museo, n = m.piezas.length, e = estrellaDe(m), caja = $('#m-cuerpo'), sala = $('#m-estrella');
    this.pintadas = { museo: m, pestana: this.pestana }; this.minis.olvidarCola(); this.vistas.disconnect();
    $('#m-cuantas').textContent = n ? `${cifra(n)} ${n === 1 ? 'pieza' : 'piezas'}` : '';
    for (const b of document.querySelectorAll<HTMLElement>('#m-pestanas button')) { const si = b.dataset.p === this.pestana; b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1; }
    this.lista.classList.toggle('vacio', !e); sala.hidden = !e;
    if (e) {
      const f = fichaDe(e), img = sala.querySelector('img')!, id = idDe(e); sala.style.setProperty('--suya', COLOR_RAREZA[f.nivel]!);
      if (sala.dataset.cual !== id) { sala.dataset.cual = id; img.removeAttribute('src'); img.classList.remove('lista'); }
      const [q, t, d] = sala.querySelector('.cartela')!.children as unknown as [HTMLElement, HTMLElement, HTMLElement]; q.textContent = m.estrella ? 'Pieza estrella' : 'Tu mejor pieza'; t.textContent = f.titulo; d.textContent = f.detalle; sala.setAttribute('aria-label', `${f.titulo}, ${f.detalle}. Verla en su vitrina`);
      this.retratoEn(e, 'estrella', img);
    }
    if (this.pestana === 'catalogo') catalogo(caja, this.j.coleccion);
    else if (this.pestana === 'ventaja') ventaja(caja, this.j.coleccion);
    else if (this.pestana === 'copia') copia(caja, this.j.coleccion, (t) => { const c = leerCodigo(t); if (typeof c === 'object') location.hash = codigoDe(c); }, () => this.pintarLista());
    else this.pintarPiezas(caja, m, e);
  }
  private pintarPiezas(caja: HTMLElement, m: Museo, estrella: Pieza | null): void {
    const amigo = boton('Ver la pieza de un amigo', 'suave', () => this.pedirCodigo()); caja.replaceChildren();
    if (!m.piezas.length) {
      const v = crear('div', 'sin-piezas'); v.append(crear('h2', '', 'Aún no hay ninguna pieza'), crear('p', '', 'Cuando una piedra te guste, pulsa Guardar en vez de venderla. No cobrarás nada, pero será tuya para siempre, aunque llegue la ruina.'), amigo);
      caja.append(v); return;
    }
    // Las últimas, primero. Cada sala tiene doce y no cambia al llegar piezas nuevas.
    const salas = Math.ceil(m.piezas.length / MUSEO.sala);
    for (let s = salas; s > 0; s--) {
      const l = m.piezas.slice((s - 1) * MUSEO.sala, s * MUSEO.sala).reverse(), sec = crear('section', 'sala'), g = crear('div', 'piezas');
      if (salas > 1) sec.append(crear('h3', '', `Sala ${s}`));
      for (const x of l) {
        const f = fichaDe(x), b = crear('button', 'pieza'); b.type = 'button'; b.dataset.id = idDe(x); b.style.setProperty('--suya', COLOR_RAREZA[f.nivel]!);
        const i = crear('img'); i.alt = ''; i.width = 400; i.height = 500; i.decoding = 'async'; const marco = crear('i', 'marco'); marco.append(i);
        b.append(marco, crear('b', '', f.titulo), crear('span', '', x === estrella && m.estrella ? 'Pieza estrella' : f.rareza));
        b.setAttribute('aria-label', `${f.titulo}, ${f.detalle}. ${f.rareza}`); b.addEventListener('click', () => this.abrir(x)); this.deTarjeta.set(b, x); this.vistas.observe(b); g.append(b);
      }
      sec.append(g); caja.append(sec);
    }
    caja.prepend(amigo);
  }
  private abrir(x: Pieza): void { this.j.despertar(); this.j.sonido.elegir(); this.altura = this.lista.scrollTop; location.hash = `pieza-${idDe(x)}`; }

  // ───────────── vitrina ─────────────
  private async verPieza(x: Pieza, visita: boolean, vale: () => boolean): Promise<void> {
    const otra = !this.vit.hidden && this.j.vitrina.vista; if (!this.lista.hidden) this.altura = this.lista.scrollTop;
    this.minis.parar(); this.x = x; this.visita = visita; this.decorando = false; this.cambiada = false;
    this.lista.hidden = true; this.vit.hidden = false; this.pintarFicha();
    // La primera vez se espera a oscuras; al pasar de una a otra, la anterior se queda puesta.
    $('#v-carga').hidden = !!otra; this.vit.setAttribute('aria-busy', 'true');
    if (!otra && haTocado()) $('#v-volver').focus({ preventScroll: true });
    const bien = await this.j.vitrina.montar(x, vale); if (!bien) return;
    this.j.medir(); this.medir(true); this.vit.removeAttribute('aria-busy'); $('#v-carga').hidden = true;
  }
  private cerrarPieza(): void { location.replace('#museo'); }
  private pasar(d: number): void {
    const l = this.j.coleccion.museo.piezas, i = this.x && !this.visita ? l.findIndex((y) => idDe(y) === idDe(this.x!)) : -1, y = i < 0 ? undefined : l[i - d];
    if (y) { this.j.sonido.elegir(); location.replace(`#pieza-${idDe(y)}`); }
  }
  private medir(yaMismo = false): void {
    if (this.vit.hidden) return;
    const r = this.ficha.getBoundingClientRect(), lado = r.left > innerWidth * 0.4, v = this.j.vitrina;
    v.tapa = lado ? { abajo: 0, derecha: (innerWidth - r.left) / innerWidth, arriba: 0 } : { abajo: (innerHeight - r.top) / innerHeight, derecha: 0, arriba: 58 / innerHeight }; this.vit.style.setProperty('--tapa', `${lado ? 0 : innerHeight - r.top}px`); if (yaMismo) v.encajar();
  }
  private ponerEstrella(): void {
    const x = this.x; if (!x || this.visita) return; const id = idDe(x), col = this.j.coleccion, era = col.museo.estrella === id;
    col.cambiar((m) => ({ ...m, estrella: era ? null : id })); this.j.sonido[era ? 'boton' : 'mejora'](); this.pintarArriba();
  }
  private pintarArriba(): void {
    const { museo: m } = this.j.coleccion, x = this.x!, id = idDe(x), i = m.piezas.findIndex((y) => idDe(y) === id), es = m.estrella === id, b = $('#v-estrella');
    b.hidden = this.visita; b.setAttribute('aria-pressed', String(es)); b.querySelector('span')!.textContent = es ? 'Pieza estrella' : 'Hacer estrella';
    $('#v-lugar').textContent = this.visita ? 'De visita' : `${cifra(m.piezas.length - i)} de ${cifra(m.piezas.length)}`;
    $<HTMLButtonElement>('#v-antes').hidden = this.visita || i >= m.piezas.length - 1; $<HTMLButtonElement>('#v-despues').hidden = this.visita || i <= 0;
  }
  private datos(f: Ficha): HTMLElement {
    const d = crear('dl'), fila = (a: string, b: string, clase = ''): void => { const q = crear('div', clase); q.append(crear('dt', '', a), crear('dd', '', b)); d.append(q); };
    fila('Mina', f.mina); fila(f.golpes === 1 ? 'Golpe' : 'Golpes', cifra(f.golpes)); fila(this.visita ? 'Renunció a' : 'Renunciaste a', cifra(f.valor)); fila('Guardada el', f.fecha, 'ancha'); if (f.caracter) fila('Carácter', f.caracter.replace(/\.$/, ''), 'ancha');
    return d;
  }
  private pintarFicha(): void {
    const x = this.x!, f = fichaDe(x), acc = crear('div', 'acciones'), c = this.ficha; this.vit.style.setProperty('--suya', COLOR_RAREZA[f.nivel]!);
    const toque = (g: () => void) => (): void => { this.j.despertar(); this.j.sonido.boton(); g(); };
    if (!this.visita) acc.append(boton('Decorar', '', toque(() => this.decorar())));
    acc.append(boton('Foto', this.visita ? '' : 'principal', toque(() => this.foto())));
    if (!this.visita) acc.append(boton('Código', '', toque(() => this.codigo()))); else acc.append(boton('Ver otra', '', toque(() => this.pedirCodigo())));
    const cuerpo = crear('div', 'cuerpo'); cuerpo.append(crear('p', 'rareza', f.rareza), crear('h1', '', f.titulo)); if (f.detalle) cuerpo.append(crear('p', 'detalle', f.detalle));
    if (this.visita) cuerpo.append(crear('p', 'de-visita', 'Es la pieza de un amigo. Puedes mirarla, pero no se suma a tu museo.'));
    cuerpo.append(this.datos(f)); c.className = ''; c.replaceChildren(cuerpo, acc); this.pintarArriba(); this.medir();
  }

  // ───────────── decorar ─────────────
  private decorar(): void {
    const x = this.x; if (!x || !this.j.vitrina.vista) return; this.decorando = true;
    const grupo = (k: keyof Montaje, titulo: string, l: { id: string; nombre: string; color: string }[]): HTMLElement => {
      const g = crear('div', 'grupo'), t = crear('p'), nombre = crear('span'), fila = crear('div', 'muestras'); t.append(crear('b', '', titulo), nombre); fila.setAttribute('role', 'radiogroup'); fila.setAttribute('aria-label', titulo);
      for (const o of l) {
        const b = crear('button', 'muestra'); b.type = 'button'; b.style.background = o.color; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', o.nombre); b.title = o.nombre;
        b.addEventListener('click', () => { if (this.x!.vitrina[k] === o.id) return; this.j.sonido.elegir(); this.montaje({ ...this.x!.vitrina, [k]: o.id }); marcar(); }); fila.append(b);
      }
      const marcar = (): void => { l.forEach((o, i) => { const si = this.x!.vitrina[k] === o.id; fila.children[i]!.setAttribute('aria-checked', String(si)); if (si) nombre.textContent = o.nombre; }); }; marcar();
      g.append(t, fila); return g;
    };
    const mina = minaDe(x.rasgos.mina).ambiente, cuerpo = crear('div', 'cuerpo'), acc = crear('div', 'acciones'), listo = boton('Listo', 'principal', () => { this.j.sonido.boton(); this.dejarDeDecorar(); }); acc.append(listo);
    cuerpo.append(grupo('pedestal', 'Pedestal', PEDESTALES.map((p) => ({ ...p, color: p.muestra }))),
      grupo('fondo', 'Fondo', FONDOS.map((f) => ({ ...f, color: f.centro ? `radial-gradient(circle at 50% 35%, ${f.centro}, ${f.borde})` : `radial-gradient(circle at 50% 35%, ${mina.cielo}, ${mina.fondo} 62%, #050507)` }))), grupo('luz', 'Luz', LUCES.map((p) => ({ ...p, color: p.propia > 2 ? `radial-gradient(circle, #fff 6%, ${p.muestra} 24%, #2a1c3d 58%, #0b0910 82%)` : `radial-gradient(circle at 34% 30%, #fff, ${p.luz.principal} 32%, ${p.luz.contra} 100%)` }))));
    this.ficha.className = 'decorando'; this.ficha.replaceChildren(cuerpo, acc); listo.focus({ preventScroll: true }); this.medir();
  }
  private montaje(v: Montaje): void {
    const id = idDe(this.x!); this.cambiada = true; this.j.coleccion.cambiar((m) => decorar(m, id, v));
    this.x = buscarPieza(this.j.coleccion.museo, id) ?? this.x; this.j.vitrina.adornar(v);
  }
  private dejarDeDecorar(): void {
    this.decorando = false; this.pintarFicha();
    // La pieza ya está tallada: es el momento de rehacer sus retratos.
    if (this.cambiada && this.x) { this.cambiada = false; const x = this.x; requestAnimationFrame(() => setTimeout(() => { if (this.x !== x || !this.j.vitrina.vista) return; void this.minis.refrescar(x); this.j.medir(); }, 0)); }
  }

  // ───────────── hojas: foto, código y visita ─────────────
  private abrirHoja(titulo: string, ...dentro: HTMLElement[]): void {
    if (this.hoja.hidden) this.volverA = document.activeElement as HTMLElement | null;
    const h = crear('header'), t = crear('h2', '', titulo), x = boton('', 'cerrar', () => this.cerrarHoja()); t.id = 'm-hoja-titulo'; x.setAttribute('aria-label', 'Cerrar'); x.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; h.append(t, x);
    this.hoja.replaceChildren(h, ...dentro); this.hoja.hidden = this.velo.hidden = false; this.hoja.scrollTop = 0; this.lista.inert = this.vit.inert = true; x.focus({ preventScroll: true });
  }
  private cerrarHoja(foco = true): void { if (this.hoja.hidden) return; this.hoja.hidden = this.velo.hidden = true; this.hoja.replaceChildren(); this.lista.inert = this.vit.inert = false; if (foco) this.volverA?.focus({ preventScroll: true }); this.volverA = null; }

  private foto(): void {
    const x = this.x; if (!x || !this.j.vitrina.vista) return;
    const c = hacerFoto(this.j.vitrina, x); this.j.medir();
    const img = crear('img', 'foto'), fila = crear('div', 'fila'), dicho = crear('p', 'dicho'), f = fichaDe(x); dicho.setAttribute('role', 'status');
    img.src = c.toDataURL('image/jpeg', 0.92); img.alt = `Foto de ${f.titulo}, ${f.detalle}`; img.width = c.width; img.height = c.height;
    const pista = crear('p', 'nota', tactil() ? 'Mantén el dedo sobre la foto para guardarla o enviarla.' : 'Con el botón derecho sobre la foto puedes copiarla o guardarla.');
    this.abrirHoja('Foto', img, fila, dicho, pista);
    void Promise.all([aFichero(c, 'image/jpeg', 0.92), aFichero(c, 'image/png')]).then(([jpg, png]) => {
      if (!img.isConnected) return;
      const archivo = jpg && new File([jpg], nombreFoto(x, 'jpg'), { type: 'image/jpeg' });
      if (archivo && puedeCompartir(archivo)) fila.append(boton('Compartir', 'principal', () => { void compartir(archivo); }));
      if (png && puedeCopiarImagen()) fila.append(boton('Copiar', fila.childElementCount ? '' : 'principal', () => { void copiarImagen(png).then((si) => { dicho.textContent = si ? 'Copiada. Pégala en el chat.' : tactil() ? 'Este navegador no deja copiarla: mantén el dedo sobre la foto.' : 'Este navegador no deja copiarla: usa el botón derecho sobre la foto.'; }); }));
      if (archivo && sePuedeDescargar()) fila.append(boton('Descargar', '', () => { void descargar(archivo.name, archivo).then((r) => { if (r === 'mal') dicho.textContent = 'Aquí no se puede descargar. Guárdala desde la propia foto.'; else if (r) dicho.textContent = 'Foto descargada.'; }); }));
    });
  }
  private codigo(): void {
    const x = this.x; if (!x) return; const f = fichaDe(x), t = crear('textarea', 'codigo'), dicho = crear('p', 'dicho'), c = codigoDe(x); dicho.setAttribute('role', 'status');
    t.readOnly = true; t.rows = 3; t.value = c; t.spellcheck = false; t.setAttribute('aria-label', 'Código de la pieza');
    const b = boton('Copiar código', 'principal', () => { void copiarTexto(`${f.titulo}${f.detalle ? `, ${f.detalle}` : ''}\n${c}`, t).then((si) => { if (si) dicho.textContent = 'Copiado. Pégalo en el chat.'; else { t.focus(); t.select(); dicho.textContent = 'No se ha podido copiar solo: el código está seleccionado, cópialo tú.'; } }); }), fila = crear('div', 'fila'); fila.append(b);
    this.abrirHoja('Código de la pieza', crear('p', 'nota', 'Mándalo a un amigo: en su juego, en Museo, «Ver la pieza de un amigo», podrá girarla en 3D tal como la tienes puesta. La pieza sigue siendo tuya.'), t, fila, dicho);
  }
  private pedirCodigo(): void {
    this.j.despertar(); const t = crear('textarea', 'codigo'), dicho = crear('p', 'dicho'), fila = crear('div', 'fila'); dicho.setAttribute('role', 'status');
    t.rows = 3; t.placeholder = 'GEODA-…'; t.spellcheck = false; t.autocapitalize = 'off'; t.autocomplete = 'off'; t.setAttribute('aria-label', 'Código de la pieza');
    const ver = (): void => {
      const c = leerCodigo(t.value);
      if (typeof c === 'object') { this.altura = this.lista.scrollTop; const h = `#${codigoDe(c)}`; if (location.hash === h) this.cerrarHoja(); else if (this.vit.hidden) location.hash = h; else location.replace(h); return; }
      dicho.textContent = c === 'nueva' ? 'Esa pieza es de una versión más nueva del juego. Actualiza esta página y vuelve a probar.' : /museo de geoda/i.test(t.value) ? 'Eso es una copia de un museo entero. Se trae desde la pestaña Copia.' : t.value.trim() ? 'Ese código no está completo. Tiene que empezar por GEODA- y llegar hasta el final.' : 'Pega primero el código que te hayan mandado.';
    };
    t.addEventListener('paste', () => setTimeout(() => { if (typeof leerCodigo(t.value) === 'object') ver(); }, 0)); t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ver(); } });
    fila.append(boton('Ver pieza', 'principal', ver));
    this.abrirHoja('La pieza de un amigo', crear('p', 'nota', 'Pega aquí el mensaje con el código. La verás en 3D como visita: no se suma a tu museo.'), t, fila, dicho); t.focus({ preventScroll: true });
  }
}
