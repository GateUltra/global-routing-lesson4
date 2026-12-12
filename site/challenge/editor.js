import {eq,elbow,pathText,scriptText,execute,measure,search,pair} from './engine.js';
export function scaffold(net){
 return 'select_net '+net.id+'\nroute_path {{'+net.a.join(' ')+'} ';
}
function options(s,code,at,t){
 const before=code.slice(0,at),line=before.slice(before.lastIndexOf('\n')+1);
 const start=at-line.length,stop=code.indexOf('\n',at);
 const picked=[...before.slice(0,start).matchAll(/^select_net\s+(\S+)\s*$/gm)].at(-1)?.[1];
 const n=s.m.nets.find(v=>v.id===picked)||s.net;
 const base={...s.routes};delete base[n.id];
 const ledger=measure(s.m,base).ledger;
 const bag=[];
 const add=(str,annotation,route=null)=>{
   if(line.trim()===str||bag.some(v=>v.str===str))return;
   let busy=false;
   if(route){
     const result=measure(s.m,{...base,[n.id]:route});
     const conflicts=result.conflicts.filter(([,owners])=>owners.includes(n.id)).length;
     busy=conflicts>0;
     annotation=(route.length-1)+t(' steps · ',' 格 · ')+(busy?t(conflicts+' busy',conflicts+' 处冲突'):t('free','空闲'));
   }
   bag.push({str,annotation,route,busy,start,stop:stop===-1?code.length:stop});
 };
 const l=line.trimStart();
 const cmd=l.split(' ')[0];
 if('select_net'.startsWith(cmd))for(const net of [s.net,...s.m.nets]){
   const target='select_net '+net.id;
   if(target.startsWith(l))add(target,net.name+' · '+pair(net.a)+' → '+pair(net.b));
 }
 if('route_path'.startsWith(cmd)){
   let via=[...l.matchAll(/\{\s*(\d+)\s+(\d+)\s*\}/g)].map(v=>[+v[1],+v[2]]);
   if(via.length&&eq(via[0],n.a)&&!eq(via.at(-1),n.b)&&via.every(([x,y])=>x<12&&y<10)){
     const rest=search(n,ledger,via.at(-1),via.slice(0,-1));
     if(rest){
       const template='route_path {'+via.map(p=>'{'+p.join(' ')+'}').join(' ')+' '+pathText(rest).replace(/^route_path \{\{[^}]+\}\s*/,'');
       try{
         const proposal=execute(template,s.m,s.routes,n,'en').routes[n.id];
         add(template,t('Continue this path','从当前点补到终点'),proposal);
       }catch{}
     }
   }
   for(const order of ['HV','VH']){
     const p=elbow(n.a,n.b,order);
     if(!via.length||pathText(p).startsWith(l))add(pathText(p),order+' · '+pair(n.b),p);
   }
 }
 if('route_pattern'.startsWith(cmd))for(const order of ['HV','VH']){
   if(('route_pattern '+order).startsWith(l))add('route_pattern '+order,t('One bend','单拐走线'),elbow(n.a,n.b,order));
 }
 if('check_overflow'.startsWith(l))add('check_overflow',t('Read the edge ledger','检查每条边的用量'));
 if('rip_up'.startsWith(l))add('rip_up',t('Remove the selected route','拆除选中路线'));
 if(!l&&before.includes('route_'))bag.sort((a,b)=>Number(b.str==='check_overflow')-Number(a.str==='check_overflow'));
 return bag.slice(0,4);
}
export function hookEditor($,s,t,run,draw){
 const el=$('code'),menu=$('candidates');
 let choices=[],k=0;
 const hide=()=>{choices=[];menu.replaceChildren();s.mark=null;draw()};
 function accept(i){
   const o=choices[i];if(!o)return;
   el.setRangeText(o.str,o.start,o.stop,'end');
   el.focus();s.code=el.value;hide();$('console').textContent=t('Inserted. Run to test the route.','已补全。运行脚本来检验这条路线。');
 }
 function show(){
   for(const [j,btn] of [...menu.children].entries())btn.setAttribute('aria-pressed',String(j===k));
   s.mark=choices[k]?.route||null;draw();
 }
 function suggest(){
   choices=options(s,el.value,el.selectionStart,t);k=0;menu.replaceChildren();
   choices.forEach((o,i)=>{
     const entry=document.createElement('button'),name=document.createElement('code'),note=document.createElement('small');
     name.textContent=o.str;note.textContent=o.annotation;entry.toggleAttribute('data-busy',o.busy);entry.append(name,note);
     entry.onpointerenter=()=>{k=i;show()};
     entry.onmousedown=e=>e.preventDefault();entry.onclick=()=>accept(i);menu.append(entry);
   });
   show();
 }
 function reset(){
   el.value=s.code??scaffold(s.net);s.code=el.value;
   el.selectionStart=el.selectionEnd=el.value.length;
   $('console').textContent=t('Tab completes a line. Ctrl + Enter runs it.','Tab 补全当前行，Ctrl + Enter 运行。');
   if(s.mode==='tcl')suggest();
 }
 el.oninput=()=>{s.code=el.value;suggest()};
 el.onclick=suggest;
 el.onkeydown=e=>{
   if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run();return}
   if(e.key==='Escape'){hide();return}
   if(!choices.length||e.shiftKey)return;
   if(e.key==='Tab'){e.preventDefault();accept(k)}
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();k=(k+choices.length+(e.key==='ArrowDown'?1:-1))%choices.length;show()}
 };
 $('fill').onclick=()=>{el.focus();if(!choices.length)suggest();if(choices.length)accept(k)};
 $('starter').onclick=()=>{s.code=scaffold(s.net);reset();el.focus()};
 $('run').onclick=run;
 return {reset,hide,suggest};
}
