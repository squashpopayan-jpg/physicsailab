const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;const PI=Math.PI;
function sim(K,mode,M=1,h=0.1,T=100,sat=1){const S=ss.tf2ss(ct.tf([K],[1,2,1,0]));const dt=0.005;let x=[0,0,1];let s=1;const ys=[],ts=[];
 for(let k=0;k<T/dt;k++){const y=S.C[0].reduce((a,c,i)=>a+c*x[i],0);const e=-y;let u;
  if(mode==='relay'){u=e>=0?M:-M;} else if(mode==='hys'){if(e>h)s=1;else if(e<-h)s=-1;u=M*s;} else {u=Math.max(-sat,Math.min(sat,e));}
  x=nl.rk4((xx,uu)=>la.mulv(S.A,xx).map((v,i)=>v+S.B[i][0]*uu),x,u,0,dt);ys.push(y);ts.push(k*dt);}
 const i0=Math.floor(ys.length*0.6);let mx=-1e9,mn=1e9;for(let k=i0;k<ys.length;k++){if(ys[k]>mx)mx=ys[k];if(ys[k]<mn)mn=ys[k];}
 const ups=[];for(let k=i0+1;k<ys.length;k++)if(ys[k-1]<0&&ys[k]>=0)ups.push(ts[k]);const per=ups.length>1?(ups[ups.length-1]-ups[0])/(ups.length-1):NaN;
 return {amp:+((mx-mn)/2).toFixed(4),w:+(2*PI/per).toFixed(4)};}
// DF hysteresis prediction
function dfHys(K,M,h){const G=ct.tf([K],[1,2,1,0]);let a=0.3,b=1.0;const f=(w)=>ct.fr(G,w)[1]+PI*h/(4*M);
 for(let i=0;i<100;i++){const m=(a+b)/2;if(f(a)*f(m)<=0)b=m;else a=m;}const w=(a+b)/2;const re=ct.fr(G,w)[0];const A=Math.sqrt((-re*4*M/PI)**2+h*h);return {w:+w.toFixed(4),A:+A.toFixed(4)};}
for(const [K,h] of [[2,0.1],[2,0.3],[4,0.2],[1,0.1]]) console.log('hys K',K,'h',h,'DF',JSON.stringify(dfHys(K,1,h)),'sim',JSON.stringify(sim(K,'hys',1,h)));
for(const K of [1,2,4]) console.log('relay K',K,'DF A',(2*K/PI).toFixed(4),'sim',JSON.stringify(sim(K,'relay')));
for(const K of [1.5,2.2,2.5,4,8]){const lc=nl.df.limitCycle(ct.tf([K],[1,2,1,0]),(A)=>nl.df.sat(A,1,1));console.log('sat K',K,'DF',lc&&JSON.stringify(lc.A),'sim',JSON.stringify(sim(K,'sat',1,0,150)));}
