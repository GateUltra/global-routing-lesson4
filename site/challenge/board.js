import {chip} from './chip.js';
import {NX,NY,eq,key,pair,points,measure} from './engine.js';
const amber='#ffbf52',paper='#f9f6dc',mint='#74dec7',red='#ff7566';
const W=844,H=632,dx=64,dy=54;
export const pos=([x,y])=>[76+x*dx,548-y*dy];
const raw=([x,y])=>[44+768*x/chip.width,575-540*y/chip.height];
function stroke(c,arr,col,size,dash=[]){
 c.save();c.strokeStyle=col;c.lineWidth=size;c.lineCap='round';c.lineJoin='round';c.setLineDash(dash);
 c.beginPath();arr.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore();
}
function label(c,v,x,y,size,color,align='center'){
 c.save();c.fillStyle=color;c.font='500 '+size+'px Plex, DM, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(v,x,y);c.restore();
}
function dot(c,x,y,r,color,border,width=1){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
 if(border){c.lineWidth=width;c.strokeStyle=border;c.stroke()}
}
function round(c,x,y,w,h,r,color,border){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
 if(border){c.strokeStyle=border;c.lineWidth=1.25;c.stroke()}
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,1,x,y,r);
 g.addColorStop(0,color+'c0');g.addColorStop(1,color+'00');dot(c,x,y,r,g);
}
let mask;
function silicon(){
 if(mask)return mask;
 mask=document.createElement('canvas');mask.width=2400;mask.height=2400;
 const c=mask.getContext('2d');c.scale(2400/chip.width,2400/chip.height);
 c.fillStyle='#0b2727';c.fillRect(0,0,chip.width,chip.height);
 for(let y=9.99;y<290;y+=3.33){
   c.fillStyle='#19413b';c.fillRect(9.6,y,280.32,.1);
   for(let x=10;x<289;x+=5){c.fillStyle='#367466';c.fillRect(x,y,.23,.13)}
 }
 const palette=['#478f7c','#477185','#e4ae53','#72cabf','#8ac69a'];
 for(const [x,y,w,h,type] of chip.cells){
   const top=chip.height-y-h;
   c.fillStyle=palette[type];c.fillRect(x+.06,top+.13,w-.12,h-.26);
   c.fillStyle='#123d39';c.fillRect(x+.2,top+.44,Math.max(.08,w-.4),h-.88);
   c.fillStyle=palette[type];for(let b=.35;b<w-.24;b+=.58){c.fillRect(x+b,top+.65,.19,.66);c.fillRect(x+b,top+1.92,.19,.62)}
 }
 c.lineWidth=.33;c.strokeStyle='#76bc9f';c.strokeRect(9.6,9.99,280.32,279.72);
 return mask;
}
// The end screen uses the same placement and real terminal pairs as the grid.
export function vista(canvas){
 const w=canvas.width=1750,h=canvas.height=1250,c=canvas.getContext('2d');
 c.fillStyle='#062d2b';c.fillRect(0,0,w,h);
 c.translate(1238,594);c.transform(1,.47,-.79,.62,0,0);
 c.translate(-572,-572);
 for(let i=130;i>0;i-=3)round(c,i*.84,i*1.05,1144,1144,16,i%24?'#153932':'#689979');
 for(let i=21;i<1130;i+=32){
   round(c,i,1145,15,113,2,'#c7a561');round(c,1145,i,110,16,2,'#cfb372');
 }
 c.drawImage(silicon(),0,0,1144,1144);
 round(c,0,0,1144,1144,10,'#0b27272a','#acc79c');
 for(let j=1;j<12;j++)stroke(c,[[j*1144/12,0],[j*1144/12,1144]],'#8ed9c44d',2);
 for(let j=1;j<10;j++)stroke(c,[[0,j*114.4],[1144,j*114.4]],'#8ed9c44d',2);
 const p=([x,y])=>[1144*x/chip.width,1144-1144*y/chip.height];
 for(const [i,n] of chip.nets.slice(0,35).entries()){
   const a=p(n.a),b=p(n.b),corner=i%2?[a[0],b[1]]:[b[0],a[1]],col=[mint,amber,'#9ec9fe'][i%3];
   c.save();c.globalAlpha=i<10?.98:.38;c.shadowColor=col;c.shadowBlur=12;
   stroke(c,[a,corner,b],col,i<10?6:3);dot(c,...a,7,paper);dot(c,...b,7,paper);c.restore();
 }
}
export function createBoard(canvas,get,callbacks){
 const c=canvas.getContext('2d');
 let z=1,tx=0,ty=0,pointer=null,over=null,space=false;
 const local=e=>{
   const r=canvas.getBoundingClientRect();
   return [(W*(e.clientX-r.left)/r.width-tx)/z,(H*(e.clientY-r.top)/r.height-ty)/z];
 };
 const snap=([x,y])=>[Math.round((x-76)/dx),Math.round((548-y)/dy)];
 const valid=p=>p[0]>=0&&p[0]<NX&&p[1]>=0&&p[1]<NY;
 function edgeAt([x,y]){
   const [u,v]=snap([x,y]);
   if(!valid([u,v]))return;
   const [cx,cy]=pos([u,v]),hx=x-cx,hy=cy-y;
   const other=Math.abs(hx/dx)>=Math.abs(hy/dy)?[u+Math.sign(hx),v]:[u,v+Math.sign(hy)];
   return valid(other)&&!eq([u,v],other)?key([u,v],other):null;
 }
 function draw(){
   const s=get(),n=s.net;
   const drafting=!s.preview&&s.draft.length>0;
   const view=s.preview??(drafting?{...s.routes,[n.id]:null}:s.routes);
   const stats=measure(s.m,view);
   const scale=Math.min(4,Math.max(1.5,Math.ceil((canvas.clientWidth||840)*devicePixelRatio/W*1.3)));
   if(canvas.width!==W*scale){canvas.width=W*scale;canvas.height=H*scale}
   c.setTransform(scale,0,0,scale,0,0);c.fillStyle='#092625';c.fillRect(0,0,W,H);
   c.translate(tx,ty);c.scale(z,z);
   round(c,39,30,778,550,9,'#103733','#416960');
   c.save();c.globalAlpha=s.cells?(s.grid?.80:1):.04;c.drawImage(silicon(),44,35,768,540);c.restore();
   if(s.grid){
     for(let x=0;x<=NX;x++)stroke(c,[[44+x*dx,35],[44+x*dx,575]],'#7aa39347',1,[3,5]);
     for(let y=0;y<=NY;y++)stroke(c,[[44,35+y*dy],[812,35+y*dy]],'#7aa39347',1,[3,5]);
     for(let x=0;x<NX;x++)for(let y=0;y<NY;y++){
       const [u,v]=pos([x,y]);
       stroke(c,[[u-3.4,v],[u+3.4,v]],'#a1cdb898',1.4);stroke(c,[[u,v-3.4],[u,v+3.4]],'#a1cdb898',1.4);
     }
   }
   const tick=canvas.clientWidth<490?22:16;
   for(let x=0;x<NX;x++){
     const u=pos([x,0])[0];label(c,x,u,600,tick,x===n.a[0]||x===n.b[0]?amber:'#b7ccbe');
   }
   for(let y=0;y<NY;y++)label(c,y,20,pos([0,y])[1],tick,y===n.a[1]||y===n.b[1]?amber:'#b7ccbe');
   label(c,'X',819,600,15,mint);label(c,'Y',19,27,15,mint);
   for(const k of s.m.reserved){
     const ends=points(k).map(pos);stroke(c,ends,'#152b35',18);stroke(c,ends,'#6ea4cc',14);stroke(c,ends,'#1f4a60',12,[1,8]);
   }
   for(const net of s.m.nets){
     const route=view[net.id];
     if(net!==n&&!route){
        const ends=[pos(net.a),pos(net.b)];
        stroke(c,ends,net.colour+'66',1.3,[6,6]);
        for(const [x,y] of ends)dot(c,x,y,4,net.colour,'#143232');
     }
     if(!route)continue;
     const pts=route.map(pos);
     stroke(c,pts,'#072321',12);stroke(c,pts,net.colour,7);stroke(c,pts,'#ffffff70',1.5);
     for(const [x,y] of [pts[0],pts.at(-1)])dot(c,x,y,6,net.colour,'#0c302c',2);
   }
   if(s.heat)for(const [k,load] of stats.ledger){
     const ends=points(k).map(pos);stroke(c,ends,load.length>1?'#ff846063':'#9de3aa49',25);
   }
   for(const [k,load] of stats.conflicts){
     const ends=points(k).map(pos);stroke(c,ends,red,11);stroke(c,ends,'#ffded6',2,[4,6]);
     const [a,b]=ends,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
     const ox=a[0]===b[0]?(x>710?-34:34):0,oy=ox?0:-21;
     round(c,x+ox-21,y+oy-11,42,22,6,'#ae3726','#ffb69a');label(c,load.length+'/1',x+ox,y+oy,tick-2,'#fff8e2');
   }
   const [a,b]=[pos(n.a),pos(n.b)];
   if(!view[n.id]&&!s.draft.length)stroke(c,[a,b],n.colour+'b0',1.8,[7,8]);
   if(s.mark&&!s.preview){
     const pts=s.mark.map(pos);
     stroke(c,pts,'#0c2625',8);stroke(c,pts,paper,3,[8,7]);
     dot(c,...pts.at(-1),15,'#ffec942a',amber,2);
   }
   if(drafting){
     const pts=s.draft.map(pos);
     stroke(c,pts,'#102726',12);stroke(c,pts,n.colour,7);
     for(const k of s.bump||[])stroke(c,points(k).map(pos),red,9,[6,3]);
     dot(c,...pts.at(-1),9,paper,n.colour,3);
   }
   for(const k of ['a','b']){
     const [x,y]=pos(n[k]),at=raw(n.raw[k]),accent=k==='a'?n.colour:mint;
     round(c,x-dx/2+1,y-dy/2+1,dx-2,dy-2,5,accent+'17',accent+'8a');
     glow(c,x,y,35,accent);
     if(s.cells){stroke(c,[[x,y],at],accent,1.2);dot(c,...at,3,paper,'#173c32')}
     const size=canvas.clientWidth<480?1.28:1;
     dot(c,x,y,17*size,'#142e2b',accent,2.5);label(c,k.toUpperCase(),x,y,19*size,paper);
   }
   if(over&&!pointer&&!s.preview){
     const v=snap(over),k=edgeAt(over);
     if(valid(v)){
       const [x,y]=pos(v),load=stats.ledger.get(k)?.length??0;
       if(k)stroke(c,points(k).map(pos),'#f7ffcd8c',4);
       dot(c,x,y,8,'#13272655',paper,1.5);
       const hint=k?points(k).map(p=>p.join(',')).join(' → ')+'   '+load+'/1':pair(v);
       const tx=x>630?x-171:x+14,ty=y<100?y+26:y-48;
       round(c,tx,ty,158,28,6,'#0a2222f5','#688e76');label(c,hint,tx+79,ty+14,13,paper);
     }
   }
 }

 function setZoom(target,cx=W/2,cy=H/2){
   const ratio=Math.min(4,Math.max(1,target))/z;
   tx=cx+(tx-cx)*ratio;ty=cy+(ty-cy)*ratio;z*=ratio;
   tx=Math.min(0,Math.max(W*(1-z),tx));ty=Math.min(0,Math.max(H*(1-z),ty));
   callbacks.zoom(Math.round(z*100));draw();
 }
 canvas.onwheel=e=>{
   if(!e.ctrlKey&&!e.shiftKey&&!get().pan)return;
   e.preventDefault();const [x,y]=local(e);
   setZoom(z*Math.exp(-.002*e.deltaY),x*z+tx,y*z+ty);
 };
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
   if(pointer||get().preview)return;
   canvas.focus({preventScroll:true});
   const at=local(e),v=snap(at),pan=e.button===2||e.shiftKey||get().pan;
   if(!valid(v)&&!pan)return;
   canvas.setPointerCapture(e.pointerId);
   pointer={id:e.pointerId,start:at,v,pan};over=null;
   if(!pan)callbacks.down(v);
 };
 canvas.onpointermove=e=>{
   const at=local(e);
   if(!pointer){over=at;draw();return}
   if(e.pointerId!==pointer.id)return;
   if(pointer.pan){
     tx+=(at[0]-pointer.start[0])*z;ty+=(at[1]-pointer.start[1])*z;setZoom(z);
   }else{
     const v=snap(at);
     if(valid(v)&&!eq(v,pointer.v)){callbacks.move(v);pointer.v=v}
   }
 };
 canvas.onpointerleave=()=>{over=null;draw()};
 canvas.onpointerup=e=>{
   if(e.pointerId!==pointer?.id)return;
   const p=pointer;pointer=null;
   canvas.releasePointerCapture(e.pointerId);
   if(!p.pan)callbacks.up();
   draw();
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(e.pointerId===pointer?.id){pointer=null;callbacks.cancel()}
 };
 return {draw,zoom:f=>setZoom(f===0?1:z*f)};
}
