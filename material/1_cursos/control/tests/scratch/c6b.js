const EM=require('../../src/core/35-nl.js');const {ct,ss,poly,pid}=EM;
const P=ct.tf([2],[3,1]);
for (const [name,C] of [['P3',ct.tf([3],[1])],['PI 3,3',pid.tf(3,3,0,10)],['PID 3,3,.5',pid.tf(3,3,0.5,10)],['P10',ct.tf([10],[1])],['PI 8,3',pid.tf(8,3,0,10)]]){
const L=ct.series(C,P),T=ct.comp(L),PS=ct.tf(poly.mul(P.num,L.den),poly.mul(P.den,poly.add(L.den,L.num)));const N=1601,tf=40,st=ss.stepTF(T,tf,N),sd=ss.stepTF(PS,tf,N),dt=tf/(N-1),k15=Math.round(15/dt);
const y=st.y.map((v,k)=>v-0.5*(k>=k15?sd.y[k-k15]:0));const ymin=Math.min(...y.slice(k15));let rec=NaN;for(let k=N-1;k>=k15;k--)if(Math.abs(y[k]-1)>0.02){rec=(k+1-k15)*dt;break;}
console.log(name,'y(14.9)',y[k15-1].toFixed(4),'min',ymin.toFixed(4),'dev',(y[k15-1]-ymin).toFixed(4),'final',y[N-1].toFixed(4),'ess',(1-y[N-1]).toFixed(4),'rec',rec.toFixed(1),'pred ess',(0.5*ct.dcgain(PS)).toFixed(4),'T ov', ct.stepInfo(st.t,st.y,ct.dcgain(T)).overshoot.toFixed(1));}
console.log('sensor',50/(1+50*1.05),1/1.05);
for (const K of [10,50,200]) console.log(K,(K/(1+K*1.05)).toFixed(4),(K/(1+K*0.95)).toFixed(4),(K/(1+K)).toFixed(4));
