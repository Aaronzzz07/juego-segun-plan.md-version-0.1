import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { REGLAS, VALOR } from '../src/config.ts';
import { Azar } from '../src/reglas/azar.ts';
import { avisosDe } from '../src/reglas/avisos.ts';
import { ESTADO_INICIAL, type Estado, type Fuerza, type Golpe, dondeCae, golpear, progresoDe, repetir, sufridoDe, temperamentoDe, terminada } from '../src/reglas/golpe.ts';
import { SIN_MEJORAS } from '../src/reglas/mejoras.ts';
import { nombreDe } from '../src/reglas/nombre.ts';
import { esInventada, mutacion } from '../src/datos/inventos.ts';
import { CAPAS, LISTAS, OCHO_MUTACIONES, PALETAS_MUTACION, RAREZAS } from '../src/datos/mutaciones.ts';
import { CINCO_MINAS, MINAS, minaDe } from '../src/datos/minas.ts';
import { MINERALES } from '../src/datos/minerales.ts';
import { SEIS_CARACTERES, FORMAS, TEMPERAMENTOS, rocaDe } from '../src/datos/rasgos.ts';
import { asomada, todasDe, vistasDe } from '../src/reglas/capas.ts';
import { type Piedra, crearPiedra, debilidad } from '../src/reglas/piedra.ts';
import { VOCES } from '../src/sonidos-raros.ts';
import { valorDe } from '../src/reglas/valor.ts';
import { VECINAS, ZONAS, zonaDe } from '../src/reglas/zonas.ts';
import { ATENTO, CIEGO, EXPERTO, conExperiencia, resumen } from './jugadores.ts';

/** Piedra que no se rompe nunca: para probar solo la apertura. */
const eterna = (semilla: number): Piedra => ({ ...crearPiedra(semilla, { fisura: null }), aguante: 1e9 });
const zonas = (p: Piedra, k: 0 | 1 | 2): number[] => ZONAS.map((_, i) => i).filter((i) => debilidad(p, i) === k);

const abrir = (semilla: number, como: (a: Azar) => Golpe): number => {
  const p = eterna(semilla), a = new Azar(semilla, 'jugador');
  let e = ESTADO_INICIAL, antes = 0;
  while (!e.abierta) {
    const r = golpear(p, e, como(a));
    assert.ok(r.progreso >= antes, 'el progreso nunca baja');
    if (!r.estado.abierta) assert.ok(r.progreso <= 1);
    antes = r.progreso; e = r.estado;
  }
  return e.golpes.length;
};

test('la misma semilla da siempre la misma piedra', () => {
  for (let s = 0; s < 200; s++) assert.deepEqual(crearPiedra(s), crearPiedra(s));
});

test('los mismos golpes dan siempre el mismo resultado', () => {
  const golpes: Golpe[] = [{ zona: 5, fuerza: 3 }, { zona: 40, fuerza: 1 }, { zona: 5, fuerza: 5 }, { zona: 90, fuerza: 2 }];
  for (let s = 0; s < 100; s++) assert.deepEqual(repetir(crearPiedra(s), golpes), repetir(crearPiedra(s), golpes));
});

test('valores fijados: si cambian, las piedras antiguas dejarían de ser iguales', () => {
  // Sin la versión, y con los minerales y las formas que había de la 0.4 a la 0.6.
  const p = { ...crearPiedra(12345, {}, 1, { minerales: 8, formas: 6, mutaciones: OCHO_MUTACIONES, inventadas: 0, minas: CINCO_MINAS, caracteres: SEIS_CARACTERES }), version: '' };
  const huella = JSON.stringify([p, repetir(p, [{ zona: 5, fuerza: 3 }, { zona: 40, fuerza: 1 }])]);
  let h = 0;
  for (let i = 0; i < huella.length; i++) h = (Math.imul(h, 31) + huella.charCodeAt(i)) >>> 0;
  const ruta = new URL('./huella.txt', import.meta.url);
  assert.equal(String(h), readFileSync(ruta, 'utf8').trim());
});

