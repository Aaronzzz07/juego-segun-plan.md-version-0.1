import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARACTERES, VERSION_JUEGO } from '../src/config.ts';
import { minaDe } from '../src/datos/minas.ts';
import { mutacion } from '../src/datos/inventos.ts';
import { CAPAS, RAREZAS } from '../src/datos/mutaciones.ts';
import { DIECISEIS_CARACTERES, SEIS_CARACTERES, SIN_RELOJ, TEMPERAMENTOS } from '../src/datos/rasgos.ts';
import { avisosDe } from '../src/reglas/avisos.ts';
import { Azar } from '../src/reglas/azar.ts';
import { vistasDe } from '../src/reglas/capas.ts';
import { codigoDe, leerCodigo } from '../src/reglas/codigo.ts';
import { piedraDelDia } from '../src/reglas/dia.ts';
import { diasDe, fechaDe } from '../src/reglas/fechas.ts';
import { ESTADO_INICIAL, type Estado, type Fuerza, type Golpe, aguanteDe, caprichoDe, cascarasDe, comoEsta, corazonesDe, despiertaCon, golpear, hastaCuando, ladoDe, mechaDe, pasar, progresoDe, repetir, sufridoDe, temperamentoDe, terminada } from '../src/reglas/golpe.ts';
import { SIN_MEJORAS } from '../src/reglas/mejoras.ts';
import { caracterDe, motivoDe } from '../src/reglas/nombre.ts';
import { comprar, enMesa, esperarEnMesa, estanteAhora, golpeEnMesa, leerPartida, nuevaPartida, vender } from '../src/reglas/partida.ts';
import { guardarPieza, piedraDe } from '../src/reglas/pieza.ts';
import { type Piedra, TODO, crearPiedra, debilidad } from '../src/reglas/piedra.ts';
import { valorDe } from '../src/reglas/valor.ts';
import { ZONAS } from '../src/reglas/zonas.ts';
import { ATENTO, EXPERTO, resumen } from './jugadores.ts';

const NORMAL = { mina: 'cantera', recubrimiento: 'normal', interior: 'normal', anomalia: 'normal', fisura: null };
/** De uno solo: a las gigantes se les quita el segundo. */
const de = (temperamento: string, s: number): Piedra => { const { segundo: _, ...p } = crearPiedra(s, { ...NORMAL, temperamento }); return p; };
const veta = (p: Piedra, n: 0 | 1 | 2 = 2): number[] => ZONAS.map((_, z) => z).filter((z) => debilidad(p, z) === n);
const pega = (p: Piedra, e: Estado, zona: number, fuerza: Fuerza, espera?: number) => golpear(p, e, { zona, fuerza, ...(espera ? { espera } : {}) });

test('son 16, no hay dos iguales y los seis primeros siguen como estaban', () => {
  assert.equal(TEMPERAMENTOS.length, 16); assert.equal(new Set(TEMPERAMENTOS.map((t) => t.nombre)).size, 16); assert.equal(new Set(TEMPERAMENTOS.map((t) => t.nombre[0])).size > 8, true);
  assert.deepEqual(SEIS_CARACTERES.map((x) => [x.caracter.id, x.peso]), [['terca', 20], ['chillona', 20], ['traicionera', 20], ['hueca', 14], ['rebotona', 13], ['mentirosa', 13]]);
  for (const t of TEMPERAMENTOS) for (let s = 0; s < 6; s++) { const f = caracterDe(de(t.id, s)); assert.ok(f.startsWith(`${t.nombre}: `) && f.endsWith('.'), f); }
});

test('mezclas: solo raras o caras, siempre una que abre y otra que se queja, y nunca con reloj la segunda', () => {
  const cuenta = { raras: [0, 0], normales: [0, 0] }, pares = new Set<string>(), t = (id: string) => TEMPERAMENTOS.find((x) => x.id === id)!;
  for (let s = 0; s < 12000; s++) {
    const p = crearPiedra(s), rara = CAPAS.some((c) => RAREZAS.indexOf(mutacion(c, p[c]).rareza) >= 2), cara = ['rara', 'muy-rara', 'extrema'].includes(minaDe(p.mina).rareza) || p.tamano === 'gigante', k = rara || cara ? cuenta.raras : cuenta.normales;
    k[0]!++; if (!p.segundo) continue; k[1]!++; pares.add([p.temperamento, p.segundo].sort().join());
    const a = t(p.temperamento), b = t(p.segundo); assert.notEqual(a.voz, b.voz); assert.ok(!b.reloj && !a.cambia && !b.cambia); if (a.duerme || b.duerme) assert.ok(a.calla || b.calla);
    const j = temperamentoDe(p), voz = a.voz ? a : b, cuerpo = a.voz ? b : a; assert.deepEqual(j.queja, voz.queja); assert.equal(j.dureza, cuerpo.dureza); assert.equal(j.reloj, cuerpo.reloj); assert.ok(j.nombre.includes(' y '));
  }
  assert.equal(cuenta.normales[1], 0, 'las corrientes, solo uno'); const parte = cuenta.raras[1]! / cuenta.raras[0]!; assert.ok(parte > 0.25 && parte < 0.45, String(parte)); assert.ok(pares.size > 25, String(pares.size));
  assert.ok(!pares.has('chillona,traicionera'));
});

