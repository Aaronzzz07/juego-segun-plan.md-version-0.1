// La roca: relieve horneado, costra de barro que salta y grietas por las que escapa la luz.
import * as THREE from 'three';
import { PALETAS_MUTACION, RECUBRIMIENTOS, buscar } from '../datos/mutaciones.ts';
import { MINERALES } from '../datos/minerales.ts';
import { ROCAS } from '../datos/rasgos.ts';
import { Azar } from '../reglas/azar.ts';
import type { Piedra } from '../reglas/piedra.ts';
import { EFECTOS_RECUBRIMIENTO } from './efectos.ts';
import type { Forma } from './forma.ts';
import { GLSL_CARA, type Horno, cuboDestino, materialDeHorno } from './horno.ts';
import { GLSL_RUIDO } from './ruido.ts';

const SUPERFICIE = (efecto: string): string => /* glsl */ `
precision highp float; precision highp int;
${GLSL_RUIDO}
${GLSL_CARA}
uniform vec3 uS, uC0, uC1, uC2, uVeta, uEje, uM0, uM1;
uniform vec4 uTipo; uniform float uRug;
uniform vec3 uFractura; uniform vec4 uVn[4]; uniform vec4 uVc[4];
struct Sup { float h; vec3 col; float rug; float metal; float ao; float chispa; };
void recubrir(vec3 d, inout Sup s){ ${efecto} }
Sup superficie(vec3 d){
  Sup s;
  vec3 p=d*2.3+uS;
  float base=fbm(p*1.5,4), fino=fbm(p*6.3,4), grano=fbm(p*27.,3);
  float cresta=1.-abs(ruido(p*2.5+.35*fino)); cresta*=cresta; cresta*=cresta;
  vec3 c1=celdas(p*5.3+.3*fino), c2=celdas(p*12.7);
  float poro=smoothstep(.42,.1,c1.x)*step(.42,c1.z)+.55*smoothstep(.36,.1,c2.x)*step(.35,c2.z);
  float capas=ruido(vec3(3.1,dot(p,uEje)*4.6+base*1.6,uS.x))+.5*ruido(vec3(9.4,dot(p,uEje)*13.+base*2.,uS.y));
  s.h=.45+base*.34+fino*.2+grano*.07;
  s.h+=uTipo.w*(.28*cresta-.1)+uTipo.y*capas*.17-uTipo.x*poro*.3;
  float tono=smoothstep(-.34,.42,base*.8+fino*.75+uTipo.y*capas*.5);
  s.col=mix(uC0,uC1,tono*.85);
  s.col=mix(s.col,uC2,clamp(smoothstep(.08,-.32,fino+base*.3)*.75+uTipo.x*poro*.5+uTipo.y*.5*smoothstep(.12,.42,-capas),0.,1.));
  vec3 m=celdas(p*15.);
  s.col=mix(s.col,m.z>.55?uC2:uC1*1.18,uTipo.z*smoothstep(.62,.3,m.x)*step(.3,m.z)*.85);
  s.col*=.88+.35*grano;
  s.rug=uRug-.1*tono+.05*grano;
  s.metal=0.; s.chispa=0.;
  s.ao=smoothstep(-.12,.48,s.h);
  // Las vetas se intuyen: una línea mineral algo más clara y hundida.
  float dv=abs(dot(d,uFractura)+.035*ruido(d*5.+uS)+.012*ruido(d*17.));
  float hilo=.5+.5*fbm(d*21.+uS,3);
  float v=smoothstep(.022,.004,dv)*smoothstep(-.25,.3,ruido(d*3.7+uS*2.));
  for(int i=0;i<4;i++){ if(uVc[i].w>1.) continue;
    float k=dot(d,uVc[i].xyz)-uVc[i].w;
    float q=abs(dot(d,uVn[i].xyz)+.05*ruido(d*4.+uS+float(i)*7.)+.012*ruido(d*17.));
    v=max(v,.8*smoothstep(.018,.003,q)*smoothstep(-.05,.12,k)); }
  v*=smoothstep(.12,.6,hilo+.25*v); s.col=mix(s.col,uVeta*.85,v*.55); s.h-=.13*v; s.rug-=.22*v;
  recubrir(d,s);
  return s;
}
void main(){
  vec3 d=direccionDeCara(vUv);
#if SALIDA==0
  vec3 t1=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), t2=cross(d,t1); float e=.0022;
  float h=superficie(d).h;
  vec3 g=t1*(superficie(normalize(d+t1*e)).h-h)/e+t2*(superficie(normalize(d+t2*e)).h-h)/e;
  g*=.11; g=g/(1.+abs(g));
  gl_FragColor=vec4(g*.5+.5,clamp(h,0.,1.));
#elif SALIDA==1
  Sup s=superficie(d); gl_FragColor=vec4(sqrt(clamp(s.col,0.,1.)),clamp(s.rug,.04,1.));
#else
  Sup s=superficie(d);
  // Barro seco: grumos, grano y alguna zona cuarteada.
  vec3 w=d*4.3+uS+.55*vec3(ruido(d*5.+uS),ruido(d*5.+uS+9.),ruido(d*5.+uS+21.)); vec3 ce=celdas(w);
  float seco=smoothstep(.075,.0,ce.y-ce.x)*smoothstep(-.12,.3,ruido(d*1.9+uS.yxz));
  float barro=.55+.44*fbm(d*3.1+uS.zyx,4)+.3*fbm(d*11.+uS,4)+.12*fbm(d*46.+uS,2)-.24*seco;
  gl_FragColor=vec4(s.metal,clamp(barro,0.,1.),s.ao,s.chispa);
#endif
}`;

