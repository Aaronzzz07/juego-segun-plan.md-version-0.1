// Las mutaciones que inventa el juego.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAPAS_RARAS } from '../src/config.ts';
import { PIEZAS, capaDe, cuantasInventa, esInventada, esPosible, idDeReceta, inventar, mutacion, recetaDe } from '../src/datos/inventos.ts';
import { CAPAS, type Capa, LISTAS, PALETAS_MUTACION } from '../src/datos/mutaciones.ts';
import { Azar } from '../src/reglas/azar.ts';
import { codigoDe, idDe, leerCodigo } from '../src/reglas/codigo.ts';
import { ESTADO_INICIAL, golpear } from '../src/reglas/golpe.ts';
import { SIN_MEJORAS } from '../src/reglas/mejoras.ts';
import { MUSEO_VACIO, aCopia, apuntar, exponer, inventadasDe, juntar, leerCopia, loQueEnsena, rarezaPieza } from '../src/reglas/museo.ts';
import { nombreDe } from '../src/reglas/nombre.ts';
import { type Piedra, TODO, crearPiedra } from '../src/reglas/piedra.ts';
import { type Pieza, guardarPieza, piedraDe } from '../src/reglas/pieza.ts';
import { valorDe } from '../src/reglas/valor.ts';
import { VOCES } from '../src/sonidos-raros.ts';

const muestra = Array.from({ length: 6000 }, (_, s): { c: Capa; id: string } => { const a = new Azar(s, 'muestra'), c = CAPAS[s % 3]!; return { c, id: inventar(c, s % 2 ? 'rara' : 'poco-rara', a) }; });
const abrir = (p: Piedra): Pieza => { const q = { ...p, fisura: null, aguante: 1e9 }; let e = ESTADO_INICIAL; for (let z = 0; !e.abierta; z++) e = golpear(q, e, { zona: (z * 7) % 162, fuerza: 3 }).estado; return guardarPieza(q, e, SIN_MEJORAS, 100, '2026-12-29'); };

test('hay cien mil o más, y todas están hechas de piezas que existen y pegan entre sí', () => {
  const total = CAPAS.reduce((s, c) => s + cuantasInventa(c), 0); console.log(`se pueden inventar ${total}`); assert.ok(total > 100000);
  for (const { c, id } of muestra) {
    const m = mutacion(c, id), r = recetaDe(c, id)!; assert.ok(r, id); assert.ok(esPosible(c, r), id); assert.equal(idDeReceta(c, r), id); assert.equal(capaDe(id), c); assert.equal(mutacion(c, id), m);
    assert.ok(m.rareza === 'poco-rara' || m.rareza === 'rara'); assert.ok(LISTAS[c].some((x) => x.efecto === m.efecto && x.rareza === m.rareza), m.efecto);
    assert.equal(m.paletas.length, 1); assert.equal(PALETAS_MUTACION[m.paletas[0]!]!.length, 3); assert.equal(typeof VOCES[m.sonido], 'function', m.sonido); assert.ok(!/[$]|undefined/.test(m.titulo + m.nombre), m.titulo);
  }
  assert.ok(new Set(muestra.map((x) => x.id)).size > 5500, 'casi nunca se repite');
  const nombres = Object.keys(PALETAS_MUTACION).filter((x) => x.startsWith('inventada-')); assert.equal(nombres.length, PIEZAS.colores); assert.ok(PIEZAS.colores >= 40);
});

test('se inventa una de cada tres poco raras y raras, y ninguna de las otras', () => {
  let son = 0, inventadas = 0; const N = 24000;
  for (let s = 0; s < N; s++) { const p = crearPiedra(s, { mina: 'cantera' }); for (const c of CAPAS) { const m = mutacion(c, p[c]); if (esInventada(p[c])) inventadas++; if (m.rareza === 'poco-rara' || m.rareza === 'rara') son++; else assert.ok(!esInventada(p[c])); } }
  assert.ok(Math.abs((inventadas / son) * 1000 - CAPAS_RARAS.inventadas) < 15, String(inventadas / son));
});

test('una piedra con algo inventado es la misma que sin inventar: ni más dura, ni más frágil, ni más cara', () => {
  let distintas = 0;
  for (let s = 0; s < 6000; s++) {
    const p = crearPiedra(s), q = crearPiedra(s, {}, 1, { ...TODO, inventadas: 0 }); assert.equal(valorDe(p, { ...ESTADO_INICIAL, abierta: true }), valorDe(q, { ...ESTADO_INICIAL, abierta: true }));
    for (const c of CAPAS) { if (p[c] !== q[c]) { distintas++; assert.ok(esInventada(p[c])); } assert.equal(mutacion(c, p[c]).rareza, mutacion(c, q[c]).rareza); }
    assert.deepEqual({ ...p, recubrimiento: '', interior: '', anomalia: '' }, { ...q, recubrimiento: '', interior: '', anomalia: '' });
  }
  assert.ok(distintas > 900);
});

test('las minas que prometen oro lo siguen dando', () => {
  let oro = 0; for (let s = 0; s < 1500; s++) if (crearPiedra(s, { mina: 'panasqueira' }).recubrimiento === 'vetas-de-oro') oro++;
  let antes = 0; for (let s = 0; s < 1500; s++) if (crearPiedra(s, { mina: 'panasqueira' }, 1, { ...TODO, inventadas: 0 }).recubrimiento === 'vetas-de-oro') antes++;
  assert.equal(oro, antes); assert.ok(oro > 0);
});

