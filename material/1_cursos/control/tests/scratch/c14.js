const EM=require('../../src/core/35-nl.js');const {ct,ss,poly,pid}=EM;
const fo=(K,T,h)=>{const a=Math.exp(-h/T),b=K*(1-a);return (x,u)=>a*x+b*u;};
// cascade
function cascade(mode,p){const h=0.01,N=12000;const P1=fo(1,1,h),P2=fo(1,10,h);let x1=0,x2=0,I1=0,I2=0;const t=[],y=[];
 for(let k=0;k<N;k++){const tt=k*h,r=tt>=0?1:0,d=tt>=60?1:0;let u;
  if(mode==='single'){const e=r-x2;I2+=p.Kp/p.Ti*e*h;u=p.Kp*e+I2;}
  else{const e2=r-x2;I2+=p.Kp/p.Ti*e2*h;const r1=p.Kp*e2+I2;const e1=r1-x1;I1+=p.Kc/p.Ti1*e1*h;u=p.Kc*e1+I1;}
  const x1n=P1(x1,u+d);const x2n=P2(x2,x1);x1=x1n;x2=x2n;t.push(tt);y.push(x2);}
 const si=ct.stepInfo(t.slice(0,6000),y.slice(0,6000),1);const dev=Math.max(...y.slice(6000).map(v=>Math.abs(1-v)));const iae=y.slice(6000).reduce((s,v)=>s+Math.abs(1-v)*h,0);return {Mp:+si.overshoot.toFixed(1),ts:+si.settling.toFixed(1),tr:+si.rise.toFixed(2),dev:+dev.toFixed(4),iae:+iae.toFixed(3)};}
console.log('single PI(5,10)',JSON.stringify(cascade('single',{Kp:5,Ti:10})));
console.log('single PI(2,10)',JSON.stringify(cascade('single',{Kp:2,Ti:10})));
console.log('cascade 5,10 inner 10,1',JSON.stringify(cascade('casc',{Kp:5,Ti:10,Kc:10,Ti1:1})));
console.log('cascade 2,10 inner 10,1',JSON.stringify(cascade('casc',{Kp:2,Ti:10,Kc:10,Ti1:1})));
console.log('cascade 5,10 inner 3,1',JSON.stringify(cascade('casc',{Kp:5,Ti:10,Kc:3,Ti1:1})));
// feedforward
function ff(eg,etau,fb,ffon){const P=ct.tf([1],[5,1]),Pd=ct.tf([0.8],[3,1]);const C=ct.tf([2*5,2],[5,0]);const L=ct.series(C,P);const S=ct.sens(L);
 const Gff=ffon?ct.tf([-0.8*(1+eg)*5,-0.8*(1+eg)],[3*(1+etau),1]):ct.tf([0],[1]);
 const Gd=ct.parallel(Pd,ct.series(P,Gff));const Tdy=fb?ct.series(Gd,S):Gd;const r=ss.stepTF(Tdy,60,6001);const pk=Math.max(...r.y.map(Math.abs));const iae=r.y.reduce((s,v)=>s+Math.abs(v)*0.01,0);return {peak:+pk.toFixed(4),iae:+iae.toFixed(3)};}
console.log('FB only',ff(0,0,true,false),'FF only perfect',ff(0,0,false,true),'FF+FB perfect',ff(0,0,true,true));
console.log('FF+FB gain err +20%',ff(0.2,0,true,true),'-20%',ff(-0.2,0,true,true),'tau err +50%',ff(0,0.5,true,true),'FF only gain +20%',ff(0.2,0,false,true),'FF only gain -20', ff(-0.2,0,false,true));
console.log('no control at all',ff(0,0,false,false));
// smith
function smith(mode,p){const h=0.01,N=15000;const a=Math.exp(-h/p.T),b=p.K*(1-a);let xp=0,xm=0;const nP=Math.round(p.L/h),nM=Math.round(p.Lm/h);const bufP=new Array(nP).fill(0),bufM=new Array(nM).fill(0),bufY=new Array(nM).fill(0);let I=0;const t=[],y=[],u_=[];
 for(let k=0;k<N;k++){const tt=k*h;const r=tt>=1?1:0;const yv=xp;let fbk=yv;let ymd=0;if(mode==='smith'){fbk=yv+xm-(nM?bufM[0]:xm);}
  const e=r-fbk;I+=p.Kp/p.Ti*e*h;const u=p.Kp*e+I;
  const up=nP?bufP.shift():u;if(nP)bufP.push(u);const xpn=a*xp+b*up;
  const um=nM?bufM.shift():u;if(nM)bufM.push(u);
  // delayed model output: need xm delayed -> use buffer of xm
  // free model: xm uses u without delay; delayed model output = xm(t-Lm)
  const xmn=a*xm+b*u;
  if(nM){bufM.push(xm);} // store xm history for delayed version
  xp=xpn;xm=xmn;t.push(tt);y.push(yv);u_.push(u);}
 return {t,y};}
