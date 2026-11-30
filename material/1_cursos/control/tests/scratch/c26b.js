const EM=require('../../src/core/35-nl.js');const {ss,la,nl,mpc}=EM;
const A=[[1.2]],B=[[1]],Q=[[1]],R=[[0.1]];
const lq=ss.dlqr(A,B,Q,R);console.log('K',lq.K);
for(const x0 of [2,3.5,4.5,4.9,5.2]){
 const c1=mpc.setup(A,B,Q,R,1,-1,1);const un=mpc.simulate(c1,[x0],40,{unconstrained:true});
 const out=[`x0 ${x0} LQRclip end ${un.x[39][0].toExponential(2)}`];
 for(const N of [1,3,6,12]){const c=mpc.setup(A,B,Q,R,N,-1,1);const r=mpc.simulate(c,[x0],40);out.push(`N${N} end ${r.x[39][0].toExponential(2)}`);}
 console.log(out.join(' | '));}
