// elíptica completa K(m) por AGM (copia de EM.M.ellipKE)
function ellipK(m){let a=1,b=Math.sqrt(1-m);for(let i=0;i<30;i++){const an=(a+b)/2,bn=Math.sqrt(a*b);a=an;b=bn;}return Math.PI/(2*a);}
for (const a of [10,40,60,90,120,170]){const th=a*Math.PI/180,m=Math.pow(Math.sin(th/2),2),T0=2*Math.PI/Math.sqrt(9.81),T=4/Math.sqrt(9.81)*ellipK(m);console.log(a,'T',T.toFixed(4),'T0',T0.toFixed(4),'ratio',(T/T0).toFixed(4),'err%',(100*(T0-T)/T).toFixed(2),'sin err %',(100*(th-Math.sin(th))/Math.sin(th)).toFixed(2));}
// maglev
const Pm=require('../../src/core/35-nl.js').nl.plants.maglev;const nl=require('../../src/core/35-nl.js').nl;
for(const [y0mm,dy] of [[20,0.3],[10,0.3],[20,-0.3]]){const y0=y0mm/1000,e=Pm.equil(y0),pole=Math.sqrt(2*9.81/y0);const s=nl.simulate((x,u)=>Pm.f(x,u),[y0+dy/1000,0],0.5,0.5/1500,()=>e.i0,4);let tc=NaN;for(let k=0;k<s.t.length;k++){const y=s.x[k][0];if(y<=0.0005||y>3*y0){tc=s.t[k];break;}}console.log('maglev',y0mm,dy,'i0',e.i0.toFixed(4),'pole',pole.toFixed(2),'tau ms',(1000/pole).toFixed(1),'tc ms',(tc*1000).toFixed(1));}
