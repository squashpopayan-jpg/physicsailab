const EM=require('../../src/core/35-nl.js');const {ct,poly}=EM;
const P=ct.tf([4],[1,3,2]);const Kp=2,Ti=2,w0=2;
let lo=0,hi=0;for(let Kr=0.05;Kr<8;Kr+=0.05){const num=poly.add(poly.mul([Kp*Ti,Kp],[1,0,w0*w0]),poly.mul([Kr*Ti],[1,0,0])),den=poly.mul([Ti,0],[1,0,w0*w0]);const L=ct.series(ct.tf(num,den),P);const st=ct.poles(ct.comp(L)).every(p=>p[0]<-1e-9);if(st)hi=Kr;}
console.log('Kr max stable ≈',hi);
const S=ct.sens(ct.series(ct.tf([Kp*Ti,Kp],[Ti,0]),P));for (const w of [0.5,1,2,3]) console.log('PI |S(jw)|',w,ct.mag(S,w).toFixed(3));
// settle time of resonant: poles for Kr=1.5
const Kr=1.5;const num=poly.add(poly.mul([Kp*Ti,Kp],[1,0,w0*w0]),poly.mul([Kr*Ti],[1,0,0])),den=poly.mul([Ti,0],[1,0,w0*w0]);const L=ct.series(ct.tf(num,den),P);console.log(JSON.stringify(ct.poles(ct.comp(L)).map(p=>p.map(x=>+x.toFixed(3)))));
const EMs=EM;const ss=EM.ss;const T=80,N=8001;const Sx=ct.sens(L);const r=ss.lsimTF(Sx,t=>Math.sin(2*t),T,N);const e=r.y;for(const t of [10,20,40,60,80]) console.log(t,Math.max(...e.slice(Math.round((t-4)/T*(N-1)),Math.round(t/T*(N-1))+1).map(Math.abs)).toFixed(4));
