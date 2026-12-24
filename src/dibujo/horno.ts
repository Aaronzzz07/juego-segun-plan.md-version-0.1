// «Hornea» texturas por código en la tarjeta gráfica: se calculan una vez por piedra.
import * as THREE from 'three';

const GEO = new THREE.BufferGeometry();
GEO.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
GEO.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

export const VERTICE_PANTALLA = /* glsl */ `varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

/** Dirección que corresponde a cada punto de una cara del cubo. */
export const GLSL_CARA = /* glsl */ `
uniform int uCara; varying vec2 vUv;
vec3 direccionDeCara(vec2 uv){ vec2 q=uv*2.-1.; float s=q.x, t=q.y;
  vec3 d = uCara==0?vec3(1.,-t,-s): uCara==1?vec3(-1.,-t,s): uCara==2?vec3(s,1.,t): uCara==3?vec3(s,-1.,-t): uCara==4?vec3(s,-t,1.): vec3(-s,-t,-1.);
  return normalize(d); }
`;

export class Horno {
  private escena = new THREE.Scene();
  private camara = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private malla = new THREE.Mesh(GEO);
  readonly renderer: THREE.WebGLRenderer;
  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    this.malla.frustumCulled = false;
    this.escena.add(this.malla);
  }
  pintar(material: THREE.Material, destino: THREE.WebGLRenderTarget | null, cara = 0): void {
    const antes = this.renderer.getRenderTarget(), sombra = this.renderer.shadowMap.autoUpdate;
    this.renderer.shadowMap.autoUpdate = false;
    this.malla.material = material;
    this.renderer.setRenderTarget(destino, cara);
    this.renderer.render(this.escena, this.camara);
    this.renderer.setRenderTarget(antes);
    this.renderer.shadowMap.autoUpdate = sombra;
  }
  cara(material: THREE.ShaderMaterial, destino: THREE.WebGLCubeRenderTarget, cara: number): void {
    material.uniforms.uCara!.value = cara;
    destino.texture.generateMipmaps = cara === 5;
    this.pintar(material, destino as unknown as THREE.WebGLRenderTarget, cara);
  }
  cubo(material: THREE.ShaderMaterial, destino: THREE.WebGLCubeRenderTarget): void {
    for (let c = 0; c < 6; c++) this.cara(material, destino, c);
  }
}

export function materialDeHorno(fragmento: string, uniforms: Record<string, THREE.IUniform>, defines: Record<string, number> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTICE_PANTALLA, fragmentShader: fragmento, defines,
    uniforms: { uCara: { value: 0 }, ...uniforms }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
  });
}

export function cuboDestino(lado: number, tipo: THREE.TextureDataType = THREE.UnsignedByteType): THREE.WebGLCubeRenderTarget {
  return new THREE.WebGLCubeRenderTarget(lado, {
    type: tipo, format: THREE.RGBAFormat, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false,
  });
}
