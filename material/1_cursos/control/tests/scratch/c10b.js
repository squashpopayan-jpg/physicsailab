const EM=require('../../src/core/35-nl.js');const {ct,ss,poly}=EM;
for (const [K,th] of [[2,0],[1,0],[1,1],[1,1.5],[1,2.1],[2,0.5],[2,0.76],[3,0]]){const L=ct.tf([K],[1,3,2,0],th);const m=ct.margins(L,[1e-2,50]);const Lp=ct.series(ct.tf([K],[1,3,2,0]),ct.pade(th,5));const T=ct.feedback(Lp);const stable=ct.poles(T).every(q=>q[0]<-1e-9);const r=ss.stepTF(T,60,1200);const si=ct.stepInfo(r.t,r.y,1);const Ms=ct.peak(w=>{const l=ct.fr(L,w);return 1/Math.hypot(1+l[0],l[1]);},1e-2,50).v;console.log(K,th,'gm',m.gmdb.toFixed(2),'wpc',m.wpc.toFixed(3),'pm',m.pm.toFixed(1),'wgc',m.wgc.toFixed(3),'Dm',(m.pm*Math.PI/180/m.wgc).toFixed(3),'Ms',Ms.toFixed(2),'stable',stable,'Mp',si.overshoot.toFixed(0),'minPM bound',(1/(2*Math.sin(m.pm*Math.PI/360))).toFixed(2));}
// PM vs zeta rule
for (const z of [0.1,0.2,0.3,0.5,0.7,0.9]) console.log('zeta',z,'PM',ct.so.pm(z).toFixed(1),'100z',100*z);
// gain margin-> K ratio; D preset crit
const f=K=>ct.tf([K],[1,1],0.5);for (const K of [3.7,3.81,3.9]){console.log('D',K,ct.nyquistCount(f(K)));}
