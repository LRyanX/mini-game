import * as T from 'three';
import { createWorld } from './world.js';
import { bridgeZ, canStand, footHeight, elevation, riverX, halfRiver, liftBoard, liftExit, sites, relics, outer } from './terrain.js';
import { makeAtlas } from './atlas.js';
import { bellIds, bellNotes, chapters, ids, outcomes, prepIds, questEntries, siltIds, surpriseIds, tasks } from './journal.js';

const $=id=>document.getElementById(id);
const dom={world:$('world'),start:$('start'),panel:$('panel'),title:$('title'),subtitle:$('subtitle'),move:$('move'),
 coach:$('coach'),action:$('action'),repairs:$('repairs'),markers:$('markers'),map:$('map'),toast:$('toast'),sound:$('sound'),
 keepsakes:$('keepsakes'),continue:$('continue'),guide:$('guide'),payoff:$('payoff'),story:$('story')};
const initial={x:7.3,z:12.7,yaw:.18,pitch:.56,distance:9.4};
const clamp=T.MathUtils.clamp;
const damp=T.MathUtils.damp;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const lookTarget=v(),screen=v(),offset=v(),direction=v();
const cameraAnchor=v(),safeEye=v(),raisedEye=v(),probeEye=v();
const project=new T.Raycaster(), ndc=new T.Vector2();
const positionsForRun=run=>relics.map((item,i)=>{
 const [x,z]=item.places[(run+i)%item.places.length];
 return {...item,x,z,collected:false};
});
const state={
 mode:'intro',x:initial.x,z:initial.z,time:0,heading:Math.PI,near:-1,
 done:[false,false,false],sequence:[],bridgeHold:0,gateHold:0,towerHold:0,stepValue:0,targetStep:2,pulse:0,
 millHits:0,lastCatch:-10,millImpulse:0,liftProgress:0,liftStart:null,liftAvailableAt:0,boarding:false,
 finish:false,finishAt:0,noticeUntil:0,seenMove:false,route:[],
 run:-1,extras:[false,false],discovered:[false,false],finds:positionsForRun(0),chimedAt:-20,peek:null,
 prep:[false,false,false],eggs:[false,false],eggsSeen:[false,false],relicSeen:[false,false],readLetter:false,
 orchardStarted:false,orchardReadyAt:Infinity,silt:[false,false],bellHeard:false,bellOrder:[0,1],bellProgress:0,bellAt:-20,bellStrike:-1,
 localPaths:[[],[]],localTarget:[null,null],echoFork:[],ambientAt:0,
 pinned:ids.latch,guideRoute:[],guideNext:0,payoffUntil:0,
 yaw:initial.yaw,pitch:initial.pitch,distance:initial.distance,turnTime:0,edgeTime:0,
};
let renderer,world;
const camera=new T.PerspectiveCamera(45,1,.075,154);
const controls={x:0,z:0,id:null,cx:0,cy:0,held:null,pressedAt:0};
const holdTask=index=>index===ids.bridge&&state.prep[0]||index===ids.gate&&state.prep[1]||index===ids.finish;
const keyboard=new Set();
const modalOpen=()=>atlas.isOpen()||dom.story.open;
function pauseMovement(){
 controls.x=0;controls.z=0;controls.held=null;controls.id=null;keyboard.clear();
 dom.move.lastElementChild.style.transform='';
}
const atlas=makeAtlas({pause:pauseMovement,resume:()=>{},pin:markTask});
dom.guide.addEventListener('click',()=>{
 const pinned=state.pinned??guidance();
 const secret=pinned===ids.petal||pinned===ids.echo;
 atlas.open(secret&&!state.relicSeen[pinned-ids.petal]?relics[pinned-ids.petal].source:pinned);
});
const marks=tasks.map((site,i)=>{
 const marker=document.createElement('div');
 marker.className='mark';marker.style.setProperty('--mark',site.color);
 const icon=document.createElement('b'),name=document.createElement('span');
 icon.textContent=site.icon;name.textContent=site.label;
 marker.append(icon,name);dom.markers.append(marker);
 marker.setAttribute('aria-hidden','true');
 return {marker,icon};
});
const physicalClues=new Set([ids.letter,...prepIds,ids.orchard,ids.chimes,...siltIds,...bellIds,...surpriseIds]);
const badges=sites.slice(0,3).map(site=>{
 const node=document.createElement('i');
 node.textContent=site.icon;node.title=site.label;dom.repairs.append(node);
 return node;
});
let storyPages=[],storyPage=0;
function openStory(key){
 const chapter=chapters[key];
 if(!chapter||dom.story.open)return;
 storyPages=chapter.pages;storyPage=0;
 $('story-speaker').textContent=chapter.speaker;$('story-title').textContent=chapter.title;
 pauseMovement();
 $('story-line').textContent=storyPages[0];
 $('story-next').textContent=storyPages.length>1?'下一页':'收起';
 dom.story.showModal();
}
$('story-next').addEventListener('click',()=>{
 storyPage++;
 if(storyPage>=storyPages.length){dom.story.close();return;}
 $('story-line').textContent=storyPages[storyPage];
 $('story-next').textContent='收起';
});

