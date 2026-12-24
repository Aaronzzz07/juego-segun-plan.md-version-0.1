// Una pieza del museo en su vitrina: pedestal, telón, focos y la piedra, que se gira como en un torno.
import * as THREE from 'three';
import { GESTOS } from '../config.ts';
import { fondoDe, luzDe } from '../datos/vitrinas.ts';
import type { Espectaculo } from '../espectaculo.ts';
import { debilidad } from '../reglas/piedra.ts';
import { temperamentoDe } from '../reglas/golpe.ts';
import { type Pieza, type Vitrina as Montaje, piedraDe, rarasDe } from '../reglas/pieza.ts';
import { ZONAS } from '../reglas/zonas.ts';
import { type Escena, tallarDeFondo } from './escena.ts';
import { alturaDe, colocar } from './postura.ts';
import { esperar } from './programas.ts';
import { Pedestal, Telon } from './sala.ts';
import { type Mitad, VistaPiedra } from './vista.ts';

const ARRIBA = new THREE.Vector3(0, 1, 0);
const suave = (u: number): number => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
interface Tapa { abajo: number; derecha: number; arriba: number }
interface Sitio { mitad: Mitad; q: THREE.Quaternion; c: THREE.Vector3 }

export class Vitrina {
  pieza: Pieza | null = null; vista: VistaPiedra | null = null;
  /** Parte de la pantalla que tapan los botones y la ficha: por abajo, por la derecha y por arriba. */
  tapa: Tapa = { abajo: 0, derecha: 0, arriba: 0 }; private tapaVista: Tapa = this.tapa;
  private e: Escena; private show: Espectaculo;
  private pedestal: Pedestal; private telon: Telon;
  private sitios: Sitio[] = []; private montaje: Montaje = { pedestal: '', fondo: '', luz: '' };
  /** Vuelta con la que da la cara. */
  private frente = 0; private vuelta = 0; private impulso = 0; private alto = 0.2; private altoMeta = 0.2; private zoom = 1; private zoomMeta = 1; private agarrada = false;
  private quieto = 0; private aparece = 1; private vaiven = 0; private radio = 1; private medio = 0.8;
  private propia = 1; private fuga = 0; private dentro = false;

  constructor(e: Escena, show: Espectaculo) {
    this.e = e; this.show = show; this.pedestal = new Pedestal(e.horno, e.mesa); this.telon = new Telon(e.ambiente.cielo.u.uCentro!);
    this.telon.malla.position.copy(e.ambiente.cielo.malla.position);
  }
  /** Solo están en la escena mientras se mira el museo: así el juego no los prepara al arrancar. */
  entrar(): void { if (this.dentro) return; this.dentro = true; this.e.escena.add(this.pedestal.malla, this.telon.malla); this.pedestal.malla.visible = true; this.e.martillo.visible = 0; }
  salir(): void {
    if (!this.dentro) return; this.dentro = false; this.quitar();
    const { e } = this; e.suelo = Infinity; this.pedestal.malla.removeFromParent(); this.telon.malla.removeFromParent(); this.pedestal.malla.visible = this.telon.malla.visible = false;
    e.ambiente.cielo.malla.visible = true; e.ambiente.ponerMina('cantera', true); e.camara.clearViewOffset(); e.zoom = 1;
  }
  quitar(): void { this.vista?.liberar(); this.vista = null; this.pieza = null; this.sitios = []; this.show.terminar(); this.e.ambiente.vaciar(); this.e.polvo.vaciar(); this.e.brillos.vaciar(); }

