const EM=require('../../src/core/35-nl.js');const {ct,ss,la,poly}=EM;
const G=[[{K:12.8,T:16.7,L:1},{K:-18.9,T:21,L:3}],[{K:6.6,T:10.9,L:7},{K:-19.4,T:14.4,L:3}]];
const G0=[[12.8,-18.9],[6.6,-19.4]];const det=G0[0][0]*G0[1][1]-G0[0][1]*G0[1][0];
const RGA=[[G0[0][0]*G0[1][1]/det,-G0[0][1]*G0[1][0]/det],[-G0[0][1]*G0[1][0]/det,G0[0][0]*G0[1][1]/det]];console.log('RGA',RGA,'det',det);
console.log('cond G0',la.cond(G0));
const h=0.05;
function sim(pi1,pi2,dec,T=300,r1=(t)=>t>=5?1:0,r2=(t)=>t>=150?1:0,d=()=>0){
 const mk=(g)=>({a:Math.exp(-h/g.T),b:g.K*(1-Math.exp(-h/g.T)),n:Math.round(g.L/h),x:0,buf:[]});
 const E=[[mk(G[0][0]),mk(G[0][1])],[mk(G[1][0]),mk(G[1][1])]];const Dm=dec?la.inv(G0):[[1,0],[0,1]];
 let I1=0,I2=0;const out={t:[],y1:[],y2:[],u1:[],u2:[]};
 for(let k=0;k<T/h;k++){const t=k*h;const y1=E[0][0].x+E[0][1].x,y2=E[1][0].x+E[1][1].x;const e1=r1(t)-y1,e2=r2(t)-y2;I1+=pi1.Kc/pi1.Ti*e1*h;I2+=pi2.Kc/pi2.Ti*e2*h;const v1=pi1.Kc*e1+I1,v2=pi2.Kc*e2+I2;
  const u1=Dm[0][0]*v1+Dm[0][1]*v2,u2=Dm[1][0]*v1+Dm[1][1]*v2;
  const inp=[u1,u2];for(let i=0;i<2;i++)for(let j=0;j<2;j++){const e=E[i][j];e.buf.push(inp[j]);const uu=e.buf.length>e.n?e.buf.shift():0;e.x=e.a*e.x+e.b*uu;}
  out.t.push(t);out.y1.push(y1);out.y2.push(y2);out.u1.push(u1);out.u2.push(u2);}
 return out;}
function metrics(o){const k5=Math.round(5/h),k150=Math.round(150/h);const unst=Math.max(...o.y1.map(Math.abs),...o.y2.map(Math.abs))>20;const y1p=Math.max(...o.y1.slice(k5,k150)),y2dev=Math.max(...o.y2.slice(k5,k150).map(Math.abs));let ts1=NaN;for(let k=k150-1;k>=k5;k--)if(Math.abs(o.y1[k]-1)>0.05){ts1=(k-k5)*h;break;}return {unst,y1peak:+y1p.toFixed(2),y2dev:+y2dev.toFixed(2),ts1:+ts1.toFixed(0),y1end:+o.y1[k150-1].toFixed(3),y2end:+o.y2[o.y2.length-1].toFixed(3)};}
for (const [n,p1,p2,dec] of [['SIMC independiente',{Kc:0.652,Ti:8},{Kc:-0.124,Ti:14.4},false],['mas lento',{Kc:0.3,Ti:12},{Kc:-0.07,Ti:15},false],['mas lento 2',{Kc:0.2,Ti:10},{Kc:-0.05,Ti:15},false],['decoupler SIMC',{Kc:0.652,Ti:8},{Kc:-0.124,Ti:14.4},true],['decoupler suave',{Kc:0.3,Ti:12},{Kc:-0.07,Ti:15},true],['decoupler',{Kc:0.1,Ti:10},{Kc:-0.03,Ti:12},true]]) console.log(n,JSON.stringify(metrics(sim(p1,p2,dec))));
// loop 1 only (loop 2 open)
console.log('--- decoupled with positive gains');
for (const [a,b,c,d] of [[0.3,10,0.3,12],[0.5,10,0.5,12],[0.8,10,0.8,12],[1,8,1,10],[1.5,8,1.5,10],[2,8,2,10]]) console.log(a,b,c,d,JSON.stringify(metrics(sim({Kc:a,Ti:b},{Kc:c,Ti:d},true))));
console.log('--- escalado de ganancias f');
function metrics2(o){const k5=Math.round(5/h),k150=Math.round(150/h);const unst=Math.max(...o.y1.map(Math.abs),...o.y2.map(Math.abs))>20;const y1dev2=Math.max(...o.y1.slice(k150).map(v=>Math.abs(v-1)));const osc=o.y1.slice(k150-400,k150).reduce((s,v)=>s+Math.abs(v-1),0)/400;return {unst,y1dev_r2:+y1dev2.toFixed(2),resid:+osc.toFixed(3),y1p:+Math.max(...o.y1.slice(k5,k150)).toFixed(2),y2dev:+Math.max(...o.y2.slice(k5,k150).map(Math.abs)).toFixed(2)};}
for (const f of [0.5,1,1.5,2,2.5,3]) console.log('dec f',f,JSON.stringify(metrics2(sim({Kc:0.652*f,Ti:8},{Kc:-0.124*f,Ti:14.4},false))),'| decop f',f,JSON.stringify(metrics2(sim({Kc:0.8*f,Ti:10},{Kc:0.8*f,Ti:12},true))));