let audio,output,creek,creekPan,waterFilter,music,noise,muted=false,lastFoot=0;
function startAudio(){
 if(audio){audio.resume().catch(()=>{});return;}
 const AudioCtor=window.AudioContext||window.webkitAudioContext;
 if(!AudioCtor)return;
 audio=new AudioCtor();
 output=audio.createGain();output.gain.value=muted?0:.53;output.connect(audio.destination);
 noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
 const data=noise.getChannelData(0);
 let n=0;
 for(let i=0;i<data.length;i++){n=(n+Math.random()*.046-.023)*.976;data[i]=n*4.6;}
 const source=audio.createBufferSource();source.buffer=noise;source.loop=true;
 waterFilter=audio.createBiquadFilter();waterFilter.type='bandpass';waterFilter.frequency.value=730;waterFilter.Q.value=.35;
 creekPan=audio.createStereoPanner();creek=audio.createGain();creek.gain.value=.0;
 source.connect(waterFilter).connect(creekPan).connect(creek).connect(output);
 source.start();audio.resume().catch(()=>{});
 music=audio.createGain();music.gain.value=0;music.connect(output);
 fetch(new URL('./assets/valley-theme.wav',import.meta.url)).then(response=>{
  if(!response.ok)throw new Error('Music asset unavailable');
  return response.arrayBuffer();
 }).then(data=>audio.decodeAudioData(data)).then(theme=>{
  const track=audio.createBufferSource();
  track.buffer=theme;track.loop=true;track.connect(music);track.start();
 }).catch(error=>console.warn(error.message));
}
function tone(freq,span,delay=0,amplitude=.1,pan=0,kind='sine'){
 if(!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),side=audio.createStereoPanner();
 const t=audio.currentTime+delay;
 osc.type=kind;osc.frequency.value=freq;
 side.pan.value=pan;
 gain.gain.setValueAtTime(.0001,t);
 gain.gain.exponentialRampToValueAtTime(amplitude,t+.021);
 gain.gain.exponentialRampToValueAtTime(.0001,t+span);
 osc.connect(gain).connect(side).connect(output);osc.start(t);osc.stop(t+span+.02);
}
function foley(frequency,length,amount,pan=0,delay=0,high=false){
 if(!audio||!noise)return;
 const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
 const volume=audio.createGain(),position=audio.createStereoPanner();
 const time=audio.currentTime+delay;
 source.buffer=noise;
 filter.type=high?'highpass':'bandpass';filter.frequency.value=frequency;filter.Q.value=.78;
 position.pan.value=pan;
 volume.gain.setValueAtTime(.0001,time);
 volume.gain.exponentialRampToValueAtTime(amount,time+Math.min(.08,length*.22));
 volume.gain.exponentialRampToValueAtTime(.0001,time+length);
 source.connect(filter).connect(volume).connect(position).connect(output);
 source.start(time,Math.random()*.65,length+.03);
}
function cue(index,event){
 const item=taskAt(index);
 const pan=clamp(((item.x-state.x)*Math.cos(state.yaw)-(item.z-state.z)*Math.sin(state.yaw))*.24,-.75,.75);
 if(index===0){
  foley(event==='success'?445:810,event==='success'?.68:.12,.24,pan);
  tone(event==='success'?109:151,.27,.007,.09,pan,'triangle');
 }else if(index===1||index===5){
  foley(event==='success'?760:970,event==='success'?1.1:.18,.19,pan,0,event==='success');
  tone(event==='success'?263:185,.23,0,.068,pan,'triangle');
 }else if(index===2){
  foley(event==='miss'?810:415,event==='success'?.50:.12,.24,pan);
  tone(event==='miss'?109:221,.21,0,.099,pan,'triangle');
 }else if(index===4){
  [0,.16,.35].forEach((time,i)=>foley(630-i*100,.24,.13,pan,time));
 }
}
function updateSound(movement){
 if(!audio)return;
 const river=riverX(state.z),delta=river-state.x;
 const current=audio.currentTime;
 creekPan.pan.setTargetAtTime(clamp(delta*Math.cos(state.yaw)*.18,-.68,.68),current,.35);
 creek.gain.setTargetAtTime((state.done[1]?.39:.22)/(1+Math.abs(delta)*.17),current,.42);
 waterFilter.frequency.setTargetAtTime(state.done[1]?1010:730,current,.60);
 music.gain.setTargetAtTime(state.mode==='ending'?.24:state.mode==='won'?.36:.62,current,.40);
 if(state.mode==='play'&&state.time>state.ambientAt){
  state.ambientAt=state.time+3.4;
  const cues=[{id:ids.chimes,frequency:bellNotes[0],range:9},{id:ids.bird,frequency:1046,range:6.8},{id:ids.scope,frequency:740,range:6.2}];
  for(const {id,frequency,range} of cues){
   const item=tasks[id],dx=item.x-state.x,dz=item.z-state.z,d=Math.hypot(dx,dz);
   if(d>range||taskDone(id))continue;
   const pan=clamp((dx*Math.cos(state.yaw)-dz*Math.sin(state.yaw))*.23,-.88,.88);
   const volume=.031*(1-d/range)+.014;
   tone(frequency,.44,0,volume,pan,'sine');
   tone(frequency*(id===ids.bird?1.25:2),.57,.135,volume*.64,pan,'sine');
  }
 }
 if(movement>.36&&state.time-lastFoot>.33){
  lastFoot=state.time;
  const overRiver=Math.abs(delta)<3.1;
  const wooden=overRiver&&Math.abs(state.z-bridgeZ.draw)<.75;
  const pan=Math.sin(state.time*8)*.20;
  foley(wooden?455:overRiver?920:565,.11,.11,pan);
  if(wooden)tone(94+Math.random()*18,.09,0,.045,pan,'triangle');
 }
}
dom.sound.addEventListener('click',()=>{
 startAudio();muted=!muted;
 dom.sound.setAttribute('aria-pressed',String(muted));
 dom.sound.setAttribute('aria-label',muted?'开启声音':'静音');
 if(output)output.gain.setTargetAtTime(muted?0:.53,audio.currentTime,.04);
});

