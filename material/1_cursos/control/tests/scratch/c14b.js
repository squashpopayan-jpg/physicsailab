const EM=require('../../src/core/35-nl.js');const {ct,ss,poly,pid}=EM;
function sim(mode,P){const {K,T,L,Lm,Kp,Ti}=P;const h=0.01,N=Math.round(P.Tf/h);const a=Math.exp(-h/T),b=K*(1-a);const nP=Math.round(L/h),nM=Math.round(Lm/h);let xp=0,xm=0,I=0;const ub=new Array(N+nP+5).fill(0),xmh=new Array(N+1).fill(0);const t=[],y=[],u=[];
 for(let k=0;k<N;k++){const tt=k*h;const r=tt>=1?1:0;const yv=xp;let fb=yv;if(mode==='smith'){const ymd=k-nM>=0?xmh[k-nM]:0;fb=yv+xm-ymd;}
  const e=r-fb;I+=Kp/Ti*e*h;const uk=Kp*e+I;ub[k]=uk;const up=k-nP>=0?ub[k-nP]:0;
  xmh[k]=xm;const xmn=a*xm+b*uk;const xpn=a*xp+b*up;xp=xpn;xm=xmn;t.push(tt);y.push(yv);u.push(uk);}
 return {t,y,u};}
function met(r){const si=ct.stepInfo(r.t,r.y.map(v=>v),1);const stable=Math.max(...r.y.map(Math.abs))<5;return {stable,Mp:+si.overshoot.toFixed(1),ts:+((si.settling)||0).toFixed(1),rise:+(si.rise).toFixed(1),maxy:+Math.max(...r.y).toFixed(2)};}
const base={K:1,T:5,L:10,Lm:10,Tf:120};
// conventional SIMC tau_c=L
console.log('PI SIMC tc=L',JSON.stringify(met(sim('pi',Object.assign({},base,{Kp:0.25,Ti:5})))));
console.log('PI aggressive (as if no delay) tc=1.5',JSON.stringify(met(sim('pi',Object.assign({},base,{Kp:5/1.5,Ti:5})))));
for (const tc of [1,1.5,3,5]) console.log('Smith tc',tc,'Kp',5/tc,JSON.stringify(met(sim('smith',Object.assign({},base,{Kp:5/tc,Ti:5})))));
// mismatch of delay
for (const err of [-0.3,-0.1,0,0.1,0.3]) console.log('Smith tc=1.5 err delay',err,JSON.stringify(met(sim('smith',Object.assign({},base,{Kp:5/1.5,Ti:5,Lm:10*(1+err)})))));
for (const err of [-0.3,0.3]) console.log('Smith tc=3 err delay',err,JSON.stringify(met(sim('smith',Object.assign({},base,{Kp:5/3,Ti:5,Lm:10*(1+err)})))));
console.log('Smith tc 1.5 Lreal 15 model 10',JSON.stringify(met(sim('smith',Object.assign({},base,{L:15,Kp:5/1.5,Ti:5})))));