export interface TexturasRoca { relieve: THREE.WebGLCubeRenderTarget; color: THREE.WebGLCubeRenderTarget; extra: THREE.WebGLCubeRenderTarget }

export function texturasRoca(lado: number): TexturasRoca {
  return { relieve: cuboDestino(lado), color: cuboDestino(lado), extra: cuboDestino(lado) };
}

const hornosDeRoca = new Map<string, THREE.ShaderMaterial[]>();
const lineal = (hex: string): THREE.Color => new THREE.Color(hex);

export function paletaDe(p: Piedra) {
  const mineral = MINERALES.find((m) => m.id === p.mineral)!;
  return { mineral, paleta: mineral.paletas.find((x) => x.id === p.color)! };
}

/** Colores de una mutación: la semilla escoge una de sus paletas. */
export function paletaMutacion(semilla: number, paletas: string[]): [THREE.Color, THREE.Color, THREE.Color] {
  const id = paletas.length ? new Azar(semilla, 'paleta-mutacion').elegir(paletas) : 'hielo';
  return PALETAS_MUTACION[id]!.map(lineal) as [THREE.Color, THREE.Color, THREE.Color];
}

/** Hornea la superficie paso a paso para no congelar la pantalla. */
export function* hornearRoca(horno: Horno, p: Piedra, forma: Forma, destino: TexturasRoca): Generator<void> {
  const mut = buscar(RECUBRIMIENTOS, p.recubrimiento);
  let mats = hornosDeRoca.get(mut.efecto);
  if (!mats) {
    const src = SUPERFICIE(EFECTOS_RECUBRIMIENTO[mut.efecto]!.glsl);
    mats = [0, 1, 2].map((SALIDA) => materialDeHorno(src, {
      uS: { value: new THREE.Vector3() }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() },
      uVeta: { value: new THREE.Color() }, uEje: { value: new THREE.Vector3() }, uM0: { value: new THREE.Color() }, uM1: { value: new THREE.Color() },
      uTipo: { value: new THREE.Vector4() }, uRug: { value: 0.9 }, uFractura: { value: new THREE.Vector3() },
      uVn: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uVc: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    }, { SALIDA }));
    hornosDeRoca.set(mut.efecto, mats);
  }
  const roca = ROCAS.find((r) => r.id === p.roca)!, { paleta } = paletaDe(p);
  const az = new Azar(p.semilla, 'roca'), eje = az.direccion();
  const [m0, m1] = paletaMutacion(p.semilla, mut.paletas);
  const destinos = [destino.relieve, destino.color, destino.extra];
  for (let i = 0; i < 3; i++) {
    const u = mats[i]!.uniforms;
    u.uS!.value.set(...forma.origen).multiplyScalar(0.35);
    (['uC0', 'uC1', 'uC2'] as const).forEach((k, j) => u[k]!.value.set(roca.colores[j]!));
    u.uVeta!.value.set(paleta.bandas[1]!);
    u.uEje!.value.set(eje[0] * 0.4, 1, eje[2] * 0.4).normalize();
    u.uM0!.value.copy(m0); u.uM1!.value.copy(m1);
    u.uTipo!.value.set(roca.poros, roca.estratos, roca.motas, roca.aristas); u.uRug!.value = roca.rugosidad;
    u.uFractura!.value.set(...p.fractura);
    for (let v = 0; v < 4; v++) {
      const q = p.vetas[v];
      u.uVn!.value[v].set(...(q?.normal ?? [0, 0, 0]), 0);
      u.uVc!.value[v].set(...(q?.centro ?? [0, 0, 0]), q?.alcance ?? 2);
    }
    for (let c = 0; c < 6; c++) { horno.cara(mats[i]!, destinos[i]!, c); if (c % 2) yield; }
  }
}

