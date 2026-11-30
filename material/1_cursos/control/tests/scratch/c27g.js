const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,pid,poly}=EM;
const G=nl.plants.motor.tfPos();
function scen(c,r,umax,du,delay,gain,T=22,h=0.005){const Gx=ct.tf(G.num.map(v=>v*gain),G.den);
 const o=pid.simulate({G:Gx,delay,h,T,r:(t)=>r,du:(t)=>t>=11?du:0,ctrl:Object.assign({umin:-umax,umax,N:10,c:0},c)});
 const y=o.y;let pk=-1e9;let i10=Math.round(11/h);for(let k=0;k<i10;k++)pk=Math.max(pk,y[k]);
 // settling 2% before 11
 let ts=0;for(let k=i10-1;k>=0;k--)if(Math.abs(y[k]-r)>0.02*r){ts=o.t[k];break;}
 let dpk=0;for(let k=i10;k<y.length;k++)dpk=Math.max(dpk,Math.abs(y[k]-r));
 const upk=Math.max(...o.u.slice(0,i10).map(Math.abs));
 return {Mp:+(100*(pk-r)/r).toFixed(1),ts:+ts.toFixed(2),upk:+upk.toFixed(1),dpk:+dpk.toFixed(4),yend:+(y[y.length-1]).toFixed(4)};}
const ds={P:{Kp:20,Td:0,Ti:Infinity},PD:{Kp:20,Td:0.475,N:19,Ti:Infinity},PID:{Kp:40,Ti:2.5,Td:0.4,b:1},PID2:{Kp:40,Ti:2.5,Td:0.4,b:0.5}};
for(const [r,um] of [[0.1,12],[0.5,12],[1,12],[0.05,12]]) for(const k in ds) console.log('r',r,'umax',um,k,JSON.stringify(scen(ds[k],r,um,1,0,1)));
console.log('--- robustez: ganancia x2 y retardo 50ms (r=0.1)');
for(const k in ds) console.log(k,JSON.stringify(scen(ds[k],0.1,12,1,0.05,2)),JSON.stringify(scen(ds[k],0.1,12,1,0,3)));
console.log('=== extra');
const show=(lab,r,um,g,dl)=>{for(const k in ds){const s=scen(ds[k],r,um,1,dl,g);console.log(lab,k,JSON.stringify(s));}};
show('r1 um3',1,3,1,0);
show('g1.0',0.1,12,1,0);show('g2',0.1,12,2,0);show('g3',0.1,12,3,0);show('g1 dl.1',0.1,12,1,0.1);show('g2 dl.05',0.1,12,2,0.05);
// stability scan gain
for(const k in ds){let lim=null;for(let g=0.5;g<=6;g+=0.25){const s=scen(ds[k],0.1,12,1,0,g,30);if(Math.abs(s.yend)>0.5||!isFinite(s.yend)){lim=g;break;}}console.log(k,'inestable desde g=',lim);}
for(const k in ds){let lim=null;for(let dl=0;dl<=0.4;dl+=0.01){const s=scen(ds[k],0.1,12,1,dl,1,30);if(Math.abs(s.yend)>0.5||!isFinite(s.yend)){lim=dl;break;}}console.log(k,'inestable desde retardo=',lim);}
console.log('=== aw');
for(const aw of ['back','none']) console.log(aw,JSON.stringify(scen(Object.assign({aw},ds.PID),1,3,1,0,1)),JSON.stringify(scen(Object.assign({aw},ds.PID),0.5,2,1,0,1)));
