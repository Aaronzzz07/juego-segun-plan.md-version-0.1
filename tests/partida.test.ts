import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PARTIDA, VERSION_JUEGO } from '../src/config.ts';
import { CINCO_MINAS } from '../src/datos/minas.ts';
import { LIBRES, MINERALES, desbloqueadosCon } from '../src/datos/minerales.ts';
import { SEIS_CARACTERES, FORMAS } from '../src/datos/rasgos.ts';
import { avisosDe } from '../src/reglas/avisos.ts';
import { Azar } from '../src/reglas/azar.ts';
import { ESTADO_INICIAL, type Fuerza, golpear } from '../src/reglas/golpe.ts';
import { MEJORAS, SIN_MEJORAS, efecto } from '../src/reglas/mejoras.ts';
import { type Partida, arruinada, comprar, costeMejora, estanteAhora, estanteDe, golpeEnMesa, leerPartida, masBarata, mejorar, nuevaPartida, pasarTanda, pegaMejora, piedraEnMesa, vender } from '../src/reglas/partida.ts';
import { crearPiedra, debilidad, redondear } from '../src/reglas/piedra.ts';
import { valorDe } from '../src/reglas/valor.ts';
import { ZONAS } from '../src/reglas/zonas.ts';
import { ATENTO, type Carrera, EXPERTO, aprende, partidaEntera, siempreIgual } from './jugadores.ts';

const rica = (s = 1, dinero = 1e6): Partida => ({ ...nuevaPartida(s), dinero });
const zona = (p: Partida, k: 0 | 1 | 2): number => { const x = piedraEnMesa(p)!; return ZONAS.findIndex((_, i) => debilidad(x, i) === k); };

test('el estante trae 12 piedras y son siempre las mismas', () => {
  const e = estanteDe(77, 3);
  assert.equal(e.length, 12); assert.equal(new Set(e.map((p) => p.semilla)).size, 12);
  assert.deepEqual(e.map((p) => p.semilla), estanteDe(77, 3).map((p) => p.semilla));
  assert.notDeepEqual(e.map((p) => p.semilla), estanteDe(77, 4).map((p) => p.semilla));
});

test('cada tanda cuesta 1,5 veces más y aguanta algo menos, sin cambiar nada más', () => {
  for (let s = 0; s < 200; s++) {
    const a = crearPiedra(s), b = crearPiedra(s, {}, 2), z = crearPiedra(s, {}, 12);
    assert.ok(Math.abs(b.precio / a.precio - 1.5) < 0.06, `${a.precio} ${b.precio}`); assert.ok(b.aguante < a.aguante && z.aguante < b.aguante);
    assert.deepEqual({ ...z, aguante: 0, tanda: 0, precio: 0 }, { ...a, aguante: 0, tanda: 0, precio: 0 });
  }
  assert.deepEqual([152.6, 996, 1238, 5767, 57665].map(redondear), [155, 995, 1250, 5750, 57500]);
});

test('se empieza con dinero para cinco piedras', () => {
  let suma = 0; for (let s = 0; s < 4000; s++) suma += crearPiedra(s).precio;
  const n = PARTIDA.dinero / (suma / 4000); assert.ok(n > 4.6 && n < 5.4, String(n));
});

test('comprar cobra el precio y vacía el hueco', () => {
  const p = nuevaPartida(5), e = estanteDe(5, 1), q = comprar(p, 4);
  assert.equal(q.dinero, p.dinero - e[4]!.precio); assert.deepEqual(q.compradas, [4]); assert.equal(piedraEnMesa(q), e[4]);
  assert.equal(comprar(q, 5), q, 'con una en la mesa no se compra otra');
  assert.equal(comprar({ ...p, dinero: 1 }, 4).mesa, null, 'sin dinero no se compra');
  assert.equal(comprar({ ...p, compradas: [4] }, 4).mesa, null, 'no se compra dos veces');
});

test('vender paga lo que marca el botón; romper no devuelve nada', () => {
  let ventas = 0, roturas = 0;
  for (let s = 0; s < 400; s++) {
    const a = new Azar(s, 'x'); let p = comprar(rica(s), 0); const piedra = piedraEnMesa(p)!, tras = p.dinero;
    for (;;) {
      const r = golpeEnMesa(p, { zona: a.entero(162), fuerza: (1 + a.entero(5)) as Fuerza }); p = r.partida;
      if (r.estado.rota) { roturas++; assert.equal(p.mesa, null); assert.equal(p.dinero, tras); assert.equal(p.cuenta.rotas, 1); assert.equal(vender(p), p); break; }
      if (r.estado.abierta || r.estado.golpes.length === 4) { ventas++; const v = valorDe(piedra, r.estado); p = vender(p); assert.equal(p.dinero, tras + v); assert.equal(p.cuenta.mejor, v); assert.equal(p.cuenta.abiertas + p.cuenta.vendidas, 1); break; }
    }
  }
  assert.ok(ventas > 100 && roturas > 50);
});

