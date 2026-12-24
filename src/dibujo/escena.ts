// Cámara, luces, mesa y todo lo que comparten las piedras.
import * as THREE from 'three';
import { type AjustesCalidad, CALIDADES, type Calidad } from '../config.ts';
import { Ambiente } from './ambiente.ts';
import { Auras } from './auras.ts';
import { Cielo } from './cielo.ts';
import { crearEntorno, materialEstudio } from './entorno.ts';
import type { Estante } from './estante.ts';
import { Gemela } from './gemela.ts';
import { Gotas } from './gotas.ts';
import { Horno } from './horno.ts';
import { type Paso, aguardar, esperar } from './programas.ts';
import { materialDeSuperficie } from './roca.ts';
import { mirarCompilador } from './ruido.ts';
import { Martillo } from './martillo.ts';
import { Mesa, materialMadera } from './mesa.ts';
import { Esquirlas, Motas } from './particulas.ts';
import { Rayos } from './rayos.ts';
import { Revelado } from './revelado.ts';
import type { Contexto, VistaPiedra } from './vista.ts';

export class Escena {
  readonly renderer: THREE.WebGLRenderer;
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  readonly horno: Horno;
  readonly revelado: Revelado;
  readonly mesa: Mesa;
  readonly esquirlas = new Esquirlas();
  readonly polvo: Motas; readonly brillos: Motas;
  readonly martillo = new Martillo();
  readonly luzPiedra = new THREE.PointLight(0xffffff, 0, 0, 2);
  readonly luzPiedra2 = new THREE.PointLight(0xffffff, 0, 0, 2);
  readonly ambiente: Ambiente; readonly rayos = new Rayos();
  /** Lo que rodea a las piedras con anomalía. Cada cosa se monta la primera vez que hace falta. */
  readonly auras = new Auras(); readonly gotas = new Gotas(); readonly gemela = new Gemela();
  /** Con el tiempo detenido, 1: nada de lo suelto se mueve. */
  quietud = 0;
  /** Hasta dónde llega el suelo alrededor de la piedra. */
  suelo = Infinity;
  readonly direccionFoco = new THREE.Vector3(-0.5, 0.75, 0.6).normalize();
  calidad: Calidad; ajustes: AjustesCalidad;
  ancho = 1; alto = 1; dpr = 1;
  /** Encuadre: hacia dónde mira la cámara y a qué distancia. Los mueve el juego. */
  readonly mira = new THREE.Vector3(0, 0.85, 0);
  distancia = 6; elevacion = 0.3; zoom = 1;
  readonly sacudida = new THREE.Vector3();
  /** Dónde está lo que se mira: la piedra o la mitad que da la cara. Ahí se centran el cielo y las ondas. */
  readonly sitio = new THREE.Vector3(0, 0.8, 0);
  /** Parte de la pantalla (abajo) que ocupan los botones. */
  margenAbajo = 0;
  private nitido: THREE.WebGLCubeRenderTarget; private enPantalla = new THREE.Vector3();

