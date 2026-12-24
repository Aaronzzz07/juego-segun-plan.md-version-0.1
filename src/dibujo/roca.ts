// La roca: relieve horneado, costra de barro que salta y grietas por las que escapa la luz.
import * as THREE from 'three';
import { PALETAS_MUTACION } from '../datos/mutaciones.ts';
import { minaDe } from '../datos/minas.ts';
import { MINERALES } from '../datos/minerales.ts';
import { rocaDe } from '../datos/rasgos.ts';
import { Azar } from '../reglas/azar.ts';
import { mutacionDe } from '../reglas/capas.ts';
import type { Piedra } from '../reglas/piedra.ts';
import { EFECTOS_RECUBRIMIENTO } from './efectos.ts';
import type { Forma } from './forma.ts';
import { GLSL_CARA, type Horno, cuboDestino, materialDeHorno } from './horno.ts';
import { PIELES } from './pieles.ts';
import { type Paso, aguardar } from './programas.ts';
import { GLSL_RUIDO, enrollado } from './ruido.ts';

const SUPERFICIE = (efecto: string): string => /* glsl */ `
precision highp float; precision highp int;
${GLSL_RUIDO}
${GLSL_CARA}
uniform int uSalida; uniform vec3 uS, uC0, uC1, uC2, uVeta, uEje, uM0, uM1;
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
  for(int i=0;i<4*UNO;i++){ if(uVc[i].w>1.) continue;
    float k=dot(d,uVc[i].xyz)-uVc[i].w;
    float q=abs(dot(d,uVn[i].xyz)+.05*ruido(d*4.+uS+float(i)*7.)+.012*ruido(d*17.));
    v=max(v,.8*smoothstep(.018,.003,q)*smoothstep(-.05,.12,k)); }
  v*=smoothstep(.12,.6,hilo+.25*v); s.col=mix(s.col,uVeta*.85,v*.55); s.h-=.13*v; s.rug-=.22*v;
  recubrir(d,s);
  return s;
}
void main(){
  vec3 d=direccionDeCara(vUv);
  // Un único programa para las tres texturas. El relieve necesita tres alturas: van en un bucle para que
  // toda la receta aparezca una sola vez.
  vec3 t1=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), t2=cross(d,t1); float e=.0022, al[3]; Sup s;
  for(int i=0;i<(uSalida==0?3:1);i++){ Sup x=superficie(i==0?d:normalize(d+(i==1?t1:t2)*e)); al[i]=x.h; if(i==0) s=x; }
  if(uSalida==0){
    vec3 g=(t1*(al[1]-al[0])+t2*(al[2]-al[0]))/e; g*=.11; g=g/(1.+abs(g));
    gl_FragColor=vec4(g*.5+.5,clamp(al[0],0.,1.)); }
  else if(uSalida==1) gl_FragColor=vec4(sqrt(clamp(s.col,0.,1.)),clamp(s.rug,.04,1.));
  else {
    // Barro seco: grumos, grano y alguna zona cuarteada.
    vec3 w=d*4.3+uS+.55*vec3(ruido(d*5.+uS),ruido(d*5.+uS+9.),ruido(d*5.+uS+21.)); vec3 ce=celdas(w);
    float seco=smoothstep(.075,.0,ce.y-ce.x)*smoothstep(-.12,.3,ruido(d*1.9+uS.yxz));
    float barro=.55+.44*fbm(d*3.1+uS.zyx,4)+.3*fbm(d*11.+uS,4)+.12*fbm(d*46.+uS,2)-.24*seco;
    gl_FragColor=vec4(s.metal,clamp(barro,0.,1.),s.ao,s.chispa); }
}`;

export interface TexturasRoca { relieve: THREE.WebGLCubeRenderTarget; color: THREE.WebGLCubeRenderTarget; extra: THREE.WebGLCubeRenderTarget }

export function texturasRoca(lado: number): TexturasRoca {
  return { relieve: cuboDestino(lado), color: cuboDestino(lado), extra: cuboDestino(lado) };
}