test('si no se rompieran, todas se abrirían entre 3 y 20 golpes, y el número varía', () => {
  const zona = (a: Azar) => a.entero(ZONAS.length);
  const estilos: Record<string, (a: Azar) => Golpe> = {
    flojo: (a) => ({ zona: zona(a), fuerza: 1 }),
    fuerte: (a) => ({ zona: zona(a), fuerza: 5 }),
    variado: (a) => ({ zona: zona(a), fuerza: (1 + a.entero(5)) as Fuerza }),
  };
  for (const [nombre, como] of Object.entries(estilos)) {
    const cuenta = new Map<number, number>();
    for (let s = 0; s < 3000; s++) { const n = abrir(s, como); cuenta.set(n, (cuenta.get(n) ?? 0) + 1); }
    const orden = [...cuenta].sort((x, y) => x[0] - y[0]);
    console.log(nombre, orden.map(([n, c]) => `${n}:${Math.round(c / 30)}%`).join(' '));
    assert.ok(orden[0]![0] >= REGLAS.golpesMin && orden.at(-1)![0] <= REGLAS.golpesMax);
    assert.ok(orden.length >= 5, 'hay variedad');
    assert.ok(Math.max(...cuenta.values()) < 3000 * 0.45, 'ningún número domina');
  }
});

test('dar en la veta abre antes y castiga menos', () => {
  let veta = 0, sana = 0;
  for (let s = 0; s < 400; s++) {
    const p = eterna(s), buena = zonas(p, 2)[0]!, mala = zonas(p, 0)[0]!;
    assert.ok(buena !== undefined && mala !== undefined);
    const contar = (z: number): number => { let e = ESTADO_INICIAL; while (!e.abierta) e = golpear(p, e, { zona: z, fuerza: 2 }).estado; return e.golpes.length; };
    veta += contar(buena); sana += contar(mala);
    for (const fuerza of [2, 3, 4, 5] as Fuerza[]) assert.ok(golpear(p, ESTADO_INICIAL, { zona: buena, fuerza }).estado.castigo < golpear(p, ESTADO_INICIAL, { zona: mala, fuerza }).estado.castigo);
  }
  assert.ok(veta < sana * 0.8, `${veta} contra ${sana}`);
});

test('una piedra terminada ya no cambia', () => {
  const p = eterna(7), e = repetir(p, Array.from({ length: 20 }, () => ({ zona: 3, fuerza: 5 as Fuerza })));
  assert.ok(e.abierta); assert.equal(progresoDe(p, e), 1);
  assert.equal(golpear(p, e, { zona: 1, fuerza: 5 }).estado, e);
  const q = { ...crearPiedra(7, { fisura: null }), aguante: 40, dureza: 600 }, r = repetir(q, Array.from({ length: 6 }, (_, i) => ({ zona: zonas(q, 0)[i]!, fuerza: 5 as Fuerza })));
  assert.equal(r.rota, 'castigo'); assert.equal(golpear(q, r, { zona: 1, fuerza: 5 }).estado, r); assert.equal(valorDe(q, r), 0);
});

test('el primer golpe nunca termina la piedra', () => {
  for (let s = 0; s < 1500; s++) { const p = crearPiedra(s); for (const z of [zonas(p, 0)[0]!, zonas(p, 2)[0]!]) assert.ok(!terminada(golpear(p, ESTADO_INICIAL, { zona: z, fuerza: 5 }).estado)); }
});

const NORMAL = { mina: 'cantera', recubrimiento: 'normal', interior: 'normal', anomalia: 'normal', fisura: null } as const;
test('la dificultad es la del plan (sin mala suerte)', () => {
  const casos: [string, object, number, number][] = [['normal', NORMAL, 58, 79], ['rara', { ...NORMAL, recubrimiento: 'vetas-de-oro' }, 36, 59], ['muy rara', { ...NORMAL, interior: 'galaxia' }, 18, 37], ['casi imposible', { ...NORMAL, anomalia: 'agujero-negro' }, 5, 17]];
  for (const [n, fijos, atento, experto] of casos) {
    const a = resumen(ATENTO, 4000, fijos), e = resumen(EXPERTO, 4000, fijos);
    console.log(`${n}: atento ${a.abiertas} % (${a.golpes} golpes), experto ${e.abiertas} % (${e.golpes} golpes)`);
    assert.ok(Math.abs(a.abiertas - atento) <= 4 && Math.abs(e.abiertas - experto) <= 4, `${n}: ${a.abiertas} y ${e.abiertas}`);
  }
  assert.ok(resumen(CIEGO, 3000, NORMAL).abiertas < 40, 'golpear sin mirar sale mal');
});

