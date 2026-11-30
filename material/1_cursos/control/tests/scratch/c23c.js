const EM=require('../../src/core/35-nl.js');const {ct,ss,la,poly,pid}=EM;
function test(Kp,Ti,dk,thmax){const P0=ct.tf([1],[1,2,1]);const C=pid.tf(Kp,Ti,0,10);const L0=ct.series(C,P0);const T=ct.comp(L0);
 const ws=ct.logspace(-2,2.5,600);const W=w=>{let m=0;for(const k of [1-dk,1+dk])for(let th=0;th<=thmax+1e-9;th+=thmax/12||1){m=Math.max(m,Math.hypot(k*Math.cos(w*th)-1,-k*Math.sin(w*th)));}return m;};
 let hinf=0;for(const w of ws)hinf=Math.max(hinf,W(w)*ct.mag(T,w));
 let unstable=0,total=0;for(const k of [1-dk,1-dk/2,1,1+dk/2,1+dk])for(const th of [0,thmax/2,thmax]){total++;const P=ct.series(ct.tf([k],[1,2,1]),ct.pade(th||1e-9,5));const cl=ct.feedback(ct.series(C,P));if(!ct.poles(cl).every(p=>p[0]<-1e-9))unstable++;}
 return {hinf:+hinf.toFixed(3),unstable,total};}
for (const [Kp,Ti,dk,th] of [[1,2,0.5,0.3],[2,2,0.5,0.3],[3,2,0.5,0.3],[4,2,0.5,0.3],[5,2,0.5,0.3],[2,2,0.5,0.1],[2,2,0.5,0.6],[2,2,0.2,0.3],[1,2,0.8,0.3]]) console.log(Kp,Ti,dk,th,JSON.stringify(test(Kp,Ti,dk,th)));
// nominal Kcrit for PI with P0
for (const Kp of [1,2,3,4,5,6]){const L=ct.series(pid.tf(Kp,2,0,10),ct.tf([1],[1,2,1]));const m=ct.margins(L,[1e-3,1e3]);console.log('Kp',Kp,'gm dB',m.gmdb.toFixed(1),'pm',m.pm.toFixed(1),'Ms',ct.peak(w=>ct.mag(ct.sens(L),w),1e-3,1e3).v.toFixed(2));}
