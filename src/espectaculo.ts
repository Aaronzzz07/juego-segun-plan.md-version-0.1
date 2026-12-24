// Lo que pasa cuando una piedra enseña algo raro y lo que sigue haciendo después.
// Cuanto más raro, más ocupa: destello, luz de la escena, cámara lenta o pantalla completa.
import * as THREE from 'three';
import { GRAVEDAD, SORPRESA } from './config.ts';
import type { Mutacion } from './datos/mutaciones.ts';
import type { Escena } from './dibujo/escena.ts';
import { motaDe } from './dibujo/motas.ts';
import type { VistaPiedra } from './dibujo/vista.ts';
import { Azar, type Vec3 } from './reglas/azar.ts';
import { rarezaDe } from './reglas/capas.ts';
import { Sonido } from './sonido.ts';

const suave = (u: number): number => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** Nunca se despierta, así que nunca suena. */
class Callado extends Sonido {}

export class Espectaculo {
  /** Rareza de la sorpresa en curso (0 = ninguna) y segundos que lleva. */
  nivel = 0; private t = 99; private abierta = false;
  /** Lo que la piedra flota, tiembla y brilla de más por culpa de su anomalía. */
  alzada = 0; temblor = 0; luz = 0;
  sacude = 0;
  private e: Escena; private sonido: Sonido;
  /** Para los retratos: sin truenos ni latidos. */
  mudo = false; private callado: Sonido | null = null;
  private get s(): Sonido { return this.mudo ? (this.callado ??= new Callado()) : this.sonido; }
  private a = new Azar(53, 'espectaculo');
  private espera = 1; private resto = new Map<string, number>(); private latio = 0;

  constructor(e: Escena, s: Sonido) { this.e = e; this.sonido = s; }

  /** Suelta una partícula de una mutación, con sus colores. */
  soltar(v: VistaPiedra, m: Mutacion, o: THREE.Vector3, hacia: THREE.Vector3, vel: number, abierto: number, talla: number): void {
    if (m.particulas === 'ninguna') return;
    const { mota, tapa, prisa } = motaDe(m.particulas, talla, this.a.elegir(v.colores.capa[m.capa]), this.a.fraccion());
    (tapa ? this.e.polvo : this.e.brillos).nube(o, hacia, vel * prisa, abierto, mota);
  }
  colorDe(v: VistaPiedra, m: Mutacion): THREE.Color { return m.efecto === 'bicolor' ? v.colores.luz2 : v.colores.capa[m.capa][2]; }

  /** Aparece algo nuevo. La más rara (la primera) manda; las demás la acompañan. */
  presentar(v: VistaPiedra, l: readonly Mutacion[], abierta: boolean, destellos: boolean): void {
    this.nivel = 0; this.t = 0; this.abierta = abierta; const m = l[0]; if (!m) return;
    const c = v.colores.capa[m.capa], nivel = rarezaDe(m), k = this.e.ajustes.particulas, o = v.centro.clone();
    this.nivel = nivel;
    this.e.ambiente.entrar(m.efecto, nivel, c);
    l.forEach((x, i) => this.s.mutacion(x.sonido, v.piedra.mineral, (nivel >= 3 ? 0.22 : 0.08) + i * 0.25 + (abierta ? 0.35 : 0)));
    if (!abierta) for (const x of l) for (let i = 0; i < SORPRESA[nivel]!.motas * k; i++) { const d = this.a.direccion(), q = v.aMundo(d, 1.04); this.soltar(v, x, q, q.clone().sub(o).normalize(), this.a.entre(0.5, 1.7), 0.5, 0.02); }
    if (m.efecto === 'meteorito' || m.efecto === 'sol') this.sacude = 0.06 + 0.02 * nivel;
    if (destellos && nivel === 4) this.luz = 2.5;
  }
  /** Una piedra que ya traía cosas a la vista: el taller se pone como estaba, sin fanfarria. */
  recordar(v: VistaPiedra, l: readonly Mutacion[], peso = 1): void {
    const m = l[0]; if (!m) return;
    this.e.ambiente.entrar(m.efecto, rarezaDe(m), v.colores.capa[m.capa], SORPRESA[rarezaDe(m)]!.queda * peso, true);
  }
  terminar(prisa = 3): void { this.nivel = 0; this.t = 99; this.alzada = this.temblor = this.luz = this.sacude = 0; this.e.ambiente.salir(prisa); this.e.rayos.apagar(); this.e.revelado.onda.value.w = 0; }

