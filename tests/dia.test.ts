import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSION_JUEGO } from '../src/config.ts';
import { MINERALES } from '../src/datos/minerales.ts';
import { esInventada } from '../src/datos/inventos.ts';
import { CAPAS, LISTAS } from '../src/datos/mutaciones.ts';
import { MINAS } from '../src/datos/minas.ts';
import { TEMPERAMENTOS } from '../src/datos/rasgos.ts';
import { Azar } from '../src/reglas/azar.ts';
import { rarezaDe, todasDe } from '../src/reglas/capas.ts';
import { codigoDe, leerCodigo } from '../src/reglas/codigo.ts';
import { type Intento, acabado, aciertosDe, esDelDia, estadoDe, golpeDelDia, intentoDe, leerIntento, marcaDe, piedraDelDia, piezaDelDia, plantarse, queToca, resultadoDe, siguienteA, textoDe } from '../src/reglas/dia.ts';
import { diasDe, esFecha, fechaCorta, fechaDe, fechaLarga } from '../src/reglas/fechas.ts';
import { fichaDe } from '../src/reglas/ficha.ts';
import { type Fuerza, type Golpe, golpear, repetir } from '../src/reglas/golpe.ts';
import { SIN_MEJORAS } from '../src/reglas/mejoras.ts';
import { MUSEO_VACIO, exponer, famaDe, nivelMuseo } from '../src/reglas/museo.ts';
import { guardarPieza } from '../src/reglas/pieza.ts';
import { crearPiedra } from '../src/reglas/piedra.ts';
import { valorDe } from '../src/reglas/valor.ts';
import { ZONAS } from '../src/reglas/zonas.ts';
import { ATENTO, EXPERTO, jugar } from './jugadores.ts';

const PRIMERO = '2026-12-24', dia = (n: number): string => fechaDe(diasDe(PRIMERO) + n);
const golpeAl = (a: Azar): Golpe => ({ zona: a.entero(ZONAS.length), fuerza: (1 + a.entero(5)) as Fuerza });
/** Juega un día al azar: se planta al llegar a tantos golpes, si llega. */
function jugarDia(d: string, semilla: number, tope = 99): Intento {
  const a = new Azar(semilla, 'dia'); let i = intentoDe(d);
  while (!acabado(i)) i = i.golpes.length >= tope ? plantarse(i) : golpeDelDia(i, golpeAl(a));
  return i;
}

test('fechas: van, vuelven y las imposibles se rechazan', () => {
  for (let n = 0; n < 40000; n += 7) { const f = fechaDe(700000 + n); assert.equal(diasDe(f), 700000 + n); assert.ok(esFecha(f)); }
  for (const f of ['2026-02-29', '2027-13-01', '2027-00-10', '2027-04-31', '27-1-1', '', null, 5, '2027-01-01T00:00']) assert.equal(esFecha(f), false, String(f));
  assert.equal(siguienteA('2026-12-31'), '2027-01-01'); assert.equal(siguienteA('2028-02-28'), '2028-02-29');
  assert.equal(fechaCorta('2026-12-25'), '25 de diciembre'); assert.equal(fechaLarga('2027-03-01'), '1 de marzo de 2027');
});

test('cada día, una piedra: la misma para todos, siempre con algo raro', () => {
  const vistas = new Set<number>(), premios: string[] = [];
  for (let n = 0; n < 4000; n++) {
    const p = piedraDelDia(dia(n)), raras = todasDe(p).filter((m) => rarezaDe(m) >= 2);
    assert.ok(raras.length, dia(n)); vistas.add(p.semilla); premios.push(raras.map((m) => m.id).join());
    assert.ok(TEMPERAMENTOS.some((t) => t.id === p.temperamento)); assert.equal(p.tanda, 1);
  }
  assert.equal(vistas.size, 4000);
  const seguidas = premios.filter((x, i) => i && x === premios[i - 1]).length / premios.length;
  console.log(`premio repetido dos días seguidos: ${(seguidas * 100).toFixed(1)} %`); assert.ok(seguidas < 0.06);
});

