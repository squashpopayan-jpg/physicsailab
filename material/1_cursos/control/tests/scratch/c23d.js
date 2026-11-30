const EM=require('../../src/core/35-nl.js');const {ct,ss,la,poly,pid}=EM;
function test(Kp,dk,thmax){const P0=ct.tf([1],[1,2,1]);const C=pid.tf(Kp,2,0,10);const L0=ct.series(C,P0);const T=ct.comp(L0);
 const ws=ct.logspace(-2,2.3,500);const Wf=w=>{let m=0;for(const k of [1-dk,1+dk])for(let i=0;i<=12;i++){const th=thmax*i/12;m=Math.max(m,Math.hypot(k*Math.cos(w*th)-1,k*Math.sin(w*th)));}return m;};
 let h=0;for(const w of ws)h=Math.max(h,Wf(w)*ct.mag(T,w));let unst=0;for(const k of [1-dk,1-dk/2,1,1+dk/2,1+dk])for(const f of [0,0.25,0.5,0.75,1]){const th=Math.max(f*thmax,1e-6);const P=ct.series(ct.tf([k],[1,2,1]),ct.pade(th,4));const cl=ct.feedback(ct.series(C,P));if(!ct.poles(cl).every(q=>q[0]<-1e-9))unst++;}
 const m=ct.margins(L0,[1e-3,1e3]);return {h:+h.toFixed(3),unst,pm:+m.pm.toFixed(1),Ms:+ct.peak(w=>ct.mag(ct.sens(L0),w),1e-3,1e3).v.toFixed(2)};}
for (const [Kp,dk,th] of [[1,0.5,0.3],[2,0.5,0.3],[3,0.5,0.3],[4,0.5,0.3],[5,0.5,0.3],[8,0.5,0.3],[2,0.5,0.6],[2,0.5,0.8],[2,0.2,0.3],[2,0.9,0.3]]) console.log(Kp,dk,th,JSON.stringify(test(Kp,dk,th)));