function say(text,seconds=2.6){
 dom.toast.textContent=text;dom.toast.hidden=false;state.noticeUntil=state.time+seconds;
}
const taskAt=i=>i===ids.petal||i===ids.echo?state.finds[i-ids.petal]:tasks[i];
function taskDone(i){
 if(i<3)return !!state.done[i];
 if(i===ids.finish)return state.finish;
 if(i===ids.orchard||i===ids.chimes)return state.extras[i-ids.orchard];
 if(i===ids.petal||i===ids.echo)return state.finds[i-ids.petal].collected;
 if(i===ids.letter)return state.readLetter;
 if(prepIds.includes(i))return state.prep[i-ids.latch];
 if(surpriseIds.includes(i))return state.eggs[i-ids.bird];
 if(siltIds.includes(i))return state.silt[siltIds.indexOf(i)];
 if(bellIds.includes(i))return state.extras[1];
 return false;
}
function taskVisible(i){
 if(i<3)return true;
 if(i===3)return state.done.every(Boolean);
 if(i===4)return state.done[2]&&state.time>=state.liftAvailableAt;
 if(i<sites.length)return state.discovered[i-5];
 if(i===ids.petal||i===ids.echo){
  const index=i-ids.petal,item=state.finds[index];
  return state.extras[index]&&!item.collected&&Math.hypot(item.x-state.x,item.z-state.z)<4.8;
 }
 if(surpriseIds.includes(i))return state.eggsSeen[i-ids.bird];
 if(siltIds.includes(i))return state.orchardStarted;
 if(bellIds.includes(i))return state.bellHeard;
 return i===ids.letter||prepIds.includes(i);
}
function feedback(index,color,strong=false){
 const item=taskAt(index);
 world.ping(item.x,item.z,color||item.color,strong);
}
function reveal(x,z){
 state.peek={x,z,at:state.time,until:state.time+2.85};
}
function payoff(title,line,color='#bff0cd',seconds=2.8){
 dom.toast.hidden=true;
 dom.payoff.hidden=false;dom.payoff.children[0].textContent=title;dom.payoff.children[1].textContent=line;
 dom.payoff.style.borderColor=color;
 dom.payoff.classList.remove('pulse');void dom.payoff.offsetWidth;dom.payoff.classList.add('pulse');
 state.payoffUntil=state.time+seconds;
}
function outcome(index,from,to){
 const event=outcomes[index];
 payoff(event.title,event.line,event.color);
 if(from&&to)world.impulse(from,to,event.color);
}
function nextAfter(i,next){
 if(state.pinned!==i&&state.pinned!==null)return;
 state.pinned=next;state.guideNext=0;state.guideRoute=[];
}
function sideTarget(index){
 if(state.extras[index])return state.finds[index].collected?null:ids.petal+index;
 if(index===0)return state.orchardStarted?(siltIds.find(id=>!taskDone(id))??null):null;
 return state.bellHeard?bellIds[state.bellOrder[state.bellProgress]]:null;
}
function refreshLocal(index){
 const target=sideTarget(index);
 state.localTarget[index]=target;
 state.localPaths[index]=target===null?[]:cluePath(target);
 if(index===1)state.echoFork=state.bellHeard&&state.bellProgress===0?cluePath(bellIds[state.bellOrder[1]]):[];
 if(state.pinned===ids.orchard+index||siltIds.includes(state.pinned)&&index===0||bellIds.includes(state.pinned)&&index===1){
  state.pinned=target??guidance();state.guideNext=0;state.guideRoute=[];
 }
}
function orchardFlow(){
 if(!state.done[1]||!state.silt.every(Boolean)||state.extras[0])return false;
 state.extras[0]=true;feedback(ids.orchard,'#ffd1d7',true);
 if(Math.hypot(state.x-sites[5].x,state.z-sites[5].z)<8)reveal(riverX(bridgeZ.floats),bridgeZ.floats);
 outcome(ids.orchard,sites[ids.orchard],tasks[ids.floats]);
 cue(ids.orchard,'success');
 [440,554,740].forEach((f,i)=>tone(f,.48,i*.15,.079,.18));
 refreshLocal(0);
 return true;
}
function playBell(note,delay=0,volume=.10){
 tone(bellNotes[note],.72,delay,volume,0,'sine');
 tone(bellNotes[note]*2.01,.52,delay+.02,volume*.42,0,'triangle');
}
function complete(index){
 if(state.done[index])return;
 state.done[index]=true;state.sequence.push(sites[index].key);
 controls.held=null;
 feedback(index,'#bcffae',true);
 if(index===0||index===1)reveal(riverX(index===0?6:-15.95)+2.4,index===0?6:-15.95);
 if(index===2)reveal(-8.2,-8.65);
 cue(index,'success');
 const landing=index===0?{x:riverX(bridgeZ.draw)-3.4,z:bridgeZ.draw}:
  index===1?sites[ids.orchard]:sites[ids.lift];
 outcome(index,sites[index],landing);
 [220,440,554,660,880].forEach((f,i)=>tone(f,.63,i*.07,.082+i*.004));
 nextAfter(index,guidance());
 if(index===ids.gate&&state.silt.every(Boolean))state.orchardReadyAt=state.time+3.2;
}
function pulseAt(time){
 const rate=state.millHits===0?.69:.83;
 return (time*rate)%1;
}
function interact(index){
 if(state.mode!=='play'||index<0||state.near!==index||taskDone(index))return;
 if(index<3&&!state.prep[index]){
  const step=prepIds[index],target=tasks[step];
  state.pinned=step;state.guideNext=0;state.guideRoute=[];
  say(['保险扣卡住了桥 · 先扳开桥锁','阀门的刻度模糊了 · 去看上游水尺','水轮缺联轴器 · 去维修棚找'][index],3);
  feedback(step,target.color);
  tone(155,.19,0,.075,0,'triangle');
 }else if(index===1){
  state.stepValue++;
  const matched=state.stepValue%4===state.targetStep;
  state.gateHold=0;
  feedback(index,matched?'#caffb7':'#76d9ff');cue(index,'step');
  tone(matched?520:181,.22,0,.075,.05,'triangle');
 }else if(index===2){
  if(state.pulse>.36&&state.pulse<.65&&state.time-state.lastCatch>.66){
   state.lastCatch=state.time;state.millHits++;state.millImpulse=state.time+.48;
   feedback(index,'#aaffb0');
   if(state.millHits<2)cue(index,'step');
   if(state.millHits<2)payoff('第一齿接合','等指针再次进入绿区','#9beab4',1.35);
   tone(330+state.millHits*115,.21,0,.097,0,'triangle');
   if(state.millHits===2)complete(index);
  }else{
   feedback(index,'#ffac82');
   cue(index,'miss');
   say('听到一声轻响 · 等指针进入绿区',1.35);
   tone(131,.13,0,.052,0,'triangle');
  }
 }else if(index===4&&state.done[2]&&state.time>=state.liftAvailableAt){
  const arrived=Math.hypot(state.x-liftBoard.x,state.z-liftBoard.z)<.40;
  state.boarding=true;
  if(arrived)boardLift();
  else if(!setRoute(liftBoard.x,liftBoard.z))state.boarding=false;
 }else if(index===5){
  state.orchardStarted=true;feedback(index,'#ffd1d7',true);
  refreshLocal(0);
  say(state.silt.every(Boolean)?'水渠已清 · 等上游放水':'沿石渠找两处堵口',2.8);
  tone(330,.45,0,.088,.14,'triangle');
 }else if(siltIds.includes(index)){
  state.silt[siltIds.indexOf(index)]=true;
  feedback(index,'#ffdf9b',true);
  foley(420,.48,.20);tone(220,.31,.11,.077,0,'triangle');
  refreshLocal(0);
  if(!orchardFlow())payoff(state.silt.every(Boolean)?'两处堵口已疏通':'堵口已清开',state.silt.every(Boolean)?'上游放水后，果园会开花':'顺石渠找下一处堵口','#ffcd92');
 }else if(index===6){
  state.bellHeard=true;state.chimedAt=state.time;
  state.bellOrder.forEach((note,i)=>playBell(note,i*.47));
  feedback(index,'#dcb0ff',true);
  refreshLocal(1);
  payoff('听见两声回响', state.bellOrder[0]===0?'先蓝后紫 · 沿西坡找对应的铃':'先紫后蓝 · 沿西坡找对应的铃','#d7beff');
 }else if(bellIds.includes(index)){
  const note=bellIds.indexOf(index);
  state.bellStrike=note;state.bellAt=state.time;
  playBell(note);
  if(note!==state.bellOrder[state.bellProgress]){
   feedback(index,'#f9ad93');
   playBell(state.bellOrder[state.bellProgress],.40,.064);
   say('回声没接上 · 听第二声提示',2.2);
   return;
  }
  state.bellProgress++;
  feedback(index,tasks[index].color,true);
  if(state.bellProgress===bellIds.length){
   state.extras[1]=true;state.chimedAt=state.time;
   outcome(ids.chimes,null,null);
  }else payoff('第一声接上了',`再到${state.bellOrder[1]===0?'蓝':'紫'}铃那边`,'#d7beff');
  refreshLocal(1);
 }else if(index===ids.petal||index===ids.echo){
  const item=state.finds[index-ids.petal];
  item.collected=true;feedback(index,null,true);
  outcome(index,null,null);
  refreshLocal(index-ids.petal);
  if(state.finds.every(f=>f.collected))say('两枚饰牌已经挂上水塔',2.6);
  nextAfter(index,guidance());
  [659,880,1046,1319].forEach((f,i)=>tone(f,.65,i*.09,.088));
 }else if(index===ids.letter){
  state.readLetter=true;
  openStory('letter');
  nextAfter(index,guidance());
 }else if(prepIds.includes(index)){
  const n=index-ids.latch;
  state.prep[n]=true;
  feedback(index,'#ffef9d',true);
  world.impulse(taskAt(index),sites[n],taskAt(index).color);
  const titles=['保险扣已打开','水尺刻度已记录','找到联轴器'];
  const details=['回桥头放下吊桥','把分水阀转到蓝色缺口','把备件带到西岸水磨坊'];
  payoff(titles[n],details[n],'#ffda91');
  [277,415,554].forEach((f,i)=>tone(f,.54,i*.10,.089));
  nextAfter(index,n);
 }else if(surpriseIds.includes(index)){
  const i=index-ids.bird,item=taskAt(index);
  state.eggs[i]=true;
  world.impulse(item,{x:item.x+.9,z:item.z-2.1},item.color);
  payoff('发现山谷彩蛋',item.label,item.color,3.4);
  [523,659,880,1046].forEach((f,n)=>tone(f,.75,n*.115,.091));
  nextAfter(index,guidance());
  const openedAt=state.run;
  setTimeout(()=>{if(state.run===openedAt&&state.mode==='play'&&!modalOpen())openStory(item.key);},1800);
 }
}
function boardLift(){
 state.mode='lift';state.route=[];state.liftStart=state.time;state.boarding=false;
 feedback(4,'#fff0a0');
 cue(4,'step');
 tone(235,.41,0,.064,0,'triangle');
 say('升降台启动 · 通往上层步道',2.3);
}
function startEnding(){
 state.finish=true;state.mode='ending';state.finishAt=performance.now();state.route=[];
 controls.held=null;state.near=-1;dom.toast.hidden=true;
 outcome(ids.finish,sites[ids.finish],{x:sites[ids.finish].x+1.7,z:sites[ids.finish].z+2.6});
 [330,440,523,659,784,1046].forEach((f,i)=>tone(f,1.3,i*.22,.10));
}

