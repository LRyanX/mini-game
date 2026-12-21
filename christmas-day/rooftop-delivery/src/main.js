import {createRoute,course,seals,targetFor,goal,gust,trolleyZ,liftY,clamp,currentStop,FINALE_TIME} from './route.js'
import {createView} from './world.js'
import {sound} from './sound.js'

const $=id=>document.getElementById(id)
const ui=Object.fromEntries(['world','objective','clock','progress','audio','full','marker','marker-label','focus-tag','controls','stick','knob','magic','jump','toast','load','load-text','reload','keys','result','score','again'].map(id=>[id,$(id)]))
const signs=Object.fromEntries(Object.entries(course.forks).map(([id,bell])=>{
  const label=document.createElement('span')
  label.className='route-sign '+id;label.textContent=bell.label;label.hidden=true
  $('game').append(label);return [id,label]
}))
const audio=sound(),keys=new Set(),keyboard=matchMedia('(pointer:fine)')
const steerKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'])
const segments=Array.from({length:course.checkpoints.length-1},()=>{
  const segment=document.createElement('i');ui.progress.append(segment);return segment
})
const settled={
  bridge:'Bridge down · cross the gap',stairs:'Stairs open · jump up',
  lift:'Lift at the top · step left',parcel:'Gate open · hop over the gift',
}
let view,game,last=0,toastUntil=0,doneAt=0,lastSecond=-1,lastStage=-1,joystick=null,dx=0,dz=0,activeKey=null,audioReady=false
const hide=(el,value)=>{if(el.hidden!==value)el.hidden=value}
const clockTime=s=>Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0')
const evtTime=s=>clockTime(s)+'.'+Math.floor((s%1)*10)
function toast(message,seconds=2.1){
  ui.toast.textContent=message
  hide(ui.toast,false)
  toastUntil=performance.now()+seconds*1000
}
function haptic(pattern){
  if(navigator.userActivation?.hasBeenActive)navigator.vibrate?.(pattern)
}
function react(e){
  view?.react(e)
  audio.react(e)
  switch(e.kind){
    case 'wake':hide(ui.toast,true);haptic(25);break
    case 'settle':toast(settled[e.tag]);break
    case 'aboard':toast('Step onto the lift first');break
    case 'recall':toast('Counterweight shrunk · lift coming down');break
    case 'fall':toast('Back to the last roof',1.65);haptic([36,37,23]);break
    case 'gust':haptic(23);break
    case 'fork':hide(ui.toast,true);haptic(22);break
    case 'bell':toast('Reindeer bell found · call the trolley');break
    case 'pickup':toast('Take the gift to the lit stocking');break
    case 'stocking':toast('Gift delivered · candy-cane stairs up');haptic([28,35,23]);break
    case 'snow-key':toast('Snowflake key found · gate lifting');haptic(24);break
    case 'snow-hit':toast(e.lostKey?'Key dropped · back to the garden':'Snowball hit · back to the garden',2.25);haptic([48,35,24]);break
    case 'snow-clear':toast('Snowball garden cleared');break
    case 'roof-crack':toast('Tiles cracking · jump!',.90);haptic(18);break
    case 'roof-hit':toast(e.hazard==='ice'?'Ice hit · back to the eaves':'Bell hit · back to the roof',1.70);haptic([42,35,24]);break
    case 'trolley-hold':toast('Reindeer bell rang · trolley docked');break
    case 'deliver':hide(ui.controls,true);hide(ui.toast,true);haptic([28,35,53]);break
    case 'finish':
      doneAt=performance.now()
      {
        const result=game.r.result
        const path=result.branch==='high'?'High route':'Low route'
        const extra=result.stocked?' · Bonus gift delivered':result.bell?' · Reindeer bell found':''
        const hitCount=result.snowHits+result.roofHits
        const hits=hitCount?' · Hits '+hitCount:''
        ui.score.textContent=path+' · '+evtTime(result.time)+' · Falls '+result.falls+hits+extra
      }
      hide(ui.result,false)
      ui.again.focus({preventScroll:true})
      break
  }
}
function reset(){
  game=createRoute(react);view.reset()
  doneAt=0;lastSecond=-1;lastStage=-1;activeKey=null
  keys.clear();releaseStick()
  ui['marker-label'].textContent=''
  hide(ui.result,true);hide(ui.controls,false);hide(ui.toast,true);hide(ui.keys,!keyboard.matches)
  view.draw(game.r,1/60,true)
  paint()
}
function wake(){
  audioReady=true
  audio.unlock()
}
function releaseStick(){
  joystick=null;dx=0;dz=0
  ui.knob.style.transform=''
}
function stickMove(e){
  if(!joystick||e.pointerId!==joystick.id)return
  const x=e.clientX-joystick.x,z=e.clientY-joystick.y,n=Math.hypot(x,z),full=29
  const reach=clamp((n-3)/full),scale=n>0?reach/n:0
  dx=x*scale;dz=z*scale
  ui.knob.style.transform='translate('+dx*27+'px,'+dz*27+'px)'
}
ui.stick.addEventListener('pointerdown',e=>{
  if(joystick||e.button!==0)return
  e.preventDefault();wake();ui.stick.setPointerCapture(e.pointerId)
  const box=ui.stick.firstElementChild.getBoundingClientRect()
  joystick={id:e.pointerId,x:box.x+box.width/2,y:box.y+box.height/2}
  stickMove(e)
})
ui.stick.addEventListener('pointermove',stickMove)
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.stick.addEventListener(name,e=>{
  if(joystick?.id===e.pointerId)releaseStick()
})
function bindAction(el,action){
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0||!game)return
    e.preventDefault();wake();action()
  })
  el.addEventListener('click',e=>{
    if(e.detail===0&&game){wake();action()}
  })
}
function tryMagic(){
  const current=targetFor(game.r)
  if(current)game.magic(current)
  else toast('Move near a glowing star to cast',1.55)
}
bindAction(ui.jump,()=>game.hop())
bindAction(ui.magic,tryMagic)
bindAction(ui.marker,tryMagic)
window.addEventListener('pointerup',()=>{if(audioReady)audio.unlock()})
window.addEventListener('keydown',e=>{
  if(!game||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.target instanceof HTMLButtonElement&&e.code==='Space'&&document.activeElement===e.target)return
  if(!steerKeys.has(e.code)&&e.code!=='Space'&&e.code!=='KeyE')return
  e.preventDefault();wake();keys.add(e.code)
  if(!e.repeat&&e.code==='Space')game.hop()
  if(!e.repeat&&e.code==='KeyE')tryMagic()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{keys.clear();releaseStick()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();releaseStick();last=0}})
