// lam71.cjs modo salida desde hasta lado : modo min (cada paleta de cada mineral abierta) | for (formas cerradas y abiertas)
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,modo,out,d,h,lado]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:300,height:300}});p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLA',m.text().slice(0,300))});
await p.addInitScript(()=>localStorage.setItem('geoda-opciones','{"calidad":"baja"}'));
await p.goto('http://localhost:5173/#piedra-1');await p.waitForFunction(()=>window.geoda,{timeout:60000});
await p.evaluate(async([lado,modo])=>{geoda.manual=true;const G=await import('/src/galeria.ts'),E=await import('/src/dibujo/escena.ts'),M=await import('/src/datos/minerales.ts'),F=await import('/src/datos/rasgos.ts');const c=document.createElement('canvas');const e=await E.Escena.crear(c,modo[3]==='a'?'alta':'media');
const N={mina:'cantera',recubrimiento:'normal',interior:'normal',anomalia:'normal',tamano:'grande'};
const L=modo.startsWith('min')?M.MINERALES.slice(8).flatMap((m,i)=>m.paletas.map((q,k)=>({s:500+i*4+k,f:{...N,mineral:m.id,color:q.id},ab:true,n:m.id+' '+q.id}))):F.FORMAS.slice(6).flatMap((f,i)=>[0,1,2,3].flatMap(k=>[{s:900+i*4+k,f:{...N,forma:f.id},ab:k===3,n:f.id}]));
window.uno=async(i)=>{const x=L[i];if(!x)return null;const v=await G.retratar(e,x.s,x.ab,lado,x.f);const u=c.toDataURL('image/jpeg',.92);v.liberar();return [u,x.n]}},[+lado,modo]);
for(let i=+d;i<+h;i++){const r=await p.evaluate(i=>uno(i),i);if(!r)break;fs.writeFileSync(`${out}-${String(i).padStart(3,'0')}.jpg`,Buffer.from(r[0].split(',')[1],'base64'))}
await b.close();console.log('hecho',d)})().catch(e=>{console.log('FALLO',e.message);process.exit(1)})
