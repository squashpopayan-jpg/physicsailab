const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;const D=Math.PI/180;
const hash=(i,seed)=>{const x=Math.sin(i*12.9898+seed*78.233)*43758.5453;return (x-Math.floor(x))*2-1;};
const P=nl.plants.cartpole,lin=P.lin();
const butter4=(w0)=>[[-w0*Math.cos(22.5*D),w0*Math.sin(22.5*D)],[-w0*Math.cos(22.5*D),-w0*Math.sin(22.5*D)],[-w0*Math.cos(67.5*D),w0*Math.sin(67.5*D)],[-w0*Math.cos(67.5*D),-w0*Math.sin(67.5*D)]];
function run(wc,wo,sig,th0,umax){const K=ss.acker(lin.A,lin.B,butter4(wc))[0];const L=ss.observerGain(lin.A,[[1,0,0,0]],butter4(wo));const h=0.002,T=8,n=T/h;let x=[0,0,th0*D,0],xh=[0,0,0,0];const th=[],ee=[],us=[];let peak=0,fell=false;
 for(let k=0;k<n;k++){const y=x[0]+sig*hash(k,5)*1.7;let u=-(K[0]*xh[0]+K[1]*xh[1]+K[2]*xh[2]+K[3]*xh[3]);if(umax)u=Math.max(-umax,Math.min(umax,u));
  const yh=xh[0];const dxh=la.mulv(lin.A,xh).map((v,i)=>v+lin.B[i][0]*u+L[i][0]*(y-yh));
  x=nl.rk4((s,f)=>P.f(s,f,0),x,u,0,h);xh=xh.map((v,i)=>v+dxh[i]*h);if(Math.abs(x[2])>1.3){fell=true;break;}
  th.push(Math.abs(x[2])/D);ee.push(Math.abs(x[2]-xh[2])/D);peak=Math.max(peak,Math.abs(u));us.push(u);}
 const sd=a=>{const m=a.reduce((s,v)=>s+v,0)/a.length;return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/a.length);};
 return {L:L.map(r=>+r[0].toFixed(1)),fell,peak:+peak.toFixed(1),maxth:+Math.max(...th).toFixed(1),thEndRms:+(th.slice(-1500).reduce((s,v)=>s+v*v,0)/1500).toFixed(4),errRms:+Math.sqrt(ee.slice(-1500).reduce((s,v)=>s+v*v,0)/1500).toFixed(3),uSd:+sd(us.slice(-1500)).toFixed(2)};}
for (const [wc,wo,sig,th0,um] of [[5,10,0,10,30],[5,15,0,10,30],[5,25,0,10,30],[5,10,0.002,10,30],[5,25,0.002,10,30],[5,40,0.002,10,30],[5,25,0.005,10,30],[5,6,0,10,30],[5,8,0,10,30]]) console.log(wc,wo,sig,th0,um,JSON.stringify(run(wc,wo,sig,th0,um)));
// separation poles
const K=ss.acker(lin.A,lin.B,butter4(5))[0];const L=ss.observerGain(lin.A,[[1,0,0,0]],butter4(10));
const Acl=la.vcat(la.hcat(la.sub(lin.A,la.mul(lin.B,[K])),la.mul(lin.B,[K])),la.hcat(la.zeros(4,4),la.sub(lin.A,la.mul(L,[[1,0,0,0]]))));
console.log(JSON.stringify(la.eig(Acl).map(q=>q.map(v=>+v.toFixed(2)))));
// compensator tf: K(sI-A+BK+LC)^-1 L
const Ac=la.add(la.sub(lin.A,la.mul(lin.B,[K])),la.mul(L,[[1,0,0,0]]).map(r=>r.map(v=>-v)));const Sc=ss.make(Ac,L,[K],[[0]]);const Gc=ss.ss2tf(Sc);console.log('Gc poles',JSON.stringify(ct.poles(Gc).map(q=>q.map(v=>+v.toFixed(2)))),'zeros',JSON.stringify(ct.zeros(Gc).map(q=>q.map(v=>+v.toFixed(2)))),'dc',ct.dcgain(Gc));
