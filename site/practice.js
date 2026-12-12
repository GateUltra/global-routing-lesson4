import { icon } from './figures.js';

// Preserve a partially drawn route across a page language change.
const sessions = new WeakMap();
const initial = () => ({at:0, jobs:Array.from({length:4}, () => ({
  solved:false, missed:false, pick:null, marks:[], path:[[1,1]], issue:'', hint:false
}))});
const coords = p => '('+p.join(', ')+')';
const eq = (a,b) => a[0]===b[0] && a[1]===b[1];
const edgeKey = (a,b) => [a.join(','),b.join(',')].sort().join('|');
const edges = pts => pts.slice(1).map((b,i)=>({a:pts[i],b,key:edgeKey(pts[i],b)}));
const dots = Array.from({length:24},(_,i)=>[i%6,Math.floor(i/6)]);
const lattice = dots.flatMap(([x,y])=>[[x+1,y],[x,y+1]].filter(([a,b])=>a<6&&b<4).map(b=>edges([[x,y],b])[0]));
const run = (a,b) => {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  return Array.from({length:Math.abs(dx)+Math.abs(dy)},(_,i)=>[a[0]+Math.sign(dx)*(i+1),a[1]+Math.sign(dy)*(i+1)]);
};
const a=[1,1],b=[3,2],far=[4,3];
const goldPath=[a,[2,1],[3,1],[4,1],[4,2],far];
const badges=[[1,2],[1,1],[2,2],[0,1],[1,2]];
const fullEdges=edges(goldPath).filter((_,i)=>badges[i][0]===badges[i][1]);
const reserved=[...fullEdges,...edges([[1,2],[1,3]])];
const conflict=(e,list)=>list.some(o=>o.key===e.key);
const topics=[1,6,5,9];
const xy=([x,y])=>[80+96*x,332-96*y];
const along=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
const circle=([x,y],r,fill,stroke='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const line=(pts,stroke,width,attrs='')=>`<polyline points="${pts.join(' ')}" stroke="${stroke}" stroke-width="${width}" fill="none" ${attrs}/>`;
const text=([x,y],s,size=18,fill='#fbf2d9')=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="650" fill="${fill}">${s}</text>`;
const rect=(x,y,w,h,fill,r=6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const gold='#ffca63',ice='#9fdaff',ink='#12372e',rust='#fd765c',pale='#fff8dc';
const unit=(p,i)=>p.map(n=>n+i);
const reference=(L,pattern,base='none')=>{
  const metric=L.metrics({...L.initial(2,1),pattern,base});
  const relative=metric.current.map(e=>unit(e.b,1));
  return {...metric,path:[a,...relative]};
};
function background(){
  let board=`<defs>
    <linearGradient id="pr-film" x2=".94" y2=".97"><stop stop-color="#286351"/><stop offset="1" stop-color="#0e3b34"/></linearGradient>
    <linearGradient id="pr-brass"><stop stop-color="#bc853d"/><stop offset=".57" stop-color="#ffe19d"/><stop offset="1" stop-color="#cc9644"/></linearGradient>
    <pattern id="pr-traces" width="96" height="96" x="80" y="44" patternUnits="userSpaceOnUse">
      <path d="M16 20H36L60 44V64M16 28H32L52 48V76M34 16H68L80 28V56M16 48H28L44 64V80M72 42V72L65 79" fill="none" stroke="#75ae87" stroke-width="1.3" opacity=".26"/>
      <g fill="#d8e6a5" opacity=".26">${[[16,20],[16,28],[34,16],[80,56],[60,64],[52,76],[16,48],[65,79]].map(pt=>circle(pt,2,'#d8e6a5')).join('')}</g>
    </pattern>
  </defs>`;
  board+=rect(41,12,558,364,'#b1b4a7',18)+rect(41,8,558,364,'#103d35',18)+rect(41,3,558,362,'url(#pr-film)',18);
  board+=rect(62,22,516,320,'url(#pr-traces)',4);
  board+='<rect x="49" y="11" width="542" height="346" rx="12" fill="none" stroke="#78a98a" stroke-width="1.5"/>';
  for(let i=0;i<28;i++)for(const y of [8,356])board+=rect(79+17.5*i,y,8,4,'url(#pr-brass)',.7);
  for(let i=0;i<17;i++)for(const x of [46,589])board+=rect(x,38+18*i,5,7,'url(#pr-brass)',.6);
  for(const x of [60,580])for(const y of [22,347])board+=circle([x,y],5,'#0b362b','#c7a859',1.6)+circle([x,y],2,'#758766');
  for(const e of lattice){
    const pts=[xy(e.a),xy(e.b)];
    board+=line(pts,'#397463',14)+line(pts,'#123b35',9)+line(pts,'#6d9781',1.1);
  }
  for(let x=0;x<6;x++)board+=text([xy([x,0])[0],399],x,20,ink);
  for(let y=0;y<4;y++)board+=text([20,xy([0,y])[1]+6],y,20,ink);
  board+=text([596,399],'x',20,'#31735d')+text([20,16],'y',20,'#31735d');
  return board;
}
const substrate=background();
function diagram({q,s,route,older,goal,t}){
  let art=substrate,controls='';
  const anyPick=q===0||q===3;
  const valid=q===1?lattice:q===2?edges(goldPath):[];
  const added=edges(route), bad=added.filter(e=>conflict(e,older));
  const projected=new Set(route.map(pt=>pt.join(',')));
  function hit(k,label,center,shape,pressed,preview=''){
    if(s.solved)return '';
    const role=pressed===undefined?'':` aria-pressed="${pressed}"`;
    return `<g class="pr-point" data-pr-hit="${k}" role="button" tabindex="0" aria-label="${label}"${role}>
      <circle class="pr-ring" cx="${center[0]}" cy="${center[1]}" r="20" fill="none"/>${shape}</g>
      <g class="pr-ghost" pointer-events="none">${preview}</g>`;
  }
  if(q===0&&s.pick&&!s.solved){
    const [x,y]=xy(s.pick);
    art+=line([[x,366],[x,y],[42,y]],'#f3dbab',2.5,'stroke-dasharray="6 6"');
  }
  for(const e of older){
    const pts=[e.a,e.b].map(xy);
    const stacked=conflict(e,added);
    const [dx,dy]=stacked?(pts[0][1]===pts[1][1]?[0,-10]:[10,0]):[0,0];
    const wire=pts.map(([x,y])=>[x+dx,y+dy]);
    art+=line(wire,ink,13)+line(wire,ice,8)+line(wire,'#407e9a',2.5,'stroke-dasharray="3 6"');
    for(const pt of wire)art+=circle(pt,5,'#bedff5',ink,2);
  }
  if(added.length){
    art+=line(route.map(xy),'#10372f',15)+line(route.map(xy),gold,9,'class="pr-run"')+line(route.map(xy),'#fff7ce',2);
  }
  if(q===3||q===1&&s.solved)for(const e of bad){
    art+=line([xy(e.a),xy(e.b)],rust,10)+line([xy(e.a),xy(e.b)],pale,2,'stroke-dasharray="4 6"');
  }
  for(const [i,e] of valid.entries()){
    const x=xy(e.a),y=xy(e.b),mid=along(x,y,.5);
    const picked=s.marks.includes(i);
    if(q===2){
      const [d,c]=badges[i], [mx,my]=mid;
      const bg=picked?(s.solved?'#b54226':'#ffcc6e'):pale;
      art+=rect(mx-27,my-19,54,38,ink,10)+rect(mx-25,my-17,50,34,bg,8);
      art+=text([mx,my+6],s.solved?(d+1)+'/'+c:d+'/'+c,19,picked&&s.solved?pale:ink);
      if(picked)art+=circle([mx+20,my-14],7,s.solved?'#ffbd9d':'#fff9f0',ink,2);
    }
    if(q===1&&picked){
      art+=circle(mid,17,s.solved?'#ab3a26':'#743420',pale,2)+text([mid[0],mid[1]+7],s.solved?'!':'×',22);
    }
    const name=coords(e.a)+' – '+coords(e.b)+(q===2?' · '+badges[i].join('/'):'');
    const hover=q===1?line([along(x,y,.12),along(x,y,.88)],pale,4,'stroke-dasharray="5 5"'):'';
    controls+=hit('e'+i,name,mid,circle(mid,q===1?33:35,'transparent'),picked,hover);
  }
  for(const [i,p] of dots.entries()){
    const pt=xy(p),pin=eq(p,a)?'A':eq(p,goal)?'B':'',active=projected.has(p.join(','));
    if(pin){
      art+=circle(pt,22,ink,'url(#pr-brass)',3)+circle(pt,18,pin==='A'?'#ffe298':s.solved?'#aeedc2':pale);
      art+=text([pt[0],pt[1]+7],pin,21,ink);
    }else{
      const selected=s.pick&&eq(p,s.pick);
      art+=circle(pt,selected?13:active?8:6.5,selected&&!s.solved?rust:active?gold:ink,active||selected?pale:'#98bda0',2);
      if(anyPick&&!s.solved&&!active)art+=circle(pt,13,'none','#548a72',1.5);
    }
    if(anyPick){
      const [x,y]=pt,tip=route.at(-1),nx=x+(x>=500?-43:43),ny=y+(y<100?29:-29);
      let ghost=q===0?line([[x,367],pt,[42,y]],gold,2,'stroke-dasharray="5 6"'):'';
      if(q===3&&(tip[0]===p[0]||tip[1]===p[1]))ghost+=line([xy(tip),pt],pale,4,'stroke-dasharray="7 6"');
      ghost+=rect(nx-34,ny-14,68,28,pale,6)+text([nx,ny+6],coords(p),18,ink);
      controls+=hit('p'+i,pin+' '+coords(p),pt,circle(pt,35,'transparent'),undefined,ghost);
    }
  }
  if(q===3&&!s.solved)art+=circle(xy(route.at(-1)),25,'none',gold,2);
  return `<svg class="pr-plot" role="group" aria-label="${t('Routing grid. Pick a marked point or edge.','布线网格。选择图中格点或边。')}" viewBox="0 0 640 412" stroke-linejoin="round" stroke-linecap="round"><g pointer-events="none">${art}</g>${controls}</svg>`;
}

export function setupPractice(host,{lang,exit,challenge,goTo}){
  const t=(en,zh)=>lang==='zh'?zh:en;
  const L=window.LESSON;
  const view=sessions.get(host) || initial();
  sessions.set(host,view);
  const hv=reference(L,'HV'),both=reference(L,'HV','both');
  const taken=lattice.filter(e=>both.usage[edgeKey(unit(e.a,-1),unit(e.b,-1))]>(hv.usage[edgeKey(unit(e.a,-1),unit(e.b,-1))]||0));
  const cases=[
    [t('Find a bend','确定拐点'),t('Where does the wire turn?','这条线在哪里转弯？'),
     t('Start at A. Travel horizontally first, then turn once to reach B. Tap the bend on the grid.','从 A 出发，先横走，再转一次弯到达 B。请在网格上点出拐点。'),
     t('The first leg stays on the row of A. The second leg stays in the column of B.','第一段留在 A 所在的行，第二段沿 B 所在的列。'),
     t('Read each point as (x, y). Columns increase to the right and rows increase upwards.','坐标按 (x, y) 读。列号向右增大，行号向上增大。')],
    [t('Inspect an edge','检查边'),t('Which edge is overbooked?','哪条边超额了？'),
     t('Each edge has one slot. Blue marks earlier reservations. Tap the edge that cannot also fit the gold route.','每条边只有一个名额，蓝线表示已有预约。点出无法再容纳金色走线的那条边。'),
     t('Follow the gold wire from A. Look for a blue line running alongside one full grid step.','从 A 沿金线走，寻找与金线并行整整一格的蓝线。'),
     t('Two wires can meet at a point without using the same edge. Count the spaces between points.','两条线可经过同一个格点。判断是否争用，要看它们有没有占用同一段边。')],
    [t('Predict overflow','预测溢出'),t('Which edges will overflow?','哪些边将会超额？'),
     t('The five badges show demand / capacity before adding gold. Tap every badge that will overflow after one more net, then check.','五个标签表示加入金线前的需求量 / 容量。点选加一条网络后会超额的所有标签，再核验。'),
     t('On a 1/2 edge the new wire brings demand to 2/2. On a 1/1 edge it brings demand to 2/1.','原先是 1/2 的边会变成 2/2，原先是 1/1 的边会变成 2/1。'),
     t('An edge can be full and still have zero overflow. Add one to each numerator and compare it with the denominator.','一条边恰好用满时，溢出仍为零。把每个分子加一，再和分母比较。')],
    [t('Draw a route','亲手布线'),t('Can you still take five steps?','还能只走五格吗？'),
     t('Blue edges are full. From A, tap the end of each straight run or drag along the grid. Reach B in five steps with zero overflow.','蓝边都已用满。从 A 开始，点选每段直线的终点或沿网格拖动。用五格走到 B，且溢出为零。'),
     t('Try a row between A and B. The first vertical move can be just one step.','试试 A、B 之间的中间行。第一段竖线可以只走一格。'),
     t('The two ordinary L routes each hit a full edge. You can turn more than once and still use just three horizontal steps and two vertical steps.','两种单拐路线都会碰到满载边。多拐一次，也可能只走三格水平边、两格竖直边。')]
  ];
  const q=()=>view.at, job=()=>view.jobs[q()];
  function respond(){
    const s=job();
    if(s.solved){
      return [
        t('At (3, 1) you are level with A and directly below B. Two steps right and one up make three edges.','在 (3, 1) 与 A 同行，且位于 B 正下方。向右两格、向上一格，共三条边。'),
        t('The edge (2, 1) to (3, 1) now carries two nets in one slot. Its overflow is 2 − 1 = 1.','从 (2, 1) 到 (3, 1) 的边上有两条网络争用一个名额。溢出为 2 − 1 = 1。'),
        t('The badges now include gold. Only 2/1 and 3/2 overflow, by one each. The total overflow is two.','图中已计入金线。只有 2/1 与 3/2 各超出一个名额，因此总溢出为二。'),
        t('You used all five steps without sharing a full edge. Extra bends can preserve the shortest length.','五格走完，避开了全部满载边。增加拐弯次数，仍能保持最短线长。')
      ][q()];
    }
    if(s.hint)return cases[q()][3];
    const wrong={
      same:t('That is a pin. Choose the point where a horizontal run can change to a vertical one.','这是引脚。再找一个能从横走转为竖走的点。'),
      other:t('That bend works for a vertical first route. Which point keeps the first run horizontal?','这个拐点适合先竖后横。若先横走，该选哪个点？'),
      row:t('Your first run would leave the starting row. Trace row 1 from A.','起步就离开了 A 所在的行。沿第 1 行再试试。'),
      col:t('You kept the row. To finish with a vertical line, the bend must also share the column of B.','行选对了。要用竖线到达 B，拐点还得和 B 在同一列。'),
      used:t('That edge carries just the earlier reservation. It is full, with no extra demand from gold.','这条边仅有原来的预约。它已经用满，但金线并没有经过这里。'),
      single:t('Only gold uses that edge. One net fits in one slot.','这条边只有金线经过。一个名额刚好够用。'),
      free:t('That edge is empty. Check the three steps of the gold route.','这条边空着。沿金线的三段走线逐一检查。'),
      extra:t('One of your selected edges still has a free slot before gold. A demand equal to capacity is allowed.','选中的边里，有一条在加入金线前还有空位。需求等于容量仍然合法。'),
      missing:t('Check the unmarked badges. Is another edge already full before the new wire arrives?','检查未选的标签。还有哪条边在加入金线前就已用满？'),
      diagonal:t('The grid only admits horizontal and vertical segments. Pick a point aligned with the tip of your wire.','只能水平或竖直布线。点选与当前线头同一行或同一列的点。'),
      back:t('The route would double back. Undo the last step or continue from the gold ring.','这一步会原路折返。撤销上一步，或从金圈处继续前进。'),
      long:t('That path exceeds the five-step budget. Every move must bring you one step closer to B.','这条路会超出五格预算。每走一格，都要离 B 更近一格。'),
      overlap:t('Red marks a full edge you tried to use. Undo to the last bend and try a different row.','标红的边已经满载。撤回上一个拐点，再试另一行。')
    };
    return wrong[s.issue]||cases[q()][4];
  }
  const count=()=>view.jobs.filter(j=>j.solved).length;
  const first=()=>view.jobs.filter(j=>j.solved&&!j.missed).length;
  const classes=['pr-locate','pr-edge','pr-demand','pr-draw'];
  function render(){
    const n=q(),s=job();
    const [,title,task]=cases[n];
    const prompt=n===2&&s.solved?t('The badges now show demand after adding the gold wire. Each red badge marks an overbooked edge.','图中已计入金线的需求，红色标签标出超额的边。'):task;
    const finished=count()===4;
    const p=n<2?'euler':'brunel',pose=s.solved?'confirm':s.hint?'explain':s.issue?'warn':n===3?'observe':'ask';
    const person=window.COURSE_CAST?.people?.[p]?.name?.[lang]|| (p==='euler'?'Euler':'Brunel');
    const target=n<2?b:far;
    const route=n===3?s.path:n===2?goldPath:n===1||s.solved?hv.path:[a];
    const older=n===1?taken:n===3?reserved:[];
    const metric=edges(route).filter(e=>conflict(e,older)).length;
    const stat=[s.pick?coords(s.pick):t('Tap a point','点选格点'),s.marks.length?coords(lattice[s.marks[0]].a)+' → '+coords(lattice[s.marks[0]].b):t('Tap an edge','点选一条边'),
      s.solved?t('After routing','布线后'):t(s.marks.length+' selected', '已选 '+s.marks.length+' 条边'),
      t((route.length-1)+'/5 steps  ·  '+metric+' overflow','步数 '+(route.length-1)+'/5  ·  溢出 '+metric)
    ][n];
    const step=t('Step ','第 ')+(n+1)+t(' of 4',' 题，共 4 题');
    const guide=respond();
    const prevFocus=host.contains(document.activeElement)?document.activeElement:null;
    const action=(id,body,cls='',off=false)=>`<button data-pr-action="${id}" class="${cls}" ${off?'disabled':''}>${body}</button>`;
    const directions=s.solved?t('Solved','通过'):s.hint?t('Hint','提示'):s.issue?t('Try again','再试试'):t('Field note','小提示');
    host.innerHTML=`<div class="pr-shell">
      <div class="pr-progress">
        <div class="pr-tabs" role="group" aria-label="${t('Questions','选择题目')}">${cases.map(([caption],k)=>`<button data-pr-step="${k}" aria-label="${k+1} · ${caption}" ${n===k?'aria-current="step"':''} class="${view.jobs[k].solved?'pr-done':''}"><b>${view.jobs[k].solved?icon('check'):'0'+(k+1)}</b><span>${caption}</span></button>`).join('')}</div>
        <div class="pr-total" role="status">${t('Solved','已通过')} <b>${count()}/4</b></div>
      </div>
      <div class="pr-exercise ${classes[n]} ${s.solved?'pr-verified':''}">
        <div class="pr-prompt">
          <div class="pr-index">${step}</div>
          <h2>${title}</h2><p>${prompt}</p>
        </div>
        <div class="pr-map">
          <div class="pr-meta"><span>A ${coords(a)} &nbsp;→&nbsp; B ${coords(target)}</span>
          <span>${n===2?t(s.solved?'After gold':'Before gold',s.solved?'计入金线后':'计入金线前'):t('x, y  ·  column, row','x, y  ·  列，行')}</span></div>
          ${diagram({q:n,s,route,older,goal:target,t})}
          <div class="pr-keys">
            <div class="pr-legend">${n===2? t('Demand / Capacity','需求 / 容量'):`<span>${t('Your net','你的走线')}</span>${n?`<span>${t('Reserved','已有预约')}</span>`:''}`}</div>
            <span class="pr-stat">${stat}</span>
          </div>
        </div>
        <div class="pr-details">
          <div class="pr-response ${s.solved?'pr-ok':s.issue&&!s.hint?'pr-retry':''}">
            <div class="pr-mentor"><img src="gr/art/portraits/${p}-${pose}.webp" alt=""><div><strong>${person}</strong><span>${directions}</span></div></div>
            <p aria-live="polite">${guide}</p>
          </div>
          <div class="pr-actions">
          ${finished?`<b>${t('First try','首次答对')} · ${first()} / 4</b>`:''}
          ${s.solved?action(finished?'challenge':'next',(finished?t('Try the chip challenge','挑战芯片布线'):t('Next question','下一题'))+icon('arrow'),'pr-primary'):
            n===2?action('check',t('Check edges','核验选中边')+icon('check'),'pr-primary',!s.marks.length):''}
          <div class="pr-flex">
            ${!s.solved?action('hint',icon('bulb')+(s.hint?t('Hide hint','收起提示'):t('Hint','提示'))):''}
            ${n===3&&!s.solved?action('undo',icon('undo')+t('Undo','撤销'),' ',s.path.length<2):''}
            ${!finished?action('reset',icon('reset')+t('Retry','重做'),' ',!s.pick&&!s.issue&&!s.marks.length&&s.path.length===1):
              action('all',icon('reset')+t('Try all again','全部重做'))}
          </div>
          </div>
        </div>
      </div>
      <div class="pr-bottom">${action('exit',icon('back')+t('Back to lesson','返回课堂'))}
        ${action('review',icon('play')+t('Review this concept','回看本题知识点'))}
      </div>
    </div>`;
    if(prevFocus){
      const attr=[...prevFocus.attributes].find(el=>el.name.startsWith('data-pr-'));
      const next=attr?host.querySelector('['+attr.name+'="'+attr.value+'"]'):null;
      (next||host.querySelector('.pr-primary:enabled'))?.focus({preventScroll:true});
    }
  }

  function mark(reason=''){
    const s=job();
    s.issue=reason;
    if(reason)s.missed=true;
    else s.solved=true;
  }
  function answer(key){
    const n=q(),s=job(),idx=Number(key.slice(1));
    if(s.solved)return;
    s.hint=false;
    if(n===0){
      const pt=dots[idx];
      s.pick=pt;
      mark(eq(pt,[b[0],a[1]])?'':eq(pt,a)||eq(pt,b)?'same':eq(pt,[a[0],b[1]])?'other':pt[1]!==a[1]?'row':'col');
    }
    if(n===1){
      const edge=lattice[idx];
      s.marks=[idx];
      const loaded=conflict(edge,taken),selected=conflict(edge,edges(hv.path));
      mark(loaded&&selected?'':loaded?'used':selected?'single':'free');
    }
    if(n===2){
      if(s.marks.includes(idx))s.marks=s.marks.filter(i=>i!==idx);
      else s.marks.push(idx);
      s.issue='';
    }
    if(n===3){
      const pt=dots[idx],last=s.path.at(-1);
      if(eq(last,pt))return;
      if(last[0]!==pt[0]&&last[1]!==pt[1])s.issue='diagonal';
      else {
        const leg=run(last,pt);
        if(leg.some(p=>s.path.some(prev=>eq(prev,p))))s.issue='back';
        else if(s.path.length+leg.length>6)mark('long');
        else {
          s.path.push(...leg);
          if(edges(s.path).some(e=>conflict(e,reserved)))mark('overlap');
          else if(eq(pt,far))mark();
          else if(s.path.length===6)mark('long');
          else s.issue='';
        }
      }
    }
    render();
  }
  function select(key){
    const s=job();
    if(key==='exit')return exit();
    if(key==='review')return goTo(topics[q()]);
    if(key==='challenge')return challenge();
    if(key==='check'){
      s.hint=false;
      mark(s.marks.some(i=>badges[i][0]<badges[i][1])?'extra':s.marks.length===fullEdges.length?'':'missing');
    }
    if(key==='hint')s.hint=!s.hint;
    if(key==='undo'&&s.path.length>1){
      s.path.pop();
      s.hint=false;
      s.issue=edges(s.path).some(e=>conflict(e,reserved))?'overlap':'';
    }
    if(key==='next'){
      view.at=[1,2,3].map(k=>(q()+k)%4).find(i=>!view.jobs[i].solved)??q();
    }
    if(key==='all')Object.assign(view,initial());
    if(key==='reset')view.jobs[q()]={...initial().jobs[q()],missed:s.missed};
    render();
    if(key==='next'||key==='all')align();
  }
  function align(){if(host.getBoundingClientRect().top<0)host.scrollIntoView({block:'start'})}
  host.onclick=e=>{
    const el=e.target.closest('[data-pr-action],[data-pr-step],[data-pr-hit]');
    if(!el)return;
    const {prAction,prStep,prHit}=el.dataset;
    if(prAction)select(prAction);
    else if(prStep!==undefined){view.at=Number(prStep);render()}
    else answer(prHit);
  };
  host.onkeydown=e=>{
    const hit=e.target.closest('[data-pr-hit]');
    if(!hit)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();answer(hit.dataset.prHit)}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();e.stopPropagation();
      const points=[...host.querySelectorAll('[data-pr-hit]')];
      const offset=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
      const stride=hit.dataset.prHit[0]==='p'&&['ArrowUp','ArrowDown'].includes(e.key)?6:1;
      points[(points.indexOf(hit)+offset*stride+points.length)%points.length]?.focus({preventScroll:true});
    }
  };
  let drawing=null;
  host.onpointerdown=e=>{
    const hit=e.target.closest('[data-pr-hit]');
    if(!hit||q()!==3||e.button!==0||drawing!==null)return;
    host.setPointerCapture(e.pointerId);
    drawing={id:e.pointerId,key:hit.dataset.prHit};
    answer(drawing.key);
  };
  host.onpointermove=e=>{
    if(drawing?.id!==e.pointerId||job().solved||q()!==3)return;
    const svg=host.querySelector('.pr-plot'),pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const index=dots.findIndex(pt=>{const [x,y]=xy(pt);return Math.hypot(pos.x-x,pos.y-y)<30});
    if(index<0||drawing.key==='p'+index)return;
    drawing.key='p'+index;
    answer(drawing.key);
  };
  host.onpointerup=host.onpointercancel=host.onlostpointercapture=e=>{
    if(drawing?.id===e.pointerId)drawing=null;
  };
  render();
}
