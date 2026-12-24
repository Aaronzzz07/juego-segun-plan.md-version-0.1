// Cómo sale cada temperamento con tres maneras de jugar, sin fisuras ni nada raro. Uso: node herramientas/ecocaracter.ts [piedras]
// aprende = juega como el atento y vende cuando los avisos le dicen que no compensa seguir.
import { TEMPERAMENTOS } from '../src/datos/rasgos.ts';
import { valorDe } from '../src/reglas/valor.ts';
import { crearPiedra } from '../src/reglas/piedra.ts';
import { Azar } from '../src/reglas/azar.ts';
import { ATENTO, EXPERTO, type Jugador, conExperiencia, jugar } from '../tests/jugadores.ts';

const n = Number(process.argv[2] ?? 1500), solo = process.argv[3], NORMAL = { mina: 'cantera', recubrimiento: 'normal', interior: 'normal', anomalia: 'normal', fisura: null };
const prueba = (j: Jugador, fijos: object): string => {
  let abre = 0, vende = 0, golpes = 0, cobra = 0, tiempo = 0; const rotas: Record<string, number> = {};
  for (let s = 0; s < n; s++) {
    const p = crearPiedra(s, fijos), { e, vendida, valor } = jugar(p, j, new Azar(s, 'jugador')); void valorDe;
    if (vendida) vende++; else if (e.abierta) abre++; else rotas[String(e.rota)] = (rotas[String(e.rota)] ?? 0) + 1;
    golpes += e.golpes.length; cobra += valor / p.tasacion; tiempo += e.golpes.reduce((x, g) => x + (g.espera ?? 0), 0);
  }
  const pc = (x: number): string => `${Math.round((x / n) * 100)}`.padStart(3);
  return `abre ${pc(abre)} vende ${pc(vende)} · ${(golpes / n).toFixed(1).padStart(4)} g · cobra ${(cobra / n).toFixed(2)}${rotas.mecha ? ` (mecha ${pc(rotas.mecha)})` : ''}`;
};
const todos = [['todos', {}], ...TEMPERAMENTOS.map((t) => [t.id, { temperamento: t.id }])] as [string, object][];
for (const [id, t] of todos) if (!solo || solo.split(',').includes(id)) {
  const fijos = { ...NORMAL, ...t };
  console.log(id.padEnd(12), '| atento', prueba(ATENTO, fijos), '| experto', prueba(EXPERTO, fijos), '| aprende', prueba(conExperiencia(ATENTO, n * 2, fijos), fijos));
}
