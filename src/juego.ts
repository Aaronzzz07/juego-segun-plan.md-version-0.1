// El bucle del juego: une reglas, dibujo, sonido y gestos.
import * as THREE from 'three';
import { APERTURA, type Calidad, CARGA, FLUIDEZ, GESTOS, GOLPE, GRAVEDAD, CARACTERES, RODAR, ROTURA, RUINA, VENTA } from './config.ts';
import { cifra } from './cifras.ts';
import { Controles, type Destino } from './controles.ts';
import { minaDe } from './datos/minas.ts';
import { CAPAS, type Mutacion, NOMBRE_RAREZA } from './datos/mutaciones.ts';
import { type Temperamento, rocaDe } from './datos/rasgos.ts';
import type { ModoGrieta } from './dibujo/grietas.ts';
import { Escena, tallar, tallarDeFondo } from './dibujo/escena.ts';
import type { Mota } from './dibujo/particulas.ts';
import { Estante } from './dibujo/estante.ts';
import { type Postura, alturaDe, aplicarPostura, colocar, posturasAbiertas } from './dibujo/postura.ts';
import { type Paso, esperar } from './dibujo/programas.ts';
import { materialDeSuperficie } from './dibujo/roca.ts';
import { Rotura } from './dibujo/rotura.ts';
import { VistaPiedra } from './dibujo/vista.ts';
import { Vitrina } from './dibujo/vitrina.ts';
import { Espectaculo } from './espectaculo.ts';
import { Coleccion, Diario, cargarPartida, guardarPartida, siCambiaFuera } from './guardado.ts';
import type { Hueco, Interfaz } from './interfaz.ts';
import { hoy } from './reloj.ts';
import { type Opciones, calidadInicial, guardarOpciones, leerOpciones, sinTarjeta } from './opciones.ts';
import { avisosDe } from './reglas/avisos.ts';
import { Azar, type Vec3 } from './reglas/azar.ts';
import { asomada, mutacionDe, rarezaDe, todasDe, vistasDe } from './reglas/capas.ts';
import { type Intento, golpeDelDia, piezaDelDia, plantarse } from './reglas/dia.ts';
import { ESTADO_INICIAL, type Estado, type Fuerza, type Golpe, type Resultado, comoEsta, corazonesDe, dondeCae, golpear, hastaCuando, ladoDe, mechaDe, pasar, temperamentoDe, terminada } from './reglas/golpe.ts';
import { type Mejora, type Mejoras, SIN_MEJORAS, efecto } from './reglas/mejoras.ts';
import { caracterDe, motivoDe, nombreDe } from './reglas/nombre.ts';
import { paletaDe } from './dibujo/roca.ts';
import { desbloqueadosCon } from './datos/minerales.ts';
import { exponer, loQueEnsena, apuntar as conocer, nivelMuseo } from './reglas/museo.ts';
import { type Partida, arruinada, comprar, enMesa, esperarEnMesa, estanteAhora, golpeEnMesa, guardar, mejorar, nuevaPartida, pasarTanda, piedraEnMesa, precioDe, quedan, vender } from './reglas/partida.ts';
import { guardarPieza } from './reglas/pieza.ts';
import { type Piedra } from './reglas/piedra.ts';
import { valorDe } from './reglas/valor.ts';
import { ZONAS, zonaDe } from './reglas/zonas.ts';
import { Sonido } from './sonido.ts';

/** Las tres primeras ocurren delante del estante; 'museo', en el museo, y las demás, en la mesa. */
type Fase = 'tienda' | 'compra' | 'repone' | 'museo' | 'entra' | 'cerrada' | 'tension' | 'cae' | 'abierta' | 'quiebra' | 'rota' | 'vendida' | 'guardada' | 'sale';
interface GolpeVisto { d: Vec3; fuerza: Fuerza; veta: number; progreso: number; expresion: number; modo: ModoGrieta }
interface Pendiente { d: Vec3; fuerza: Fuerza; t: number }

const suave = (u: number): number => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const ARRIBA = new THREE.Vector3(0, 1, 0), LADO = new THREE.Vector3(1, 0, 0);

export class Juego implements Destino {
  readonly escena: Escena;
  readonly sonido = new Sonido();
  readonly opciones: Opciones = leerOpciones();
  readonly controles: Controles;
  /** Las sorpresas: lo raro que asoma y lo que hace. */
  readonly show: Espectaculo;
  vista!: VistaPiedra;
  piedra!: Piedra;
  estado: Estado = ESTADO_INICIAL;
  /** Lo que la piedra deja ver: luz (se abre) y queja (se rompe). */
  progreso = 0; queja = 0;
  valor = 0;
  fase: Fase = 'entra';
  partida: Partida;
  /** Una piedra suelta, de la galería o la del día: ni cuesta ni paga, y se golpea sin mejoras. */
  muestra = false;
  /** El hueco que deja el resultado del día, y lo que ya se ha apartado la piedra para caber en él. */
  private hueco: Hueco | null = null; private aparte = { lado: 0, baja: 0, lejos: 1 };
  /** Con la piedra del día en la mesa, cómo va su intento. */
  dia: Intento | null = null; readonly diario = new Diario();
  /** Dónde se está: delante del estante, en la mesa o en el museo. */
  lugar: 'estante' | 'mesa' | 'museo' = 'mesa';
  /** El museo: lo guardado y la pieza que se está mirando. */
  readonly coleccion = new Coleccion(); readonly vitrina: Vitrina;
  readonly estante: Estante;
  /** Cómo se ve la piedra, sea cual sea la fase. */
  modo: 'cerrada' | 'abierta' | 'rota' = 'cerrada';
  /** Segundos dentro de la fase actual. */
  tf = 0;
  tiempo = 0;
  abiertas = 0;
  private vistos: GolpeVisto[] = [];
  /** El reloj de las piedras a las que les importa: cómo estaba justo tras el último golpe, latidos desde entonces y parte del siguiente. */
  private reposo: Estado = ESTADO_INICIAL; private latidos = 0; private resto = 0;
  /** Cómo se comporta ahora mismo, lo que falta para el próximo chasquido de la mecha u onda, y las vetas que se están moviendo. */
  private caracter!: Temperamento; private compas = 0; private dosLatidos = 0; private mudanza: Generator<Paso> | null = null;
  private siguiente: { vista: VistaPiedra; paso: Generator<Paso> | null; piedra: Piedra } | null = null;
  /** Hueco del estante que se está mirando. */
  private elegida = -1; private desdeElegir = 0;
  private obraEstante: { clave: string; paso: Generator<Paso> } | null = null;
  /** No queda para más piedras, y si ya se está enseñando el resumen. */
  private acabada = false; private enRuina = false; private futura: Partida | null = null; private vieja = false;
  private ui: Interfaz;
  private a = new Azar(31, 'juego');
  private pendiente: Pendiente | null = null;
  private pausa = 0; private sacude = 0; private escala = 1;
  private bambo = { eje: new THREE.Vector3(1, 0, 0), a: 0, v: 0 };
  private inercia = new THREE.Vector2();
  private girando = false;
  private alzada = 0;
  /** Lo que se ha desplazado la piedra sobre la mesa, y a qué velocidad. Solo donde casi no pesa. */
  private rueda = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  /** Ritmo de la caída al llegar a la mesa y precio que espera a que acabe una sorpresa. */
  private caida = { g: 14, t: 0.5 }; private guardaPrecio = false;
  private crece = 1; private creceDura = GOLPE.crecimientoGrieta;
  private fuga = 0; private latido = 0;
  private puntas: Vec3[] = [];
  private posturas: Postura[] = [];
  private giroLibre = new THREE.Quaternion();
  private zoomMeta = 1;
  private cam = { mira: new THREE.Vector3(0, 0.8, 0), dist: 6, elev: 0.27 };
  private punteria: { x: number; y: number; nivel: number; lupa: boolean; d: Vec3 | null } | null = null;
  private flota: { x: number; y: number; t: number } | null = null;
  private martilloT = 9; private nivelSonado = 0;
  private flash = 0; private polvoResto = 0; private avisoT = 0; private quieto = 0;
  private medida = { t: 0, n: 0 };
  /** Piedra ya tallada con la que se va a empezar y, tras cambiar de calidad, si la imagen ya se puede dibujar. */
  private tallada: VistaPiedra | null = null; private aPunto: { lista: () => boolean; tope: number } | null = null;
  /** Recubrimiento que se está preparando por si toca. */
  private tibio: (() => boolean) | null = null;
  private escalon = 0;
  private escalones: { c: Calidad; k: number }[] = [];
  private escalaDpr = 1;
  private colorBarro = new THREE.Color(); private colorRoca = new THREE.Color();
  /** Para las pruebas: el tiempo avanza solo cuando se le dice. */
  manual = false;
  private ultimo = 0;

