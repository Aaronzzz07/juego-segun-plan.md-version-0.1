// La luz del taller: cambia con la mina de la piedra y con lo que vaya apareciendo en ella.
import * as THREE from 'three';
import { minaDe } from '../datos/minas.ts';
import type { Luz } from '../datos/vitrinas.ts';
import { Cielo, MODOS, type Modo } from './cielo.ts';
import { CON_ESCENA, Escenas } from './escenas.ts';
import type { Mesa } from './mesa.ts';
import type { Revelado } from './revelado.ts';

/** Cómo se transforma el taller con cada efecto, a plena fuerza. Añadir una escena es añadir una entrada. */
interface Aire {
  cielo: Partial<Record<Modo, number>>;
  /** Cuánto se apagan las luces de siempre, cuánto se tiñen y cuánto desaparece la mesa. */
  sombra: number; tinte: number; vacio: number;
  escarcha?: number; borde?: number;
}
const AIRES: Record<string, Aire> = {
  obsidiana: { cielo: { lava: 1 }, sombra: 0.62, tinte: 0.75, vacio: 0.45, borde: 0.10 },
  hielo: { cielo: { hielo: 1 }, sombra: 0.4, tinte: 0.7, vacio: 0.4, escarcha: 1 },
  meteorito: { cielo: { meteoros: 1, estrellas: 0.7 }, sombra: 0.6, tinte: 0.5, vacio: 1, borde: 0.12 },
  galaxia: { cielo: { nebulosa: 1, estrellas: 1 }, sombra: 0.6, tinte: 0.6, vacio: 0.75 },
  aurora: { cielo: { aurora: 1, estrellas: 0.55 }, sombra: 0.55, tinte: 0.6, vacio: 0.55 },
  sol: { cielo: { sol: 1 }, sombra: 0.35, tinte: 0.85, vacio: 1, borde: 0.16 },
  tormenta: { cielo: { tormenta: 1 }, sombra: 0.68, tinte: 0.5, vacio: 0.4 },
  latido: { cielo: { latido: 1 }, sombra: 0.72, tinte: 0.8, vacio: 0.6, borde: 0.3 },
  agujero: { cielo: { vacio: 1 }, sombra: 0.78, tinte: 0.6, vacio: 1 },
  // Las que traen su propia escena (`escenas.ts`).
  dragon: { cielo: {}, sombra: 0.5, tinte: 0.6, vacio: 0.45, borde: 0.10 },
  glifos: { cielo: {}, sombra: 0.4, tinte: 0.6, vacio: 0.4 },
  mercurio: { cielo: {}, sombra: 0.35, tinte: 0.5, vacio: 0.75 },
  invisible: { cielo: {}, sombra: 0.6, tinte: 0.2, vacio: 1 },
  agua: { cielo: {}, sombra: 0.5, tinte: 0.7, vacio: 0.6, borde: 0.08 },
  geoda: { cielo: {}, sombra: 0.5, tinte: 0.65, vacio: 0.7 },
  esqueleto: { cielo: {}, sombra: 0.42, tinte: 0.55, vacio: 0.4 },
  ciudad: { cielo: {}, sombra: 0.55, tinte: 0.45, vacio: 1 },
  sombra: { cielo: {}, sombra: 0.3, tinte: 0.5, vacio: 0 },
  invertida: { cielo: {}, sombra: 0.42, tinte: 0.55, vacio: 0.8 },
  duplicada: { cielo: {}, sombra: 0.5, tinte: 0.6, vacio: 0.6 },
  tiempo: { cielo: {}, sombra: 0.55, tinte: 0.5, vacio: 1 },
};
/** Las raras no traen cielo propio: solo cambian la luz. */
const RARA: Aire = { cielo: {}, sombra: 0.32, tinte: 0.7, vacio: 0 };

const suave = (u: number): number => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
interface Activa { aire: Aire; efecto: string; c: readonly THREE.Color[]; peso: number; meta: number; prisa: number }

export class Ambiente {
  readonly cielo = new Cielo(); readonly escenas = new Escenas(this.cielo.malla, this.cielo.u.uCentro!); private ahora = 0;
  readonly principal = new THREE.DirectionalLight(0xffe6cb, 2.3);
  readonly contraluz = new THREE.DirectionalLight(0xbcd2ff, 3.4);
  readonly hemi = new THREE.HemisphereLight(0x8fa0c8, 0x2a1c14, 0.45);
  private mesa: Mesa; private rev: Revelado; private escena: THREE.Scene;
  private mina = minaDe('cantera'); private base = { principal: new THREE.Color(), contra: new THREE.Color(), cielo: new THREE.Color(), suelo: new THREE.Color(), fondo: new THREE.Color(), polvo: new THREE.Color(), p: 0, k: 0, estrellas: 0, tierra: 0, abismo: 0, cubre: 0, sala: 0.7 };
  /** En el museo no hay mesa. */
  private expuesta = false;
  private meta = { ...this.base };
  private activas: Activa[] = [];
  private tinte = new THREE.Color();

  constructor(escena: THREE.Scene, mesa: Mesa, rev: Revelado) { this.escena = escena; this.mesa = mesa; this.rev = rev; this.ponerMina('cantera', true); }

