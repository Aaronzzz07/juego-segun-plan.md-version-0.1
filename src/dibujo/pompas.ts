// Burbujas de jabón que nacen entre los cristales, suben y estallan.
import * as THREE from 'three';
import { soltar } from './programas.ts';
import { Azar } from '../reglas/azar.ts';

interface Pompa { o: THREE.Vector3; fase: number; ritmo: number; talla: number; vaiven: number }
const N = 26;

export class Pompas {
  readonly grupo = new THREE.Group();
  private malla: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private lista: Pompa[];
  private m = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private e = new THREE.Vector3(); private arriba = new THREE.Vector3(); private boca: THREE.Vector3;
  private radio: number;
  /** `radio` es el del hueco y `boca`, hacia dónde se abre. */
  constructor(semilla: number, colores: readonly THREE.Color[], radio: number, boca: THREE.Vector3) {
    const a = new Azar(semilla, 'pompas'); this.radio = radio; this.boca = boca;
    this.lista = Array.from({ length: N }, (_, i) => {
      const d = new THREE.Vector3(...a.direccion()); if (d.dot(boca) > 0) d.addScaledVector(boca, -2 * d.dot(boca));
      return { o: d.multiplyScalar(radio * a.entre(0.35, 0.82)), fase: a.fraccion(), ritmo: a.entre(0.09, 0.2), talla: radio * (i < 4 ? a.entre(0.16, 0.24) : a.entre(0.04, 0.12)), vaiven: a.entre(0, 6.28) };
    });
    this.malla = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uC0: { value: colores[0] }, uC1: { value: colores[1] }, uTiempo: { value: 0 }, uEncendido: { value: 0 } },
      vertexShader: /* glsl */ `varying vec3 vN,vV; varying float vI; void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); vN=normalize(mat3(m)*normal); vV=normalize(cameraPosition-w.xyz); vI=float(gl_InstanceID); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `varying vec3 vN,vV; varying float vI; uniform vec3 uC0,uC1; uniform float uTiempo,uEncendido;
        vec3 espectro(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
        void main(){ vec3 n=normalize(vN); float mu=clamp(dot(n,normalize(vV)),0.,1.), f=pow(1.-mu,2.4);
          // El color cambia con el grosor de la película, que escurre hacia abajo.
          vec3 iris=espectro(fract(f*1.35+n.y*.4+.12*sin(n.x*5.+uTiempo+vI)+vI*.17)); vec3 c=mix(mix(uC1,uC0,.5+.5*n.y),iris,.55)*f*1.5;
          float br=pow(max(0.,dot(reflect(-normalize(vV),n),normalize(vec3(-.5,.75,.6)))),90.)*7.+pow(max(0.,dot(reflect(-normalize(vV),n),normalize(vec3(.5,-.6,.6)))),40.)*.8;
          gl_FragColor=vec4((c+br)*uEncendido,(.05+.3*f)*uEncendido); }`,
    }), N);
    this.malla.frustumCulled = false; this.malla.renderOrder = 6; this.grupo.add(this.malla);
  }
  actualizar(tiempo: number, encendido: number): void {
    // «Arriba» de verdad, visto desde la mitad, que está inclinada.
    this.grupo.updateWorldMatrix(true, false);
    this.arriba.set(0, 1, 0).applyQuaternion(this.grupo.getWorldQuaternion(this.q).invert()).addScaledVector(this.boca, 0.55).normalize();
    this.lista.forEach((b, i) => {
      const u = (b.fase + tiempo * b.ritmo) % 1, nace = Math.min(1, u * 5), muere = u > 0.94 ? 1 + (u - 0.94) * 6 : 1;
      this.p.copy(b.o).addScaledVector(this.arriba, u * u * this.radio * 1.9 + u * 0.25 * this.radio);
      this.p.x += Math.sin(tiempo * 1.1 + b.vaiven) * 0.05 * u; this.p.z += Math.cos(tiempo * 0.9 + b.vaiven) * 0.05 * u;
      const s = u > 0.985 ? 0 : b.talla * nace * (0.55 + 0.45 * u) * muere;
      this.malla.setMatrixAt(i, this.m.compose(this.p, this.q.identity(), this.e.set(s * (1 + 0.04 * Math.sin(tiempo * 4 + i)), s, s)));
    });
    this.malla.instanceMatrix.needsUpdate = true;
    const u = this.malla.material.uniforms; u.uTiempo!.value = tiempo; u.uEncendido!.value = encendido;
  }
  liberar(): void { this.malla.geometry.dispose(); soltar(this.malla.material); this.malla.dispose(); }
}
