/* A path is a sequence of grid points. Graphics, reservations, pulse positions and grading
   all read consecutive pairs from that sequence. Unit edges have unit capacity. */
(() => {
  'use strict';
  const bi = (en,zh) => ({en,zh});
  const tr = (lang,en,zh) => lang === 'zh' ? zh : en;
  const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
  const smooth = x => { const t=clamp(x,0,1); return t*t*(3-2*t); };
  const stepWindow = (p,a,b) => smooth((p-a)/(b-a));
  const paths = {
    HV: [[0,0],[1,0],[2,0],[2,1]],
    VH: [[0,0],[0,1],[1,1],[2,1]],
    HVH: [[0,0],[1,0],[1,1],[2,1]]
  };
  const other = pattern => pattern === 'HV' ? 'VH':'HV';
  const key = (a,b) => [a.join(','),b.join(',')].sort().join('|');
  function edges(pattern) {return paths[pattern].slice(1).map((b,i)=>({a:paths[pattern][i],b,key:key(paths[pattern][i],b)}));}
  const bottom = edges('HV')[1].key, top = edges('VH')[1].key;
  const resources = {none:[],bottom:[bottom],top:[top],both:[bottom,top]};
  const gridEdges = [...edges('HV'),...edges('VH'),{a:[1,0],b:[1,1],key:key([1,0],[1,1])}];
  function metrics(m) {
    const current = edges(m.pattern).slice(0,Math.floor(clamp(m.coverage,0,3)+1e-8));
    const usage = Object.fromEntries(gridEdges.map(e=>[e.key,Number(resources[m.base].includes(e.key))]));
    for(const e of current)usage[e.key]++;
    const overflow = Object.values(usage).reduce((sum,used)=>sum+Math.max(used-1,0),0);
    return {length:current.length,overflow,usage,current};
  }
  function initial(beat,progress) {
    const p=clamp(progress,0,1);
    const m={beat,flow:p,base:'none',pattern:'HV',step:3,coverage:3,sketch:false,exercise:'',grab:null};
    switch (beat) {
      case 0: m.coverage=3*stepWindow(p,.42,.81);break;
      case 1: m.pattern=p<.62?'HV':'VH'; m.coverage=3*(p<.62?stepWindow(p,.29,.57):stepWindow(p,.62,.91));break;
      case 2: m.coverage=3*stepWindow(p,.05,.49);break;
      case 3: m.pattern='VH';m.coverage=3*stepWindow(p,.07,.49);break;
      case 4: m.pattern=p<.58?'HV':'VH';break;
      case 5: m.base=p>.13?'bottom':'none';m.coverage=0;break;
      case 6: m.base='bottom';m.coverage=3*stepWindow(p,.05,.40);break;
      case 7: m.base='bottom';m.pattern=p<.47?'HV':'VH';
        m.coverage=p<.47?3*(1-stepWindow(p,.36,.47)):3*stepWindow(p,.47,.68);break;
      case 8: m.base=p<.17?'bottom':'top';m.pattern=p<.55?'VH':'HV';
        m.coverage=p<.55?3:3*stepWindow(p,.55,.72);break;
      case 9: m.base='both';m.pattern=p<.50?'HV':'VH';
        m.coverage=p<.50?3:3*stepWindow(p,.50,.65);break;
      case 10: m.base='bottom';m.pattern='VH';m.coverage=3*stepWindow(p,.04,.27);break;
    }
    return m;
  }
  const fullRoute = (m,pattern) => ({...m,pattern,coverage:3,step:3,grab:null});
  const plan = m => ({...m,sketch:true,step:0,coverage:0,grab:null});
  function place(m,where) {
    if (where === 'A') return {...plan(m),step:1};
    if (where === 'B') return m.sketch && m.step===2 ? fullRoute(m,m.pattern):m;
    if (where !== 'HV' && where !== 'VH') return m;
    if (m.sketch && m.step < 3) {
      if (!m.step) return m;
      return {...m,pattern:where,step:2,coverage:where==='HV'?2:1};
    }
    return fullRoute(m,where);
  }
  const corners = {HV:[2,0],VH:[0,1]};
  const xy = ([x,y]) => [114+x*166,332-y*166];
  const locations={A:xy([0,0]),B:xy([2,1]),HV:xy(corners.HV),VH:xy(corners.VH)};
  function nearest(x,y) {
    return Object.keys(locations).find(name=>Math.hypot(locations[name][0]-x,locations[name][1]-y)<=39);
  }
  function pointer(m,event) {
    const {phase,hit,x,y}=event;
    if(phase==='down') {
      if(!locations[hit])return null;
      if(m.exercise==='repair'&&(hit==='A'||hit==='B'))return null;
      const next=place(m,hit);
      return {...next,grab:{from:hit}};
    }
    if(!m.grab)return null;
    const dest=nearest(x,y);
    let next=m;
    // Use actual pointer coordinates, as pointer capture keeps reporting the initial DOM target.
    if (dest && dest!==m.grab.from && (dest!=='A') && (m.sketch || phase==='up')) next=place(m,dest);
    if(phase==='up')return {...next,grab:null};
    return next === m ? null : {...next,grab:m.grab};
  }
  function change(m,k,v) {
    if(k==='action' && v==='HVH' && m.exercise==='detour')return fullRoute(m,v);
    if(k==='action' && v==='start' && m.exercise!=='repair')return place(m,'A');
    if(k==='action' && ['HV','VH','B'].includes(v))return place(m,v);
    if(k==='base' && !m.exercise && Object.hasOwn(resources,v))return {...m,base:v};
    return m;
  }
  function controls(m,l) {
    const option=(value,en,zh)=>({value,label:tr(l,en,zh)});
    let options=[];
    if(m.sketch && m.step===0) options=[option('start','Start at A','从 A 起笔')];
    else if(m.sketch && m.step===2) options=[option('B','Finish at B','在 B 收笔'),option(other(m.pattern),'Use other corner','改用另一拐角')];
    else options=[option('HV','Bottom right · HV','右下 · 先横后竖'),option('VH','Upper left · VH','左上 · 先竖后横')];
    if(m.exercise==='detour')options.push(option('HVH','Middle · HVH','中间 · 横竖横'));
    if(!m.exercise && (!m.sketch || m.step===3))options.push(option('start','Draw from A again','从 A 重新画线'));
    options.unshift(option('','Select an action','选择操作'));
    const list=[{type:'choice',key:'action',label:tr(l,'Pencil and elbow','画笔与拐角'),options,value:''}];
    if(!m.exercise)list.push({type:'choice',key:'base',label:tr(l,'Earlier reservations','已有预约'),value:m.base,
      options:[option('none','No reservations','全部空闲'),option('bottom','Bottom edge','下方边'),option('top','Top edge','上方边'),option('both','Top and bottom','上下两条边')]});
    return list;
  }
  function feedback(m,l) {
    const z=metrics(m);
    if(m.exercise==='detour')return window.MENTOR.lines[window.MENTOR.choose(m)][l];
    if(!m.sketch && m.base==='none' && z.length<3)return window.MENTOR.lines.partial[l];
    if(m.sketch && m.step<3)return [
      tr(l,'Touch A to start a route.','点 A，开始画线。'),
      tr(l,'Choose a corner on the board. The first run will snap into place.','点选画布上的拐角，第一段会吸附到线上。'),
      tr(l,'First leg drawn. Touch B to complete the route.','第一段已画好，点 B 完成走线。')][m.step];
    if(m.base==='both')return tr(l,'With both reservations, '+m.pattern+' uses three edges and has overflow '+z.overflow+'. Compare the opposite corner.','上下两处均有预约，'+m.pattern+' 使用三格，溢出为 '+z.overflow+'。再试试另一个拐角。');
    if(!z.length)return tr(l,'The marked corridor is full at 1/1. Add an elbow to test your route.','标记通道已用满，为 1/1。放入一条折线检验你的走法。');
    return tr(l,m.pattern+' uses '+z.length+' edges with '+z.overflow+' overflow. ',m.pattern+' 使用 '+z.length+' 条边，溢出 '+z.overflow+'。')+
      (z.overflow?tr(l,'Try the other corner.','试试换一个拐点。'):m.base==='none'?tr(l,'Both patterns reach the same minimum length.','两种走法都达到了最短长度。'):tr(l,'The old reservation still fits.','旧的预约仍然容纳得下。'));
  }
  const operations={
    bound:{sentence:6,prompt:bi('Both L routes overflow. Can you reach B in three steps if you turn twice?','两条 L 形路线都超额了。允许拐两次，能否用三格连到 B？'),
      start:m=>({...fullRoute(m,'VH'),sketch:false,exercise:'detour',base:'both'}),pass:m=>m.exercise==='detour'&&m.base==='both'&&metrics(m).length===3&&metrics(m).overflow===0,feedback},
    draw:{sentence:3,prompt:bi('Touch A, choose a corner, then touch B. You can also drag through all three.','点 A 起笔，选一个拐角，再点 B。也可以依次拖过这三处。'),
      start:m=>({...plan(m),base:'none',exercise:'draw'}),pass:m=>m.exercise==='draw'&&m.step===3&&metrics(m).length===3,feedback},
    repair:{sentence:3,prompt:bi('Keep both pins fixed. Drag the marked elbow to the other corner to clear the overflow.','固定引脚，把已标出的拐点拖到另一个拐角，消除溢出。'),
      start:m=>({...fullRoute(m,'HV'),sketch:false,exercise:'repair',base:'bottom'}),pass:m=>m.exercise==='repair'&&m.base==='bottom'&&metrics(m).length===3&&metrics(m).overflow===0,feedback}
  };
  const C={paper:'#fffbee',mint:'#e9f2e0',forest:'#16473c',ink:'#173d36',muted:'#516b5f',grid:'#c7d8c5',
    brass:'#d29840',gold:'#f1c46b',slate:'#466e85',chalk:'#fcf6e9',teal:'#167665',red:'#b94733',alert:'#fce4d8'};
  const escape = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  function el(name,attributes,body='') {
    return '<'+name+' '+Object.entries(attributes).filter(([,v])=>v!=null).map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+'>'+body+'</'+name+'>';
  }
  const box=(x,y,width,height,fill,stroke='none',r=0,sw=1)=>el('rect',{x,y,width,height,rx:r,fill,stroke,'stroke-width':sw});
  const dot=(x,y,r,fill,stroke='none',w=1)=>el('circle',{cx:x,cy:y,r,fill,stroke,'stroke-width':w});
  const curve=(d,stroke,w=1,fill='none',dash=null)=>el('path',{d,fill,stroke,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':dash});
  const line=(a,b,color,w=1,dash=null)=>curve('M'+a+'L'+b,color,w,'none',dash);
  const label=(x,y,s,size=17,col=C.ink,weight=650,align='start',mono=false)=>el('text',{x,y,fill:col,'font-size':size,
    'text-anchor':align,'font-weight':weight,'font-family':mono?'Consolas, Microsoft YaHei, monospace':'Segoe UI, Microsoft YaHei, sans-serif'},escape(s));
  const shape=points=>points.map((p,i)=>(i?'L':'M')+p).join(' ');
  const hit=(name,body)=>el('g',{'data-hit':name,'style':'cursor:pointer'},body);
  const combine=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
  function partial(pattern,n) {
    const pts=paths[pattern].map(xy),count=clamp(n,0,3),whole=Math.floor(count);
    const list=pts.slice(0,whole+1);
    if(whole<3 && count>whole)list.push(combine(pts[whole],pts[whole+1],count-whole));
    return list;
  }
  function miniRoute(x,y,pattern,col) {
    const pts=paths[pattern].map(([u,v])=>[x+u*12,y-v*12]);
    return curve(shape(pts),col,3.5)+dot(...pts[0],2.4,col)+dot(...pts[3],2.4,col);
  }
  function baseBoard(l) {
    let out=box(0,0,900,490,C.paper)+box(20,63,534,322,'#f1f4e7',C.grid,13,1.5);
    out+=label(30,37,tr(l,'Routing grid','布线网格'),25,C.ink,740);
    out+=label(544,37,tr(l,'1 edge = 1 grid step','1 条边 = 1 格'),16,C.muted,600,'end');
    for(let y=83;y<380;y+=21)for(let x=37;x<550;x+=21)out+=dot(x,y,1.05,'#c7d6bc');
    // The soft blocks indicate neighbouring chip regions; no blocked edges are implied.
    [[46,82,70,38],[122,82,52,38],[184,82,74,38],[269,82,40,38],[321,82,106,38],[438,82,81,38],
      [44,204,36,69],[478,210,47,74],[46,301,34,51],[480,316,40,39]].forEach(([x,y,w,h])=>{
      out+=box(x,y,w,h,'#e5edda','#d6e0ca',4);
      for(let i=7;i<h-4;i+=6)out+=line([x+5,y+i],[x+w-6,y+i],'#d1dcc7',.8);
    });
    for(const e of gridEdges)out+=line(xy(e.a),xy(e.b),'#cfddcf',13)+line(xy(e.a),xy(e.b),'#b4c9bb',1.3,'5 6');
    for(const x of [0,1,2]) for(const y of [0,1]) out+=dot(...xy([x,y]),4,C.grid);
    [0,1,2].forEach(n=>{out+=label(xy([n,0])[0],369,String(n),15,C.muted,550,'middle',true);});
    [0,1].forEach(n=>{out+=label(87,xy([0,n])[1]+5,String(n),15,C.muted,550,'end',true);});
    return out;
  }
  function occupiedEdges(m,z) {
    let out='';
    for(const e of gridEdges.filter(e=>resources[m.base].includes(e.key))) {
      const [a,b]=[e.a,e.b].map(xy), center=combine(a,b,.5);
      const dy=e.key===bottom?10:-10;
      const physical=[a,b].map(([x,y])=>[x,y+dy]);
      out+=line(...physical,C.slate,5);
      for(let k=0;k<5;k++){
        const [x,y]=combine(physical[0],physical[1],(k+.5)/5);
        out+=line([x-2,y-2],[x+2,y+2],C.chalk,1.5);
      }
      const current=z.usage[e.key],warning=current>1,surface=warning?C.red:C.slate;
      if(warning)out+=line(a,b,C.red,12)+line(a,b,C.gold,3,'3 9');
      const cy=center[1]+(e.key===bottom?-23:26),cx=center[0];
      out+=box(cx-26,cy-13,52,26,surface,'#fffaf0',13,1.2)+label(cx,cy+5,current+'/1',16,'#fff9ec',760,'middle',true);
    }
    return out;
  }
  function routeLayer(m,z,ctx) {
    const l=ctx.lang||'en';
    const pts=partial(m.pattern,m.coverage);
    let out='';
    if(!ctx.lab && (m.beat===0 || m.beat===3 || m.beat===4 || m.beat===9)) {
      const p=partial(other(m.pattern),3*stepWindow(m.flow,.13,.54));
      out+=curve(shape(p),C.slate,4,'none','8 9');
    }
    if(m.coverage>0) {
      out+=curve(shape(pts.map(([x,y])=>[x,y+3])), '#9ebead',11)+curve(shape(pts),C.forest,10)+curve(shape(pts),'#76bc9f',3);
      const last=pts.at(-1);
      if(m.coverage<2.98)out+=dot(...last,11,C.gold,C.paper,3)+dot(...last,4,C.forest);
      else if(!ctx.lab) {
        const traveller=partial(m.pattern,3*clamp((m.flow%0.36)/.36,0,1)).at(-1);
        out+=dot(...traveller,6,C.gold,C.forest,1.8);
      }
    }
    out+=occupiedEdges(m,z);
    if(!ctx.lab && m.beat===4) {
      out+=curve('M114 139v-7h332v7',C.slate,1.9)+label(279,123,'Δx = 2',15,C.slate,720,'middle',true);
      out+=curve('M470 166h9v166h-9',C.slate,1.9)+label(488,254,'Δy=1',15,C.slate,700,'start',true);
    }
    const awaiting = m.sketch && m.step<3;
    for(const pattern of ['HV','VH']) {
      const [x,y]=locations[pattern],active=pattern===m.pattern&&m.coverage>=(pattern==='HV'?2:1),visible=ctx.lab||active||m.beat===0||m.beat===3||m.beat===4;
      if(!visible)continue;
      const target=ctx.lab&&((awaiting&&m.step===1)||(!awaiting&&!active));
      let mark=target?dot(x,y,16,'none',C.brass,2.2):'';
      mark+=dot(x,y,active?8:6,active?C.gold:C.chalk,active?C.forest:C.slate,2.4);
      if(ctx.lab)mark+=dot(x,y,24,'transparent');
      out+=hit(pattern,mark);
    }
    ['A','B'].forEach(name=>{
      const [x,y]=locations[name],charge=awaiting&&((m.step===0&&name==='A')||(m.step===2&&name==='B'));
      out+=hit(name,(charge?dot(x,y,24,'none',C.brass,2.3):'')+dot(x,y,16,C.forest,C.paper,3)+label(x,y+6,name,18,C.chalk,780,'middle',true)+dot(x,y,24,'transparent'));
    });
    return out;
  }
  function geometryLedger(m,z,l) {
    const p=m.flow;
    let out=box(572,63,308,322,'#e4efdf',C.grid,13,1.5);
    out+=label(594,93,tr(l,'Distance ledger','距离记录'),18,C.forest,720);
    const title=m.sketch && m.step<2?'–':m.pattern;
    out+=label(594,156,title,56,C.forest,740,'start',true);
    out+=miniRoute(708,143,m.pattern,C.forest);
    out+=line([594,178],[857,178],'#b4cbbb',1.4);
    const horizontal=z.current.filter(e=>e.a[1]===e.b[1]).length,vertical=z.length-horizontal;
    out+=label(596,207,tr(l,'Horizontal','横向'),16,C.muted,610)+label(850,207,String(horizontal),20,C.forest,740,'end',true);
    out+=label(596,240,tr(l,'Vertical','纵向'),16,C.muted,610)+label(850,240,String(vertical),20,C.forest,740,'end',true);
    for(let i=0;i<3;i++){
      const col=i<z.length?C.teal:'#c7d8c7';
      out+=box(596+i*86,262,75,8,col,'none',4);
    }
    out+=label(596,305,tr(l,'Length','路径长度'),20,C.ink,700)+label(850,310,String(z.length),36,C.forest,780,'end',true);
    const sch=m.beat===4 && p>.40;
    out+=label(596,355,sch?tr(l,'Lower bound   |Δx| + |Δy| = 3','下界   |Δx| + |Δy| = 3'):tr(l,'Unit: one grid edge','单位：一条网格边'),15,C.muted,600);
    return out;
  }
  function demandLedger(m,z,l) {
    const positive=z.overflow>0; let out=box(572,63,308,322,'#e4efdf',C.grid,13,1.5);
    out+=label(594,93,tr(l,'Edge reservations','通道预约'),18,C.forest,720);
    out+=label(594,145,tr(l,'Overflow','总溢出'),22,C.forest,680)+label(848,151,String(z.overflow),51,positive?C.red:C.forest,770,'end',true);
    out+=line([594,173],[857,173],'#b4cbbb',1.4);
    for (const [i,id] of [top,bottom].entries()) {
      const y=201+58*i,used=z.usage[id],col=used>1?C.red:C.forest;
      out+=label(596,y,i===0?tr(l,'Upper edge','上方边'):tr(l,'Lower edge','下方边'),16,C.muted,630)+label(850,y,used+'/1',19,col,740,'end',true);
      out+=box(597,y+9,119,7,used?col:'#c8d7c7','none',4)+box(723,y+9,119,7,used>1?C.red:'#d4e1d0','none',4);
    }
    out+=box(592,308,267,56,C.paper,'#c8d8c7',9)+label(606,342,tr(l,'Route length','走线长度'),17,C.ink,650)+label(843,344,String(z.length),27,C.forest,780,'end',true);
    return out;
  }
  function legend(m,z,l,context) {
    const f=(en,zh)=>tr(l,en,zh);
    let out=box(20,400,860,69,'#f4f5e8',C.grid,12);
    if(m.beat<5 && m.base==='none') {
      out+=label(38,428,f('Path record','走线记录'),17,C.ink,710);
      const record=paths[m.pattern].slice(0,z.length+1).map(p=>'('+p+')').join(' → ');
      out+=label(38,453,record,17,C.muted,590,'start',true);
      const pattern=other(m.pattern);
      out+=miniRoute(651,440,pattern,C.slate)+label(694,441,f('Other elbow: ','另一拐法  ')+pattern,15,C.slate,630);
    } else {
      out+=line([40,436],[72,436],C.forest,7)+label(83,442,f('Our route','本次走线'),16,C.ink,640);
      out+=line([237,436],[269,436],C.slate,5)+label(282,442,f('Earlier net','原有网络'),16,C.ink,640);
      out+=box(491,423,54,25,C.red,'none',12)+label(518,440,'2/1',15,C.paper,720,'middle',true);
      out+=label(560,442,f('Demand / capacity','需求 / 容量'),16,C.ink,640);
    }
    return out;
  }
  // Lift the planning grid off the die, then dissolve to the same two pins in plan view.
  function dieIntro(p,l) {
    const fade=1-stepWindow(p,.21,.38);
    if(fade<=0)return '';
    const rise=stepWindow(p,.035,.2)*26;
    const iso=(u,v,h=0)=>[277+74*(u-v),150+35*(u+v)-h];
    const polygon=(pts,fill,stroke=C.grid,w=1)=>curve(shape(pts)+'Z',stroke,w,fill);
    const topFace=[iso(-.25,-.25),iso(2.55,-.25),iso(2.55,2.15),iso(-.25,2.15)];
    let art=box(22,65,530,318,'#edf3e3','none',12);
    art+=polygon([topFace[1],topFace[2],iso(2.55,2.15,-16),iso(2.55,-.25,-16)],'#748f79',C.forest,1.4)+
      polygon([topFace[2],topFace[3],iso(-.25,2.15,-16),iso(2.55,2.15,-16)],'#a3b69a',C.forest,1.4)+
      polygon(topFace,'#dbe6cc',C.forest,1.8);
    for(let u=0;u<6;u++)for(let v=0;v<5;v++){
      const a=-.13+u*.44,b=-.15+v*.44;
      art+=polygon([iso(a,b),iso(a+.35,b),iso(a+.35,b+.33),iso(a,b+.33)],(u+2*v)%4===0?'#acc6ab':'#c1d5b4','#a8c1a6',.9);
    }
    const a=[0,1.5],b=[2,.5],pinA=iso(...a,rise),pinB=iso(...b,rise);
    if(rise>1) {
      art+=polygon([iso(-.11,.34,rise),iso(2.12,.34,rise),iso(2.12,1.68,rise),iso(-.11,1.68,rise)],
        '#e9f3df',C.teal,1.2);
      for(let i=0;i<3;i++)art+=line(iso(i,.5,rise),iso(i,1.5,rise),C.grid,2);
      for(const v of [.5,1.5])art+=line(iso(0,v,rise),iso(2,v,rise),C.grid,2);
      art+=line(iso(...a),pinA,C.slate,1.4,'3 3')+line(iso(...b),pinB,C.slate,1.4,'3 3');
    }
    art+=curve(shape([pinA,iso(2,1.5,rise),pinB]),C.brass,4,'none','5 6');
    for(const [point,name] of [[pinA,'A'],[pinB,'B']]){
      art+=dot(...point,10,C.forest,C.paper,2)+label(point[0],point[1]+4,name,12,C.paper,760,'middle',true);
    }
    art+=label(41,96,tr(l,'Chip regions','芯片区域'),16,C.muted,650);
    return el('g',{opacity:fade,'pointer-events':'none'},art);
  }
  function draftingTool(m) {
    // A pencil follows the growing route. A pair of dividers opens across the exact occupied edge.
    if(m.coverage>.06&&m.coverage<2.98 && m.beat!==0) {
      const tip=partial(m.pattern,m.coverage).at(-1);
      return el('g',{transform:'translate('+tip+') rotate(-34)','pointer-events':'none'},
        curve('M0 0l-4 -10h8Z',C.forest,1.2,C.chalk)+curve('M-4 -10v-27h8v27Z',C.forest,1.4,C.gold)+
        curve('M-4 -38v-4h8v4Z',C.forest,1.1,C.slate)+curve('M0 0l-1.5 -4h3Z',C.forest,.8,C.forest));
    }
    if((m.beat===5||m.beat===6)&&m.flow>.48&&m.flow<.92) {
      const position=stepWindow(m.flow,.48,.69),alpha=Math.min(stepWindow(m.flow,.48,.57),1-stepWindow(m.flow,.85,.92));
      const pivot=[363,259-5*position],left=[344-position*45,315],right=[382+position*45,315];
      return el('g',{'pointer-events':'none',opacity:alpha},
        line(pivot,left,C.forest,5)+line(pivot,right,C.forest,5)+line(pivot,left,C.gold,2.4)+line(pivot,right,C.gold,2.4)+
        curve('M343 284 Q362 296 382 284',C.brass,2)+dot(...pivot,5,C.gold,C.forest,2));
    }
    return '';
  }
  function draw(m,ctx={}) {
    const l=ctx.lang||'en',z=metrics(m);
    const instrument=ctx.lab?'':(m.beat===0?dieIntro(m.flow,l):draftingTool(m));
    return baseBoard(l)+routeLayer(m,z,ctx)+instrument+(m.beat<5&&m.base==='none'?geometryLedger(m,z,l):demandLedger(m,z,l))+legend(m,z,l,ctx);
  }
  const stamp=(id,name,svg)=>({label:name,svg:el('g',{'data-focus':id,'pointer-events':'none'},svg)});
  function chalkRing(x,y,r=20) {
    const d='M'+(x-r)+' '+(y-4)+'a'+r+' '+r+' 0 1 1 '+(r-5)+' '+(r+4);
    return curve(d,C.paper,5)+curve(d,'#a76824',2.3);
  }
  function focus(m,ctx={}) {
    const f=(en,zh)=>tr(ctx.lang,en,zh);
    const s=ctx.sentenceIndex??Math.floor(m.flow*6),z=metrics(m);
    if(m.sketch&&m.step<3) {
      const choice=m.step===0?'A':m.step===1?null:'B';
      const mark=choice?chalkRing(...locations[choice],22):chalkRing(...locations.HV,17)+chalkRing(...locations.VH,17);
      return stamp('draw-leg',m.step===0?f('Pick up the pencil at A','在 A 处落笔'):m.step===1?f('Choose the direction of the first leg','选择第一段的方向'):f('Join the second leg to B','把第二段接到 B'),mark);
    }
    if(m.beat===0 && !ctx.lab && m.flow<.35)return stamp('from-chip',f('From chip regions to grid edges','从芯片区域到网格边'),'');
    if(m.beat===0 && s<=2)return stamp('pin-pair',f('Two pins to connect','要连通的两个引脚'),chalkRing(...locations.A,20)+chalkRing(...locations.B,20));
    if((m.beat===2||m.beat===4)&&m.base==='none'){
      const e=edges(m.pattern)[clamp(z.length-1,0,2)],mid=combine(xy(e.a),xy(e.b),.5);
      return stamp('grid-edge',m.beat===2?f('One crossing earns one step','跨过一条边，计一步'):f('Minimum distance is three edges','最短距离为三条边'),chalkRing(...mid,12));
    }
    if(m.base!=='none') {
      const e=gridEdges.find(e=>z.usage[e.key]>1) || gridEdges.find(e=>resources[m.base].includes(e.key));
      const mid=combine(xy(e.a),xy(e.b),.5);mid[1]+=e.key===bottom?-23:26;
      return stamp('reservations',m.base==='both'?f('Check both full corridors','两条满载通道都要查'):z.overflow?f('This edge carries one excess net','这条边超额一份'):f('This edge stays within capacity','这条边的需求在容量以内'),chalkRing(...mid,31));
    }
    return stamp('corner',m.pattern==='HV'?f('Horizontal first','先横走'):f('Vertical first','先竖走'),chalkRing(...locations[m.pattern],17));
  }
  function demonstrate(m,ctx={}) {
    const f=(en,zh)=>tr(ctx.lang,en,zh);
    if(m.sketch&&m.step<3){
      const pattern=m.step===2?m.pattern:'VH',start=m.step===2?corners[pattern]:[0,0],end=m.step===2?[2,1]:corners[pattern];
      const text=m.step===2?f('The second leg can reach B here.','第二段可以这样走到 B。'):f('One possible first leg leads straight to this corner.','第一段可以沿虚线走到这个拐角。');
      return {label:f('Pencil in one leg','标出一段走线'),text,svg:curve(shape([xy(start),xy(end)]),'#a76824',4,'none','7 5')+chalkRing(...xy(end),18)};
    }
    const alt=fullRoute(m,other(m.pattern)),z=metrics(alt),current=metrics(m),pattern=alt.pattern;
    const text=f('The dashed '+pattern+' uses three edges. Its overflow is '+z.overflow+'; your current value is '+current.overflow+'.',
      '虚线 '+pattern+' 使用三格。它的溢出为 '+z.overflow+'，你目前的溢出为 '+current.overflow+'。');
    return {label:f('Compare the other elbow','对照另一拐角'),text,svg:curve(shape(paths[pattern].map(xy)),C.slate,4,'none','9 6')+chalkRing(...locations[pattern],19)};
  }
  const quiz = [
    {q:bi('Starting at (0,0), where does a horizontal-first route bend on its way to (2,1)?','从 (0,0) 去 (2,1)，先横后竖时拐点在哪里？'),
      options:[bi('(0,1)','(0,1)'),bi('(2,0)','(2,0)'),bi('(1,1)','(1,1)')],answer:1,
      why:bi('The first run reaches the destination column while staying on the starting row. The second run reaches the destination row.','第一段沿起点所在行走到终点所在列，第二段再走到终点所在行。')},
    {q:bi('An edge already has one reservation and capacity one. How much overflow does adding one more net produce on that edge?','某条边容量为一，已有一份预约。再加入一条网络后，该边溢出多少？'),
      options:[bi('0','0'),bi('2','2'),bi('1','1')],answer:2,
      why:bi('Demand becomes two. Excess demand is max(0, 2 − 1) = 1. The earlier reservation stays in the ledger.','总需求变为二，超出的需求是 max(0, 2 − 1) = 1。原有预约仍然保留。')},
    {q:bi('Both single-bend patterns overflow. What have you demonstrated?','两种只拐一次的走法都会溢出，可以得出什么结论？'),
      options:[bi('Neither tested pattern fits','这两个候选都不满足容量约束'),bi('Every route is impossible','任何路线都无法连通'),bi('The pins moved','引脚的位置发生变化')],answer:0,
      why:bi('This search covers the two L-shaped candidates. Other paths, including paths with more bends, require a broader search.','这次只搜索了两种 L 形候选。若还要检查更多拐弯的路径，需要扩大候选集合。')}
  ];
  const chapterSource='https://github.com/yongfu-li/eda-learning/tree/main/courses/learn_global_routing/module02-01-pattern-l-route';
  window.LESSON = {
    id:'gr04',castSource:'./cast.js',
    title:bi('Two corners, one routing budget','两种拐法，一份布线预算'),
    series:bi('Global routing / Lesson 04','全局布线 / 第 04 节'),
    subtitle:bi('Draw two shortest paths and move one bend to free a full corridor.','画出两条最短路，挪动一个拐点，避开已经占满的通道。'),
    modelNote:bi('The two-pin experiment uses unit horizontal and vertical edges with one slot per edge. A full edge has zero overflow. An earlier net reserves a fixed edge in each test. Only the two single-bend shortest candidates are compared.','两个引脚之间采用单位长度的水平边和竖直边，每条边有一个名额。恰好用满时溢出为零。每次实验中的原有预约固定不动，比较范围为两种拐一次弯的最短候选。'),
    cues:window.LESSON_CUES,initial,draw,change,controls,pointer,feedback,focus,demonstrate,operations,metrics,quiz,
    challenge:{
      startCue:8,startProgress:.32,
      prompt:bi('Keep the top edge reserved. Join A to B in three steps with zero overflow. Can you also explain what happens if both edges are reserved?','保留上方已有预约，用三步把 A 接到 B，并让溢出归零。若上、下都已被预约，结论又会怎样？'),
      test:m=>m.base==='top'&&m.pattern==='HV'&&metrics(m).length===3&&metrics(m).overflow===0,
      why:bi('HV leaves the reserved upper edge free for its earlier net. In the both-edges case, HV and VH each encounter one full corridor.','先横后竖能把上方的边留给原有网络。若上下两条边各有预约，两种走法都会碰上一条满载边。')
    },
    sources:[
      {label:bi('Course lab · L-shape pattern routes','课程实验 · L 形模式布线'),url:'https://yongfu-li.github.io/eda-learning/courses/learn_global_routing/labs/pattern-l-route/index.html'},
      {label:bi('Source lesson and worked example','原始课程与示例'),url:chapterSource},
      {label:bi('Teacher’s implementation exercise','教师给出的算法练习'),url:chapterSource.replace('/tree/','/blob/')+'/EXAMPLES.md'}
    ]
  };
})();
