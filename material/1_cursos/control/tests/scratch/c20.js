const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;
const A=[[1,1],[0,1]],B=[[0],[1]],C=[[1,0]];
function doyle(q,sig){const lq=ss.lqr(A,B,la.scale([[1,1],[1,1]],q),[[1]]);const K=lq.K[0];
 const kal=ss.lqe(A,C,la.scale(la.mul(B,la.T(B)),sig),[[1]]);const L=kal.L;
 const Ac=la.sub(la.sub(A,la.mul(B,[K])),la.mul(L,C));const Gc=ss.ss2tf(ss.make(Ac,L,[K],[[0]]));
 const P=ss.ss2tf(ss.make(A,B,C));const Lp=ct.series(Gc,P);
 // loop gain scan: closed-loop with plant gain g
 const stable=(g)=>{const Aa=la.vcat(la.hcat(A,la.scale(la.mul(B,[K]),-g)),la.hcat(la.mul(L,C),Ac));return la.eig(Aa).every(r=>r[0]<-1e-9);};
 let lo=NaN,hi=NaN;if(stable(1)){for(let g=1;g>0.2;g-=0.0005){if(!stable(g)){lo=g+0.0005;break;}}for(let g=1;g<5;g+=0.0005){if(!stable(g)){hi=g-0.0005;break;}}}
 const m=ct.margins(Lp,[1e-3,1e4]);
 // lqr alone margins
 const Pl=ss.ss2tf(ss.make(A,B,[K]));const ml=ct.margins(Pl,[1e-3,1e4]);
 let minD=Infinity;for(const w of ct.logspace(-3,4,4000)){const l=ct.fr(Lp,w);minD=Math.min(minD,Math.hypot(1+l[0],l[1]));}
 return {K:K.map(v=>+v.toFixed(2)),L:L.map(r=>+r[0].toFixed(2)),range:[lo,hi].map(v=>+v.toFixed(3)),pm:+m.pm.toFixed(1),minD:+minD.toFixed(3),lqrPm:+ml.pm.toFixed(1)};}
for (const v of [1,10,100,1000,1e4]) console.log(v,JSON.stringify(doyle(v,v)));
console.log('q=1e4 sig=1',JSON.stringify(doyle(1e4,1)),'q=1 sig=1e4',JSON.stringify(doyle(1,1e4)));
// discrete kalman tracking numbers
const dt=0.1;for (const [sa,sm] of [[0.5,1],[0.5,3],[2,1],[0.1,1]]){const Ad=[[1,dt],[0,1]];const Qd=la.scale([[dt**4/4,dt**3/2],[dt**3/2,dt**2]],sa*sa);const Rd=[[sm*sm]];const kal=ss.dlqe(Ad,[[1,0]],Qd,Rd);console.log('sa',sa,'sm',sm,'K',kal.K.map(r=>+r[0].toFixed(4)),'P- diag',[kal.P[0][0],kal.P[1][1]].map(v=>+Math.sqrt(v).toFixed(3)));}
console.log('--- LTR: q fixed = 10, sigma varying (noise grows -> recovers LQR margins)');
for (const sg of [1,100,1e4,1e6,1e8]) console.log('q=10 sigma',sg,JSON.stringify(doyle(10,sg)));
