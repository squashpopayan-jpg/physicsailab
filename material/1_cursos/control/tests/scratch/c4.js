const EM=require('../../src/core/35-nl.js');const {ct,ss,poly}=EM;
console.log('zeta  Mp%   tp*wn  tr*wn(10-90)  ts*wn(2%)  4/(z)');
for (const z of [0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1.0,1.5,2.0]){
 const wn=1,t=Array.from({length:60001},(_,i)=>i*0.001),y=t.map(tt=>ct.so.step(z,wn,tt));const si=ct.stepInfo(t,y,1);
 console.log(z,si.overshoot.toFixed(2),(z<1?si.tp:NaN).toFixed(3),si.rise.toFixed(3),si.settling.toFixed(2),(4/z).toFixed(1));}
console.log('zeta for Mp 10%',ct.so.zetaFromMp(0.1), 'Mp 5%',ct.so.zetaFromMp(0.05),'Mp 20%',ct.so.zetaFromMp(0.2),'Mp 16.3',ct.so.overshoot(0.5));
// zero effects: G=(1+s/z)wn^2/(...) wn=1 zeta=0.5
for (const z of [0.5,1,2,5,10,100]){const G=ct.tf([1/z,1],[1,1,1]);const r=ss.stepTF(G,30,6001);const si=ct.stepInfo(r.t,r.y,1);console.log('LHP z',z,'Mp',si.overshoot.toFixed(1),'tp',si.tp.toFixed(2),'rise',si.rise.toFixed(2));}
for (const z of [0.5,1,2,5,10]){const G=ct.tf([-1/z,1],[1,1,1]);const r=ss.stepTF(G,30,6001);const si=ct.stepInfo(r.t,r.y,1);console.log('RHP z',z,'Mp',si.overshoot.toFixed(1),'undershoot',Math.min(...r.y).toFixed(3),'tmin',r.t[r.y.indexOf(Math.min(...r.y))].toFixed(2));}
// dominant: zeta .5 wn 1 + pole p
for (const p of [0.5,1,2,3,5,10,20]){const G=ct.tf([p],poly.mul([1,p],[1,1,1]));const r=ss.stepTF(G,40,8001);const si=ct.stepInfo(r.t,r.y,1);const G2=ct.tf([1],[1,1,1]);const r2=ss.stepTF(G2,40,8001);const s2=ct.stepInfo(r2.t,r2.y,1);const err=Math.max(...r.y.map((v,i)=>Math.abs(v-r2.y[i])));console.log('p',p,'p/(z wn)',(p/0.5).toFixed(1),'Mp',si.overshoot.toFixed(1),'ts',si.settling.toFixed(2),'rise',si.rise.toFixed(2),'maxerr vs 2nd',err.toFixed(3),'Mp2',s2.overshoot.toFixed(1),'ts2',s2.settling.toFixed(2));}
