// ecomina.ts parte partes : cuánto se cobra por moneda gastada en cada mina, y cómo acaba
const R='/home/user/juego-segun-plan.md-version-0.1/';const {ATENTO,EXPERTO,conExperiencia,jugar}=await import(R+'tests/jugadores.ts');const {MINAS}=await import(R+'src/datos/minas.ts');const {crearPiedra}=await import(R+'src/reglas/piedra.ts');const {Azar}=await import(R+'src/reglas/azar.ts');
const [k,n]=process.argv.slice(2).map(Number),N=5000;
const S={minerales:20,formas:12,minas:(await import(R+'src/datos/minas.ts')).VEINTE_MINAS};
MINAS.forEach((m:any,i:number)=>{if(i%n!==k)return;let t=m.id.padEnd(12)+String(m.precio).padStart(4);
for(const [nom,j] of [['atento',ATENTO],['experto',EXPERTO]] as any){const x=conExperiencia(j,2500,{mina:m.id});let v:number[]=[],c=0,ab=0,ro=0,g=0,pr=0;for(let s=0;s<N;s++){const p=crearPiedra(s*31+7,{mina:m.id},1,S),r=jugar(p,x,new Azar(s,'eco'));v.push(r.valor/p.precio);pr+=p.precio;c+=1;if(r.e.abierta)ab++;if(r.e.rota)ro++;g+=r.e.golpes.length}
// recortada: lo que pasa de 12 veces el precio cuenta como 12, para que un golpe de suerte no mande
const med=v.reduce((a,b)=>a+b,0)/c,rec=v.reduce((a,b)=>a+Math.min(12,b),0)/c;t+=` | ${nom} x${med.toFixed(2)} (rec ${rec.toFixed(2)}) abre ${(ab/c*100).toFixed(0)}% rompe ${(ro/c*100).toFixed(0)}% golpes ${(g/c).toFixed(1)}`;if(nom==='atento')t+=` precio ${(pr/c).toFixed(0)}`}
console.log(t)});
