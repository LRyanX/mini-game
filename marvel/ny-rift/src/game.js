import {combatTip} from './threats.js';
import {Run,clamp} from './mission.js';
import {levels,chapters} from './levels.js';
import {createView} from './view.js';
import {FlightAudio} from './sound.js';
import {overlay} from './overlay.js';
const $=q=>document.querySelector(q),canvas=$('canvas'),audio=new FlightAudio(),paint=overlay($('#fx'));
const write=(q,t)=>{const el=$(q);if(el.textContent!==t)el.textContent=t};
const emit=(...args)=>audio.play(...args);
let s=new Run(emit),view,frame,last,point=null;
const wake=()=>audio.wake().catch(()=>{});
$('#mute').onclick=()=>{wake();audio.setMuted(!audio.muted);$('#mute').classList.toggle('muted',audio.muted);$('#mute').setAttribute('aria-label',audio.muted?'Unmute':'Mute')};
$('#retry').onclick=()=>{wake();if(s.mode==='won')s=new Run(emit);else{s.lives=4;s.retry()}};
function local(e){
 const r=canvas.getBoundingClientRect(),scale=2*24.1*Math.max(.556/r.height,.266/r.width);
 const x=e.clientX-r.left,y=e.clientY-r.top;
 const raw={x:(x-r.width/2)*scale,y:.63-(y-r.height/2)*scale};
 // A new grab can land during the previous camera punch. Preserve the touch
 // offset for this pointer so camera recovery never creates a synthetic swipe.
 if(s.kind==='A'&&point){
  if(!point.offset){
   point.offset={x:0,y:0};
   let best=Infinity;
   for(const o of s.foes){
    const a=frame.points[o.j];if(!a||o.dead)continue;
    const d=Math.hypot(x-a.x,y-a.y)*scale;
    if(d>o.r+.31||d>=best)continue;
    best=d;point.offset={x:o.x-(a.x-r.width/2)*scale,y:o.y-.63+(a.y-r.height/2)*scale}
   }
  }
  raw.x+=point.offset.x;raw.y+=point.offset.y
 }
 return raw
}
// Keep one follow-up swipe during the return arc. It belongs to this level only
// and is discarded on cancellation, loss of focus or a level change.
let pending=null;
function startSwipe(p){
 if(s.step==='sling'&&s.field.shot)pending={start:p,last:p,released:false};
 else s.begin(p)
}
function flushSwipe(){
 if(!pending)return;
 if(s.step!=='sling'||s.done){pending=null;return}
 if(s.locked)return;
 const {start,last,released}=pending;pending=null;
 s.begin(start);s.drag(last);
 if(released)s.release()
}
canvas.onpointerdown=e=>{
 const returning=s.step==='sling'&&s.field.shot>=.6&&!s.done;
 if(!frame||point||pending||(s.locked&&!returning)||!['ready','flight'].includes(s.mode)||e.button!==0)return;
 e.preventDefault();wake();
 point={id:e.pointerId,level:s.index};
 canvas.setPointerCapture(e.pointerId);startSwipe(local(e))
};
canvas.onpointermove=e=>{
 if(point?.id!==e.pointerId||point.level!==s.index)return;
 if(pending)pending.last=local(e);else s.drag(local(e))
};
canvas.onpointerup=e=>{
 if(e.pointerId!==point?.id)return;
 if(pending){pending.last=local(e);pending.released=true}
 else if(point.level===s.index){s.drag(local(e));s.release()}
 point=null
};
canvas.oncontextmenu=()=>false;
function stop(){point=pending=null;s.cancel()}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===point?.id)stop()};
window.addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{stop();if(document.hidden)audio.context?.suspend();else if(audio.context)wake()});
const time=v=>[Math.floor(v/60),Math.floor(v%60)].map(n=>String(n).padStart(2,'0')).join(':');
function hud(){
 const intro=s.mode==='ready',win=s.mode==='won',end=win||s.mode==='lost',hurt=s.mode==='hurt';
 $('#end').hidden=!end;$('footer').hidden=!intro&&!hurt;$('#hud').hidden=intro||end;$('#impact').hidden=!hurt;
 write('#caption',intro||end?'Manhattan / Team Strike':chapters[s.zone]+' · '+String(s.index+1).padStart(2,'0')+' / '+levels.length+'  '+time(s.time));
 write('h1',intro||end?'New York Rift':s.level.name);
 const combo=$('#combo');combo.hidden=!s.flash||s.mode!=='flight';
 if(!combo.hidden&&combo.textContent!==s.feedback){
  combo.classList.remove('pop');write('#combo',s.feedback);void combo.offsetWidth;combo.classList.add('pop')
 }
 if(end){
   write('#end b',time(s.time)+' · Team strikes '+s.bursts);
   write('h2',win?'New York saved':'Suit offline');
   write('#end p',win?'Score '+s.score+' · Best combo '+s.best+' · Hits taken '+s.faults:s.text);
   write('#retry',win?'Play again':'Retry checkpoint');return
 }
 if(intro||hurt){
  write('#tag',intro?'Iron Man × Spider-Man':'Armor −1');
  write('#guide',intro?'Swipe to kick, drag to snare':s.text);
  write('#tip',intro?'Sweep through a drone or net a group and release.':'Regrouping');return
 }
 write('#progress',s.level.goal+(s.need===1?'':' '+Math.floor(s.gain)+' / '+s.need));
 document.querySelectorAll('#health i').forEach((o,j)=>o.classList.toggle('off',j>=s.lives));
 $('#marks i').style.transform='scaleX('+s.progress+')';
 write('#stats span',s.score+' pts · '+s.combo+' combo');
 const f=s.field;
 if(s.kind==='A'){
  const tip=combatTip(s);
  if(f.charge)write('#stats span',s.combo+' combo · Link ◆◇');
  write('#stats b',s.done?'Clear':tip);return
 }
 const sling=pending?.released?'Linked':f.shot?'Launching':
  s.held&&f.target?'Locked 3 · Release to pierce':s.held&&f.draw>.35?'Side cleared':s.level.note;
 write('#stats b',s.done?'Clear':f.mode==='sling'?sling:s.web&&s.held?'Snared '+s.foes.filter(o=>o.lock).length:s.level.note);
}
function loop(now){
 const dt=clamp((now-last)/1000,0,.18);last=now;
 if(!document.hidden){
  for(let n=dt;n>0;n-=1/90)s.tick(Math.min(n,1/90));
  flushSwipe();
  frame=view.draw(s,dt);audio.tick(s);paint(s,frame);hud();
 }
 requestAnimationFrame(loop);
}
window.boot.status('Powering up the suit');
createView(canvas).then(v=>{
 view=v;last=performance.now();window.boot.status('Building Manhattan');
 frame=view.draw(s,0);paint(s,frame);hud();window.boot.ready();
 requestAnimationFrame(loop);
}).catch(e=>{console.error(e);window.boot.fail(e)});
