import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PARTIDA, VERSION_JUEGO } from '../src/config.ts';
import { CINCO_MINAS, MINAS } from '../src/datos/minas.ts';
import { MINERALES } from '../src/datos/minerales.ts';
import { CAPAS, LISTAS, OCHO_MUTACIONES } from '../src/datos/mutaciones.ts';
import { SEIS_CARACTERES, EXPRESIONES, FORMAS, ROCAS, ROCAS_DE_MINA, TAMANOS, TEMPERAMENTOS } from '../src/datos/rasgos.ts';
import { FONDOS, LUCES, PEDESTALES } from '../src/datos/vitrinas.ts';
import { Azar } from '../src/reglas/azar.ts';
import { asomada, vistasDe } from '../src/reglas/capas.ts';
import { TABLAS, codigoDe, idDe, leerCodigo } from '../src/reglas/codigo.ts';
import { ESTADO_INICIAL, type Estado, type Fuerza, type Golpe, golpear, repetir } from '../src/reglas/golpe.ts';
import { SIN_MEJORAS } from '../src/reglas/mejoras.ts';
import { CATALOGO, MUSEO_VACIO, type Museo, VENTAJAS, aCopia, apuntar, ayudaDe, decorar, dineroDe, estrellaDe, exponer, famaDe, famaPara, juntar, leerCopia, loQueEnsena, mejoraDe, nivelDeFama, rebajaDe } from '../src/reglas/museo.ts';
import { arruinada, comprar, enMesa, estanteDe, golpeEnMesa, guardar, leerPartida, masBarata, nuevaPartida, precioDe, quedan, vender } from '../src/reglas/partida.ts';
import { type Pieza, guardarPieza, piedraDe, rarasDe } from '../src/reglas/pieza.ts';
import { crearPiedra } from '../src/reglas/piedra.ts';
import { ZONAS } from '../src/reglas/zonas.ts';
import { ATENTO, aprende, partidaEntera } from './jugadores.ts';

const golpes = (s: number, n: number): Golpe[] => { const a = new Azar(s, 'golpes'); return Array.from({ length: n }, () => ({ zona: a.entero(ZONAS.length), fuerza: (1 + a.entero(5)) as Fuerza })); };
/** Una pieza cualquiera, abierta o a medias. */
function pieza(s: number, fecha = '2026-12-24'): Pieza {
  const p = crearPiedra(s, { fisura: null }, 1 + (s % 9)), fuerte = { ...p, aguante: 1e9 }; let n = 1 + (s % 20), e: Estado = repetir(fuerte, golpes(s, n));
  while (e.golpes.length < n) n--; e = repetir(fuerte, golpes(s, n));
  return guardarPieza(p, e, SIN_MEJORAS, 1 + s * 37, fecha);
}
test('los minerales y las formas nuevas no cambian ninguna pieza antigua', () => {
  // Una pieza de antes solo tiene de lo de antes: los rasgos van escritos, así que da igual lo larga que sea la lista.
  for (let s = 0; s < 400; s++) { const p = crearPiedra(s * 31, { fisura: null }, 1, { minerales: 8, formas: 6, mutaciones: OCHO_MUTACIONES, inventadas: 0, minas: CINCO_MINAS, caracteres: SEIS_CARACTERES }), x = guardarPieza(p, repetir({ ...p, aguante: 1e9 }, golpes(s, 3)), SIN_MEJORAS, 9, '2026-12-24'), q = piedraDe(leerCodigo(codigoDe(x)) as Pieza); for (const k of ['mina', 'mineral', 'forma', 'tamano', 'color', 'temperamento', 'recubrimiento', 'interior', 'anomalia', 'roca', 'expresion', 'fractura', 'vetas'] as const) assert.deepEqual(q[k], p[k]); }
});
const N = 400, lista = Array.from({ length: N }, (_, s) => pieza(s * 7919));