test('al gastar las 12 llega la tanda siguiente', () => {
  let p = rica(9);
  for (let i = 0; i < 12; i++) { assert.equal(p.tanda, 1); p = comprar(p, i); p = vender(golpeEnMesa(p, { zona: zona(p, 2), fuerza: 1 }).partida); }
  assert.equal(p.tanda, 2); assert.deepEqual(p.compradas, []); assert.equal(pasarTanda(p).tanda, 3);
});

test('la ruina llega cuando no se puede pagar ninguna, ni aquí ni en la tanda siguiente', () => {
  for (let s = 0; s < 300; s++) {
    const p = nuevaPartida(s), { aqui, luego } = masBarata(p), m = Math.min(aqui, luego);
    assert.ok(!arruinada({ ...p, dinero: m })); assert.ok(arruinada({ ...p, dinero: m - 1 })); assert.ok(!arruinada({ ...comprar(rica(s), 0), dinero: 0 }), 'con una piedra en la mesa aún hay esperanza');
  }
});

test('cada mejora cuesta más y añade menos, pero siempre añade', () => {
  let p = rica(3, 1e12);
  for (const m of MEJORAS) {
    let coste = 0, antes = 0, salto = Infinity;
    for (let i = 1; i <= 30; i++) {
      const c = costeMejora(p, m), q = mejorar(p, m), d = efecto(m, i) - antes;
      assert.ok(c > coste); assert.equal(q.dinero, p.dinero - c); assert.equal(q.mejoras[m], i); assert.ok(d > 0 && d < salto);
      coste = c; antes = efecto(m, i); salto = d; p = q;
    }
  }
  const justo = nuevaPartida(3), c = costeMejora(justo, 'pulso');
  assert.equal(pegaMejora({ ...justo, dinero: c - 1 }, 'pulso'), 'dinero');
  assert.equal(pegaMejora({ ...justo, dinero: c + 1 }, 'pulso'), 'piedra', 'una mejora nunca te arruina');
});

test('las mejoras hacen lo que dicen', () => {
  for (let s = 0; s < 200; s++) {
    const p = crearPiedra(s, { fisura: null, temperamento: 'chillona' }), en = (k: number): number => ZONAS.findIndex((_, i) => debilidad(p, i) === k), da = (k: number, m = SIN_MEJORAS) => golpear(p, ESTADO_INICIAL, { zona: en(k), fuerza: 3 }, m).estado;
    assert.ok(da(0, { ...SIN_MEJORAS, martillo: 3 }).apertura > da(0).apertura); assert.equal(da(0, { ...SIN_MEJORAS, martillo: 3 }).castigo, da(0).castigo);
    assert.ok(da(0, { ...SIN_MEJORAS, pulso: 3 }).castigo < da(0).castigo); assert.equal(da(2, { ...SIN_MEJORAS, pulso: 3 }).castigo, da(2).castigo, 'en la veta no cambia nada');
    assert.deepEqual(da(0, { ...SIN_MEJORAS, oido: 5 }), da(0));
  }
  const queja = (t: string, parte: number, oido: number): number => { const p = { ...crearPiedra(5, { mina: 'cantera', recubrimiento: 'normal', interior: 'normal', anomalia: 'normal', temperamento: t }), aguante: 1000 }; return avisosDe(p, { ...ESTADO_INICIAL, golpes: [{ zona: 1, fuerza: 1 }], castigo: parte * 1000 }, { ...SIN_MEJORAS, oido }).queja; };
  assert.ok(queja('traicionera', 0.9, 4) > queja('traicionera', 0.9, 0) + 0.2, 'se oye a la que calla'); assert.ok(queja('chillona', 0.1, 4) < queja('chillona', 0.1, 0) - 0.2, 'se calma la que exagera');
});

test('la partida se guarda y se recupera igual', () => {
  let p = comprar(mejorar(nuevaPartida(21), 'oido'), 2); p = golpeEnMesa(p, { zona: zona(p, 2), fuerza: 1 }).partida;
  assert.deepEqual(leerPartida(JSON.stringify(p)), p); assert.deepEqual(leerPartida(JSON.stringify(nuevaPartida(3))), nuevaPartida(3));
  for (const mala of [null, '', '{', '{}', '[]', '7', JSON.stringify({ ...p, dinero: -5 }), JSON.stringify({ ...p, dinero: 1.5 }), JSON.stringify({ ...p, compradas: [2, 2] }), JSON.stringify({ ...p, compradas: [99] }), JSON.stringify({ ...p, mejoras: {} }), JSON.stringify({ ...p, mesa: { hueco: 7, golpes: [], precio: 5 } }), JSON.stringify({ ...p, mesa: { hueco: 2, golpes: [] } }), JSON.stringify({ ...p, mesa: { hueco: 2, golpes: [{ zona: 900, fuerza: 9 }], precio: 5 } })]) assert.equal(leerPartida(mala), null, String(mala));
});