test('la piedra del día nunca depende del reloj', () => {
  assert.equal(SIN_RELOJ.length, 13); const vistos = new Set<string>();
  for (let n = 0; n < 1500; n++) { const p = piedraDelDia(fechaDe(diasDe('2026-12-27') + n)); assert.ok(!temperamentoDe(p).reloj, p.temperamento); vistos.add(p.temperamento); if (p.segundo) vistos.add('mezcla'); }
  assert.equal(vistos.size, 14);
});

test('nerviosa: las grietas crecen solas, pero el tiempo nunca la abre ni la rompe', () => {
  for (let s = 0; s < 300; s++) {
    const p = de('nerviosa', s); let e = pega(p, ESTADO_INICIAL, veta(p)[0]!, 3).estado, antes = e;
    for (let n = 1; n < 400; n++) { const x = pasar(p, e, n); assert.ok(x.apertura >= antes.apertura && x.castigo >= antes.castigo && !terminada(x)); antes = x; }
    assert.ok(progresoDe(p, antes) > 0.9 && progresoDe(p, antes) < 0.96 && sufridoDe(p, antes) > 0.88 && sufridoDe(p, antes) < 0.95); assert.deepEqual(pasar(p, e, hastaCuando(p, e)), pasar(p, e, 9999)); assert.ok(valorDe(p, antes) > valorDe(p, e));
    // Mirarla de latido en latido o de una vez da lo mismo, y golpear cuenta desde ahí.
    assert.deepEqual(pega(p, e, 9, 2, 11).estado.apertura, golpear(p, pasar(p, e, 11), { zona: 9, fuerza: 2 }).estado.apertura);
    e = pega(p, e, 9, 2, 11).estado; assert.deepEqual(repetir(p, e.golpes), e);
  }
});

test('viva: esperar la cura y mueve las vetas, y lo que ya asomó no se esconde', () => {
  let mueve = 0;
  for (let s = 0; s < 300; s++) {
    const p = { ...de('viva', s), recubrimiento: 'vetas-de-oro' }; let e = pega(p, ESTADO_INICIAL, veta(p, 0)[0]!, 4).estado; e = pega(p, e, veta(p)[0]!, 4).estado; if (terminada(e)) continue;
    const a = pasar(p, e, 6), b = pasar(p, e, 12); assert.ok(a.castigo < e.castigo && b.castigo < a.castigo && b.apertura < e.apertura); assert.deepEqual(pasar(p, e, 500), b);
    assert.equal(a.vueltas ?? 0, 0); assert.equal(b.vueltas, 1); assert.deepEqual(vistasDe(p, b), vistasDe(p, e));
    const antes = ZONAS.map((_, z) => debilidad(p, z)), luego = ZONAS.map((_, z) => debilidad(comoEsta(p, b), z)); mueve += antes.filter((x, z) => (x === 2) !== (luego[z] === 2)).length; assert.ok(luego.filter((x) => x === 2).length >= 6);
    const g = golpear(p, e, { zona: luego.indexOf(2), fuerza: 3, espera: 12 }); assert.equal(g.veta, 2, 'cuenta donde está ahora la veta');
  }
  assert.ok(mueve / 300 > 12, String(mueve / 300));
});

test('explosiva: la mecha corre desde el primer golpe, da tiempo y revienta justo al acabarse', () => {
  for (let s = 0; s < 300; s++) {
    const p = de('explosiva', s), n = mechaDe(p); assert.ok(n >= CARACTERES.mecha.min && n <= CARACTERES.mecha.max); assert.equal(hastaCuando(p, ESTADO_INICIAL), 0, 'sin tocarla no se enciende');
    const e = pega(p, ESTADO_INICIAL, veta(p)[0]!, 2).estado; assert.equal(pasar(p, e, n - 1).rota, false); assert.equal(pasar(p, e, n).rota, 'mecha');
    const f = pega(p, e, veta(p)[3]!, 1, 20).estado; if (!terminada(f)) { assert.equal(f.mecha, 20); assert.equal(pasar(p, f, n - 21).rota, false); const r = pasar(p, f, n - 20); assert.equal(r.rota, 'mecha'); assert.match(motivoDe(p, r), /cuenta atrás/); }
  }
});

