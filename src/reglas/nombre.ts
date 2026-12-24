import { INTERIORES, RECUBRIMIENTOS, buscar } from '../datos/mutaciones.ts';
import { MINERALES } from '../datos/minerales.ts';
import { TAMANOS } from '../datos/rasgos.ts';
import type { Piedra } from './piedra.ts';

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
