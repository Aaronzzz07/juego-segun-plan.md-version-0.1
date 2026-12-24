import { piedraDelDia } from '/home/user/juego-segun-plan.md-version-0.1/src/reglas/dia.ts';
import { crearPiedra } from '/home/user/juego-segun-plan.md-version-0.1/src/reglas/piedra.ts';
import { todasDe, rarezaDe } from '/home/user/juego-segun-plan.md-version-0.1/src/reglas/capas.ts';
import { diasDe, fechaDe, fechaCorta } from '/home/user/juego-segun-plan.md-version-0.1/src/reglas/fechas.ts';
import { nombreDe } from '/home/user/juego-segun-plan.md-version-0.1/src/reglas/nombre.ts';
let sola = 0, n = 0; const niv = {}, mut = {}, minas = {};
for (let d = 0; d < 3650; d++) { const f = fechaDe(diasDe('2026-12-24') + d), p = piedraDelDia(f), t = todasDe(p); n++; if (todasDe(crearPiedra(p.semilla)).some(m => rarezaDe(m) >= 2)) sola++; const k = rarezaDe(t[0]); niv[k] = (niv[k] ?? 0) + 1; for (const m of t) if (rarezaDe(m) >= 2) mut[m.id] = (mut[m.id] ?? 0) + 1; minas[p.mina] = (minas[p.mina] ?? 0) + 1; if (d < 14) console.log(f, p.semilla, nombreDe(p).titulo, '|', nombreDe(p).detalle, '|', p.temperamento, 'fisura', p.fisura?.en ?? '-', 'dureza', p.dureza, 'aguante', p.aguante); }
console.log({ n, sola, niv, mut, minas });