test('cebolla: suelta las cáscaras de una en una y cada una empieza entera', () => {
  const cuantas = new Set<number>();
  for (let s = 0; s < 500; s++) {
    const p = de('cebolla', s), n = cascarasDe(p).length, a = new Azar(s, 'c'); cuantas.add(n); let e = ESTADO_INICIAL, soltadas = 0;
    while (!terminada(e)) {
      const antes = e, r = golpear(p, e, { zona: a.elegir(veta(p)), fuerza: (1 + a.entero(5)) as Fuerza }); e = r.estado; assert.ok((e.capa ?? 0) - (antes.capa ?? 0) <= 1);
      if (r.gesto === 'cascara') { soltadas++; assert.equal(e.castigo, 0); assert.ok(avisosDe(p, e, SIN_MEJORAS).luz < 0.05 && avisosDe(p, e, SIN_MEJORAS).queja === 0); assert.equal(aguanteDe(p, e), (p.aguante * cascarasDe(p)[e.capa!]!) / 100); }
    }
    if (e.abierta && e.golpes.length < 20) assert.equal(soltadas, n - 1);
  }
  assert.deepEqual([...cuantas].sort(), [2, 3, 4]);
});

test('siamesa: cada corazón va por su lado, uno vale más y pasar al otro duele', () => {
  for (let s = 0; s < 400; s++) {
    const p = { ...de('siamesa', s), aguante: 1e6 }, l = [0, 1].map((k) => veta(p).filter((z) => ladoDe(p, z) === k)), { rico } = corazonesDe(p); assert.ok(l[0]!.length > 3 && l[1]!.length > 3, 'los dos tienen veta');
    const solo = (k: number): Estado => [0, 1].reduce((e, i) => pega(p, e, l[k]![i]!, 3).estado, ESTADO_INICIAL); assert.ok(valorDe(p, solo(rico)) > valorDe(p, solo(1 - rico)) * 1.3);
    const e = solo(0); assert.equal(e.lados![1], 0); const mismo = pega(p, e, l[0]![2]!, 4), otro = pega(p, e, l[1]![2]!, 4); assert.ok(otro.estado.castigo > mismo.estado.castigo); assert.equal(otro.gesto, 'corazon'); assert.equal(otro.estado.lados![0], e.lados![0]);
  }
});

test('dormilona: ni luz ni quejas hasta que despierta, y del susto queda peor', () => {
  for (let s = 0; s < 300; s++) {
    const p = de('dormilona', s), z = veta(p); let e = ESTADO_INICIAL, n = 0;
    for (;;) { const r = pega(p, e, z[n++]!, 2); e = r.estado; if (r.gesto) { assert.equal(r.gesto, 'despierta'); break; } assert.deepEqual(avisosDe(p, e, SIN_MEJORAS), { luz: 0, queja: 0 }); assert.ok(e.sueno! < despiertaCon(p)); }
    assert.equal(n, Math.ceil(despiertaCon(p) / 2)); assert.equal(aguanteDe(p, e), p.aguante); assert.ok(avisosDe(p, e, SIN_MEJORAS).luz > 0);
    let b = ESTADO_INICIAL, r = pega(p, b, z[0]!, 5); while (!r.gesto) { b = r.estado; r = pega(p, b, z[1]!, 5); } assert.equal(r.gesto, 'susto'); assert.ok(aguanteDe(p, r.estado) < p.aguante * 0.8);
  }
});

test('vengativa, agradecida, caprichosa y fantasma hacen lo que dicen', () => {
  for (let s = 0; s < 300; s++) {
    const v = de('vengativa', s), z = veta(v); let e = pega(v, ESTADO_INICIAL, z[0]!, 3).estado; assert.equal(aguanteDe(v, e), v.aguante); e = pega(v, e, z[1]!, 5).estado; const uno = aguanteDe(v, e); assert.ok(uno < v.aguante * 0.9); if (!terminada(e)) assert.ok(aguanteDe(v, pega(v, e, z[2]!, 4).estado) < uno);
    const a = { ...de('agradecida', s), aguante: 400 }, f = pega(a, ESTADO_INICIAL, veta(a, 0)[0]!, 5).estado, r = pega(a, f, veta(a)[0]!, 2); assert.ok(r.estado.castigo < f.castigo); assert.equal(r.gesto, 'gracias');
    const c = { ...de('caprichosa', s), aguante: 1e6 }, { antes, luego } = caprichoDe(c); assert.notEqual(antes.id, luego.id); let x = ESTADO_INICIAL, cambios = 0;
    while (!terminada(x)) { const q = pega(c, x, veta(c)[x.golpes.length]!, 3); x = q.estado; if (q.gesto === 'cambia') { cambios++; assert.equal(temperamentoDe(c, x).id, luego.id); } } assert.equal(cambios, 1); assert.match(caracterDe(c), /empezó \w+ y acabó \w+/);
    const g = de('fantasma', s), h = pega(g, ESTADO_INICIAL, veta(g)[0]!, 4).estado; assert.ok(temperamentoDe(g).calla && avisosDe(g, h, SIN_MEJORAS).luz > 0, 'las ondas dicen lo abierta que está');
  }
});