  /** Talla la piedra sin parar la página y la coloca. Devuelve false si mientras tanto ha dejado de hacer falta. */
  async montar(x: Pieza, vale: () => boolean = () => true): Promise<boolean> {
    this.entrar();
    const v = new VistaPiedra(this.e.contexto, piedraDe(x));
    // Si se entra directamente al museo, el acabado de la imagen tampoco está preparado.
    const listas = [this.pedestal.calentar(), ...this.e.revelado.calentar()]; await tallarDeFondo(this.e, v); await esperar(() => listas.every((l) => l()));
    if (!vale()) { v.liberar(); return false; }
    this.quitar(); this.pieza = x; this.vista = v;
    const calla = !x.abierta && !!temperamentoDe(v.piedra).calla;
    x.golpes.forEach((g, i) => v.grietas.golpe(ZONAS[g.zona]!, g.fuerza, debilidad(v.piedra, g.zona), g.luz / 31, i, v.expresion.grietas, { oculta: calla }));
    for (const c of x.vistas) v.asomar(c, [0, 1, 0], true);
    const luz = (x.golpes.at(-1)?.luz ?? 0) / 31; v.uRoca.uProgreso.value = luz;
    this.fuga = x.abierta || calla ? 0 : (0.06 + 0.85 * luz + 0.75 * luz * luz * luz) * v.expresion.luz; v.uRoca.uFuga.value = this.fuga;
    if (x.abierta) { v.grietas.cerrarAro(); v.verInterior(true); v.encendido = 1.12; }
    this.repartir(); this.e.escena.add(v.raiz);
    this.vuelta = this.frente; this.impulso = this.vaiven = this.quieto = 0; this.alto = this.altoMeta = x.abierta ? 0.27 : 0.22; this.zoom = this.zoomMeta = 1; this.aparece = 0;
    this.montaje = { pedestal: '', fondo: '', luz: '' }; this.adornar(x.vitrina, true);
    return true;
  }
  /** Las dos mitades: la que mejor mira se queda de pie y la otra, detrás y algo ladeada, asomando por encima. */
  private repartir(): void {
    const v = this.vista!, r = v.forma.escala;
    this.frente = 0;
    if (!this.pieza!.abierta) {
      // Sin abrir, lo que se enseña son sus golpes: la cara que más tiene mira al frente.
      const g = new THREE.Vector3(); for (const m of this.pieza!.golpes) g.addScaledVector(new THREE.Vector3(...ZONAS[m.zona]!), m.fuerza);
      g.applyQuaternion(v.giro); if (Math.hypot(g.x, g.z) > 0.2) this.frente = -Math.atan2(g.x, g.z);
      this.sitios = v.mitades.map((mitad) => ({ mitad, q: v.giro.clone(), c: new THREE.Vector3() })); this.radio = this.e.suelo = r * 1.22; this.medio = v.soporte(v.giro); return;
    }
    const mira = new THREE.Vector3(0, 0.35, 1), de = (m: Mitad): number => m.boca.clone().applyQuaternion(v.giro).dot(mira);
    const orden = [...v.mitades].sort((a, b) => de(b) - de(a)), lado = orden[0]!.boca.clone().applyQuaternion(v.giro).x < 0 ? -1 : 1;
    v.poner(orden[0]!);
    this.sitios = orden.map((mitad, i): Sitio => {
      const boca = mitad.boca.clone().applyQuaternion(v.giro), meta = (i ? new THREE.Vector3(-0.55 * lado, 0.75, 0.6) : new THREE.Vector3(0.12 * lado, 0.42, 1)).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(boca, meta).multiply(v.giro), c = i ? new THREE.Vector3(0.78 * r * lado, 0, -0.98 * r) : new THREE.Vector3(-0.2 * r * lado, 0, 0.32 * r);
      c.y = alturaDe(v, mitad, q); return { mitad, q, c };
    });
    this.radio = this.e.suelo = r * 1.72; this.medio = this.sitios[0]!.c.y;
  }

  /** Cambia pedestal, telón y focos. */
  adornar(m: Montaje, yaMismo = false): void {
    const { e } = this, x = this.pieza; if (!x || !this.vista) return;
    const antes = this.montaje; this.montaje = m; const elegida = luzDe(m.luz), k = elegida.luz, f = fondoDe(m.fondo);
    // Una piedra cerrada casi no da luz: con los focos muy bajos no se vería nada.
    const l = x.abierta ? elegida : { ...elegida, sala: Math.max(0.5, elegida.sala), luz: { ...k, fuerza: Math.max(1.5, k.fuerza), fuerzaContra: Math.max(2.4, k.fuerzaContra) } };
    if (m.pedestal !== antes.pedestal) this.pedestal.poner(m.pedestal, this.radio, this.vista.forma.escala);
    if (m.luz !== antes.luz || yaMismo) { e.ambiente.exponer(x.rasgos.mina, l, yaMismo); this.propia = l.propia; }
    this.telon.poner(f, new THREE.Color(l.luz.principal), yaMismo || !this.telon.malla.visible);
    this.telon.malla.visible = !!f.centro; e.ambiente.cielo.malla.visible = !f.centro;
    // El cielo de lo muy raro solo se ve con su propio fondo; con telón tampoco tiñe los focos.
    if (m.fondo !== antes.fondo) { if (f.centro) e.ambiente.salir(yaMismo ? 99 : 3); else this.show.recordar(this.vista, rarasDe(x), 1.35); }
  }

