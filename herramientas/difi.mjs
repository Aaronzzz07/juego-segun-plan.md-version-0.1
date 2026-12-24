const R = '/home/user/juego-segun-plan.md-version-0.1/';
const { piedraDelDia } = await import(R + 'src/reglas/dia.ts');
const { diasDe, fechaDe } = await import(R + 'src/reglas/fechas.ts');
const { jugar, ATENTO, EXPERTO, CIEGO } = await import(R + 'tests/jugadores.ts');
const { Azar } = await import(R + 'src/reglas/azar.ts');
const N = Number(process.argv[2] ?? 365), V = 60, por = [];
for (let d = 0; d < N; d++) {
  const f = fechaDe(diasDe('2026-12-24') + d), p = piedraDelDia(f), o = { f, fis: p.fisura?.en ?? 0 };
  for (const [k, j] of [['at', ATENTO], ['ex', EXPERTO], ['ci', CIEGO]]) { let ab = 0, g = 0, v = 0; for (let i = 0; i < V; i++) { const r = jugar(p, j, new Azar(i, 'x' + k)); if (r.e.abierta) ab++; g += r.e.golpes.length; v = Math.max(v, r.valor); } o[k] = ab / V; o['g' + k] = g / V; o['v' + k] = v; }
  por.push(o);
}
const media = (k) => (por.reduce((s, o) => s + o[k], 0) / N * 100).toFixed(1);
console.log('abren de media: atento', media('at'), 'experto', media('ex'), 'ciego', media('ci'));
const sin = por.filter(o => !o.fis); console.log('días con fisura', N - sin.length, '| sin fisura en los que el experto abre <5%:', sin.filter(o => o.ex < 0.05).length, ' <15%:', sin.filter(o => o.ex < 0.15).length, '| el atento abre >90%:', sin.filter(o => o.at > 0.9).length, '| ciego >50%', sin.filter(o => o.ci > 0.5).length);
const h = [0, 0, 0, 0, 0]; for (const o of sin) h[Math.min(4, Math.floor(o.ex * 5))]++; console.log('experto por quintos', h, 'golpes medios experto', (por.reduce((s, o) => s + o.gex, 0) / N).toFixed(1));
