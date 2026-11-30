const EM=require('../../src/core/35-nl.js');require('../../src/core/34-dg.js');const {ct,ss,la,poly,dg}=EM;
// check tustin equality
const C=ct.tf([20/2.96,20],[1/15.1,1]);const a=dg.tustin(C,0.05),b=dg.subst(C,0.05,'tustin');console.log(JSON.stringify(a.num.map(v=>+v.toFixed(5))),JSON.stringify(b.num.map(v=>+v.toFixed(5))),JSON.stringify(a.den.map(v=>+v.toFixed(5))),JSON.stringify(b.den.map(v=>+v.toFixed(5))));
const P=ct.tf([1],[1,1,0]);
function loop(method,T){const Cd=method==='zoh'?dg.c2d(C,T,'zoh'):dg.subst(C,T,method);const Pd=dg.c2d(P,T,'zoh');const L={num:poly.mul(Cd.num,Pd.num),den:poly.mul(Cd.den,Pd.den)};const cl=dg.tf(L.num,poly.add(L.den,L.num),T);const rs=poly.roots(cl.den);const rad=Math.max(...rs.map(r=>Math.hypot(...r)));const N=Math.round(6/T);const y=dg.step(cl,N);return {rad:+rad.toFixed(3),os:+((Math.max(...y)-1)*100).toFixed(1)};}
const Tc=ct.feedback(ct.series(C,P));const r=ss.stepTF(Tc,6,3001);console.log('continuous os',ct.stepInfo(r.t,r.y,1).overshoot.toFixed(1));
for (const T of [0.005,0.02,0.05,0.1,0.2]) console.log(T,['forward','backward','tustin','zoh'].map(m=>m+':'+JSON.stringify(loop(m,T))).join(' | '));
// Jury triangle check
console.log(dg.jury([1,0.5,0.2]).stable,dg.jury([1,-1.8,0.9]).stable,dg.jury([1,1.5,0.6]).stable,dg.jury([1,1.5,0.4]).stable);
// deadbeat
for (const T of [0.05,0.1,0.2,0.5,1]){const Sd=ss.c2d(ss.make([[0,1],[0,0]],[[0],[1]],[[1,0]]),T,'zoh');const K=dg.deadbeat(Sd.A,Sd.B)[0];let x=[1,0];const us=[];for(let k=0;k<4;k++){const u=-(K[0]*x[0]+K[1]*x[1]);us.push(u);x=la.mulv(Sd.A,x).map((v,i)=>v+Sd.B[i][0]*u);}console.log('T',T,'K',K.map(v=>+v.toFixed(3)),'u',us.map(v=>+v.toFixed(2)),'x after',x.map(v=>+v.toFixed(8)));}