  get enCurso(): boolean { return this.nivel > 0 && this.t < SORPRESA[this.nivel]!.dura; }
  /** Hasta cuándo se lee el nombre de lo que ha salido. */
  get rotula(): boolean { return this.nivel > 0 && this.t < SORPRESA[this.nivel]!.dura - 0.35; }
  /** Mientras dura lo gordo no se golpea ni se vende: hay que mirarlo. */
  get bloquea(): boolean { return this.nivel > 0 && this.t < SORPRESA[this.nivel]!.bloqueo; }
  /** A qué velocidad corre el tiempo de la piedra. */
  get ritmo(): number { const s = SORPRESA[this.nivel]!; return this.enCurso && s.lenta < 1 ? s.lenta + (1 - s.lenta) * suave((this.t - s.bloqueo * 0.7) / (s.bloqueo * 0.6)) : 1; }
  /** Cuánto entra en escena, de 0 a 1 y de vuelta. */
  get plano(): number { const s = SORPRESA[this.nivel]!; return this.enCurso && this.nivel >= 2 ? suave(this.t / 0.5) * (1 - suave((this.t - s.dura * 0.72) / (s.dura * 0.28))) : 0; }
  get acerca(): number { return 1 - (1 - SORPRESA[this.nivel]!.acerca) * this.plano; }

  /** Un punto de la piedra que se vea: de la cáscara o de dentro del hueco. */
  private punto(v: VistaPiedra, abierta: boolean): THREE.Vector3 {
    const m = v.mitades[0]!;
    if (abierta) {
      const p = v.mitades.reduce((x, y) => (y.grupo.position.z > x.grupo.position.z ? y : x), m), d = this.a.direccion(), b = p.boca, s = d[0] * b.x + d[1] * b.y + d[2] * b.z;
      const q: Vec3 = s > 0 ? [d[0] - 2 * s * b.x, d[1] - 2 * s * b.y, d[2] - 2 * s * b.z] : d, r = v.forma.hueco(q) * 0.78;
      return p.grupo.localToWorld(new THREE.Vector3(q[0] * r, q[1] * r, q[2] * r));
    }
    let p = v.aMundo(this.a.direccion(), 1.02); for (let i = 0; i < 6 && p.z < v.centro.z + 0.1; i++) p = v.aMundo(this.a.direccion(), 1.02);
    return p;
  }
  private chispazo(v: VistaPiedra, abierta: boolean, largo: number, vida = 0.16): void {
    const a = this.punto(v, abierta); let b = this.punto(v, abierta), d = 9;
    for (let i = 0; i < 7; i++) { const x = this.punto(v, abierta), y = Math.abs(x.distanceTo(a) - largo); if (y < d) { d = y; b = x; } }
    const c = v.centro, medio = a.clone().add(b).multiplyScalar(0.5); if (!abierta) medio.sub(c).setLength(v.forma.escala * 1.2).add(c);
    this.e.rayos.lanzar(a, medio, 0.03, 0.2, vida); this.e.rayos.lanzar(medio, b, 0.024, 0.2, vida);
  }

