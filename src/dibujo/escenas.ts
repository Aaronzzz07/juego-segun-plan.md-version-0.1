// La escena propia de cada mutación muy rara o casi imposible: lo que ocupa todo el fondo cuando aparece.
// Cada una es un programa aparte, que solo se prepara si esa piedra la lleva. Añadir otra es añadir una entrada.
import * as THREE from 'three';
import { GLSL_RUIDO, enrollado } from './ruido.ts';

/** Estrellas o motas de luz repartidas. */
const CAMPO = /* glsl */ `
vec3 campo(vec2 p, float esc, float dens, int capa){ vec2 q=p*esc; ivec2 c=ivec2(floor(q)); vec2 f=fract(q); vec3 r=azar3(ivec3(c,capa)); float d=length(f-(r.xy*.7+.15))/esc, m=pow(fract(r.z*91.7),4.);
  return step(1.-dens,r.z)*mix(vec3(.7,.83,1.),vec3(1.,.84,.68),r.y)*(.22+2.6*m)*(.7+.3*sin(uT*(.8+3.*r.x)+r.y*40.))*exp(-d*d*(2900.-2100.*m)); }
float tramo(vec2 p, vec2 a, vec2 b, float r1, float r2){ vec2 e=b-a, q=p-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*h)-mix(r1,r2,h); }`;

/**
 * `p` es el sitio en el fondo y `w`, lo mismo contado desde detrás de la piedra. `uV`: hasta dónde se ve (medio ancho, arriba)
 * y lo que tapa la piedra. `uH`: centro y medio lado del hueco libre más grande: encima de la piedra en un móvil y a un lado
 * en un monitor. Ahí va lo que cuenta la historia. `uS`: segundos desde que entró.
 */
const RECETAS: Record<string, string> = {
  // La guarida: una pared de escamas que respira brasas y un ojo que se abre y mira.
  dragon: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  vec2 g=w*1.35+vec2(.12*sin(uT*.5+w.y),.10*sin(uT*.5)), c0=vec2(0.); float d=9., f=floor(g.y*2.);
  for(int i=1;i>=0;i--){ float k=f+float(i), m=.5*mod(k,2.); vec2 o=vec2(floor(g.x-m)+.5+m,k*.5+.12); float l=length((g-o)*vec2(1.,.86)); if(d>1.&&l<.60){ d=l/.60; c0=o; } }
  d=min(d,1.); vec3 z=azar3(ivec3(floor(c0*4.),1)); vec2 n=(g-c0)/.6; float luz=.5-.5*n.y, brasa=.55+.45*sin(uT*.9+c0.y*.8);
  vec3 c=uC0*uC0*(.05+.42*luz*luz+.26*z.x*luz)*(.5+.7*z.y)+uC1*.30*smoothstep(.62,.95,d)*luz*smoothstep(1.,.95,d);
  c*=smoothstep(7.5,1.,length(w*vec2(.8,1.))); c+=uC1*uC1*smoothstep(.93,1.,d)*brasa*.55*exp(-abs(w.y+1.)*.35);
  vec2 e=(w-uH.xy)/(uH.z*.60); float b=fract(uT*.115), abre=smoothstep(.5,2.1,uS)*(1.-smoothstep(0.,.02,b)*smoothstep(.06,.032,b)), X=e.x/1.75, al=max(0.,1.-X*X), sup=.86*al*abre+.01, inf=-.56*al*abre-.01;
  float sale=max(e.y-sup,inf-e.y), piel=smoothstep(.55,.0,sale)*smoothstep(1.5,.9,abs(X)); c=mix(c,uC0*uC0*(.05+.22*smoothstep(.5,.02,sale)*(.6+.4*sin(sale*34.))),piel*.92); c+=uC1*smoothstep(.10,.0,abs(sale))*.35*step(abs(X),1.05);
  if(sale<0.&&abs(X)<1.){ vec2 q=e-vec2(.42*sin(uT*.31)+.10*sin(uT*.83),.10+.06*sin(uT*.5)); float r=length(q), an=atan(q.y,q.x), h=ruido(vec3(cos(an)*6.,sin(an)*6.,r*3.-uT*.08));
    vec3 iris=mix(vec3(1.,.93,.55),uC1*1.1,smoothstep(.12,.62,r+.14*h))*(.55+.75*smoothstep(-.35,.5,h))*smoothstep(.84,.70,r); float raja=.085+.05*sin(uT*.6)+.02*sin(uT*2.3); iris*=smoothstep(raja*max(.0,1.-q.y*q.y*2.1)-.01,raja*max(.0,1.-q.y*q.y*2.1)+.05,abs(q.x));
    vec3 ojo=mix(uC1*.10,iris*1.5,step(r,.84))*(.35+.65*smoothstep(.0,.35,-sale)*smoothstep(sup,sup-.5,e.y)); ojo+=vec3(1.)*smoothstep(.11,.03,length(e-vec2(-.34,.30)))*1.2*abre; c=ojo; }
  return c+uC1*campo(p+vec2(.25*sin(p.y*1.5+uT),-uT*.8),1.6,.4,17)*1.3*smoothstep(4.,-2.,w.y); }`,

  // El templo: columnas, un sol grabado y signos que se van encendiendo.
  glifos: /* glsl */ `
