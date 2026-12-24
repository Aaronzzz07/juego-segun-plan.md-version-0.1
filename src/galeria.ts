// Lámina de 100 piedras al azar: sirve para mirarlas y encontrar las feas o repetidas.
import * as THREE from 'three';
import { Escena } from './dibujo/escena.ts';
import { aplicarPostura, posturasAbiertas } from './dibujo/postura.ts';
import { VistaPiedra } from './dibujo/vista.ts';
import { calidadInicial } from './opciones.ts';
import { Azar } from './reglas/azar.ts';
import { nombreDe } from './reglas/nombre.ts';
import { type Fijos, crearPiedra } from './reglas/piedra.ts';

/** Dibuja una piedra quieta, abierta o cerrada y ya limpia de barro. */
export function retratar(e: Escena, semilla: number, abierta: boolean, lado: number, fijos: Fijos = {}): VistaPiedra {
  const p = crearPiedra(semilla, fijos), v = new VistaPiedra(e.contexto, p);
  for (const _ of v.construir()) { /* de una vez */ }
  e.escena.add(v.raiz);
  e.medir(lado, lado, 1);
  const r = v.forma.escala, a = new Azar(semilla, 'retrato');
  e.luzPiedra.color.copy(v.colores.luz); e.luzPiedra2.color.copy(v.colores.luz);
  if (abierta) {
    v.verInterior(true); v.encendido = 1.1;
    const ps = posturasAbiertas(v, e); ps.forEach((x) => aplicarPostura(v, x, 1));
    const [h, s] = ps as [typeof ps[0], typeof ps[0]];
    e.mira.copy(h.c1).add(new THREE.Vector3(0.2 * r * h.lado, 0, 0)); e.distancia = e.distanciaPara(r * 1.05, 0.86); e.elevacion = 0.32;
    e.luzPiedra.position.copy(h.c1).addScaledVector(h.mitad.boca.clone().applyQuaternion(h.q1), r * 0.8); e.luzPiedra.intensity = 4.6;
    e.luzPiedra2.position.copy(s.c1).addScaledVector(s.mitad.boca.clone().applyQuaternion(s.q1), r * 0.8); e.luzPiedra2.intensity = 1.6;
    e.mesa.u.uSombra.value.set(h.c1.x, h.c1.z, r * 0.8, 0.85); e.mesa.u.uSombra2.value.set(s.c1.x, s.c1.z, r * 0.8, 0.85);
  } else {
    // Tres golpes de muestra: se ve la roca, algo de barro y la luz que escapa.
    for (let i = 0; i < 3; i++) v.grietas.golpe(v.aLocal(new THREE.Vector3(a.entre(-0.5, 0.5), v.centro.y + a.entre(-0.35, 0.45), 1)), 3 + (i % 3), i, 0.2 + i * 0.22, i, v.expresion.grietas);
    v.uRoca.uProgreso.value = 0.64; v.uRoca.uFuga.value = 0.6 * v.expresion.luz;
    e.mira.set(0, v.centro.y * 0.95, 0); e.distancia = e.distanciaPara(1.08, 0.82); e.elevacion = 0.27;
    e.luzPiedra.position.copy(v.centro); e.luzPiedra.intensity = v.uRoca.uFuga.value * 4.2; e.luzPiedra2.intensity = 0;
    e.mesa.u.uSombra.value.set(0, 0, r, 0.85); e.mesa.u.uSombra2.value.w = 0;
  }
  e.colocarCamara(); e.pintar(v, 3);
  return v;
}

export async function abrirGaleria(raiz: HTMLElement, serie: number): Promise<void> {
  raiz.innerHTML = `<div class="cabeza"><h1>100 piedras al azar</h1><button class="accion" type="button" id="g-modo">Ver cerradas</button><button class="accion" type="button" id="g-otras">Otras 100</button><a class="accion" href="#jugar">Volver al juego</a><p id="g-nota"></p></div><div id="rejilla"></div>`;
  const rej = raiz.querySelector('#rejilla')!, nota = raiz.querySelector('#g-nota')!, modo = raiz.querySelector('#g-modo')!;
  const lienzo = document.createElement('canvas');
  const e = new Escena(lienzo, 'baja');
  const c = calidadInicial(e.renderer.getContext()); e.ponerCalidad(c === 'alta' ? 'media' : c);
  let turno = 0, abiertas = true;
  const lado = Math.min(400, Math.round(190 * Math.min(2, devicePixelRatio || 1)));
  const pintar = async (): Promise<void> => {
    const mio = ++turno, az = new Azar(serie, 'galeria');
    const semillas = Array.from({ length: 100 }, () => az.entero32());
    rej.innerHTML = semillas.map((s) => { const n = nombreDe(crearPiedra(s)); return `<a href="#piedra-${s}"><canvas width="${lado}" height="${lado}"></canvas><span><b>${n.titulo}</b>${n.detalle}</span></a>`; }).join('');
    const huecos = rej.querySelectorAll('canvas');
    for (let i = 0; i < 100; i++) {
      if (mio !== turno) return;
      // Si se ha vuelto al juego, espera sin gastar.
      while (raiz.hidden) await new Promise((r) => setTimeout(r, 300));
      nota.textContent = `Dibujando ${i + 1} de 100…`;
      const v = retratar(e, semillas[i]!, abiertas, lado);
      huecos[i]!.getContext('2d')!.drawImage(lienzo, 0, 0, lado, lado);
      v.liberar();
      await new Promise((r) => setTimeout(r, 0));
    }
    nota.textContent = 'Toca una para jugarla.';
    raiz.dataset.lista = String(mio);
  };
  modo.addEventListener('click', () => { abiertas = !abiertas; modo.textContent = abiertas ? 'Ver cerradas' : 'Ver abiertas'; void pintar(); });
  raiz.querySelector('#g-otras')!.addEventListener('click', () => { serie++; void pintar(); });
  await pintar();
}
