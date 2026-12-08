import * as T from 'three';
import {createScene,vec} from './scene.js';
import {archive,cargo,flightBounds,hazards,hoops,refuge,sectors,service,start,stowaway} from './flight-data.js';
import {ringedPlanet} from './orbital-sky.js';
import {orbitAudio} from './audio.js';
import {createFlightRadar,drawArrow} from './flight-radar.js';
import {advanceRefuge,createRefuge} from './refuge-state.js';
import {captureProbe,createExploration,exploreStep,fields,fieldPoints,fieldTarget,proximityField,stepFieldMotion} from './exploration.js';

const $=id=>document.getElementById(id);
const ui={world:$('world'),pilot:$('pilot'),intro:$('intro'),start:$('start'),ending:$('ending'),action:$('action'),chart:$('chart'),
 stick:$('stick'),rise:$('rise'),sink:$('sink'),coach:$('coach'),nav:$('navigation'),message:$('message'),progress:$('progress'),
 load:$('tow-load'),radar:$('radar'),echo:$('scan-bearing'),echoName:$('scan-contact'),echoDistance:$('scan-distance'),
 hull:$('hull'),hullValue:$('hull-value'),impact:$('impact-edge'),recoveryFilm:$('recovery-film'),
 serviceEdge:$('service-edge'),cargoEdge:$('cargo-edge')};
