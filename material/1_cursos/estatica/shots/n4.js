const {st}=require('../src/core/30-stat.js');
const B=st.bridge('pratt',6,18,3);const J=st.trussJoints(B.nodes,B.members,B.supports,B.bottom.slice(1,-1).map(n=>({n,F:[0,-10]})));
B.members.forEach(([i,j],k)=>{console.log(k,JSON.stringify(B.nodes[i]),JSON.stringify(B.nodes[j]),J.N[k].toFixed(3))});
for(const t of ['howe','warren']){const T=st.bridge(t,6,18,3);const q=st.trussJoints(T.nodes,T.members,T.supports,T.bottom.slice(1,-1).map(n=>({n,F:[0,-10]})));console.log(t,Math.max(...q.N).toFixed(2),Math.min(...q.N).toFixed(2))}
console.log('pratt',Math.max(...J.N).toFixed(2),Math.min(...J.N).toFixed(2));
// tripod
const t=st.trussJoints([[0,0,3],[2,0,0],[-1,1.7320508,0],[-1,-1.7320508,0]],[[0,1],[0,2],[0,3]],[1,2,3].flatMap(n=>[[1,0,0],[0,1,0],[0,0,1]].map(dir=>({n,dir}))),[{n:0,F:[0,0,-12]}]);console.log(t.N, t.count);
// hyper X brace
for(const EA of [1]){const nodes=[[0,0],[4,0],[0,3],[4,3]],m=[[0,2],[1,3],[2,3],[0,3],[1,2]],sup=[{n:0,dir:[1,0]},{n:0,dir:[0,1]},{n:1,dir:[0,1]}];const k=st.trussStiffness(nodes,m,sup,[{n:2,F:[10,0]}]);console.log(k.N.map(x=>x.toFixed(3)))}