function reset(){
 const run=state.run+1;
 Object.assign(state,{mode:'play',x:initial.x,z:initial.z,heading:Math.PI,near:-1,done:[false,false,false],sequence:[],
  bridgeHold:0,gateHold:0,towerHold:0,stepValue:0,targetStep:1+(run+1)%3,pulse:0,millHits:0,lastCatch:-10,millImpulse:0,liftProgress:0,liftStart:null,liftAvailableAt:0,boarding:false,
  run,extras:[false,false],discovered:[false,false],finds:positionsForRun(run),chimedAt:-20,peek:null,
  prep:[false,false,false],eggs:[false,false],eggsSeen:[false,false],relicSeen:[false,false],readLetter:false,
  orchardStarted:false,orchardReadyAt:Infinity,silt:[false,false],bellHeard:false,bellOrder:run%2?[1,0]:[0,1],bellProgress:0,bellAt:-20,bellStrike:-1,
  localPaths:[[],[]],localTarget:[null,null],echoFork:[],ambientAt:0,
  pinned:ids.latch,guideRoute:[],guideNext:0,payoffUntil:0,
  finish:false,finishAt:0,noticeUntil:0,edgeTime:0,turnTime:0,route:[],yaw:initial.yaw,pitch:initial.pitch,
  distance:initial.distance,seenMove:false});
 dom.coach.style.opacity='1';dom.panel.hidden=true;dom.toast.hidden=true;
 dom.continue.hidden=true;
 dom.payoff.hidden=true;
 world.reset();
 world.player.position.set(state.x,footHeight(state.x,state.z,false),state.z);
 lookTarget.copy(world.player.position).add(v(0,1.24,-1.8));
 startAudio();
}
dom.start.addEventListener('click',()=>{if(world)reset();else location.reload();});
dom.continue.addEventListener('click',()=>{
 if(state.mode!=='won')return;
 state.mode='play';dom.panel.hidden=true;dom.continue.hidden=true;
 state.pinned=null;state.guideRoute=[];state.guideNext=0;
 say(state.finds.every(f=>f.collected)?'山谷已经修好 · 随处逛逛':'水塔供水中 · 还可以寻找山谷徽记',3);
});

