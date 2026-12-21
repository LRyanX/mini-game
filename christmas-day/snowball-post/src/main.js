import {createCourse,deliveries,clamp,LIMIT,pad,ferry,landing,doorX,gustRange,routeSigns,activeSections,crossSection} from './course.js'
import {createWorld} from './world.js'
import {makeSound} from './sound.js'

const ui=Object.fromEntries([...document.querySelectorAll('[id]')].map(o=>[o.id,o]))
const sound=makeSound(),keys=new Set()
let paintWorld,game=createCourse(onEvent),finger=null,startX=0,startY=0,x=0,z=0,last=0,hideAt=0
const postIcons=[...ui.post.children]

function notice(text,seconds=1.35,tone='cool'){
  ui.callout.hidden=false
  ui.callout.textContent=text
  ui.callout.dataset.tone=tone
  hideAt=performance.now()+seconds*1000
}
function onEvent(e){
  paintWorld?.react(e);sound.play(e)
  if(e.kind==='post'){
    notice(deliveries[e.index].name+' · '+deliveries[e.index].celebrate,1.64)
    if(navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate([16,26,16])
  }
  if(e.kind==='miss')notice('Missed the bell · Try again',1.40,'warm')
  if(e.kind==='fall')notice('Into the snow!',1.22,'warm')
  if(e.kind==='launch')notice('Over the rooftops!',1.04)
  if(e.kind==='ferry')notice('On the ferry · Line up with the exit',1.30)
  if(e.kind==='dockMiss')notice('Missed the stamp · Brake on the gold strips',1.40,'warm')
  if(e.kind==='padBlocked')notice('Drag down to hold the gold pad',1.22,'warm')
  if(e.kind==='padOpen')notice('Market gate open!',1.25)
  if(e.kind==='finale')notice('All Christmas gifts delivered!',2.28)
  if(e.kind==='win'||e.kind==='loss')showResult()
}
function format(seconds){
  const value=Math.max(0,Math.floor(seconds))
  return Math.floor(value/60)+':'+String(value%60).padStart(2,'0')
}
function showResult(){
  clear()
  const r=game.r.result
  ui.headline.textContent=r.won?'Christmas delivery complete!':'The post office is closed'
  ui.summary.textContent=r.won?'All five stops have their gifts. Christmas morning can begin!':'Look for the golden bells. Drag down to slow before turns.'
  ui.count.textContent=r.posted+' / '+deliveries.length;ui.time.textContent=format(r.time)
  ui.result.hidden=false;ui.callout.hidden=true
}
function clear(){
  keys.clear();x=0;z=0
  if(finger!==null&&ui.world.hasPointerCapture(finger))ui.world.releasePointerCapture(finger)
  finger=null
  game.steer(0,0)
}
function reset(){
  sound.enable();clear();ui.result.hidden=true;ui.callout.hidden=true
  game=createCourse(onEvent);last=0
}
ui.again.addEventListener('click',reset)
ui.sound.addEventListener('click',()=>{
  const muted=sound.toggle()
  ui.sound.setAttribute('aria-pressed',muted);ui.sound.setAttribute('aria-label',muted?'Unmute sound':'Mute sound')
})
ui.world.addEventListener('pointerdown',e=>{
  if(!paintWorld||game.r.result||finger!==null||e.button!==0)return
  sound.enable();finger=e.pointerId;startX=e.clientX;startY=e.clientY
  ui.world.setPointerCapture(finger)
})
ui.world.addEventListener('pointermove',e=>{
  if(e.pointerId!==finger)return
  x=clamp((e.clientX-startX)/59,-1,1)
  z=clamp((startY-e.clientY)/62,-1,1)
})
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.world.addEventListener(name,e=>{
  if(e.pointerId!==finger)return
  finger=null;x=0;z=0;sound.enable()
})
const accepted=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'])
window.addEventListener('keydown',e=>{
  if(!paintWorld||game.r.result||!accepted.has(e.code))return
  sound.enable();keys.add(e.code);e.preventDefault()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)clear()})
