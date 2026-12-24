// Los recubrimientos de la 0.7.4. Mismas reglas que en efectos.ts: cada uno modifica `s` en la dirección `d`.
// Al hornear, `uFractura` apunta hacia arriba tal como descansa la piedra: por ahí chorrea la cera y sube el humo.
import type { EfectoRecubrimiento } from './efectos.ts';

/** Dos direcciones tumbadas sobre la superficie. */
const TANGENTES = 'vec3 t1=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))), t2=cross(d,t1);';
/** Altura (de -1,57 a 1,57) y vuelta (de 0 a 1) alrededor del eje de la piedra. */
const VUELTA = `vec3 A=uFractura, e1=normalize(cross(A,abs(A.y)<.9?vec3(0,1,0):vec3(1,0,0))), e2=cross(A,e1);
      float lat=asin(clamp(dot(d,A),-1.,1.)), g=atan(dot(d,e2),dot(d,e1))/6.2832+.5;`;

export const EFECTOS_MAS: Record<string, EfectoRecubrimiento> = {
  // Hollín que ha lamido la piedra hacia arriba, con el canto tostado.
  humo: {
    destello: 0.2,
    glsl: /* glsl */ `
      float alto = dot(d,uFractura); vec3 q = (d-uFractura*alto*.62)*2.5+uS; q += .6*vec3(ruido(q*1.2),ruido(q*1.2+17.),ruido(q*1.2+39.));
      float n = fbm(q*1.3,4), hebra = 1.-abs(ruido(q*3.4+9.)); hebra *= hebra;
      float negro = smoothstep(-.34,.26,n+.30*alto+.34*(hebra-.55)), canto = smoothstep(.02,.45,negro)*smoothstep(1.,.5,negro);
      s.col = mix(s.col*.75, uM0*(.45+.55*hebra), .3+.6*canto); s.col = mix(s.col, uM1*(.7+1.9*hebra*hebra)+uM0*.10*hebra*hebra*hebra, negro*.94);
      s.h += .05*hebra*negro; s.rug = mix(s.rug,.40+.2*(1.-hebra),negro); s.chispa = negro*hebra*.35;`,
  },

  // Cubitos de sal de dos tamaños, con escalones por dentro, sobre una costra blanca.
  sal: {
    destello: 0.6,
    glsl: /* glsl */ `
      float zona = smoothstep(-.36,-.14, fbm(d*1.9+uS*1.1,3)+.1*ruido(d*8.+uS)); ${TANGENTES}
      float h2 = .0, tono = .5, dentro = 0.;
      for (int cap=0; cap<2*UNO; cap++) {
        float k = cap==0 ? 7. : 16.; vec3 p = d*k + (cap==0?uS:uS.yzx); ivec3 c = ivec3(floor(p));
        for (int n=0; n<27*UNO; n++) {
          ivec3 q = c+ivec3(n/9-1,(n/3)%3-1,n%3-1); vec3 r = azar3(q); if (r.z<(cap==0?.5:.2)) continue;
          vec3 o = p-(vec3(q)+r); float a = r.x*17., m; vec2 e = vec2(dot(o,t1),dot(o,t2)), u = vec2(cos(a),sin(a)); e = vec2(dot(e,u),dot(e,vec2(-u.y,u.x))); m = max(abs(e.x),abs(e.y));
          float lado = (cap==0?.50:.44)*(.62+.5*r.y), v = (cap==0?1.:.5)*(.55+.55*r.x)+dot(e,r.yx-.5)*.8-abs(dot(o,d))*.75-.10*step(.5,fract(m/lado*2.6))*step(m,lado*.8)-3.*smoothstep(lado,lado+.07,m);
          if (v>h2) { h2 = v; tono = r.z; dentro = 1.; }
        }
      }
      float polvo = .5+.5*fbm(d*24.+uS,3);
      s.h = mix(s.h, .12+.85*h2+.05*polvo, zona); s.col = mix(s.col, mix(mix(uM1*.62,uM0*.8,polvo), mix(uM1*.8,uM0,smoothstep(.05,.85,h2))*(.62+.45*tono), dentro), zona*.96);
      s.rug = mix(s.rug, mix(.85,.36,dentro), zona); s.ao = mix(s.ao, smoothstep(-.25,.4,h2), zona); s.chispa = zona*dentro*.7;`,
  },

  // Barro de alfarero: placas que se han cuarteado al secarse, con los bordes levantados y surcos de dedos.
  arcilla: {
    destello: 0,
    glsl: /* glsl */ `
      vec3 w = d*2.5+uS+.26*vec3(ruido(d*3.+uS),ruido(d*3.+uS+9.),ruido(d*3.+uS+21.)), c = celdas(w); float j = c.y-c.x;
      float raja = smoothstep(.085,.02,j+.02*ruido(d*22.)), labio = smoothstep(.36,.09,j)*(1.-raja);
      float a = dot(d,uEje)*8.+2.4*fbm(d*1.6+uS.zxy,3), dedo = .5+.5*sin(a*6.283/2.1), grano = fbm(d*30.+uS,2);
      s.h = .46+.20*labio+.12*(c.z-.5)+.10*dedo*(1.-labio)+.04*grano-.46*raja;
      s.col = mix(uM0*(.58+.34*c.z+.22*dedo), uM0*1.2+.03, labio*.75)*(.94+.3*grano); s.col = mix(s.col, uM1*.35, raja);
      s.rug = mix(.5+.25*c.z,.96,max(raja,labio*.8)); s.ao = 1.-.6*raja;`,
  },

  // Ceniza posada en copos: debajo aún queda alguna brasa.
  ceniza: {
    destello: 0, vivo: 1, viva: '#ff5216',
    glsl: /* glsl */ `
      float alto = dot(d,uFractura), monton = fbm(d*2.3+uS*1.2,4), fino = fbm(d*24.+uS,3), zona = smoothstep(-.42,-.06,monton+.36*alto);
      vec3 c = celdas(d*10.+uS.yzx+.5*ruido(d*7.+uS)); float copo = smoothstep(.5,.34,c.x)*step(.4,c.z);
      s.h = mix(s.h-.06, .52+.24*monton+.05*fino+.10*copo*c.z, zona);
      s.col = mix(s.col*vec3(.24,.21,.20), mix(uM1,uM0,smoothstep(-.3,.4,monton+.6*fino+.45*copo*(c.z-.5)))*(.88+.2*copo), zona*.96);
      s.rug = 1.; s.ao = mix(s.ao, smoothstep(.2,.62,s.h), zona);
      s.chispa = .8*smoothstep(.075,.0,abs(ruido(d*4.6+uS.zxy)))*(1.-zona);`,
  },

  // Rayas pintadas, que se tuercen y se parten como en una piel.
  rayas: {
    destello: 0.12,
    glsl: /* glsl */ `
      float a = dot(d,uEje)*4.4+1.5*fbm(d*1.25+uS,3)+.5*ruido(d*2.9+uS.zxy), f = abs(fract(a)-.5)*2., corte = .5+.55*ruido(d*2.1+uS.yzx);
      float r = smoothstep(corte-.05,corte+.05,f+.07*ruido(d*26.+uS)), pelo = fbm(d*vec3(16.,40.,16.)+uS,2);
      s.h = mix(s.h,.5,.5)+.07*r; s.col = mix(uM0*(.82+.4*pelo), uM1*(1.+.9*pelo), r); s.rug = mix(.6,.34,r); s.ao = mix(s.ao,1.,.5);`,
  },

  // Dunas: ondas con una ladera tendida y otra corta, y granos que brillan.
  arena: {
    destello: 0.7,
    glsl: /* glsl */ `
      float def = fbm(d*1.7+uS,3), a = dot(d,uEje)*4.6+2.1*def+.35*ruido(d*5.+uS.zxy), u = fract(a), cresta = u<.72 ? u/.72 : (1.-u)/.28, duna = .5+.5*fbm(d*1.3+uS.yzx,3);
      vec3 gr = azar3(ivec3(floor(d*150.))); float fino = fbm(d*42.+uS,2);
      s.h = .24+.26*duna+.30*cresta+.05*fino+.03*gr.x;
      s.col = mix(uM1, uM0, smoothstep(.0,1.,cresta*.75+.35*duna-.05))*(.80+.34*gr.x+.25*fino); s.rug = .96; s.ao = smoothstep(.0,.55,s.h); s.chispa = step(.93,gr.y);`,
  },

  // Cera derretida: cubre lo alto y baja en goterones que acaban en gota.
  cera: {
    destello: 0.1,
    glsl: /* glsl */ `
      ${VUELTA} float alto = sin(lat), m = 0., tibio = 0.;
      for (int i=0; i<3*UNO; i++) {
        float n = i==0?9.:i==1?14.:23., x = g*n+float(i)*.37+.10*sin(lat*4.+float(i)*2.), u = fract(x)-.5; vec3 r = azar3(ivec3(int(mod(floor(x),n)),i,int(uS.x)));
        float fin = mix(.62,-.92,r.x*(i==2?.75:1.)), an = .25+.16*r.y, y = alto-fin, gordo = 1.+.35*smoothstep(.22,.0,y); an *= gordo;
        float cuerpo = sqrt(max(0.,1.-pow(u/an,2.)))*smoothstep(-.055,.015,y); vec2 q = vec2(u*6.283/n*cos(lat)*2.4,y-.02); float gota = sqrt(max(0.,1.-dot(q,q)*46.));
        float k = max(cuerpo*(.62+.22*gordo),gota)*(i==0?1.:i==1?.86:.7); if (k>m) { m = k; tibio = r.z; }
      }
      m = max(m, .82*smoothstep(.42,.66,alto+.12*ruido(d*3.+uS))); float zona = smoothstep(.06,.26,m);
      s.h = mix(s.h*.62, .40+.5*m, zona); s.col = mix(s.col*.85, mix(uM1,uM0,smoothstep(.12,.95,m))*(.9+.16*tibio), zona); s.rug = mix(s.rug,.17,zona); s.ao = mix(s.ao*(.55+.45*smoothstep(.0,.06,m)),1.,zona); s.chispa = 0.;`,
  },

  // Coral de estrellas: copas con sus tabiques, pegadas unas a otras.
  coral: {
    destello: 0,
    glsl: /* glsl */ `
      float zona = smoothstep(-.40,-.26, fbm(d*1.6+uS*1.3,3)+.08*ruido(d*13.+uS)); ${TANGENTES}
      vec3 p = d*5.6+uS, o = vec3(0.); ivec3 c = ivec3(floor(p)); float a = 9., b = 9., id = 0.;
      for (int n=0; n<27*UNO; n++) { ivec3 q = c+ivec3(n/9-1,(n/3)%3-1,n%3-1); vec3 r = azar3(q), v = vec3(q)+.15+.7*r-p; float D = dot(v,v); if (D<a) { b = a; a = D; o = v; id = r.z; } else if (D<b) b = D; }
      a = sqrt(a); float j = sqrt(b)-a, an = atan(dot(o,t2),dot(o,t1)), tab = pow(.5+.5*cos(an*(id>.5?14.:11.)+id*9.),1.5);
      float muro = smoothstep(.30,.06,j), hoyo = smoothstep(.46,.1,a), radios = tab*smoothstep(.06,.2,a)*(1.-muro);
      float alto = .30+.52*muro+.30*radios-.22*hoyo+.26*smoothstep(.13,.04,a);
      s.h = mix(s.h*.7, .12+alto, zona); s.col = mix(s.col*.8, mix(uM1*.55,uM0,smoothstep(.12,.8,alto))*(.84+.3*id), zona); s.rug = mix(s.rug,.86,zona); s.ao = mix(s.ao, smoothstep(-.02,.6,alto), zona);`,
  },

  // Chapa de cobre batida a martillo, con cardenillo en lo hondo.
  cobre: {
    destello: 0.3,
    glsl: /* glsl */ `
      vec3 c = celdas(d*4.6+uS+.12*ruido(d*4.+uS)); float j = c.y-c.x, golpe = c.x*c.x, fino = fbm(d*17.+uS,3);
      float verde = smoothstep(-.02,.26, fbm(d*2.1+uS.yzx,4)+.16*smoothstep(.2,.0,j)-.12*dot(d,uFractura)+.25*fino), halo = smoothstep(.0,.35,verde)*smoothstep(1.,.5,verde);
      s.h = .30+.62*golpe+.05*fino*verde; s.col = mix(uM0*(.74+.34*c.z), uM0*vec3(.42,.26,.2), halo*.8); s.col = mix(s.col, uM1*(.62+.75*fino+.25*c.z), verde*.95);
      s.rug = mix(.22+.12*c.z,.9,verde); s.metal = 1.-verde*.95; s.ao = 1.-.3*smoothstep(.12,.0,j); s.chispa = (1.-verde)*.3;`,
  },

  // Nácar: capas finísimas que se pliegan, cada una de su color.
  nacar: {
    destello: 0.15,
    glsl: /* glsl */ `
      vec3 w = d*1.35+uS; w += .5*vec3(ruido(w*1.3),ruido(w*1.3+17.),ruido(w*1.3+39.)); float n = fbm(w*1.2,3), l = n*11., paso = fract(l), hoja = floor(l);
      vec3 ir = .5+.5*cos(6.2832*(n*2.6+.10*hoja+vec3(.0,.33,.67)));
      s.h = .46+.55*n+.045*smoothstep(.0,.9,paso); s.col = mix(uM1,uM0,smoothstep(-.4,.4,n))*mix(vec3(1.),.45+.95*ir,.55)*(.93+.07*smoothstep(.0,.12,paso));
      s.rug = .34; s.metal = .06; s.ao = 1.; s.chispa = .4;`,
  },

  // Lava enfriada en cuerdas: arcos que se empujan unos a otros y, entre ellos, un resto de fuego.
  'lava-seca': {
    destello: 0, vivo: 1,
    glsl: /* glsl */ `
      vec3 w = d*1.7+uS; w += .42*vec3(ruido(w*1.2),ruido(w*1.2+17.),ruido(w*1.2+39.)); vec3 c = celdas(w); float j = c.y-c.x;
      float a = c.x*21.+2.6*ruido(d*3.6+uS.zxy)+c.z*6.28, cuerda = pow(abs(cos(a*.5)),.7), poro = fbm(d*28.+uS,3), boca = smoothstep(.09,.0,j);
      s.h = .22+.34*smoothstep(.0,.55,j)+.30*cuerda*smoothstep(.02,.2,j)+.04*poro-.12*boca;
      s.col = mix(uM1*.55, vec3(.23,.22,.24), .75*cuerda*cuerda*(.55+.45*c.z)+.35*poro); s.rug = mix(.86,.46,cuerda); s.ao = smoothstep(.02,.55,s.h);
      s.chispa = .62*boca*smoothstep(-.12,.3,ruido(d*2.4+uS.yzx));`,
  },

  // Terciopelo acolchado: almohadillas, pliegues y un botón dorado donde se juntan tres.
  terciopelo: {
    destello: 0.35,
    glsl: /* glsl */ `
      vec3 p = d*3.7+uS; ivec3 c = ivec3(floor(p)); float a = 9., b = 9., e = 9., id = 0.;
      for (int n=0; n<27*UNO; n++) { ivec3 q = c+ivec3(n/9-1,(n/3)%3-1,n%3-1); vec3 r = azar3(q), v = vec3(q)+.28+.44*r-p; float D = dot(v,v); if (D<a) { e = b; b = a; a = D; id = r.z; } else if (D<b) { e = b; b = D; } else if (D<e) e = D; }
      a = sqrt(a); b = sqrt(b); e = sqrt(e); float j = b-a, bulto = pow(smoothstep(.0,.62,j),.55), boton = smoothstep(.088,.072,e-a), cupula = smoothstep(.09,.0,e-a), pelo = fbm(d*vec3(44.,44.,44.)+uS,2);
      s.h = mix(.16+.62*bulto+.03*pelo, .42+.3*cupula, boton); s.col = mix(mix(uM1*.5,uM0,.18+.72*bulto)*(.86+.5*pelo), vec3(1.,.70,.28), boton);
      s.rug = mix(1.,.24,boton); s.metal = boton; s.ao = mix(smoothstep(-.1,.55,bulto),1.,boton); s.chispa = boton;`,
  },

  // Escamas que montan unas sobre otras, con quilla y el borde encendido.
  dragon: {
    destello: 0.5,
    glsl: /* glsl */ `
      ${VUELTA} float f = lat/.152, U = 0., V = 0., E = 1., id = .5;
      for (int i=0; i<3*UNO; i++) {
        float fila = floor(f)+float(i), v = (fila+1.-f)/2.05, n = max(4.,floor(cos((fila+.2)*.152)*34.)), x = g*n+.5*mod(fila,2.), u = (fract(x)-.5)*2., an = v<.42?1.04:sqrt(max(0.,1.-pow((v-.42)/.58,2.)));
        if (v<1. && abs(u)<an) { U = u; V = v; E = an-abs(u); id = azar3(ivec3(int(mod(floor(x),n)),int(fila),5)).x; }
      }
      float quilla = smoothstep(.30,.0,abs(U)), filo = smoothstep(.22,.03,min(E,1.-V+.02))*step(.3,V), grano = fbm(d*21.+uS,2);
      s.h = .22+.44*V+.16*quilla*(.4+V)-.20*pow(abs(U),3.)+.04*grano;
      s.col = mix(uM0*.16, uM0*(.62+.5*id), smoothstep(.12,.85,V+.25*grano)); s.col = mix(s.col, mix(uM0,uM1,.6), .7*filo+.16*quilla*V);
      s.rug = .24+.18*id; s.metal = .5; s.ao = smoothstep(.12,.48,V+.12); s.chispa = smoothstep(.36,.16,V)*.95+.35*filo;`,
  },

  // Renglones de signos grabados y rellenos de oro.
  glifos: {
    destello: 0.45,
    glsl: /* glsl */ `
      ${VUELTA} float f = lat/.25+.5, fila = floor(f), n = max(3.,floor(6.283*cos(fila*.25)/.235)), x = g*n, k = floor(x); vec2 q = (vec2(fract(x),fract(f))-.5)*2.75;
      vec3 r = azar3(ivec3(int(k),int(fila)+20,int(uS.x))); int cual = int(r.x*9.); if (r.y>.5) q.x = -q.x; float t = 9.;
      if (cual==0) { t = min(abs(length(q*vec2(1.,1.7)+vec2(0.,-.25))-.78),length(q-vec2(0.,.14))-.2); t = min(t,max(abs(q.x*.8+q.y+.62),abs(q.x-.3)-.4)); }
      else if (cual==1) t = min(abs(length(q)-.72),length(q)-.24);
      else if (cual==2) { float z = abs(fract(q.x*1.6)-.5)*.5; t = min(min(abs(q.y-.5+z),abs(q.y+.05+z)),abs(q.y+.6+z)); t = max(t,abs(q.x)-.92); }
      else if (cual==3) { t = max(abs(q.x+.12),abs(q.y)-.9); t = min(t,max(abs(fract((q.y-q.x)*2.)-.5)*.5-.02,max(abs(q.y-q.x-.1)-.75,max(-q.x-.12,q.x-.5)))); }
      else if (cual==4) { t = abs(length((q-vec2(0.,.48))*vec2(1.25,1.))-.32); t = min(t,min(max(abs(q.x),abs(q.y+.38)-.52),max(abs(q.y-.02),abs(q.x)-.52))); }
      else if (cual==5) { t = abs(max(abs(q.x)*.9+q.y*.55-.42,-q.y-.62)); t = min(t,max(abs(q.y+.92),abs(q.x)-.85)); }
      else if (cual==6) { t = max(abs(q.x-.32*sin(q.y*4.6))*.75,abs(q.y)-.72); t = min(t,length((q-vec2(-.05,.82))*vec2(.8,1.2))-.2); }
      else if (cual==7) { t = min(abs(length(q*vec2(1.35,1.))-.62),max(abs(q.x),abs(q.y)-.6)); t = min(t,max(abs(abs(q.y)-.25-.3*abs(q.x)),abs(abs(q.x)-.68)-.26)); }
      else { t = max(abs(abs(q.x)-.42),abs(q.y)-.8); t = min(t,max(abs(q.y-.82),abs(q.x)-.72)); t = min(t,length(q+vec2(0.,.2))-.17); }
      float desgaste = fbm(d*2.6+uS,4), fino = fbm(d*22.+uS,3), signo = smoothstep(.115,.075,t+.05*fino)*smoothstep(-.46,-.24,desgaste), raya = smoothstep(.055,.03,(.5-abs(fract(f)-.5)))*smoothstep(-.4,-.15,desgaste);
      float liso = smoothstep(-.5,-.2,desgaste); s.h = mix(s.h,.55+.05*fino+.05*desgaste,liso)-.16*signo-.2*raya;
      s.col = mix(s.col, uM1*(.72+.7*fino+.25*desgaste), liso*.94); s.col = mix(s.col*(1.-.45*raya), uM0, signo);
      s.rug = mix(mix(s.rug,.62,liso),.24,signo); s.metal = signo; s.ao = mix(1.,.6,raya); s.chispa = signo;`,
  },

  // Metal líquido: casi un espejo. Las olas se las pone en vivo su piel.
  mercurio: {
    destello: 0,
    glsl: /* glsl */ `
      float n = fbm(d*1.5+uS,3), gota = smoothstep(.34,.0,celdas(d*3.1+uS.yzx).x); s.h = .40+.30*n+.24*gota*gota;
      s.col = mix(uM1,uM0,.55+.6*n); s.rug = .045; s.metal = 1.; s.ao = 1.; s.chispa = 0.;`,
  },

  // La roca de siempre: lo de no verse se lo pone su piel.
  invisible: { destello: 0, glsl: '' },
};