const deckReady=()=>state.done[0]&&world.deckReady();
const floatsReady=()=>state.extras[0]&&world.floatsReady();
const floorY=(x,z)=>footHeight(x,z,deckReady(),floatsReady());
function crossingHint(){
 if(floatsReady()&&Math.abs(state.z-bridgeZ.floats)<6)return '沿浮石过河';
 return deckReady()?'从吊桥或上游石桥过河':'找上游石桥，或放下吊桥';
}
function allowed(x,z){
 if(!canStand(x,z,deckReady(),floatsReady()))return false;
 return !world.collision.blocked(x,z,floorY(x,z),state.boarding?world.ride.boundary:-1);
}
function clearSegment(fromX,fromZ,toX,toZ){
 const span=Math.hypot(toX-fromX,toZ-fromZ);
 for(let d=.024;d<Math.min(span,.13);d+=.024){
  const t=d/span;
  if(!allowed(T.MathUtils.lerp(fromX,toX,t),T.MathUtils.lerp(fromZ,toZ,t)))return false;
 }
 const steps=Math.ceil(span/.085);
 for(let i=1;i<=steps;i++){
  const t=i/steps;
  if(!allowed(T.MathUtils.lerp(fromX,toX,t),T.MathUtils.lerp(fromZ,toZ,t)))return false;
 }
 return true;
}
function gridPath(sx,sz,tx,tz){
 const snap=(x,z)=>{
  const px=Math.round(x*2),pz=Math.round(z*2);
  let best=null;
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
   const ix=px+dx,iz=pz+dz,d=Math.hypot(ix*.5-x,iz*.5-z);
   if((best&&d>=best.d)||!clearSegment(x,z,ix*.5,iz*.5))continue;
   best={x:ix,z:iz,d};
  }
  return best;
 };
 const origin=snap(sx,sz),destination=snap(tx,tz);
 if(!origin||!destination)return [];
 const {x:gx,z:gz}=destination,{x:x0,z:z0}=origin;
 const w=(outer.right-outer.left)*2+1,h=(outer.front-outer.back)*2+1;
 const number=(x,z)=>(z-outer.back*2)*w+x-outer.left*2;
 const coords=id=>[id%w+outer.left*2,Math.floor(id/w)+outer.back*2];
 const start=number(x0,z0),goal=number(gx,gz);
 if(start===goal)return [{x:tx,z:tz}];
 const next=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[-1,1],[1,-1]];
 const queue=[{id:start,score:0,dist:0}];
 const parent=new Int32Array(w*h).fill(-2);
 const best=new Float64Array(w*h).fill(Infinity);
 best[start]=0;parent[start]=-1;
 while(queue.length){
  queue.sort((a,b)=>b.score-a.score);
  const item=queue.pop(),[x,z]=coords(item.id);
  if(item.id===goal){
   const path=[{x:tx,z:tz}];let p=goal;
   while(p>=0){const [x,z]=coords(p);path.push({x:x*.5,z:z*.5});p=parent[p];}
   path.reverse();
   const smooth=[];
   let ax=sx,az=sz;
   for(let i=0;i<path.length;){
    let j=i;
    while(j+1<path.length&&clearSegment(ax,az,path[j+1].x,path[j+1].z))j++;
    smooth.push(path[j]);({x:ax,z:az}=path[j]);i=j+1;
   }
   return smooth;
  }
  if(item.dist>best[item.id])continue;
  for(const [dx,dz] of next){
   const nx=x+dx,nz=z+dz;
   if(!allowed(nx*.5,nz*.5)||!allowed((x+dx*.5)*.5,(z+dz*.5)*.5))continue;
   const id=number(nx,nz);
   const effort=item.dist+Math.hypot(dx,dz)+Math.abs(floorY(nx*.5,nz*.5)-floorY(x*.5,z*.5))*.55;
   if(effort>=best[id])continue;
   best[id]=effort;parent[id]=item.id;
   queue.push({id,dist:effort,score:effort+Math.hypot(gx-nx,gz-nz)});
  }
 }
 return [];
}
function setRoute(x,z){
 if(!allowed(x,z)){
  if(Math.abs(x-riverX(z))<halfRiver(z)+.64)say(crossingHint(),1.85);
  return false;
 }
 const span=Math.hypot(x-state.x,z-state.z);
 const direct=clearSegment(state.x,state.z,x,z);
 state.route=direct?[{x,z}]:gridPath(state.x,state.z,x,z);
 if(span>2&&!state.route.length)say('沿小路绕过去',1.75);
 return state.route.length>0;
}
function approachPoints(index){
 const {x,z}=taskAt(index);
 const points=[];
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  const distance=(index===ids.north||index===ids.floats) ? .48 : 1.45;
  const px=x+Math.sin(a)*distance,pz=z+Math.cos(a)*distance;
  if(allowed(px,pz))points.push({x:px,z:pz,d:Math.hypot(px-state.x,pz-state.z)});
 }
 points.sort((a,b)=>a.d-b.d);
 return points;
}
function cluePath(index){
 const {x,z}=state;
 for(const p of approachPoints(index)){
  const route=clearSegment(x,z,p.x,p.z)?[p]:gridPath(x,z,p.x,p.z);
  if(route.length)return [{x,z},...route];
 }
 return [];
}
function walkToTask(index){
 state.boarding=false;
 state.peek=null;
 const points=approachPoints(index);
 for(const p of points)if(setRoute(p.x,p.z))return;
}
function guidance(){
 const i=state.done.findIndex(complete=>!complete);
 if(i<0)return state.finish?null:ids.finish;
 return state.prep[i]?i:prepIds[i];
}
function markTask(index,move){
 if(!move&&state.pinned===index){
  state.pinned=null;state.guideRoute=[];return;
 }
 let destination=index;
 if(index<3&&!state.prep[index])destination=prepIds[index];
 if(index===ids.finish&&!state.done.every(Boolean))destination=guidance();
 if(index===ids.orchard||index===ids.chimes){
  const i=index-ids.orchard;
  destination=sideTarget(i)??destination;
 }
 if(destination===null)return;
 state.pinned=destination;state.guideNext=0;state.guideRoute=[];
 if(move)walkToTask(destination);
 feedback(destination,taskAt(destination).color);
 tone(528,.18,.018,.056);
}
function updateGuide(){
 const index=state.pinned;
 dom.guide.hidden=state.mode!=='play'||index===null;
 if(dom.guide.hidden)return;
 const target=taskAt(index);
 const dx=target.x-state.x,dz=target.z-state.z,d=Math.hypot(dx,dz);
 while(state.guideRoute.length){
  const [point,next]=state.guideRoute;
  const gap=Math.hypot(point.x-state.x,point.z-state.z);
  if(next?(gap>=.85||!clearSegment(state.x,state.z,next.x,next.z)):gap>.20)break;
  state.guideRoute.shift();
 }
 if(state.time>=state.guideNext&&state.near!==index){
  state.guideNext=state.time+1.15;
  const first=state.guideRoute[0];
  if(!first||Math.hypot(first.x-state.x,first.z-state.z)>8||!clearSegment(state.x,state.z,first.x,first.z)){
   state.guideRoute=[];
   for(const p of approachPoints(index).slice(0,4)){
    if(clearSegment(state.x,state.z,p.x,p.z))state.guideRoute=[p];
    else state.guideRoute=gridPath(state.x,state.z,p.x,p.z);
    if(state.guideRoute.length)break;
   }
  }
 }
 const next=state.guideRoute[0]||target;
 const x=next.x-state.x,z=next.z-state.z;
 const along=x*Math.sin(state.yaw)+z*Math.cos(state.yaw);
 const lateral=x*Math.cos(state.yaw)-z*Math.sin(state.yaw);
 const arrow=dom.guide.children[0];
 arrow.style.transform=`rotate(${Math.atan2(lateral,-along)}rad)`;
 const mystery=(index===ids.petal||index===ids.echo)&&!state.relicSeen[index-ids.petal];
 dom.guide.children[1].textContent=mystery?(index===ids.echo?'沿铃声找线索':'循金光找线索'):target.label;
 dom.guide.children[2].textContent=d<2.2?'附近':Math.ceil(d)+' m';
}
function groundTap(x,y){
 state.peek=null;
 state.boarding=false;
 state.route=[];
 ndc.set(x/dom.world.clientWidth*2-1,1-y/dom.world.clientHeight*2);
 project.setFromCamera(ndc,camera);
 const surfaces=[world.ground,world.deckTargets[0]];
 if(deckReady())surfaces.push(world.deckTargets[1]);
 if(floatsReady())surfaces.push(world.deckTargets[2]);
 const hit=project.intersectObjects(surfaces,false)[0];
 if(!hit)return;
 const point=hit.point;
 if(allowed(point.x,point.z)){setRoute(point.x,point.z);return;}
 // The foot of a prop or path edge can sit on an impassable cell.
 for(const radius of [.38,.74,1.12]){
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   const px=point.x+Math.sin(a)*radius,pz=point.z+Math.cos(a)*radius;
   if(allowed(px,pz)&&clearSegment(state.x,state.z,px,pz)){setRoute(px,pz);return;}
  }
 }
 if(Math.abs(point.x-riverX(point.z))<halfRiver(point.z)+.64)say(crossingHint(),1.85);
}

function setStick(e){
 const dx=e.clientX-controls.cx,dy=e.clientY-controls.cy;
 const radius=dom.move.clientWidth*.34;
 const len=Math.hypot(dx,dy),scale=Math.min(1,radius/(len||1));
 controls.x=dx*scale/radius;
 controls.z=dy*scale/radius;
 dom.move.lastElementChild.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
 if(len>6){state.route=[];state.boarding=false;state.peek=null;}
}
dom.move.addEventListener('pointerdown',e=>{
 if(state.mode!=='play'||controls.id!==null)return;
 const box=dom.move.getBoundingClientRect();
 controls.id=e.pointerId;controls.cx=box.left+box.width/2;controls.cy=box.top+box.height/2;
 dom.move.setPointerCapture(e.pointerId);setStick(e);e.preventDefault();
});
dom.move.addEventListener('pointermove',e=>{if(e.pointerId===controls.id)setStick(e);});
function releaseStick(e){
 if(e.pointerId!==controls.id)return;
 controls.id=null;controls.x=0;controls.z=0;
 dom.move.lastElementChild.style.transform='';
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])dom.move.addEventListener(name,releaseStick);

