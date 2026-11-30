const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,pid,poly}=EM;
const G=nl.plants.motor.tfPos();
function metrics(L,label){const T=ct.comp(L),S=ct.sens(L);const st=ss.stepTF(T,10,2000);const info=ct.stepInfo(st.t,st.y,1);const m=ct.margins(L,[1e-2,1e3]);const Ms=ct.peak((w)=>ct.mag(S,w),1e-2,1e3).v;
 const stable=ct.poles(T).every(p=>p[0]<-1e-9);
 // disturbance: G/(1+L) step of 1 at plant input, peak deviation and value at t=10
 const Gd=ct.tf(poly.mul(G.num,L.den.length?[1]:[1]), [1]);const D=ct.feedback(G,ct.tf([1],[1]).constructor?pidC:pidC);
 return {stable,Mp:+info.overshoot.toFixed(1),ts:+info.settling.toFixed(2),PM:+m.pm.toFixed(1),wgc:+m.wgc.toFixed(2),GM:+m.gmdb.toFixed(1),Ms:+Ms.toFixed(2)};}
let pidC;
function eval1(C,label){pidC=C;const L=ct.series(C,G);const T=ct.comp(L),S=ct.sens(L);const st=ss.stepTF(T,10,2000);const info=ct.stepInfo(st.t,st.y,1);const m=ct.margins(L,[1e-2,1e3]);const Ms=ct.peak((w)=>ct.mag(S,w),1e-2,1e3).v;
 const U=ct.series(C,S);const su=ss.stepTF(U,10,2000);const upk=Math.max(...su.y.map(Math.abs));
 const Dtf=ct.tf(poly.mul(G.num,S.num),poly.mul(G.den,S.den));// G*S = G/(1+CG)
 const sd=ss.stepTF(Dtf,20,4000);const dpk=Math.max(...sd.y.map(Math.abs));const dend=sd.y[sd.y.length-1];
 console.log(label,'Mp',info.overshoot.toFixed(1),'ts',info.settling.toFixed(2),'PM',m.pm.toFixed(1),'wgc',m.wgc.toFixed(2),'GM',m.gmdb.toFixed(1),'Ms',Ms.toFixed(2),'upk',upk.toFixed(1),'dpk',dpk.toFixed(4),'dend(20s)',dend.toFixed(4));}
eval1(ct.tf([20],[1]),'P20');
eval1(ct.tf([400,800],[1,40]),'lead');
for(const [Kp,Ti,Td] of [[40,2.5,0.4],[40,3,0.3],[30,2,0.5],[50,4,0.3],[40,5,0.4],[60,4,0.4]]) eval1(pid.tf(Kp,Ti,Td,10),'PID '+Kp+' '+Ti+' '+Td);
