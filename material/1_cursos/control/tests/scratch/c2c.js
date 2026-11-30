const EM=require('../../src/core/35-nl.js');const {ct,ss}=EM;
for (const [K,J,L,Tl] of [[0.05,0.01,0.02,0.05],[0.05,0.01,0.5,0.05],[0.2,0.01,0.02,0.05],[0.05,0.05,0.02,0.05]]){
const b=0.1,R=1;const den=[J*L,J*R+b*L,b*R+K*K];const G=ct.tf([K],den);const p=ct.poles(G);
const S=ss.make([[-R/L,-K/L],[K/J,-b/J]],[[1/L,0],[0,-1/J]],[[0,1],[1,0]]);const N=1200,dt=1.2/(N-1);const r=ss.lsim(S,dt,N,(k)=>[12,k*dt>=0.6?Tl:0]);
const w=r.y.map(v=>v[0]);const wss=12*K/den[2];let t63=0;for(let k=0;k<N;k++)if(w[k]>=0.632*wss){t63=k*dt;break;}
console.log(K,J,L,'den',den.map(x=>x.toExponential(3)).join(' '),'poles',p.map(q=>q[0].toFixed(2)).join(','),'dc',(K/den[2]).toFixed(4),'wss',wss.toFixed(3),'t63',t63.toFixed(3),'w(0.6)',w[Math.round(0.6/dt)-1].toFixed(3),'w(end)',w[N-1].toFixed(3),'drop',(wss-w[N-1]).toFixed(3),'ipeak',Math.max(...r.y.map(v=>v[1])).toFixed(2),'tau_approx',(R*J/den[2]).toFixed(4));}
