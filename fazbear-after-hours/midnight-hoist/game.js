import {Shaft} from './shaft.js';
import {Sound} from './audio.js';
import {sections,sides,sideLabels,threats,cast,arc,dock,beam,roof,motor,clamp,sectionAt,arcPhase,approachAt,crossed,angleWrap,covering} from './level.js';

const ui=Object.fromEntries(['game','world','section','route','health','mute','warning','warningSide','warningText','reading','altitude','speed','controls','hoist','lever','leverPosition','heat','shield','shot','cover','stamp','title','intro','start'].map(id=>[id,document.getElementById(id)]));
const shieldButtons=Array.from(ui.shield.querySelectorAll('button'));
const shieldLabels=Object.fromEntries(shieldButtons.map(button=>[button.dataset.side,button.textContent]));
const routeDots=sections.map(()=>ui.route.appendChild(document.createElement('i')));
const sound=new Sound();
const keyboard=new Set();
let shaft;
let throttle=0,leverPointer=null,swipe=null,last=performance.now(),displayKey='';
let state=createRun('ready');

function createRun(mode){
 return {mode,height:.20,speed:0,t:0,section:0,checkpoint:.20,integrity:3,heat:.08,hot:false,
  shield:'front',shieldAngle:0,lookYaw:0,lookPitch:.22,active:[],focus:null,armed:new Map(),arcStart:null,arcPhase:'clear',
  coupled:false,dockProgress:0,blockGlow:0,contact:null,blocks:0,shot:null,notice:null,nextMotor:0,beamWarned:false};
}

function stopInput(){
 throttle=0;
 keyboard.clear();
 leverPointer=null;
 swipe=null;
}

function holdAmount(){
 if(keyboard.has('ArrowUp')||keyboard.has('KeyW'))return keyboard.has('ShiftLeft')||keyboard.has('ShiftRight')?.42:1;
 if(keyboard.has('ArrowDown')||keyboard.has('KeyS'))return -1;
 return throttle;
}

function setShield(side){
 if(state.mode!=='playing')return;
 state.lookYaw=sides[side];
 const landing=state.active.find(({event,phase})=>event.side===side&&phase.kind!=='waiting'&&Math.abs(event.height-state.height)<4);
 state.lookPitch=landing?clamp(Math.atan2(landing.event.height-state.height-.22,4.2),-.24,.46):.22;
 if(side===state.shield)return;
 state.shield=side;
 sound.play('turn',sides[side]*.4);
}

function stepShield(step){
 const sequence=['left','front','right'];
 setShield(sequence[clamp(sequence.indexOf(state.shield)+step,0,2)]);
}

function setLever(event){
 const rect=ui.hoist.getBoundingClientRect();
 const value=clamp((rect.top+rect.height/2-event.clientY)/(rect.height*.36),-1,1);
 if(Math.abs(value)<.11&&Math.abs(throttle)>.11)sound.play('brake');
 throttle=Math.abs(value)<.11?0:value;
}

ui.hoist.addEventListener('pointerdown',event=>{
 if(state.mode!=='playing'||leverPointer!==null)return;
 event.preventDefault();
 leverPointer=event.pointerId;
 ui.hoist.setPointerCapture(event.pointerId);
 setLever(event);
});
ui.hoist.addEventListener('pointermove',event=>{
 if(event.pointerId===leverPointer)setLever(event);
});
function releaseLever(event){
 if(event.pointerId!==leverPointer)return;
 leverPointer=null;
 if(Math.abs(throttle)>.11)sound.play('brake');
 throttle=0;
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.hoist.addEventListener(name,releaseLever);
for(const button of shieldButtons)button.addEventListener('click',()=>setShield(button.dataset.side));
ui.world.addEventListener('pointerdown',event=>{
 if(state.mode!=='playing'||swipe)return;
 swipe={id:event.pointerId,x:event.clientX,y:event.clientY};
 ui.world.setPointerCapture(event.pointerId);
});
ui.world.addEventListener('pointermove',event=>{
 if(swipe?.id!==event.pointerId)return;
 const sensitivity=2.55/Math.max(280,Math.min(ui.world.clientWidth,520));
 state.lookYaw=angleWrap(state.lookYaw+(event.clientX-swipe.x)*sensitivity);
 state.lookPitch=clamp(state.lookPitch-(event.clientY-swipe.y)*sensitivity,-.86,1.02);
 swipe.x=event.clientX;
 swipe.y=event.clientY;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.world.addEventListener(name,event=>{
 if(swipe?.id===event.pointerId)swipe=null;
});

const moveKeys=['ArrowUp','ArrowDown','KeyW','KeyS','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',event=>{
 if(state.mode!=='playing')return;
 if(moveKeys.includes(event.code)){
  event.preventDefault();
  keyboard.add(event.code);
 }else if(!event.repeat&&['ArrowLeft','KeyA','ArrowRight','KeyD','KeyF'].includes(event.code)){
  event.preventDefault();
  if(event.code==='KeyF')setShield('front');
  else stepShield(['ArrowLeft','KeyA'].includes(event.code)?-1:1);
 }
});
window.addEventListener('keyup',event=>{
 const before=holdAmount();
 keyboard.delete(event.code);
 if(before&&state.mode==='playing'&&!holdAmount())sound.play('brake');
});
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  stopInput();
  sound.ambience(0);
 }
});
ui.mute.addEventListener('click',()=>{
 sound.open();
 sound.mute(!sound.muted);
 ui.mute.setAttribute('aria-pressed',String(sound.muted));
 ui.mute.textContent=sound.muted?'×':'♫';
});
ui.start.addEventListener('click',()=>{
 if(ui.start.disabled||!shaft)return;
 sound.open();
 stopInput();
 state=createRun('playing');
 shaft.reset(state.height,state.shieldAngle);
 ui.cover.hidden=true;
 ui.cover.removeAttribute('data-result');
 sound.play('brake');
});

