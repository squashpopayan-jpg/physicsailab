const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;
const hash=(i,seed)=>{const x=Math.sin(i*12.9898+seed*78.233)*43758.5453;return (x-Math.floor(x))*2-1;};
const A=[[0,1],[-4,-0.4]],B=[[0],[1]],C=[[1,0]];
for (const wo of [3,6,10,20,40]){const L=ss.observerGain(A,C,[[-wo,0],[-wo,0]]);
 // simulate observer with noise
 const h=0.001,T=10,n=T/h;let x=[1,0],xh=[0,0];const ev=[],ee=[];let tconv=NaN;
 for(let k=0;k<n;k++){const y=x[0]+0.02*hash(k,3)*1.7;const u=0;const dxh=la.mulv(A,xh).map((v,i)=>v+L[i][0]*(y-xh[0]));x=[x[0]+(x[1])*h,x[1]+(-4*x[0]-0.4*x[1])*h];xh=xh.map((v,i)=>v+dxh[i]*h);ev.push(x[1]-xh[1]);}
 const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length);
 // noise-free convergence time (2%)
 let x2=[1,0],xh2=[0,0];let tc=0;for(let k=0;k<n;k++){const y=x2[0];const dxh=la.mulv(A,xh2).map((v,i)=>v+L[i][0]*(y-xh2[0]));x2=[x2[0]+x2[1]*h,x2[1]+(-4*x2[0]-0.4*x2[1])*h];xh2=xh2.map((v,i)=>v+dxh[i]*h);if(Math.abs(x2[1]-xh2[1])>0.02*1)tc=k*h;}
 console.log('wo',wo,'L',JSON.stringify(L.map(r=>+r[0].toFixed(2))),'vel err rms (noise .02)',rms(ev.slice(3000)).toFixed(4),'conv time to 2%',tc.toFixed(2));}
// separation
for (const [wc,ratio] of [[3,3],[3,6],[3,10]]){const K=ss.acker(A,B,[[-0.707*wc,0.707*wc],[-0.707*wc,-0.707*wc]])[0];const wo=wc*ratio;const L=ss.observerGain(A,C,[[-wo,0],[-wo,0]]);
 const Ac=la.add(la.sub(A,la.mul(B,[K])),la.scale(la.mul(L,C),-1));const Gc=ss.ss2tf(ss.make(Ac,L,[K],[[0]]));const Lloop=ct.series(Gc,ct.tf([1],[1,0.4,4]));const m=ct.margins(Lloop,[1e-2,1e3]);
 console.log('wc',wc,'ratio',ratio,'K',K.map(v=>+v.toFixed(3)),'Gc poles',ct.poles(Gc).map(q=>q[0].toFixed(1)+(q[1]?'±'+Math.abs(q[1]).toFixed(1):'')).join(' '),'gm',m.gmdb.toFixed(1),'pm',m.pm.toFixed(1),'Ms',ct.peak(w=>{const l=ct.fr(Lloop,w);return 1/Math.hypot(1+l[0],l[1]);},1e-2,1e3).v.toFixed(2));}
