const {st}=require('../src/core/30-stat.js');const r=st.rad,g=st.g,P=Math.PI;
// c22 beam L=6 P=12 at 2, w 4 3-6 : at x=4
let B=st.beam({L:6,loads:[{t:'P',x:2,P:12},{t:'w',a:3,b:6,w1:4,w2:4}]});console.log('c22 at4',B.at(4),'Mmax',B.Mmax, B.re);
console.log('c23 uniform overhang');let C=st.beam({L:10,a:0,b:8,loads:[{t:'w',a:0,b:10,w1:3,w2:3}]});console.log(C.re,C.Mmax,C.Mmin);
// opt overhang position a = b symmetric
for(const a of [0.207]){let D=st.beam({L:10,a:a*10,b:10-a*10,loads:[{t:'w',a:0,b:10,w1:3,w2:3}]});console.log('opt',D.Mmax.M,D.Mmin.M)}
// c24
let cb=st.cablePoint(12,0,[{x:3,P:4},{x:7,P:6},{x:10,P:2}],7,2);console.log('c24',cb.H,cb.seg.map(s=>s.T),cb.VA,cb.VB,[3,7,10].map(x=>cb.y(x)));
console.log('par',st.parabola(2,30,3));console.log('cat',(()=>{const c=st.catenarySag(2,30,3);return[c.a,c.H,c.Tmax,c.len]})());
for(const f of [1,3,10]){const c=st.catenarySag(2,30,f),p=st.parabola(2*c.len/30,30,f);console.log('f',f,c.H,st.parabola(2,30,f).H,p.H)}
// c25
console.log('c25 incline 20deg mu .3', st.incline(1000,r(20),0.3,0.25,0), 'Pmin up', 1000*(Math.sin(r(20))+0.3*Math.cos(r(20))), 'Pmin hold',1000*(Math.sin(r(20))-0.3*Math.cos(r(20))));
console.log(st.slipTip(500,0.6,1.2,0.4), 'ladder', st.deg(st.ladderMin(5,200,700,4,0.4)), st.deg(st.ladderMin(5,200,0,0,0.4)));
// c26
console.log(st.wedge(1000,r(8),0.25)); console.log(st.screw(5000,0.012,0.005,0.15)); console.log(st.belt(100,0.3,P), st.belt(100,0.3,4*P), st.belt(100,0.3,P,r(18)), st.disk(4000,0.3,0.15,0.08), st.journal(2000,0.025,0.2));
// c27 virtual work: three-hinged / scissor jack: platform height h=2L sin th, load W, force by screw horizontal F= W/tan th
console.log('jack 30', 1000/Math.tan(r(30)));
// c28
console.log('crit k', 2*g*1, 'roll h<2R');
const V=t=>0.5*12*t*t+2*g*1*Math.cos(t);console.log(st.equilibria(V,-3,3));
