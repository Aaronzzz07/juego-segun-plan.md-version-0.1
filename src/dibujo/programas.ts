// Los programas de la tarjeta gráfica: se preparan sin parar el juego y no se tiran nunca.
// En Windows preparar uno puede costar de décimas a segundos; en un móvil, casi nada.
import * as THREE from 'three';

/** Un paso de un trabajo hecho a ratos. 'espera' = no hay nada que adelantar hasta el fotograma siguiente. */
export type Paso = 'espera' | void;
/** Como mucho se espera esto (ms); después se dibuja aunque haya que parar. */
const PACIENCIA = 8000;

export function* aguardar(lista: () => boolean): Generator<Paso> {
  const tope = performance.now() + PACIENCIA;
  while (!lista() && performance.now() < tope) yield 'espera';
}
export async function esperar(lista: () => boolean): Promise<void> {
  for (const _ of aguardar(lista)) await new Promise((r) => setTimeout(r, 8));
}

export class Programas {
  private r: THREE.WebGLRenderer;
  private vistos = new WeakSet<object>(); private cuantos = 0;
  private guardados = new Set<string>();
  constructor(r: THREE.WebGLRenderer) { this.r = r; }

  /** ¿Puede este navegador prepararlos en segundo plano? */
  get enParalelo(): boolean { return this.r.extensions.has('KHR_parallel_shader_compile'); }
  lista(m: THREE.Material): boolean {
    const p = (this.r.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram;
    return !p || p.isReady();
  }
  /** La librería tira un programa cuando se va el último material que lo usa. Aquí se cuenta uno más, y se queda. */
  retener(): void {
    const l = this.r.info.programs; if (!l || l.length === this.cuantos) return;
    this.cuantos = l.length;
    for (const p of l) if (!this.vistos.has(p)) { this.vistos.add(p); p.usedTimes++; }
  }
  /** Apunta los materiales recién compilados y dice cuándo están. */
  anotar(mats: Iterable<THREE.Material>): () => boolean {
    const faltan = new Set(mats); for (const m of faltan) m.userData.programas = this;
    this.retener();
    return () => { for (const m of faltan) if (this.lista(m)) faltan.delete(m); return !faltan.size; };
  }
  /** Los materiales propios se reconocen por su código: mientras quede uno de cada, el programa sirve para el siguiente. */
  guardar(m: THREE.ShaderMaterial): boolean {
    const clave = `${JSON.stringify(m.defines)}\n${m.vertexShader}\n${m.fragmentShader}`;
    if (this.guardados.has(clave)) return false;
    this.guardados.add(clave);
    for (const k in m.uniforms) if ((m.uniforms[k]!.value as THREE.Texture | null)?.isTexture) m.uniforms[k]!.value = null;
    return true;
  }
}

/** Para tirar el material de una piedra sin perder su programa. */
export function soltar(m: THREE.Material): void {
  const p = m.userData.programas as Programas | undefined;
  if (p && m instanceof THREE.ShaderMaterial && p.guardar(m)) return;
  m.dispose();
}
