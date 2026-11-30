const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;const D=Math.PI/180;
const lin=nl.plants.cartpole.lin();
const butter4=(w0)=>[[-w0*Math.cos(22.5*D),w0*Math.sin(22.5*D)],[-w0*Math.cos(22.5*D),-w0*Math.sin(22.5*D)],[-w0*Math.cos(67.5*D),w0*Math.sin(67.5*D)],[-w0*Math.cos(67.5*D),-w0*Math.sin(67.5*D)]];
function loopTF(K){const S=ss.make(lin.A,lin.B,[K]);return ss.ss2tf(S);}
function report(name,K){const G=loopTF(K);const m=ct.margins(G,[1e-3,1e4]);let minD=Infinity,wmin=0;for(const w of ct.logspace(-3,4,4000)){const l=ct.fr(G,w),d=Math.hypot(1+l[0],l[1]);if(d<minD){minD=d;wmin=w;}}
 // gain range via scan on scalar
 let lo=1;for(let g=1;g>0.005;g*=0.98){const Acl=la.sub(lin.A,la.scale(la.mul(lin.B,[K]),g));if(la.eig(Acl).some(q=>q[0]>=0)){lo=g/0.98;break;}lo=g;}let hi=1;for(let g=1;g<1e4;g*=1.03){const Acl=la.sub(lin.A,la.scale(la.mul(lin.B,[K]),g));if(la.eig(Acl).some(q=>q[0]>=0)){hi=g;break;}hi=g;}
 console.log(name,'min|1+L|',minD.toFixed(3),'at',wmin.toFixed(2),'pm',m.pm.toFixed(1),'gain range',lo.toFixed(2),hi.toFixed(2),'allPc',m.allPc.map(v=>v.toFixed(2)),'allGc',m.allGc.map(v=>v.toFixed(2)));}
for (const [Qd,R] of [[[10,1,100,1],0.1],[[10,1,100,1],0.01],[[10,1,1000,1],1]]){const lq=ss.lqr(lin.A,lin.B,la.diag(Qd),[[R]]);report('LQR '+JSON.stringify(Qd)+' R='+R,lq.K[0]);}
for (const w0 of [3,5,8]) report('place w0='+w0,ss.acker(lin.A,lin.B,butter4(w0))[0]);
