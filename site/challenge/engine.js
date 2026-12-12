// All lengths in this exercise are hop counts, not micrometres.
export const NX=12,NY=10;
export const eq=(a,b)=>a?.[0]===b?.[0]&&a?.[1]===b?.[1];
export const key=(a,b)=>[a.join(','),b.join(',')].sort().join('|');
export const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
export const pair=a=>'('+a.join(', ')+')';
export const contains=([x,y])=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<NX&&y>=0&&y<NY;
export function line(a,b){
 if(a[0]!==b[0]&&a[1]!==b[1])throw Error('diagonal');
 return Array.from({length:dist(a,b)+1},(_,i)=>a.map((v,j)=>v+Math.sign(b[j]-v)*i));
}
export function elbow(a,b,order){
 const corner=order==='HV'?[b[0],a[1]]:[a[0],b[1]];
 return line(a,corner).slice(0,-1).concat(line(corner,b));
}
export function corners(path){
 return path.filter((p,i)=>!i||i===path.length-1||
   path[i-1][0]!==path[i+1][0]&&path[i-1][1]!==path[i+1][1]);
}
export const edges=path=>path.slice(1).map((v,i)=>key(path[i],v));
export const points=k=>k.split('|').map(s=>s.split(',').map(Number));
export function measure(m,routes){
 const ledger=new Map();
 const book=(edge,name)=>{if(!ledger.has(edge))ledger.set(edge,[]);ledger.get(edge).push(name)};
 m.reserved.forEach(k=>book(k,'fixed'));
 let length=0,bends=0,count=0;
 for(const net of m.nets){
   const p=routes[net.id];if(!p)continue;
   count++;length+=p.length-1;bends+=corners(p).length-2;
   for(const k of edges(p))book(k,net.id);
 }
 const conflicts=[...ledger].filter(([,nets])=>nets.length>1);
 const overflow=conflicts.reduce((acc,[,v])=>acc+v.length-1,0);
 const done=count===m.nets.length&&!overflow&&length<=m.budget&&bends<=m.turnLimit;
 return {ledger,length,bends,count,conflicts,overflow,done};
}
// Lexicographic costs implemented with integer weights for this fixed grid.
// Each search keeps direction in its state to prefer fewer bends at equal length.
export function search(net,ledger,from=net.a,avoid=[]){
 const queue=[{cost:0,path:[from],dir:-1}],best=new Map();
 while(queue.length){
   queue.sort((a,b)=>a.cost-b.cost);
   const {path,cost,dir}=queue.shift(),p=path.at(-1);
   if(eq(p,net.b))return path;
   const state=p.join(',')+';'+dir;
   if((best.get(state)??Infinity)<=cost)continue;
   best.set(state,cost);
   for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
     const q=[p[0]+dx,p[1]+dy],d=+!!dy;
     if(!contains(q)||avoid.some(a=>eq(q,a))||path.some(a=>eq(q,a)))continue;
     const score=cost+200+Number(dir>=0&&dir!==d)+(ledger.has(key(p,q))?100000:0);
     queue.push({cost:score,path:[...path,q],dir:d});
   }
 }
 return null;
}
export function reference(m){
 let best;
 function visit(rest,routes){
   const report=measure(m,routes);
   if(!rest.length){
     const cost=report.overflow*1e6+report.length*1000+report.bends;
     if(!best||cost<best.cost)best={cost,routes,report};
   }
   for(const n of rest){
     const path=search(n,report.ledger);
     if(path)visit(rest.filter(a=>a!==n),{...routes,[n.id]:path});
   }
 }
 visit(m.nets,{});
 if(!best?.report.done)throw Error('No valid reference for this mission.');
 return best;
}
export const pathText=path=>'route_path {'+corners(path).map(p=>'{'+p.join(' ')+'}').join(' ')+'}';
export const scriptText=(net,p)=>'select_net '+net.id+'\n'+(p?pathText(p):'route_path {{'+net.a.join(' ')+'} ')+(p?'\ncheck_overflow':'');
// Parse a small literal subset. No evaluation, substitution or arbitrary commands.
export function execute(script,m,previous,chosen,lang){
 const zh=lang==='zh';
 let routes={...previous},net=chosen,ln=0;
 const fail=(en,cn)=>{throw Error((zh?'第 '+ln+' 行 · ':'Line '+ln+' · ')+(zh?cn:en))};
 let commands=0;
 for(const raw of script.split(/\r?\n/)){
   ln++;const s=raw.trim();if(!s||s.startsWith('#'))continue;
   commands++;
   const [cmd,...args]=s.split(/\s+/);
   if(cmd==='select_net'){
     net=m.nets.find(n=>n.id===args[0]);
     if(!net||args.length!==1)fail('Select a net from this mission.','请从本关的网络列表中选择。');
   }else if(cmd==='route_pattern'&&args.length===1&&['HV','VH'].includes(args[0])){
     routes[net.id]=elbow(net.a,net.b,args[0]);
   }else if(cmd==='route_path'){
     const expr=s.slice(cmd.length).trim();
     if(!/^\{\s*(?:\{\s*\d+\s+\d+\s*\}\s*){2,}\}$/.test(expr))fail('Expected a list of {x y} pairs inside braces.','外层花括号里要有至少两组 {x y}。');
     const via=[...expr.matchAll(/\{\s*(\d+)\s+(\d+)\s*\}/g)].map(v=>[+v[1],+v[2]]);
     if(!via.every(contains))fail('Use x = 0…11 and y = 0…9.','列号 0 到 11，行号 0 到 9。');
     if(!eq(via[0],net.a)||!eq(via.at(-1),net.b))fail('Start at '+pair(net.a)+' and finish at '+pair(net.b)+'.','从 '+pair(net.a)+' 起笔，在 '+pair(net.b)+' 收笔。');
     const path=[via[0]];
     for(const p of via.slice(1)){
       const a=path.at(-1);
       if(a[0]!==p[0]&&a[1]!==p[1])fail('Insert an elbow after '+pair(a)+'.','在 '+pair(a)+' 后补一个直角，不能斜走。');
       path.push(...line(a,p).slice(1));
     }
     if(new Set(path.map(String)).size!==path.length)fail('Remove the loop in this path.','走线经过了重复的格点，请消除回环。');
     routes[net.id]=path;
   }else if(cmd==='rip_up'&&!args.length)delete routes[net.id];
   else if(cmd!=='check_overflow'||args.length)fail('Unknown command or arguments. Use Tab for a suggestion.','命令或参数无效。按 Tab 查看建议。');
 }
 if(!commands)fail('Enter a command first.','请先输入一条命令。');
 return {routes,net,report:measure(m,routes)};
}
