// crucero
function cruise(grade,m,Kp,Ti){const b=50,vref=25,g=9.81,dt=0.05,T=80,N=T/dt;const th=Math.atan(grade/100);let vO=vref,vC=vref,I=0,minO=99,minC=99,F19,Fend;
for(let k=0;k<=N;k++){const tt=k*dt,slope=tt>=20?m*g*Math.sin(th):0;const e=vref-vC,Fcl=50*vref+Kp*e+(isFinite(Ti)?I:0);if(Math.abs(tt-19.95)<1e-9||k===399)F19=Fcl;
 if(tt>=19.9){minO=Math.min(minO,vO);minC=Math.min(minC,vC);}
 Fend=Fcl;vO+=((50*vref-b*vO-slope)/m)*dt;vC+=((Fcl-b*vC-slope)/m)*dt;if(isFinite(Ti))I+=(Kp/Ti)*e*dt;}
return {vO:vO.toFixed(2),dropO:(vref-minO).toFixed(2),vC:vC.toFixed(3),dropC:(vref-minC).toFixed(3),F19:F19.toFixed(0),Fend:Fend.toFixed(0)};}
console.log(JSON.stringify(cruise(5,1200,800,10)));console.log(JSON.stringify(cruise(5,1200,800,Infinity)));console.log(JSON.stringify(cruise(5,1200,3000,10)));console.log(JSON.stringify(cruise(5,2000,800,10)));
console.log('analitico: m g sin th=',1200*9.81*Math.sin(Math.atan(0.05)), 'caida abierto',1200*9.81*Math.sin(Math.atan(0.05))/50);
console.log('P puro offset: ', 1200*9.81*Math.sin(Math.atan(0.05))/(50+800));
// termostato
function term(mode,Tset,hys,Ta2){const R=0.005,C=2e5,Pmax=4000,dt=2,T=7200,N=T/dt;let Tc=Tset,on=false,I=0,sw=0,E=0;const Kp=2500,Ti=600;const Tr=[];
for(let k=0;k<=N;k++){const tt=k*dt,Ta=tt<3600?5:Ta2;let P;if(mode==='onoff'){const was=on;if(Tc<Tset-hys)on=true;else if(Tc>Tset+hys)on=false;if(on!==was)sw++;P=on?Pmax:0;}else{const e=Tset-Tc,v=Kp*e+I,u=Math.max(0,Math.min(Pmax,v));I+=(Kp/Ti)*e*dt+((u-v)*dt)/300;P=u;}
Tr.push(Tc);E+=P*dt;Tc+=((P-(Tc-Ta)/R)/C)*dt;}
const tail=Tr.slice(Math.round((T-2400)/dt));return {sw,rip:(Math.max(...tail)-Math.min(...tail)).toFixed(2),kWh:(E/3.6e6).toFixed(2),Tend:Tr[Tr.length-1].toFixed(2)};}
console.log(JSON.stringify(term('onoff',20,0.5,5)),JSON.stringify(term('pi',20,0.5,5)),JSON.stringify(term('onoff',20,0.5,-5)),JSON.stringify(term('pi',20,0.5,-5)));
// sens
for(const Kc of [5,20,100]){const s=0.5,pre=(1+Kc)/Kc;const ys=[0.5,1,1.5].map(K=>pre*Kc*K/(1+Kc*K));console.log(Kc,ys.map(v=>v.toFixed(4)).join(' '),'S(0)',(1/(1+Kc)).toFixed(4));}
console.log('Ta2=2', JSON.stringify(term('onoff',20,0.5,2)), JSON.stringify(term('pi',20,0.5,2)));
