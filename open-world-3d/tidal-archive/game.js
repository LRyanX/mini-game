import * as T from 'three';
import {createScene} from './scene.js?v=4';
import {harborAudio} from './audio.js';
import {low,high,bed,clamp,mix,smooth,distance,waterAccess,harborObstruction,current,drumPosition,whalePosition,places,gauges,buoys,tideWays,gateIsOpen} from './map.js?v=4';

const $=id=>document.getElementById(id);
const ui={view:$('view'),hud:$('hud'),intro:$('intro'),ending:$('ending'),start:$('start'),stick:$('stick'),act:$('act'),
 notice:$('notice'),chart:$('chart'),mini:$('mini'),map:$('map'),marker:$('markers')};
const golden='#ffd18d',mint='#a2f7e4',purple='#e1bbff';
const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const camera=new T.PerspectiveCamera(49,1,.12,595),cameraPos=vector(),focus=vector(),look=vector(),point=vector();
const audio=harborAudio();
const dAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const input={pointer:null,x:0,z:0,yaw:0,held:false,look:null};
const keys=new Set();
let world,renderer,muted=false,action=null,noticeUntil=-1,mapAt=-1;
const fresh=()=>({
 phase:'intro',x:places.start.x,z:places.start.z,vx:0,vz:0,heading:0,bank:0,speed:0,yaw:-.17,t:0,
 level:low,target:low,tideAt:-10,changed:false,west:false,westAt:-10,east:false,buoys:[false,false,false],
 sideStarted:false,sideDone:false,eggAt:-1,watchWhale:false,finishedAt:-1,
 work:0,bumpAt:-10,blocked:'',retreat:null,strike:null,lastValid:{...places.start},steered:false,pin:null
});
let state=fresh();
function clearInput(){
 input.pointer=input.look=null;input.x=input.z=0;input.held=false;keys.clear();
 ui.stick.firstElementChild.style.transform='';
}
function notify(title,detail='',seconds=2.5){
 ui.notice.firstElementChild.textContent=title;ui.notice.lastElementChild.textContent=detail;
 ui.notice.hidden=false;noticeUntil=state.t+seconds;
}
function start(){
 audio.start();clearInput();state=fresh();state.phase='play';action=null;mapAt=-1;
 ui.intro.hidden=ui.ending.hidden=true;ui.hud.hidden=false;
 frameCamera(state,1);
 notify('找回两份港口档案','拖摇杆，让小艇靠近潮位站',3.8);
}
function near(value,bound){return distance(state,value)<bound;}
function focusedAction(){
 const s=state;
 if(s.phase!=='play')return null;
 if(s.west&&s.east&&s.finishedAt<0&&near(places.archive,4.85))return {id:'archive',label:'归还档案',icon:'⌂',color:golden};
 if(!s.west&&near(places.west,4.35))return {id:'west',label:s.speed>2.65?'停稳再起吊':'长按起吊',icon:'↥',color:golden,live:s.speed<=2.65,held:true};
 if(!s.east&&near(drumPosition(s.t),3.2))return {id:'east',label:s.speed>4.75?'减速捞取':'捞取声筒',icon:'◈',color:mint,live:s.speed<=4.75};
 const gauge=gauges.find(g=>near(g,4.05));
 if(gauge){
  const live=s.t-s.tideAt>=3;
  const rising=s.target===low;
  return {id:'tide',label:live?(rising?'涨潮':'退潮'):'潮位变化中',icon:rising?'↑':'↓',color:rising?mint:golden,live};
 }
 if(!s.sideDone&&near(places.keeper,3.65)&&(!s.sideStarted||s.buoys.every(Boolean)))return {id:'keeper',label:s.sideStarted?'送回浮灯':'回应招手',icon:'⚑',color:purple};
 if(s.sideStarted&&!s.sideDone){
  const b=buoys.find(p=>!s.buoys[p.i]&&near(p,3.2));if(b)return {...b,label:'捞起浮灯',color:purple};
 }
 if(s.eggAt<0&&s.level<.2&&near(places.egg,3.0))return {id:'egg',label:'触碰微光',icon:'✦',color:purple};
 return null;
}
function use(){
 const s=state,a=focusedAction();
 if(!a||a.held||a.live===false||ui.chart.open)return;
 audio.start();
 switch(a.id){
  case 'tide':
   s.target=s.target===low?high:low;s.tideAt=s.t;s.changed=true;
   notify(s.target===high?'海水漫上东侧礁脊':'西侧矮拱下露出航道',
    s.target===high?'跟着亮起的青色航标驶过去':'等水位降下，看琥珀航标亮起',2.8);
   audio.cue('tide');break;
  case 'east':
   s.east=true;audio.cue('success');s.bumpAt=s.t;
   notify('捞回沉船声筒','船尾多了一枚青色声筒');break;
  case 'keeper':
   if(!s.sideStarted){s.sideStarted=true;notify('支线 · 找回漂流灯','找到三盏浮灯，再回引航员码头',3.7);audio.cue('buoy');}
   else{s.sideDone=true;notify('引航灯重新亮起','码头沿岸恢复了灯火',3.3);audio.cue('success');}
   break;
  case 'buoy':
   s.buoys[a.i]=true;audio.cue('buoy');s.bumpAt=s.t;
   notify('漂流灯 '+s.buoys.filter(Boolean).length+'/3',s.buoys.every(Boolean)?'带回引航员码头':'');break;
  case 'egg':
   s.eggAt=s.t;s.watchWhale=true;audio.cue('secret');
   notify('潮下有歌','在退潮的背湾，海面下有个老朋友',2.7);break;
  case 'archive':
   s.finishedAt=s.t;s.phase='finish';clearInput();notify('两份档案归位');
   ui.hud.hidden=true;
   audio.cue('done');break;
 }
}
function retreatHeading(s){
 const aft=s.heading+Math.PI;
 let best=aft,clearance=-1;
 for(const offset of [0,.38,-.38,.76,-.76,1.22,-1.22,1.62,-1.62]){
  const a=aft+offset,dx=Math.sin(a),dz=-Math.cos(a);
  let room=0;
  for(let d=.52;d<=5.3;d+=.55){
   if(obstructed(s.x+dx*d,s.z+dz*d,a,s.level))break;
   room=d;
  }
  if(room>clearance){best=a;clearance=room;}
  if(room>4.8)break;
 }
 return best;
}
function handleBump(reason){
 const s=state,forwardX=Math.sin(s.heading),forwardZ=-Math.cos(s.heading);
 if(!s.retreat||s.t>=s.retreat.refreshAt||distance(s,s.retreat)>2.6){
  s.retreat={x:s.x,z:s.z,angle:retreatHeading(s),refreshAt:s.t+4.3};
 }
 if(s.t-s.bumpAt>.85){
  s.bumpAt=s.t;audio.cue('bump');
  s.strike={x:s.x+forwardX*1.42,z:s.z+forwardZ*1.42,time:s.t};
  const title=reason==='arch'?'水面太高':reason==='shoal'?'礁脊太浅':'船头受阻';
  notify(title,'朝摇杆亮起的方向拨杆',2.4);
 }
 s.blocked=reason;
}
function obstructed(x,z,heading,level){
 const bowX=x+Math.sin(heading)*1.25,bowZ=z-Math.cos(heading)*1.25;
 const terrain=waterAccess(x,z,level)||waterAccess(bowX,bowZ,level);
 if(terrain)return terrain;
 return harborObstruction(x,z)||harborObstruction(bowX,bowZ)?'shore':'';
}
function update(dt){
 const s=state;
 if(s.phase==='finish'){
  s.speed*=Math.exp(-dt*5);
  if(s.t-s.finishedAt>4.9){
   s.phase='won';ui.hud.hidden=true;ui.ending.hidden=false;
   const extra=[];if(s.sideDone)extra.push('引航灯已点亮');if(s.eggAt>=0)extra.push('听见了潮下的歌');
   $('extras').textContent=extra.join(' · ');
  }
  return;
 }
 if(s.phase!=='play')return;
 const shift=s.t-s.tideAt;
 if(shift<3){
  const from=s.target===high?low:high;s.level=mix(from,s.target,smooth(0,3,shift));
 }else s.level=s.target;
 let side=clamp(input.x+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),-1,1);
 let fore=clamp(input.z+(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0),-1,1);
 const strength=Math.min(1,Math.hypot(side,fore)),steering=strength>.13;
 const thrust=steering?smooth(.08,1,strength):0;
 const desired=(input.pointer===null?s.yaw:input.yaw)+Math.atan2(side,-fore);
 let rate=0;
 if(steering){
  s.steered=true;s.watchWhale=false;
  const err=dAngle(s.heading,desired);rate=err;
  s.heading+=clamp(err*(1-Math.exp(-dt*9)),-4.7*dt,4.7*dt);
 }
 s.bank=mix(s.bank,clamp(rate*.25,-.22,.22),1-Math.exp(-dt*6));
 const flow=current(s.x,s.z);
 const power=(s.work>.01||input.held?6.5:11.6)*thrust;
 const by=steering?Math.max(.24,Math.cos(Math.min(Math.PI/2,Math.abs(rate)))):0;
 const ax=Math.sin(s.heading)*power*by+flow.x*(steering?.60:.32);
 const az=-Math.cos(s.heading)*power*by+flow.z*(steering?.60:.32);
 const accel=1-Math.exp(-dt*(steering?5.5:7.7));s.vx=mix(s.vx,ax,accel);s.vz=mix(s.vz,az,accel);
 const nx=s.x+s.vx*dt,nz=s.z+s.vz*dt;
 const hit=obstructed(nx,nz,s.heading,s.level),already=obstructed(s.x,s.z,s.heading,s.level);
 if(!hit){s.x=nx;s.z=nz;s.lastValid={x:nx,z:nz};s.blocked='';}
 else if(already&&distance(s,s.lastValid)>1.1){
  const dx=s.lastValid.x-s.x,dz=s.lastValid.z-s.z;
  s.x+=clamp(dx,-1,1)*dt*2;s.z+=clamp(dz,-1,1)*dt*2;
  if(steering)handleBump(hit);
 }else if(steering||s.speed>1){
  const xs=obstructed(nx,s.z,s.heading,s.level),zs=obstructed(s.x,nz,s.heading,s.level);
  if(!xs){s.x=nx;s.vz*=.28;}
  if(!zs){s.z=nz;s.vx*=.28;}
  if(xs&&zs){s.vx*=.08;s.vz*=.08;}
  handleBump(hit);
 }
 s.speed=Math.hypot(s.vx,s.vz);
 if(s.retreat&&distance(s,s.retreat)>3.4)s.retreat=null;
 action=focusedAction();
 if(!s.west){
  const cranking=(input.held||keys.has('Space'))&&action?.id==='west'&&action.live;
  s.work=clamp(s.work+dt*(cranking?.69:-.59),0,1);
  if(s.work===1){
   s.west=true;s.westAt=s.t;input.held=false;audio.cue('lift');audio.cue('success');
   notify('船钟原谱已上船','吊索收回，船尾装上了黄铜档案');
   action=focusedAction();
  }
 }
}
function frameCamera(s,dt){
 if(s.phase==='intro'){
  cameraPos.set(2.4,13.4,46.5);
  focus.set(0,1.30,30);
 }else if(s.phase==='finish'||s.phase==='won'){
  const h=smooth(0,4.9,s.t-s.finishedAt),a=-.47+h*.84,d=24+h*7;
  cameraPos.set(Math.sin(a)*d,12+h*9,8+Math.cos(a)*d);
  focus.set(0,3.15+h*.9,9.6);
 }else if(s.watchWhale&&s.t-s.eggAt<4.45){
  const whale=whalePosition(s.t-s.eggAt,s.level);
  cameraPos.set(s.x-7.5,s.level+8.0,s.z+13.3);
  focus.set(whale.x,s.level+.35,whale.z);
 }else{
  const d=ui.view.clientWidth>ui.view.clientHeight?18.5:16.6;
  const y=Math.sin(s.yaw),z=Math.cos(s.yaw);
  cameraPos.set(s.x-y*d,s.level+13.5,s.z+z*d);
  focus.set(s.x+y*6.2,s.level-.02,s.z-z*6.2);
  for(let i=.25;i<=1;i+=.25){
   const ground=bed(mix(s.x,cameraPos.x,i),mix(s.z,cameraPos.z,i));
   cameraPos.y=Math.max(cameraPos.y,s.level+(ground+.85-s.level)/i);
  }
 }
 const blend=1-Math.exp(-dt*(s.phase==='finish'?2.78:6.8));
 camera.position.lerp(cameraPos,blend);look.lerp(focus,blend);camera.lookAt(look);camera.updateMatrixWorld();
}
const [routeWest,routeEast]=tideWays;
function activeTargets(){
 const s=state,result=[];
 if(s.west&&s.east&&s.finishedAt<0)result.push({...places.archive,color:golden,y:4.9});
 if(!s.changed&&s.z>11)result.push({...gauges[0],color:golden,y:3.7});
 if(!s.west){
  if(s.x<-7&&s.z<-5)result.push({...places.west,color:golden,y:3.3});
  else result.push({...routeWest,y:3.3});
 }
 if(!s.east){
  if(s.x>7&&s.z<-5)result.push({...places.east,...drumPosition(s.t),color:mint,y:s.level+2});
  else result.push({...routeEast,y:2.75});
 }
 if(s.changed){
  for(const gauge of gauges){if(near(gauge,21))result.push({...gauge,color:mint,y:3.7});}
 }
 if(!s.sideDone&&(!s.sideStarted||s.buoys.every(Boolean)))result.push({...places.keeper,color:purple,y:2.6});
 if(s.sideStarted&&!s.sideDone)for(const b of buoys){if(!s.buoys[b.i])result.push({...b,id:'buoy'+b.i,color:purple,y:s.level+2.4});}
 return result;
}
function objective(){
 const s=state,pin=s.pin;
 if(pin)return pin;
 if(s.east&&s.west)return s.finishedAt<0?places.archive:null;
 if(!s.changed&&!s.west&&!s.east&&s.z>11)return gauges[0];
 if(s.z<-5&&s.x<-7&&!s.west)return places.west;
 if(s.z<-5&&s.x>7&&!s.east)return drumPosition(s.t);
 if(s.z<-5)return s.x<0?gauges[2]:gauges[1];
 if(!s.west&&s.target===low)return routeWest;
 if(!s.east&&s.target===high)return routeEast;
 return gauges[0];
}
const markers=Array.from({length:9},()=>{
 const e=document.createElement('div');e.className='marker';
 e.append(document.createElement('b'),document.createElement('small'));ui.marker.append(e);return e;
});
function renderMarkers(){
 const {clientWidth:w,clientHeight:h}=ui.view,targets=activeTargets(),main=objective();
 const ordered=targets.sort((a,b)=>distance(a,state)-distance(b,state)),busy=[];
 let i=0;
 for(const target of ordered){
  const d=distance(target,state),priority=main&&distance(target,main)<4;
  if(d<1.25||d>36&&!priority)continue;
  const p=point.set(target.x,target.y,target.z).project(camera);
  let x=(p.x+1)*w*.5,y=(1-p.y)*h*.5;
  const shown=p.z>0&&p.z<1&&x>27&&x<w-27&&y>121&&y<h-208;
  if(!shown&&!priority&&d>18)continue;
  let angle=0;
  if(!shown){
   const delta=dAngle(state.yaw,Math.atan2(target.x-state.x,state.z-target.z));
   const dx=Math.sin(delta),dy=-Math.cos(delta)*.82;
   const scale=1/Math.max(Math.abs(dx),Math.abs(dy),.01);
   x=w*.5+dx*scale*(w*.5-22);y=(h-67)*.5+dy*scale*(h-323)*.5;angle=Math.atan2(dx,-dy);
  }
  if(busy.some(q=>Math.hypot(x-q.x,y-q.y)<35))continue;
  busy.push({x,y});
  const e=markers[i++];e.hidden=false;e.style.left=x+'px';e.style.top=y+'px';
  e.dataset.edge=String(!shown);e.style.setProperty('--tint',target.color);e.style.setProperty('--angle',angle+'rad');
  e.firstElementChild.textContent=target.icon;e.lastElementChild.textContent=target.name;
  if(i===markers.length)break;
 }
 for(;i<markers.length;i++)markers[i].hidden=true;
}
function chartBase(){
 const image=document.createElement('canvas');image.width=image.height=176;
 const cx=image.getContext('2d'), data=cx.createImageData(176,176);
 for(let j=0;j<176;j++)for(let i=0;i<176;i++){
  const x=(i-88)*.61,z=(j-88)*.61,y=bed(x,z);
  const c=y>1.6?[104+y*5,125+y*4,117+y*2]:y>-.5?[90,151,144]:[32,76,98];
  data.data.set([...c,255],(j*176+i)*4);
 }
 cx.putImageData(data,0,0);return image;
}
const base=chartBase();
function drawMap(canvas,mini=false){
 const {width:w,height:h}=canvas,ctx=canvas.getContext('2d'),s=state;
 const k=mini?1.61:Math.min(w,h)/111,ox=w/2-(mini?s.x*k:0),oz=h/2-(mini?s.z*k:0);
 ctx.clearRect(0,0,w,h);ctx.save();
 if(mini){ctx.beginPath();ctx.arc(w*.5,h*.5,h*.46,0,Math.PI*2);ctx.clip();}
 ctx.fillStyle='#234d60';ctx.fillRect(0,0,w,h);
 ctx.drawImage(base,ox-53.68*k,oz-53.68*k,107.36*k,107.36*k);
 function stroke(x,z,r,paint){
  ctx.beginPath();ctx.arc(ox+x*k,oz+z*k,r,0,Math.PI*2);ctx.fillStyle=paint;ctx.fill();
 }
 for(const [i,route] of tideWays.entries()){
  const open=gateIsOpen(i,s.level);
  ctx.lineWidth=mini?3:6;ctx.strokeStyle=open?route.color:'#ef806f';
  ctx.beginPath();ctx.moveTo(ox+route.x*k,oz+(-3)*k);ctx.lineTo(ox+route.x*k,oz+2*k);ctx.stroke();
 }
 for(const spot of activeTargets())stroke(spot.x,spot.z,mini?3.3:4.8,spot.color);
 const x=ox+s.x*k,y=oz+s.z*k,target=objective();
 if(target){
  const dist=distance(s,target);
  if(dist>2){
   const length=mini?Math.min(1,27/dist):1;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(target.x-s.x)*k*length,y+(target.z-s.z)*k*length);
   ctx.setLineDash([3,3]);ctx.strokeStyle='#fff0ccbf';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);
  }
 }
 ctx.translate(x,y);ctx.rotate(s.heading);
 const r=mini?8:11;
 ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(-r*.63,r*.63);ctx.lineTo(0,r*.29);ctx.lineTo(r*.63,r*.63);ctx.closePath();
 ctx.fillStyle='#fff1d5';ctx.lineWidth=2;ctx.strokeStyle='#29474e';ctx.fill();ctx.stroke();ctx.restore();
 if(!mini){ctx.fillStyle='#ffe9c5';ctx.font='bold 13px system-ui';ctx.fillText('↑ 北',15,21);}
}
function showChart(){
 if(state.phase!=='play')return;
 clearInput();ui.chart.showModal();drawMap(ui.map);
 const list=$('chart-list');list.replaceChildren();
 const s=state;
 const entries=[
  {...gauges[s.z<-5?(s.x<0?2:1):0],color:mint,task:'控制水位'},
  {...places.west,color:golden,task:s.west?'已收回':'退潮 · 从西侧矮拱进入',done:s.west,...(s.z>-6?{x:routeWest.x,z:routeWest.z}:{})},
  {...places.east,color:mint,task:s.east?'已收回':'涨潮 · 从东侧礁道进入',done:s.east,...(s.z>-6?{x:routeEast.x,z:routeEast.z}:{})},
  {...places.archive,color:golden,task:s.finishedAt>=0?'已归档':'归还两份档案',done:s.finishedAt>=0},
  {...places.keeper,color:purple,task:s.sideDone?'已点灯':s.sideStarted?`漂流灯 ${s.buoys.filter(Boolean).length}/3`:'支线 · 漂流灯',done:s.sideDone}
 ];
 entries.forEach(p=>{
  const button=document.createElement('button'),detail=document.createElement('small');
  button.textContent=p.icon+' '+p.name;detail.textContent=p.task;button.append(detail);
  button.style.setProperty('--pin',p.color);button.disabled=Boolean(p.done);
  button.addEventListener('click',()=>{s.pin={x:p.x,z:p.z};ui.chart.close();});list.append(button);
 });
}
function hud(){
 const s=state;if(s.phase!=='play')return;
 if(s.pin&&near(s.pin,3.2))s.pin=null;
 renderMarkers();ui.notice.hidden=s.t>=noticeUntil;
 $('stamp-west').classList.toggle('done',s.west);$('stamp-east').classList.toggle('done',s.east);
 const moving=Math.abs(s.target-s.level)>.12;
 $('tidelabel').textContent=moving?(s.target===high?'涨潮中':'退潮中'):(s.target===high?'满潮':'低潮');
 $('tidepin').style.left=(clamp((s.level-low)/(high-low),0,1)*100)+'%';
 if(s.t-mapAt>.10){mapAt=s.t;drawMap(ui.mini,true);}
 ui.stick.dataset.first=String(!s.steered);
 const retreat=ui.stick.lastElementChild;
 retreat.hidden=!s.retreat;
 if(s.retreat)retreat.style.setProperty('--retreat',dAngle(input.pointer===null?s.yaw:input.yaw,s.retreat.angle)+'rad');
 ui.act.hidden=!action;
 if(action){
  ui.act.firstElementChild.textContent=action.icon;ui.act.children[1].textContent=action.label;
  ui.act.dataset.live=String(action.live!==false);ui.act.style.color=action.live===false?action.color:'';
  ui.act.style.setProperty('--action-color',action.color);
  ui.act.style.setProperty('--hold',action.id==='west'?s.work:0);
 }
}
function moveStick(e){
 const rect=ui.stick.getBoundingClientRect(),radius=rect.width*.34;
 const x=e.clientX-rect.left-rect.width*.5,z=e.clientY-rect.top-rect.height*.5,cap=Math.max(radius,Math.hypot(x,z));
 input.x=x/cap;input.z=z/cap;ui.stick.firstElementChild.style.transform=`translate(${input.x*radius}px,${input.z*radius}px)`;
}
ui.stick.addEventListener('pointerdown',e=>{
 if(input.pointer!==null||state.phase!=='play')return;
 input.pointer=e.pointerId;input.yaw=state.yaw;ui.stick.setPointerCapture(e.pointerId);moveStick(e);
});
ui.stick.addEventListener('pointermove',e=>{if(input.pointer===e.pointerId)moveStick(e);});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.stick.addEventListener(name,e=>{
 if(input.pointer!==e.pointerId)return;input.pointer=null;input.x=input.z=0;ui.stick.firstElementChild.style.transform='';
});
ui.act.addEventListener('pointerdown',e=>{if(focusedAction()?.held){input.held=true;ui.act.setPointerCapture(e.pointerId);}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.act.addEventListener(name,()=>{input.held=false;});
ui.act.addEventListener('click',use);
ui.view.addEventListener('pointerdown',e=>{
 if(state.phase!=='play'||input.look)return;state.watchWhale=false;input.look={id:e.pointerId,x:e.clientX};ui.view.setPointerCapture(e.pointerId);
});
ui.view.addEventListener('pointermove',e=>{
 if(input.look?.id!==e.pointerId)return;state.yaw-=(e.clientX-input.look.x)*.009;input.look.x=e.clientX;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.view.addEventListener(name,e=>{if(input.look?.id===e.pointerId)input.look=null;});
window.addEventListener('keydown',e=>{
 if(state.phase!=='play'||ui.chart.open)return;
 if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
 keys.add(e.code);if(e.repeat)return;
 if(e.code==='Space')use();if(e.code==='KeyM')showChart();
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',clearInput);
ui.start.addEventListener('click',()=>ui.start.dataset.failed?location.reload():start());
$('radar').addEventListener('click',showChart);$('close').addEventListener('click',()=>ui.chart.close());
$('restart').addEventListener('click',start);
$('resume').addEventListener('click',()=>{
 state.phase='play';state.heading=Math.PI;state.speed=0;state.vx=state.vz=0;state.x=0;state.z=12;
 clearInput();ui.hud.hidden=false;ui.ending.hidden=true;
});
$('sound').addEventListener('click',()=>{audio.start();muted=!muted;audio.mute(muted);$('sound').setAttribute('aria-pressed',String(!muted));});
function resize(){
 const w=ui.view.clientWidth,h=ui.view.clientHeight;
 camera.aspect=w/h;camera.fov=w<h?56:44;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
let last=performance.now();
function frame(now){
 const dt=clamp((now-last)/1000,.0001,.042);last=now;
 if(!ui.chart.open){state.t+=dt;update(dt);frameCamera(state,dt);world.update(state,camera,dt);hud();audio.update(state.speed,state.phase==='play');}
 renderer.render(world.scene,camera);requestAnimationFrame(frame);
}
async function init(){
 try{
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.45));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  ui.view.append(renderer.domElement);camera.position.set(2.4,13.4,46.5);look.set(0,1.30,30);camera.lookAt(look);
  resize();window.addEventListener('resize',resize);world=await createScene(renderer);
  ui.start.disabled=false;ui.start.textContent='解缆出发';last=performance.now();requestAnimationFrame(frame);
 }catch(error){console.error(error);ui.start.disabled=false;ui.start.dataset.failed='true';ui.start.textContent='重新下水';}
}
init();
