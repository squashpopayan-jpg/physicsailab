const EM=require('../../src/core/35-nl.js');const {ct,ss,poly,pid}=EM;
function ultFO(K,T,L){let lo=1e-3,hi=50;for(let i=0;i<200;i++){const w=Math.sqrt(lo*hi);if(Math.atan(w*T)+w*L<Math.PI)lo=w;else hi=w;}const w=Math.sqrt(lo*hi);return {wu:w,Ku:Math.sqrt(1+(w*T)**2)/K,Pu:2*Math.PI/w};}
function evalRule(K,T,L,pi){ // pi: {Kp,Ti,Td}
 const G=ct.tf([K],[T,1],L);const C=pid.tf(pi.Kp,pi.Ti===undefined?Infinity:pi.Ti,pi.Td||0,10);
 const sim=pid.simulate({G:ct.tf([K],[T,1]),delay:L,h:0.01,T:80,r:t=>1,du:t=>t<40?0:-0.5*1/K*0+(-0.2),ctrl:{Kp:pi.Kp,Ti:pi.Ti===undefined?Infinity:pi.Ti,Td:pi.Td||0,N:10,aw:'none',b:1,c:0}});
 const seg=sim.t.slice(0,4000);const si=ct.stepInfo(seg,sim.y.slice(0,4000),1);
 const Lp=ct.series(C,ct.series(ct.tf([K],[T,1]),ct.pade(L,6)));const m=ct.margins(Lp,[1e-3,1e3]);const Ms=ct.peak(w=>{const l=ct.fr(Lp,w);return 1/Math.hypot(1+l[0],l[1]);},1e-3,1e3).v;
 const dev=Math.max(...sim.y.slice(4000).map(v=>Math.abs(1-v)));const iaeD=sim.e.slice(4000).reduce((s,e)=>s+Math.abs(e)*0.01,0);const iaeR=sim.e.slice(0,4000).reduce((s,e)=>s+Math.abs(e)*0.01,0);
 return {Mp:+si.overshoot.toFixed(1),ts:+(si.settling||0).toFixed(1),iaeR:+iaeR.toFixed(2),dev:+dev.toFixed(3),iaeD:+iaeD.toFixed(2),pm:+m.pm.toFixed(1),gm:+(m.gmdb).toFixed(1),Ms:+Ms.toFixed(2)};}
const K=2,T=5,L=1;const u=ultFO(K,T,L);console.log('ult',u);
const zn=pid.znStep({K,L,T}),zu=pid.znUlt(u),cc=pid.cohenCoon({K,L,T}),im=pid.imc({K,L,T},L),sm=pid.simc({K,L,T},L);
console.log(JSON.stringify({zn,zu,cc,im,sm}));
for (const [n,p] of [['ZN-curva PI',zn.PI],['ZN-curva PID',zn.PID],['ZN-ult PI',zu.PI],['ZN-ult PID',zu.PID],['CC PI',cc.PI],['CC PID',cc.PID],['IMC λ=L PI',im.PI],['IMC λ=L PID',im.PID],['SIMC PI',sm.PI]]) console.log(n,JSON.stringify(p),JSON.stringify(evalRule(K,T,L,p)));
// lambda tradeoff PI IMC
for (const lam of [0.5,1,2,3,5]) {const p=pid.imc({K,L,T},lam).PI;console.log('IMC PI lam',lam,JSON.stringify({Kp:+p.Kp.toFixed(3),Ti:+p.Ti.toFixed(2)}),JSON.stringify(evalRule(K,T,L,p)));}
// FOPDT fit on real plant
const Greal=ct.tf([2],poly.mul(poly.mul([2,1],[0.5,1]),[0.2,1]));const st=ss.stepTF(Greal,40,4001);const f=pid.fopdtFit(st.t,st.y,1);console.log('fit',f,'dc',ct.dcgain(Greal));
