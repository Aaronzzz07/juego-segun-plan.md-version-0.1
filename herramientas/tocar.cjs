// tocar.cjs caso : tienda, pestanas, sinmemoria, impaciente — con toques reales y el reloj de verdad
const {chromium}=require('playwright');const fs=require('fs');const S='/tmp/claude-0/s/989215842917/scratchpad/';
(async()=>{const caso=process.argv[2];const b=await chromium.launch();const cx=await b.newContext({viewport:{width:390,height:700},hasTouch:true,isMobile:true,deviceScaleFactor:1});
const mal=p=>{p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('·',m.text().slice(0,200))})};
await cx.addInitScript(c=>{if(c==='sinmemoria'){Object.defineProperty(window,'localStorage',{get(){throw new Error('no')}})}else if(!localStorage.getItem('geoda-opciones'))localStorage.setItem('geoda-opciones','{"calidad":"baja"}')},caso);
const abre=async()=>{const p=await cx.newPage();mal(p);await p.goto('http://localhost:5173/');await p.waitForFunction(()=>window.geoda?.fase==='tienda'&&geoda.tf>.5,{timeout:45000});if(caso==='sinmemoria')await p.evaluate(()=>geoda.opcion('calidad','baja'));return p};
const ok=(t,v,d)=>console.log(v?'bien ':'MAL  ',t,v&&d===undefined?'':JSON.stringify(d??''));
const e=p=>p.evaluate(()=>({l:geoda.lugar,f:geoda.fase,d:geoda.partida.dinero,n:geoda.partida.compradas.length,g:geoda.partida.mesa?.golpes.length??-1,b:document.querySelector('#otra').innerText.replace(/\s+/g,' '),t:document.querySelector('#t-info').textContent,lib:geoda.partida.cuenta}));
const toca=async(p,s,i=0)=>{const r=await p.locator(s).nth(i).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)};const mesa=p=>p.waitForFunction(()=>geoda.lugar==='mesa'&&geoda.fase==='cerrada',null,{timeout:25000});
const p=await abre();let a=await e(p),d;
if(caso==='tienda'){
 await toca(p,'.hueco',5);d=await e(p);ok('tocar una piedra la elige y no compra',d.d===900&&d.n===0,d.t);
 await toca(p,'.mejora',2);d=await e(p);ok('tocar una mejora explica y no compra',d.d===900&&/60/.test(d.b),d.t);
 await toca(p,'#otra');d=await e(p);ok('el botón la compra',d.d===840,d.b);
 await toca(p,'#pasar');d=await e(p);ok('pasar de tanda pregunta antes',/Pasar a la tanda 2/.test(d.b)&&d.d===840,d.b);
 await toca(p,'.hueco',5);d=await e(p);const pr=+d.b.replace(/\D/g,'');const t0=Date.now();await toca(p,'#otra');await mesa(p);console.log('      de comprar a poder golpear:',Date.now()-t0,'ms (dibujando sin tarjeta gráfica)');d=await e(p);ok('se cobra lo que marca',d.d===840-pr,d.d);
 await p.touchscreen.tap(195,320);await p.waitForFunction(()=>geoda.partida.mesa.golpes.length===1,null,{timeout:8000});ok('un toque golpea',true);await p.waitForTimeout(900);
 await toca(p,'#otra');await p.waitForFunction(()=>geoda.fase==='vendida',null,{timeout:8000});d=await e(p);ok('se vende y se cobra',d.d>840-pr,d.d);await p.waitForFunction(()=>geoda.fase==='tienda',null,{timeout:15000});d=await e(p);ok('vuelve sola al estante',d.n===1&&d.l==='estante',d.b)}
if(caso==='pestanas'){const q=await abre();await toca(q,'#otra');await mesa(q);await p.bringToFront();await p.waitForTimeout(1500);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(1500);d=await e(p);const x=await e(q);ok('la otra pestaña se pone al día',d.d===x.d&&d.l==='mesa'&&d.n===1,[d.d,x.d,d.l])}
if(caso==='sinmemoria'){await toca(p,'#otra');await mesa(p);await p.touchscreen.tap(195,320);await p.waitForFunction(()=>geoda.partida.mesa.golpes.length===1,null,{timeout:8000});ok('se juega sin poder guardar',true);ok('y lo dice en opciones',/no deja guardar/.test(await p.evaluate(()=>document.querySelector('#guardado').textContent)))}
if(caso==='impaciente'){for(let i=0;i<4;i++)await p.touchscreen.tap(195,650);await mesa(p);d=await e(p);ok('pulsar cuatro veces compra una sola',d.n===1&&d.g===0,d);await p.touchscreen.tap(195,320);await p.waitForFunction(()=>geoda.partida.mesa.golpes.length===1,null,{timeout:8000});await p.waitForTimeout(500);const di=(await e(p)).d;for(let i=0;i<4;i++){await p.touchscreen.tap(195,650);}await p.waitForTimeout(300);d=await e(p);ok('pulsar vender cuatro veces vende una',d.lib.vendidas===1,[di,d.d,d.lib.vendidas]);await p.waitForFunction(()=>geoda.fase==='tienda',null,{timeout:15000});d=await e(p);ok('y no compra otra sin querer',d.n===1,d.n)}
await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,300));process.exit(1)})
