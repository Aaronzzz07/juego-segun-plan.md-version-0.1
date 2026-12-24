// lamina.cjs salida desde hasta abierta(1/0) lado : retrata las piedras i de la serie 1 de la galería
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,out,d,h,ab,lado]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:300,height:300}});p.on('pageerror',e=>console.log('ERROR',e.message));
await p.addInitScript(()=>localStorage.setItem('geoda-opciones','{"calidad":"baja"}'));
await p.goto('http://localhost:5173/#piedra-1');await p.waitForFunction(()=>window.geoda,{timeout:60000});
await p.evaluate(async lado=>{geoda.manual=true;const G=await import('/src/galeria.ts'),E=await import('/src/dibujo/escena.ts'),A=await import('/src/reglas/azar.ts'),N=await import('/src/reglas/nombre.ts');const c=document.createElement('canvas');const e=await E.Escena.crear(c,'media');const az=new A.Azar(1,'galeria');const ss=Array.from({length:100},()=>az.entero32());
const D=await import('/src/reglas/dia.ts'),X=await import('/src/reglas/fechas.ts');const base=X.diasDe('2026-12-24');
window.uno=async(i,ab)=>{const dia=X.fechaDe(base+i),pd=D.piedraDelDia(dia);const {semilla,...f}=pd;const v=await G.retratar(e,semilla,!!ab,lado,f);const u=c.toDataURL('image/jpeg',.9);const n=N.nombreDe(v.piedra);v.liberar();return [u,dia+' '+n.titulo+' | '+n.detalle+' | '+v.piedra.mineral+' '+v.piedra.roca+' '+v.piedra.forma]}},+lado);
for(let i=+d;i<+h;i++){const [u,n]=await p.evaluate(([i,ab])=>uno(i,ab),[i,+ab]);fs.writeFileSync(`${out}-${String(i).padStart(3,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'));console.log(n)}
await b.close()})().catch(e=>{console.log('FALLO',e.message);process.exit(1)})
