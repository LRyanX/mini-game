import {Corridor} from './view.js';
import {Sound,directionTo} from './audio.js';
import {coverAt, movePlayer, roomHalf, stickVector} from './movement.js';
import {angleWrap, angleToCover, lookTowardRoute, reverseLook, smoothLook} from './camera.js';
import {zones,alcoves,actorSpecs,nearbyAlcove,areaAt,kitchen,walkSpeed,encounterFrame,exitZ,escapeTiming,floorAt,breaker,musicBox,musicDetour,steam,steamPhase,bridge,storageArea,exitArea,cart,pressure,pressureRush} from './level.js';

const $=id=>document.getElementById(id);
const el=Object.fromEntries(['game','world','place','map','health','lookAhead','mute','hint','coverLeft','coverRight','device','controls','stick','stickKnob','pressureHud','valveOne','valveTwo','valveExit','pressureTime','pressureFill','shot','cover','stamp','title','brief','start'].map(id=>[id,$(id)]));
const dots=zones.map(()=>el.map.appendChild(document.createElement('i')));
const sound=new Sound();
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const freshPlayer=z=>({x:0,z,step:0,yaw:0,pitch:0,bay:null});
const freshCart=()=>({z:cart.start,x:0,pushing:false,parked:false});
const freshLook=()=>({manualUntil:0,peek:null,frontUntil:0,reverseTime:0,choices:{}});
const keys=new Set();
const motionKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD']);
let world,run,ready=false,runCount=0,last=performance.now(),drag=null,stick=null,action=null,startPress=false;
function stopControls(){
 keys.clear();stick=null;action=null;drag=null;
 el.stickKnob.style.removeProperty('transform');
}
function inputVector(){
 let side=stick?.side??0,forward=stick?.forward??0;
 side+=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 forward+=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const length=Math.max(1,Math.hypot(side,forward));
 return {side:side/length,forward:forward/length};
}

function setup(){
 const seed=runCount++;
 return {mode:'ready',t:0,area:0,integrity:3,player:freshPlayer(3),moving:false,actor:null,shot:null,
  latch:0,power:false,charge:0,opened:0,hits:0,evaded:0,encounter:null,encounters:[],furthest:0,seed,nextBoot:0,notice:'',noticeUntil:0,
  music:null,steamUntil:0,valveReady:0,steamHeat:0,steamStatus:'clear',bridgeStart:0,bridgeUntil:0,
  trolley:freshCart(),sight:0,pressureUntil:0,pressureOpen:false,rearRush:null,look:freshLook()};
}
function updateLook(input,dt){
 const look=run.look,p=run.player;
 const rear=reverseLook(look,input,dt);
 if(drag)return;
 if((input.forward>.22||rear!==null)&&look.manualUntil>run.t+.24)look.manualUntil=run.t+.24;
 if(look.manualUntil>run.t)return;
 const peeking=look.peek&&look.peek.until>run.t&&Math.hypot(input.side,input.forward)<.20;
 if(!peeking)look.peek=null;
 const recentring=look.frontUntil>run.t;
 let goal=lookTowardRoute(p,run.area,input.side);
 if(peeking)goal=angleToCover(p,look.peek.bay);
 else if(recentring&&!p.bay)goal=0;
 else if(rear!==null&&!recentring)goal=rear;
 smoothLook(p,goal,dt,peeking?8:5.8);
}
function lookAhead(){
 if(run.mode!=='live')return;
 const look=run.look;
 look.manualUntil=0;look.peek=null;look.frontUntil=run.t+.78;
}
function glanceAtSide(side){
 if(run.mode!=='live')return;
 const choice=run.look.choices[side];
 if(!choice)return;
 if(choice.exit){lookAhead();return;}
 run.look.manualUntil=0;run.look.frontUntil=0;
 run.look.peek={bay:choice.bay,until:run.t+2.15};
}
const direction=()=>run.seed%2===0?1:-1;
const currentZone=()=>zones[run.area];
const atBreaker=()=>run.area===3&&!run.power&&withinBay(breaker.z,direction());
const atExit=()=>run.area===exitArea&&run.pressureOpen&&run.player.z<=exitZ+.60;
const shutterBlocked=()=>run.area===3&&(!run.power||run.t-run.opened<.40);
const onSpan=()=>run.area===2&&run.player.z<bridge.front+.02&&run.player.z>bridge.back-.03;
const bridgeOpen=()=>onSpan()||run.t<run.bridgeUntil&&run.t-run.bridgeStart>=bridge.deploy;
const atBridgeEdge=()=>run.area===2&&!bridgeOpen()&&run.player.z<=bridge.front+.23&&run.player.z>bridge.front;
const atShutter=()=>run.area===3&&!run.power&&run.player.z<=breaker.shutter+.41;
const pressurePrimed=()=>run.t<run.pressureUntil;
const atPressureGate=()=>run.area===exitArea&&!run.pressureOpen&&run.player.z<=pressure.gate+.42;
const withinBay=(z,side)=>run.player.x*side>=1.66&&Math.abs(run.player.z-z)<1.22&&!!nearbyAlcove(run.area,run.player.z,side);
const handwheelReach=()=>withinBay(bridge.wheel,1)||run.player.z<bridge.back-.32&&run.player.z>bridge.back-1.19&&run.player.x>1.04;
const sideName=side=>side>0?'right':'left';

