// Último paso de cada fotograma: resplandor, tono, viñeta y grano.
import * as THREE from 'three';
import { type Horno, VERTICE_PANTALLA } from './horno.ts';
import { GLSL_RUIDO } from './ruido.ts';

const pase = (fragmento: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ vertexShader: VERTICE_PANTALLA, fragmentShader: `precision highp float; varying vec2 vUv;\n${fragmento}`, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, ...extra });

export class Revelado {
  private horno: Horno;
  private escena!: THREE.WebGLRenderTarget;
  private niveles: THREE.WebGLRenderTarget[] = [];
  readonly destello = { value: new THREE.Color(0, 0, 0) };
  /** Centro del destello en pantalla (0-1) y lo que se extiende. */
  readonly foco = { value: new THREE.Vector3(0.5, 0.5, 1) };
  readonly exposicion = { value: 1 };
  /** Onda que recorre la pantalla: centro, radio y fuerza. */
  readonly onda = { value: new THREE.Vector4(0.5, 0.5, 0, 0) };
  /** Escarcha en los bordes y color que asoma por ellos. */
  readonly escarcha = { value: 0 };
  readonly borde = { value: new THREE.Color(0, 0, 0) };
  private baja: THREE.ShaderMaterial; private sube: THREE.ShaderMaterial; private fin: THREE.ShaderMaterial;
  private bloom = true;