function note(label,text,danger=false,seconds=1.15){
 state.notice={label,text,danger,until:state.t+seconds};
}

function hit(message,event){
 state.integrity--;
 state.shot={kind:'hit',elapsed:0,height:state.height,landing:event?.height,side:event?.side,enemy:event?.name,text:message};
 state.contact=null;
 state.mode='cinema';
 state.speed=0;
 stopInput();
 sound.play('harm',event?actorPan(event):0);
}

function win(){
 state.shot={kind:'roof',elapsed:0,text:'Curtain Up'};
 state.mode='cinema';
 state.speed=0;
 stopInput();
 sound.play('roof');
}

function result(won){
 state.mode=won?'won':'lost';
 state.shot=null;
 ui.cover.dataset.result=won?'win':'loss';
 ui.stamp.textContent=won?'06:00 · HOUSE LIGHTS':'Log Interrupted · FAZBEAR THEATRE';
 ui.title.textContent=won?'Curtain Up':'Lift Stalled';
 ui.intro.textContent=won?`6 floors cleared · Attacks blocked ${state.blocks}`:'Shield damaged · Try again';
 ui.start.textContent=won?'Ride Again':'Retry';
 ui.cover.hidden=false;
}

function advanceShot(dt){
 state.shot.elapsed+=dt;
 if(state.shot.kind==='roof'){
  if(state.shot.elapsed>=4.35)result(true);
  return;
 }
 if(state.shot.elapsed<1.34)return;
 if(state.integrity===0){
  result(false);
  return;
 }
 state.mode='playing';
 state.shot=null;
 state.height=state.checkpoint;
 state.speed=0;
 state.heat=.11;
 state.hot=false;
 state.armed.clear();
 state.active=[];
 state.focus=null;
 state.lookYaw=sides[state.shield];
 state.lookPitch=.22;
 if(state.height<=arc.height)state.arcStart=null;
 if(!state.coupled)state.dockProgress=0;
 state.beamWarned=false;
 shaft.reset(state.height,state.shieldAngle);
 note('Checkpoint restored',sections[state.section].name, false,1.5);
}