let touchLook=null;
dom.world.addEventListener('pointerdown',e=>{
 if(state.mode!=='play'||touchLook)return;
 touchLook={id:e.pointerId,x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,drag:false};
 dom.world.setPointerCapture(e.pointerId);
});
dom.world.addEventListener('pointermove',e=>{
 if(touchLook?.id!==e.pointerId)return;
 if(Math.hypot(e.clientX-touchLook.originX,e.clientY-touchLook.originY)>6)touchLook.drag=true;
 if(touchLook.drag){
  state.peek=null;
  state.yaw-=(e.clientX-touchLook.x)*.009;
  state.pitch=clamp(state.pitch+(e.clientY-touchLook.y)*.005,.27,1.02);
  state.turnTime=state.time;
 }
 touchLook.x=e.clientX;touchLook.y=e.clientY;
});
dom.world.addEventListener('pointerup',e=>{
 if(touchLook?.id!==e.pointerId)return;
 const loc=dom.world.getBoundingClientRect();
 if(!touchLook.drag)groundTap(e.clientX-loc.left,e.clientY-loc.top);
 touchLook=null;
});
for(const ev of ['pointercancel','lostpointercapture'])dom.world.addEventListener(ev,()=>{touchLook=null;});
dom.world.addEventListener('wheel',e=>{
 e.preventDefault();state.distance=clamp(state.distance+e.deltaY*.011,6.8,14.2);
},{passive:false});
dom.action.addEventListener('pointerdown',e=>{
 if(!holdTask(state.near)||taskDone(state.near))return;
 e.preventDefault();controls.held=e.pointerId;
 controls.pressedAt=state.time;
 dom.action.setPointerCapture(e.pointerId);
});
for(const ev of ['pointercancel','pointerup','lostpointercapture'])dom.action.addEventListener(ev,e=>{
 if(controls.held!==e.pointerId)return;
 if(ev==='pointerup'&&state.near===ids.gate&&state.time-controls.pressedAt<.34)interact(ids.gate);
 controls.held=null;
});
dom.action.addEventListener('click',e=>{
 if(!holdTask(state.near)||e.detail===0&&state.near===ids.gate)interact(state.near);
});
window.addEventListener('keydown',e=>{
 if(state.mode!=='play'||modalOpen())return;
 const code=e.code;
 if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyE','KeyQ'].includes(code))e.preventDefault();
 keyboard.add(code);
 if(!e.repeat&&(code==='Space'||code==='KeyE')){
  if(holdTask(state.near)){controls.held='keyboard';controls.pressedAt=state.time;}
  else interact(state.near);
 }
});
window.addEventListener('keyup',e=>{
 keyboard.delete(e.code);
 if(['Space','KeyE'].includes(e.code)&&controls.held==='keyboard'){
  if(state.near===ids.gate&&state.time-controls.pressedAt<.34)interact(ids.gate);
  controls.held=null;
 }
});
window.addEventListener('blur',()=>{controls.x=0;controls.z=0;controls.held=null;keyboard.clear();});

function movePlayer(dt){
 const xKey=Number(keyboard.has('KeyD')||keyboard.has('ArrowRight'))-Number(keyboard.has('KeyA')||keyboard.has('ArrowLeft'));
 const zKey=Number(keyboard.has('KeyS')||keyboard.has('ArrowDown'))-Number(keyboard.has('KeyW')||keyboard.has('ArrowUp'));
 const localX=controls.x+xKey,localZ=controls.z+zKey;
 const raw=Math.hypot(localX,localZ);
 let stepLimit=Infinity;
 direction.set(0,0,0);
 if(raw>.11){
  state.route=[];state.boarding=false;state.peek=null;
  direction.set(localX,0,localZ).applyAxisAngle(T.Object3D.DEFAULT_UP,state.yaw);
 }else if(state.route.length){
  let next=state.route[0];
  if(Math.hypot(next.x-state.x,next.z-state.z)<.13){
   state.route.shift();next=state.route[0];
  }
  if(next){
   direction.set(next.x-state.x,0,next.z-state.z);
   stepLimit=direction.length();direction.normalize();
  }
  else if(state.boarding){
   if(Math.hypot(state.x-liftBoard.x,state.z-liftBoard.z)<.42)boardLift();
   else state.boarding=false;
  }
 }
 const amount=Math.min(1,direction.length());
 if(amount<.018)return 0;
 if(!state.seenMove){state.seenMove=true;dom.coach.style.opacity='0';}
 direction.normalize();
 const oldHeight=floorY(state.x,state.z);
 const advance=Math.min(dt*4.0*amount,stepLimit);
 const nextX=state.x+direction.x*advance,nextZ=state.z+direction.z*advance;
 const rise=floorY(nextX,nextZ)-oldHeight;
 const fact=rise>.015?.81:1;
 const stepX=state.x+direction.x*advance*fact;
 const stepZ=state.z+direction.z*advance*fact;
 const ox=state.x,oz=state.z;
 const substeps=Math.max(1,Math.ceil(Math.hypot(stepX-ox,stepZ-oz)/.06));
 const dx=(stepX-ox)/substeps,dz=(stepZ-oz)/substeps;
 for(let i=0;i<substeps;i++){
  if(allowed(state.x+dx,state.z+dz)){state.x+=dx;state.z+=dz;}
  else if(Math.abs(dx)>1e-4&&allowed(state.x+dx,state.z))state.x+=dx;
  else if(Math.abs(dz)>1e-4&&allowed(state.x,state.z+dz))state.z+=dz;
  else break;
 }
 if(Math.hypot(state.x-ox,state.z-oz)<.002){
  if(state.route.length&&state.time>state.edgeTime){
   const destination=state.route.at(-1);
   state.edgeTime=state.time+.8;
   if(!setRoute(destination.x,destination.z))state.boarding=false;
  }
  if(state.time>state.edgeTime&&Math.abs(stepX-riverX(stepZ))<halfRiver(stepZ)+.45){
   state.edgeTime=state.time+5;say(crossingHint(),1.6);
  }
  return 0;
 }
 const angle=Math.atan2(state.x-ox,state.z-oz);
 const turn=Math.atan2(Math.sin(angle-state.heading),Math.cos(angle-state.heading));
 state.heading+=turn*(1-Math.exp(-12*dt));
 return amount;
}