ui.audio.addEventListener('click',()=>{
  const muted=audio.toggle();audioReady=true
  ui.audio.toggleAttribute('data-muted',muted)
  ui.audio.setAttribute('aria-label',muted?'Unmute':'Mute')
  ui.audio.title=muted?'Unmute':'Mute'
})
hide(ui.full,!document.fullscreenEnabled)
ui.full.addEventListener('click',async()=>{
  if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
  else await document.documentElement.requestFullscreen?.().catch(()=>{})
})
document.addEventListener('fullscreenchange',()=>{
  const title=document.fullscreenElement?'Exit fullscreen':'Fullscreen'
  ui.full.title=title;ui.full.setAttribute('aria-label',title)
})
ui.again.addEventListener('click',()=>{wake();reset();ui.again.blur()})
ui.reload.addEventListener('click',()=>location.reload())
keyboard.addEventListener('change',()=>hide(ui.keys,!keyboard.matches))
function stageHint(r){
  const p=r.player
  if(r.checkpoint===2&&p.on==='lift'&&r.raise)return [[-3.54,liftY(r)+.9,-30.66],'Counterweight down · lift up']
  if(r.branch==='low'&&r.checkpoint===5&&!r.stocked){
    const where=r.carrying?course.stocking.hearth:course.stocking.gift
    return [[where[0],where[1]+1.22,where[2]],r.carrying?'Stocking':'Gift for this house']
  }
  if(r.branch==='low'&&r.checkpoint<6)return null
  if(r.checkpoint===4)return p.on==='gableTop'||p.on==='iceLip'?[[5.74,5.34,-50.35],'Jump to the next roof']:[[6.85,5.66,-46.90],'The right ledge is stable']
  if(r.checkpoint===6){
    if(r.garden.cleared)return [[course.trolley.x,course.trolley.y+1.53,trolleyZ(r)],p.on==='trolley'?'Jump off at the dock':'Board when it docks']
    const {star,gate,y}=course.garden
    if(!r.garden.hasStar)return [[star[0],y+1.15,star[2]],'Snowflake key']
    return [[gate.x,y+1.27,gate.z],'Through the ice gate']
  }
  if(r.checkpoint===7)return [[1.12,5.42,-78.04],'Jump across from the right']
  if(r.checkpoint===8&&p.on==='eaves')return [[gust.x,gust.y+1.10,gust.z],'Stand on the gold star and jump']
  if(r.checkpoint===9&&p.z< -90.8)return [[-1.88,7.72,-95.89],'Jump to the lantern roof']
  if(r.checkpoint===10&&p.z< -101.6)return [[-1.58,7.98,-107.0],'Jump to the sleigh roof']
  if(r.checkpoint===11)return [[goal[0],goal[1]+1.52,goal[2]],'Deliver the gift here']
  return null
}
function currentObjective(r){
  if(r.finishAt)return 'Gift delivered · sleigh taking off'
  if(r.checkpoint===0&&r.deploy.bridge)return 'Cross the gift bridge'
  if(r.checkpoint===1&&r.deploy.stairs)return 'Jump up the gift stairs'
  if(r.checkpoint===3&&r.choice)return r.choice==='high'?'High route · watch for gaps':'Low route · follow the lit eaves'
  if(r.branch==='low'&&r.checkpoint===5&&r.stocked)return 'Climb the candy-cane stairs'
  if(r.checkpoint===5&&r.deploy.parcel)return 'Pass through the gift arch'
  if(r.checkpoint===6&&r.garden.cleared)return 'Jump aboard when it docks'
  if(r.checkpoint===6&&r.garden.hasStar)return 'Dodge snowballs and enter the gate'
  return currentStop(r).objective
}
function place(label,coord,followEdge=false){
  if(!coord){hide(label,true);return}
  const p=view.screen(coord),limit=ui.world.clientHeight,width=ui.world.clientWidth
  const outside=p.x<0||p.x>width
  const pinned=followEdge&&outside
  if(p.z<0||p.z>=1||!pinned&&(outside||p.y<96||p.y>limit-99)){
    hide(label,true);return
  }
  const edge=label.classList.contains('route-sign')?86:69
  label.style.left=clamp(p.x,edge,width-edge)+'px'
  label.style.top=(outside?clamp(p.y,146,limit-151):p.y)+'px'
  if(outside)label.textContent=p.x<0?'← '+label.textContent:label.textContent+' →'
  hide(label,false)
}
function paint(){
  const r=game.r
  const t=Math.floor(r.result?.time??(r.finishAt?r.finishAt-FINALE_TIME:r.time))
  if(lastSecond!==t){ui.clock.textContent=clockTime(t);lastSecond=t}
  const objective=currentObjective(r)
  if(ui.objective.textContent!==objective)ui.objective.textContent=objective
  if(lastStage!==r.checkpoint){
    ui.progress.setAttribute('aria-valuenow',r.checkpoint)
    segments.forEach((segment,i)=>{
      segment.toggleAttribute('data-passed',i<r.checkpoint)
      segment.toggleAttribute('data-current',i===r.checkpoint)
    })
    lastStage=r.checkpoint
  }
  const key=r.resetAt||r.finishAt?null:targetFor(r)
  if(activeKey!==key){
    const text=key?seals[key].action:'Cast'
    ui['marker-label'].textContent=text
    ui.magic.toggleAttribute('data-ready',Boolean(key))
    ui.magic.setAttribute('aria-label',text)
    activeKey=key
  }
  const mark=key==='lift'&&r.raise?null:key==='lift'?[-3.49,liftY(r)+1.24,-30.64]:key?seals[key].look:null
  place(ui.marker,key==='bridge'?mark:null)
  for(const [id,label] of Object.entries(signs)){
    const bell=course.forks[id]
    const inView=r.checkpoint===3&&r.player.z< -34.50&&!r.finishAt&&!r.resetAt
    place(label,inView?[bell.x,course.swing.y+1.44,bell.z]:null)
    label.toggleAttribute('data-chosen',r.choice===id)
  }
  const hint=!ui.marker.hidden||r.finishAt||r.resetAt?null:stageHint(r)
  if(hint)ui['focus-tag'].textContent=hint[1]
  place(ui['focus-tag'],hint?.[0],r.checkpoint===6&&!r.garden.hasStar)
}
function frame(now){
  const dt=last?Math.min((now-last)*.001,.064):1/60
  last=now
  const axis=(a,b)=>a.some(c=>keys.has(c))-b.some(c=>keys.has(c))
  const x=axis(['KeyD','ArrowRight'],['KeyA','ArrowLeft'])||dx
  const z=axis(['KeyS','ArrowDown'],['KeyW','ArrowUp'])||dz
  game.steer(x,z)
  const n=Math.max(1,Math.ceil(dt*90))
  for(let i=0;i<n;i++)game.step(dt/n)
  const after=doneAt?Math.min(2.6,(now-doneAt)*.001):0
  view.draw(game.r,dt,false,after)
  paint()
  if(!ui.toast.hidden&&now>toastUntil)hide(ui.toast,true)
  if(audioReady)audio.tick(game.r)
  requestAnimationFrame(frame)
}
async function launch(){
  try{
    view=await createView(ui.world)
    reset()
    hide(ui.load,true)
    requestAnimationFrame(frame)
  }catch(error){
    console.error(error)
    ui['load-text'].textContent='The snowy village failed to load'
    hide(ui.reload,false)
  }
}
launch()
