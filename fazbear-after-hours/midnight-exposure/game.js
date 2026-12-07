import {Gallery} from './gallery.js';
import {Sound} from './audio.js';
import {hall,exhibits,cast,startX,darkroom,shelter,portraitRush,aisleDepth,inCabinet,clamp,wrap,smooth,shutterCycle,subjectPositions,patrolFrame} from './level.js';

const ui=Object.fromEntries(['game','world','place','roll','health','sound','cue','tracking','reticle','aimDot','controls','walk','walkLabel','walkBack','handle','safeArrow','film','shutter','shutterText','print','printImage','printLabel','flash','shot','cover','stamp','title','contact','brief','start'].map(id=>[id,document.getElementById(id)]));
const roll=exhibits.map(()=>ui.roll.appendChild(document.createElement('i')));
const frames=Array.from({length:5},()=>ui.film.appendChild(document.createElement('i')));
const sound=new Sound();
const buttons=new Set();
let gallery,runId=0,last=performance.now(),walker=null,look=null,walkSide=0,walkDepth=0,developerControl=null,cameraPress=null;
let state=newRun('ready');

function newRun(mode){
 return {mode,index:0,x:startX,z:hall.aisle,speed:0,depthSpeed:0,t:0,seed:runId++,
  yaw:0,pitch:0,pose:null,subjects:[],exposure:0,inspection:{reason:'walk'},shutter:0,
  danger:null,threat:null,pressure:0,signalled:false,coverUntil:0,
  patrol:null,patrolStart:null,patrolCue:-1,patrolStep:0,patrolContact:0,
  film:5,health:3,reloadUntil:0,nextSnap:0,nextStep:0,misses:0,
  nightFrames:[],cardUntil:0,tell:null,flash:null,shot:null,
  labPhase:'idle',labStart:0,labSeen:0,develop:0,hiding:false,waitedInCover:false};
}
function stop(){
 walker=null;look=null;walkSide=0;walkDepth=0;developerControl=null;cameraPress=null;buttons.clear();
}
function walkInput(){
 const side=Number(buttons.has('ArrowRight')||buttons.has('KeyD'))-Number(buttons.has('ArrowLeft')||buttons.has('KeyA'));
 const depth=Number(buttons.has('ArrowDown')||buttons.has('KeyS'))-Number(buttons.has('ArrowUp')||buttons.has('KeyW'));
 const x=side||walkSide,z=inLab()?0:depth||walkDepth;
 const length=Math.max(1,Math.hypot(x,z));
 return {x:x/length,z:z/length};
}
function walkAt(event){
 const box=ui.walk.getBoundingClientRect();
 const horiz=(event.clientX-(box.left+box.width*.5))/(box.width*.40);
 const vert=(event.clientY-(box.top+box.height*.5))/(box.height*.38);
 walkSide=Math.abs(horiz)<.15?0:clamp(horiz,-1,1);
 walkDepth=Math.abs(vert)<.27?0:clamp(vert,-1,1);
}
ui.walk.addEventListener('pointerdown',event=>{
 if(state.mode!=='playing'||walker!==null)return;
 event.preventDefault();walker=event.pointerId;ui.walk.setPointerCapture(walker);
 walkAt(event);
});
ui.walk.addEventListener('pointermove',event=>{if(event.pointerId===walker)walkAt(event);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])ui.walk.addEventListener(type,event=>{
 if(event.pointerId===walker){walker=null;walkSide=0;walkDepth=0;}
});
ui.world.addEventListener('pointerdown',event=>{
 if(state.mode!=='playing'||look)return;
 look={id:event.pointerId,x:event.clientX,y:event.clientY};
 ui.world.setPointerCapture(event.pointerId);
});
ui.world.addEventListener('pointermove',event=>{
 if(event.pointerId!==look?.id)return;
 dragAim(look,event);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])ui.world.addEventListener(type,event=>{
 if(event.pointerId===look?.id)look=null;
});
window.addEventListener('keydown',event=>{
 if(state.mode!=='playing')return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(event.code)){
  event.preventDefault();buttons.add(event.code);
 }else if(event.code==='Space'&&!event.repeat){
  event.preventDefault();
  if(inLab())startDevelop('keyboard');
  else bringUpCamera('keyboard');
 }
});
window.addEventListener('keyup',event=>{
 buttons.delete(event.code);
 if(event.code==='Space'&&developerControl==='keyboard')developerControl=null;
 if(event.code==='Space')endCamera('keyboard',true);
});
window.addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
ui.shutter.addEventListener('pointerdown',event=>{
 if(state.mode!=='playing')return;
 event.preventDefault();ui.shutter.setPointerCapture(event.pointerId);
 if(inLab())startDevelop(event.pointerId);
 else bringUpCamera(event.pointerId,event.clientX,event.clientY);
});
ui.shutter.addEventListener('pointermove',event=>{
 if(cameraPress?.id===event.pointerId)dragAim(cameraPress,event);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])ui.shutter.addEventListener(type,event=>{
 if(developerControl===event.pointerId)developerControl=null;
 endCamera(event.pointerId,type==='pointerup');
});
ui.shutter.addEventListener('click',event=>{
 if(event.detail!==0||state.mode!=='playing'||inLab())return;
 if(!cameraPress)bringUpCamera('accessible');
 else endCamera('accessible',true);
});
ui.sound.addEventListener('click',()=>{
 sound.open();sound.mute(!sound.muted);
 ui.sound.textContent=sound.muted?'×':'♫';
 ui.sound.setAttribute('aria-pressed',String(sound.muted));
 ui.sound.setAttribute('aria-label',sound.muted?'Unmute':'Mute');
});
ui.start.addEventListener('click',()=>{
 if(ui.start.disabled||!gallery)return;
 sound.open();stop();
 state=newRun('playing');
 gallery.reset();
 ui.cover.hidden=true;
 ui.cover.removeAttribute('data-result');
 sound.play('wind');
});