test('mirar los avisos compensa', () => {
  const f = { mina: 'cantera', recubrimiento: 'normal', interior: 'normal', anomalia: 'normal' };
  const terco = resumen(ATENTO, 4000, f), lee = resumen(conExperiencia(ATENTO, 8000, f), 4000, f);
  console.log(`siempre abre: cobra ${terco.valor}; lee los avisos: cobra ${lee.valor} y vende el ${lee.vendidas} %`);
  assert.ok(lee.valor > terco.valor * 1.06 && lee.vendidas > 15 && lee.vendidas < 60);
  for (const n of [1, 2, 3, 4, 5]) assert.ok(resumen({ ...ATENTO, vende: (_l, _q, g) => g >= n }, 4000, f).valor < lee.valor, `dar siempre ${n} golpes no puede ser lo mejor`);
});

test('unas 3 de cada 20 tienen fisura, y solo rompe a partir del segundo golpe', () => {
  let n = 0;
  for (let s = 0; s < 8000; s++) if (crearPiedra(s).fisura) n++;
  assert.ok(Math.abs(n / 8000 - 0.15) < 0.015, String(n));
  const p: Piedra = { ...eterna(3), fisura: { en: 34, normal: [1, 0, 0] } };
  let e: Estado = ESTADO_INICIAL; while (!terminada(e)) e = golpear(p, e, { zona: zonas(p, 2)[0]!, fuerza: 3 }).estado;
  assert.equal(e.rota, 'fisura'); assert.ok(e.golpes.length >= 2);
});

test('cada temperamento avisa a su manera y ninguno calla del todo antes de romperse', () => {
  const cuenta: Record<string, number> = {};
  for (let s = 0; s < 3000; s++) { const t = crearPiedra(s).temperamento; cuenta[t] = (cuenta[t] ?? 0) + 1; }
  for (const t of TEMPERAMENTOS) assert.ok(cuenta[t.id]! > 90, JSON.stringify(cuenta));
  const queja = (t: string, parte: number): number => { const p = { ...crearPiedra(5, { ...NORMAL, temperamento: t }), aguante: 1000 }; return avisosDe(p, { ...ESTADO_INICIAL, golpes: [{ zona: 1, fuerza: 1 }], castigo: parte * 1000 }).queja; };
  assert.ok(queja('chillona', 0.2) > queja('terca', 0.2) && queja('terca', 0.7) > queja('traicionera', 0.7));
  for (const t of ['terca', 'chillona', 'traicionera', 'hueca', 'rebotona']) { assert.ok(queja(t, 0.95) > 0.3, t); assert.ok(queja(t, 0.95) > queja(t, 0.5)); }
});

test('el valor sube con cada golpe y salta al abrirse', () => {
  for (let s = 0; s < 1500; s++) {
    const p = eterna(s), a = new Azar(s, 'v'); let e = ESTADO_INICIAL, v = 0;
    assert.equal(valorDe(p, e), 0);
    while (!e.abierta) {
      e = golpear(p, e, { zona: a.entero(162), fuerza: (1 + a.entero(5)) as Fuerza }).estado;
      const n = valorDe(p, e); assert.ok(n > v, `piedra ${s}: ${v} y luego ${n}`); if (e.abierta && !temperamentoDe(p).corazones) assert.ok(n > v * 1.6, `${s}`); v = n;
    }
  }
  assert.ok(sufridoDe(crearPiedra(1), ESTADO_INICIAL) === 0);
});

