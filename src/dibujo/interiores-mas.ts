// Los interiores de la 0.7.4. Cada entrada retoca lo que hay dentro o dice qué piezas flotan en el hueco.
import * as THREE from 'three';
import { Azar, type Vec3 } from '../reglas/azar.ts';
import type { Piedra } from '../reglas/piedra.ts';
import type { Dentro } from './interiores.ts';

type Trio = [THREE.Color, THREE.Color, THREE.Color];
interface Datos { d: Dentro; mi: Trio; p: Piedra; luz: THREE.Color; /** De 0 a 1 a lo largo del eje de los colores. */ sitio: (q: Vec3) => number; a: Azar }

const col = (h: string): THREE.Color => new THREE.Color(h);
const mezcla = (a: THREE.Color, b: THREE.Color, k: number): THREE.Color => a.clone().lerp(b, k);
/** Ondas cruzadas: un ruido barato, igual en todas partes. */
const ondas = (q: Vec3, k: number, s: number): number => Math.sin(q[0] * 3.1 * k + s) * Math.sin(q[1] * 2.7 * k + s * 1.7) + Math.sin((q[1] + q[2]) * 2.3 * k - s) * Math.sin((q[2] - q[0]) * 2.9 * k + s * 0.6);
/** Unos cristales de un color y otros de otro, según dónde estén. */
function dos(d: Dentro, mi: Trio, tono: (q: Vec3) => number): void { Object.assign(d.cristal, { mezcla: 1, tono, base2: mi[1].clone(), punta2: mi[0].clone(), luz2: mi[2].clone() }); d.luz2 = mi[2].clone(); }