  /** Prepara a la vez los programas que hacen falta para empezar, sin congelar la página, y monta la escena. */
  static async crear(lienzo: HTMLCanvasElement, calidad: Calidad, ladoMesa = 1024): Promise<Escena> {
    const horno = new Horno(new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false }));
    mirarCompilador(horno.renderer.getContext());
    const listas = [materialMadera(), materialEstudio(), materialDeSuperficie('ninguno')].map((m) => horno.preparar(m));
    await esperar(() => listas.every((l) => l()));
    return new Escena(horno, calidad, ladoMesa);
  }
  private constructor(horno: Horno, calidad: Calidad, ladoMesa: number) {
    this.horno = horno; this.renderer = horno.renderer;
    this.renderer.setClearColor(0x050507, 1);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.info.autoReset = false;
    this.calidad = calidad; this.ajustes = CALIDADES[calidad];
    this.revelado = new Revelado(this.horno);
    const e = crearEntorno(this.horno); this.nitido = e.nitido;
    this.escena.environment = e.suave; this.escena.environmentIntensity = 0.7;
    this.mesa = new Mesa(this.horno, ladoMesa);
    this.ambiente = new Ambiente(this.escena, this.mesa, this.revelado);
    this.polvo = new Motas(170, false); this.brillos = new Motas(480, true);
    const { contraluz, principal } = this.ambiente;
    contraluz.position.set(-1.7, 4.6, -4.4); principal.position.set(-3.2, 4.6, 3.6);
    const s = contraluz.shadow, c = s.camera; c.left = c.bottom = -3; c.right = c.top = 3; c.near = 1; c.far = 13; s.bias = -0.0012; s.normalBias = 0.03; s.radius = 5;
    this.escena.add(this.mesa.malla, this.esquirlas.malla, this.polvo.puntos, this.brillos.puntos, this.martillo.grupo, this.rayos.malla, this.auras.grupo, this.gemela.grupo, this.ambiente.cielo.malla, this.ambiente.escenas.grupo, this.luzPiedra, this.luzPiedra2, contraluz, contraluz.target, principal, principal.target, this.ambiente.hemi);
    this.ponerCalidad(calidad);
  }
  get contexto(): Contexto { return { horno: this.horno, ajustes: this.ajustes, nitido: this.nitido.texture as THREE.CubeTexture, dpr: this.dpr }; }

  ponerCalidad(c: Calidad): void {
    this.calidad = c; this.ajustes = CALIDADES[c];
    const s = this.ajustes.sombras, { contraluz } = this.ambiente;
    this.renderer.shadowMap.enabled = s > 0; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    contraluz.castShadow = s > 0;
    if (s > 0 && contraluz.shadow.mapSize.x !== s) { contraluz.shadow.mapSize.set(s, s); contraluz.shadow.map?.dispose(); contraluz.shadow.map = null; }
    this.medir(this.ancho, this.alto);
  }
  /** Monta lo que va a necesitar esa piedra cuando enseñe lo suyo. */
  private prever(v: VistaPiedra): void { const x = v.anomalia.efecto; this.auras.prever(x); for (const m of [v.recubrimiento, v.interior, v.anomalia]) this.ambiente.escenas.prever(m.efecto); if ((x === 'goteo' || x === 'pegajosa') && !this.gotas.malla.parent) this.escena.add(this.gotas.malla); }
  /** Todo lo suelto: esquirlas, polvo y brillos. */
  mover(dt: number, tiempo: number): void { const d = dt * (1 - 0.965 * this.quietud); this.esquirlas.actualizar(d); this.polvo.actualizar(d, tiempo); this.brillos.actualizar(d, tiempo); }
  /** Empieza a preparar los programas de una piedra antes de que hagan falta. Devuelve cómo saber si ya están. */
  compilar(v: VistaPiedra): () => boolean {
    this.prever(v); const suelta = !v.raiz.parent;
    if (suelta) this.escena.add(v.raiz);
    this.revelado.usar();
    const lista = this.horno.programas.anotar(this.renderer.compile(this.escena, this.camara));
    this.renderer.setRenderTarget(null);
    if (suelta) v.raiz.removeFromParent();
    return lista;
  }
  /** Empieza a preparar todo lo que se ve: el estante, la mesa y el acabado de la imagen. */
  calentar(s: Estante): () => boolean {
    s.sombrear(); this.revelado.usar();
    const listas = [s, this].map((x) => this.horno.programas.anotar(this.renderer.compile(x.escena, x.camara)));
    this.renderer.setRenderTarget(null); listas.push(...this.revelado.calentar());
    return () => listas.every((l) => l());
  }
  /** `nitidez` rebaja los puntos que se dibujan cuando el aparato no llega. */
  medir(ancho: number, alto: number, dprPantalla = globalThis.devicePixelRatio || 1, nitidez = 1): void {
    this.ancho = Math.max(1, ancho); this.alto = Math.max(1, alto);
    // Un monitor tiene muchos más puntos que un móvil: sin tope, «baja» en un PC pintaba cuatro veces más.
    this.dpr = Math.min(dprPantalla, this.ajustes.dpr, Math.sqrt((this.ajustes.puntos * 1e6) / (this.ancho * this.alto))) * nitidez;
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.ancho, this.alto, false);
    this.revelado.preparar(Math.round(this.ancho * this.dpr), Math.round(this.alto * this.dpr), this.ajustes.muestras, this.ajustes.bloom);
    this.camara.aspect = this.ancho / this.alto; this.camara.updateProjectionMatrix();
  }
  /** Para una foto: justo esos puntos, sin mirar la pantalla ni la calidad. Después hay que volver a `medir`. */
  medirFoto(ancho: number, alto: number, muestras: number): void {
    this.ancho = ancho; this.alto = alto; this.dpr = 1; this.renderer.setPixelRatio(1); this.renderer.setSize(ancho, alto, false);
    this.revelado.preparar(ancho, alto, muestras, this.ajustes.bloom); this.camara.aspect = ancho / alto; this.camara.updateProjectionMatrix();
  }
  /** Distancia para que algo de radio `r` ocupe la parte indicada del lado corto de la pantalla. */
  distanciaPara(r: number, parte: number): number {
    const util = 1 - this.margenAbajo, medio = Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
    return r / (parte * medio * Math.min(this.camara.aspect, util));
  }
  colocarCamara(): void {
    const d = this.distancia / this.zoom, e = this.elevacion, medio = Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
    const baja = this.margenAbajo * d * medio;
    this.camara.position.set(this.mira.x + this.sacudida.x, this.mira.y - baja + Math.sin(e) * d + this.sacudida.y, this.mira.z + Math.cos(e) * d);
    this.camara.lookAt(this.mira.x + this.sacudida.x * 0.4, this.mira.y - baja + this.sacudida.y * 0.4, this.mira.z);
    this.camara.rotateZ(this.sacudida.z);
    this.camara.updateMatrixWorld();
  }
  get altoPx(): number { return (this.alto * this.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2))); }
  /** La tienda: el estante en lugar de la mesa. */
  pintarEstante(s: Estante, tiempo: number): void { const r = this.revelado; r.onda.value.w = r.escarcha.value = 0; r.borde.value.setScalar(0); this.renderer.info.reset(); this.revelado.pintar(s.escena, s.camara, tiempo); this.horno.programas.retener(); }
  pintar(vista: VistaPiedra | null, tiempo: number, destino: THREE.WebGLRenderTarget | null = null): void {
    this.martillo.actualizar();
    this.polvo.puntos.material.uniforms.uAlto!.value = this.brillos.puntos.material.uniforms.uAlto!.value = this.altoPx;
    if (vista) {
      vista.actualizar(tiempo, this.camara, this.altoPx, this.direccionFoco);
      // Dónde queda la piedra sobre el cielo del fondo y en la pantalla.
      const c = this.camara.position, o = this.sitio, k = (Cielo.Z - c.z) / (o.z - c.z); this.ambiente.cielo.u.uCentro!.value.set(c.x + (o.x - c.x) * k, c.y + (o.y - c.y) * k);
      this.ambiente.escenas.encajar(this.camara, o, vista.forma.escala); this.auras.situar(o, vista.forma.escala, this.suelo, this.camara); this.gemela.situar();
      this.enPantalla.copy(o).project(this.camara); const w = this.revelado.onda.value; w.x = this.enPantalla.x * 0.5 + 0.5; w.y = this.enPantalla.y * 0.5 + 0.5;
    }
    this.renderer.info.reset();
    this.revelado.pintar(this.escena, this.camara, tiempo, destino);
    this.horno.programas.retener();
  }
}

/** Talla una piedra a ratos y espera a que la tarjeta gráfica la tenga lista. */
export function* tallar(e: Escena, v: VistaPiedra, esperando = true): Generator<Paso> {
  yield* v.construir(esperando);
  const lista = e.compilar(v); if (esperando) yield* aguardar(lista);
}
/** Lo mismo, dejando respirar a la página. */
export async function tallarDeFondo(e: Escena, v: VistaPiedra): Promise<void> {
  let t = performance.now();
  for (const paso of tallar(e, v)) if (paso === 'espera' || performance.now() - t > 12) { await new Promise((r) => setTimeout(r, paso ? 8 : 0)); t = performance.now(); }
}
