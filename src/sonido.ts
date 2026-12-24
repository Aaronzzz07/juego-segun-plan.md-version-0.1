// Todo el sonido se sintetiza al momento. No hay archivos de audio.
import { Azar } from './reglas/azar.ts';
import { VOCES } from './sonidos-raros.ts';

/** Escala propia de cada mineral, para que cada apertura suene distinta. */
const ACORDES: Record<string, number[]> = {
  amatista: [196, 293.7, 392, 493.9, 740], citrino: [220, 329.6, 440, 554.4, 830.6], 'cuarzo-ahumado': [146.8, 220, 293.7, 349.2, 523.3],
  celestina: [261.6, 392, 523.3, 659.3, 987.8], fluorita: [207.7, 311.1, 415.3, 523.3, 784], calcita: [233.1, 349.2, 466.2, 587.3, 880],
  dioptasa: [185, 277.2, 370, 466.2, 698.5], rodocrosita: [174.6, 261.6, 349.2, 440, 659.3],
  'cuarzo-rosa': [164.8, 247.2, 329.6, 415.3, 622.9], aguamarina: [277.2, 415.8, 554.4, 659.7, 986.8], barita: [155.6, 207.7, 311.2, 415.5, 622.4],
  pirita: [138.6, 207.9, 277.2, 329.9, 493.4], granate: [130.8, 196.2, 261.6, 329.6, 494.4], turmalina: [246.9, 370.4, 493.8, 622.2, 933.3],
  apofilita: [293.7, 440.5, 587.4, 740.1, 1110.2], aragonito: [196, 261.7, 392, 523.3, 784], vanadinita: [146.8, 220.2, 293.6, 349.4, 522.6],
  azurita: [164.8, 247.2, 329.6, 392.2, 586.7], selenita: [311.1, 466.7, 622.2, 784, 1176], topacio: [233.1, 349.6, 466.2, 587.4, 881.1],
  wulfenita: [220, 330, 440, 554.4, 831.6], epidota: [174.6, 261.9, 349.2, 415.5, 621.6], peridoto: [261.6, 349.2, 523.2, 698.5, 1046.4],
  estibina: [123.5, 185.2, 247, 293.9, 439.7], cinabrio: [138.6, 207.9, 277.2, 349.3, 523.9], adamita: [277.2, 370.1, 554.4, 740.1, 1108.8],
  tanzanita: [207.7, 311.5, 415.4, 494.3, 739.4], halita: [185, 277.5, 370, 466.2, 699.3], cobaltocalcita: [246.9, 370.4, 493.8, 622.2, 933.3],
  alejandrita: [155.6, 233.4, 311.2, 370.3, 553.9],
};

/** Cuántas veces responde una piedra que no enseña sus grietas: una por cada quinto que lleva abierto. */
export const ONDAS = (luz: number): number => 1 + Math.min(4, Math.floor(luz * 5));
export class Sonido {
  private ctx: AudioContext | null = null;
  private seco!: GainNode; private eco!: GainNode; private general!: GainNode;
  private ruido!: AudioBuffer;
  readonly a = new Azar(4242, 'sonido');
  private _activo = true;
  get activo(): boolean { return this._activo; }
  set activo(v: boolean) { this._activo = v; if (this.ctx) this.general.gain.setTargetAtTime(v ? 0.9 : 0, this.ctx.currentTime, 0.02); }

