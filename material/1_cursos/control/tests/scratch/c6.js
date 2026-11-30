const EM=require('../../src/core/35-nl.js');const {ct,ss,poly}=EM;
const P=ct.tf([4],[1,3,2]);
function resp(C,w0,T=60){const L=ct.series(C,P);const S=ct.sens(L);const poles=ct.poles(ct.comp(L));const r=ss.lsimTF(S,t=>Math.sin(w0*t),T,6001);const amp=Math.max(...r.y.slice(4500).map(Math.abs));return {stable:poles.every(p=>p[0]<0),amp,Sj:ct.mag(S,w0),poles:poles.map(p=>p[0].toFixed(2)+(p[1]?(p[1]>0?'+':'')+p[1].toFixed(2)+'j':'')).join(' ')};}
const w0=2;
console.log('P only Kp=2',JSON.stringify(resp(ct.tf([2],[1]),w0)));
console.log('PI 2,Ti2',JSON.stringify(resp(ct.tf([2*2,2],[2,0]),w0)));
for (const Kr of [2,4,6,10]){const Kp=2,Ti=2;const num=poly.add(poly.mul([Kp*Ti,Kp],[1,0,w0*w0]),poly.mul([Kr*Ti],[1,0,0]));const den=poly.mul([Ti,0],[1,0,w0*w0]);console.log('Kr',Kr,JSON.stringify(resp(ct.tf(num,den),w0)));}
// type constants
const tests={0:s=>ct.tf([1],[1,3,2]),1:null};
function ess(L,inp,T=200){const S=ct.sens(L);let u;if(inp==='step')u=t=>1;else if(inp==='ramp')u=t=>t;else u=t=>t*t/2;const r=ss.lsimTF(S,u,T,20001);return r.y[r.y.length-1];}
const L0=K=>ct.tf([K],[1,3,2]),L1=K=>ct.tf([K],[1,2,0]),L2=K=>ct.tf([K,K],[1,5,0,0]);
for (const K of [4,10]){console.log('K',K,'type0 step',ess(L0(K),'step'),'pred',1/(1+K/2),' type1 ramp',ess(L1(K),'ramp'),'pred',2/K,' type2 parab',ess(L2(K),'para'),'pred',5/K);}