const superficies = new Map<string, THREE.ShaderMaterial>();
/** El material que hornea la roca con ese recubrimiento. Hay uno por receta y no se tira. */
export function materialDeSuperficie(efecto: string): THREE.ShaderMaterial {
  const { glsl } = EFECTOS_RECUBRIMIENTO[efecto]!; let m = superficies.get(glsl);
  if (!m) superficies.set(glsl, m = materialDeHorno(SUPERFICIE(glsl), {
    uSalida: { value: 0 }, uS: { value: new THREE.Vector3() }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() },
    uVeta: { value: new THREE.Color() }, uEje: { value: new THREE.Vector3() }, uM0: { value: new THREE.Color() }, uM1: { value: new THREE.Color() },
    uTipo: { value: new THREE.Vector4() }, uRug: { value: 0.9 }, uFractura: { value: new THREE.Vector3() },
    uVn: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uVc: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
  }, enrollado()));
  return m;
}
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

/** Hornea la superficie paso a paso para no congelar la pantalla. Con `esperar`, aguarda a que su programa esté listo. */
export function* hornearRoca(horno: Horno, p: Piedra, forma: Forma, destino: TexturasRoca, esperar: boolean): Generator<Paso> {
  const mut = mutacionDe(p, 'recubrimiento'), mat = materialDeSuperficie(mut.efecto), u = mat.uniforms;
  if (esperar) yield* aguardar(horno.preparar(mat));
  const roca = rocaDe(p.roca)!, { paleta } = paletaDe(p);
  const az = new Azar(p.semilla, 'roca'), eje = az.direccion();
  const [m0, m1] = paletaMutacion(p.semilla, mut.paletas);
  // Otra piedra puede usar el mismo material entre paso y paso: se viste antes de cada tanda.
  const vestir = (salida: number): void => {
    u.uSalida!.value = salida;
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
  };
  const destinos = [destino.relieve, destino.color, destino.extra];
  for (let i = 0; i < 3; i++) for (let c = 0; c < 6; c += 2) { vestir(i); horno.cara(mat, destinos[i]!, c); horno.cara(mat, destinos[i]!, c + 1); yield; }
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
  /** Lo que cubre la roca: desde dónde se descubre (xyz) y cuánto (w, de 0 a 1). Hasta entonces, costra. */
  uCubre: THREE.IUniform<THREE.Vector4>; uCostra: THREE.IUniform<THREE.Color>; uLimpia: THREE.IUniform<number>;
  uVivo: THREE.IUniform<number>; uM0: THREE.IUniform<THREE.Color>; uM1: THREE.IUniform<THREE.Color>;
  /** Anomalías: calor, neón, latido y vacío, de 0 a 1. */
  uCalor: THREE.IUniform<number>; uNeon: THREE.IUniform<number>; uPulso: THREE.IUniform<number>; uVacio: THREE.IUniform<number>; uAnomalia: THREE.IUniform<THREE.Color>; uAnomalia2: THREE.IUniform<THREE.Color>;
  /** Luz propia de las piedras del fondo del mar y brillo del polvo lunar. */
  uAbismo: THREE.IUniform<number>; uPlata: THREE.IUniform<number>;
  /** La luz de las grietas recorre todos los colores. */
  uArco: THREE.IUniform<number>;
  /** Lo que ha asomado la anomalía, para las pieles que lo usan. */
  uRara: THREE.IUniform<number>;
}

/** Lo que se ve por fuera de una piedra sin tocar, igual en el estante que en la mesa. */
export function vestirRoca(u: UniformsRoca, p: Piedra): void {
  const mina = minaDe(p.mina);
  u.uBarro.value.set(mina.barro || rocaDe(p.roca)!.barro).multiplyScalar(0.8);
  u.uAbismo.value = p.mina === 'fosa' ? 1 : 0; u.uPlata.value = p.mina === 'luna' ? 1 : 0;
}

const COMUN = /* glsl */ `
uniform samplerCube tExtra, tDano; uniform float uLimpia,uPulso;
const float ALTO_BARRO=.05;
float grosorBarro(float n, float quitado){ return clamp(n*.7+.42-quitado*1.35-uLimpia,-.3,1.); }
`;

