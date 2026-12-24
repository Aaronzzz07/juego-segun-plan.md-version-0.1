import { INTERIORES, RECUBRIMIENTOS, buscar } from '../datos/mutaciones.ts';
import { MINERALES } from '../datos/minerales.ts';
import { TAMANOS } from '../datos/rasgos.ts';
import { type Estado, temperamentoDe } from './golpe.ts';
import { type Piedra, debilidad } from './piedra.ts';

/** «Amatista gigante, con vetas de oro y con una galaxia dentro». */
export function nombreDe(p: Piedra): { titulo: string; detalle: string } {
  const mineral = MINERALES.find((m) => m.id === p.mineral)!;
  const t = TAMANOS.find((x) => x.id === p.tamano)!;
  const masculino = mineral.nombre.startsWith('C') && mineral.nombre.match(/^(Citrino|Cuarzo)/) !== null;
  let talla = t.id === 'mediana' ? '' : ` ${t.nombre}`;
  if (masculino) talla = talla.replace(/a$/, 'o');
  const extras = [buscar(RECUBRIMIENTOS, p.recubrimiento).nombre, buscar(INTERIORES, p.interior).nombre].filter(Boolean)
    .map((e) => (masculino ? e.replace(/^cubierta/, 'cubierto') : e));
  return { titulo: mineral.nombre + talla, detalle: extras.join(' y ') };
}

/** El carácter de la piedra, que solo se descubre al terminarla. */
export function caracterDe(p: Piedra): string { const t = temperamentoDe(p); return `${t.nombre}: ${t.frase}.`; }

/** Por qué se ha roto, para que se aprenda algo de cada pérdida. */
export function motivoDe(p: Piedra, e: Estado): string {
  if (e.rota === 'fisura') return 'Tenía una fisura oculta. Mala suerte: no había forma de saberlo.';
  const ultimo = e.golpes.at(-1)!, lejos = e.golpes.filter((g) => g.fuerza >= 4 && debilidad(p, g.zona) === 0).length;
  if (ultimo.fuerza >= 4 && debilidad(p, ultimo.zona) === 0) return 'No aguantó un golpe tan fuerte lejos de la veta.';
  if (e.golpes.filter((g) => g.zona === ultimo.zona).length >= 3) return 'Demasiados golpes en el mismo sitio.';
  if (lejos >= 2) return 'Le dolieron los golpes fuertes lejos de la veta.';
  if (e.golpes.length >= 10) return 'Tantos golpes acabaron por vencerla.';
  return 'Aguantaba menos de lo que parecía.';
}
