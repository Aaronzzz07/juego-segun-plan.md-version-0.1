// Piezas de las mutaciones. Cada efecto de recubrimiento es un trozo de código que modifica
// la superficie; cada paleta, partícula y sonido se elige por separado en datos/mutaciones.ts.

export interface EfectoRecubrimiento {
  /** Modifica `s` (altura, color, rugosidad, metal, chispa) en la dirección `d`. Colores: uM0, uM1. */
  glsl: string;
  /** Fuerza del brillo especular y de los destellos que se ven al girar la piedra. */
  destello: number;
}

export const EFECTOS_RECUBRIMIENTO: Record<string, EfectoRecubrimiento> = {
  ninguno: { glsl: '', destello: 0 },

  // Costra de cristalitos: cada celda es una punta facetada con su propia inclinación.
  drusa: {
    destello: 1,
    glsl: /* glsl */ `
      float zona = smoothstep(-.34,-.16, fbm(d*1.7+uS*1.3,3) + .16*ruido(d*9.+uS));
      if (zona > .001) {
        // Pirámides facetadas que se empujan unas a otras: gana la más alta en cada punto.
        float h2 = -1., tono = 0.;
        for (int cap=0; cap<2; cap++) {
          float k = cap==0 ? 10.5 : 24.; vec3 p = d*k + (cap==0?uS:uS.yzx); ivec3 c = ivec3(floor(p));
          for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
            ivec3 q=c+ivec3(x,y,z); vec3 r=azar3(q); if (cap==0 && r.z<.32) continue;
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
};
