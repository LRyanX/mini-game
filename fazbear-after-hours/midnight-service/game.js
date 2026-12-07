import {Vector3} from './vendor/three.module.js';
import {Score} from './score.js';
import {Venue} from './venue.js';
import {places,exits,fuses,patrols,routeBetween,canCross,rampEdges,scanner,scannerAngle,sight,unobstructedDistance,roverSpeed,dressingRun,rampWindow,relayRadius,sweptContact,beacon,shutter,plates,matchesEdge,plateAvailable} from './level.js';

const $=id=>document.getElementById(id);
const dom=Object.fromEntries(['game','world','clock','shields','haul','mute','dawnFill','waypoints','actors','ports','job','home','service','pointer','playerMark','gate','mission','missionIcon','missionStep','missionAction','windowCue','windowLabel','windowTime','windowFill','tools','noise','beacon','beaconLabel','toast','overlay','kicker','title','brief','goal','results','start','cinema','cinemaCaption'].map(id=>[id,$(id)]));
const locations=Object.fromEntries(Object.entries(places).map(([id,node])=>[id,new Vector3(...node.p)]));
const head=new Vector3(0,2.33,0);
const scannerPosition=new Vector3(...scanner.position);
const markers={};
const brains={};
const ports={};
const hpDots=Array.from(dom.shields.children);
const noiseBars=Array.from(dom.noise.children);
const masks=['Freddy','Bonnie','Chica','Foxy'];
let venue,state,noticeUntil=0,last=performance.now(),ready=false,pointer=null;

const equipmentSounds={
  tap:[['sine',290,330,.085,.11]],
  beacon:[['sine',665,515,.20,.13],['sine',888,739,.19,.09,.11]],
  beaconPulse:[['sine',780,626,.16,.062],['sine',654,524,.16,.035,.10]],
  plate:[['noise',680,240,.20,.17],['triangle',118,65,.21,.20]],
  take:[['sine',390,670,.24,.20]],insert:[['sine',258,628,.43,.25]],
  alert:[['triangle',195,78,.34,.25],['noise',850,390,.22,.11]],
  foot:[['noise',460,190,.16,.13],['triangle',102,49,.18,.15]],
  rail:[['noise',1850,610,.14,.12],['triangle',610,435,.26,.10,.025],['triangle',245,105,.22,.13]],
  listen:[['noise',700,370,.14,.17],['triangle',196,135,.21,.15],['noise',580,355,.12,.13,.23],['triangle',171,105,.19,.13,.25]],
  fixate:[['triangle',495,847,.17,.20],['noise',1580,870,.22,.13,.15],['triangle',660,437,.18,.19,.23]],
  searchMove:[['noise',550,220,.23,.13],['sine',158,111,.24,.13]],
  chaseMove:[['triangle',292,130,.27,.19],['noise',1350,460,.19,.16,.12]],
  close:[['noise',835,380,.17,.12],['triangle',144,81,.18,.12]],
  hit:[['noise',1670,300,.43,.23],['triangle',93,40,.46,.27]],
  win:[['sine',390,780,.72,.28]],fail:[['sine',135,32,.76,.27]],
  power:[['sine',124,330,.48,.19]],studio:[['sine',523,783,.48,.18]],
};