float signo(vec2 f, float n){
  float d=9.;
  if(n<1.){ d=abs(length((f-vec2(0.,.19))*vec2(1.25,1.))-.13)-.030; d=min(d,max(abs(f.x)-.032,abs(f.y+.17)-.23)); d=min(d,max(abs(f.y-.02)-.032,abs(f.x)-.19)); }
  else if(n<2.){ float x=f.x/.34, a=.17*(1.-x*x); d=abs(abs(f.y-.06)-a)-.022; d=max(d,abs(f.x)-.36); d=min(d,length(f-vec2(0.,.06))-.085); d=min(d,tramo(f,vec2(.02,-.08),vec2(-.06,-.34),.026,.018)); d=min(d,tramo(f,vec2(.10,-.08),vec2(.30,-.27),.024,.018)); }
  else if(n<3.){ float t=abs(fract(f.x*4.)-.5)*.17-.04; for(int i=0;i<3;i++) d=min(d,abs(f.y-.2+float(i)*.2-t)-.024); d=max(d,abs(f.x)-.37); }
  else if(n<4.){ float r=length(f); d=min(abs(r-.26)-.028,r-.075); }
  else if(n<5.){ d=abs(length((f-vec2(.02,.08))*vec2(2.5,1.))-.29)-.030; d=min(d,max(abs(f.x-.02+.05*f.y)-.02,abs(f.y+.10)-.30)); }
  else if(n<6.){ d=length((f-vec2(-.02,-.06))*vec2(.82,1.25))-.17; d=min(d,length(f-vec2(.10,.19))-.10); d=min(d,tramo(f,vec2(.18,.19),vec2(.28,.14),.03,.004)); d=min(d,tramo(f,vec2(-.14,-.10),vec2(-.34,-.30),.05,.02)); d=min(d,max(min(abs(f.x-.02),abs(f.x-.11))-.017,abs(f.y+.27)-.10)); d=min(d,max(abs(f.y+.36)-.018,abs(f.x-.09)-.14)); }
  else if(n<7.){ d=max(abs(f.x)*.9+f.y*.55-.16,-f.y-.28); d=max(d,-(max(abs(f.x)*.9+f.y*.55-.09,-f.y-.21))); }
  else { d=length((f+vec2(0.,.05))*vec2(1.15,.9))-.20; d=min(d,length(f-vec2(0.,.21))-.09); d=max(d,.014-abs(f.x)); for(int i=0;i<3;i++) d=min(d,tramo(vec2(abs(f.x),f.y),vec2(.15,.08-float(i)*.13),vec2(.31,.15-float(i)*.17),.018,.014)); }
  return smoothstep(.018,-.010,d); }
