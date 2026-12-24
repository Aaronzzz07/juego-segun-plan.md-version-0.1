// gestos.cjs movil|raton : comprueba cada gesto con entradas reales del navegador
const {chromium}=require('playwright');const fs=require('fs');const S='/tmp/claude-0/s/989215842917/scratchpad/';
(async()=>{const movil=process.argv[2]==='movil';const b=await chromium.launch();
const cx=await b.newContext(movil?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}:{viewport:{width:1000,height:640}});const p=await cx.newPage();
p.on('console',m=>{const t=m.text();if(!/GPU stall|vite|willRead/.test(t))console.log('·',t.slice(0,300))});p.on('pageerror',e=>console.log('ERROR',e.message));
await p.addInitScript(()=>localStorage.setItem('geoda-opciones','{"calidad":"baja"}'));
await p.goto('http://localhost:5173/#piedra-13');await p.waitForFunction(()=>window.geoda?.fase==='cerrada',{timeout:40000});
await p.evaluate(()=>{geoda.piedra={...geoda.piedra,aguante:1e9}});
const e=()=>p.evaluate(()=>({n:geoda.vistos.length,f:geoda.vistos.at(-1)?.fuerza??0,fase:geoda.fase,q:geoda.vista.giro.toArray().map(x=>+x.toFixed(3)).join(),z:+geoda.zoomMeta.toFixed(2),lupa:getComputedStyle(document.querySelector('#lupa')).visibility,mira:getComputedStyle(document.querySelector('#mira')).visibility}));
const esp=async ms=>{await p.waitForTimeout(ms);if(ms>=300&&ms<=500)await p.waitForFunction(()=>{const q=geoda.vista.giro.toArray().map(x=>x.toFixed(4)).join()+!!geoda.pendiente,ok=q===window.__q&&!geoda.pendiente;window.__q=q;return ok},{timeout:6000,polling:180}).catch(()=>console.log('no se asienta'))};const ok=(t,c,x)=>console.log(c?'BIEN ':'MAL  ',t,x===undefined?'':JSON.stringify(x));
let a=await e(),d;
if(movil){const c=await cx.newCDPSession(p);const T=async(type,pts)=>{void c.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i}))}).catch(()=>{})};const X=195,Y=370;
 await T('touchStart',[[X,Y]]);await esp(60);await T('touchEnd',[]);await esp(500);d=await e();ok('toque corto golpea flojo',d.n===1&&d.f===1,d);a=d;
 await T('touchStart',[[X,Y]]);for(let i=1;i<=8;i++){await T('touchMove',[[X+i*10,Y+i*3]]);await esp(20)}d=await e();await T('touchEnd',[]);await esp(400);d=await e();ok('arrastrar gira y no golpea',d.n===a.n&&d.q!==a.q,d);a=d;
 await T('touchStart',[[X,Y]]);await esp(650);d=await e();ok('mantener saca la lupa',d.lupa==='visible',d);fs.writeFileSync(S+'lupa.png',await p.screenshot());await T('touchMove',[[X+20,Y-20]]);await esp(300);d=await e();ok('con lupa, mover apunta y no gira',d.q===a.q&&d.lupa==='visible',d);await T('touchEnd',[]);await esp(500);d=await e();ok('soltar da golpe fuerte',d.n===a.n+1&&d.f>=3,d);a=d;
 await T('touchStart',[[X,Y]]);await esp(500);await T('touchMove',[[X,Y+260]]);await esp(100);fs.writeFileSync(S+'fuera.png',await p.screenshot());await T('touchEnd',[]);await esp(400);d=await e();ok('sacar el dedo cancela',d.n===a.n&&d.lupa==='hidden',d);a=d;
 await T('touchStart',[[X-40,Y]]);await T('touchStart',[[X-40,Y],[X+40,Y]]);for(let i=1;i<=6;i++){await T('touchMove',[[X-40-i*8,Y],[X+40+i*8,Y]]);await esp(20)}await T('touchEnd',[]);await esp(300);d=await e();ok('pellizcar acerca sin golpear',d.n===a.n&&d.z>a.z,d);a=d;
 await T('touchStart',[[X,700]]);await esp(60);await T('touchEnd',[]);await esp(300);d=await e();ok('tocar fuera no golpea',d.n===a.n);
 ok('la página no se mueve ni amplía',await p.evaluate(()=>scrollY===0&&visualViewport.scale===1));
 for(let i=0;i<12&&(await e()).fase==='cerrada';i++){await T('touchStart',[[X,Y]]);await esp(1250);await T('touchEnd',[]);await esp(300)}
}else{const X=500,Y=310;
 await p.mouse.move(X,Y);await esp(250);await p.mouse.down();await esp(50);await p.mouse.up();await esp(500);d=await e();ok('clic corto golpea flojo',d.n===1&&d.f===1,d);a=d;
 await p.mouse.down({button:'right'});await p.mouse.move(X+90,Y+30,{steps:8});await p.mouse.up({button:'right'});await esp(400);d=await e();ok('botón derecho gira',d.n===a.n&&d.q!==a.q,d);a=d;
 await p.mouse.move(X,Y);await p.mouse.down();await esp(1300);d=await e();ok('mantener enseña el aro',d.mira==='visible',d);fs.writeFileSync(S+'aro.png',await p.screenshot());await p.mouse.up();await esp(500);d=await e();ok('soltar golpea fuerte 5',d.n===a.n+1&&d.f===5,d);a=d;
 await p.mouse.down();await esp(400);await p.mouse.move(X,Y+290,{steps:3});await esp(80);await p.mouse.up();await esp(300);d=await e();ok('soltar fuera cancela',d.n===a.n,d);a=d;
 await p.mouse.move(X,Y);await p.mouse.wheel(0,-300);await esp(200);d=await e();ok('rueda acerca',d.z>a.z,d);a=d;
 for(let i=0;i<12&&(await e()).fase==='cerrada';i++){await p.mouse.down();await esp(1250);await p.mouse.up();await esp(300)}
}
const t0=Date.now();
// clics impacientes durante la apertura
let salto=false;while(Date.now()-t0<1500){if(movil)await p.touchscreen.tap(195,370);else await p.mouse.click(500,310);if((await e()).fase==='sale'||(await e()).fase==='entra')salto=true;await esp(100)}ok('los toques impacientes no se saltan la apertura',!salto,(await e()).fase);
await p.waitForFunction(()=>geoda.fase==='abierta',{timeout:20000});await esp(1600);
const ant=await p.evaluate(()=>geoda.piedra.semilla);ok('sale el botón',await p.isVisible('#otra'));
const din=await p.evaluate(()=>geoda.partida.dinero);await p.click('#otra');await p.waitForFunction(()=>geoda.fase==='tienda',null,{timeout:20000});await esp(700);ok('la de muestra no paga y vuelve a la partida',await p.evaluate(d=>geoda.partida.dinero===d&&!geoda.muestra&&location.hash==='#jugar',din));
await p.click('#ajustes');await esp(500);fs.writeFileSync(S+(movil?'panel-m.png':'panel-p.png'),await p.screenshot());
await p.click('#calidad button[data-c=media]');await esp(2500);ok('cambiar calidad',await p.evaluate(()=>geoda.escena.calidad)==='media');await p.click('#cerrar');fs.writeFileSync(S+(movil?'cal-m.png':'cal-p.png'),await p.screenshot());await esp(300);ok('panel cerrado',await p.isHidden('#panel'));
await b.close()})().catch(e=>{console.log('FALLO',e.message);process.exit(1)})