test('una pieza guarda la misma piedra, venga de la tanda que venga', () => {
  for (let s = 0; s < 600; s++) {
    const p = crearPiedra(s * 104729, {}, 1 + (s % 12)), q = piedraDe(pieza(s * 104729)), igual = (['semilla', 'mina', 'mineral', 'forma', 'tamano', 'color', 'temperamento', 'recubrimiento', 'interior', 'anomalia', 'roca', 'expresion', 'fractura', 'vetas'] as const);
    for (const k of igual) assert.deepEqual(q[k], p[k], `${k} de ${s}`);
  }
});

test('el código de pieza va y vuelve sin perder nada y es corto', () => {
  let largo = 0, total = 0;
  for (const x of lista) { const c = codigoDe(x); assert.match(c, /^GEODA-[0-9A-Za-z]+$/); assert.deepEqual(leerCodigo(c), x); largo = Math.max(largo, c.length); total += c.length; }
  console.log(`código: ${Math.round(total / N)} letras de media, ${largo} como mucho`);
  assert.ok(largo < 100);
  const rica = { ...lista[3]!, valor: Number.MAX_SAFE_INTEGER, fecha: '2060-02-29', vitrina: { pedestal: 'laton', fondo: 'ceniza', luz: 'teatro' } };
  assert.deepEqual(leerCodigo(codigoDe(rica)), rica);
  // Todos los días de los próximos sesenta años.
  for (let d = 0; d < 22000; d++) { const fecha = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10); if (d % 7 === 0 || /-02-2[89]|-03-01|-12-31|-01-01/.test(fecha)) assert.equal((leerCodigo(codigoDe({ ...rica, fecha })) as Pieza).fecha, fecha); }
});

test('el código se encuentra dentro de un mensaje, y uno roto se nota', () => {
  const x = lista[11]!, c = codigoDe(x);
  assert.deepEqual(leerCodigo(`Mirad lo que me ha salido!!\n\n${c}\n\nToma ya`), x);
  assert.deepEqual(leerCodigo(`${c.slice(0, 30)}\n${c.slice(30)}`), x);
  assert.deepEqual(leerCodigo(`\u200b${c}\u200b`), x);
  for (const m of ['', 'hola', 'GEODA-', c.slice(0, -1), c.slice(6), 'GEODA-123456789012345678901234567890']) assert.equal(leerCodigo(m), 'mal', m);
  // Cambiar una letra cualquiera lo estropea.
  let cuela = 0; for (let i = 6; i < c.length; i++) for (const l of 'aZ5') if (l !== c[i] && typeof leerCodigo(c.slice(0, i) + l + c.slice(i + 1)) === 'object') cuela++;
  assert.equal(cuela, 0);
});

test('todo lo que existe tiene su número en el código, y el orden no cambia', () => {
  const hay: Record<keyof typeof TABLAS, string[]> = {
    mina: MINAS.map((x) => x.id), mineral: MINERALES.map((x) => x.id), color: MINERALES.flatMap((x) => x.paletas.map((p) => p.id)), forma: FORMAS.map((x) => x.id), tamano: TAMANOS.map((x) => x.id), temperamento: TEMPERAMENTOS.map((x) => x.id),
    roca: [...ROCAS, ...ROCAS_DE_MINA].map((x) => x.id), expresion: EXPRESIONES.map((x) => x.id), recubrimiento: LISTAS.recubrimiento.map((x) => x.id), interior: LISTAS.interior.map((x) => x.id), anomalia: LISTAS.anomalia.map((x) => x.id),
    pedestal: PEDESTALES.map((x) => x.id), fondo: FONDOS.map((x) => x.id), luz: LUCES.map((x) => x.id),
  };
  for (const [k, ids] of Object.entries(hay)) { const t = TABLAS[k as keyof typeof TABLAS]; assert.equal(new Set(t).size, t.length, k); for (const id of ids) assert.ok(t.includes(id), `falta ${id} en ${k}`); }
  // Un código hecho con la 0.5.0. Si esta prueba falla, las piezas que ya se han mandado dejarían de verse igual.
  const x = leerCodigo(FIJO); assert.ok(typeof x === 'object');
  assert.deepEqual([x.semilla, x.version, Object.values(x.rasgos).join(), x.abierta, x.golpes.length, x.valor, x.fecha], ESPERADO);
});
const FIJO = 'GEODA-4sTAYDbIswjOev0feRcxBsEpAazboycBj4XzYQtJ4RNffSe9z';
const ESPERADO = [7919, '0.5.0', 'fosa,fluorita,menta-y-violeta,redonda,pequena,traicionera,pizarra,polvorienta,vetas-de-oro,burbujeante,normal', true, 6, 293004, '2026-12-24'];