/** Material de la cáscara: el estándar de la librería, con nuestras texturas y grietas. `efectos`: los de la piedra; los que tengan piel propia la llevan puesta. */
export function materialRoca(efectos: readonly string[] = []): { material: THREE.MeshStandardMaterial; u: UniformsRoca } {
  const u: UniformsRoca = {
    tRelieve: { value: null }, tColor: { value: null }, tExtra: { value: null }, tDano: { value: null },
    uBarro: { value: new THREE.Color() }, uLuz: { value: new THREE.Color() }, uLuz2: { value: new THREE.Color() },
    uGolpe: { value: new THREE.Vector3(0, 0, 1) },
    uFuga: { value: 0 }, uCrece: { value: 1 }, uProgreso: { value: 0 }, uDestello: { value: 0 }, uTiempo: { value: 0 }, uAro: { value: 0 },
    uFocoVista: { value: new THREE.Vector3(0, 1, 0) }, uSolapa: { value: 1 },
    uFisura: { value: new THREE.Vector4(0, 1, 0, 0) }, uBrasa: { value: 0 },
    uCubre: { value: new THREE.Vector4(0, 1, 0, 1) }, uCostra: { value: new THREE.Color() }, uLimpia: { value: 0 }, uVivo: { value: 0 }, uM0: { value: new THREE.Color() }, uM1: { value: new THREE.Color() },
    uCalor: { value: 0 }, uNeon: { value: 0 }, uPulso: { value: 0 }, uVacio: { value: 0 }, uAnomalia: { value: new THREE.Color() }, uAnomalia2: { value: new THREE.Color() }, uAbismo: { value: 0 }, uPlata: { value: 0 }, uArco: { value: 0 }, uRara: { value: 0 },
  };
  const pieles = efectos.filter((x) => PIELES[x]), trozo = (k: 'color' | 'normal' | 'luz'): string => pieles.map((x) => PIELES[x]![k] ?? '').join('\n');
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.55, transparent: pieles.some((x) => PIELES[x]!.traslucida) });
  if (pieles.length) material.customProgramCacheKey = () => `roca con ${pieles.join(' y ')}`;
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${COMUN}\nuniform samplerCube tRelieve; varying vec3 vDir; varying mat3 vNM; attribute float aCanto; uniform float uSolapa;`)
      .replace('#include <begin_vertex>', /* glsl */ `
        vDir=normalize(position); vNM=normalMatrix;
        vec4 dn=textureLod(tDano,vDir,0.);
        float gb=max(0.,grosorBarro(textureLod(tExtra,vDir,1.5).g,dn.g));
        // Al abrirse, el relieve muere en el canto para casar con la cara rota.
        vec3 transformed=position*(1.+uPulso*(.022+.012*sin(vDir.x*4.+vDir.y*3.)))+vDir*mix(smoothstep(1.,.9,aCanto),1.,uSolapa)*(gb*ALTO_BARRO+(textureLod(tRelieve,vDir,2.).a-.5)*.045*(1.-smoothstep(0.,.3,gb)));`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        ${COMUN}
        uniform samplerCube tRelieve, tColor;
        uniform vec3 uBarro,uLuz,uLuz2,uFocoVista; uniform float uFuga,uCrece,uProgreso,uDestello,uTiempo,uBrasa; uniform vec4 uFisura,uCubre; uniform vec3 uGolpe,uCostra,uM0,uM1,uAnomalia,uAnomalia2; uniform float uVivo,uCalor,uNeon,uVacio,uAbismo,uPlata,uArco;${pieles.length ? ' uniform float uRara;' : ''}
        varying vec3 vDir; varying mat3 vNM;
        float grieta(vec4 g){ return g.r*(1.-smoothstep(uCrece,uCrece+.06,g.a)); }
        float altura(vec3 d){ vec4 g=textureCube(tDano,d); float b=max(0.,grosorBarro(textureCube(tExtra,d).g,g.g));
          return b*ALTO_BARRO - .05*smoothstep(.3,.95,grieta(g)) - .012*g.b; }
        float azarUno(vec3 p){ p=fract(p*.3183+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }`)
      .replace('#include <map_fragment>', /* glsl */ `
        vec3 dir=normalize(vDir);
        vec4 t0=textureCube(tRelieve,dir), t1=textureCube(tColor,dir), t2=textureCube(tExtra,dir), gd=textureCube(tDano,dir);
        float gr=grieta(gd), bruto=grosorBarro(t2.g,gd.g), capa=smoothstep(0.,.07,bruto);
        // Lo que cubre la roca se descubre en oleada desde el golpe; antes hay una costra sosa.
        float ola=uCubre.w>=1.?3.:uCubre.w*2.5-(1.-dot(dir,uCubre.xyz))-.5*(t2.g-.5)-.25*(t0.a-.5), cub=smoothstep(.0,.1,ola);
        vec3 col=t1.rgb*t1.rgb*mix(.42,1.,t2.b);
        float rug=t1.a, met=t2.r*cub; t2.a*=cub;
        if(cub<1.){ float g=.55+.7*t2.g+.35*(azarUno(floor(dir*190.))-.5); col=mix(uCostra*g*(.75+.4*smoothstep(.3,.7,t2.g)),col,cub); rug=mix(.94,rug,cub); }
        // El barro que queda alrededor de un hueco ensucia un poco la roca.
        col=mix(col,uBarro*.8,.32*smoothstep(-.3,.0,bruto)*(1.-t2.r)*(1.-t2.a));
        vec3 lodo=uBarro*(.42+1.15*t2.g*t2.g)*(.85+.25*t0.a);
        col=mix(col,lodo,capa); rug=mix(rug,.97,capa); met*=1.-capa;
        float chispa=uVivo>.5&&uVivo<2.5?0.:t2.a*(1.-capa); chispa=max(chispa,uPlata*.5*capa);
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
        col*=1.-.9*uVacio; met*=1.-uVacio;${trozo('color')}
        diffuseColor.rgb*=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rug;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 gc=t0.rgb*2.-1.; gc=gc/(1.-min(abs(gc),.985))/.11;
        normal=normalize(normal-vNM*gc*mix(.05,.016,capa)*(1.+.8*t2.a*(1.-capa)*step(uVivo,.5))*mix(.35,1.,cub));
        { vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), dx=dFdx(dir), dy=dFdy(dir);
          float h0=altura(dir), hx=altura(dir+dx)-h0, hy=altura(dir+dy)-h0;
          vec3 r1=cross(py,normal), r2=cross(normal,px); float det=dot(px,r1)*faceDirection;
          normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)); }${trozo('normal')}`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        { float vaiven=.78+.22*sin(uTiempo*2.1+dir.x*5.+dir.y*4.)*sin(uTiempo*1.3+dir.z*6.);
          vec3 luz=mix(uLuz,uLuz2,smoothstep(-.4,.4,sin(dir.x*3.+dir.y*4.+uTiempo*.5)));
          if(uArco>0.) luz=mix(luz,clamp(abs(fract(dir.y*.55+dir.x*.3+uTiempo*.12+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.)*1.25+.06,uArco);
          float hondo=smoothstep(ab+.02,.96,gr);
          // La luz no sale igual por toda la grieta: hay tramos cegados y tramos que arden.
          float tramo=smoothstep(-.55,.75,sin(dir.x*13.+sin(dir.y*9.)*2.)*sin(dir.y*11.+dir.z*7.)+.7*uProgreso);
          totalEmissiveRadiance+=luz*uFuga*vaiven*tramo*(nucleo*.45+hondo*hondo*3.6+.05*smoothstep(.0,.5,gr));
          // Rojo de brasa: no se confunde con la luz de los cristales.
          totalEmissiveRadiance+=vec3(3.4,.22,.09)*fis*fis*uBrasa;
          float libre=(1.-capa)*(1.-raja)*(1.-.5*marca);
          // Frente de la oleada: un borde encendido que barre la piedra.
          if(uCubre.w>0.&&uCubre.w<1.) totalEmissiveRadiance+=mix(uM0,vec3(1.),.35)*smoothstep(-.16,.02,ola)*smoothstep(.26,.04,ola)*2.6*(1.-raja);
          vec3 vv0=normalize(vViewPosition); float canto=pow(1.-clamp(dot(normal,vv0),0.,1.),3.);
          if(uVivo>.5&&uVivo<1.5){
            // Lava: corre despacio, con costras oscuras que se abren y se cierran.
            float fl=sin(dir.x*17.+uTiempo*.8+sin(dir.y*13.-uTiempo*.5)*1.6)*sin(dir.y*15.-uTiempo*.6+sin(dir.z*11.+uTiempo*.4)*1.7);
            float q=t2.a*libre; totalEmissiveRadiance+=(uM0*q*q*(1.5+1.5*smoothstep(-.3,.9,fl))+vec3(1.,.8,.45)*uM0.r*pow(q,6.)*1.6*smoothstep(.1,.9,fl))*.85+uM0*canto*.12*libre*cub; }
          else if(uVivo>1.5&&uVivo<2.5){
            // Hielo: se ve otro dibujo más hondo que se mueve al girar la piedra, y el canto recoge la luz.
            vec3 vl=normalize(vv0*vNM); vec4 f1=textureCube(tColor,normalize(dir-vl*.16)), f2=textureCube(tColor,normalize(dir-vl*.34));
            float k=t2.a*libre; totalEmissiveRadiance+=k*(uM1*.05+f1.rgb*f1.rgb*.13+f2.rgb*f2.rgb*uM1*.45+uM0*canto*.7+uLuz*uFuga*.2);
            vec3 pq=normalize(dir-vl*.24)*26.; float pt=step(.9,azarUno(floor(pq)))*smoothstep(.24,.1,length(fract(pq)-.5)); totalEmissiveRadiance+=k*pt*uM0*.4; }
          else if(uVivo>2.5){
            // Metal caliente: los bordes de la costra quemada siguen al rojo.
            float q=t2.a*libre, lat=.55+.45*sin(uTiempo*1.7+dir.x*6.+dir.y*9.); totalEmissiveRadiance+=vec3(1.,.30,.06)*q*q*(.4+1.1*lat)+mix(vec3(.2,.35,1.),vec3(1.,.55,.2),.5+.5*sin(canto*9.+dir.y*5.))*canto*.5*libre*cub; }
          if(uCalor>0.){
            // Rescoldo: el calor sube desde dentro y se nota más en los huecos.
            float m=.5+.5*sin(dir.x*5.+sin(dir.y*4.+uTiempo*.7)*1.8)*sin(dir.z*6.-uTiempo*.5+dir.y*3.);
            totalEmissiveRadiance+=uAnomalia*uCalor*(.05+.55*m*m*(1.15-t0.a)*(1.15-t0.a)+.35*canto)*(.8+.2*sin(uTiempo*1.6)); }
          if(uNeon>0.){
            float l1=smoothstep(.075,.0,abs(t2.g-.42)), l2=smoothstep(.05,.0,abs(t2.g-.62)), pt=step(.9,azarUno(floor(dir*46.)+3.));
            float va=.75+.25*sin(uTiempo*2.3+dir.y*8.); totalEmissiveRadiance+=uNeon*(uAnomalia*(l1*1.9*va+.1+.25*canto)+uAnomalia2*(l2*1.5+pt*.5)); }
          if(uPulso>0.){
            float ve=smoothstep(.055,.0,abs(t2.g-.47+.05*sin(dir.x*9.)))+.6*smoothstep(.04,.0,abs(t2.g-.66)); totalEmissiveRadiance+=uAnomalia*uPulso*(ve*2.6+.18+.5*canto); }
          if(uVacio>0.) totalEmissiveRadiance+=uVacio*(uAnomalia*canto*canto*1.6+mix(uAnomalia2,uAnomalia,.5)*smoothstep(.05,.0,abs(fract(dot(dir,vec3(.3,1.,.2))*3.+.35*t2.g-uTiempo*.22)-.5))*.22);
          if(uAbismo>0.){
            // Seres diminutos que se encienden a ratos por la costra, como en el fondo del mar.
            vec3 q=dir*15.+.6*sin(dir.yzx*7.), ce=floor(q); float cual=azarUno(ce), r=length(fract(q)-.5-.28*(vec3(azarUno(ce+3.),azarUno(ce+7.),azarUno(ce+13.))-.5));
            float enc=.3+.7*pow(.5+.5*sin(uTiempo*(.6+cual)+cual*40.),2.); totalEmissiveRadiance+=uAbismo*mix(vec3(.05,.75,1.),vec3(.1,1.,.62),azarUno(ce+31.))*step(.6,cual)*(smoothstep(.2,.04,r)*2.4+.18*smoothstep(.55,.1,r))*enc*(1.-raja);
            float hi=smoothstep(.035,.0,abs(t2.g-.55)); totalEmissiveRadiance+=uAbismo*vec3(.02,.35,.5)*hi*(.4+.6*sin(uTiempo*.9+dir.x*5.+dir.y*7.)); }
          if((uDestello>0.||uPlata>0.)&&chispa>.02){
            vec3 q=dir*44.; vec3 ce=floor(q); float cual=step(.55,azarUno(ce+5.)); vec3 azr=vec3(azarUno(ce),azarUno(ce+17.),azarUno(ce+41.))*2.-1.;
            vec3 vv=normalize(vViewPosition), hh=normalize(vv+uFocoVista);
            float br=pow(max(0.,dot(normalize(normal+azr*.75),hh)),260.);
            totalEmissiveRadiance+=chispa*max(uDestello,uPlata)*cual*br*15.*mix(vec3(1.),t1.rgb,.45); }${trozo('luz')}
        }`);
  };
  return { material, u };
}