test('las zonas aguantan pequeñas diferencias de redondeo', () => {
  const a = new Azar(1, 'z');
  let distintas = 0;
  for (let i = 0; i < 2000; i++) {
    const [x, y, z] = a.direccion();
    if (zonaDe(x, y, z) !== zonaDe(x + 1e-9, y - 1e-9, z + 1e-9)) distintas++;
  }
  assert.ok(distintas < 3);
});

test('las rarezas y las minas salen con la frecuencia del plan', () => {
  const n = 40000, capas: Record<string, number> = {}, minas: Record<string, number> = {}; let algo = 0, diez = 0;
  for (let s = 0; s < n; s++) {
    const p = crearPiedra(s); minas[p.mina] = (minas[p.mina] ?? 0) + 1;
    const q = crearPiedra(s, { mina: 'cantera' }), t = todasDe(q); if (t.length) algo++;
    if (t.reduce((v, m) => v * VALOR.porRareza[m.rareza]!, 1) >= 10) diez++;
    for (const c of CAPAS) { const r = mutacion(c, q[c]).rareza; capas[r] = (capas[r] ?? 0) + 1; }
  }
  const parte = (r: string): number => ((capas[r] ?? 0) / n / 3) * 100;
  for (const [r, x, m] of [['normal', 80, 0.6], ['poco-rara', 14, 0.5], ['rara', 5, 0.3], ['muy-rara', 0.95, 0.15], ['casi-imposible', 0.05, 0.03]] as const) assert.ok(Math.abs(parte(r) - x) < m, `${r}: ${parte(r)}`);
  const deRareza = (r: string): number => MINAS.filter((m) => m.rareza === r).reduce((v, m) => v + (minas[m.id] ?? 0), 0);
  for (const [r, x, d] of [['comun', 60, 1], ['poco-rara', 27, 1], ['rara', 10, 0.6], ['muy-rara', 2.8, 0.4], ['extrema', 0.2, 0.1]] as const) assert.ok(Math.abs((deRareza(r) / n) * 100 - x) < d, `${r}: ${deRareza(r)}`);
  assert.equal(Object.keys(minas).length, 20, 'salen las 20');
  assert.ok(Math.abs(n / algo - 2) < 0.1, `algo raro: 1 de ${n / algo}`); assert.ok(Math.abs(n / diez - 32) < 5, `diez veces: 1 de ${n / diez}`);
});

test('son 75 mutaciones, 25 por capa, y todas salen', () => {
  for (const c of CAPAS) {
    assert.deepEqual(RAREZAS.map((r) => LISTAS[c].filter((m) => m.rareza === r).length), [1, 10, 8, 5, 2]);
    // Las de antes no se mueven de sitio: hay piedras prometidas que se sortean solo entre ellas.
    assert.deepEqual(RAREZAS.map((r) => LISTAS[c].slice(0, OCHO_MUTACIONES + 1).filter((m) => m.rareza === r).length), [1, 3, 2, 2, 1]);
    for (const m of LISTAS[c].slice(1)) assert.ok(m.titulo && m.nombre && m.paletas.length && m.paletas.every((x) => PALETAS_MUTACION[x]) && m.sonido !== 'ninguno', m.id);
  }
  const vistas = new Set<string>(); for (let s = 0; s < 60000; s++) for (const m of todasDe(crearPiedra(s))) vistas.add(m.id);
  assert.equal([...vistas].filter((x) => !esInventada(x)).length, 75);
});

test('cada mina cumple lo que promete', () => {
  const nivel = (c: typeof CAPAS[number], id: string): number => RAREZAS.indexOf(mutacion(c, id).rareza);
  for (let s = 0; s < 1500; s++) {
    assert.ok(['grande', 'enorme', 'gigante'].includes(crearPiedra(s, { mina: 'naica' }).tamano));
    assert.ok(nivel('recubrimiento', crearPiedra(s, { mina: 'fosa' }).recubrimiento) >= 2);
    const luna = crearPiedra(s, { mina: 'luna' }); assert.ok(CAPAS.some((c) => nivel(c, luna[c]) >= 3)); assert.equal(luna.roca, 'luna');
  }
  const precio = (mina: string): number => crearPiedra(1, { mina, tamano: 'mediana' }).precio;
  assert.equal(precio('cantera'), VALOR.precio); assert.ok(precio('artigas') > precio('cantera') && precio('fosa') > precio('artigas') && precio('luna') > precio('fosa'));
  const p = { ...eterna(3), mina: 'fosa' }, q = { ...p, mina: 'cantera' }, g = { zona: 4, fuerza: 2 as Fuerza };
  assert.ok(golpear(p, ESTADO_INICIAL, g).estado.castigo > golpear(q, ESTADO_INICIAL, g).estado.castigo, 'la presión también castiga');
  assert.equal(MINAS.reduce((s, m) => s + m.peso, 0), 1000);
});

