const EM=require('../../src/core/35-nl.js');const {ct,ss,poly}=EM;
const D=Math.PI/180;
// A: lead design for P=1/(s(s+1))
function leadFreq(P,K,pmTarget,pad=5){const L0=ct.series(ct.tf([K],[1]),P);const m0=ct.margins(L0,[1e-2,1e3]);const phi=pmTarget-m0.pm+pad;const sinp=Math.sin(phi*D);const alpha=(1-sinp)/(1+sinp);
 // find wm where |L0(jw)| = sqrt(alpha)
 let lo=1e-3,hi=1e3;for(let i=0;i<200;i++){const mid=Math.sqrt(lo*hi);if(ct.mag(L0,mid)>Math.sqrt(alpha))lo=mid;else hi=mid;}const wm=Math.sqrt(lo*hi);const z=wm*Math.sqrt(alpha),p=wm/Math.sqrt(alpha);
 const C=ct.tf([K/z,K],[1/p,1]);const L=ct.series(C,P);const m=ct.margins(L,[1e-2,1e3]);const T=ct.feedback(L);const r=ss.stepTF(T,10,4001);const si=ct.stepInfo(r.t,r.y,1);return {m0pm:m0.pm,wgc0:m0.wgc,phi,alpha,wm,z,p,pm:m.pm,wgc:m.wgc,gm:m.gmdb,Mp:si.overshoot,ts:si.settling,tr:si.rise};}
const P1=ct.tf([1],[1,1,0]);console.log(JSON.stringify(leadFreq(P1,20,50)));console.log(JSON.stringify(leadFreq(P1,20,60)));console.log(JSON.stringify(leadFreq(P1,10,45)));
// uncompensated K=20
{const L=ct.tf([20],[1,1,0]);const T=ct.feedback(L);const r=ss.stepTF(T,10,4001);console.log('K20 plain',JSON.stringify(ct.margins(L)),ct.stepInfo(r.t,r.y,1).overshoot);}
// B: lag
const P2=ct.tf([1],poly.mul(poly.mul([1,1],[1,2]),[1,4]));
{const Kneed=152;const L0=ct.series(ct.tf([Kneed],[1]),P2);console.log('K152 plain',JSON.stringify(ct.margins(L0)));
 // find w where phase of P = -180+50+5=-125 deg
 const phf=ct.phaseFn(P2);let lo=1e-3,hi=1e2;for(let i=0;i<100;i++){const mid=Math.sqrt(lo*hi);if(phf(mid)>-125)lo=mid;else hi=mid;}const wc=Math.sqrt(lo*hi);const K1=1/ct.mag(P2,wc);console.log('wc',wc,'K1',K1);
 const beta=Kneed/K1;const z=wc/10;const C=ct.tf([K1*beta/z,K1*beta],[beta/z,1]);const L=ct.series(C,P2);const m=ct.margins(L,[1e-3,1e3]);const T=ct.feedback(L);const r=ss.stepTF(T,40,4001);const si=ct.stepInfo(r.t,r.y,ct.dcgain(T));
 console.log('beta',beta,'z',z,'p',z/beta,JSON.stringify(m),'dcgain T',ct.dcgain(T),'ess',1-ct.dcgain(T),'Mp',si.overshoot,'ts',si.settling);
 // plain K1
 const L1=ct.series(ct.tf([K1],[1]),P2);const T1=ct.feedback(L1);const r1=ss.stepTF(T1,40,4001);console.log('K1 plain',ct.margins(L1).pm,ct.dcgain(T1),'ess',1-ct.dcgain(T1),ct.stepInfo(r1.t,r1.y,ct.dcgain(T1)).overshoot);
}
// alpha vs phi_max table
for (const phi of [20,30,40,50,60,70]) {const s=Math.sin(phi*D);console.log(phi,'alpha',((1-s)/(1+s)).toFixed(3),'1/alpha',((1+s)/(1-s)).toFixed(2),'gain dB',(10*Math.log10((1+s)/(1-s))).toFixed(2));}
