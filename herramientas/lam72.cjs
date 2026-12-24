// lam72.cjs salida desde hasta lado : cada mina, dos cerradas y dos abiertas (con lo que traigan)
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,out,d,h,lado]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:300,height:300}});p.on('pageerror',e=>console.log('ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('CONSOLA',m.text().slice(0,300))});
await p.addInitScript(()=>localStorage.setItem('geoda-opciones','{"calidad":"baja"}'));
await p.goto('http://localhost:5173/#piedra-1');await p.waitForFunction(()=>window.geoda,{timeout:60000});
await p.evaluate(async lado=>{geoda.manual=true;const G=await import('/src/galeria.ts'),E=await import('/src/dibujo/escena.ts'),M=await import('/src/datos/minas.ts'),P=await import('/src/reglas/piedra.ts');const c=document.createElement('canvas');const e=await E.Escena.crear(c,'media');
let L=M.MINAS.slice(5).flatMap((m,i)=>[0,1,2,3].map(k=>{let s=300+i*4+k;if(m.id==='kimberley'&&k>0)while(!P.crearPiedra(s,{mina:m.id}).diamante)s++;return{s,m:m.id,ab:k>1}}));
window.uno=async i=>{const x=L[i];if(!x)return null;const v=await G.retratar(e,x.s,x.ab,lado,{mina:x.m});const u=c.toDataURL('image/jpeg',.92);const q=v.piedra;v.liberar();return [u,[i,x.m,q.mineral,q.recubrimiento,q.interior,q.anomalia,q.diamante||''].join(' ')]}},+lado);
for(let i=+d;i<+h;i++){const r=await p.evaluate(i=>uno(i),i);if(!r)break;fs.writeFileSync(`${out}-${String(i).padStart(3,'0')}.jpg`,Buffer.from(r[0].split(',')[1],'base64'));console.log(r[1])}
await b.close()})().catch(e=>{console.log('FALLO',e.message);process.exit(1)})
