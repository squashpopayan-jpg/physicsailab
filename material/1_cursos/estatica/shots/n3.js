const {st}=require('../src/core/30-stat.js');
const u=[...[[1,0,0],[0,1,0],[0,0,1]].map(f=>({r:[0,0,0],f})),{r:[0,2,0],f:[1,0,0]},{r:[0,2,0],f:[0,0,1]},{r:[1,2,0],f:st.unit(st.sub([0,0,1],[1,2,0]))}];
console.log(st.equilibrium(3,u,[{r:[0.5,1,0],F:[0,0,-200]}]));
