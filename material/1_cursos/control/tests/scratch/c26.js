const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,mpc,poly}=EM;
const Ts=0.2;const A=[[1,Ts],[0,1]],B=[[Ts*Ts/2],[Ts]];
const Q=[[1,0],[0,0.1]],R=[[0.1]];
function cost(o){let J=0;for(let k=0;k<o.x.length;k++){const x=o.x[k],u=o.u[k];J+=x[0]*x[0]*Q[0][0]+x[1]*x[1]*Q[1][1]+R[0][0]*u*u;}return J;}
const x0=[5,0];
const lq=ss.dlqr(A,B,Q,R);console.log('K',lq.K,'P',JSON.stringify(lq.P));
for(const umax of [0.5,1,3]){
 const c=mpc.setup(A,B,Q,R,1,-umax,umax);
 const un=mpc.simulate(c,x0,100,{unconstrained:true});console.log('umax',umax,'LQR clip J',cost(un).toFixed(2),'xend',un.x[99].map(v=>v.toFixed(3)),'maxx',Math.max(...un.x.map(x=>x[0])).toFixed(2),'min x',Math.min(...un.x.map(x=>x[0])).toFixed(2));
 for(const N of [2,3,5,10,20,40]){const cc=mpc.setup(A,B,Q,R,N,-umax,umax);const t0=Date.now();const r=mpc.simulate(cc,x0,100);console.log('  N',N,'J',cost(r).toFixed(2),'min x',Math.min(...r.x.map(x=>x[0])).toFixed(2),'xend',r.x[99].map(v=>v.toFixed(3)),'ms',Date.now()-t0);}
}