  ponerMina(id: string, yaMismo = false): void {
    this.expuesta = false; this.mina = minaDe(id); const a = this.mina.ambiente, c = (h: string): THREE.Color => new THREE.Color(h);
    this.meta = { principal: c(a.principal), contra: c(a.contra), cielo: c(a.cielo), suelo: c(a.suelo), fondo: c(a.fondo), polvo: c(this.mina.barro || '#6b5a48'), p: a.fuerza, k: a.fuerzaContra, estrellas: a.estrellas, tierra: a.estrellas, abismo: id === 'fosa' ? 1 : 0, cubre: id === 'luna' ? 0.62 : id === 'cantera' ? 0 : id === 'fosa' ? 0.2 : 0.28, sala: 0.7 };
    if (yaMismo) this.mezclar(1);
  }
  /** Para una pieza del museo: el cielo es el de su mina, pero los focos los elige quien la expone. */
  exponer(id: string, l: Luz, yaMismo = false): void {
    this.ponerMina(id); this.expuesta = true; const c = (h: string): THREE.Color => new THREE.Color(h), x = l.luz;
    this.meta = { ...this.meta, principal: c(x.principal), contra: c(x.contra), cielo: c(x.cielo), suelo: c(x.suelo), p: x.fuerza, k: x.fuerzaContra, sala: l.sala };
    if (yaMismo) this.mezclar(1);
  }
  private mezclar(k: number): void {
    const b = this.base, m = this.meta;
    for (const x of ['principal', 'contra', 'cielo', 'suelo', 'fondo', 'polvo'] as const) b[x] = b[x].clone().lerp(m[x], k);
    for (const x of ['p', 'k', 'estrellas', 'tierra', 'abismo', 'cubre', 'sala'] as const) b[x] += (m[x] - b[x]) * k;
  }
  /** Entra la escena de una mutación; las que hubiera se retiran. */
  entrar(efecto: string, nivel: number, c: readonly THREE.Color[], peso = 1, yaMismo = false): void {
    const aire = AIRES[efecto] ?? (nivel >= 2 ? RARA : null);
    for (const a of this.activas) if (a.efecto !== efecto) { a.meta = 0; a.prisa = 1.6; }
    if (!aire) return;
    let a = this.activas.find((x) => x.efecto === efecto);
    if (!a) this.activas.push(a = { aire, efecto, c, peso: 0, meta: 0, prisa: 2.6 });
    if (a.meta === 0) this.escenas.empezar(efecto, this.ahora, yaMismo);
    a.meta = peso; a.prisa = 2.6; a.c = c; if (yaMismo) a.peso = peso;
  }
  /** Tras la sorpresa se queda de fondo, más discreta. */
  calmar(peso: number, prisa = 0.9): void { for (const a of this.activas) if (a.meta > 0) { a.meta = peso; a.prisa = prisa; } }
  salir(prisa = 3): void { for (const a of this.activas) { a.meta = 0; a.prisa = prisa; } }
  vaciar(): void { this.activas = []; }

  actualizar(dt: number, tiempo: number, destellos: boolean): void {
    this.mezclar(Math.min(1, dt * 2.2)); this.ahora = tiempo;
    for (const a of this.activas) a.peso += (a.meta - a.peso) * Math.min(1, dt * a.prisa);
    this.activas = this.activas.filter((a) => a.meta > 0 || a.peso > 0.004);
    const u = this.cielo.u, b = this.base, suma = (f: (a: Aire) => number | undefined): number => Math.min(1, this.activas.reduce((s, a) => s + (f(a.aire) ?? 0) * a.peso, 0));
    u.uT!.value = tiempo; u.uFondo!.value.copy(b.fondo);
    for (const m of MODOS) u[`k_${m}`]!.value = suma((a) => a.cielo[m]);
    u.k_estrellas!.value = Math.max(u.k_estrellas!.value, b.estrellas); u.k_tierra!.value = b.tierra * (1 - Math.min(1, this.activas.reduce((s, a) => s + (Object.keys(a.aire.cielo).length || CON_ESCENA.has(a.efecto) ? 0.85 * a.peso : 0), 0))); u.k_abismo!.value = b.abismo;
    this.escenas.actualizar(tiempo, (id) => { const a = this.activas.find((x) => x.efecto === id); return a ? { k: suave(a.peso * 1.5), c: a.c } : null; });
    const fuerte = [...this.activas].sort((x, y) => y.peso - x.peso)[0];
    if (fuerte) [u.uC0, u.uC1, u.uC2].forEach((x, i) => (x!.value as THREE.Color).lerp(fuerte.c[i]!, fuerte.peso > 0.02 && this.activas.length > 1 ? Math.min(1, dt * 5) : 1));
    const sombra = suma((a) => a.sombra), tinte = suma((a) => a.tinte), vacio = Math.min(1, this.activas.reduce((s, a) => s + a.aire.vacio * suave((a.peso - 0.5) / 0.45), 0)); this.tinte.copy(fuerte ? fuerte.c[2]! : b.principal);
    this.principal.color.copy(b.principal).lerp(this.tinte, tinte * 0.8); this.principal.intensity = b.p * (1 - sombra * 0.85);
    this.contraluz.color.copy(b.contra).lerp(this.tinte, tinte); this.contraluz.intensity = b.k * (1 - sombra * 0.45);
    this.hemi.color.copy(b.cielo).lerp(this.tinte, tinte * 0.6); this.hemi.groundColor.copy(b.suelo); this.hemi.intensity = 0.45 * (1 - sombra * 0.6);
    this.escena.environmentIntensity = b.sala * (1 - sombra * 0.55);
    this.mesa.malla.material.opacity = 1 - vacio; this.mesa.malla.visible = vacio < 0.99 && !this.expuesta; this.mesa.u.uPolvo.value.set(b.polvo.r, b.polvo.g, b.polvo.b, b.cubre);
    this.rev.escarcha.value = suma((a) => a.escarcha);
    const borde = suma((a) => a.borde) * (fuerte?.efecto === 'latido' && destellos ? 0.35 + 1.5 * u.uPulso!.value : 1);
    this.rev.borde.value.copy(fuerte ? fuerte.c[0]! : this.tinte).multiplyScalar(borde);
  }
}
