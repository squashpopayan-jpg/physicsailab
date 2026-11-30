const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;
const Pm=nl.plants.maglev;const y0=0.01;const e=Pm.equil(y0);console.log('equil',e);
const L=Pm.lin(y0);console.log('A',JSON.stringify(L.A),'B',JSON.stringify(L.B));
console.log('eig',la.eig(L.A));
// LQR
for(const [q,r] of [[1e4,1],[1e6,1],[1e6,10]]){
 const Q=[[q,0],[0,1]],R=[[r]];const K=ss.lqr(L.A,L.B,Q,R).K;console.log('q',q,'r',r,'K',K[0]);
 // closed-loop poles
 const Acl=L.A.map((row,i)=>row.map((v,j)=>v-L.B[i][0]*K[0][j]));console.log('poles',la.eig(Acl).map(x=>[+x[0].toFixed(1),+x[1].toFixed(1)]));
 for(const d of [0.0005,0.001,0.002,0.003,0.004,0.005,-0.001,-0.002,-0.003,-0.0035]){ // initial gap offset
  const f=(x,u)=>Pm.f(x,Math.max(0,e.i0+u),0);
  const r2=nl.simulate(f,[y0+d,0],0.5,0.0002,(t,x)=>{const dx=[x[0]-y0,x[1]];return -(K[0][0]*dx[0]+K[0][1]*dx[1]);},2);
  const last=r2.x[r2.x.length-1];const ymax=Math.max(...r2.x.map(v=>v[0])),ymin=Math.min(...r2.x.map(v=>v[0]));
  console.log('  d',d,'end y',last[0].toFixed(5),'range',ymin.toFixed(4),ymax.toFixed(4),'umax',Math.max(...r2.u.map(Math.abs)).toFixed(2));
 }
}