vec3 escena(vec2 p, vec2 w){
  float col=abs(w.x)-max(uV.z+.75,uV.x+.15), fuste=smoothstep(1.02,.98,abs(col)), nx=clamp(col,-1.,1.);
  vec2 q=w; q.y-=.15; float ancho=.92; if(fuste>.5){ q.x=asin(nx)*1.05; ancho=.70; } q/=ancho; ivec2 k=ivec2(floor(q+vec2(.5,0.))); vec2 f=vec2(fract(q.x+.5)-.5,fract(q.y)-.5); vec3 z=azar3(ivec3(k,fuste>.5?int(sign(w.x))+4:2));
  float grano=ruido(vec3(p*5.,1.)), pared=.5+.18*grano+.12*ruido(vec3(p*1.3,4.)); float juntas=smoothstep(.02,.0,abs(abs(f.x)-.5)*ancho)*.8;
  float haz=exp(-pow((w.x+.30*w.y-1.1-uH.x)*.62,2.))*1.1+exp(-pow((w.x+.30*w.y+2.6)*1.1,2.))*.5;
  vec3 piedra=uC1*(.10+.30*haz)*pared*2.; if(fuste>.5) piedra*=(.25+1.1*sqrt(max(0.,1.-nx*nx))*smoothstep(1.3,-.9,nx*sign(w.x)))*1.2; else piedra*=.72*(1.-.75*smoothstep(.75,.0,abs(col)-1.));
  vec2 s=(w-uH.xy)/(uH.z*.54); float R=length(s), sol=smoothstep(.84,.80,R), corona=0.; bool cara=fuste<.5&&R<1.55;
  float m=cara?0.:signo(f*1.12,floor(z.x*7.99)); float turno=smoothstep(.55,1.,sin(float(k.y)*.55+uT*.55+z.y*2.5))*smoothstep(0.,2.5,uS+w.y*.4-.5), prende=.16+1.15*turno;
  vec3 c=piedra*(1.-.75*m)*(1.-.5*juntas)+uC0*m*prende*.75;
  if(fuste<.5){ float an=atan(s.x,s.y), ra=abs(fract(an*2.5465+.5)-.5); corona=smoothstep(.16,.10,ra)*smoothstep(.96,1.0,R)*smoothstep(1.46,1.40,R); float late=.75+.25*sin(uT*1.1); c+=uC0*(sol*(.62+.3*smoothstep(.8,.2,R))+corona*.6)*late*smoothstep(.2,1.6,uS); c+=uC0*uC0*.35*exp(-max(0.,R-.8)*1.5)*late; }
  float dst=pow(max(0.,ruido(vec3(p*vec2(1.2,.5)+vec2(0.,uT*.12),uT*.1))+.3),2.); return c+uC0*haz*dst*.10+uC0*campo(p+vec2(uT*.05,uT*.10),2.2,.4,7)*haz*.8; }`,

  // Un mar de metal que ondea despacio alrededor de la piedra.
  mercurio: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  float r=length(w); vec2 q=w*.62, g=vec2(0.); for(int i=0;i<7;i++){ float f=float(i), a=f*2.399+.6, k=.75+f*.33; vec2 d=vec2(cos(a),sin(a)); float ph=dot(q,d)*k*1.7+uT*(.22+.06*f)+f*1.7; g+=d*cos(ph)*(.62-.05*f); q+=vec2(-d.y,d.x)*sin(ph)*.16; }
  g+=w/(r+.2)*cos(r*4.6-uT*2.1)*exp(-r*.34)*.75*smoothstep(0.,1.5,uS); vec3 N=normalize(vec3(-g*.85,1.)), R=reflect(vec3(0.,0.,-1.),N); float y=R.y, x=R.x;
  float banda=smoothstep(.10,.22,y)*smoothstep(.62,.38,y)+.75*smoothstep(-.30,-.38,y)*smoothstep(-.62,-.50,y)+.6*smoothstep(.45,.55,x)*smoothstep(.85,.7,x), claro=.5+.5*y;
  vec3 c=mix(uC1*.10,uC0*.34,claro*claro)+uC0*banda*.62+mix(vec3(.5,.6,.9),vec3(1.,.8,.6),x*.5+.5)*pow(max(0.,dot(R,normalize(vec3(-.35,.62,.70)))),40.)*1.3;
  return c*(.16+.84*smoothstep(9.,2.,r*(1.+.25*smoothstep(-1.,-4.,w.y))))*1.15*mix(1.,.34,smoothstep(uV.y-2.2,uV.y-.5,w.y)); }`,

  // Lo invisible se delata por la luz: un rayo blanco entra y sale hecho colores.
  invisible: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  float r=length(w), an=atan(w.y,w.x), entra=smoothstep(.3,1.3,uS), abre=smoothstep(1.,2.6,uS); vec3 c=vec3(.006,.008,.016)+campo(p,2.2,.25,3)*.35; float humo=.62+.5*ruido(vec3(p*.7+vec2(uT*.05,0.),uT*.09))+.2*ruido(vec3(p*2.4,uT*.14));
  vec2 d=normalize(vec2(-.26,1.)); float a=dot(w,d), e=abs(dot(w,vec2(-d.y,d.x))); float rayo=(exp(-e*e*900.)*1.5+exp(-e*e*70.)*.42+exp(-e*3.)*.07)*smoothstep(.0,.6,a)*step(5.2-9.*entra,a); c+=vec3(1.,.98,.94)*rayo*humo;
  for(int i=0;i<6;i++){ vec3 z=azar3(ivec3(i,3,8)); float dir=(i==0?-.62:i==1?-2.55:float(i)*1.0472+.35*z.x)+.10*sin(uT*(.13+.1*z.y)+z.z*6.), gordo=(i<2?.42:.16+.12*z.y)*abre+.001, u=an-dir; u-=6.28319*floor(u/6.28319+.5); u=u/gordo+.5;
    if(u>0.&&u<1.){ vec3 h=clamp(abs(mod(u*5.1+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); h=h*h*(3.-2.*h); c+=h*sin(u*3.1416)*(i<2?.95:.38)*humo*exp(-max(0.,r-1.)*.16)*smoothstep(.4,1.4,r)*abre; } }
  float ca=pow(max(0.,1.-abs(ruido(vec3(w*1.15,uT*.12)))*2.2),9.); c+=(.5+.5*cos(6.2832*(r*.23-uT*.04+vec3(0.,.33,.67))))*ca*exp(-r*.42)*.55*abre; return c; }`,

  // El fondo del lago: columnas hundidas, haces de luz, algas y peces.
  agua: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  float y=w.y, ho=smoothstep(-3.2,uV.y+.6,y); vec3 c=mix(uC1*uC1*.14+uC0*uC1*.05,uC0*uC1*1.05,ho*ho); vec2 s=vec2(w.x+1.4,uV.y+3.6-y); float an=s.x/s.y; float rayo=smoothstep(-.1,.6,ruido(vec3(an*7.,uT*.10,1.))+.5*ruido(vec3(an*17.,uT*.16,4.)));
  c+=uC0*rayo*ho*ho*.60; float on=ruido(vec3(p*vec2(.9,2.3)+vec2(0.,uT*.1),uT*.32)); c+=uC2*pow(max(0.,1.-abs(on)*2.6),7.)*smoothstep(uV.y-1.9,uV.y+.9,y)*.8;
  for(int i=0;i<5;i++){ vec3 z=azar3(ivec3(i,2,5)); float x0=(i==0?-uV.z-.15:i==1?uV.z+.1:i==2?-uV.z-2.1:i==3?uV.z+2.3:uV.z+4.4), alto=(i==0?uV.y-.9:i==1?uV.y-2.:1.+2.6*z.x), t=.05*(z.y-.5)*4., xx=w.x-x0-t*(y+2.); float fuste=.34*(1.-.02*y), arr=alto+.10*sin(xx*9.+z.z*9.)*step(.5,z.z), capi=step(z.z,.55)*step(abs(y-alto+.10),.12)*.13; float den=smoothstep(.03,.0,abs(xx)-fuste-capi)*step(y,arr); float est=.55+.45*cos(xx/fuste*14.); vec3 co=mix(uC1*uC1*.14,uC0*uC1*.95,smoothstep(.5,-.6,xx/fuste))*est*(.45+.9*rayo*ho)+uC0*.025; c=mix(c,co*(.45+.55*ho),den*(i<2?.95:.72)); }
  for(int i=0;i<9;i++){ vec3 z=azar3(ivec3(i,7,1)); float se=z.x>.5?1.:-1., u=fract(uT*(.018+.02*z.y)+z.z), x0=mix(-7.5,7.5,u)*se, y0=uV.z*.55+(uV.y-uV.z*.55)*z.y+.22*sin(uT*.5+z.x*20.), t=.16+.20*z.z; vec2 q=(w-vec2(x0,y0))/t*vec2(se,1.); float co=.16*sin(uT*5.+z.x*30.)*smoothstep(.2,-1.6,q.x); q.y+=co; float f=min(length(q*vec2(.92,2.1))-1.,max(abs(q.y)*1.-max(0.,(-q.x-.85))*.95,max(-q.x-1.75,q.x+.8))); c=mix(c,uC1*uC1*.05+uC0*.26*smoothstep(-.4,.5,q.y),smoothstep(.10,-.06,f)*.88); }
  for(int i=0;i<8;i++){ vec3 z=azar3(ivec3(i,9,4)); float x0=(float(i)-3.5)*1.35+z.x*.9, al=.4+2.4*z.y, v=y+3.4, h=v/(al+3.4), xx=w.x-x0-.34*h*h*sin(uT*.6+v*1.1+z.z*6.); float hoja=.10*(1.-h)*(1.+.7*sin(v*7.+z.z*9.)); c=mix(c,uC1*uC1*uC1*.10+vec3(0.,.012,.008),smoothstep(.02,-.02,abs(xx)-hoja)*step(h,1.)*.92); }
  return c+uC0*campo(p+vec2(.16*sin(uT*.9+p.y*2.),-uT*.42),1.5,.35,21)*.8; }`,

  // Por dentro de otra geoda mucho más grande: cristales por todas partes, apuntando hacia aquí.
  geoda: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  float r=length(w), an=atan(w.y,w.x); vec3 c=uC1*uC1*.05+uC0*.30*exp(-r*.55);
  for(int i=0;i<6;i++){ float f=float(i), n=floor(11.+f*2.), a=(an/6.28319+.5)*n+f*.37; float k=floor(a); vec3 z=azar3(ivec3(int(mod(k,n)),i,6)); float x=(fract(a)-.5-.18*(z.x-.5))*6.28319*r/n, punta=1.55+f*.62+.95*z.y*z.y, dr=r-punta, ancho=min(dr*.62,(.30+.055*f)*(.7+.6*z.z));
    if(dr>0.&&abs(x)<ancho){ float u=x/ancho, l=mod(z.x*7.,1.)*.5-.25, cara=u<-.36+l?.30:u<.34+l?1.:.56; float remate=smoothstep(.0,.04,ancho-dr*.62+.035); cara*=mix(1.25,.85,remate); float ca=smoothstep(.05,.0,min(abs(u+.36-l),abs(u-.34-l))*ancho)+smoothstep(.04,.0,ancho-abs(x));
      float luz=exp(-dr*.55)*(1.05-.10*f)+.05, br=pow(max(0.,sin(uT*.7+z.y*40.+dr*2.)),24.); vec3 t=mix(uC0,uC2,exp(-dr*1.6)); c=mix(uC1*uC1*.06,t*t,luz)*cara*(.72+.5*z.z)+uC2*ca*luz*.42+uC2*br*luz*cara*.35; } }
  return c*(.35+.65*smoothstep(8.5,3.,r))+uC2*campo(p,2.4,.22,5)*.5*exp(-r*.15); }`,

  // Un valle de hace mucho: un volcán, el sol bajo y quienes dejaron ese esqueleto.
  esqueleto: /* glsl */ `
