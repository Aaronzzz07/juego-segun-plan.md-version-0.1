// La piedra repetida: la misma, con las mismas formas y materiales, en otro sitio de la mesa.
// Todo lo que le pasa a una le pasa a la otra, porque se dibujan con lo mismo.
import * as THREE from 'three';
import type { VistaPiedra } from './vista.ts';

type Pintable = THREE.Mesh | THREE.Points;
const t = new THREE.Matrix4(), c = new THREE.Vector3(), antesCentro = new THREE.Vector3(), antesCam = new THREE.Vector3();

export class Gemela {
  readonly grupo = new THREE.Group();
  /** Lo que se aparta de la primera. */
  readonly aparte = new THREE.Vector3();
  private de: VistaPiedra | null = null; private pares: { o: Pintable; g: Pintable }[] = [];

  montar(v: VistaPiedra): void {
    if (this.de === v) return; this.soltar(); this.de = v;
    v.raiz.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
      let g: Pintable;
      if (o instanceof THREE.InstancedMesh) { const i = new THREE.InstancedMesh(o.geometry, o.material, 0); i.instanceMatrix = o.instanceMatrix; i.instanceColor = o.instanceColor; i.count = o.count; g = i; } else g = o instanceof THREE.Points ? new THREE.Points(o.geometry, o.material) : new THREE.Mesh(o.geometry, o.material);
      g.matrixAutoUpdate = g.matrixWorldAutoUpdate = false; g.frustumCulled = false; g.renderOrder = o.renderOrder; g.castShadow = o.castShadow; g.receiveShadow = o.receiveShadow;
      const u = (o.material as THREE.ShaderMaterial).uniforms as Record<string, THREE.IUniform> | undefined, centro = u?.uCentro?.value instanceof THREE.Vector3 ? u.uCentro : null, cam = u?.uCam;
      // Lo que cada material sabe del sitio en el que está se corrige solo mientras se pinta la segunda.
      if (centro || cam) {
        const m = o.material as THREE.ShaderMaterial;
        g.onBeforeRender = (_r, _e, camara) => { if (centro) { antesCentro.copy(centro.value); centro.value.add(this.aparte); } if (cam) { antesCam.copy(cam.value); cam.value.copy(c.setFromMatrixPosition(camara.matrixWorld).applyMatrix4(t.copy(g.matrixWorld).invert())); } m.uniformsNeedUpdate = true; };
        g.onAfterRender = () => { if (centro) centro.value.copy(antesCentro); if (cam) cam.value.copy(antesCam); m.uniformsNeedUpdate = true; };
      }
      this.pares.push({ o, g }); this.grupo.add(g);
    });
  }
  /** Justo antes de pintar, para que vayan a la vez. */
  situar(): void {
    if (!this.de) return; this.de.raiz.updateMatrixWorld(true);
    for (const { o, g } of this.pares) {
      let ve = o.visible; for (let p = o.parent; ve && p && p !== this.de.raiz; p = p.parent) ve = p.visible;
      g.visible = ve && this.aparte.lengthSq() > 1e-5; g.matrixWorld.makeTranslation(this.aparte).multiply(o.matrixWorld);
    }
  }
  get puesta(): boolean { return !!this.de; }
  /** Las formas y los materiales son de la primera: aquí no se tira nada. */
  soltar(): void { this.de = null; this.pares = []; this.grupo.clear(); this.aparte.set(0, 0, 0); }
}
