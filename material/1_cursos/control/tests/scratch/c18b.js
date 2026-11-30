const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;const D=Math.PI/180;
const hash=(i,seed)=>{const x=Math.sin(i*12.9898+seed*78.233)*43758.5453;return (x-Math.floor(x))*2-1;};
const P=nl.plants.cartpole,lin=P.lin();
const butter4=(w0)=>[[-w0*Math.cos(22.5*D),w0*Math.sin(22.5*D)],[-w0*Math.cos(22.5*D),-w0*Math.sin(22.5*D)],[-w0*Math.cos(67.5*D),w0*Math.sin(67.5*D)],[-w0*Math.cos(67.5*D),-w0*Math.sin(67.5*D)]];
const C2=[[1,0,0,0],[0,0,1,0]];
function run(wc,q,sx,sth,th0,umax,seed=5){const K=ss.acker(lin.A,lin.B,butter4(wc))[0];const kal=ss.lqe(lin.A,C2,la.diag([0,q,0,q]),la.diag([1e-4,1e-4]));const L=kal.L;
 const Ao=la.sub(lin.A,la.mul(L,C2));const evs=la.eig(Ao);
 const h=0.002,T=8,n=T/h;let x=[0,0,th0*D,0],xh=[0,0,0,0];const ee=[],us=[],th=[];let peak=0,fell=false;
 for(let k=0;k<n;k++){const y=[x[0]+sx*hash(k,seed)*1.7,x[2]+sth*hash(k,seed+1)*1.7];let u=-(K[0]*xh[0]+K[1]*xh[1]+K[2]*xh[2]+K[3]*xh[3]);if(umax)u=Math.max(-umax,Math.min(umax,u));
  const f=(s)=>{const yh=[s[0],s[2]];const inn=[y[0]-yh[0],y[1]-yh[1]];return la.mulv(lin.A,s).map((v,i)=>v+lin.B[i][0]*u+L[i][0]*inn[0]+L[i][1]*inn[1]);};
  // RK4 observer
  const k1=f(xh),k2=f(xh.map((v,i)=>v+h/2*k1[i])),k3=f(xh.map((v,i)=>v+h/2*k2[i])),k4=f(xh.map((v,i)=>v+h*k3[i]));xh=xh.map((v,i)=>v+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]));
  x=nl.rk4((s,ff)=>P.f(s,ff,0),x,u,0,h);if(Math.abs(x[2])>1.3){fell=true;break;}
  th.push(Math.abs(x[2])/D);ee.push((x[2]-xh[2])/D);peak=Math.max(peak,Math.abs(u));us.push(u);}
 const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length);
 return {Lmax:+Math.max(...L.flat().map(Math.abs)).toFixed(1),poles:evs.filter(e=>e[1]>=0).map(e=>+(-e[0]).toFixed(1)+'±'+(+e[1].toFixed(1))).join(' '),fell,peak:+peak.toFixed(1),maxth:+Math.max(...th).toFixed(1),thRms:+rms(th.slice(-1500)).toFixed(3),errRms:+rms(ee.slice(-1500)).toFixed(3),uSd:+rms(us.slice(-1500)).toFixed(2)};}
for (const [wc,q,sx,sth,th0,um] of [[5,1,0,0,10,30],[5,100,0,0,10,30],[5,1e4,0,0,10,30],[5,1,0.002,0.002,10,30],[5,100,0.002,0.002,10,30],[5,1e4,0.002,0.002,10,30],[5,100,0.005,0.005,10,30],[5,100,0.01,0.01,10,30],[5,100,0,0,25,30],[5,100,0,0,10,15]]) console.log(wc,q,sx,sth,th0,um,JSON.stringify(run(wc,q,sx,sth,th0,um)));