  /** Cada fotograma: lo que hace la piedra con lo que ya ha enseñado. `sitio` = centro de lo que se mira. */
  vivir(v: VistaPiedra, abierta: boolean, dt: number, real: number, tiempo: number, sitio: THREE.Vector3, destellos: boolean): void {
    const { e, a } = this, k = v.visto.anomalia, x = v.anomalia.efecto, r = v.forma.escala, brio = e.ajustes.particulas;
    this.avanzar(real); v.revelar(real);
    this.luz = Math.max(0, this.luz - real * 3.2); this.sacude = Math.max(0, this.sacude - real * 0.12);
    v.rayo = Math.max(0, v.rayo - real * (v.rayo > 0.5 ? 5 : 1.9)); e.ambiente.cielo.u.uRayo!.value = destellos ? v.rayo : v.rayo * 0.25;
    this.espera -= dt; this.temblor = 0;
    let meta = 0;

    // Lo que suelta cada capa: más cuanto más rara.
    for (const m of [v.recubrimiento, v.interior, v.anomalia]) {
      const visto = v.visto[m.capa]; if (visto <= 0 || m.particulas === 'ninguna') continue;
      let n = (this.resto.get(m.id) ?? 0) + dt * visto * brio * (1.6 + 1.5 * rarezaDe(m)) * (m.id === 'agujero-negro' ? 6 : m.efecto === 'tibia' ? 2.4 : 1);
      for (; n >= 1; n--) {
        if (m.efecto === 'agujero') {
          // Cae en espiral hacia el centro.
          const g = a.entre(0, 6.283), d = r * a.entre(1.7, 2.7), h = a.entre(-0.5, 0.5) * r, p = new THREE.Vector3(Math.cos(g) * d, h, Math.sin(g) * d), t = a.entre(1.1, 1.7), { mota } = motaDe(m.particulas, 0.017, a.elegir(v.colores.capa.anomalia), 0);
          const vel = p.clone().multiplyScalar(-0.72 / t).add(new THREE.Vector3(-p.z, 0, p.x).multiplyScalar(0.62 / t)); p.add(sitio); if (p.y > 0.05) e.brillos.soltar(p.x, p.y, p.z, vel.x, vel.y, vel.z, { ...mota, vida: t });
        } else if (m.efecto === 'hielo' || m.efecto === 'escarcha') this.soltar(v, m, sitio.clone().add(new THREE.Vector3(a.entre(-1.6, 1.6), a.entre(0.7, 1.7), a.entre(-1, 1.2)).multiplyScalar(r)), ARRIBA, 0.1, 1.4, 0.013);
        else { const p = this.punto(v, abierta && m.capa !== 'recubrimiento'); this.soltar(v, m, p, p.clone().sub(sitio).normalize().addScaledVector(ARRIBA, 0.7), 0.4, 0.5, 0.014); }
      }
      this.resto.set(m.id, n);
    }

    if (k > 0 && x === 'chispeante' && this.espera <= 0) {
      this.espera = a.suerte(300) ? 0.09 : a.entre(0.5, 1.7); this.chispazo(v, abierta, r * a.entre(0.4, 1)); this.luz = Math.max(this.luz, destellos ? 0.7 : 0.2); this.s.chispa();
    }
    if (k > 0 && x === 'tormenta' && this.espera <= 0) {
      const eco = a.suerte(380); this.espera = eco ? 0.13 : a.entre(1.1, 3); v.rayo = 1; this.luz = Math.max(this.luz, destellos ? 1.6 : 0.3); if (!eco) this.s.trueno(this.enCurso ? 0.8 : 0.42);
      const nube = v.sitioNube, u = v.mitades[0]!.flota.find((f) => f.cual === 'tormenta');
      if (abierta) for (let i = 0; i < 2; i++) this.chispazo(v, true, r * a.entre(0.8, 1.4), 0.22);
      else if (nube) { const p = v.aMundo(v.aLocal(v.centro.clone().add(new THREE.Vector3(a.entre(-0.6, 0.6), 1, a.entre(0, 0.7)))), 1.01), d = nube.clone().add(new THREE.Vector3(a.entre(-0.5, 0.5) * r, -0.1 * r, a.entre(-0.1, 0.3) * r)); e.rayos.lanzar(d, p, 0.034, 0.2, 0.24); for (let i = 0; i < 6 * brio; i++) this.soltar(v, v.anomalia, p, ARRIBA, 1.4, 0.8, 0.014); }
      const w = e.ambiente.cielo.u.uCentro!.value as THREE.Vector2; e.ambiente.cielo.u.uPunto!.value.set(w.x + a.entre(-4, 4), w.y + a.entre(1.5, 4)); if (u) (u.pieza as unknown as { u: Record<string, THREE.IUniform> }).u.uChispa!.value.set(...a.direccion()).multiplyScalar(0.5);
    }
    if (k > 0 && x === 'temblorosa') {
      // A rachas: tiembla, para y vuelve. Tapa a propósito los temblores de verdad.
      const racha = Math.sin(tiempo * 1.7) + Math.sin(tiempo * 2.9 + 1) + (this.enCurso ? 2 : 0), f = suave((racha - 0.35) / 0.9);
      this.temblor = 0.021 * f * k; if (this.espera <= 0 && f > 0.5) { this.espera = 0.55; this.s.temblar(abierta ? 0.4 : 0.7); }
    }
    if (x === 'flotante') meta = k * r * (0.34 + 0.05 * Math.sin(tiempo * 1.25));
    if (k > 0 && x === 'latido') { const u = Math.floor(tiempo / 1.05); if (u !== this.latio) { this.latio = u; this.s.latir(this.enCurso ? 0.75 : 0.34); } }
    e.ambiente.cielo.u.uPulso!.value = v.uRoca.uPulso.value;
    // Las casi imposibles levantan la piedra del suelo mientras la mesa desaparece.
    if (this.nivel === 4 && this.enCurso) meta = Math.max(meta, r * 0.42 * this.plano);
    this.alzada += (meta - this.alzada) * Math.min(1, real * 3);
  }
  private avanzar(real: number): void {
    const antes = this.t, s = SORPRESA[this.nivel]!, o = this.e.revelado.onda.value; this.t += real;
    if (this.nivel && antes < s.dura && this.t >= s.dura) this.e.ambiente.calmar(s.queda);
    const u = this.t / (0.7 + 0.18 * this.nivel);
    o.z = 0.12 + u * 1.15; o.w = this.nivel && u < 1 ? s.onda * (1 - u) * (this.abierta ? 0.7 : 1) : 0;
  }
  /** Los retratos de la galería: un instante bonito de cada anomalía. */
  retrato(v: VistaPiedra, abierta: boolean, sitio: THREE.Vector3): void {
    const x = v.anomalia.efecto, r = v.forma.escala; this.e.rayos.apagar();
    if (x === 'chispeante') for (let i = 0; i < 3; i++) this.chispazo(v, abierta, r * (0.6 + i * 0.25), 9);
    if (x === 'tormenta') { v.rayo = 0.8; if (abierta) for (let i = 0; i < 2; i++) this.chispazo(v, true, r, 9); }
    if (x === 'flotante') this.alzada = r * 0.36;
    if (x === 'temblorosa') for (let i = 0; i < 26; i++) { const g = this.a.entre(0, 6.283); this.soltar(v, v.anomalia, new THREE.Vector3(sitio.x + Math.cos(g) * r * 1.1, 0.1, sitio.z + Math.sin(g) * r * 1.1), ARRIBA, 1.1, 1.2, 0.022); }
    for (let i = 0; i < 26; i++) { this.vivir(v, abierta, 0.12, 0, 3, sitio, true); this.e.brillos.actualizar(0.06, 3); this.e.polvo.actualizar(0.06, 3); }
  }
  /** Peso con el que caen las cosas en la mesa. */
  gravedad(g: number): void { this.e.esquirlas.gravedad = GRAVEDAD * g; this.e.polvo.gravedad = this.e.brillos.gravedad = Math.max(0.2, g); }
}
