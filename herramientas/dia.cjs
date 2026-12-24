// node dia.cjs ancho alto calidad movil(0|1) prefijo pasos...   FECHA=2026-12-24T18:47 RUTA=#dia SINMEM=1
const {chromium}=require('playwright');const S='/tmp/claude-0/s/989215842917/scratchpad/';
(async()=>{const [,,w,h,cal,mov,pre,...pasos]=process.argv;const b=await chromium.launch();const c=await b.newContext({viewport:{width:+w,height:+h},hasTouch:mov==='1',isMobile:mov==='1',deviceScaleFactor:1});
if(!process.env.SINPORTA)await c.grantPermissions(['clipboard-read','clipboard-write']);
await c.addInitScript(([f,cal,sin])=>{if(sin){Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}})}else{const g=localStorage.getItem('_fecha');window.__off=g?+g:new Date(f)-Date.now();if(!g)localStorage.setItem('_fecha',window.__off);if(!localStorage.getItem('geoda-opciones'))localStorage.setItem('geoda-opciones',JSON.stringify({calidad:cal}))}
if(sin)window.__off=new Date(f)-Date.now();const D=Date;window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+window.__off)}static now(){return D.now()+window.__off}};window.__fecha=f=>{window.__off=new D(f)-D.now();try{localStorage.setItem('_fecha',window.__off)}catch{}}},[process.env.FECHA||'2026-12-24T18:47:30',cal,process.env.SINMEM||'']);
const nueva=async()=>{const p=await c.newPage();p.on('pageerror',e=>console.log('ERROR',e.message.slice(0,300)));p.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!/ReadPixels|Multiple inst/.test(m.text()))console.log(m.type(),m.text().slice(0,400))});await p.goto((process.env.URL||'http://localhost:5173/')+(process.env.RUTA||''));return p};
let p=await nueva(),otra=null;let i=0;const t0=Date.now();
const golpe=async(v,f)=>{await p.waitForFunction(()=>geoda.puedeGolpear()&&!geoda.pendiente,null,{timeout:60000});const r=await p.evaluate(async([v,f])=>{const G=geoda,{debilidad}=await import('/src/reglas/piedra.ts'),{ZONAS}=await import('/src/reglas/zonas.ts');
const usadas=(G.estado.golpes||[]).map(g=>g.zona),l=ZONAS.map((_,i)=>i).filter(i=>debilidad(G.piedra,i)===v&&!usadas.includes(i)),z=l[0],d=ZONAS[z],cam=G.escena.camara.position.clone().sub(G.vista.centro).normalize();
const V=cam.constructor,Q=G.vista.giro.constructor;const q=new Q().setFromUnitVectors(new V(...d),cam);G.vista.giro.copy(q);const m=G.escena.camara;const s=G.vista.centro.clone().project(m);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const s2=G.vista.centro.clone().project(m);const n=G.estado.golpes.length;G.golpear((s2.x+1)/2*innerWidth,(1-s2.y)/2*innerHeight,f);return n},[v,f]);await p.waitForFunction(n=>geoda.estado.golpes.length>n,r,{timeout:20000}).catch(()=>console.log('golpe perdido'))};
for(const q of pasos){const [a,...r]=q.split(':');const v=r.join(':');try{
 if(a==='foto')await p.screenshot({path:S+`${pre}${++i}.png`});
 else if(a==='espera')await p.waitForTimeout(+v);
 else if(a==='tienda')await p.waitForFunction(()=>window.geoda&&geoda.fase==='tienda'&&document.querySelector('#carga').classList.contains('fuera')&&geoda.tf>.4,null,{timeout:90000});
 else if(a==='mesa')await p.waitForFunction(()=>window.geoda&&geoda.lugar==='mesa'&&geoda.fase==='cerrada'&&document.querySelector('#carga').classList.contains('fuera'),null,{timeout:90000});
 else if(a==='golpe'){const [x,f]=v.split(':');await golpe(+x,+f)}
 else if(a==='clic')await p.click(v,{timeout:8000});
 else if(a==='texto')await p.click(`text="${v}"`,{timeout:8000});
 else if(a==='recarga'){await p.reload()}
 else if(a==='tecla')await p.keyboard.press(v);
 else if(a==='atras')await p.goBack();
 else if(a==='fecha')await p.evaluate(f=>__fecha(f),v);
 else if(a==='pestana'){otra=p;p=await nueva()}
 else if(a==='cambia'){[p,otra]=[otra,p];await p.bringToFront()}
 else if(a==='portapapeles')console.log('[portapapeles]\n'+await p.evaluate(()=>navigator.clipboard.readText()));
 else if(a==='js')console.log(JSON.stringify(await p.evaluate(v)));
 else if(a==='hasta')await p.waitForFunction(v,null,{timeout:60000});
 else console.log('¿?',q);
 }catch(e){console.log('PASO',q,e.message.slice(0,300));await p.screenshot({path:S+`${pre}fallo.png`});break}}
console.log('fin',Date.now()-t0);await b.close()})();
