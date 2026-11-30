function run(w0,um){const k1=w0*w0,k2=Math.SQRT2*w0,h=0.002,T=8;let x=[1,0];const t=[],y=[],u=[];for(let k=0;k<T/h;k++){let uk=-k1*x[0]-k2*x[1];if(um)uk=Math.max(-um,Math.min(um,uk));x=[x[0]+x[1]*h,x[1]+uk*h];if(k%10===0){t.push(k*h);y.push(x[0]);u.push(uk);}}
 let ts=0;for(let k=y.length-1;k>=0;k--)if(Math.abs(y[k])>0.02){ts=t[k];break;}return {ts:+ts.toFixed(2),minx:+Math.min(...y).toFixed(3)};}
for (const w0 of [1,2,3,5,8]) console.log(w0,'k1',w0*w0,'free',JSON.stringify(run(w0,0)),'lim10',JSON.stringify(run(w0,10)));
