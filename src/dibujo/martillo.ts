// Martillo de geólogo. Cae sobre el punto exacto del golpe.
import * as THREE from 'three';

export class Martillo {
  readonly grupo = new THREE.Group();
  private cuerpo = new THREE.Group();
  private mats: THREE.MeshStandardMaterial[] = [];
  /** 0 = apoyado en la piedra; en radianes hacia atrás. */
  angulo = 0.6;
  visible = 0;
  private q = new THREE.Quaternion();

  constructor() {
    const acero = this.mat({ color: 0x8b929b, metalness: 1, roughness: 0.3 }), pulido = this.mat({ color: 0xd5dae0, metalness: 1, roughness: 0.16 });
    const madera = this.mat({ color: 0x8a5630, metalness: 0, roughness: 0.46 }), cuero = this.mat({ color: 0x2b1a14, metalness: 0, roughness: 0.78 });
    // La cabeza mira hacia -Y (hacia la piedra); el mango sale hacia +X.
    const cabeza = (r: number, h: number, y: number, m: THREE.Material, lados = 8, r2 = r): void => {
      const g = new THREE.CylinderGeometry(r2, r, h, lados); g.rotateY(Math.PI / lados);
      const o = new THREE.Mesh(g, m); o.position.y = y; this.cuerpo.add(o);
    };
    cabeza(0.108, 0.02, 0.01, pulido, 24, 0.12); cabeza(0.12, 0.11, 0.075, acero, 24); cabeza(0.12, 0.05, 0.155, acero, 24, 0.082); cabeza(0.082, 0.1, 0.23, acero, 8);
    const ojo = new THREE.Mesh(caja(0.21, 0.2, 0.185, 0.03), acero); ojo.position.y = 0.37; this.cuerpo.add(ojo);
    const pico = new THREE.Shape(); pico.moveTo(-0.095, 0); pico.lineTo(0.095, 0); pico.quadraticCurveTo(0.075, 0.24, -0.02, 0.46); pico.lineTo(-0.045, 0.45); pico.quadraticCurveTo(-0.075, 0.2, -0.095, 0);
    const gp = new THREE.ExtrudeGeometry(pico, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 }); gp.translate(0, 0, -0.05);
    const op = new THREE.Mesh(gp, acero); op.position.y = 0.46; this.cuerpo.add(op);
    const perfil = [[0.052, -0.12], [0.056, 0.1], [0.05, 0.5], [0.056, 0.95], [0.068, 1.35], [0.07, 1.6], [0.062, 1.72], [0.03, 1.76], [0, 1.765]].map(([r, y]) => new THREE.Vector2(r, y));
    const mango = new THREE.Mesh(new THREE.LatheGeometry(perfil, 20), madera);
    mango.scale.set(1, 1, 0.8); mango.rotation.z = -Math.PI / 2; mango.position.y = 0.37; this.cuerpo.add(mango);
    for (const x of [1.02, 1.66]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.064, 0.05, 20), cuero); c.scale.z = 0.84; c.rotation.z = -Math.PI / 2; c.position.set(x, 0.37, 0); this.cuerpo.add(c); }
    this.cuerpo.traverse((o) => { o.castShadow = false; });
    this.grupo.add(this.cuerpo);
    this.grupo.visible = false; this.grupo.scale.setScalar(0.82);
  }
  private mat(p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial { const m = new THREE.MeshStandardMaterial({ ...p, envMapIntensity: 0.85, transparent: true }); this.mats.push(m); return m; }

  /** Coloca la cabeza en `punto`, golpeando en contra de `normal`, con el mango hacia el jugador. */
  apuntar(punto: THREE.Vector3, normal: THREE.Vector3, camara: THREE.Camera, suavidad = 1): void {
    const haciaCam = camara.getWorldPosition(new THREE.Vector3()).sub(punto).normalize();
    const y = normal.clone().multiplyScalar(0.62).add(haciaCam.multiplyScalar(0.38)).add(new THREE.Vector3(-0.25, 0.35, 0)).normalize();
    const x = new THREE.Vector3(1, -0.35, 0.42).applyQuaternion(camara.quaternion); x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    this.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    if (suavidad >= 1) { this.grupo.position.copy(punto); this.grupo.quaternion.copy(this.q); } else { this.grupo.position.lerp(punto, suavidad); this.grupo.quaternion.slerp(this.q, suavidad); }
  }
  actualizar(): void {
    this.grupo.visible = this.visible > 0.01;
    // Gira alrededor del extremo del mango, como en la mano.
    const L = 1.7, a = this.angulo;
    this.cuerpo.rotation.z = -a;
    this.cuerpo.position.set(L - L * Math.cos(a), L * Math.sin(a), 0);
    for (const m of this.mats) { m.opacity = this.visible; m.depthWrite = this.visible > 0.6; }
  }
}

function caja(x: number, y: number, z: number, b: number): THREE.BufferGeometry {
  const s = new THREE.Shape(), w = x / 2 - b, h = y / 2 - b;
  s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: z - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 });
  g.translate(0, 0, -(z - 2 * b) / 2);
  return g;
}
