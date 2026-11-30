const EM=require('../../src/core/35-nl.js');const {ct,poly,ss}=EM;
const show=(P)=>{const R=ct.routh(P);console.log(JSON.stringify(P),'changes',R.changes,'imag',R.imag,'first',R.first.map(v=>+v.toPrecision(4)).join(','),'roots',poly.roots(P).map(r=>r[0].toFixed(3)+(r[1]?(r[1]>0?'+':'')+r[1].toFixed(3)+'j':'')).join(' '));R.table.forEach(r=>console.log('   ',r.map(v=>+v.toPrecision(4)).join('  ')));};
show([1,2,3,4,5]);show([1,1,2,2,3]);show([1,2,24,48,-25,-50]);show([1,2,1,2]);show([1,6,8,10]);
// K range
for (const K of [10,20,47,48,49,60]){const T=ct.feedback(ct.tf([K],[1,6,8,0]));console.log('K',K,JSON.stringify(ct.poles(T).map(r=>r.map(x=>+x.toFixed(3)))));}
// sim at K=20
const T20=ct.feedback(ct.tf([20],[1,6,8,0]));const r=ss.stepTF(T20,14,701);console.log('K20',ct.stepInfo(r.t,r.y,1));
// relative stability: for each alpha, find K range such that all poles Re<-alpha
for (const a of [0,0.2,0.4,0.5,0.6,0.8,1.0]){let ok=[];for(let K=0.1;K<60;K+=0.1){const rts=poly.roots([1,6,8,K]);if(rts.every(q=>q[0]<-a))ok.push(K);}console.log('alpha',a,ok.length?[ok[0].toFixed(1),ok[ok.length-1].toFixed(1)]:'none');}
// best decay rate
let best=0,bk=0;for(let K=0.1;K<60;K+=0.01){const rts=poly.roots([1,6,8,K]);const d=-Math.max(...rts.map(q=>q[0]));if(d>best){best=d;bk=K;}}console.log('best decay',best,bk);
// shifted polynomial K=10, a=0.4
const shifted=(K,a)=>{let out=[0];[1,6,8,K].slice().reverse().forEach((c,k)=>{out=poly.add(out,poly.scale(poly.pow([1,-a],k),c));});return out;};console.log(JSON.stringify(shifted(10,0.4)),ct.routh(shifted(10,0.4)).changes,poly.roots([1,6,8,10]).map(q=>q[0].toFixed(3)).join(' '));
