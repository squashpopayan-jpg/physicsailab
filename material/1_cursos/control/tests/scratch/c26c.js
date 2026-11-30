const EM=require('../../src/core/35-nl.js');const {ss,la,mpc}=EM;
const Ts=0.2,A=[[1,Ts],[0,1]],B=[[Ts*Ts/2],[Ts]],Q=[[1,0],[0,0.1]],R=[[0.1]];
const cost=(o)=>{let J=0;for(let k=0;k<o.x.length;k++)J+=o.x[k][0]**2*Q[0][0]+o.x[k][1]**2*Q[1][1]+R[0][0]*o.u[k]**2;return J;};
const settle=(o,tol)=>{let last=-1;for(let k=0;k<o.x.length;k++)if(Math.abs(o.x[k][0])>tol||Math.abs(o.x[k][1])>tol)last=k;return (last+1)*Ts;};
const mn=(o)=>Math.min(...o.x.map(q=>q[0]));
for(const [N,um,x0] of [[8,0.5,5],[1,0.5,5],[3,0.5,5],[5,0.5,5],[10,0.5,5],[8,1,5],[8,3,5],[8,0.3,5],[8,0.5,8]]){
 const c=mpc.setup(A,B,Q,R,N,-um,um);const m=mpc.simulate(c,[x0,0],75),l=mpc.simulate(c,[x0,0],75,{unconstrained:true});
 console.log(`N${N} um${um} x0${x0}: Jm ${cost(m).toFixed(1)} Jl ${cost(l).toFixed(1)} (${(100*(cost(l)-cost(m))/cost(m)).toFixed(1)}%) min ${mn(m).toFixed(2)}/${mn(l).toFixed(2)} ts ${settle(m,0.05).toFixed(1)}/${settle(l,0.05).toFixed(1)}`);
}
// prediccion
for(const err of [false,true]){const N=6,um=1;const Bt=err?B.map(r=>[r[0]/1.4]):B;const c=mpc.setup(A,B,Q,R,N,-um,um);
 const o=mpc.simulate(c,[5,0],50,{plant:(x,u)=>la.mulv(A,x).map((v,i)=>v+Bt[i][0]*u)});
 for(const k of [0,6,20]){const xk=o.x[k];c.warm=null;const U=mpc.solve(c,xk);const {Sx,Su}=mpc.matrices(A,B,N);const xp=la.mulv(Sx,xk).map((v,i)=>v+la.mulv(Su,U)[i]);const sat=U.filter(u=>Math.abs(u)>um-1e-6).length;
  console.log('err',err,'k',k,'x',xk.map(v=>v.toFixed(2)),'u',o.u[k].toFixed(3),'xN',xp[2*N-2].toFixed(2),'sat',sat,'x1pred err',(la.mulv(A,xk)[0]+Bt[0][0]*o.u[k]-(la.mulv(A,xk)[0]+B[0][0]*U[0])).toFixed(4));}
 console.log('  min x',mn(o).toFixed(2),'settle',settle(o,0.05));}