test('de una piedra sin abrir solo se cuenta lo que ya había asomado', () => {
  let cerradas = 0, calla = 0;
  for (let s = 0; s < 500; s++) {
    const p = crearPiedra(s, { fisura: null }), e = repetir({ ...p, aguante: 1e9 }, golpes(s, 1 + (s % 6))), x = guardarPieza(p, e, SIN_MEJORAS, 9, '2026-12-24');
    if (e.abierta) continue;
    cerradas++; assert.deepEqual(x.vistas, CAPAS.filter((c) => asomada(p, e, c)));
    assert.equal(rarasDe(x).length, vistasDe(p, e).length); if (CAPAS.some((c) => p[c] !== 'normal' && !x.vistas.includes(c))) calla++;
    const ve = loQueEnsena(p, e); assert.ok(!ve.some((y) => /^(mineral|caracter)/.test(y))); assert.equal(ve.length, 1 + x.vistas.length);
  }
  assert.ok(cerradas > 200 && calla > 50);
});

test('guardar no paga nada, deja el hueco vacío y puede llevar a la ruina', () => {
  let p = nuevaPartida(77); p = comprar(p, 0); assert.equal(guardar(p), p, 'sin golpes no se guarda');
  p = golpeEnMesa(p, { zona: 3, fuerza: 1 }).partida; const antes = p.dinero, x = enMesa(p)!; assert.ok(x.valor > 0);
  const q = guardar(p); assert.equal(q.dinero, antes); assert.equal(q.mesa, null); assert.equal(q.cuenta.guardadas, 1); assert.equal(q.cuenta.vendidas + q.cuenta.abiertas, 0); assert.ok(!quedan(q).includes(0));
  assert.ok(vender(p).dinero > antes);
  const pobre = { ...p, dinero: 0 }; assert.ok(!arruinada(pobre)); assert.ok(arruinada(guardar(pobre)));
});

test('la partida de la 0.4 y la 0.5 conserva dinero, tanda y mejoras, y se devuelve la piedra a medias', () => {
  let p = nuevaPartida(123); p = comprar(p, 2); p = golpeEnMesa(p, { zona: 9, fuerza: 2 }).partida;
  const { rebaja: _r, ...vieja } = p, { guardadas: _g, ...cuenta } = p.cuenta;
  for (const version of ['0.4.0', '0.5.0']) assert.deepEqual(leerPartida(JSON.stringify({ ...vieja, cuenta, version })), { ...p, version: VERSION_JUEGO, mesa: null, compradas: [], dinero: PARTIDA.dinero });
});

test('las repetidas suman cada vez menos fama, las cerradas nada, y cada nivel pide más', () => {
  const a = lista.find((x) => x.abierta)!, b = { ...a, valor: 5 }, c = { ...a, valor: 6 }, m = (...l: Pieza[]): Museo => ({ ...MUSEO_VACIO, piezas: l });
  const f = famaDe(m(a)); assert.ok(famaDe(m(a, b)) - f < f); assert.ok(famaDe(m(a, b, c)) - famaDe(m(a, b)) < famaDe(m(a, b)) - f);
  assert.equal(famaDe(m({ ...a, abierta: false })), 0);
  let paso = 0; for (let n = 1; n < 40; n++) { const x = famaPara(n) - famaPara(n - 1); assert.ok(x > paso); paso = x; assert.equal(nivelDeFama(famaPara(n)), n); assert.equal(nivelDeFama(famaPara(n) - 1), n - 1); }
});

