const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;
const P=nl.plants.cartpole,lin=P.lin();
function butter(w0){const a=Math.PI/180;return [[-w0*Math.cos(22.5*a),w0*Math.sin(22.5*a)],[-w0*Math.cos(22.5*a),-w0*Math.sin(22.5*a)],[-w0*Math.cos(67.5*a),w0*Math.sin(67.5*a)],[-w0*Math.cos(67.5*a),-w0*Math.sin(67.5*a)]];}
function run(w0,th0deg,umax){const K=ss.acker(lin.A,lin.B,butter(w0))[0];const x0=[0,0,th0deg*Math.PI/180,0];const s=nl.simulate((x,u)=>P.f(x,u),x0,6,0.005,(t,x)=>{let u=-(K[0]*x[0]+K[1]*x[1]+K[2]*x[2]+K[3]*x[3]);return umax?Math.max(-umax,Math.min(umax,u)):u;},4);
 const ths=s.x.map(x=>Math.abs(x[2])*180/Math.PI);const peakU=Math.max(...s.u.map(Math.abs));const fell=ths.some(v=>v>90);let ts=NaN;for(let k=s.t.length-1;k>=0;k--){if(ths[k]>0.2||Math.abs(s.x[k][0])>0.02){ts=s.t[k];break;}}return {K:K.map(v=>+v.toFixed(2)),peakU:+peakU.toFixed(2),maxth:+Math.max(...ths).toFixed(1),maxx:+Math.max(...s.x.map(x=>Math.abs(x[0]))).toFixed(3),fell,ts};}
for (const w0 of [3,5,8,12]) console.log('w0',w0,JSON.stringify(run(w0,10)));
for (const [w0,th,um] of [[5,10,0],[5,25,0],[5,25,10],[5,40,0],[5,40,20],[8,25,20],[8,25,10]]) console.log(w0,th,um,JSON.stringify(run(w0,th,um)));
console.log(JSON.stringify(la.eig(la.sub(lin.A,la.mul(lin.B,[ss.acker(lin.A,lin.B,butter(5))[0]])))));
// servo
const a=2,b=10;const A=[[0,1],[0,-a]],B=[[0],[b]],C=[[1,0]];
function servo(w0,zeta,integral,d){const poles=[[-zeta*w0,w0*Math.sqrt(1-zeta*zeta)],[-zeta*w0,-w0*Math.sqrt(1-zeta*zeta)]];
 let K,Ki=0,N=0;if(!integral){K=ss.acker(A,B,poles)[0];const Acl=la.sub(A,la.mul(B,[K]));const dc=la.mul(C,la.solve(la.scale(Acl,-1),B))[0][0];N=1/dc;}
 else{const Aa=[[0,1,0],[0,-a,0],[-1,0,0]],Ba=[[0],[b],[0]];const pa=poles.concat([[-1.5*w0,0]]);const Ka=ss.acker(Aa,Ba,pa)[0];K=Ka.slice(0,2);Ki=Ka[2];}
 const h=0.005,T=20;let x=[0,0],q=0;const ys=[];for(let k=0;k<T/h;k++){const t=k*h;const r=1;const dist=t>=10?d:0;let u;if(!integral){u=-K[0]*x[0]-K[1]*x[1]+N*r;}else{u=-K[0]*x[0]-K[1]*x[1]-Ki*q;}
  const xd=[x[1],-a*x[1]+b*u-dist];x=[x[0]+xd[0]*h,x[1]+xd[1]*h];if(integral)q+=(r-x[0])*h*(-1)*(-1);ys.push(x[0]);}
 return {y10:ys[Math.round(9.99/h)],yend:ys[ys.length-1],peak:Math.max(...ys.slice(0,2000)),K:K.map(v=>+v.toFixed(3)),N,Ki};}
console.log('servo no int',JSON.stringify(servo(4,0.7,false,2)),'int',JSON.stringify(servo(4,0.7,true,2)));