test('las 20 minas: su dificultad y su premio', () => {
  assert.deepEqual(['comun', 'poco-rara', 'rara', 'muy-rara', 'extrema'].map((r) => MINAS.filter((m) => m.rareza === r).length), [6, 6, 4, 3, 1]);
  const ids = MINERALES.map((m) => m.id); for (const m of MINAS) { for (const x of m.minerales) assert.ok(ids.includes(x), x); for (const x of m.formas) assert.ok(FORMAS.some((f) => f.id === x), x); for (const x of m.rocas) assert.ok(rocaDe(x), x); if (m.minerales.length) assert.ok(m.minerales.some((x) => ids.indexOf(x) < 20), `${m.id}: alguno sale sin desbloquear nada`); }
  const de = (mina: string, n = 1500): Piedra[] => Array.from({ length: n }, (_, s) => crearPiedra(s, { mina })), nivel = (p: Piedra, c: typeof CAPAS[number]): number => RAREZAS.indexOf(mutacion(c, p[c]).rareza), parte = (l: Piedra[], f: (p: Piedra) => boolean): number => l.filter(f).length / l.length, c = de('cantera');
  assert.ok(de('muzo').every((p) => nivel(p, 'interior') > 0)); assert.ok(de('crater').every((p) => nivel(p, 'anomalia') > 0));
  for (const p of de('tsumeb')) { assert.ok(CAPAS.filter((x) => nivel(p, x) >= 2).length >= 2); const t = temperamentoDe(p); assert.ok(p.segundo ? p.segundo !== p.temperamento && t.nombre.includes(' y ') : p.temperamento === 'caprichosa', 'siempre dos caracteres'); }
  assert.ok(parte(de('panasqueira'), (p) => p.recubrimiento === 'vetas-de-oro') > 3 * parte(c, (p) => p.recubrimiento === 'vetas-de-oro'));
  assert.ok(parte(de('idar'), (p) => nivel(p, 'interior') > 0) > 1.7 * parte(c, (p) => nivel(p, 'interior') > 0)); assert.ok(parte(de('midelt'), (p) => nivel(p, 'recubrimiento') > 0) > 1.7 * parte(c, (p) => nivel(p, 'recubrimiento') > 0));
  assert.ok(parte(de('ilakaka'), (p) => nivel(p, 'interior') >= 2) > 2 * parte(c, (p) => nivel(p, 'interior') >= 2)); assert.ok(parte(de('muzo'), (p) => p.fisura !== null) > 1.6 * parte(c, (p) => p.fisura !== null));
  assert.ok(de('dalnegorsk').every((p) => minaDe('dalnegorsk').formas.includes(p.forma))); assert.ok(Math.abs(parte(de('kimberley', 6000), (p) => p.diamante === true) - 1 / 12) < 0.015); assert.ok(!c.some((p) => p.diamante));
  const abierta: Estado = { ...ESTADO_INICIAL, abierta: true, golpes: [{ zona: 1, fuerza: 2 }] }, k = crearPiedra(5, { mina: 'kimberley' }); assert.ok(valorDe({ ...k, diamante: true }, abierta) > 7 * valorDe({ ...k, diamante: undefined } as Piedra, abierta));
  const rubi = { ...eterna(5), mina: 'mogok' }, entera = valorDe(rubi, { ...abierta, apertura: rubi.dureza }), casi = valorDe(rubi, { ...ESTADO_INICIAL, apertura: rubi.dureza - 1, golpes: abierta.golpes }); assert.ok(entera > 2.5 * casi, 'el triple solo entera');
  const en = (mina: string, fs: Fuerza[], s = 5): Estado => fs.reduce((e, fuerza, i) => golpear({ ...eterna(s), mina }, e, { zona: i * 40, fuerza }).estado, ESTADO_INICIAL);
  assert.ok(en('mogok', [4, 4]).castigo > en('cantera', [4, 4]).castigo); assert.equal(en('mogok', [4, 2, 4]).castigo, en('cantera', [4, 2, 4]).castigo);
  assert.ok(en('chamonix', [2, 5]).castigo > en('cantera', [2, 5]).castigo); assert.equal(en('chamonix', [2, 3]).castigo, en('cantera', [2, 3]).castigo);
  assert.ok(golpear({ ...eterna(5), mina: 'panasqueira', temperamento: 'terca' }, ESTADO_INICIAL, { zona: 4, fuerza: 2 }).rebota); assert.ok(!golpear({ ...eterna(5), mina: 'panasqueira', temperamento: 'terca' }, ESTADO_INICIAL, { zona: 4, fuerza: 3 }).rebota);
  const x = { ...eterna(5), mina: 'crater' }; let movidos = 0; for (let z = 0; z < 162; z++) { const d = dondeCae({ ...x, semilla: z }, ESTADO_INICIAL, z); if (d !== z) { movidos++; assert.ok(VECINAS[z]!.includes(d)); } } assert.ok(movidos > 45 && movidos < 100, String(movidos));
  const vaiven = de('ouro-preto').map((p, i) => p.aguante / c[i]!.aguante); assert.ok(Math.min(...vaiven) < 0.7 && Math.max(...vaiven) > 1.35, 'aguante muy variable');
});

