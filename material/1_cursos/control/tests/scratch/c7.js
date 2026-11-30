const EM=require('../../src/core/35-nl.js');const {ct,poly,ss}=EM;
const PRE={A:{num:[1],den:[1,3,2,0],Kmax:60},B:{num:[1,3],den:[1,3,2,0],Kmax:200},C:{num:[1],den:poly.mul([1,0],[1,4,5]),Kmax:80},D:{num:[1],den:poly.mul(poly.mul([1,1],[1,2]),[1,3]),Kmax:150},E:{num:[1,-1],den:poly.mul([1,1],[1,2]),Kmax:60}};
const dz=(rts)=>{const c=rts.filter(r=>r[1]>1e-6).sort((a,b)=>b[0]-a[0])[0];return c?-c[0]/Math.hypot(c[0],c[1]):1;};
for (const [k,P] of Object.entries(PRE)){const G=ct.tf(P.num,P.den);const t0=Date.now();const loc=ct.rlocus(G,{Kmax:P.Kmax,extent:3});const dt=Date.now()-t0;
 const as=ct.asymptotes(G),bk=ct.breakaway(G),kc=ct.kcrit(G,1e5);
 console.log(k,'time',dt,'ms steps',loc.K.length,'Kend',loc.K[loc.K.length-1].toFixed(1),'asy',as.angles.join(','),'cent',as.centroid,'brk',JSON.stringify(bk.map(b=>[+b.s.toFixed(4),+b.K.toFixed(4)])),'kcrit',JSON.stringify(kc.map(q=>[+q.K.toFixed(4),+q.w.toFixed(4)])));
 for (const zt of [0.5,0.707]){let found=null;for(const K of ct.logspace(-3,Math.log10(P.Kmax),4000)){const rts=poly.roots(poly.add(P.den,poly.scale(P.num,K)));if(rts.some(r=>r[1]>1e-6)&&dz(rts)<=zt){found=[K,rts];break;}}
  if(found){const T=ct.feedback(ct.tf(P.num.map(c=>c*found[0]),P.den));const r=ss.stepTF(T,40,4001);const si=ct.stepInfo(r.t,r.y,ct.dcgain(T));console.log('   zeta',zt,'K',found[0].toFixed(4),'poles',found[1].map(q=>q[0].toFixed(3)+(q[1]?(q[1]>0?'+':'')+q[1].toFixed(3)+'j':'')).join(' '),'Mp',si.overshoot.toFixed(1),'ts',si.settling.toFixed(2),'dc',ct.dcgain(T).toFixed(3));}}
}
// departure angle C
const GC=ct.tf(PRE.C.num,PRE.C.den);const ps=ct.poles(GC);console.log(JSON.stringify(ps.map((p,i)=>[p,ct.departure(GC,i)])));
// efecto: zero z, pole p
for (const z of [0.5,1,2,3,5,10]) {const G=ct.tf([1,z],poly.mul([1,3,2],[1,0]));console.log('zero',z,JSON.stringify(ct.kcrit(G,1e5).map(q=>[+q.K.toFixed(2),+q.w.toFixed(3),q.toUnstable])),'brk',JSON.stringify(ct.breakaway(G).map(b=>[+b.s.toFixed(3),+b.K.toFixed(3)])));}
for (const p of [0.5,1,3,10,30]) {const G=ct.tf([1],poly.mul(poly.mul([1,3,2],[1,0]),[1,p]));console.log('pole',p,JSON.stringify(ct.kcrit(G,1e6).map(q=>[+q.K.toFixed(2),+q.w.toFixed(3),q.toUnstable])));}
