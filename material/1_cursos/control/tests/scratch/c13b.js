const EM=require('../../src/core/35-nl.js');const {ct,ss,poly,pid}=EM;const PI=Math.PI;
for (const [n,G,delay,Gd] of [['A',ct.tf([1],[1,3,3,1]),0,ct.tf([1],[1,3,3,1])],['B',ct.tf([2],[5,1]),1,ct.tf([2],[5,1],1)],['C',ct.tf([1],[1,3,2,0]),0,ct.tf([1],[1,3,2,0])]]){
 for (const [d,eps] of [[1,0],[0.5,0.0],[1,0.1]]){const r=pid.relay(G,d,{delay,eps,h:0.005,T:120});const m=ct.margins(Gd,[1e-2,1e2]);console.log(n,d,eps,'a',r.a.toFixed(3),'Pu',r.Pu.toFixed(3),'Ku',r.Ku.toFixed(3),'exact Ku',m.gm.toFixed(3),'Pu',(2*PI/m.wpc).toFixed(3),'err%',(100*(r.Ku/m.gm-1)).toFixed(1));}}
// identification: two-point on noisy data
const Gr=ct.tf([2],poly.mul(poly.mul([2,1],[0.5,1]),[0.2,1]));const hash=(i,seed)=>{const x=Math.sin(i*12.9898+seed*78.233)*43758.5453;return (x-Math.floor(x))*2-1;};
const st=ss.stepTF(Gr,18,2000);for (const sg of [0,0.02,0.05]){const t=[],y=[];for(let i=0;i<90;i++){const k=Math.round(i/89*1999);t.push(st.t[k]);y.push(st.y[k]+sg*hash(i,11)*1.7);}console.log('sg',sg,JSON.stringify(pid.fopdtFit(t,y,1)));}
// ls fit
const model=(K,T,L,t)=>t<L?0:K*(1-Math.exp(-(t-L)/T));
{const sg=0.02,t=[],y=[];for(let i=0;i<90;i++){const k=Math.round(i/89*1999);t.push(st.t[k]);y.push(st.y[k]+sg*hash(i,11)*1.7);}
let x=[1.5,3,0.3],stp=[0.2,0.3,0.1];const J=q=>t.reduce((s,tt,i)=>s+(y[i]-model(q[0],q[1],q[2],tt))**2,0);let best=J(x);for(let it=0;it<400;it++){let imp=false;for(let k=0;k<3;k++)for(const sgn of [1,-1]){const yv=x.slice();yv[k]=Math.max(k===2?0:0.05,yv[k]+sgn*stp[k]);const v=J(yv);if(v<best){best=v;x=yv;imp=true;}}if(!imp)stp=stp.map(s=>s*0.6);}console.log('LS',x,Math.sqrt(best/90));}
