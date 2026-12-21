import {createBattle,TREE_LIGHTS,cap} from './battle.js'
import {makeWorld} from './world.js'
import {createSound} from './sound.js'

const ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(o=>[o.id,o]))
const audio=createSound(),keys=new Set()
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
let stick=null,mx=0,mz=0,last=0,until=0,guardHint=-10,view
let battle=createBattle(onEvent)
const stars=Array.from({length:TREE_LIGHTS},()=>{
  const v=document.createElement('b');v.textContent='★';v.setAttribute('aria-hidden','true');ui.lights.append(v);return v
})

function notice(text,duration,danger=false){
  ui.message.hidden=false;ui.message.textContent=text;ui.message.dataset.danger=danger
  until=performance.now()+duration*1000
}
function haptic(pattern){
  if(navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))navigator.vibrate(pattern)
}
function onEvent(e){
  audio.play(e)
  if(e.kind==='strike'&&e.hit)haptic(18)
  if(e.kind==='steal'){notice('A light was stolen!',1.1,true);haptic([35,33,40])}
  if(e.kind==='returnLight')notice('Light recovered',1.25)
  if(e.kind==='bells'){notice('Christmas bell · Snow wave',1.7);haptic([27,38,39])}
  if(e.kind==='belt')notice('Side conveyor running',1.45)
  if(e.kind==='boss')notice('Here comes the Clockwork King',1.4,true)
  if(e.kind==='slamTell')notice('Step out of the ring',.94,true)
  if(e.kind==='slamImpact')haptic([40,25,28])
  if(e.kind==='slamEvade')notice('Strike while the King recovers',1.1)
  if(e.kind==='slamHit')notice('Knocked back!',.73,true)
  if(e.kind==='guard'&&e.time-guardHint>5){
    guardHint=e.time
    notice('Flank the shield or wait for a grab',1.55)
  }
  if(e.kind==='win'||e.kind==='loss')showResult()
}

function clearInput(){
  keys.clear();mx=0;mz=0
  if(stick!==null&&ui.stick.hasPointerCapture(stick))ui.stick.releasePointerCapture(stick)
  stick=null;ui.puck.style.transform=''
  battle.steer(0,0)
}

function showResult(){
  clearInput()
  const r=battle.r.result
  ui.headline.textContent=r.won?'The Tree Is Safe!':'The Tree Went Dark'
  ui['result-detail'].textContent=r.won?'The Christmas bell rings across the workshop.':r.reason==='tree'?'The toys got away with the lights. Strike while the red beam is charging.':'The King is still loose. Step out of his slam and strike as he lands.'
  ui.grade.replaceChildren(...stars.map((lit,i)=>{
    const copy=lit.cloneNode(true);copy.classList.toggle('out',i>=r.lights);return copy
  }))
  ui['report-lights'].textContent=r.lights+' / '+TREE_LIGHTS
  ui['report-kills'].textContent=r.kills
  ui['report-bells'].textContent=r.bells
  ui.result.hidden=false;ui.message.hidden=true
}
ui.retry.addEventListener('click',()=>{
  audio.start();clearInput();ui.result.hidden=true;ui.message.hidden=true
  battle=createBattle(onEvent,Math.floor(Math.random()*97));last=0;guardHint=-10
})

function strike(){
  if(!view||battle.r.result)return
  audio.start();battle.strike()
}
function aim(e){
  const b=ui.stick.getBoundingClientRect(),range=b.width*.35
  const x=(e.clientX-b.x-b.width*.5)/range,z=(e.clientY-b.y-b.height*.5)/range,d=Math.max(1,Math.hypot(x,z))
  mx=x/d;mz=z/d
  ui.puck.style.transform='translate('+mx*range+'px,'+mz*range+'px)'
  battle.steer(mx,mz)
}
ui.stick.addEventListener('pointerdown',e=>{
  if(!view||stick!==null||battle.r.result)return
  audio.start();stick=e.pointerId;ui.stick.setPointerCapture(stick);aim(e)
})
ui.stick.addEventListener('pointermove',e=>{if(e.pointerId===stick)aim(e)})
function stopStick(e){
  if(e.pointerId!==stick)return
  stick=null;mx=0;mz=0;ui.puck.style.transform='';battle.steer(0,0)
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.stick.addEventListener(name,stopStick)
ui.strike.addEventListener('pointerdown',e=>{if(e.button===0)strike()})
ui.strike.addEventListener('click',e=>{if(e.detail===0)strike()})
ui.sound.addEventListener('click',()=>{
  const muted=audio.toggle()
  ui.sound.setAttribute('aria-pressed',muted);ui.sound.setAttribute('aria-label',muted?'Unmute':'Mute')
})
window.addEventListener('keydown',e=>{
  if(!view||battle.r.result||e.target.matches('button')&&e.code==='Space')return
  if(movement.has(e.code)){
    e.preventDefault();audio.start();keys.add(e.code)
  }else if(e.code==='Space'){
    e.preventDefault();if(!e.repeat)strike()
  }
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('pointerup',e=>{if(e.isTrusted&&e.pointerType==='touch'&&view)audio.start()},true)
window.addEventListener('blur',clearInput)
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)clearInput()})

function paint(r){
  ui.lights.setAttribute('aria-valuenow',r.lights)
  for(let i=0;i<stars.length;i++)stars[i].classList.toggle('out',i>=r.lights)
  ui.boss.hidden=!r.boss||!!r.ending
  if(r.boss)ui.boss.querySelector('.track i').style.width=(100*r.boss.hp/r.boss.max)+'%'
  ui.strike.style.setProperty('--ready',(100*cap(1-r.p.cooldown/.81,0,1))+'%')
  ui.strike.dataset.pick=r.p.held??''
  ui.objective.textContent=r.ending?'Tree Secured':'Guard the Tree'
  const width=ui.game.clientWidth,height=ui.game.clientHeight
  const sides={left:null,right:null}
  if(!r.ending&&!r.result){
    for(const e of r.enemies){
      if(e.hp<=0)continue
      const point=view.screen(e.x,e.y+.65,e.z)
      if(point.x<13)sides.left=point
      else if(point.x>width-13)sides.right=point
    }
  }
  for(const k of ['left','right']){
    const marker=ui[k+'-watch'],point=sides[k]
    marker.hidden=!point
    if(point)marker.style.top=cap(point.y,height*.27,height*.78)+'px'
  }
  if(performance.now()>=until)ui.message.hidden=true
}
function frame(now){
  const dt=last?cap((now-last)/1000,0,.10):0
  last=now
  if(!document.hidden){
    if(!battle.r.result){
      const down=(a,b)=>Number(keys.has(a)||keys.has(b))
      const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
      battle.steer(stick!==null?mx:x,stick!==null?mz:z)
    }
    const parts=Math.max(1,Math.ceil(dt/.023))
    for(let i=0;i<parts;i++)battle.step(dt/parts)
    view.draw(battle.r,dt);paint(battle.r);audio.update(battle.r)
  }
  requestAnimationFrame(frame)
}
async function boot(){
  try{
    view=await makeWorld(ui.world)
    view.draw(battle.r,0);paint(battle.r)
    ui.load.hidden=true;requestAnimationFrame(frame)
  }catch(error){
    console.error(error);ui.load.replaceChildren()
    const message=document.createElement('p'),retry=document.createElement('a')
    message.textContent='The workshop failed to load. Check WebGL support and try again.'
    retry.href=location.href;retry.textContent='Reload';ui.load.append(message,retry)
  }
}
boot()