test('sus piezas van y vuelven del código, y un código de la 1.0.1 se leerá siempre igual', () => {
  let n = 0, largo = 0; const ids = new Set<string>();
  for (let s = 0; n < 250; s++) {
    const p = crearPiedra(s * 13); if (!CAPAS.some((c) => esInventada(p[c]))) continue; n++;
    const x = abrir(p), c = codigoDe(x), y = leerCodigo(c); assert.ok(typeof y === 'object', `${s} ${String(y)}`); assert.deepEqual(y, x); largo = Math.max(largo, c.length); ids.add(idDe(x));
    const q = piedraDe(y); for (const k of CAPAS) assert.equal(q[k], p[k]); assert.equal(nombreDe(q).detalle, nombreDe({ ...p, fisura: null }).detalle);
  }
  assert.equal(ids.size, n); assert.ok(largo < 100, `${largo} letras`);
  // Las tres capas a la vez.
  const [r, i, a] = CAPAS.map((c) => muestra.find((x) => x.c === c)!.id) as [string, string, string], x = abrir(crearPiedra(5, { recubrimiento: r, interior: i, anomalia: a })); assert.deepEqual(leerCodigo(codigoDe(x)), x);
  // Dos piezas iguales salvo en lo inventado son dos piezas.
  const otra = { ...x, rasgos: { ...x.rasgos, interior: muestra.filter((y) => y.c === 'interior')[1]!.id } }; assert.notEqual(idDe(otra), idDe(x));
  const y = leerCodigo(FIJO); assert.ok(typeof y === 'object', String(y)); assert.deepEqual([y.version, y.semilla, y.rasgos.recubrimiento, y.rasgos.interior, y.rasgos.anomalia, ...CAPAS.map((c) => mutacion(c, y.rasgos[c]).titulo)], ESPERADO);
});
const FIJO = 'GEODA-tWoS83q126ke81ZqaRrjeHz6wZuT2XshemCNuBCTx5mDfqmkx6mATCqJEwdj';
const ESPERADO: unknown[] = ['1.0.1', 4242, 'r~1.22.7.9', 'i~11.2.3.44', 'a~13.14.9.39', 'Musgo de neón y luciérnagas', 'Insecto en resina de rubí y pompas', 'Eco de tinta y estrellas'];

test('las piezas no cambian de sitio: los códigos y el museo guardan su número', () => {
  // Si esta prueba falla, las inventadas que ya están en un museo pasarían a ser otras. Las listas solo pueden crecer por el final.
  const t: string[] = [], pon = (c: Capa, r: [number, number, number, number]): void => { const m = mutacion(c, idDeReceta(c, r)); t.push(m.titulo, m.efecto, m.particulas, m.sonido, ...PALETAS_MUTACION[m.paletas[0]!]!); };
  for (const [c, n] of [['recubrimiento', 17], ['interior', 15], ['anomalia', 16]] as const) for (let i = 0; i < n; i++) pon(c, [i, 0, 0, 0]);
  for (let i = 0; i < 40; i++) pon('interior', [0, i, 0, 0]); for (let i = 0; i < 14; i++) pon('interior', [0, 0, i, 0]); for (let i = 0; i < 49; i++) pon('interior', [0, 0, 0, i]);
  let h = 0; for (const x of t.join('|')) h = (Math.imul(h, 31) + x.codePointAt(0)!) >>> 0; assert.equal(h, HUELLA);
});
const HUELLA = 449012285;

test('el museo las apunta aparte y la copia de seguridad las conserva', () => {
  let s = 0; while (!CAPAS.some((c) => esInventada(crearPiedra(s)[c]))) s++;
  const p = crearPiedra(s), x = abrir(p), id = CAPAS.map((c) => p[c]).find(esInventada)!;
  let m = apuntar(MUSEO_VACIO, loQueEnsena(p, { ...ESTADO_INICIAL, golpes: [{ zona: 1, fuerza: 3 }], abierta: true })); assert.ok(m.visto.includes(`inventada:${id}`)); assert.ok(!m.visto.some((v) => v.startsWith('mutacion:') && esInventada(v.slice(9))));
  m = exponer({ ...m, visto: [...m.visto, 'inventada:r~99.0.0.0', 'inventada:nada', 'inventada:'] }, x);
  const r = leerCopia(aCopia(m)); assert.ok(typeof r === 'object'); assert.deepEqual(r.museo.piezas, [x]); assert.deepEqual(inventadasDe(r.museo).filter((v) => v === id), [id]); assert.equal(inventadasDe(r.museo).some((v) => v.includes('99') || v === 'nada' || !v), false);
  // Tener la pieza basta para conocerla, y al juntar dos museos no se repite.
  const solo = leerCopia(aCopia(exponer(MUSEO_VACIO, x))); assert.ok(typeof solo === 'object'); assert.ok(inventadasDe(solo.museo).includes(id)); assert.equal(inventadasDe(juntar(r.museo, solo.museo)).filter((v) => v === id).length, 1);
  assert.notEqual(rarezaPieza(x), 'normal');
});
