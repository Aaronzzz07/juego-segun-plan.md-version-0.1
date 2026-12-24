import { minaDe } from '../datos/minas.ts';
import { CAPAS } from '../datos/mutaciones.ts';
import { MINERALES } from '../datos/minerales.ts';
import { TAMANOS } from '../datos/rasgos.ts';
import { mutacionDe } from './capas.ts';
import { type Estado, corazonesDe, temperamentoDe } from './golpe.ts';
import { type Piedra, debilidad } from './piedra.ts';

/** «Amatista gigante» · «de Naica, tibia, con vetas de oro y con una galaxia dentro». */
export function nombreDe(p: Piedra): { titulo: string; detalle: string } {
  const mineral = MINERALES.find((m) => m.id === p.mineral)!;
  const t = TAMANOS.find((x) => x.id === p.tamano)!;
  const masculino = mineral.masculino === true;
  let talla = t.id === 'mediana' ? '' : ` ${t.nombre}`;
  if (masculino) talla = talla.replace(/a$/, 'o');
  const todas = CAPAS.map((c) => mutacionDe(p, c)).filter((m) => m.nombre);
  // Primero las de una palabra y luego las demás: «tibia, con vetas de oro».
  const extras = [...todas.filter((m) => m.adjetivo), ...todas.filter((m) => !m.adjetivo)].map((m) => (masculino ? m.nombre.replace(/^cubierta\b|^llena\b|^[^ ]+a$/, (x) => x.slice(0, -1) + 'o') : m.nombre));
  if (p.diamante) extras.push('con un diamante dentro');
  const lista = extras.length > 1 ? `${extras.slice(0, -1).join(', ')} y ${extras.at(-1)}` : (extras[0] ?? '');
  return { titulo: mineral.nombre + talla, detalle: [minaDe(p.mina).de, lista].filter(Boolean).join(', ') };
}

/** El carácter de la piedra, que solo se descubre al terminarla. */
export function caracterDe(p: Piedra, e?: Estado): string {
  const t = temperamentoDe(p), dicho = `${t.nombre}: ${t.frase}.`; if (!t.corazones || !e?.abierta || !e.lados) return dicho;
  return `${dicho} Has abierto ${(e.lados[0] >= e.lados[1] ? 0 : 1) === corazonesDe(p).rico ? 'el bueno' : 'el pobre: el otro valía más'}.`;
}

/** Por qué se ha roto, para que se aprenda algo de cada pérdida. */
export function motivoDe(p: Piedra, e: Estado): string {
  if (e.rota === 'mecha') return 'Se acabó la cuenta atrás y reventó.';
  if (e.rota === 'fisura') return 'Tenía una fisura oculta. Mala suerte: no había forma de saberlo.';
  const suyos = [p.temperamento, p.segundo];
  if (suyos.includes('hueca')) return 'Era finísima: pedía golpes flojos.';
  if (suyos.includes('mentirosa')) return 'Mentía: cuanto más callada, peor estaba.';
  const mina = minaDe(p.mina), fuerte = (i: number): boolean => (e.golpes.at(i)?.fuerza ?? 0) >= 4;
  if (mina.seguidos && fuerte(-1) && fuerte(-2)) return 'Dos golpes fuertes seguidos: las de Mogok no lo perdonan.';
  if (mina.fuertes > 100 && fuerte(-1)) return 'Los golpes fuertes astillan las de Chamonix.';
  const t = temperamentoDe(p, e);
  if (t.rencor && (e.merma ?? 0) >= 25) return 'No perdona: cada golpe fuerte le quitaba aguante para siempre.';
  if (t.duerme && e.merma) return 'La despertó un golpe fuerte, y de un susto aguanta menos.';
  if (t.corazones && e.lados!.every((x) => x > 0)) return 'Tenía dos corazones: abrir uno dañaba el otro.';
  if (t.reloj === 'crece' && e.golpes.reduce((s, g) => s + (g.espera ?? 0), 0) >= 30) return 'Sus grietas seguían creciendo mientras pensabas.';
  const ultimo = e.golpes.at(-1)!, lejos = e.golpes.filter((g) => g.fuerza >= 4 && debilidad(p, g.zona) === 0).length;
  if (ultimo.fuerza >= 4 && debilidad(p, ultimo.zona) === 0) return 'No aguantó un golpe tan fuerte lejos de la veta.';
  if (e.golpes.filter((g) => g.zona === ultimo.zona).length >= 3) return 'Demasiados golpes en el mismo sitio.';
  if (lejos >= 2) return 'Le dolieron los golpes fuertes lejos de la veta.';
  if (e.golpes.length >= 10) return 'Tantos golpes acabaron por vencerla.';
  return 'Aguantaba menos de lo que parecía.';
}
