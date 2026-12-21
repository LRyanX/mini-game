import {createRescue,clamp,quay,duration,inlet,floePose,windForce,windGap,gustPose} from './game.js'
import {createWorld} from './world.js'
import {sound} from './audio.js'

const $=id=>document.getElementById(id)
const ui=Object.fromEntries(['world','drive','objective','tally','clock','tension','pull','sound','full','target','target-name','direction',
  'stick','winch','winch-label','drive-hint','toast','load','loading','reload','end','ending-title','summary','replay'].map(id=>[id,$(id)]))
const audio=sound()
const keys=new Set(), keyboard=matchMedia('(pointer:fine)')
const moveKeys=new Set(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])
let view,game,lx=0,lz=0,pointer=null,origin=null,previous=0,messageUntil=0,endTime=0,lastCounter=null,lastObjective=null
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
function setHidden(el,hidden){if(el.hidden!==hidden)el.hidden=hidden}
function say(text,ms=1870){
  ui.toast.textContent=text;ui.toast.hidden=false;messageUntil=performance.now()+ms
}
function react(e){
  view.react(e);audio.play(e)
  switch(e.kind){
    case 'attach':say(game.r.deer[e.id].name+' is hitched · Tow it home');break
    case 'crack':say('Ice cracking · Steer onto thick ice',1160);break
    case 'snap':say('Rope broke · Slow down to reattach');break
    case 'deer-slip':say('Reindeer returned to safe ice');break
    case 'fall':say(e.cause==='inlet'?'Floe offshore · Returning to shelter':'Sleigh fell in · Returning to shelter');break
    case 'board':say('Aboard · Release to wait for the dock',1350);break
    case 'dock-hold':say('Short rope holds the floe · Tow ashore',1450);break
    case 'wind':say('Red flags · A gust is coming',1280);break
    case 'winch':say(e.long?'Long rope · Allow room to turn':'Short rope · The reindeer follows closely',1260);break
    case 'rescue':
      say(game.r.deer[e.id].name+' is back at the shelter')
      navigator.userActivation?.hasBeenActive&&navigator.vibrate?.(29)
      break
    case 'finale':ui.toast.hidden=true;break
    case 'end':case 'timeout':
      endTime=performance.now()
      ui['ending-title'].textContent=game.r.result.win?'All reindeer are home!':'The sleigh has left'
      ui.summary.textContent='Rescued '+game.r.result.saved+' / 3 · Time '+clock(Math.ceil(game.r.result.time))
        +(game.r.result.incidents?' · Incidents '+game.r.result.incidents:'')
      ui.end.hidden=false;ui.replay.focus({preventScroll:true});break
  }
}
function removePointer(){
  pointer=null;origin=null;lx=lz=0
  ui.stick.style.left='';ui.stick.style.top='';ui.stick.firstElementChild.style.transform=''
  ui.stick.removeAttribute('data-active')
}
function reset(){
  game=createRescue(react);view.reset()
  previous=0;endTime=0;lastCounter=null;lastObjective=null
  keys.clear();removePointer();ui.end.hidden=true;ui.toast.hidden=true
  view.draw(game.r,.016,true);hud(game.r)
}
ui.drive.addEventListener('pointerdown',e=>{
  if(!game||pointer!==null||e.button!==0)return
  e.preventDefault()
  audio.unlock();pointer=e.pointerId
  ui.drive.setPointerCapture(pointer)
  origin={x:e.clientX,y:e.clientY}
  ui.stick.style.left=origin.x+'px';ui.stick.style.top=origin.y+'px'
  ui.stick.setAttribute('data-active','')
})
ui.drive.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return
  const dx=e.clientX-origin.x,dz=e.clientY-origin.y,d=Math.hypot(dx,dz)
  const force=clamp((d-4)/41)
  lx=d?dx/d*force:0;lz=d?dz/d*force:0
  ui.stick.firstElementChild.style.transform='translate('+lx*25+'px,'+lz*25+'px)'
})
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  ui.drive.addEventListener(event,e=>{
    if(e.pointerId!==pointer)return
    if(event==='pointerup')audio.unlock()
    removePointer()
  })
}
window.addEventListener('keydown',e=>{
  if(!game||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='Space'&&canWinch()&&e.target!==ui.winch){
    e.preventDefault()
    if(!e.repeat)game.winch()
    return
  }
  if(!moveKeys.has(e.code))return
  e.preventDefault();audio.unlock();keys.add(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{keys.clear();removePointer()})
document.addEventListener('visibilitychange',()=>{previous=0;keys.clear();removePointer()})
ui.sound.addEventListener('click',()=>{
  const muted=audio.toggle()
  ui.sound.toggleAttribute('data-muted',muted);ui.sound.setAttribute('aria-label',muted?'Unmute':'Mute')
})
ui.full.hidden=!document.fullscreenEnabled
ui.full.addEventListener('click',async()=>{
  if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
  else await document.documentElement.requestFullscreen?.().catch(()=>{})
})
document.addEventListener('fullscreenchange',()=>ui.full.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen'))
ui.replay.addEventListener('click',()=>{audio.unlock();reset()})
ui.reload.addEventListener('click',()=>location.reload())
ui.winch.addEventListener('click',()=>{audio.unlock();game?.winch()})
function canWinch(){return Boolean(game?.r.rope&&!game.r.finishAt&&!game.r.result)}

function objective(r,target,moving){
  if(r.finishAt)return 'Ready for Christmas Eve'
  if(r.recoverAt)return 'Returning to the shelter'
  if(r.rope?.tension>.76)return 'Rope tight · Slow down or pay out'
  const p=r.sled,nearInlet=p.x>inlet.x-5.1&&Math.abs(p.z-inlet.z)<3.65
  if(r.onFloe||nearInlet&&(target?.id===1||r.rope?.id===1)){
    const floe=floePose(r.floeTime)
    if(!floe.dock)return r.onFloe?'Release to wait for the dock':'Wait for a green dock light'
    if(!r.onFloe&&floe.dock!==(p.x>inlet.x?'east':'west'))return 'Wait for the floe on this side'
    if(r.rope?.id===1)return 'At the dock · Use the short rope'
    if(!r.onFloe)return 'Floe docked · Slow down to board'
  }
  if(p.z<windGap.z2+1.25&&p.z>windGap.z1-.9&&p.x<windGap.x2+1.1){
    if(windForce(p,r.time)>.18)return 'Crosswind · Steer against the gust'
    if(gustPose(r.time).warning>.08)return 'Red flags · Shelter behind the rock'
  }
  if(r.rope)return 'Avoid thin ice and tow to the shelter'
  const distance=target?Math.hypot(target.x-p.x,target.z-p.z):Infinity
  return distance<3.05&&moving>2.85?'Release to slow down and attach':'Slow down near a reindeer to attach'
}

function hud(r){
  const waiting=!r.active,done=Boolean(r.finishAt||r.result)
  const moving=Math.hypot(r.sled.vx,r.sled.vz)
  const target=r.rope?quay:r.deer.filter(d=>!d.home).sort((a,b)=>Math.hypot(a.x-r.sled.x,a.z-r.sled.z)-Math.hypot(b.x-r.sled.x,b.z-r.sled.z))[0]
  const text=objective(r,target,moving)
  if(lastObjective!==text){lastObjective=text;ui.objective.textContent=text}
  const sec=Math.max(0,Math.ceil(duration-(r.finishAt?r.finishAt-2.80:r.time)))
  const key=sec+':'+r.saved
  if(key!==lastCounter){
    lastCounter=key;ui.clock.textContent=clock(sec);ui.tally.textContent=r.saved+' / 3'
    ui.clock.toggleAttribute('data-critical',sec<=20)
  }
  ui['drive-hint'].textContent=keyboard.matches?'WASD / arrows · Release to slow':'Drag to drive · Release to slow'
  setHidden(ui['drive-hint'],!waiting);setHidden(ui.stick,done);setHidden(ui.tension,!r.rope||done)
  setHidden(ui.winch,!r.rope||done||Boolean(r.recoverAt))
  if(r.rope){
    ui.pull.value=r.rope.tension
    ui.winch.toggleAttribute('data-long',r.rope.long)
    const label=r.rope.long?'Reel in rope':'Pay out rope'
    if(ui['winch-label'].textContent!==label){
      ui['winch-label'].textContent=label
      ui.winch.title=keyboard.matches?label+' · Space':label
    }
  }
  setHidden(ui.target,!target||done||Boolean(r.recoverAt))
  if(!target||ui.target.hidden)return
  const p=view.screen(target.x,r.rope?1.18:3.02,target.z),margin=58,top=134,bottom=p.h-132
  const x=clamp(p.x,margin,p.w-margin),y=clamp(p.y,top,bottom)
  const dx=p.x-x,dy=p.y-y,onScreen=Math.abs(dx)+Math.abs(dy)<7
  ui.target.style.left=x+'px';ui.target.style.top=y+'px'
  ui.target.toggleAttribute('data-docked',Boolean(r.rope))
  ui.direction.textContent=onScreen?'✦':'➜'
  ui.direction.style.transform=onScreen?'':'rotate('+Math.atan2(dy,dx)+'rad)'
  ui['target-name'].textContent=r.rope?'Shelter':target.name
}
function frame(t){
  const dt=previous?Math.min((t-previous)*.001,.048):1/60
  previous=t
  const axis=(a,b)=>a.some(k=>keys.has(k))-b.some(k=>keys.has(k))
  game.steer(axis(['KeyD','ArrowRight'],['KeyA','ArrowLeft'])||lx,axis(['KeyS','ArrowDown'],['KeyW','ArrowUp'])||lz)
  const count=Math.max(1,Math.ceil(dt*100))
  for(let i=0;i<count;i++)game.step(dt/count)
  view.draw(game.r,dt,false,endTime?Math.min(2.6,(t-endTime)*.001):0)
  hud(game.r);audio.tick(game.r)
  if(!ui.toast.hidden&&t>messageUntil)ui.toast.hidden=true
  requestAnimationFrame(frame)
}
async function launch(){
  try{
    view=await createWorld(ui.world)
    reset()
    ui.load.hidden=true
    requestAnimationFrame(frame)
  }catch(e){
    console.error(e)
    ui.loading.textContent='The lake could not be loaded';ui.reload.hidden=false
  }
}
launch()
