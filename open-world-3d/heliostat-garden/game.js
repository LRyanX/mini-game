import * as T from 'three';
import {createGarden} from './scene.js?v=3';
import {gardenAudio} from './audio.js';
import {levels,places,seeds,mirrors,clamp,mix,smooth,distance,floorAt,clearAt,angleTo,aimRay,crownAt,crownWindow} from './garden.js?v=3';

const $=id=>document.getElementById(id);
const ui={view:$('view'),hud:$('hud'),intro:$('intro'),start:$('start'),ending:$('ending'),stick:$('stick'),act:$('act'),guide:$('aim-guide'),
 cue:$('aim-cue'),note:$('note'),mini:$('mini'),radar:$('radar'),map:$('map'),mapCanvas:$('large-map'),beacons:$('beacons')};
const camera=new T.PerspectiveCamera(52,1,.12,450),place=new T.Vector3(),gaze=new T.Vector3(),focus=new T.Vector3(),projection=new T.Vector3();
const audio=gardenAudio(),keyboard=new Set();
const palette={gold:'#ffdb88',mint:'#a5ffe1',orchid:'#f1c4ff',root:'#d8ed99'};
const input={stick:null,dx:0,dz:0,basis:0,drag:null};
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
let state,world,renderer,muted=false,lastMap=-1;
function fresh(){
 return {phase:'intro',x:places.start.x,z:places.start.z,y:0,heading:0,vx:0,vz:0,speed:0,bank:0,yaw:-.18,t:0,
  adjust:-1,charge:0,done:[false,false,false],mirrorAt:[-20,-20,-20],angles:mirrors.map(m=>angleTo(m,m.to).map((v,i)=>v+m.offset[i])),
  seed:[false,false],sideStarted:false,sideDone:false,eggAt:-1,endingAt:-1,first:false,pin:null,noteUntil:-1,bumpedAt:-10};
}
state=fresh();
function clearInput(){
 input.stick=input.drag=null;input.dx=input.dz=0;keyboard.clear();ui.stick.firstElementChild.style.transform='';
}
function note(title,detail='',seconds=2.65){
 ui.note.children[0].textContent=title;ui.note.children[1].textContent=detail;
 ui.note.hidden=false;state.noteUntil=state.t+seconds;
}
function start(){
 clearInput();audio.start();state=fresh();state.phase='play';lastMap=-1;
 ui.intro.hidden=ui.ending.hidden=true;ui.hud.hidden=false;
 cameraFrame(state,.8);
 note('给温室找回阳光','靠近发光的圆镜，拖动光束照准光圈',3.1);
}
function closeTo(m,r=3.16){return distance(state,m)<r&&Math.abs(state.y-(m.floor??m.y??0))<.95;}
function bridgeLive(s){return s.done[2]&&s.t-s.mirrorAt[2]>2.18;}
function action(){
 const s=state;
 if(s.phase!=='play')return null;
 if(s.adjust>=0)return {id:'back',icon:'✓',label:'收镜',tint:palette.root};
 if(s.done[0]&&s.done[2]&&s.endingAt<0&&closeTo(places.panel,3.7))return {...places.panel,label:'唤醒温室',tint:palette.gold};
 for(let i=0;i<mirrors.length;i++){
  const m=mirrors[i];
  if(!s.done[i]&&closeTo(m)){
   if(i===2&&!s.done[1])return {...m,id:'dark',i,label:'等待来光'};
   return {...m,id:'mirror',i,label:'调镜',icon:i===0?'↔':'⤢'};
  }
 }
 if(!s.sideDone&&closeTo(places.nursery,3.60)&&(!s.sideStarted||s.seed.every(Boolean))){
  return {...places.nursery,label:s.seed.every(Boolean)?'种下两颗种子':'查看空花盆',tint:palette.orchid};
 }
 for(const p of seeds)if(!s.seed[p.i]&&closeTo(p,2.8))return {...p,label:'收好种子'};
 if(s.eggAt<0&&closeTo(places.egg,2.75))return {...places.egg,label:'唤醒微光',tint:'#b7c3ff'};
 return null;
}
function use(){
 if(ui.map.open)return;
 const s=state,a=action();if(!a)return;audio.start();
 switch(a.id){
  case 'mirror':
   clearInput();s.adjust=a.i;s.charge=0;s.vx=s.vz=s.speed=0;
   note(a.i===0?'左右拖动光束':'拖动光束',a.i===0?'让光落进金色光圈':a.i===1?'穿过玻璃孔，再照到高台':'冠镜打开时，跟住移动的环心',2.6);
   audio.cue('turn');break;
  case 'back':
   clearInput();s.adjust=-1;s.charge=0;break;
  case 'dark':
   note('高台没有来光','到东坡下，把阳光送上来');break;
  case 'nursery':
   if(s.seed.every(Boolean)){s.sideDone=s.sideStarted=true;audio.cue('plant');note('两颗种子长成了花','育苗台旁飞来了第一批萤蝶');}
   else{s.sideStarted=true;audio.cue('pick');note('给空花盆找两颗种子','一颗在西侧树荫，一颗在东边花径');}
   break;
  case 'seed':
   s.seed[a.i]=true;audio.cue('pick');
   note('收好种子 '+s.seed.filter(Boolean).length+'/2',s.seed.every(Boolean)?'回育苗台种下它们':'');break;
  case 'egg':
   s.eggAt=s.t;audio.cue('secret');note('藏在玻璃里的彩虹');break;
  case 'bloom':
   clearInput();s.phase='finish';s.endingAt=s.t;ui.hud.hidden=true;audio.cue('bloom');break;
 }
}
function steerMirror(dx,dy){
 const s=state,i=s.adjust;if(i<0)return;
 const values=s.angles[i],base=angleTo(mirrors[i],mirrors[i].to);
 values[0]=clamp(values[0]+dx*.0076,base[0]-.91,base[0]+.91);
 if(i>0)values[1]=clamp(values[1]-dy*.0070,base[1]-.59,base[1]+.63);
}
function keysValue(left,right){return Number(keyboard.has(right))-Number(keyboard.has(left));}
function step(s,dt){
 if(s.phase==='finish'){
  if(s.t-s.endingAt>5.15){
   s.phase='won';ui.ending.hidden=false;
   const extra=[];if(s.sideDone)extra.push('育苗台已开花');if(s.eggAt>=0)extra.push('找到了玻璃彩虹');
   $('extra').textContent=extra.join(' · ');
  }
  return;
 }
 if(s.phase!=='play')return;
 if(s.adjust>=0){
  const i=s.adjust;
  steerMirror(keysValue('ArrowLeft','ArrowRight')*dt*170,keysValue('ArrowUp','ArrowDown')*dt*150);
  const ray=aimRay(i,s.angles[i],s.t);
  const speed=i===2?1.04:1.28;
  s.charge=i===2&&!crownWindow(s.t).open?0:clamp(s.charge+dt*(ray.hit?speed:i===2?-1.65:-2.1),0,1);
  if(s.charge===1){
   s.done[i]=true;s.mirrorAt[i]=s.t;s.adjust=-1;s.charge=0;clearInput();audio.cue('beam');
   if(i!==2)s.angles[i]=angleTo(mirrors[i],mirrors[i].to);
   if(i===0)note('西花圃开花了','根系灯亮起，另一座镜子还在等光',3.0);
   if(i===1)note('高台接到阳光','沿右侧坡道上去，操作已经亮起的冠镜',3.0);
   if(i===2)note('高台连桥升起来了','可以穿过连桥，或沿坡道返回',3.0);
   if(s.done[0]&&s.done[2])note('中央树池收到两路阳光','回到树池前唤醒温室',3.1);
  }
  return;
 }
 const side=clamp(input.dx+keysValue('ArrowLeft','ArrowRight')+keysValue('KeyA','KeyD'),-1,1);
 const fore=clamp(input.dz+keysValue('ArrowUp','ArrowDown')+keysValue('KeyW','KeyS'),-1,1);
 const magnitude=Math.min(1,Math.hypot(side,fore)),steering=magnitude>.12;
 const desired=(input.stick===null?s.yaw:input.basis)+Math.atan2(side,-fore);
 const targetSpeed=7.8*smooth(.12,1,magnitude);
 let error=0;
 if(steering){
  s.first=true;error=angle(s.heading,desired);
  s.heading+=clamp(error*(1-Math.exp(-dt*9.5)),-5.7*dt,5.7*dt);
 }
 const speed=targetSpeed*Math.max(.37,Math.cos(Math.min(Math.abs(error),1.57)));
 const yaw=s.heading,damp=1-Math.exp(-dt*(steering?8.1:12));
 s.bank=mix(s.bank,clamp(error*.26,-.18,.18),1-Math.exp(-dt*8));
 s.vx=mix(s.vx,Math.sin(yaw)*speed,damp);s.vz=mix(s.vz,-Math.cos(yaw)*speed,damp);
 const bridge=bridgeLive(s),current=floorAt(s.x,s.z,bridge);
 const dx=s.vx*dt,dz=s.vz*dt,nx=s.x+dx,nz=s.z+dz;
 if(clearAt(nx,nz,current,bridge)){s.x=nx;s.z=nz;}
 else if(Math.abs(dx)+Math.abs(dz)>.025){
  if(clearAt(nx,s.z,current,bridge)){s.x=nx;s.vz*=.18;}
  else if(clearAt(s.x,nz,current,bridge)){s.z=nz;s.vx*=.18;}
  else {
   if(s.t-s.bumpedAt>.72)audio.cue('bump');
   s.bumpedAt=s.t;s.vx*=.062;s.vz*=.062;
  }
 }
 s.y=mix(s.y,floorAt(s.x,s.z,bridge),1-Math.exp(-dt*17));
 s.speed=Math.hypot(s.vx,s.vz);
 if(s.pin&&distance(s,s.pin)<3)s.pin=null;
}
function cameraFrame(s,dt){
 if(s.phase==='intro'){
  place.set(3.15,11.4,39.1);gaze.set(0,1.33,21.2);
 }else if(s.phase==='finish'||s.phase==='won'){
  const age=s.t-s.endingAt,k=smooth(0,5.15,age),a=-.37+k*.95,r=18+k*4.8;
  place.set(Math.sin(a)*r,9.3+k*5.3,places.tree.z+Math.cos(a)*r);
  gaze.set(.15,3.3,places.tree.z+2.3);
 }else if(s.adjust>=0){
  const m=mirrors[s.adjust],target=m.to;
  const a=angleTo(m,target)[0],x=Math.sin(a),z=Math.cos(a),side=s.adjust===2?.85:1.22;
  place.set(m.x-x*8.8+z*side,m.y+3.28,m.z+z*8.8+x*side);
  gaze.set(m.x+x*6.4,m.y+1.0+(target.y-m.y)*.23,m.z-z*6.4);
 }else{
  const y=Math.sin(s.yaw),z=Math.cos(s.yaw);
  place.set(s.x-y*14.7,s.y+12.8,s.z+z*14.7);
  gaze.set(s.x+y*5.1,s.y+1.13,s.z-z*5.1);
 }
 const k=1-Math.exp(-dt*(s.phase==='finish'?3.2:7.7));
 camera.position.lerp(place,k);focus.lerp(gaze,k);camera.lookAt(focus);camera.updateMatrixWorld();
}
function objectives(){
 const s=state,result=[];
 if(!s.done[0])result.push({...mirrors[0],y:3.9,color:palette.gold});
 if(!s.done[1])result.push({...mirrors[1],y:4.1,color:palette.mint});
 if(s.done[1]&&!s.done[2])result.push({...mirrors[2],y:9.0,color:'#b9e8ff'});
 if(s.done[0]&&s.done[2]&&s.endingAt<0)result.push({...places.panel,y:2.0,color:palette.gold});
 if(!s.sideDone&&!s.sideStarted||!s.sideDone&&s.seed.every(Boolean))result.push({...places.nursery,y:2.75,color:palette.orchid});
 if(s.sideStarted&&!s.sideDone)for(const q of seeds){if(!s.seed[q.i])result.push({...q,y:1.58,color:q.tint});}
 return result;
}
function next(){
 const s=state;if(s.pin)return s.pin;
 if(!s.done[0])return mirrors[0];
 if(!s.done[1])return mirrors[1];
 if(!s.done[2])return s.y>3.7?mirrors[2]:{x:20,z:8};
 return s.endingAt<0?places.panel:null;
}
const handles=Array.from({length:7},()=>{
 const e=document.createElement('div');e.className='beacon';e.append(document.createElement('b'),document.createElement('small'));ui.beacons.append(e);
 return e;
});
function renderMarkers(s){
 const {clientWidth:w,clientHeight:h}=ui.view,goal=next();
 const entries=s.adjust<0?objectives():[];
 let shown=0;const taken=[];
 for(const p of entries.sort((a,b)=>distance(s,a)-distance(s,b))){
  const d=distance(s,p),priority=goal&&distance(goal,p)<3.3;
  if(d>39&&!priority||d<2.7)continue;
  const q=projection.set(p.x,p.y,p.z).project(camera);
  let x=(q.x+1)*w*.5,y=(1-q.y)*h*.5,bearing=0;
  const visible=q.z>0&&q.z<1&&x>28&&x<w-28&&y>114&&y<h-213;
  if(!visible){
   if(!priority&&d>15)continue;
   bearing=angle(s.yaw,Math.atan2(p.x-s.x,s.z-p.z));
   const fx=Math.sin(bearing),fy=-Math.cos(bearing)*.84,len=1/Math.max(.01,Math.abs(fx),Math.abs(fy));
   x=w*.5+fx*len*(w*.5-24);y=(h-76)*.5+fy*len*(h-300)*.5;
  }
  if(taken.some(q=>Math.hypot(q.x-x,q.y-y)<31))continue;
  const e=handles[shown++];e.hidden=false;e.dataset.edge=String(!visible);
  e.style.left=x+'px';e.style.top=y+'px';e.style.setProperty('--arrow',bearing+'rad');e.style.setProperty('--spot',p.color);
  e.firstElementChild.textContent=p.icon;e.lastElementChild.textContent=p.name;taken.push({x,y});
 }
 for(;shown<handles.length;shown++)handles[shown].hidden=true;
}
function drawMap(canvas,mini){
 const s=state,w=canvas.width,h=canvas.height,k=mini?2.48:Math.min(w,h)/67;
 const cx=w/2-(mini?s.x*k:0),cz=h/2-(mini?s.z*k:0),ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,w,h);ctx.save();
 if(mini){ctx.beginPath();ctx.arc(w/2,h/2,h*.465,0,Math.PI*2);ctx.clip();}
 ctx.fillStyle='#1a4039';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#536f52';ctx.fillRect(cx-28.5*k,cz-28.6*k,57*k,59*k);
 for(const [name,d] of Object.entries(levels)){
  if(name==='bridge'&&!bridgeLive(s))continue;
  ctx.fillStyle=name.includes('Ramp')?'#82947a':'#b0b987';
  ctx.fillRect(cx+d.x0*k,cz+d.z0*k,(d.x1-d.x0)*k,(d.z1-d.z0)*k);
 }
 for(const p of [places.tree,...objectives()]){
  ctx.beginPath();ctx.arc(cx+p.x*k,cz+p.z*k,p===places.tree?3.2*k:mini?4:5,0,Math.PI*2);
  ctx.fillStyle=p.color??'#2b604c';ctx.fill();
 }
 const x=cx+s.x*k,y=cz+s.z*k,goal=next();
 if(goal){
  const d=distance(s,goal),n=mini?Math.min(1,24/Math.max(1,d)):1;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(goal.x-s.x)*n*k,y+(goal.z-s.z)*n*k);
  ctx.strokeStyle='#ffefc5a0';ctx.setLineDash([3,3]);ctx.lineWidth=1.4;ctx.stroke();ctx.setLineDash([]);
 }
 ctx.translate(x,y);ctx.rotate(s.heading);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(-5,5);ctx.lineTo(0,2);ctx.lineTo(5,5);ctx.closePath();
 ctx.fillStyle='#fff8d3';ctx.strokeStyle='#153c36';ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore();
}
function openMap(){
 const s=state;if(s.phase!=='play'||s.adjust>=0)return;
 clearInput();ui.map.showModal();drawMap(ui.mapCanvas,false);
 const list=$('places');list.replaceChildren();
 for(const p of objectives()){
  const b=document.createElement('button');b.type='button';b.textContent=p.icon+' '+p.name;b.style.setProperty('--spot',p.color);
  b.addEventListener('click',()=>{s.pin=p;ui.map.close();});list.append(b);
 }
}
function screenPoint(p){
 const {clientWidth:w,clientHeight:h}=ui.view;
 const q=projection.set(p.x,p.y,p.z).project(camera);
 return {x:(q.x+1)*w*.5,y:(1-q.y)*h*.5,z:q.z};
}
function showAim(s){
 const i=s.adjust,guide=ui.guide,iris=guide.lastElementChild;
 guide.hidden=ui.cue.hidden=i<0;
 if(i<0)return;
 const ray=aimRay(i,s.angles[i],s.t),window=i===2?crownWindow(s.t):null;
 guide.dataset.ready=String(ray.hit);
 guide.dataset.window=window?(window.open?'open':'closed'):'';
 guide.style.setProperty('--charge',s.charge);
 guide.children[2].style.visibility=i===0?'hidden':'visible';
 iris.hidden=!window;iris.textContent=window?.open?'◉':'⊘';
 const m=mirrors[i],target=i===2?crownAt(s.t):m.to;
 const [yaw,pitch]=angleTo(m,target),[currentYaw,currentPitch]=s.angles[i];
 const dx=angle(currentYaw,yaw)/.0076,dy=i===0?0:(currentPitch-pitch)/.0070;
 const correct=!ray.aligned||i===2&&window.open&&ray.error>.44;
 const needsDrag=correct&&Math.hypot(dx,dy)>2.1;
 ui.cue.hidden=!needsDrag;
 if(!needsDrag)return;
 ui.cue.dataset.soft=String(ray.aligned);
 const src=screenPoint(m),tip=screenPoint(ray.to);
 const {clientWidth:w,clientHeight:h}=ui.view;
 const left=clamp(mix(src.x,tip.x,.62),39,w-39);
 const top=clamp(mix(src.y,tip.y,.58),151,h-199);
 ui.cue.style.left=left+'px';ui.cue.style.top=top+'px';
 ui.cue.style.setProperty('--turn',Math.atan2(dy,dx)+'rad');
}
function hud(s){
 if(s.phase!=='play')return;
 renderMarkers(s);
 ui.note.hidden=s.t>=s.noteUntil;ui.stick.hidden=ui.radar.hidden=s.adjust>=0;
 ui.stick.dataset.first=String(!s.first);
 const earned=[s.done[0],s.done[2],s.endingAt>=0];
 Array.from($('stamps').children).forEach((e,i)=>e.classList.toggle('done',earned[i]));
 if(s.t-lastMap>.12&&s.adjust<0){drawMap(ui.mini,true);lastMap=s.t;}
 const chosen=action();ui.act.hidden=!chosen;
 if(chosen){ui.act.firstElementChild.textContent=chosen.icon;ui.act.lastElementChild.textContent=chosen.label;ui.act.style.setProperty('--active',chosen.tint);}
 showAim(s);
}