  /** Monta el juego sin congelar la página mientras la tarjeta gráfica se prepara. */
  static async crear(lienzo: HTMLCanvasElement, ui: Interfaz): Promise<Juego> {
    return new Juego(lienzo, ui, await Escena.crear(lienzo, 'baja', matchMedia('(pointer: coarse)').matches ? 1024 : 2048));
  }
  private constructor(lienzo: HTMLCanvasElement, ui: Interfaz, escena: Escena) {
    this.ui = ui;
    this.escena = escena;
    this.show = new Espectaculo(this.escena, this.sonido);
    this.sonido.activo = this.opciones.sonido;
    this.fijarCalidad(false);
    this.controles = new Controles(lienzo, this);
    this.escena.polvo.puntos.renderOrder = 8;
    this.estante = new Estante(this.escena); this.vitrina = new Vitrina(this.escena, this.show);
    this.partida = this.cargar() ?? this.otraPartida();
    // Si se juega en otra pestaña, esta se pone al día al volver a ella: una rotura no se deshace.
    siCambiaFuera(() => { this.vieja = true; if (!document.hidden) this.ponerAlDia(); });
    lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perdido = true; });
    lienzo.addEventListener('webglcontextrestored', () => location.reload());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.sonido.dormir(); else { this.ponerAlDia(); this.ultimo = 0; this.medida = { t: 0, n: 0 }; if (this.abiertas || this.vistos.length) this.sonido.despertar(); } });
  }
  private perdido = false;

  // ───────────── calidad ─────────────
  private fijarCalidad(rehacer: boolean): void {
    const auto = this.opciones.calidad === 'auto';
    const c = auto ? calidadInicial(this.escena.renderer.getContext()) : (this.opciones.calidad as Calidad);
    const orden: Calidad[] = ['alta', 'media', 'baja'];
    this.escalones = auto ? orden.slice(orden.indexOf(c)).flatMap((q) => [{ c: q, k: 1 }, { c: q, k: 0.8 }]) : [{ c, k: 1 }, { c, k: 0.8 }];
    // La calidad elegida a mano se respeta: si no llega, solo baja la nitidez.
    const fin = this.escalones.at(-1)!.c; this.escalones.push({ c: fin, k: 0.65 }); if (fin === 'baja') this.escalones.push({ c: fin, k: 0.5 });
    this.escalon = 0;
    this.aplicarEscalon(rehacer);
  }
  private aplicarEscalon(rehacer: boolean): void {
    const { c, k } = this.escalones[this.escalon]!, cambia = c !== this.escena.calidad;
    this.escalaDpr = k;
    this.escena.ponerCalidad(c);
    if (cambia) { this.siguiente?.vista.liberar(); this.siguiente = null; }
    this.medir();
    if (rehacer && cambia) { if (this.vista) this.rehacer(); this.aPunto = { lista: this.escena.calentar(this.estante), tope: performance.now() + 8000 }; }
    this.medida = { t: 0, n: 0 };
    this.ui.calidad(c, this.opciones.calidad === 'auto', sinTarjeta(this.escena.renderer.getContext()));
  }
  /** Vuelve a dibujar la piedra actual con otra calidad, con las mismas marcas. */
  private rehacer(): void {
    // Con la piedra ya terminada no merece la pena: la siguiente nace con la calidad nueva.
    if (this.modo === 'rota' || this.fase === 'quiebra' || this.fase === 'vendida' || this.fase === 'sale') { this.siguiente?.vista.liberar(); this.siguiente = null; return; }
    const v = new VistaPiedra(this.escena.contexto, this.piedra), q = this.vista.giro.clone();
    for (const _ of v.construir()) { /* de una vez */ }
    v.giro.copy(q);
    this.vistos.forEach((g, i) => v.grietas.golpe(g.d, g.fuerza, g.veta, g.progreso, i, g.expresion, g.modo)); this.verPiel(v);
    if (this.estado.abierta) v.grietas.cerrarAro();
    v.uRoca.uProgreso.value = this.progreso;
    for (const c of CAPAS) if (this.vista.asomo(c)) v.asomar(c, [0, 1, 0], true);
    const vieja = this.vista;
    this.escena.escena.add(v.raiz);
    if (this.modo === 'abierta') {
      v.verInterior(true); v.encendido = vieja.encendido;
      this.posturas = this.posturas.map((p) => ({ ...p, mitad: v.mitades.find((m) => m.signo === p.mitad.signo)! }));
    } else v.posarCerrada(this.alzada + this.show.alzada, this.rueda.x, this.rueda.z);
    this.vista = v; vieja.liberar(); this.mudanza = this.estado.vueltas ? v.moverVetas(comoEsta(this.piedra, this.estado)) : null;
    this.siguiente?.vista.liberar(); this.siguiente = null;
  }
  opcion<K extends keyof Opciones>(k: K, v: Opciones[K]): void {
    this.opciones[k] = v; guardarOpciones(this.opciones);
    if (k === 'sonido') this.sonido.activo = v as boolean;
    if (k === 'calidad') this.fijarCalidad(true);
  }
  medir(): void {
    if (this.lugar !== 'museo') this.escena.margenAbajo = Math.min(0.24, this.ui.altoBarra() / innerHeight);
    this.escena.medir(innerWidth, innerHeight, globalThis.devicePixelRatio || 1, this.escalaDpr);
    if (this.lugar === 'estante' && this.ui.tienda) this.estante.encuadrar(this.ui.tienda.medir());
    if (this.dia && this.fase !== 'sale') this.hueco = this.ui.hueco();
    if (this.modo === 'abierta' && this.fase !== 'cae' && this.vista) { this.posturas = posturasAbiertas(this.vista, this.escena).map((p) => ({ ...p, q0: p.q1, c0: p.c1 })); this.giroLibre.identity(); }
  }

  // ───────────── partida ─────────────
  /** Talla de antemano la piedra con la que se va a empezar, sin congelar la página. */
  async preparar(suelta?: Piedra): Promise<void> {
    const p = suelta ?? piedraEnMesa(this.partida); if (!p) return;
    const v = new VistaPiedra(this.escena.contexto, p); await tallarDeFondo(this.escena, v);
    this.tallada?.liberar(); this.tallada = v;
  }
  /** Deja listo todo lo que se va a ver antes de levantar el telón. */
  async calentar(): Promise<void> { await esperar(this.escena.calentar(this.estante)); }
  private iniciar(): void {
    this.ui.guardado(guardarPartida(this.partida));
    const c = this.partida.cuenta; this.ui.piedras = Math.max(this.ui.piedras, c.abiertas + c.vendidas + c.rotas + c.guardadas);
  }
  /** Con una piedra suelta de la galería, con la del día por donde fuera o, sin ninguna, la partida donde se quedó. */
  empezar(suelta?: Piedra, dia: Intento | null = null): void {
    this.iniciar();
    if (!suelta) { this.continuar(); return; }
    this.muestra = true; this.dia = dia; this.ui.saliendo(); this.recuperar(suelta, dia?.golpes ?? [], 0);
  }
  /** Sigue la partida: la piedra que estaba en la mesa, el estante o el resumen de la ruina. */
  continuar(): void {
    if (this.vieja) this.partida = this.cargar() ?? this.partida;
    this.muestra = false; this.dia = null; this.vieja = false; this.enRuina = false; this.acabada = arruinada(this.partida);
    this.ui.dinero(this.partida.dinero, true); this.ui.saliendo();
    const p = piedraEnMesa(this.partida);
    if (p) this.recuperar(p, this.partida.mesa!.golpes, this.partida.mesa!.espera ?? 0);
    else { this.irAlEstante(); if (this.acabada) { this.ui.tienda.cerrar(); this.estante.marcar(quedan(this.partida), [], -1); this.verRuina(); } }
  }
  private ponerAlDia(): void { if (this.vieja && !this.muestra && this.lugar !== 'museo') this.continuar(); }
  /** La partida guardada. Si es de una versión sin minerales por desbloquear, le tocan los de su museo. */
  private cargar(): Partida | null { return cargarPartida(desbloqueadosCon(nivelMuseo(this.coleccion.museo))); }
  /** Una partida nueva, con lo que ayude el museo. */
  private otraPartida(semilla = crypto.getRandomValues(new Uint32Array(1))[0]!): Partida { const { museo } = this.coleccion; return nuevaPartida(semilla, museo.ventaja, nivelMuseo(museo)); }
  private apuntarPartida(p: Partida): void { this.partida = p; this.ui.guardado(guardarPartida(p)); }
  private get mejoras(): Mejoras { return this.muestra ? SIN_MEJORAS : this.partida.mejoras; }

  /** Vuelve a poner en la mesa una piedra a medias, con los golpes que ya llevaba. */
  private recuperar(p: Piedra, golpes: readonly Golpe[], espera: number): void {
    const v = this.nueva(p);
    this.ui.tienda.cerrar(); this.poner(v, true);
    if (!golpes.length) return;
    let e = ESTADO_INICIAL;
    golpes.forEach((g, i) => {
      const antes = e, r = golpear(p, e, g, this.mejoras); e = r.estado;
      const d = ZONAS[g.zona]!, { veta } = r, progreso = this.loQueSeVe(p, e, g.zona), expresion = this.expresionDe(p, e, g.zona, v), modo = this.modoDe(p, antes, r, g.espera ?? 0);
      for (const c of CAPAS) if (asomada(p, e, c)) v.asomar(c, d, true);
      this.vistos.push({ d, fuerza: g.fuerza, veta, progreso, expresion, modo });
      this.puntas = [...v.grietas.golpe(d, g.fuerza, veta, progreso, i, expresion, modo).puntas, ...this.puntas].slice(0, 40);
    });
    this.reposo = e; this.latidos = espera; e = pasar(p, e, espera);
    const av = avisosDe(p, e, this.mejoras);
    this.estado = e; this.ponerCaracter(); this.crece = this.hastaDonde(); this.verPiel(v); this.mudanza = e.vueltas ? v.moverVetas(comoEsta(p, e)) : null; this.progreso = av.luz; this.queja = av.queja; this.valor = valorDe(p, e); v.uRoca.uProgreso.value = av.luz;
    const vistas = vistasDe(p, e); this.show.recordar(v, vistas); this.ui.rasgos(vistas);
    if (!e.abierta) { this.ui.golpe(golpes.length, this.valor, av.luz, av.queja, false, this.trasluz); return; }
    v.grietas.cerrarAro(); v.verInterior(true); v.encendido = 1; this.alzada = 0; v.posarCerrada(0);
    this.posturas = posturasAbiertas(v, this.escena); this.modo = 'abierta'; this.posturas.forEach((x) => aplicarPostura(v, x, 1));
    this.cambiar('abierta'); this.encuadrarAbierta(1);
    this.anunciar();
  }
  /** El nombre de la piedra abierta y lo rara que es. */
  private anunciar(): void {
    const p = this.piedra, n = nombreDe(p), m = todasDe(p)[0];
    this.ui.abierta(n.titulo, n.detalle, caracterDe(p, this.estado), this.vista.colores.luz, m ? NOMBRE_RAREZA[rarezaDe(m)]! : '');
  }

  // ───────────── museo ─────────────
  /** Deja la mesa o el estante como estén y pasa al museo. La partida ya está guardada. */
  irAlMuseo(): void {
    if (this.lugar === 'museo') return;
    this.controles.soltarTodo(); this.dejarMesa(); this.muestra = false; this.dia = null;
    this.ui.tienda.cerrar(); this.ui.saliendo(); this.escena.esquirlas.vaciar(); this.escena.polvo.vaciar(); this.escena.brillos.vaciar();
    this.lugar = 'museo'; this.cambiar('museo'); this.vitrina.entrar();
  }
  /** Vuelve a la partida, tal como estaba. */
  async salirDelMuseo(suelta: Piedra | undefined, dia: Intento | null, vale: () => boolean): Promise<void> {
    await this.preparar(suelta);
    // Si se entró directamente al museo, el estante aún no existe: se talla antes de prepararlo, detrás del telón.
    if (!suelta && !this.partida.mesa) this.tallarElSuyo();
    await this.calentar(); if (!vale()) return;
    this.vitrina.salir(); this.lugar = 'estante'; this.medir();
    if (suelta) this.empezar(suelta, dia); else { this.iniciar(); this.vieja = true; this.continuar(); }
  }
  private dejarMesa(): void {
    this.rotura?.liberar(); this.rotura = null; this.obra = null; this.vista?.liberar(); (this as { vista?: VistaPiedra }).vista = undefined;
    this.show.terminar(); this.escena.ambiente.vaciar(); this.modo = 'cerrada'; this.soltarPunteria(); this.zoomMeta = 1; this.flash = 0; this.sacude = 0; this.pausa = 0; this.pendiente = null; this.destapar();
  }
  private destapar(): void { this.hueco = null; this.aparte = { lado: 0, baja: 0, lejos: 1 }; if (this.escena.camara.view?.enabled) this.escena.camara.clearViewOffset(); }

  // ───────────── estante ─────────────
  /** El estante que tocará ver: el de la partida o, si ha llegado la ruina, el de la siguiente. */
  private tallarEstante(deUnaVez: boolean): void {
    if (this.acabada && !this.futura) this.futura = this.otraPartida();
    const p = this.acabada ? this.futura! : this.partida, clave = `${p.semilla}/${p.tanda}`;
    if (this.estante.clave === clave) return;
    if (this.obraEstante?.clave !== clave) this.obraEstante = { clave, paso: this.estante.construir(clave, estanteAhora(p)) };
    do { if (this.obraEstante.paso.next().done) { this.obraEstante = null; this.escena.calentar(this.estante); return; } } while (deUnaVez);
  }
  /** El estante de la partida en curso, haya llegado o no la ruina. */
  private tallarElSuyo(): void { const a = this.acabada; this.acabada = false; this.tallarEstante(true); this.acabada = a; }
  private irAlEstante(): void {
    this.dejarMesa(); this.lugar = 'estante';
    const p = this.partida, clave = `${p.semilla}/${p.tanda}`, nuevo = this.estante.clave !== clave || !p.compradas.length;
    if (this.estante.clave !== clave) this.tallarElSuyo();
    if (nuevo) this.estante.estrenar();
    const primera = p.tanda === 1 && !p.compradas.length;
    this.cambiar('tienda'); this.ui.cabecera(p); this.ui.dinero(p.dinero);
    this.ui.tienda.abrir(p, primera ? (this.ui.ayudaDelMuseo(p) || 'Elige una piedra. Las grandes cuestan más y se venden mejor.') : p.tanda > 1 && !p.compradas.length ? 'Estante nuevo: todo cuesta la mitad más y aguanta algo menos.' : '');
    this.medir(); if (nuevo) this.sonido.reponer();
  }
  elegir(hueco: number): void {
    if (hueco !== this.elegida) this.desdeElegir = this.tiempo;
    this.elegida = hueco;
    const p = this.partida;
    this.estante.marcar(quedan(p), quedan(p).filter((i) => precioDe(p, i) <= p.dinero), hueco);
  }
  comprar(hueco: number): void {
    const p = comprar(this.partida, hueco);
    if (this.fase !== 'tienda' || p === this.partida) return;
    this.prepararSiguiente(); this.apuntarPartida(p); this.aprender(loQueEnsena(piedraEnMesa(p)!, ESTADO_INICIAL));
    this.sonido.comprar(); this.vibrar(20); this.ui.dinero(p.dinero); this.ui.tienda.cerrar(); this.ui.sinPrecio(); this.ui.cabecera(p);
    this.cambiar('compra');
  }
  mejorar(m: Mejora): void {
    const p = mejorar(this.partida, m);
    if (this.fase !== 'tienda' || p === this.partida) return;
    this.apuntarPartida(p); this.sonido.mejora(); this.vibrar([12, 30, 24]); this.ui.dinero(p.dinero); this.ui.tienda.mejorada(p, m);
  }
  pasar(): void {
    if (this.fase !== 'tienda') return;
    this.apuntarPartida(pasarTanda(this.partida)); this.sonido.boton(); this.ui.tienda.cerrar(); this.ui.sinPrecio(); this.cambiar('repone');
  }
  private verRuina(): void { if (this.enRuina) return; this.enRuina = true; this.sonido.ruina(); this.ui.ruina(this.partida, new THREE.Color('#c98a6a')); }
  /** Empieza otra partida con la ventaja que se haya elegido. El estante es el que ya se veía detrás. */
  renacer(): void {
    if (!this.enRuina) return;
    this.apuntarPartida(this.otraPartida(this.futura?.semilla)); this.futura = null; this.acabada = this.enRuina = false;
    this.sonido.boton(); this.ui.saliendo(); this.escena.esquirlas.barrer(); this.cambiar(this.lugar === 'mesa' ? 'sale' : 'repone');
  }
  private avanzarEstante(real: number): void {
    const e = this.escena, sale = this.fase !== 'tienda';
    this.tf += real;
    this.estante.actualizar(real, this.tiempo);
    e.mover(real, this.tiempo); e.revelado.destello.value.setScalar(0);
    e.revelado.exposicion.value = sale ? 1 - suave(this.tf / 0.26) : suave(this.tf / 0.3) * (this.enRuina ? 0.4 : 1);
    if (!sale && !this.enRuina && this.elegida >= 0 && this.tf > 0.4 && this.tiempo - this.desdeElegir > 0.22 && ++this.turno % 3 === 0) this.prepararSiguiente();
    if (!sale && this.tf > 0.6 && !this.siguiente?.paso) this.entibiar();
    if (sale && this.tf >= 0.28) {
      if (this.fase === 'repone') { this.irAlEstante(); return; }
      // Si se compró con prisa, la termina a oscuras y a ratos: la pantalla no se para. En las pruebas, de una vez.
      const hasta = performance.now() + 12;
      if (this.tf > 1.2 && !this.manual) this.ui.telon('Limpiando la piedra…');
      do { this.prepararSiguiente(); if (this.esperando) return; } while (this.siguiente?.paso && (this.manual || performance.now() < hasta));
      const s = this.siguiente!; if (s.paso) return;
      this.siguiente = null; this.ui.telon(); this.poner(s.vista);
    }
  }

  // ───────────── piedras ─────────────
  private nueva(p: Piedra): VistaPiedra {
    const ya = this.tallada; this.tallada = null;
    if (ya?.piedra === p) return ya;
    ya?.liberar();
    const v = new VistaPiedra(this.escena.contexto, p);
    for (const _ of v.construir()) { /* de una vez */ }
    return v;
  }
  /** Va tallando la piedra elegida para que esté lista en cuanto se compre. */
  private prepararSiguiente(): void {
    const piedra = this.partida.mesa ? piedraEnMesa(this.partida) : estanteAhora(this.partida)[this.elegida];
    if (!piedra) return;
    if (this.siguiente && this.siguiente.piedra !== piedra) { this.siguiente.vista.liberar(); this.siguiente = null; }
    if (!this.siguiente) {
      const vista = new VistaPiedra(this.escena.contexto, piedra);
      this.siguiente = { vista, piedra, paso: tallar(this.escena, vista, !this.manual) }; this.esperando = false;
    } else if (this.siguiente.paso) {
      const r = this.siguiente.paso.next(); this.esperando = !r.done && r.value === 'espera';
      if (r.done) this.siguiente.paso = null;
    }
  }
  /** La tarjeta gráfica aún está preparando la piedra: no hay nada que adelantar hasta el próximo fotograma. */
  private esperando = false;
  /** Mientras se mira el estante, prepara de uno en uno los recubrimientos que hay en él. Solo si no para la pantalla. */
  private entibiar(): void {
    if (this.manual || (this.tibio && !this.tibio()) || !this.escena.horno.programas.enParalelo) return;
    this.tibio = null;
    const p = this.partida, ef = estanteAhora(p).map((x) => mutacionDe(x, 'recubrimiento').efecto).find((x) => !this.tibios.has(x));
    if (ef) { this.tibios.add(ef); this.tibio = this.escena.horno.preparar(materialDeSuperficie(ef)); }
  }
  private tibios = new Set<string>();
  private poner(v: VistaPiedra, compilar = false): void {
    this.rotura?.liberar(); this.rotura = null; this.obra = null;
    this.vista?.liberar(); this.lugar = 'mesa'; this.acabada = false; this.destapar(); this.ui.cabecera(this.muestra ? this.dia : this.partida);
    this.vista = v; this.piedra = v.piedra; this.estado = ESTADO_INICIAL; this.progreso = 0; this.queja = 0; this.valor = 0; this.modo = 'cerrada'; this.reposo = ESTADO_INICIAL; this.latidos = this.resto = this.compas = this.dosLatidos = 0; this.mudanza = null; this.ponerCaracter(); this.temblor = 0; this.avisoT = 0; this.polvoResto = 0;
    this.vistos = []; this.puntas = []; this.posturas = []; this.giroLibre.identity(); this.inercia.set(0, 0);
    this.crece = 1; this.fuga = 0; this.latido = 0; this.sacude = 0; this.escala = 1; this.zoomMeta = 1; this.pendiente = null;
    const roca = rocaDe(v.piedra.roca)!, mina = minaDe(v.piedra.mina);
    this.show.terminar(); this.show.gravedad(mina.gravedad); this.escena.ambiente.vaciar(); this.escena.ambiente.ponerMina(mina.id, true); this.ui.rasgos([]);
    this.rueda = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }; this.guardaPrecio = false;
    const g = 14 * Math.max(0.3, mina.gravedad); this.caida = { g, t: Math.sqrt(3 / g) + 0.037 };
    this.colorBarro.set(mina.barro || roca.barro).multiplyScalar(0.75); this.colorRoca.set(roca.colores[0]);
    v.verInterior(false); v.encendido = 0; v.uRoca.uFuga.value = 0; v.uRoca.uCrece.value = 1; v.uRoca.uProgreso.value = 0;
    this.escena.escena.add(v.raiz);
    if (compilar) this.escena.compilar(v);
    this.escena.polvo.puntos.material.uniforms.uLuz!.value.copy(v.colores.luz).multiplyScalar(0);
    this.alzada = 1.5; v.posarCerrada(this.alzada);
    this.cambiar('entra');
    this.encuadrarCerrada(1);
    this.ui.cerrada();
  }
  private cambiar(f: Fase): void { this.fase = f; this.tf = 0; this.quieto = 0; }

  private encuadrarCerrada(k: number): void {
    const v = this.vista, e = this.escena;
    const s = this.show, r = this.rueda;
    this.cam.mira.lerp(new THREE.Vector3(r.x * 0.55, v.soporte(v.giro) * 0.94 + s.alzada * 0.85 + r.y * 0.4, r.z * 0.4), k);
    // Las altas necesitan algo más de distancia para no salirse por arriba.
    this.cam.dist += (e.distanciaPara(Math.max(1.08, v.soporte(v.giro) * 0.9), 0.76) * s.acerca - this.cam.dist) * k;
    // Con un cielo que enseñar, la cámara baja.
    this.cam.elev += ((s.nivel >= 3 ? 0.27 - 0.17 * s.plano : 0.27) - this.cam.elev) * k;
  }

  // ───────────── gestos (Destino) ─────────────
  puedeGolpear(): boolean { return (this.fase === 'cerrada' || (this.fase === 'entra' && this.tf > this.caida.t - 0.08)) && !terminada(this.estado) && !this.show.bloquea; }
  /** Rayo desde un punto de la pantalla hasta la superficie de la piedra. */
  private impacto(x: number, y: number): Vec3 | null {
    const v = this.vista, c = this.escena.camara, m = v.mitades[0]!.grupo;
    const o = c.position.clone().sub(m.position).applyQuaternion(m.quaternion.clone().invert());
    const d = new THREE.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(c).sub(c.position).normalize().applyQuaternion(m.quaternion.clone().invert());
    const R = 1.75 * v.forma.escala, b = o.dot(d), h = b * b - o.lengthSq() + R * R;
    if (h < 0) return null;
    const s = Math.sqrt(h), p = new THREE.Vector3(), n = 56;
    const fuera = (t: number): number => { p.copy(o).addScaledVector(d, t); const l = p.length() || 1e-6; return l - v.forma.radio([p.x / l, p.y / l, p.z / l]); };
    let a = -b - s;
    for (let i = 1; i <= n; i++) {
      let t = -b - s + (2 * s * i) / n;
      if (fuera(t) < 0) { for (let k = 0; k < 9; k++) { const q = (a + t) / 2; if (fuera(q) < 0) t = q; else a = q; } fuera(t); p.normalize(); return [p.x, p.y, p.z]; }
      a = t;
    }
    return null;
  }
  hayPiedra(x: number, y: number): boolean { return this.vista?.lista && this.puedeGolpear() ? this.impacto(x, y) !== null : false; }
  apuntar(x: number, y: number, nivel: number, lupa: boolean): void {
    if (!this.punteria) { this.nivelSonado = 1; this.inercia.set(0, 0); }
    this.punteria = { x, y, nivel, lupa, d: this.impacto(x, y) };
    if (nivel > this.nivelSonado && this.punteria.d) { this.nivelSonado = nivel; this.sonido.carga(nivel); this.vibrar(6 + nivel * 2); }
  }
  soltarPunteria(): void { this.punteria = null; this.ui.lupa(null); this.ui.mira(null); }
  golpear(x: number, y: number, nivel: number): void {
    const d = this.impacto(x, y);
    if (!d || !this.puedeGolpear()) return;
    if (this.pendiente) this.impactar();
    if (!this.puedeGolpear()) return;
    // Si la mina desvía el martillo, se ve caer donde cae.
    const zona = zonaDe(...d), cae = dondeCae(this.piedra, this.estado, zona);
    this.pendiente = { d: cae === zona ? d : ZONAS[cae]!, fuerza: nivel as Fuerza, t: 0 };
    this.martilloT = 0;
  }
  /** Un toque fuera de los golpes: pasa a la siguiente cuando ya no queda nada que decidir. */
  tocar(): void {
    if (this.dia) return;
    // Abierta no se vende con un toque suelto: ahora también se puede guardar, y no hay vuelta atrás.
    if (this.fase === 'rota' && this.tf >= ROTURA.espera) this.otra();
    else if (this.fase === 'vendida' && this.tf >= 0.45) this.otra();
  }
  /** El botón grande: vende, se planta si es la del día o, si se ha roto, pide otra. */
  accion(): void { if (this.enRuina) this.ui.otraPartida(); else if (this.lugar === 'estante') { /* Un toque de más al volver no compra la siguiente. */ if (this.tf > 0.35) this.ui.tienda.confirmar(); } else if (this.fase === 'rota' || this.fase === 'guardada') this.otra(); else if (this.dia) this.plantarse(); else this.vender(); }
  otra(): void {
    if ((this.fase !== 'rota' && this.fase !== 'vendida' && this.fase !== 'guardada') || this.enRuina) return;
    if (this.acabada) { this.verRuina(); return; }
    if (this.fase !== 'vendida') this.sonido.boton();
    this.seQueda = this.fase === 'guardada';
    this.cambiar('sale'); this.ui.saliendo(); this.escena.esquirlas.barrer();
  }
  private get puedeSoltarla(): boolean { return !this.pendiente && this.valor > 0 && !(this.modo === 'cerrada' && this.show.bloquea) && (this.fase === 'cerrada' || this.fase === 'abierta'); }
  /** Apunta en el catálogo lo que se haya visto. */
  private aprender(cosas: readonly string[]): void { if ((!this.muestra || this.dia) && cosas.some((x) => !this.coleccion.museo.visto.includes(x))) this.coleccion.cambiar((m) => conocer(m, cosas)); }
  /** Al museo, tal como esté: no se cobra nada, pero es para siempre. */
  guardar(): void {
    const x = this.muestra ? null : enMesa(this.partida); if (!x || !this.puedeSoltarla) return;
    const pieza = guardarPieza(x.piedra, x.estado, this.mejoras, x.valor, hoy());
    // Primero el museo y luego la partida: si se cierra la página entre medias, la pieza no se pierde.
    const de = nivelMuseo(this.coleccion.museo), bien = this.coleccion.cambiar((m) => conocer(exponer(m, pieza), loQueEnsena(x.piedra, x.estado)));
    this.apuntarPartida(guardar(this.partida)); this.acabada = arruinada(this.partida);
    this.alMuseo(); this.ui.guardada(pieza, bien, this.acabada, this.vista.colores.luz, { de, a: nivelMuseo(this.coleccion.museo) });
  }
  /** Se levanta de la mesa entre destellos: ya es del museo. */
  private alMuseo(): void {
    const v = this.vista, e = this.escena;
    this.controles.soltarTodo(); this.soltarPunteria(); this.inercia.set(0, 0); this.girando = false;
    this.sonido.guardar(this.piedra.mineral); this.vibrar([18, 60, 30, 60, 50]);
    const o = this.modo === 'abierta' ? this.posturas[0]!.c1.clone() : v.centro.clone(), luz = v.colores.luz.clone().lerp(new THREE.Color(1, 1, 1), 0.4).multiplyScalar(2.2);
    for (let i = 0; i < 70 * e.ajustes.particulas; i++) { const d = this.a.direccion(); e.brillos.nube(o.clone().add(new THREE.Vector3(d[0], Math.abs(d[1]) * 0.6, d[2]).multiplyScalar(v.forma.escala * 1.15)), ARRIBA, 0.5, 0.4, { talla: 0.018, vida: 2.2, gravedad: -0.15, freno: 0.6, color: luz, alfa: 1, titila: 9, forma: 0.8 }); }
    this.cambiar('guardada');
  }

  // ───────────── la piedra del día ─────────────
  /** Apunta cómo va el intento y, si se ha acabado sin romperla, la deja en el museo con su fecha. */
  private apuntarDia(i: Intento): void { this.dia = i; const x = piezaDelDia(i); if (x) this.coleccion.cambiar((m) => exponer(m, x)); this.diario.apuntar(i); }
  /** Se queda con la marca que lleva. Ya no se puede seguir. */
  plantarse(): void {
    if (!this.dia || !this.puedeSoltarla || this.modo !== 'cerrada') return;
    this.apuntarDia(plantarse(this.dia)); this.alMuseo(); this.ui.plantada(this.vista.colores.luz); this.finDelDia();
  }
  private finDelDia(): void { this.ui.finDelDia(this.dia!); this.hueco = this.ui.hueco(); }
  /** Deja la piedra suelta como esté y vuelve a la partida. */
  volver(): void {
    if (!this.muestra || this.pendiente || !['entra', 'cerrada', 'abierta', 'rota', 'guardada'].includes(this.fase)) return;
    this.controles.soltarTodo(); this.soltarPunteria(); this.sonido.boton(); this.seQueda = true; this.cambiar('sale'); this.ui.saliendo(); this.escena.esquirlas.barrer();
  }
  /** Al irse una piedra guardada no se desliza: se queda donde está mientras se apaga la luz. */
  private seQueda = false;
  vender(): void {
    if (!this.puedeSoltarla) return;
    const v = this.vista, e = this.escena, entera = this.modo === 'abierta';
    this.controles.soltarTodo(); this.soltarPunteria(); this.inercia.set(0, 0); this.girando = false;
    this.sonido.vender(entera ? 1 : this.progreso * 0.7); this.vibrar([14, 40, 22]);
    const o = entera ? this.posturas[0]!.c1.clone() : v.centro.clone(), oro = new THREE.Color(2.6, 1.55, 0.42);
    for (let i = 0; i < (entera ? 60 : 26) * e.ajustes.particulas; i++) { const d = this.a.direccion(); e.brillos.nube(o.clone().add(new THREE.Vector3(d[0], Math.abs(d[1]), d[2]).multiplyScalar(v.forma.escala)), ARRIBA, 1.4, 0.7, { talla: 0.02, vida: 0.9, gravedad: 1.6, freno: 1.2, color: oro, alfa: 1, titila: 14, forma: 0.7 }); }
    const coste = this.partida.mesa?.precio ?? this.piedra.precio; this.aprender(loQueEnsena(this.piedra, this.estado, true));
    if (!this.muestra) { this.apuntarPartida(vender(this.partida)); this.acabada = arruinada(this.partida); this.ui.dinero(this.partida.dinero); }
    this.cambiar('vendida');
    this.ui.vendida(this.valor, this.muestra ? this.piedra.precio : coste, caracterDe(this.piedra), v.colores.luz);
  }
  girar(dx: number, dy: number): void { if (this.lugar === 'museo') { this.vitrina.girar(dx, dy); return; } this.girando = true; this.aplicarGiro(dx, dy); this.inercia.set(this.inercia.x * 0.6 + dx * 0.4, this.inercia.y * 0.6 + dy * 0.4); this.quieto = 0; }
  agarrar(): void { this.inercia.set(0, 0); this.vitrina.agarrar(); }
  finGiro(): void { this.girando = false; this.vitrina.soltar(); }
  private aplicarGiro(dx: number, dy: number): void {
    const k = GESTOS.giro, q = new THREE.Quaternion().setFromAxisAngle(ARRIBA, dx * k).multiply(new THREE.Quaternion().setFromAxisAngle(LADO, dy * k));
    if (this.fase === 'abierta') this.giroLibre.premultiply(q);
    else if (this.fase === 'cerrada' || this.fase === 'entra') this.vista.giro.premultiply(q).normalize();
  }
  acercar(f: number): void { if (this.lugar === 'museo') { this.vitrina.acercar(f); return; } this.zoomMeta = Math.min(GESTOS.zoom.max * (this.fase === 'abierta' ? 1.5 : 1), Math.max(GESTOS.zoom.min, this.zoomMeta * f)); }
  flotar(x: number, y: number): void { this.flota = { x, y, t: this.tiempo }; }
  despertar(): void { if (this.opciones.sonido) this.sonido.despertar(); }
  private vibrar(p: number | number[]): void { if (this.opciones.vibracion) try { navigator.vibrate?.(p); } catch { /* no disponible */ } }

  // ───────────── golpe ─────────────
  /** Las de paredes transparentes dejan adivinar su mineral. */
  private get trasluz(): string { return minaDe(this.piedra.mina).transparente ? paletaDe(this.piedra).mineral.nombre.toLowerCase() : ''; }
  private impactar(): void {
    const g = this.pendiente!; this.pendiente = null; this.martilloT = GOLPE.bajada;
    const v = this.vista, e = this.escena, ex = v.expresion;
    const antes = this.estado, zona = zonaDe(...g.d), golpe: Golpe = { zona, fuerza: g.fuerza, ...(this.latidos ? { espera: this.latidos } : {}) }, r = golpear(this.piedra, this.reposo, golpe, this.mejoras);
    // Se guarda en el acto: cerrar la página no deshace una rotura.
    if (this.dia) this.apuntarDia(golpeDelDia(this.dia, golpe)); else if (!this.muestra) this.apuntarPartida(golpeEnMesa(this.partida, golpe).partida);
    this.aprender(loQueEnsena(this.piedra, r.estado));
    const av = avisosDe(this.piedra, r.estado, this.mejoras), rota = r.estado.rota, perdido = this.valor;
    // Lo que ha dolido este golpe, sin decir cuánto le queda.
    const dolor = Math.min(1, (r.estado.castigo - antes.castigo) / 38);
    this.estado = r.estado; this.progreso = av.luz; this.queja = av.queja; this.valor = valorDe(this.piedra, r.estado);
    const visto: GolpeVisto = { d: g.d, fuerza: g.fuerza, veta: r.veta, progreso: this.loQueSeVe(this.piedra, r.estado, zona), expresion: this.expresionDe(this.piedra, r.estado, zona, v), modo: this.modoDe(this.piedra, antes, r, this.latidos) };
    this.vistos.push(visto); this.reposo = r.estado; this.latidos = 0; this.resto = 0; this.ponerCaracter(); const t = this.caracter;
    const f = g.fuerza, ultimo = terminada(r.estado), yaVistas = vistasDe(this.piedra, antes), nuevas = ultimo ? [] : vistasDe(this.piedra, r.estado).filter((m) => !yaVistas.includes(m));

    const p = v.aMundo(g.d, 1.03), n = v.normalMundo(g.d);
    const marcas = v.grietas.golpe(g.d, f, r.veta, visto.progreso, this.vistos.length - 1, visto.expresion, visto.modo);
    v.uRoca.uProgreso.value = av.luz;
    this.crece = 0.05; this.creceDura = GOLPE.crecimientoGrieta * (0.7 + f * 0.1);
    this.puntas = [...marcas.puntas, ...this.puntas].slice(0, 40);

    this.pausa = ultimo ? GOLPE.pausaFinal : GOLPE.pausa * (0.8 + f * 0.08);
    this.sacude = Math.max(this.sacude, GOLPE.sacudida[f - 1]! * (ultimo ? 1.4 : 1));
    this.flash = rota ? 0 : Math.max(this.flash, 0.14 + f * 0.045 + av.luz * 0.08);
    const pp = p.clone().project(e.camara); e.revelado.foco.value.set(pp.x * 0.5 + 0.5, pp.y * 0.5 + 0.5, 0.16 + f * 0.035);
    this.latido = 1;
    this.bambo.eje.crossVectors(ARRIBA, n).normalize(); if (this.bambo.eje.lengthSq() < 0.1) this.bambo.eje.set(1, 0, 0);
    this.bambo.v -= 0.35 + f * 0.24;

    const k = e.ajustes.particulas, cuantos = (x: number): number => Math.round(x * k), barroQueda = 1 - Math.min(1, this.vistos.length / 6);
    for (let i = 0; i < cuantos(GOLPE.esquirlas[f - 1]! * (0.45 + dolor * 1.5)); i++) e.esquirlas.lanzar(p, n, 1.5 + f * 0.5, 0.018 + f * 0.0055, this.colorRoca);
    for (const c of marcas.desconchones) {
      const q = v.aMundo(c, 1.04), m = v.normalMundo(c), cerca = c === g.d;
      for (let i = 0; i < cuantos(cerca ? GOLPE.barro[f - 1]! * (0.35 + 0.65 * barroQueda) : 4 * barroQueda + 1); i++) {
        const d = this.a.direccion(), s = cerca ? 0.2 + f * 0.05 : 0.16;
        e.esquirlas.lanzar(q.clone().add(new THREE.Vector3(...d).multiplyScalar(s * this.a.fraccion())), m, cerca ? 1.1 + f * 0.35 : 0.5, 0.032 + 0.006 * f, this.colorBarro, 0.8);
      }
    }
    for (let i = 0; i < cuantos(GOLPE.polvo[f - 1]! * (0.6 + 1.1 * dolor)); i++) e.polvo.nube(p, n, 0.7 + f * 0.22, 0.8, this.mota('polvo', 0.13 + f * 0.022));
    for (let i = 0; i < cuantos(3 + f * 4); i++) e.brillos.nube(p, n, 2.2 + f * 0.8, 0.9, this.mota('chispas', 0.011));
    if (r.veta === 2) for (let i = 0; i < cuantos(12); i++) e.brillos.nube(p, n, 1.3, 1, { ...this.mota('chispas', 0.013), color: v.colores.luz.clone().multiplyScalar(2) });
    for (const m of yaVistas) for (let i = 0; i < cuantos((6 + f * 3) / (m.capa === 'recubrimiento' ? 1 : 2.5)); i++) this.show.soltar(v, m, p, n, 1.0 + f * 0.15, 1.1, 0.017);

    this.empujar(n, f); this.show.golpe(v, f, p, n);
    if (r.rebota) { this.sonido.rebote(); this.bambo.v += 1.6; for (let i = 0; i < cuantos(8); i++) e.polvo.nube(p, n, 1.7, 0.5, { ...this.mota('polvo', 0.09), alfa: 0.3 }); }
    this.sonido.golpe(f, av.luz, v.forma.escala, r.veta, this.piedra.mineral, ex.luz, Math.max(this.queja, dolor * 0.4) * ex.sonido);
    this.vibrar(ultimo ? [40, 40, 90] : 10 + f * 9);
    this.avisoT = 0.5;
    const gesto = ultimo ? '' : r.gesto ?? (t.duerme && r.estado.sueno !== -1 ? 'dormida' : t.reloj && this.vistos.length === 1 ? t.reloj : t.calla ? 'calla' : t.corazones && this.vistos.length === 1 ? 'dos' : '');
    if (gesto) this.gesticular(gesto, g.d);
    if (nuevas.length) this.sorprender(nuevas, g.d);
    if (!ultimo && !this.guardaPrecio) this.ui.golpe(this.vistos.length, this.valor, this.apagada ? 0 : this.progreso, this.queja, r.rebota, this.trasluz, gesto);
    if (rota) { this.empezarRotura(g.d, f, perdido); return; }
    if (ultimo) { this.ui.sinPrecio(); this.cambiar('tension'); this.sonido.tension(APERTURA.tension); this.inercia.set(0, 0); this.martilloT = GOLPE.bajada; this.soltarPunteria(); }
  }

  // ───────────── lo propio de cada temperamento ─────────────
  private ponerCaracter(): void { this.caracter = temperamentoDe(this.piedra, this.estado); }
  /** Dormida o fantasma: las grietas no dan luz. */
  private get apagada(): boolean { return !!this.caracter.calla || (!!this.caracter.duerme && this.estado.sueno !== -1); }
  /** Lo abierta que parece esa grieta: con dos corazones, cada lado va por su cuenta. */
  private loQueSeVe(p: Piedra, e: Estado, zona: number): number { return e.lados && !e.abierta ? Math.min(1, e.lados[ladoDe(p, zona)]! / p.dureza) : avisosDe(p, e, this.mejoras).luz; }
  /** Lo que se marca: el corazón que más vale se agrieta con más ganas, y a una dormida casi no se le nota. */
  private expresionDe(p: Piedra, e: Estado, zona: number, v: VistaPiedra): number { return v.expresion.grietas * (e.lados ? (ladoDe(p, zona) === corazonesDe(p).rico ? 1.35 : 0.65) : e.sueno !== undefined && e.sueno !== -1 ? 0.45 : 1); }
  private modoDe(p: Piedra, antes: Estado, r: Resultado, latidos: number): ModoGrieta {
    const t = temperamentoDe(p, r.estado), fin = terminada(r.estado);
    return { ...(antes.golpes.length && t.reloj ? { corte: this.crecida(t, latidos) } : {}), ...(t.reloj === 'crece' && !fin ? { crece: true } : {}), ...(t.calla && !fin ? { oculta: true } : {}), ...(r.gesto === 'cascara' ? { limpia: true } : {}) };
  }
  /** Hasta dónde se ven las grietas tantos latidos después del golpe: unas crecen solas y otras se cierran. */
  private crecida(t: Temperamento, latidos: number): number { return t.reloj === 'crece' ? 0.5 + 0.5 * Math.min(1, latidos / 26) : t.reloj === 'cura' ? 1 - 0.5 * Math.min(1, latidos / CARACTERES.cura.latidos) : 1; }
  private hastaDonde(): number { return terminada(this.estado) ? 1 : this.crecida(this.caracter ?? temperamentoDe(this.piedra, this.reposo), this.latidos + this.resto); }
  /** Cada cáscara que suelta la deja más limpia de barro. */
  private verPiel(v: VistaPiedra): void { const k = this.estado.capa; if (k && !v.visto.recubrimiento) v.uRoca.uLimpia.value = Math.min(0.5, 0.2 * k); }
  /** Lo que hace la piedra además de agrietarse. Todo lo que se oye también se ve. */
  private gesticular(g: string, d: Vec3): void {
    const v = this.vista, e = this.escena, k = e.ajustes.particulas; this.sonido.gesto(g, this.piedra.mineral);
    const nube = (cuantas: number, fuerza: number, mota: Mota): void => { for (let i = 0; i < cuantas * k; i++) { const u = this.a.direccion(), o = v.aMundo(u, 1.03), n = v.normalMundo(u); e.polvo.nube(o, n, fuerza, 0.5, mota); } };
    if (g === 'cascara') {
      // Salta la piel entera: lascas por todas partes y debajo, roca sin una marca.
      this.verPiel(v); this.sacude = Math.max(this.sacude, 0.05); this.bambo.v += 2.2; this.vibrar([20, 30, 50]);
      for (let i = 0; i < 74 * k; i++) { const u = this.a.direccion(); e.esquirlas.lanzar(v.aMundo(u, 1.04), v.normalMundo(u), this.a.entre(0.6, 1.9), this.a.entre(0.022, 0.05), i % 3 ? this.colorRoca : this.colorBarro, 0.5); }
      nube(34, 0.8, { ...this.mota('polvo', 0.24), alfa: 0.3 }); this.puntas = [];
    } else if (g === 'despierta' || g === 'susto') {
      const s = g === 'susto' ? 1 : 0.55; this.temblor = Math.max(this.temblor, 0.05 * s); this.bambo.v += 4.5 * s; this.sacude = Math.max(this.sacude, 0.05 * s); this.flash = Math.max(this.flash, 0.35); this.vibrar(g === 'susto' ? [60, 40, 90] : [30, 40, 30]);
      nube(26 * s + 8, 1.2, { ...this.mota('polvo', 0.2), alfa: 0.34 });
    } else if (g === 'rencor') { this.fuga = 0; this.latido = 0; this.temblor = Math.max(this.temblor, 0.024); this.bambo.v -= 2; } else if (g === 'corazon' || g === 'dos') { this.latido = 1.6; this.compas = 3; this.temblor = Math.max(this.temblor, 0.016); } else if (g === 'cambia') { this.temblor = Math.max(this.temblor, 0.034); this.bambo.v += 3; this.flash = Math.max(this.flash, 0.3); nube(22, 0.5, { ...this.mota('polvo', 0.2), color: v.colores.luz.clone().multiplyScalar(0.5), alfa: 0.2 }); } else if (g === 'gracias' || g === 'cura') {
      const o = v.aMundo(d, 1.04), n = v.normalMundo(d), luz = v.colores.luz.clone().lerp(new THREE.Color(1, 1, 1), 0.3).multiplyScalar(2);
      for (let i = 0; i < 22 * k; i++) { const u = g === 'cura' ? this.a.direccion() : null; e.brillos.nube(u ? v.aMundo(u, 1.04) : o, u ? v.normalMundo(u) : n, 0.35, 0.8, { talla: 0.017, vida: 1.6, gravedad: -0.3, freno: 1.4, color: luz, alfa: 0.9, titila: 7, forma: 0.7 }); }
    }
    if (g === 'mecha') this.compas = 0; if (g === 'calla') this.compas = 0.12;
  }
  /** El reloj solo corre con la piedra en la mesa y a la vista: ni con las opciones abiertas, ni en otra pestaña, ni en plena sorpresa. */
  private pasarTiempo(real: number): void {
    const { reloj, calla, corazones } = this.caracter;
    if (!this.vistos.length || this.fase !== 'cerrada' || this.pendiente || this.ui.tapado || this.show.bloquea) return;
    if (reloj && this.latidos < hastaCuando(this.piedra, this.reposo)) {
      this.resto += real / CARACTERES.latido;
      if (this.resto >= 1) { this.resto = Math.min(0.999, this.resto - 1); this.latidos++; this.latir(); if (this.fase !== 'cerrada') return; }
    }
    this.compas -= real;
    if (reloj === 'mecha') {
      const queda = Math.max(0, 1 - ((this.reposo.mecha ?? 0) + this.latidos + this.resto) / mechaDe(this.piedra)); this.ui.mecha(queda);
      if (this.compas <= 0) {
        // Cada chasquido es también un latido de luz, cada vez más seguidos.
        this.compas = 0.16 + 0.86 * queda; this.latido = 1.1 + 0.6 * (1 - queda); this.sonido.tic(1 - queda); if (queda < 0.3) { this.temblor = Math.max(this.temblor, 0.012); this.vibrar(8); }
        for (const c of this.puntas.slice(0, 5)) this.escena.brillos.nube(this.vista.aMundo(c, 1.04), this.vista.normalMundo(c), 0.9, 0.7, this.mota('chispas', 0.012));
      }
    }
    // Dos corazones: un latido doble, que se oye y se ve en la luz de las grietas.
    if (corazones && this.compas <= 0) { this.dosLatidos = 0.28; this.compas = 3.6; this.latido = 1.2; this.sonido.latir(0.45); }
    if (this.dosLatidos > 0 && (this.dosLatidos -= real) <= 0) this.latido = 1;
    if (calla && this.compas <= 0) {
      this.compas = 2.9; this.sonido.responder(this.progreso, this.piedra.mineral);
      const v = this.vista, c = this.escena.camara, p = v.centro.clone().project(c), alto = v.centro.clone().addScaledVector(ARRIBA, v.forma.escala).project(c); this.ui.ondas((p.x + 1) * innerWidth / 2, (1 - p.y) * innerHeight / 2, this.progreso, Math.abs(alto.y - p.y) * innerHeight * 1.05, v.colores.luz);
    }
  }
  /** Ha pasado medio segundo: la piedra ha cambiado sola. */
  private latir(): void {
    const p = this.piedra, v = this.vista, antes = this.estado, e = pasar(p, this.reposo, this.latidos), d = this.vistos.at(-1)!.d;
    // Se apunta en el acto: recargar la página no para el reloj ni lo vuelve a empezar.
    this.estado = e; if (!this.muestra) this.apuntarPartida(esperarEnMesa(this.partida, this.latidos));
    if (e.rota) { const perdido = this.valor; this.aprender(loQueEnsena(p, e)); this.vibrar([60, 30, 120]); this.sacude = Math.max(this.sacude, 0.08); this.empezarRotura(d, 5, perdido); return; }
    const av = avisosDe(p, e, this.mejoras), yaVistas = vistasDe(p, antes), nuevas = vistasDe(p, e).filter((m) => !yaVistas.includes(m));
    this.progreso = av.luz; this.queja = av.queja; this.valor = valorDe(p, e); v.uRoca.uProgreso.value = av.luz;
    if (this.caracter.reloj === 'crece' && this.latidos % 3 === 0) {
      // Se oye y se ve crecer: polvo en las puntas.
      this.sonido.crujido(0.35, 0, 0.3); for (const c of this.puntas.slice(0, 6)) this.escena.polvo.nube(v.aMundo(c, 1.04), v.normalMundo(c), 0.4, 0.5, { ...this.mota('polvo', 0.09), alfa: 0.36 });
    }
    if ((e.vueltas ?? 0) > (this.reposo.vueltas ?? 0)) { this.mudanza = v.moverVetas(comoEsta(p, e)); this.gesticular('cura', d); this.ui.contar('cura'); }
    if (nuevas.length) this.sorprender(nuevas, d); if (!this.guardaPrecio) this.ui.precioVivo(this.valor);
  }

  /** Asoma algo raro: la escena se para lo que merezca y, después, salta el precio. */
  private sorprender(nuevas: readonly Mutacion[], d: Vec3): void {
    const v = this.vista, nivel = rarezaDe(nuevas[0]!);
    for (const m of nuevas) v.asomar(m.capa, d);
    this.show.presentar(v, nuevas, false, this.opciones.destellos);
    this.flash = Math.max(this.flash, 0.3 + 0.12 * nivel); this.vibrar(nivel >= 3 ? [30, 60, 30, 60, 160] : [20, 40, 40]);
    this.ui.sorpresa(nuevas, this.show.colorDe(v, nuevas[0]!), nivel); this.ui.rasgos(vistasDe(this.piedra, this.estado));
    if (nivel >= 3) { this.guardaPrecio = true; this.inercia.set(0, 0); this.controles.soltarTodo(); this.soltarPunteria(); this.ui.escena(true); }
  }
  /** Donde casi no hay peso, cada golpe la hace botar y rodar. */
  private empujar(n: THREE.Vector3, f: number): void {
    const g = minaDe(this.piedra.mina).gravedad; if (g >= 0.5) return;
    const r = this.rueda, k = RODAR.lado + RODAR.porFuerza * f, l = Math.hypot(n.x, n.z) || 1, giro = this.a.entre(-0.7, 0.7), x = -n.x / l, z = -n.z / l;
    r.vx += (x * Math.cos(giro) - z * Math.sin(giro)) * k; r.vz += (z * Math.cos(giro) + x * Math.sin(giro)) * k * 0.7; r.vy = RODAR.salto + RODAR.saltoPorFuerza * f;
  }
  private rodar(dt: number): void {
    const r = this.rueda, g = GRAVEDAD * minaDe(this.piedra.mina).gravedad, v = this.vista;
    if (!r.vx && !r.vz && !r.y && !r.vy) return;
    r.vy -= g * dt; r.y += r.vy * dt;
    if (r.y <= 0) {
      r.y = 0;
      if (r.vy < -0.28) { this.sonido.caer(v.forma.escala, 0.35); for (let i = 0; i < 9 * this.escena.ajustes.particulas; i++) { const a = this.a.entre(0, 6.283); this.escena.polvo.soltar(r.x + Math.cos(a) * 0.4, 0.05, r.z + Math.sin(a) * 0.4, Math.cos(a) * 0.7, 0.35, Math.sin(a) * 0.7, { ...this.mota('polvo', 0.13), alfa: 0.26, vida: 2.4 }); } r.vy *= -0.36; } else r.vy = 0;
      const roce = Math.max(0, 1 - 2.6 * dt); r.vx *= roce; r.vz *= roce; if (Math.hypot(r.vx, r.vz) < 0.01 && !r.vy) r.vx = r.vz = 0;
    }
    // No se sale de la vista: al llegar al límite, vuelve rodando.
    const lx = Math.min(RODAR.limite, 0.5 * this.escena.camara.aspect), d = Math.hypot(r.x / lx, r.z / RODAR.limite); if (d > 1) { r.vx -= (r.x / d) * 5 * dt; r.vz -= (r.z / d) * 5 * dt; }
    const dx = r.vx * dt, dz = r.vz * dt, l = Math.hypot(dx, dz); r.x += dx; r.z += dz;
    if (l > 1e-6) v.giro.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / l, 0, -dx / l), l / v.forma.escala)).normalize();
  }

  /** La piedra agoniza un instante: se apaga y, si era una fisura, se ve por dónde corría. */
  private empezarRotura(d: Vec3, fuerza: number, perdido: number): void {
    const v = this.vista, p = this.piedra, oculta = this.estado.rota === 'fisura' && p.fisura;
    this.cambiar('quiebra'); this.soltarPunteria(); this.inercia.set(0, 0); this.girando = false; this.ui.sinPrecio();
    let plano: Vec3 | null = null;
    if (oculta) {
      // Se inclina lo justo para que la línea pase por el golpe y no quede escondida por detrás.
      const n = new THREE.Vector3(...p.fisura!.normal), g = new THREE.Vector3(...d);
      n.addScaledVector(g, -n.dot(g)); if (n.lengthSq() < 0.05) n.set(-g.y, g.x, 0.01).addScaledVector(g, 0);
      n.normalize(); plano = [n.x, n.y, n.z];
      v.uRoca.uFisura.value.set(n.x, n.y, n.z, 0.001); v.uRoca.uGolpe.value.copy(g);
    }
    this.rotura = new Rotura(v, d, plano); this.obra = this.rotura.construir();
    this.final = { d, fuerza, perdido };
    this.sonido.agonia(oculta ? ROTURA.agoniaFisura : ROTURA.agonia, !!oculta);
    this.remate = !oculta;
  }
  private remate = false;
  private final: { d: Vec3; fuerza: number; perdido: number } = { d: [0, 1, 0], fuerza: 1, perdido: 0 };
  private derrumbar(): void {
    const v = this.vista, e = this.escena, k = e.ajustes.particulas, { d, fuerza, perdido } = this.final, c = v.centro.clone();
    if (this.obra) { for (const _ of this.obra) { /* lo que falte */ } this.obra = null; }
    v.uRoca.uFuga.value = 0; v.encendido = 0.9; this.modo = 'rota';
    for (let i = 0; i < 80 * k; i++) {
      const u = this.a.direccion(), q = v.aMundo(u, this.a.entre(0.7, 1)), n = q.clone().sub(c).normalize();
      if (i < 62 * k) e.esquirlas.lanzar(q, n, this.a.entre(0.7, 2.6), this.a.entre(0.02, 0.055), i % 3 ? this.colorRoca : v.colores.cristal, 0.5);
      if (i % 2 === 0) e.polvo.nube(q, n, this.a.entre(0.4, 1.5), 0.5, { ...this.mota('polvo', 0.3), alfa: 0.3, vida: 1.9 });
    }
    for (const m of todasDe(this.piedra)) for (let i = 0; i < 40 * k; i++) this.show.soltar(v, m, c, ARRIBA, this.a.entre(0.4, 1.6), 1.6, 0.018);
    this.rotura!.soltar(d, fuerza); this.acabada = !this.muestra && arruinada(this.partida);
    this.sacude = Math.max(this.sacude, 0.12); this.cambiar('rota');
    if (this.estado.rota === 'mecha') { this.flash = 0.9; this.sacude = 0.2; for (let i = 0; i < 90 * k; i++) { const u = this.a.direccion(); e.brillos.nube(c.clone().addScaledVector(new THREE.Vector3(...u), 0.3), new THREE.Vector3(...u), 3.4, 0.5, { ...this.mota('chispas', 0.03), vida: 0.9 }); } }
    this.sonido.romper(v.forma.escala, this.piedra.mineral); this.vibrar([130, 40, 70]);
    const ocultas = todasDe(this.piedra).filter((m) => !v.asomo(m.capa)), extra = ocultas.length ? ` Escondía algo más: ${ocultas.map((m) => m.titulo.toLowerCase()).join(', ')}.` : '';
    v.asomarTodo(); this.show.terminar(1.2); this.ui.rasgos([]); this.rotura!.gravedad = GRAVEDAD * Math.max(0.3, minaDe(this.piedra.mina).gravedad);
    this.ui.rota(motivoDe(this.piedra, this.estado) + extra, `${caracterDe(this.piedra)}${perdido ? ` ${this.dia ? 'Te podías haber plantado con' : 'La podías haber vendido por'} ${cifra(perdido)}.` : ''}`, v.colores.luz);
  }

  /** Las partículas de los golpes. */
  private mota(tipo: 'polvo' | 'chispas', talla: number): Mota {
    if (tipo === 'polvo') return { talla: talla * 1.4, vida: 1.5, gravedad: 0.12, freno: 2.6, color: this.colorBarro.clone().lerp(this.colorRoca, 0.55).multiplyScalar(1.1), alfa: 0.34, crece: 0.22 };
    return { talla, vida: 0.42, gravedad: 6, freno: 0.8, color: new THREE.Color(4.2, 2.1, 0.75), alfa: 1 };
  }

  private estallar(): void {
    const v = this.vista, e = this.escena, k = e.ajustes.particulas, nuevas = todasDe(this.piedra).filter((m) => !v.asomo(m.capa));
    v.asomarTodo(); v.verInterior(true); v.uRoca.uFuga.value = 0;
    this.posturas = posturasAbiertas(v, e); this.modo = 'abierta';
    this.cambiar('cae'); this.flash = 1; e.revelado.foco.value.set(0.5, 0.52, 1.3); this.sacude = 0.13; this.escala = APERTURA.camaraLenta;
    e.polvo.puntos.material.uniforms.uLuz!.value.copy(v.colores.luz).multiplyScalar(0.9);
    e.polvo.puntos.material.uniforms.uFoco!.value.copy(v.centro);
    const c = v.centro.clone(), eje = new THREE.Vector3(...v.forma.A).applyQuaternion(v.giro);
    for (let i = 0; i < 70 * k; i++) {
      const g = this.a.entre(0, 6.283), q = v.aMundo(v.forma.aro(g), this.a.entre(0.8, 1.02)), n = q.clone().sub(c).normalize().addScaledVector(eje, this.a.entre(-0.4, 0.4));
      if (i < 55 * k) e.esquirlas.lanzar(q, n, this.a.entre(1.4, 4.2), this.a.entre(0.02, 0.06), i % 3 ? this.colorRoca : v.colores.cristal, 0.4);
      e.brillos.nube(q, n, this.a.entre(1.2, 3.4), 0.5, { talla: this.a.entre(0.014, 0.034), vida: 1.5, gravedad: 0.9, freno: 1.5, color: v.colores.luz.clone().lerp(new THREE.Color(1, 1, 1), 0.3).multiplyScalar(2.4), alfa: 1, titila: 11, forma: 0.8 });
      if (i % 2 === 0) e.polvo.nube(q, n, this.a.entre(0.7, 2.2), 0.4, { ...this.mota('polvo', 0.26), alfa: 0.24, vida: 1.8 });
    }
    for (const m of todasDe(this.piedra)) for (let i = 0; i < 60 * k; i++) this.show.soltar(v, m, c, ARRIBA, this.a.entre(0.5, 2), 1.6, 0.02);
    this.sonido.abrir(this.piedra.mineral);
    // Si lo más raro sale ahora, la escena es suya; si ya se había visto, solo vuelve a subir.
    const todas = todasDe(this.piedra), estrena = nuevas.length > 0 && rarezaDe(nuevas[0]!) >= rarezaDe(todas[0]!);
    if (estrena) this.show.presentar(v, nuevas, true, this.opciones.destellos); else if (todas[0]) { this.show.presentar(v, [], true, this.opciones.destellos); this.show.recordar(v, todas, 1.5); }
    if (nuevas.length) this.ui.sorpresa(nuevas, this.show.colorDe(v, nuevas[0]!), rarezaDe(nuevas[0]!));
    this.ui.rasgos([]);
    this.vibrar([90, 50, 40, 60, 25]);
    this.abiertas++;
  }

  // ───────────── bucle ─────────────
  arrancar(): void {
    const paso = (t: number): void => {
      requestAnimationFrame(paso);
      if (this.manual || this.perdido || document.hidden) return;
      const dt = this.ultimo ? Math.min(0.05, (t - this.ultimo) / 1000) : 1 / 60;
      const real = this.ultimo ? (t - this.ultimo) / 1000 : 0;
      this.ultimo = t;
      // Recién cambiada la calidad: la última imagen se queda puesta hasta que se pueda dibujar la nueva.
      if (this.aPunto) { if (!this.aPunto.lista() && t < this.aPunto.tope) return; this.aPunto = null; this.medida = { t: 0, n: 0 }; }
      this.vigilarFluidez(real);
      this.avanzar(dt);
      this.pintar();
    };
    requestAnimationFrame(paso);
  }
  private vigilarFluidez(dt: number): void {
    if (this.escalon >= this.escalones.length - 1 || dt <= 0 || dt > 0.5) return;
    // Solo se mide en momentos tranquilos, no mientras se prepara otra piedra.
    if (this.siguiente?.paso || this.obraEstante || this.tibio || !(this.fase === 'cerrada' || (this.fase === 'tienda' && this.tf > 1.5) || (this.fase === 'abierta' && this.tf > 2) || (this.fase === 'museo' && this.vitrina.vista))) return;
    this.medida.t += dt; this.medida.n++;
    if (this.medida.t < FLUIDEZ.segundosDeMuestra) return;
    const fps = this.medida.n / this.medida.t, min = matchMedia('(pointer: coarse)').matches ? FLUIDEZ.minimoMovil : FLUIDEZ.minimoPC;
    this.medida = { t: 0, n: 0 };
    if (fps < min) { this.escalon += fps < min * 0.55 && this.escalon < this.escalones.length - 2 ? 2 : 1; this.aplicarEscalon(true); }
  }

  avanzar(real: number): void {
    this.controles.actualizar();
    this.tiempo += real;
    if (this.lugar === 'estante') { this.avanzarEstante(real); return; }
    if (this.lugar === 'museo') { this.vitrina.avanzar(real, this.tiempo, this.opciones); return; }
    if (this.pendiente) { this.pendiente.t += real; if (this.pendiente.t >= GOLPE.bajada) this.impactar(); }
    let dt = real;
    if (this.pausa > 0) { this.pausa -= real; dt = this.pausa > 0 ? 0 : -this.pausa; }
    if (this.fase === 'cae') this.escala += (1 - this.escala) * Math.min(1, real * 1.7);
    dt *= (this.fase === 'cae' ? this.escala : 1) * this.show.ritmo;
    if (!this.show.rotula) this.ui.callar();
    if (this.guardaPrecio && !this.show.bloquea) { this.guardaPrecio = false; this.ui.escena(false); if (this.fase === 'cerrada' || this.fase === 'entra') this.ui.golpe(this.vistos.length, this.valor, this.progreso, this.queja); }
    this.tf += dt;
    this.martilloT += this.pausa > 0 ? 0 : real;
    // El botón sale justo cuando el juego ya acepta el toque.
    const lista = this.fase === 'abierta' ? 0.7 : this.fase === 'rota' ? (this.acabada ? RUINA.espera : ROTURA.espera) : 0;
    if (lista && this.tf >= lista && this.tf - dt < lista) { if (this.fase === 'rota' && this.acabada) this.verRuina(); else if (this.dia) this.finDelDia(); else this.ui.salida(this.fase === 'rota' ? null : this.valor, this.muestra ? 'Volver a tu partida' : undefined); }

    const v = this.vista, e = this.escena, ex = v.expresion;
    // Inercia al soltar un giro.
    if (!this.girando && this.inercia.lengthSq() > 0.01) { const f = real * 60; this.aplicarGiro(this.inercia.x * f, this.inercia.y * f); this.inercia.multiplyScalar(Math.pow(GESTOS.inercia, f)); }
    else if (this.girando) this.inercia.multiplyScalar(Math.pow(0.8, real * 60));

    this.pasarTiempo(real); if (this.fase === 'cerrada' && this.mudanza?.next().done) this.mudanza = null;
    this.crece = Math.min(this.hastaDonde(), this.crece + dt / this.creceDura); v.uRoca.uCrece.value = this.crece;
    this.latido = Math.max(0, this.latido - dt * 2.6);
    let luz = 0, luz2 = 0;
    const posLuz = v.centro.clone();

    if (this.modo === 'cerrada') {
      if (this.fase === 'entra') {
        const { g, t: fin } = this.caida, t = Math.min(this.tf, fin), y = 1.5 - 0.5 * g * t * t;
        if (y <= 0 && this.alzada > 0) {
          this.sonido.caer(v.forma.escala); this.sacude = Math.max(this.sacude, 0.03); this.bambo.v += 0.7; this.vibrar(18);
          for (let i = 0; i < 16 * e.ajustes.particulas; i++) { const g = this.a.entre(0, 6.283); e.polvo.soltar(Math.cos(g) * 0.45, 0.06, Math.sin(g) * 0.45, Math.cos(g) * this.a.entre(0.5, 1.5), 0.16, Math.sin(g) * this.a.entre(0.5, 1.5), { ...this.mota('polvo', 0.17), alfa: 0.2 }); }
        }
        this.alzada = Math.max(0, y);
        if (this.tf > this.caida.t + 0.1) this.cambiar('cerrada');
      }
      // Balanceo sobre la mesa.
      const b = this.bambo; b.v += (-b.a * 420 - b.v * 13) * dt; b.a += b.v * dt;
      const p = this.progreso, agonia = this.estado.rota === 'fisura' ? ROTURA.agoniaFisura : ROTURA.agonia;
      const tiembla = this.fase === 'tension' ? 0.004 + 0.016 * suave(this.tf / APERTURA.tension) : this.fase === 'quiebra' ? 0.006 + 0.02 * suave(this.tf / agonia) : this.temblor + this.show.temblor;
      if (this.fase === 'cerrada' || this.fase === 'entra') this.rodar(dt);
      if (this.fase === 'guardada') {
        // Se levanta de la mesa y la cámara se aparta, para dejar sitio al nombre.
        this.alzada = 0.2 * suave(this.tf / 1.6); const k = Math.min(1, real * 2.4), alto = v.soporte(v.giro);
        this.cam.mira.lerp(new THREE.Vector3(this.rueda.x, alto * 0.94 + 0.45, this.rueda.z), k); this.cam.dist += (e.distanciaPara(Math.max(1.32, alto * 1.1), 0.76) - this.cam.dist) * k;
      }
      if (this.show.gira && !this.girando && !this.punteria && !this.pendiente) v.giro.premultiply(new THREE.Quaternion().setFromAxisAngle(ARRIBA, dt * this.show.gira));
      const base = v.giro.clone();
      v.giro.premultiply(new THREE.Quaternion().setFromAxisAngle(b.eje, b.a * 0.12 + tiembla * Math.sin(this.tiempo * 71)));
      if (this.fase !== 'sale' && this.fase !== 'vendida') v.posarCerrada(this.alzada + this.show.alzada + this.rueda.y, this.rueda.x, this.rueda.z);
      if (this.fase !== 'tension') v.giro.copy(base);
      const meta = this.vistos.length && !this.apagada ? (0.06 + 0.85 * p + 0.75 * p * p * p) * ex.luz : 0;
      if (this.fase === 'tension') {
        const u = this.tf / APERTURA.tension; this.fuga = 1.1 * ex.luz + 1.5 * suave(u);
        this.sacude = Math.max(this.sacude, 0.012 + 0.02 * u);
        if (this.a.fraccion() < dt * 60 * u) { const q = v.aMundo(v.forma.aro(this.a.entre(0, 6.283)), 1.02), n = q.clone().sub(v.centro).normalize(); e.polvo.nube(q, n, 0.9, 0.5, { ...this.mota('polvo', 0.1), alfa: 0.25 }); e.brillos.nube(q, n, 1.8, 0.4, { talla: 0.018, vida: 0.7, gravedad: 0, freno: 1, color: v.colores.luz.clone().multiplyScalar(3), alfa: 1 }); }
        if (this.tf >= APERTURA.tension) { v.giro.copy(base); this.estallar(); }
      } else if (this.fase === 'quiebra') {
        // La luz parpadea y se apaga antes de que se deshaga.
        const u = this.tf / agonia, vivo = this.estado.rota === 'fisura' ? 1 - suave(this.tf / 0.3) : (1 - suave(u * 1.15)) * (Math.sin(this.tiempo * 47) > -0.2 ? 1 : 0.15);
        this.fuga = (0.25 + meta) * vivo; this.latido = 0;
        if (this.estado.rota === 'fisura') { v.uRoca.uFisura.value.w = Math.max(0.001, suave((this.tf - 0.1) / 0.5)); v.uRoca.uBrasa.value = 1.25 * suave((this.tf - 0.1) / 0.25); }
        this.sacude = Math.max(this.sacude, 0.01 + 0.03 * u * u);
        if (this.a.fraccion() < dt * 40 * (0.3 + u)) { const q = v.aMundo(this.a.elegir(this.puntas), 1.03), n = q.clone().sub(v.centro).normalize(); e.polvo.nube(q, n, 0.7, 0.6, { ...this.mota('polvo', 0.11), alfa: 0.3 }); e.esquirlas.lanzar(q, n, 0.8, 0.02, this.colorRoca, 0.6); }
        // Las grietas del final se tallan durante la pausa del golpe: ahí no se nota.
        if (this.remate) { this.remate = false; v.grietas.golpe(this.final.d, 5, 2, 0.9, this.vistos.length, 1.35, { corte: this.crece }); this.crece = 0; this.creceDura = ROTURA.agonia * 0.8; }
        else { this.obra?.next(); this.obra?.next(); }
        // La cámara se aparta un poco antes, para que quepan los trozos.
        this.cam.dist += (e.distanciaPara(1.5, 0.9) - this.cam.dist) * Math.min(1, real * 1.6);
        if (this.tf >= agonia) { v.giro.copy(base); v.posarCerrada(this.show.alzada + this.rueda.y, this.rueda.x, this.rueda.z); this.derrumbar(); }
      } else if (this.fase === 'vendida' || (this.fase === 'sale' && !this.seQueda)) {
        // Vendida sin abrir: se la llevan deslizándola por la mesa.
        this.fuga *= Math.max(0, 1 - dt * 3);
        const x = this.fase === 'vendida' ? 5.2 * Math.pow(Math.min(1, this.tf / 0.62), 2.2) : 9; for (const m of v.mitades) { m.grupo.position.x = this.rueda.x + x; m.grupo.position.z = this.rueda.z - x * 0.16; }
        if (x > 0.02 && x < 4 && this.a.fraccion() < dt * 50) e.polvo.soltar(x - 0.5, 0.05, -x * 0.16 + this.a.entre(-0.3, 0.3), 0.4, 0.14, 0, { ...this.mota('polvo', 0.14), alfa: 0.2 });
        posLuz.copy(v.centro); v.uRoca.uFuga.value = this.fuga; luz = this.fuga * 4.2;
      } else this.fuga += (meta - this.fuga) * Math.min(1, dt * 5);
      if (this.modo === 'cerrada' && (this.fase !== 'sale' || this.seQueda) && this.fase !== 'vendida') { v.uRoca.uFuga.value = this.fuga * (1 + this.latido * 1.3); luz = v.uRoca.uFuga.value * 4.2; }
      if (this.fase === 'cerrada') {
        this.avisar(dt); this.encuadrarCerrada(Math.min(1, real * 3));
      }
    }

    if (this.modo === 'rota') {
      const choque = this.rotura!.actualizar(dt);
      this.ruidoT -= real;
      if (choque > 0.9 && this.ruidoT <= 0) { this.ruidoT = 0.07; this.sonido.caer(this.a.entre(0.55, 0.9), Math.min(0.55, choque * 0.16)); }
      v.encendido = Math.max(0, v.encendido - real * 1.5); v.uRoca.uBrasa.value = Math.max(0, v.uRoca.uBrasa.value - real * 1.1);
      posLuz.set(0, 0.5, 0); luz = 2.6 * v.encendido * v.encendido;
      this.cam.mira.lerp(new THREE.Vector3(0, 0.34, 0.1), Math.min(1, real * 3)); this.cam.dist += (e.distanciaPara(1.86, 0.9) - this.cam.dist) * Math.min(1, real * 5); this.cam.elev += (0.46 - this.cam.elev) * Math.min(1, real * 2.6);
      if (this.fase === 'rota' && this.tf > 0.5) this.tallarEstante(false);
      e.mesa.u.uSombra.value.set(0, 0, v.forma.escala * 1.3, 0.5); e.mesa.u.uSombra2.value.w = 0;
    } else if (this.modo === 'abierta') {
      const u = this.fase === 'cae' ? this.tf / APERTURA.caida : 1;
      if (this.fase === 'cae') {
        for (const p of this.posturas) aplicarPostura(v, p, p.protagonista ? Math.min(1, u * 1.05) : Math.min(1, u * 1.12));
        for (const p of this.posturas) p.mitad.grupo.position.y += this.show.alzada * suave(u);
        v.encendido = Math.max(v.encendido, suave((this.tf - 0.08) / 1.5) * 1.12);
        const otra = this.posturas[1]!;
        if (u * 1.12 >= 1 && !otra.protagonista && this.avisoT !== -1) { this.avisoT = -1; this.sonido.caer(v.forma.escala * 1.15, 0.7); this.sacude = Math.max(this.sacude, 0.03); for (let i = 0; i < 12 * e.ajustes.particulas; i++) { const g = this.a.entre(0, 6.283); e.polvo.soltar(otra.c1.x + Math.cos(g) * 0.5, 0.05, otra.c1.z + Math.sin(g) * 0.5, Math.cos(g), 0.12, Math.sin(g), { ...this.mota('polvo', 0.16), alfa: 0.18 }); } }
        if (u >= 1) { this.cambiar('abierta'); this.avisoT = 0; this.anunciar(); }
      } else {
        v.encendido = Math.min(1.12, v.encendido + dt * 0.8);
        this.quieto = this.girando || this.inercia.lengthSq() > 0.2 ? 0 : this.quieto + dt;
        const m = this.posturas[0]!, vaiven = this.opciones.sacudida ? suave((this.quieto - 0.6) / 1.6) : 0;
        const q = new THREE.Quaternion().setFromAxisAngle(ARRIBA, Math.sin(this.tiempo * 0.55) * 0.075 * vaiven + this.show.balanceo).multiply(new THREE.Quaternion().setFromAxisAngle(LADO, Math.sin(this.tiempo * 0.41 + 1) * 0.04 * vaiven)).multiply(this.giroLibre).multiply(m.q1);
        if (this.show.temblor) q.premultiply(new THREE.Quaternion().setFromAxisAngle(LADO, this.show.temblor * 0.6 * Math.sin(this.tiempo * 71)));
        const c = m.c1.clone(); c.y = alturaDe(v, m.mitad, q) + this.show.alzada; colocar(m.mitad, c, q);
        const s = this.posturas[1]!, cs = s.c1.clone(); cs.y += this.show.alzada * 0.7; colocar(s.mitad, cs, this.show.vuelta ? new THREE.Quaternion().setFromAxisAngle(ARRIBA, this.show.vuelta).multiply(s.q1) : s.q1);
        if (this.fase === 'vendida' || ((this.fase === 'abierta' || this.fase === 'guardada') && this.tf > 0.9)) this.tallarEstante(false);
      }
      this.encuadrarAbierta(real);
      const a = this.posturas[0]!, z = this.posturas[1]!, r = v.forma.escala, brilla = Math.min(1, v.encendido) * (this.fase === 'cae' ? 1 + 1.4 * (1 - suave(u)) : 1);
      const n = a.mitad.boca.clone().applyQuaternion(a.mitad.grupo.quaternion), centroA = a.mitad.centro.clone().applyQuaternion(a.mitad.grupo.quaternion).add(a.mitad.grupo.position);
      posLuz.copy(centroA).addScaledVector(n, r * 0.8); luz = 4.6 * brilla;
      const n2 = z.mitad.boca.clone().applyQuaternion(z.mitad.grupo.quaternion), centroB = z.mitad.centro.clone().applyQuaternion(z.mitad.grupo.quaternion).add(z.mitad.grupo.position);
      e.luzPiedra2.position.copy(centroB).addScaledVector(n2, r * 0.8); luz2 = 1.6 * brilla;
      const os = 0.85 * this.show.sombra; e.mesa.u.uSombra.value.set(centroA.x, centroA.z, r * 0.8, os); e.mesa.u.uSombra2.value.set(centroB.x, centroB.z, r * 0.8, os * suave(1.6 - centroB.y / r));
    } else { e.mesa.u.uSombra.value.set(v.centro.x, v.centro.z, v.forma.escala, 0.85 * this.show.sombra * Math.max(0, 1 - this.alzada - (this.show.alzada + this.rueda.y) * 1.1)); const g = e.gemela.aparte; e.mesa.u.uSombra2.value.set(v.centro.x + g.x, v.centro.z + g.z, v.forma.escala, e.gemela.puesta ? 0.85 : 0); }
    if (this.modo === 'abierta') { const a = this.posturas[0]!.mitad; e.sitio.copy(a.centro).applyQuaternion(a.grupo.quaternion).add(a.grupo.position); } else if (this.modo === 'cerrada') e.sitio.copy(v.centro);
    if (this.modo !== 'rota') this.show.vivir(v, this.modo === 'abierta', dt, real, this.tiempo, e.sitio, this.opciones.destellos);
    if (this.fase === 'vendida' || this.fase === 'sale') { e.ambiente.salir(2.6); this.show.despedir(real); }
    e.ambiente.actualizar(real, this.tiempo, this.opciones.destellos); e.rayos.actualizar(dt, e.camara);
    luz += this.show.luz * (this.modo === 'abierta' ? 1.4 : 2.2); this.sacude = Math.max(this.sacude, this.show.sacude);
    e.luzPiedra.color.copy(v.colores.luz); e.luzPiedra2.color.copy(v.colores.luz2);
    if (this.fase === 'vendida' && !this.enRuina) { if (this.modo === 'cerrada' && this.tf > 0.62) this.tallarEstante(false); if (this.tf >= (this.acabada ? RUINA.espera : VENTA.espera)) this.otra(); }

    if (this.fase === 'guardada') {
      if (this.modo === 'cerrada' && this.tf > 0.9) this.tallarEstante(false);
      if (this.acabada && !this.enRuina && this.tf >= RUINA.espera * 1.6) this.verRuina();
    }

    // Entrada y salida por fundido.
    let expo = 1;
    if (this.fase === 'entra') expo = suave(this.tf / 0.3);
    if (this.fase === 'sale') {
      expo = 1 - suave(this.tf / 0.38);
      if (this.tf >= 0.4) {
        e.revelado.exposicion.value = 0;
        // Tras una piedra de muestra se vuelve a la partida, tal como estaba.
        if (this.muestra) { this.continuar(); if (/^#((piedra|rara|mina|caracter)-|dia$)/.test(location.hash)) location.hash = 'jugar'; } else this.irAlEstante();
        return;
      }
    }
    e.revelado.exposicion.value = expo;
    e.luzPiedra.position.copy(posLuz); e.luzPiedra.intensity = luz; e.luzPiedra2.intensity = luz2;

    // Destello y sacudida, si no están quitados.
    this.flash = Math.max(0, this.flash - (this.pausa > 0 ? 0 : real) * (this.flash > 0.6 ? 2.4 : 3.4));
    const fl = this.opciones.destellos ? this.flash : 0;
    e.revelado.destello.value.copy(v.colores.luz).lerp(new THREE.Color(1, 0.96, 0.9), 0.5).multiplyScalar(fl > 0.6 ? fl * fl * 1.5 : fl * 1.5);
    this.sacude = Math.max(0, this.sacude - real * (0.1 + this.sacude * 5.5));
    const s = this.opciones.sacudida && this.pausa <= 0 ? this.sacude : 0, t = this.tiempo;
    e.sacudida.set(s * (Math.sin(t * 83) + Math.sin(t * 57 + 2)) * 0.5, s * (Math.sin(t * 91 + 1) + Math.sin(t * 49)) * 0.5, s * Math.sin(t * 67) * 0.16);

    e.zoom += (this.zoomMeta - e.zoom) * Math.min(1, real * 12);
    e.mira.copy(this.cam.mira); e.distancia = this.cam.dist; e.elevacion = this.cam.elev;
    if (this.hueco) {
      const { lado, centro, alto } = this.hueco, a = this.aparte, k = Math.min(1, real * 4), abierta = this.modo === 'abierta', entre = THREE.MathUtils.clamp;
      a.lado += (lado - a.lado) * k; a.baja += (entre(centro - (1 - e.margenAbajo) / 2 + (abierta ? 0.035 : 0), 0, 0.14) - a.baja) * k;
      a.lejos += ((!abierta ? 1 : lado ? entre(1.5 / (e.camara.aspect * (1 - lado)), 1, 1.35) : entre(0.55 / Math.max(alto, 0.01), 1, 1.5)) - a.lejos) * k;
      e.camara.setViewOffset(e.ancho, e.alto, (a.lado * e.ancho) / 2, -a.baja * e.alto, e.ancho, e.alto); e.distancia *= a.lejos;
    }
    e.colocarCamara();
    this.moverMartillo(real);
    e.mover(dt, this.tiempo);
  }

  private temblor = 0; private rotura: Rotura | null = null; private obra: Generator<void> | null = null; private turno = 0; private ruidoT = 0;
  /** La queja: polvo, lascas, temblor y crujidos. Dice lo cerca que está de romperse; la luz va aparte. */
  private avisar(dt: number): void {
    const v = this.vista, q = this.queja, e = this.escena, x = v.expresion;
    // Con mejor oído, cada señal llega con más fuerza.
    const oye = 1 + efecto('oido', this.mejoras.oido) / 200, ex = { polvo: x.polvo * oye, temblor: x.temblor * oye, sonido: x.sonido * oye };
    this.temblor = Math.max(q > 0.84 ? 0.006 * ex.temblor : 0, this.temblor - dt * 0.05);
    if (!this.puntas.length || q <= 0.03) return;
    // Hilos de polvo claro que caen de las grietas, cada vez más seguidos.
    const claro = (talla: number, alfa: number): Mota => ({ ...this.mota('polvo', talla), color: this.colorRoca.clone().lerp(new THREE.Color(0.62, 0.5, 0.37), 0.68), alfa });
    this.polvoResto += dt * (1.2 * q + 46 * q * q * q) * ex.polvo * Math.max(0.75, e.ajustes.particulas);
    while (this.polvoResto > 1) {
      this.polvoResto--;
      const c = this.a.elegir(this.puntas), o = v.aMundo(c, 1.05), n = v.normalMundo(c);
      e.polvo.nube(o, n, 0.2, 0.5, { ...claro(0.05 + 0.06 * q, 0.5), gravedad: 1.5, vida: 1.1, crece: 0.07 });
      if (q > 0.35 && this.a.suerte(320)) e.esquirlas.lanzar(o, n, 0.4, 0.014 + 0.01 * q, this.colorRoca, 0.5);
    }
    // Crujido seco. Cada uno se ve también: la piedra da un respingo, escupe polvo y suelta lascas.
    this.avisoT -= dt * (0.22 + q * q * 2.1);
    if (this.avisoT > 0) return;
    this.avisoT = this.a.entre(0.7, 1.5);
    if (q < 0.1) return;
    this.sonido.quejido(q * ex.sonido);
    this.temblor = Math.max(this.temblor, (0.004 + 0.026 * q) * ex.temblor); this.bambo.v += (this.a.suerte(500) ? 1 : -1) * 3.4 * q * ex.temblor;
    const c = this.a.elegir(this.puntas), o = v.aMundo(c, 1.05), n = v.normalMundo(c);
    for (let i = 0; i < 3 + 13 * q; i++) e.polvo.nube(o, n, 0.75 + 0.5 * q, 0.6, { ...claro(0.08 + 0.09 * q, 0.42), vida: 1.3 });
    for (let i = 0; i < 1 + 8 * q * q; i++) e.esquirlas.lanzar(o, n, 0.9 + q * 0.9, 0.018 + 0.016 * q, this.colorRoca, 0.6);
  }

  private encuadrarAbierta(real: number): void {
    const e = this.escena, r = this.vista.forma.escala, a = this.posturas[0]!, vertical = e.camara.aspect < 0.95, k = Math.min(1, real * (this.fase === 'cae' ? 3.2 * suave((this.tf / APERTURA.caida - 0.15) * 1.3) : 3));
    const meta = a.c1.clone(), corta = Math.min(1, Math.max(0, (e.camara.aspect - 0.46) / 0.29));
    // Cuanto menos alargada es la pantalla, más abajo y más pequeña: arriba va el nombre.
    if (vertical) meta.add(new THREE.Vector3(0.02, (-0.04 + 0.4 * corta) * r, 0.3)); else meta.add(new THREE.Vector3(0.46 * r * a.lado, 0.13 * r, 0));
    this.cam.mira.lerp(meta, k);
    this.cam.dist += (e.distanciaPara(r * 1.02, vertical ? 0.84 - 0.24 * corta : 0.7) - this.cam.dist) * k;
    this.cam.elev += ((vertical ? 0.42 : 0.3) - this.cam.elev) * k;
  }

  private moverMartillo(real: number): void {
    const m = this.escena.martillo, v = this.vista, p = this.punteria, cam = this.escena.camara;
    const poner = (d: Vec3, k: number): void => m.apuntar(v.aMundo(d, 1.035), v.normalMundo(d), cam, m.visible < 0.05 ? 1 : k);
    const reposo = 0.34, alzado = (n: number): number => 0.42 + n * 0.15;
    let ver = 0, meta = m.angulo, vel = 14;
    if (this.pendiente) { poner(this.pendiente.d, 0.6); const u = this.pendiente.t / GOLPE.bajada; m.angulo = m.angulo * (1 - u) * 0.9; m.visible = Math.max(m.visible, 0.9); meta = 0; ver = 1; vel = 0; }
    else if (this.martilloT < 0.34 && this.vistos.length) { const u = Math.max(0, this.martilloT - GOLPE.bajada) / 0.27; m.angulo = this.pausa > 0 ? 0 : 0.5 * suave(u); ver = u < 0.5 ? 1 : 0; vel = 0; if (this.martilloT <= GOLPE.bajada + 0.02) m.angulo = 0; }
    else if (p?.d && this.puedeGolpear()) { poner(p.d, Math.min(1, real * 24)); meta = alzado(p.nivel) + 0.012 * Math.sin(this.tiempo * 46) * (p.nivel === 5 ? 1 : 0); ver = 1; }
    else if (this.flota && this.tiempo - this.flota.t < 4 && this.puedeGolpear() && !this.girando) { const d = this.impacto(this.flota.x, this.flota.y); if (d) { poner(d, Math.min(1, real * 18)); meta = reposo; ver = 1; } }
    if (vel) m.angulo += (meta - m.angulo) * Math.min(1, real * vel);
    m.visible += (ver - m.visible) * Math.min(1, real * (ver ? 22 : 13));
  }

  pintar(): void {
    if (this.lugar === 'estante') { this.escena.pintarEstante(this.estante, this.tiempo); return; }
    if (this.lugar === 'museo') { this.vitrina.pintar(this.tiempo); return; }
    this.escena.pintar(this.vista, this.tiempo);
    const p = this.punteria;
    if (p) {
      const carga = p.nivel / CARGA.umbrales.length;
      if (p.lupa) this.ui.lupa({ x: p.x, y: p.y, nivel: p.nivel, carga, dentro: p.d !== null, lienzo: this.escena.renderer.domElement });
      else this.ui.mira({ x: p.x, y: p.y, nivel: p.nivel, dentro: p.d !== null });
    }
  }
}
