// The illustration and the pencil share one four-corner lattice. A unit here is
// one grid edge. Projection changes the drawing, never the routing cost.
(() => {
  'use strict';
  const ink = '#123e34', paper = '#fff9e5', brass = '#ffc15a';
  const teal = '#45ddcd', red = '#cd4934', slate = '#437695';
  const tile = 188;
  const pins = {A:[0,tile], B:[2*tile,0], HV:[2*tile,tile], VH:[0,0], HVH:[tile,tile/2]};
  const routes = {
    HV:[pins.A,[tile,tile],pins.HV,pins.B],
    VH:[pins.A,pins.VH,[tile,0],pins.B],
    HVH:[pins.A,[tile,tile],[tile,0],pins.B]
  };
  const clamp = x => Math.min(1,Math.max(0,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const ease = (t,a,b) => { const f=clamp((t-a)/(b-a)); return f*f*(3-2*f); };
  const between = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t)];
  const fmt = x => Math.round(x*100)/100;
  const xy = a => a.map(fmt).join(',');
  const svg = (tag,attributes,body='') => '<'+tag+' '+attributes+'>'+body+'</'+tag+'>';
  const group = (body,attributes='') => svg('g',attributes,body);
  const line = (pts,color,width=1,extra='') => svg('path','d="M'+pts.map(xy).join('L')+'" stroke="'+color+'" stroke-width="'+width+'" fill="none" '+extra);
  const face = (pts,color,edge='none',width=1) => svg('polygon','points="'+pts.map(xy).join(' ')+'" fill="'+color+'" stroke="'+edge+'" stroke-width="'+width+'"');
  const rect = (x,y,w,h,fill,r=0,edge='none',width=1) => svg('rect','x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"');
  const oval = ([x,y],rx,ry,fill,edge='none',width=1) => svg('ellipse','cx="'+fmt(x)+'" cy="'+fmt(y)+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"');
  const dot = (p,r,color,stroke,w) => oval(p,r,r,color,stroke,w);
  const text = (x,y,s,size=17,color=ink,weight=600,anchor='start') => svg('text','x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+color+'"',s);
  const matrix = (a,b,c,d,x,y) => 'transform="matrix('+[a,b,c,d,x,y].join(' ')+')"';
  const staticDefs = `<defs>
    <linearGradient id="ga-base" x1="0" y1="0" x2="0.88" y2="1">
      <stop stop-color="#407c67"/><stop offset=".52" stop-color="#205848"/><stop offset="1" stop-color="#114437"/>
    </linearGradient>
    <linearGradient id="ga-steel" x1="0" y1="0" x2=".31" y2="1">
      <stop stop-color="#9db5ac"/><stop offset=".42" stop-color="#f3edd4"/><stop offset=".53" stop-color="#93b2ab"/><stop offset="1" stop-color="#577c75"/>
    </linearGradient>
    <linearGradient id="ga-gold" x1="0" y1="0" x2=".8" y2="1">
      <stop stop-color="#fff0aa"/><stop offset=".54" stop-color="#f7b445"/><stop offset="1" stop-color="#b87128"/>
    </linearGradient>
    <pattern id="ga-sockets" width="13" height="13" patternUnits="userSpaceOnUse">
      <circle cx="6.5" cy="6.5" r="3.3" fill="#1b5040"/><circle cx="6.5" cy="5.4" r="2.6" fill="#c6d9b3"/>
      <circle cx="6.4" cy="5.4" r="1.35" fill="#ebbe68"/>
    </pattern>
    <pattern id="ga-fins" width="7" height="13" patternUnits="userSpaceOnUse">
      <path d="M1 0V11" stroke="#c9e4c0" stroke-width="2.3"/><path d="M3.5 0V11" stroke="#456d5b" stroke-width="1.4"/>
    </pattern>
    <pattern id="ga-copper" width="7" height="13" patternUnits="userSpaceOnUse">
      <path d="M1 0V10" stroke="#e4bd72" stroke-width="2.4"/><path d="M4 0V10" stroke="#9b6f34" stroke-width="1"/>
    </pattern>
    <pattern id="ga-etch" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M0 8H28M8 0V28" stroke="#b6d7b9" fill="none" stroke-width=".6" opacity=".22"/>
      <circle cx="8" cy="8" r="1.3" fill="#bee3bf" opacity=".45"/>
    </pattern>
    <filter id="ga-shadow" x="-.2" y="-.4" width="1.5" height="2"><feGaussianBlur stdDeviation="7"/></filter>
  </defs>`;

  // World coordinates are top-view coordinates. A and B stay fixed to their
  // mounting holes throughout the camera's tilt and the rack of focus.
  function camera(t) {
    const a=mix(137/tile,1,t), c=mix(-145/tile,0,t);
    const b=mix(56/tile,0,t), d=mix(82/tile,1,t);
    const x=mix(397,508,t)-tile*(a+c/2),y=mix(169,184,t)-tile*(b+d/2);
    const project = ([u,v],h=0) => [x+a*u+c*v,y+b*u+d*v-h];
    const layer = (content,h=0) => group(content,matrix(a,b,c,d,x,y-h));
    return {project,layer,t,depth:mix(32,10,t)};
  }
  function cut(inset) {
    const x=-66+inset,y=-73+inset,X=442-inset,Y=261-inset,k=13;
    return [[x+k,y],[X-k,y],[X,y+k],[X,Y-k],[X-k,Y],[x+k,Y],[x,Y-k],[x,y+k]];
  }
  function packageBody(cam) {
    const {project:P,depth,layer,t}=cam;
    const outline=cut(0);
    let art=group(face(outline.map(q=>P(q,-depth-13)),'#668774'),'opacity=".28" filter="url(#ga-shadow)"');
    // Gull-wing leads fan out from each of the four edges. Both the landing
    // pad and the two folded parts follow the projection of the package.
    let leads='';
    for(const vertical of [true,false])for(const side of [-1,1]){
      const edge=vertical?(side===1?442:-66):(side===1?261:-73);
      const n=vertical?14:22;
      for(let i=0;i<n;i++){
        const u=(vertical?94:188)+(i-(n-1)/2)*21;
        const at=(s,w,z)=>P(vertical?[edge+s*side,u+w]:[u+w,edge+s*side],z);
        const slice=(s,z,ss,zz,fill)=>face([at(s,-4.7,z),at(ss,-4.7,zz),at(ss,4.7,zz),at(s,4.7,z)],fill,'#375f55',.85);
        const elbow=depth*.38;
        const reach=mix(24,side===-1?18:22,t);
        leads+=slice(0,-elbow,9,-elbow,'url(#ga-steel)')+slice(9,-elbow,13,-depth-2,'#648981')+
          slice(13,-depth-2,reach,-depth-2,'url(#ga-steel)')+line([at(13,-4.3,-depth-2),at(reach-1,-4.3,-depth-2)],'#fffbdf',1.4);
      }
    }
    art+=leads;
    for(const side of [1,2,3,4,5]){
      const q=outline[side],r=outline[side+1];
      const low=-depth;
      art+=face([P(q),P(r),P(r,low),P(q,low)],side===4?'#103d35':'#296051','#113f36',1.6);
      art+=line([P(q,low*.31),P(r,low*.31)],'#77a287',1.2)+line([P(q,low*.75),P(r,low*.75)],'#e0aa5c',1.35);
    }
    art+=layer(face(outline,'url(#ga-base)',ink,2.5)+face(cut(5),'none','#9cc7a4',1)+face(cut(12),'none','#a69f68',1.5));
    art+=layer(group(circuit,'opacity="'+fmt(mix(1,.5,t))+'"'));
    return art;
  }

  // Etched traces, pads and serial arrays are constant in local coordinates.
  // Build once so a lecture frame only needs to move their parent group.
  function etchedSilicon() {
    let etch=face(cut(14),'url(#ga-etch)');
    for(const [x,y] of [[-44,-51],[420,-51],[420,239],[-44,239]]){
      etch+=dot([x,y],8,'#0c3c33','#8abea4',1.5)+dot([x,y],5,'url(#ga-gold)',ink,1);
      etch+=line([[x-2.5,y+2.5],[x+2.5,y-2.5]],ink,1.4);
    }
    for(let i=0;i<8;i++){
      const y=-47+i*4.6;
      for(const sign of [1,-1]){
        const y1=sign===1?y:tile-y;
        const x1=42+i*14, x2=x1+10, x3=i*9+154;
        const points=[[x1,sign===1?-56:244],[x1,y1-sign*8],[x2,y1],[x3,y1],[x3+7,y1-7*sign]];
        etch+=line(points,i%3===0?'#d7b863':'#76a68a',1.5)+dot(points.at(-1),2.7,'#efc573');
        etch+=line(points.map(([x,y])=>[376-x,y]),'#80ae8f',1.25);
      }
    }
    for(const side of [-1,1]){
      const x=side<0?-47:423;
      for(let j=0;j<20;j++){
        const y=j*11-11;
        etch+=rect(x-4,y,10,5,'#ccae68',1.6,ink,.4);
        etch+=line([[x,y+2.5],[x-side*(15+j%3*3),y+2.5],[x-side*27,y-3]],'#74a98d',1.3);
      }
      for(let j=0;j<22;j++){
        const x2=-14+j*19;
        etch+=rect(x2,side<0?-58:235,9,11,'url(#ga-gold)',1.4,ink,.8);
      }
    }
    for(const offset of [0,188]){
      etch+=rect(offset+19,19,150,150,'#174b3e',8,'#709978',1.2);
      for(let j=0;j<10;j++){
        const y=35+j*13;
        etch+=line([[offset+23,y],[offset+41,y],[offset+48,y-6],[offset+94,y-6],[offset+99,y],[offset+164,y]],j%2?'#779c70':'#ae9e54',1.6);
      }
    }
    return etch;
  }
  const circuit=etchedSilicon();
  function blocks(cam) {
    const {project:P,layer,t}=cam;
    const modules=[
      [28,29,72,59,17,'#7db594','ga-fins'],[108,29,51,58,6,'#558572','ga-sockets'],
      [28,97,34,62,9,'#cf9851','ga-copper'],[70,97,89,62,22,'#5d9475','ga-fins'],
      [217,29,48,128,10,'#61a788','ga-sockets'],[273,29,74,38,18,'#81baa0','ga-fins'],
      [273,75,74,36,6,'#bd8f4b','ga-copper'],[273,119,74,39,16,'#67a68a','ga-fins']
    ];
    let art='';
    for(const [x,y,w,h,z,color,pattern] of modules){
      const height=z*(1-.86*t);
      const u=[x+w,y],v=[x+w,y+h],r=[x,y+h];
      art+=face([P(v),P(r),P(r,height),P(v,height)],'#174338',ink,1)+
        face([P(v),P(u),P(u,height),P(v,height)],'#336958',ink,1);
      art+=layer(rect(x,y,w,h,color,2.5,ink,1.8)+rect(x+3,y+3,w-6,h-6,'none','#d4edd1',.8)+
        rect(x+6,y+6,w-12,h-12,'url(#'+pattern+')',1),height);
    }
    return group(art,'opacity="'+fmt(1-t*.67)+'"');
  }

  function atDistance(points,n){
    const i=Math.min(2,Math.floor(n));
    return between(points[i],points[i+1],n-i);
  }
  function pathPart(points,n) {
    return [...points.slice(0,Math.ceil(n)),atDistance(points,n)];
  }
  function terminal(p,name,cam,picked) {
    const [x,y]=p, tilt=1-cam.t, ry=16-tilt*6.2;
    let pad=oval([x,y+3],19,ry+1,'#103e36',ink,2)+oval(p,18,ry,'url(#ga-gold)',ink,1.9);
    pad+=oval([x,y-1],11,ry*.58,'#e6a445','#fff3bd',1.7);
    const top=y-tilt*39;
    if(tilt>.01){
      pad+=line([[x,y],[x,top]],ink,8)+line([[x,y],[x,top]],'#facc73',4);
    }
    if(picked)pad+=dot([x,top],26,'none','#ffcf78',2.4)+dot([x,top],30,'none','#fff5c6',1.2);
    pad+=dot([x,top+1],19,ink,'#e6ba73',1.2)+dot([x,top-1],18,paper,ink,2);
    pad+=text(x,top+6,name,20,ink,800,'middle');
    return pad;
  }
  function signalTrace(points,coverage,color) {
    if(coverage<=0)return '';
    const path=pathPart(points,coverage), tip=path.at(-1);
    const channel=line(path,ink,15)+line(path,color,10)+line(path,'#fff8cc',2.2);
    return channel+dot(tip,7,paper,color,3);
  }
  function pencil(tip) {
    return group(face([[0,0],[-5,-12],[5,-12]],paper,ink,1.3)+
      face([[0,0],[-2,-5],[2,-5]],ink)+rect(-5,-43,10,31,'url(#ga-gold)',1,ink,1.4)+
      line([[-2,-14],[-2,-41]],'#fff1aa',1.5)+rect(-5,-48,10,6,'url(#ga-steel)',1,ink,1.2)+
      rect(-5,-56,10,8,'#fb8f70',2,ink,1.4),
      'transform="translate('+xy(tip)+') rotate(-33)" pointer-events="none"');
  }
  function dragPreview(m,cam){
    const target=m.grab.cursor,[x,y]=target;
    let hint='';
    if(m.sketch&&m.step===1){
      // The ghost stays on a legal axis even when the pencil moves diagonally.
      const [ax,ay]=cam.project(pins.A);
      const dx=clamp((x-ax)/(tile*2)),dy=clamp((ay-y)/tile);
      const end=dx>dy ? [ax+2*tile*dx,ay] : [ax,ay-dy*tile];
      hint=line([[ax,ay],end],paper,3.5,'stroke-dasharray="6 5"');
    }
    if(m.sketch&&m.step===2){
      const end=cam.project(pins.B),start=cam.project(pins[m.pattern]);
      hint=line([start,end],paper,3.5,'stroke-dasharray="6 6"');
    }
    if(!m.sketch||m.step===3){
      const alt=m.pattern==='VH'?'HV':'VH';
      hint=line(routes[alt].map(p=>cam.project(p)),paper,3.5,'stroke-dasharray="6 7"');
    }
    if(x>=41&&x<=777&&y>=61&&y<=376)hint+=dot(target,6,paper,ink,2)+pencil(target);
    return group(hint,'pointer-events="none"');
  }
  // Read the completed edges a second time with the narrator. This pass only
  // annotates the selected path, so it cannot place an extra reservation.
  function inspection(m,ctx,z,active){
    if(ctx.lab || ctx.demo)return '';
    const p=m.flow, beat=m.beat;
    const reveal=(body,start,stop)=>group(body,'opacity="'+fmt(ease(p,start,start+.04)*(1-ease(p,stop-.04,stop)))+'"');
    const markers=(s,end,nodes=false)=>{
      let art='';
      const amount=nodes?active.length:z.current.length;
      for(let i=0;i<amount;i++){
        const a=active[i],b=active[i+1];
        const [x,y]=nodes?a:between(a,b,.5);
        const label=nodes?[x+(x===696?-31:31),y+(y===90?31:-31)]:a[0]===b[0]?[x+(x===696?-30:30),y]:[x,y+(y===90?32:-32)];
        const start=s+(end-s-.16)*i/amount;
        const [lx,ly]=label;
        const stroke=nodes?'#a0d2d4':'#ffe8ae';
        const ring=nodes?dot([x,y],23,'none',stroke,2.2):line([a,b],stroke,3);
        const badge=dot(label,14,ink,stroke,2)+text(lx,ly+6,i+1,17,paper,680,'middle');
        art+=reveal(ring+line([[x,y],label],stroke,1.5)+badge,start,end);
      }
      return art;
    };
    let out='';
    if(beat===2)out+=markers(.45,.69)+markers(.68,.93,true);
    if(beat===3)out+=markers(.47,.69);
    if(beat===10)out+=markers(.25,.46);
    if(beat===9&&m.pattern==='HVH'&&z.length===3){
      const label=ctx.lang==='zh'?'两次转弯 · 三格':'2 bends · 3 steps';
      out+=rect(526,169,156,33,ink,7,'#a9ead3',1.4)+text(604,191,label,17,paper,640,'middle');
    }
    // The slit in the inspection lens always traverses an actually used edge.
    const scans={0:[.81,1],1:[.91,1],2:[.91,1],3:[.7,1],4:[.58,.98],5:[.18,.58],6:[.43,.91],7:[.73,.98],8:[.74,.99],9:[.14,.48],10:[.47,.95]};
    const [start,stop]=scans[beat]||[0,0];
    if(p>start&&p<stop){
      const leg=beat===5?[[508,278],[696,278]]:beat===6?active.slice(1,3):active;
      const u=(p-start)/(stop-start);
      const q=u*(leg.length-1),i=Math.floor(q);
      const at=between(leg[i],leg[i+1],q-i);
      const lens=dot(at,12,'none',paper,1.8)+dot(at,6,ink,paper,2.2);
      const tick=t=>between(leg[i],leg[i+1],clamp(q-i+t));
      out+=reveal(line([tick(-.1),tick(.1)],paper,3.5)+lens,start,stop);
    }
    if(beat===10&&p>.57){
      const valid=z.length===3&&z.overflow===0;
      const names=ctx.lang==='zh'?['走线','长度','溢出']:['Route','Length','Overflow'];
      const fields=[m.pattern,z.length,z.overflow].map((v,i)=>
        text(406+i*82,176,names[i],16,'#baebd1',560,'middle')+text(406+i*82,203,v,22,paper,710,'middle'));
      const bar=rect(365,148,286,72,ink,10,valid?'#a9ead3':'#ed9583',2)+fields.join('')+
        (valid?line([[610,184],[618,192],[633,175]],teal,4):'');
      out+=reveal(bar,.57,1.045);
    }
    return group(out,'pointer-events="none"');
  }
  function routeMap(m,ctx,cam,z) {
    const {project:P,t}=cam;
    const pts=name=>routes[name].map(p=>P(p));
    const H=pts('HV'),V=pts('VH'),middle=[H[1],V[2]];
    const active=pts(m.pattern), color=m.pattern==='HV'?brass:teal;
    const intro=1-ease(t,.22,.9),sketch=m.sketch&&m.step<3;
    const preview=ctx.demo;
    const demand=m.beat>=5||m.base!=='none';
    let art='';
    for(const path of [H,V,middle]){
      art+=line(path,'#0e3c33',20)+line(path,'#6c9b84',15)+line(path,'#30604e',11);
    }
    if(!sketch&&!demand){
      art+=group(line(H,brass,9)+line(H,'#fff8cc',2)+line(V,teal,9)+line(V,'#cffdee',2),'opacity="'+fmt(intro)+'"');
      const alt=m.pattern==='HV'?V:H;
      art+=group(line(alt,m.pattern==='HV'?'#86cbbf':'#f6cb77',4,'stroke-dasharray="9 9"'),'opacity="'+fmt(1-intro)+'"');
    }
    for(const [location,axis] of [['top',V],['bottom',H]]){
      if(m.base!==location&&m.base!=='both')continue;
      const segment=axis.slice(1,3);
      const yy=location==='top'?-10:10;
      const reserved=segment.map(([x,y])=>[x,y+yy]);
      art+=line(reserved,ink,9)+line(reserved,'#aad3ee',5);
      art+=dot(reserved[0],4.2,slate,paper,1.3)+dot(reserved[1],4.2,slate,paper,1.3);
    }
    art+=signalTrace(active,m.coverage,color);
    for(const p of middle){
      art+=dot(p,7,'#0f433b','#e1eada',1.7)+dot(p,3,'#e2ddab');
    }
    if(intro>0){
      const time=ctx.progress||0;
      for(const [points,phase] of [[H,.43],[V,.73]]){
        const p=atDistance(points,3*((time*3.4+phase)%1));
        art+=group(dot(p,12,'#fffed4','none')+dot(p,5,paper,ink,1.3),'opacity="'+fmt(intro*.65)+'"');
      }
    }
    for(const [key,where] of [['HV',H[2]],['VH',V[1]]]){
      const selected=m.pattern===key&&m.coverage>0;
      const goal=ctx.lab&&(sketch?m.step===1:!selected);
      const rim=key==='HV'?brass:teal;
      art+=dot(where,goal?14:10,selected||intro>.5?rim:'#173e35',rim,2.5);
      art+=dot(where,4,selected||intro>.5?ink:paper);
      if(goal)art+=svg('circle','cx="'+where[0]+'" cy="'+where[1]+'" r="21" fill="none" stroke="'+paper+'" stroke-width="2" stroke-dasharray="5 5"');
    }
    if(m.exercise==='detour'){
      const mid=P(pins.HVH);
      if(m.pattern!=='HVH')art+=line(middle,'#fff0b9',3.5,'stroke-dasharray="6 8"');
      art+=dot(mid,15,ink,paper,2)+line([[mid[0],mid[1]-7],[mid[0],mid[1]+7]],teal,3.2);
      art+=line([[mid[0]-5,mid[1]-3],[mid[0],mid[1]-8],[mid[0]+5,mid[1]-3]],teal,3);
    }
    if(preview){
      const suggestion=m.exercise==='detour'?'HVH':sketch?(m.step===2?m.pattern:'VH'):(m.pattern==='HV'?'VH':'HV');
      const route=pts(suggestion);
      const demo=sketch?(m.step===2?route.slice(m.pattern==='HV'?2:1):route.slice(0,2)):route;
      art+=line(demo,'#123f36',8)+line(demo,paper,4,'stroke-dasharray="10 7"');
    }
    if(m.grab?.cursor)art+=dragPreview(m,cam);
    else if(!ctx.lab&&m.beat===1&&m.coverage>.18&&m.coverage<2.88)
      art+=pencil(atDistance(active,m.coverage));
    if(demand)art+=reservations(m,z,H,V,ctx);
    art+=inspection(m,ctx,z,active);
    for(const name of ['A','B']){
      const goal=sketch&&m.step===(name==='A'?0:2);
      art+=terminal(P(pins[name]),name,cam,goal);
    }
    if(ctx.probe!=null&&z.length){
      // Audit the occupied edges in order. A capacity conflict stops the probe,
      // not the electrical signal (global routing does not model conductivity).
      const blocked=z.current.findIndex(e=>z.usage[e.key]>1);
      const limit=blocked<0?z.length:blocked+.5;
      const k=limit*Math.min(1,ctx.probe*1.27);
      const tip=atDistance(active,k), blockedNow=blocked>=0&&k>=limit;
      const c=blockedNow?'#ff7853':'#e1ffab';
      const pulse=22+8*Math.sin(ctx.probe*16);
      const ribbon=pathPart(active,Math.max(.12,k));
      ribbon[0]=atDistance(active,.118);
      let scan=line(ribbon,paper,4,'stroke-dasharray="7 6"');
      scan+=dot(tip,pulse,'none',c,2.5)+dot(tip,11,ink,c,2)+dot(tip,6,c);
      if(blockedNow)scan+=text(tip[0],tip[1]+6,'!',20,ink,780,'middle');
      if(k>=.12&&k<2.89)art+=group(scan,'pointer-events="none"');
    }
    if(intro>0)for(const key of ['HV','VH']){
      art+=group(line(pts(key),'transparent',24),'data-hit="'+key+'" style="cursor:pointer"');
    }
    for(const [key,q] of Object.entries(pins)){
      if(key==='HVH'&&m.exercise!=='detour')continue;
      const p=P(q),marker=[p[0],p[1]-39*(1-t)];
      const hit=key==='HVH'?line(middle,'transparent',48):dot(p,31,'transparent')+(['A','B'].includes(key)?dot(marker,30,'transparent'):'');
      art+=group(hit,'data-hit="'+key+'" style="cursor:grab;touch-action:none"');
    }
    return art;
  }
  function reservations(m,z,H,V,ctx) {
    let art='';
    for(const [name,path,k,sgn] of [['bottom',H,'1,0|2,0',1],['top',V,'0,1|1,1',-1]]){
      if(m.base!==name&&m.base!=='both')continue;
      const a=path[1],b=path[2],mid=between(a,b,.5), count=z.usage[k],spill=count>1;
      if(spill)art+=line([a,b],red,14)+line([a,b],'#ff9472',3,'stroke-dasharray="5 7"');
      const cx=mid[0],cy=mid[1]+39*sgn;
      art+=line([mid,[cx,cy]],spill?'#ffe5cf':'#ceebfd',1.7);
      art+=rect(cx-34,cy-16,68,32,spill?red:'#e8f3fb',8,spill?'#ffdfd0':'#b1d7ed',1.5);
      art+=text(cx,cy+6,count+' / 1',18,spill?paper:ink,770,'middle');
      if(!ctx.lab&&[5,6].includes(m.beat)&&m.flow>.48&&m.flow<.94){
        const spread=ease(m.flow,.48,.69), alpha=ease(m.flow,.48,.56)*(1-ease(m.flow,.85,.94));
        const pivot=[cx,mid[1]-sgn*108],l=[cx-29-spread*62,mid[1]-sgn*13],r=[cx+29+spread*62,mid[1]-sgn*13];
        const bar=[between(pivot,l,.6),between(pivot,r,.6)];
        art+=group(line(bar,ink,6)+line(bar,'#c4934f',3)+line([l,pivot,r],ink,9)+line([l,pivot,r],'#efc16c',5)+
          dot(pivot,12,'url(#ga-gold)',ink,2)+dot(pivot,4,ink),'opacity="'+fmt(alpha)+'"');
      }
    }
    return art;
  }
  function opening(lang){
    const zh=lang==='zh';
    const lineA=[[30,66],[175,66],[264,110]], lineB=[[772,321],[660,321],[584,293],[514,239]];
    let out=line(lineA,paper,3)+line(lineB,paper,3)+line(lineA,'#295e51',1.25)+line(lineB,'#295e51',1.25);
    out+=dot(lineA.at(-1),4,teal,ink,1.4)+dot(lineB.at(-1),4,brass,ink,1.4);
    out+=text(30,31,'VH',23,ink,780)+text(30,54,zh?'先竖后横':'Vertical first',17,ink,550);
    out+=text(772,350,'HV',23,ink,780,'end')+text(772,373,zh?'先横后竖':'Horizontal first',17,ink,550,'end');
    out+=line([[75,29],[75,16],[98,16]],'#16897d',4)+line([[701,349],[724,349],[724,337]],'#c18027',4);
    return out;
  }
  const resourceCount=(z,k)=>z.usage[k];
  function measurements(m,ctx,z) {
    const zh=ctx.lang==='zh',tr=(en,cn)=>zh?cn:en;
    const demand=m.beat>=5||m.base!=='none';
    const value=demand?z.overflow:z.length;
    const hue=demand&&value>0?red:ink;
    const H=z.current.filter(e=>e.a[1]===e.b[1]).length, V=z.length-H;
    if(ctx.compact){
      const labels=demand?[tr('Upper','上方边'),tr('Lower','下方边'),tr('Steps','路径长度'),tr('Overflow','总溢出')]:
        [tr('Horizontal','横走'),tr('Vertical','竖走'),tr('Route','顺序'),tr('Steps','长度')];
      const stats=demand?[z.usage['0,1|1,1']+' / 1',z.usage['1,0|2,0']+' / 1',z.length,z.overflow]:
        [H,V,m.sketch&&m.step<2?'—':m.pattern,z.length];
      let bar=rect(239,396,534,92,'#e6efe1',12);
      for(let i=0;i<4;i++){
        const x=307+133*i;
        if(i)bar+=line([[x-66,414],[x-66,470]],'#b1c4b7',1.4);
        bar+=text(x,427,labels[i],19,ink,570,'middle')+text(x,466,stats[i],28,i===3?hue:ink,720,'middle');
      }
      return bar;
    }
    let out=text(30,58,demand?tr('Overflow','总溢出'):tr('Path length','路径长度'),19,ink,650);
    out+=text(26,139,String(value),80,hue,670);
    out+=text(91,134,demand?tr(value===1?'excess slot':'excess slots','超额需求'):tr(value===1?'edge':'edges','格'),17,hue,530);
    out+=line([[30,163],[205,163]],'#a7bba8',1.2);
    const data=demand?[[tr('Upper','上方边'),resourceCount(z,'0,1|1,1')],[tr('Lower','下方边'),resourceCount(z,'1,0|2,0')]]:
      [[tr('Horizontal','横向'),H],[tr('Vertical','纵向'),V]];
    data.forEach(([name,n],i)=>{
      const y=196+i*52;
      out+=text(30,y,name,17,ink,570)+text(205,y,String(n)+(demand?' / 1':''),19,demand&&n>1?red:ink,720,'end');
      const max=demand?2:3;
      for(let j=0;j<max;j++){
        const w=(175-(max-1)*5)/max;
        const color=demand?(j===1?red:slate):(i===0?'#ca892f':'#168f80');
        out+=rect(30+j*(w+5),y+11,w,6,j<n?color:'#d3dfd4',3);
      }
    });
    out+=line([[30,286],[205,286]],'#a7bba8',1.2);
    if(demand){
      out+=text(30,319,tr('Length','路径长度'),17,ink,570)+text(205,319,String(z.length),20,ink,750,'end');
      out+=line([[31,347],[54,347]],slate,4)+text(64,353,tr('Earlier net','原有网络'),16,ink,540);
    }else{
      const pattern=m.sketch&&m.step<2?'—':m.pattern;
      out+=text(30,319,tr('Route','走线顺序'),17,ink,570)+text(205,319,pattern,20,ink,740,'end');
      if(m.beat<3 && z.length<3){
        const [col,row]=z.current.at(-1)?.b||[0,0];
        out+=text(30,353,tr('Grid point','当前格点'),17,ink,570)+text(205,353,'('+col+', '+row+')',18,ink,680,'end');
      }else{
        out+=text(30,353,tr('Minimum','最短长度'),17,ink,570)+text(205,353,'2 + 1 = 3',18,ink,680,'end');
      }
    }
    return out;
  }
  function coordinates(m,ctx) {
    const demand=m.beat>=5||m.base!=='none';
    let out='';
    for(let x=0;x<3;x++){
      out+=text(320+188*x,327,String(x),17,paper,640,'middle');
    }
    for(let y=0;y<2;y++)out+=text(278,284-188*y,String(y),17,paper,640,'middle');
    if(!demand){
      out+=text(320,55,'(0, 1)',16,'#e6f6dd',600,'middle')+text(696,55,'(2, 1)',16,'#e6f6dd',600,'middle');
    }
    if(m.beat===4&&!ctx.lab){
      const dx=ease(m.flow,.1,.27),dy=ease(m.flow,.25,.42);
      if(dx)out+=line([[320,227],[320,241],[320+376*dx,241],[320+376*dx,227]],paper,1.6);
      if(dx===1)out+=rect(467,225,82,30,ink,6)+text(508,246,'Δx = 2',17,paper,630,'middle');
      if(dy)out+=line([[650,278],[663,278],[663,278-188*dy],[650,278-188*dy]],paper,1.6);
      if(dy===1)out+=rect(615,168,80,30,ink,6)+text(655,189,'Δy = 1',17,paper,640,'middle');
    }
    return group(out,'pointer-events="none"');
  }
  let planView='';
  function draw(m,ctx={}) {
    const t=m.beat===0&&!ctx.lab?ease(m.flow,.25,.46):1;
    const cam=camera(t),z=window.LESSON.metrics(m);
    const overlay=t>.76?group(measurements(m,ctx,z)+coordinates(m,ctx),'opacity="'+fmt(ease(t,.76,1))+'"'):'';
    const intro=t<.36?group(opening(ctx.lang),'pointer-events="none" opacity="'+fmt(1-ease(t,0,.36))+'"'):'';
    const substrate=t===1?(planView||=packageBody(cam)+blocks(cam)):packageBody(cam)+blocks(cam);
    return staticDefs+group(substrate+routeMap(m,ctx,cam,z)+intro+overlay,
      'stroke-linecap="round" stroke-linejoin="round"');
  }
  function pointer(m,e,lang) {
    if(m.exercise==='detour' && e.phase==='down' && (e.hit==='A'||e.hit==='B'))return null;
    if(m.exercise==='detour' && e.hit==='HVH'&&e.phase==='down')
      return window.LESSON.change(m,'action','HVH');
    const centre=Math.hypot(e.x-508,e.y-184)<47;
    if(m.exercise==='detour'&&e.phase==='up'&&centre&&m.grab)
      return window.LESSON.change(m,'action','HVH');
    // The baseline solver owns snapping, permissible sketch stages and grading.
    // Coordinates travel back through the inverse plan transform before dispatch.
    const point={...e,x:114+(e.x-320)*166/tile,y:332+(e.y-278)*166/tile};
    const next=window.LESSON.pointer(m,point,lang);
    if(e.phase==='move'&&m.grab){
      return {...(next||m),grab:{...m.grab,cursor:[e.x,e.y]}};
    }
    return next;
  }
  function view(m,ctx) {
    if(!ctx.compact)return '0 0 800 400';
    const k=m.beat===0&&!ctx.lab?ease(m.flow,.25,.46):1;
    return [218*k,0,800-218*k,400+100*k].join(' ');
  }
  window.plate={draw,pointer,view};
})();
