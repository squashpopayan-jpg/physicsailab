const EM=require('../../src/core/35-nl.js');const {ct,ss,la,pid,poly}=EM;
console.log(JSON.stringify(ss.acker([[0,1],[0,0]],[[0],[1]],[[-2,0],[-3,0]])));
console.log(JSON.stringify(ss.acker([[0,1],[-2,-3]],[[0],[1]],[-2,-3].map(d=>[d,0]))));
const r=pid.simulate({G:ct.tf([1],[1,3,3,1]),h:0.002,T:30,ctrl:{Kp:1.5,Ti:3,Td:0,N:10,aw:'none'}});
console.log(r.y.slice(0,5), r.y[1000]);
console.log(JSON.stringify(ct.nyquistCount(ct.tf([5],[1,2,2,1]))), JSON.stringify(ct.nyquistCount(ct.tf([5,-5],[1,2,3]))));
