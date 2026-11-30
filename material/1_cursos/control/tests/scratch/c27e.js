const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,pid,poly}=EM;
const G=nl.plants.motor.tfPos();console.log('G',JSON.stringify(G.num),JSON.stringify(G.den));
console.log('poles',ct.poles(G).map(p=>+p[0].toFixed(3)));
function metrics(L,label){const T=ct.comp(L),S=ct.sens(L);const st=ss.stepTF(T,8,1600);const info=ct.stepInfo(st.t,st.y,1);const m=ct.margins(L,[1e-2,1e3]);const Ms=ct.peak((w)=>ct.mag(S,w),1e-2,1e3).v;
 const stable=ct.poles(T).every(p=>p[0]<-1e-9);
 console.log(label,'stable',stable,'Mp',info.overshoot.toFixed(1),'ts',info.settling.toFixed(2),'PM',m.pm.toFixed(1),'wgc',m.wgc.toFixed(2),'GM',m.gmdb.toFixed(1),'Ms',Ms.toFixed(2));
 return T;}

for(const [K,a] of [[100,20],[200,20],[400,40],[800,50],[1000,60]]) metrics(ct.series(ct.tf([K,2*K],[1,a]),G),'lead K'+K+' a'+a);
for(const [Kp,Ti,Td] of [[60,1,0.3],[100,1,0.2],[100,2,0.25],[150,1.5,0.2],[200,2,0.15],[80,1.5,0.3],[120,2,0.3]]) metrics(ct.series(pid.tf(Kp,Ti,Td,10),G),'PID '+Kp+' '+Ti+' '+Td);
for(const Kp of [60,100,150,200]) metrics(ct.series(ct.tf([Kp],[1]),G),'P '+Kp);
