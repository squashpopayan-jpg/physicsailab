const EM=require('../../src/core/35-nl.js');const {ct,poly,ss}=EM;
const P={A:K=>ct.tf([K],poly.mul(poly.mul([1,1],[1,2]),[1,3])),B:K=>ct.tf([K],[1,3,2,0]),C:K=>ct.tf([K],[1,-1]),D:K=>ct.tf([K],[1,1],0.5),E:K=>ct.tf([K,2*K,K],[1,0,0,0])};
for (const [n,f] of Object.entries(P)){for(const K of [0.3,0.5,0.8,1,2,5,10,40,80]){const L=f(K);const r=ct.nyquistCount(L);const rts=n==='D'?null:ct.poles(ct.feedback(L)).filter(q=>q[0]>1e-9).length;console.log(n,K,'N',r.N,'P',r.P,'Z',r.Z,'poles RHP',rts);}}
// delay example crit
for (const th of [0.5]){for(const K of [1,2,3,4,5,6]){const L=ct.tf([K],[1,1],th);const m=ct.margins(L,[1e-2,1e2]);console.log('D th',th,'K',K,JSON.stringify({pm:m.pm,wgc:m.wgc,gm:m.gm,wpc:m.wpc}));}}
// delay margin for B K=1: PM/wgc
{const L=ct.tf([1],[1,3,2,0]);const m=ct.margins(L);console.log('B K=1',m,'delay margin',m.pm*Math.PI/180/m.wgc);}
for (const K of [1,2,3,4,5]){const L=ct.tf([K],[1,3,2,0]);const m=ct.margins(L);console.log('B',K,'pm',m.pm.toFixed(1),'gm dB',m.gmdb.toFixed(2),'wgc',m.wgc.toFixed(3),'Dm',(m.pm*Math.PI/180/m.wgc).toFixed(3),'Ms',ct.peak(w=>ct.mag(ct.sens(L),w),1e-3,1e2).v.toFixed(2));}
