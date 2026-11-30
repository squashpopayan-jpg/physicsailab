const EM=require('../../src/core/35-nl.js');const {ct,ss,la}=EM;
const hash=(i,seed)=>{let x=(Math.imul(i+1,374761393)+Math.imul(seed,668265263))|0;x=Math.imul(x^(x>>>13),1274126177);x^=x>>>16;x=Math.imul(x,2246822519);x^=x>>>13;return ((x>>>0)+0.5)/4294967296;};
const gauss=(i,seed)=>Math.sqrt(-2*Math.log(Math.max(hash(i,seed),1e-9)))*Math.cos(2*Math.PI*hash(i,seed+101));
function kf(sa,sm,fs,man){const dt=0.1,N=300,A=[[1,dt],[0,1]],Cm=[[1,0]],Gq=[[dt*dt/2],[dt]];const Qd=s=>la.scale(la.mul(Gq,la.T(Gq)),s*s),Rm=[[sm*sm]];
 let x=[0,0];const tr=[],ms=[];for(let k=0;k<N;k++){tr.push(x.slice());ms.push(x[0]+sm*gauss(k,3));const a=sa*gauss(k,7)+(man&&k>=150&&k<165?3:0);x=[x[0]+dt*x[1]+dt*dt/2*a,x[1]+dt*a];}
 const run=f=>{const Q=Qd(sa*Math.sqrt(f));let xh=[ms[0],0],P=[[sm*sm,0],[0,1]];const est=[],sd=[];for(let k=0;k<N;k++){if(k>0){xh=la.mulv(A,xh);P=la.add(la.mul(la.mul(A,P),la.T(A)),Q);}const S=P[0][0]+Rm[0][0],Kk=[P[0][0]/S,P[1][0]/S],inn=ms[k]-xh[0];xh=[xh[0]+Kk[0]*inn,xh[1]+Kk[1]*inn];P=la.mul(la.sub(la.eye(2),la.mul([[Kk[0]],[Kk[1]]],Cm)),P);est.push(xh.slice());sd.push([Math.sqrt(P[0][0]),Math.sqrt(P[1][1])]);}return {est,sd};};
 const rms=a=>Math.sqrt(a.slice(20).reduce((s,v)=>s+v*v,0)/(a.length-20));
 const r=run(fs),o=run(1),s=ss.dlqe(A,Cm,Qd(sa),Rm);
 // error during maneuver (k 150-190)
 const manv=(r)=>Math.max(...r.est.slice(150,200).map((q,i)=>Math.abs(q[0]-tr[150+i][0])));
 return {K:s.K.map(r=>+r[0].toFixed(4)),raw:+rms(ms.map((m,k)=>m-tr[k][0])).toFixed(3),kf:+rms(r.est.map((q,k)=>q[0]-tr[k][0])).toFixed(3),opt:+rms(o.est.map((q,k)=>q[0]-tr[k][0])).toFixed(3),vel:+rms(r.est.map((q,k)=>q[1]-tr[k][1])).toFixed(3),sd:+r.sd[N-1][0].toFixed(3),sdv:+r.sd[N-1][1].toFixed(3),maneuverErr:+manv(r).toFixed(2)};}
for (const [sa,sm,f] of [[0.5,1.5,1],[0.5,1.5,0.01],[0.5,1.5,100],[0.5,1.5,1e4],[2,1.5,1],[0.1,1.5,1],[0.5,4,1],[0.5,0.5,1]]) {console.log(sa,sm,f,"sin maniobra",JSON.stringify(kf(sa,sm,f,false)));console.log("   con maniobra",JSON.stringify(kf(sa,sm,f,true)));};