  /** Los navegadores solo dejan sonar tras un toque: se llama en cada uno. */
  despertar(): void {
    try {
      if (!this.ctx) this.montar();
      const c = this.ctx!;
      if (c.state !== 'running') void c.resume().catch(() => undefined);
    } catch { /* sin audio: el juego sigue igual */ }
  }
  dormir(): void { if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => undefined); }

  private montar(): void {
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' });
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.009; comp.release.value = 0.14;
    // Recorte suave: da cuerpo a los graves en altavoces pequeños y nunca deja saturar.
    const empuje = c.createGain(), suave = c.createWaveShaper(), curva = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) curva[i] = Math.tanh((i / 512 - 1) * 3) * 0.96;
    suave.curve = curva; suave.oversample = '2x'; empuje.gain.value = 0.92;
    this.general = c.createGain(); this.general.gain.value = this._activo ? 0.9 : 0;
    this.seco = c.createGain(); this.eco = c.createGain(); this.eco.gain.value = 0.55;
    const conv = c.createConvolver(), n = Math.round(c.sampleRate * 2.2), b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let s = 0; for (let i = 0; i < n; i++) { const u = i / n; s += (this.a.entre(-1, 1) - s) * (0.75 - 0.6 * u); d[i] = s * Math.pow(1 - u, 3.2); } }
    conv.buffer = b;
    this.seco.connect(comp); this.eco.connect(conv).connect(comp); comp.connect(empuje).connect(suave).connect(this.general).connect(c.destination);
    this.ruido = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = this.a.entre(-1, 1);
  }
  private get listo(): boolean { return this._activo && this.ctx?.state === 'running'; }

  tono(f: number, t: number, dura: number, vol: number, op: { a?: number; hasta?: number; tipo?: OscillatorType; eco?: number; pan?: number } = {}): void {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), ini = c.currentTime + t, at = op.a ?? 0.002;
    o.type = op.tipo ?? 'sine'; o.frequency.setValueAtTime(f, ini);
    if (op.hasta) o.frequency.exponentialRampToValueAtTime(op.hasta, ini + dura);
    g.gain.setValueAtTime(0.0001, ini); g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), ini + at); g.gain.exponentialRampToValueAtTime(0.0001, ini + at + dura);
    this.salida(o.connect(g), op.eco ?? 0.15, op.pan); o.start(ini); o.stop(ini + at + dura + 0.05);
  }
  soplo(t: number, dura: number, vol: number, op: { tipo?: BiquadFilterType; f?: number; hasta?: number; q?: number; a?: number; eco?: number; pan?: number } = {}): void {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), ini = c.currentTime + t, at = op.a ?? 0.001;
    s.buffer = this.ruido; s.loop = true;
    f.type = op.tipo ?? 'bandpass'; f.frequency.setValueAtTime(op.f ?? 1800, ini); f.Q.value = op.q ?? 0.8;
    if (op.hasta) f.frequency.exponentialRampToValueAtTime(op.hasta, ini + at + dura);
    g.gain.setValueAtTime(0.0001, ini); g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), ini + at); g.gain.exponentialRampToValueAtTime(0.0001, ini + at + dura);
    s.connect(f); this.salida(f.connect(g), op.eco ?? 0.1, op.pan); s.start(ini, this.a.fraccion() * 0.9); s.stop(ini + at + dura + 0.05);
  }
  private salida(n: AudioNode, eco: number, pan = 0): void {
    const c = this.ctx!;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; n = n.connect(p); }
    n.connect(this.seco);
    if (eco > 0) { const e = c.createGain(); e.gain.value = eco; n.connect(e).connect(this.eco); }
  }

  carga(nivel: number): void { if (this.listo) { this.tono(190 + nivel * 62, 0, 0.09, 0.07 + nivel * 0.014, { tipo: 'triangle', eco: 0 }); this.soplo(0, 0.03, 0.07, { f: 2600, eco: 0 }); } }

  golpe(fuerza: number, progreso: number, talla: number, veta: number, mineral: string, voz: number, queja: number): void {
    if (!this.listo) return;
    const v = 0.16 + fuerza * 0.15, f0 = (330 + this.a.entre(-18, 18)) / talla;
    this.tono(170 / talla, 0, 0.17 + fuerza * 0.035, v * 0.9, { hasta: 46, eco: 0.1 });
    // Cuerpo medio: lo que se oye en el altavoz de un móvil.
    this.tono(460 / talla, 0, 0.07 + fuerza * 0.012, v * 0.5, { hasta: 150, tipo: 'triangle', eco: 0.12 }); this.soplo(0, 0.05 + fuerza * 0.012, v * 0.6, { f: 980, q: 0.9, eco: 0.15 });
    this.soplo(0, 0.022 + fuerza * 0.007, v * 0.85, { f: 2300 - fuerza * 180, q: 0.6, eco: 0.18 });
    this.soplo(0, 0.09, v * 0.32, { tipo: 'lowpass', f: 700, eco: 0.1 });
    // Los modos de la roca: más hueca cuanto más cerca está de abrirse.
    [1, 2.32, 3.61, 5.43, 7.9].forEach((m, i) => this.tono(f0 * m * (1 - 0.16 * progreso), 0, 0.05 + 0.10 * progreso / (1 + i * 0.4), (v * 0.26) / (1 + i * 0.7), { eco: 0.15 + 0.35 * progreso }));
    [2310, 3940, 6120].forEach((m, i) => this.tono(m * this.a.entre(0.99, 1.01), 0, 0.16 - i * 0.03, 0.022 * fuerza / (1 + i), { eco: 0.25 }));
    // En plena veta se oye ceder la piedra.
    if (veta === 2) { this.soplo(0.03, 0.16, 0.24, { f: 900, hasta: 320, q: 1.2 }); this.tono(92, 0.02, 0.2, 0.25, { hasta: 60 }); }
    this.crujido(0.2 + queja, 0.05, 0.24 + queja * 0.5);
    if (queja > 0.3) this.quejido(queja * 0.8, 0.11);
    // El cristal empieza a responder: es el sonido de la luz, de que está cerca de abrirse.
    const ac = ACORDES[mineral] ?? ACORDES.amatista!, k = progreso * progreso * voz;
    if (k > 0.05) for (let i = 0; i < 1 + Math.round(k * 3); i++) this.tono(ac[this.a.entero(ac.length)]! * 4, 0.02 + i * 0.05, 0.6 + k * 0.8, 0.035 * k, { eco: 0.9, pan: this.a.entre(-0.5, 0.5) });
  }
  /** Crujido seco: un par de chasquidos duros. Avisa de que se puede romper. */
  quejido(q: number, t = 0): void {
    if (!this.listo) return;
    const n = 1 + Math.round(q * 2.4);
    for (let i = 0; i < n; i++) {
      const u = t + i * this.a.entre(0.035, 0.085), v = (0.24 + 0.42 * q) * this.a.entre(0.65, 1), pan = this.a.entre(-0.3, 0.3);
      this.soplo(u, 0.013, v * 1.25, { f: this.a.entre(1500, 3100), q: 1.1, eco: 0.22, pan });
      this.tono(this.a.entre(340, 520), u, 0.045, v * 0.5, { hasta: 130, tipo: 'triangle', eco: 0.16, pan });
    }
    this.crujido(0.1 + q * 0.5, t + 0.04, 0.22 + q * 0.2);
  }
  /** Lo que se oye entre el último golpe y el derrumbe. */
  agonia(dura: number, oculta: boolean): void {
    if (!this.listo) return;
    if (oculta) {
      // La fisura corre: un latigazo, silencio y un gemido grave.
      this.soplo(0.08, 0.42, 0.42, { f: 5200, hasta: 700, q: 1.6, eco: 0.5 }); this.soplo(0.08, 0.02, 0.6, { f: 3200, q: 0.7, eco: 0.4 }); this.crujido(1.1, 0.1, 0.42);
      this.tono(116, 0.2, 0.3, 0.2, { a: dura * 0.6, hasta: 82, eco: 0.5 }); this.tono(123, 0.2, 0.3, 0.13, { a: dura * 0.6, hasta: 77, tipo: 'triangle', eco: 0.5 });
      return;
    }
    for (let i = 0; i < 6; i++) this.quejido(0.45 + i * 0.1, dura * (1 - Math.pow(1 - i / 6, 1.6)));
  }
  /** Se deshace: golpe sordo, cristales que se parten y cascotes sobre la mesa. */
  romper(talla: number, mineral: string): void {
    if (!this.listo) return;
    this.tono(112 / talla, 0, 0.55, 0.9, { hasta: 30, eco: 0.25 }); this.soplo(0, 0.34, 0.75, { tipo: 'lowpass', f: 1900, hasta: 240, eco: 0.3 }); this.soplo(0, 0.035, 0.7, { f: 1700, q: 0.5, eco: 0.3 });
    this.crujido(1.5, 0, 0.7);
    for (let i = 0; i < 15; i++) { const u = this.a.fraccion(); this.soplo(0.1 + u * 0.95, this.a.entre(0.02, 0.06), 0.3 * (1 - u * 0.75), { f: this.a.entre(380, 1500), q: 1.5, eco: 0.15, pan: this.a.entre(-0.6, 0.6) }); }
    const ac = ACORDES[mineral] ?? ACORDES.amatista!;
    // El acorde de la piedra, roto: desafinado, corto y cayendo.
    for (let i = 0; i < 12; i++) { const f = ac[this.a.entero(ac.length)]! * 8 * this.a.entre(0.93, 1.07); this.tono(f, 0.02 + this.a.fraccion() * 0.5, this.a.entre(0.05, 0.16), 0.045, { eco: 0.5, pan: this.a.entre(-0.7, 0.7) }); }
    ac.slice(0, 3).forEach((f, i) => this.tono(f, 0.1 + i * 0.03, 1.1, 0.075, { a: 0.05, hasta: f * 0.56, tipo: 'triangle', eco: 0.7, pan: (i - 1) * 0.3 }));
  }
  /** Monedas: más cuanto mejor es la venta. */
  vender(k: number): void {
    if (!this.listo) return;
    const n = 2 + Math.round(k * 6);
    for (let i = 0; i < n; i++) {
      const f = 2350 * [1, 1.19, 1.5, 1.33, 2, 1.78, 2.38, 2.67][i % 8]! * this.a.entre(0.99, 1.01), t = i * 0.062 + this.a.entre(0, 0.012);
      for (const [m, v] of [[1, 0.075], [1.52, 0.05], [2.43, 0.03]] as const) this.tono(f * m, t, 0.32 / m, v, { eco: 0.4, pan: this.a.entre(-0.3, 0.3) });
      this.soplo(t, 0.008, 0.12, { f: 6000, q: 0.8, eco: 0.1 });
    }
  }
  crujido(fuerza: number, t = 0, dura = 0.3): void {
    if (!this.listo) return;
    const n = Math.round(3 + fuerza * 16);
    for (let i = 0; i < n; i++) { const u = this.a.fraccion(); this.soplo(t + u * u * dura, this.a.entre(0.004, 0.018), this.a.entre(0.05, 0.2) * Math.min(1, 0.4 + fuerza * 0.6), { f: this.a.entre(1400, 6200), q: 2.2, eco: 0.2, pan: this.a.entre(-0.4, 0.4) }); }
  }
  caer(talla: number, fuerza = 1): void {
    if (!this.listo) return;
    this.tono(95 / talla, 0, 0.2, 0.5 * fuerza, { hasta: 38 }); this.soplo(0, 0.07, 0.35 * fuerza, { tipo: 'lowpass', f: 900 });
    this.tono(210 / talla, 0.005, 0.09, 0.16 * fuerza); this.soplo(0.02, 0.35, 0.05 * fuerza, { f: 2400, q: 0.4 });
  }
  tension(dura: number): void {
    if (!this.listo) return;
    this.soplo(0, 0.06, 0.18, { tipo: 'lowpass', f: 160, hasta: 420, a: dura, eco: 0.3 });
    this.tono(48, 0, 0.08, 0.3, { a: dura, hasta: 66 });
    this.soplo(0, 0.05, 0.09, { f: 900, hasta: 5200, q: 1.4, a: dura, eco: 0.5 });
    for (let i = 0; i < 5; i++) this.crujido(0.3 + i * 0.16, (i / 5) * dura, 0.22);
  }
  abrir(mineral: string): void {
    if (!this.listo) return;
    this.tono(82, 0, 1.25, 0.95, { hasta: 27, eco: 0.35 }); this.soplo(0, 0.5, 0.65, { tipo: 'lowpass', f: 2400, hasta: 180, eco: 0.4 }); this.soplo(0, 0.05, 0.7, { f: 1500, q: 0.4, eco: 0.4 });
    this.crujido(1.4, 0.02, 0.9);
    const ac = ACORDES[mineral] ?? ACORDES.amatista!;
    // Lluvia de cristal y, después, el acorde de la piedra.
    for (let i = 0; i < 26; i++) { const u = this.a.fraccion(); this.tono(ac[this.a.entero(ac.length)]! * this.a.elegir([4, 8, 8, 12]) * this.a.entre(0.997, 1.003), 0.04 + u * 1.3, this.a.entre(0.25, 0.9), 0.05 * (1 - u * 0.6), { eco: 1, pan: this.a.entre(-0.8, 0.8) }); }
    ac.forEach((f, i) => { this.tono(f, 0.22 + i * 0.09, 3.4, 0.085, { a: 0.35, eco: 1, pan: (i - 2) * 0.22 }); this.tono(f * 1.004, 0.22 + i * 0.09, 3.2, 0.05, { a: 0.5, tipo: 'triangle', eco: 1 }); this.tono(f * 2, 0.5 + i * 0.11, 2.4, 0.03, { a: 0.02, eco: 1 }); });
  }
  /** Cada mutación tiene su voz: están en sonidos-raros.ts. */
  mutacion(id: string, mineral = 'amatista', t = 0): void { if (this.listo) VOCES[id]?.(this, ACORDES[mineral] ?? ACORDES.amatista!, t); }
  /** La piedra devuelve el golpe: un «toc» elástico. */
  rebote(): void {
    if (!this.listo) return;
    this.tono(240, 0, 0.2, 0.42, { hasta: 620, tipo: 'triangle', eco: 0.25 }); this.tono(120, 0, 0.16, 0.34, { hasta: 260, eco: 0.1 }); this.soplo(0, 0.02, 0.2, { f: 1200, eco: 0.1 });
  }
  /** Lo que hacen algunos temperamentos. Cada uno se ve también. */
  gesto(g: string, mineral = 'amatista'): void {
    if (!this.listo) return;
    if (g === 'cascara') { this.crujido(1.1, 0, 0.45); this.soplo(0, 0.2, 0.5, { tipo: 'lowpass', f: 1500, hasta: 300, eco: 0.25 }); this.tono(150, 0.02, 0.22, 0.4, { hasta: 62, eco: 0.2 }); for (let i = 0; i < 7; i++) this.soplo(0.16 + i * this.a.entre(0.04, 0.09), 0.03, 0.2, { f: this.a.entre(500, 1500), q: 1.5, eco: 0.15, pan: this.a.entre(-0.6, 0.6) }); }
    else if (g === 'despierta' || g === 'susto') { const k = g === 'susto' ? 1 : 0.6; this.tono(62, 0, 0.7, 0.55 * k, { a: 0.12, hasta: 118, eco: 0.4 }); this.tono(93, 0.05, 0.6, 0.3 * k, { a: 0.12, hasta: 176, tipo: 'triangle', eco: 0.4 }); this.temblar(0.9 * k); if (k === 1) this.quejido(0.9, 0.3); }
    else if (g === 'gracias') [0, 1].forEach((i) => this.tono((ACORDES[mineral] ?? ACORDES.amatista!)[i + 1]! * 2, 0.08 + i * 0.1, 0.7, 0.07, { a: 0.03, tipo: 'triangle', eco: 0.8 }));
    else if (g === 'rencor') { this.tono(74, 0.04, 0.5, 0.5, { a: 0.03, hasta: 41, tipo: 'triangle', eco: 0.35 }); this.tono(78.5, 0.04, 0.5, 0.35, { a: 0.03, hasta: 43, eco: 0.35 }); }
    else if (g === 'corazon' || g === 'dos') this.latir(0.9);
    else if (g === 'cambia') { this.tono(180, 0, 0.5, 0.24, { a: 0.05, hasta: 271, tipo: 'triangle', eco: 0.6 }); this.tono(254, 0.1, 0.5, 0.2, { a: 0.05, hasta: 170, tipo: 'triangle', eco: 0.6 }); this.crujido(0.6, 0.05, 0.4); }
    else if (g === 'cura') { this.tono(210, 0, 1.1, 0.12, { a: 0.4, hasta: 315, eco: 0.8 }); this.soplo(0, 0.8, 0.07, { f: 700, hasta: 1500, q: 0.8, a: 0.4, eco: 0.5 }); }
  }
  /** La mecha: un chasquido seco, más agudo cuanto menos queda. */
  tic(u: number): void { if (this.listo) { this.soplo(0, 0.012, 0.22 + 0.2 * u, { f: 2100 + 1700 * u, q: 1.4, eco: 0.12 }); this.tono(620 + 520 * u, 0, 0.04, 0.1 + 0.1 * u, { hasta: 300, tipo: 'triangle', eco: 0.1 }); } }
  /** Las grietas que no se ven: pasos de cristal por dentro. Cuantos más y más altos, más abierta. */
  responder(luz: number, mineral: string): void {
    if (!this.listo) return; const ac = ACORDES[mineral] ?? ACORDES.amatista!;
    for (let i = 0; i < ONDAS(luz); i++) { this.tono(ac[i % ac.length]! * (i > 2 ? 4 : 2), i * 0.17, 0.34, 0.09 + 0.05 * luz, { a: 0.01, eco: 0.8, pan: i % 2 ? 0.3 : -0.3 }); this.crujido(0.1 + 0.3 * luz, i * 0.17, 0.12); }
  }
  chispa(): void { if (this.listo) for (let i = 0; i < 5; i++) this.soplo(i * this.a.entre(0.008, 0.028), this.a.entre(0.006, 0.02), this.a.entre(0.08, 0.2), { tipo: 'highpass', f: this.a.entre(3200, 6800), eco: 0.15, pan: this.a.entre(-0.4, 0.4) }); }
  trueno(v: number): void {
    if (!this.listo) return;
    this.soplo(0, 0.09, 0.34 * v, { tipo: 'highpass', f: 2600, eco: 0.4 }); const p = this.a.entre(-0.5, 0.5);
    for (let i = 0; i < 4; i++) this.soplo(0.05 + i * this.a.entre(0.1, 0.24), 0.8 + i * 0.25, (0.5 * v) / (1 + i * 0.5), { tipo: 'lowpass', f: this.a.entre(160, 420), hasta: 60, a: 0.03, eco: 0.7, pan: p });
    this.tono(58, 0.03, 1.1, 0.34 * v, { hasta: 30, a: 0.02, eco: 0.4 });
  }
  /** Dos golpes sordos, al compás de la luz. */
  latir(v: number): void { if (this.listo) for (const [t, k] of [[0, 1], [0.28, 0.72]] as const) { this.tono(68, t, 0.2, 0.7 * v * k, { hasta: 38, a: 0.012, eco: 0.2 }); this.tono(136, t, 0.09, 0.26 * v * k, { hasta: 72, a: 0.008, tipo: 'triangle', eco: 0.1 }); } }
  temblar(v: number): void { if (this.listo) for (let i = 0; i < 9; i++) this.tono(this.a.entre(78, 118), i * 0.055, 0.04, 0.2 * v, { hasta: 60, tipo: 'triangle', eco: 0.08, pan: i % 2 ? 0.2 : -0.2 }); }
  /** Un toque sobre la madera del estante. */
  elegir(): void { if (this.listo) { this.tono(this.a.entre(300, 340), 0, 0.06, 0.13, { hasta: 170, tipo: 'triangle', eco: 0.08 }); this.soplo(0, 0.012, 0.1, { f: 1500, q: 1, eco: 0.05 }); } }
  /** Guardar una pieza: su acorde, despacio y con mucho eco, como una sala grande. */
  guardar(mineral: string): void {
    if (!this.listo) return;
    const f = ACORDES[mineral] ?? ACORDES.amatista!;
    f.forEach((x, i) => { this.tono(x, 0.05 + i * 0.13, 2.2, 0.1, { a: 0.03, eco: 0.9, pan: i % 2 ? 0.3 : -0.3 }); this.tono(x * 2, 0.1 + i * 0.13, 1.2, 0.035, { a: 0.02, eco: 0.9 }); });
    this.tono(98, 0, 0.5, 0.22, { hasta: 74, eco: 0.3 });
  }
  /** Monedas sobre el mostrador. */
  comprar(): void {
    if (!this.listo) return;
    this.vender(0.12); this.tono(140, 0.05, 0.12, 0.3, { hasta: 70, eco: 0.1 }); this.soplo(0.05, 0.05, 0.16, { tipo: 'lowpass', f: 900 });
  }
  /** Dos golpes en el yunque: la herramienta es mejor que antes. */
  mejora(): void {
    if (!this.listo) return;
    [[0, 740], [0.16, 988]].forEach(([t, f]) => { for (const [m, v] of [[1, 0.13], [2.71, 0.07], [5.2, 0.035]] as const) this.tono(f! * m, t!, 0.75 / m, v, { eco: 0.5 }); this.soplo(t!, 0.02, 0.24, { f: 3600, q: 0.8, eco: 0.2 }); });
  }
  /** Doce piedras que se posan en la madera. */
  reponer(): void { if (this.listo) for (let i = 0; i < 12; i++) { const t = 0.32 + i * 0.045, f = this.a.entre(95, 150); this.tono(f, t, 0.1, 0.17, { hasta: f * 0.5, eco: 0.1, pan: this.a.entre(-0.5, 0.5) }); this.soplo(t, 0.03, 0.09, { tipo: 'lowpass', f: 800, pan: this.a.entre(-0.5, 0.5) }); } }
  /** La bolsa vacía: tres notas que bajan y una moneda que rueda. */
  ruina(): void {
    if (!this.listo) return;
    [196, 164.8, 130.8].forEach((f, i) => { this.tono(f, i * 0.26, 0.9 + i * 0.5, 0.16, { a: 0.02, tipo: 'triangle', eco: 0.8 }); this.tono(f / 2, i * 0.26, 1 + i * 0.5, 0.16, { a: 0.02, eco: 0.5 }); });
    for (let i = 0; i < 9; i++) this.tono(2350 * this.a.entre(0.97, 1.03), 0.7 + 1.1 * (1 - Math.pow(1 - i / 9, 1.8)), 0.07, 0.04 * (1 - i / 12), { eco: 0.4 });
  }
  boton(): void { if (this.listo) this.tono(520, 0, 0.07, 0.09, { tipo: 'triangle', eco: 0.05 }); }
}