function deviceInReach(){
 if(run.mode!=='live')return null;
 const p=run.player;
 if(run.area===0&&!run.music&&withinBay(musicBox.lever,-1)&&run.actor?.z<musicBox.source+.25)return 'music';
 if(run.area===1&&Math.abs(p.z-steam.valve)<.87&&run.t>=run.valveReady)return 'valve';
 if(run.area===2&&handwheelReach()&&run.t>=run.bridgeUntil)return 'bridge';
 if(atBreaker())return 'breaker';
 if(atExit())return 'exit';
 if(run.area===storageArea&&run.trolley.pushing)return 'cartRelease';
 if(run.area===storageArea&&!run.trolley.parked&&p.z-run.trolley.z<1.52&&p.z-run.trolley.z>.12&&Math.abs(p.x)<.9)return 'cart';
 if(run.area===exitArea&&!run.pressureOpen){
  if(!pressurePrimed()&&withinBay(pressure.first,direction()))return 'first';
  if(pressurePrimed()&&withinBay(pressure.second,-direction()))return 'second';
 }
 return null;
}
const deviceLabels={music:'Wind Music Box',valve:'Turn Steam Valve',bridge:'Lower Bridge',cart:'Grab Cart',cartRelease:'Release Cart',first:'Open Valve ①',second:'Open Valve ②',breaker:'Hold to Power On',exit:'Hold to Unlock'};
function useDevice(device){
 if(device==='music'){
  run.music={start:run.t,from:run.actor.z,nextNote:run.t+.87};
  sound.at('music',musicBox.depth,musicBox.source);
  notify('Music playing · Watch it turn',2.4);
 }else if(device==='valve'){
  run.steamUntil=run.t+steam.purge;run.valveReady=run.steamUntil+1.0;
  sound.at('wheel',run.player.x,steam.valve);
  notify('Steam cut · Cross now',2.0);
 }else if(device==='bridge'){
  run.bridgeStart=run.t;run.bridgeUntil=run.t+bridge.deploy+bridge.hold;
  sound.at('wheel',2.35,bridge.wheel);
 }else if(device==='cart'){
  run.player.x=0;run.trolley.pushing=true;run.trolley.z=run.player.z-cart.follow;
  sound.at('plate',0,run.trolley.z,.69);
  notify('Stay behind the cart to break its line of sight',2.2);
 }else if(device==='cartRelease'){
  run.trolley.pushing=false;
 }else if(device==='first'){
  run.pressureUntil=run.t+pressure.window;
  run.rearRush=Math.max(run.t+2.75,(run.encounter?.start??run.t)+4.32);
  sound.at('wheel',direction()*2.35,pressure.first);
  notify(`① open · Valve ② is ahead on the ${sideName(-direction())}`,2.3);
 }else if(device==='second'){
  run.pressureOpen=true;
  sound.at('door',0,pressure.gate);
  notify('Interlock released · Head to the exit',2.2);
 }
}