class Sound {
  constructor(){this.muted=false;}
  open() {
    if(!this.ctx){
      const Context=window.AudioContext??window.webkitAudioContext;
      if(!Context)return;
      this.ctx=new Context();
      const ctx=this.ctx,master=ctx.createGain();
      master.gain.value=.31;master.connect(ctx.destination);this.master=master;
      this.score=new Score(ctx,master);
      this.patrolGain=ctx.createGain();
      this.patrolGain.connect(master);
      const bass=ctx.createOscillator(),low=ctx.createGain();
      bass.frequency.value=36.7;bass.type='sine';low.gain.value=.045;
      bass.connect(low).connect(master);bass.start();
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    this.ctx.resume().catch(()=>{});
  }
  toggle(){
    this.muted=!this.muted;
    if(this.master)this.master.gain.value=this.muted?0:.31;
    dom.mute.setAttribute('aria-pressed',String(this.muted));
  }
  play(kind,pan=0,strength=1) {
    if(this.ctx?.state!=='running'||this.muted)return;
    const ctx=this.ctx,now=ctx.currentTime,stereo=ctx.createStereoPanner();
    stereo.pan.value=Math.max(-.85,Math.min(.85,pan));
    stereo.connect(['foot','rail','close','beaconPulse'].includes(kind)?this.patrolGain:this.master);
    if(['listen','fixate','hit','alert'].includes(kind)){
      const gain=this.patrolGain.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(.38,now,.025);
      gain.setTargetAtTime(1,now+.66,.22);
      this.score.duck(.72);
    }
    let life=0;
    for(const [type,from,to,duration,volume,delay=0] of equipmentSounds[kind]){
      const t=now+delay,gain=ctx.createGain();
      gain.gain.setValueAtTime(.001,t);
      gain.gain.linearRampToValueAtTime(volume*strength,t+.016);
      gain.gain.exponentialRampToValueAtTime(.001,t+duration);
      let source;
      if(type==='noise'){
        source=ctx.createBufferSource();
        source.buffer=this.noise;
        const filter=ctx.createBiquadFilter();
        filter.type='bandpass';
        filter.frequency.setValueAtTime(from,t);
        filter.frequency.exponentialRampToValueAtTime(to,t+duration);
        source.connect(filter).connect(gain);
      }else{
        source=ctx.createOscillator();
        source.type=type;
        source.frequency.setValueAtTime(from,t);
        source.frequency.exponentialRampToValueAtTime(to,t+duration);
        source.connect(gain);
      }
      gain.connect(stereo);source.start(t);source.stop(t+duration+.025);
      life=Math.max(life,delay+duration);
    }
    setTimeout(()=>stereo.disconnect(),(life+.1)*1000);
  }
}
const sound=new Sound();

function sourcePan(point){
  const player=state.player.position,angle=venue.swivel;
  return ((point.x-player.x)*Math.cos(angle)-(point.z-player.z)*Math.sin(angle))/4.7;
}

function unit(at) {
  return {at,next:null,queue:[],position:locations[at].clone(),angle:Math.PI,moving:false};
}
const newBeacon=()=>({at:null,until:0,ready:0});
function init() {
  return {
    mode:'title',time:0,integrity:3,restored:0,carrying:false,calibrated:false,shot:null,relayBlocked:false,relayUntil:0,
    scanStart:0,scanExposure:0,extract:0,scanUntil:0,scanReset:0,
    rampEntry:null,closedRamp:null,rampUntil:0,rampReset:0,rampCleared:false,
    lure:newBeacon(),chooseBeacon:false,plateUntil:{},shutterWait:false,shutterStart:0,
    hits:0,distance:0,encounters:0,
    player:unit('booth'),enemies:patrols.map((role,index)=>({
      ...role,...unit(role.route[0]),angle:index%2===0?.14:-.30,index,atIndex:0,state:'patrol',linger:1.05+index*.37,
      awareness:0,contact:0,expires:0,goal:null,nextDecision:0,nextFootfall:0,warning:null,
    })),
  };
}
const activeFuse=()=>fuses[state.restored];
const needsCalibration=()=>state.carrying&&!!activeFuse()?.calibration&&!state.calibrated;
const hasRamp=()=>!!activeFuse()?.ramp;
const rampDuration=()=>activeFuse()?.ramp??rampWindow;
const relayDuration=()=>activeFuse()?.alarm??3.18;
const onCentralDeck=at=>at==='gantry'||at==='gantryPocket';
function tell(text,kind='note',duration=2.2){
  dom.toast.textContent=text;dom.toast.dataset.kind=kind;dom.toast.hidden=false;
  noticeUntil=state.time+duration;
}
function play() {
  sound.open();
  state=init();state.mode='playing';
  dom.overlay.hidden=true;dom.tools.hidden=false;delete dom.overlay.dataset.result;
  dom.start.disabled=false;
  renderUI();
}
function setPath(entity,goal) {
  if(entity.next&&goal===entity.at) {
    [entity.at,entity.next]=[entity.next,entity.at];
    entity.queue=[];
    return;
  }
  const from=entity.next??entity.at;
  entity.queue=planRoute(from,goal,entity);
  if(!entity.next)entity.next=entity.queue.shift()??null;
}
function planRoute(from,to,entity){
  return routeBetween(from,to,state.closedRamp,scanActive(),entity?.name?'booth':null);
}
function canTravel(from,to){
  return canCross(from,to,state.closedRamp,scanActive());
}
function recheckPatrolRoutes(){
  for(const enemy of state.enemies){
    const end=enemy.queue.at(-1)??enemy.next;
    if(!end)continue;
    if(!canTravel(enemy.at,enemy.next)){
      const origin=enemy.at;
      setPath(enemy,origin);
      enemy.queue=planRoute(origin,end,enemy);
    }else setPath(enemy,end);
  }
}
function moveTo(goal) {
  if(state.mode!=='playing'||!locations[goal])return;
  state.chooseBeacon=false;
  const p=state.player;
  if(goal==='booth'&&needsCalibration())goal=activeFuse().calibration;
  if(state.carrying&&p.at==='roofTerminal')goal='gantryPocket';
  if(scanActive()&&!state.scanUntil&&[dressingRun.threshold,dressingRun.fuse].includes(goal)){
    if(p.at!==dressingRun.entry||p.next){
      goal=dressingRun.entry;
    }else{
      if(!scanReady()){
        tell('Wait for green','note',1.4);
        return;
      }
      state.scanUntil=state.time+dressingRun.window;
      state.scanExposure=0;
      dom.toast.hidden=true;
      goal=dressingRun.fuse;
    }
  }
  if(p.next===null&&p.at===goal)return;
  if(exits[p.at].includes(goal)&&!canTravel(p.at,goal))return;
  if(goal==='booth'&&state.carrying&&hasRamp()&&p.position.y>.62)return;
  if(rampStaged()&&!state.rampUntil&&p.next&&onCentralDeck(p.next)&&!onCentralDeck(goal))return;
  const startsRamp=rampStaged()&&onCentralDeck(p.at)&&!onCentralDeck(goal)&&!p.next;
  if(startsRamp){
    if(state.time<state.rampReset)return;
    state.rampUntil=state.time+rampDuration();
    dom.toast.hidden=true;
  }
  if(startsRamp&&p.at==='gantryPocket'&&goal===rampEdges[escapeSide()][0]){
    p.next=escapeSide()==='west'?'westService':'eastService';
    p.queue=planRoute(p.next,goal);
  }else setPath(p,goal);
  sound.play('tap');
}
function chooseBeacon(){
  if(state.mode!=='playing'||state.time<state.lure.ready)return;
  state.chooseBeacon=!state.chooseBeacon;
  sound.play('tap');
}
function placeBeacon(at){
  if(state.mode!=='playing'||!state.chooseBeacon||state.time<state.lure.ready)return;
  if(!beacon.points.includes(at)||(state.restored<3&&locations[at].y>1.5))return;
  state.lure={at,until:state.time+beacon.duration,ready:state.time+beacon.duration+beacon.recovery,nextSound:state.time+1.12};
  state.chooseBeacon=false;
  sound.play('beacon',sourcePan(locations[at]));
}
function walking(entity,dt,speed,arrived) {
  if(!entity.next||speed<=0){entity.moving=false;return;}
  const destination=locations[entity.next];
  const dx=destination.x-entity.position.x,dz=destination.z-entity.position.z;
  if(Math.abs(dx)+Math.abs(dz)>.01){
    const nextAngle=Math.atan2(dx,dz);
    const turn=Math.atan2(Math.sin(nextAngle-entity.angle),Math.cos(nextAngle-entity.angle));
    entity.angle+=turn*Math.min(1,dt*10.5);
  }
  const remaining=entity.position.distanceTo(destination);
  const stride=speed*dt;
  entity.moving=true;
  if(stride<remaining){
    entity.position.lerp(destination,stride/remaining);
    return;
  }
  const from=entity.at;
  entity.position.copy(destination);
  entity.at=entity.next;
  entity.next=entity.queue.shift()??null;
  arrived?.(entity.at,from);
}
function takeFuse() {
  state.carrying=true;
  state.calibrated=false;
  state.player.queue=[];state.player.next=null;
  state.extract=0;
  state.scanUntil=0;
  state.shutterStart=state.time;
  if(hasRamp()&&state.rampEntry){
    state.closedRamp=state.rampEntry;
    state.rampCleared=false;
    state.rampUntil=0;
    recheckPatrolRoutes();
    tell(state.player.at==='roofTerminal'?'Return to the catwalk center':'Take the other ramp');
  }else{
    if(activeFuse()?.inspection)recheckPatrolRoutes();
    tell(needsCalibration()?'Fuse collected · Calibrate in the center aisle':'Fuse collected · Return to the panel');
  }
  sound.play('take');
}
function arrival(at,from) {
  if(from==='westRamp'&&at==='westDeck')state.rampEntry='west';
  if(from==='eastRamp'&&at==='eastDeck')state.rampEntry='east';
  if(state.rampUntil&&at===rampEdges[escapeSide()][0]){
    state.rampUntil=0;state.rampCleared=true;
    tell('Gate cleared · Return to the panel','note',1.8);
  }
  const objective=activeFuse();
  if(!state.carrying&&objective?.place===at){
    state.player.queue=[];state.player.next=null;
    if(!objective.inspection)takeFuse();
    return;
  }
  if(needsCalibration()&&at===objective.calibration){
    state.calibrated=true;
    tell('Calibrated · Return to the panel');
    sound.play('power');
  }
  if(state.carrying&&at==='booth'){
    if(needsCalibration()){
      tell('Calibrate in the center aisle first','danger');
      return;
    }
    state.carrying=false;
    state.restored++;
    state.closedRamp=null;
    state.lure=newBeacon();state.chooseBeacon=false;state.relayUntil=0;
    if(activeFuse()?.inspection){state.scanStart=state.time;recheckPatrolRoutes();}
    const repaired=state.integrity<3;
    if(repaired)state.integrity++;
    sound.play('insert');
    if(state.restored===fuses.length){beginShot('dawn');return;}
    const status=`Fuses recovered ${state.restored}/${fuses.length}`;
    tell(repaired?`${status} · Integrity +1`:status,'note',2.2);
  }
}
function lineClear(a,b) {
  if(a.y>1.50&&b.y>1.50)return true;
  const dx=b.x-a.x,dz=b.z-a.z,range=Math.hypot(dx,dz);
  return range<.001||unobstructedDistance(a.x,a.z,dx/range,dz/range,range)>=range-.015;
}
function inSector(origin,heading,target,{radius,halfAngle}) {
  if(Math.abs(origin.y-target.y)>=.78)return false;
  const dx=target.x-origin.x,dz=target.z-origin.z;
  const length=Math.hypot(dx,dz);
  return length>0&&length<radius&&(dx*Math.sin(heading)+dz*Math.cos(heading))/length>Math.cos(halfAngle)&&lineClear(origin,target);
}
const scanActive=()=>!!activeFuse()?.inspection&&!state.carrying;
const scanHeading=()=>state.scanUntil?-.45:scannerAngle(state.time-state.scanStart);
const scanOnFuse=()=>scanActive()&&!state.scanUntil&&inSector(scannerPosition,scanHeading(),locations.costume,scanner);
const scanReady=()=>scanActive()&&!state.scanUntil&&state.time>=state.scanReset&&!scanOnFuse();
const rampStaged=()=>hasRamp()&&state.carrying&&!state.rampCleared&&!!state.closedRamp;
const escapeSide=()=>state.closedRamp==='west'?'east':'west';
function rampLandingBlocked(){
  const landing=rampEdges[escapeSide()][0],spot=locations[landing];
  return state.enemies.some(enemy=>enemy.phase<=state.restored&&(
    Math.abs(enemy.position.y-spot.y)<.7&&enemy.position.distanceTo(spot)<1.5||
    enemy.next===landing&&enemy.position.distanceTo(spot)<3.5
  ));
}
function resetTo(at){
  state.player=unit(at);
}
function checkTravelWindows(){
  if(state.scanUntil&&state.time>=state.scanUntil){
    state.scanUntil=0;state.extract=0;state.scanExposure=0;state.scanReset=state.time+1.25;
    resetTo(dressingRun.entry);
    tell('Spotlight returned · Move sooner', 'danger',2.4);
    sound.play('alert');
  }
  if(state.rampUntil&&state.time>=state.rampUntil){
    state.rampUntil=0;state.rampReset=state.time+1.1;
    resetTo('gantry');
    tell('Gate closed · Move sooner', 'danger',2.4);
    sound.play('alert');
  }
}
function noiseRange(enemy) {
  const range=enemy.senses==='hearing'?3.40:1.72;
  return range+(state.restored===fuses.length-1&&state.carrying?1.10:0);
}
function canHear(enemy,target) {
  return Math.abs(target.y-enemy.position.y)<.78&&enemy.position.distanceTo(target)<noiseRange(enemy)&&lineClear(enemy.position,target);
}
function updateScanner(dt) {
  if(!scanActive())return;
  const player=state.player;
  const lit=inSector(scannerPosition,scanHeading(),player.position,scanner);
  const before=state.scanExposure;
  state.scanExposure=lit?Math.min(.55,before+dt):Math.max(0,before-dt*1.8);
  if(state.scanExposure>=.42&&before<.42){
    const chica=state.enemies.find(enemy=>enemy.name==='chica');
    chica.heardAt=pursuitNode(player);
    alarm(chica,'search');
  }
  if(!state.scanUntil||player.at!==dressingRun.fuse||player.next){
    state.extract=0;
  }else{
    state.extract+=dt;
    if(state.extract>=dressingRun.pickup)takeFuse();
  }
}
function nearestVertex(unit) {
  if(!unit.next)return unit.at;
  const close=unit.position.distanceToSquared(locations[unit.at]);
  const far=unit.position.distanceToSquared(locations[unit.next]);
  return close<far?unit.at:unit.next;
}
function pursuitNode(player) {
  const at=nearestVertex(player);
  return at==='booth'?(player.at==='booth'?player.next:player.at):at;
}
const shutterClosedTime=()=>activeFuse()?.shutter??0;
const relayActive=()=>shutterClosedTime()>0&&state.carrying;
const beaconLive=()=>state.lure.at&&state.time<state.lure.until;
function shutterLeft(){
  if(!relayActive()||(hasRamp()&&!state.rampCleared))return 0;
  const cycle=(state.time-state.shutterStart)%shutter.period;
  return Math.max(0,shutterClosedTime()-cycle);
}
function shutterLimit(entity,speed,dt){
  if(!shutterLeft()||!matchesEdge(shutter.edge,entity.at,entity.next))return speed;
  const half=locations[entity.at].distanceTo(locations[entity.next])/2;
  const distance=entity.position.distanceTo(locations[entity.next]);
  return distance<half?speed:Math.min(speed,Math.max(0,distance-half-.49)/dt);
}
function relayLocked(){
  if(!relayActive())return false;
  if(state.time<state.relayUntil)return true;
  return state.enemies.some(enemy=>{
    return ['hunt','search'].includes(enemy.state)&&enemy.position.distanceTo(locations.booth)<3.65;
  });
}
function availableSpeed(dt){
  const player=state.player;
  const speed=shutterLimit(player,roverSpeed,dt);
  state.shutterWait=!!player.next&&speed<.06;
  state.relayBlocked=false;
  if(player.next!=='booth'||!relayLocked())return speed;
  const clearance=player.position.distanceTo(locations.booth)-relayRadius;
  if(clearance>speed*dt)return speed;
  state.relayBlocked=true;
  return Math.max(0,clearance-.012)/dt;
}
function detectPlates(from,to,before,after){
  if(!to||before.distanceToSquared(after)<.000001)return;
  for(const plate of plates){
    if(!matchesEdge(plate.edge,from,to)||!plateAvailable(plate,state.restored,state.carrying))continue;
    const [start,end]=plate.edge.map(id=>locations[id]);
    const vector=end.clone().sub(start);
    const center=start.clone().lerp(end,plate.part);
    const a=before.clone().sub(center).dot(vector),b=after.clone().sub(center).dot(vector);
    if((a<0&&b<0)||(a>0&&b>0)||(state.plateUntil[plate.id]??0)>state.time)continue;
    const hold=plate.relay?relayDuration():3.18;
    state.plateUntil[plate.id]=state.time+hold;
    if(plate.relay)state.relayUntil=state.time+hold;
    for(const enemy of state.enemies){
      if(enemy.phase>state.restored||enemy.state==='lured'||enemy.senses!=='hearing'||Math.abs(enemy.position.y-center.y)>.84||enemy.position.distanceTo(center)>8.6)continue;
      enemy.heardAt=plate.relay?from:pursuitNode(state.player);
      alarm(enemy,'search');
    }
    tell(plate.relay?'Plate triggered · Return slot locked':'Plate triggered · Patrol approaching','danger',2.1);
    sound.play('plate',sourcePan(center));
  }
}
function checkBeacon(enemy){
  if(!beaconLive()||enemy.state==='hunt'){
    if(enemy.state==='lured'){enemy.state='patrol';enemy.goal=null;enemy.queue=[];enemy.linger=.22;}
    return;
  }
  const target=locations[state.lure.at];
  const radius=enemy.senses==='hearing'?beacon.range:beacon.range*.84;
  if(enemy.state!=='lured'&&(Math.abs(target.y-enemy.position.y)>1.1||enemy.position.distanceTo(target)>radius))return;
  if(enemy.goal===state.lure.at&&enemy.state==='lured')return;
  enemy.state='lured';enemy.goal=state.lure.at;enemy.awareness=0;
  enemy.warning=null;
  setPath(enemy,state.lure.at);
}
function alarm(enemy,kind){
  if(enemy.warning||!enemy.heardAt||enemy.state==='hunt')return;
  if(enemy.state===kind){
    enemy.expires=state.time+3.30;
    enemy.goal=null;
    return;
  }
  state.encounters++;
  const duration=kind==='hunt'?.98:1.20;
  enemy.warning={kind,target:enemy.heardAt,until:state.time+duration,duration};
  enemy.state='alerting';enemy.moving=false;
  sound.play(kind==='hunt'?'fixate':'listen',sourcePan(enemy.position));
}
function perceive(enemy,dt){
  const player=state.player;
  const same=Math.abs(player.position.y-enemy.position.y)<.78;
  if(!same||player.at==='booth'&&!player.next){
    enemy.awareness=Math.max(0,enemy.awareness-dt*2.25);
    return;
  }
  const cover=places[player.at].cover&&!player.next;
  const seen=enemy.senses==='sight'&&!cover&&inSector(enemy.position,enemy.angle,player.position,sight);
  const heard=enemy.state!=='lured'&&player.moving&&canHear(enemy,player.position);
  if(seen||heard){
    enemy.awareness+=dt*(seen?2.7:enemy.senses==='hearing'?(state.carrying?4.0:3.2):1.75);
    if(enemy.awareness>=.85){
      enemy.heardAt=pursuitNode(player);
      if(enemy.state==='patrol'||(enemy.state==='search'||enemy.state==='lured')&&seen)alarm(enemy,seen?'hunt':'search');
      enemy.expires=state.time+(enemy.state==='hunt'?3.85:3.30);
    }
  }else{
    enemy.awareness=Math.max(0,enemy.awareness-dt*2.3);
  }
}
function nextPatrol(enemy) {
  if(enemy.linger>0||enemy.next)return;
  let route=enemy.route;
  if(scanActive()&&enemy.inspectionRoute)route=enemy.inspectionRoute;
  if(activeFuse()?.place==='roofTerminal'&&enemy.terminalRoute)route=enemy.terminalRoute;
  enemy.atIndex%=route.length;
  const target=route[enemy.atIndex];
  if(enemy.at!==target){
    setPath(enemy,target);
    return;
  }
  enemy.atIndex=(enemy.atIndex+1)%route.length;
  setPath(enemy,route[enemy.atIndex]);
}
function updateEnemy(enemy,dt,playerBefore) {
  const player=state.player;
  const before=enemy.position.clone();
  const distance=enemy.position.distanceTo(player.position);
  checkBeacon(enemy);
  if(enemy.warning&&state.time>=enemy.warning.until){
    const {kind,target}=enemy.warning;
    enemy.warning=null;
    enemy.state=kind;enemy.heardAt=target;
    enemy.goal=null;enemy.nextDecision=0;
    enemy.expires=state.time+(kind==='hunt'?3.85:3.30);
    sound.play(kind==='hunt'?'chaseMove':'searchMove',sourcePan(enemy.position),.78);
  }
  if(!enemy.warning)perceive(enemy,dt);
  if(enemy.warning){
    const target=locations[enemy.warning.target];
    const dx=target.x-before.x,dz=target.z-before.z;
    if(Math.hypot(dx,dz)>.04){
      const steer=Math.atan2(dx,dz)-enemy.angle;
      enemy.angle+=Math.atan2(Math.sin(steer),Math.cos(steer))*Math.min(1,dt*8);
    }
    if(sweptContact(playerBefore,player.position,before,before))loseHit(enemy);
    return;
  }
  if(['hunt','search'].includes(enemy.state)&&state.time>=enemy.expires){
    enemy.state='patrol';
    enemy.linger=.5;
    enemy.queue=[];
  }
  if(enemy.state==='patrol'){
    enemy.linger=Math.max(0,enemy.linger-dt);
    nextPatrol(enemy);
  }else if(enemy.state!=='lured'&&state.time>=enemy.nextDecision){
    const destination=enemy.heardAt??pursuitNode(player);
    if(destination!==enemy.goal){
      enemy.goal=destination;
      setPath(enemy,destination);
    }
    enemy.nextDecision=state.time+.18;
  }
  const speedFactor=enemy.state==='hunt'?1.46:enemy.state==='patrol'?1:1.18;
  const patrolPressure=1+Math.max(0,state.restored-2)*.027;
  walking(enemy,dt,shutterLimit(enemy,enemy.speed*speedFactor*patrolPressure,dt),()=>{
    if(enemy.state==='patrol'&&!enemy.next)enemy.linger=.48+(enemy.index%3)*.19;
  });
  if(enemy.moving&&state.time>=enemy.nextFootfall&&distance<7.0){
    enemy.nextFootfall=state.time+(.70+enemy.index*.055)/speedFactor;
    const near=Math.max(0,1-distance/7);
    const strength=(.35+near*.65)*(lineClear(enemy.position,player.position)?1:.64);
    sound.play(enemy.position.y>1.2?'rail':'foot',sourcePan(enemy.position),strength);
  }
  const near=enemy.position.distanceTo(player.position)<1.18&&Math.abs(enemy.position.y-player.position.y)<.62;
  if(near&&!enemy.contact&&enemy.state==='patrol')sound.play('close',sourcePan(enemy.position),.63);
  enemy.contact=near?1:0;
  if(sweptContact(playerBefore,player.position,before,enemy.position))loseHit(enemy);
}
function loseHit(enemy) {
  state.integrity--;state.hits++;
  sound.play('hit',sourcePan(enemy.position));
  beginShot('catch',enemy);
}
function recover(enemy) {
  state.mode='playing';state.carrying=false;state.relayBlocked=false;state.relayUntil=0;
  state.calibrated=false;
  state.chooseBeacon=false;
  state.closedRamp=null;state.rampEntry=null;state.extract=0;state.scanExposure=0;
  state.scanUntil=0;state.rampUntil=0;state.rampReset=0;state.rampCleared=false;
  resetTo('booth');
  for(const threat of state.enemies){
    threat.state='patrol';threat.goal=null;threat.queue=[];threat.awareness=0;threat.contact=0;threat.warning=null;
  }
  dom.tools.hidden=false;
  tell(`${masks[enemy.index]} hit the cart · Returned to the panel`,'danger',3.3);
}
function beginShot(kind,enemy=null){
  state.mode='cinema';
  state.player.next=null;state.player.moving=false;
  state.shot={kind,enemy,elapsed:0,step:0,duration:kind==='dawn'?3.18:state.integrity>0?1.62:2.03,impact:state.player.position.clone()};
  dom.tools.hidden=true;dom.toast.hidden=true;
  dom.cinema.hidden=false;dom.cinema.dataset.kind=kind;
  dom.game.dataset.shot=kind;
  dom.cinemaCaption.textContent=kind==='dawn'?'Panel Online':'Signal Lost';
}
function advanceShot(dt){
  const shot=state.shot;
  if(!shot)return;
  shot.elapsed+=dt;
  if(shot.kind==='dawn'&&shot.step===0&&shot.elapsed>=1.16){
    sound.play('power');shot.step=1;
    dom.cinemaCaption.textContent='Power Restored';
  }
  if(shot.kind==='dawn'&&shot.step===1&&shot.elapsed>=2.17){sound.play('studio');shot.step=2;}
  if(shot.elapsed<shot.duration)return;
  state.shot=null;dom.cinema.hidden=true;delete dom.game.dataset.shot;
  if(shot.kind==='catch'&&state.integrity>0)recover(shot.enemy);
  else end(shot.kind==='dawn',shot.enemy);
}
function end(won,enemy=null) {
  state.mode=won?'won':'lost';
  state.player.next=null;state.player.moving=false;
  dom.tools.hidden=true;dom.toast.hidden=true;dom.overlay.hidden=false;
  dom.overlay.dataset.result=won?'win':'loss';
  dom.kicker.textContent=won?'06:00 · POWER RESTORED':'SHIFT INTERRUPTED';
  dom.title.textContent=won?'Morning Shift':'Signal Lost';
  dom.brief.hidden=true;
  dom.goal.textContent=won?'All six circuits are back online. The workshop lights are on.':`${masks[enemy.index]} disabled the cart.`;
  dom.results.textContent=won?`${fuses.length} fuses recovered · Integrity ${state.integrity}/3`:`Fuses recovered ${state.restored}/${fuses.length}`;
  dom.results.hidden=false;
  dom.start.textContent='New Shift';
  sound.play(won?'win':'fail');
}
function simulate(dt) {
  state.time+=dt;
  const p=state.player;
  const start=p.position.clone(),from=p.at,to=p.next;
  walking(p,dt,availableSpeed(dt),arrival);
  detectPlates(from,to,start,p.position);
  state.distance+=start.distanceTo(p.position);
  if(state.mode!=='playing')return;
  checkTravelWindows();
  updateScanner(dt);
  for(const enemy of state.enemies){
    if(enemy.phase<=state.restored)updateEnemy(enemy,dt,p===state.player?start:state.player.position);
    if(state.mode!=='playing')break;
  }
  if(state.time>=noticeUntil)dom.toast.hidden=true;
}
function createMarkers(){
  for(const [id,place] of Object.entries(places)){
    const node=document.createElement('button');
    node.className=place.cover?'waypoint cover':'waypoint';
    node.type='button';node.dataset.place=id;
    const pin=document.createElement('i');node.append(pin);
    node.setAttribute('aria-label',place.cover?'Move to cover':'Move to floor marker');
    node.addEventListener('click',()=>moveTo(id));
    markers[id]=node;dom.waypoints.append(node);
  }
  for(const role of patrols){
    const mark=document.createElement('span');
    mark.className='actorMark';mark.textContent='!';
    brains[role.name]=mark;dom.actors.append(mark);
  }
  for(const id of beacon.points){
    const mark=document.createElement('button');
    mark.type='button';mark.className='beaconPort';mark.dataset.port=id;mark.hidden=true;
    mark.textContent='◈';mark.setAttribute('aria-label','Place decoy here');
    mark.addEventListener('click',()=>placeBeacon(id));
    ports[id]=mark;dom.ports.append(mark);
  }
}
function pathWarning(p,target) {
  if(!target)return '';
  if(state.enemies.some(enemy=>enemy.warning?.target===target))return 'approach';
  if(plates.some(plate=>matchesEdge(plate.edge,p.at,target)&&plateAvailable(plate,state.restored,state.carrying)))return 'plate';
  const destination=locations[target];
  const travel=p.position.distanceTo(destination);
  const ratio=Math.min(1,3.45/Math.max(.01,travel));
  let noisy=false;
  for(const enemy of state.enemies){
    if(enemy.phase>state.restored)continue;
    for(const sample of [0,.37,.72,1]){
      const point=p.position.clone().lerp(destination,sample*ratio);
      if(enemy.senses==='sight'&&inSector(enemy.position,enemy.angle,point,sight))return 'vision';
      if(enemy.senses==='hearing'&&enemy.state!=='lured'&&canHear(enemy,point)) noisy=true;
    }
  }
  return noisy?'noise':'';
}
function currentMission() {
  if(scanActive()){
    const at=state.player.at===dressingRun.entry&&!state.player.next;
    if(state.scanUntil||at)return {target:dressingRun.fuse,action:state.scanUntil||scanReady()?'Cross the Spotlight':'Wait for green',icon:'ϟ',kind:'fetch'};
    return {target:dressingRun.entry,action:'Go to Spotlight',icon:'ϟ',kind:'fetch'};
  }
  if(!state.carrying)return {target:activeFuse()?.place,action:'Collect Fuse',icon:'ϟ',kind:'fetch'};
  if(needsCalibration())return {target:activeFuse().calibration,action:'Calibrate Fuse',icon:'◎',kind:'return'};
  if(state.player.at==='roofTerminal')return {target:'gantryPocket',action:'Return to Center',icon:'↶',kind:'return'};
  if(hasRamp()&&state.player.position.y>.62&&!state.rampCleared){
    const exit=escapeSide();
    const side=exit==='east'?'right':'left';
    return {target:rampEdges[exit][0],action:`Take the ${side} ramp`,icon:'↓',kind:'return'};
  }
  if(state.relayBlocked)return {target:'booth',action:'Wait for Return Slot',icon:'⌂',kind:'return'};
  return {target:'booth',action:'Return to Panel',icon:'⌂',kind:'return'};
}
function activeWindow() {
  if(state.chooseBeacon)return {label:'Tap a ◈ to place the decoy',phase:'beacon'};
  if(state.scanUntil)return {label:'Spotlight returning',time:state.scanUntil-state.time,length:dressingRun.window,phase:'run'};
  if(state.rampUntil)return {label:'Ramp gate closing',time:state.rampUntil-state.time,length:rampDuration(),phase:'run'};
  if(scanActive()&&state.player.at===dressingRun.entry&&!state.player.next){
    return {label:scanReady()?'Green · Cross now':'Wait for green',phase:scanReady()?'ready':'wait'};
  }
  if(rampStaged()&&onCentralDeck(state.player.at)){
    if(state.time<state.rampReset)return {label:'Gate resetting',phase:'wait'};
    return rampLandingBlocked()?{label:'Patrol below',phase:'wait'}:{label:'Ramp open · Go now',phase:'ready'};
  }
  if(state.shutterWait)return {label:'Aisle gate opening',time:shutterLeft(),length:shutterClosedTime(),phase:'run'};
  if(state.relayBlocked){
    const time=state.relayUntil-state.time;
    if(time>0)return {label:'Return slot unlocking',time,length:relayDuration(),phase:'run'};
    return {label:'Distract the patrol with a decoy',phase:'wait'};
  }
  const near=state.enemies.find(enemy=>enemy.warning&&enemy.position.distanceToSquared(state.player.position)<16);
  if(near)return {label:near.warning.kind==='hunt'?'Patrol closing in':'Patrol stopped to listen',phase:'wait'};
  return null;
}
function renderWindow(live) {
  const cue=live?activeWindow():null;
  dom.windowCue.hidden=!cue;
  if(!cue)return;
  dom.windowCue.dataset.phase=cue.phase;
  if(dom.windowLabel.textContent!==cue.label)dom.windowLabel.textContent=cue.label;
  dom.windowTime.hidden=cue.phase!=='run';
  const time=cue.phase==='run'?`${Math.max(0,cue.time).toFixed(1)}s`:'';
  if(dom.windowTime.textContent!==time)dom.windowTime.textContent=time;
  dom.windowFill.style.transform=`scaleX(${cue.phase==='run'?Math.max(0,cue.time/cue.length):1})`;
}
function renderBeacon(live,advice){
  const pending=state.chooseBeacon;
  const remaining=Math.max(0,state.lure.ready-state.time);
  const active=!!beaconLive();
  const label=pending?'Pick a Spot':active?`Active ${Math.ceil(state.lure.until-state.time)}s`:remaining?`Recharging ${Math.ceil(remaining)}s`:'Decoy';
  if(dom.beaconLabel.textContent!==label)dom.beaconLabel.textContent=label;
  dom.beacon.disabled=remaining>0;
  dom.beacon.classList.toggle('advice',!!advice&&!remaining&&!pending);
  dom.beacon.dataset.active=String(active||pending);
  dom.beacon.setAttribute('aria-pressed',String(pending));
  for(const [id,port] of Object.entries(ports)){
    port.hidden=!live||!pending||(state.restored<3&&locations[id].y>1.5);
    if(!port.hidden)venue.place(port,locations[id].clone().add(new Vector3(0,.55,0)));
  }
}
function renderMission(live) {
  dom.mission.hidden=!live;
  if(!live)return;
  const mission=currentMission();
  const stage=`Fuse ${state.restored+1}/${fuses.length}`;
  if(dom.missionStep.textContent!==stage)dom.missionStep.textContent=stage;
  if(dom.missionAction.textContent!==mission.action)dom.missionAction.textContent=mission.action;
  if(dom.missionIcon.textContent!==mission.icon)dom.missionIcon.textContent=mission.icon;
  dom.mission.dataset.kind=mission.kind;
}
function renderUI() {
  const live=state.mode==='playing';
  const inTransit=live&&state.carrying;
  const clock=`0${state.restored}:${inTransit?'30':'00'}`;if(dom.clock.textContent!==clock)dom.clock.textContent=clock;
  const stash=`${state.restored}/${fuses.length}`;if(dom.haul.textContent!==stash)dom.haul.textContent=stash;
  renderMission(live);
  renderWindow(live);
  for(const [index,dot] of hpDots.entries())dot.classList.toggle('spent',index>=state.integrity);
  dom.dawnFill.style.transform=`scaleX(${(state.restored+(inTransit?.5:0))/fuses.length})`;
  const level=state.player.moving?4:0;
  noiseBars.forEach((bar,index)=>bar.classList.toggle('on',index<level));
  const p=state.player,objective=activeFuse(),calibration=needsCalibration()?objective.calibration:null;
  const near=new Set(exits[p.at].filter(id=>canTravel(p.at,id)));
  if(p.next)for(const id of exits[p.next])if(canTravel(p.next,id))near.add(id);
  const caution=['noise','plate','approach'];
  let soundAdvice=live&&caution.includes(pathWarning(p,p.next));
  for(const [id,mark] of Object.entries(markers)){
    const focus=id===p.next;
    const gate=rampEdges[state.closedRamp];
    const closed=gate?.includes(p.at)&&gate.includes(id);
    mark.hidden=!live||state.chooseBeacon||closed||(!near.has(id)&&!focus)||id===p.at||(id===objective?.place&&!state.carrying)||(id==='booth'&&state.carrying)||id===calibration||(scanActive()&&id===dressingRun.threshold&&!state.scanUntil);
    mark.classList.toggle('active',focus);
    if(!mark.hidden){
      const warning=pathWarning(p,id);
      mark.dataset.warning=warning;
      soundAdvice||=!p.next&&caution.includes(warning);
      venue.place(mark,locations[id].clone().add(new Vector3(0,.21,0)));
    }
  }
  renderBeacon(live,state.relayBlocked||!!soundAdvice&&!state.scanUntil&&!state.rampUntil);
  dom.job.hidden=!live||state.chooseBeacon||state.carrying||!objective;
  dom.home.hidden=!live||state.chooseBeacon||!state.carrying||!!calibration||hasRamp()&&p.position.y>.62;
  dom.service.hidden=!live||state.chooseBeacon||!calibration;
  if(!dom.service.hidden)venue.place(dom.service,locations[calibration].clone().add(new Vector3(-.58,1.65,0)));
  if(!dom.job.hidden){
    const label=dom.job.querySelector('span'),symbol=dom.job.querySelector('b'),meter=dom.job.querySelector('i');
    const locked=scanOnFuse();
    const atScanner=scanActive()&&p.at===dressingRun.entry&&!p.next;
    const action=state.extract>0?'Collecting…':atScanner?(scanReady()?'Cross Now':'Wait for green'):locked?'Spotlight':'Collect Fuse';
    if(label.textContent!==action)label.textContent=action;
    dom.job.setAttribute('aria-label',`${objective.name} · ${action}`);
    const icon=locked?'⊘':'ϟ';
    if(symbol.textContent!==icon)symbol.textContent=icon;
    dom.job.dataset.status=locked?'locked':state.extract>0?'extracting':'';
    meter.hidden=state.extract===0;
    meter.style.transform=`scaleX(${state.extract/dressingRun.pickup})`;
    const anchor=objective.place==='gantry'?new Vector3(0,.86,1.55):new Vector3(0,1.29,0);
    venue.place(dom.job,locations[objective.place].clone().add(anchor),86);
  }
  dom.gate.hidden=!live||!state.closedRamp;
  if(!dom.gate.hidden)venue.place(dom.gate,locations[rampEdges[state.closedRamp][1]].clone().add(new Vector3(0,.83,.43)));
  if(!dom.home.hidden){
    dom.home.dataset.locked=String(state.relayBlocked);
    const label=dom.home.lastElementChild;
    const task=state.relayBlocked?'Return Slot Locked':'Return to Panel';
    if(label.textContent!==task)label.textContent=task;
    venue.place(dom.home,locations.booth.clone().add(new Vector3(.66,1.4,-.14)));
  }
  const firstTrip=live&&!state.chooseBeacon&&state.restored===0&&!p.next;
  const coachFetch=firstTrip&&!state.carrying&&p.at==='booth';
  const coachReturn=firstTrip&&state.carrying;
  dom.job.classList.toggle('coach',coachFetch);
  dom.home.classList.toggle('coach',coachReturn);
  dom.playerMark.hidden=!coachFetch;
  if(coachFetch)venue.place(dom.playerMark,p.position.clone().add(new Vector3(0,1.32,.06)));
  dom.pointer.hidden=!(coachFetch||coachReturn);
  dom.pointer.classList.toggle('returning',coachReturn);
  if(coachFetch)venue.place(dom.pointer,locations[objective.place].clone().add(new Vector3(0,2.65,0)));
  if(coachReturn)venue.place(dom.pointer,locations.booth.clone().add(new Vector3(.66,2.70,-.14)));
  for(const enemy of state.enemies){
    const model=venue.cast.get(enemy.name);
    const goal=brains[enemy.name];
    const active=enemy.phase<=state.restored;
    model.group.visible=active;
    goal.hidden=!active||!live||enemy.state==='patrol'&&enemy.contact===0;
    if(!goal.hidden){
      goal.classList.toggle('alert',enemy.state==='hunt');
      goal.classList.toggle('lured',enemy.state==='lured');
      goal.classList.toggle('listening',!!enemy.warning);
      const symbol=enemy.state==='lured'?'◈':enemy.warning?'◌':'!';
      if(goal.textContent!==symbol)goal.textContent=symbol;
      venue.place(goal,enemy.position.clone().add(head));
    }
    if(active)venue.placeActor(enemy,state.time,!live,noiseRange(enemy));
  }
}
function frame(now) {
  const dt=Math.min(.057,(now-last)/1000);
  last=now;
  if(state.mode==='playing'){
    simulate(dt);
    if(beaconLive()&&state.time>=state.lure.nextSound){
      state.lure.nextSound=state.time+1.12;
      sound.play('beaconPulse',sourcePan(locations[state.lure.at]),.7);
    }
  }
  else if(state.mode==='cinema')advanceShot(dt);
  sound.score?.level(state.mode==='playing' ? (state.carrying ? .32 : .26) : 0);
  venue.updateCamera(dt);
  venue.placeRover(state.player,state.time,state.carrying);
  const gateShut=state.rampReset>state.time?escapeSide():null;
  const rampExit=rampStaged()?{side:escapeSide(),blocked:rampLandingBlocked()}:null;
  venue.updateSecurity(scanActive(),scanHeading(),scanOnFuse(),state.extract/dressingRun.pickup,state.closedRamp,dt,{scanOpen:scanReady()||!!state.scanUntil,gateShut});
  venue.updateRampLanding(rampExit,state.time);
  venue.updateRelay(relayActive(),relayLocked(),state.time);
  const patrolWarning=state.mode==='playing'?state.enemies.reduce((nearest,enemy)=>{
    if(!enemy.warning)return nearest;
    const distance=enemy.position.distanceToSquared(state.player.position);
    return !nearest||distance<nearest.distance?{...enemy.warning,distance}:nearest;
  },null):null;
  venue.updatePatrolWarning(patrolWarning,state.time,dt);
  venue.updateObstacles(state.time,dt,state.restored,state.carrying,state.plateUntil,shutterLeft()>0,beaconLive()?state.lure.at:null,state.chooseBeacon);
  venue.updateCalibration(needsCalibration(),state.time);
  venue.updateProps(state.mode==='title'?now/1000:state.time,state.restored,state.carrying,state.mode==='won');
  renderUI();
  venue.animateShot(state.shot);
  venue.render();
  requestAnimationFrame(frame);
}
function bind(){
  dom.start.addEventListener('click',()=>{if(ready)play();});
  dom.mute.addEventListener('click',()=>{sound.open();sound.toggle();});
  dom.beacon.addEventListener('click',chooseBeacon);
  dom.job.addEventListener('click',()=>{if(fuses[state.restored])moveTo(fuses[state.restored].place);});
  dom.home.addEventListener('click',()=>moveTo('booth'));
  dom.service.addEventListener('click',()=>moveTo(activeFuse()?.calibration));
  dom.mission.addEventListener('click',()=>moveTo(currentMission().target));
  dom.world.addEventListener('pointerdown',event=>{
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
    dom.world.setPointerCapture(event.pointerId);
  });
  dom.world.addEventListener('pointermove',event=>{
    if(pointer?.id!==event.pointerId)return;
    venue.orbit(event.clientX-pointer.x,event.clientY-pointer.y);
    pointer.x=event.clientX;pointer.y=event.clientY;
  });
  const release=()=>{pointer=null;};
  dom.world.addEventListener('pointerup',release);
  dom.world.addEventListener('pointercancel',release);
  document.addEventListener('keydown',event=>{
    if(event.repeat)return;
    if(event.code==='KeyQ')chooseBeacon();
    if(event.code==='KeyE'&&state.mode==='playing')moveTo(currentMission().target);
  });
}
async function launch() {
  state=init();bind();createMarkers();
  try{
    venue=new Venue(dom.world);
    await venue.load();
    ready=true;dom.start.disabled=false;dom.start.textContent='Start Shift';
    last=performance.now();
    requestAnimationFrame(frame);
  }catch(error){
    console.error(error);
    dom.title.textContent='Workshop Unavailable';
    dom.goal.textContent='Open the local preview in a browser with WebGL.';
  }
}
launch();
