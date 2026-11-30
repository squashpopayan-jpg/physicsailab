const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl}=EM;
// msd
console.log('msd', ct.so.overshoot(0.1), 4/(0.1*2));
// motor
const K=0.05,J=0.01,L=0.5,b=0.1,R=1; const den=[J*L,J*R+b*L,b*R+K*K]; console.log('den',den, 'poles',JSON.stringify(ct.poles(ct.tf([K],den))),'dc',K/den[2],'12V',12*K/den[2],'drop',R*0.05/den[2], R*0.05/den[2]/(12*K/den[2]));
const S=ss.make([[-R/L,-K/L],[K/J,-b/J]],[[1/L,0],[0,-1/J]],[[0,1],[1,0]]);
const r=ss.lsim(S,6/1199,1200,(k)=>[12,k*6/1199>=3?0.05:0]); console.log('w(6)',r.y[1199], 'peak i',Math.max(...r.y.map(v=>v[1])), 'w(3)',r.y[Math.round(3/(6/1199))][0]);
// tank
const Pn=nl.plants.tank; for (const [h0,dq] of [[0.5,30],[0.5,-30],[0.5,100],[1.0,30],[0.2,30]]){const e=Pn.equil(h0),lin=Pn.lin(h0),a=lin.A[0][0],Kk=lin.B[0][0]/-a,tau=-1/a;const q1=e.q0*(1+dq/100);const hf=h0*Math.pow(q1/e.q0,2),hl=h0+Kk*(q1-e.q0);console.log('tank',h0,dq,'q0',e.q0.toFixed(5),'K',Kk.toFixed(2),'tau',tau.toFixed(2),'hf',hf.toFixed(3),'hl',hl.toFixed(3),'err%',(100*Math.abs(hf-hl)/(hf-h0)).toFixed(1));}
// pendulum
for (const a of [10,40,60,90,120,170]){const th=a*Math.PI/180,m=Math.pow(Math.sin(th/2),2),T=(4/Math.sqrt(9.81))*EM.cx?0:0;}
const M=null;