function start(){
 if(!ready)return;
 sound.wake();
 run=setup();run.mode='live';
 world.reset(run.player);
 el.cover.hidden=true;el.shot.hidden=true;
 delete el.cover.dataset.result;
 delete el.game.dataset.shot;
 stopControls();
}

function beginAction(source){
 const device=deviceInReach();
 if(!device||action)return;
 if(device==='breaker'||device==='exit')action={source,device};
 else useDevice(device);
}
function endAction(source){
 if(action?.source===source)action=null;
}

function notify(copy,duration=1.8){
 run.notice=copy;run.noticeUntil=run.t+duration;
}
function encounter(){
 const zone=currentZone();
 if(!run.encounter&&run.player.z<=zone.trigger){
  run.encounter={start:run.t,lastStep:run.t,lastStatus:null,hiddenPass:null};
  run.encounters[run.area]=run.encounter;
 }
 const info=run.encounter;
 if(!info)return null;
 let shape=encounterFrame(run.area,run.t-info.start,direction());
 if(run.area===0&&run.music)shape=musicDetour(run.t-run.music.start,run.music.from);
 if(run.area===exitArea&&run.rearRush!==null&&run.t>=run.rearRush)shape=pressureRush(run.t-run.rearRush);
 return shape?{id:zone.actor,...shape}:null;
}

function updateThreat(actor,before,p){
 if(!actor)return;
 const info=run.encounter,dx=actor.x-p.x,dz=actor.z-p.z;
 const distance=Math.hypot(dx,dz);
 const rearRun=actor.heading===Math.PI&&run.area>=3;
 if(info.lastStatus!==actor.status){
  info.lastStatus=actor.status;
  if(actor.status==='listen'||actor.status==='windup'){
   const cue=actor.status==='windup'?(rearRun?'rearWindup':'windup'):'turn';
   sound.at(cue,actor.x,actor.z,.84);
   const behind=directionTo(p,actor.x,actor.z).front<0;
   const note=rearRun?(behind?'Scraping behind you':'Scraping ahead')+' · Hide in an alcove':
    run.area===1?(direction()<0?'Footsteps in the left kitchen':'Footsteps in the right kitchen'):'Patrol approaching';
   notify(note,run.area===1?3.0:1.55);
  }
 }
 if(['prowl','rush','cross','divert'].includes(actor.status)&&distance<13&&run.t>=info.lastStep){
  info.lastStep=run.t+(actor.status==='rush'?.185:actor.status==='cross'?.50:.52);
  const cue=actor.status==='rush'?(rearRun?'rearRush':'rush'):run.area===2||run.area===1?'plate':'step';
  sound.at(cue,actor.x,actor.z,(p.bay ? .66 : 1)*(.27+.69*(1-distance/13)));
 }
 const pass=actor.heading===Math.PI?'rear':'front';
 if(p.bay&&Math.abs(p.x)>1.99&&before&&before.z!==actor.z&&(before.z-p.z)*(actor.z-p.z)<=0&&info.hiddenPass!==pass){
  info.hiddenPass=pass;run.evaded++;
  info.pendingPass=pass;
 }
 if(info.pendingPass&&Math.abs(actor.z-p.z)>.92){
  info.pendingPass=null;
  if(p.bay){
   sound.at('passed',actor.x,actor.z);
   notify('Footsteps fading',1.2);
  }
 }
}
function contacted(previous,actor,p,prior){
 if(!actor||actor.status==='pass')return false;
 if(p.bay&&Math.abs(p.x)>=2.09&&actor.status!=='cross'&&actor.status!=='divert'&&actor.status!=='distracted')return false;
 const start=previous??actor;
 const y=floorAt(actor.z)-floorAt(p.z);
 if(Math.abs(y)>1.0)return false;
 const aX=start.x-prior.x,aZ=start.z-prior.z;
 const bX=actor.x-p.x-aX,bZ=actor.z-p.z-aZ;
 const t=clamp(-(aX*bX+aZ*bZ)/Math.max(.0001,bX*bX+bZ*bZ),0,1);
 return Math.hypot(aX+bX*t,aZ+bZ*t)<(actor.status==='rush'?.78:.71);
}

