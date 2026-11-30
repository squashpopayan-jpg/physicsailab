const EM=require('../../src/core/35-nl.js');const {ct,ss,la,poly}=EM;
function areas(L){const S=ct.sens(L);const N=400000,wlo=1e-5,whi=1e6;let pos=0,neg=0,prev=null;for(let k=0;k<=N;k++){const w=wlo*Math.pow(whi/wlo,k/N),v=Math.log(ct.mag(S,w));if(prev){const dw=(w-prev.w);const a=0.5*(v+prev.v)*dw;if(a>0)pos+=a;else neg+=a;}prev={w,v};}
 const Ms=ct.peak(w=>ct.mag(S,w),1e-3,1e3).v;return {pos:+pos.toFixed(4),neg:+neg.toFixed(4),net:+(pos+neg).toFixed(4),Ms:+Ms.toFixed(3)};}
for (const K of [0.5,1,2,3,4]) console.log('stable L K/(s(s+1)(s+2)) K',K,JSON.stringify(areas(ct.tf([K],[1,3,2,0]))));
for (const K of [4,6,10,20]) {const L=ct.tf([K],poly.mul(poly.mul([1,-1],[1,1]),[1,2]));const stable=ct.poles(ct.comp(L)).every(p=>p[0]<0);console.log('unstable plant K',K,'cl stable',stable,JSON.stringify(areas(L)));}
// RHP zero: L = K(1-s/z)/(s(s+1)) for z=2,5,10 -> best Ms
for (const z of [1,2,5,10,100]){let best=null;for(let K=0.1;K<20;K*=1.05){const L=ct.tf([-K/z,K],[1,1,0]);const stable=ct.poles(ct.comp(L)).every(p=>p[0]<-1e-9);if(!stable)continue;const S=ct.sens(L);const Ms=ct.peak(w=>ct.mag(S,w),1e-3,1e3).v;const m=ct.margins(L,[1e-3,1e3]);if(!best||Ms<best.Ms)best={K:+K.toFixed(2),Ms:+Ms.toFixed(2),wgc:+m.wgc.toFixed(3),pm:+m.pm.toFixed(1)};}console.log('RHP zero z',z,JSON.stringify(best));}
// Ms with fixed wgc vs z: specifically wgc = z/2 pm
for (const z of [2,4,10]){ for (const r of [0.25,0.5,1,2]){const wc=z*r;// pick K s.t. |L(jwc)|=1: L=K(1-s/z)/(s(s+1))
 const g=ct.mag(ct.tf([-1/z,1],[1,1,0]),wc);const K=1/g;const L=ct.tf([-K/z,K],[1,1,0]);const stable=ct.poles(ct.comp(L)).every(p=>p[0]<-1e-9);const S=ct.sens(L);const Ms=ct.peak(w=>ct.mag(S,w),1e-3,1e3).v;console.log('z',z,'wc/z',r,'K',K.toFixed(2),'stable',stable,'Ms',Ms.toFixed(2));}}
