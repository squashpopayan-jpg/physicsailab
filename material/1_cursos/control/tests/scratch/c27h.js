const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl}=EM;
const Pm=nl.plants.maglev,y0=0.01,e=Pm.equil(y0),L=Pm.lin(y0);
function maglev(q,imax,dmm,T=0.5,h=0.0002){const K=ss.lqr(L.A,L.B,[[q,0],[0,1]],[[1]]).K[0];const d=dmm/1000;
 const f=(x,i)=>x[0]<=0.0002?[0,0]:Pm.f(x,i,0);
 const nlr=nl.simulate(f,[y0+d,0],T,h,(t,x)=>Math.max(0,Math.min(imax,e.i0-(K[0]*(x[0]-y0)+K[1]*x[1]))),2);
 const lin=nl.simulate((x,u)=>la.mulv(L.A,x).map((v,i)=>v+L.B[i][0]*u),[d,0],T,h,(t,x)=>-(K[0]*x[0]+K[1]*x[1]),2);
 const ys=nlr.x.map(v=>v[0]);const end=ys[ys.length-1];let res='ok';
 if(ys.some(v=>v>0.04))res='cae';else if(ys.some(v=>v<0.0002))res='se pega';
 const ilin=lin.x.map((x,k)=>e.i0+lin.u[k]);
 // settle 2% of d (|y-y0|<0.02*|d| or 20 um)
 let ts=0;const tol=Math.max(2e-5,0.02*Math.abs(d));for(let k=ys.length-1;k>=0;k--)if(Math.abs(ys[k]-y0)>tol){ts=nlr.t[k];break;}
 const ip=Math.max(...nlr.u);const il=Math.max(...ilin);
 const pol=la.eig(L.A.map((row,i)=>row.map((v,j)=>v-L.B[i][0]*K[j]))).map(z=>[+z[0].toFixed(1),+z[1].toFixed(1)]);
 return {res,end:+(end*1000).toFixed(3),ts:+ts.toFixed(3),ipk:+ip.toFixed(3),ilin:+il.toFixed(3),pol:JSON.stringify(pol[0]),K:K.map(v=>+v.toFixed(1))};}
for(const [q,im,d] of [[1e4,0.8,5],[1e4,1.3,5],[1e4,0.8,7.5],[1e4,0.8,8],[1e4,1.2,9],[1e4,0.8,-5],[1e4,0.8,-8],[1e6,0.8,5],[1e6,1.2,5],[1e3,0.8,3],[1e3,0.8,5],[1e7,0.8,5],[1e4,0.5,2],[1e4,0.5,3]]) console.log(q,im,d,JSON.stringify(maglev(q,im,d)));
console.log('--- extra');
for(const [q,im,d] of [[1e6,0.8,7.5],[1e6,0.8,8],[1e7,0.8,8],[1e3,0.8,7.5],[1e3,0.8,8]]) console.log(q,im,d,JSON.stringify(maglev(q,im,d)));