function updateStorage(dt){
 const p=run.player,rig=run.trolley;
 if(rig.pushing){
  rig.z=p.z-cart.follow;
  if(rig.z<=cart.park+.01){
   rig.z=cart.park;rig.pushing=false;rig.parked=true;
   sound.at('plate',rig.x,rig.z,.85);
   notify('Cart clear · Wait for the guard to turn',2.2);
  }
 }
 if(rig.parked)rig.x=Math.min(1.66,rig.x+dt*2.7);
 const guard=run.actor;
 let exposed=false;
 if(guard?.status==='watch'&&!p.bay&&p.z>guard.z&&p.z-guard.z<7.5){
  const cross=(rig.z-p.z)/(guard.z-p.z);
  const beamX=p.x+(guard.x-p.x)*cross;
  const between=rig.pushing||rig.parked&&rig.x<.90;
  const covered=between&&cross>0&&cross<1&&p.z-rig.z<2.15&&Math.abs(beamX-rig.x)<cart.width;
  exposed=!covered;
 }
 if(exposed&&run.sight===0)sound.at('turn',guard.x,guard.z,.67);
 run.sight=clamp(run.sight+(exposed?dt: -dt*2.6),0,.73);
 if(run.sight>=.73){playShot('hit',guard);return true;}
 return false;
}

function transition(next){
 run.area=next;run.furthest=Math.max(run.furthest,next);
 run.encounter=run.encounters[next]??null;run.actor=null;
 run.noticeUntil=0;
 if(next===3)notify('Follow the green light to the breaker',2.0);
 if(next===storageArea)notify('The cart can block the guard’s view',2.2);
 if(next===exitArea)notify(`Go to the green light on the ${sideName(direction())} · Open ①`,2.9);
 if(next===2)notify('Bridge gap ahead · Wheel on the right',2.1);
}
function playShot(kind,actor=null){
 run.mode='cinema';run.moving=false;run.player.step=0;
 run.shot={kind,actor,elapsed:0,x:run.player.x,z:run.player.z};stopControls();
 el.game.dataset.shot=kind;el.shot.hidden=false;
 if(kind==='hit'||kind==='steam'){
  run.hits++;run.integrity--;
  el.shot.textContent=kind==='steam'?'Caught in the steam':actorSpecs[actor.id].name+' spotted you';
  run.player.yaw=run.player.pitch=0;
  if(actor)sound.at('hit',actor.x,actor.z);
  else sound.at('steam',-direction()*kitchen.lane,run.player.z);
 }else{
  el.shot.textContent='Safety lock released';
  sound.play('escapeLatch');
 }
}
function finish(won){
 startPress=false;
 run.mode=won?'won':'lost';el.cover.hidden=false;
 el.cover.dataset.result=won?'win':'loss';
 el.stamp.textContent=won?'06:00 · EXIT CLEAR':'BACKSTAGE · SHIFT LOST';
 el.title.textContent=won?'You Escaped':'Exit Locked';
 el.brief.textContent=won?`Areas cleared ${zones.length} · Patrols evaded ${run.evaded}`:`Spotted in ${currentZone().name}`;
 el.start.textContent='Try Again';
}
function advanceShot(dt){
 const shot=run.shot,before=shot.elapsed;shot.elapsed+=dt;
 if(shot.kind==='escape'){
  const p=run.player,t=shot.elapsed;
  const center=clamp(t/.88,0,1);
  const walk=clamp((t-escapeTiming.walk)/(escapeTiming.arrival-escapeTiming.walk),0,1);
  const stride=walk*walk*(3-2*walk);
  const pull=clamp(t/.49,0,1);
  const pullback=(world.reducedMotion?.55:1.91)*pull*pull*(3-2*pull);
  p.x=shot.x*(1-center*center*(3-2*center));
  p.z=shot.z+pullback+(exitZ-2.32-shot.z-pullback)*stride;
  smoothLook(p,0,dt,7.0);
  if(before<escapeTiming.lift&&t>=escapeTiming.lift){
   el.shot.textContent='Exit open';
   sound.play('escapeLift');
  }
  if(before<2.20&&t>=2.20)el.shot.textContent='06:00';
 }
 if(shot.elapsed<(shot.kind==='escape'?escapeTiming.settle:1.36))return;
 run.shot=null;el.shot.hidden=true;delete el.game.dataset.shot;
 if(shot.kind==='escape'){finish(true);sound.play('ending');return;}
 if(run.integrity===0){finish(false);return;}
 run.player=freshPlayer(currentZone().start-(run.area===0?0:.32));run.look=freshLook();
 world.reset(run.player);
 run.actor=null;run.encounter=null;run.encounters[run.area]=null;run.latch=0;run.mode='live';
 if(run.area===0)run.music=null;
 if(run.area===1){run.steamUntil=0;run.valveReady=0;run.steamHeat=0;run.steamStatus='clear';}
 if(run.area===2){run.bridgeStart=0;run.bridgeUntil=0;}
 if(run.area===3){run.power=false;run.charge=0;run.opened=0;}
 if(run.area===storageArea){run.trolley=freshCart();run.sight=0;}
 if(run.area===exitArea){run.pressureUntil=0;run.pressureOpen=false;run.rearRush=null;}
 notify('Restarted at this area’s entrance',1.7);
}

