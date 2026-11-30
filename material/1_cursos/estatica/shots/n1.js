const {st}=require('../src/core/30-stat.js'); const r=st.rad, g=st.g;
const f=(x,n=3)=>Array.isArray(x)?'['+x.map(v=>f(v,n)).join(', ')+']':(+x).toFixed(n);
console.log('c1 peso 75',75*g);
let R=st.add(st.polar(400,r(20)),st.polar(600,r(100)));console.log('c2 R',f(R),f(st.norm(R)),f(st.deg(Math.atan2(R[1],R[0]))));
console.log('c2 resolve 900N down-right',f(st.resolve([800,0],r(30),r(-45))));
let u=st.unit(st.sub([2,3,0],[0,0,4]));let F=st.scale(u,500);console.log('c3 F',f(F),f(st.dirAngles(F)),'|r|',f(st.norm([2,3,-4])), 'proj on x-axis dir (1,1,0)',f(st.dot(F,st.unit([1,1,0]))),'perp',f(Math.sqrt(500**2-st.dot(F,st.unit([1,1,0]))**2)));
let W=100*g; let T=st.solve([[-Math.cos(r(30)),Math.cos(r(45))],[Math.sin(r(30)),Math.sin(r(45))]],[0,W]);console.log('c4 T 30/45',f(W),f(T));
console.log('c4 equal 5deg',f(W/(2*Math.sin(r(5)))),'k spring', f(40*g/800,4));
// c5 crate 200kg at origin hung point D(0,0,0), anchors
let D=[0,0,0],A=[-2,-1.5,3],B=[2.5,-1,3],C=[0,2,3];
let M=[0,1,2].map(i=>[A,B,C].map(P=>st.unit(st.sub(P,D))[i]));let t=st.solve(M,[0,0,200*g]);console.log('c5 T',f(t),f(200*g));
// c6 moment
console.log('c6 M 300N at 60deg at (0.4,0.2)',f(st.cross2([0.4,0.2],st.polar(300,r(60)))), 'd', f(st.cross2([0.4,0.2],st.polar(300,r(60)))/300,4));
let M3=st.cross([0.2,0.35,0.1],[40,-60,120]);console.log('c6 M3',f(M3),f(st.norm(M3)));
console.log('c7 axis', f(st.momentAxis([3,2,0],[-50,80,-120],[0,0,1])), f(st.momentAxis([3,2,0],[-50,80,-120],[1,1,0])));
console.log('c7 couple 120N 0.3m', 120*0.3);
let sys=st.reduce2([{r:[0,0],F:[0,-4]},{r:[3,0],F:[0,-6]},{r:[6,0],F:[0,-2]}],[]);console.log('c8',f(sys.R),f(sys.M),f(sys.xInt));
let s3=st.reduce3([{r:[0,0,0],F:[0,0,100]},{r:[2,0,0],F:[0,60,0]}],[[40,0,0]]);console.log('c8w R',f(s3.R),'M',f(s3.M),'pitch',f(s3.pitch,4),'p',f(s3.p,4),'|R|',f(s3.mag));
