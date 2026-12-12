import {icon,vignette} from './figures.js';
import {captionClock} from './caption-clock.js';

const $=id=>document.getElementById(id), all=q=>document.querySelectorAll(q);
const param=new URLSearchParams(location.search);
const course='gr',dr=false;
const root=new URL('./'+course+'/',location.href);
const media=name=>new URL(name,root).href;
const url=(code,l)=>'?lesson='+code+'&lang='+l;
const store=(key,v)=>{try{const k='atelier.'+key;if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
let lang=(param.get('lang')||store('locale'))==='zh'?'zh':'en';
const t=(en,zh)=>lang==='zh'?zh:en;
const dictionary={
 back:['Back to class','返回课堂'],close:['Close','关闭'],complete:['LESSON 04   /   COMPLETE','第 04 节   /   学习完成'],next:['Ready for a whole chip?','试试整块芯片？'],hard:['Try a harder design','试试更难的'],challenge:['Routing challenge','芯片布线挑战'],again:['Replay','重看'],success:['Correct · Resuming after feedback','答对了 · 点评后继续'],stay:['Stay here','留在这里'],
 trace:['Trace','追踪'],
 lesson:['Classroom','课堂'],practice:['Practice','练习'],notes:['Notes','笔记'],switcher:['Lessons','课程'],
 pauses:['Pause for activities','遇到实验时暂停'],enlarge:['Focus mode (F)','专注模式 (F)'],undo:['Undo','撤销'],reset:['Reset experiment','重置实验'],
 before:['Before','操作前'],hint:['Hint','提示'],read:['Hear feedback','听取点评'],play:['Play','播放'],rewind:['Back 10 seconds','退回 10 秒'],
 timeline:['Playback position','播放位置'],mute:['Mute','静音'],rate:['Playback speed','播放速度'],cc:['Captions','字幕'],voices:['Narration','配音'],
 chapters:['Chapters','章节'],script:['Transcript','讲稿'],experiment:['Practical challenge','动手挑战'],open:['Try on the board','上工作台试试'],
 model:['Model assumptions','模型假设'],resources:['Course references','课程参考'],film:['Original films','原版视频'],previous:['These MP4s show the previous edition. The live experiments and new drawings run in the classroom.','以下 MP4 来自上一版。新版插图与互动实验请在课堂中体验。'],guides:['Meet your guides','认识讲解者']
};
const tasks={
 draw:['Draw a route','画出一条路线'],repair:['Clear the overflow','消除溢出'],bound:['Try a second bend','多拐一个弯'],
 lift:['Lift the top layer','拉开金属层'],seat:['Place the via','放置通孔'],reroute:['Reconnect the net','重新接通']
};
const tips={
 draw:['Start at A. Visit the upper left or the lower right corner, then finish at B.','从 A 出发，经左上角或右下角，到 B 收笔。'],
 repair:['The bottom edge is occupied. Choose the upper left bend to leave it free.','下边已有预约。试试左上角，让出下方通道。'],
 bound:['Trace the vertical edge in the middle. Can you use one horizontal edge on either side of it?','试试中间的竖边。能否在两端各接一段横线？'],
 lift:['Slide the gold handle up along the scale on the right. The column and row stay fixed.','沿右侧标尺向上拉动金色把手，观察不变的行和列。'],
 seat:['Follow the blue row to column 5. Place the copper via at (5, 1).','沿蓝线找到第 5 列，把通孔放到 (5, 1)。'],
 reroute:['Choose VH. Look for the bend at column 1 and row 4, then move the copper via there.','选择 VH，再把铜柱移到第 1 列、第 4 行的拐点。']
};
const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const pad=i=>String(i).padStart(2,'0');
const clamp=n=>Math.max(0,Math.min(1,n));
const ramp=(p,a,b)=>{const u=clamp((p-a)/(b-a));return u*u*(3-2*u)};
function label(id,text){$(id).title=text;$(id).setAttribute('aria-label',text)}
function setIcon(id,key){const i=$(id).querySelector('i');if(i.dataset.icon!==key){i.dataset.icon=key;i.innerHTML=icon(key)}}
function press(id,v){$(id).setAttribute('aria-pressed',String(v))}
function showError(e){console.error(e);$('mediaError').hidden=false;$('mediaError').textContent=t('Could not load this lesson. Open START_PREVIEW.cmd and retry.','课程加载失败，请用 START_PREVIEW.cmd 启动并重试。')+' '+e.message}
window.addEventListener('unhandledrejection',event=>showError(event.reason));
for(const item of all('[data-icon]'))item.innerHTML=icon(item.dataset.icon);
for(const file of ['cues','lesson','mentor-lines','cast','plate'])await import(media(file+'.js'));
const {LESSON:L,COURSE_CAST:cast,MENTOR:mentor,plate}=window;
const cues=L.cues,chapters=cues.flatMap((c,i)=>c.chapter.en===cues[i-1]?.chapter.en?[]:[i]);
const ops=cues.flatMap((c,i)=>L.operations[c.id]?[{...L.operations[c.id],i,id:c.id}]:[]);
const tracks=(await(await fetch(media('media/manifest.json'))).json()).tracks;
for(const tr of tracks){
 tr.root=root;let total=0;tr.offsets=tr.durations.map(d=>{const start=total;total+=d;return start});
}
const audio=new Audio(),reply=new Audio();
audio.preload='auto';
const voices={gb:['British English','英式英语'],us:['American English','美式英语'],in:['Indian English','印度英语'],zh:['Mandarin','普通话']};
const captions={en:['English','English'],zh:['简体中文','简体中文'],fr:['Français','Français'],de:['Deutsch','Deutsch'],es:['Español','Español'],ja:['日本語','日本語'],ko:['한국어','한국어'],off:['Off','关闭']};
let explicitCC=store('caption'),cc=Object.hasOwn(captions,explicitCC)?explicitCC:lang,rate=1,track,speech,subs,frame=0,last=0,lab=null,drag=null,revision=0;
let page='lesson',lineId='',sceneId=-1,portraitId='',oldChapter=-1;
const seen=new Set(),finished=new Set(),answers=new Map();
const duration=()=>track.duration;
const time=(i,p=0)=>track.offsets[i]+p*track.durations[i];
const locate=sec=>{const i=Math.max(0,track.offsets.findLastIndex(a=>a<=sec));return {i,p:clamp((sec-time(i))/track.durations[i])}};
const jumpFor=(i,j)=>speech.groups[i][j].start;
const sentenceEnd=(rows,i,j)=>rows.groups[i][j+1]?.start??time(i,1);
const version=name=>t(...voices[name]);
const position=()=>lab?.sec??audio.currentTime;
const remember=()=>store('solved.'+course,JSON.stringify([...finished]));
try{for(const id of JSON.parse(store('solved.'+course)||'[]'))if(tasks[id])finished.add(id)}catch{}
$('interactive').checked=store('pauses')!=='off';
function makeMenu(id,items,current,apply){
 $(id).replaceChildren();
 for(const [k,v] of Object.entries(items)){
   const button=document.createElement('button');
   button.className=k===current?'picked':'';
   button.textContent=Array.isArray(v)?t(...v):v;
   if(k===current)button.insertAdjacentHTML('beforeend',icon('check'));
   button.onclick=()=>{closeMenus();apply(k)};
   $(id).append(button);
 }
}
function closeMenus(){
 for(const el of all('.picker>button')){el.setAttribute('aria-expanded','false');$(el.getAttribute('aria-controls')).hidden=true}
}
for(const el of all('.picker>button'))el.onclick=()=>{
 const menu=$(el.getAttribute('aria-controls')),opening=menu.hidden;
 closeMenus();menu.hidden=!opening;el.setAttribute('aria-expanded',String(opening));
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.picker'))closeMenus()});
function menus(){
 $('voice').querySelector('span').textContent=lang==='zh'?version(track.id):({gb:'UK',us:'US',in:'India',zh:'中文'})[track.id];
 label('voice',t('Narration','配音')+' · '+version(track.id));
 $('speed').textContent=rate+'×';
 $('cc').classList.toggle('off',cc==='off');
 makeMenu('rateMenu',Object.fromEntries([.5,.75,1,1.25,1.5,1.75,2].map(r=>['x'+r,r+'×'])), 'x'+rate,v=>{rate=Number(v.slice(1));audio.playbackRate=reply.playbackRate=rate;menus()});
 makeMenu('captionMenu',captions,cc,v=>{store('caption',v);explicitCC=v;switchAudio(track.id,v,lang)});
 makeMenu('voiceMenu',voices,track.id,v=>switchAudio(v,cc,lang));
}
function sidebar(){
 $('chapterList').innerHTML=chapters.map((i,n)=>`<button class="chapter" data-i="${i}">${vignette(dr,n)}<span class="chapInfo"><span class="number">${t('Chapter '+pad(n+1),'第 '+pad(n+1)+' 章')}</span><strong>${cues[i].chapter[lang]}</strong></span><span class="stamp">${stamp(time(i))}</span></button>`).join('');
 for(const el of all('.chapter'))el.onclick=()=>seek(time(+el.dataset.i));
 const script=subs||speech;
 $('transcript').innerHTML=script.groups.map((rows,i)=>rows.map((row,j)=>`<button class="line" id="line-${i}-${j}"><span class="stamp">${stamp(row.start)}</span><span></span></button>`).join('')).join('');
 script.groups.forEach((rows,i)=>rows.forEach((row,j)=>{
   const el=$('line-'+i+'-'+j);el.lastElementChild.textContent=row.text;el.onclick=()=>seek(row.start);
 }));
 $('ticks').innerHTML=ops.map(op=>`<span style="left:${op.sec/duration()*100}%" title="${stamp(op.sec)} · ${t(...tasks[op.id])}"></span>`).join('');
 all('#ticks span').forEach((el,n)=>el.onclick=()=>openOp(ops[n],false));
 $('experiments').innerHTML=ops.map(op=>`<button id="test-${op.id}" class="experiment"><i></i><strong>${t(...tasks[op.id])}</strong><span class="stamp">${stamp(op.sec)}</span></button>`).join('');
 for(const op of ops)$('test-'+op.id).onclick=()=>openOp(op,false);
 refreshProgress();oldChapter=sceneId=-1;lineId='';
}
function refreshProgress(){
 $('workCount').textContent=finished.size+' / '+ops.length;
 for(const op of ops){
   const btn=$('test-'+op.id),done=finished.has(op.id);
   btn.classList.toggle('done',done);btn.firstElementChild.innerHTML=icon(done?'check':'hand');
 }
}
function setTab(which){
 for(const [name,box] of [['words','transcript'],['chapters','chapterList'],['notes','notes']]){
   press(name+'Tab',name===which);$(box).hidden=name!==which;
 }
 if(which==='words')followLine();
 if(which==='notes')notes(locate(position()).i);
}
for(const name of ['words','chapters','notes'])$(name+'Tab').onclick=()=>setTab(name);
function followLine(){const line=$(lineId),list=$('transcript');if(!line||list.hidden)return;const dy=line.getBoundingClientRect().top-list.getBoundingClientRect().top;
 if(dy<0||dy+line.offsetHeight>list.clientHeight)list.scrollTop+=dy-list.clientHeight/3}
function localize(){
 document.documentElement.lang=lang==='zh'?'zh-CN':'en';
 document.title=L.title[lang]+' · Silicon Studio';
 for(const el of all('[data-t]'))el.textContent=t(...dictionary[el.dataset.t]);
 for(const el of all('[data-a]'))label(el.id,t(...dictionary[el.dataset.a]));
 for(const key of ['hint','compare','trace'])label(key,key==='trace'?
   (dr?t('Follow the signal','沿线路追踪信号'):t('Check each edge for overflow','逐边核对容量')):
   t(...dictionary[key==='compare'?'before':'hint']));
 press('english',lang==='en');press('chinese',lang==='zh');
 $('home').href=url('gr',lang);

 $('series').textContent=L.series[lang];$('headline').textContent=L.title[lang];
 $('timeline').max=duration();$('total').textContent=stamp(duration());
 menus();sidebar();stageName();syncButtons();workshop();
}

async function switchAudio(id,caption,locale){
 const request=++revision;
 const next=tracks.find(v=>v.id===id);
 const [spoken,visible]=await Promise.all([captionClock(next,next.lang),caption==='off'?null:captionClock(next,caption)]);
 if(request!==revision)return;
 const playing=!audio.paused,previous=track;
 let sec=0,anchor;
 if(previous){
   sec=position();
   const {i,p}=locate(sec),j=speech.at(i,p).index;
   const a=j?jumpFor(i,j):time(i);
   anchor={i,j,f:clamp((sec-a)/(sentenceEnd(speech,i,j)-a))};
 }
 const pending=!$('countdown').hidden;
 if(pending)cancelAdvance();
 reply.pause();
 track=next;speech=spoken;subs=visible;lang=locale;cc=caption;
 for(const op of ops)op.sec=jumpFor(op.i,op.sentence);
 if(previous!==track){
   audio.pause();
   if(anchor){
     const {i,j,f}=anchor,a=j?jumpFor(i,j):time(i);
     sec=a+f*(sentenceEnd(speech,i,j)-a);
     if(lab)lab.sec=sec;
   }
   audio.src=media(track.src);audio.currentTime=sec;audio.playbackRate=rate;
 }
 localize();$('play').disabled=$('take').disabled=false;
 paint(sec);if(playing&&previous!==track)start();if(pending)speak();if(page!=='lesson')switchPage(page,true);
}
function language(l){
 if(lang===l)return;
 store('locale',l);history.replaceState(null,'',url(course,l));
 switchAudio(l==='zh'?'zh':track.lang==='en'?track.id:'gb',explicitCC?cc:l,l);
}
$('english').onclick=()=>language('en');$('chinese').onclick=()=>language('zh');
function modelAt(i,p){
 const m=L.initial(i,p),id=cues[i].id,op=ops.find(v=>v.i===i);
 if(dr&&i===0)m.lift=0;
 if(!op)return m;
 // The experiment owns the first attempt. A demonstration follows if the learner continues.
 const pivot=(op.sec-time(i))/track.durations[i],fraction=clamp((p-pivot)/(1-pivot));
 if(id==='lift')m.lift=ramp(fraction,.01,.26)-.9*ramp(fraction,.63,.97);
 if(id==='draw'){
   m.pattern=fraction<.56?'HV':'VH';m.coverage=3*(fraction<.56?ramp(fraction,0,.48):ramp(fraction,.56,.89));
 }
 if(id==='repair'){
   m.pattern=fraction<.16?'HV':'VH';m.coverage=3*(fraction<.16?1-ramp(fraction,0,.16):ramp(fraction,.16,.36));
 }
 if(id==='bound'&&p>=pivot){
   m.pattern=fraction<.14?'VH':'HVH';
   m.coverage=3*(fraction<.14?1-ramp(fraction,0,.14):ramp(fraction,.14,.61));
 }
 if(id==='seat'){m.flow=.50+.50*fraction;m.via=m.flow>=.78?[5,1]:null;m.lift=0}
 if(id==='reroute'){
   m.route=fraction<.08?'HV':'VH';m.flow=.44+.56*fraction;m.lift=0;
   m.via=m.flow<.82?[5,1]:[1,4];
 }
 return m;
}
function paint(sec=position()){
 if(!track)return;
 const {i,p}=locate(sec),cue=cues[i],sentence=speech.at(i,p),row=subs?.at(i,p);
 const chapter=chapters.findLastIndex(a=>a<=i),m=lab?(lab.compare?lab.initial:lab.model):modelAt(i,p);
 const ctx={cueIndex:i,progress:p,sentenceIndex:sentence.index,lang,lab:!!lab,dragging:!!drag,demo:!!lab?.hint,playing:!audio.paused};
 const {person,pose}=lab?cast.lab(m,ctx):cast.scene(i,p);
 const art=person+'-'+pose;
 if(portraitId!==art){
   const img=new Image();img.alt='';img.src=media('art/portraits/'+art+'.webp');
   portraitId=art;img.decode().then(()=>{if(portraitId===art)$('portrait').replaceChildren(img)}).catch(()=>{});
 }
 if(sceneId!==i){
   sceneId=i;if(!$('notes').hidden)notes(i);$('figure').textContent=t('Fig. ','图 ')+pad(i+1);
   $('sceneTitle').textContent=cue.title[lang];
   $('name').textContent=cast.people[person].name[lang];$('role').textContent=cast.people[person].role[lang];
   label('board',cue.title[lang]+' · '+cue.note[lang]);
 }
 const guide=lab?mentor.lines[mentor.choose(m)][lang]:'';
 const words=lab?(lab.hint?hintText():guide):(row?.text||'');
 if($('words').textContent!==words)typeset(words);
 $('words').lang=lab?lang:cc==='off'?lang:cc;
 $('read').hidden=!lab||lab.hint||lab.compare;
 ctx.probe=lab?.probe;
 ctx.compact=compact.matches;
 ctx.onlyLift=dr&&i===1;
 ctx.lockRoute=lab?.op?.id==='seat';
 const bounds=plate.view(m,ctx);
 if($('board').getAttribute('viewBox')!==bounds)$('board').setAttribute('viewBox',bounds);
 $('board').innerHTML=plate.draw(m,ctx);
 $('timeline').value=sec;$('timeline').style.setProperty('--pc',(sec/duration()*100)+'%');
 for(const [n,el] of [...$('ticks').children].entries()){
   el.style.pointerEvents=Math.abs(sec-ops[n].sec)<duration()*.02?'none':'auto';
 }
 $('clock').textContent=stamp(sec);
 if(chapter!==oldChapter){
   all('.chapter').forEach((el,n)=>{el.classList.toggle('active',n===chapter);el.setAttribute('aria-current',n===chapter?'step':'false')});
   oldChapter=chapter;
 }
 const target='line-'+i+'-'+(row||sentence).index;
 if(lineId!==target){$(lineId)?.classList.remove('active');lineId=target;$(target)?.classList.add('active');followLine()}
}
function syncButtons(){
 const playing=!audio.paused;
 setIcon('play',playing?'pause':'play');label('play',playing?t('Pause','暂停'):lab?t('Return and play','返回并播放'):t('Play','播放'));
 setIcon('mute',audio.muted?'muted':'volume');label('mute',audio.muted?t('Unmute','取消静音'):t('Mute','静音'));
 document.body.classList.toggle('speaking',!audio.muted&&(playing||!reply.paused));
}
// Keep subtitle text intact for the transcript and assistive technology.
function typeset(words){
 const parts=dr?words.split(/(M1|M2|metal one|metal two|blue|gold|蓝色|金色|蓝线|金线|铜柱|via\b|通孔)/ig):
    words.split(/(HVH|HV|VH|vertical first|horizontal first|先横后竖|先竖后横|零溢出|zero overflow|溢出|overflow)/ig);
 $('words').replaceChildren(...parts.map((part,i)=>{
   if(i%2===0)return part;
   const span=document.createElement('span');
   span.className=/M1|metal one|blue|蓝/i.test(part)?'blue':/VH|vertical first|先竖后横|零溢出|zero overflow/i.test(part)?'jade':/溢出|overflow/i.test(part)?'rust':'gold';
   span.textContent=part;return span;
 }));
}
function tick(now){
 if(audio.paused)return;
 frame=requestAnimationFrame(tick);
 const sec=audio.currentTime;
 const op=ops.find(v=>!seen.has(v.id)&&v.sec>=last-.001&&v.sec<=sec+.001);
 if(op&&$('interactive').checked){openOp(op,true);return}
 if(Math.abs(sec-last)>.029||!last){last=sec;paint(sec)}
}
audio.onplay=()=>{syncButtons();cancelAnimationFrame(frame);frame=requestAnimationFrame(tick)};
audio.onpause=()=>{cancelAnimationFrame(frame);syncButtons()};
reply.onplay=reply.onpause=syncButtons;
audio.onended=()=>{paint(duration());syncButtons();finish(true)};
audio.onerror=()=>showError(new Error(track.src));
function start(){
 reply.pause();
 if(audio.ended||audio.currentTime>=duration()-.01)seek(0,false);
 last=audio.currentTime;
 audio.play().catch(e=>{if(e.name!=='AbortError')showError(e)});
}
function seek(sec,play=!audio.paused||lab?.playing){
 finish(false);
 sec=Math.max(0,Math.min(duration(),sec));
 if(lab)clearLab();
 for(const op of ops)if(op.sec>sec+.01)seen.delete(op.id);else seen.add(op.id);
 last=sec;audio.currentTime=sec;paint(sec);
 if(play&&audio.paused)start();else if(!play)audio.pause();
}
function toggle(){if(!track)return;if(lab)return resume(true);if(audio.paused)start();else audio.pause()}
$('play').onclick=toggle;$('rewind').onclick=()=>seek(position()-10);
$('mute').onclick=()=>{reply.muted=audio.muted=!audio.muted;syncButtons()};
let scrubbing=false;
$('timeline').oninput=e=>{if(!scrubbing){scrubbing=lab?.playing||!audio.paused;audio.pause()}seek(+e.target.value,false)};
$('timeline').onchange=()=>{if(scrubbing)start();scrubbing=false};
$('timeline').onpointermove=e=>{
 const r=e.target.getBoundingClientRect(),frac=clamp((e.clientX-r.left)/r.width);
 const hint=$('hoverTime');hint.hidden=false;hint.textContent=stamp(frac*duration());hint.style.left=frac*100+'%';
};
$('timeline').onpointerleave=()=>{$('hoverTime').hidden=true};
$('interactive').onchange=()=>{const on=$('interactive').checked;store('pauses',on?'on':'off');if(!on&&lab?.auto)resume()};
function zoom(force){
 const on=force??!document.body.classList.contains('wide');
 document.body.classList.toggle('wide',on);setIcon('zoom',on?'shrink':'expand');
 label('zoom',on?t('Exit focus (Esc)','退出专注模式 (Esc)'):t(...dictionary.enlarge));window.scrollTo(0,0);
}
$('zoom').onclick=()=>zoom();
document.addEventListener('keydown',e=>{
 if(page!=='lesson')return;
 if(!$('curtain').hidden){if(e.key==='Escape')finish(false);return}
 if(e.key==='Escape'){if(document.querySelector('.menu:not([hidden])'))closeMenus();else if(document.body.classList.contains('wide'))zoom(false);else if(lab)resume();return}
 if(page!=='lesson'||e.target.matches('input,select,textarea')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();toggle()}
 if(e.code==='KeyF')zoom();
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();seek(position()+(e.code==='ArrowLeft'?-5:5))}
});

function hintText(){
 const id=lab.op?.id;
 if(tips[id])return t(...tips[id]);
 if(id==='extra')return L.challenge.why[lang];
 if(dr&&lab.model.beat===8)return t(...tips.reroute);
 if(!dr)return L.demonstrate(lab.model,{lang,cueIndex:lab.model.beat}).text;
 return t(...tips[lab.model.beat===1?'lift':lab.model.route==='VH'?'reroute':'seat']);
}

let advanceTimer,advanceGeneration=0;
function cancelAdvance(){
 advanceGeneration++;
 clearTimeout(advanceTimer);$('countdown').hidden=true;
 reply.onended=reply.onerror=null;
}
function speak(){
 cancelAdvance();
 if(!lab||lab.hint||lab.compare)return;
 const active=lab,id=advanceGeneration;
 const auto=lab.auto&&lab.op?.pass(lab.model)&&lab.playing;
 const done=(delay=650)=>{
   if(!auto||advanceGeneration!==id||lab!==active)return;
   clearTimeout(advanceTimer);
   advanceTimer=setTimeout(()=>{
     if(id===advanceGeneration&&page==='lesson'&&active===lab&&lab.auto&&lab.op.pass(lab.model)&&!drag)resume(true);
   },delay);
 };
 $('countdown').hidden=!auto;
 reply.pause();
 if(audio.muted){done(2800);return}
 reply.src=media('media/mentor/'+track.id+'-'+mentor.choose(lab.model)+'.mp3');
 reply.playbackRate=rate;
 reply.onended=()=>done();reply.onerror=()=>done(2500);
 reply.play().catch(()=>done(2500));
}
$('stay').onclick=()=>{if(lab)lab.auto=false;cancelAdvance();workshop()};
$('read').onclick=speak;

function workshop(){
 document.body.classList.toggle('inLab',!!lab);
 $('workbench').hidden=$('cueTools').hidden=!lab;$('experiments').hidden=!!lab;
 $('take').lastElementChild.textContent=lab?(lab.playing?t('Resume','继续讲解'):t('Return','返回课堂')):t('Try it','我来试试');
 setIcon('take',lab?'back':'hand');
 $('workLabel').textContent=lab?.op&&tasks[lab.op.id]?t(...tasks[lab.op.id]):lab?t('Workbench','工作台'):t('Hands-on labs','动手实验');
 $('workCount').hidden=!!lab;
 if(!lab)return;
 const done=lab.op?.pass(lab.model)===true;
 $('workbench').dataset.done=String(done);
 const task=lab.op?.prompt[lang]||cues[lab.model.beat].note[lang];
 $('task').textContent=lab.compare?t('Original position. Select Before again to return to your design.','正在查看初始状态。再点一次“操作前”返回你的方案。'):done?
   lab.op.id==='extra'?L.challenge.why[lang]:t('Solved. ','验证通过。')+({
      bound:t('3 steps · 2 bends · 0 overflow','三格 · 两次转弯 · 零溢出'),repair:t('3 steps · 0 overflow','三格 · 零溢出'),
      draw:t('A to B in three steps.','从 A 到 B 只用三格。'),lift:t('The insulation gap is visible.','可以看见绝缘间隙了。'),
      seat:t('Both metal layers are in contact.','通孔两端都接触了金属。'),reroute:t('The new bend conducts.','新拐角已经导通。')
   })[lab.op.id]:task;
 press('compare',lab.compare);press('hint',lab.hint);
 $('undo').disabled=!lab.history.length;$('compare').disabled=!lab.history.length;
 $('trace').disabled=!dr&&!L.metrics(lab.compare?lab.initial:lab.model).length;
 $('resume').innerHTML=(lab.playing?t('Continue lesson','继续讲解'):t('Return to lesson','返回课堂'))+icon('arrow');
 if(!drag)controls();
}
function controls(){
 const m=lab.model;
 const list=L.controls(m,lang).filter(c=>{
  if(m.beat===1&&dr)return c.key==='lift';
  if(lab.op?.id==='seat')return c.key!=='route';
  if(lab.op?.id==='extra'&&!dr)return c.key==='action';
  return true;
 });
 const before=document.activeElement?.dataset.field;
 $('inputs').innerHTML=list.map(c=>`<label class="field"><span>${c.label}</span>${c.type==='range'?
   `<input data-field="${c.key}" type="range" min="${c.min}" max="${c.max}" value="${c.value}" step="${c.step}">`:
   `<select data-field="${c.key}">${c.options.map(o=>`<option value="${o.value}" ${o.value===c.value?'selected':''}>${o.label}</option>`).join('')}</select>`}</label>`).join('');
 for(const el of all('[data-field]')){
   const k=el.dataset.field;
   if(before===k)el.focus({preventScroll:true});
   if(el.type==='range'){
     let base;
     el.oninput=()=>{base??=lab.model;resetFlags();lab.model=L.change(lab.model,k,el.value);paint()};
     el.onchange=()=>{if(base)commit(base);base=null};
   }else el.onchange=()=>{const m=lab.model;resetFlags();lab.model=L.change(m,k,el.value);commit(m)};
 }
}
function openOp(op,auto){
 const playing=auto||lab?.playing||!audio.paused;
 const sec=op.sec;seek(sec,false);
 const {i,p}=locate(sec);
 enter(op.start(modelAt(i,p)),sec,playing,op,auto);
}
function enter(initial,sec,playing,op=null,auto=false){
 cancelAdvance();
 audio.pause();reply.pause();drag=null;
 lab={initial,model:initial,playing,sec,op,auto,history:[],compare:false,hint:false};
 workshop();paint(sec);syncButtons();
 if($('stage').getBoundingClientRect().bottom>innerHeight+6||$('stage').getBoundingClientRect().top<0)$('stage').scrollIntoView({block:'start'});
}
function take(){
 if(lab)return resume();
 const sec=audio.currentTime,{i,p}=locate(sec);
 const op=ops.find(v=>v.i===i),m=modelAt(i,p);
 enter(op?op.start(m):m,sec,!audio.paused,op);
}
function clearLab(){cancelAdvance();stopProbe();reply.pause();lab=drag=null;workshop();syncButtons()}
function resume(play=lab?.playing){
 if(!lab)return;
 const {sec,op}=lab;clearLab();seek(sec,play);if(op)seen.add(op.id);
}
$('resume').onclick=()=>resume();$('take').onclick=take;
let inspection=0;
function stopProbe(){
 cancelAnimationFrame(inspection);press('trace',false);
 if(lab)lab.probe=null;
}
function probe(){
 if(!lab||drag||$('trace').disabled)return;
 stopProbe();
 const began=performance.now(),length=dr?1750:1440;
 press('trace',true);
 const step=now=>{
   if(!lab)return;
   lab.probe=clamp((now-began)/length);
   if(lab.probe===1)stopProbe();else inspection=requestAnimationFrame(step);
   paint();
 };
 inspection=requestAnimationFrame(step);
}
$('trace').onclick=()=>{if(lab.probe!=null){stopProbe();paint()}else probe()};
function resetFlags(){cancelAdvance();stopProbe();lab.hint=lab.compare=false;reply.pause()}
function refresh(){workshop();paint()}
function commit(previous){
 if(!lab)return;
 if(JSON.stringify(previous)!==JSON.stringify(lab.model)){
   lab.history.push(previous);
   if(lab.history.length>80)lab.history.shift();
 }
 if(lab.op?.pass(lab.model)&&tasks[lab.op.id]){finished.add(lab.op.id);remember();refreshProgress()}
 refresh();speak();
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&
    (dr?(previous.route!==lab.model.route||String(previous.via)!==String(lab.model.via)):L.metrics(lab.model).length===3))probe();
}
$('compare').onclick=()=>{cancelAdvance();stopProbe();reply.pause();lab.hint=false;lab.compare=!lab.compare;refresh()};
$('hint').onclick=()=>{cancelAdvance();stopProbe();reply.pause();lab.compare=false;lab.hint=!lab.hint;refresh()};
$('reset').onclick=()=>{resetFlags();lab.history=[];lab.model=lab.initial;refresh()};
$('undo').onclick=()=>{resetFlags();lab.model=lab.history.pop()||lab.initial;refresh()};
const board=$('board');
const compact=matchMedia('(max-width: 610px)');
compact.addEventListener('change',()=>paint());
function point(e,phase,hit){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
 return {phase,hit,x:p.x,y:p.y};
}
board.onpointerdown=e=>{
 if(e.button!==0||drag||!track)return;
 const hit=e.target.closest('[data-hit]')?.dataset.hit;
 if(!hit)return;
 const pos=point(e,'down',hit);
 if(!lab){
   const sec=audio.currentTime,{i,p}=locate(sec),m=modelAt(i,p),op=ops.find(v=>v.i===i);
   const useOp=op&&(op.id!=='draw'||hit==='A')&&sec<=op.sec+.05;
   const model=useOp?op.start(m):m;
   if(!dr&&op?.id==='bound'&&!useOp&&m.coverage===3)model.exercise='detour';
   enter(model,sec,!audio.paused,useOp?op:null);
 }
 if(dr&&lab.model.beat===1&&hit!=='lift-slide'||lab.op?.id==='seat'&&hit==='route-VH')return;
 const next=plate.pointer(lab.model,pos,lang,{compact:compact.matches});
 if(!next)return;
 e.preventDefault();resetFlags();board.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,hit,base:lab.model};lab.model=next;paint();
};
board.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const m=plate.pointer(lab.model,point(e,'move',drag.hit),lang);
 if(m){lab.model=m;paint()}
};
board.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const {hit,base}=drag;drag=null;
 lab.model=plate.pointer(lab.model,point(e,'up',hit),lang,{compact:compact.matches})||lab.model;
 board.releasePointerCapture(e.pointerId);commit(base);
};
board.onlostpointercapture=board.onpointercancel=e=>{
 if(drag?.id===e.pointerId){lab.model=drag.base;drag=null;refresh()}
};

