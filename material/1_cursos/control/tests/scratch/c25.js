const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;const PI=Math.PI;
const ref=require('../../tests/referencias.json');console.log('vdp refs',JSON.stringify(ref.vdp));
for (const mu of [0.1,0.5,1,2,3,4]){const sim=nl.simulate(nl.vdp(mu),[0.1,0],200,0.005,()=>0,2);const tail=sim.x.filter((_,k)=>sim.t[k]>120);const amp=Math.max(...tail.map(x=>Math.abs(x[0])));const pk=[];for(let k=1;k<sim.x.length-1;k++)if(sim.t[k]>120&&sim.x[k][0]>sim.x[k-1][0]&&sim.x[k][0]>sim.x[k+1][0])pk.push(sim.t[k]);console.log('mu',mu,'amp',amp.toFixed(3),'period',((pk[pk.length-1]-pk[0])/(pk.length-1)).toFixed(3));}
// lyapunov linear
const A=[[0,1],[-2,-3]];const P=la.lyap(la.T(A),[[1,0],[0,1]]);console.log('P (A^T P + P A = -I)',JSON.stringify(P.map(r=>r.map(v=>+v.toFixed(4)))),'eig',la.eig(P));
// DF limit cycle sims
function relaySim(K,M,hys,T=200){const S=ss.tf2ss(ct.tf([K],[1,2,1,0]));const h=0.002;let x=[0,0,0.1];let s=1;const ys=[],ts=[];for(let k=0;k<T/h;k++){const y=S.C[0].reduce((a,c,i)=>a+c*x[i],0);const e=-y;if(e>hys)s=1;else if(e<-hys)s=-1;const u=M*s;x=nl.rk4((xx,uu)=>la.mulv(S.A,xx).map((v,i)=>v+S.B[i][0]*uu),x,u,0,h);ys.push(y);ts.push(k*h);}
 const tail=ys.slice(Math.floor(ys.length*0.6));let mx=-1e9,mn=1e9;for(const v of tail){if(v>mx)mx=v;if(v<mn)mn=v;}const amp=(mx-mn)/2;const ups=[];for(let k=Math.floor(ys.length*0.6)+1;k<ys.length;k++)if(ys[k-1]<0&&ys[k]>=0)ups.push(ts[k]);const per=(ups[ups.length-1]-ups[0])/(ups.length-1);return {amp:+amp.toFixed(4),per:+per.toFixed(3),w:+(2*PI/per).toFixed(3)};}
for (const [K,M,h] of [[1,1,0],[2,1,0],[4,1,0],[1,2,0],[2,1,0.1]]){const m=ct.margins(ct.tf([K],[1,2,1,0]));console.log('relay K',K,'M',M,'hys',h,'sim',JSON.stringify(relaySim(K,M,h)),'DF: w',m.wpc.toFixed(3),'A',(4*M/PI/m.gm).toFixed(4));}
// saturation DF
for (const K of [3,4,6,10]){const m=ct.margins(ct.tf([K],[1,2,1,0]));const Nneed=1/m.gm; // N(A) = 1/|G(jw180)| ... need N=1/|G|
 const lc=nl.df.limitCycle(ct.tf([K],[1,2,1,0]),(A)=>nl.df.sat(A,1,1));console.log('sat K',K,'gm',m.gm.toFixed(3),JSON.stringify(lc));}
function satSim(K,T=400){const S=ss.tf2ss(ct.tf([K],[1,2,1,0]));const h=0.002;let x=[0,0,0.05];const ys=[],ts=[];for(let k=0;k<T/h;k++){const y=S.C[0].reduce((a,c,i)=>a+c*x[i],0);const u=Math.max(-1,Math.min(1,-y));x=nl.rk4((xx,uu)=>la.mulv(S.A,xx).map((v,i)=>v+S.B[i][0]*uu),x,u,0,h);ys.push(y);ts.push(k*h);}
 const tail=ys.slice(Math.floor(ys.length*0.7));let mx=-1e9,mn=1e9;for(const v of tail){if(v>mx)mx=v;if(v<mn)mn=v;}const amp=(mx-mn)/2;const ups=[];for(let k=Math.floor(ys.length*0.7)+1;k<ys.length;k++)if(ys[k-1]<0&&ys[k]>=0)ups.push(ts[k]);const per=(ups[ups.length-1]-ups[0])/(ups.length-1);return {amp:+amp.toFixed(3),w:+(2*PI/per).toFixed(3),maxy:0};}
for (const K of [1.5,2.5,3,4,6,10]) console.log('sat sim K',K,JSON.stringify(satSim(K)));
