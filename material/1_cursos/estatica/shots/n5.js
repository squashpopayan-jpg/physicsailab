const {st}=require('../src/core/30-stat.js');const r=st.rad,g=st.g,P=Math.PI;
// c17 plate 200x100 with hole r25 at (60,50)
let H=st.composite([st.rect(0,0,200,100),Object.assign(st.circle(60,50,25),{sign:-1})]);console.log('c17 hole',H.cx.toFixed(3),H.cy);
let L=st.composite([st.rect(0,0,100,20),st.rect(0,20,20,130)]);console.log('c17 L',L.cx.toFixed(2),L.cy.toFixed(2),L.A);
console.log('semi ybar r=1',4/(3*P));
// c18
console.log('c18 dist', st.distResultant([{a:0,b:4,w1:2,w2:2},{a:4,b:7,w1:2,w2:8}]));
console.log('pappus torus R=0.2 r=0.05 area,vol', 2*P*0.05*2*P*0.2, P*0.05**2*2*P*0.2);
// c19
console.log('gate', st.gate(1000,1,2,1.5,r(90)));
console.log('quarter', st.quarter(1000,1,2,1));
console.log('dam', st.dam({H:10,c:2,B:8,h:9,k:0.5}));
console.log('dam k0', st.dam({H:10,c:2,B:8,h:9,k:0}));
console.log('GM', st.metacentric(6,2,2));
// c20 T section 100x120 flange20 web 20x100
let T=st.composite([st.rect(40,0,20,100),st.rect(0,100,100,20)]);console.log('c20 T',T);
let I=st.composite([st.rect(0,0,100,10),st.rect(45,10,10,180),st.rect(0,190,100,10)]);console.log('I-section',I, 'same area rect', Math.sqrt(I.A), I.A**2/12);
// c21 L section
let Lp=st.polygon([[0,0],[100,0],[100,20],[20,20],[20,150],[0,150]]);console.log('c21 L',Lp, st.principal(Lp.Ix,Lp.Iy,Lp.Ixy), st.deg(st.principal(Lp.Ix,Lp.Iy,Lp.Ixy).th));
