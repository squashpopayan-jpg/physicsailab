const EM=require('../../src/core/35-nl.js');require('../../src/core/34-dg.js');const {ct,ss,la,poly,dg,cx}=EM;
// ZOH of 1/(s+1)
const G=ct.tf([1],[1,1]);for (const T of [0.1,0.5,1,2]){const Gz=dg.c2d(G,T,'zoh');console.log('T',T,JSON.stringify(Gz.num.map(v=>+v.toFixed(4))),JSON.stringify(Gz.den.map(v=>+v.toFixed(4))));}
console.log('poles map',JSON.stringify(dg.sToZ([-2,3],0.1).map(v=>+v.toFixed(4))));
// loop stability: plant K/(s(s+1)) with ZOH + P control
function stableK(T,K){const Gz=dg.c2d(ct.tf([K],[1,1,0]),T,'zoh');const cl=poly.add(Gz.den,Gz.num);return poly.roots(cl).every(r=>Math.hypot(...r)<1);}
for (const K of [1,2,5]){let Tc=NaN;for(let T=0.01;T<10;T+=0.01){if(!stableK(T,K)){Tc=T;break;}}console.log('K',K,'T crit',Tc.toFixed(2));}
// step response comparison K=2 T=0.1,0.5,1 vs continuous
for (const T of [0.05,0.2,0.5,1.0]){const Gz=dg.c2d(ct.tf([2],[1,1,0]),T,'zoh');const cl=dg.tf(Gz.num,poly.add(Gz.den,Gz.num),T);const N=Math.round(25/T);const y=dg.step(cl,N);const peak=Math.max(...y);console.log('K=2 T',T,'overshoot%',((peak-1)*100).toFixed(1),'poles',poly.roots(cl.den).map(r=>Math.hypot(...r).toFixed(3)).join(','));}
const Tc=ct.feedback(ct.tf([2],[1,1,0]));const r=ss.stepTF(Tc,25,2501);console.log('continuous overshoot',ct.stepInfo(r.t,r.y,1).overshoot);
// alias
for (const [f,fs] of [[9,10],[7,10],[11,10],[3,10],[60,50],[1000,1200]]) console.log(f,fs,dg.alias(2*Math.PI*f,1/fs)/(2*Math.PI));
// pole examples: z=0.8, z=0.8e^{±j0.6}, z=-0.7
for (const [r,th] of [[0.8,0],[0.9,0.5],[0.8,Math.PI],[1.0,0.3],[1.05,0.3]]) { const s=dg.zToS([r*Math.cos(th),r*Math.sin(th)],0.1); console.log('z',r,th,'s',s.map(v=>+v.toFixed(3)), 'zeta',(-s[0]/Math.hypot(...s)).toFixed(3)); }