test('lo raro asoma a destiempo, del segundo golpe al último, y el precio salta entonces', () => {
  const cuando: Record<string, number[]> = { recubrimiento: [], interior: [], anomalia: [] };
  let saltos = 0;
  for (let s = 0; s < 1200; s++) {
    const p: Piedra = { ...eterna(s), recubrimiento: 'vetas-de-oro', interior: 'galaxia', anomalia: 'latido' }, a = new Azar(s, 'x'); let e = ESTADO_INICIAL;
    while (!e.abierta) {
      const antes = e; e = golpear(p, e, { zona: a.entero(162), fuerza: (1 + a.entero(5)) as Fuerza }).estado;
      const nuevas = vistasDe(p, e).filter((m) => !asomada(p, antes, m.capa));
      for (const m of nuevas) cuando[m.capa]!.push(e.abierta ? 99 : e.golpes.length);
      assert.ok(vistasDe(p, antes).every((m) => asomada(p, e, m.capa)), 'lo visto no se olvida');
      if (nuevas.length) { saltos++; const n = e.golpes.length; assert.ok(valorDe(p, e) - n > (valorDe({ ...p, recubrimiento: 'normal', interior: 'normal', anomalia: 'normal' }, e) - n) * 2.85); }
      if (antes === ESTADO_INICIAL) assert.equal(nuevas.length, 0, 'nunca en el primer golpe');
    }
    assert.equal(vistasDe(p, e).length, 3, 'al abrirse se ve todo');
  }
  for (const c of CAPAS) { const l = cuando[c]!; assert.ok(l.includes(2), `${c} puede salir en el segundo`); assert.ok(new Set(l).size > 6, `${c} varía`); }
  assert.ok(cuando.interior!.filter((x) => x === 99).length > 300 && cuando.anomalia!.includes(99), 'y también solo al abrirse'); assert.ok(saltos > 2000);
  const p = { ...eterna(1), recubrimiento: 'normal', interior: 'normal', anomalia: 'normal' }; assert.deepEqual(vistasDe(p, repetir(p, [{ zona: 1, fuerza: 3 }, { zona: 2, fuerza: 3 }])), []);
});

