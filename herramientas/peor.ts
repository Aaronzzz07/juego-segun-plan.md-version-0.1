const R='/home/user/juego-segun-plan.md-version-0.1/';const {ATENTO,EXPERTO,jugar}=await import(R+'tests/jugadores.ts');const {piedraDelDia}=await import(R+'src/reglas/dia.ts');const {fechaDe,diasDe}=await import(R+'src/reglas/fechas.ts');const {Azar}=await import(R+'src/reglas/azar.ts');
const [k,n]=process.argv.slice(2).map(Number),por:any={};
for(let i=k;i<900;i+=n){const f=fechaDe(diasDe('2026-12-26')+i),p=piedraDelDia(f);const o=por[p.mina]??=[0,0,0,0];if(p.fisura){o[3]++;continue}let e=0,a=0;for(let v=0;v<40;v++){if(jugar(p,EXPERTO,new Azar(v,'rato')).e.abierta)e++;if(jugar(p,ATENTO,new Azar(v,'rato')).e.abierta)a++}
o[0]++;o[1]+=e/40;o[2]+=a/40;if(e<=8)console.log(f,p.mina,p.temperamento,p.segundo??'',p.tamano,p.recubrimiento,p.interior,p.anomalia,'exp',e/40,'at',a/40,'d/a',p.dureza,p.aguante)}
if(k===0)for(const m in por)console.log(m,por[m].map((x:number)=>+x.toFixed(1)).join(' '))