function notes(i){
 const m=L.initial(i,0), snap=L.cues[i];
 const topic=[
   ['Coordinates','坐标','Start at A (0, 0). Right increases x, up increases y. B is at (2, 1). Follow the grid edges between the dots.','A 在 (0, 0)，向右 x 增大，向上 y 增大。B 在 (2, 1)。沿格点之间的边走线。','A (0,0)  →  B (2,1)'],
   ['Two shortest paths','两条最短路','Count the spaces between neighbouring dots. HV turns at (2, 0). VH turns at (0, 1). Either way, the two horizontal steps and one vertical step are unavoidable.','数相邻格点之间的间隔。HV 在 (2, 0) 转弯，VH 在 (0, 1) 转弯。两格横向位移和一格竖向位移都不能省。','|Δx| + |Δy| = 2 + 1 = 3'],
   ['One full edge','一条满载的边','The pale blue reservation uses the only slot on the lower right edge. A second request makes demand 2. Only the excess counts as overflow.','浅蓝色的预约已用掉右下边唯一的名额。再来一条网络，需求变成 2。只有超出容量的部分算溢出。','max(0, 2 − 1) = 1'],
   ['Reroute','拆线与重布','Remove the old path before counting its replacement. Reservations from earlier nets remain. The same pin pair may need a different elbow after demand changes.','先退掉旧路线，再统计新路线。其余网络的预约必须保留。随着需求变化，同一对引脚可能需要不同的拐点。','HV (2,0)  ⇄  VH (0,1)'],
   ['A larger search','扩大搜索范围','With both outer choices congested, try the middle vertical edge. The extra bend can keep the route shortest. Global routing reserves corridors. Later, detailed routing chooses tracks and vias.','两条单拐候选都拥塞时，可以用中间竖边多拐一次，路径仍然最短。全局布线先分配通道，详细布线再选择轨道和通孔。','(0,0) → (1,0) → (1,1) → (2,1)']
 ][chapters.findLastIndex(x=>x<=i)];
 const link=(url,text)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ${icon('external')}</a>`;
 $('notes').innerHTML=`<p class="number">${t('Figure ','图 ')+pad(i+1)}</p><h3>${t(...topic)}</h3><p>${snap.note[lang]}</p>
   <code>${topic[4]}</code><p>${t(topic[2],topic[3])}</p>
   <button class="outline" id="loopScene">${icon('reset')}${t('Replay this scene','重看这一段')}</button>
   <details><summary>${t('Sources & guides','课程来源与讲解者')}</summary>
   <p>${L.modelNote[lang]} ${t('The final experiment adds one two-bend candidate.','最后的实验增加了一个双拐候选。')}</p>
   ${L.sources.map(s=>link(s.url,s.label[lang])).join('')}
   ${Object.values(cast.people).map(p=>`<p>${p.bio[lang]}</p>${link(p.source,p.name[lang])}`).join('')}</details>`;
 $('loopScene').onclick=()=>seek(time(i),true);
}
let modeSession=0,benchAbort;
function stageName(){
 $('headline').textContent=page==='lesson'?L.title[lang]:page==='practice'?t('Practice','随堂练习'):t('Route the chip','芯片布线挑战');
 $('pref').hidden=page!=='lesson';
 $('exit').hidden=page==='lesson';
}
function finish(on){
 $('curtain').hidden=!on;
 document.querySelector('.footlinks').hidden=on;
 for(const el of all('#stage > .canvas,#stage > .mentor,#stage > .transport'))el.inert=on;
 if(on){
   if(document.body.classList.contains('wide'))zoom(false);
   $('hard').focus({preventScroll:true});
   import('./challenge/board.js').then(mod=>mod.vista($('vista')));
 }
}
async function switchPage(key,translate=false){
 const session=++modeSession;benchAbort?.abort();benchAbort=new AbortController();
 page=key;
 if(key!=='lesson'){cancelAdvance();audio.pause();reply.pause();if(lab){lab.playing=false;lab.auto=false}}
 if(document.body.classList.contains('wide'))zoom(false);
 for(const section of ['lesson','practice','challenge'])$(section).hidden=section!==key;
 document.body.dataset.page=key;
 stageName();
 if(!translate)window.scrollTo(0,0);
 if(key==='lesson'){workshop();paint();return}
 const options={lang,voice:track.id,signal:benchAbort.signal,finished:()=>{switchPage('lesson');finish(true)},exit:() => switchPage('lesson'),challenge:()=>switchPage('challenge'),goTo:i=>{finish(false);switchPage('lesson');seek(time(i),true)}};
 const mod=await import(key==='practice'?'./practice.js':'./challenge/bench.js');
 if(modeSession!==session)return;
 if(key==='practice')mod.setupPractice($('practice'),options);
 else mod.setupChallenge($('challenge'),options);
}
$('exit').onclick=()=>switchPage('lesson');
$('again').onclick=()=>{finish(false);seek(0,true)};
$('dismiss').onclick=()=>{finish(false);$('play').focus({preventScroll:true})};
$('quiz').onclick=$('tryQuiz').onclick=()=>switchPage('practice');
$('hard').onclick=$('tryHard').onclick=()=>switchPage('challenge');
$('home').onclick=e=>{e.preventDefault();if(page!=='lesson')switchPage('lesson');else{finish(false);seek(0,false)}};
await switchAudio(t('gb','zh'),cc,lang);
const requested=ops.find(op=>op.id===param.get('try'));
if(requested)openOp(requested,false);
else if(param.has('t'))seek(Number(param.get('t'))||0,false);
if(param.get('view')==='end'){seek(duration()-.005,false);finish(true)}
if(['practice','challenge'].includes(param.get('view')))switchPage(param.get('view'));
