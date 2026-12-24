import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { REGLAS } from '../src/config.ts';
import { Azar } from '../src/reglas/azar.ts';
import { ESTADO_INICIAL, type Fuerza, type Golpe, golpear, progresoDe, repetir } from '../src/reglas/golpe.ts';
import { nombreDe } from '../src/reglas/nombre.ts';
import { crearPiedra, debilidad } from '../src/reglas/piedra.ts';
import { ZONAS, zonaDe } from '../src/reglas/zonas.ts';

const abrir = (semilla: number, como: (a: Azar) => Golpe): number => {
  const p = crearPiedra(semilla), a = new Azar(semilla, 'jugador');
  let e = ESTADO_INICIAL, antes = 0;
  while (!e.abierta) {
    const r = golpear(p, e, como(a));
    assert.ok(r.progreso >= antes, 'el progreso nunca baja');
    if (!r.estado.abierta) assert.ok(r.progreso < 1, 'no puede estar al 100 % sin abrirse');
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
  const p = crearPiedra(12345);
  const huella = JSON.stringify([p, repetir(p, [{ zona: 5, fuerza: 3 }, { zona: 40, fuerza: 1 }])]);
  let h = 0;
  for (let i = 0; i < huella.length; i++) h = (Math.imul(h, 31) + huella.charCodeAt(i)) >>> 0;
  const ruta = new URL('./huella.txt', import.meta.url);
  assert.equal(String(h), readFileSync(ruta, 'utf8').trim());
});

test('todas se abren entre 3 y 12 golpes, y el número varía', () => {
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

test('dar en la veta abre antes que dar en zona sana', () => {
  let veta = 0, sana = 0;
  for (let s = 0; s < 400; s++) {
    const p = crearPiedra(s);
    const buena = ZONAS.findIndex((_, i) => debilidad(p, i) === 2), mala = ZONAS.findIndex((_, i) => debilidad(p, i) === 0);
    assert.ok(buena >= 0 && mala >= 0);
    for (const [z, sumar] of [[buena, (n: number) => (veta += n)], [mala, (n: number) => (sana += n)]] as const) {
      let e = ESTADO_INICIAL;
      while (!e.abierta) e = golpear(p, e, { zona: z, fuerza: 2 }).estado;
      sumar(e.golpes.length);
    }
  }
  assert.ok(veta < sana * 0.75, `${veta} contra ${sana}`);
});

test('una piedra abierta ya no cambia', () => {
  const p = crearPiedra(7);
  const e = repetir(p, Array.from({ length: 12 }, () => ({ zona: 3, fuerza: 5 as Fuerza })));
  assert.ok(e.abierta);
  assert.equal(progresoDe(p, e), 1);
  assert.equal(golpear(p, e, { zona: 1, fuerza: 5 }).estado, e);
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

test('salen los tres acabados especiales con la frecuencia de muestra', () => {
  const n = 8000, c: Record<string, number> = {};
  for (let s = 0; s < n; s++) { const p = crearPiedra(s); c[p.recubrimiento] = (c[p.recubrimiento] ?? 0) + 1; c['i-' + p.interior] = (c['i-' + p.interior] ?? 0) + 1; }
  for (const k of ['cristales-brillantes', 'vetas-de-oro', 'i-galaxia']) assert.ok(c[k]! / n > 0.07 && c[k]! / n < 0.12, `${k}: ${c[k]}`);
});

test('los nombres concuerdan', () => {
  assert.equal(nombreDe(crearPiedra(1, { mineral: 'citrino', tamano: 'pequena', recubrimiento: 'cristales-brillantes', interior: 'normal' })).titulo, 'Citrino pequeño');
  assert.equal(nombreDe(crearPiedra(1, { mineral: 'amatista', tamano: 'diminuta', recubrimiento: 'normal', interior: 'galaxia' })).detalle, 'con una galaxia dentro');
});

test('las reglas no usan funciones que cambian según el navegador', () => {
  const dir = new URL('../src/reglas/', import.meta.url);
  for (const f of readdirSync(dir)) {
    const texto = readFileSync(new URL(f, dir), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(texto, /Math\.(random|sin|cos|tan|a?sinh?|a?cosh?|atan2?|exp|log\w*|pow|cbrt|hypot)|\*\*|Date|performance/, f);
  }
});