function step(dt){
 run.t+=dt;
 const p=run.player,prior={x:p.x,z:p.z};
 let previous=run.actor;
 const input=inputVector();
 if(run.area===storageArea&&run.trolley.pushing){
  p.z=clamp(p.z-dt*cart.speed*input.forward,cart.park+cart.follow,cart.start+cart.follow);
 }else{
  movePlayer(p,input.side,input.forward,walkSpeed,dt,{
   bridge:bridgeOpen(),
   shutter:!shutterBlocked(),
   pressure:run.pressureOpen,
   trolley:run.trolley,
  });
 }
 p.bay=coverAt(p.x,p.z);
 const next=areaAt(p.z);
 if(next!==run.area){transition(next);previous=null;}
 updateLook(input,dt);
 sound.pose(p.x,p.z,p.yaw);
 run.moving=Math.hypot(p.x-prior.x,p.z-prior.z)>.001;
 p.step+=(Number(run.moving)-p.step)*Math.min(1,dt*9);
 if(run.moving&&run.t>=run.nextBoot){
  run.nextBoot=run.t+.48;
  sound.play('boot',run.area===2?.98:.63);
 }
 if(action?.device==='breaker'&&atBreaker()){
  run.charge=clamp(run.charge+dt/breaker.hold,0,1);
  if(run.charge>=1){
   run.power=true;run.opened=run.t;
   sound.at('door',0,breaker.shutter);
   notify('Power restored · Shutter opening',2.1);
  }
 }
 const unlocking=action?.device==='exit'&&atExit();
 run.latch=clamp(run.latch+(unlocking?dt*.89:-dt*.36),0,1);
 if(run.latch>=1){playShot('escape');return;}
 run.actor=encounter();
 if(run.area===storageArea&&updateStorage(dt))return;
 if(run.area===0&&run.music&&run.actor&&run.t>=run.music.nextNote){
  run.music.nextNote=run.t+1.10;
  if(['divert','distracted'].includes(run.actor.status)||run.actor.z<musicBox.source)sound.at('music',musicBox.depth,musicBox.source,.72);
 }
 if(run.area===1){
  const phase=steamPhase(run.encounter?run.t-run.encounter.start:-1,run.steamUntil-run.t);
  const nearest=p.z<steam.front+4.5&&p.z>steam.back-1.2;
  if(phase!==run.steamStatus&&phase!=='clear'&&nearest)sound.at('steam',-direction()*kitchen.lane,Math.max(steam.back,Math.min(steam.front,p.z)),phase==='warning'?.47:.76);
  run.steamStatus=phase;
  const exposed=phase==='hot'&&p.z<steam.front&&p.z>steam.back&&p.x*direction()<-.72;
  run.steamHeat=clamp(run.steamHeat+(exposed?dt: -dt*2.5),0,.48);
  if(run.steamHeat>=.48){playShot('steam');return;}
 }
 updateThreat(run.actor,previous,p);
 if(contacted(previous,run.actor,p,prior))playShot('hit',run.actor);
}

