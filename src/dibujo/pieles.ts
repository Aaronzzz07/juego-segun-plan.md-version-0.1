// Lo que hacen en vivo las pieles más raras. Cada una es un añadido al material de la roca: quien no lo lleva
// sigue usando el programa de siempre, que así no engorda ni tarda más en prepararse.
// `uRara` (0 a 1) es lo que ha asomado la anomalía; para los recubrimientos ya está `cub`.

export interface Piel {
  /** Tras calcular `col`, `rug` y `met`. */
  color?: string;
  /** Tras calcular `normal` (en coordenadas de la cámara). */
  normal?: string;
  /** Al final, con `libre` (roca a la vista), `canto` y `vv0` (hacia la cámara). Suma a totalEmissiveRadiance. */
  luz?: string;
  /** Se puede ver a través. */
  traslucida?: true;
}

export const PIELES: Record<string, Piel> = {
  // El color del nácar depende de desde dónde se mire.
  nacar: {
    luz: /* glsl */ `{ float mu=clamp(dot(normal,vv0),0.,1.); vec3 ir=.5+.5*cos(6.2832*(mu*1.7+t0.a*2.4+dir.y*.5+vec3(0.,.33,.67)));
      totalEmissiveRadiance+=ir*ir*(.05+.55*pow(1.-mu,1.6))*(.3+.7*t1.rgb)*libre*cub; }`,
  },
  // El pelo del terciopelo recoge la luz por los bordes y se oscurece de frente.
  terciopelo: {
    color: 'col*=mix(1.,.62,cub*(1.-capa)*(1.-t2.r));',
    luz: /* glsl */ `{ float mu=clamp(dot(normal,vv0),0.,1.); totalEmissiveRadiance+=(uM0*1.5+.02)*pow(1.-mu,2.)*(.35+.65*t2.b)*(1.-t2.r)*libre*cub; }`,
  },
  // El calor le recorre el cuerpo por debajo de las escamas, como si respirara.
  dragon: {
    luz: /* glsl */ `{ float o=.5+.5*sin(dir.y*5.+dir.x*2.4-uTiempo*1.7+sin(dir.z*4.+uTiempo*.6)), q=t2.a*libre; totalEmissiveRadiance+=uM1*q*q*(.12+2.1*o*o*o)+uM1*canto*(.10+.35*o)*libre*cub; }`,
  },
  // Los signos se encienden por renglones, como si alguien los leyera.
  glifos: {
    luz: /* glsl */ `{ float u=fract(dot(dir,vec3(.22,.95,.2))*.62-uTiempo*.11), lee=smoothstep(.0,.08,u)*smoothstep(.62,.12,u), q=t2.a*libre;
      totalEmissiveRadiance+=uM0*q*q*(.10+2.5*lee*(.75+.25*sin(uTiempo*7.+dir.x*21.+dir.z*17.)))+uM0*canto*.10*libre*cub; }`,
  },
  // Olas que recorren el metal.
  mercurio: {
    normal: /* glsl */ `{ float t=uTiempo; vec3 q=dir*5.2+vec3(0.,t*.35,0.), o=vec3(sin(q.y*1.3+t*1.1+sin(q.z*1.1-t*.6)*1.5),sin(q.z*1.2-t*.9+sin(q.x*1.4+t*.5)*1.5),sin(q.x*1.1+t*.8+sin(q.y*1.2+t*.7)*1.5));
      o+=.45*sin(dir.zxy*17.+o.yzx*2.+t*1.7); normal=normalize(normal+vNM*o*.20*cub*(1.-capa)*(1.-raja)); }`,
    luz: 'totalEmissiveRadiance+=uM0*canto*.35*libre*cub;',
  },
  // La roca desaparece: queda un cerco de luz, como una pompa, y lo que se le ha hecho a golpes.
  invisible: {
    traslucida: true,
    luz: /* glsl */ `{ float mu=clamp(dot(normal,vv0),0.,1.), borde=pow(1.-mu,2.6), ve=cub*(1.-capa*.85)*(1.-raja); vec3 ir=.5+.5*cos(6.2832*(mu*1.3+dir.y*.4+uTiempo*.04+vec3(0.,.33,.67)));
      totalEmissiveRadiance+=mix(uM0,ir,.55)*borde*1.25*ve; diffuseColor.a=mix(1.,clamp(.03+.6*borde+.35*marca,0.,1.),ve); diffuseColor.rgb*=1.-.9*ve; metalnessFactor*=1.-ve; roughnessFactor=mix(roughnessFactor,.12,ve); }`,
  },

  // Anomalías
  camaleon: {
    color: /* glsl */ `{ vec3 q=dir*21.; float poro=.72+.28*smoothstep(.55,.2,length(fract(q)-.5)); vec3 cm=.5+.5*cos(6.2832*(uTiempo*.055+dot(dir,vec3(.35,.7,.25))*.42+.16*t0.a+vec3(0.,.33,.67)));
      float lu=dot(col,vec3(.3,.6,.1)); col=mix(col,cm*cm*(lu*1.7+.07)*poro,uRara*(1.-.45*capa)*(1.-raja)); met*=1.-.7*uRara; }`,
    luz: 'totalEmissiveRadiance+=(.5+.5*cos(6.2832*(uTiempo*.055+.3+vec3(0.,.33,.67))))*canto*.35*uRara;',
  },
  helada: {
    color: /* glsl */ `{ float sube=inverseTransformDirection(normalize(vNormal),viewMatrix).y, f=uRara*(1.-raja)*smoothstep(.30,.85,.55*t0.a+.42*sube+.45*t2.g); col=mix(col,vec3(.70,.86,1.)*(.55+.6*t2.g),f*.88); rug=mix(rug,.45,f); met*=1.-f; col=mix(col,col*vec3(.62,.86,1.15),uRara*.5); }`,
    luz: 'totalEmissiveRadiance+=vec3(.35,.68,1.)*canto*.42*uRara*(.8+.2*sin(uTiempo*1.1+dir.y*5.));',
  },
  // Sin sombra: la luz le llega igual por todas partes.
  sombra: { luz: 'totalEmissiveRadiance+=diffuseColor.rgb*uRara*.62+uAnomalia*canto*.30*uRara;' },
  // Con el tiempo parado se queda sin color, salvo unas esferas de reloj que no avanzan.
  tiempo: {
    color: 'col=mix(col,vec3(dot(col,vec3(.3,.6,.1)))*vec3(1.05,1.,.88),uRara*.82);',
    luz: /* glsl */ `{ float a=atan(dir.z,dir.x)/6.2832, h=asin(clamp(dir.y,-1.,1.)); float aro=smoothstep(.010,.002,abs(abs(h)-.62)), raya=smoothstep(.016,.006,abs(fract(a*12.)-.5)*.5*cos(h))*step(abs(abs(h)-.55),.055), fina=smoothstep(.008,.003,abs(fract(a*60.)-.5)*.1*cos(h))*step(abs(abs(h)-.585),.022);
      totalEmissiveRadiance+=uAnomalia*uRara*(aro*.35+raya*.5+fina*.2+canto*.35)*(1.-raja); }`,
  },
};