test('si el juego se actualiza a media piedra, se devuelve su dinero', () => {
  const p = comprar(nuevaPartida(8), 3), l = leerPartida(JSON.stringify({ ...p, version: '0.0.1' }))!;
  assert.equal(l.dinero, PARTIDA.dinero); assert.equal(l.mesa, null); assert.deepEqual(l.compradas, []); assert.equal(l.version, VERSION_JUEGO);
  // Una partida de la 0.3: no apuntaba el precio y todas las piedras eran de la cantera.
  for (let s = 0; s < 60; s++) {
    const tanda = 1 + (s % 6), vieja = crearPiedra(estanteDe(s, tanda)[4]!.semilla, { mina: 'cantera' }, tanda);
    const g = { ...nuevaPartida(s), version: '0.3.0', dinero: 5000, tanda, compradas: [0, 4], mejoras: { martillo: 2, pulso: 1, oido: 3 }, mesa: { hueco: 4, golpes: [{ zona: 5, fuerza: 3 }] } }, q = leerPartida(JSON.stringify(g))!;
    assert.equal(q.dinero, 5000 + vieja.precio, 'se devuelve lo que costó'); assert.equal(q.tanda, tanda); assert.deepEqual(q.mejoras, g.mejoras); assert.deepEqual(q.compradas, [0]); assert.equal(q.mesa, null);
  }
});

test('actualizar el juego no arruina a nadie, ni salva a quien ya lo estaba', () => {
  let ayudas = 0;
  for (let s = 0; s < 1500; s++) for (const tanda of [1, 3]) {
    const antes = Math.min(...[tanda, tanda + 1].flatMap((t) => estanteDe(s, t).filter((_, i) => t !== tanda || i > 8).map((x) => crearPiedra(x.semilla, { mina: 'cantera' }, t).precio)));
    const g = { ...nuevaPartida(s), version: '0.3.0', tanda, compradas: [0, 1, 2, 3, 4, 5, 6, 7, 8] }, q = leerPartida(JSON.stringify({ ...g, dinero: antes }))!;
    assert.ok(!arruinada(q)); if (q.dinero > antes) ayudas++;
    assert.equal(leerPartida(JSON.stringify({ ...g, dinero: antes - 1 }))!.dinero, antes - 1);
  }
  assert.ok(ayudas > 0);
});

