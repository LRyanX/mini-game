import * as T from 'three'
import {worlds, position, upper, steering, followTangent, terrainHeight, flightPath, bellStar, bellThreat, clamp} from './course.js'
import {createView} from './view.js'
import {activate,setMute,tickMusic,sound} from './audio.js'

const by=id=>document.getElementById(id)
const canvas=by('world'), jumpButton=by('jump'), stick=by('stick')
const marker=by('marker'), arrow=by('arrow'), controls=by('controls')
const keys=new Set(), input={x:0,y:0}, touch={id:null,x:0,y:0,originX:0,originY:0}
const motion=new T.Vector3(), expected=new T.Vector3()
const angle=(a,b)=>Math.acos(clamp(a.dot(b),-1,1))
const gap=(world,a,b)=>angle(a,b)*world.r
let view, s, jumping=false, muted=false, last=0, messageUntil=0, nextFire=0

function say(words, duration=1.65){
  by('feedback').textContent=words
  messageUntil=s.clock+duration
}

function putOn(world, at){
  s.world=world.id
  s.n.copy(at.n)
  const first=world.id===0?(s.stage===3?world.tree:world.star):world.pads[0]
  s.f.copy(first.n)
  followTangent(s.f,s.n)
  s.facing.copy(s.f)
  s.vel.set(0,0,0);s.speed=0;s.vy=0;s.deck=false;s.ground=terrainHeight(world,s.n);s.h=s.ground
  s.pos.copy(position(world,{n:s.n,h:s.h}))
}

function reset(){
  s={
    stage:0, world:0, phase:'star', clock:0, began:false, elapsed:0, ending:0, flight:null,
    n:new T.Vector3(),pos:new T.Vector3(),f:new T.Vector3(),facing:new T.Vector3(),vel:new T.Vector3(),
    h:0, vy:0, speed:0, stride:0, step:0, ground:0,deck:false, rebound:0, invincible:0, warning:0,
    snap:true, hops:0,
  }
  nextFire=0;messageUntil=0;jumping=false
  touch.id=null;touch.x=touch.y=0;keys.clear();updateStick()
  by('results').hidden=true;by('feedback').textContent=''
  controls.hidden=false;putOn(worlds[0],worlds[0].spawn)
}

function updateStick(){
  stick.style.setProperty('--dx',touch.x*25+'px')
  stick.style.setProperty('--dy',-touch.y*25+'px')
}

function deriveInput(){
  const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  const y=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))
  input.x=clamp(x+touch.x,-1,1);input.y=clamp(y+touch.y,-1,1)
  const total=Math.hypot(input.x,input.y)
  if(total>1){input.x/=total;input.y/=total}
}

function startInput(){
  activate()
  if(s&&!s.began)s.began=true
}

