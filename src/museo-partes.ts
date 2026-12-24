// Tres pestañas del museo: el catálogo, la ventaja y la copia de seguridad.
import { cifra } from './cifras.ts';
import { PARTIDA } from './config.ts';
import { MINAS } from './datos/minas.ts';
import { MINERALES } from './datos/minerales.ts';
import { capaDe, cuantasInventa, mutacion } from './datos/inventos.ts';
import { CAPAS, LISTAS, NOMBRE_RAREZA, PALETAS_MUTACION } from './datos/mutaciones.ts';
import { ROCAS, TEMPERAMENTOS, rocaDe } from './datos/rasgos.ts';
import { COLOR_RAREZA } from './foto.ts';
import type { Coleccion } from './guardado.ts';
import { copiarTexto, descargar, siSePuedeDescargar } from './llevarse.ts';
import { rarezaDe } from './reglas/capas.ts';
import { efecto } from './reglas/mejoras.ts';
import { CATALOGO, type Seccion, VENTAJAS, type Ventaja, aCopia, conoce, dineroDe, famaDe, famaPara, inventadasDe, juntar, leerCopia, mejoraDe, nivelDeFama, nivelMuseo, rebajaDe } from './reglas/museo.ts';
import { hoy } from './reloj.ts';
import { FICHAS } from './tienda.ts';

export function crear<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', texto = ''): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (clase) e.className = clase; if (texto) e.textContent = texto; return e; }
export function boton(texto: string, clase: string, f: () => void): HTMLButtonElement { const b = crear('button', clase, texto); b.type = 'button'; b.addEventListener('click', f); return b; }