test('cada ventaja crece con el museo, cada vez menos, y sin museo no hay ninguna', () => {
  for (const v of VENTAJAS) assert.deepEqual(ayudaDe(5, v, 0), { dinero: 0, mejoras: SIN_MEJORAS, rebaja: null });
  for (let n = 1; n < 60; n++) {
    assert.ok(dineroDe(n) >= dineroDe(n - 1)); assert.ok(rebajaDe(n).cuantas >= rebajaDe(n - 1).cuantas); assert.ok(rebajaDe(n).pct >= rebajaDe(n - 1).pct && rebajaDe(n).pct < 71); assert.ok(mejoraDe(n, 'pulso') >= mejoraDe(n - 1, 'pulso'));
  }
  assert.ok(dineroDe(1) >= 100); assert.ok(dineroDe(1e6) <= PARTIDA.dinero * 1.2 + 50); assert.equal(rebajaDe(1e6).cuantas, 12); assert.equal(mejoraDe(1, 'martillo'), 1);
});

test('la rebaja abarata al comprar, pero la piedra vale lo mismo', () => {
  const p = nuevaPartida(42, 'rebaja', 4), sin = nuevaPartida(42, 'dinero', 0, p.desbloqueados), { huecos, pct } = p.rebaja!;
  assert.equal(huecos.length, rebajaDe(4).cuantas); assert.equal(new Set(huecos).size, huecos.length);
  for (let i = 0; i < 12; i++) assert.equal(precioDe(p, i) < precioDe(sin, i), huecos.includes(i));
  const h = huecos[0]!, q = comprar(p, h); assert.equal(q.dinero, p.dinero - precioDe(p, h)); assert.equal(q.mesa!.precio, precioDe(p, h));
  const g: Golpe = { zona: 3, fuerza: 1 }; assert.equal(enMesa(golpeEnMesa(q, g).partida)!.valor, enMesa(golpeEnMesa(comprar(sin, h), g).partida)!.valor);
  assert.ok(Math.abs(precioDe(p, h) - (estanteDe(42, 1)[h]!.precio * (100 - pct)) / 100) <= PARTIDA.redondeo);
  assert.equal(precioDe({ ...p, tanda: 2 }, h), estanteDe(42, 2)[h]!.precio, 'solo en la primera tanda');
  assert.ok(masBarata(p).aqui <= masBarata(sin).aqui); assert.deepEqual(leerPartida(JSON.stringify(q)), q);
});

test('el catálogo se llena al abrir, al romper y al vender', () => {
  const p = crearPiedra(8, { mina: 'luna', interior: 'aurora', fisura: null }), e = repetir({ ...p, aguante: 1e9 }, golpes(8, 20)); assert.ok(e.abierta);
  const m = apuntar(MUSEO_VACIO, loQueEnsena(p, e)); assert.ok(m.visto.includes('mina:luna') && m.visto.includes('mutacion:aurora') && m.visto.includes(`mineral:${p.mineral}`) && m.visto.includes(`caracter:${p.temperamento}`));
  assert.equal(apuntar(m, loQueEnsena(p, e)), m, 'si no hay nada nuevo no cambia');
  const uno = repetir(p, golpes(8, 1)); assert.deepEqual(loQueEnsena(p, uno), ['mina:luna']); assert.deepEqual(loQueEnsena(p, uno, true), ['mina:luna', `caracter:${p.temperamento}`]);
  assert.ok(loQueEnsena(p, { ...uno, rota: 'castigo' }).includes('mutacion:aurora'));
  assert.deepEqual(Object.values(CATALOGO).map((l) => l.length), [30, 75, 20, 16]);
});