function updateOperating(dt){
 const amount=holdAmount();
 const effort=Math.abs(amount);
 state.heat=clamp(state.heat+(effort>.05&&!state.hot?(.025+.050*effort)*effort:-.24)*dt,0,1);
 if(state.heat>=.96&&!state.hot){
  state.hot=true;
  sound.play('beam');
 }
 if(state.hot&&state.heat<.37)state.hot=false;
 const target=state.hot?0:amount*(amount>=0?motor.speed:motor.down);
 const maxStep=(target&&Math.sign(target)===Math.sign(state.speed||target)&&Math.abs(target)>Math.abs(state.speed)?motor.accel:motor.brake)*dt;
 state.speed+=clamp(target-state.speed,-maxStep,maxStep);
 state.shieldAngle+=clamp(angleWrap(sides[state.shield]-state.shieldAngle),-6.3*dt,6.3*dt);
 if(Math.abs(state.speed)>.21&&state.t>=state.nextMotor){
  state.nextMotor=state.t+.46;
  sound.play('motor');
 }

 const before=state.height;
 const ceiling=state.coupled?roof:dock.gate;
 state.height=clamp(before+state.speed*dt,.20,ceiling);
 if((state.height===.20&&state.speed<0)||(state.height===ceiling&&state.speed>0))state.speed=0;

 if(state.height>=arc.trigger&&state.arcStart===null)state.arcStart=state.t;
 const phase=arcPhase(state.arcStart===null?-1:state.t-state.arcStart);
 if(phase!==state.arcPhase&&Math.abs(state.height-arc.height)<5){
  if(phase==='warn')sound.play('relay',-.32);
  if(phase==='hot')sound.play('arc',-.32);
  if(phase==='clear')sound.play('arcClear',-.2);
 }
 state.arcPhase=phase;
 if(phase==='hot'&&crossed(before,state.height,arc.height,.48)){
  hit('Arc hit · Wait for green');
  return;
 }

 if(!state.coupled&&Math.abs(state.height-dock.height)<=dock.range&&Math.abs(state.speed)<.20&&effort<.05){
  state.dockProgress=clamp(state.dockProgress+dt/dock.hold,0,1);
  if(state.dockProgress===1){
   state.coupled=true;
   state.heat=.06;
   sound.play('dock');
   note('Cooled','Lift lock released');
  }
 }else if(!state.coupled)state.dockProgress=Math.max(0,state.dockProgress-dt*.9);

 if(state.height>=beam.near&&state.height<beam.height+.65&&!state.beamWarned){
  state.beamWarned=true;
  sound.play('beam');
 }
 if(crossed(before,state.height,beam.height,beam.band)&&Math.abs(state.speed)>beam.limit+.015){
  hit('Beam hit · Ease the lever');
  return;
 }

 handleActors(before);
 if(state.mode!=='playing')return;
 const reached=sectionAt(state.height);
 if(reached>state.section){
  state.section=reached;
  state.checkpoint=sections[reached].low+.026;
 }
 if(state.height>=roof)win();
}

function handleActors(before){
 const active=[];
 for(const event of threats){
  if(state.height>=event.start&&!state.armed.has(event.id)){
   state.armed.set(event.id,{time:state.t,lastCue:null,defended:-1,nextStep:0});
  }
  const trigger=state.armed.get(event.id);
  if(!trigger||Math.abs(state.height-event.height)>5.6)continue;
  const elapsed=state.t-trigger.time;
  const cycle=Math.floor(elapsed/9.4);
  const phase=approachAt(event,elapsed);
  const approach={event,phase,blocked:trigger.defended===cycle};
  active.push(approach);
  const pan=actorPan(event);
  if(trigger.lastCue!==phase.kind){
   trigger.lastCue=phase.kind;
   if(phase.kind==='ready')sound.play('knock',pan,.68);
   if(phase.kind==='grab')sound.play('grab',pan);
  }
  if(phase.kind==='advance'&&elapsed>=trigger.nextStep){
   sound.play('step',pan,.48+phase.progress*.73);
   trigger.nextStep=elapsed+.37-phase.progress*.13;
  }
  if(phase.kind!=='grab'||approach.blocked||!crossed(before,state.height,event.height,.65))continue;
  if(!covering(state.shieldAngle,event.side)){
   state.active=active;
   hit(`${cast[event.name].label} grabbed the lift · ${sideLabels[event.side]}`,event);
   return;
  }
  trigger.defended=cycle;
  approach.blocked=true;
  state.blockGlow=state.t+.84;
  state.contact={event,time:state.t};
  state.blocks++;
  note('Blocked','Keep climbing',false,1.12);
  sound.play('block',pan);
 }
 state.active=active;
 const near=active.filter(({event,phase})=>state.height<event.height+.66&&phase.kind!=='waiting');
 near.sort((a,b)=>Math.abs(a.event.height-state.height)-Math.abs(b.event.height-state.height));
 state.focus=near[0]?.event.id??null;
}

function actorPan(event){
 return Math.sin(sides[event.side]-state.lookYaw)*.85;
}