// ───────────── catálogo ─────────────
const MAYUS = (s: string): string => s.replace(/^./, (x) => x.toUpperCase());
interface Entrada { id: string; nombre: string; nota: string; colores: readonly string[]; nivel: number; /** Nivel del museo que hace falta para que salga en la tienda. */ pide?: number }
const SECCIONES: { cual: Seccion; titulo: string; pista: string; lista: Entrada[] }[] = [
  { cual: 'mineral', titulo: 'Minerales', pista: 'Se conocen al abrir o romper una piedra. Los que tienen nivel empiezan a salir en la tienda cuando tu museo llega a él, en la siguiente partida.', lista: MINERALES.map((m) => ({ id: m.id, nombre: m.nombre, nota: '', colores: [m.paletas[0]!.base, m.paletas[0]!.punta], nivel: 0, pide: m.nivel })) },
  { cual: 'mutacion', titulo: 'Mutaciones', pista: 'Se apuntan en cuanto asoman.', lista: CAPAS.flatMap((c) => LISTAS[c].slice(1).sort((a, b) => rarezaDe(a) - rarezaDe(b))).map((m) => ({ id: m.id, nombre: m.titulo, nota: NOMBRE_RAREZA[rarezaDe(m)]!, colores: PALETAS_MUTACION[m.paletas[0]!] ?? ['#888', '#444'], nivel: rarezaDe(m) })) },
  { cual: 'mina', titulo: 'Minas', pista: 'Se conocen al comprar una de sus piedras.', lista: MINAS.map((m) => ({ id: m.id, nombre: m.nombre, nota: MAYUS(m.frase.replace(/^.*?: /, '')), colores: (rocaDe(m.rocas[0] ?? '') ?? ROCAS[0]!).colores.slice(0, 2).reverse(), nivel: 0 })) },
  { cual: 'caracter', titulo: 'Caracteres', pista: 'Se descubren al terminar una piedra.', lista: TEMPERAMENTOS.map((t) => ({ id: t.id, nombre: t.nombre, nota: `${MAYUS(t.frase)}.`, colores: ['#d8b98a', '#6b4a2c'], nivel: 0 })) },
];
export function catalogo(caja: HTMLElement, col: Coleccion): void {
  const m = col.museo, inventadas = inventadasDe(m), conocidas = m.visto.length - inventadas.length, nivelAhora = nivelMuseo(m), total = Object.values(CATALOGO).reduce((a, l) => a + l.length, 0);
  caja.replaceChildren(crear('p', 'nota', m.visto.length ? `Conoces ${conocidas} de ${total}${inventadas.length ? `, más ${cifra(inventadas.length)} ${inventadas.length === 1 ? 'inventada' : 'inventadas'}` : ''}. Cuenta todo lo que has tenido en la mesa, aunque lo vendieras o se rompiera.` : 'Aquí se apunta todo lo que vayas viendo, aunque lo vendas o se rompa. De momento está por estrenar.'));
  for (const s of SECCIONES) {
    const n = s.lista.filter((x) => conoce(m, s.cual, x.id)).length, h = crear('h3', '', s.titulo), l = crear('ul', `catalogo ${s.cual}`);
    h.append(crear('small', '', `${n} de ${s.lista.length}`)); caja.append(h);
    if (n < s.lista.length) caja.append(crear('p', 'nota', s.pista));
    for (const x of s.lista) {
      const si = conoce(m, s.cual, x.id), li = crear('li', si ? 'visto' : ''), g = crear('i');
      g.setAttribute('aria-hidden', 'true'); if (si) { g.style.setProperty('--a', x.colores[0]!); g.style.setProperty('--b', x.colores[1]!); } else g.textContent = '?'; if (si && s.cual === 'caracter') g.textContent = x.nombre[0]!;
      const t = crear('span'); t.append(crear('b', '', si ? x.nombre : 'Sin descubrir'));
      // De las mutaciones sí se dice lo raras que son: da ganas de buscarlas.
      if (x.nota && (si || s.cual === 'mutacion')) { const k = crear('small', '', x.nota); if (x.nivel) k.style.color = COLOR_RAREZA[x.nivel]!; t.append(k); }
      if (!si && x.pide) t.append(crear('small', '', nivelAhora >= x.pide ? 'Ya puede salir' : `Museo nivel ${x.pide}`));
      li.append(g, t); l.append(li);
    }
    caja.append(l); if (s.cual === 'mutacion') inventos(caja, inventadas);
  }
}
/** Las que se inventa el juego: no hay lista que completar, solo las que se han visto. Primero las últimas. */
function inventos(caja: HTMLElement, vistas: readonly string[]): void {
  const h = crear('h3', '', 'Mutaciones inventadas'), l = crear('ul', 'catalogo mutacion inventada'), todas = [...vistas].reverse(), mas = boton('', 'mas', () => poner(todas.length));
  h.append(crear('small', '', vistas.length ? `${cifra(vistas.length)} ${vistas.length === 1 ? 'vista' : 'vistas'}` : 'Ninguna todavía'));
  caja.append(h, crear('p', 'nota', `El juego las inventa juntando un efecto, un color, algo que flota y un sonido: hay más de ${cifra(MILES(CAPAS.reduce((a, c) => a + cuantasInventa(c), 0)))}, así que esta lista no se acaba.`), l, mas);
  const poner = (n: number): void => {
    for (const id of todas.slice(l.childElementCount, n)) {
      const x = mutacion(capaDe(id), id), [a, b] = PALETAS_MUTACION[x.paletas[0]!]!, li = crear('li', 'visto'), g = crear('i'), t = crear('span'), k = crear('small', '', NOMBRE_RAREZA[rarezaDe(x)]!);
      g.setAttribute('aria-hidden', 'true'); g.style.setProperty('--a', a); g.style.setProperty('--b', b); k.style.color = COLOR_RAREZA[rarezaDe(x)]!; t.append(crear('b', '', x.titulo), k); li.append(g, t); l.append(li);
    }
    mas.hidden = n >= todas.length; mas.textContent = `Ver las ${cifra(todas.length)}`; l.hidden = !todas.length;
  };
  poner(24);
}
const MILES = (n: number): number => Math.floor(n / 1000) * 1000;