export interface UniformsRoca {
  tRelieve: THREE.IUniform; tColor: THREE.IUniform; tExtra: THREE.IUniform; tDano: THREE.IUniform;
  uBarro: THREE.IUniform<THREE.Color>; uLuz: THREE.IUniform<THREE.Color>; uLuz2: THREE.IUniform<THREE.Color>;
  uGolpe: THREE.IUniform<THREE.Vector3>;
  uFuga: THREE.IUniform<number>; uCrece: THREE.IUniform<number>; uProgreso: THREE.IUniform<number>;
  uDestello: THREE.IUniform<number>; uTiempo: THREE.IUniform<number>; uAro: THREE.IUniform<number>;
  uFocoVista: THREE.IUniform<THREE.Vector3>; uSolapa: THREE.IUniform<number>;
  /** Fisura oculta: plano por el que corre (xyz) y cuánto se ha revelado (w, de 0 a 1). */
  uFisura: THREE.IUniform<THREE.Vector4>; uBrasa: THREE.IUniform<number>;
}

const COMUN = /* glsl */ `
uniform samplerCube tExtra, tDano;
const float ALTO_BARRO=.05;
float grosorBarro(float n, float quitado){ return clamp(n*.7+.42-quitado*1.35,-.3,1.); }
`;

/** Material de la cáscara: el estándar de la librería, con nuestras texturas y grietas. */
export function materialRoca(): { material: THREE.MeshStandardMaterial; u: UniformsRoca } {
  const u: UniformsRoca = {
    tRelieve: { value: null }, tColor: { value: null }, tExtra: { value: null }, tDano: { value: null },
    uBarro: { value: new THREE.Color() }, uLuz: { value: new THREE.Color() }, uLuz2: { value: new THREE.Color() },
    uGolpe: { value: new THREE.Vector3(0, 0, 1) },
    uFuga: { value: 0 }, uCrece: { value: 1 }, uProgreso: { value: 0 }, uDestello: { value: 0 }, uTiempo: { value: 0 }, uAro: { value: 0 },
    uFocoVista: { value: new THREE.Vector3(0, 1, 0) }, uSolapa: { value: 1 },
    uFisura: { value: new THREE.Vector4(0, 1, 0, 0) }, uBrasa: { value: 0 },
  };
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.55 });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${COMUN}\nuniform samplerCube tRelieve; varying vec3 vDir; varying mat3 vNM; attribute float aCanto; uniform float uSolapa;`)
      .replace('#include <begin_vertex>', /* glsl */ `
        vDir=normalize(position); vNM=normalMatrix;
        vec4 dn=textureLod(tDano,vDir,0.);
        float gb=max(0.,grosorBarro(textureLod(tExtra,vDir,1.5).g,dn.g));
        // Al abrirse, el relieve muere en el canto para casar con la cara rota.
        vec3 transformed=position+vDir*mix(smoothstep(1.,.9,aCanto),1.,uSolapa)*(gb*ALTO_BARRO+(textureLod(tRelieve,vDir,2.).a-.5)*.045*(1.-smoothstep(0.,.3,gb)));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        ${COMUN}
        uniform samplerCube tRelieve, tColor;
        uniform vec3 uBarro,uLuz,uLuz2,uFocoVista; uniform float uFuga,uCrece,uProgreso,uDestello,uTiempo,uBrasa; uniform vec4 uFisura; uniform vec3 uGolpe;
        varying vec3 vDir; varying mat3 vNM;
        float grieta(vec4 g){ return g.r*(1.-smoothstep(uCrece,uCrece+.06,g.a)); }
        float altura(vec3 d){ vec4 g=textureCube(tDano,d); float b=max(0.,grosorBarro(textureCube(tExtra,d).g,g.g));
          return b*ALTO_BARRO - .05*smoothstep(.3,.95,grieta(g)) - .012*g.b; }
        float azarUno(vec3 p){ p=fract(p*.3183+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }`)
      .replace('#include <map_fragment>', /* glsl */ `
        vec3 dir=normalize(vDir);
        vec4 t0=textureCube(tRelieve,dir), t1=textureCube(tColor,dir), t2=textureCube(tExtra,dir), gd=textureCube(tDano,dir);
        float gr=grieta(gd), bruto=grosorBarro(t2.g,gd.g), capa=smoothstep(0.,.07,bruto);
        vec3 col=t1.rgb*t1.rgb*mix(.42,1.,t2.b);
        float rug=t1.a, met=t2.r;
        // El barro que queda alrededor de un hueco ensucia un poco la roca.
        col=mix(col,uBarro*.8,.32*smoothstep(-.3,.0,bruto)*(1.-t2.r)*(1.-t2.a));
        vec3 lodo=uBarro*(.42+1.15*t2.g*t2.g)*(.85+.25*t0.a);
        col=mix(col,lodo,capa); rug=mix(rug,.97,capa); met*=1.-capa;
        float chispa=t2.a*(1.-capa);
        // Marca del martillo: roca machacada, más clara.
        float marca=smoothstep(.15,.9,gd.b)*(.45+.75*t0.a);
        col=mix(col,vec3(.62,.59,.55)*(.7+.5*t0.a),marca*.6); rug=mix(rug,.9,marca); met*=1.-marca*.6;
        // Primero solo es una raja oscura; se abre y deja salir luz conforme la piedra cede.
        float ab=.84-.24*uProgreso;
        float raja=smoothstep(.46,.68,gr), nucleo=smoothstep(ab,ab+.1,gr);
        col*=1.-.26*smoothstep(.1,.45,gr); col*=1.-.9*raja; met*=1.-raja; rug=mix(rug,1.,raja);
        // La fisura oculta corre desde el golpe hasta rodear la piedra.
        float fis=0.;
        if(uFisura.w>0.){
          float w=abs(dot(dir,uFisura.xyz)+.016*sin(dir.x*19.+dir.y*13.)+.011*sin(dir.z*41.+dir.x*29.)+.007*sin(dir.y*83.+dir.z*57.));
          fis=smoothstep(.034,.012,w)*step(1.-dot(dir,uGolpe),uFisura.w*2.1); col*=1.-.92*smoothstep(.0,.6,fis); met*=1.-fis; }
        diffuseColor.rgb*=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 gc=t0.rgb*2.-1.; gc=gc/(1.-min(abs(gc),.985))/.11;
        normal=normalize(normal-vNM*gc*mix(.05,.016,capa)*(1.+.8*t2.a*(1.-capa)));
        { vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), dx=dFdx(dir), dy=dFdy(dir);
          float h0=altura(dir), hx=altura(dir+dx)-h0, hy=altura(dir+dy)-h0;
          vec3 r1=cross(py,normal), r2=cross(normal,px); float det=dot(px,r1)*faceDirection;
          normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        { float vaiven=.78+.22*sin(uTiempo*2.1+dir.x*5.+dir.y*4.)*sin(uTiempo*1.3+dir.z*6.);
          vec3 luz=mix(uLuz,uLuz2,smoothstep(-.4,.4,sin(dir.x*3.+dir.y*4.+uTiempo*.5)));
          float hondo=smoothstep(ab+.02,.96,gr);
          // La luz no sale igual por toda la grieta: hay tramos cegados y tramos que arden.
          float tramo=smoothstep(-.55,.75,sin(dir.x*13.+sin(dir.y*9.)*2.)*sin(dir.y*11.+dir.z*7.)+.7*uProgreso);
          totalEmissiveRadiance+=luz*uFuga*vaiven*tramo*(nucleo*.45+hondo*hondo*3.6+.05*smoothstep(.0,.5,gr));
          // Rojo de brasa: no se confunde con la luz de los cristales.
          totalEmissiveRadiance+=vec3(3.4,.22,.09)*fis*fis*uBrasa;
          if(uDestello>0.&&chispa>.02){
            vec3 q=dir*44.; vec3 ce=floor(q); float cual=step(.55,azarUno(ce+5.)); vec3 azr=vec3(azarUno(ce),azarUno(ce+17.),azarUno(ce+41.))*2.-1.;
            vec3 vv=normalize(vViewPosition), hh=normalize(vv+uFocoVista);
            float br=pow(max(0.,dot(normalize(normal+azr*.75),hh)),260.);
            totalEmissiveRadiance+=chispa*uDestello*cual*br*15.*mix(vec3(1.),t1.rgb,.45); }
        }`);
  };
  return { material, u };
}
