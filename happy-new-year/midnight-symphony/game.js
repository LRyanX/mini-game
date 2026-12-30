import * as W from './world.js'
import * as A from './music.js'
import {Show,names,goal,clamp} from './show.mjs'
const $=id=>document.getElementById(id)
const colors=['#ffce64','#71eeff','#ff8cba','#ffe79d']
let show=new Show(),playing=false,done=false,drag=null,t=0,idle=0,next=1.28,toastEnd=0,seed=0
const say=(str,d=.96)=>{$('toast').textContent=str;toastEnd=t+d}
const digits=[...$('track').children],cells=[...$('cells').children]
function start(){
 A.begin();t=0;playing=true;show=new Show(seed);seed+=1.68;toastEnd=0;next=74
 $('score').hidden=false;$('start').hidden=true
 W.resetFX()
}
function press(e){
 if(e.target.closest('button')||drag||done)return
 if(!playing)start()
 advance()
 if(t>=72)return
 if(show.energy<1){say('Reloading',.42);return}
 drag={id:e.pointerId,start:t,...W.inputPoint(e.clientX,e.clientY)}
 A.play('tok',t,.28,(drag.x-50)/80)
}
function slide(e){
 if(!drag||drag.id!==e.pointerId)return
 Object.assign(drag,W.inputPoint(e.clientX,e.clientY))
}
function release(e){
 if(!drag||e.pointerId!==drag.id)return
 slide(e);advance()
 const q=show.fire(drag.x,drag.y,t-drag.start>=.42)
 drag=null
 if(!q)return
 W.shot(t,q)
 A.play('wind',t,.28,(q.x-50)/80,q.big?.97:1.56)
}
function advance(){
 const before=show.stars
 t=A.now();show.step(t)
 for(let e of show.events){
  if(e.type==='wave'){
   if(e.w===3)say(show.memory.length?'Your first shots are back!':'Hold and release to break ice!',1.56)
   else if(e.w===6)say('Red mines drain energy',1.4)
   else if(e.w===9)say('Clear the stars, then ring the bell',1.5)
   continue
  }
  const {q}=e
  if(t-q.at>.78)continue
  W.explode(q.at,e)
  if(e.mine){
   A.play('oops',t,.52);navigator.vibrate?.(43);say('Mine hit · Energy lost');continue
  }
  if(e.count){
   const msg=e.comet?'Comet boost':e.clock?'Bell strike!':e.combo?'Ice duet':e.assisted?'Echo assist':e.count>=4?'Super chain':e.count>1?'Chain':'Hit'
   say((q.perfect&&!q.echo?'On beat · ':'')+msg+'  +'+e.count,.81)
   A.play('bell',t,e.clock?.62:.26,(q.x-50)/75,.98+e.count*.09)
   if(e.count>=4||e.clock){A.play('crowd',t,.17);navigator.vibrate?.(24)}
  }else if(!q.echo){
   say(e.locked?'Clear the stars around the clock':e.cracks.length?'Ice cracked! Hit again':'Miss',.67)
  }
 }
 if(before<goal&&show.won)say('2027 lit! Go for 90',1.28)
 if(before<90&&show.stars>=90)say('Aurora unlocked!',1.25)
 show.events.length=0
 for(let q of show.queue){
  if(q.echo&&!q.launched&&q.at-t<=1.16){W.shot(t,q);q.launched=true}
  if(!q.scheduled&&q.at-t<1.2){A.play('bang',q.at,q.echo?.17:q.big?.43:.32,(q.x-50)/75,.93+q.part*.1);q.scheduled=true}
 }
}
function finale(){
 while(next<=t&&next<85.4){
  const k=Math.round((next-74)*2)
  const n=show.memory[k%show.memory.length]
  const j=n?Math.floor(n.x*.03):k%3,part=n?.part??0
  if(t-next<.7&&(show.won||k%4===0)){
   W.bloom(next,j,part,show.won&&k%3===0?1:0)
   if(show.won&&k%2===0)W.bloom(next,2-j,(part+1)%4)
   if(show.won&&k%4===0){W.salute(next);W.waterfall(next)}
   if(show.won&&k%6===2&&k/6<show.clocks)W.chime(next,show.stars>=90)
   if(show.stars>=90&&k%4===2)W.curtain(next)
   A.play('bang',t,.32,(j-1)*.63,1.12)
  }
  next+=.5
 }
 if(t>=86){
  done=true;playing=false;$('ui').hidden=true;$('end').hidden=false
  $('award').textContent=show.won?(show.stars>=90?'2027　✦　AURORA':'2027　✦　MIDNIGHT'):'TIME IS UP'
  $('result').textContent=show.won?'Happy New Year!':'So close!'
  $('stats').textContent='Stars '+show.stars+' · Assists '+show.duets+''
  $('advice').textContent=show.won?'Best chain  ×'+show.best+' · Bells '+show.clocks+' \nOn beat '+show.perfect+' · Comets '+show.comets+'':'Still needed · '+(goal-show.stars)+'. '+(show.waste>5?'Lead your shots and avoid mines.':'Charge to hit two chains at once.')
 }
}
function ui(){
 const k=Math.min(3,show.part),rem=Math.max(0,72-t)
 let secs=(86400-74+Math.floor(t+.0001))%86400
 $('clock').textContent=[Math.floor(secs/3600),Math.floor(secs%3600/60),secs%60].map(x=>String(x).padStart(2,'0')).join(':')
 $('ui').style.setProperty('--accent',colors[k])
 $('act').textContent=t>=74?'Happy 2027':names[k]
 $('cheer').textContent='★ '+show.stars+(show.won?' ✓':' / '+goal)
 $('sync').textContent='Assists '+show.duets
 $('score').hidden=t>=72
 digits.forEach((b,i)=>{
  const pct=clamp((show.stars-i*15)/15)
  b.classList.toggle('lit',pct===1)
  b.style.background='linear-gradient(to right,#ffcb65 '+pct*100+'%,transparent 0) bottom / 100% 3px no-repeat'
 })
 cells.forEach((el,i)=>el.style.background='linear-gradient(90deg,var(--accent) '+clamp(show.energy-i)*100+'%,#101631aa 0)')
 $('cells').hidden=t>=72
 $('cells').style.transform='scale('+(1+.095*Math.exp(-(t%.5)*14))+')'
 $('toast').style.opacity=clamp((toastEnd-t)*5)
 const chasing=show.targets.some(b=>b.kind==='comet'&&b.hp),empty=show.targets.every(b=>b.hp===0||b.kind==='mine'),clockOnly=k===3&&!show.targets.some(b=>b.kind==='star'&&b.hp)
 $('hint').textContent=t>=74?'Happy New Year!':!rem?'Countdown':chasing?'Hit the comet to recharge':empty?'All stars lit!':clockOnly?'Tap the clock face!':['Tap a star to set off a chain','Hit ice twice or hold to charge','Light stars, dodge red mines','Clear stars, then tap the clock'][k]
 $('sub').textContent=t>=74?(show.stars>=90?'Aurora · 2027':'Your fireworks · 2027'):!rem?'Get ready for 2027':t>=6&&t<12?'Release on beat to recharge on hit':t<6?'15 stars per digit · 60 to win':chasing?'Aim ahead for 3 extra stars':k===1?'Blue rings replay your shots and recharge you':show.won&&show.stars<90?''+(90-show.stars)+' more stars for the aurora':k===3?'Each strike adds gold rings at midnight':'Tap to fire · Hold to use two charges'
 $('subtitle').textContent=!rem?'':drag?(drag.big?'Charged · Release to fire':show.energy>=2?'Hold for a wider burst':'Release to fire'):(show.energy<1?'Reloading':'Energy')+'　·　'+(6-t%6).toFixed(1)+'s left'
}
function frame(stamp){
 if(done){t+=.015;if(show.won&&t>=next){W.bloom(t,Math.floor(t)%3,Math.floor(t)%4);next=t+1.18}W.animate(t,3,[],-1,-1,false);W.render(t)}
 else{
  const idleMode=!playing
  if(idleMode)t=stamp*.001-idle
  else advance()
  if(drag){drag.big=t-drag.start>=.42&&show.energy>=2;drag.hold=clamp((t-drag.start)/.42)}
  const echoes=show.queue.filter(q=>q.echo&&q.at-t<1.25).sort((a,b)=>a.at-b.at).slice(0,3)
  const focus=drag?[Math.floor(drag.x*.03)]:[]
  W.animate(t,Math.min(3,show.part),focus,-1,-1,idleMode)
  W.aim(t,show,drag,echoes)
  const badge=$('echo')
  if(echoes.length&&!drag&&show.targets.some(b=>b.hp&&b.kind!=='mine')){
   const [x,y]=W.screen(echoes[0])
   badge.style.left=clamp(x,42,innerWidth-42)+'px';badge.style.top=(y+innerWidth*.089)+'px';badge.textContent='Echo'
  }else badge.textContent=''
  if(idleMode){
   if(t>=next){let j=Math.round(next/1.28);W.bloom(t,[0,2,1][j%3],[2,1,0,3][j%4]);next+=1.28}
  }else{if(t>=74)finale();ui()}
  W.render(t)
 }
 requestAnimationFrame(frame)
}
async function init(){
 await Promise.all([W.load(),A.prepare(),document.fonts.ready])
 $('load').hidden=true
 addEventListener('pointerdown',press);addEventListener('pointermove',slide);addEventListener('pointerup',release)
 addEventListener('pointercancel',()=>drag=null)
 window.addEventListener('blur',()=>drag=null)
 $('audio').onclick=()=>{A.mute();$('audio').classList.toggle('mute',A.muted);$('audio').setAttribute('aria-label',A.muted?'Unmute':'Mute')}
 $('again').onclick=()=>{done=false;drag=null;$('ui').hidden=false;$('end').hidden=true;start()}
 addEventListener('keydown',e=>{if(done&&e.key==='Enter')$('again').click()})
 idle=performance.now()*.001
 W.animate(0,0,[],-1,-1,true)
 W.bloom(-.48,2,1);W.bloom(-.32,0,2)
 frame(performance.now())
}
init().catch(e=>{console.error(e);$('load').lastChild.textContent='Loading failed. Please reload.'})
