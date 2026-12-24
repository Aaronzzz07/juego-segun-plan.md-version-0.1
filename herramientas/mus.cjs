// node mus.cjs ancho alto calidad movil(0|1) prefijo pasos...
const {chromium}=require('playwright');const fs=require('fs');const S='/tmp/claude-0/s/989215842917/scratchpad/';
(async()=>{const [,,w,h,cal,mov,pre,...pasos]=process.argv;const b=await chromium.launch();const c=await b.newContext({viewport:{width:+w,height:+h},hasTouch:mov==='1',isMobile:mov==='1',deviceScaleFactor:1});const p=await c.newPage();
p.on('pageerror',e=>console.log('ERROR',e.message.slice(0,300)));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,400))});
const texto=fs.readFileSync(S+(process.env.MUSEO||'museo.txt'),'utf8');await p.addInitScript(([t,cal])=>{if(!localStorage.getItem('geoda-museo')&&t)localStorage.setItem('geoda-museo',t);localStorage.setItem('geoda-opciones',JSON.stringify({calidad:cal}))},[process.env.VACIO?'':texto,cal]);
const L=JSON.parse(fs.readFileSync(S+'museo.json','utf8'));
await p.goto((process.env.URL||'http://localhost:5173/')+(process.env.RUTA||'#museo'));
let i=0;const t0=Date.now();
for(const q of pasos){const [a,...r]=q.split(':');const v=r.join(':');try{
 if(a==='foto'){await p.screenshot({path:S+`${pre}${++i}.png`})}
 else if(a==='espera')await p.waitForTimeout(+v);
 else if(a==='pieza'){await p.evaluate(x=>{location.hash='pieza-'+x},L[+v][0])}
 else if(a==='lista')await p.waitForFunction(()=>{const x=document.querySelector('#v-carga');return window.geoda&&geoda.vitrina.vista&&!document.querySelector('#vitrina').hidden&&x.hidden&&!document.querySelector('#vitrina').hasAttribute('aria-busy')&&document.querySelector('#carga').classList.contains('fuera')},null,{timeout:60000});
 else if(a==='retratos')await p.waitForFunction(n=>document.querySelectorAll('#museo img.lista').length>=n,+v,{timeout:90000});
 else if(a==='clic')await p.click(v,{timeout:8000});
 else if(a==='texto')await p.click(`text="${v}"`,{timeout:8000});
 else if(a==='ruta')await p.evaluate(x=>{location.hash=x},v);
 else if(a==='js')console.log(JSON.stringify(await p.evaluate(v)));
 else if(a==='hasta')await p.waitForFunction(v,null,{timeout:60000});
 }catch(e){console.log('PASO',q,e.message.slice(0,200));await p.screenshot({path:S+`${pre}fallo.png`});break}}
console.log('fin',Date.now()-t0);await b.close()})();
