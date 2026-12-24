// Cámara, luces, mesa y todo lo que comparten las piedras.
import * as THREE from 'three';
import { type AjustesCalidad, CALIDADES, type Calidad } from '../config.ts';
import { crearEntorno } from './entorno.ts';
import type { Estante } from './estante.ts';
import { Horno } from './horno.ts';
import { Martillo } from './martillo.ts';
import { Mesa } from './mesa.ts';
import { Esquirlas, Motas } from './particulas.ts';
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
  readonly contraluz = new THREE.DirectionalLight(0xbcd2ff, 3.4);
  readonly principal = new THREE.DirectionalLight(0xffe6cb, 2.3);
  readonly direccionFoco = new THREE.Vector3(-0.5, 0.75, 0.6).normalize();
  calidad: Calidad; ajustes: AjustesCalidad;
  ancho = 1; alto = 1; dpr = 1;
  /** Encuadre: hacia dónde mira la cámara y a qué distancia. Los mueve el juego. */
  readonly mira = new THREE.Vector3(0, 0.85, 0);
  distancia = 6; elevacion = 0.3; zoom = 1;
  readonly sacudida = new THREE.Vector3();
  /** Parte de la pantalla (abajo) que ocupan los botones. */
  margenAbajo = 0;
  private nitido: THREE.WebGLCubeRenderTarget;

  constructor(lienzo: HTMLCanvasElement, calidad: Calidad, ladoMesa = 1024) {
    this.renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, alpha: false, powerPreference: 'high-performance', depth: false, stencil: false });
    this.renderer.setClearColor(0x050507, 1);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.info.autoReset = false;
    this.calidad = calidad; this.ajustes = CALIDADES[calidad];
    this.horno = new Horno(this.renderer);
    this.revelado = new Revelado(this.horno);
    const e = crearEntorno(this.horno); this.nitido = e.nitido;
    this.escena.environment = e.suave; this.escena.environmentIntensity = 0.7;
    this.escena.add(fondo());
    this.mesa = new Mesa(this.horno, ladoMesa);
    this.polvo = new Motas(170, false); this.brillos = new Motas(420, true);
    this.contraluz.position.set(-1.7, 4.6, -4.4); this.principal.position.set(-3.2, 4.6, 3.6);
    this.contraluz.shadow.camera.left = this.contraluz.shadow.camera.bottom = -3; this.contraluz.shadow.camera.right = this.contraluz.shadow.camera.top = 3;
    this.contraluz.shadow.camera.near = 1; this.contraluz.shadow.camera.far = 13; this.contraluz.shadow.bias = -0.0012; this.contraluz.shadow.normalBias = 0.03; this.contraluz.shadow.radius = 5;
    this.escena.add(this.mesa.malla, this.esquirlas.malla, this.polvo.puntos, this.brillos.puntos, this.martillo.grupo, this.luzPiedra, this.luzPiedra2, this.contraluz, this.contraluz.target, this.principal, this.principal.target);
    this.escena.add(new THREE.HemisphereLight(0x8fa0c8, 0x2a1c14, 0.45));
    this.ponerCalidad(calidad);
  }
  get contexto(): Contexto { return { horno: this.horno, ajustes: this.ajustes, nitido: this.nitido.texture as THREE.CubeTexture, dpr: this.dpr }; }

  ponerCalidad(c: Calidad): void {
    this.calidad = c; this.ajustes = CALIDADES[c];
    const s = this.ajustes.sombras;
    this.renderer.shadowMap.enabled = s > 0; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.contraluz.castShadow = s > 0;
    if (s > 0 && this.contraluz.shadow.mapSize.x !== s) { this.contraluz.shadow.mapSize.set(s, s); this.contraluz.shadow.map?.dispose(); this.contraluz.shadow.map = null; }
    this.medir(this.ancho, this.alto);
  }
  /** Prepara los programas de la tarjeta gráfica antes de que hagan falta. */
  compilar(v: VistaPiedra): void {
    const suelta = !v.raiz.parent;
    if (suelta) this.escena.add(v.raiz);
    this.revelado.usar();
    this.renderer.compile(this.escena, this.camara);
    this.renderer.setRenderTarget(null);
    if (suelta) v.raiz.removeFromParent();
  }
  medir(ancho: number, alto: number, dprPantalla = globalThis.devicePixelRatio || 1): void {
    this.ancho = Math.max(1, ancho); this.alto = Math.max(1, alto);
    this.dpr = Math.min(dprPantalla, this.ajustes.dpr);
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.ancho, this.alto, false);
    this.revelado.preparar(Math.round(this.ancho * this.dpr), Math.round(this.alto * this.dpr), this.ajustes.muestras, this.ajustes.bloom);
    this.camara.aspect = this.ancho / this.alto; this.camara.updateProjectionMatrix();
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
  pintarEstante(s: Estante, tiempo: number): void { this.renderer.info.reset(); this.revelado.pintar(s.escena, s.camara, tiempo); }
  pintar(vista: VistaPiedra | null, tiempo: number, destino: THREE.WebGLRenderTarget | null = null): void {
    this.martillo.actualizar();
    this.polvo.puntos.material.uniforms.uAlto!.value = this.brillos.puntos.material.uniforms.uAlto!.value = this.altoPx;
    vista?.actualizar(tiempo, this.camara, this.altoPx, this.direccionFoco);
    this.renderer.info.reset();
    this.revelado.pintar(this.escena, this.camara, tiempo, destino);
  }
}

/** Penumbra azulada detrás de la mesa, para que la piedra no flote en negro puro. */
function fondo(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.ShaderMaterial({
    depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `varying vec2 vUv; void main(){ vec2 q=(vUv-vec2(.5,.5))*vec2(1.7,2.3); float d=length(q);
      vec3 c=mix(vec3(.021,.026,.042),vec3(.0022,.0026,.005),smoothstep(.0,.6,d)); gl_FragColor=vec4(c,1.); }`,
  }));
  m.position.set(0, 1.5, -9); m.renderOrder = -10;
  return m;
}
