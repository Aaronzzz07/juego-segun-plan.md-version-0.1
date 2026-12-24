// v71.cjs ancho alto prefijo : guarda una pieza que sube de nivel, mira el aviso, el catálogo y la ventaja
const {chromium}=require('playwright');(async()=>{const [,,w,h,o]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERROR',e.message));
await p.addInitScript(()=>localStorage.setItem('geoda-opciones','{"calidad":"baja"}'));
await p.goto('http://localhost:5173/');await p.waitForFunction(()=>window.geoda&&geoda.fase,null,{timeout:60000});
const r=await p.evaluate(async()=>{const P=await import('/src/reglas/pieza.ts'),C=await import('/src/reglas/piedra.ts'),G=await import('/src/reglas/golpe.ts'),M=await import('/src/reglas/museo.ts');const g=geoda;
const una=(s,mineral)=>{const q={...C.crearPiedra(s,{fisura:null,mineral}),aguante:1e9};let e=G.repetir(q,[]),z=0;while(!e.abierta)e=G.golpear(q,e,{zona:(z+=7)%162,fuerza:3}).estado;return P.guardarPieza(q,e,{martillo:0,pulso:0,oido:0},100,'2026-12-20')};
const l=['pirita','granate','halita','turmalina','azurita'].map((m,i)=>una(3000+i,m));const antes=M.nivelMuseo(g.coleccion.museo);g.coleccion.cambiar(m=>l.slice(0,2).reduce((a,x)=>M.exponer(a,x),m));const medio=M.nivelMuseo(g.coleccion.museo);
g.ui.tienda.cerrar();g.ui.guardada(l[2],true,false,new (Object.getPrototypeOf(g.escena.luzPiedra.color).constructor)('#ffcc88'),{de:0,a:2});return {antes,medio}});console.log(JSON.stringify(r));
await p.waitForTimeout(900);await p.screenshot({path:o+'-sube.png'});
await p.evaluate(()=>{location.hash='museo'});await p.waitForTimeout(1500);for(const x of ['Catálogo','Ventaja']){await p.evaluate(x=>[...document.querySelectorAll('#m-pestanas button')].find(b=>b.textContent.includes(x)).click(),x);await p.waitForTimeout(700);await p.screenshot({path:o+'-'+x+'.png'});}
console.log(await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent).join('|').slice(0,300)));
await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,400));process.exit(1)})