  // ───────────── gestos ─────────────
  girar(dx: number, dy: number): void { this.vuelta += dx * GESTOS.giro; this.impulso = this.impulso * 0.6 + dx * GESTOS.giro * 0.4; this.altoMeta = Math.min(1.15, Math.max(-0.06, this.altoMeta + dy * 0.005)); this.quieto = 0; this.agarrada = true; }
  soltar(): void { this.agarrada = false; }
  /** Lo que tape la ficha, sin transición. */
  encajar(): void { this.tapaVista = this.tapa; }
  agarrar(): void { this.impulso = 0; }
  acercar(f: number): void { this.zoomMeta = Math.min(2.2, Math.max(0.7, this.zoomMeta * f)); }

  // ───────────── cada fotograma ─────────────
  avanzar(real: number, tiempo: number, op: { destellos: boolean; sacudida: boolean }): void {
    const { e, vista: v } = this; if (!v) return;
    if (!this.agarrada) { this.vuelta += this.impulso * real * 60; this.impulso *= Math.pow(GESTOS.inercia, real * 60); }
    if (!this.agarrada && op.sacudida && v.anomalia.efecto === 'giro') this.vuelta += this.show.gira * real;
    this.quieto = this.agarrada || Math.abs(this.impulso) > 0.002 ? 0 : this.quieto + real;
    this.vaiven += ((op.sacudida ? 0.2 * Math.sin(tiempo * 0.42) * suave((this.quieto - 1) / 3) : 0) - this.vaiven) * Math.min(1, real * 1.6);
    this.alto += (this.altoMeta - this.alto) * Math.min(1, real * 10); this.zoom += (this.zoomMeta - this.zoom) * Math.min(1, real * 12); this.aparece = Math.min(1, this.aparece + real * 1.8);
    this.telon.actualizar(Math.min(1, real * 5));
    const a = this.tapaVista, b = this.tapa, k = Math.min(1, real * 9); this.tapaVista = { abajo: a.abajo + (b.abajo - a.abajo) * k, derecha: a.derecha + (b.derecha - a.derecha) * k, arriba: a.arriba + (b.arriba - a.arriba) * k };
    this.colocar(); this.show.vivir(v, this.pieza!.abierta, real, real, tiempo, e.sitio, op.destellos); this.alumbrar();
    e.ambiente.actualizar(real, tiempo, op.destellos); e.revelado.exposicion.value = suave(this.aparece); e.revelado.destello.value.setScalar(0); e.revelado.onda.value.w = 0;
    e.sacudida.set(0, 0, 0); this.encuadrar();
    e.rayos.actualizar(real, e.camara); e.mover(real, tiempo);
  }
  private colocar(): void {
    const v = this.vista!, { e } = this, y = new THREE.Quaternion().setFromAxisAngle(ARRIBA, this.vuelta + this.vaiven), sube = this.show.alzada, r = v.forma.escala, w = e.mesa.u;
    this.pedestal.malla.quaternion.copy(y);
    if (!this.pieza!.abierta) { v.giro.copy(y).multiply(this.sitios[0]!.q); v.posarCerrada(sube); e.sitio.copy(v.centro); w.uSombra.value.set(0, 0, r, 0.85 * this.show.sombra * Math.max(0, 1 - sube * 1.1)); w.uSombra2.value.w = 0; return; }
    this.sitios.forEach(({ mitad, q, c }, i) => {
      const p = c.clone().applyQuaternion(y); p.y += sube * (i ? 0.6 : 1); colocar(mitad, p, y.clone().multiply(q));
      if (!i) e.sitio.copy(p); (i ? w.uSombra2 : w.uSombra).value.set(p.x, p.z, r * 0.8, 0.85 * this.show.sombra * Math.max(0, 1 - sube));
    });
  }
  private alumbrar(): void {
    const v = this.vista!, { e, show } = this, r = v.forma.escala, extra = show.luz * 1.4;
    e.luzPiedra.color.copy(v.colores.luz); e.luzPiedra2.color.copy(v.colores.luz2);
    if (!this.pieza!.abierta) { v.uRoca.uFuga.value = this.fuga * Math.min(1.5, 0.6 + 0.4 * this.propia); e.luzPiedra.position.copy(v.centro); e.luzPiedra.intensity = v.uRoca.uFuga.value * 4.2 + extra; e.luzPiedra2.intensity = 0; return; }
    v.encendido = 1.12 * (0.55 + 0.45 * this.propia);
    this.sitios.forEach(({ mitad: m }, i) => {
      const n = m.boca.clone().applyQuaternion(m.grupo.quaternion), c = m.centro.clone().applyQuaternion(m.grupo.quaternion).add(m.grupo.position), l = i ? e.luzPiedra2 : e.luzPiedra;
      l.position.copy(c).addScaledVector(n, r * 0.8); l.intensity = (i ? 1.8 : 4.4 + extra) * (0.35 + 0.65 * this.propia);
    });
  }
  /** Encaja la pieza y el borde del pedestal en lo que queda libre de la pantalla. */
  private encuadrar(): void {
    const { e, tapaVista: tapa } = this, v = this.vista!, r = v.forma.escala, util = (1 - tapa.derecha) * e.camara.aspect;
    e.margenAbajo = tapa.abajo - tapa.arriba;
    if (tapa.derecha > 0.001) e.camara.setViewOffset(e.ancho, e.alto, (tapa.derecha * e.ancho) / 2, 0, e.ancho, e.alto); else if (e.camara.view?.enabled) e.camara.clearViewOffset();
    const abierta = this.pieza!.abierta, ancho = r * (abierta ? 1.78 : 1.42), alto = r * (abierta ? 1.52 : 1.42), t = Math.tan(THREE.MathUtils.degToRad(e.camara.fov / 2));
    e.distancia = Math.max(ancho / (t * util * 0.9), alto / (t * (1 - tapa.abajo - tapa.arriba) * 0.9));
    e.mira.set(0, this.medio * (abierta ? 0.86 : 0.8) + this.show.alzada * 0.5, 0); e.elevacion = this.alto; e.zoom = this.zoom; e.colocarCamara();
  }
  pintar(tiempo: number): void { if (this.vista) this.e.pintar(this.vista, tiempo); }

