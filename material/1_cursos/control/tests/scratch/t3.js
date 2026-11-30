const EM=require('../../src/core/35-nl.js');
const {ct,ss,la,poly,pid,dg,nl,mpc}=EM;
// PID sim: plant 1/(s+1)^3, PI
const G=ct.tf([1],[1,3,3,1]);
const r=pid.simulate({G,h:0.005,T:30,ctrl:{Kp:1.5,Ti:3}});
console.log('pid final',r.y[r.y.length-1].toFixed(4), ct.stepInfo(r.t,r.y,1).overshoot.toFixed(2));
const ls=ct.feedback(ct.series(pid.tf(1.5,3,0),G)); const st=ss.stepTF(ls,30,6001); console.log('tf closed', ct.stepInfo(st.t,st.y,1).overshoot.toFixed(2));
// relay
const rl=pid.relay(ct.tf([1],[1,3,3,1]),1,{h:0.002,T:80}); console.log('relay',rl.Pu,rl.Ku, 'true Ku=8 Pu=',2*Math.PI/Math.sqrt(3));
// cartpole lin eig
const cp=nl.plants.cartpole.lin(); console.log(JSON.stringify(la.eig(cp.A)));
const K=ss.lqr(cp.A,cp.B,la.diag([10,1,100,1]),[[0.1]]); console.log(JSON.stringify(K.K));
// vdp amplitude
const sim=nl.simulate(nl.vdp(1),[0.1,0],60,0.01,()=>0,2); let mx=0; sim.x.slice(3000).forEach(x=>mx=Math.max(mx,Math.abs(x[0]))); console.log('vdp amp',mx);
// MPC
const Sd=ss.c2d(ss.make([[0,1],[0,0]],[[0],[1]],[[1,0]]),0.1,'zoh');
const c=mpc.setup(Sd.A,Sd.B,la.diag([1,0.1]),[[0.01]],15,-1,1);
const m=mpc.simulate(c,[3,0],50); console.log(JSON.stringify(m.u.slice(0,8).map(v=>+v.toFixed(4))), JSON.stringify(m.x[49]));
console.log(dg.tustin(ct.tf([1],[1,1]),0.1), dg.c2d(ct.tf([1],[1,1]),0.1,'tustin'));
console.log(JSON.stringify(df=nl.df.numeric(x=>Math.max(-1,Math.min(1,x)),2)), nl.df.sat(2));
