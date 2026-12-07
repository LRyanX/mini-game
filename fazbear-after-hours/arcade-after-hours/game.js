import { GameScene, interlocks, laneColors, points } from './scene.js';
import { distanceRemaining, pace, paths, planWalk, segmentAt } from './walk.js';
import { Vector3, MathUtils } from 'three';
import { Score } from './score.js';

const $ = id => document.getElementById(id);
const dom = Object.fromEntries([
  'game','world','hud','hour','percent','meter','mute','office','west','east','light','door','doorPanel','openCam',
  'cctv','feedFx','feedNumber','feedName','closeCam','message','overlay','eyebrow','title','subtitle','results','start',
  'guide','guideAction','skipGuide','quickGoal','powerLoad','hallRead','hallProgress','feedTrack','remoteGate','routeMap','routeEta','targetMark','targetSide',
].map(id=>[id,$(id)]));
const feeds = Array.from(document.querySelectorAll('[data-feed]'));
const hallProgressDots=dom.hallProgress.querySelectorAll('i');
const cameras = [
  ['stage','Main Stage','Stage stairs lead to the arcade'],
  ['bridge','Upper Catwalk','Stairs lead west or to the junction'],
  ['kitchen','Backstage','Backstage leads to the east hall'],
  ['junction','Junction','Teal west · Orange east'],
];
const names = {freddy:'Freddy',bonnie:'Bonnie',chica:'Chica',foxy:'Foxy'};
const sides = {west:'West Hall',east:'East Hall'};
const shiftLength = 144;
const monitorWarningLead=8;
const approachWarningLead=4;
const flashlightCueLead=2;
const urgentWarningLead=5;
const trainingKey = 'midway-after-hours-practice-v6';
const remoteCost=2;
const lockDuration=6.3;
const cameraPractice = {
  camera:{feed:1,next:'bridge',hint:'Open 02 Catwalk to track Freddy.'},
  bridge:{feed:2,next:'service',hint:'Open 03 Backstage to check the east route.'},
  service:{feed:3,next:'interlock',hint:'East is clear. Open 04 Junction to see where he turns.'},
};
const fanTimes = [[34,'west'],[50,'east'],[72,'west'],[95,'west'],[108,'east'],[119,'west']];
const rest = {
  freddy:new Vector3(0,.48,-10.77),
  bonnie:new Vector3(-1.52,.48,-10.86),
  chica:new Vector3(1.51,.48,-10.94),
  foxy:new Vector3(3.3,.48,-11.25),
};
const lastPosition = Object.fromEntries(Object.keys(rest).map(name=>[name,rest[name].clone()]));
const drillWalk=planWalk(rest.freddy,paths.drill,points,2.8);
const drillMarks=Object.fromEntries(drillWalk.segments.map(segment=>[segment.node,segment.end]));
const drillStop=drillMarks.westEntry+.09;
const mapCtx=dom.routeMap.getContext('2d');

let game;
let view;
let last = performance.now();
let audio;
let muted=false;
let pointer;
let staticTimer;
let priorHour=-1;
let blackoutTime;
let renderView;
let retry=false;
let highlighted;
let mapKey='';
const temp=new Vector3();
const aim = new Vector3();

class Sound {
  start() {
    if (!this.ctx) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      this.ctx=new Audio();
      this.master=this.ctx.createGain();
      this.master.gain.value=muted?0:.52;
      this.master.connect(this.ctx.destination);
      this.score=new Score(this.ctx,this.master);
      this.room=this.ctx.createOscillator();
      this.room.type='sine';
      this.room.frequency.value=47;
      this.roomGain=this.ctx.createGain();
      this.roomGain.gain.value=.031;
      this.room.connect(this.roomGain).connect(this.master);
      this.room.start();
      const table=this.ctx.createBuffer(1,this.ctx.sampleRate*.28,this.ctx.sampleRate);
      const data=table.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=(Math.random()-.5)*1.9;
      this.grain=table;
    }
    if (this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
  }
  mute() {
    if (this.master) this.master.gain.setTargetAtTime(muted?0:.52,this.ctx.currentTime,.02);
  }
  lane(side) {
    const pan=this.ctx.createStereoPanner();
    pan.pan.value=side==='west'?-.72:side==='east'?.72:0;
    pan.connect(this.master);
    return pan;
  }
  fan(side) {
    if (this.ctx?.state!=='running') return;
    const ctx=this.ctx,t=ctx.currentTime,pan=this.lane(side),motor=ctx.createOscillator();
    const bed=ctx.createGain(),noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    motor.type='sine';motor.frequency.value=114;
    noise.buffer=this.grain;noise.loop=true;
    filter.type='lowpass';filter.frequency.value=390;
    bed.gain.setValueAtTime(.001,t);
    bed.gain.linearRampToValueAtTime(.037,t+.32);
    bed.gain.setValueAtTime(.037,t+3.34);
    bed.gain.exponentialRampToValueAtTime(.001,t+3.8);
    motor.connect(bed);noise.connect(filter).connect(bed);bed.connect(pan);
    motor.start(t);noise.start(t);motor.stop(t+3.8);noise.stop(t+3.8);
    noise.onended=()=>pan.disconnect();
  }
  clear(side) {
    if (this.ctx?.state!=='running') return;
    this.score.duck(.55);
    const ctx=this.ctx,t=ctx.currentTime,pan=this.lane(side);
    for (const [note,offset] of [[523,.03],[784,.18]]) {
      const tone=ctx.createOscillator(),gain=ctx.createGain();
      const start=t+offset;
      tone.type='sine';tone.frequency.value=note;
      gain.gain.setValueAtTime(.001,start);
      gain.gain.linearRampToValueAtTime(.14,start+.014);
      gain.gain.exponentialRampToValueAtTime(.001,start+.30);
      tone.connect(gain).connect(pan);tone.start(start);tone.stop(start+.31);
    }
    setTimeout(()=>pan.disconnect(),540);
  }
  impact(kind,side='center',strength=1) {
    if (!this.ctx || this.ctx.state!=='running') return;
    if (['threshold','step','rush','power'].includes(kind)) this.score.duck(kind==='step' ? .27 : .54);
    const cues={
      shutter:[106,35,.26,.22,.13,570], release:[91,157,.15,.12,.057,1200],
      step:[125,52,.23,.11,.12,710], recede:[101,48,.24,.073,.092,420],
      threshold:[372,208,.29,.134,.087,1170], alert:[198,83,.22,.088,.08,740],
      camera:[430,269,.09,.058,.042,1800], bulb:[250,104,.12,.042,.035,1200],
      hour:[330,391,.26,.035,0,850], win:[329,658,.58,.10,.012,950],
      knock:[82,34,.32,.14,.1,460], rush:[142,43,.34,.15,.13,700],
      lost:[186,37,.53,.13,.13,820], power:[58,31,.45,.071,.074,380],
    };
    const [start,end,duration,volume,noise,filterFrequency]=cues[kind];
    const t=this.ctx.currentTime;
    const pan=this.lane(side);
    const tone=this.ctx.createOscillator();
    const gain=this.ctx.createGain();
    tone.type=kind==='hour'||kind==='win'?'sine':'triangle';
    tone.frequency.setValueAtTime(start,t);
    tone.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.linearRampToValueAtTime(volume*strength,t+.014);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    tone.connect(gain).connect(pan);
    tone.onended=()=>{ if (!noise) pan.disconnect(); };
    tone.start(t); tone.stop(t+duration+.04);
    if (noise) {
      const buffer=this.ctx.createBufferSource();
      buffer.buffer=this.grain;
      const filter=this.ctx.createBiquadFilter();
      filter.type='lowpass'; filter.frequency.value=filterFrequency;
      const envelope=this.ctx.createGain();
      envelope.gain.setValueAtTime(noise*strength,t);
      envelope.gain.exponentialRampToValueAtTime(.001,t+.23);
      buffer.connect(filter).connect(envelope).connect(pan);
      buffer.onended=()=>setTimeout(()=>pan.disconnect(),duration*1000);
      buffer.start();
    }
  }
}
audio=new Sound();

