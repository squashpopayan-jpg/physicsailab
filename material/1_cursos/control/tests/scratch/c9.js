const EM=require('../../src/core/35-nl.js');const {ct,ss,poly}=EM;
// senoidal
const G=ct.tf([1],[1,0.5,1]);const w=0.8;console.log('sen',ct.mag(G,w),ct.phaseFn(G)(w), -ct.phaseFn(G)(w)*Math.PI/180/w);
// compuesto
const K=10,z=2,p=5,wn=12,ze=0.3;const den=poly.mul(poly.mul([1,0],[1/p,1]),[1/(wn*wn),2*ze/wn,1]);const Gc=ct.tf(poly.scale([1/z,1],K),den);const m=ct.margins(Gc,[1e-2,3e2]);console.log('comp',JSON.stringify(m));
const T=ct.feedback(Gc);console.log('cl stable',ct.poles(T).every(q=>q[0]<0),ct.poles(T).map(q=>q[0].toFixed(2)+(q[1]?(q[1]>0?'+':'')+q[1].toFixed(2)+'j':'')).join(' '));
// no min
for (const a of [0.5,2,10]){const Gn=ct.tf([-1/a,1],poly.mul([1/a,1],[1,1]));const r=ss.stepTF(Gn,8,2001);console.log('nm',a,Math.min(...r.y).toFixed(4));}
// factor errors
console.log('corner pole mag',ct.db(ct.mag(ct.tf([1],[1,1]),1)),ct.phaseFn(ct.tf([1],[1,1]))(1));
console.log('par z=0.2 at wn',ct.db(ct.mag(ct.tf([1],[1,0.4,1]),1)),20*Math.log10(1/(2*0.2)),ct.so.resPeak(0.2),ct.db(ct.so.resPeak(0.2)),ct.so.resFreq(0.2,1));
console.log('Mr table'); for (const z of [0.1,0.2,0.3,0.5,0.7]) console.log(z, ct.so.resPeak(z).toFixed(3), ct.db(ct.so.resPeak(z)).toFixed(2), ct.so.resFreq(z,1).toFixed(3), ct.so.bandwidth(z,1).toFixed(3));
// two-point decades: first-order
console.log('1/(s+1) at 0.1,1,10', [0.1,1,10].map(w=>ct.db(ct.mag(ct.tf([1],[1,1]),w)).toFixed(2)), [0.1,1,10].map(w=>ct.phaseFn(ct.tf([1],[1,1]))(w).toFixed(2)));