function renderPressure(live){
 const visible=live&&run.area===exitArea;
 el.pressureHud.hidden=!visible;
 if(!visible)return;
 const side=direction(),armed=pressurePrimed(),opened=run.pressureOpen;
 el.valveOne.textContent=`① ${sideName(side)}`;
 el.valveTwo.textContent=`② ${sideName(-side)}`;
 const targets=[el.valveOne,el.valveTwo,el.valveExit],current=opened?2:armed?1:0;
 for(const [i,label] of targets.entries()){
  label.classList.toggle('current',i===current);
  label.classList.toggle('complete',i<current);
 }
 const left=Math.max(0,run.pressureUntil-run.t);
 el.pressureTime.textContent=opened?'Open':armed?left.toFixed(1)+'s':'';
 el.pressureFill.style.transform='scaleX('+(opened?1:left/pressure.window)+')';
}
function renderCoverHints(live){
 const p=run.player,chosen={left:null,right:null},lit=[];
 if(live&&p.bay){
  const angle=Math.atan2(-p.x,p.z-p.bay.z)-p.yaw;
  const bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
  if(Math.abs(bearing)>.40)chosen[bearing<0?'left':'right']={enter:false,exit:true};
 }else if(live&&!(run.area===storageArea&&run.trolley.pushing)){
  for(const bay of alcoves){
   if(bay.area!==run.area||Math.abs(bay.z-p.z)>5.6)continue;
   const z=p.z-bay.z,x=bay.side*(roomHalf(bay.area)-.15)-p.x,enter=Math.abs(z)<bay.depth-.21;
   const ahead=z*Math.cos(p.yaw)+x*Math.sin(p.yaw);
   if(ahead< -1.65&&!enter)continue;
   const angle=Math.atan2(x,z)-p.yaw;
   const bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
   if(Math.abs(bearing)>2.20&&!enter)continue;
   const side=bearing<0?'left':'right';
   const distance=Math.abs(z);
   lit.push(bay);
   if(Math.abs(bearing)>.34&&(chosen[side]===null||distance<chosen[side].distance)){
    chosen[side]={enter,distance,bay};
   }
  }
 }
 for(const [side,chip] of [['left',el.coverLeft],['right',el.coverRight]]){
  const signal=chosen[side];
  chip.hidden=!signal;
  if(signal){
   chip.classList.toggle('enter',signal.enter);
   chip.lastElementChild.textContent=signal.exit?'Hall':signal.enter?'Hide':'Alcove '+signal.distance.toFixed(1)+'m';
   chip.setAttribute('aria-label',signal.exit?'Look back into the hall':side==='left'?'Look toward the left alcove':'Look toward the right alcove');
  }
 }
 run.look.choices=chosen;
 return lit;
}
function render(dt){
 const live=run.mode==='live',p=run.player,shot=run.shot;
 const device=deviceInReach();
 el.place.textContent=(run.area+1)+' / '+zones.length+' · '+currentZone().name;
 for(const [i,dot] of dots.entries()){
  dot.classList.toggle('on',i===run.area&&run.mode!=='won');
  dot.classList.toggle('done',i<run.furthest||run.mode==='won');
 }
 el.health.textContent=Array.from({length:3},(_,i)=>i<run.integrity?'◆':'◇').join(' ');
 el.controls.hidden=!live;
 el.lookAhead.hidden=!live;
 el.device.hidden=!device;
 if(device)el.device.firstElementChild.textContent=deviceLabels[device];
 el.device.style.setProperty('--fill',String(device==='breaker'?run.charge:device==='exit'?run.latch:0));
 renderPressure(live);
 let copy='',danger=false;
 if(live){
  if(run.area===exitArea){
   if(run.noticeUntil>run.t&&run.notice.startsWith('Scraping behind')){copy='Rush behind you · Hide in an alcove';danger=true;}
   else if(run.pressureOpen)copy=atExit()?'Hold to unlock the exit':'Pressure door open · Follow the hall';
   else if(pressurePrimed())copy=`Valve ② is ahead on the ${sideName(-direction())}`;
   else if(run.pressureUntil>0)copy=`Time up · Backtrack to valve ① on the ${sideName(direction())}`;
   else copy=`Open valve ① at the green light on the ${sideName(direction())}`;
  }
  else if(atBreaker())copy='Hold to power the shutter';
  else if(run.area===storageArea&&run.sight>.20){copy='Spotted · Get back under cover';danger=true;}
  else if(atShutter())copy='Shutter has no power · Backtrack to the breaker';
  else if(atBridgeEdge())copy='Bridge gap · Backtrack to the wheel';
  else if(run.area===2&&run.t<run.bridgeUntil)copy='Bridge retracts in '+Math.max(0,run.bridgeUntil-run.t).toFixed(1)+'s';
  else if(run.area===1&&run.steamStatus!=='clear'&&p.z<steam.front+3.2&&p.z>steam.back){
   const lane=direction()>0?'Left lane':'Right lane';
   copy=run.steamStatus==='hot'?lane+' · Steam on · Wait':lane+' · Vent clearing';
   danger=true;
  }
  else if(run.noticeUntil>run.t){copy=run.notice;danger=!run.notice.startsWith('Restarted')&&!run.notice.endsWith('passed');}
  else if(p.bay)copy='In cover · Listen for footsteps to pass';
  else if(run.area===0&&p.z>1.0&&run.t<4.1)copy='Drag the stick to move';
  else if(run.area===0&&nearbyAlcove(run.area,p.z,-1))copy='Move left into the alcove';
 }
 el.hint.hidden=!copy;el.hint.textContent=copy;el.hint.classList.toggle('danger',danger);
 const actor=shot?.kind==='hit'?{...shot.actor,x:p.x+.08,z:p.z-1.08,status:'rush',heading:0}:run.actor;
 const nearby=renderCoverHints(live);
 world.draw(p,actor,run.area,run.t,dt,shot,run.latch,!!p.bay,nearby,run.area===1&&run.actor?direction():0,{side:direction(),on:run.power,progress:run.charge},{
  music:run.area===0&&!!run.music&&!!run.actor,
  steam:run.area===1?run.steamStatus:'clear',steamLane:-direction(),venting:run.t<run.steamUntil,
  deck:run.area===2?(onSpan()?1:run.t<run.bridgeUntil?clamp((run.t-run.bridgeStart)/bridge.deploy,0,1):0):0,
  wheel:run.area===2&&run.t<run.bridgeUntil,
  trolley:run.trolley,sight:run.area===storageArea?run.sight:0,
  pressure:{first:direction(),primed:pressurePrimed(),open:run.pressureOpen},
 });
}

