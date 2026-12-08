import { bridgeZ, pathCurves, riverX } from './terrain.js';

const $=id=>document.getElementById(id);
const places=[
 {key:'north',x:riverX(bridgeZ.stone),z:bridgeZ.stone,icon:'↔',color:'#e9d1a0',label:'上游石桥'},
 {key:'floats',x:riverX(bridgeZ.floats),z:bridgeZ.floats,icon:'↔',color:'#ffb4ba',label:'浮石渡口'}
];
export {places};
const river=Array.from({length:61},(_,i)=>{const z=-27+i*.85;return{x:riverX(z),z};});
const roads=pathCurves.map(c=>c.getSpacedPoints(45));
const bounds={left:-25,right:25,top:-26,bottom:23};
const position=(x,z)=>[(x-bounds.left)/(bounds.right-bounds.left),(z-bounds.top)/(bounds.bottom-bounds.top)];

function render(canvas,world,expanded,anchors){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const scale=expanded?w/325:w/90;
 const point=(x,z)=>{const [a,b]=position(x,z);return [a*w,b*h];};
 function line(points,color,width,dashes=[]){
  ctx.beginPath();ctx.lineCap='round';ctx.lineJoin='round';
  points.forEach(({x,z},i)=>{const [px,py]=point(x,z);if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);});
  ctx.setLineDash(dashes.map(v=>v*scale));ctx.lineWidth=width*scale;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([]);
 }
 ctx.clearRect(0,0,w,h);ctx.fillStyle=expanded?'#254738':'#18382e';ctx.fillRect(0,0,w,h);
 for(const [x,z,rx,rz] of [[-15,-14,12,11],[15,-11,10,10],[11,15,13,9],[-13,10,10,8]]){
  const [px,py]=point(x,z);
  for(let i=3;i>0;i--){
   ctx.beginPath();ctx.ellipse(px,py,rx*w/50*i/3,rz*h/49*i/3,-.24,0,Math.PI*2);
   ctx.fillStyle=i%2?'#98a85c24':'#b6c47722';ctx.fill();
   if(expanded){ctx.strokeStyle='#c0d38f35';ctx.lineWidth=1;ctx.stroke();}
  }
 }
 line(river,world.water?'#7fdfdc':'#619f9d',expanded?14:6);
 line(river,world.water?'#4fadaa':'#3f817f',expanded?9:4);
 roads.forEach(p=>line(p,'#a8b489',expanded?2:1));
 for(const [z,on,type] of [[bridgeZ.stone,true,'#e6d19f'],[bridgeZ.draw,world.bridge,'#ffcf80'],[bridgeZ.floats,world.floats,'#efabc2']]){
  const x=riverX(z);
  if(z===bridgeZ.floats&&!on)continue;
  line([{x:x-3.75,z},{x:x+3.75,z}],on?type:'#cc8361',expanded?4:2,on?[]:[2,2]);
 }
 if(world.route.length)line([{x:world.x,z:world.z},...world.route], '#ffe39a', expanded?2.7:1.4,[expanded?5:2,expanded?3:1.5]);
 if(expanded&&anchors)for(const item of world.entries){
  const placement=anchors.get(item.id);
  if(!placement)continue;
  const [x,y]=point(item.x,item.z);
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(placement[0]*w,placement[1]*h);
  ctx.strokeStyle='#d4edbd9e';ctx.lineWidth=1.25*scale;ctx.stroke();
  ctx.beginPath();ctx.arc(x,y,2*scale,0,Math.PI*2);
  ctx.fillStyle=item.color;ctx.fill();
 }
 if(!expanded)for(const entry of world.entries){
  if(!entry.map||(!entry.showMini&&world.pinned!==entry.id))continue;
  const [x,y]=point(entry.x,entry.z);
  ctx.beginPath();ctx.arc(x,y,(world.pinned===entry.id?3.5:2)*scale,0,Math.PI*2);
  ctx.fillStyle=entry.done?'#9fecbd':entry.color;ctx.fill();
  if(world.pinned===entry.id){ctx.strokeStyle='#fff6cf';ctx.lineWidth=.85*scale;ctx.stroke();}
 }
 const [x,y]=point(world.x,world.z);
 ctx.save();ctx.translate(x,y);ctx.rotate(-world.heading);ctx.scale(scale,scale);
 ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(-3.9,-3.6);ctx.lineTo(3.9,-3.6);ctx.closePath();
 ctx.fillStyle='#ffffff';ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle='#173830';ctx.stroke();ctx.restore();
}

