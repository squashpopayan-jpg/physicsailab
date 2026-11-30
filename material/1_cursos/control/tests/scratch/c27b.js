const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;
const Pm=nl.plants.maglev;const y0=0.01;const e=Pm.equil(y0);const L=Pm.lin(y0);
function run(q,r,d,imax,T=0.6){const K=ss.lqr(L.A,L.B,[[q,0],[0,1]],[[r]]).K[0];
 const f=(x,i)=>{ if(x[0]<=0.0002) return [0,0]; return Pm.f(x,i,0);};
 const o=nl.simulate(f,[y0+d,0],T,0.0002,(t,x)=>Math.max(0,Math.min(imax,e.i0-(K[0]*(x[0]-y0)+K[1]*x[1]))),2);
 const ys=o.x.map(v=>v[0]);const end=ys[ys.length-1];let out='ok';if(end>0.03||ys.some(v=>v>0.05))out='cae';else if(end<0.002||ys.some(v=>v<0.0002))out='se pega';else if(Math.abs(end-y0)>5e-4)out='no converge '+end.toFixed(4);
 return out+' umaxI '+Math.max(...o.u).toFixed(2);}
for(const [q,r] of [[1e4,1],[1e6,10]]) for(const imax of [0.8,1.2]){console.log('q',q,'r',r,'imax',imax);
 const res=[];for(const d of [-0.008,-0.006,-0.005,-0.004,-0.003,0.002,0.004,0.006,0.008,0.010]) res.push(d+':'+run(q,r,d,imax));console.log(res.join('\n'));}
