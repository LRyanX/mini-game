import * as T from 'three';
import {createWorld} from './scene.js';
import {soundscape} from './audio.js';
import {coastBounds,heightAt,tide,launch,pads,gates,gateAt,summit,thermals,stations,nest,birdAt,bottle,windAt,liftAt,linked,parcelLanding,crossing,clamp,smooth} from './terrain.js';

const $=id=>document.getElementById(id);
const ui={view:$('view'),pilot:$('pilot'),intro:$('intro'),toast:$('toast'),feedback:$('feedback'),trim:$('trim'),use:$('use'),
 coach:$('coach'),chart:$('chart'),ending:$('ending'),mini:$('radar'),map:$('map'),impact:$('impact-veil')};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const camera=new T.PerspectiveCamera(64,1,.12,720),look=v(),goal=v(),aim=v(),project=v();
const audio=soundscape();
const mint='#a4f4da',amber='#ffd48e',lavender='#e6cbff';
const angular=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const keys=new Set();
const input={x:0,z:0,stick:null,stickYaw:0,trim:null,look:null};
const steerDeadZone=.14;
const preferences={muted:false};
let world,renderer;
const fresh=()=>({phase:'intro',mode:'ground',p:{x:launch.x,y:launch.y+1.06,z:launch.z},vel:v(),heading:0,yaw:0,pitch:.30,bank:0,
 time:0,phaseAt:0,crashTime:0,nextLaunch:0,launchGustUntil:0,braking:false,trimLatched:false,lastSteer:-10,cameraUntil:-1,
 delivered:[false,false],mailAt:[-10,-10],windStep:0,windLinkedAt:-10,parcel:null,aim:null,lastReady:-10,interaction:null,toastUntil:0,
 lift:0,liftIndex:-1,orbit:-1,orbitDirection:1,orbitSince:-1,orbitSpent:-1,
 climbed:false,birdSeen:false,birdDone:false,birdProgress:0,bottleFound:false,won:false,marked:null,lastGate:-10,
 retries:0,returning:null,misses:0,miss:null,retryPad:-1,lastLiftAt:-10,seenSteer:false});
let flight=fresh();