function status(threat){
 if(state.mode!=='playing')return null;
 if(state.hot)return ['Overheating','Release to cool the motor',true];
 const height=state.height;
 if(height>=arc.trigger&&height<arc.height+.54){
  if(state.arcPhase==='hot')return ['Electrical Arc','Red · Release below the arc',true];
  if(state.arcPhase==='warn')return ['Electrical Arc','Yellow · Brake now',true];
  return ['Electrical Arc','Green · Rise now',false];
 }
 if(!state.coupled&&height>=12.84){
  return ['Coolant Dock',height<dock.height-dock.range?'Rise to the blue line':'Release to dock',false];
 }
 if(height>=beam.near&&height<beam.height+.55){
  return ['Speed Beam','Ease the lever · Below 0.88 m/s',Math.abs(state.speed)>beam.limit];
 }
 if(threat){
  const side=threat.event.side,close=threat.phase.kind==='grab';
  if(covering(state.shieldAngle,side))return [sideLabels[side],'Shield set · Keep climbing',false,'set'];
  if(state.shield===side)return [sideLabels[side],'Shield turning',false,'ready'];
  return [`${sideLabels[side]} · ${close?'Animatronic':'Movement'}`,`Tap ${shieldLabels[side]}`,close,'ready'];
 }
 if(state.notice?.until>state.t)return [state.notice.label,state.notice.text,state.notice.danger];
 return null;
}

function pendingApproach({event,phase,blocked}){
 return !blocked&&state.height<event.height+.66&&['ready','advance','grab'].includes(phase.kind);
}

function render(dt){
 const playing=state.mode==='playing',shot=state.shot;
 ui.controls.hidden=!playing;
 ui.reading.hidden=!playing;
 ui.section.textContent=`${state.section+1} / ${sections.length} · ${sections[state.section].name}`;
 ui.health.textContent=Array.from({length:3},(_,i)=>i<state.integrity?'◆':'◇').join(' ');
 ui.health.setAttribute('aria-label',`Shield integrity ${state.integrity}/3`);
 routeDots.forEach((dot,i)=>{dot.className=state.mode==='won'||i<state.section?'done':i===state.section?'on':'';});
 ui.altitude.textContent=`${state.height.toFixed(1)} m`;
 ui.speed.textContent=`${Math.abs(state.speed).toFixed(2)} m/s`;
 ui.lever.textContent=state.hot?'Cooling':'Lift Lever';
 ui.leverPosition.style.setProperty('--lever',`${holdAmount()*-26}px`);
 ui.heat.style.setProperty('--heat',state.heat.toFixed(3));
 const threat=playing?state.active.find(item=>item.event.id===state.focus):null;
 const tension=threat?.phase.kind;
 const ambience=playing ? .014+(tension==='grab' ? .038 : tension==='advance' ? .022 : 0) : 0;
 sound.ambience(ambience);
 sound.score?.level(playing ? (state.section>=3 ? .25 : .19) : 0);
 const offset=threat?angleWrap(sides[threat.event.side]-state.lookYaw):0;
 ui.game.dataset.bearing=threat&&Math.abs(offset)>.57?offset<0?'left':'right':'';
 ui.game.dataset.tension=tension??'';
 const approaching=playing?state.active.filter(pendingApproach):[];
 shieldButtons.forEach(button=>{
  button.setAttribute('aria-pressed',String(button.dataset.side===state.shield));
  const sideThreat=approaching.find(({event})=>event.side===button.dataset.side);
  button.dataset.alert=sideThreat&&!covering(state.shieldAngle,sideThreat.event.side)?sideThreat.phase.kind:'';
 });
 const next=approaching.find(item=>item===threat)??approaching[0];
 const warning=status(next),key=warning?.join('/')??'';
 if(key!==displayKey){
  displayKey=key;
  ui.warning.hidden=!warning;
  if(warning){
   ui.warningSide.textContent=warning[0];
   ui.warningText.textContent=warning[1];
   ui.warning.classList.toggle('danger',warning[2]);
   ui.warning.dataset.guard=warning[3]??'';
  }
 }
 const showShot=shot&&(shot.kind==='hit'?shot.elapsed>.31:shot.elapsed>2.25);
 ui.shot.hidden=!showShot;
 ui.shot.textContent=showShot?shot.text:'';
 ui.game.dataset.shot=shot?.kind??'';
 shaft.draw(state,dt);
}

function frame(now){
 const dt=clamp((now-last)/1000,0,.12);
 last=now;
 if(!document.hidden){
  state.t+=dt;
  if(state.mode==='playing')updateOperating(dt);
  else if(state.mode==='cinema')advanceShot(dt);
  render(dt);
 }
 requestAnimationFrame(frame);
}

try{
 shaft=new Shaft(ui.world);
 await shaft.load();
 shaft.reset(state.height,state.shieldAngle);
 ui.start.textContent='Start Lift';
 ui.start.disabled=false;
 requestAnimationFrame(frame);
}catch(error){
 console.error(error);
 ui.intro.textContent='The lift could not load. Refresh to retry.';
 ui.start.textContent='Load Failed';
}