const from=p=>vec(...p);
const clamp=T.MathUtils.clamp,damp=T.MathUtils.damp;
const camera=new T.PerspectiveCamera(70,1,.13,1120);
const focus=vec(),ideal=vec(),raised=vec(),delta=vec(),local=vec(),projection=vec(),lateral=vec(),avoidance=vec(),towAxis=vec(),axis=vec(0,1,0);
const towCommand=vec(),lastTowCommand=vec();
const contactNormal=vec(),contactPoint=vec();
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const scanRange=56,scanTime=.76,scanCooldown=2.3,calibrationRange=6.5;
const audio=orbitAudio();
const drawFlightRadar=createFlightRadar($('mini-radar'));
const berthDistance=3.40,cargoDistance=6.15;
const startYaw=.06,startPitch=.26;
const startBody=()=>({pos:from(start),vel:vec(),radius:.82});
const newHull=()=>({integrity:1,lastAt:-10,impact:0,side:0,lockUntil:0,recoverAt:null,returned:false,repair:0});
const pods=()=>cargo.map(spec=>({pos:from(spec.from),vel:vec(),safe:from(spec.from),radius:spec.size*.42,done:false,tuned:false,stress:0,cooldown:0,caught:false}));
const play={
 phase:'intro',player:startBody(),pods:pods(),camera:camera.position,pin:0,tow:-1,load:0,overload:0,settle:[0,0,0],
 time:0,finalTime:0,yaw:startYaw,pitch:startPitch,heading:0,steer:{x:0,z:0},ascend:0,hull:newHull(),servicePin:false,returnCargo:-1,
 flightStep:0,archiveDone:false,eggFound:false,notified:0,scanAt:-10,scanPending:false,scanFocus:-1,scanOrigin:vec(),scanLock:null,echo:null,detected:[false,false,false],
 seenMove:false,lastHit:-10,lastWarn:-10,hold:0,action:null,muted:false,lightOn:false,
 wide:true,chartWide:true,sectorPin:-1,sectorDone:sectors.map(()=>false),viewAim:null,hasTowed:false,marked:false,attachedAt:0,turnStress:0,
 reveal:null,rescue:createRefuge(),exploration:createExploration(),fieldPin:-1,outerAnnounced:false
};
let world,renderer;
const keys=new Set(),vertical=new Map();
const input={stick:null,look:null,x:0,z:0,held:null};
const specials={
 archive:{id:'archive',name:'废弃观测器',p:from(archive),color:'#dbb6fc',icon:'◉'},
 egg:{id:'egg',name:'漂流小物',p:from(stowaway),color:'#ffe0a4',icon:'✦'},
 hoops:{id:'hoops',name:'外环航标',p:from(hoops[0]),color:'#ffd39e',icon:'◌'},
 capsule:{id:'capsule',name:'救生艇',p:vec(),color:'#ffbf9c',icon:'✚'},
 hatch:{id:'hatch',name:'补氧闸门',p:from(refuge.airlock),color:'#a7ffc3',icon:'◎'},
 oxygen:{id:'oxygen',name:'补氧阀',p:from(refuge.oxygen),color:'#a7ffc3',icon:'✦'},
 service:{id:'service',kind:'service',name:'维修环',p:from(service),color:'#77ffe0',icon:'✚'}
};
function makeLabel(id,icon){
 const el=document.createElement('div');el.className='target';el.hidden=true;
 const mark=document.createElement('b'),text=document.createElement('small');
 mark.textContent=icon;el.append(mark,text);$('world-labels').append(el);
 return {id,el,mark,text,p:vec(),x:0,y:0};
}
const labels=[...cargo.map((spec,i)=>makeLabel(i,spec.code)),...Object.values(specials).map(spec=>makeLabel(spec.id,spec.icon))];
const serviceLabel=labels.find(model=>model.id==='service');
const echoMarker=makeLabel('echo','◇');echoMarker.el.classList.add('echo-marker');
const sectorPoints=sectors.map(spec=>from(spec.p));
const trafficPoints=[...sectorPoints,...fieldPoints];
const homeSignal={p:vec(),color:'#d4c6ff',kind:'home'};
const returnPoint=vec(0,2.3,16);
cargo.forEach(({color},i)=>ui.progress.children[i].style.setProperty('--color',color));
function resetInput(){
 input.stick=input.look=input.held=null;input.x=input.z=0;keys.clear();vertical.clear();ui.stick.firstElementChild.style.transform='';
}
function notify(title,line,color='#f4cdff',seconds=2.55){
 ui.message.hidden=false;ui.message.children[0].textContent=title;ui.message.children[1].textContent=line;
 ui.message.style.setProperty('--color',color);play.notified=play.time+seconds;
}
function startFlight(){
 audio.start();resetInput();
 world.bodies.length=world.fixedBodyCount;
 Object.assign(play,{phase:'play',player:startBody(),pods:pods(),pin:0,tow:-1,load:0,overload:0,settle:[0,0,0],
  finalTime:0,yaw:startYaw,pitch:startPitch,heading:0,ascend:0,hull:newHull(),servicePin:false,returnCargo:-1,
  flightStep:0,archiveDone:false,eggFound:false,notified:0,scanAt:-10,scanPending:false,scanFocus:-1,scanLock:null,echo:null,detected:[false,false,false],
  seenMove:false,lastHit:-10,lastWarn:-10,hold:0,action:null,lightOn:false,
  sectorPin:-1,sectorDone:sectors.map(()=>false),viewAim:null,hasTowed:false,marked:false,reveal:null,rescue:createRefuge(),
  exploration:createExploration(),fieldPin:-1,outerAnnounced:false,attachedAt:0,turnStress:0});
 lastTowCommand.set(0,0,0);
 ui.intro.hidden=ui.ending.hidden=true;ui.pilot.hidden=false;ui.coach.hidden=false;
 camera.position.copy(play.player.pos).add(vec(.64,5.4,11.4));focus.copy(play.player.pos).add(vec(0,.65,-6.35));
 ui.message.hidden=true;
}
function lockedSegment(a,b,extra=0){
 const ab=delta.copy(b).sub(a),length=ab.lengthSq();
 if(length<1e-5)return null;
 for(const body of world.bodies){
  if(body.enabled===false)continue;
  const t=clamp(local.copy(body.center).sub(a).dot(ab)/length,0,1);
  if(local.copy(a).addScaledVector(ab,t).distanceToSquared(body.center)<(body.radius+extra)**2)return body;
 }
 return null;
}
function moveBody(body,dt,normal){
 let impact=0;
 const stepCount=Math.max(1,Math.ceil(body.vel.length()*dt/.24)),step=dt/stepCount;
 for(let i=0;i<stepCount;i++){
  body.pos.addScaledVector(body.vel,step);
  for(const {center,radius,enabled,velocity} of world.bodies){
   if(enabled===false)continue;
   const exterior=radius+body.radius;
   const d=local.copy(body.pos).sub(center),length=d.length();
   if(length>=exterior)continue;
   if(length<1e-5)d.set(1,0,0);else d.divideScalar(length);
   const approach=body.vel.dot(d)-(velocity?.dot(d)??0);
   body.pos.copy(center).addScaledVector(d,exterior+.025);
   if(approach<0){
    if(-approach>impact){impact=-approach;normal?.copy(d);}
    body.vel.addScaledVector(d,-1.26*approach);
   }
  }
  for(const key of ['x','y','z']){
   const max=key==='y'?flightBounds.vertical:flightBounds.horizontal;
   if(Math.abs(body.pos[key])<=max)continue;
   body.pos[key]=Math.sign(body.pos[key])*max;body.vel[key]*=-.23;
  }
 }
 return impact;
}
function stashSeed(pod){
 pod.cooldown=1.25;pod.vel.set(0,0,0);
}
function detach(reason){
 const n=play.tow;
 if(n<0)return;
 const spec=cargo[n],pod=play.pods[n];
 play.tow=-1;play.load=0;play.overload=0;play.settle[n]=0;play.pin=n;
 play.returnCargo=n;
 if(reason){
  const pull=towAxis.copy(play.player.pos).sub(pod.pos).normalize();
  audio.cue('snap');world.breakTow(n,play.player.pos,pod.pos,play.time);
  play.player.vel.multiplyScalar(.71).addScaledVector(pull,-1.08);
  pod.vel.multiplyScalar(.79).addScaledVector(pull,.82);
  if(n===2){
   pod.stress++;
   if(pod.stress>=2){
    stashSeed(pod);notify('缆绳断裂 · 种子舱进入保护','缓冲装置已耗尽，舱体将在安全位置重现',spec.color,3.1);return;
   }
  }
  const detail=reason==='obstacle'?'货舱还在漂移，绕过岩块再接住':n===2?'种子舱缓冲受损，追上它再接':'货舱沿原方向漂走，追上它再接';
  notify('缆绳断裂',detail,spec.color,2.65);
 }else{
  pod.vel.multiplyScalar(.26);
  notify('已松开牵引','舱体还在原处附近',spec.color);
 }
}
function attach(index){
 const pod=play.pods[index],spec=cargo[index];
 if(play.tow>=0||pod.done||pod.cooldown||play.player.pos.distanceTo(pod.pos)>6.45)return;
 if(lockedSegment(play.player.pos,pod.pos,.05)){
  notify('牵引线被挡住','绕到能直接看见舱体的一侧',spec.color);audio.cue('warning');return;
 }
 if(!pod.tuned){scan(index);return;}
 play.tow=index;play.pin=index;play.sectorPin=-1;play.fieldPin=-1;play.servicePin=false;play.load=0;play.overload=0;play.detected[index]=true;play.hasTowed=true;
 if(play.returnCargo===index)play.returnCargo=-1;
 play.scanLock=play.echo=null;play.scanPending=false;
 play.attachedAt=play.time;play.turnStress=0;lastTowCommand.set(0,0,0);
 pod.vel.multiplyScalar(.38);
 audio.cue('attach');world.burst(pod.pos,play.time);
 notify(`已接上${spec.name}`,`拖向同色泊位，靠近时松开摇杆`,spec.color,3.05);
}
const dockPoints=cargo.map(spec=>from(spec.dock));
function dockCargo(index){
 const pod=play.pods[index],spec=cargo[index];
 pod.done=true;pod.pos.copy(dockPoints[index]);pod.vel.set(0,0,0);
 world.bodies.push({center:pod.pos,radius:pod.radius+.24});
 play.tow=-1;play.load=0;play.overload=0;play.settle[index]=0;play.marked=false;
 play.pin=play.pods.findIndex(item=>!item.done);
 audio.cue('dock');world.burst(pod.pos,play.time);
 notify(`${spec.name}入位`,spec.description,spec.color,3.15);
 const point=index===0?from(refuge.berth):index===1?play.rescue.position:vec(0,4.45,1.5);
 play.reveal={point,at:play.time,until:play.time+2.8};
}
function moveCargo(dt){
 for(let i=0;i<cargo.length;i++){
  const pod=play.pods[i],spec=cargo[i];
  if(pod.done)continue;
  if(pod.cooldown){
   pod.cooldown=Math.max(0,pod.cooldown-dt);
   if(!pod.cooldown){pod.pos.copy(pod.safe);pod.vel.set(0,0,0);pod.stress=0;world.pulse(pod.pos,play.time);}
   continue;
  }
  const carried=play.tow===i;
  const berth=dockPoints[i];
  if(carried){
   const tether=towAxis.copy(play.player.pos).sub(pod.pos),span=tether.length();
   const blocked=lockedSegment(play.player.pos,pod.pos,.06);
   tether.divideScalar(Math.max(span,.001));
   const difference=avoidance.copy(play.player.vel).sub(pod.vel),axial=difference.dot(tether);
   const lateralSpeed=Math.sqrt(Math.max(0,difference.lengthSq()-axial**2));
   const stretch=Math.max(0,span-2.58);
   pod.vel.addScaledVector(tether,dt*stretch*6.9/spec.mass);
   pod.vel.multiplyScalar(Math.exp(-1.42*dt));
   const taut=blocked?1:clamp(Math.max(0,span-3.08)*.26+Math.max(0,axial)*.106+lateralSpeed*(i===2?.073:.064),0,1);
   play.load=damp(play.load,taut,taut>play.load?10:5.7,dt);
   const jerk=1.52+play.turnStress*4.25;
   const loading=blocked?1.32:Math.max(0,taut-(i===2?.60:.64))*jerk+(span>7.25?.57:0);
   const looseControls=Math.hypot(play.steer.x,play.steer.z,play.ascend)<.28;
   const easing=looseControls?1.45:play.turnStress>.21?.20:.53;
   const newlyAttached=play.time-play.attachedAt<.28;
   play.overload=clamp(play.overload+dt*(loading>0&&!newlyAttached?loading:-easing),0,1);
   if(play.load>.60)play.player.vel.addScaledVector(tether,-(play.load-.60)*dt*13.8);
   if((play.load>.76||play.overload>.30)&&play.time-play.lastWarn>1.45){
    play.lastWarn=play.time;audio.cue('warning');
    notify('过载 · 拖船正在被拽慢',blocked?'松开摇杆，再绕过障碍':'松开摇杆，让货舱跟上',spec.color,1.45);
   }
   if(play.overload===1){detach(blocked?'obstacle':'tension');continue;}
   const speed=play.player.vel.length();
   const aligned=play.player.pos.distanceTo(berth)<berthDistance&&pod.pos.distanceTo(berth)<cargoDistance&&!blocked;
   if(aligned&&speed<spec.safeSpeed){
    play.settle[i]=Math.min(1,play.settle[i]+dt*1.22);
    // The dock holds the tug just outside the bay while the cargo seats.
    if(play.player.pos.distanceTo(berth)<2.52){
     const outward=local.copy(play.player.pos).sub(berth);
     outward.z=Math.max(outward.z,.76);
     play.player.pos.addScaledVector(outward.normalize(),dt*3.55);
    }
    pod.vel.addScaledVector(local.copy(berth).sub(pod.pos),dt*7.2);
    pod.vel.multiplyScalar(Math.exp(-dt*4.1));
    if(play.settle[i]===1&&play.player.pos.distanceTo(berth)>=2.20){dockCargo(i);continue;}
   }else play.settle[i]=Math.max(0,play.settle[i]-dt*1.77);
   if(span<4.9&&!blocked&&play.load<.30&&pod.vel.length()<5&&pod.pos.distanceTo(pod.safe)>1.55)pod.safe.copy(pod.pos);
  }else{
   pod.vel.multiplyScalar(Math.exp(-1.10*dt));
  }
  const strike=moveBody(pod,dt);
  const separation=avoidance.copy(pod.pos).sub(play.player.pos);
  const distance=separation.length(),gap=play.player.radius+pod.radius+.31;
  if(distance<gap&&distance>.001){
   separation.divideScalar(distance);
   const candidate=lateral.copy(play.player.pos).addScaledVector(separation,gap);
   if(!lockedSegment(pod.pos,candidate,pod.radius*.78))pod.pos.copy(candidate);
   const relative=pod.vel.dot(separation);
   if(relative<0)pod.vel.addScaledVector(separation,-relative);
  }
  if(!carried||strike<2.4||play.time-play.lastHit<.38)continue;
  play.lastHit=play.time;world.burst(pod.pos,play.time);audio.cue('impact');
  if(i!==2){
   play.load=Math.max(play.load,Math.min(1,strike*.13));
   play.overload=Math.min(1,play.overload+strike*.09);
   continue;
  }
  pod.stress+=strike>5.1?2:1;
  if(pod.stress<2){
   notify('种子舱的缓冲灯变红','避开碎石，沿冰脊下方慢慢过去',spec.color);
  }else{
   detach();stashSeed(pod);
   notify('种子舱进入保护','舱体会在上一个安全位置重新亮起',spec.color,3.3);
  }
 }
}
function hitHull(speed){
 const {hull,player:p}=play;
 if(speed<1.9||play.time-hull.lastAt<.34)return;
 hull.lastAt=play.time;hull.impact=speed;
 const side=local.copy(contactNormal).applyAxisAngle(axis,-play.yaw).x;
 hull.side=Math.abs(side)>.18?Math.sign(side):1;
 world.strike(contactPoint.copy(p.pos).addScaledVector(contactNormal,-p.radius),contactNormal,speed,play.time);
 if(speed<4.55){
  audio.cue('impact',-side*.82);
  p.vel.addScaledVector(contactNormal,.75);
  notify('擦碰 · 航向偏移','松手，再绕开障碍','#ffd5a3',1.22);return;
 }
 audio.cue('hullHit',-side*.82);
 const damage=Math.min(.48,.095+(speed-4.55)*.035);
 hull.integrity=Math.max(0,hull.integrity-damage);
 hull.lockUntil=play.time+Math.min(.65,.23+speed*.027);
 play.scanPending=false;input.held=null;play.hold=0;
 const snapSpeed=play.tow===2?5.75:6.65;
 const tetherLost=play.tow>=0&&(hull.integrity===0||speed>=snapSpeed||play.overload+damage>.84);
 if(tetherLost)detach('impact');
 else if(play.tow>=0)play.overload+=damage*.92;
 p.vel.multiplyScalar(.56).addScaledVector(contactNormal,1.1+speed*.20);
 if(hull.integrity===0){
  if(play.returnCargo<0&&play.scanLock?.kind==='cargo')play.returnCargo=play.scanLock.index;
  hull.recoverAt=play.time;hull.returned=false;play.action=play.echo=play.scanLock=null;play.reveal=play.viewAim=null;
  play.steer.x=play.steer.z=play.ascend=0;resetInput();audio.cue('recovery');
  notify('船体失去动力','维修环正在应急回收拖船','#ff875f',2.5);return;
 }
 notify(`船体 ${Math.ceil(hull.integrity*100)}% · 推力下降`,tetherLost?'撞击震断缆绳，货舱正在漂走':'可飞回青色维修环','#ffad80',2.35);
}
function recoverTug(dt){
 const {hull,player}=play;
 if(hull.recoverAt===null)return false;
 const age=play.time-hull.recoverAt;
 if(!hull.returned){
  player.vel.multiplyScalar(Math.exp(-dt*3.6));moveBody(player,dt);
 }
 if(age>=1.06&&!hull.returned){
  player.pos.copy(specials.service.p).add(vec(0,0,.8));player.vel.set(0,0,0);
  hull.returned=true;play.yaw=startYaw;play.heading=0;play.pitch=startPitch;
  focus.copy(player.pos).add(vec(0,.65,-6.35));camera.position.copy(player.pos).add(vec(.64,5.4,11.4));
 }
 if(age>=1.88){
  hull.recoverAt=null;hull.integrity=.65;hull.impact=0;
  if(play.returnCargo<0)play.returnCargo=play.pods.findIndex((pod,i)=>play.detected[i]&&!pod.done);
  resetInput();world.pulse(specials.service.p,play.time);audio.cue('repair');
  notify('应急回收 · 船体 65%','维修环正在恢复推进器',specials.service.color,2.6);
 }
 moveCargo(dt);updateRescue(dt);
 return true;
}
function atService(){
 const p=play.player.pos,point=specials.service.p;
 return play.hull.integrity<1&&p.distanceToSquared(point)<2.50**2&&Math.abs(p.y-point.y)<1.50;
}
function autoRepair(dt){
 const {hull,player,steer,ascend}=play;
 if(!atService()||Math.hypot(steer.x,steer.z,ascend)>.11||player.vel.length()>2.3){
  hull.repair=Math.max(0,hull.repair-dt*1.5);return;
 }
 if(hull.repair===0)audio.cue('repair');
 player.vel.multiplyScalar(Math.exp(-dt*8));
 hull.repair=Math.min(1,hull.repair+dt*.61);
 if(hull.repair<1)return;
 hull.integrity=1;hull.lockUntil=0;hull.repair=0;
 if(play.servicePin)play.marked=play.servicePin=false;
 if(play.scanLock?.kind==='service')play.scanLock=play.echo=null;
 world.pulse(specials.service.p,play.time);audio.cue('scanReturn');
 notify('船体已修复','推进器恢复全推力',specials.service.color,2.2);
}
function scan(index=-1){
 if(play.time-play.scanAt<scanCooldown)return;
 play.scanAt=play.time;play.scanPending=true;play.scanFocus=index;play.scanOrigin.copy(play.player.pos);
 play.marked=play.servicePin=false;play.fieldPin=play.sectorPin=-1;
 world.transmit(play.scanOrigin,play.time,index>=0?calibrationRange+2:scanRange,scanTime);audio.cue('scan');
}
function calibrateTether(index){
 const pod=play.pods[index],spec=cargo[index],p=play.player.pos;
 if(pod.done||pod.cooldown||p.distanceToSquared(pod.pos)>calibrationRange**2||lockedSegment(p,pod.pos,.05)){
  audio.cue('warning');notify('货舱未校准','靠近舱体，保持缆绳路径无遮挡',spec.color,2);return;
 }
 play.detected[index]=pod.tuned=true;play.pin=index;play.scanLock=null;
 world.burst(pod.pos,play.time);audio.cue('scanReturn');
 notify(`${spec.name}已校准`,'现在可以接上牵引',spec.color,1.85);
}
const routeAxis=vec(),routeSide=vec(),routeUp=vec(),routePoint=vec(),routeDiagonalA=vec(),routeDiagonalB=vec();
const surveyPoints=hoops.map(from);
function scanContact(kind,index=0){
 const state=play.exploration;
 if(kind==='cargo'){
  const pod=play.pods[index];
  if(!pod.done&&!pod.cooldown)return {...cargo[index],p:pod.pos,kind,index,priority:36};
 }else if(kind==='field'){
  if(!state.done[index]&&!(index===2&&state.captured))return {...fields[index],p:fieldTarget(state,index),kind,index,priority:7};
 }else if(kind==='rescue'&&!play.lightOn&&play.pods.every(pod=>pod.done)){
  const target=play.rescue.entered?specials.oxygen:specials.hatch;
  return {...target,kind,index,priority:36};
 }else if(kind==='sector'&&!play.sectorDone[index]){
  return {...sectors[index],p:sectorPoints[index],kind,index,priority:1};
 }else if(kind==='archive'&&!play.archiveDone){
  return {...specials.archive,kind,index,priority:0};
 }else if(kind==='hoops'&&play.flightStep<hoops.length){
  return {...specials.hoops,p:surveyPoints[play.flightStep],kind,index,priority:0};
 }else if(kind==='service'&&play.hull.integrity<1){
  return {...specials.service,kind,index,priority:play.hull.integrity<.50?38:6};
 }else if(kind==='home')return {...homeSignal,p:returnPoint,name:'主站返航信号',index,priority:0};
 return null;
}
function receiveScan(){
 if(play.scanFocus>=0){calibrateTether(play.scanFocus);return;}
 const origin=play.scanOrigin;
 const contacts=[...cargo.map((_,i)=>scanContact('cargo',i)),...fields.map((_,i)=>scanContact('field',i)),
  ...sectors.map((_,i)=>scanContact('sector',i)),scanContact('rescue'),scanContact('archive'),scanContact('hoops'),scanContact('service')]
  .filter(Boolean).map(contact=>({...contact,distance:origin.distanceTo(contact.p)}));
 const localContacts=contacts.filter(contact=>contact.distance<=scanRange);
 for(const {kind,index} of localContacts){
  if(kind==='cargo')play.detected[index]=true;
  if(kind==='field')play.exploration.known[index]=true;
 }
 const last=play.scanLock,repeat=last?.origin.distanceToSquared(origin)<9;
 const key=item=>`${item.kind}:${item.index}`;
 if(repeat){
  const order=last.order;
  localContacts.sort((a,b)=>(order.get(key(a))??order.size)-(order.get(key(b))??order.size));
 }else localContacts.sort((a,b)=>(a.distance-a.priority)-(b.distance-b.priority));
 const previous=localContacts.findIndex(item=>item.kind===last?.kind&&item.index===last.index);
 const target=localContacts.length===0?contacts.reduce((best,item)=>!best||item.distance<best.distance?item:best,null)??scanContact('home'):
  localContacts[repeat&&previous>=0?(previous+1)%localContacts.length:0];
 const distant=origin.distanceToSquared(target.p)>scanRange**2;
 const order=new Map(localContacts.map((item,i)=>[key(item),i]));
 play.scanLock={kind:target.kind,index:target.index,distant,order,origin:repeat?last.origin:origin.clone(),at:play.time};
 const bearing=local.copy(target.p).sub(origin).applyAxisAngle(axis,-play.yaw);
 audio.cue(distant?'scanWeak':'scanReturn',clamp(bearing.x/Math.max(1,bearing.length())*.86,-.86,.86));
}
function scanDetour(target,obstacle,previous){
 const p=play.player.pos;
 if(previous?.route&&previous.obstacle===obstacle&&p.distanceToSquared(previous.route)>5&&!lockedSegment(p,previous.route,.95))return previous.route;
 routeAxis.copy(target).sub(p).normalize();routeSide.crossVectors(axis,routeAxis);
 if(routeSide.lengthSq()<.04)routeSide.set(1,0,0).addScaledVector(routeAxis,-routeAxis.x);
 routeSide.normalize();routeUp.crossVectors(routeAxis,routeSide).normalize();
 routeDiagonalA.copy(routeSide).add(routeUp).normalize();routeDiagonalB.copy(routeSide).sub(routeUp).normalize();
 let best=null,score=Infinity;
 for(const offset of [routeSide,routeUp,routeDiagonalA,routeDiagonalB])for(const sign of [-1,1])for(const width of [1.16,1.55]){
  routePoint.copy(obstacle.center).addScaledVector(offset,sign*(obstacle.radius*width+2.8));
  if(Math.abs(routePoint.y)>flightBounds.vertical-1||Math.max(Math.abs(routePoint.x),Math.abs(routePoint.z))>flightBounds.horizontal-1)continue;
  if(lockedSegment(p,routePoint,.95)||lockedSegment(routePoint,target,.65)===obstacle)continue;
  const cost=p.distanceTo(routePoint)+routePoint.distanceTo(target)+Math.abs(routePoint.y-p.y)*.22;
  if(cost<score){score=cost;best=routePoint.clone();}
 }
 return best;
}
function updateScan(){
 const age=play.time-play.scanAt;
 if(play.tow>=0||play.marked){play.echo=null;return;}
 if(age<scanTime){play.echo=null;return;}
 if(play.scanPending){play.scanPending=false;receiveScan();}
 const lock=play.scanLock;
 const target=lock&&scanContact(lock.kind,lock.index);
 if(!target){play.echo=null;return;}
 const p=play.player.pos,distance=p.distanceTo(target.p);
 const obstacle=lock.distant?null:lockedSegment(p,target.p,.85);
 const previous=play.echo;
 const wait=obstacle&&previous?.obstacle===obstacle&&!previous.route&&play.time<previous.retry;
 const route=obstacle&&!wait?scanDetour(target.p,obstacle,previous):null;
 play.echo={...target,distance,obstacle,route,retry:wait?previous.retry:play.time+.20,distant:lock.distant,at:lock.at};
}
function playAction(action){
 if(!action||play.phase!=='play'||ui.chart.open)return;
 if(action.kind==='attach'){attach(action.index);return;}
 if(action.kind==='detach'){detach();return;}
 if(action.kind==='scan'){scan(action.index);return;}
 if(action.kind==='probe'){
  if(!captureProbe(play.exploration,play.player)){
   notify('探针还在滑走','松开摇杆，等它靠近再接','#ffcd9b',1.7);return;
  }
  audio.cue('attach');world.burst(play.exploration.probe,play.time);
  notify('已接住探针','它正在飞回维修座','#ffcd9b',2.2);return;
 }
 if(action.kind==='traceAirlock'){
  world.pulse(specials.hatch.p,play.time);audio.cue('scan');
  notify('补氧阀还没接通','先飞过外侧的绿色闸门',specials.hatch.color);return;
 }
 if(action.kind==='capsule'){
  const state=play.rescue;
  if(!play.pods[1].done)notify('救生艇收不到信号','远处的通信舱能让它找到泊位','#8cf2ff');
  else if(!play.pods[0].done)notify('救生艇停在外面','主站需要供电，救援泊架才能展开','#ffbf79');
  else if(!play.pods[2].done)notify('救生艇在等氧气','种子舱能让备用温室恢复供氧','#efa1fa');
  else notify('救生艇已接上氧气管','飞过亮起的绿色闸门，再打开补氧阀','#a7ffc3');
  audio.cue('scan');return;
 }
 if(action.kind==='sector'){
  const spec=sectors[action.index],point=sectorPoints[action.index];
  play.sectorDone[action.index]=true;
  if(play.sectorPin===action.index)play.sectorPin=-1;
  world.burst(point,play.time);world.pulse(point,play.time);audio.cue('found');
  notify(spec.result,spec.detail,spec.color,3.2);
  if(action.index===2){
   const bearing=local.copy(play.player.pos).sub(from(ringedPlanet));
   play.viewAim={yaw:Math.atan2(bearing.x,bearing.z),until:play.time+2.3};
  }
  return;
 }
 if(action.kind==='egg'){
  play.eggFound=true;world.burst(specials.egg.p,play.time);audio.cue('found');
  notify('发现彩蛋 · 舱外乘客','船员绑在旧物资箱上的小小纪念品','#ffe1a4',3.4);
 }
}
function detectAction(){
 const p=play.player.pos;
 if(!play.lightOn&&play.rescue.airlock>.86&&p.distanceTo(specials.oxygen.p)<2.95){
  return play.rescue.entered?{kind:'ignite',title:'打开补氧阀',hint:'按住，直到氧气进入救生艇',color:specials.oxygen.color}:
   {kind:'traceAirlock',title:'检查补氧阀',hint:'外侧闸门尚未通过',color:specials.hatch.color};
 }
 const servicing=atService();
 if(play.tow>=0)return {kind:'detach',title:'松开牵引',hint:servicing?'停稳后维修环自动检修':'飞入同色泊位可自动交接',color:cargo[play.tow].color};
 if(servicing)return null;
 let nearest=-1,best=6.35;
 play.pods.forEach((pod,i)=>{
  const d=p.distanceTo(pod.pos);
  if(!pod.done&&!pod.cooldown&&d<best&&!lockedSegment(p,pod.pos,.03)){nearest=i;best=d;}
 });
 if(nearest>=0){
  const spec=cargo[nearest];
  if(play.pods[nearest].tuned)return {kind:'attach',index:nearest,title:'接上牵引',hint:spec.name,color:spec.color};
  return {kind:'scan',index:nearest,title:'扫描货舱',hint:scanHint(`${spec.name} · 校准牵引`),color:spec.color};
 }
 if(!play.lightOn&&p.distanceTo(play.rescue.position)<4.5)return {kind:'capsule',title:'查看救生艇',hint:'确认它还缺什么',color:'#ffd294'};
 const catchDistance=play.action?.kind==='probe'?6.15:5.4;
 if(!play.exploration.captured&&p.distanceToSquared(play.exploration.probe)<catchDistance**2){
  return {kind:'probe',title:'接住探针',hint:'靠近后减速',color:fields[2].color};
 }
 const sector=sectorPoints.findIndex((point,i)=>!play.sectorDone[i]&&p.distanceToSquared(point)<5.2**2&&!lockedSegment(p,point));
 if(sector>=0){
  const spec=sectors[sector];
  return {kind:'sector',index:sector,title:spec.title,hint:spec.name,color:spec.color};
 }
 if(!play.archiveDone&&p.distanceTo(specials.archive.p)<4.4&&!lockedSegment(p,specials.archive.p))return {kind:'archive',title:'读取旧信号',hint:'松开摇杆，长按扫描',color:specials.archive.color};
 if(!play.eggFound&&p.distanceTo(specials.egg.p)<3.1&&!lockedSegment(p,specials.egg.p))return {kind:'egg',title:'查看漂流物',hint:'物资箱后面有动静',color:specials.egg.color};
 return {kind:'scan',title:'脉冲扫描',hint:scanHint(play.echo?.distant?'靠近后再扫':play.echo?'再扫可切换信号':'定位货舱与沿途活动'),color:'#b5dcff'};
}
function scanHint(ready){
 const elapsed=play.time-play.scanAt;
 return elapsed<scanTime?'等待回波…':elapsed<scanCooldown?'充能中':ready;
}
function performHold(dt){
 const action=play.action;
 if(!input.held||!action||input.held.kind!==action.kind||play.player.vel.length()>3.55){
  play.hold=Math.max(0,play.hold-dt*2.4);return;
 }
 play.hold=Math.min(1,play.hold+dt*(action.kind==='ignite'?.67:.88));
 if(play.hold<1)return;
 input.held=null;play.hold=0;
 if(action.kind==='archive'){
  play.archiveDone=true;world.pulse(specials.archive.p,play.time);audio.cue('found');
  notify('找回一段旧录音','“种子还在休眠。把它们平安送回家。”',specials.archive.color,4.0);
 }else if(action.kind==='ignite'){
  play.phase='ending';play.finalTime=0;play.lightOn=true;resetInput();audio.cue('ending');
  world.burst(specials.oxygen.p,play.time);world.pulse(specials.oxygen.p,play.time);
  notify('氧气送入救生艇','它可以安全离站了',specials.oxygen.color);
 }
}
function updateRescue(dt){
 const change=advanceRefuge(play.rescue,play.pods,play.time,dt,play.lightOn);
 if(play.phase!=='play')return;
 if(play.rescue.phase==='adrift'&&play.time>=play.rescue.distressAt&&play.player.pos.distanceTo(play.rescue.position)<19){
  const direction=local.copy(play.rescue.position).sub(play.player.pos).applyAxisAngle(axis,-play.yaw);
  audio.cue('distress',clamp(direction.x/10,-.82,.82));play.rescue.distressAt=play.time+7.2;
 }
 if(change==='berthed'){
  audio.cue('found');world.burst(play.rescue.position,play.time);
  notify('救生艇靠上了泊架',play.pods[2].done?'绿色补氧闸门正在开启':'恢复温室后就能给它补氧','#a7ffc3',3.1);
 }
 if(!play.rescue.entered&&play.rescue.airlock>.86&&play.player.pos.distanceTo(specials.hatch.p)<1.65){
  play.rescue.entered=true;world.burst(specials.hatch.p,play.time);audio.cue('found');
  notify('已穿过补氧闸门','前面的补氧阀通向救生艇','#a7ffc3',2.4);
 }
}
function announceExploration(events){
 const event=events.find(item=>item.kind==='complete')??events.find(item=>item.kind==='sample')??events[0];
 if(!event)return;
 const {index,p}=event,spec=fields[index];
 if(event.kind==='complete'){
  const outcomes=[['航道打开了','碎石门保持开启，暖色航标通往晨侧中继站'],
   ['三颗冰晶已采集','冰环采样场的样本罐亮起来了'],['探针回到维修座','西南航标重新开始发信号'],
   ['反射架已对准','光束照亮了通往观景台的方向']];
  if(play.fieldPin===index){play.fieldPin=-1;play.marked=false;}
  world.burst(p,play.time);audio.cue('found');notify(...outcomes[index],spec.color,2.6);
 }else if(event.kind==='sample'){
  world.pulse(p,play.time);audio.cue('found');
  const count=play.exploration.sample.filter(value=>value===1).length;
  notify('冰晶已采集 · '+count+'/3','附近还有冰尘在闪光',spec.color,1.8);
  if(play.player.vel.length()<1.5){
   play.reveal={point:fieldTarget(play.exploration,1),at:play.time,until:play.time+2.18};
  }
 }else if(play.tow<0){
  audio.cue('scan');notify('发现 '+spec.name,['看岩块何时分开','在冰晶旁停一停','循着闪动的光点追上探针','在反射架旁朝紫色镜面转向'][index],spec.color,2.1);
 }
}
function updateTowTurn(drive,ability,dt){
 if(play.tow<0||drive.lengthSq()<(ability*.62)**2){
  lastTowCommand.set(0,0,0);play.turnStress=Math.max(0,play.turnStress-dt*2.4);return;
 }
 towCommand.copy(drive).normalize();
 const sharp=lastTowCommand.lengthSq()>.5&&lastTowCommand.dot(towCommand)<.31;
 play.turnStress=sharp?1:Math.max(0,play.turnStress-dt*.70);
 lastTowCommand.copy(towCommand);
}
function updateFlight(dt){
 const {player,hull}=play;
 stepFieldMotion(play.exploration,play.time,dt);world.fieldsView.layout(play.exploration,dt);
 if(recoverTug(dt))return;
 const remote=T.MathUtils.smoothstep(Math.hypot(player.pos.x,player.pos.z),34,60);
 const traffic=trafficPoints.some(point=>player.pos.distanceToSquared(point)<15**2);
 const drag=play.tow<0?1:1-.30*T.MathUtils.smoothstep(play.load,.56,.97);
 const cruise=play.tow<0?11.2+remote*(traffic?2.2:9.4):(play.tow===2?6.45:8.1)*drag;
 const ability=cruise*(play.wide?1:.59)*(.50+.50*hull.integrity);
 const x=clamp(input.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),-1,1);
 const z=clamp(input.z+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp')),-1,1);
 const y=clamp(Array.from(vertical.values()).reduce((sum,n)=>sum+n,0)+Number(keys.has('KeyE')||keys.has('PageUp'))-Number(keys.has('KeyQ')||keys.has('PageDown')),-1,1);
 if(x||z||y){play.seenMove=true;ui.coach.hidden=true;}
 if(x||z||y||play.reveal&&play.time>=play.reveal.until)play.reveal=null;
 if(play.viewAim){
  if(play.time>play.viewAim.until||x||z||y)play.viewAim=null;
  else{
   const angle=play.viewAim.yaw-play.yaw;
   play.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*3.4));
   play.pitch=damp(play.pitch,.12,3.4,dt);
  }
 }
 play.steer.x=x;play.steer.z=z;play.ascend=y;
 const drive=local.set(x,y*.85,z).clampLength(0,1).applyAxisAngle(axis,play.yaw).multiplyScalar(ability);
 drive.y*=Math.min(1,11.2/cruise);
 if(play.time<hull.lockUntil)drive.multiplyScalar(.12);
 updateTowTurn(drive,ability,dt);
 player.vel.lerp(drive,1-Math.exp(-dt*(play.time<hull.lockUntil?2.15:x||y||z?4.75:6.8)));
 if(x||z){
  const angle=Math.atan2(-drive.x,-drive.z)-play.heading;
  play.heading+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*6.4));
 }
 if(keys.has('KeyJ'))play.yaw-=dt*1.55;
 if(keys.has('KeyL'))play.yaw+=dt*1.55;
 hitHull(moveBody(player,dt,contactNormal));
 if(hull.recoverAt!==null)return;
 moveCargo(dt);
 autoRepair(dt);
 if(play.flightStep<hoops.length&&player.pos.distanceTo(from(hoops[play.flightStep]))<2.07){
  const point=from(hoops[play.flightStep++]);world.burst(point,play.time);audio.cue('found');
  if(play.flightStep===hoops.length)notify('外环太阳帆已解锁','空间站展开两片备用太阳帆','#ffd69c',3.1);
  else notify(`外环航标 ${play.flightStep}/3`,'沿亮起来的下一道环飞过去','#ffd69c',1.85);
 }
 updateRescue(dt);announceExploration(exploreStep(play.exploration,player,play.yaw,play.tow,dt));
 updateScan();
 const perimeter=Math.max(Math.abs(player.pos.x),Math.abs(player.pos.z));
 if(perimeter<68)play.outerAnnounced=false;
 if(perimeter>82&&!play.outerAnnounced&&!proximityField(play.exploration,player.pos)&&!traffic){
  play.outerAnnounced=true;notify('航区外缘','小雷达的浅色箭头指回主站','#d4c6ff',2.5);
 }
 play.action=detectAction();performHold(dt);
}
function cameraClearance(anchor,goal){
 const ray=delta.copy(goal).sub(anchor),distance=ray.length();
 let fraction=1;
 for(const {center,radius,enabled} of world.bodies){
  if(enabled===false)continue;
  const fit=avoidance.copy(center).sub(anchor),u=fit.dot(ray)/Math.max(distance,.01);
  if(u<=0||u>distance+.95)continue;
  const margin=radius+.55,lateralDistance=fit.lengthSq()-u*u;
  if(lateralDistance<margin*margin)fraction=Math.min(fraction,Math.max(.15,(u-Math.sqrt(margin*margin-lateralDistance)-.17)/distance));
 }
 return fraction;
}
function hangCamera(dt){
 const time=play.time,p=play.player.pos;
 if(play.phase==='intro'){
  const a=time*.087;
  ideal.set(7+Math.sin(a)*8,12+Math.cos(a)*2,38+Math.cos(a)*4);
  local.set(-1.2,2.5,8);
 }else if(play.phase==='ending'||play.phase==='won'){
  const t=Math.min(1,play.finalTime/5.2),e=T.MathUtils.smoothstep(t,0,1);
  ideal.set(20-e*11,11+e*5,22-e*5.5);local.set(0,2.33+e*1.25,0).lerp(play.rescue.position,.31+e*.22);
 }else{
  let yaw=play.yaw;
  const pitch=play.pitch,offset=play.wide?11.5:9.15;
  let weight=0;
  if(play.reveal){
   const {point,at,until}=play.reveal;
   weight=T.MathUtils.smoothstep(time-at,0,.58)*T.MathUtils.smoothstep(until-time,0,.68);
   const bearing=Math.atan2(p.x-point.x,p.z-point.z)-yaw;
   yaw+=Math.atan2(Math.sin(bearing),Math.cos(bearing))*.92*weight;
  }
  const y=Math.sin(pitch)*(play.wide?7.9:6.5)+(play.wide?3.15:2.1),ahead=play.wide?6.6:4.92;
  ideal.set(Math.sin(yaw)*offset,y,Math.cos(yaw)*offset).add(p);
  local.set(-Math.sin(yaw)*ahead,.81,-Math.cos(yaw)*ahead).add(p);
  if(play.reveal)local.lerp(play.reveal.point,.63*weight);
  let fraction=cameraClearance(p,ideal);
  if(fraction<.86){
   raised.copy(ideal);raised.y+=3.35;
   const higher=cameraClearance(p,raised);
   if(higher>fraction+.11){fraction=higher;ideal.copy(raised);}
  }
  if(fraction<1)ideal.lerp(p,1-fraction);
 }
 const amount=1-Math.exp(-dt*(play.phase==='play'?9.5:3.45));
 focus.lerp(local,amount);camera.position.lerp(ideal,amount);
 if(play.phase==='play'){
  for(const {center,radius,enabled} of world.bodies){
   if(enabled===false)continue;
   const a=delta.copy(camera.position).sub(center),d=a.length();
   if(d<radius+.23&&d>.001)camera.position.copy(center).addScaledVector(a,(radius+.25)/d);
  }
 }
 const portrait=camera.aspect<.66;
 const wide=play.phase!=='play'||play.wide;
 const targetFov=wide?(portrait?69:57):(portrait?57:45);
 if(Math.abs(camera.fov-targetFov)>.035){
  camera.fov=damp(camera.fov,targetFov,8.15,dt);camera.updateProjectionMatrix();
 }
 camera.lookAt(focus);camera.updateMatrixWorld(true);
 if(play.phase==='play'&&!reduceMotion.matches){
  const {hull}=play,age=play.time-hull.lastAt;
  if(age<.55){
   camera.rotateZ(hull.side*Math.sin(age*24)*Math.min(.087,hull.impact*.008)*Math.exp(-age*7));
   camera.updateMatrixWorld(true);
  }
 }
}
function navTarget(){
 if(play.servicePin&&play.hull.integrity<1)return {...specials.service,label:specials.service.name,kind:'service'};
 if(play.tow>=0){
  const i=play.tow;
  return {p:dockPoints[i],label:`${cargo[i].name}泊位`,color:cargo[i].color,kind:'dock'};
 }
 if(play.fieldPin>=0){
  const i=play.fieldPin,spec=fields[i];
  return {p:fieldTarget(play.exploration,i),label:spec.name,color:spec.color,kind:'field'};
 }
 if(play.sectorPin>=0){
  const spec=sectors[play.sectorPin];
  return {p:sectorPoints[play.sectorPin],label:spec.name,color:spec.color};
 }
 if(play.pin>=0&&!play.pods[play.pin].done){
  const item=play.pods[play.pin],spec=cargo[play.pin];
  return {p:item.pos,label:spec.name,color:spec.color};
 }
 if(!play.pods.every(item=>item.done))return null;
 if(!play.lightOn){
  const target=play.rescue.entered?specials.oxygen:specials.hatch;
  return {p:target.p,label:target.name,color:target.color};
 }
 return null;
}
function renderNav(target){
 ui.nav.hidden=!target;
 if(!target)return;
 const diff=delta.copy(target.p).sub(play.player.pos);
 const direct=local.copy(diff).applyAxisAngle(axis,-play.yaw);
 const visualAngle=Math.atan2(direct.x,-direct.z);
 $('direction').style.setProperty('--angle',visualAngle+'rad');
 ui.nav.style.setProperty('--target',target.color);
 $('task').textContent=target.label;
 $('distance').textContent=diff.length()<3?'已接近':Math.round(diff.length())+' m';
 $('level').textContent=Math.abs(diff.y)>1.35?`${diff.y>0?'↑ 升':'↓ 降'} ${Math.round(Math.abs(diff.y))} m`:'';
}
function approachGuide(target){
 if(!target)return {};
 const {x,y,z}=play.player.pos;
 const horizontal=Math.hypot(target.p.x-x,target.p.z-z),height=target.p.y-y;
 const dock=target.kind==='dock';
 if(horizontal<12&&Math.abs(height)>(dock?1.55:2.1)){
  if(dock&&play.load>.64)return {};
  const rising=height>0;
  return {lift:rising?'rise':'sink',icon:rising?'↑':'↓',line:rising?'升高对准泊位':'下降对准泊位'};
 }
 if(!dock||play.load>.64)return {};
 const i=play.tow;
 if(play.settle[i]>.02)return {icon:'◎',line:'泊位正在接管'};
 if(horizontal<9&&play.player.vel.length()>cargo[i].safeSpeed)return {brake:true,icon:'Ⅱ',line:'松开摇杆减速'};
 if(play.player.pos.distanceTo(target.p)<berthDistance&&play.pods[i].pos.distanceTo(target.p)>=cargoDistance){
  return {icon:'◎',line:'等货舱靠近'};
 }
 return {};
}
function renderEcho(echo){
 const panel=ui.echo;
 panel.hidden=!echo;echoMarker.el.hidden=true;
 if(!echo)return;
 const p=play.player.pos,diff=delta.copy(echo.route??echo.p).sub(p);
 const bearing=local.copy(diff).applyAxisAngle(axis,-play.yaw);
 const lift=Math.abs(diff.y)>1.6?`${diff.y>0?'↑':'↓'} ${Math.round(Math.abs(diff.y))} m`:'';
 const direction=Math.atan2(bearing.x,-bearing.z);
 panel.style.setProperty('--echo',echo.color);panel.style.setProperty('--bearing',direction+'rad');
 const name=echo.distant&&echo.kind!=='home'?'微弱回波':echo.name;
 const details=echo.distant?'循方向靠近':`${Math.round(echo.distance)} m${echo.route?' · 绕行':echo.obstacle?' · 有遮挡':''}${lift?' · '+lift:''}`;
 if(ui.echoName.textContent!==name)ui.echoName.textContent=name;
 if(ui.echoDistance.textContent!==details)ui.echoDistance.textContent=details;
 if(echo.distant||echo.obstacle&&!echo.route||diff.length()>34)return;
 if(!echo.route&&(echo.kind==='cargo'||echo.kind==='rescue')&&echo.distance<8.7)return;
 projection.copy(echo.route??echo.p);projection.y+=echo.route ? .2 : 1.45;
 if(lockedSegment(camera.position,projection))return;
 projection.project(camera);
 const x=(projection.x+1)*ui.world.clientWidth*.5,y=(1-projection.y)*ui.world.clientHeight*.5;
 if(projection.z<=0||projection.z>=1||x<31||x>ui.world.clientWidth-31||y<126||y>ui.world.clientHeight-213)return;
 echoMarker.el.hidden=false;echoMarker.el.style.setProperty('--color',echo.color);
 echoMarker.el.style.left=x+'px';echoMarker.el.style.top=y+'px';
 echoMarker.mark.textContent=echo.route?'↷':'◇';echoMarker.text.textContent=echo.route?'绕行':'回波';
}
function renderLabels(guide){
 const w=ui.world.clientWidth,h=ui.world.clientHeight,p=play.player.pos;
 for(const model of labels){
  if(typeof model.id==='number'){
   const i=model.id,pod=play.pods[i],spec=cargo[i],dock=play.tow===i;
   model.p.copy(dock?dockPoints[i]:pod.pos);
   const range=p.distanceTo(model.p);
   const returning=play.returnCargo===i,detected=play.detected[i]||range<15.0;
   model.show=!pod.done&&!pod.cooldown&&(dock&&range<14||play.tow<0&&detected&&range<(returning?27:play.marked?19:8.8));
   model.color=spec.color;model.name=dock?'泊位':i===play.pin?spec.name:'';
   model.mark.textContent=dock?guide.icon||'□':!pod.tuned?'⌾':returning||play.action?.kind==='attach'&&play.action.index===i?'∞':spec.code;
   model.el.dataset.scan=String(!pod.tuned&&play.action?.kind==='scan'&&play.action.index===i);
   if(!dock)model.p.y+=1.02;
  }else{
   const target=specials[model.id];
   model.p.copy(target.p);model.color=target.color;
   model.show=model.id==='hoops'?play.flightStep<hoops.length&&p.distanceTo(from(hoops[play.flightStep]))<13:
    model.id==='archive'?!play.archiveDone&&p.distanceTo(model.p)<8.6:
    model.id==='capsule'?!play.lightOn&&p.distanceTo(play.rescue.position)<14:
    model.id==='hatch'?!play.rescue.entered&&play.rescue.airlock>.85&&p.distanceTo(model.p)<11:
    model.id==='oxygen'?play.rescue.entered&&!play.lightOn&&p.distanceTo(model.p)<8.3:
    model.id==='service'?play.hull.integrity<1&&p.distanceTo(model.p)<39:false;
   if(model.id==='hoops'&&model.show)model.p.set(...hoops[play.flightStep]);
   if(model.id==='capsule')model.p.copy(play.rescue.position);
   model.name=model.id==='hoops'?play.flightStep+1+'/3':['oxygen','capsule','service'].includes(model.id)?target.name:'';
   model.p.y+=model.id==='capsule'?1.52:.82;
  }
  projection.copy(model.p).project(camera);
  const x=(projection.x+1)*w*.5,y=(1-projection.y)*h*.5;
  model.show=model.show&&projection.z>0&&projection.z<1&&x>18&&x<w-18&&y>119&&y<h-119&&!lockedSegment(camera.position,model.p);
  model.el.hidden=!model.show;
  if(!model.show)continue;
  model.x=x;model.y=y;
  model.el.style.left=x+'px';model.el.style.top=y+'px';model.el.style.setProperty('--color',model.color);
  model.text.textContent=model.name;
 }
}
function recoveryCargo(){
 const i=play.returnCargo,pod=play.pods[i];
 if(play.tow>=0||!pod||pod.done)return null;
 return {p:pod.cooldown?pod.safe:pod.pos,color:cargo[i].color,kind:'cargo-return',index:i};
}
function placeEdgeBeacon(el,target,visible,w,h,other){
 el.hidden=!target||visible||play.hull.recoverAt!==null;
 if(el.hidden)return null;
 const relative=local.copy(target.p).sub(play.player.pos).applyAxisAngle(axis,-play.yaw);
 const ground=Math.hypot(relative.x,relative.z),azimuth=Math.atan2(relative.x,-relative.z);
 const dx=Math.sin(azimuth),dy=-Math.cos(azimuth)*.78-clamp(relative.y/Math.max(6,ground),-.7,.7);
 const stretch=1/Math.max(.01,Math.abs(dx),Math.abs(dy));
 const top=125,bottom=Math.max(top+88,h-237);
 let x=w*.5+dx*stretch*(w*.5-24),y=(top+bottom)*.5+dy*stretch*(bottom-top)*.5;
 if(other&&Math.hypot(other.x-x,other.y-y)<48){
  if(x<40||x>w-40)y+=y>(top+bottom)*.5?-47:47;
  else x+=x>w*.5?-46:46;
 }
 el.style.left=x+'px';el.style.top=y+'px';el.style.setProperty('--cue',target.color);
 el.style.setProperty('--beacon-angle',Math.atan2(dx,-dy)+'rad');
 return {x,y};
}
function updateHud(){
 if(play.phase!=='play')return;
 const target=navTarget(),echo=play.echo;
 const echoTarget=echo?{...echo,p:echo.route??echo.p,kind:echo.route?'detour':echo.distant?'weak':'echo'}:null;
 const guide=approachGuide(echo?.distant?null:echoTarget??target);
 renderNav(play.marked?target:null);renderLabels(guide);renderEcho(play.echo);
 const {hull}=play,cargoCue=recoveryCargo(),repairCue=hull.integrity<1&&!atService()?specials.service:null;
 const cargoEdge=placeEdgeBeacon(ui.cargoEdge,cargoCue,cargoCue&&labels[cargoCue.index].show,ui.world.clientWidth,ui.world.clientHeight);
 placeEdgeBeacon(ui.serviceEdge,repairCue,serviceLabel.show,ui.world.clientWidth,ui.world.clientHeight,cargoEdge);
 const nearby=proximityField(play.exploration,play.player.pos);
 const radarTarget=play.marked||play.tow>=0?target:echoTarget||cargoCue||repairCue||nearby||
  (Math.max(Math.abs(play.player.pos.x),Math.abs(play.player.pos.z))>82?homeSignal:null);
 const auxiliary=[cargoCue,repairCue].find(beacon=>beacon&&beacon.p!==radarTarget?.p);
 const scanAge=play.time-play.scanAt;
 drawFlightRadar({player:play.player,yaw:play.yaw,tow:play.tow,target:radarTarget,auxiliary,time:play.time,
  sweep:scanAge<scanTime?scanAge/scanTime:null,
  trailClear:()=>Boolean((echo&&!echo.distant||play.marked||play.tow>=0)&&radarTarget&&!lockedSegment(play.player.pos,radarTarget.p,.24))});
 ui.rise.dataset.guide=String(guide.lift==='rise');ui.sink.dataset.guide=String(guide.lift==='sink');
 ui.stick.dataset.guide=String(!!guide.brake);
 if(play.time>play.notified)ui.message.hidden=true;
 const integrity=Math.ceil(hull.integrity*100);
 const integrityText=integrity+'%';
 if(ui.hullValue.textContent!==integrityText){
  ui.hullValue.textContent=integrityText;ui.hull.setAttribute('aria-valuenow',integrity);
  ui.hull.style.setProperty('--integrity',hull.integrity);
  ui.hull.dataset.condition=integrity<35?'critical':integrity<100?'damaged':'sound';
 }
 const recovery=hull.recoverAt!==null;
 ui.pilot.dataset.recovery=String(recovery);
 ui.hull.dataset.repairing=String(hull.repair>0);
 ui.hull.dataset.hit=String(hull.impact>=4.55&&play.time-hull.lastAt<.49);
 const edge=Math.min(.77,(.17+hull.impact*.033)*Math.exp(-(play.time-hull.lastAt)*6.8));
 const age=recovery?play.time-hull.recoverAt:0;
 ui.impact.style.opacity=recovery&&!hull.returned?Math.max(.53,edge):edge;
 ui.recoveryFilm.style.opacity=recovery?T.MathUtils.smoothstep(age,.48,.99)*(1-T.MathUtils.smoothstep(age,1.1,1.47))*.94:0;
 const done=play.pods.filter(item=>item.done).length;
 ui.progress.lastElementChild.textContent=done+'/3';
 ui.progress.setAttribute('aria-label',`已回收 ${done} / 3`);
 play.pods.forEach((pod,i)=>ui.progress.children[i].classList.toggle('done',pod.done));
 const action=play.action;
 ui.action.hidden=!action;
 if(action){
  ui.action.dataset.guide=String(!play.hasTowed&&(action.kind==='attach'||action.kind==='scan'&&action.index!=null)&&scanAge>=scanTime);
  ui.action.children[0].textContent=action.kind==='scan'?'⌾':'◈';
  ui.action.children[1].textContent=action.title;ui.action.children[2].textContent=action.hint;
  ui.action.style.setProperty('--action',action.color);
  const charging=action.kind==='scan'&&scanAge<scanCooldown;
  ui.action.style.setProperty('--hold',Math.round((charging?scanAge/scanCooldown:play.hold)*100)+'%');
  ui.action.dataset.busy=String(play.hold>0||charging);
 }
 const field=play.tow<0||atService()&&play.load<=.60?fieldCue():null;
 ui.load.hidden=play.tow<0&&!field;
 if(field){
  $('tow-text').textContent=field.text;ui.load.style.setProperty('--load',field.color);
  ui.load.style.setProperty('--value',field.value);
 }else if(play.tow>=0){
  const balance=play.settle[play.tow],warning=play.load>.60,critical=play.overload>.56;
  $('tow-text').textContent=critical?'松手 · 缆绳即将断裂':warning?'缆绳过紧 · 拖船减速':guide.line||(play.tow===2?'种子舱 · '+(play.pods[2].stress?'缓冲灯红':'缓冲灯绿'):'牵引稳定');
  ui.load.style.setProperty('--load',critical?'#ff634d':warning?'#ff956c':balance>.02?'#aaffbf':'#92eaff');
  ui.load.style.setProperty('--value',balance>.02&&!warning?balance:Math.max(.13,play.load,play.overload));
 }
}
function fieldCue(){
 if(atService())return {text:'✚ 悬停检修',color:specials.service.color,value:play.hull.repair};
 const state=play.exploration,p=play.player.pos;
 if(!state.done[0]&&p.distanceToSquared(fieldPoints[0])<10.5**2){
  return {text:state.gate>.7?'缺口打开 · 穿过去':'等岩块分开',color:fields[0].color,value:Math.max(.08,state.gate)};
 }
 if(!state.done[1]&&state.activeSample>=0){
  const sample=state.sample[state.activeSample];
  return {text:sample>.03?'正在采样':'松手采集冰晶',color:fields[1].color,value:Math.max(.08,sample)};
 }
 if(!state.done[3]&&p.distanceToSquared(fieldPoints[3])<4.6**2){
  return {text:state.mirrorAligned?'正在锁定光束':'朝紫色反射镜转向',color:fields[3].color,value:Math.max(.08,state.mirror)};
 }
 return null;
}
function drawChart(){
 const ctx=ui.radar.getContext('2d'),{width:w,height:h}=ui.radar;
 const scale=play.chartWide?flightBounds.horizontal+8:37;
 const p=play.player.pos,centerX=play.chartWide?0:p.x,centerZ=play.chartWide?0:p.z;
 const project=(x,z)=>[w*.5+(x-centerX)*w/(scale*2),h*.51+(z-centerZ)*h/(scale*2)];
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#110e27';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#79629b55';ctx.lineWidth=1;
 const spacing=play.chartWide?25:10;
 for(let q=-scale;q<=scale;q+=spacing){
  const x=project(centerX+q,centerZ)[0],y=project(centerX,centerZ+q)[1];
  ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();
 }
 function point(x,z,r,color){
  const p=project(x,z);ctx.fillStyle=color;ctx.beginPath();ctx.arc(...p,r,0,Math.PI*2);ctx.fill();return p;
 }
 hazards.forEach(({p,radius})=>point(p[0],p[2],radius*w/(scale*2)*.77,'#a898c744'));
 point(0,0,play.chartWide?7:18,'#ead8ff57');
 play.pods.forEach((pod,i)=>{
  if(!play.detected[i]&&!pod.done)return;
  const p=pod.done?dockPoints[i]:pod.pos,at=point(p.x,p.z,play.pin===i?7:5,cargo[i].color);
  if(!play.chartWide||play.pin===i&&play.sectorPin<0){
   ctx.fillStyle=cargo[i].color;ctx.font='bold 14px system-ui';ctx.fillText(cargo[i].code,at[0]+9,at[1]+4);
  }
 });
 if(play.chartWide)sectors.forEach((spec,i)=>{
  const [x,y]=point(spec.p[0],spec.p[2],i===play.sectorPin?7:5,spec.color);
  ctx.fillStyle=spec.color;ctx.font='bold 14px system-ui';ctx.fillText(spec.code,x+10,y+4);
 });
 if(!play.lightOn){
  point(play.rescue.position.x,play.rescue.position.z,play.chartWide?4.5:6,'#ffd294');
  if(play.rescue.airlock>.86)point(refuge.airlock[0],refuge.airlock[2],5,'#a7ffc3');
 }
 if(play.flightStep>0)for(const [x,,z] of hoops)point(x,z,3,'#ffc38cbe');
 if(play.archiveDone)point(archive[0],archive[2],4,'#e6aafa');
 if(play.hull.integrity<1){
  const [x,y]=point(service[0],service[2],5,specials.service.color);
  ctx.fillStyle=specials.service.color;ctx.font='bold 13px system-ui';ctx.textAlign='left';ctx.fillText('✚',x+8,y+4);
 }
 fields.forEach((spec,i)=>{
  if(!play.exploration.known[i])return;
  const p=fieldTarget(play.exploration,i);
  point(p.x,p.z,i===play.fieldPin?6.3:play.chartWide?4:5,spec.color);
 });
 const [shipX,shipY]=project(p.x,p.z),x=clamp(shipX,20,w-20),y=clamp(shipY,25,h-22);
 const echo=play.echo;
 const target=play.tow>=0||play.marked?navTarget():echo?{p:echo.route??echo.p,color:echo.color}:recoveryCargo();
 if(target){
  const [tx,ty]=project(target.p.x,target.p.z);
  const dx=tx-x,dy=ty-y;
  if(Math.hypot(dx,dy)>12){
   const edge=Math.min(dx>0?(w-20-x)/dx:dx<0?(20-x)/dx:Infinity,dy>0?(h-20-y)/dy:dy<0?(23-y)/dy:Infinity);
   const fraction=echo?.distant?edge:Math.min(edge,1),endX=x+dx*fraction,endY=y+dy*fraction;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);
   ctx.setLineDash([5,5]);ctx.lineWidth=2.5;ctx.strokeStyle=target.color+'ba';ctx.stroke();ctx.setLineDash([]);
   if(fraction<1||echo?.distant)drawArrow(ctx,endX,endY,11,Math.atan2(dx,-dy),target.color);
   else{
    ctx.beginPath();ctx.arc(endX,endY,8,0,Math.PI*2);ctx.strokeStyle=target.color;ctx.lineWidth=2.5;ctx.stroke();
   }
  }
 }
 const angle=Math.atan2(-Math.sin(play.yaw)*w,Math.cos(play.yaw)*h);
 ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,31,angle-Math.PI*.65,angle-Math.PI*.35);ctx.closePath();
 ctx.fillStyle='#fff2cd55';ctx.fill();drawArrow(ctx,x,y,15,angle,'#fff5da');
 ctx.font='bold 12px system-ui';ctx.fillStyle='#e2d5f3';ctx.textAlign='left';ctx.fillText('白箭头 · 镜头朝向',14,21);
 ctx.textAlign='right';ctx.fillText('↑ 北',w-14,21);
}
function openChart(){
 if(play.phase!=='play'||play.hull.recoverAt!==null)return;
 resetInput();ui.chart.showModal();drawChart();
 $('map-open').setAttribute('aria-expanded','true');
 const list=$('chart-tasks');list.replaceChildren();
 play.pods.forEach((p,i)=>{
  const item=document.createElement('button'),tag=document.createElement('small');
  item.textContent=cargo[i].name;tag.textContent=p.done?'入位':play.tow===i?'牵引中':!play.detected[i]?'未定位 · 可扫描':`${Math.round(play.player.pos.distanceTo(p.pos))} m · ${p.pos.y>=0?'+':''}${Math.round(p.pos.y)} 高度`;
  item.append(tag);item.style.setProperty('--color',cargo[i].color);item.disabled=p.done||play.tow>=0||!play.detected[i];
  item.dataset.selected=String(play.marked&&play.sectorPin<0&&play.fieldPin<0&&play.pin===i);
  item.addEventListener('click',()=>{play.pin=i;play.sectorPin=-1;play.fieldPin=-1;activateChartTarget();});list.append(item);
 });
 if(play.hull.integrity<1){
  const item=document.createElement('button'),tag=document.createElement('small'),ref=specials.service;
  item.textContent=ref.name;tag.textContent=`${Math.round(play.player.pos.distanceTo(ref.p))} m · 恢复推力`;
  item.append(tag);item.style.setProperty('--color',ref.color);item.dataset.selected=String(play.servicePin);
  item.addEventListener('click',()=>activateChartTarget(true));list.append(item);
 }
 const group=document.createElement('div');group.className='chart-group';group.textContent='远区探索';list.append(group);
 sectors.forEach((spec,i)=>{
  const item=document.createElement('button'),tag=document.createElement('small');
  item.textContent=spec.name;item.dataset.sector=spec.id;
  tag.textContent=play.sectorDone[i]?'已探索':Math.round(play.player.pos.distanceTo(sectorPoints[i]))+' m';
  item.append(tag);item.style.setProperty('--color',spec.color);item.disabled=play.tow>=0;
  item.dataset.selected=String(play.marked&&play.sectorPin===i);
  item.addEventListener('click',()=>{play.sectorPin=i;play.fieldPin=-1;activateChartTarget();});list.append(item);
 });
 if(play.exploration.known.some(Boolean)){
  const journal=document.createElement('details'),summary=document.createElement('summary');
  const count=play.exploration.done.filter(Boolean).length;
  journal.className='field-journal';summary.textContent='沿途记录 '+count+'/'+fields.length;journal.append(summary);
  fields.forEach((spec,i)=>{
   if(!play.exploration.known[i])return;
   const item=document.createElement('button'),tag=document.createElement('small');
   item.textContent=spec.name;item.dataset.field=spec.id;item.style.setProperty('--color',spec.color);
   tag.textContent=play.exploration.done[i]?'完成':'已发现';item.append(tag);item.disabled=play.tow>=0;
   item.addEventListener('click',()=>{play.fieldPin=i;play.sectorPin=-1;activateChartTarget();});journal.append(item);
  });
  list.append(journal);
 }
 if(!play.lightOn&&play.pods.every(item=>item.done)){
  const dock=document.createElement('button');
  dock.textContent=play.rescue.entered?'补氧阀':'补氧闸门';dock.style.setProperty('--color','#a7ffc3');
  dock.addEventListener('click',()=>{play.sectorPin=-1;play.fieldPin=-1;activateChartTarget();});
  list.append(dock);
 }
 if(play.flightStep>0||play.archiveDone){
  const note=document.createElement('small');
  note.textContent=`外环航标 ${play.flightStep}/3 · 旧信号 ${play.archiveDone?'已记录':'未记录'}`;
  list.append(note);
 }
}
function activateChartTarget(servicePin=false){
 play.marked=true;play.servicePin=servicePin;play.scanPending=false;play.scanLock=play.echo=null;ui.chart.close();
}
function setStick(event){
 const bounds=ui.stick.getBoundingClientRect(),r=bounds.width*.35;
 const dx=(event.clientX-bounds.left-bounds.width*.5)/r,dy=(event.clientY-bounds.top-bounds.height*.5)/r;
 const scale=1/Math.max(1,Math.hypot(dx,dy));
 input.x=dx*scale;input.z=dy*scale;
 ui.stick.firstElementChild.style.transform=`translate(${input.x*r}px,${input.z*r}px)`;
}
ui.stick.addEventListener('pointerdown',event=>{
 if(input.stick!==null||play.hull.recoverAt!==null)return;
 input.stick=event.pointerId;ui.stick.setPointerCapture(event.pointerId);setStick(event);event.preventDefault();
});
ui.stick.addEventListener('pointermove',event=>{if(event.pointerId===input.stick)setStick(event);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])ui.stick.addEventListener(ev,event=>{
 if(event.pointerId!==input.stick)return;
 input.stick=null;input.x=0;input.z=0;ui.stick.firstElementChild.style.transform='';
});
[[ui.rise,1],[ui.sink,-1]].forEach(([button,n])=>{
 button.addEventListener('pointerdown',event=>{
  if(play.hull.recoverAt!==null)return;
  vertical.set(event.pointerId,n);button.setPointerCapture(event.pointerId);event.preventDefault();
 });
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(ev,event=>vertical.delete(event.pointerId));
});
ui.world.addEventListener('pointerdown',event=>{
 if(play.phase!=='play'||play.hull.recoverAt!==null||input.look)return;
 input.look={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
 ui.world.setPointerCapture(event.pointerId);
});
ui.world.addEventListener('pointermove',event=>{
 const look=input.look;
 if(!look||look.id!==event.pointerId)return;
 const dx=event.clientX-look.x,dy=event.clientY-look.y;
 if(!look.moved&&Math.hypot(dx,dy)<5)return;
 play.viewAim=null;play.reveal=null;
 play.yaw-=dx*.0095;play.pitch=clamp(play.pitch+dy*.009,-.31,.81);
 look.x=event.clientX;look.y=event.clientY;look.moved=true;
});
ui.world.addEventListener('pointerup',event=>{
 const look=input.look;if(look?.id!==event.pointerId)return;
 if(!look.moved){
  const hit=labels.find(item=>typeof item.id==='number'&&item.show&&Math.hypot(event.clientX-item.x,event.clientY-(item.y-13))<29);
  if(hit&&play.tow<0){play.pin=hit.id;attach(hit.id);}
 }
 input.look=null;
});
for(const ev of ['pointercancel','lostpointercapture'])ui.world.addEventListener(ev,event=>{if(input.look?.id===event.pointerId)input.look=null;});
ui.action.addEventListener('pointerdown',event=>{
 const kind=play.action?.kind;
 if(kind!=='ignite'&&kind!=='archive')return;
 input.held={id:event.pointerId,kind};ui.action.setPointerCapture(event.pointerId);event.preventDefault();
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])ui.action.addEventListener(ev,event=>{if(input.held?.id===event.pointerId)input.held=null;});
ui.action.addEventListener('click',()=>playAction(play.action));
window.addEventListener('keydown',event=>{
 if(play.phase!=='play'||play.hull.recoverAt!==null||ui.chart.open)return;
 const key=event.code;
 if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyJ','KeyL','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Space','KeyM','KeyC'].includes(key))event.preventDefault();
 keys.add(key);
 if(event.repeat)return;
 if(key==='KeyM'){openChart();return;}
 if(key==='KeyC'){toggleCamera();return;}
 if(key!=='Space')return;
 const kind=play.action?.kind;
 if(kind==='archive'||kind==='ignite')input.held={id:'keyboard',kind};
 else playAction(play.action);
});
window.addEventListener('keyup',event=>{keys.delete(event.code);if(event.code==='Space'&&input.held?.id==='keyboard')input.held=null;});
window.addEventListener('blur',resetInput);
$('map-open').addEventListener('click',openChart);
$('map-close').addEventListener('click',()=>ui.chart.close());
ui.chart.addEventListener('close',()=>$('map-open').setAttribute('aria-expanded','false'));
$('chart-scale').addEventListener('click',()=>{
 play.chartWide=!play.chartWide;
 $('chart-scale').textContent=play.chartWide?'全域':'近场';
 $('chart-scale').setAttribute('aria-pressed',String(play.chartWide));drawChart();
});
function toggleCamera(){
 if(play.hull.recoverAt!==null)return;
 play.wide=!play.wide;
 const button=$('camera-mode'),label=play.wide?'切到精航，镜头收近并降低推力':'切到巡航，镜头拉远并恢复推力';
 button.setAttribute('aria-pressed',String(play.wide));button.setAttribute('aria-label',label);button.title=label;
 button.textContent=play.wide?'⛶':'⊡';
 notify(play.wide?'巡航':'精航',play.wide?'广角 · 全推力':'近距 · 低推力','#d5e1ff',1.35);
}
$('camera-mode').addEventListener('click',toggleCamera);
$('sound').addEventListener('click',()=>{
 audio.start();play.muted=!play.muted;audio.setMuted(play.muted);
 $('sound').setAttribute('aria-pressed',String(play.muted));$('sound').setAttribute('aria-label',play.muted?'开启声音':'静音');
});
ui.start.addEventListener('click',()=>{if(ui.start.dataset.retry)location.reload();else startFlight();});
$('restart').addEventListener('click',startFlight);
$('continue').addEventListener('click',()=>{
 play.phase='play';ui.ending.hidden=true;ui.pilot.hidden=false;resetInput();
 notify('巡航继续','外环还有航标和漂流旧物','#b6ffe1',2.4);
});
function resize(){
 const w=ui.world.clientWidth,h=ui.world.clientHeight;
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
let previous=performance.now();
function frame(now){
 const frozen=ui.chart.open,dt=clamp((now-previous)/1000,.0001,.045);previous=now;
 if(!frozen){
  play.time+=dt;
  if(play.phase==='play')updateFlight(dt);
  if(play.phase==='ending'){
   updateRescue(dt);
   play.finalTime+=dt;
   if(play.finalTime>=5.2){
    play.phase='won';
    $('ending-status').textContent=`三舱恢复 · 救生艇已安全离站 · 航标 ${play.flightStep}/3`;
    ui.ending.hidden=false;ui.pilot.hidden=true;
   }
  }
  hangCamera(dt);world.update(play.time,dt,play);updateHud();
  audio.update(play.player.vel.length()/10.5,play.steer.x,play.phase,play.hull);
 }
 renderer.render(world.scene,camera);
 requestAnimationFrame(frame);
}
async function init(){
 try{
  renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;
  ui.world.append(renderer.domElement);world=createScene(renderer);
  camera.position.set(7,14,42);focus.set(-1.2,2.5,8);
  resize();window.addEventListener('resize',resize);requestAnimationFrame(frame);
  await world.assets;
  ui.start.disabled=false;ui.start.textContent='起飞';
 }catch(error){
  console.error(error);
  ui.start.disabled=false;ui.start.dataset.retry='true';ui.start.textContent='重新加载资源';
 }
}
init();