function moveStick(e){
 const r=ui.stick.getBoundingClientRect(),radius=r.width*.34,dx=e.clientX-r.left-r.width*.5,dz=e.clientY-r.top-r.height*.5;
 const d=Math.max(radius,Math.hypot(dx,dz));input.dx=dx/d;input.dz=dz/d;
 ui.stick.firstElementChild.style.transform='translate('+input.dx*radius+'px,'+input.dz*radius+'px)';
}
ui.stick.addEventListener('pointerdown',e=>{
 if(input.stick!==null||state.adjust>=0||state.phase!=='play')return;
 input.stick=e.pointerId;input.basis=state.yaw;ui.stick.setPointerCapture(e.pointerId);moveStick(e);
});
ui.stick.addEventListener('pointermove',e=>{if(input.stick===e.pointerId)moveStick(e);});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.stick.addEventListener(name,e=>{
 if(input.stick!==e.pointerId)return;
 input.stick=null;input.dx=input.dz=0;ui.stick.firstElementChild.style.transform='';
});
ui.view.addEventListener('pointerdown',e=>{
 if(state.phase!=='play'||input.drag)return;
 input.drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0};
 ui.view.setPointerCapture(e.pointerId);
});
ui.view.addEventListener('pointermove',e=>{
 const drag=input.drag;if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(state.adjust>=0)steerMirror(dx,dy);
 else state.yaw-=dx*.0087;
 drag.moved+=Math.hypot(dx,dy);
 drag.x=e.clientX;drag.y=e.clientY;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.view.addEventListener(name,e=>{
 const drag=input.drag;if(drag?.id!==e.pointerId)return;
 input.drag=null;
 if(name!=='pointerup'||drag.moved>9||state.adjust>=0)return;
 const nearby=action();
 if(nearby?.id!=='mirror')return;
 const point=screenPoint(mirrors[nearby.i]);
 if(point.z>0&&point.z<1&&Math.hypot(point.x-e.clientX,point.y-e.clientY)<Math.max(37,ui.view.clientWidth*.108))use();
});
window.addEventListener('keydown',e=>{
 if(state.phase!=='play'||ui.map.open)return;
 if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
 keyboard.add(e.code);if(e.repeat)return;
 if(e.code==='Space'||e.code==='Escape'&&state.adjust>=0)use();if(e.code==='KeyM')openMap();
});
window.addEventListener('keyup',e=>keyboard.delete(e.code));window.addEventListener('blur',clearInput);
ui.start.addEventListener('click',()=>ui.start.dataset.error?location.reload():start());
ui.act.addEventListener('click',use);ui.radar.addEventListener('click',openMap);
$('close').addEventListener('click',()=>ui.map.close());$('restart').addEventListener('click',start);
$('sound').addEventListener('click',()=>{audio.start();muted=!muted;audio.mute(muted);$('sound').setAttribute('aria-pressed',String(!muted));});
$('resume').addEventListener('click',()=>{
 state.phase='play';clearInput();state.vx=state.vz=state.speed=0;ui.ending.hidden=true;ui.hud.hidden=false;
});
function resize(){
 const w=ui.view.clientWidth,h=ui.view.clientHeight;
 camera.aspect=w/h;camera.fov=w<h?56:46;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
let last=performance.now();
function frame(now){
 const dt=clamp((now-last)/1000,.0001,.045);last=now;
 if(!ui.map.open){
  state.t+=dt;step(state,dt);cameraFrame(state,dt);world.update(state,camera,dt);hud(state);
  audio.update(state.speed,state.adjust>=0&&state.charge>.03);
 }
 renderer.render(world.scene,camera);requestAnimationFrame(frame);
}
async function init(){
 try{
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.48,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  ui.view.append(renderer.domElement);camera.position.set(3.15,11.4,39.1);focus.set(0,1.33,21.2);camera.lookAt(focus);
  resize();window.addEventListener('resize',resize);world=await createGarden(renderer);
  ui.start.disabled=false;ui.start.textContent='进入温室';last=performance.now();requestAnimationFrame(frame);
 }catch(error){console.error(error);ui.start.disabled=false;ui.start.dataset.error='true';ui.start.textContent='重新开启温室';}
}
init();
