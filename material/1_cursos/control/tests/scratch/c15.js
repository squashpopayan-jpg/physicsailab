const EM=require('../../src/core/35-nl.js');const {ct,ss,la,poly,nl}=EM;
const G=ct.tf([2],poly.mul(poly.mul([1,1],[1,2]),[1,3]));const S0=ss.tf2ss(G);console.log(JSON.stringify(S0));
const T=[[1,1,0],[0,1,1],[1,0,2]];const Ti=la.inv(T);const ST=ss.make(la.mul(la.mul(T,S0.A),Ti),la.mul(T,S0.B),la.mul(S0.C,Ti),S0.D);console.log(JSON.stringify(ST.A.map(r=>r.map(v=>+v.toFixed(3)))),JSON.stringify(ST.B),JSON.stringify(ST.C.map(r=>r.map(v=>+v.toFixed(3)))));
console.log('modal tf',JSON.stringify(ss.ss2tf(ss.make(la.diag([-1,-2,-3]),[[1],[1],[1]],[[1,-2,1]],[[0]]))));
console.log('dcgain',2/6);
// two-mass
for (const [k,c] of [[4,0.05],[4,0],[9,0.1]]){const A=[[0,1,0,0],[-2*k,-c,k,0],[0,0,0,1],[k,0,-2*k,-c]];console.log(k,c,JSON.stringify(la.eig(A).filter(q=>q[1]>=-1e-9).map(q=>q.map(v=>+v.toFixed(4)))),Math.sqrt(k),Math.sqrt(3*k));}
// beat: x1 only: energy exchange period: 2pi/(w2-w1)*2 ...
const w1=2,w2=Math.sqrt(12);console.log('beat period',2*Math.PI/(w2-w1),'full exchange 1/2 beat',Math.PI/(w2-w1));
// phase portrait default
const A=[[0,1],[-4,-1.2]];console.log(JSON.stringify(la.eig(A)),nl.classify(A));