test('las piedras de los días que vienen están fijadas', () => {
  // Si esta prueba falla, ha cambiado la piedra de un día que alguien puede estar jugando.
  // Lo nuevo solo puede entrar a partir del día siguiente a publicar la versión: hasta entonces, todo igual.
  // Primera huella: los 60 días hasta el 24-12-2026, con lo que había en la 0.6. Segunda: el 25-12-2026, el único día de la 0.7.1. Tercera: el 26-12-2026, el único día de la 0.7.2. Cuarta: el 27-12-2026, el único día de la 0.7.3. Quinta: el 28-12-2026, el único día de la 0.7.4. Sexta: 400 días de la 1.0.1.
  const huella = (desde: number, hasta: number): string => { let h = 0; const t: string[] = [];
  for (let n = desde; n < hasta; n++) { const { version: _, ...p } = piedraDelDia(dia(n)), i = jugarDia(dia(n), n >>> 0, 2 + (Math.abs(n) % 6)); t.push(JSON.stringify([dia(n), p, i.golpes, marcaDe(i)])); }
  for (const c of t.join('\n')) h = (Math.imul(h, 31) + c.codePointAt(0)!) >>> 0;
  return String(h); };
  assert.deepEqual([huella(-59, 1), huella(1, 2), huella(2, 3), huella(3, 4), huella(4, 5), huella(5, 405)], readFileSync(new URL('./huella-dia.txt', import.meta.url), 'utf8').trim().split('\n'));
  const nuevos = new Set(Array.from({ length: 400 }, (_, n) => piedraDelDia(dia(n + 5)).mineral)); assert.equal(nuevos.size, MINERALES.length, 'los 30, sin desbloquear nada');
  const cuales = (desde: number, hasta: number): Set<string> => { const s = new Set<string>(); for (let n = desde; n < hasta; n++) for (const m of todasDe(piedraDelDia(dia(n)))) s.add(m.id); return s; };
  const mil = [...cuales(5, 1000)], inventadas = mil.filter(esInventada).length; assert.ok(mil.length - inventadas >= 62, 'salen casi todas las 75'); assert.ok(inventadas > 200 && inventadas < 420, `inventadas: ${inventadas}`); assert.equal([...cuales(-400, 5)].filter(esInventada).length, 0, 'antes del 29-12-2026, ninguna'); const ocho = new Set(CAPAS.flatMap((c) => LISTAS[c].slice(1, 9).map((m) => m.id))); for (const x of cuales(-400, 4)) assert.ok(ocho.has(x), x);
  for (let n = -59; n < 1; n++) assert.ok(MINERALES.findIndex((m) => m.id === piedraDelDia(dia(n)).mineral) < 8);
});

test('si no esconde una fisura, siempre se puede abrir, y la dificultad es la prevista', () => {
  let atento = 0, experto = 0, fisuras = 0, peor = 1; const N = 700, V = 40;
  for (let n = 0; n < N; n++) {
    const p = piedraDelDia(dia(n)); if (p.fisura) { fisuras++; continue; }
    const abre = (j: typeof ATENTO): number => { let k = 0; for (let v = 0; v < V; v++) if (jugar(p, j, new Azar(v, 'rato')).e.abierta) k++; return k / V; }, x = abre(EXPERTO);
    atento += abre(ATENTO); experto += x; peor = Math.min(peor, x);
  }
  const sin = N - fisuras; console.log(`abren: atento ${Math.round((atento / sin) * 100)} %, experto ${Math.round((experto / sin) * 100)} %; con fisura ${Math.round((fisuras / N) * 100)} % de los días; el peor día, el experto ${Math.round(peor * 100)} %`);
  assert.ok(peor > 0.1); assert.ok(atento / sin > 0.25 && atento / sin < 0.5); assert.ok(experto > atento);
});

test('un solo intento: ni sigue tras acabar ni ayudan las mejoras, y al guardarlo no se pierde nada', () => {
  let abiertas = 0, rotas = 0, plantadas = 0;
  for (let n = 0; n < 600; n++) {
    const a = new Azar(n, 'dia'), p = piedraDelDia(dia(n)); let i = intentoDe(dia(n)), e = repetir(p, []);
    assert.equal(plantarse(i), i, 'sin golpes no hay de qué plantarse');
    while (!acabado(i) && i.golpes.length < 3 + (n % 9)) {
      const g = golpeAl(a); e = golpear(p, e, g, SIN_MEJORAS).estado; i = golpeDelDia(i, g);
      assert.deepEqual(estadoDe(i), e); assert.equal(marcaDe(i), valorDe(p, e)); assert.deepEqual(leerIntento(JSON.stringify(i)), i);
    }
    const seguia = !acabado(i); if (seguia) { i = plantarse(i); assert.equal(marcaDe(i), valorDe(p, e)); }
    assert.ok(acabado(i)); assert.equal(golpeDelDia(i, golpeAl(a)), i); assert.equal(plantarse(i), i); assert.deepEqual(leerIntento(JSON.stringify(i)), i);
    if (seguia) plantadas++; else if (e.rota) { rotas++; assert.equal(marcaDe(i), 0); } else abiertas++;
  }
  console.log({ abiertas, rotas, plantadas }); assert.ok(abiertas > 20 && rotas > 100 && plantadas > 100);
});

test('un intento estropeado no cuenta y los golpes de más se quitan', () => {
  const i = jugarDia(dia(5), 1, 3), j = (x: object): string => JSON.stringify({ ...i, ...x });
  for (const t of [null, '', 'hola', '{}', '[]', '5', 'null', j({ dia: '2027-02-30' }), j({ dia: 7 }), j({ golpes: null }), j({ golpes: [{ zona: 162, fuerza: 1 }] }), j({ golpes: [{ zona: 1, fuerza: 6 }] }), j({ golpes: [null] }), j({ golpes: [{ zona: 1.5, fuerza: 2 }] })]) assert.equal(leerIntento(t), null, String(t));
  const roto = Array.from({ length: 400 }, (_, n) => jugarDia(dia(n), n)).find((x) => estadoDe(x).rota)!;
  assert.deepEqual(leerIntento(JSON.stringify({ ...roto, golpes: [...roto.golpes, { zona: 3, fuerza: 2 }], plantada: true })), roto);
  assert.equal(leerIntento(JSON.stringify({ ...intentoDe(dia(1)), plantada: true }))!.plantada, false);
  assert.equal(leerIntento(JSON.stringify({ ...i, version: '0.6.9' }))!.version, VERSION_JUEGO);
});

