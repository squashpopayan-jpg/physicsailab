const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;const D=Math.PI/180;
// double integrator
const A=[[0,1],[0,0]],B=[[0],[1]];
for (const rho of [0.01,0.1,1,10,100]){const r=ss.lqr(A,B,[[1,0],[0,0]],[[rho]]);const J=r.P[0][0];console.log('rho',rho,'K',r.K[0].map(v=>+v.toFixed(3)),'poles',r.poles.filter(q=>q[1]>=0).map(q=>q.map(v=>+v.toFixed(3))),'J(x0=[1,0])',+J.toFixed(4),'closed form wn',Math.pow(rho,-0.25).toFixed(3),'P11',(Math.SQRT2*Math.pow(rho,0.25)).toFixed(4));}
// margins: triple integrator
const A3=[[0,1,0],[0,0,1],[0,0,0]],B3=[[0],[0],[1]];
function marginsL(A,B,K){const S=ss.make(A,B,[K[0]]);const G=ss.ss2tf(S);const m=ct.margins(G,[1e-3,1e3]);const Ms=ct.peak(w=>{const l=ct.fr(G,w);return 1/Math.hypot(1+l[0],l[1]);},1e-3,1e3).v;return {gm:m.gm,gmdb:m.gmdb,pm:m.pm,Ms};}
const lq=ss.lqr(A3,B3,la.eye(3),[[1]]);console.log('LQR 3int K',lq.K[0].map(v=>+v.toFixed(3)),'poles',JSON.stringify(lq.poles.map(q=>q.map(v=>+v.toFixed(3)))),JSON.stringify(marginsL(A3,B3,lq.K)));
// lower gain margin of LQR: scan scalar gain
function gainRange(A,B,K){let lo=1,hi=1;for(let g=1;g>0.01;g-=0.01){const Acl=la.sub(A,la.scale(la.mul(B,K),g));if(la.eig(Acl).some(q=>q[0]>=0)){lo=g+0.01;break;}lo=g;}for(let g=1;g<1000;g*=1.05){const Acl=la.sub(A,la.scale(la.mul(B,K),g));if(la.eig(Acl).some(q=>q[0]>=0)){hi=g;break;}hi=g;}return [lo,hi];}
console.log('gain range LQR',gainRange(A3,B3,lq.K));
// pole placement with same poles radius ~ and other (Butterworth 3rd order)
const w=1;const pp=[[-w,0],[-w*Math.cos(60*D),w*Math.sin(60*D)],[-w*Math.cos(60*D),-w*Math.sin(60*D)]];
const Kpp=ss.acker(A3,B3,pp);console.log('Butter3 K',Kpp[0],JSON.stringify(marginsL(A3,B3,Kpp)),gainRange(A3,B3,Kpp));
// fast pole placement e.g. poles at -5 -6 -7 (different order)
const Kf=ss.acker(A3,B3,[[-1,0],[-2,0],[-12,0]]);console.log('K poles -1,-2,-12',Kf[0].map(v=>+v.toFixed(1)),JSON.stringify(marginsL(A3,B3,Kf)));
// cart-pole LQR variations
const P=nl.plants.cartpole,lin=P.lin();
function runLQR(Qd,R,th0,umax){const lq=ss.lqr(lin.A,lin.B,la.diag(Qd),[[R]]);const K=lq.K[0];const x0=[0,0,th0*D,0];const s=nl.simulate((x,u)=>P.f(x,u),x0,8,0.004,(t,x)=>{let u=-(K[0]*x[0]+K[1]*x[1]+K[2]*x[2]+K[3]*x[3]);return umax?Math.max(-umax,Math.min(umax,u)):u;},4);
 const ths=s.x.map(x=>Math.abs(x[2])/D);const fell=ths.some(v=>v>80||isNaN(v));let ts=0;for(let k=s.t.length-1;k>=0;k--){if(ths[k]>0.2||Math.abs(s.x[k][0])>0.02){ts=s.t[k];break;}}
 return {K:K.map(v=>+v.toFixed(1)),poles:lq.poles.filter(q=>q[1]>=-1e-9).map(q=>+q[0].toFixed(2)+(q[1]>1e-9?'±'+(+q[1].toFixed(2)):'')).join(' '),peak:+Math.max(...s.u.map(Math.abs)).toFixed(1),maxx:+Math.max(...s.x.map(x=>Math.abs(x[0]))).toFixed(3),maxth:+Math.max(...ths).toFixed(1),ts:+ts.toFixed(2),fell};}
for (const [Qd,R] of [[[10,1,100,1],0.1],[[10,1,100,1],0.01],[[10,1,100,1],1],[[1,1,100,1],0.1],[[100,1,100,1],0.1],[[10,1,1000,1],0.1],[[10,1,10,1],0.1]]) console.log(JSON.stringify(Qd),R,JSON.stringify(runLQR(Qd,R,10,0)));
console.log('25deg',JSON.stringify(runLQR([10,1,100,1],0.1,25,0)),'sat30',JSON.stringify(runLQR([10,1,100,1],0.1,25,30)),'sat20 10deg',JSON.stringify(runLQR([10,1,100,1],0.1,10,20)));
console.log('40deg',JSON.stringify(runLQR([10,1,100,1],0.1,40,0)),'40 sat 50',JSON.stringify(runLQR([10,1,100,1],0.1,40,50)));
