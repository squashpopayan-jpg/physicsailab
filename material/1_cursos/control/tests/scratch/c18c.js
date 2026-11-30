const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;
const lin=nl.plants.cartpole.lin();const C2=[[1,0,0,0],[0,0,1,0]];
for (const [q,r] of [[1e-2,1e-4],[1,1e-4],[1e2,1e-4],[1e-2,1e-6],[1,1e-6],[1e-4,1e-6]]){const kal=ss.lqe(lin.A,C2,la.diag([0,q,0,q]),la.diag([r,r]));const ev=la.eig(la.sub(lin.A,la.mul(kal.L,C2)));console.log(q,r,'Lmax',Math.max(...kal.L.flat().map(Math.abs)).toFixed(1),ev.map(e=>e[0].toFixed(1)+(e[1]?'±'+Math.abs(e[1]).toFixed(1)+'j':'')).join(' '));}
