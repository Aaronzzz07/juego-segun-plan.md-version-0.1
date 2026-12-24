// Cara rota de la piedra: corteza, bandas de ágata y pared del hueco, encendida desde dentro.
import * as THREE from 'three';
import { GLSL_RUIDO, enrollado } from './ruido.ts';

export interface UniformsPared {
  uB: THREE.IUniform<THREE.Color[]>; uRoca: THREE.IUniform<THREE.Color>; uLuz: THREE.IUniform<THREE.Color>; uCristal: THREE.IUniform<THREE.Color>;
  uS: THREE.IUniform<THREE.Vector3>; uBrillo: THREE.IUniform<number>; uEncendido: THREE.IUniform<number>;
  uFilon: THREE.IUniform<THREE.Color>; uFilones: THREE.IUniform<number>; uBandas: THREE.IUniform<number>; uNegro: THREE.IUniform<number>; uAncho: THREE.IUniform<number>;
  /** Mezcla de colores: 0 = uno, 1 = dos, 2 = arcoíris; a lo largo del eje. */
  uMezcla: THREE.IUniform<number>; uEje: THREE.IUniform<THREE.Vector4>; uLuzB: THREE.IUniform<THREE.Color>; uCristal2: THREE.IUniform<THREE.Color>;
}

export function materialPared(): { material: THREE.MeshStandardMaterial; u: UniformsPared } {
  const u: UniformsPared = {
    uB: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uRoca: { value: new THREE.Color() }, uLuz: { value: new THREE.Color() }, uCristal: { value: new THREE.Color() },
    uS: { value: new THREE.Vector3() }, uBrillo: { value: 0.5 }, uEncendido: { value: 0 }, uFilon: { value: new THREE.Color() }, uFilones: { value: 0 }, uBandas: { value: 7 }, uNegro: { value: 0 }, uAncho: { value: 0 },
    uMezcla: { value: 0 }, uEje: { value: new THREE.Vector4(1, 0, 0, 1) }, uLuzB: { value: new THREE.Color() }, uCristal2: { value: new THREE.Color() },
  };
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.6 });
  Object.assign(material.defines!, enrollado());
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aT; varying float vT; varying vec3 vL; varying mat3 vNM;')
      .replace('#include <begin_vertex>', 'vec3 transformed=vec3(position); vT=aT; vL=position; vNM=normalMatrix;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nprecision highp int;\n${GLSL_RUIDO}
        varying float vT; varying vec3 vL; varying mat3 vNM;
        uniform vec3 uB[4],uRoca,uLuz,uCristal,uS,uFilon; uniform float uBrillo,uEncendido,uFilones,uBandas,uNegro,uAncho,uMezcla; uniform vec4 uEje; uniform vec3 uLuzB,uCristal2;
        vec3 espectro(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
        vec3 rampa(float k){ k=clamp(k,0.,1.)*3.; return k<1.?mix(uB[0],uB[1],smoothstep(0.,1.,k)):k<2.?mix(uB[1],uB[2],smoothstep(0.,1.,k-1.)):mix(uB[2],uB[3],smoothstep(0.,1.,k-2.)); }`)
      .replace('#include <map_fragment>', /* glsl */ `
        vec3 ps=vL*1.7+uS; float n1=fbm(ps*1.3,3), n2=fbm(ps*8.,3);
        float t=clamp(vT,0.,1.), dentro=smoothstep(.985,1.03,vT);
        float corteza=1.-smoothstep(.13,.19,t+.09*n1+.04*n2);
        float z=(t-.15)/.85+.13*n1*sin(3.14*t);
        // Bandas finas dentro de bandas anchas, como en un ágata.
        float b=z*uBandas, onda=fract(b), fina=.5+.5*sin(b*31.+n1*5.);
        float salto=azar3(ivec3(int(floor(b)),int(uS.x),3)).x;
        vec3 col=rampa(clamp(z*mix(.72,.42,uAncho)+mix(.28,.58,uAncho)*salto+.06*(fina-.5),0.,1.));
        col*=.80+.20*smoothstep(.0,.12,onda)*smoothstep(1.,.86,onda)+.08*(fina-.5);
        // Con el ágata ancha hay mucha más cara iluminada: tono más hondo para que no se queme.
        col=mix(col,pow(col,vec3(1.75))*.62,uAncho);
        col=mix(col,uRoca*(.72+.55*n2+.2*n1),corteza);
        float met=0., rug=mix(.36+.2*n2+.2*uAncho,.93,corteza);
        if(uFilones>.5){ float a=abs(ruido(ps*2.2+vec3(.5*n2))); float f=smoothstep(.055,.02,a)*(1.-dentro)*smoothstep(-.25,.1,n1+.1); f=max(f,smoothstep(.05,.02,abs(z-.62-.05*n2))*(1.-corteza)*(1.-dentro)*step(-.05,n1));
          col=mix(col,uFilon,f); met=f; rug=mix(rug,.38,f); }
        // Las piedras de dos colores y las de arcoíris también lo son por la pared.
        vec3 luzP=uLuz, crisP=uCristal; float sitio=clamp(dot(vL,uEje.xyz)/uEje.w*.5+.5+.05*n1,0.,1.);
        if(uMezcla>1.5){ luzP=mix(espectro(.97-sitio*.8),vec3(1.),.12); crisP=luzP*.8; col=mix(col,luzP*(.35+.65*dot(col,vec3(.33))),.55*(1.-corteza)); }
        else if(uMezcla>.5){ float k=smoothstep(.47,.53,sitio); luzP=mix(uLuz,uLuzB,k); crisP=mix(uCristal,uCristal2,k); col=mix(col,luzP*(.3+.7*dot(col,vec3(.33))),.4*(1.-corteza)); }
        vec3 fondo=crisP*crisP*(.16+.3*n2);
        col=mix(col,fondo,dentro); rug=mix(rug,.5,dentro);
        col=mix(col,vec3(.006,.006,.012),uNegro*dentro);
        diffuseColor.rgb*=max(col,vec3(0.));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rug,.05,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=met;')
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        { vec3 q=ps*mix(7.,16.,dentro); vec3 dn=vec3(ruido(q),ruido(q+19.),ruido(q+43.))+.5*vec3(ruido(q*2.7),ruido(q*2.7+9.),ruido(q*2.7+33.));
          normal=normalize(normal+vNM*dn*mix(mix(.16-.115*uAncho,.42,corteza),.75,dentro)); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        { // El ágata es translúcida: la luz del hueco se filtra por el canto.
          float filtra=pow(t,5.)*(1.-corteza)*(1.-dentro);
          totalEmissiveRadiance+=luzP*uBrillo*uEncendido*(filtra*.16*(.6+.4*fina)*(1.-met)+dentro*.5*(.55+.6*n2)*(1.-uNegro*.9)); }`);
  };
  return { material, u };
}
