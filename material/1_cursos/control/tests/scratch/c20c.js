const EM=require('../../src/core/35-nl.js');const {ct,ss,la}=EM;
const A=[[1,1],[0,1]],B=[[0],[1]],C=[[1,0]];
function doyle(q,sig){const K=ss.lqr(A,B,la.scale([[1,1],[1,1]],q),[[1]]).K[0];const L=ss.lqe(A,C,la.scale([[1,1],[1,1]],sig),[[1]]).L;
 const Ac=la.sub(la.sub(A,la.mul(B,[K])),la.mul(L,C));const Gc=ss.ss2tf(ss.make(Ac,L,[K],[[0]]));const Lp=ct.series(Gc,ss.ss2tf(ss.make(A,B,C)));
 const stLQG=g=>la.eig(la.vcat(la.hcat(A,la.scale(la.mul(B,[K]),-g)),la.hcat(la.mul(L,C),Ac))).every(r=>r[0]<-1e-9);
 const stLQR=g=>la.eig(la.sub(A,la.scale(la.mul(B,[K]),g))).every(r=>r[0]<-1e-9);
 const range=st=>{if(!st(1))return [NaN,NaN];let lo=0.05,hi=Infinity;for(let g=1;g>0.05;g-=0.0005)if(!st(g)){lo=g+0.0005;break;}for(let g=1;g<60;g*=1.0005)if(!st(g)){hi=g/1.0005;break;}return [lo,hi];};
 let md=Infinity;for(const w of ct.logspace(-3,3.5,4000)){const l=ct.fr(Lp,w);md=Math.min(md,Math.hypot(1+l[0],l[1]));}
 return {K:K.map(v=>+v.toFixed(2)),L:L.map(r=>+r[0].toFixed(2)),lqg:range(stLQG).map(v=>+v.toFixed(4)),lqr:range(stLQR).map(v=>+v.toFixed(3)),minD:+md.toFixed(4)};}
for (const v of [1,10,100,1000,10000,1e6]) console.log('q=sigma',v,JSON.stringify(doyle(v,v)));
console.log('q=10 fixed, sigma varying');for (const sg of [1,100,1e4,1e6,1e8]) console.log(sg,JSON.stringify(doyle(10,sg)));
console.log('q=1e4 sigma 1',JSON.stringify(doyle(1e4,1)));console.log('q=1 sigma 1e4',JSON.stringify(doyle(1,1e4)));
