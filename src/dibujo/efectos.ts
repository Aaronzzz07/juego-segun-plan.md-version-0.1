// Piezas de las mutaciones. Cada efecto de recubrimiento es un trozo de código que modifica
// la superficie; cada paleta, partícula y sonido se elige por separado en datos/mutaciones.ts.
import { EFECTOS_MAS } from './efectos-mas.ts';

export interface EfectoRecubrimiento {
  /** Modifica `s` (altura, color, rugosidad, metal, chispa) en la dirección `d`. Colores: uM0, uM1. */
  glsl: string;
  /** Fuerza del brillo especular y de los destellos que se ven al girar la piedra. */
  destello: number;
  /** Lo que hace en vivo: 0 nada, 1 lava que corre, 2 hielo con fondo, 3 metal que arde por los bordes. */
  vivo?: 1 | 2 | 3;
  /** Color de lo que hace en vivo, si no es el principal de su paleta. */
  viva?: string;
}

export const EFECTOS_RECUBRIMIENTO: Record<string, EfectoRecubrimiento> = {
  ninguno: { glsl: '', destello: 0 },
  ...EFECTOS_MAS,

  // Costra de cristalitos: cada celda es una punta facetada con su propia inclinación.
  drusa: {
    destello: 1,
    glsl: /* glsl */ `
      float zona = smoothstep(-.34,-.16, fbm(d*1.7+uS*1.3,3) + .16*ruido(d*9.+uS));
      if (zona > .001) {
        // Pirámides facetadas que se empujan unas a otras: gana la más alta en cada punto.
        float h2 = -1., tono = 0.;
        for (int cap=0; cap<2*UNO; cap++) {
          float k = cap==0 ? 10.5 : 24.; vec3 p = d*k + (cap==0?uS:uS.yzx); ivec3 c = ivec3(floor(p));
          for(int n=0;n<27*UNO;n++){
            ivec3 q=c+ivec3(n/9-1,(n/3)%3-1,n%3-1); vec3 r=azar3(q); if (cap==0 && r.z<.32) continue;
            vec3 o=p-(vec3(q)+r); vec3 t1=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), t2=cross(d,t1);
            float g=r.x*6.28+r.y*3.; vec2 e=vec2(dot(o,t1),dot(o,t2)), u=vec2(cos(g),sin(g)); e=vec2(dot(e,u),dot(e,vec2(-u.y,u.x)));
            float m=max(abs(e.x),max(abs(.5*e.x+.866*e.y),abs(.5*e.x-.866*e.y)));
            float hondo=abs(dot(o,d)); float alto=(cap==0?1.:.52)*(.62+.5*r.y)-hondo*.55;
            float v=alto-m*(cap==0?.95:.62)+dot(e,r.xy-.5)*.35;
            if(v>h2){ h2=v; tono=r.z; }
          }
        }
        h2=clamp(h2,-.2,1.2);
        s.h = mix(s.h, .15 + h2*.75, zona);
        vec3 col = mix(uM1*.6, uM0, smoothstep(.15,1.05,h2)) * (.6+.45*tono);
        s.col = mix(s.col, col, zona);
        s.rug = mix(s.rug, .13, zona); s.metal = .28*zona;
        s.ao = mix(s.ao, smoothstep(-.25,.55,h2), zona);
        s.chispa = zona;
      }`,
  },

  // Filones metálicos que se ramifican por la roca, con pepitas sueltas.
  filones: {
    destello: 0.35,
    glsl: /* glsl */ `
      vec3 w = d*1.55+uS*.7; w += .42*vec3(ruido(w*2.1),ruido(w*2.1+31.),ruido(w*2.1+67.));
      float a = abs(ruido(w)), b = abs(ruido(w*2.3+11.)), c = abs(ruido(w*5.1+23.));
      float ancho = .062+.045*ruido(d*3.+uS);
      float v = smoothstep(ancho,ancho*.35,a);
      v = max(v, smoothstep(.052,.02,b)*smoothstep(.42,.12,a));
      v = max(v, .9*smoothstep(.045,.018,c)*smoothstep(.2,.05,min(a,b)));
      vec3 p = celdas(d*13.+uS.zxy); v = max(v, smoothstep(.22,.13,p.x)*step(.86,p.z));
      float grano = fbm(d*34.+uS,3);
      s.h = mix(s.h, .42+.2*grano+.12*v, v);
      s.col = mix(s.col*(1.-.45*smoothstep(ancho*3.2,ancho,a)), mix(uM1,uM0,smoothstep(-.35,.3,grano+.15)), v);
      s.rug = mix(s.rug, .24+.16*grano, v);
      s.metal = v; s.ao = mix(s.ao,1.,v); s.chispa = v*.5;`,
  },

  // Helechos de escarcha: agujas finas que crecen en abanico sobre la roca.
  escarcha: {
    destello: 0.75,
    glsl: /* glsl */ `
      float zona = smoothstep(-.34,.1, fbm(d*2.1+uS*1.1,3));
      vec3 q = d*3.1+uS; q += .35*vec3(ruido(q),ruido(q+17.),ruido(q+39.));
      vec3 c = celdas(q); float g = c.z*6.28;
      vec3 t1=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), t2=cross(d,t1);
      vec3 eje = t1*cos(g)+t2*sin(g), lado = cross(d,eje);
      float a = dot(d,eje)*13., b = dot(d,lado)*13.;
      // Cada rama lleva plumas a los lados, como el hielo de un cristal.
      float rama = pow(1.-abs(sin(b*1.7+.6*ruido(d*9.+uS))),3.), pluma = pow(1.-abs(sin((a+abs(fract(b*.54)-.5)*3.4)*2.6)),2.5);
      float hielo = max(rama,.85*pluma)*(.45+.55*smoothstep(.6,.1,c.x)) + .22*fbm(d*38.+uS,3);
      float cubre = zona*smoothstep(.16,.52,hielo+.12*zona);
      s.h = mix(s.h, s.h*.6+.24+.36*hielo, cubre);
      s.col = mix(mix(s.col,uM1*.42,.55*zona), mix(uM1*.8,uM0,smoothstep(.15,.8,hielo)), cubre*.95);
      s.rug = mix(s.rug,.38,cubre); s.ao = mix(s.ao, smoothstep(-.1,.45,hielo), zona); s.chispa = cubre*.8;`,
  },

  // Cojines de musgo, liquen redondo y alguna flor diminuta.
  musgo: {
    destello: 0,
    glsl: /* glsl */ `
      float zona = smoothstep(-.2,.06, fbm(d*1.8+uS*1.4,4)+.14*d.y);
      vec3 c = celdas(d*7.5+uS+.3*ruido(d*11.)), f = celdas(d*30.+uS.yzx);
      float bulto = 1.-smoothstep(.0,.72,c.x), hoja = 1.-smoothstep(.0,.62,f.x), hebra = fbm(d*70.+uS,2);
      float alto = .34*bulto+.26*hoja+.2*hebra;
      vec3 verde = mix(uM1*.8, uM0*1.25, smoothstep(.02,.5,alto))*(.8+.5*c.z);
      s.h = mix(s.h, .38+alto*1.05, zona); s.col = mix(s.col, verde, zona); s.rug = mix(s.rug,1.,zona); s.ao = mix(s.ao, smoothstep(-.02,.42,alto), zona);
      // Liquen: manchas redondas y claras donde no llega el musgo.
      vec3 l = celdas(d*4.6+uS.zxy); float cerco = smoothstep(.44,.36,l.x+.05*ruido(d*26.))*step(.45,l.z)*(1.-zona);
      s.col = mix(s.col, mix(uM0,vec3(.86,.82,.62),.55)*(.55+.5*smoothstep(.0,.4,l.x)+.25*ruido(d*48.)), cerco*.85); s.h += .07*cerco;
      vec3 n = celdas(d*17.+uS.yxz); float flor = smoothstep(.2,.13,n.x)*step(.9,n.z)*zona;
      s.col = mix(s.col, n.x<.07?vec3(1.,.72,.12):vec3(.98,.8,.88), flor); s.h += .16*flor; s.ao = mix(s.ao,1.,flor);`,
  },

  // Esmalte de cerámica con su red de grietas finas.
  craquelado: {
    destello: 0.12,
    glsl: /* glsl */ `
      float zona = smoothstep(-.46,-.4, fbm(d*1.5+uS*.9,3)+.05*ruido(d*21.));
      vec3 w = d*4.2+uS+.12*vec3(ruido(d*8.+uS),ruido(d*8.+uS+9.),ruido(d*8.+uS+21.));
      vec3 a = celdas(w), b = celdas(w*2.7+5.);
      float g = max(smoothstep(.055,.012,a.y-a.x), .75*smoothstep(.06,.015,b.y-b.x));
      // El esmalte se acumula en unos sitios y deja asomar el barro en otros.
      float carga = .5+.5*fbm(d*2.6+uS.zxy,3); vec3 esm = mix(uM0*uM0*1.1, uM0, smoothstep(.2,.75,carga))*(.86+.22*a.z);
      s.h = mix(s.h, .56+.08*carga+.05*(a.z-.5)-.1*g, zona);
      s.col = mix(s.col, mix(esm,uM1,g*.92), zona); s.rug = mix(s.rug, mix(.1,.6,g), zona); s.ao = mix(s.ao,1.-.3*g,zona); s.chispa = zona*(1.-g)*.25;`,
  },

  // Vidrio volcánico en lascas, con lava que corre por las juntas.
  obsidiana: {
    destello: 0, vivo: 1,
    glsl: /* glsl */ `
      vec3 w = d*2.5+uS+.2*vec3(ruido(d*3.+uS),ruido(d*3.+uS+9.),ruido(d*3.+uS+21.)); vec3 a = celdas(w), b = celdas(w*2.6+3.);
      float junta = a.y-a.x, fina = b.y-b.x;
      // Ondas de rotura del vidrio, distintas en cada lasca.
      float onda = sin(a.x*34.+a.z*20.)*.5+.5;
      float rio = smoothstep(.10,.01,junta+.05*ruido(d*19.+uS))*smoothstep(-.45,.0,ruido(d*2.6+uS.zxy)); rio = max(rio, .55*smoothstep(.045,.01,fina)*smoothstep(.3,.08,junta));
      s.h = .5+.24*(a.z-.5)+.2*smoothstep(.0,.3,junta)+.03*onda-.3*rio;
      s.col = mix(uM1*(.5+.5*a.z)+.012*onda, uM0*.2, rio); s.rug = mix(.07+.1*b.z,.75,rio); s.metal = 0.; s.ao = 1.-.3*rio; s.chispa = rio;`,
  },

  // Hielo macizo: liso, con fracturas blancas y burbujas atrapadas.
  hielo: {
    destello: 0, vivo: 2,
    glsl: /* glsl */ `
      vec3 w = d*2.3+uS+.35*vec3(ruido(d*2.4+uS),ruido(d*2.4+uS+9.),ruido(d*2.4+uS+21.)); vec3 a = celdas(w), b = celdas(d*19.+uS);
      float hondo = .5+.5*fbm(d*1.9+uS,4), quiebra = smoothstep(.05,.0,a.y-a.x)*smoothstep(-.3,.25,ruido(d*3.3+uS)), velo = smoothstep(.1,.6,fbm(d*5.+uS.zxy,4)+.2);
      float burb = smoothstep(.2,.14,b.x)*step(.72,b.z);
      s.h = .5+.2*(a.z-.5)+.1*hondo+.1*quiebra+.03*fbm(d*12.,3);
      s.col = mix(uM1*uM1*.35, uM1*.8, hondo); s.col = mix(s.col,uM0,.34*velo*velo+.10*a.z); s.col = mix(s.col,vec3(.96,.99,1.),max(quiebra*.9,burb*.35))*vec3(.52,1.,1.02);
      s.rug = mix(.05,.42,max(velo*.5,quiebra)); s.metal = 0.; s.ao = 1.; s.chispa = 1.-.45*quiebra;`,
  },

  // Hierro del espacio: hoyuelos de la caída, dibujo de Widmanstätten y costra quemada.
  meteorito: {
    destello: 0.25, vivo: 3,
    glsl: /* glsl */ `
      vec3 c = celdas(d*2.7+uS+.15*ruido(d*5.+uS)), c2 = celdas(d*6.1+uS.yzx);
      float hoyo = smoothstep(.62,.0,c.x), hoyito = smoothstep(.5,.0,c2.x)*step(.35,c2.z);
      // Tres haces de láminas cruzadas, como en el hierro cortado.
      float lam = 0.; for(int i=0;i<3*UNO;i++){ vec3 e = i==0?normalize(vec3(1.,.3,.2)):i==1?normalize(vec3(-.4,1.,.35)):normalize(vec3(.25,-.5,1.));
        float k = dot(d,e)*17.+uS.x; float f = abs(fract(k)-.5)*2.; float hay = step(.42,azar3(ivec3(int(floor(k)),i,7)).x); lam = max(lam, hay*smoothstep(.55,.85,f)*(.55+.45*azar3(ivec3(int(floor(k)),i,3)).y)); }
      float quemado = smoothstep(-.12,.2, fbm(d*2.2+uS.zxy*1.3,4)+.28*hoyo-.12);
      float borde = smoothstep(.06,.3,quemado)*smoothstep(.62,.36,quemado);
      s.h = .66-.42*hoyo-.12*hoyito+.05*lam*(1.-quemado)+.05*fbm(d*18.,3)*quemado;
      s.col = mix(mix(uM1,uM0,.25+.75*lam), vec3(.035,.03,.03)*(1.+1.2*fbm(d*24.,3)), quemado);
      s.rug = mix(mix(.34,.2,lam),.82,quemado); s.metal = 1.-quemado; s.ao = smoothstep(.05,.6,s.h); s.chispa = borde;`,
  },
};
// Las púas son cristales de verdad, clavados por fuera: debajo llevan la misma costra que los cristales brillantes.
EFECTOS_RECUBRIMIENTO.puas = { ...EFECTOS_RECUBRIMIENTO.drusa!, destello: 0.5 };