function frame(now){
 const dt=Math.min(.090,Math.max(0,(now-last)/1000));last=now;
 if(run.mode==='live')step(dt);
 else if(run.mode==='cinema')advanceShot(dt);
 sound.score?.level(run.mode==='live' ? (run.area>=3 ? .26 : .21) : 0);
 render(dt);
 requestAnimationFrame(frame);
}
function bind(){
 el.start.addEventListener('pointerdown',()=>{startPress=true;});
 el.start.addEventListener('pointercancel',()=>{startPress=false;});
 el.start.addEventListener('click',event=>{
  if(!startPress&&event.detail!==0)return;
  startPress=false;start();
 });
 el.mute.addEventListener('click',()=>{
  sound.wake();sound.muted=!sound.muted;
  el.mute.textContent=sound.muted?'♩':'♫';
  el.mute.setAttribute('aria-pressed',String(sound.muted));
 });
 el.lookAhead.addEventListener('click',lookAhead);
 el.coverLeft.addEventListener('click',()=>glanceAtSide('left'));
 el.coverRight.addEventListener('click',()=>glanceAtSide('right'));
 function slideStick(event){
  if(stick?.id!==event.pointerId)return;
  const {left,top,width,height}=el.stick.getBoundingClientRect();
  const dx=event.clientX-left-width/2,dy=event.clientY-top-height/2;
  const limit=width*.36,magnitude=Math.hypot(dx,dy),scale=Math.min(1,limit/Math.max(.01,magnitude));
  Object.assign(stick,stickVector(dx,dy,limit));
  el.stickKnob.style.transform='translate3d('+dx*scale+'px,'+dy*scale+'px,0)';
 }
 el.stick.addEventListener('pointerdown',event=>{
  if(run.mode!=='live'||stick)return;
  stick={id:event.pointerId,side:0,forward:0};
  el.stick.setPointerCapture(event.pointerId);
  slideStick(event);
 });
 el.stick.addEventListener('pointermove',slideStick);
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  el.stick.addEventListener(name,event=>{
   if(stick?.id!==event.pointerId)return;
   stick=null;el.stickKnob.style.removeProperty('transform');
  });
  el.device.addEventListener(name,event=>endAction(event.pointerId));
 }
 el.device.addEventListener('pointerdown',event=>{
  if(run.mode!=='live')return;
  el.device.setPointerCapture(event.pointerId);
  beginAction(event.pointerId);
 });
 el.device.addEventListener('click',event=>{
  if(event.detail===0)useDevice(deviceInReach());
 });
 addEventListener('keydown',event=>{
  if(run.mode!=='live')return;
  if(motionKeys.has(event.code)){event.preventDefault();keys.add(event.code);}
  if(event.code==='KeyQ'&&!event.repeat)lookAhead();
  if(event.code==='KeyE'||event.target===el.device&&['Enter','Space'].includes(event.code)){
   event.preventDefault();
   if(!event.repeat)beginAction(event.code);
  }
 });
 addEventListener('keyup',event=>{keys.delete(event.code);endAction(event.code);});
 addEventListener('blur',stopControls);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopControls();});
 el.world.addEventListener('pointerdown',event=>{
  if(run.mode!=='live'||drag)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY};
  el.world.setPointerCapture(event.pointerId);
 });
 el.world.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId||run.mode!=='live')return;
  run.player.yaw=angleWrap(run.player.yaw+(event.clientX-drag.x)*.0061);
  run.player.pitch=clamp(run.player.pitch-(event.clientY-drag.y)*.004,-.43,.43);
  run.look.manualUntil=run.t+1.65;
  run.look.peek=null;run.look.frontUntil=0;
  drag.x=event.clientX;drag.y=event.clientY;
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])el.world.addEventListener(name,event=>{
  if(drag?.id===event.pointerId)drag=null;
 });
}

run=setup();runCount=0;bind();
try{
 world=new Corridor(el.world);
 requestAnimationFrame(frame);
 await world.loadActors();
 ready=true;el.start.disabled=false;el.start.textContent='Go Backstage';
}catch(error){
 console.error(error);el.start.textContent='Backstage Unavailable';el.brief.textContent='Refresh to try again.';
}
