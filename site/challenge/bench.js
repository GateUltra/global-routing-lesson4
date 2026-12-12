import {chip} from './chip.js';
import {corners,eq,edges,points,measure,elbow,scriptText,execute,key,pair,dist,pathText,search} from './engine.js';
import {missions,solution} from './missions.js';
import {createBoard} from './board.js';
import {hookEditor,scaffold} from './editor.js';
import {icon} from '../figures.js';
import {coach} from './coach.js';

const states=new WeakMap();
function fresh(index){
 const m=missions[index];
 return {m,index,net:m.nets[0],routes:{},history:[],draft:[],bump:[],mark:null,preview:null,code:null,hint:0,notice:'',pan:false,heat:false,grid:true,cells:true,mode:'draw'};
}
export function setupChallenge(host,options){
 const {lang,exit}=options, t=(en,zh)=>lang==='zh'?zh:en;
 const s=states.get(host)||fresh(0);
 states.set(host,s);
 s.notice='';s.preview=null;s.mark=null;
 let board,editor;
 const $=id=>host.querySelector('#bc-'+id);
 const name=(k)=>t(...missions[k].title);
 const btn=(id,text,glyph='')=>`<button type="button" id="bc-${id}">${glyph?icon(glyph):''}${text}</button>`;
 const audio=new Audio();
 let timer=0;
 function stop(){audio.pause();clearInterval(timer);s.preview=null}
 options.signal?.addEventListener('abort',stop,{once:true});
 host.innerHTML=`
 <div class="missions">${missions.map((m,i)=>`<button data-level="${i}"><span>0${i+1}</span>${name(i)}</button>`).join('')}</div>
 <div class="bench">
  <div class="instrument">
   <div class="bc-bar">
    <strong><span class="statuslamp"></span>GCD <span> / SKY130</span></strong>
    <div>${btn('cells',t('Cells','单元'))}${btn('grid',t('Grid','网格'))}${btn('heat',t('Demand','需求'))}</div>
   </div>
   <div class="die">
    <canvas id="bc-board" aria-label="${t('12 columns and 10 rows. Select a corner and B to route. The Tcl editor is a keyboard alternative.','十二列十行。选择拐点与 B 布线，也可在 Tcl 面板用键盘操作。')}" tabindex="0"></canvas>
   </div>
   <div class="bc-bar bc-tail">
    <span id="bc-coordinate"></span>
    <div>${btn('pan',t('Pan','平移'),'hand')}${btn('minus','−')}${btn('fit','100%')}${btn('plus','+')}</div>
   </div>
  </div>
  <div class="bc-side">
   <div class="bc-objective">
    <div id="bc-stats"></div>
    <p id="bc-brief"></p>
    <div id="bc-nets"></div>
   </div>
   <div class="bc-editor">
    <div class="bc-tabs">${btn('draw',t('Draw','手绘'),'pencil')}${btn('tcl',t('Tcl script','Tcl 脚本'))}</div>
    <div class="bc-draw" id="bc-pens">${btn('undo',t('Undo','撤销'),'undo')}${btn('rip',t('Rip up','拆线'))}${btn('reset',t('Restart','重置本关'),'reset')}</div>
    <div id="bc-script" hidden>
     <div class="tcl-label">${t('Teaching Tcl · one command per line','教学 Tcl · 每行一条命令')} <button id="bc-starter">${t('New path','新建路径')}</button></div>
     <textarea id="bc-code" rows="3" aria-label="Tcl" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
     <div id="bc-candidates" aria-label="${t('Completions','补全建议')}"></div>
     <div class="tcl-actions">${btn('fill',t('Complete · Tab','补全 · Tab'))}${btn('run',t('Run','运行'),'play')}</div>
     <output id="bc-console"></output>
    </div>
   </div>
   <div class="bc-mentor">
    <div class="bc-guide"><div><div class="bc-name"><b id="bc-who"></b><button id="bc-listen" title="${t('Hear a coaching tip','听导师提示')}">${icon('volume')}</button></div>
    <p id="bc-advice" aria-live="polite"></p></div><img id="bc-face" alt=""></div>
    <div class="bc-help">${btn('tip',t('Clue','线索'),'bulb')}${btn('point',t('Show where','指给我看'))}${btn('answer',t('Show path','示范路径'))}</div>
   </div>
   <div id="bc-finish"><div id="bc-results"></div>
    <div class="bc-footer">${btn('watch',t('Reference router','参考布线器'))}${btn('next',t('Next','下一关'),'arrow')}</div>
   </div>
  </div>
 </div>
 <details class="bc-info"><summary>${t('Design data, controls and Tcl commands','设计数据、画板操作与 Tcl 命令')}</summary>
 <div>
  <section><h3>${t('What is real?','哪些数据来自真实设计？')}</h3>
   <p>${t('This SKY130 GCD design has 1,360 placed instances on a 299.96 × 300.13 µm die. Cells and terminal locations come from DEF and LEF. Each representative terminal point maps to a 12 × 10 grid, displayed stretched for clarity. A step counts one edge, not a physical distance.','GCD 设计使用 SKY130，芯片尺寸为 299.96 × 300.13 微米，包含 1,360 个已放置实例。单元和端点位置取自 DEF 与 LEF。每个引脚代表点投影到 12 列 × 10 行的教学网格。图形经拉伸便于操作，一步仅代表一条网格边。')}</p>
   <a href="${chip.source}" target="_blank" rel="noopener">OpenROAD · gcd_sky130.def ↗</a>
   <p id="bc-pins"></p></section>
  <section><h3>${t('Capacity and scoring','容量与判定')}</h3>
   <p>${t('Each edge has one teaching slot. Stripes are pre-booked. Two nets can meet at a grid point, but sharing an edge costs one overflow. The reference searches free edges, trying net orders and preferring fewer turns at equal length. Its result is one example, not proof of optimality.','每条边设一个教学名额，斜纹表示已有预约。不同网络可以在网格点相遇，共用同一条边则会溢出。参考算法优先避开占用边，尝试不同布线顺序，等长时倾向少转弯。它给出一种可行方案，不保证全局最优。')}</p>
   <p>${t('Tap corners, then B. Drag backwards to erase. For zoom, use + / − or Shift + wheel. Drag with Shift or Pan to move the view.','依次点拐角和 B，回拖可擦除。用加减号或 Shift 加滚轮缩放，按住 Shift 拖动或选择平移移动画面。')}</p></section>
  <section><h3>${t('A small Tcl vocabulary','教学 Tcl 命令')}</h3>
   <p>${t('The classroom accepts these literal commands. Use N1, N2… as aliases for the listed nets. Tab accepts a completion, ↑ ↓ change it. No variables, substitutions or external execution.','仅支持以下教学命令，N1、N2 等是当前网络的别名。按 Tab 接受建议，上下键切换。无变量、替换或外部命令执行。')}</p>
   <pre id="bc-example"></pre>
   <p>${t('Real OpenROAD example for a loaded design','已加载设计时，OpenROAD 命令示例')}</p>
   <pre>global_route -verbose
write_guides gcd.guide</pre>
   <a href="https://github.com/The-OpenROAD-Project/OpenROAD/blob/master/src/grt/README.md" target="_blank" rel="noopener">OpenROAD GRT ↗</a></section>
 </div></details>`;

 function pressed(id,on){$(id).setAttribute('aria-pressed',String(on))}
 function paint(){board?.draw()}
 function update(resetCode=false){
   const {m,net,index,routes}=s,r=measure(m,routes);
   for(const b of host.querySelectorAll('[data-level]'))b.setAttribute('aria-current',+b.dataset.level===index?'step':'false');
   for(const prop of ['cells','grid','heat','pan'])pressed(prop,s[prop]);
   for(const mode of ['draw','tcl'])pressed(mode,mode===s.mode);
   $('script').hidden=s.mode!=='tcl';$('pens').hidden=s.mode==='tcl';
   $('board').style.cursor=s.pan?'grab':'crosshair';
   $('stats').innerHTML=[
     [t('Nets','已连网络'),r.count+' / '+m.nets.length],
     [t('Steps','已走步数'),r.length+' / '+m.budget,r.length>m.budget],
     [t('Overflow','总溢出'),r.overflow,r.overflow>0]
   ].map(([a,b,bad])=>`<div ${bad?'class="bad"':''}><small>${a}</small><b>${b}</b></div>`).join('');
   $('brief').textContent=s.mode==='tcl'&&index===0?t('Build a six-step path with one bend. Use Tab to complete the path, then Run.','用六步、一个拐点接通 A 和 B。按 Tab 补全坐标，点击运行。'):t(...m.brief);
   $('nets').innerHTML=m.nets.map(n=>`<button data-net="${n.id}" style="--wire:${n.colour}" aria-pressed="${n===net}" title="${n.name}"><b></b>${n.id} ${routes[n.id]?'✓':''}</button>`).join('')+`<span>${net.name}</span>`;
   for(const el of $('nets').querySelectorAll('button'))el.onclick=()=>pick(m.nets.find(n=>n.id===el.dataset.net));
   $('coordinate').textContent='A '+pair(net.a)+'  →  B '+pair(net.b);
   $('pins').textContent=net.name+' · '+net.raw.pins.map((u,i)=>u+' '+pair(net.raw[i?'b':'a'])).join(' → ')+' µm';
   $('example').textContent=scriptText(net,elbow(net.a,net.b,'HV'))+'\n# '+t('Other commands','其他命令')+'\nrip_up\nroute_pattern VH';
   $('undo').disabled=!s.history.length&&!s.draft.length;
   $('rip').disabled=!routes[net.id]&&!s.draft.length;
   $('next').disabled=!r.done||!!s.preview||s.draft.length>0;
   $('next').innerHTML=(index===3?t('Finish','完成'):t('Next','下一关'))+icon('arrow');
   $('watch').textContent=s.preview?t('My design','我的方案'):t('Reference router','参考布线器');
   if(!s.preview)$('results').textContent=r.done&&!s.draft.length?t('✓ Within budget. All edges pass.','✓ 全部连通，零溢出，符合预算。'):'';
   if(resetCode)editor.reset();
   advise();paint();
 }
 function pick(net){
   if(net===s.net)return;
   clear();s.net=net;s.code=s.routes[net.id]?scriptText(net,s.routes[net.id]):null;update(true);
 }
 function clear(){
   stop();s.draft=[];s.bump=[];s.hint=0;s.mark=null;s.notice='';
   editor.hide();
 }
 function save(routes,net=s.net){
   const old=s.routes;
   clear();s.history.push([old,s.net]);if(s.history.length>80)s.history.shift();
   s.routes=routes;s.net=net;
   if(s.mode==='draw')s.code=routes[net.id]?scriptText(net,routes[net.id]):null;
   update();
 }
 function advice(){
   const {m,net:n,routes,draft}=s,r=measure(m,routes);
   const conflict=r.conflicts.find(([,ids])=>ids.includes(n.id))||r.conflicts[0];
   const ideal=solution(m).routes[n.id],stops=corners(ideal);
   if(s.preview)return t('Watch each coloured net claim its edges. Select My design to return to your own routes.','观察每条线如何占用网格边。点“我的方案”回到自己的布线。');
   if(s.notice)return s.notice;
   if(s.hint===3){
     s.mark=ideal;
     return t('Follow the dotted example. Its corners are ','沿虚线试试，示范路径为 ')+stops.map(pair).join(' → ')+t('. This example assumes the reference layout.','。配套网络按参考方案布置。');
   }
   if(s.hint===2){
     s.mark=conflict?points(conflict[0]):ideal.slice(0,dist(n.a,stops[1])+1);
     return conflict?t('The ring marks the overbooked edge. Which other net could move?','圆环标出了超额边。哪一条网络有其他走法？'):t('Try the first stretch towards ','试着把第一段画到 ')+pair(stops[1])+t('.','。');
   }
   if(s.hint===1){
     if(s.index===0)return t('Count three columns across and three rows up. How can you use all three horizontal steps together?','横向要跨三列，纵向要跨三行。能让三步横线连成一段吗？');
     if(s.index===1)return t('The booking is in row 2. If you leave this row at A, where can you turn towards B?','预约在第 2 行。如果从 A 直接离开这一行，该在哪一行转向 B？');
     if(s.index===2)return t('N2 needs all four edges along row 6. Which other row can carry the horizontal part of N1?','N2 要用第 6 行上连续的四条边。N1 的水平段还可以放在哪一行？');
     const free=m.nets.filter(v=>!routes[v.id]);
     const straight=free.find(v=>v.a[0]===v.b[0]||v.a[1]===v.b[1]);
     if(straight)return t(straight.id+' runs straight between '+pair(straight.a)+' and '+pair(straight.b)+'. Reserve that corridor first.',straight.id+' 可以从 '+pair(straight.a)+' 直达 '+pair(straight.b)+'。先把这条走廊留给它。');
     const extra=r.length-m.nets.reduce((total,v)=>total+(routes[v.id]?dist(v.a,v.b):0),0);
     return t('So far you have spent '+extra+' of your two spare steps. A detour out and back costs two.','两格余量已用 '+extra+' 格。横向绕开再绕回来，就要多走两格。');
   }
   if(s.bump.length){
     const ends=points(s.bump[0]);return t('Your pencil just entered an occupied edge. Backtrack one step or change direction at ','刚进入了一条已占用的边。回拖一步，或在这里换方向 ')+ends.map(pair).join(' — ');
   }
   if(draft.length){
     const p=draft.at(-1);
     return t('At ','当前位置 ')+pair(p)+t('. Remaining distance is at least ', '。离 B 至少还要走 ')+dist(p,n.b)+t(' steps. Stay on one row or column.',' 格。请沿同一行或列继续。');
   }
   if(conflict){
     const [k,ids]=conflict;
     if(s.index===3)return ids.map(v=>v==='fixed'?t('booked edge','预留边'):v).join(' + ')+' · '+points(k).map(pair).join(' → ')+t('. Try moving just this stretch one row or column. It costs two extra steps.',' 在这里冲突。把这一段平移一行或一列，只需多走两格。');
     return ids.map(v=>v==='fixed'?t('earlier net','原预约'):v).join(' + ')+' · '+points(k).map(pair).join(' → ')+t('. Both need this edge. ',' 都占用了这条边。')+
     (s.index===2?t('Move N1 so N2 can stay straight.','改走 N1，让 N2 保持直线。'):t('Try the other bend.','换个拐点试试。'));
   }
   if(r.bends>m.turnLimit)return t('You have '+r.bends+' bends. Keep just one by staying on one axis until the turn.','你用了 '+r.bends+' 个转弯。沿一个方向走到底再拐一次。');
   if(r.length>m.budget)return t('Your routes exceed the budget by '+(r.length-m.budget)+' steps. Remove a detour.','超出预算 '+(r.length-m.budget)+' 格，检查有没有折返。');
   if(r.done)return t('You did it. '+r.length+' steps and '+r.bends+' bends. Compare routes or move on.','完成！走了 '+r.length+' 格，拐了 '+r.bends+' 次。可以与参考布线器对照。');
   if(s.mode==='tcl')return t('I can finish coordinates for '+n.id+'. Use ↑ ↓ to preview a bend, Tab to insert it.','我能为 '+n.id+' 补齐坐标。上下键预览拐点，按 Tab 插入。');
   if(routes[n.id]){
     const free=m.nets.find(v=>!routes[v.id]);
     if(free)return t('This route fits. Select '+free.id+' to connect the next pair.','这条线放得下。选择 '+free.id+' 接着布线。');
   }
   return coach[['first','reserve','greedy','multi'][s.index]][lang];
 }
 function advise(){
   const r=measure(s.m,s.routes);
   const who=s.mode==='tcl'||s.index===0||(s.index===2&&!r.overflow&&!s.bump.length)?'euler':'brunel';
   const face=s.bump.length?'warn':s.draft.length?'observe':r.done?'confirm':r.overflow?'warn':s.hint||s.mode==='tcl'?'explain':'ask';
   $('who').textContent=window.COURSE_CAST.people[who].name[lang];
   const path='gr/art/portraits/'+who+'-'+face+'.webp';
   if($('face').getAttribute('src')!==path)$('face').src=path;
   $('advice').textContent=advice();
   ['tip','point','answer'].forEach((id,i)=>pressed(id,s.hint===i+1));
 }

 let previous=[];
 function move(p){
   const a=s.draft.at(-1);
   if(!a||eq(p,a))return;
   if(a[0]!==p[0]&&a[1]!==p[1]){
     if(dist(a,p)===2)return;
     s.notice=t('Choose one bend before B. Move horizontally or vertically.','先选拐点。沿水平或竖直方向画线。');
     advise();return;
   }
   s.notice='';
   for(let i=1;i<=dist(a,p);i++){
     const next=a.map((v,j)=>v+i*Math.sign(p[j]-v)),idx=s.draft.findIndex(q=>eq(next,q));
     if(idx>=0)s.draft.length=idx+1;else s.draft.push(next);
     if(eq(next,s.net.b))break;
   }
   const rest={...s.routes};delete rest[s.net.id];
   const ledger=measure(s.m,rest).ledger;
   s.bump=edges(s.draft).filter(k=>ledger.has(k));
   $('undo').disabled=$('rip').disabled=false;
   advise();paint();
 }
 function down(p){
   if(s.mode==='tcl'){s.mode='draw';editor.hide();update()}
   audio.pause();s.mark=null;s.hint=0;s.notice='';previous=s.draft.slice();
   if(eq(p,s.net.a)||!s.draft.length)s.draft=[s.net.a];
   if(eq(p,s.net.a))s.bump=[];
   move(p);advise();paint();
 }
 function up(){
   if(eq(s.draft.at(-1),s.net.b))save({...s.routes,[s.net.id]:s.draft});
   else update();
 }
 function run(){
   try{
     const {routes,net,report:r}=execute($('code').value,s.m,s.routes,s.net,lang);
     save(routes,net);
     $('console').textContent=t('Ran successfully. ','已运行。')+r.count+'/'+s.m.nets.length+t(' routed · overflow ',' 已连接 · 溢出 ')+r.overflow;
   }catch(e){
     $('console').textContent=e.message;s.notice=e.message;advise();
   }
 }
 board=createBoard($('board'),()=>s,{down,move,up,zoom:p=>$('fit').textContent=p+'%',cancel:()=>{s.draft=previous;s.bump=[];update()}});
 editor=hookEditor($,s,t,run,paint);
 for(const prop of ['cells','grid','heat','pan'])$(prop).onclick=()=>{s[prop]=!s[prop];update()};
 for(const [k,f] of [['plus',1.25],['minus',.8],['fit',0]])$(k).onclick=()=>board.zoom(f);
 for(const mode of ['draw','tcl'])$(mode).onclick=()=>{
   if(mode===s.mode)return;
   const sketch=s.draft;
   clear();s.mode=mode;
   if(mode==='tcl'&&sketch.length>1)s.code='select_net '+s.net.id+'\n'+pathText(sketch).slice(0,-1)+' ';
   update(true);
   if(mode==='tcl')$('code').focus({preventScroll:true});
 };
 $('undo').onclick=()=>{
   if(s.draft.length){clear();update();return}
   if(!s.history.length)return;
   clear();[s.routes,s.net]=s.history.pop();s.code=s.routes[s.net.id]?scriptText(s.net,s.routes[s.net.id]):null;update();
 };
 $('rip').onclick=()=>{const routes={...s.routes};delete routes[s.net.id];save(routes)};
 function load(i){
   stop();Object.assign(s,fresh(i));board.zoom(0);update(true);
 }
 $('reset').onclick=()=>load(s.index);
 for(const el of host.querySelectorAll('[data-level]'))el.onclick=()=>{if(s.index!==+el.dataset.level)load(+el.dataset.level)};
 $('next').onclick=()=>{
   if(s.index===3){options.finished();return}
   load(s.index+1);
   if(matchMedia('(max-width:920px)').matches)host.scrollIntoView({block:'start'});
 };
 for(const [i,k] of ['tip','point','answer'].entries())$(k).onclick=()=>{
   stop();s.notice='';s.mark=null;s.hint=s.hint===i+1?0:i+1;
   if(s.hint===1&&s.mode==='tcl')s.notice=t('Start with select_net '+s.net.id+'. Write the first point as {'+s.net.a.join(' ')+'}, then use Tab for the remaining corners.','先选 select_net '+s.net.id+'。起点写成 {'+s.net.a.join(' ')+'}，后面的拐点可以按 Tab 补全。');
   update();
 };
 $('listen').onclick=()=>{
   if(!audio.paused){audio.pause();advise();return}
   const r=measure(s.m,s.routes);
   const key=r.done&&!s.draft.length?'correct':r.overflow?'overflow':s.mode==='tcl'?(s.hint===3?'via_hint':'script'):['first','reserve','greedy','multi'][s.index];
   const who=['first','greedy','script','via_hint'].includes(key)?'euler':'brunel';
   $('advice').textContent=coach[key][lang];$('who').textContent=window.COURSE_CAST.people[who].name[lang];
   $('face').src='gr/art/portraits/'+who+'-'+(r.done?'confirm':'explain')+'.webp';
   audio.src='challenge/coaching/'+options.voice+'-'+key+'.mp3';
   audio.onended=()=>advise();audio.play().catch(()=>{});
 };
 $('watch').onclick=()=>{
   if(s.preview){stop();update();return}
   audio.pause();s.mark=null;s.notice='';s.hint=0;editor.hide();
   const {routes,report}=solution(s.m),r=measure(s.m,s.routes);
   const sequence=Object.entries(routes).flatMap(([id,path])=>path.slice(1).map((_,j)=>[id,path.slice(0,j+2)]));
   s.preview={};update();
   const recap=()=>{
     const row=o=>o.count+'/'+s.m.nets.length+'  ·  '+o.length+'  ·  '+o.bends+'  ·  '+o.overflow;
     $('results').innerHTML=`<div class="compare-table"><small>${t('Nets · steps · bends · overflow','网络 · 步数 · 转弯 · 溢出')}</small><div>${t('Yours','我的')}<code>${row(r)}</code></div><div>${t('Router','参考')}<code>${row(report)}</code></div></div>`;
   };
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){s.preview=routes;paint();recap();return}
   $('results').textContent=t('Tracing a reference solution…','逐边绘制参考方案…');
   timer=setInterval(()=>{
     const [id,path]=sequence.shift();s.preview[id]=path;paint();
     if(!sequence.length){clearInterval(timer);recap()}
   },110);
 };
 update(true);
}