test('ninguno es ni un regalo ni una condena, y saber jugarlos compensa siempre', () => {
  for (const { caracter: t } of DIECISEIS_CARACTERES) {
    const f = { ...NORMAL, temperamento: t.id }, a = resumen(ATENTO, 1200, f).abiertas, x = resumen(EXPERTO, 1200, f).abiertas;
    assert.ok(a > 45 && a < 78, `${t.id}: atento ${a} %`); assert.ok(x > a && x < 95, `${t.id}: experto ${x} %`);
  }
});

test('el tiempo se guarda con la partida: recargar ni lo para ni lo vuelve a empezar', () => {
  const con = (t: string): [ReturnType<typeof nuevaPartida>, Piedra] => { for (let s = 1; ; s++) { const p = nuevaPartida(s), e = estanteAhora(p), i = e.findIndex((x) => x.temperamento === t && !x.segundo && !x.fisura && x.aguante > 60 && x.precio <= p.dinero); if (i >= 0) return [comprar(p, i), e[i]!]; } };
  for (const t of ['nerviosa', 'viva', 'explosiva']) {
    const [p, piedra] = con(t), g: Golpe = { zona: veta(piedra)[0]!, fuerza: 2 }; assert.equal(esperarEnMesa(p, 5), p, 'sin golpes no corre');
    const uno = golpeEnMesa(p, g).partida, q = leerPartida(JSON.stringify(esperarEnMesa(uno, 9)))!; assert.equal(q.mesa!.espera, 9);
    const dos = enMesa(q)!; assert.deepEqual(dos.estado, pasar(piedra, repetir(piedra, [g]), 9)); assert.equal(vender(q).dinero, q.dinero + dos.valor);
    const tres = golpeEnMesa(q, { zona: veta(piedra)[4]!, fuerza: 1, espera: 9 }); assert.equal(tres.partida.mesa?.espera, undefined); assert.deepEqual(leerPartida(JSON.stringify(tres.partida))?.mesa, JSON.parse(JSON.stringify(tres.partida.mesa)));
    for (const mal of [-1, 1.5, 'x', null]) assert.equal(leerPartida(JSON.stringify({ ...uno, mesa: { ...uno.mesa, espera: mal } })), null, String(mal));
  }
  const [p, piedra] = con('explosiva'), uno = golpeEnMesa(p, { zona: veta(piedra)[0]!, fuerza: 2 }).partida, fin = esperarEnMesa(uno, mechaDe(piedra)); assert.equal(fin.mesa, null); assert.equal(fin.dinero, uno.dinero); assert.equal(fin.cuenta.rotas, 1); assert.equal(enMesa(fin), null);
});

test('venir de la 0.7.2: se devuelve la piedra a medias y las piezas del museo no ganan caracteres', () => {
  const p = comprar(nuevaPartida(77), 2), vieja = { ...golpeEnMesa(p, { zona: 4, fuerza: 2 }).partida, version: '0.7.2' }, q = leerPartida(JSON.stringify(vieja))!;
  assert.equal(q.version, VERSION_JUEGO); assert.equal(q.mesa, null); assert.equal(q.dinero, nuevaPartida(77).dinero); assert.deepEqual(q.compradas, []);
  let mezclas = 0;
  for (let s = 0; s < 600; s++) {
    const x = crearPiedra(s, { interior: 'galaxia', fisura: null }, 1, { ...TODO, caracteres: SEIS_CARACTERES }), nueva = crearPiedra(s, { interior: 'galaxia', fisura: null });
    const pieza = (y: Piedra) => guardarPieza({ ...y, aguante: 1e9 }, repetir({ ...y, aguante: 1e9 }, [{ zona: 3, fuerza: 2 }]), SIN_MEJORAS, 50, '2026-12-28');
    const antigua = leerCodigo(codigoDe({ ...pieza(x), version: '0.7.2' })); assert.ok(typeof antigua !== 'string'); assert.equal(!!piedraDe(antigua).segundo, !!minaDe(x.mina).dos);
    const otra = leerCodigo(codigoDe(pieza(nueva))); assert.ok(typeof otra !== 'string'); assert.equal(piedraDe(otra).segundo, nueva.segundo); if (nueva.segundo && !minaDe(nueva.mina).dos) mezclas++;
  }
  assert.ok(mezclas > 150);
});