function resetInput(){
 input.x=input.z=0;input.stick=input.trim=input.look=null;keys.clear();$('stick').firstElementChild.style.transform='';
}
function toast(title,detail,tint=amber,seconds=2.7){
 ui.toast.children[0].textContent=title;ui.toast.children[1].textContent=detail;
 ui.toast.style.setProperty('--accent',tint);ui.toast.hidden=false;flight.toastUntil=flight.time+seconds;
}
function nextPlace(s){
 if(s.marked?.get(s))return s.marked.get(s);
 if(s.retryPad>=0&&!s.delivered[s.retryPad])return pads[s.retryPad];
 if(linked(s)&&!s.won)return climbRoute(s)??summit;
 const p=s.p;
 const open=pads.filter((_,i)=>!s.delivered[i]);
 if(s.windStep<2)open.push(gateAt(s.windStep,s.time));
 if(open.length===0)return null;
 return open.reduce((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?a:b);
}
function climbRoute(s){
 if(!linked(s)||s.won||s.p.y>=34.15)return null;
 const p=s.p,peak=thermals[4];
 if(p.y<23.5&&Math.hypot(p.x-peak.x,p.z-peak.z)>19){
  const nearby=thermals.slice(0,4).reduce((closest,t)=>Math.hypot(p.x-t.x,p.z-t.z)<Math.hypot(p.x-closest.x,p.z-closest.z)?t:closest);
  if(Math.hypot(p.x-nearby.x,p.z-nearby.z)<25)return {...nearby,y:heightAt(nearby.x,nearby.z)+7};
 }
 return {...peak,y:heightAt(peak.x,peak.z)+12};
}
function learnLift(s){
 if(s.climbed||s.mode!=='air'||s.lift>1.35)return null;
 const {p}=s;
 const current=thermals.slice(0,4).reduce((best,w)=>Math.hypot(w.x-p.x,w.z-p.z)<Math.hypot(best.x-p.x,best.z-p.z)?w:best);
 if(Math.hypot(current.x-p.x,current.z-p.z)>31)return null;
 return {...current,y:heightAt(current.x,current.z)+Math.min(12.2,current.cap-heightAt(current.x,current.z))};
}
function launchFrom(p,target=null){
 const s=flight,relaunch=Boolean(s.returning);
 s.p={x:p.x,y:heightAt(p.x,p.z)+4.1,z:p.z};s.mode='air';
 s.orbit=s.orbitSince=s.orbitSpent=-1;
 if(target)s.heading=s.yaw=Math.atan2(target.x-p.x,p.z-target.z);
 s.vel.set(Math.sin(s.heading)*6,relaunch?2.35:.42,-Math.cos(s.heading)*6);
 s.launchGustUntil=relaunch?s.time+1.9:0;
 s.cameraUntil=-1;s.braking=s.trimLatched=false;s.returning=null;s.nextLaunch=s.time+.45;
 audio.cue('wind');
}
function start(){
 audio.start();resetInput();flight=fresh();flight.phase='play';
 ui.intro.hidden=ui.ending.hidden=true;ui.pilot.hidden=false;ui.toast.hidden=true;
 launchFrom(launch,{x:-13,z:15});
 const s=flight,p=s.p,sx=Math.sin(s.heading),sz=Math.cos(s.heading);
 camera.position.set(p.x-sx*12.6,p.y+4.85,p.z+sz*12.6);look.set(p.x+sx*6.6,p.y-.52,p.z-sz*6.6);
 toast('邮件已装好','跟着风带飞向果园或测风台',amber,2.65);
}
function checkpoint(s){
 const count=linked(s)?stations.length:stations.length-1;
 let best=launch,score=Infinity;
 for(const point of stations.slice(0,count)){
  const dist=Math.hypot(point.x-s.p.x,point.z-s.p.z);
  if(dist<score){score=dist;best=point;}
 }
 return best;
}
function crash(s,reason){
 s.mode='crash';s.crashTime=0;s.retries++;s.aim=null;s.interaction=null;s.braking=s.trimLatched=false;
 s.lift=0;s.liftIndex=-1;s.orbit=-1;
 s.returning=checkpoint(s);
 s.phaseAt=s.time;resetInput();audio.cue('crash');world.pop(s.p,s.time);
 toast(reason,'邮路记录保留 · 回到附近起飞点','#ffc696',2.4);
}
function nearestPad(s){
 let index=-1,dist=25.5;
 pads.forEach((p,i)=>{
  if(s.delivered[i])return;
  const d=Math.hypot(s.p.x-p.x,s.p.z-p.z);
  if(d<dist){index=i;dist=d;}
 });
 return index;
}
function updateAim(s,w){
 const wasReady=s.aim?.landing.index>=0;
 s.aim=null;
 const pad=nearestPad(s);
 if(s.parcel||s.mode!=='air'||pad<0)return;
 const p=s.p,alt=p.y-Math.max(tide,heightAt(p.x,p.z));
 if(alt<1.4||alt>20)return;
 const leaving=pads.some((site,i)=>s.time-s.mailAt[i]<2.8&&Math.hypot(site.x-p.x,site.z-p.z)<9.5);
 if(leaving)return;
 const parcel={x:p.x,y:p.y-.17,z:p.z,vx:s.vel.x*.61+w.x*.58,vz:s.vel.z*.61+w.z*.58};
 const landing=parcelLanding(parcel);
 if(landing.index>=0&&s.delivered[landing.index])landing.index=-1;
 s.aim={...parcel,landing,pad};
 if(landing.index>=0&&!wasReady&&s.time-s.lastReady>.50){
  s.lastReady=s.time;audio.cue('ready');
 }
}
function updateParcel(s){
 if(!s.parcel)return;
 const q=s.parcel;
 if(s.time-q.start<q.landing.time)return;
 s.parcel=null;const i=q.landing.index;
 if(i>=0){
  s.delivered[i]=true;s.mailAt[i]=s.time;s.retryPad=-1;s.miss=null;
  world.pop(q.landing,s.time);audio.cue('success');
  toast(s.delivered.every(Boolean)?'两封信都到了':pads[i].name+'收到邮件',s.delivered.every(Boolean)?'驿站的沿路灯笼亮了':'邮旗升起 · 另一座邮筒还在等信',amber);
  if(linked(s))openSummit();
 }else{
  s.misses++;s.miss={p:q.landing,time:s.time};s.retryPad=s.delivered[q.pad]?-1:q.pad;audio.cue('miss');
  toast('邮件落到圈外','沿 ↶ 绕回邮筒，落点圈变绿再投','#ffc497',2.2);
 }
}
function openSummit(){
 audio.cue('success');toast('山脊风道打开了','借金色上升气流飞入灯塔信标',amber,3.4);
}
function updateRings(s,before){
 if(s.windStep<gates.length){
  const point=gateAt(s.windStep,s.time);
  const dist=crossing(before,s.p,point);
  if(dist!==null&&dist<point.r-.23){
   s.windStep++;s.lastGate=s.time;
   world.pop(point,s.time);audio.cue('wind');
   if(s.windStep===2){
    s.windLinkedAt=s.time;
    toast('测风台重新迎风','青色风旗转起来了',mint);
    if(linked(s))openSummit();
   }else toast('通过下风环','接着追上会摆动的上风环',mint,2.35);
  }else if(dist!==null&&dist<point.r+3.4&&s.time-s.lastGate>1.9){
   const high=s.p.y-point.y>point.r*.60,low=point.y-s.p.y>point.r*.60;
   s.lastGate=s.time;audio.cue('miss');
   toast(high?'从风环上方掠过':low?'从风环下方掠过':'擦过风环',
    high?'飞出风带，滑低一点再进环':low?'借上升气流爬高再进环':'跟着摆动的环心转向',mint,2.05);
  }
 }
 if(!linked(s)||s.won)return;
 const p=s.p,signalDistance=Math.hypot(p.x-summit.x,(p.y-summit.y)/summit.heightScale,(p.z-summit.z)*.72);
 if(signalDistance<summit.r-.12){
  s.won=true;s.phase='ending';s.phaseAt=s.time;resetInput();world.pop(summit,s.time);audio.cue('ending');
  toast('灯塔重新发信号','群岛的邮路连起来了',amber,3);
 }else if(signalDistance<summit.r+3.2&&s.time-s.lastGate>2.5){
  const height=p.y-summit.y;
  s.lastGate=s.time;
  toast(height>2?'飞到了信标上方':height<-2?'还没到信标的高度':'偏离了信标中心',
   height>2?'绕出金色风带，滑低一点':height<-2?'回到金色风道再爬高':'转向发光的环心',amber,2.2);
 }
}
function updateBird(s,dt){
 if(s.birdDone)return;
 const q=birdAt(s.time),p=s.p,dist=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);
 if(!s.birdSeen&&dist<15){s.birdSeen=true;toast('一只海鸥在绕圈','贴近它飞一段，带它回巢',lavender,2.3);}
 const following=s.birdSeen&&dist<6.5&&s.mode==='air';
 s.birdProgress=clamp(s.birdProgress+dt*(following?.254:-.088),0,1);
 if(s.birdProgress===1){
  s.birdDone=true;world.pop(q,s.time);audio.cue('success');
  toast('海鸥带着伙伴回到了海岬','海岸上空多了一队新的领航员',lavender,3.2);
 }
}
function solidAt(x,y,z){
 return world.collision.some(body=>y-.48<body.y+body.height&&y+.8>body.y&&Math.hypot(x-body.x,z-body.z)<body.r+.54);
}
function safeHeading(here,target){
 const wanted=Math.atan2(target.x-here.x,here.z-target.z);
 for(const shift of [0,-.31,.31,-.67,.67,-1.16,1.16,-1.79,1.79,Math.PI]){
  const heading=wanted+shift;
  let clear=true;
  for(let d=1;d<13;d+=1.4){
   const x=here.x+Math.sin(heading)*d,z=here.z-Math.cos(heading)*d,y=here.y+3.9-d*.10;
   if(heightAt(x,z)+1.22>=y||solidAt(x,y,z)){clear=false;break;}
  }
  if(clear)return heading;
 }
 return wanted;
}
function orbitHeading(s,air,steering){
 const active=s.orbit>=0,index=active?s.orbit:air.index,t=thermals[index];
 const spent=thermals[s.orbitSpent];
 if(spent&&Math.hypot(s.p.x-spent.x,s.p.z-spent.z)>spent.r*1.05)s.orbitSpent=-1;
 if(steering||s.braking||s.parcel||(!active&&s.aim?.landing.index>=0)||!t){
  s.orbit=s.orbitSince=-1;return null;
 }
 const dx=s.p.x-t.x,dz=s.p.z-t.z,distance=Math.hypot(dx,dz);
 const atTop=s.p.y>=t.cap-1.6;
 if(active&&atTop)s.orbitSpent=index;
 if(atTop||distance>t.r*(active?1.04:.78)||index===s.orbitSpent){
  s.orbit=s.orbitSince=-1;return null;
 }
 if(!active){
  const outward=dx*Math.sin(s.heading)-dz*Math.cos(s.heading);
  if(air.lift<1.35||(distance>t.r*.30&&outward>distance*.32)){
   s.orbitSince=-1;return null;
  }
  if(s.orbitSince<0)s.orbitSince=s.time;
  if(s.time-s.orbitSince<.65)return null;
 }
 const angle=distance<.14?s.heading-Math.PI/2:Math.atan2(dz,dx);
 const radius=t.r*.53;
 const ahead=direction=>Math.atan2(Math.cos(angle+direction*.73)*radius-dx,dz-Math.sin(angle+direction*.73)*radius);
 if(!active){
  s.orbitDirection=Math.abs(angular(s.heading,ahead(1)))<=Math.abs(angular(s.heading,ahead(-1)))?1:-1;
  s.orbit=index;
 }
 return ahead(s.orbitDirection);
}
function stepAir(dt,s,w,intent,strength){
 const p=s.p,prior={...p};
 const air=liftAt(p.x,p.y,p.z,linked(s),s.windStep===2);s.lift=air.lift;s.liftIndex=air.index;
 const steering=strength>steerDeadZone,orbit=orbitHeading(s,air,steering);
 const precision=smooth(steerDeadZone,1,strength);
 if(steering||orbit!==null){
  const error=angular(s.heading,orbit??intent);
  const rate=orbit!==null?2.8:s.braking?3.22:2.65;
  const turn=dt*rate*(orbit!==null?1:.56+precision*.44);
  s.heading+=clamp(error*(1-Math.exp(-dt*10)),-turn,turn);
  s.bank=T.MathUtils.damp(s.bank,clamp(error*.69,-.78,.78),6,dt);
 }else s.bank=T.MathUtils.damp(s.bank,0,6,dt);
 let speed=orbit!==null?4.9:s.braking?4.25:6.65+precision*2.75;
 if(!s.braking&&orbit===null){
  const pad=pads[nearestPad(s)];
  if(pad){
   const near=1-smooth(9.5,19,Math.hypot(p.x-pad.x,p.z-pad.z));
   speed*=1-near*.24;
  }
 }
 const launchGust=4.15*smooth(0,1.75,s.launchGustUntil-s.time);
 s.lift=Math.max(air.lift,launchGust);
 if(air.lift>1.25&&s.time-s.lastLiftAt>3.6){
  s.lastLiftAt=s.time;audio.cue('wind');
 }
 const surfaceAhead=heightAt(p.x+Math.sin(s.heading)*1.9,p.z-Math.cos(s.heading)*1.9);
 const clearance=p.y-Math.max(tide,surfaceAhead);
 if(surfaceAhead>tide+.18&&clearance<3.4&&surfaceAhead<heightAt(p.x,p.z)+1.1)speed=Math.min(speed,6.6);
 const descent=s.braking||orbit!==null?.58:.98+.22*Math.abs(s.bank);
 const drift=s.braking||orbit!==null?.31:.57;
 const target=v(Math.sin(s.heading)*speed+w.x*drift,s.lift-descent,-Math.cos(s.heading)*speed+w.z*drift);
 s.vel.lerp(target,1-Math.exp(-dt*(s.braking||orbit!==null?8.8:6.8)));
 if(s.lift>1.8&&s.vel.y>1.1)s.climbed=true;
 p.x+=s.vel.x*dt;p.y+=s.vel.y*dt;p.z+=s.vel.z*dt;
 updateRings(s,prior);
 if(s.phase==='ending')return;
 const surface=heightAt(p.x,p.z),ground=Math.max(tide,surface);
 if(Math.max(Math.abs(p.x),Math.abs(p.z))>coastBounds){crash(s,'滑翔翼飞出了航区');return;}
 if(solidAt(p.x,p.y,p.z)){crash(s,'滑翔翼擦到障碍');return;}
 if(p.y<=ground+1.03){
  if(surface<tide){crash(s,'滑翔翼落海');return;}
  const rise=surfaceAhead-surface;
  const safeRise=s.braking?.95:.36;
  if(rise>safeRise||Math.hypot(s.vel.x,s.vel.z)>(s.braking?6:8.45)){
   crash(s,rise>safeRise?'前方坡面太陡':'进近速度太快');return;
  }
  s.mode='ground';s.orbit=s.orbitSince=-1;p.y=surface+1.06;s.vel.set(0,0,0);s.nextLaunch=s.time+.35;s.aim=null;
  s.heading=safeHeading({...p,y:surface},{x:p.x+Math.sin(s.heading)*14,z:p.z-Math.cos(s.heading)*14});
  audio.cue('land');
 }
}
function action(s){
 if(s.mode==='crash'||s.phase!=='play')return null;
 const p=s.p;
 if(!s.bottleFound&&Math.hypot(p.x-bottle.x,p.y-bottle.y,p.z-bottle.z)<3.22){
  return {kind:'bottle',label:'拾起漂流瓶',icon:'✦',color:lavender};
 }
 if(s.mode==='ground'&&s.time>=s.nextLaunch)return {kind:'fly',label:s.returning?'再起飞':'起飞',icon:'↗',color:amber};
 if(s.aim){
  const retry=s.retryPad===s.aim.pad;
  return {kind:'drop',label:retry?'再投递':'投递',icon:retry?'↶':'✉',color:amber,ready:s.aim.landing.index>=0};
 }
 return null;
}
function use(){
 const s=flight,a=s.interaction;
 if(!a||s.phase!=='play'||ui.chart.open)return;
 audio.start();
 if(a.kind==='fly'){launchFrom(s.p);return;}
 if(a.kind==='drop'&&s.aim&&!s.parcel){
  s.parcel={...s.aim,start:s.time};s.aim=null;audio.cue('drop');return;
 }
 if(a.kind==='bottle'){
  s.bottleFound=true;world.pop(bottle,s.time);audio.cue('success');
  toast('拾到旧邮差的来信','“走得再远，风也会送你回家。”',lavender,4.2);
 }
}
function update(s,dt){
 const p=s.p;
 if(ui.chart.open||s.phase==='intro'||s.phase==='won')return;
 if(s.phase==='ending'){
  s.bank*=Math.exp(-dt*3);s.lift=0;
  const arc=(s.time-s.phaseAt)*.52,blend=1-Math.exp(-dt*1.45);
  const x=summit.x-Math.sin(arc)*8.2,z=summit.z-2.2+Math.cos(arc)*9.9;
  s.heading+=angular(s.heading,Math.atan2(x-p.x,p.z-z))*blend;
  p.x+=(x-p.x)*blend;p.z+=(z-p.z)*blend;p.y+=(39.7-p.y)*blend;
  if(s.time-s.phaseAt>4.3){
   s.phase='won';ui.pilot.hidden=true;ui.ending.hidden=false;
   $('extras').textContent=(s.birdDone?'海鸥已回巢':'')+(s.birdDone&&s.bottleFound?' · ':'')+(s.bottleFound?'找到了旧邮差的信':'');
  }
  return;
 }
 if(s.mode==='crash'){
  s.crashTime+=dt;
  if(s.crashTime>1.17){
   const here=s.returning;
   const wind=thermals.filter(t=>!t.relay&&(!t.summit||linked(s))).reduce((best,current)=>
    Math.hypot(current.x-here.x,current.z-here.z)<Math.hypot(best.x-here.x,best.z-here.z)?current:best);
   const target=Math.hypot(wind.x-here.x,wind.z-here.z)<16?wind:nextPlace(s)??launch;
   s.heading=s.yaw=safeHeading(here,target);
   s.p={x:here.x,y:here.y+1.06,z:here.z};s.mode='ground';s.vel.set(0,0,0);s.nextLaunch=s.time+.15;
   look.set(here.x+Math.sin(s.heading)*4,here.y+1,here.z-Math.cos(s.heading)*4);
   camera.position.set(here.x-Math.sin(s.heading)*9,here.y+6,here.z+Math.cos(s.heading)*9);
   audio.cue('return');
  }
  updateParcel(s);return;
 }
 const side=clamp(input.x+Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA')),-1,1);
 const fore=clamp(input.z+Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW')),-1,1);
 const strength=Math.hypot(side,fore),steerYaw=input.stick!==null?input.stickYaw:s.yaw;
 const intent=steerYaw+Math.atan2(side,-fore);
 if(strength>steerDeadZone){s.lastSteer=s.time;s.seenSteer=true;}
 const braking=s.trimLatched||input.trim!==null||keys.has('ShiftLeft')||keys.has('ShiftRight');
 if(s.braking!==braking&&s.mode==='air')audio.cue('trim');
 s.braking=braking;
 const w=windAt(p.x,p.z,s.time);
 if(s.mode==='air')stepAir(dt,s,w,intent,strength);
 else{
  s.lift=0;s.bank=T.MathUtils.damp(s.bank,0,6,dt);
  if(strength>steerDeadZone){
   s.heading+=angular(s.heading,intent)*(1-Math.exp(-dt*10));
   const dx=Math.sin(intent)*dt*4.5*Math.min(1,strength),dz=-Math.cos(intent)*dt*4.5*Math.min(1,strength);
   const x=p.x+dx,z=p.z+dz,ground=heightAt(x,z);
   if(ground>tide+.16&&Math.abs(ground-p.y+1.06)<.55&&!solidAt(x,ground+1,z)){
    p.x=x;p.y=ground+1.06;p.z=z;
   }
  }
 }
 updateParcel(s);updateAim(s,w);updateBird(s,dt);
 s.interaction=action(s);
}
function cameraStep(s,dt){
 const p=s.p;
 if(s.phase==='intro'){
  goal.set(-.65+Math.sin(s.time*.22)*1.2,launch.y+6.4,46.2);
  aim.set(-8.5,launch.y+1.65,25.9);
 }else if(s.phase==='ending'||s.phase==='won'){
  const t=clamp((s.time-s.phaseAt)/4.3,0,1);
  const a=.67+t*1.65;
  goal.set(summit.x+Math.sin(a)*18,39.7+t*6.8,summit.z+Math.cos(a)*18);
  aim.set(0,36.6,-47);
 }else{
  if(!input.look&&input.stick===null&&s.orbit<0&&strengthIdle(s)&&s.time>s.cameraUntil){
   s.yaw+=angular(s.yaw,s.heading)*(1-Math.exp(-dt*2.3));
  }
  const sx=Math.sin(s.yaw),sz=Math.cos(s.yaw),distance=s.mode==='ground'?(s.returning?7.6:10.0):12.6;
  const padDistance=Math.min(...pads.map(pad=>Math.hypot(p.x-pad.x,p.z-pad.z)));
  const showLane=s.mode==='air'?(1-smooth(7,20,padDistance))*(1-smooth(4,12,p.y-heightAt(p.x,p.z))):0;
  goal.set(p.x-sx*distance,p.y+2.45+s.pitch*8+(s.returning?1.15:0)+showLane*1.75,p.z+sz*distance);
  for(let u=0.20;u<=1.01;u+=.14){
   const x=p.x+(goal.x-p.x)*u,z=p.z+(goal.z-p.z)*u;
   goal.y=Math.max(goal.y,p.y+(heightAt(x,z)+1.55-p.y)/u);
  }
  aim.set(p.x+sx*6.6,p.y-.52-showLane*.65,p.z-sz*6.6);
  if(goal.y-p.y>13)goal.y=p.y+13;
 }
 const blend=1-Math.exp(-dt*(s.phase==='ending'?3.2:6.2));
 camera.position.lerp(goal,blend);look.lerp(aim,blend);
 camera.lookAt(look);camera.updateMatrixWorld();
}
function strengthIdle(s){return s.time-s.lastSteer>.26;}
const markers=[
 ...pads.map((p,i)=>({key:'mail'+i,get:s=>!s.delivered[i]?p:null,title:p.name,color:amber,icon:'✉'})),
 {key:'orchardDone',get:s=>{
  if(!s.delivered.every(Boolean)||s.time-Math.max(...s.mailAt)>6.5)return null;
  const p=pads[s.mailAt[0]>s.mailAt[1]?0:1];return {...p,y:p.y+7.1};
 },title:'果园邮路接通',color:amber,icon:'⚑'},
 {key:'wind',get:s=>s.windStep<2?gateAt(s.windStep,s.time):null,title:'测风台',color:mint,icon:'⌁'},
 {key:'climb',get:s=>climbRoute(s)??learnLift(s),title:'上升风带',color:amber,icon:'↑'},
 {key:'top',get:s=>linked(s)&&!s.won?summit:null,title:'山顶灯塔',color:amber,icon:'✦'},
 {key:'bird',get:s=>s.birdSeen&&!s.birdDone?birdAt(s.time):null,title:'海鸥归巢',color:lavender,icon:'⌁'}
];
for(const m of markers){
 m.el=document.createElement('div');m.el.className='beacon';m.el.style.setProperty('--color',m.color);
 const i=document.createElement('b');i.textContent=m.icon;const t=document.createElement('small');t.textContent=m.title;
 m.el.append(i,t);$('beacons').append(m.el);
}
function renderBeacons(s){
 const {clientWidth:w,clientHeight:h}=ui.view;
 const mail=pads[nearestPad(s)];
 let mailEdge=null;
 for(const m of markers){
  const p=m.get(s),distance=p?Math.hypot(p.x-s.p.x,p.y-s.p.y,p.z-s.p.z):Infinity;
  const retry=m.key==='mail'+s.retryPad;
  const allowed=p&&(distance<(m.key==='top'||m.key==='climb'?79:m.key==='bird'?23:51)||s.marked===m||retry);
  const focusPad=Math.abs(p?.z-s.p.z)<4&&m.key.startsWith('mail');
  m.el.hidden=!allowed||s.mode==='crash'||s.phase!=='play';if(m.el.hidden)continue;
  project.set(p.x,p.y+(m.key.startsWith('mail')?2.2:.60),p.z).project(camera);
  let x=(project.x+1)*w*.5,y=(1-project.y)*h*.5;
  const shown=project.z>0&&project.z<1&&x>28&&x<w-28&&y>118&&y<h-217;
  if(!shown&&distance>22&&s.marked!==m&&m.key!=='top'&&m.key!=='climb'&&m.key!=='orchardDone'&&!retry&&p!==mail){m.el.hidden=true;continue;}
  if(!shown){
   const delta=angular(s.yaw,Math.atan2(p.x-s.p.x,s.p.z-p.z));
   const dx=Math.sin(delta),dy=-Math.cos(delta)*.83-clamp((p.y-s.p.y)/Math.max(9,distance),-.52,.52);
   const scale=1/Math.max(.05,Math.abs(dx),Math.abs(dy));
   x=w*.5+dx*scale*(w*.5-25);y=(h-85)*.5+dy*scale*(h-327)*.5;
   m.el.style.setProperty('--angle',Math.atan2(dx,-dy)+'rad');
   m.el.dataset.side=x<w*.5?'left':'right';
   if(retry||(p===mail&&!mailEdge))mailEdge={x,y};
   if(m.key==='climb'&&mailEdge&&Math.hypot(x-mailEdge.x,y-mailEdge.y)<36){m.el.hidden=true;continue;}
  }
  m.el.dataset.edge=String(!shown);m.el.dataset.retry=String(retry);m.el.style.left=x+'px';m.el.style.top=y+'px';
  if(m.key.startsWith('mail')){
   m.el.firstElementChild.textContent=retry?'↶':'✉';
   m.el.lastElementChild.textContent=retry?'重投 · '+m.title:m.title;
  }
  if(focusPad&&s.parcel)m.el.hidden=true;
 }
}
function makeChartLand(){
 const image=document.createElement('canvas');image.width=image.height=192;
 const ctx=image.getContext('2d'),data=ctx.createImageData(192,192);
 for(let y=0;y<192;y++)for(let x=0;x<192;x++){
  const worldX=(x-96)*1.02,worldZ=(y-96)*1.02,h=heightAt(worldX,worldZ);
  const step=h>tide?Math.floor((h+2)/4):0,i=(x+y*192)*4;
  const base=h>tide?[74+step*8,119+step*3,109+step*3]:[33,68,74];
  data.data.set([...base,255],i);
 }
 ctx.putImageData(data,0,0);return image;
}
const chartLand=makeChartLand();
function pointer(ctx,x,y,angle,scale,tint){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.beginPath();ctx.moveTo(0,-scale);ctx.lineTo(scale*.62,scale*.58);ctx.lineTo(0,scale*.29);ctx.lineTo(-scale*.62,scale*.58);ctx.closePath();
 ctx.lineWidth=2;ctx.strokeStyle='#193436';ctx.stroke();ctx.fillStyle=tint;ctx.fill();ctx.restore();
}
function drawMap(canvas,s,compact=false){
 const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas;
 const p=s.p,k=compact?1.14:Math.min(w,h)/190;
 const x0=compact?w*.5-p.x*k:w*.5,z0=compact?h*.5-p.z*k:h*.5;
 ctx.clearRect(0,0,w,h);ctx.save();
 if(compact){
  ctx.beginPath();ctx.arc(w*.5,h*.5,h*.48-3,0,Math.PI*2);ctx.clip();
 }
 ctx.fillStyle='#21454b';ctx.fillRect(0,0,w,h);
 ctx.drawImage(chartLand,x0-98*k,z0-98*k,196*k,196*k);
 function point(q,c,r){
  const x=x0+q.x*k,y=z0+q.z*k;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();return [x,y];
 }
 thermals.forEach(wind=>{
  if((!wind.summit||linked(s))&&(!wind.relay||s.windStep===2))point(wind,wind.summit?'#f5d89769':'#dae8d338',wind.r*k*.66);
 });
 for(const m of markers){const q=m.get(s);if(q)point(q,m.color,compact?4:7);}
 const x=x0+p.x*k,y=z0+p.z*k,target=s.marked?.get(s)??nextPlace(s);
 if(target){
  const [tx,ty]=[x0+target.x*k,z0+target.z*k],dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
  if(d>3){
   const fraction=compact?Math.min(1,(h*.5-17)/d):1;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*fraction,y+dy*fraction);ctx.strokeStyle='#fff3d99b';ctx.lineWidth=1.6;
   ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);
   if(fraction<1)pointer(ctx,x+dx*fraction,y+dy*fraction,Math.atan2(dx,-dy),9,linked(s)?amber:'#d6ffdc');
  }
 }
 pointer(ctx,x,y,s.heading,compact?10:14,'#fff4cf');ctx.restore();
 if(!compact){ctx.font='bold 12px system-ui';ctx.fillStyle='#faefd1';ctx.fillText('↑ 北',13,20);}
}
function openChart(){
 if(flight.phase!=='play'||flight.mode==='crash')return;
 resetInput();ui.chart.showModal();drawMap(ui.map,flight);
 const list=$('locations');list.replaceChildren();
 for(const m of markers){
  if(m.key==='orchardDone')continue;
  const button=document.createElement('button'),small=document.createElement('small');
  button.textContent=m.title;button.style.setProperty('--spot',m.color);
  small.textContent=m.get(flight)?(flight.marked===m?'已标记':'标记位置'):(m.key==='top'?'邮路接通后开启':'已完成');
  button.append(small);button.disabled=!m.get(flight);
  button.addEventListener('click',()=>{flight.marked=m;ui.chart.close();});
  if((m.key!=='bird'||flight.birdSeen)&&(m.key!=='climb'||m.get(flight)))list.append(button);
 }
}
let mapAt=0;
function hud(s){
 if(s.phase!=='play')return;
 renderBeacons(s);
 ui.toast.hidden=s.time>s.toastUntil;
 const completed=[s.delivered.every(Boolean),s.windStep===2,s.won];
 completed.forEach((flag,i)=>$('progress').children[i].classList.toggle('done',flag));
 if(s.time-mapAt>.10||s.time<mapAt){drawMap(ui.mini,s,true);mapAt=s.time;}
 ui.trim.hidden=s.mode!=='air';
 ui.trim.dataset.held=String(s.braking);
 ui.trim.dataset.guide=String(Boolean(s.aim&&s.aim.landing.index<0&&!s.braking));
 ui.trim.setAttribute('aria-pressed',String(s.braking));
 ui.trim.querySelector('small').textContent=s.trimLatched?'展翼':'收翼';
 ui.trim.setAttribute('aria-label',s.trimLatched?'展翼加速':'收翼慢飞');
 ui.impact.style.opacity=s.mode==='crash'?String(Math.max(.72*(1-smooth(0,.48,s.crashTime)),smooth(.63,1.15,s.crashTime)*.82)):'0';
 const a=s.interaction;
 ui.use.hidden=!a;ui.use.dataset.solo=String(s.mode!=='air');
 if(a){
  const freshMiss=Boolean(a.kind==='drop'&&s.miss&&s.time-s.miss.time<.74);
  ui.use.children[0].textContent=freshMiss?'×':a.icon;ui.use.children[1].textContent=a.label;
  ui.use.style.setProperty('--action',a.color);ui.use.dataset.ready=String(!!a.ready);
  ui.use.dataset.guide=String(a.kind==='fly'&&Boolean(s.returning));
  ui.use.dataset.miss=String(freshMiss);
 }
 ui.coach.hidden=s.seenSteer||s.mode!=='air';
 ui.coach.textContent='拖摇杆转向 · 滑画面环视';
 const ready=s.aim?.landing.index>=0;
 const low=s.mode==='air'&&s.p.y-Math.max(tide,heightAt(s.p.x,s.p.z))<3.1&&s.p.y<30;
 const status=s.mode==='crash'?'↶ 回到起飞点':ready?'✉ 已对准邮筒':s.orbit>=0?'↻ 借风盘旋 · 拨杆离开':s.orbitSince>=0?'↑ 松手借风':low&&!s.braking?'⌄ 低空 · 收翼':s.braking?'⌄ 慢飞':s.birdProgress>.02&&!s.birdDone?'⌁ 海鸥 '+Math.round(s.birdProgress*100)+'%':'';
 ui.feedback.hidden=!status;ui.feedback.firstElementChild.textContent=status;ui.feedback.style.setProperty('--tone',ready?amber:mint);
}
function moveStick(event){
 const r=$('stick').getBoundingClientRect(),radius=r.width*.34,dx=event.clientX-r.left-r.width*.5,dz=event.clientY-r.top-r.height*.5;
 const scale=Math.max(radius,Math.hypot(dx,dz));input.x=dx/scale;input.z=dz/scale;
 $('stick').firstElementChild.style.transform='translate('+(input.x*radius)+'px,'+(input.z*radius)+'px)';
}
$('stick').addEventListener('pointerdown',event=>{
 if(input.stick!==null)return;
 input.stick=event.pointerId;input.stickYaw=flight.yaw;
 event.currentTarget.setPointerCapture(event.pointerId);moveStick(event);
});
$('stick').addEventListener('pointermove',event=>{if(input.stick===event.pointerId)moveStick(event);});
for(const name of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(name,event=>{
 if(input.stick!==event.pointerId)return;input.stick=null;input.x=input.z=0;$('stick').firstElementChild.style.transform='';
});
ui.trim.addEventListener('pointerdown',event=>{
 if(input.trim!==null||flight.mode!=='air')return;
 input.trim={id:event.pointerId,at:event.timeStamp};event.currentTarget.setPointerCapture(event.pointerId);
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.trim.addEventListener(name,event=>{
 if(input.trim?.id!==event.pointerId)return;
 if(name==='pointerup'&&event.timeStamp-input.trim.at<265&&flight.mode==='air')flight.trimLatched=!flight.trimLatched;
 input.trim=null;
});
ui.view.addEventListener('pointerdown',event=>{
 if(flight.phase!=='play'||input.look)return;
 ui.view.setPointerCapture(event.pointerId);input.look={id:event.pointerId,x:event.clientX,y:event.clientY};
});
ui.view.addEventListener('pointermove',event=>{
 if(input.look?.id!==event.pointerId)return;
 flight.yaw-=(event.clientX-input.look.x)*.0095;
 flight.pitch=clamp(flight.pitch+(event.clientY-input.look.y)*.006,.05,.82);flight.cameraUntil=flight.time+3.8;
 input.look.x=event.clientX;input.look.y=event.clientY;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.view.addEventListener(name,event=>{if(input.look?.id===event.pointerId)input.look=null;});
window.addEventListener('keydown',event=>{
 if(flight.phase!=='play'||ui.chart.open)return;
 keys.add(event.code);
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(event.code))event.preventDefault();
 if(event.repeat)return;
 if(event.code==='Space')use();if(event.code==='KeyM')openChart();
});
window.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',resetInput);
$('start').addEventListener('click',()=>{$('start').dataset.retry?location.reload():start();});
$('restart').addEventListener('click',start);
$('resume').addEventListener('click',()=>{
 const s=flight,here=stations[3];s.phase='play';resetInput();launchFrom(here,{x:15,z:-9});
 ui.ending.hidden=true;ui.pilot.hidden=false;
});
$('map-button').addEventListener('click',openChart);$('close-chart').addEventListener('click',()=>ui.chart.close());
ui.use.addEventListener('click',use);
$('sound').addEventListener('click',()=>{
 audio.start();preferences.muted=!preferences.muted;audio.mute(preferences.muted);
 $('sound').setAttribute('aria-pressed',String(!preferences.muted));
});
function resize(){
 const w=ui.view.clientWidth,h=ui.view.clientHeight;
 camera.aspect=w/h;camera.fov=h>w?66:55;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
let last=performance.now();
function frame(now){
 const dt=clamp((now-last)/1000,.0001,.045);last=now;
 if(!ui.chart.open){
  flight.time+=dt;update(flight,dt);cameraStep(flight,dt);world.update(flight,camera,dt);hud(flight);
  audio.update(flight.vel.length(),flight.bank,flight.lift,flight.phase==='play'?flight.mode:'ground');
 }
 renderer.render(world.scene,camera);requestAnimationFrame(frame);
}
async function init(){
 try{
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(1.55,window.devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  ui.view.append(renderer.domElement);camera.position.set(-.65,launch.y+6.4,46.2);look.set(-8.5,launch.y+1.65,25.9);
  resize();window.addEventListener('resize',resize);
  world=await createWorld(renderer);
  $('start').disabled=false;$('start').textContent='起飞';
  requestAnimationFrame(frame);
 }catch(error){
  console.error(error);$('start').disabled=false;$('start').textContent='重新装载';$('start').dataset.retry='true';
 }
}
init();
