// El estante de la tienda: 12 piedras tapadas de barro sobre tablas de madera.
import * as THREE from 'three';
import { type Piedra, crearPiedra } from '../reglas/piedra.ts';
import type { Escena } from './escena.ts';
import { Forma } from './forma.ts';
import { Grietas } from './grietas.ts';
import { type TexturasRoca, type UniformsRoca, hornearRoca, materialRoca, texturasRoca, vestirRoca } from './roca.ts';
import type { Paso } from './programas.ts';
import { posturaInicial } from './vista.ts';

/** Sitio de la pantalla que ocupa el estante, en píxeles, y cómo se reparte. */
export interface Hueco { x: number; y: number; ancho: number; alto: number; columnas: number; filas: number }

/** Medidas de un hueco. El canto de la tabla mide lo mismo que su etiqueta, en píxeles. */
const ANCHO = 3.1, CANTO = 25, FONDO = 2.9;

interface Pieza { grupo: THREE.Group; giro: THREE.Quaternion; material: THREE.MeshStandardMaterial; u: UniformsRoca; sombra: THREE.Mesh; radio: number; apoyo: number; x: number; y: number; sube: number; vuelta: number; claro: number; entra: number }

export class Estante {
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera();
  /** Qué estante está hecho: semilla de la partida y tanda. */
  clave = '';
  private e: Escena;
  private piezas: Pieza[] = [];
  private tablas = new THREE.Group(); private pared: THREE.Mesh;
  private uCelda = { value: new THREE.Vector4(0, 1, 0, 1) };
  private foco = new THREE.PointLight(0xffdcae, 0, 0, 2); private relleno = new THREE.PointLight(0xffc890, 0, 0, 2);
  private sol = new THREE.DirectionalLight(0xffe0bd, 4.2); private frente = new THREE.DirectionalLight(0xa9bfe6, 1);
  private barro: { tex: TexturasRoca; dano: Grietas } | null = null;
  private manchas: THREE.ShaderMaterial;
  private sitio: Hueco = { x: 0, y: 0, ancho: 1, alto: 1, columnas: 3, filas: 4 };
  private tabla = 0.3; private mundo = 10;
  private elegida = -1; private libres = new Set<number>(); private alcanza = new Set<number>();