  constructor(horno: Horno) {
    this.horno = horno;
    this.baja = pase(/* glsl */ `uniform sampler2D t; uniform vec2 px; uniform float umbral;
      vec3 l(vec2 o){ return min(texture2D(t,vUv+o*px).rgb,vec3(24.)); }
      void main(){ vec3 c=l(vec2(0))*.25+(l(vec2(-1,-1))+l(vec2(1,-1))+l(vec2(-1,1))+l(vec2(1,1)))*.125+(l(vec2(-2,0))+l(vec2(2,0))+l(vec2(0,2))+l(vec2(0,-2)))*.0625;
        if(umbral>0.){ float m=max(c.r,max(c.g,c.b)); float k=max(0.,m-umbral); c*=k*k/(k+.6)/max(m,1e-4); } gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, umbral: { value: 0 } });
    this.sube = pase(/* glsl */ `uniform sampler2D t; uniform vec2 px; uniform float peso;
      vec3 l(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
      void main(){ vec3 c=l(0.,0.)*4.+(l(-1.,0.)+l(1.,0.)+l(0.,1.)+l(0.,-1.))*2.+l(-1.,-1.)+l(1.,-1.)+l(-1.,1.)+l(1.,1.); gl_FragColor=vec4(c/16.*peso,1.); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, peso: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.fin = pase(/* glsl */ `precision highp int; ${GLSL_RUIDO}
      uniform sampler2D t,b; uniform float conBloom,uT,expo,escarcha; uniform vec3 destello,foco,borde; uniform vec4 onda; uniform vec2 tam;
      vec3 aces(vec3 v){ v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537, d=v*(.983729*v+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/d),0.,1.); }
      void main(){ vec2 asp=tam/min(tam.x,tam.y), uv=vUv; float croma=0.; vec2 hacia=vec2(0.);
        if(onda.w>0.){ vec2 w=(uv-onda.xy)*asp; float r=length(w), k=(r-onda.z)*(5.+4./(onda.z+.2)), f=onda.w*exp(-k*k); hacia=w/(r+1e-4)/asp; uv-=hacia*f*.055; croma=f*.007; }
        vec3 c=texture2D(t,uv).rgb; if(croma>1e-4){ c.r=texture2D(t,uv+hacia*croma).r; c.b=texture2D(t,uv-hacia*croma).b; } if(conBloom>.5) c+=texture2D(b,uv).rgb;
        vec2 bo=abs(vUv-.5)*2.; float orilla=max(bo.x,bo.y)*.55+length(bo)*.45;
        if(escarcha>0.){ vec2 q=vUv*asp*5.; float pl=abs(ruido(vec3(q*1.3,1.))), f1=1.-abs(ruido(vec3(q*vec2(2.4,2.4)+pl*2.,4.)))*2.2, f2=1.-abs(ruido(vec3(q*6.3+pl*4.,9.)))*2.4; float d=max(f1,0.)*.6+max(f2,0.)*.4, k=smoothstep(1.22-.36*escarcha,1.42,orilla+.30*d*escarcha); c=mix(c,vec3(.36,.56,.78)*(.10+.75*d*d),k*.8); }
        c+=borde*smoothstep(.5,1.35,orilla); c*=expo;
        vec2 q=(vUv-.5)*vec2(min(1.,tam.x/tam.y*1.25),min(1.,tam.y/tam.x*1.25)); c*=mix(.32,1.,smoothstep(.78,.22,length(q)));
        vec2 fq=(vUv-foco.xy)*tam/min(tam.x,tam.y)/foco.z; c+=destello*(exp(-dot(fq,fq)*4.)+.12*foco.z);
        c=aces(c*1.18); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        float g=fract(sin(dot(gl_FragCoord.xy+uT*61.,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*(.012+.012*(1.-c.g)); gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, b: { value: null }, conBloom: { value: 1 }, uT: { value: 0 }, expo: this.exposicion, destello: this.destello, foco: this.foco, onda: this.onda, escarcha: this.escarcha, borde: this.borde, tam: { value: new THREE.Vector2(1, 1) } });
  }
  preparar(ancho: number, alto: number, muestras: number, bloom: boolean): void {
    this.liberarDestinos();
    this.bloom = bloom;
    const op = { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
    this.escena = new THREE.WebGLRenderTarget(ancho, alto, { ...op, samples: muestras, depthBuffer: true });
    if (bloom) for (let i = 1; i <= 6; i++) this.niveles.push(new THREE.WebGLRenderTarget(Math.max(2, ancho >> i), Math.max(2, alto >> i), { ...op, depthBuffer: false }));
    this.fin.uniforms.tam!.value.set(ancho, alto);
  }
  /** Empieza a preparar sus pases. */
  calentar(): (() => boolean)[] { return [this.horno.preparar(this.baja), this.horno.preparar(this.sube), this.horno.preparar(this.fin, null)]; }
  usar(): void { this.horno.renderer.setRenderTarget(this.escena); }
  pintar(escena: THREE.Scene, camara: THREE.Camera, tiempo: number, destino: THREE.WebGLRenderTarget | null = null): void {
    const { renderer } = this.horno;
    renderer.setRenderTarget(this.escena); renderer.clear(); renderer.render(escena, camara);
    if (this.bloom) {
      let de = this.escena;
      this.niveles.forEach((n, i) => { const u = this.baja.uniforms; u.t!.value = de.texture; u.px!.value.set(1 / de.width, 1 / de.height); u.umbral!.value = i ? 0 : 0.82; this.horno.pintar(this.baja, n); de = n; });
      const antes = renderer.autoClear; renderer.autoClear = false;
      for (let i = this.niveles.length - 1; i > 0; i--) { const a = this.niveles[i]!, u = this.sube.uniforms; u.t!.value = a.texture; u.px!.value.set(1 / a.width, 1 / a.height); u.peso!.value = 0.88; this.horno.pintar(this.sube, this.niveles[i - 1]!); }
      renderer.autoClear = antes;
      this.fin.uniforms.b!.value = this.niveles[0]!.texture;
    }
    const u = this.fin.uniforms; u.t!.value = this.escena.texture; u.conBloom!.value = this.bloom ? 1 : 0; u.uT!.value = tiempo % 10;
    this.horno.pintar(this.fin, destino);
    renderer.setRenderTarget(null);
  }
  private liberarDestinos(): void { this.escena?.dispose(); this.niveles.forEach((n) => n.dispose()); this.niveles = []; }
}