test('la copia de seguridad devuelve el museo entero y juntar dos no repite ni pierde', () => {
  let m = lista.slice(0, 60).reduce(exponer, MUSEO_VACIO); m = { ...m, estrella: idDe(m.piezas[7]!), ventaja: 'pulso', copiadas: 12 }; m = decorar(m, idDe(m.piezas[3]!), { pedestal: 'laton', fondo: 'terciopelo', luz: 'luna' });
  const r = leerCopia(aCopia(m)); assert.ok(typeof r === 'object'); assert.equal(r.perdidas, 0); assert.deepEqual(r.museo.piezas, m.piezas); assert.equal(r.museo.estrella, m.estrella); assert.equal(r.museo.ventaja, 'pulso');
  // Entre medias de un mensaje y con los finales de línea de Windows.
  const w = leerCopia(`Hola\r\n${aCopia(m).replace(/\n/g, '\r\n')}\r\nadiós`); assert.ok(typeof w === 'object'); assert.deepEqual(w.museo, r.museo);
  const otro = lista.slice(40, 90).reduce(exponer, MUSEO_VACIO), j = juntar(r.museo, otro); assert.equal(j.piezas.length, 90); assert.equal(juntar(j, m).piezas.length, 90);
  assert.ok(j.visto.length >= r.museo.visto.length);
  // Lo que llega decide cómo está expuesta.
  assert.equal(juntar(lista.slice(0, 60).reduce(exponer, MUSEO_VACIO), m).piezas.find((x) => idDe(x) === idDe(m.piezas[3]!))!.vitrina.luz, 'luna');
  const roto = aCopia(m).replace(codigoDe(m.piezas[5]!), 'GEODA-roto'), k = leerCopia(roto); assert.ok(typeof k === 'object'); assert.equal(k.perdidas, 1); assert.equal(k.museo.piezas.length, 59);
  assert.equal(leerCopia(codigoDe(lista[0]!)), 'pieza'); assert.equal(leerCopia('nada'), 'mal'); assert.equal(leerCopia(aCopia(MUSEO_VACIO)) instanceof Object, true);
});

test('la pieza estrella es la elegida o, si no, la mejor abierta', () => {
  const m = lista.reduce(exponer, MUSEO_VACIO), s = estrellaDe(m)!; assert.ok(s.abierta); assert.equal(estrellaDe(MUSEO_VACIO), null);
  const id = idDe(m.piezas[2]!); assert.equal(idDe(estrellaDe({ ...m, estrella: id })!), id);
});

test('las ventajas alargan la partida, pero nadie se libra de la ruina', () => {
  const c = aprende(ATENTO, 700), media = (v: typeof VENTAJAS[number], n: number): number => {
    const l = Array.from({ length: 70 }, (_, s) => partidaEntera(c, s, { prudencia: 4, reserva: 6 }, 60, v, n));
    assert.ok(l.every((x) => arruinada(x.partida)), `${v} ${n}`); return l.reduce((s, x) => s + x.tanda, 0) / l.length;
  };
  const sin = media('dinero', 0), con = [media('dinero', 6), media('martillo', 6), media('rebaja', 6)], loco = media('dinero', 1000);
  console.log(`tandas de media: ${sin.toFixed(1)} sin museo; ${con.map((x) => x.toFixed(1)).join(', ')} con nivel 6; ${loco.toFixed(1)} con nivel 1000`);
  for (const x of con) assert.ok(x > sin + 0.3 && x < sin + 6); assert.ok(loco < 14);
});

test('las piezas de las minas nuevas vuelven iguales de su código, con su segundo carácter y su diamante', () => {
  let diamantes = 0;
  for (const m of MINAS) for (let s = 0; s < 60; s++) {
    const p = { ...crearPiedra(s * 31 + 5, { mina: m.id }), fisura: null, aguante: 1e9 }; let e = ESTADO_INICIAL; for (let z = 0; !e.abierta; z++) e = golpear(p, e, { zona: (z * 7) % 162, fuerza: 3 }).estado;
    const x = guardarPieza(p, e, SIN_MEJORAS, 100, '2026-12-26'), y = leerCodigo(codigoDe(x)); assert.ok(typeof y !== 'string'); const q = piedraDe(y as typeof x);
    assert.deepEqual({ ...q, aguante: 0, tasacion: 0 }, { ...p, aguante: 0, tasacion: 0 }); assert.equal(q.segundo, p.segundo); if (m.dos) assert.ok(q.segundo || q.temperamento === 'caprichosa'); if (q.diamante) diamantes++;
  }
  assert.ok(diamantes > 0);
});
