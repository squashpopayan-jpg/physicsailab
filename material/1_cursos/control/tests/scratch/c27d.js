const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl}=EM;
const P=nl.plants.cartpole, p=P.params;const g=p.g,l=p.l,M=p.M,m=p.m;
const lin=P.lin();const Q=[[1,0,0,0],[0,1,0,0],[0,0,10,0],[0,0,0,1]],R=[[0.1]];
const Kl=ss.lqr(lin.A,lin.B,Q,R).K[0];
const wrap=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
let AM=4;function run(Fmax,kE,cx,cv,catchTh,catchW,T=15,verbose=false){
 let x=[0,0,Math.PI-0.05,0],mode='swing',tc=null;const h=0.002;let maxx=0,minTh=9;
 for(let k=0;k<T/h;k++){
  const th=wrap(x[2]),w=x[3];let F;const E=0.5*l*l*w*w+g*l*Math.cos(th);
  if(mode==='swing'&&Math.abs(th)<catchTh&&Math.abs(w)<catchW){mode='lqr';if(tc===null)tc=k*h;}
  if(mode==='lqr'){F=-(Kl[0]*x[0]+Kl[1]*x[1]+Kl[2]*th+Kl[3]*w);if(Math.abs(th)>0.9)mode='swing';}
  else{let acc=-kE*(g*l-E)*Math.sign(w*Math.cos(th)||1);acc=Math.max(-AM,Math.min(AM,acc))-cx*x[0]-cv*x[1];F=(M+m)*acc;}
  F=Math.max(-Fmax,Math.min(Fmax,F));
  x=nl.rk4(P.f,x,F,0,h);minTh=Math.min(minTh,Math.abs(wrap(x[2])));
  if(Math.abs(x[0])>2.5)return {fail:'riel',t:+(k*h).toFixed(2),minTh:+minTh.toFixed(2)};
  if(verbose&&k%500===0)console.log(' t',(k*h).toFixed(1),'x',x[0].toFixed(2),'th',th.toFixed(2),'E/E*',(E/(g*l)).toFixed(2),mode);
 }
 return {end:[x[0],x[1],wrap(x[2]),x[3]].map(v=>+v.toFixed(3)),tc,minTh:+minTh.toFixed(2),mode};
}

for(const am of [2,3,5]) for(const kE of [0.2,0.5,1]) for(const [cx,cv] of [[0,0],[1,1],[3,2]]){AM=am;console.log('am',am,'kE',kE,'c',cx,cv,JSON.stringify(run(20,kE,cx,cv,0.4,6,20)));}