float bicho(vec2 q, float a){
  float cu=.05*sin(a*.5), d=length((q-vec2(0.,.72+.02*sin(a*2.)))*vec2(.60,1.12))-.36; d=min(d,tramo(q,vec2(.42,.86),vec2(.86,1.42+cu),.17,.085)); d=min(d,tramo(q,vec2(.86,1.42+cu),vec2(1.20,1.98+cu*2.),.085,.055)); d=min(d,tramo(q,vec2(1.18,1.99+cu*2.),vec2(1.42,1.93+cu*2.),.085,.045));
  d=min(d,tramo(q,vec2(-.46,.80),vec2(-1.05,.62),.17,.07)); d=min(d,tramo(q,vec2(-1.05,.62),vec2(-1.75,.74+.07*sin(a*.7)),.07,.012));
  for(int i=0;i<4;i++){ float f=float(i), pa=sin(a+f*1.57+(f>1.?1.57:0.)), x=(f<2.?.34:-.34)+(mod(f,2.)-.5)*.12; d=min(d,tramo(q,vec2(x,.62),vec2(x+pa*.10,.02+.05*max(0.,cos(a+f*1.57+(f>1.?1.57:0.)))),.115,.08)); }
  return d; }
vec3 escena(vec2 p, vec2 w){
  bool pie=uH.y>uV.z; float H=pie?uV.z*.86:-.15, y=w.y-H, T=uH.z*(pie?.78:.70); vec3 c=mix(uC1*.62+vec3(.16,.05,.0),vec3(.035,.05,.085),smoothstep(-.3,4.2,y)); vec2 s=(w-vec2(pie?-T*.9:uH.x-.1,H+T*1.55))/max(T*.8,.5); float R=length(s); c+=vec3(1.,.62,.30)*(smoothstep(.62,.58,R)*.75+.34*exp(-R*.75)); c+=uC0*.10*smoothstep(.1,.7,ruido(vec3(p.x*.45+uT*.02,p.y*2.1,3.))+.15)*smoothstep(3.6,.4,y);
  vec2 v=(w-vec2(pie?uV.x*.62:uV.z+1.35,H))/(pie?.9:1.15); float cono=v.y-(1.75-1.12*pow(abs(v.x)+.02,.82)+.05*ruido(vec3(w.x*5.,2.,1.))), boca=v.y-1.42+.10*cos(v.x*9.); cono=max(cono,boca); vec2 h=v-vec2(0.,1.45); float pl=h.x-.30*h.y-.10*h.y*h.y, hu=smoothstep(.30+.42*max(0.,h.y),.0,abs(pl+.22*ruido(vec3(h*1.6-vec2(0.,uT*.32),uT*.12))))*smoothstep(-.05,.3,h.y)*smoothstep(3.6,1.2,h.y); c=mix(c,vec3(.075,.05,.05)+vec3(.55,.16,.03)*exp(-max(0.,h.y)*1.5),hu*.85);
  c=mix(c,vec3(.075,.045,.045)+vec3(.95,.26,.05)*smoothstep(.10,.0,abs(v.x-.16*sin(v.y*5.)-.05))*smoothstep(.55,1.4,v.y)*(.7+.3*sin(uT*2.+v.y*9.)),smoothstep(.02,-.02,cono)*.94);
  for(int i=0;i<3;i++){ vec3 z=azar3(ivec3(i,4,4)); float u=fract(uT*.022+z.x); vec2 q=(w-vec2(mix(6.5,-6.5,u),H+1.7+1.4*z.y+.25*sin(uT*.6+z.z*9.)))/(.34+.18*z.z); float al=.34*sin(uT*2.4+z.y*9.), f=min(abs(q.y-abs(q.x)*al+.10*q.x*q.x)-.11*(1.-abs(q.x)),tramo(q,vec2(-.05,.02),vec2(-.42,.10),.07,.015)); f=max(f,abs(q.x)-1.); c=mix(c,vec3(.03,.02,.025),smoothstep(.04,-.02,f)); }
  float l1=.10+.16*ruido(vec3(w.x*.7,1.,7.)); c=mix(c,vec3(.15,.085,.07),smoothstep(.02,-.02,y-l1)); 
  for(int i=0;i<2;i++){ float f=float(i), e=i==0?T*.95:T*.5, x=i==0?(pie?-T*.75:uH.x-.1)+.16*sin(uT*.05):(pie?uV.x*.55:uV.z+2.2)-.2*sin(uT*.06); vec2 q=(w-vec2(x,H-.10+.10*f))/e; if(i==1) q.x=-q.x; if(abs(q.x)<2.&&q.y<2.4) c=mix(c,vec3(.028,.018,.022)+f*vec3(.055,.03,.022),smoothstep(.02,-.015,bicho(q,uT*(.8+.3*f)))); }
  float l2=-.12+.14*ruido(vec3(w.x*.9,5.,2.))+.035*abs(ruido(vec3(w.x*9.,1.,2.))); float ba=smoothstep(.0,-3.6,y); c=mix(c,mix(vec3(.040,.026,.024),vec3(.10,.055,.04),ba),smoothstep(.02,-.02,y-l2)); 
  for(int i=0;i<8;i++){ float f=float(i), la=f<4.?-1.:1.; vec2 q=w-vec2(la*(uV.x+.5-.3*mod(f,2.)),-2.4+.75*mod(f,4.)); float g=la*(-1.25+.42*mod(f,4.))+.05*sin(uT*.7+f); q.x*=la>0.?-1.:1.; g=abs(g)*.8; float a=q.x*cos(g)+q.y*sin(g), b=-q.x*sin(g)+q.y*cos(g)+a*a*.16; float ho=smoothstep(.05,.0,abs(b)-.30*sin(clamp(a/2.6,0.,1.)*3.1416)*(.45+.55*abs(sin(a*13.))))*step(0.,a)*step(a,2.6); c=mix(c,vec3(.012,.016,.012),ho*.95); }
  return c+vec3(1.,.55,.25)*campo(p+vec2(uT*.1,-uT*.22),1.7,.3,9)*.6; }`,

  // La ciudad a tamaño de gigante: torres encendidas, luna y tráfico en el aire.
  ciudad: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  vec3 c=mix(uC1*uC1*.55+uC2*uC2*.10,vec3(.006,.010,.030),smoothstep(-.5,uV.y+1.,w.y))*smoothstep(-2.5,1.2,w.y); vec2 m=(w-uH.xy-vec2(uH.z*.35,uH.y>uV.z?uH.z*.45:uV.y*.62-uH.y))/min(1.,uH.z*.75); float R=length(m); c+=campo(p,2.,.3,3)*smoothstep(1.5,4.,w.y)*smoothstep(.7,.9,R)*.8; c+=vec3(.85,.90,1.)*(smoothstep(.60,.57,R)*(.60+.16*ruido(vec3(m*4.,2.)))+.12*exp(-R*1.1));
  for(int i=0;i<2;i++){ float f=float(i)*2.-1., g=.35*sin(uT*.21*f+f)+f*.32; vec2 q=w-vec2(2.4*f,-1.); float a=atan(q.x,q.y)-g; c+=uC0*exp(-a*a*420.)*.16*exp(-max(0.,length(q)-2.)*.22); }
  for(int i=0;i<4;i++){ float f=float(i), e=2.3-f*.42, x=w.x*e+f*7.3+uT*.012*f, k=floor(x); vec3 z=azar3(ivec3(int(k),i,3)); float u=fract(x)-.5, an=.36+.12*z.y, al=uV.z*(uH.y>uV.z?1.15:.55)-f*.62+(uH.z*1.15-.18*f)*z.x*z.x-.5*z.y; float re=z.z>.6?.30:z.z>.3?.0:.16; if(w.y>al-re) an*=.55; float to=z.z<.22?step(abs(u),.018)*step(w.y,al+.55):0.; float den=max(step(abs(u),an)*step(w.y,al),to);
    if(den>.5){ vec2 v=vec2((u/an*.5+.5)*(4.+floor(z.y*4.)),w.y*(5.2-f*.7)); ivec2 q=ivec2(floor(v)); vec2 g=fract(v); vec3 l=azar3(ivec3(q.x+int(k)*17,q.y,i+9)); float en=step(.52,l.x+.08*sin(uT*.13+l.z*40.)), ve=step(.22,g.x)*step(g.x,.80)*step(.26,g.y)*step(g.y,.78); float bruma=.12*(3.-f)/3.;
      c=mix(uC1*uC1*.05*smoothstep(-2.5,1.5,w.y)+uC1*bruma*.5*smoothstep(-1.5,2.5,w.y),vec3(.010,.012,.026),f/3.); c+=mix(uC2,uC0,step(.82,l.y))*ve*en*(.35+.65*l.z)*(.42+.20*f)*smoothstep(-3.6,-.8,w.y); if(to>.5&&w.y>al) c=vec3(.02)+vec3(1.,.10,.08)*smoothstep(.12,.02,abs(w.y-al-.50))*(.5+.5*sin(uT*2.4+z.x*20.))*2.; } }
  for(int i=0;i<7;i++){ vec3 z=azar3(ivec3(i,8,8)); float se=z.x>.5?1.:-1., u=fract(uT*(.035+.04*z.y)+z.z); vec2 q=w-vec2(mix(-8.,8.,u)*se,1.75+2.3*z.y+.10*sin(uT*.3+z.x*9.)); float co=smoothstep(-.85,.0,q.x*se)*step(q.x*se,.0); c+=mix(uC0,uC2,step(.5,z.y))*(exp(-dot(q,q)*420.)*2.2+co*co*exp(-q.y*q.y*2600.)*.55); }
  return c; }`,

  // Una pared con la luz de una ventana, y una sombra que se pasea por ella sin dueño.
  sombra: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  vec3 c=uC1*uC1*.030*(1.+.4*ruido(vec3(p*2.,1.))); float E=uH.z*.62; vec2 q=(w-uH.xy)/E; q.x+=q.y*.16; q*=vec2(1.7,1.7); vec2 a=abs(q)-vec2(2.95,2.35); float bo=.07+.05*abs(q.y), luz=smoothstep(bo,-bo,a.x)*smoothstep(bo,-bo,a.y); luz*=smoothstep(.03,.10,abs(q.x))*smoothstep(.03,.10,abs(abs(q.x)-1.5))*smoothstep(.03,.10,abs(abs(q.y)-.78)); luz=mix(luz,1.,.0);
  float ra=0.; for(int i=0;i<3;i++){ float f=float(i), g=2.85+f*.52+.05*sin(uT*.7+f*2.); vec2 o=q-vec2(3.3,2.5); float l=o.x*cos(g)+o.y*sin(g), e=-o.x*sin(g)+o.y*cos(g)+.10*sin(l*2.2+f); ra=max(ra,smoothstep(.05,.0,abs(e)-.035*(1.-l*.3))*step(0.,l)*step(l,2.3)); vec2 h=vec2(fract(l*2.3+f*.4)-.5,abs(e)-.13-.05*sin(uT*1.3+l*4.+f)); ra=max(ra,smoothstep(1.1,.7,length(h/vec2(.42,.10)))*step(.35,l)*step(l,2.3)); }
  float an=uT*3.4, g=sin(uT*.21), x0=1.35*g, se=cos(uT*.21)>0.?1.:-1.; vec2 s=(w-uH.xy)/E-vec2(x0,-.35+.04*abs(sin(an))); s.x*=se; s/=.86; float t=atan(s.y,s.x), cu=length(s*vec2(1.,1.10))*(1.+.07*sin(t*3.+1.)+.04*sin(t*5.+2.))-.64;
  for(int i=0;i<2;i++){ float f=float(i)*2.-1., pa=sin(an+f*1.57); vec2 k=vec2(.17*f+.30*pa,-.98+.12*max(0.,cos(an+f*1.57))); cu=min(cu,tramo(s,vec2(.15*f,-.5),k,.055,.05)); cu=min(cu,tramo(s,k,k+vec2(.15,-.015),.055,.05)); vec2 b=vec2(-.50*f,-.05); cu=min(cu,tramo(s,b,b+vec2(-.22*f+.05,-.28+.10*pa),.045,.04)); }
  float ojos=0.; for(int i=0;i<2;i++) ojos=max(ojos,smoothstep(.085,.06,length((s-vec2(.20+.24*float(i),.10))*vec2(1.,mix(7.,1.,step(.05,fract(uT*.21)))))));
  float som=smoothstep(.05,-.05,cu)*(1.-ojos)*smoothstep(.4,1.6,uS); float cl=luz*(1.-.82*ra)*(1.-.95*som); c+=uC0*uC0*cl*(.50+.05*ruido(vec3(p*7.,2.))); c*=1.-.6*som*(1.-luz);
  float dst=pow(max(0.,ruido(vec3(p*.9+vec2(uT*.05,uT*.03),uT*.07))+.25),2.); return c+uC0*dst*.05+uC2*campo(p+vec2(uT*.06,-uT*.05),2.,.35,13)*(.25+luz)*.8; }`,

  // El mundo puesto del revés: montañas que cuelgan del cielo, cascadas que suben y nubes a los pies.
  invertida: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  float T=uV.y+.75-w.y, L=max(1.6,uV.y-uV.z*.55); vec3 c=mix(uC0*uC1*.62,uC1*uC1*.16,smoothstep(0.,6.,T)); c+=campo(p-vec2(0.,uT*.03),2.,.35,3)*smoothstep(1.6,5.,T)*.9; vec2 s=w-vec2(-uH.x*.9+(uH.y>uV.z?uV.x*.55:0.),uH.y>uV.z?uV.z*1.02:-.4); float R=length(s); c+=uC2*(smoothstep(.50,.47,R)*.55+.20*exp(-R*1.2));
  for(int i=0;i<3;i++){ float f=float(i), e=.55+.42*f, x=w.x*e+f*9.+uT*.012*(f+1.); float h=(L*.95-L*.24*f)*(.52+.55*abs(ruido(vec3(x,f,2.)))+.30*abs(ruido(vec3(x*2.3,f,6.)))+.11*abs(ruido(vec3(x*6.1,f,9.)))); float den=smoothstep(.02,-.02,T-h); vec3 mo=mix(uC0*uC1*.50,uC1*uC1*.075,(f+.4)/2.6)*(1.-.35*smoothstep(0.,h,T)); mo+=uC2*.26*smoothstep(.36,.0,h-T)*(1.-f*.25); c=mix(c,mo,den); }
  for(int i=0;i<3;i++){ vec3 z=azar3(ivec3(i,5,5)); float x0=(i==0?uH.x-.75:i==1?uV.z+.9:-uV.x+.6), xx=w.x-x0-.03*sin(w.y*3.), an=.085+.05*z.x; float ca=smoothstep(an,an*.4,abs(xx))*smoothstep(uV.y+.1,uV.y-.4,w.y)*smoothstep(-2.,.5,w.y); float hi=.55+.45*ruido(vec3(xx*26.,w.y*1.5-uT*1.9,z.y*9.)); c+=uC0*ca*hi*.62; vec2 es=vec2(xx,w.y-uV.y+.25)*vec2(1.6,2.6); c+=uC0*.20*exp(-dot(es,es)); }
  for(int i=0;i<3;i++){ vec3 z=azar3(ivec3(i,6,2)); vec2 q=(w-vec2(i==0?uH.x+.35:i==1?uV.z+.95:-uV.z-2.6,(i==0?min(uH.y,uV.y-1.3)-.25:.2+1.1*z.y)+.12*sin(uT*.5+z.x*9.)))/(i==0?uH.z*.62:.62+.3*z.z); float pi=q.y-.10+.05*sin(q.x*7.), cu=max(-q.y-.05,q.y-.62*(1.-abs(q.x)*1.05)-.12*ruido(vec3(q.x*6.,1.,z.x*9.))); vec3 ro=mix(uC1*uC1*.10,uC0*uC1*.62,smoothstep(.6,-.1,q.y))+uC2*.05*smoothstep(.1,-.05,q.y); c=mix(c,ro,smoothstep(.02,-.02,cu)*step(abs(q.x),.96)); 
    for(int j=0;j<3;j++){ float x=(float(j)-1.)*.42+.1*z.x; vec2 k=q-vec2(x,-.05); float ar=min(max(abs(k.x)-.022,abs(k.y+.12)-.12),length((k-vec2(0.,-.30))*vec2(1.,.8))-.14); c=mix(c,uC1*uC1*.07+uC2*.10*smoothstep(0.,-.4,k.y),smoothstep(.02,-.02,ar)); } }
  float nu=ruido(vec3(p.x*.42+uT*.03,p.y*.9,uT*.05))+.5*ruido(vec3(p.x*1.1-uT*.04,p.y*2.1,uT*.07+3.)); c=mix(c,uC0*uC1*.30+uC0*.13,smoothstep(-.1,.6,nu)*smoothstep(1.2,-1.6,w.y)*.75); return c; }`,

  // Dos espejos enfrentados: marcos dentro de marcos, y en cada uno, la misma piedra.
  duplicada: /* glsl */ `
vec3 escena(vec2 p, vec2 w){
  vec2 q=w-vec2(0.,.55); q=mat2(cos(.05*sin(uT*.2)),-sin(.05*sin(uT*.2)),sin(.05*sin(uT*.2)),cos(.05*sin(uT*.2)))*q; vec2 a=abs(q)/vec2(uV.x,uV.y+.6)*3.4; float m=pow(pow(a.x,8.)+pow(a.y,8.)+1e-6,.125), l=log2(max(m,.02))*1.35-uT*.10, k=floor(l), f=fract(l), lado=step(a.y,a.x); vec3 z=azar3(ivec3(int(k)+90,2,2)); float par=mod(k,2.);
  float ho=smoothstep(.25,1.9,m); vec3 tono=mix(uC0,uC1,par), c=mix(uC1*uC1*.05,uC0*uC1*.05,par)*(.5+.8*f)*(lado>.5?1.:.7); float marco=smoothstep(.16,.12,abs(f-.5)); float br=pow(max(0.,sin(atan(q.y,q.x)*2.+uT*.35+k*1.3)),10.);
  c=mix(c,tono*(.10+.12*smoothstep(.36,.64,f))+uC2*br*.22,marco*.92); c+=tono*(exp(-pow((f-.36)*42.,2.))+exp(-pow((f-.64)*42.,2.)))*(.50+.5*br)*.95; c+=uC2*exp(-pow((f-.5)*70.,2.))*.12;
  for(int i=0;i<6;i++){ float e=fract(float(i)/6.+uT*.0225), s=exp2((e*6.-3.6)/1.35), la=mod(float(i),2.)*2.-1.; vec2 o=(q-vec2(la*.66*uV.x,.62*uV.y)*s*.42)/(s*.30); float r=length(o); float d=smoothstep(1.,.92,r*(1.+.06*sin(atan(o.y,o.x)*3.+1.))); float ve=smoothstep(0.,.2,e)*smoothstep(1.,.75,e); vec3 ro=mix(uC1*uC1*.10,tono*.0+uC0*.42,smoothstep(.9,-.7,o.x*.6-o.y*.8))+uC2*.5*smoothstep(.10,.0,abs(o.y+.25*sin(o.x*4.)))*step(r,.95); c=mix(c,ro,d*ve*.9); }
  return c*ho*smoothstep(9.5,4.,length(w)*.95+.6)+uC2*campo(vec2(abs(w.x),w.y),2.2,.3,8)*.7; }`,

  // El taller de un relojero enorme en el que nada avanza. Solo el segundero lo intenta.
  tiempo: /* glsl */ `
float rueda(vec2 q, float R, float n, float g){ float r=length(q), a=atan(q.y,q.x)+g, t=abs(fract(a*n/6.28319)-.5)*2.; float borde=R+.075*smoothstep(.30,.62,t)-.02; float d=max(r-borde,R*.70-r); float ra=abs(fract(a*5./6.28319+.5)-.5)*6.28319/5.*r; d=min(d,max(ra-R*.055,max(r-R*.75,R*.16-r))); return min(d,abs(r-R*.20)-R*.07); }
vec3 escena(vec2 p, vec2 w){
  float para=1.-exp(-uS*1.1), gi=para*2.2, tic=.022*exp(-fract(uT*.9)*8.)*sin(fract(uT*.9)*46.); vec3 c=mix(uC1*uC1*.10,uC1*uC1*.02,smoothstep(1.,7.,length(w)));
  for(int i=0;i<7;i++){ float R=i==0?1.55:i==1?1.05:i==2?2.05:i==3?.78:i==4?1.35:i==5?.95:1.7, f=float(i); vec2 o=vec2(0.,uV.y-3.7)+(i==0?vec2(-2.35,3.35):i==1?vec2(-.05,4.35):i==2?vec2(3.05,3.55):i==3?vec2(1.02,3.02):i==4?vec2(-4.9,1.6):i==5?vec2(5.35,1.35):vec2(-6.4,4.2)); vec2 q=w-o; float s=mod(f,2.)*2.-1., n=floor(R*13.), hondo=i<4?1.:.6; float d=rueda(q,R,n,s*(gi*1.6/R+tic*(i<4?1.:.0))+f);
    vec2 u=q/max(length(q),.01); float met=.45+.55*abs(sin(atan(q.y,q.x)*2.+.7)); vec3 oro=uC0*uC0*(.055+.30*met*met)*hondo; oro+=uC0*.42*smoothstep(.045,.0,abs(d+.02))*(.35+.65*smoothstep(-.6,.9,dot(u,vec2(-.55,.83))))*hondo; c=mix(c*(1.-.55*smoothstep(.22,.0,d)),oro,smoothstep(.012,-.012,d)); }
  float solo=step(uH.y,uV.z); w=(w-uH.xy)/(uH.z*.36); float r=length(w)+(1.-solo)*99., an=atan(w.x,w.y)/6.28319, esf=smoothstep(2.62,2.56,r); c=mix(c,uC1*uC1*.045,esf*.90)*(1.-.4*smoothstep(3.3,2.6,r)*(1.-esf)); float li=smoothstep(.028,.012,abs(r-2.60))+.7*smoothstep(.014,.006,abs(r-2.45)); float h=abs(fract(an*12.+.5)-.5)/12.*6.28319*r, m=abs(fract(an*60.+.5)-.5)/60.*6.28319*r, gr=mod(floor(an*12.+.5),3.)<.5?.055:.026; li+=smoothstep(gr,gr-.014,h)*step(2.02,r)*step(r,2.34)+.6*smoothstep(.014,.006,m)*step(2.36,r)*step(r,2.45);
  for(int i=0;i<3;i++){ float g=(i==0?.858:i==1?.142:.52+tic)*6.28319, L=i==0?2.05:i==1?2.36:2.52, a=i==0?.060:i==1?.040:.014; vec2 d=vec2(sin(g),cos(g)); float l=dot(w,d), e=abs(dot(w,vec2(-d.y,d.x))); li=max(li,smoothstep(a,a*.6,e+max(0.,l-L+.22)*a*4.)*step(i==2?-.6:0.,l)*step(l,L)*(i==2?1.25:1.)); } c+=uC0*li*solo*.62*smoothstep(0.,1.2,uS);
  vec3 z=vec3(0.); vec2 b=p*2.1; ivec2 k=ivec2(floor(b)); z=azar3(ivec3(k,41)); vec2 f=fract(b)-.15-.7*z.xy; c+=uC2*step(.74,z.z)*(exp(-dot(f,f)*900.)*1.3+exp(-dot(f,f)*90.)*.10); return c; }`,
};
export const CON_ESCENA: ReadonlySet<string> = new Set(Object.keys(RECETAS));