test('pasar de la 0.7.1 a las 20 minas no arruina a nadie ni regala nada', () => {
  const viejas = (s: number, t: number): number[] => estanteDe(s, t, 3).map((x) => crearPiedra(x.semilla, {}, t, { minerales: 30, formas: 12, mutaciones: 8, inventadas: 0, minas: CINCO_MINAS, caracteres: SEIS_CARACTERES }).precio); let ayudas = 0;
  for (let s = 0; s < 1200; s++) {
    const antes = Math.min(...viejas(s, 2).slice(9), ...viejas(s, 3)), g = { ...nuevaPartida(s), desbloqueados: 3, version: '0.7.1', tanda: 2, compradas: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
    const q = leerPartida(JSON.stringify({ ...g, dinero: antes }), 3)!; assert.ok(!arruinada(q)); if (q.dinero > antes) ayudas++;
    assert.equal(leerPartida(JSON.stringify({ ...g, dinero: antes - 1 }), 3)!.dinero, antes - 1);
  }
  assert.ok(ayudas > 0);
});

test('cada partida dura lo que pide el plan y todas acaban en ruina', () => {
  const js: [string, Carrera, number, number][] = [
    ['da siempre 3 golpes', siempreIgual({ ...ATENTO, vende: (_l, _q, g) => g >= 3 }), 1, 2], ['quiere abrirlas todas', siempreIgual(ATENTO), 1, 4],
    ['lee mal', aprende({ ...ATENTO, veta: 480, cerca: 260, fuera: 3 }), 2, 4], ['lee bien', aprende(ATENTO), 3, 8], ['experto', aprende(EXPERTO), 9, 13],
  ];
  const piedras: number[] = [];
  for (const [n, j, min, max] of js) {
    const v = Array.from({ length: n.startsWith('quiere') ? 500 : 140 }, (_, s) => partidaEntera(j, s, { prudencia: 4, reserva: 6 })), med = (f: (x: typeof v[0]) => number): number => v.map(f).sort((a, b) => a - b)[v.length / 2]!;
    const t = med((x) => x.tanda), m = med((x) => x.piedras); piedras.push(m);
    console.log(`${n}: tanda ${t}, ${m} piedras`);
    assert.ok(t >= min && t <= max, `${n}: ${t}`); assert.ok(v.every((x) => arruinada(x.partida)), 'nadie se libra de la ruina');
  }
  assert.ok(piedras[0]! < piedras[2]! && piedras[2]! < piedras[3]! && piedras[3]! < piedras[4]!, 'saber leerlas alarga la partida');
});

test('20 minerales desde el principio y 10 con el museo, sin que cambie lo que se gana de media', () => {
  assert.equal(MINERALES.length, 30); assert.equal(LIBRES, 20); assert.equal(FORMAS.length, 12);
  assert.ok(MINERALES.slice(0, LIBRES).every((m) => !m.nivel)); assert.ok(MINERALES.slice(LIBRES).every((m, i, l) => m.nivel! >= (l[i - 1]?.nivel ?? 1)), 'por orden de nivel');
  assert.equal(desbloqueadosCon(0), 0); assert.equal(desbloqueadosCon(99), 10); for (let n = 1; n <= 7; n++) assert.ok(desbloqueadosCon(n) > desbloqueadosCon(n - 1), `el nivel ${n} trae algo`);
  for (let n = 0; n <= 10; n++) { const l = MINERALES.slice(0, LIBRES + n), media = l.reduce((s, m) => s + m.valor, 0) / l.length; assert.ok(Math.abs(media - 1) < 0.025, `con ${n}: ${media}`); }
  for (const m of MINERALES) assert.ok(m.valor >= 0.5 && m.valor <= 2, m.id);
  const ids = MINERALES.flatMap((m) => m.paletas.map((p) => p.id)); assert.equal(new Set(ids).size, 120);
});

test('en la tienda solo sale lo desbloqueado, y desbloquear no cambia los precios', () => {
  for (const nivel of [0, 1, 4, 9]) {
    const hay = new Set(MINERALES.filter((m) => !m.nivel || m.nivel <= nivel).map((m) => m.id)), salen = new Set<string>(), formas = new Set<string>();
    for (let s = 0; s < 150; s++) { const p = nuevaPartida(s, 'dinero', nivel); for (const x of estanteAhora(p)) { assert.ok(hay.has(x.mineral), x.mineral); salen.add(x.mineral); formas.add(x.forma); } assert.deepEqual(estanteAhora(p).map((x) => x.precio), estanteDe(s, 1).map((x) => x.precio)); }
    assert.equal(salen.size, hay.size); assert.equal(formas.size, 12);
  }
  // En 100 piedras, los 20 de salida se ven casi todos y aún falta alguno.
  let vistos = 0; for (let s = 0; s < 200; s++) vistos += new Set(Array.from({ length: 9 }, (_, t) => estanteDe(s, t + 1)).flat().slice(0, 100).map((x) => x.mineral)).size / 200;
  console.log(`minerales distintos en 100 piedras: ${vistos.toFixed(1)} de 20`); assert.ok(vistos > 18);
});

test('una partida de la 0.6 conserva lo suyo, y se devuelve la piedra a medias', () => {
  // Guardada tal cual por la 0.6.0.
  const vieja = '{"version":"0.6.0","semilla":21,"dinero":720,"tanda":1,"compradas":[2],"mejoras":{"martillo":0,"pulso":0,"oido":0},"mesa":{"hueco":2,"golpes":[{"zona":3,"fuerza":1}],"precio":180},"rebaja":null,"cuenta":{"abiertas":0,"vendidas":0,"rotas":0,"guardadas":0,"tope":900,"mejor":0,"mejorPiedra":null}}';
  const p = leerPartida(vieja, 4)!; assert.equal(p.dinero, 900); assert.equal(p.mesa, null); assert.deepEqual(p.compradas, []); assert.equal(p.desbloqueados, 4); assert.deepEqual(leerPartida(JSON.stringify(p)), p);
  const g = JSON.parse(vieja), q = leerPartida(JSON.stringify({ ...g, mesa: null, dinero: 5, tanda: 6, mejoras: { martillo: 3, pulso: 2, oido: 1 } }))!;
  assert.deepEqual([q.dinero, q.tanda, q.mejoras, q.compradas], [5, 6, { martillo: 3, pulso: 2, oido: 1 }, [2]]); assert.ok(arruinada(q), 'actualizar no salva a quien ya estaba en la ruina');
  for (const d of [-1, 11, 2.5, 'x']) assert.equal(leerPartida(JSON.stringify({ ...p, desbloqueados: d })), null);
});