function rng(seed) {
  return ()=>{
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function makeRounds() {
  const roll=rng(Math.floor(Math.random()*2**32));
  const routeId = () => roll()<.5?'bridge':'crossing';
  const slight = () => roll()*3-1.5;
  return [
    [null,'freddy','west'], [39,'chica','east'], [52,'bonnie',routeId()],
    [64,'freddy','west'], [76,'foxy','east'], [88,'bonnie',routeId()],
    [100,'chica','east'], [111,'freddy',roll()<.5?'west':'east'],
    [122,'foxy',roll()<.5?'east':'west'], [134,'bonnie',routeId()],
  ].map(([arrival,name,route])=>{
    const path=paths[route];
    const side=path.at(-1)==='westDoor'?'west':'east';
    const speed=pace[name];
    const at=arrival===null?12:arrival+slight()-planWalk(rest[name],path,points,speed).duration;
    return {at,name,path,side,speed,grace:arrival===null?11:arrival<80?9:8,hold:arrival===null?1.7:arrival<80?2.2:2.45};
  }).sort((a,b)=>a.at-b.at);
}

function initState() {
  return {
    mode:'loading',time:0,power:100,side:null,feed:null,selectedFeed:0,
    training:null,
    doors:{west:false,east:false},light:null,lightStarted:0,lightUntil:0,threat:{west:false,east:false},
    arrived:{west:false,east:false},
    doorKick:{west:-1,east:-1},
    remote:Array(4).fill(null),remoteReadyAt:0,remoteStops:0,
    fanUntil:{west:0,east:0},nextFan:0,breach:null,
    episodes:[],rounds:[],lastBlock:0,blocks:0,checks:0,lightChecks:0,shots:0,
    noticeUntil:0,dawn:false,blackout:false,endName:null,endSide:null,
  };
}

function hasPracticed() {
  try { return localStorage.getItem(trainingKey)==='1'; }
  catch { return false; }
}

function finishTraining() {
  try { localStorage.setItem(trainingKey,'1'); }
  catch { /* The player can still finish today's shift. */ }
  play(false,'Night Shift · Until 6 AM');
}

function play(withTraining=false,notice='Cameras online') {
  audio.start();
  game=initState();
  game.mode='playing';
  if (withTraining) game.training={step:'monitor',time:0,since:0,traveled:0};
  else game.rounds=makeRounds();
  priorHour=-1; blackoutTime=null; renderView=null;
  for (const [name,p] of Object.entries(rest)) lastPosition[name].copy(p);
  dom.game.classList.remove('lost','won','breach');
  dom.overlay.hidden=true;
  if (withTraining) dom.message.hidden=true;
  else showNotice(notice,3.1);
  updateDOM();
}

function advanceTraining(step) {
  game.training.step=step;
  game.training.since=game.training.time;
}

function updateGuide() {
  const training=game.training;
  let target=null;
  let text='';
  if (training) {
    const step=training.step;
    if (step==='monitor'||cameraPractice[step]) {
      [target,text]=game.feed===null
        ? [dom.openCam,'Open Cameras to find Freddy.']
        : [feeds[cameraPractice[step].feed],cameraPractice[step].hint];
    } else if (step==='interlock') {
      [target,text]=game.feed===3 ? drillGateReady() ? [dom.remoteGate,'Freddy is almost there. Drop the barrier.'] : [null,'Watch his dot move down the stairs.']
        : game.feed===null ? [dom.openCam,'Open Cameras to reach the junction barrier.']
          : [feeds[3],'Return to 04 Junction to drop the barrier.'];
    } else if (step==='drillBreach'||step==='drillRetry') {
      [target,text]=step==='drillRetry'?[dom.skipGuide,'The door was open. Freddy got in.']:[null,'Door open · Freddy is coming in'];
    } else if (game.feed!==null) {
      [target,text]=[dom.closeCam,step==='back'?'The barrier slowed Freddy. Return to the office.':'Close Cameras to return to the office.'];
    } else if (game.side!=='west') {
      [target,text]=[dom.west,step==='west'?'Follow the teal route to West Hall.':'Tap West Hall.'];
    } else {
      [target,text]=({
        light:game.doors.west ? [dom.door,'Open the door, then try the light.']
          : training.time<(game.remote[3]?.until??0) ? [null,'The barrier is still down. Listen for footsteps.']
            : [dom.light,game.remote[3]?'The barrier is up. Use the light to spot Freddy.':'Use the light to spot Freddy.'],
        shut:[dom.door,'Freddy is at the door. Close it.'],
        blocked:[null,'The door stopped Freddy.'],
        release:[dom.door,'All clear. Open the door to save power.'],
      })[step]||[dom.west,'Tap West Hall to look down the hall.'];
    }
  }
  if (target!==highlighted) {
    highlighted?.classList.remove('guided');
    target?.classList.add('guided');
    highlighted=target;
  }
  if (dom.guideAction.textContent!==text) dom.guideAction.textContent=text;
  const guideButton=training?.step==='drillRetry'?'Retry':'Skip';
  if (dom.skipGuide.textContent!==guideButton) dom.skipGuide.textContent=guideButton;
  dom.skipGuide.disabled=training?.step==='drillBreach';
  dom.guide.hidden=!training;
  dom.game.classList.toggle('training',!!training);
}

function rehearsalLimit(step,time,gateEnd) {
  switch (step) {
    case 'camera': return drillMarks.rearLanding;
    case 'bridge': return drillMarks.upper;
    case 'service': return drillMarks.crossing;
    case 'interlock': return drillStop-.22;
    case 'back':
    case 'west':
    case 'light': return time<gateEnd?drillStop:drillWalk.length;
    default: return 0;
  }
}

function drillGateReady() {
  const training=game.training;
  return training?.step==='interlock'&&drillStop-training.traveled<3.75;
}

function rehearse(delta) {
  const training=game.training;
  training.time+=delta;
  let {step,time,since}=training;
  const gateEnd=game.remote[3]?.until??0;
  const limit=rehearsalLimit(step,time,gateEnd);
  const before=training.traveled;
  if (limit>before) training.traveled=Math.min(limit,before+drillWalk.speed*delta);
  if (gateEnd&&time>=gateEnd&&!training.gateReleased) {
    training.gateReleased=true;
    audio.impact('release','west');
  }
  if (limit>0&&drillWalk.length-training.traveled<=3.6&&!game.threat.west) {
    game.threat.west=true;
    audio.impact('step','west',.65);
  }
  if (step==='light'&&training.traveled>=drillWalk.length&&canReadHall('west')) {
    game.arrived.west=true;
    advanceTraining('shut');
    audio.impact('threshold','west');
    ({step,time,since}=training);
  }
  if (step==='blocked'&&time-since>=1.15) {
    game.threat.west=false;
    game.arrived.west=false;
    advanceTraining('release');
    audio.clear('west');
    ({step,time,since}=training);
  }
  if (step==='shut'&&time-since>=6.5&&!game.doors.west) {
    advanceTraining('drillBreach');
    dom.game.classList.add('breach');
    audio.impact('rush','west');
    ({step,time,since}=training);
  }
  if (step==='drillBreach'&&time-since>=1) {
    advanceTraining('drillRetry');
    game.light=null;
    ({step,time,since}=training);
  }
  if (game.light&&time>=game.lightUntil) game.light=null;
  let walked=training.traveled;
  let walking=walked>before;
  const retreat=step==='blocked'||step==='release';
  if (retreat) {
    const retreatDistance=step==='release'?2.1:MathUtils.clamp((time-since-.22)*2.5,0,2.1);
    walked=drillWalk.length-retreatDistance;
    walking=step==='blocked'&&retreatDistance>0&&retreatDistance<2.1;
  }
  const segment=segmentAt(drillWalk,walked);
  const position=temp.copy(segment.from).lerp(segment.to,MathUtils.clamp((walked-segment.start)/segment.distance,0,1));
  aim.copy(retreat?segment.from:segment.to);
  if (step==='shut') {
    position.z+=Math.min(.29,(time-since)*.105);
    walking=true;
    aim.copy(position).setZ(position.z+1);
  }
  if (step==='drillBreach'||step==='drillRetry') {
    const progress=step==='drillRetry'?1:MathUtils.clamp((time-since)/.94,0,1);
    position.z+=.29+2.8*progress*progress;
    walking=progress<1;
    aim.copy(position).setZ(position.z+1);
  }
  const reach=['shut','drillBreach','drillRetry'].includes(step) ? .8 : 0;
  for (const [name,base] of Object.entries(rest)) {
    if (name==='freddy') view.positionActor(name,position,aim,time,walking,game.arrived.west,reach);
    else view.positionActor(name,base,points.floorLip,time,false);
  }
  lastPosition.freddy.copy(position);
}

function showNotice(text,length=2.0,warning=false) {
  dom.message.textContent=text;
  dom.message.hidden=false;
  dom.message.classList.toggle('warning',warning);
  game.noticeUntil=game.time+length;
}

function setSide(side) {
  if (game.mode!=='playing' || game.feed!==null) return;
  game.side=side;
  game.light=null;
  if (game.training?.step==='west'&&side==='west') advanceTraining('light');
  audio.impact('camera',side??'center');
  updateDOM();
}

function cameraToggle(on) {
  if (game.mode!=='playing' || game.blackout) return;
  if (Boolean(game.feed!==null)===on) return;
  if (on) {
    game.light=null;
    selectCamera(game.selectedFeed);
  } else {
    game.feed=null;
    if (game.training?.step==='back') {
      advanceTraining('west');
    }
    audio.impact('camera');
    updateDOM();
  }
}

function selectCamera(index) {
  if (game.mode!=='playing' || game.blackout || index===game.feed) return;
  game.feed=index;
  game.selectedFeed=index;
  const step=game.training?.step;
  if (step==='monitor') advanceTraining('camera');
  else if (cameraPractice[step]?.feed===index) advanceTraining(cameraPractice[step].next);
  game.checks++;
  audio.impact('camera');
  dom.game.classList.remove('switching');
  requestAnimationFrame(()=>dom.game.classList.add('switching'));
  clearTimeout(staticTimer);
  staticTimer=setTimeout(()=>dom.game.classList.remove('switching'),280);
  updateDOM();
}

function toggleDoor() {
  if (game.mode!=='playing' || game.blackout || !game.side || game.feed!==null) return;
  const side=game.side;
  const closed=game.doors[side]=!game.doors[side];
  if (closed) game.shots++;
  audio.impact(closed?'shutter':'release',side);
  if (side==='west'&&game.training?.step==='release'&&!closed) {
    finishTraining();
    return;
  }
  if (side==='west'&&game.training?.step==='shut'&&closed) advanceTraining('blocked');
  if (side==='west'&&game.training?.step==='blocked'&&!closed) advanceTraining('shut');
  updateDOM();
}

function canReadHall(side) {
  return game.light===side&&!game.doors[side]&&(game.training?.time??game.time)-game.lightStarted>=.24;
}

function pulseLight() {
  if (game.mode!=='playing' || game.blackout || !game.side || game.feed!==null) return;
  game.light=game.light===game.side?null:game.side;
  game.lightStarted=game.training?.time??game.time;
  game.lightUntil=game.lightStarted+2.8;
  if (game.light) game.lightChecks++;
  audio.impact('bulb',game.side);
  updateDOM();
}

function cameraObservation(index) {
  const camera=index===3?junctionView():cameras[index][0];
  const live=index===game.feed;
  if (live&&renderView!==camera&&!(index===3&&renderView?.startsWith('junction'))) return null;
  let observation=null;
  let shortest=Infinity;
  for (const episode of game.episodes) {
    if (episode.step===null||episode.retreat!==null) continue;
    const time=secondsToBreach(episode);
    if (time>=shortest) continue;
    const mark=view.actorScreenMark(episode.name,live?null:camera);
    if (!mark) continue;
    observation={episode,mark};
    shortest=time;
  }
  return observation;
}

function cameraTrack(visible) {
  const gate=game.remote[game.feed];
  if (game.training) {
    if (gate&&gate.until>game.training.time) return `Barrier down · ${names[gate.name]}`;
    const step=game.training.step;
    if (step==='monitor'||step==='camera'||step==='bridge') {
      if (game.feed===0) return 'Freddy left the stage';
      if (game.feed===1) return game.training.traveled<drillMarks.rearLanding?'Freddy is climbing the stairs':'Freddy is on the catwalk';
    }
    if (game.feed===2) return 'East route clear';
    if (game.feed===3&&['service','interlock','back'].includes(step)) return game.training.traveled<drillMarks.stairFoot?'Freddy is coming down the stairs':'Freddy → West Hall';
    return '';
  }
  if (!visible) return 'No movement';
  const goal=visible.side==='west'?'West Door':'East Door';
  return visible.waitingAt!==null?`${names[visible.name]} · at ${goal}`:`${names[visible.name]} → ${goal}`;
}

const mapRoutes=[
  {nodes:['stage','stageEdge','floorLip','arcade','crossing'],color:'#a1aeb5'},
  {nodes:['stage','rearStep','rearLanding','upper','stairs','stairFoot','westEntry','west','westDoor'],color:laneColors.west},
  {nodes:['stairFoot','crossing'],color:'#a1aeb5'},
  {nodes:['crossing','westEntry','west','westDoor'],color:laneColors.west},
  {nodes:['floorLip','shop','service','eastEntry','east','eastDoor'],color:laneColors.east},
  {nodes:['crossing','eastEntry','east','eastDoor'],color:laneColors.east},
];
const mapCameras=[['stage','01 Stage',0,-14],['upper','02 Catwalk',-27,-11],['shop','03 Rear',25,-10],['crossing','04 Junction',0,-28]];

function drawRouteMap(observed,cue) {
  const index=game.feed;
  const tracking=game.training?lastPosition.freddy:observed&&lastPosition[observed.name];
  const target=cue?`${cue.side}:${cue.phase}`:'';
  const position=tracking?`${observed?.name}|${observed?.step}|${Math.round(tracking.x*10)}|${Math.round(tracking.z*10)}`:'';
  const key=`${index}|${target}|${position}`;
  if (key===mapKey) return;
  mapKey=key;
  const ctx=mapCtx;
  const plot=p=>[152+p.x*14,36+(p.z+10.75)*14];
  ctx.clearRect(0,0,304,265);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for (const {nodes,color} of mapRoutes) {
    ctx.beginPath();
    nodes.forEach((node,i)=>{
      const [x,y]=plot(points[node]);
      if (i) ctx.lineTo(x,y);
      else ctx.moveTo(x,y);
    });
    ctx.strokeStyle=color;
    ctx.globalAlpha=.58;
    ctx.lineWidth=3.1;
    ctx.stroke();
  }
  if (observed&&observed.waitingAt===null) {
    ctx.beginPath();
    ctx.moveTo(...plot(tracking));
    for (const segment of observed.walk.segments.slice(observed.step)) ctx.lineTo(...plot(segment.to));
    ctx.strokeStyle=laneColors[observed.side];
    ctx.globalAlpha=1;
    ctx.lineWidth=5;
    ctx.stroke();
  }
  ctx.globalAlpha=1;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='bold 17px sans-serif';
  for (let i=0;i<mapCameras.length;i++) {
    const [node,label,dx,dy]=mapCameras[i];
    const [x,y]=plot(points[node]);
    ctx.fillStyle=i===index?'#d8fff2':'#93a8ac';
    ctx.beginPath();
    ctx.arc(x,y,i===index?5:3,0,Math.PI*2);
    ctx.fill();
    if (i===index) {
      ctx.strokeStyle='#8cf1d6';
      ctx.lineWidth=1.8;
      ctx.beginPath();
      ctx.arc(x,y,9,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.fillStyle=i===index?'#edfff9':'#d3dfdd';
    ctx.fillText(label,x+dx,y+dy);
  }
  for (const side of ['west','east']) {
    const [x,y]=plot(points[`${side}Door`]);
    ctx.fillStyle=laneColors[side];
    ctx.fillRect(x-13,y-2,26,4);
    ctx.fillText(side==='west'?'West Door':'East Door',x,y+16);
    if (cue?.side===side) {
      ctx.strokeStyle=cue.phase==='danger'?'#ff9391':cue.phase==='prepare'?laneColors[side]:'#fff1be';
      ctx.lineWidth=2.5;
      ctx.strokeRect(x-19,y-7,38,14);
    }
  }
  if (tracking) {
    const [x,y]=plot(tracking);
    ctx.beginPath();
    ctx.arc(x,y,6.5,0,Math.PI*2);
    ctx.fillStyle='#ff8e75';
    ctx.fill();
    ctx.lineWidth=2;
    ctx.strokeStyle='#3c2229';
    ctx.stroke();
  }
}

function secondsToDoor(episode) {
  if (episode.waitingAt!==null) return 0;
  const walkTime=distanceRemaining(episode.walk,episode.elapsed)/episode.walk.speed;
  const lock=episode.interlock;
  const holdTime=lock?Math.max(0,lock.until-game.time-Math.max(0,lock.at-episode.elapsed)):0;
  return walkTime+holdTime;
}

function secondsToBreach(episode) {
  return episode.waitingAt===null?secondsToDoor(episode)+episode.grace:episode.waitingAt+episode.grace-game.time;
}

function cameraEstimate(observed) {
  if (!observed) return '';
  const gate=observed.side==='west'?'West Door':'East Door';
  if (observed.waitingAt!==null) return game.doors[observed.side]?'Door closed':`Breach in ~${Math.ceil(secondsToBreach(observed))}s`;
  const distance=distanceRemaining(observed.walk,observed.elapsed);
  return `${distance.toFixed(1)} m to ${gate} · ~${Math.ceil(secondsToDoor(observed))}s`;
}

function interlockOpportunity(episode,index) {
  if (!episode||episode.interlock||episode.waitingAt!==null) return null;
  const {nodes,z}=interlocks[index];
  const segment=episode.walk.segments.slice(episode.step).find(item=>nodes.includes(item.node));
  if (!segment) return null;
  const {from,to,start,distance}=segment;
  const stop=z-.43;
  if (from.z>=stop||to.z<=stop) return null;
  const at=(start+distance*(stop-from.z)/(to.z-from.z))/episode.walk.speed;
  if (at-episode.elapsed<.33||at-episode.elapsed>4.65) return null;
  return {episode,at};
}

function deployInterlock() {
  if (game.mode!=='playing'||game.feed===null||game.blackout) return;
  const index=game.feed;
  if (game.training) {
    if (index!==3||!drillGateReady()) return;
    const travelTime=(drillStop-game.training.traveled)/drillWalk.speed;
    game.remote[index]={name:'freddy',side:'west',until:game.training.time+travelTime+2.45};
    advanceTraining('back');
  } else {
    const target=interlockOpportunity(cameraObservation(index)?.episode,index);
    if (!target||game.time<game.remoteReadyAt||game.power<=remoteCost) return;
    const until=game.time+lockDuration;
    const name=target.episode.name;
    target.episode.interlock={at:target.at,until,counted:false};
    game.remote[index]={name,side:target.episode.side,until};
    game.remoteReadyAt=game.time+11;
    game.power-=remoteCost;
  }
  audio.impact('shutter',index===1?'west':index===2?'east':undefined);
  updateDOM();
}

function renderInterlock(observed) {
  const active=game.remote[game.feed];
  const left=active?active.until-(game.training?.time??game.time):0;
  const opportunity=game.training ? game.feed===3&&drillGateReady() : !!interlockOpportunity(observed,game.feed);
  const cooldown=game.training?0:Math.max(0,game.remoteReadyAt-game.time);
  const down=left>0;
  dom.remoteGate.hidden=!opportunity&&!down;
  dom.remoteGate.disabled=down||cooldown>0||game.power<=remoteCost;
  const label=down?'Barrier Down':'Drop Barrier';
  const detail=down?`Lifts in ${Math.ceil(left)}s`:cooldown>0?`Cooldown ${Math.ceil(cooldown)}s`:game.training?'Delay Freddy':'Costs 2% power';
  if (dom.remoteGate.firstElementChild.textContent!==label) dom.remoteGate.firstElementChild.textContent=label;
  if (dom.remoteGate.lastElementChild.textContent!==detail) dom.remoteGate.lastElementChild.textContent=detail;
}

function hallwayRead() {
  const side=game.side;
  if (game.light!==side) {
    if (game.arrived[side]&&!game.doors[side]&&!game.training) {
      const contact=nearestThreat(side);
      if (contact) return {text:`~${Math.ceil(secondsToBreach(contact))}s · Close door`,danger:true};
    }
    return {text:game.threat[side]&&!game.doors[side]?'Too dark · Use light':'',danger:false};
  }
  if (game.doors[side]) return {text:'Door closed',danger:false};
  if (!canReadHall(side)) return {text:'Lighting the doorway',danger:false};
  if (game.training) {
    const contact=['shut','blocked'].includes(game.training.step);
    if (game.training.step==='light'&&game.training.time>=(game.remote[3]?.until??0)) return {text:'Freddy is approaching',danger:false};
    return {text:contact?'At door · Freddy':'Door clear',danger:contact};
  }
  const contact=game.episodes.find(episode=>episode.side===side&&episode.waitingAt!==null&&episode.retreat===null);
  if (contact) {
    return {text:game.time<contact.flareUntil?'Light stopped Foxy':`At door · ${names[contact.name]}`,danger:true};
  }
  const nearing=game.episodes.find(episode=>episode.side===side&&episode.approached&&episode.retreat===null);
  if (nearing) return {text:`${names[nearing.name]} · Distance to door ${distanceRemaining(nearing.walk,nearing.elapsed).toFixed(1)} m`,danger:false};
  return {text:game.time<game.fanUntil[side]?'Door clear · Fan rattle':'Door clear',danger:false};
}

function nearestThreat(side=null,fromMonitor=false) {
  let threat=null;
  let shortest=Infinity;
  for (const episode of game.episodes) {
    if ((side&&episode.side!==side)||game.doors[episode.side]||episode.retreat!==null) continue;
    if (!episode.approached&&!(fromMonitor&&episode.spotted&&secondsToDoor(episode)<=monitorWarningLead)) continue;
    const time=secondsToBreach(episode);
    if (time<shortest) {
      threat=episode;
      shortest=time;
    }
  }
  return threat;
}

function defenseCue(threat) {
  if (!threat) return null;
  const {side}=threat;
  const arrive=secondsToDoor(threat);
  if (threat.waitingAt!==null) {
    const time=secondsToBreach(threat);
    return {side,phase:time<=urgentWarningLead?'danger':'ready',time,progress:1};
  }
  return {side,phase:arrive<=flashlightCueLead?'check':'prepare',time:arrive,progress:1-arrive/monitorWarningLead};
}

function cameraReturnCue() {
  if (game.training||game.blackout) return null;
  return defenseCue(nearestThreat(null,true));
}

function closeCamera() {
  if (game.feed===null) return;
  const side=dom.closeCam.dataset.side;
  cameraToggle(false);
  if (side) setSide(side);
}

function renderCameraCues(observations,observed,cue) {
  for (let index=0;index<feeds.length;index++) {
    const button=feeds[index];
    const actor=observations[index]?.episode;
    if (actor) button.dataset.activity=game.arrived[actor.side]&&!game.doors[actor.side]?'near':'motion';
    else delete button.dataset.activity;
    const signal=actor?', movement detected':'';
    button.setAttribute('aria-label',`Camera 0${index+1} ${cameras[index][1]}${signal}`);
  }
  dom.game.classList.toggle('camera-return-active',!!cue);
  const arrow=dom.closeCam.firstElementChild;
  const label=dom.closeCam.lastElementChild;
  if (cue) {
    dom.closeCam.dataset.alert=cue.phase;
    dom.closeCam.dataset.side=cue.side;
    const door=cue.side==='west'?'West Door':'East Door';
    const title=cue.phase==='danger'?'Close Door':cue.phase==='ready'?door:sides[cue.side];
    if (label.textContent!==title) label.textContent=title;
    const pointer=cue.side==='west'?'←':'→';
    const status={prepare:`${Math.ceil(cue.time)}s`,check:'◉',ready:'▤',danger:`${Math.ceil(cue.time)}s`};
    const direction=`${pointer} ${status[cue.phase]}`;
    if (arrow.textContent!==direction) arrow.textContent=direction;
    label.hidden=false;
    const action={prepare:`At door in ${Math.ceil(cue.time)}s`,check:'Use the light',ready:'Close the door',danger:`Breach in ~${Math.ceil(cue.time)}s`};
    dom.closeCam.setAttribute('aria-label',`Go to ${sides[cue.side]}, ${action[cue.phase]}`);
  } else {
    delete dom.closeCam.dataset.alert;
    delete dom.closeCam.dataset.side;
    if (arrow.textContent!=='⌄') arrow.textContent='⌄';
    label.hidden=true;
    dom.closeCam.setAttribute('aria-label','Close cameras');
  }
  const mark=observed?.mark;
  dom.targetMark.hidden=!mark;
  if (mark) {
    const actor=observed.episode;
    dom.targetMark.style.left=`${mark.x}%`;
    dom.targetMark.style.top=`${mark.y}%`;
    dom.targetMark.style.height=`${mark.height}%`;
    dom.targetMark.style.width=`${Math.max(50,Math.min(154,mark.height*3.8))}px`;
    const near=secondsToDoor(actor)<=approachWarningLead;
    dom.targetMark.classList.toggle('soon',near);
    const door=actor.side==='west'?'West Door':'East Door';
    if (dom.targetSide.textContent!==door) dom.targetSide.textContent=door;
  }
}

function hallDefenseCue() {
  const side=game.side;
  if (!side||game.feed!==null||game.mode!=='playing'||game.blackout) return null;
  if (!game.training) return defenseCue(nearestThreat(side,true));
  const {step,time}=game.training;
  if (side!=='west') return null;
  if (step==='light'&&time>=(game.remote[3]?.until??0)) return {side,phase:'check',progress:.75};
  if (step==='shut') return {side,phase:'ready',progress:1};
  return null;
}

function renderHallProgress(cue) {
  const progress=dom.hallProgress;
  progress.hidden=!cue;
  if (!cue) return;
  progress.dataset.phase=cue.phase;
  progress.dataset.lit=String(game.light===cue.side);
  const filled=Math.min(3,Math.floor(cue.progress*4));
  for (const [index,dot] of hallProgressDots.entries()) dot.classList.toggle('passed',index<filled);
  progress.setAttribute('aria-label',{
    prepare:`At door in ${Math.ceil(cue.time)}s`,check:'Use the light',ready:'At the door · Close it',danger:'Close the door now',
  }[cue.phase]);
}

function updateDOM() {
  const busy=game.mode==='playing';
  const drillBreach=['drillBreach','drillRetry'].includes(game.training?.step);
  const monitor=busy&&game.feed!==null&&!drillBreach;
  const power=Math.ceil(game.power);
  const hour=game.mode==='won'?6:Math.floor(game.time/(shiftLength/6));
  dom.hud.hidden=game.mode==='loading';
  dom.hour.textContent=`0${Math.min(6,hour)}:00`;
  dom.percent.textContent=`${power}%`;
  dom.meter.style.width=`${power}%`;
  dom.percent.closest('.power').classList.toggle('low',power<=24);
  const closedCount=Number(game.doors.west)+Number(game.doors.east);
  const load=closedCount===2?'Both doors draining power':closedCount?'Door draining power':game.light?'Light draining power':monitor?'Cameras draining power':'';
  dom.powerLoad.hidden=!busy||!load;
  if (dom.powerLoad.textContent!==load) dom.powerLoad.textContent=load;
  dom.office.hidden=!busy||monitor||drillBreach;
  dom.cctv.hidden=!monitor;
  dom.feedFx.hidden=!monitor;
  if (!monitor) dom.game.classList.remove('camera-return-active');
  dom.game.classList.toggle('dark-hall',busy&&!monitor&&!!game.side&&!game.light&&!drillBreach);
  dom.doorPanel.hidden=!busy||monitor||!game.side||game.blackout||drillBreach;
  dom.openCam.disabled=game.blackout;
  for (const [side,elem] of [['west',dom.west],['east',dom.east]]) {
    const closed=game.doors[side];
    elem.classList.toggle('threat',!closed&&!!game.threat[side]);
    elem.classList.toggle('arrival',!closed&&game.arrived[side]);
    elem.classList.toggle('closed',closed);
    const cue=!game.training&&!closed&&(game.arrived[side]?'danger':game.threat[side]?'check':'');
    if (cue) elem.dataset.cue=cue;
    else delete elem.dataset.cue;
    elem.setAttribute('aria-pressed',game.side===side?'true':'false');
    const status=closed?', door closed':game.arrived[side]?', threat at the door':game.threat[side]?', movement detected':'';
    elem.setAttribute('aria-label',`Look down ${sides[side]}${status}`);
  }
  if (game.side) {
    const closed=game.doors[game.side];
    dom.doorPanel.dataset.side=game.side;
    dom.door.querySelector('b').textContent=closed?'Open':'Close';
    dom.door.setAttribute('aria-label',`${closed?'Open':'Close'} the ${sides[game.side]} door`);
    dom.door.setAttribute('aria-pressed',String(closed));
    dom.door.classList.toggle('active',closed);
    dom.light.classList.toggle('active',game.light===game.side);
  }
  const side=game.side;
  const actionable=busy&&!monitor&&!game.training&&!game.blackout&&!!side;
  const hallCue=hallDefenseCue();
  if (actionable&&(hallCue?.phase==='check'||(!hallCue&&game.threat[side]&&!game.doors[side]))&&game.light!==side) dom.light.dataset.action='check';
  else delete dom.light.dataset.action;
  if (actionable&&hallCue?.phase==='danger') dom.door.dataset.action='close';
  else if (actionable&&hallCue?.phase==='ready') dom.door.dataset.action='ready';
  else if (actionable&&game.doors[side]&&!game.episodes.some(episode=>episode.side===side&&episode.approached&&episode.retreat===null)) dom.door.dataset.action='open';
  else delete dom.door.dataset.action;
  const reading=dom.doorPanel.hidden?{text:'',danger:false}:hallwayRead();
  dom.hallRead.hidden=!reading.text||!!hallCue;
  if (dom.hallRead.textContent!==reading.text) dom.hallRead.textContent=reading.text;
  dom.hallRead.classList.toggle('danger',reading.danger);
  renderHallProgress(hallCue);
  if (monitor) {
    const [,label,description]=cameras[game.feed];
    dom.feedNumber.textContent=`CAM 0${game.feed+1}`;
    dom.feedName.textContent=label;
    feeds.forEach((button,i)=>button.setAttribute('aria-pressed',String(game.feed===i)));
    const observations=game.training?[]:cameras.map((_,index)=>cameraObservation(index));
    for (const observation of observations) {
      if (observation) observation.episode.spotted=true;
    }
    const cue=cameraReturnCue();
    const observation=observations[game.feed];
    const observed=observation?.episode;
    const track=cameraTrack(observed);
    dom.feedTrack.hidden=false;
    dom.feedTrack.classList.toggle('tracking',!!observed||!!(game.training&&track));
    if (dom.feedTrack.textContent!==(track||description)) dom.feedTrack.textContent=track||description;
    const estimate=cameraEstimate(observed);
    dom.routeEta.hidden=!estimate;
    dom.routeEta.classList.toggle('soon',!!observed&&secondsToDoor(observed)<=approachWarningLead);
    if (dom.routeEta.textContent!==estimate) dom.routeEta.textContent=estimate;
    drawRouteMap(observed,cue);
    renderInterlock(observed);
    renderCameraCues(observations,observation,cue);
  }
  updateGuide();
}

function startIncident(source) {
  const origin=lastPosition[source.name].clone();
  const walk=planWalk(origin,source.path,points,source.speed);
  game.episodes.push({...source,walk,step:null,elapsed:0,delay:0,footfallAt:0,interlock:null,spotted:false,approached:false,waitingAt:null,closedFor:0,retreat:null,confirmed:false,flareUntil:0,knockAt:0});
}

function moveIncident(incident,delta) {
  if (game.mode!=='playing') return true;
  const {walk,side,name}=incident;
  let elapsed=game.time-incident.at-incident.delay;
  if (incident.retreat!==null) {
    const distance=Math.max(0,walk.length-(game.time-incident.retreat)*3.55);
    const away=walk.length-distance;
    if (distance>0&&away<6.5&&game.time>=incident.retreatFootAt) {
      audio.impact('recede',side,.13+.78*(1-away/6.5));
      incident.retreatFootAt=game.time+.34+away*.028;
    }
    const segment=segmentAt(walk,distance);
    const p=temp.copy(segment.from).lerp(segment.to,MathUtils.clamp((distance-segment.start)/segment.distance,0,1));
    lastPosition[name].copy(p);
    view.positionActor(name,p,segment.from,game.time,distance>0,false,0,15);
    return distance>0;
  }
  const lock=incident.interlock;
  const stopped=lock&&game.time<lock.until&&elapsed>=lock.at;
  if (stopped) {
    incident.delay+=elapsed-lock.at;
    elapsed=lock.at;
    if (!lock.counted) {
      lock.counted=true;
      game.remoteStops++;
      audio.impact('knock',side);
      showNotice(`Barrier stopped ${names[name]}`,1.8);
    }
  }
  incident.elapsed=elapsed;
  const lastNode=walk.segments.at(-1).to;
  if (elapsed<walk.duration) {
    const traveled=elapsed*walk.speed;
    const segment=segmentAt(walk,traveled);
    const remaining=distanceRemaining(walk,elapsed);
    incident.step=walk.segments.indexOf(segment);
    if (!stopped&&remaining<=7.8&&game.time>=incident.footfallAt) {
      audio.impact('step',side,.2+.77*(1-MathUtils.clamp(remaining/8,0,1)));
      incident.footfallAt=game.time+1.06/walk.speed;
    }
    if (!incident.approached&&secondsToDoor(incident)<=approachWarningLead) {
      incident.approached=true;
      game.threat[side]=true;
      showNotice(`${sides[side]} · Footsteps approaching`,1.85,true);
    }
    const ratio=MathUtils.clamp((traveled-segment.start)/segment.distance,0,1);
    const p=temp.copy(segment.from).lerp(segment.to,ratio);
    lastPosition[name].copy(p);
    view.positionActor(name,p,segment.to,game.time,!stopped,remaining<2.2,stopped?.18:0,walk.speed*5.8);
    return true;
  }
  if (incident.waitingAt===null) {
    incident.approached=true;
    incident.waitingAt=game.time;
    audio.impact(game.doors[side]?'step':'threshold',side);
  }
  if (canReadHall(side)&&!incident.confirmed) {
    incident.confirmed=true;
    if (name==='foxy'&&!game.doors[side]) {
      incident.flareUntil=game.time+1.35;
      incident.waitingAt+=1.35;
    }
    audio.impact('alert',side);
  }
  const closed=game.doors[side];
  const flared=game.time<incident.flareUntil;
  const exposed=Math.max(0,game.time-incident.waitingAt);
  const pressure=MathUtils.clamp(exposed/incident.grace,0,1);
  const position=temp.copy(lastNode);
  if (closed) {
    position.z=MathUtils.lerp(lastPosition[name].z,lastNode.z-.05,Math.min(delta*14,1));
    if (!incident.closedFor||game.time>=incident.knockAt) {
      audio.impact('knock',side);
      game.doorKick[side]=game.time;
      incident.knockAt=game.time+1.12;
    }
  } else if (flared) position.z-=.33*Math.sin(Math.PI*(incident.flareUntil-game.time)/1.35);
  else {
    position.z+=pressure*.49;
    if (exposed>=1.25&&game.time>=incident.knockAt) {
      audio.impact('step',side);
      incident.knockAt=game.time+1.35;
    }
  }
  lastPosition[name].copy(position);
  view.positionActor(name,position,aim.copy(lastNode).setZ(lastNode.z+1),game.time,!closed&&!flared,true,closed?.7:pressure);
  incident.closedFor=closed?incident.closedFor+delta:0;
  if (incident.closedFor>=incident.hold) {
    incident.retreat=game.time;
    incident.retreatFootAt=game.time+.17;
    game.blocks++; game.lastBlock=game.time;
    const followed=game.episodes.some(other=>other.side===side&&other.approached&&other.retreat===null);
    if (!followed) audio.clear(side);
    showNotice(followed?`${sides[side]} · Footsteps still approaching`:`${sides[side]} clear · Open door`,1.9);
  } else if (exposed>=incident.grace&&!game.doors[side]) {
    game.mode='breach';
    game.side=side; game.feed=null; game.light=null;
    game.breach={name,side,elapsed:0,from:position.clone(),impact:false};
    dom.game.classList.add('breach');
    showNotice(`${sides[side]} door open · ${names[name]} got in`,1,true);
    audio.impact('alert',side);
    updateDOM();
  }
  return true;
}

function animateBreach(delta) {
  const breach=game.breach;
  breach.elapsed+=delta;
  const progress=MathUtils.clamp((breach.elapsed-.16)/.91,0,1);
  const p=temp.copy(breach.from).setZ(breach.from.z+3.1*progress*progress);
  if (!breach.impact&&p.z>4.28) {
    breach.impact=true;
    audio.impact('rush',breach.side);
  }
  view.positionActor(breach.name,p,aim.copy(p).setZ(p.z+1),game.time+breach.elapsed,progress>0,true,1);
  if (progress===1) endGame(false,breach.name,breach.side);
}

function endGame(won,name=null,side=null) {
  if (game.mode!=='playing'&&game.mode!=='breach') return;
  game.mode=won?'won':'lost';
  game.dawn=won; game.endName=name; game.endSide=side;
  game.light=null; game.feed=null;
  if (won) game.doors={west:false,east:false};
  game.threat={west:false,east:false};
  game.arrived={west:false,east:false};
  dom.game.classList.add(won?'won':'lost');
  dom.message.hidden=true;
  dom.eyebrow.textContent=won?'06:00 · Shift Complete':game.blackout?'Power Outage':`${sides[side]} · Door Breached`;
  dom.title.textContent=won?'Morning Shift':'Shift Interrupted';
  dom.subtitle.textContent=won?'The lights are back on. The morning crew has arrived.':game.blackout?'Open doors and close the cameras to save power.':`${names[name]} entered the office through ${sides[side]}.`;
  dom.quickGoal.hidden=true;
  dom.results.hidden=false;
  const results=[`Blocked ${game.blocks}`,`Power ${Math.ceil(game.power)}%`];
  if (game.remoteStops) results.push(`Barrier stops ${game.remoteStops}`);
  dom.results.replaceChildren(...results.map(text=>Object.assign(document.createElement('span'),{textContent:text})));
  dom.start.textContent=won?'New Shift':'Retry Shift';
  dom.overlay.hidden=false;
  audio.impact(won?'win':'lost',side??'center');
  updateDOM();
}

function simulate(delta) {
  game.time+=delta;
  const hour=Math.floor(game.time/(shiftLength/6));
  if (game.time>=shiftLength) {
    endGame(true);
    return;
  }
  if (hour>priorHour) {
    if (priorHour>=0) {
      audio.impact('hour');
    }
    priorHour=hour;
  }
  if (game.time>game.noticeUntil) dom.message.hidden=true;
  if (game.light && game.time>=game.lightUntil) game.light=null;
  while (game.nextFan<fanTimes.length&&game.time>=fanTimes[game.nextFan][0]) {
    const [,side]=fanTimes[game.nextFan++];
    game.fanUntil[side]=game.time+3.8;
    audio.fan(side);
  }
  if (!game.blackout) {
    const drain=.205+(game.feed!==null?.27:0)+(game.light?.65:0)+(Number(game.doors.west)+Number(game.doors.east))*.83;
    game.power=Math.max(0,game.power-drain*delta);
    if (game.power===0) {
      game.blackout=true; blackoutTime=game.time;
      game.doors={west:false,east:false};
      game.light=null; game.feed=null;
      showNotice('Power Outage',3,true);
      audio.impact('power');
    }
  } else if (game.time-blackoutTime>5.2) {
    endGame(false);
    return;
  }
  while (game.rounds.length&&game.time>=game.rounds[0].at) {
    const source=game.rounds.shift();
    if (game.episodes.some(episode=>episode.name===source.name)) {
      source.at=game.time+.55;
      game.rounds.push(source);
      game.rounds.sort((a,b)=>a.at-b.at);
    } else startIncident(source);
  }
  game.episodes=game.episodes.filter(e=>moveIncident(e,delta));
  if (game.mode!=='playing') return;
  for (const side of ['west','east']) {
    game.threat[side]=game.time<game.fanUntil[side]||game.episodes.some(e=>e.side===side&&e.approached&&e.retreat===null);
    game.arrived[side]=game.episodes.some(e=>e.side===side&&e.waitingAt!==null&&e.retreat===null&&secondsToBreach(e)<=urgentWarningLead);
  }
  for (const name of Object.keys(rest)) {
    if (!game.episodes.some(e=>e.name===name)) {
      const p=lastPosition[name];
      view.positionActor(name,p,aim.copy(p).setZ(p.z+1),game.time,false);
    }
  }
}
function junctionView() {
  const gate=game.remote[3];
  const clock=game.training?.time??game.time;
  if (gate&&gate.until>clock) return gate.side==='west'?'junctionWest':'junctionEast';
  const threat=game.training?null:nearestThreat();
  const target=game.training?.step==='interlock'?lastPosition.freddy:threat&&lastPosition[threat.name];
  if (target&&target.z>.68&&Math.abs(target.x)>.65) return target.x<0?'junctionWest':'junctionEast';
  return 'junction';
}

function cameraView() {
  if (game.mode==='loading'||game.mode==='title') return 'title';
  if (game.mode==='won') return 'stage';
  if (game.mode==='lost') return game.endSide??'center';
  if (['drillBreach','drillRetry'].includes(game.training?.step)) return 'west';
  if (game.feed===3) return junctionView();
  if (game.feed!==null) return cameras[game.feed][0];
  return game.side??'center';
}

function frame(now) {
  const delta=Math.min((now-last)/1000,.24);
  last=now;
  if (game.mode==='playing') {
    if (game.training) rehearse(delta);
    else simulate(delta);
  }
  if (game.mode==='breach') animateBreach(delta);
  audio.score?.level(game.mode==='playing' ? (game.blackout ? .12 : .26) : 0);
  if (game.mode==='title') view.stage(now/1000);
  if (game.mode==='won') view.stage(now/1000);
  const next=cameraView();
  if (next!==renderView) {
    const panning=renderView?.startsWith('junction')&&next.startsWith('junction');
    if (game.feed!==null&&!panning) view.jump(next);
    else view.view=null;
    renderView=next;
  }
  view.moveCamera(next,delta);
  for (const side of ['west','east']) {
    const age=game.time-game.doorKick[side];
    const kick=game.doors[side]&&age>=0&&age<.4?Math.sin(age*68)*Math.exp(-9*age):0;
    view.moveDoor(side,game.doors[side],delta,kick);
  }
  const clock=game.training?.time??game.time;
  for (let index=0;index<interlocks.length;index++) {
    const gate=game.remote[index];
    view.moveInterlock(index,gate&&gate.until>clock?gate:null,delta);
  }
  view.setSignals(game,now/1000,delta,hallDefenseCue());
  if (game.mode==='playing') updateDOM();
  view.render();
  requestAnimationFrame(frame);
}

function controls() {
  dom.start.addEventListener('click',()=>{
    if (retry) { window.location.reload(); return; }
    play(game.mode==='title'&&!hasPracticed());
  });
  dom.skipGuide.addEventListener('click',()=>{
    if (game.training?.step==='drillRetry') {
      game.remote[3]=null;
      game.arrived.west=false;
      game.training.traveled=drillWalk.length-1.4;
      game.side='west'; game.feed=null;
      dom.game.classList.remove('breach');
      advanceTraining('light');
      updateDOM();
    } else if (game.training) finishTraining();
  });
  dom.west.addEventListener('click',()=>setSide(game.side==='west'?null:'west'));
  dom.east.addEventListener('click',()=>setSide(game.side==='east'?null:'east'));
  dom.openCam.addEventListener('click',()=>cameraToggle(true));
  dom.closeCam.addEventListener('click',closeCamera);
  dom.remoteGate.addEventListener('click',deployInterlock);
  dom.door.addEventListener('click',toggleDoor);
  dom.light.addEventListener('click',pulseLight);
  dom.mute.addEventListener('click',()=>{
    muted=!muted; audio.mute();
    dom.mute.setAttribute('aria-pressed',String(muted));
    dom.mute.setAttribute('aria-label',muted?'Unmute':'Mute');
    dom.mute.textContent=muted?'×':'♪';
  });
  feeds.forEach((button,i)=>button.addEventListener('click',()=>selectCamera(i)));
  dom.world.addEventListener('pointerdown',e=>{
    if (game.mode==='playing' && game.feed===null) {
      pointer={x:e.clientX,y:e.clientY,id:e.pointerId,time:performance.now()};
      dom.world.setPointerCapture(e.pointerId);
    }
  });
  dom.world.addEventListener('pointerup',e=>{
    if (!pointer||e.pointerId!==pointer.id) return;
    const dx=e.clientX-pointer.x;
    const dy=e.clientY-pointer.y;
    if (Math.abs(dx)>35 && Math.abs(dx)>1.3*Math.abs(dy)) setSide(dx>0?'west':'east');
    if (Math.abs(dx)<12 && Math.abs(dy)<12 && game.side && e.clientX>innerWidth*.30 && e.clientX<innerWidth*.70 && e.clientY<innerHeight*.54) pulseLight();
    pointer=null;
  });
  dom.world.addEventListener('pointercancel',()=>{pointer=null;});
  document.addEventListener('keydown',e=>{
    if (e.repeat||game.mode!=='playing'||e.target.tagName==='BUTTON'&&e.code==='Space') return;
    if (e.code==='KeyC'&&game.feed===null) cameraToggle(true);
    else if (e.code==='KeyC'||e.code==='Escape') closeCamera();
    if (e.code==='ArrowLeft'||e.code==='KeyA') setSide('west');
    if (e.code==='ArrowRight'||e.code==='KeyD') setSide('east');
    if (e.code==='Space') { e.preventDefault(); toggleDoor(); }
    if (e.code==='KeyF') pulseLight();
    if (e.code==='KeyB'&&game.feed!==null) deployInterlock();
    if (game.feed!==null&&/^Digit[1-4]$/.test(e.code)) selectCamera(Number(e.code.at(-1))-1);
  });
}

async function boot() {
  game=initState();
  controls();
  try {
    view=new GameScene(dom.world);
    requestAnimationFrame(frame);
    await view.load();
    game.mode='title';
    dom.start.disabled=false;
    dom.start.textContent=hasPracticed()?'Start Shift':'Practice';
    updateDOM();
  } catch (error) {
    console.error(error);
    game.mode='error';
    dom.title.textContent='Camera Connection Failed';
    dom.subtitle.textContent='Check WebGL support and the local HTTP server.';
    dom.quickGoal.hidden=true;
    dom.start.textContent='Reload';
    dom.start.disabled=false;
    retry=true;
  }
}
boot();