function paint(r){
  const goal=deliveries[r.posted]
  ui.goal.textContent=r.finishAt?'All gifts delivered':r.active?goal.name:'Deliver 5 gifts'
  ui.clock.textContent=format(Math.ceil(LIMIT-r.time))
  ui.post.setAttribute('aria-valuenow',r.posted)
  for(let i=0;i<postIcons.length;i++)postIcons[i].classList.toggle('done',i<r.posted)
  if(performance.now()>hideAt)ui.callout.hidden=true
  const ball=r.ball
  const approachJump=ball.on==='roof'&&ball.s>13.4&&ball.s<17.82
  const approachIce=ball.on==='river'&&ball.s>ferry.start-4.5&&ball.s<ferry.end
  const approachBridge=ball.on==='bridge'&&ball.s>40.7&&ball.s<44.85
  const approachPad=ball.on===pad.key&&!r.padOpen&&ball.s>75.1&&ball.s<pad.gate
  const approachDrop=ball.on==='drop'&&ball.s>landing.start-5.2&&ball.s<landing.end
  const approachGust=ball.on===gustRange.key&&ball.s>141.7&&ball.s<151.7
  let hint=null
  if(approachJump)hint=['Roof gap · Speed up to jump','Drag up or press ↑']
  else if(approachBridge)hint=['Drawbridge · Wait for it to lower','Cross when the lights turn green']
  else if(approachPad)hint=['Drag down to hold the gold pad','Slow down on the pad to open the gate']
  else if(approachIce)hint=['Ice ferry · Watch for an opening','Follow the ice and aim for the far bank']
  else if(approachDrop)hint=['Air transfer · Land on the gold track','Drag left in the air, then straighten out']
  else if(approachGust)hint=['Crosswind · Watch the flags','Steer gently into the wind']
  else if(goal?.mode==='dock'&&goal.s-ball.s<6.0)hint=['Delivery zone · Drag down to brake','Roll slowly over the gold strips to deliver']
  else if(goal?.mode==='sleigh'&&goal.s-ball.s<8.1)hint=['Final delivery · Aim for the moving bell','Follow the sleigh from side to side']
  const open=r.time<5.8
  ui.tilt.hidden=!r.active||open||!!hint||!!r.result
  ui.tilt.firstElementChild.style.transform='translate('+Math.round(r.inputX*20)+'px,'+Math.round(-r.inputY*20)+'px)'
  ui.guide.hidden=!(open||hint)||!!r.result
  if(!ui.guide.hidden){
    const desktop=!r.active&&matchMedia('(pointer:fine)').matches
    if(!hint)hint=['Drag to roll toward the bell',desktop?'Drag or use arrow keys · Down brakes':'Left/right to steer · Drag down to brake']
    ui.guide.firstElementChild.textContent=hint[0]
    ui.guide.lastElementChild.textContent=hint[1]
  }
  const nextFork=routeSigns[r.posted]
  const sign=nextFork&&nextFork.s-ball.s<13&&nextFork.s-ball.s>-2.3?nextFork:null
  for(const side of ['left','right']){
    const tag=ui['route-'+side]
    tag.hidden=!sign||r.result||!!r.resetAt
    if(tag.hidden)continue
    const s=sign.s+3.8,branch=activeSections(s).find(a=>a.dir===(side==='left'?-1:1))
    if(!branch){tag.hidden=true;continue}
    const track=crossSection(branch,s),pos=paintWorld.screen(track.x,track.y+.81,s)
    tag.hidden=pos.y<=122||pos.y>ui.game.clientHeight*.80
    tag.style.left=clamp(pos.x,67,ui.game.clientWidth-67)+'px';tag.style.top=pos.y+'px'
    tag.firstElementChild.textContent=sign[side+'Icon']
    tag.lastElementChild.textContent=sign[side]
  }
  const leftTag=ui['route-left'],rightTag=ui['route-right']
  if(!leftTag.hidden&&!rightTag.hidden){
    const a=leftTag.getBoundingClientRect(),b=rightTag.getBoundingClientRect()
    if(a.right+3>b.left&&a.bottom+3>b.top&&b.bottom+3>a.top)rightTag.style.top=(a.top-4)+'px'
  }
  const near=goal&&goal.s-r.ball.s>2.0&&goal.s-r.ball.s<18&&r.active&&!r.resetAt&&!r.result
  ui['goal-tag'].hidden=!near
  if(near){
    const at=paintWorld.screen(doorX(goal,r),goal.y+3.92,goal.s),w=ui.game.clientWidth,h=ui.game.clientHeight
    ui['goal-tag'].hidden=at.y<112||at.y>h*.73||at.x<29||at.x>w-29
    if(!ui['goal-tag'].hidden){
      ui['goal-tag'].style.left=at.x+'px';ui['goal-tag'].style.top=at.y+'px'
      ui['goal-tag'].lastElementChild.textContent=goal.name
      if(!ui.callout.hidden){
        const note=ui.callout.getBoundingClientRect(),tag=ui['goal-tag'].getBoundingClientRect()
        ui['goal-tag'].hidden=note.left<tag.right&&note.right>tag.left&&note.top<tag.bottom&&note.bottom>tag.top
      }
    }
  }
}
function frame(now){
  const dt=last?clamp((now-last)/1000,0,.094):0
  last=now
  if(!document.hidden){
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    const dx=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    const dy=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')
    game.steer(finger===null?dx:x,finger===null?dy:z)
    const steps=Math.max(1,Math.ceil(dt/.020))
    for(let i=0;i<steps;i++)game.step(dt/steps)
    paintWorld.draw(game.r,dt);paint(game.r);sound.music(game.r)
  }
  requestAnimationFrame(frame)
}
async function boot(){
  try{
    paintWorld=await createWorld(ui.world)
    paintWorld.draw(game.r,0);paint(game.r)
    ui.load.hidden=true;requestAnimationFrame(frame)
  }catch(e){
    console.error(e)
    ui.load.replaceChildren()
    const message=document.createElement('p'),retry=document.createElement('a')
    message.textContent='The village could not load. Check your browser’s WebGL support.'
    retry.href=location.href;retry.textContent='Reload';ui.load.append(message,retry)
  }
}
boot()