function updateAction(dt){
 state.near=-1;
 if(state.time>=state.orchardReadyAt){state.orchardReadyAt=Infinity;orchardFlow();}
 for(let i=0;i<2;i++){
  const landmark=sites[i+5];
  if(state.discovered[i]||Math.hypot(landmark.x-state.x,landmark.z-state.z)>5.6)continue;
  state.discovered[i]=true;
  feedback(i+5,null,true);
  say(i===0?'发现河畔果园 · 水渠被堵住了':'听见西坡风铃',2.35);
  tone(i===0?494:587,.38,0,.081);
 }
 for(let i=0;i<relics.length;i++){
  const place=state.finds[i];
  if(state.extras[i]&&!place.collected&&Math.hypot(place.x-state.x,place.z-state.z)<4.8)state.relicSeen[i]=true;
 }
 for(let i=0;i<surpriseIds.length;i++){
  const landmark=tasks[surpriseIds[i]];
  if(state.eggsSeen[i]||Math.hypot(landmark.x-state.x,landmark.z-state.z)>3.05)continue;
  state.eggsSeen[i]=true;
  feedback(surpriseIds[i],landmark.color,true);
  tone(745,.50,0,.07);
 }
 let best=2.17;
 for(let i=0;i<tasks.length;i++){
  if(!taskVisible(i)||taskDone(i)||state.boarding)continue;
  const s=taskAt(i),d=Math.hypot(s.x-state.x,s.z-state.z);
  const revisit=i===ids.orchard&&state.orchardStarted||i===ids.chimes&&state.bellHeard;
  const priority=d+(revisit?.90:0)-(state.pinned===i?.83:0);
  if(d<2.17&&priority<best){best=priority;state.near=i;}
 }
 if(state.near===0&&state.prep[0]&&controls.held!==null){
  const before=state.bridgeHold;
  state.bridgeHold=Math.min(1,state.bridgeHold+dt*.61);
  if(Math.floor(state.bridgeHold*5)>Math.floor(before*5)){
   feedback(0,'#ffd489');
   cue(0,'step');
   tone(143+state.bridgeHold*50,.14,0,.063,.14,'triangle');
  }
  if(state.bridgeHold===1)complete(0);
 }else if(!state.done[0]){
  state.bridgeHold=Math.max(0,state.bridgeHold-dt*.72);
 }
 const holding=controls.held!==null&&state.time-controls.pressedAt>=.34;
 const gateAligned=state.stepValue%4===state.targetStep;
 if(state.near===ids.gate&&state.prep[1]&&holding){
  if(!gateAligned){
   controls.held=null;
   feedback(ids.gate,'#ffac82');cue(ids.gate,'step');
   say('阀门卡住了 · 点按对准蓝色刻度',2.2);
  }else{
   state.gateHold=Math.min(1,state.gateHold+dt*1.22);
   if(state.gateHold===1)complete(ids.gate);
  }
 }else if(!state.done[1])state.gateHold=Math.max(0,state.gateHold-dt*1.75);
 if(state.near===ids.finish&&holding){
  const before=state.towerHold;
  state.towerHold=Math.min(1,state.towerHold+dt*.64);
  if(Math.floor(state.towerHold*3)>Math.floor(before*3)){
   feedback(ids.finish,'#b9ecff');tone(280+state.towerHold*210,.30,0,.082);
  }
  if(state.towerHold===1)startEnding();
 }else if(!state.finish)state.towerHold=Math.max(0,state.towerHold-dt*.88);
 state.pulse=pulseAt(state.time);
 const i=state.near;
 dom.action.hidden=i<0;
 if(dom.action.hidden)return;
 const s=taskAt(i);
 const ok=i===2&&state.pulse>.36&&state.pulse<.65&&state.time-state.lastCatch>.66;
 const value=i===0?state.bridgeHold:i===1?state.gateHold:i===2?state.pulse:i===ids.finish?state.towerHold:1;
 const hint=i<3&&!state.prep[i]?['桥锁未解除','先核对水尺','缺少联轴器'][i]:
  i===1?`${state.stepValue%4+1} / ${state.targetStep+1} 格 · ${gateAligned?'长按开闸':'点按调刻度'}`:
  i===2?`${ok?'现在！':'等指针进入绿区'} · ${state.millHits}/2`:
  i===5?`堵口 ${state.silt.filter(Boolean).length}/2`:s.short||'收进探索册';
 dom.action.children[1].textContent=i<3&&!state.prep[i]?'检查'+s.label:i===1&&gateAligned?'按住开闸':s.ready||'收下'+s.label;
 dom.action.children[2].textContent=hint;
 dom.action.style.setProperty('--level',`${Math.round(value*100)}%`);
 dom.action.dataset.ready=String(ok||i===1&&gateAligned||i>=sites.length);
 if(i===2){
  const hintMeter=ok?'#abffac':'#ffdc8b';
  dom.action.firstElementChild.style.background=`linear-gradient(90deg,transparent 36%,#79dc795b 36% 65%,transparent 65%),linear-gradient(90deg,${hintMeter} ${value*100}%,#ffffff34 ${value*100}%)`;
 }else dom.action.firstElementChild.style.background='';
}

function cameraFrame(dt){
 const top=state.mode==='intro';
 const cinematic=state.mode==='ending'||state.mode==='won';
 let yaw=state.yaw,pitch=state.pitch,distance=state.distance;
 const target=world.player.position.clone().add(v(0,1.34,0));
 const time=state.time;
 if(top){
  target.set(-.4,3.2,-1.5);
  yaw=.42+Math.sin(time*.27)*.096;pitch=.435;distance=25.6;
 }else if(state.mode==='lift'){
  yaw=-.90;pitch=.64;distance=8.6;
  target.y+=.33;target.z-=.52;
 }else if(cinematic){
  const t=clamp((performance.now()-state.finishAt)/4400,0,1);
  const eased=T.MathUtils.smoothstep(t,0,1);
  target.copy(v(-11.4+eased*3.4,4.9,-15.5+eased*2.5));
  yaw=-.79+eased*1.24;pitch=.57+eased*.06;distance=12.4+11.2*eased;
  if(t===1&&state.mode==='ending'){
   state.mode='won';
   const found=state.finds.filter(item=>item.collected).length;
   const secrets=state.eggs.filter(Boolean).length;
   dom.title.textContent='山谷醒来了';
   dom.subtitle.textContent=`阿禾等到了清水 · 徽记 ${found}/2 · 彩蛋 ${secrets}/2`;
   dom.continue.hidden=false;
   dom.start.textContent='再逛一圈';dom.panel.hidden=false;
  }
 }else{
  target.x-=Math.sin(yaw)*1.65;
  target.z-=Math.cos(yaw)*1.65;
  if(state.peek&&state.peek.until>time){
   const blend=T.MathUtils.smoothstep(time-state.peek.at,0,.58)*T.MathUtils.smoothstep(state.peek.until-time,0,.52);
   const dx=state.x-state.peek.x,dz=state.z-state.peek.z;
   const angle=Math.atan2(dx,dz)-yaw;
   yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*.90*blend;
   target.x=T.MathUtils.lerp(target.x,state.peek.x,.51*blend);
   target.z=T.MathUtils.lerp(target.z,state.peek.z,.51*blend);
   distance+=(2+Math.hypot(dx,dz)*.24)*blend;pitch+=.105*blend;
  }
 }
 lookTarget.lerp(target,1-Math.exp(-dt*(top?4.2:6.25)));
 offset.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance);
 const eye=lookTarget.clone().add(offset);
 eye.y=Math.max(eye.y,elevation(eye.x,eye.z)+1.72);
 const cameraSpeed=state.mode==='lift'||state.mode==='ending'?12:8.4;
 const follows=state.mode==='play'||state.mode==='lift';
 cameraAnchor.copy(follows?world.player.position:lookTarget);
 if(follows)cameraAnchor.y+=1.12;
 if(cinematic)cameraAnchor.y=Math.max(cameraAnchor.y,elevation(cameraAnchor.x,cameraAnchor.z)+5.7);
 let fraction=world.collision.cameraEye(cameraAnchor,eye,safeEye);
 if(fraction<.91){
  for(const rise of [2.35,4.6]){
   raisedEye.copy(eye);raisedEye.y+=rise;
   const next=world.collision.cameraEye(cameraAnchor,raisedEye,probeEye);
   if(next>fraction+.095){safeEye.copy(probeEye);fraction=next;}
   if(fraction>=.96)break;
  }
 }
 camera.position.lerp(safeEye,1-Math.exp(-dt*cameraSpeed));
 world.collision.cameraEye(cameraAnchor,camera.position,camera.position);
 if(world.collision.contains(camera.position)||camera.position.distanceToSquared(cameraAnchor)<1.3){
  const subject=follows?world.player.position:lookTarget;
  raisedEye.set(subject.x+Math.sin(yaw)*1.7,Math.max(subject.y+5.6,eye.y),subject.z+Math.cos(yaw)*1.7);
  if(!world.collision.contains(raisedEye))camera.position.copy(raisedEye);
 }
 if(cinematic)camera.position.y=Math.max(camera.position.y,elevation(camera.position.x,camera.position.z)+4.2);
 world.player.visible=!follows||camera.position.distanceToSquared(world.player.position)>2.1;
 camera.lookAt(lookTarget);
 camera.updateMatrixWorld(true);
}