  constructor(e: Escena) {
    this.e = e;
    this.escena.environment = e.escena.environment; this.escena.environmentIntensity = 0.7;
    this.camara.matrixAutoUpdate = false;
    const { map } = e.mesa.malla.material;
    const mat = (trasera: boolean): THREE.MeshStandardMaterial => {
      const m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0, envMapIntensity: trasera ? 0.12 : 0.3 });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uCelda = this.uCelda;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSitio, vCara;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSitio=(modelMatrix*vec4(position,1.)).xyz; vCara=normal;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vSitio, vCara; uniform vec4 uCelda;')
          .replace('#include <map_fragment>', /* glsl */ `
            // Las tablas corren a lo ancho; la pared, de arriba abajo.
            vec2 dd=${trasera ? 'vec2(vSitio.y*.05+.31,vSitio.x*.062+.12)' : 'abs(vCara.y)>.5?vec2(vSitio.x*.06+.2,vSitio.z*.06+.4+vSitio.y*.013):vec2(vSitio.x*.06+.2,vSitio.y*.09+.13)'};
            // La madera se repite en espejo.
            dd=1.-abs(mod(dd,2.)-1.); vec4 mt=texture2D(map,dd); vec3 tono=mt.rgb*mt.rgb;
            // Penumbra bajo cada tabla y al fondo.
            float fy=clamp((vSitio.y-uCelda.x)/uCelda.y,-1.,99.), alto=fract(fy);
            float lejos=smoothstep(1.6,.1,max(uCelda.z-vSitio.y,vSitio.y-uCelda.w)/uCelda.y);
            ${trasera ? 'float ao=(.2+.8*smoothstep(.98,.5,alto))*(.4+.6*smoothstep(0.,.2,alto)); tono*=1.05*ao;' : 'float ao=abs(vCara.y)>.5?mix(.3,1.25,smoothstep(-2.9,-.5,vSitio.z)):1.; tono=vCara.z>.5?tono*2.3+vec3(.012,.007,.004):tono*1.7*ao;'}
            diffuseColor.rgb*=tono*mix(.12,1.,lejos);`)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mt.a;');
      };
      // Sin esto la librería las toma por iguales y usa el mismo programa para las dos.
      m.customProgramCacheKey = () => `madera-${trasera}`;
      return m;
    };
    const tabla = mat(false);
    this.pared = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(true)); this.pared.position.z = -FONDO; this.pared.receiveShadow = true;
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, FONDO), tabla); m.position.z = -FONDO / 2; m.castShadow = m.receiveShadow = true; this.tablas.add(m); }
    this.manchas = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; gl_FragColor=vec4(0.,0.,0.,.86*exp(-d*d*3.4)*smoothstep(1.,.7,d)); }' });
    // Escondida y siempre en la escena: así la sombra de las piedras se prepara con el resto aunque el estante aún esté vacío.
    const muestra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.manchas); muestra.visible = false; this.escena.add(muestra);
    this.sol.shadow.bias = -0.002; this.sol.shadow.normalBias = 0.04; this.sol.shadow.radius = 6;
    // Las mismas luces que la mesa, en número: así la tarjeta gráfica reutiliza los mismos programas.
    this.escena.add(this.pared, this.tablas, this.foco, this.relleno, this.sol, this.sol.target, this.frente, this.frente.target, new THREE.HemisphereLight(0xb4bdd2, 0x4a3324, 0.9));
  }

  /** Talla las 12 piedras paso a paso. `clave` dice de qué partida y tanda son. */
  *construir(clave: string, piedras: readonly Piedra[]): Generator<Paso> {
    this.vaciar(); this.clave = '';
    if (!this.barro) {
      // Un solo barro para todas: por fuera, antes de golpear, no se distingue nada más que la forma.
      const p = crearPiedra(1, { mina: 'cantera', recubrimiento: 'normal', interior: 'normal', anomalia: 'normal', roca: 'arenisca', forma: 'redonda' }), f = new Forma(p), tex = texturasRoca(320);
      yield* hornearRoca(this.e.horno, p, f, tex, false);
      this.barro = { tex, dano: new Grietas(f, 1, 4) };
    }
    const { tex, dano } = this.barro;
    for (const p of piedras) {
      const forma = new Forma(p), { material, u } = materialRoca(), grupo = new THREE.Group(), giro = posturaInicial(p);
      material.envMapIntensity = 0.5;
      u.tRelieve.value = tex.relieve.texture; u.tColor.value = tex.color.texture; u.tExtra.value = tex.extra.texture; u.tDano.value = dano.textura;
      vestirRoca(u, p);
      const abajo = new THREE.Vector3(0, -1, 0).applyQuaternion(giro.clone().invert());
      let apoyo = 0;
      for (const signo of [1, -1]) {
        const g = forma.cascara(signo, 60), m = new THREE.Mesh(g, material), pos = g.getAttribute('position');
        for (let i = 0; i < pos.count; i += 2) apoyo = Math.max(apoyo, pos.getX(i) * abajo.x + pos.getY(i) * abajo.y + pos.getZ(i) * abajo.z);
        m.castShadow = m.receiveShadow = true; grupo.add(m); yield;
      }
      const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.manchas);
      sombra.rotation.x = -Math.PI / 2; sombra.scale.set(forma.escala * 3.1, forma.escala * 2.5, 1); sombra.renderOrder = 1;
      grupo.quaternion.copy(giro);
      this.escena.add(grupo, sombra);
      this.piezas.push({ grupo, giro, material, u, sombra, radio: forma.escala, apoyo, x: 0, y: 0, sube: 0, vuelta: 0, claro: 1, entra: 0 });
    }
    this.colocar(); this.clave = clave;
  }

  /** Qué huecos siguen llenos y cuáles se pueden pagar. */
  marcar(libres: readonly number[], alcanza: readonly number[], elegida: number): void {
    this.libres = new Set(libres); this.alcanza = new Set(alcanza); this.elegida = elegida;
  }
  /** Las piedras caen una a una en su sitio. */
  estrenar(): void { this.piezas.forEach((p, i) => { p.entra = 0.55 + i * 0.045; }); }

  /** Encaja el estante en su sitio de la pantalla: el plano del frente coincide con los botones. */
  encuadrar(h: Hueco): void {
    const s = h.ancho / (h.columnas * ANCHO);
    this.sitio = h; this.mundo = this.e.ancho / s; this.tabla = Math.min(0.24 * (h.alto / h.filas), CANTO) / s; this.colocar();
    const alto = this.e.alto / s, ancho = this.e.ancho / s;
    const izq = -(h.columnas * ANCHO) / 2 - h.x / s, arriba = h.alto / s / 2 + h.y / s;
    const H = h.alto / s, W = h.ancho / s, D = 1.75 * Math.max(H, W * 0.75) + 3, cy = H * 0.16, n = 1, f = D + FONDO + 4;
    const c = this.camara;
    c.matrixWorld.makeTranslation(0, cy, D); c.matrix.copy(c.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.position.set(0, cy, D); c.near = n; c.far = f;
    c.projectionMatrix.makePerspective((izq * n) / D, ((izq + ancho) * n) / D, ((arriba - cy) * n) / D, ((arriba - alto - cy) * n) / D, n, f);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }
  private get altoCelda(): number { const h = this.sitio; return (h.alto / h.filas) * ((h.columnas * ANCHO) / h.ancho); }
  private colocar(): void {
    const { columnas, filas } = this.sitio, H = this.altoCelda, W = columnas * ANCHO, D = 1.75 * Math.max(filas * H, W * 0.75) + 3, base = -(filas * H) / 2, T = this.tabla;
    this.piezas.forEach((p, i) => {
      const c = i % columnas, f = Math.floor(i / columnas);
      // Están detrás del plano de los botones: se separan un poco para que cada una quede centrada en el suyo.
      p.x = (c + 0.5 - columnas / 2) * ANCHO * (1 + FONDO / 2 / D); p.y = base + (filas - 1 - f) * H + T;
    });
    // Tablas de lado a lado de la pantalla, una más por encima y otra por debajo.
    this.tablas.children.forEach((t, i) => { t.visible = i <= filas; t.position.y = base + (filas - i) * H + T / 2; t.scale.set(W * 6, T, 1); });
    this.pared.scale.set(W * 6, filas * H * 6, 1);
    this.uCelda.value.set(base + T, H, base, base + filas * H);
    const sol = this.sol, k = filas * H * 0.72, w = Math.max(W, this.mundo) * 0.95;
    sol.position.set(-W * 0.3, filas * H * 0.42 + 2, D * 0.8); sol.target.position.set(0, 0, -1);
    Object.assign(sol.shadow.camera, { left: -w, right: w, top: k, bottom: -k, near: 1, far: D * 2 }); sol.shadow.camera.updateProjectionMatrix();
    this.frente.position.set(W, filas * H, D);
  }

  /** Sombras según la calidad. Cambian los efectos que hacen falta: hay que llamarla antes de prepararlos. */
  sombrear(): void {
    const { sombras } = this.e.ajustes, sol = this.sol;
    sol.castShadow = sombras > 0;
    if (sombras && sol.shadow.mapSize.x !== sombras) { sol.shadow.mapSize.set(sombras, sombras); sol.shadow.map?.dispose(); sol.shadow.map = null; }
  }
  actualizar(dt: number, tiempo: number): void {
    this.sombrear();
    const k = Math.min(1, dt * 9), q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0);
    let hay = false;
    this.piezas.forEach((p, i) => {
      const libre = this.libres.has(i), esta = libre && i === this.elegida;
      p.grupo.visible = p.sombra.visible = libre;
      if (!libre) return;
      p.entra = Math.max(0, p.entra - dt);
      const cae = Math.min(1, p.entra / 0.3);
      p.sube += ((esta ? 1 : 0) - p.sube) * k;
      // La elegida da vueltas despacio; al dejarla vuelve a su postura por el camino corto.
      if (esta) p.vuelta += dt * 0.75; else { p.vuelta = ((p.vuelta + Math.PI) % (Math.PI * 2)) - Math.PI; p.vuelta -= p.vuelta * Math.min(1, dt * 4); }
      p.claro += ((this.alcanza.has(i) ? 1 : 0.3) - p.claro) * k;
      p.material.color.setScalar(p.claro); p.u.uTiempo.value = tiempo; p.u.uFocoVista.value.set(-0.4, 0.6, 0.7);
      const y = p.y + p.apoyo + p.sube * (0.2 + 0.035 * Math.sin(tiempo * 1.9)) + cae * cae * 1.3;
      p.grupo.position.set(p.x, y, -FONDO / 2 + p.sube * 0.2); p.grupo.quaternion.copy(q.setFromAxisAngle(eje, p.vuelta)).multiply(p.giro);
      p.grupo.scale.setScalar(1 + p.sube * 0.06);
      p.sombra.position.set(p.x, p.y + 0.012, -FONDO / 2); p.sombra.scale.set(p.radio * (3.1 + p.sube * 0.5), p.radio * (2.5 + p.sube * 0.4), 1);
      if (esta) {
        hay = true;
        const meta = new THREE.Vector3(p.x - 0.9, p.y + p.apoyo + 1.9, 1.5);
        if (this.foco.intensity < 0.5) this.foco.position.copy(meta); else this.foco.position.lerp(meta, Math.min(1, dt * 11));
        this.relleno.position.set(this.foco.position.x + 2, this.foco.position.y - 1.4, 1.2);
      }
    });
    this.foco.intensity += ((hay ? 21 : 0) - this.foco.intensity) * k; this.relleno.intensity = this.foco.intensity * 0.16;
  }

  private vaciar(): void {
    for (const p of this.piezas) { for (const m of p.grupo.children) (m as THREE.Mesh).geometry.dispose(); p.material.dispose(); (p.sombra.geometry as THREE.BufferGeometry).dispose(); this.escena.remove(p.grupo, p.sombra); }
    this.piezas = [];
  }
}