test('más rara, menos aguante y avisos más confusos', () => {
  const de = (s: number, anomalia: string): Piedra => crearPiedra(s, { ...NORMAL, anomalia }), fallo = (s: number, x: string): number => { const p = { ...de(s, x), aguante: 1000, temperamento: 'rebotona' }, e: Estado = { ...ESTADO_INICIAL, golpes: [{ zona: 1, fuerza: 1 }], castigo: 500 }; return Math.abs(avisosDe(p, e).queja - 0.42); };
  let a = 0, b = 0, c = 0, d = 0;
  for (let s = 0; s < 300; s++) { const l = ['normal', 'tibia', 'flotante', 'latido', 'agujero-negro'].map((x) => de(s, x).aguante); assert.deepEqual([...l].sort((x, y) => y - x), l); a += fallo(s, 'normal'); b += fallo(s, 'tibia'); c += fallo(s, 'flotante'); d += fallo(s, 'latido'); }
  assert.ok(a < 0.01 && a < b && b < c && c < d, `${a} ${b} ${c} ${d}`);
});

test('hueca, rebotona y mentirosa hacen lo que dicen', () => {
  for (let s = 0; s < 200; s++) {
    const de = (temperamento: string): Piedra => crearPiedra(s, { ...NORMAL, temperamento }), terca = de('chillona'), h = de('hueca'), r = de('rebotona');
    assert.ok(h.dureza < terca.dureza * 0.62 && h.aguante < terca.aguante * 0.5);
    const z = zonas(r, 2)[0]!, flojo = golpear(r, ESTADO_INICIAL, { zona: z, fuerza: 2 }), fuerte = golpear(r, ESTADO_INICIAL, { zona: z, fuerza: 3 });
    assert.ok(flojo.rebota && !fuerte.rebota && fuerte.estado.apertura > flojo.estado.apertura * 5); assert.ok(!golpear(terca, ESTADO_INICIAL, { zona: z, fuerza: 1 }).rebota);
    const m: Piedra = { ...de('mentirosa'), segundo: '', dureza: 1000, aguante: 1000 }, en = (apertura: number, castigo: number, oido = 0) => avisosDe(m, { ...ESTADO_INICIAL, golpes: [{ zona: 1, fuerza: 1 }], apertura, castigo }, { ...SIN_MEJORAS, oido });
    assert.ok(en(50, 50).luz > 0.8 && en(50, 50).queja > 0.8 && en(950, 950).luz < 0.2 && en(950, 950).queja < 0.2, 'lo contrario'); assert.ok(en(950, 950, 30).luz > 0.8, 'con buen oído se le pilla');
  }
});

test('los nombres concuerdan', () => {
  const n = (f: object) => nombreDe(crearPiedra(1, { ...NORMAL, ...f }));
  assert.equal(n({ mineral: 'citrino', tamano: 'pequena', recubrimiento: 'cristales-brillantes' }).titulo, 'Citrino pequeño');
  assert.equal(n({ mineral: 'amatista', interior: 'galaxia' }).detalle, 'con una galaxia dentro');
  assert.equal(n({ mineral: 'citrino', recubrimiento: 'cristales-brillantes', interior: 'neblinosa', anomalia: 'tibia', mina: 'naica' }).detalle, 'de Naica, neblinoso, tibio y cubierto de cristales brillantes');
  assert.equal(n({ mineral: 'amatista', recubrimiento: 'vetas-de-oro', interior: 'bicolor', anomalia: 'latido' }).detalle, 'bicolor, con vetas de oro y con latido');
  assert.equal(n({ mineral: 'amatista' }).detalle, '');
});

test('las reglas no usan funciones que cambian según el navegador', () => {
  const dir = new URL('../src/reglas/', import.meta.url);
  for (const f of readdirSync(dir)) {
    const texto = readFileSync(new URL(f, dir), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(texto, /Math\.(random|sin|cos|tan|a?sinh?|a?cosh?|atan2?|exp|log\w*|pow|cbrt|hypot)|\*\*|Date|performance/, f);
  }
});

test('cada mutación tiene su propia voz', () => {
  const pedidas = CAPAS.flatMap((c) => LISTAS[c].slice(1).map((m) => m.sonido));
  assert.equal(new Set(pedidas).size, 75);
  for (const s of pedidas) assert.equal(typeof VOCES[s], 'function', s);
});