test('qué toca hoy: primero lo que está a medias, y nada se repite', () => {
  const hoy = dia(10), medias = (n: number): Intento => { for (let s = 0; ; s++) { const i = golpeDelDia(intentoDe(dia(n)), golpeAl(new Azar(s, 'a medias'))); if (!acabado(i)) return i; } };
  assert.deepEqual(queToca(null, hoy), intentoDe(hoy));
  // Sin empezar no ata a nada, sea del día que sea.
  assert.deepEqual(queToca(intentoDe(dia(9)), hoy), intentoDe(hoy));
  for (const n of [3, 9, 10, 11]) assert.equal(queToca(medias(n), hoy).dia, dia(n));
  const hecha = plantarse(medias(10)); assert.equal(queToca(hecha, hoy), hecha);
  // Al terminar la de ayer, sale la de hoy.
  assert.deepEqual(queToca(plantarse(medias(9)), hoy), intentoDe(hoy));
  // Un viaje al oeste devuelve el reloj a la víspera; un reloj mal puesto, a cualquier sitio.
  const manana = plantarse(medias(11)); assert.equal(queToca(manana, hoy), manana);
  assert.deepEqual(queToca(plantarse(medias(300)), hoy), intentoDe(hoy));
});

test('el resultado se entiende y no cuenta qué había dentro', () => {
  const nombres = [...MINERALES.map((m) => m.nombre), ...MINAS.map((m) => m.nombre), ...CAPAS.flatMap((c) => LISTAS[c].slice(1).flatMap((m) => [m.nombre, m.titulo])), ...TEMPERAMENTOS.map((t) => t.nombre)].map((x) => x.toLowerCase());
  const finales = new Set<string>();
  for (let n = 0; n < 500; n++) {
    const i = jugarDia(dia(n), n, 1 + (n % 12)), t = textoDe(i), [a, b, c] = t.split('\n') as [string, string, string];
    assert.equal(t.split('\n').length, 3); assert.match(a, /^Geoda del \d+ de [a-z]+$/); assert.equal([...b].length, i.golpes.length); assert.match(b, /^[🟩🟨🟥]+$/u);
    assert.match(c, /^(💎 Abierta|✋ Plantada|💥 Rota) en \d+ golpes?: [\d.]+$/u); assert.ok(t.length < 140); finales.add(c.split(' ')[1]!);
    assert.equal(Number(c.split(': ')[1]!.replace(/\./g, '')), marcaDe(i)); assert.equal(c.startsWith('💥'), marcaDe(i) === 0);
    aciertosDe(i).forEach((v, k) => assert.equal([...b][k], ['🟥', '🟨', '🟩'][v]));
    for (const x of nombres) assert.ok(!t.toLowerCase().includes(x), `${t} dice ${x}`);
  }
  assert.equal(finales.size, 3);
  const grande = resultadoDe({ ...jugarDia(dia(1), 1, 1) }); assert.match(grande.final, /en 1 golpe:/);
});

test('al museo va con su fecha, sin sumar a la ventaja; rota, no va', () => {
  let m = MUSEO_VACIO, enteras = 0;
  for (let n = 0; n < 900; n++) {
    const i = jugarDia(dia(n), n * 3, 14), x = piezaDelDia(i), e = estadoDe(i);
    if (e.rota) { assert.equal(x, null); continue; }
    assert.ok(x); assert.equal(x.fecha, dia(n)); assert.equal(x.valor, marcaDe(i)); assert.equal(x.abierta, e.abierta); assert.ok(esDelDia(x)); assert.ok(fichaDe(x).delDia);
    // Guardarla dos veces no la duplica, y pasada por el código sigue siendo la del día.
    m = exponer(exponer(m, x), piezaDelDia(leerIntento(JSON.stringify(i))!)!); assert.ok(esDelDia(leerCodigo(codigoDe(x)) as typeof x)); if (x.abierta) enteras++;
  }
  assert.ok(enteras > 20); assert.equal(new Set(m.piezas.map((x) => x.fecha)).size, m.piezas.length);
  assert.equal(famaDe(m), 0); assert.equal(nivelMuseo(m), 0);
  assert.equal(piezaDelDia(golpeDelDia(intentoDe(dia(0)), { zona: 0, fuerza: 1 })), null, 'a medias no se guarda');
  // Una pieza corriente guardada el mismo día sigue contando.
  const p = { ...crearPiedra(7919, { fisura: null }), aguante: 1e9 }, a = new Azar(1, 'x'); let e = repetir(p, []); while (!e.abierta) e = golpear(p, e, golpeAl(a)).estado;
  const suya = guardarPieza(p, e, SIN_MEJORAS, 100, dia(0)); assert.equal(esDelDia(suya), false); assert.equal(fichaDe(suya).delDia, false); assert.ok(famaDe(exponer(m, suya)) > 0);
});