export function makeAtlas(api){
 const dialog=$('atlas'),toggle=$('map-toggle'),list=$('quest-list'),mapPins=$('map-pins');
 const pin=$('pin-task'),go=$('go-task'),detail=$('quest-detail');
 const primary=$('main-tasks'),bonus=$('side-tasks'),count=$('journal-count');
 const mini=$('map'),large=$('big-map');
 let picked=0,section='main',data=null,signature='',lastDraw=-1,anchors=new Map();
 function spreadPins(entries){
  const w=mapPins.clientWidth,h=mapPins.clientHeight,r=w<310?14:16;
  const nodes=entries.map(entry=>{
   const [x,z]=position(entry.x,entry.z);
   return {id:entry.id,x:x*w,y:z*h};
  });
  for(let n=0;n<12;n++){
   for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
    const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y;
    const gap=Math.max(.01,Math.hypot(dx,dy)),want=r*2+4;
    if(gap>=want)continue;
    const f=(want-gap)/(2*gap);
    a.x-=dx*f;a.y-=dy*f;b.x+=dx*f;b.y+=dy*f;
   }
   for(const node of nodes){
    node.x=Math.max(r+2,Math.min(w-r-2,node.x));
    node.y=Math.max(r+2,Math.min(h-r-2,node.y));
   }
  }
  return new Map(nodes.map(({id,x,y})=>[id,[x/w,y/h]]));
 }
 function markSelection(){
  const item=data.entries.find(e=>e.id===picked);
  if(!item)return;
  detail.children[0].textContent=item.title||item.label;
  detail.children[1].textContent=item.detail;
  pin.textContent=data.pinned===picked?'取消标记':'标记任务';
  pin.disabled=!item.markable;
  go.disabled=!item.walkable;
  for(const el of [...list.children,...mapPins.children]){
   const active=Number(el.dataset.id)===picked;
   el.setAttribute('aria-pressed',String(active));el.dataset.active=String(active);
  }
 }
 function select(id){
  const item=data.entries.find(e=>e.id===id);
  if(!item)return;
  picked=id;
  if(item.section!==section){section=item.section;signature='';refresh();}
  else markSelection();
 }
 function entryButton(item,onMap){
  const b=document.createElement('button');
  b.type='button';b.className=onMap?'atlas-pin':'quest-row';b.dataset.id=item.id;b.dataset.done=String(item.done);
  b.style.setProperty('--task',item.color);b.setAttribute('aria-label',item.label+'，'+item.status);
  if(onMap){
   const [x,y]=anchors.get(item.id);
   b.style.left=x*100+'%';b.style.top=y*100+'%';b.textContent=item.done?'✓':item.icon;
  }else{
   const icon=document.createElement('b'),label=document.createElement('span'),status=document.createElement('small');
   icon.textContent=item.done?'✓':item.icon;label.textContent=item.label;status.textContent=item.status;
   b.append(icon,label,status);
  }
  b.addEventListener('click',()=>select(item.id));
  return b;
 }
 function refresh(){
  if(!dialog.open||!data)return;
  const next=JSON.stringify([section,data.pinned,data.entries.map(({id,status,map})=>[id,status,map])]);
  if(signature!==next){
   signature=next;
   const rows=data.entries.filter(e=>e.section===section&&e.list);
   if(!data.entries.some(e=>e.id===picked))picked=rows[0]?.id??0;
   list.replaceChildren(...rows.map(e=>entryButton(e,false)));
   const pins=data.entries.filter(e=>e.map);
   anchors=spreadPins(pins);
   mapPins.replaceChildren(...pins.map(e=>entryButton(e,true)));
   primary.setAttribute('aria-pressed',String(section==='main'));
   bonus.setAttribute('aria-pressed',String(section==='side'));
   count.textContent=section==='main'?'修复 '+data.repaired+'/3':
    '徽记 '+data.found+'/2'+(data.secrets?' · 彩蛋 '+data.secrets+'/2':'');
  }
  markSelection();
  render(large,data,true,anchors);
 }
 function open(id){
  if(!data?.active||dialog.open)return;
  picked=id??data.pinned??0;
  section=data.entries.find(e=>e.id===picked)?.section||'main';
  signature='';
  api.pause();
  dialog.showModal();toggle.setAttribute('aria-expanded','true');refresh();
 }
 function chooseSection(name){
  section=name;picked=data.entries.find(e=>e.section===name&&e.list)?.id??0;
  signature='';refresh();
 }
 primary.addEventListener('click',()=>chooseSection('main'));
 bonus.addEventListener('click',()=>chooseSection('side'));
 toggle.addEventListener('click',()=>open());
 $('map-close').addEventListener('click',()=>dialog.close());
 window.addEventListener('resize',()=>{signature='';refresh();});
 dialog.addEventListener('close',()=>{toggle.setAttribute('aria-expanded','false');api.resume();});
 pin.addEventListener('click',()=>{if(data.entries.find(e=>e.id===picked)?.markable){api.pin(picked,false);dialog.close();}});
 go.addEventListener('click',()=>{if(data.entries.find(e=>e.id===picked)?.walkable){api.pin(picked,true);dialog.close();}});
 return {open,isOpen:()=>dialog.open,update(world,time){
  data=world;toggle.hidden=!world.active;
  if(!world.active||time-lastDraw<.10)return;
  lastDraw=time;render(mini,data,false);refresh();
 }};
}