const activeKeys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']
addEventListener('keydown',e=>{
  if(!activeKeys.includes(e.code)||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.target!==jumpButton)return
  e.preventDefault();startInput();keys.add(e.code)
  if(e.code==='Space'&&!e.repeat)jumping=true
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{
  keys.clear();touch.id=null;touch.x=touch.y=0;jumping=false;updateStick()
})
stick.addEventListener('pointerdown',e=>{
  if(touch.id!==null)return
  e.preventDefault();startInput()
  touch.id=e.pointerId;touch.originX=e.clientX;touch.originY=e.clientY
  stick.setPointerCapture(e.pointerId)
})
stick.addEventListener('pointermove',e=>{
  if(e.pointerId!==touch.id)return
  let x=(e.clientX-touch.originX)/32,y=(touch.originY-e.clientY)/32
  const mag=Math.hypot(x,y)
  if(mag>1){x/=mag;y/=mag}
  touch.x=x;touch.y=y;updateStick()
})
for(const event of ['pointerup','pointercancel','lostpointercapture'])
  stick.addEventListener(event,e=>{
    if(e.pointerId!==touch.id)return
    touch.id=null;touch.x=touch.y=0;updateStick()
  })
jumpButton.addEventListener('pointerdown',e=>{e.preventDefault();startInput();jumping=true})
jumpButton.addEventListener('click',e=>{if(e.detail===0){startInput();jumping=true}})
by('mute').addEventListener('click',()=>{
  activate();muted=!muted;setMute(muted)
  by('mute').textContent=muted?'♪̸':'♪'
  by('mute').setAttribute('aria-label',muted?'Unmute sound':'Mute sound')
})
by('retry').addEventListener('click',()=>{activate();reset()})

function fly(world){
  const endWorld=worlds[(world.id+1)%3]
  const at=endWorld.id===0?endWorld.landing:endWorld.spawn
  const end=position(endWorld,{n:at.n,h:.25})
  const mid=s.pos.clone().lerp(end,.50);mid.y+=25.5;mid.z+=4
  const home=endWorld.id===0
  const from=s.pos.clone()
  const path=home?new T.CatmullRomCurve3([
    from,
    from.clone().add(new T.Vector3(-18,9,8)),
    new T.Vector3(-41,42,22),
    new T.Vector3(-17,23,38),
    new T.Vector3(17,17,26),
    end,
  ],false,'centripetal'):null
  const homeUp=new T.Vector3(0,1,0)
  const pathObjects=home?[
    {t:.13,x:1.6,y:0,cloud:true}, {t:.25,x:-4.5,y:2.7},
    {t:.40,x:-2.4,y:-2.0,cloud:true}, {t:.55,x:4.6,y:-2.2},
    {t:.70,x:1.6,y:2.7,cloud:true}, {t:.84,x:0,y:.5},
  ].map(o=>{
    const right=path.getTangentAt(o.t).cross(homeUp).normalize()
    return {...o,pos:path.getPointAt(o.t).addScaledVector(right,o.x).addScaledVector(homeUp,o.y)}
  }):null
  s.flight={
    from, startN:s.n.clone(), end, mid, at, home, path, pathObjects,
    destination:endWorld, age:0, fraction:0, ice:0, slip:0,
    duration:home?30.8:Math.min(3.9,2.2+s.pos.distanceTo(end)*.021), lane:0, pitch:0,
  }
  s.phase='flight';s.hops++
  view.punch.burst(s.pos.clone().addScaledVector(s.n,1.03),s.n,29,5.2)
  sound('portal')
  say(home?'Steer the sleigh · Fly through wreaths to boost':'Wreath launch · Steer to adjust your landing',2.3)
}

function moveFlight(dt){
  const a=s.flight
  a.age+=dt
  a.ice=Math.max(0,a.ice-dt);a.slip=Math.max(0,a.slip-dt)
  a.lane=clamp(a.lane+input.x*dt*(a.home?.62:.80),-1,1)
  a.pitch=clamp(a.pitch+input.y*dt*(a.home?.77:.40),-.75,.75)
  a.fraction=Math.min(1,a.fraction+dt*(a.ice>0?.57:a.slip>0?1.58:1)/a.duration)
  const t=a.fraction
  const landing= normalOffset(a.at.n,a.lane*.26,a.pitch*.16)
  const end=a.home?a.end:position(a.destination,{n:landing,h:.5})
  s.pos.copy(a.home?a.path.getPointAt(t):flightPath(a.from,a.mid,end,t))
  if(a.home){
    const right=a.path.getTangentAt(t).cross(new T.Vector3(0,1,0)).normalize()
    const fade=Math.min(1,t*12,(1-t)*10)
    s.pos.addScaledVector(right,a.lane*8.0*fade)
    s.pos.y+=a.pitch*6.7*fade
    const above=a.destination.r+.5
    const radial=s.pos.clone().sub(a.destination.center)
    if(radial.lengthSq()<above*above)
      s.pos.copy(a.destination.center).addScaledVector(radial.normalize(),above)
    for(const object of a.pathObjects){
      if(object.hit)continue
      const elapsed=t-object.t
      if(Math.abs(elapsed)<.030&&s.pos.distanceTo(object.pos)<(object.cloud?3.9:2.65)){
        object.hit=true
        if(object.cloud){
          a.ice=1.9
          sound('bump');say('Snow clouds slow you down. Steer around them.')
          view.punch.burst(s.pos,s.n,23,4)
        }else{
          a.slip=2.5
          sound('collect');say('Wreath boost!')
          view.punch.burst(s.pos,s.n,34,5.7)
        }
      }
    }
  }
  s.n.copy(a.startN).lerp(a.home?a.at.n:landing,t).normalize()
  const delta=flightPath(a.from,a.mid,end,Math.min(1,t+.021)).sub(flightPath(a.from,a.mid,end,Math.max(0,t-.021)))
  a.direction=a.home?a.path.getTangentAt(t).normalize():delta.clone().normalize()
  if(a.home)s.n.lerp(new T.Vector3(0,1,0),.78).normalize()
  if(delta.lengthSq()>1e-5){
    followTangent(delta,s.n)
    s.f.lerp(delta,1-Math.exp(-3.1*dt)).normalize()
    s.facing.copy(s.f)
  }
  if(t===1){
    putOn(a.destination,{n:a.home?a.at.n:landing,h:0})
    s.phase=a.destination.id===0?'return':'star'
    s.flight=null
    s.invincible=1.7
    sound('land')
    view.punch.burst(s.pos,s.n,13,2.9)
  }
}

function normalOffset(n,right,forward){
  const f=upper(n)
  return n.clone().addScaledVector(new T.Vector3().crossVectors(f,n),right).addScaledVector(f,forward).normalize()
}

function nearestPad(world){
  if(s.phase!=='star')return null
  let best=null
  for(const [i,p] of (world.pads??[]).entries()){
    const d=gap(world,s.n,p.n)
    if(!best||d<best.d)best={...p,d,i}
  }
  return best
}

function getNearby(world,pad){
  if(s.phase==='wreath'&&gap(world,s.n,world.gate.n)<2.05&&s.h<2.05)return 'portal'
  if(pad&&pad.d<1.78&&s.h-s.ground<.45)return 'spring'
  return ''
}

function jump(world,pad,near){
  if(near==='portal'){fly(world);return}
  if(s.h>s.ground+.105 || s.rebound>0)return
  if(near==='spring'){
    s.vy=world.id===1?14.8:12.7
    view.globes[world.id].pads[pad.i].kick=1
    sound('spring')
    view.punch.burst(s.pos,s.n,25,4.8)
    say(world.id===1?'Gift bounce! You can steer in midair.':'Catch the moving Wish Star',1.42)
  } else{
    s.vy=7.7;sound('jump');view.punch.burst(s.pos,s.n,5,1.4)
  }
  s.h+=.022
}

function moveGround(world,dt){
  motion.copy(steering(s.n,s.f,input.x,input.y))
  const prop=motion.length(), airborne=s.h-s.ground>.075
  const v=world.id===2?5.5:5.35
  if(s.rebound<=0){
    motion.multiplyScalar(v)
    s.vel.lerp(motion,1-Math.exp(-(airborne?4.9:13)*dt))
  } else s.vel.multiplyScalar(Math.exp(-4*dt))
  s.speed=s.vel.length()
  expected.copy(s.n).addScaledVector(s.vel,dt/(world.r+s.h)).normalize()
  const obstruction=view.globes[world.id].props.find(p=>s.h<1.88&&gap(world,expected,p.n)<p.r&&expected.dot(p.n)>s.n.dot(p.n))
  if(obstruction){
    const away=s.n.clone().multiplyScalar(s.n.dot(obstruction.n)).sub(obstruction.n).normalize()
    s.vel.addScaledVector(away,Math.max(0,-s.vel.dot(away)))
    if(s.vel.lengthSq()<1.60)s.vel.crossVectors(s.n,away).multiplyScalar(1.5)
    s.n.addScaledVector(s.vel,dt/(world.r+s.h)).normalize()
  }else s.n.copy(expected)
  followTangent(s.f,s.n);followTangent(s.facing,s.n)
  s.vel.addScaledVector(s.n,-s.vel.dot(s.n))
  if(prop>.15){
    motion.normalize()
    const faceMomentum=1-Math.exp(-14*dt)
    if(s.facing.dot(motion)<-.93)s.facing.copy(motion)
    else s.facing.lerp(motion,faceMomentum)
    followTangent(s.facing,s.n)
  }
  const previous=s.h, before=s.ground
  const ground=terrainHeight(world,s.n)
  const overDeck=world.id===1&&gap(world,s.n,world.star.n)<1.62
  s.deck=overDeck&&(s.deck||s.vy<0&&previous>=4.07)
  s.ground=s.deck?4.07:ground
  if(s.vy>0||s.h>s.ground+.01||before>s.ground+.12){
    s.vy-=17.8*dt;s.h+=s.vy*dt
    if(s.h<=s.ground){
      if(s.vy<-2){
        sound('land');view.punch.burst(s.pos,s.n,s.vy<-8?15:5,2)
      }
      s.h=s.ground;s.vy=0
    }
  }else{s.h=s.ground;s.vy=0}
  s.stride+=s.speed*dt*2.9
  s.step-=dt
  if(s.step<=0&&s.speed>2.1&&s.h-s.ground<.08){
    s.step=.24;sound('step')
    if(Math.sin(s.stride)>.0)view.punch.burst(s.pos,s.n,2,1)
  }
  s.pos.copy(position(world,{n:s.n,h:s.h}))
}

function checkGoal(world,dt){
  if(s.phase==='star'){
    const target=world.id===2?bellStar(s.clock):world.star
    const dx=gap(world,s.n,target.n),dy=Math.abs(s.h+.76-target.h)
    if(dx<(world.id===2?1.45:world.id===1?1.55:1.30)&&dy<(world.id===2?1.10:1.00)){
      s.stage++;s.phase='wreath'
      view.punch.burst(position(world,target),s.n,40,5.4)
      sound('collect');say(s.stage===3?'All three stars! Bring them back to Snow Village.':'Wish Star found! The launch wreath is open.')
    }
  }
  if(world.id===2&&s.phase==='star'){
    s.warning=Math.max(0,s.warning-dt)
    s.invincible=Math.max(0,s.invincible-dt)
    for(let i=0;i<2;i++){
      const bell=bellThreat(s.clock,i)
      const d=gap(world,s.n,bell.n), h=Math.abs(s.h+.48-bell.h)
      if(d<2.85&&h<1.5&&s.warning<=0){sound('near');s.warning=.56}
      if(d<1.12&&h<.90&&s.invincible<=0){
        const away=s.n.clone().addScaledVector(bell.n,-s.n.dot(bell.n))
        s.vel.copy(away.normalize().multiplyScalar(7.2))
        s.vy=3.5;s.h+=.03;s.rebound=.46;s.invincible=1.22
        sound('bump');say('A bell knocked you back. Jump over the next one.',1.55)
        view.punch.burst(s.pos,s.n,18,4)
        break
      }
    }
  }
  if(s.phase==='return'&&gap(world,s.n,world.tree.n)<2.25){
    s.ending=.01;s.phase='ending';sound('ending')
    view.punch.burst(position(world,world.tree).addScaledVector(world.tree.n,5.1),world.tree.n,70,8.1)
    say('The Wish Stars are home!',2.1)
  }
}

function update(dt){
  if(s.began && !s.ending)s.elapsed+=dt
  s.clock+=dt
  deriveInput()
  if(s.ending){
    s.ending+=dt
    if(s.ending>nextFire&&s.ending<4.6){
      const sky=position(worlds[0],worlds[0].tree).addScaledVector(worlds[0].tree.n,7.38+s.ending*.52)
      sky.x+=Math.cos(s.ending*5)*4;sky.z+=Math.sin(s.ending*5)*2.3
      view.punch.burst(sky,worlds[0].tree.n,23,6.4)
      nextFire=s.ending+.40
    }
    if(s.ending>3.8&&by('results').hidden){
      const seconds=Math.floor(s.elapsed)
      const minutes=Math.floor(seconds/60)
      const duration=minutes?minutes+'m '+seconds%60+'s':seconds+'s'
      by('time').textContent='3 Wish Stars delivered · '+duration
      by('results').hidden=false
    }
  } else if(s.flight){
    moveFlight(dt)
  }else{
    const world=worlds[s.world]
    const pad=nearestPad(world)
    s.rebound=Math.max(0,s.rebound-dt)
    if(jumping)jump(world,pad,getNearby(world,pad))
    if(!s.flight){
      moveGround(world,dt);checkGoal(world,dt)
    }
  }
  jumping=false
}

const guide = {
  flight:'Steer in midair to pick your landing',
  return:'Bring the stars back to the Christmas tree',
  ending:'3 Wish Stars delivered',
  wreath:'Jump into the glowing wreath',
}
const starHelp=['Run to the glowing star','Bounce off a gift box to reach the platform','Dodge the bells and jump for the moving star']

function track(world){
  if(s.phase==='wreath')return {...world.gate,h:2.36,label:'Launch Wreath'}
  if(s.phase==='return')return {...world.tree,h:4.05,label:'Christmas Tree'}
  if(s.phase!=='star')return null
  const pad=nearestPad(world)
  if(pad&&pad.d>2.15&&s.h<1.0&&s.ground<1.5)return {...pad,h:.58,label:'Gift Spring'}
  return {...(world.id===2?bellStar(s.clock):world.star),label:'Wish Star'}
}

function set(id,text){const el=by(id);if(el.textContent!==text)el.textContent=text}

function updateHud(){
  const world=worlds[s.world],target=track(world)
  const hint=s.flight?.home?'Steer around clouds and fly through wreaths'
    :s.phase==='wreath'&&s.stage===3?'Jump into the wreath to return to Snow Village':guide[s.phase]??starHelp[world.id]
  set('location',s.flight?'Between Worlds':world.name)
  set('goal',hint)
  const count=by('count')
  if(count.dataset.count!==String(s.stage)){
    count.dataset.count=String(s.stage)
    count.innerHTML=Array.from({length:3},(_,i)=>i<s.stage?'<b>✦</b>':'◇').join(' ')
    count.setAttribute('aria-label',s.stage+' of 3 stars')
  }
  if(s.clock>messageUntil)set('feedback','')
  marker.hidden=!target
  if(target){
    const point=position(world,target),direction=point.clone().sub(view.camera.position)
    const forward=view.camera.getWorldDirection(new T.Vector3())
    const distance=gap(world,s.n,target.n)
    const screen=view.screen(point)
    const fits=direction.dot(forward)>0&&screen.x>32&&screen.x<view.w-32&&screen.y>118&&screen.y<view.h-142&&distance<world.r*.89
    if(fits){
      marker.style.left=screen.x+'px';marker.style.top=(screen.y-24)+'px';arrow.style.transform='none'
      set('arrow','◆');set('target',target.label)
    }else{
      const right=new T.Vector3().crossVectors(s.f,s.n), aim=target.n.clone().addScaledVector(s.n,-target.n.dot(s.n))
      const x=aim.dot(right),y=aim.dot(s.f)
      const radians=Math.atan2(x,y)
      marker.style.left=clamp(view.w*.5+Math.sin(radians)*view.w*.40,36,view.w-36)+'px'
      marker.style.top=clamp(view.h*.5-Math.cos(radians)*view.h*.33,view.h<700?104:120,view.h-150)+'px'
      arrow.style.transform='rotate('+radians+'rad)';set('arrow','▲')
      set('target',target.label+' '+Math.ceil(distance)+' m')
    }
  }
  const near=getNearby(world,nearestPad(world))
  controls.hidden=Boolean(s.ending)
  jumpButton.classList.toggle('ready',Boolean(near))
  jumpButton.hidden=Boolean(s.flight)
  const label=near==='portal'?'Launch':near==='spring'?'Bounce':'Jump'
  jumpButton.setAttribute('aria-label',label)
  jumpButton.querySelector('span').textContent=label
}

function frame(now){
  const dt=Math.min(.045,Math.max(0,(now-last)/1000))
  last=now
  update(dt);view.draw(s,dt,input);updateHud();s.snap=false
  tickMusic()
  requestAnimationFrame(frame)
}

try{
  view=await createView(canvas)
  reset()
  view.draw(s,0,input);updateHud()
  last=performance.now()
  requestAnimationFrame(frame)
}catch(e){
  console.error(e)
  by('error').hidden=false
}
