const {st}=require('../src/core/30-stat.js'); const r=st.rad, g=st.g;
const f=(x,n=3)=>Array.isArray(x)?'['+x.map(v=>f(v,n)).join(', ')+']':(+x).toFixed(n);
// c10 beam
let B=st.beam({L:6,loads:[{t:'P',x:2,P:12},{t:'w',a:3,b:6,w1:4,w2:4}]});console.log('c10',B.re);
// ladder-like 3-force: bar 
// pin at A, roller inclined at B
let e=st.equilibrium(2,[...st.sup.pin([0,0]),...st.sup.roller([4,0],r(120))],[{r:[2,0],F:[0,-10]}]);console.log('c10b',f(e.x));
// crane/boom: boom pin at A, cable from tip to wall
e=st.equilibrium(2,[...st.sup.pin([0,0]),...st.sup.cable([4,0],[0,3])],[{r:[2,0],F:[0,-2]},{r:[4,0],F:[0,-8]}]);console.log('c10c boom T,Ax,Ay',f(e.x));
// c11 sign 2x1.2 plate horizontal: ball socket A(0,0,0), cables from B(2,0,0) and C(2,1.2... 
// shaft/door: plate in xy hinged at y axis
let A=[0,0,0],Bp=[2,0,0],Cp=[2,1.5,0],D=[0,0,1.5],E=[0,1.5,1];
let u=[{r:A,f:[1,0,0]},{r:A,f:[0,1,0]},{r:A,f:[0,0,1]},{r:Bp,f:st.unit(st.sub(D,Bp))},{r:Cp,f:st.unit(st.sub([0,0,1.5],Cp))},{r:[0,1.5,0],f:[0,0,1]}];
let q=st.equilibrium(3,u,[{r:[1,0.75,0],F:[0,0,-600]}]);console.log('c11',q.kind,q.x&&f(q.x));
// c11 bar hinge+2 cables
u=[{r:[0,0,0],f:[1,0,0]},{r:[0,0,0],f:[0,1,0]},{r:[0,0,0],f:[0,0,1]},{r:[3,0,0],f:st.unit(st.sub([0,-1.5,2],[3,0,0]))},{r:[3,0,0],f:st.unit(st.sub([0,1.5,2],[3,0,0]))},{r:[0,0,0],f:null,m:[1,0,0]}];
q=st.equilibrium(3,u,[{r:[3,0,0],F:[0,1.2e3,-3e3]}]);console.log('c11b',q.kind,q.x&&f(q.x,1));
// c12
console.log(st.equilibrium(2,[...st.sup.roller([0,0]),...st.sup.roller([2,0]),...st.sup.roller([4,0])]).kind, st.equilibrium(2,[...st.sup.pin([0,0]),...st.sup.roller([4,0],0)]).kind, st.equilibrium(2,[...st.sup.pin([0,0]),...st.sup.pin([4,0])]).kind);