function note(text,tone='',duration=1.45){
 state.tell={text,tone,end:state.t+duration};
}
function pan(actor){
 return gallery.panTo(actor.x,actor.z);
}
function stage(){
 return exhibits[Math.min(state.index,exhibits.length-1)];
}
function dragAim(source,event){
 state.yaw=wrap(state.yaw+(event.clientX-source.x)*.0068);
 state.pitch=clamp(state.pitch-(event.clientY-source.y)*.0062,-.74,.71);
 source.x=event.clientX;source.y=event.clientY;
}
function bringUpCamera(id,x=0,y=0){
 if(state.mode!=='playing'||inLab()||cameraPress||state.t<state.nextSnap||state.reloadUntil)return;
 if(!state.film||state.danger==='rush'){
  shutterPress();
  return;
 }
 if(state.inspection.reason==='retreated'){
  note('Let the patrol pass, then push up to return','',.92);
  return;
 }
 if(state.inspection.reason==='walk'){
  note(`${directionFor()} toward the lit floor marker`);
  return;
 }
 cameraPress={id,x,y,locked:null,spent:false};
 state.exposure=0;
 sound.play('lens',0,.60);
}
function endCamera(id,release){
 if(cameraPress?.id!==id)return;
 const press=cameraPress;
 cameraPress=null;
 if(release&&state.mode==='playing'&&!press.spent){
  if(press.locked!==null&&state.exposure===1&&state.inspection.reason==='clear')shutterPress();
  else if(!state.danger&&state.inspection.reason!=='patrol')note('Shot cancelled · Release on green','',.86);
 }
 state.exposure=0;
}
function inLab(){return state.index===exhibits.length;}
function atLab(){return state.x>=darkroom.reach&&state.z<hall.aisle+.04&&Math.abs(state.speed)<.36;}
function startDevelop(source){
 if(state.labPhase==='alert'||!atLab()||developerControl!==null)return;
 developerControl=source;
 sound.play('wind');
}
function directionFor(scene=stage()){
 const error=scene.x-state.x;
 return Math.abs(error)>.19?(error>0?'Move right':'Move left'):'Move sideways';
}
function advanceMovement(dt){
 const input=walkInput();
 if(cameraPress&&input.z>.20){
  cameraPress=null;state.exposure=0;
  note('Lower the camera · Back up to the green line','',.82);
 }
 const goal=input.x*(cameraPress?1.27:3.64);
 const a=(goal?14.3:19.6)*dt;
 state.speed+=clamp(goal-state.speed,-a,a);
 const coverRoute=inLab()&&state.labPhase!=='idle';
 const floor=coverRoute?shelter.min:hall.min;
 const x=clamp(state.x+state.speed*dt,floor,hall.max);
 if(inLab()||!inCabinet(x,state.z))state.x=x;
 else state.speed=0;
 if((state.x===floor&&state.speed<0)||(state.x===hall.max&&state.speed>0))state.speed=0;
 if(inLab()){
  state.depthSpeed=0;
  state.z=aisleDepth(state.x,coverRoute);
 }else{
  const goalZ=input.z*(input.z>0?4.15:cameraPress?1.12:3.52);
  const brake=(goalZ?19.5:23.4)*dt;
  state.depthSpeed+=clamp(goalZ-state.depthSpeed,-brake,brake);
  const z=clamp(state.z+state.depthSpeed*dt,hall.near,hall.rear);
  if(!inCabinet(state.x,z))state.z=z;
  else state.depthSpeed=0;
  if((state.z===hall.near&&state.depthSpeed<0)||(state.z===hall.rear&&state.depthSpeed>0))state.depthSpeed=0;
 }
 state.hiding=coverRoute&&state.x<=shelter.inside&&state.z>shelter.front+.62;
 if(!look&&!cameraPress&&Math.hypot(state.speed,state.depthSpeed)>.38){
  state.yaw=wrap(state.yaw)*Math.exp(-dt*4.7);
  state.pitch*=Math.exp(-dt*4.7);
 }
 const velocity=Math.hypot(state.speed,state.depthSpeed);
 if(state.t>=state.nextStep&&velocity>1.01){
  state.nextStep=state.t+.39;
  sound.play('step',0,.42+Math.min(.24,velocity*.053));
 }
}
function watchPatrol(dt){
 const e=stage();
 if(!e.guard){state.patrol=null;return;}
 if(state.patrolStart===null&&Math.abs(state.x-e.x)<3.66)state.patrolStart=state.t;
 const patrol=patrolFrame(state.index,state.patrolStart===null?-1:state.t-state.patrolStart,state.seed);
 state.patrol=patrol;
 if(!patrol){
  state.patrolContact=0;
  return;
 }
 if(patrol.cycle!==state.patrolCue){
  state.patrolCue=patrol.cycle;
  sound.play('patrolCue',pan(patrol),.80);
 }
 if(!patrol.crossing){
  state.patrolContact=0;
  return;
 }
 const distance=Math.hypot(patrol.x-state.x,patrol.z-state.z);
 if(state.t>=state.patrolStep&&distance<7){
  state.patrolStep=state.t+.37;
  sound.play('patrolStep',pan(patrol),.36+.60*clamp(1-distance/7,0,1));
 }
 if(!state.threat&&distance<.79){
  state.patrolContact+=dt;
  if(state.patrolContact>=.22)lose(patrol);
 }else state.patrolContact=Math.max(0,state.patrolContact-dt*3.1);
}
function threatPhase(dt,subjects){
 const e=stage(),d=Math.abs(state.x-e.x);
 if(!state.threat){
  if(d<3.12&&state.z<hall.retreat&&state.t>state.coverUntil){
   const rushing=Math.abs(state.speed)>2.24&&state.index>0;
   state.pressure+=dt*(.051+state.index*.006+(rushing ? .056 : 0)+(cameraPress&&!cameraPress.spent ? .043 : 0));
  }
  else state.pressure=Math.max(0,state.pressure-dt*.24);
  if(state.pressure>=.58&&!state.signalled){
   state.signalled=true;
   sound.play('creak',pan(subjects[0]));
   note('It’s listening · Move slowly','danger',1.1);
  }
  if(state.pressure<.28)state.signalled=false;
  if(state.pressure>=1&&d<3.72){
   const source={...subjects[0]};
   state.threat={...source,from:source,launch:state.t,nextStep:state.t+portraitRush.warning};
   state.danger='windup';
   sound.play('portraitWarning',pan(source));
  }
 }
 const threat=state.threat;
 if(!threat)return subjects;
 const age=state.t-threat.launch;
 const {warning,lunge,linger,withdraw}=portraitRush;
 const retreatAt=warning+lunge+linger;
 const facing=Math.atan2(state.x-threat.x,state.z-threat.z);
 let reach,moving;
 if(age<warning){
  const windup=smooth(age/warning);
  threat.yaw=threat.from.yaw+wrap(facing-threat.from.yaw)*smooth(age/.52);
  reach=.10+windup*.36;moving=.10;
 }else if(age<retreatAt){
  state.danger='rush';
  const way=smooth((age-warning)/lunge);
  threat.z=threat.from.z+(3.30-threat.from.z)*way;
  threat.y=threat.from.y*(1-way);
  const target=clamp(state.x,e.x-3.1,e.x+3.1);
  const chaseSpeed=2.78*dt;
  threat.x+=clamp(target-threat.x,-chaseSpeed,chaseSpeed);
  threat.yaw=facing;
  reach=.65+way*.48;moving=way<1?1.42:.20;
  if(state.t>=threat.nextStep){
   sound.play('rush',pan(threat),.40+way*.6);
   threat.nextStep=state.t+(way<1 ? .19 : .48);
  }
  if(Math.hypot(threat.x-state.x,threat.z-state.z)<.95&&way>.80){
   lose(threat);
  }
 }else{
  if(!threat.turnBack){
   threat.turnBack={x:threat.x,y:threat.y,z:threat.z,yaw:threat.yaw};
   state.danger='retreat';
   sound.play('recede',pan(threat));
  }
  const away=smooth((age-retreatAt)/withdraw),last=threat.turnBack;
  for(const axis of ['x','y','z'])threat[axis]=last[axis]+(threat.from[axis]-last[axis])*away;
  threat.yaw=last.yaw+Math.PI*smooth((age-retreatAt)/.30);
  reach=.18;moving=.88;
  if(age>=retreatAt+withdraw){
   state.pressure=.20;state.threat=null;state.danger=null;
   state.coverUntil=state.t+2.3;state.signalled=false;
   note('It returned to the set','good');
   return subjects;
  }
 }
 return subjects.map(actor=>actor.id===threat.id?{...threat,reach,moving}:actor);
}
function lose(actor){
 state.health--;
 state.speed=0;state.depthSpeed=0;state.mode='cinema';
 state.shot={kind:'hit',time:0,actor:{...actor},phrase:`${cast[actor.id].name} rushed the camera`};
 stop();sound.play('hit',pan(actor));
}
function advanceLab(dt,normal){
 if(state.labPhase==='alert')return checkDarkroomPatrol(dt,normal);
 if(developerControl!==null&&atLab()){
  const top=state.labPhase==='clear'?1:darkroom.turnAt;
  state.develop=clamp(state.develop+dt/darkroom.develop,0,top);
  if(state.labPhase==='idle'&&state.develop===darkroom.turnAt){
   const source={...normal[0]};
   state.labPhase='alert';
   state.labStart=state.t;
   state.threat={...source,from:source,nextStep:state.t+1.23};
   state.danger='windup';
   state.waitedInCover=false;state.labSeen=0;
   developerControl=null;
   sound.play('relay');
   sound.play('windup',pan(source));
   return normal;
  }
 }
 if(state.develop>=1){
  state.mode='cinema';state.shot={kind:'win',time:0,phrase:'Four Prints Developed'};
  state.danger=null;state.threat=null;state.speed=0;stop();sound.play('finale');
  return normal;
 }
 return normal;
}
function checkDarkroomPatrol(dt,normal){
 const threat=state.threat;
 const age=state.t-state.labStart;
 const arriving=1.14,searching=3.04,leaving=5.13,clear=6.60;
 const destination={x:11.40,z:3.58};
 const walk=smooth((age-arriving)/(searching-arriving));
 const back=smooth((age-leaving)/(clear-leaving));
 const place=age>=leaving?1-back:walk;
 threat.x=threat.from.x+(destination.x-threat.from.x)*place;
 threat.z=threat.from.z+(destination.z-threat.from.z)*place;
 if(age<arriving){
  state.danger='windup';
  threat.yaw=Math.atan2(destination.x-threat.x,destination.z-threat.z);
 }else if(age<searching){
  state.danger='rush';
  threat.yaw=Math.atan2(destination.x-threat.x,destination.z-threat.z);
 }else if(age<leaving){
  state.danger='search';
  threat.yaw=-.49-.85*Math.sin((age-searching)*2.3);
 }else{
  state.danger='search';
  threat.yaw=Math.PI-.42;
 }
 const range=Math.hypot(threat.x-state.x,threat.z-state.z);
 const blocked=state.hiding&&gallery.coverBlocks(threat,state.x,state.z);
 if(blocked&&age>=arriving)state.waitedInCover=true;
 if(age>=arriving){
  if(state.t>=threat.nextStep){
   const volume=(blocked ? .45 : 1)*clamp(1-range/8,.20,1);
   if(age<searching)sound.play('rush',pan(threat),volume);
   else if(age>=leaving)sound.play('recede',pan(threat),volume);
   else sound.play('creak',pan(threat),volume*.65);
   threat.nextStep=state.t+(age<searching ? .23 : age<leaving ? .74 : .52);
  }
  if(!blocked&&range<.92&&age<leaving){
   lose(threat);
  }else if(age>=searching&&age<leaving&&!blocked&&range<3.05){
   state.labSeen+=dt;
   if(state.labSeen>=.49)lose(threat);
  }else{
   state.labSeen=Math.max(0,state.labSeen-dt*2);
  }
 }
 if(age>=clear&&state.mode==='playing'){
  state.labPhase='clear';state.threat=null;state.danger=null;
  sound.play('safe',pan(threat));
  note(state.waitedInCover?'Patrol clear · Return to developing':'It backed off · Return to developing','good');
  return normal;
 }
 const moving=age>=arriving&&(age<searching||age>=leaving);
 return [{...threat,reach:age<searching?walk*.97:.20,moving:moving?1.40:.23},normal[1]];
}
function finish(win){
 state.mode=win?'won':'lost';
 ui.cover.hidden=false;ui.cover.dataset.result=win?'win':'loss';
 ui.stamp.textContent=win?'CONTACT SHEET · 04':'FILM INTERRUPTED';
 ui.title.textContent=win?'Evidence Developed':'Darkroom Blackout';
 ui.brief.textContent=win?`4 evidence photos · Missed shots ${state.misses}`:'You ran out of integrity';
 ui.start.textContent=win?'Play Again':'Retry';
 ui.contact.hidden=!win;ui.contact.replaceChildren();
 if(win){
  state.nightFrames.forEach(({url,label},i)=>{
   const figure=document.createElement('figure');
   const image=document.createElement('img'),caption=document.createElement('figcaption');
   image.src=url;image.alt=label;caption.textContent=label;
   figure.style.setProperty('--order',String(i));figure.append(image,caption);ui.contact.append(figure);
  });
 }
}
function runShot(dt){
 const shot=state.shot;
 if(!shot)return;
 shot.time+=dt;
 if(shot.kind==='win'){
  if(shot.time>1.92){state.shot=null;finish(true);}
  return;
 }
 if(shot.time<1.36)return;
 state.shot=null;
 if(state.health===0){finish(false);return;}
 state.mode='playing';
 const e=stage();
 state.x=inLab()?9.62:state.index===0?startX:Math.max(hall.min,e.x-2.80);
 state.z=hall.aisle;
 state.yaw=state.pitch=0;
 state.danger=null;state.threat=null;state.pressure=0;state.signalled=false;
 state.film=Math.max(2,state.film);
 state.coverUntil=state.t+1.1;
 state.exposure=0;state.reloadUntil=0;
 state.develop=0;state.labStart=0;state.labPhase='idle';state.labSeen=0;state.hiding=false;
 state.patrol=null;state.patrolStart=null;state.patrolStep=0;state.patrolCue=-1;state.patrolContact=0;
 gallery.reset();note('Camera reset · Keep shooting','',1.45);
}
function updateScene(dt){
 state.shutter=shutterCycle(state.t,state.seed);
 const normal=subjectPositions(Math.min(state.index,exhibits.length-1),state.t,state.seed);
 const e=stage();
 if(state.mode==='playing'){
  advanceMovement(dt);
  if(inLab())state.subjects=advanceLab(dt,normal);
  else{
   state.subjects=threatPhase(dt,normal);
   if(state.mode==='playing')watchPatrol(dt);
   if(state.patrol)state.subjects=[...state.subjects,state.patrol];
  }
  if(state.reloadUntil&&state.t>=state.reloadUntil){
   state.reloadUntil=0;state.film=3;sound.play('loaded');
  }
 }else if(state.shot?.kind==='hit'){
  const a=state.shot.actor;
  const reach=smooth(state.shot.time/.39);
  state.subjects=[{...a,x:a.x+(state.x-a.x)*reach*.8,z:a.z+(state.z-.78-a.z)*reach,y:-.09*reach,reach:1.5,moving:1.04}];
 }else state.subjects=normal;
 if(state.shot?.kind==='hit'||state.threat&&!inLab()){
  const a=state.subjects[0];
  state.pose={x:a.x,y:a.y+1.32,z:a.z};
  if(state.shot?.kind==='hit'){
   state.yaw*=Math.exp(-dt*11);state.pitch*=Math.exp(-dt*11);
  }
 }else if(inLab()){
  state.pose=state.hiding?{x:11.16,y:1.85,z:3.60}:{x:darkroom.x,y:1.55,z:darkroom.z};
 }else state.pose={x:e.x,y:1.42,z:e.z};
 gallery.update(state,dt);
 if(state.mode!=='playing')return;
 if(inLab()){
  state.inspection={reason:'lab'};
  return;
 }
 const inBooth=Math.abs(state.x-e.x)<3.76;
 let inspection=inBooth?gallery.inspect(normal,state.patrol,e):{reason:'walk'};
 if(state.danger==='rush')inspection={reason:'rush'};
 else if(state.reloadUntil)inspection={reason:'reload'};
 else if(!state.film)inspection={reason:'empty'};
 else if(state.z>=hall.shootLimit)inspection={reason:'retreated'};
 else if(state.danger==='windup'||state.danger==='retreat')inspection={reason:'warning'};
 else if(inspection.reason==='clear'&&Math.hypot(state.speed,state.depthSpeed)>.82)inspection={...inspection,reason:'settle'};
 else if(inspection.reason==='clear'&&!normal.every(actor=>actor.ready))inspection={...inspection,reason:'pose'};
 state.inspection=inspection;
 updateFocus(dt,e);
}
function updateFocus(dt,e){
 if(!cameraPress||cameraPress.spent){
  state.exposure=0;
  return;
 }
 if(state.inspection.reason!=='clear'){
  state.exposure=Math.max(0,state.exposure-dt*2.7);
  cameraPress.locked=null;
  return;
 }
 state.exposure=clamp(state.exposure+dt/e.hold,0,1);
 if(state.exposure<1)return;
 if(cameraPress.locked===null){
  cameraPress.locked=state.t;
  sound.play('focus');
 }else if(state.t-cameraPress.locked>=e.release){
  cameraPress.spent=true;
  shutterPress(true);
  state.exposure=0;
 }
}
function snapFlash(strength){
 state.flash={elapsed:0,strength};
 sound.play('shutter');
}
function shutterPress(overexposed=false){
 if(state.mode!=='playing'||inLab()||state.t<state.nextSnap)return;
 if(!state.film){
  if(state.reloadUntil)return;
  state.reloadUntil=state.t+2.28;
  state.pressure=Math.max(state.pressure-.13,0);
  sound.play('wind');
  return;
 }
 state.nextSnap=state.t+.57;
 if(state.inspection.reason==='walk'){
  note(`${directionFor()} toward the lit floor marker`);
  sound.play('tap');
  return;
 }
 state.film--;
 snapFlash(.76);
 if(overexposed){
  state.pressure+=.34;
  state.misses++;
  note('Overexposed · Release on green','danger');
  sound.play('bad');
  return;
 }
 if(state.danger==='rush'){
  const threat=state.threat;
  const canDaze=threat&&gallery.inspect([threat]).reason==='clear';
  if(canDaze){
   state.threat=null;state.danger=null;state.pressure=.45;state.signalled=false;
   state.coverUntil=state.t+1.24;
   note('Flash stopped it · Back away','good');
   sound.play('recede',pan(threat));
  }else note('It’s closing in · Back away','danger');
  state.misses++;
  return;
 }
 if(state.inspection.reason!=='clear'||state.exposure<1){
  const reason=state.inspection.reason;
  state.pressure+=reason==='blocked'?.32:.27;
  state.misses++;
  const miss=reason==='blocked'?'Something blocked the shot':reason==='frame'?'Subject out of frame':
   reason==='pose'?'Wait for it to face the lens':'Wait for the frame to turn green';
  note(miss,'danger');
  sound.play('bad');
  return;
 }
 const item={url:gallery.photo(state.inspection.bounds),label:stage().name};
 state.nightFrames.push(item);
 ui.printImage.src=item.url;ui.printLabel.textContent=item.label;
 state.cardUntil=state.t+1.8;
 state.index++;
 state.exposure=0;state.pressure=0;state.signalled=false;
 state.threat=null;state.danger=null;state.yaw=state.pitch=0;
 state.patrol=null;state.patrolStart=null;state.patrolCue=-1;state.patrolStep=0;state.patrolContact=0;
 state.coverUntil=state.t+.48;
 state.inspection={reason:'walk'};
 if(state.index===exhibits.length){
  note('Film complete · Darkroom to the right','good',1.15);
  sound.play('print');
 }else{
  sound.play('print');
  note('Shot captured · Follow the lights', 'good',1.43);
 }
}
function shouldRetreat(){
 const guard=state.patrol;
 return state.danger==='windup'||state.danger==='rush'||!!guard&&(guard.cue||guard.crossing&&Math.hypot(guard.x-state.x,guard.z-state.z)<2.8);
}
function guidance(){
 if(state.mode!=='playing')return null;
 const e=stage(),reason=state.inspection.reason;
 if(inLab()){
  if(state.labPhase==='alert')return state.hiding?
   {text:'Stay behind the cabinet · Listen for footsteps to pass',tone:'good'}:
   {text:'Release · Move left behind the cabinet',tone:'danger'};
  if(state.labPhase==='clear'&&state.hiding)return {text:'Footsteps fading · Return to the right',tone:'good'};
  if(!atLab())return {text:'Head right to the red-lit darkroom',tone:state.danger?'danger':''};
  if(developerControl!==null)return {text:'Developing · Keep holding',tone:'good'};
  return {text:'Hold to develop the film',tone:'good'};
 }
 if(state.z>=hall.retreat&&shouldRetreat())return {text:'At the green line · Wait for footsteps to fade',tone:'good'};
 if(state.danger==='windup')return {text:'It sees the camera · Pull back now',tone:'danger'};
 if(state.danger==='rush')return {text:'It’s rushing · Get behind the green line',tone:'danger'};
 if(state.danger==='retreat')return {text:'It’s returning to the set · Wait',tone:'good'};
 if(state.patrol?.cue){
  const side=pan(state.patrol)>.10?'Right':pan(state.patrol)<-.10?'Left':'Ahead';
  return {text:`Footsteps · ${side} · Pull back`,tone:'danger'};
 }
 if(state.tell?.end>state.t)return state.tell;
 if(state.reloadUntil)return {text:'Loading film…',tone:''};
 if(!state.film)return {text:'Out of film · Tap Reload',tone:'danger'};
 if(reason==='walk')return {text:`${directionFor(e)} toward the lit floor marker`,tone:''};
 if(reason==='patrol')return {text:'Patrol in the shot · Pull back',tone:'danger'};
 if(reason==='retreated')return {text:'Push up to return to the photo line',tone:'good'};
 if(reason==='blocked'){
  if(state.index===2)return {text:'Wait for the shutter to lift',tone:''};
  if(state.index===3)return {text:'Move right until both are visible',tone:''};
  return {text:'Move sideways around the screen',tone:''};
 }
 if(reason==='frame')return {text:'Drag to keep the subject in frame',tone:''};
 if(reason==='aim')return {text:state.index===2?'Aim up · Center the diamond':'Drag to center the diamond',tone:''};
 if(reason==='settle')return {text:'Stop moving to steady the camera',tone:''};
 if(reason==='pose')return {text:state.index===3?'Wait for both to face the camera':'Wait for it to face the camera',tone:''};
 if(cameraPress?.spent)return {text:'Release, then hold to refocus',tone:'danger'};
 if(state.exposure===1)return {text:'In focus · Release now',tone:'good'};
 if(cameraPress)return {text:'Hold focus',tone:''};
 if(state.index===0)return {text:'Hold the shutter to focus',tone:''};
 return null;
}
function render(){
 const play=state.mode==='playing';
 const waitingAway=!inLab()&&state.z>=hall.shootLimit&&state.film>0&&state.danger!=='rush';
 ui.controls.hidden=!play;ui.reticle.hidden=!play||waitingAway;
 const labHint=inLab()&&state.labPhase==='alert'&&!state.hiding;
 const retreatHint=!inLab()&&shouldRetreat()&&state.z<hall.retreat;
 ui.safeArrow.hidden=!play||!labHint&&!retreatHint;
 ui.safeArrow.textContent=labHint?'‹ Behind Cabinet':'↓ Back Up';
 ui.walkBack.hidden=inLab();
 ui.place.textContent=inLab()?'Darkroom Exit':stage().name;
 roll.forEach((frame,i)=>frame.className=i<state.index?'done':i===state.index?'on':'');
 ui.health.textContent='◆'.repeat(state.health)+'◇'.repeat(3-state.health);
 ui.health.setAttribute('aria-label',`Integrity remaining ${state.health}`);
 frames.forEach((frame,i)=>{frame.className=i<state.film?'loaded':'';});
 ui.film.hidden=inLab();
 ui.film.setAttribute('aria-label',`Film remaining ${state.film}`);
 const movement=walkInput();
 ui.handle.style.setProperty('--walk',`${movement.x*27}px`);
 ui.handle.style.setProperty('--depth',`${movement.z*17}px`);
 const locked=state.inspection.reason==='clear'&&state.exposure===1;
 ui.shutter.dataset.ready=String(inLab()?atLab()&&state.labPhase!=='alert':locked);
 ui.shutter.dataset.wait=String(state.reloadUntil>0||state.t<state.nextSnap||waitingAway||(inLab()&&state.labPhase==='alert')||cameraPress?.spent===true);
 ui.shutter.style.setProperty('--focus',String(inLab()?state.develop:state.exposure));
 ui.shutterText.textContent=inLab()?(state.labPhase==='alert'?'Paused':'Hold to Develop'):state.reloadUntil?'Reloading…':!state.film?'Reload':
  state.danger==='rush'?'Flash':waitingAway?'Return to Line':locked?'Release to Shoot':cameraPress?'Focusing…':'Hold to Focus';
 const cue=guidance(),rect=state.inspection.bounds;
 const aim=state.inspection.aim;
 ui.reticle.dataset.focus=String(!!cameraPress);
 ui.reticle.dataset.ready=String(locked);
 ui.aimDot.hidden=!play||!aim||inLab();
 if(play&&aim&&!inLab()){
  ui.aimDot.style.setProperty('--aim-x',aim.x+'px');
  ui.aimDot.style.setProperty('--aim-y',aim.y+'px');
  ui.aimDot.dataset.aligned=String(state.inspection.reason==='clear');
 }
 ui.cue.hidden=!cue;
 if(cue){ui.cue.textContent=cue.text;ui.cue.dataset.tone=cue.tone;}
 ui.tracking.hidden=!play||!rect;
 if(play&&rect){
  ui.tracking.style.setProperty('--track-x',rect.left+'px');
  ui.tracking.style.setProperty('--track-y',rect.top+'px');
  ui.tracking.style.setProperty('--track-w',rect.right-rect.left+'px');
  ui.tracking.style.setProperty('--track-h',rect.bottom-rect.top+'px');
  ui.tracking.dataset.state=state.exposure===1?'ready':'tracking';
 }
 ui.print.hidden=state.cardUntil<=state.t||!play;
 const shot=state.shot;
 ui.shot.hidden=!shot||shot.time<.26;
 ui.shot.textContent=shot?.phrase??'';
 ui.game.dataset.danger=state.danger??'';
 const guard=play&&state.patrol;
 const near=guard&&(guard.cue||Math.hypot(guard.x-state.x,guard.z-state.z)<2.6);
 const bearing=near?pan(guard):0;
 ui.game.dataset.patrol=bearing>.18?'right':bearing<-.18?'left':'';
 ui.flash.style.setProperty('--flash',state.flash?String(Math.max(0,1-state.flash.elapsed/.27)*state.flash.strength):'0');
 sound.score?.level(play ? (state.index>=2 ? .29 : .22) : 0);
 gallery.draw();
}
function frame(now){
 const dt=clamp((now-last)/1000,0,.10);
 last=now;
 if(!document.hidden){
  state.t+=dt;
  if(state.flash){
   state.flash.elapsed+=dt;
   if(state.flash.elapsed>=.32)state.flash=null;
  }
  if(state.mode==='cinema')runShot(dt);
  updateScene(dt);
  render();
 }
 requestAnimationFrame(frame);
}
try{
 gallery=new Gallery(ui.world);
 await gallery.load();
 ui.start.textContent='Pick Up Camera';ui.start.disabled=false;
 requestAnimationFrame(frame);
}catch(error){
 console.error(error);
 ui.start.textContent='Load Failed';
 ui.brief.textContent='The gallery could not load. Refresh to retry.';
}