function screenMarkers(){
 const hide=state.mode!=='play'||state.time<state.payoffUntil;
 const w=dom.world.clientWidth,h=dom.world.clientHeight;
 for(let i=0;i<tasks.length;i++){
  const {marker,icon}=marks[i],s=taskAt(i);
  if(hide||state.pinned!==i||!taskVisible(i)||taskDone(i)){marker.hidden=true;continue;}
  const d=Math.hypot(s.x-state.x,s.z-state.z);
  if(physicalClues.has(i)&&d<9){marker.hidden=true;continue;}
  screen.set(s.x,elevation(s.x,s.z)+1.64,s.z);
  if(d>3&&world.collision.sweep(camera.position,screen,.015)<.92){marker.hidden=true;continue;}
  screen.project(camera);
  const x=(screen.x+1)*w*.5,y=(1-screen.y)*h*.5;
  const visible=screen.z>0&&screen.z<1&&x>24&&x<w-24&&y>184&&y<h-145&&d>2.3&&d<24;
  marker.hidden=!visible;
  if(!visible)continue;
  const edge=marker.offsetWidth/2+5;
  marker.style.left=clamp(x,edge,w-edge)+'px';
  marker.style.top=y+'px';
  marker.classList.add('journal');
  icon.textContent='◆';
 }
}

function updateHud(){
 badges.forEach((b,i)=>b.classList.toggle('done',state.done[i]));
 const found=state.finds.filter(item=>item.collected).length;
 dom.keepsakes.hidden=!state.discovered.some(Boolean);
 dom.keepsakes.lastElementChild.textContent=found+'/2';
 dom.keepsakes.classList.toggle('complete',found===relics.length);
 dom.repairs.setAttribute('aria-label',`已修复 ${state.done.filter(Boolean).length} / 3`);
 dom.move.hidden=state.mode!=='play';dom.coach.hidden=state.mode!=='play';
 if(state.mode!=='play')dom.action.hidden=true;
 if(state.time>state.noticeUntil)dom.toast.hidden=true;
 if(state.time>state.payoffUntil)dom.payoff.hidden=true;
 updateGuide();screenMarkers();
 const hiddenPin=(state.pinned===ids.petal||state.pinned===ids.echo)&&!state.relicSeen[state.pinned-ids.petal];
 atlas.update({active:state.mode==='play',x:state.x,z:state.z,heading:state.heading,
  pinned:state.pinned,route:hiddenPin?state.guideRoute.slice(0,1).map(p=>{
   const span=Math.max(1,Math.hypot(p.x-state.x,p.z-state.z)),t=Math.min(1,4.5/span);
   return {x:T.MathUtils.lerp(state.x,p.x,t),z:T.MathUtils.lerp(state.z,p.z,t)};
  }):state.guideRoute,water:state.done[1],bridge:deckReady(),floats:floatsReady(),
  repaired:state.done.filter(Boolean).length,found,secrets:state.eggs.filter(Boolean).length,
  entries:questEntries(state,taskAt,floatsReady())},performance.now()/1000);
}

function resize(){
 const w=dom.world.clientWidth,h=dom.world.clientHeight;
 renderer.setSize(w,h,false);
 camera.aspect=w/h;
 camera.fov=w/h<.64?52:w/h>1?39:47;
 camera.updateProjectionMatrix();
}
let last=performance.now();
function frame(now){
 const paused=modalOpen();
 const dt=paused?0:Math.min(.045,Math.max(.0001,(now-last)*.001));
 last=now;state.time+=dt;
 const movement=!paused&&state.mode==='play'?movePlayer(dt):0;
 const player=world.player;
 if(state.mode==='lift'){
  const t=clamp((state.time-state.liftStart)/3.55,0,1);
  const board=v(liftBoard.x,elevation(liftBoard.x,liftBoard.z),liftBoard.z);
  const off=v(liftExit.x,elevation(liftExit.x,liftExit.z),liftExit.z);
  const bottom=world.ride.a.clone().add(v(0,.145,0)),top=world.ride.b.clone().add(v(0,.145,0));
  state.liftProgress=T.MathUtils.smoothstep(t,.18,.82);
  if(t<.18)player.position.lerpVectors(board,bottom,t/.18);
  else if(t>.82)player.position.lerpVectors(top,off,(t-.82)/.18);
  else{world.ride.pose(state.liftProgress,player.position);player.position.y+=.145;}
  state.x=player.position.x;state.z=player.position.z;
  if(t===1){
   state.x=liftExit.x;state.z=liftExit.z;state.mode='play';state.liftStart=null;
   state.liftAvailableAt=state.time+4;
   tone(465,.2,0,.077,0,'triangle');
  }
 }else{
  player.position.x=state.x;player.position.z=state.z;
  const reference=floorY(state.x,state.z);
  player.position.y=Math.max(reference-.025,damp(player.position.y,reference,18,dt));
  if(state.liftStart===null)state.liftProgress=Math.max(0,state.liftProgress-dt*.35);
 }
 player.rotation.y=state.heading;
 world.animatePlayer(dt,movement,state.mode==='lift'?()=>player.position.y:floorY);
 if(!paused){
  if(state.mode==='play')updateAction(dt);
  world.renderChanges(dt,state.time,state);
  cameraFrame(dt);updateSound(movement);
 }
 updateHud();world.routeLights(state,floorY);renderer.render(world.scene,camera);
 requestAnimationFrame(frame);
}
async function init(){
 try{
  renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
  renderer.outputColorSpace=T.SRGBColorSpace;
  dom.world.append(renderer.domElement);
  world=createWorld(renderer);
  world.player.position.set(initial.x,elevation(initial.x,initial.z),initial.z);
  lookTarget.set(-.4,3.2,-1.5);
  camera.position.set(9.1,14.0,19.4);
  resize();window.addEventListener('resize',resize);
  requestAnimationFrame(frame);
  await world.assets;
  dom.start.disabled=false;dom.start.textContent='走进山谷';
 }catch(error){
  console.error(error);
  dom.subtitle.textContent='山谷暂时打不开，请在支持 WebGL 的浏览器重试。';
  dom.start.disabled=false;dom.start.textContent='重新加载';
 }
}
init();