const P = new THREE.Vector3();
type Fondo = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
/** Van por delante del cielo de siempre y lo tapan según entran. */
export class Escenas {
  readonly grupo = new THREE.Group();
  private hueco = { value: new THREE.Vector3(0, 3, 1) }; private ve = { value: new THREE.Vector3(4, 4, 2) };
  private hechas = new Map<string, { malla: Fondo; desde: number }>(); private centro: THREE.IUniform; private plano: THREE.PlaneGeometry; private z: number;
  constructor(cielo: THREE.Mesh<THREE.PlaneGeometry>, centro: THREE.IUniform) { this.centro = centro; this.plano = cielo.geometry; this.z = cielo.position.z; this.grupo.position.set(0, cielo.position.y, 0); }
  /** La monta (sin enseñarla) para que se prepare a la vez que la piedra. */
  prever(efecto: string): void {
    const r = RECETAS[efecto]; if (!r || this.hechas.has(efecto)) return;
    const malla: Fondo = new THREE.Mesh(this.plano, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, defines: enrollado(), uniforms: { uCentro: this.centro, uH: this.hueco, uV: this.ve, uT: { value: 0 }, uS: { value: 99 }, uK: { value: 0 }, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() } },
      vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `precision highp float; precision highp int;\n${GLSL_RUIDO}\nvarying vec2 vP; uniform vec3 uC0,uC1,uC2; uniform vec2 uCentro; uniform vec3 uH,uV; uniform float uT,uS,uK;\n${CAMPO}\n${r}\nvoid main(){ gl_FragColor=vec4(max(escena(vP,vP-uCentro),vec3(0.)),uK); }`,
    }));
    malla.position.z = this.z; malla.renderOrder = -9; malla.frustumCulled = false; malla.visible = false; this.hechas.set(efecto, { malla, desde: -99 }); this.grupo.add(malla);
  }
  /** Empieza su cuenta: el ojo se abre, el reloj se para… `yaMismo`, como si llevara un rato. */
  empezar(efecto: string, tiempo: number, yaMismo: boolean): void { this.prever(efecto); const h = this.hechas.get(efecto); if (h) h.desde = yaMismo ? tiempo - 60 : tiempo; }
  /** Busca el hueco: `sitio` y `r`, dónde está la piedra y su tamaño. */
  encajar(camara: THREE.Camera, sitio: THREE.Vector3, r: number): void {
    const c = camara.position, en = (x: number, y: number): THREE.Vector3 => { const d = P.set(x, y, 0.5).unproject(camara).sub(c); return d.multiplyScalar((this.z - c.z) / d.z).add(c); }, o = this.centro.value as THREE.Vector2;
    const arriba = Math.min(12, en(0, 0.8).y - o.y), ancho = Math.min(14, (en(1, 0).x - en(-1, 0).x) / 2), tapa = Math.min(5, (r * (this.z - c.z)) / (sitio.z - c.z)), v = arriba - tapa, h = ancho - tapa;
    this.ve.value.set(ancho, arriba, tapa); if (v > h * 0.8) this.hueco.value.set(0, tapa + v / 2, Math.max(0.5, Math.min(v / 2, ancho))); else this.hueco.value.set(-tapa - h / 2, Math.min(arriba - 1.4, tapa * 0.45), Math.min(h / 2, 1.9));
  }
  /** `k` = cuánto tapa cada una. */
  actualizar(tiempo: number, k: (efecto: string) => { k: number; c: readonly THREE.Color[] } | null): void {
    for (const [id, { malla, desde }] of this.hechas) {
      const a = k(id), u = malla.material.uniforms; malla.visible = !!a && a.k > 0.003; if (!a || !malla.visible) continue;
      u.uT!.value = tiempo; u.uS!.value = Math.max(0, tiempo - desde); u.uK!.value = Math.min(1, a.k); [u.uC0, u.uC1, u.uC2].forEach((x, i) => (x!.value as THREE.Color).copy(a.c[i]!));
    }
  }
}