// ───────────── ventaja ─────────────
const enFila = (l: readonly string[]): string => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '');
/** Los minerales que trae ir de un nivel del museo a otro: «Wulfenita y Epidota». */
export const mineralesEntre = (de: number, a: number): string => enFila(MINERALES.filter((m) => m.nivel && m.nivel > de && m.nivel <= a).map((m) => m.nombre));
const pct = (n: number): string => `${n > 5 ? cifra(Math.round(n * 10) / 10) : Math.round(n)}\u00a0%`;
const NOMBRES: Record<Ventaja, string> = { dinero: 'Más dinero', martillo: 'Martillo mejorado', pulso: 'Pulso mejorado', oido: 'Oído mejorado', rebaja: 'Piedras rebajadas' };
/** Qué da una ventaja con un museo de ese nivel, en una frase. */
export function loQueDa(v: Ventaja, nivel: number): string {
  if (nivel < 1) return 'Todavía nada.';
  if (v === 'dinero') return `Empiezas con ${cifra(PARTIDA.dinero + dineroDe(nivel))} en vez de ${cifra(PARTIDA.dinero)}.`;
  if (v === 'rebaja') { const { cuantas, pct: p } = rebajaDe(nivel); return `${cuantas} ${cuantas === 1 ? 'piedra' : 'piedras'} de la primera tanda a un ${p}\u00a0% menos.`; }
  const n = mejoraDe(nivel, v); return `Empieza en el nivel ${n}: ${FICHAS[v].frase(0, 0).replace(/^(.)/, (x) => x.toLowerCase()).replace(/0 %/, pct(efecto(v, n)))}`;
}
/** Las cinco opciones, para elegir una. */
export function elegirVentaja(nivel: number, elegida: Ventaja, elegir: (v: Ventaja) => void, conSiguiente: boolean): HTMLElement {
  const g = crear('div', 'ventajas'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', 'Ventaja para empezar');
  const botones = VENTAJAS.map((v) => {
    const b = crear('button', 'ventaja'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(v === elegida)); b.append(crear('b', '', NOMBRES[v]), crear('span', '', loQueDa(v, Math.max(1, nivel))));
    if (conSiguiente && nivel >= 1) { const a = loQueDa(v, nivel), s = loQueDa(v, nivel + 1); b.append(crear('small', '', a === s ? 'En el nivel siguiente, igual.' : `En el nivel ${nivel + 1}: ${s.replace(/^./, (x) => x.toLowerCase())}`)); }
    b.addEventListener('click', () => { for (const x of botones) x.setAttribute('aria-checked', String(x === b)); elegir(v); }); return b;
  });
  g.addEventListener('keydown', (e) => { const d = /Down|Right/.test(e.key) ? 1 : /Up|Left/.test(e.key) ? -1 : 0, i = botones.indexOf(document.activeElement as HTMLButtonElement); if (d && i >= 0) { e.preventDefault(); const b = botones[(i + d + botones.length) % botones.length]!; b.focus(); b.click(); } });
  g.append(...botones); return g;
}
export function ventaja(caja: HTMLElement, col: Coleccion): void {
  const m = col.museo, fama = famaDe(m), nivel = nivelDeFama(fama), de = famaPara(nivel), a = famaPara(nivel + 1);
  const barra = crear('div', 'fama'), l = crear('p', '', nivel ? `Museo de nivel ${nivel}` : 'Museo sin nivel todavía'), q = crear('p', 'nota', `${cifra(a - fama)} de fama para el nivel ${nivel + 1}`), b = crear('i'); b.style.setProperty('--va', `${Math.round(((fama - de) / (a - de)) * 100)}%`); b.setAttribute('aria-hidden', 'true'); barra.append(l, b, q);
  const trae = mineralesEntre(nivel, nivel + 1); if (trae) q.textContent += `. Desbloquea ${trae}.`;
  caja.replaceChildren(barra, crear('p', 'nota', nivel ? 'Elige con qué empiezas cada partida nueva. La que tengas en curso no cambia.' : 'Cuando el museo llegue al nivel 1, cada partida nueva empezará con una de estas ayudas. Puedes dejarla elegida ya.'),
    elegirVentaja(nivel, m.ventaja, (v) => { col.cambiar((x) => ({ ...x, ventaja: v })); }, true),
    crear('p', 'nota', 'Da fama cada pieza abierta: cuanto más rara, más. Las repetidas dan menos. Las que guardes sin abrir y las piedras del día no dan.'));
}

// ───────────── copia de seguridad ─────────────
let hayDescargas = false;
siSePuedeDescargar(() => { hayDescargas = true; document.dispatchEvent(new Event('geoda-descargas')); });
export const sePuedeDescargar = (): boolean => hayDescargas;

/** `visita`: han pegado el código de una sola pieza. */
export function copia(caja: HTMLElement, col: Coleccion, visita: (texto: string) => void, traidas: () => void): void {
  const m = col.museo, n = m.piezas.length, nuevas = n - m.copiadas, piezas = (k: number): string => `${cifra(k)} ${k === 1 ? 'pieza' : 'piezas'}`;
  const dicho = crear('p', 'dicho'); dicho.setAttribute('role', 'status');
  const hecha = (t: string): void => { col.cambiar((x) => ({ ...x, copiadas: x.piezas.length })); aviso.textContent = 'Tu copia está al día.'; aviso.className = 'aviso bien'; dicho.textContent = t; };
  const aviso = crear('p', nuevas > 0 ? 'aviso' : 'aviso bien', !n ? 'Aún no hay ninguna pieza que copiar.' : nuevas > 0 ? (m.copiadas ? `${piezas(nuevas)} sin copiar desde la última vez.` : `Todavía no has hecho ninguna copia de tus ${piezas(n)}.`) : 'Tu copia está al día.');
  const campo = crear('textarea', 'texto-copia'); campo.readOnly = true; campo.rows = 4; campo.value = aCopia(m); campo.setAttribute('aria-label', 'El museo como texto'); campo.spellcheck = false;
  const ver = crear('details'); ver.append(crear('summary', '', 'Ver el texto de la copia'), campo);
  const baja = boton('Descargar archivo', 'principal', () => { void descargar(`museo-geoda-${hoy()}.txt`, new Blob([aCopia(col.museo)], { type: 'text/plain' })).then((r) => { if (r === true) hecha('Archivo descargado. Guárdalo donde no se pierda.'); else if (r === 'mal') dicho.textContent = 'Aquí no se puede descargar. Copia el texto y guárdalo en una nota o mándatelo a ti.'; }); });
  baja.hidden = !hayDescargas; document.addEventListener('geoda-descargas', () => { baja.hidden = false; }, { once: true });
  const cop = boton('Copiar como texto', hayDescargas ? '' : 'principal', () => { void copiarTexto(aCopia(col.museo), campo).then((si) => { if (si) hecha('Copiado. Pégalo en una nota o mándatelo a ti.'); else { ver.open = true; campo.focus(); campo.select(); dicho.textContent = 'No se ha podido copiar solo: el texto está seleccionado, cópialo tú.'; } }); });
  const fila = crear('div', 'fila'); fila.append(baja, cop); for (const b of [baja, cop]) b.disabled = !n && !m.visto.length;

  const entra = crear('textarea', 'texto-copia'); entra.rows = 4; entra.placeholder = 'Pega aquí el texto de la copia'; entra.setAttribute('aria-label', 'Texto de la copia'); entra.spellcheck = false; entra.autocapitalize = 'off';
  const dichoEntra = crear('p', 'dicho'); dichoEntra.setAttribute('role', 'status');
  const recuperar = (texto: string): void => {
    const c = leerCopia(texto);
    if (c === 'pieza') { visita(texto); return; }
    if (c === 'mal') { dichoEntra.textContent = 'Ahí no hay ninguna copia de Geoda. Tiene que empezar por «MUSEO DE GEODA».'; return; }
    if (c === 'nueva') { dichoEntra.textContent = 'Esa copia es de una versión más nueva del juego. Actualiza esta página y vuelve a probar.'; return; }
    const antes = col.museo.piezas.length, bien = col.cambiar((x) => juntar(x, c.museo)), mas = col.museo.piezas.length - antes, cuantas = mas === 1 ? 'Ha llegado 1 pieza' : `Han llegado ${cifra(mas)} piezas`;
    traidas();
    const d = caja.querySelector<HTMLElement>('.dicho.entra'); if (d) d.textContent = `${mas ? `${cuantas}.` : 'Ya tenías todas esas piezas.'}${c.perdidas ? ` ${cifra(c.perdidas)} no se han podido leer: puede que el texto esté cortado.` : ''}${bien ? '' : ' Pero este navegador no deja guardar: se perderán al cerrar.'}`;
  };
  dichoEntra.classList.add('entra');
  const archivo = crear('input'); archivo.type = 'file'; archivo.accept = '.txt,text/plain'; archivo.id = 'archivo-copia'; archivo.className = 'oculto';
  archivo.addEventListener('change', () => { const f = archivo.files?.[0]; archivo.value = ''; if (!f) return; if (f.size > 8e6) { dichoEntra.textContent = 'Ese archivo es demasiado grande para ser una copia de Geoda.'; return; } void f.text().then(recuperar, () => { dichoEntra.textContent = 'No se ha podido leer ese archivo.'; }); });
  const etiqueta = crear('label', 'boton', 'Abrir archivo'); etiqueta.htmlFor = archivo.id;
  const fila2 = crear('div', 'fila'); fila2.append(boton('Añadir a mi museo', 'principal', () => recuperar(entra.value)), archivo, etiqueta);
  caja.replaceChildren(crear('h3', '', 'Guardar una copia'), crear('p', 'nota', 'El museo vive en este navegador: si borras sus datos, se pierde. Con una copia lo recuperas, y también sirve para llevarlo del ordenador al móvil.'), aviso, fila, dicho, ver,
    crear('h3', '', 'Traer una copia'), crear('p', 'nota', 'Las piezas que lleguen se suman a las que ya tienes. No se borra ninguna.'), entra, fila2, dichoEntra);
  if (!col.guarda) caja.prepend(crear('p', 'aviso', 'Este navegador no deja guardar: si cierras el juego, el museo se pierde. Haz una copia antes.'));
}
