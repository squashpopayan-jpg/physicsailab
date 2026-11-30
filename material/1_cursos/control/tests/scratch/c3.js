const EM=require('../../src/core/35-nl.js');const {ct,ss,poly,cx}=EM;
console.log('y(1)',0.5-Math.exp(-1)+0.5*Math.exp(-2), ss.stepTF(ct.tf([1],[1,3,2]),5,501).y[100]);
for (const n of [1,2,3]){const G=ct.pade(1,n);const ph=(w)=>ct.bode(G,[w]).ph[0];let e1=0,e2=0;for(let k=1;k<=400;k++){const w1=k/400,w2=2*k/400;e1=Math.max(e1,Math.abs(ph(w1)+w1*180/Math.PI));e2=Math.max(e2,Math.abs(ph(w2)+w2*180/Math.PI));}console.log('pade',n,'num',JSON.stringify(G.num),'den',JSON.stringify(G.den),'err phase w=1:',e1.toFixed(3),'w=2:',e2.toFixed(3), 'poles',JSON.stringify(ct.poles(G).map(q=>q.map(x=>+x.toFixed(3)))),'zeros',JSON.stringify(ct.zeros(G).map(q=>q.map(x=>+x.toFixed(3)))));}
console.log('fb',JSON.stringify(ct.feedback(ct.tf([2],[1,1]),ct.tf([5],[1,4]))), JSON.stringify(ct.poles(ct.feedback(ct.tf([2],[1,1]),ct.tf([5],[1,4])))));
console.log('fbH', JSON.stringify(ct.feedback(ct.series(ct.tf([2],[1,1]),ct.tf([5],[1,4])),ct.tf([0.5],[1]))), JSON.stringify(ct.poles(ct.feedback(ct.series(ct.tf([2],[1,1]),ct.tf([5],[1,4])),ct.tf([0.5],[1])))));
// pade step response min of first-order pade (undershoot)
const G=ct.series(ct.tf([1],[1,1]),ct.pade(1,1));const r=ss.stepTF(G,8,801);console.log('pade1 undershoot',Math.min(...r.y));
// pz example: sigma=-0.8, wd=3
const s=-0.8,w=3,w2=s*s+w*w;const g=ct.tf([w2],[1,-2*s,w2]);const st=ss.stepTF(g,10,2001);const si=ct.stepInfo(st.t,st.y,1);console.log('pz',si, 'wn',Math.sqrt(w2),'z',0.8/Math.sqrt(w2), 'Mp th',ct.so.overshoot(0.8/Math.sqrt(w2)));
