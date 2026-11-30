const EM=require('../../src/core/35-nl.js');const {ct,ss,poly}=EM;
console.log('zeta15',ct.so.zetaFromMp(0.15));
const sg=-2.6,wd=3.5,w2=sg*sg+wd*wd,wn=Math.sqrt(w2),z=-sg/wn;const t=Array.from({length:6001},(_,i)=>i*0.001),y=t.map(q=>ct.so.step(z,wn,q));const si=ct.stepInfo(t,y,1);console.log('pole -2.6±3.5j',wn,z,si);
// first-order numbers
console.log(Math.log(9),Math.log(50),Math.log(20));
// ex: Mp<=10%, ts<=1.5 s: zeta>=0.591, sigma>=2.667
console.log(ct.so.zetaFromMp(0.1),4/1.5);
// 2nd-order example: motor position w/ proportional gain: G = K/(s(s+2)) ,closed loop wn^2=K ,2 zeta wn = 2 => for K=2: wn=1.414, zeta=0.707
for (const K of [1,2,5,10,20]){const wn=Math.sqrt(K),z=1/wn;console.log('K',K,'wn',wn.toFixed(3),'z',z.toFixed(3),'Mp',(100*ct.so.overshoot(z)).toFixed(1),'tp',z<1?ct.so.peakTime(z,wn).toFixed(2):'-','ts',(4/(z*wn)).toFixed(2));}
// Mp 10% -> K
console.log('K for Mp 10%', Math.pow(1/(2*0.5911550337988976*1),2)*1, 1/ (0.5911550337988976**2));
