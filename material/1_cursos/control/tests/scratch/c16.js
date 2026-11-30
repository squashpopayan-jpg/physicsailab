const EM=require('../../src/core/35-nl.js');const {ct,ss,la,nl,poly}=EM;
const cp=nl.plants.cartpole.lin();console.log('ctrb sv',la.svdvals(ss.ctrb(cp.A,cp.B)).map(v=>+v.toPrecision(4)),'rank',la.rank(ss.ctrb(cp.A,cp.B)));
const subsets={'x':[[1,0,0,0]],'th':[[0,0,1,0]],'xdot':[[0,1,0,0]],'thdot':[[0,0,0,1]],'x,th':[[1,0,0,0],[0,0,1,0]],'xdot,thdot':[[0,1,0,0],[0,0,0,1]],'x,xdot':[[1,0,0,0],[0,1,0,0]],'th,thdot':[[0,0,1,0],[0,0,0,1]],'x,th,xdot,thdot':la.eye(4)};
for (const [k,C] of Object.entries(subsets)){const O=ss.obsv(cp.A,C);const sv=la.svdvals(O);console.log(k,'rank',la.rank(O),'sv',sv.map(v=>+v.toPrecision(3)),'cond',(sv[0]/sv[sv.length-1]).toExponential(2));}
// pendulum alone frictionless? with b=0
// min energy double integrator
const A=[[0,1],[0,0]],B=[[0],[1]];
for (const T of [0.5,1,2,4]){const W=[[T**3/3,T**2/2],[T**2/2,T]];const xf=[1,0];const Wi=la.inv(W);const E=xf[0]*(Wi[0][0]*xf[0]+Wi[0][1]*xf[1])+xf[1]*(Wi[1][0]*xf[0]+Wi[1][1]*xf[1]);console.log('T',T,'E',E,'12/T^3',12/T**3,'cond W',la.cond(W).toFixed(1));}
// modes system
for (const [b2,c2] of [[1,1],[0,1],[1,0],[0.1,1],[0.01,1]]){const A=la.diag([-1,-3]);const B=[[1],[b2]],C=[[1,c2]];const sc=la.svdvals(ss.ctrb(A,B)),so=la.svdvals(ss.obsv(A,C));console.log(b2,c2,'ctrb sv',sc.map(v=>+v.toFixed(4)),'obsv sv',so.map(v=>+v.toFixed(4)),'Gram Wc eig',la.eig(ss.gramC(A,B)).map(q=>+q[0].toFixed(5)));}
