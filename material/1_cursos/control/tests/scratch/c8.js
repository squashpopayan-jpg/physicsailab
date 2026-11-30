const EM=require('../../src/core/35-nl.js');const {ct,poly,ss,cx}=EM;
const D2R=Math.PI/180;
function lead(zeta,wn,zc){ // plant 1/(s(s+2)); desired pole sd; zero at -zc
 const sd=[-zeta*wn,wn*Math.sqrt(1-zeta*zeta)];
 const ang=(a)=>Math.atan2(a[1],a[0])/D2R;
 const angG=-(ang(sd)+ang([sd[0]+2,sd[1]]));
 const need=-180-angG; // angle compensator must contribute: angG+comp = -180 -> comp = -180 - angG (mod 360)
 let comp=((need+180)%360+360)%360-180;
 const angZ=ang([sd[0]+zc,sd[1]]);
 const angP=angZ-comp; // angle(sd+p) = angZ - comp
 const p=sd[0]*-1 + ( -sd[1]/Math.tan(angP*D2R) ) ; // sd[0]+p = Im/tan(angP) -> p= Im/tan(angP) - sd[0]
 const pp = sd[1]/Math.tan(angP*D2R) - sd[0];
 const L1=ct.tf([1,zc],poly.mul(poly.mul([1,0],[1,2]),[1,pp]));
 const m=ct.mag? 0:0; const g=ct.eval(L1,sd);const K=1/Math.hypot(...g);
 const L=ct.tf(L1.num.map(c=>c*K),L1.den);const T=ct.feedback(L);const r=ss.stepTF(T,10,4001);const si=ct.stepInfo(r.t,r.y,1);
 return {angG:angG.toFixed(2),comp:comp.toFixed(2),pp:pp.toFixed(3),K:K.toFixed(3),poles:ct.poles(T).map(q=>q[0].toFixed(3)+(q[1]?(q[1]>0?'+':'')+q[1].toFixed(3)+'j':'')).join(' '),Mp:si.overshoot.toFixed(1),ts:si.settling.toFixed(2),Kv:(ct.dcgain(ct.tf(L.num,poly.mul(L.den.slice(0,L.den.length-1),[1]))) ),Kvnum:K*zc/(2*pp)};}
console.log(JSON.stringify(lead(0.5,8,2)));console.log(JSON.stringify(lead(0.5,8,3)));console.log(JSON.stringify(lead(0.5,8,4)));console.log(JSON.stringify(lead(0.707,6,2)));
// plain gain
const T1=ct.feedback(ct.tf([1],[1,2,0]));const r1=ss.stepTF(T1,20,4001);console.log('plain K=1 (zeta=1)',ct.stepInfo(r1.t,r1.y,1).settling);
const T4=ct.feedback(ct.tf([4],[1,2,0]));const r4=ss.stepTF(T4,20,4001);const s4=ct.stepInfo(r4.t,r4.y,1);console.log('plain K=4 zeta .5 wn2',s4.overshoot.toFixed(1),s4.settling.toFixed(2));
// lag: K=4 plant 4/(s(s+2)), lag (s+0.1)/(s+0.01)
const Pl=ct.tf([4],[1,2,0]);
for (const [z,beta] of [[0.1,10],[0.1,5],[0.2,10],[0.05,20]]){const C=ct.tf([1,z],[1,z/beta]);const L=ct.series(C,Pl);const T=ct.feedback(L);const r=ss.stepTF(T,60,6001);const si=ct.stepInfo(r.t,r.y,1);const Kv=4/2*beta;console.log('lag z',z,'beta',beta,'poles',ct.poles(T).map(q=>q[0].toFixed(3)+(q[1]?(q[1]>0?'+':'')+q[1].toFixed(3)+'j':'')).join(' '),'Mp',si.overshoot.toFixed(1),'ts',si.settling.toFixed(1),'Kv',Kv,'ess ramp',(1/Kv).toFixed(3));}