  // ───────────── retratos ─────────────
  /** Una imagen quieta de lo que hay puesto, del tamaño que se pida. Después hay que volver a medir la pantalla. */
  retratar(ancho: number, alto: number, abajo: number, como: 'frente' | 'actual', muestras = this.e.ajustes.muestras): HTMLCanvasElement {
    const { e } = this, v = this.vista!, instante = 3.21, antes = { vuelta: this.vuelta, vaiven: this.vaiven, zoom: this.zoom, alto: this.alto, tapaVista: this.tapaVista };
    if (como === 'frente') { this.vuelta = this.frente; this.zoom = 1; this.alto = this.pieza!.abierta ? 0.27 : 0.22; this.vaiven = 0; }
    this.tapaVista = { abajo, derecha: 0, arriba: 0 }; this.show.mudo = true;
    e.medirFoto(ancho, alto, muestras); this.colocar(); this.show.retrato(v, this.pieza!.abierta, e.sitio); this.colocar(); this.alumbrar(); this.telon.actualizar(1); e.ambiente.actualizar(1, instante, true);
    e.revelado.exposicion.value = 1; this.encuadrar(); e.rayos.actualizar(0, e.camara); e.pintar(v, instante);
    const c = document.createElement('canvas'); c.width = ancho; c.height = alto; c.getContext('2d')!.drawImage(e.renderer.domElement, 0, 0, ancho, alto);
    e.polvo.vaciar(); e.brillos.vaciar(); e.rayos.apagar(); Object.assign(this, antes); this.show.mudo = false;
    return c;
  }
}
