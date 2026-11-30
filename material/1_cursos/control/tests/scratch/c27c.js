const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl}=EM;
const P=nl.plants.cartpole, p=P.params;const g=p.g,l=p.l,M=p.M,m=p.m;
const lin=P.lin();console.log('poles',la.eig(lin.A).map(x=>+x[0].toFixed(3)));
const Q=[[1,0,0,0],[0,1,0,0],[0,0,10,0],[0,0,0,1]],R=[[0.1]];
const Kl=ss.lqr(lin.A,lin.B,Q,R).K[0];console.log('K',Kl.map(v=>+v.toFixed(3)));
function wrap(a){return Math.atan2(Math.sin(a),Math.cos(a));}
function run(Fmax,kE,th0,T=12,catchTh=0.35){
 let x=[0,0,th0,0],mode='swing',tcatch=null;const h=0.002;let maxx=0;let umaxUsed=0;
 for(let k=0;k<T/h;k++){
  const th=wrap(x[2]),w=x[3];let F;
  const E=0.5*l*l*w*w+g*l*Math.cos(th);
  if(mode==='swing' && Math.abs(th)<catchTh && Math.abs(w)<4 ){mode='lqr';tcatch=k*h;}
  if(mode==='lqr'){const xs=[x[0],x[1],th,w];F=-(Kl[0]*xs[0]+Kl[1]*xs[1]+Kl[2]*xs[2]+Kl[3]*xs[3]);
    if(Math.abs(th)>0.8){mode='swing';}}
  else{const acc=-kE*(g*l-E)*Math.sign(w*Math.cos(th)||1);F=(M+m)*acc - 2.0*x[0]-1.5*x[1];}
  F=Math.max(-Fmax,Math.min(Fmax,F));umaxUsed=Math.max(umaxUsed,Math.abs(F));
  x=nl.rk4(P.f,x,F,0,h);x[2]=x[2];maxx=Math.max(maxx,Math.abs(x[0]));
  if(Math.abs(x[0])>3){return {fail:'riel',t:k*h};}
 }
 return {end:x.map(v=>+v.toFixed(3)),tcatch,maxx:+maxx.toFixed(2),umaxUsed,mode};
}
for(const Fmax of [5,10,20]) for(const kE of [1,2,4]){console.log('F',Fmax,'kE',kE,JSON.stringify(run(Fmax,kE,Math.PI-0.05)));}