export const INTERIORES_MAS: Record<string, (x: Datos) => void> = {
  // Franjas de dos colores, como las de un ágata, también en los cristales.
  bandas: ({ d, mi, sitio, a }) => {
    const n = a.entre(2.4, 3.6), f = a.entre(0, 1), claro = mezcla(mi[0], d.cristal.punta, 0.18); dos(d, [mi[0], mi[1], mi[2]], (q) => ((sitio(q) * n + f) % 1 < 0.5 ? 1 : 0));
    d.bandas = [claro, d.cristal.base.clone(), mi[1], mezcla(mi[0], d.cristal.base, 0.35)]; d.rayas = a.entre(13, 18); d.sinMezcla = true;
  },
  leche: ({ d, mi, luz }) => {
    const c = d.cristal; Object.assign(c, { base: mezcla(mi[0], c.base, 0.12), punta: mezcla(mi[1], c.punta, 0.3), lechoso: 2.7, densidad: 0.35, metal: 0 }); d.luz = mezcla(luz, mi[2], 0.62); d.brillo = 1.35; d.talla *= 1.12; d.cuantos *= 0.85;
    d.bandas = [mi[0], mezcla(mi[1], c.punta, 0.35), mi[0], mi[1]];
  },
  motas: ({ d, mi, a }) => { const s = a.entre(0, 9); dos(d, mi, (q) => (Math.abs(Math.sin(q[0] * 91.7 + q[1] * 47.3 + q[2] * 71.1 + s) * 43.7) % 1 < 0.24 ? 1 : 0)); d.cuantos *= 1.15; d.sinMezcla = true; },
  // Haces de varillas de dos tonos que salen del centro como los radios de una rueda.
  estrias: ({ d, mi, p, a }) => {
    const n = 9 + a.entero(5), A = p.fractura, U = new THREE.Vector3(...A).cross(new THREE.Vector3(Math.abs(A[0]) < 0.8 ? 1 : 0, 0, Math.abs(A[0]) < 0.8 ? 0 : 1)).normalize(), V = new THREE.Vector3(...A).cross(U), v = new THREE.Vector3();
    dos(d, mi, (q) => { v.set(...q); return ((Math.atan2(v.dot(V), v.dot(U)) / 6.2832 + 1) * n) % 1 < 0.5 ? 1 : 0; }); d.habito = 'astillas'; d.talla = 0.62; d.cuantos = 1.25; d.sinMezcla = true;
  },
  granos: ({ d, mi, a }) => { const s = a.entre(0, 9); dos(d, mi, (q) => (ondas(q, 4.2, s) > 0.05 ? 1 : 0)); d.habito = 'dodecaedros'; d.talla = 0.62; d.cuantos = 2.3; d.densidad = 2.4; d.pareja = true; d.sinMezcla = true; },
  vetas: ({ d, mi, a }) => { const s = a.entre(0, 9); dos(d, mi, (q) => (Math.abs(ondas(q, 1.55, s)) < 0.17 ? 1 : 0)); d.filon = mi[1]; d.cuantos *= 1.2; d.talla *= 0.86; d.sinMezcla = true; },
  azucar: ({ d, mi, luz, p }) => { d.luz = mezcla(luz, mi[2], 0.4); d.talla *= 0.92; d.otros.push({ habito: 'cubos', talla: 0.2, semilla: p.semilla + 5, cristal: { base: mi[0], punta: mi[1], luz: d.luz.clone(), densidad: 0.25, lechoso: 1.9 } }); },

  espejo: ({ d, mi, luz }) => { d.luz = mezcla(luz, mi[2], 0.5); d.luz2 = luz.clone(); d.habito = 'tablas'; d.talla = 1.15; d.cuantos *= 0.7; Object.assign(d.cristal, { base: mi[1], punta: mi[0], metal: 1, lechoso: 0.1, densidad: 0.6 }); d.negro = 0.45; d.piezas.push({ cual: 'espejo', colores: mi }); },
  ambar: ({ d, mi }) => {
    d.luz = mi[2].clone(); d.luz2 = mi[0].clone(); d.talla *= 0.5; d.cuantos = 0.5; d.brillo = 0.9; Object.assign(d.cristal, { base: mezcla(mi[0], col('#ffffff'), 0.15), punta: mi[1], lechoso: 0.5, densidad: 1, metal: 0 });
    d.bandas = [mezcla(mi[1], col('#2a1206'), 0.6), mezcla(mi[1], col('#2a1206'), 0.2), mi[1], mezcla(mi[1], mi[0], 0.5)]; d.piezas.push({ cual: 'insecto', colores: mi, lado: 1 }, { cual: 'ambar', colores: mi });
  },
  flor: ({ d, mi, luz }) => { d.luz = mezcla(luz, mi[2], 0.4); d.luz2 = mi[2].clone(); d.talla *= 0.52; d.cuantos = 0.75; d.negro = 0.4; d.piezas.push({ cual: 'flor', colores: mi }); },
  // Tres colores en tres franjas: el del medio va aparte, que cada tanda de cristales lleva dos como mucho.
  tricolor: ({ d, mi, sitio }) => {
    const c = d.cristal; Object.assign(c, { base: mezcla(mi[0], col('#ffffff'), 0.25), punta: mi[0].clone(), lechoso: 0.45, densidad: 0.95, metal: 0, mezcla: 1, tono: (q: Vec3) => (sitio(q) > 0.5 ? 1 : 0), base2: mezcla(mi[2], col('#ffffff'), 0.25), punta2: mi[2].clone(), luz2: mi[2].clone() });
    d.luz = mi[0].clone(); d.luz2 = mi[2].clone(); d.tercero = { entre: (q) => { const s = sitio(q); return s > 0.36 && s < 0.64; }, cristal: { base: mezcla(mi[1], col('#ffffff'), 0.25), punta: mi[1].clone(), luz: mi[1].clone(), lechoso: 0.45, densidad: 0.95 } };
    d.bandas = [mi[0], mi[1], mi[2], mi[1]].map((x) => mezcla(x, col('#1a1216'), 0.25));
  },
  miel: ({ d, mi }) => {
    d.luz = mi[2].clone(); d.luz2 = mi[0].clone(); d.brillo = 1.1; Object.assign(d.cristal, { base: mezcla(mi[0], d.cristal.base, 0.25), punta: mi[1].clone(), lechoso: 0.7, densidad: 1, metal: 0 });
    d.bandas = [mezcla(mi[1], col('#3a1804'), 0.4), mi[1], mi[0], mi[0]]; d.piezas.push({ cual: 'miel', colores: mi });
  },
  panal: ({ d, mi }) => { d.luz = mi[2].clone(); d.luz2 = mi[0].clone(); d.cuantos = 0; d.bandas = [col('#4a2408'), mezcla(mi[1], col('#3a1804'), 0.55), mezcla(mi[1], col('#3a1804'), 0.3), mi[1]]; d.brillo = 0.7; d.piezas.push({ cual: 'panal', colores: mi }); },

  agua: ({ d, mi }) => { d.luz = mezcla(d.luz, mi[2], 0.6); d.luz2 = mi[0].clone(); d.brillo = 1.05; d.piezas.push({ cual: 'agua', colores: mi }, { cual: 'pompas', colores: mi }); },
  geoda: ({ d, mi, luz }) => { d.luz = mezcla(luz, mi[2], 0.45); d.luz2 = mi[0].clone(); d.talla *= 0.72; d.piezas.push({ cual: 'geoda', colores: mi }); },
  esqueleto: ({ d, mi }) => { d.luz = mezcla(d.luz, mi[2], 0.7); d.luz2 = mi[2].clone(); d.talla *= 0.42; d.negro = 0.7; d.brillo = 0.5; Object.assign(d.cristal, { base: mezcla(d.cristal.base, mi[1], 0.45), punta: mezcla(d.cristal.punta, mi[1], 0.3), lechoso: 0.7, metal: 0 }); d.bandas = [mi[1], mezcla(mi[0], mi[1], 0.5), mi[1], mezcla(mi[0], mi[1], 0.3)].map((x) => mezcla(x, col('#3a2614'), 0.35)); d.piezas.push({ cual: 'esqueleto', colores: mi, lado: 1 }, { cual: 'conchas', colores: mi, lado: -1 }); },
  // La noche cae sobre la ciudad: los cristales son la sierra que la rodea.
  ciudad: ({ d, mi }) => { d.luz = mi[2].clone(); d.luz2 = mi[1].clone(); d.negro = 1; d.brillo = 0.34; d.talla *= 0.55; Object.assign(d.cristal, { base: mezcla(mi[1], col('#0c1030'), 0.6), punta: mezcla(mi[1], col('#ffffff'), 0.12), densidad: 0.9, lechoso: 0.25, metal: 0 }); d.piezas.push({ cual: 'ciudad', colores: mi }); },
};
