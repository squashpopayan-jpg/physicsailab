const EM=require('../../src/core/35-nl.js');const {ct,ss,poly,pid}=EM;
const hash=(i,seed)=>{const x=Math.sin(i*12.9898+seed*78.233)*43758.5453;return (x-Math.floor(x))*2-1;};
const G3=ct.tf([1],[1,3,3,1]);
// windup
function wu(umax,Ti,K=2){const G=ct.tf([K],[1,2,1]);const out={};for(const aw of ['none','back','clamp']){const r=pid.simulate({G,h:0.01,T:80,r:t=>t<40?1.5:0.3,ctrl:{Kp:2,Ti,Td:0,umin:-umax,umax,aw}});const os=Math.max(0,Math.max(...r.y.slice(0,4000))-1.5)/1.5*100;let rec=0;for(let k=r.y.length-1;k>=4000;k--)if(Math.abs(r.y[k]-0.3)>0.006){rec=(k+1-4000)*0.01;break;}out[aw]=[+os.toFixed(1),+rec.toFixed(1)];}return out;}
for (const [um,Ti] of [[1,4],[1.0,2],[0.9,4],[1.2,4],[1.0,8]]) console.log('umax',um,'Ti',Ti,JSON.stringify(wu(um,Ti)));
// efectos
function ef(Kp,Ti,Td){const r=pid.simulate({G:G3,h:0.01,T:60,r:()=>1,du:t=>t<30?0:-0.4,ctrl:{Kp,Ti,Td,N:10,b:1,c:0,aw:'back'}});const seg=r.t.slice(0,3000);const si=ct.stepInfo(seg,r.y.slice(0,3000),1);const iaeR=r.e.slice(0,3000).reduce((s,e)=>s+Math.abs(e)*0.01,0);const dev=Math.max(...r.y.slice(3000).map(v=>Math.abs(1-v)));const iaeD=r.e.slice(3000).reduce((s,e)=>s+Math.abs(e)*0.01,0);return {Mp:si.overshoot.toFixed(1),ts:si.settling.toFixed(1),iaeR:iaeR.toFixed(2),dev:dev.toFixed(3),iaeD:iaeD.toFixed(2),tv:pid.indices(r).tv.toFixed(1)};}
for (const a of [[1.5,Infinity,0],[3,Infinity,0],[1.5,3,0],[1.5,1,0],[2.5,3,0.8],[2.5,3,1.5],[4,2,1]]) console.log(JSON.stringify(a),JSON.stringify(ef(...a)));
// noise
function nz(sg,Td,N){const mk=(Td,N)=>pid.simulate({G:G3,h:0.01,T:60,r:()=>1,noise:(t,k)=>sg*hash(k,3)*1.7,ctrl:{Kp:2.5,Ti:3,Td,N,aw:'none'}});const sd=(x)=>{x=x.slice(3000);const m=x.reduce((s,v)=>s+v,0)/x.length;return Math.sqrt(x.reduce((s,v)=>s+(v-m)**2,0)/x.length);};const a=mk(0,10),b=mk(Td,N);return {uPI:sd(a.u).toFixed(3),uPID:sd(b.u).toFixed(3),yPI:sd(a.y).toFixed(4),yPID:sd(b.y).toFixed(4)};}
for (const [sg,Td,N] of [[0.01,1,10],[0.01,1,100],[0.01,1,3],[0.02,1,10],[0.01,0.3,10]]) console.log(sg,Td,N,JSON.stringify(nz(sg,Td,N)));
// 2dof
function g2(b,Kp,Ti){const mk=b=>pid.simulate({G:G3,h:0.01,T:50,r:()=>1,du:t=>t<25?0:-0.5,ctrl:{Kp,Ti,Td:0,b,aw:'none'}});const c=mk(b);const si=ct.stepInfo(c.t.slice(0,2500),c.y.slice(0,2500),1);const dev=Math.max(...c.y.slice(2500).map(v=>Math.abs(1-v)));return {Mp:si.overshoot.toFixed(1),tr:si.rise.toFixed(2),umax:Math.max(...c.u.slice(0,2500)).toFixed(2),dev:dev.toFixed(3)};}
for (const b of [1,0.5,0.2,0]) console.log('b',b,JSON.stringify(g2(b,3,2.5)));
