import {chip} from './chip.js';
import {dist,key,NX,NY,reference} from './engine.js';
const cell=([x,y])=>[Math.min(NX-1,Math.floor(x*NX/chip.width)),Math.min(NY-1,Math.floor(y*NY/chip.height))];
const colours=['#ffbf52','#77e0d3','#cbacfa','#c6e878'];
const design=(names,reserved=[],bendLimit=Infinity)=>{
 const nets=names.map((name,i)=>{
   const raw=chip.nets.find(n=>n.name===name);
   return {id:'N'+(i+1),name,a:cell(raw.a),b:cell(raw.b),raw,colour:colours[i]};
 });
 const shortest=nets.reduce((sum,n)=>sum+dist(n.a,n.b),0);
 return {nets,reserved,shortest,budget:shortest,turnLimit:bendLimit};
};
export const missions=[
 {...design(['_041_'],[],1),title:['First connection','第一次连线'],
  brief:['Join A to B with one bend in six steps. Tap a corner, then B, or drag from A.','用一次转弯、六步连到 B。点一个拐角再点 B，或从 A 开始拖线。']},
 {...design(['_041_'],[key([4,2],[5,2])],1),title:['One slot left?','还有空位吗？'],
  brief:['Keep the six-step L. The striped edge already carries another net. Avoid overflow.','仍走六格的 L 形线。斜纹边已有预约，别让它超额。']},
 {...design(['req_msg[28]','resp_msg[15]']),title:['Leave a corridor','留一条通道'],
  brief:['Connect both nets in eleven steps total. If the second net gets stuck, redraw the first.','两条网络共走十一格。第二条走不通时，回头改画第一条。']},
 {...design(['req_msg[25]','req_msg[28]','req_msg[8]','resp_msg[15]'],[key([9,2],[10,2])]),title:['Route the block','四网合布'],
  brief:['Route four nets with no overflow. You have two steps of slack. Compare your result with the router.','四条网络都要连通且零溢出。允许多走两格，最后和参考算法比一比。']}
];
missions[3].budget+=2;
const solutions=new Map();
export function solution(m){
 if(!solutions.has(m))solutions.set(m,reference(m));
 return solutions.get(m);
}
