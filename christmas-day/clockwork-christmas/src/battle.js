export const SIZE={side:8.1,front:7.3,back:-9.1}
export const STAGE_TIME=52
export const LIMIT=105
export const TREE={x:0,y:1.46,z:-7.43}
export const TREE_LIGHTS=5
export const TREE_CHARGE=3
export const BELL_WAVE_SPEED=18
export const BELL_WAVE_RADIUS=16.4
export const ramps=[{x:-5.48,width:2.42},{x:0,width:4.64},{x:5.48,width:2.42}]
export const columns=[[-4.25,-2.70],[4.25,-2.70],[-5.7,3],[5.7,3]]
export const cap=(x,a,b)=>Math.max(a,Math.min(b,x))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const onRamp=x=>ramps.some(r=>Math.abs(x-r.x)<r.width/2)
export const level=(x,z)=>z<=-5.72?1.46:z>=-3.12||!onRamp(x)?0:cap((-3.12-z)/2.60,0,1)*1.46
const direction=(x,z)=>{const d=Math.hypot(x,z)||1;return [x/d,z/d]}
const same=(a,b)=>Math.abs(a.y-b.y)<1.05
const gateZ=-6.4
const approach=[[-5.2,5.3],[5.8,4.3]]
const secondWaves=[
  {at:14,left:'car',right:'doll'},
  {at:23,left:'doll',right:'drum'},
  {at:32,left:'drum',right:'car'},
  {at:41,left:'car',right:'drum'},
  {at:47,left:'doll',right:'car'},
]
const gifts=['snow','ribbon','star']
const hp={doll:20,car:36,drum:31,boss:166}
const speed={doll:2.03,car:2.83,drum:1.62,boss:1.80}
const wind={doll:1.85,car:1.49,drum:2.50,boss:1.64}
const threatens=e=>e.phase==='steal'||e.carrying
export const kingGuard=(e,time)=>e.type==='boss'&&e.hp>0&&e.phase!=='steal'&&e.phase!=='recover'&&!e.carrying&&e.exposedUntil<=time&&e.frozen<=time
export function guardsAgainst(e,p,time){
  if(!kingGuard(e,time))return false
  const [x,z]=direction(p.x-e.x,p.z-e.z)
  return x*Math.sin(e.guardAngle)+z*Math.cos(e.guardAngle)>.34
}

export function targetsInRange(r){
  const p=r.p,reach=p.held==='ribbon'?5.1:4.62
  return r.enemies.filter(e=>e.hp>0&&same(e,p)&&dist(e,p)<reach)
    .sort((a,b)=>Number(threatens(b))-Number(threatens(a))||dist(a,p)-dist(b,p))
}

function move(o,dx,dz,radius=.28){
  let x=cap(o.x+dx,-SIZE.side+radius,SIZE.side-radius),z=cap(o.z+dz,SIZE.back+radius,SIZE.front-radius)
  if(!onRamp(x)){
    if(o.z>-5.72&&z<-5.72)z=-5.71
    if(o.z<=-5.72&&z>-5.72)z=-5.73
  }
  for(const [a,b] of columns){
    const d=Math.hypot(x-a,z-b),need=.62+radius
    if(d<need&&d>0){
      x=a+(x-a)*need/d
      z=b+(z-b)*need/d
    }
  }
  o.x=x;o.z=z;o.y=level(x,z)
}

function follow(e,x,z,dt,mult=1){
  const [dx,dz]=direction(x-e.x,z-e.z)
  if(dx||dz)e.angle=Math.atan2(dx,dz)
  move(e,dx*speed[e.type]*mult*dt,dz*speed[e.type]*mult*dt,e.type==='boss'?.55:.29)
}

export function createBattle(emit=()=>{},seed=0){
  const p={x:0,z:2.83,y:0,angle:Math.PI,walking:false,attack:0,cooldown:0,held:null,staggerUntil:0}
  const r={p,started:false,time:0,phase:'opening',result:null,ending:0,enemies:[],effects:[],drops:[],pulseAt:0,
    lights:TREE_LIGHTS,charge:0,ward:false,bellLight:-10,bells:0,kills:0,boss:null,serial:0,bellWave:null,belt:null}
  let ix=0,iz=0,nextWave=6.2,spawns=0,formation=0,flipped=seed%2!==0
  const event=(kind,detail={})=>emit({kind,time:r.time,...detail})
  const fx=(kind,x,z,y=level(x,z),radius=1,angle=0)=>r.effects.push({kind,x,z,y,radius,angle,start:r.time,id:++r.serial})
  function begin(){
    if(r.started||r.result)return
    r.started=true;event('start')
  }
  function steer(x,z){
    ix=cap(x,-1,1);iz=cap(z,-1,1)
    if(Math.hypot(ix,iz)>.09)begin()
  }
  function spawn(type,x,z,stageLane=0){
    const e={id:++r.serial,type,x,z,y:level(x,z),max:hp[type],hp:hp[type],phase:'walk',angle:Math.PI,
      flash:0,frozen:0,stun:0,stealAt:0,carrying:false,stageLane,exposedUntil:0,retryAt:0}
    if(type==='boss'){
      e.guardAngle=Math.atan2(p.x-x,p.z-z)
      e.nextSlam=r.time+1.72
      r.boss=e;r.phase='boss';event('boss')
      fx('reveal',x,z,e.y,2.72)
    }else fx('spawn',x,z,e.y,.65)
    r.enemies.push(e)
  }
  function queuePulse(){
    if(r.pulseAt)return
    r.charge++
    if(r.charge<TREE_CHARGE)return
    r.pulseAt=r.time+.52
    event('bellReady')
  }
  function damage(e,amount,kind){
    if(e.hp<=0)return
    e.hp=Math.max(0,e.hp-amount);e.flash=r.time+.16
    if(e.hp>0)return
    r.kills++
    if(e.carrying){
      e.carrying=false
      r.lights=Math.min(TREE_LIGHTS,r.lights+1)
      fx('return',e.x,e.z,e.y,1.16);event('returnLight')
    }
    if(e.type==='boss'){
      fx('bossBreak',e.x,e.z,e.y,3.3)
      r.ending=r.time+.001
      if(kind!=='bells')r.pulseAt=r.time
      event('victory')
    }else{
      fx('break',e.x,e.z,e.y,.92)
      if(kind!=='bells'){
        fx('charge',e.x,e.z,e.y,1.1)
        queuePulse()
        if(r.kills%2===0&&r.drops.length<2){
          r.drops.push({x:e.x,z:e.z,y:e.y,id:e.id,start:r.time,kind:gifts[Math.floor(r.kills/2-1)%gifts.length]})
        }
      }
      event('pop')
    }
  }
  function disrupt(e,source,strength,duration,kind='strike'){
    e.impact={x:e.x,y:e.y,z:e.z,from:r.time,power:strength,kind}
    const [x,z]=direction(e.x-source.x,e.z-source.z)
    move(e,x*strength,z*strength,.32)
    if(e.phase==='steal'){
      e.phase=e.carrying?'escape':'walk'
      if(e.type==='drum')e.retryAt=r.time+1.3
      if(e.type==='boss')e.exposedUntil=r.time+1.48
    }
    if(e.phase==='slam'){
      e.slam=null;e.phase='recover';e.exposedUntil=r.time+1.27
    }
    e.stun=r.time+duration
  }
  function strike(){
    if(r.result||r.ending||p.cooldown>0||p.staggerUntil>r.time)return false
    begin()
    p.cooldown=.81;p.attack=r.time+.40
    const gift=p.held
    const targets=targetsInRange(r)
    const target=targets[0]
    if(target)p.angle=Math.atan2(target.x-p.x,target.z-p.z)
    const kind=gift==='snow'?'snowBurst':gift==='star'?'starBurst':'burst'
    const reach=gift==='ribbon'?2.15:1.80
    let hits=0
    if(target){
      const hit={x:target.x,y:target.y,z:target.z}
      fx('ribbon',p.x,p.z,p.y,dist(p,target),p.angle)
      for(const e of targets){
        if(e!==target&&dist(e,hit)>reach)continue
        if(guardsAgainst(e,p,r.time)){
          fx('guard',e.x,e.z,e.y,.95);event('guard')
          continue
        }
        hits++
        const strong=gift==='ribbon'
        disrupt(e,p,e.type==='boss'?.27:strong?1.46:.85,e.type==='boss'?.39:.56,kind)
        if(gift==='snow')e.frozen=r.time+(e.type==='boss'?1.52:2.35)
        damage(e,e===target?(e.type==='boss'?29:32):r.phase==='opening'?22:17,kind)
      }
      if(hits){
        p.held=null
        fx(kind,hit.x,hit.z,hit.y,reach)
      }
    }else fx('slash',p.x,p.z,p.y,1.18,p.angle)
    if(hits&&gift==='star'){
      r.ward=true
      fx('starCast',TREE.x,TREE.z,TREE.y,1.2)
    }
    event('strike',{hit:hits>0,gift:hits?gift:null})
    return true
  }
  function pulse(){
    r.pulseAt=0;r.charge=0;r.bellLight=r.time;r.bells++
    r.bellWave={from:r.time,hit:new Set()}
    fx('bells',TREE.x,TREE.z,TREE.y,BELL_WAVE_RADIUS)
    event('bells')
  }
  function advanceBellWave(){
    if(!r.bellWave)return
    const wave=r.bellWave,radius=(r.time-wave.from)*BELL_WAVE_SPEED
    for(const e of r.enemies){
      if(e.hp<=0||wave.hit.has(e.id)||dist(e,TREE)>Math.min(BELL_WAVE_RADIUS,radius)+.27)continue
      wave.hit.add(e.id)
      disrupt(e,TREE,e.type==='boss'?.51:1.38,1.14,'bells')
      e.frozen=r.time+1.21
      if(e.type==='boss')e.exposedUntil=r.time+2.15
      fx('bellHit',e.x,e.z,e.y,e.type==='boss'?1.52:.94)
      damage(e,e.type==='boss'?22:15,'bells')
    }
    if(radius>=BELL_WAVE_RADIUS)r.bellWave=null
  }
  function startSlam(e){
    const [dx,dz]=direction(p.x-e.x,p.z-e.z),travel=Math.min(2.47,dist(e,p))
    const target={x:e.x,z:e.z,y:e.y}
    for(let i=0;i<10;i++)move(target,dx*travel/10,dz*travel/10,.57)
    e.slam={from:r.time,at:r.time+1.04,x:target.x,z:target.z,y:target.y,
      originX:e.x,originY:e.y,originZ:e.z,radius:2.54}
    e.phase='slam';e.nextSlam=r.time+8.20
    e.angle=Math.atan2(dx,dz);e.guardAngle=e.angle
    event('slamTell')
  }
  function advanceSlam(e){
    const s=e.slam,t=cap((r.time-s.from-.51)/.53,0,1)
    if(t>0){
      const easeIn=t*t*(3-2*t)
      move(e,s.originX+(s.x-s.originX)*easeIn-e.x,s.originZ+(s.z-s.originZ)*easeIn-e.z,.57)
    }
    if(r.time<s.at)return
    e.slam=null;e.phase='recover';e.exposedUntil=r.time+1.68
    fx('slamImpact',s.x,s.z,s.y,s.radius,e.angle)
    if(dist(p,s)<s.radius&&same(p,s)){
      const [x,z]=direction(p.x-s.x,p.z-s.z)
      const dx=x||z?x:Math.cos(e.angle),dz=x||z?z:-Math.sin(e.angle)
      p.impact={x:p.x,y:p.y,z:p.z,from:r.time,power:1.15,kind:'slam'}
      move(p,dx*1.20,dz*1.20)
      p.staggerUntil=r.time+.66;p.cooldown=Math.max(p.cooldown,.66)
      event('slamHit')
    }else event('slamEvade')
    event('slamImpact')
  }
  function beltFactor(o){
    const belt=r.belt
    return belt&&r.time-belt.from>.50&&o.z>-5.69&&o.z<-3.12&&Math.abs(o.x-belt.x)<1.15?1.30:1
  }
  function swipeTree(e){
    if(r.lights<=0){disrupt(e,TREE,.86,1.12);return}
    if(r.ward){
      r.ward=false
      disrupt(e,TREE,1.1,1.30)
      damage(e,e.type==='boss'?22:18,'starBurst')
      fx('starBurst',TREE.x,TREE.z,TREE.y,2.06)
      event('ward')
      return
    }
    r.lights--
    e.carrying=true
    e.phase='escape'
    e.stun=r.time+.37
    fx('treeHurt',TREE.x,TREE.z,TREE.y,2.02)
    event('steal')
  }
  function startSteal(e){
    e.phase='steal';e.stealFrom=r.time;e.stealAt=r.time+wind[e.type]
    e.angle=Math.atan2(TREE.x-e.x,TREE.z-e.z)
    event(e.type==='drum'?'drumCast':'warning',{type:e.type})
  }
  function advanceEnemies(dt){
    for(const e of r.enemies){
      if(e.hp<=0||e.stun>r.time||e.frozen>r.time)continue
      if(e.phase==='slam'){advanceSlam(e);continue}
      if(e.phase==='recover'){
        if(e.exposedUntil>r.time)continue
        e.phase='walk'
      }
      if(kingGuard(e,r.time)){
        const aim=Math.atan2(p.x-e.x,p.z-e.z)-e.guardAngle
        e.guardAngle+=cap(Math.atan2(Math.sin(aim),Math.cos(aim)),-dt*1.27,dt*1.27)
      }
      if(e.phase==='steal'){
        if(r.time>=e.stealAt)swipeTree(e)
        if(r.result)return
        continue
      }
      if(e.phase==='escape'){
        if(e.z<-3.05){
          const crossing=e.stageLane||0
          const x=e.z<-5.72&&Math.abs(e.x-crossing)>.66?crossing:e.x
          follow(e,x,Math.abs(e.x-crossing)>.66&&e.z<-5.72?-6.03:-2.65,dt,.87)
          continue
        }
        if(e.type==='boss'){
          if(e.z<-1.4){follow(e,0,-1.12,dt,.87);continue}
          e.carrying=false;e.phase='walk';e.stun=r.time+.53
          continue
        }
        if(e.z<6.65){follow(e,e.type==='car'?3.4:-3.4,7.20,dt,.90);continue}
        e.escaped=true
        continue
      }
      if(e.type==='boss'&&r.time>=e.nextSlam&&same(e,p)&&dist(e,p)<5.20&&e.z>-6.0){
        startSlam(e);continue
      }
      if(e.type==='drum'&&e.stageLane){
        const post={x:e.stageLane*1.092,z:-2.49}
        if(dist(e,post)>.59)follow(e,post.x,post.z,dt)
        else if(r.time>=e.retryAt)startSteal(e)
      }else if(e.z>gateZ){
        const offset=e.stageLane
        const align=e.z>-3.14&&Math.abs(e.x-offset)>(offset?.80:1.36)
        const x=offset||(!align?cap(e.x*.83,-1.14,1.14):Math.sign(e.x)*1.16)
        follow(e,x,align?-2.42:gateZ-.35,dt,beltFactor(e))
      }else if(dist(e,TREE)>1.34)follow(e,TREE.x,TREE.z,dt)
      else{
        startSteal(e)
      }
    }
  }
  function waves(){
    if(r.time>=STAGE_TIME&&!r.boss){
      const carriers=r.enemies.filter(e=>e.carrying)
      if(carriers.length>=3)return
      for(const e of r.enemies)if(!e.carrying)fx('spawn',e.x,e.z,e.y,.65)
      r.enemies=carriers
      r.belt=null
      spawn('boss',0,1.03)
      nextWave=r.time+3.6
      return
    }
    if(r.boss){
      if(r.time<nextWave||r.enemies.length>=2)return
      spawn('drum',flipped?-4.92:4.92,-.53,flipped?-5.48:5.48)
      flipped=!flipped
      nextWave=r.time+8.4
      return
    }
    if(r.enemies.length>=3)return
    if(r.time<13){
      if(r.time<nextWave)return
      r.phase='waves'
      const [x,z]=approach[(spawns+Math.abs(seed))%2]
      spawns++
      spawn('doll',x,z)
      nextWave=r.time+5.9
      return
    }
    const group=secondWaves[formation]
    if(!group||r.time<group.at||r.enemies.length>1)return
    const sign=flipped?-1:1
    for(const [type,s] of [[group.left,-sign],[group.right,sign]]){
      const lane=s*5.48
      spawn(type,s*(type==='drum'?4.77:4.08),type==='drum'?1.1:type==='car'?1.95:3.9,lane)
      if(type==='car'&&group.at>=32)r.belt={x:lane,from:r.time}
    }
    formation++;flipped=!flipped
    if(r.belt?.from===r.time)event('belt',{x:r.belt.x})
    event('split')
  }
  function pickUp(){
    if(p.held)return
    const gift=r.drops.find(g=>same(g,p)&&dist(g,p)<1.21)
    if(!gift)return
    p.held=gift.kind
    gift.used=true
    fx('upgrade',gift.x,gift.z,gift.y,.95)
    event('gift',{gift:gift.kind})
  }
  function end(won,reason){
    r.result={won,reason,time:r.time,kills:r.kills,bells:r.bells,lights:r.lights}
    event(won?'win':'loss')
  }
  function step(dt){
    if(!r.started||r.result)return
    dt=cap(dt,0,.06);r.time+=dt
    r.effects=r.effects.filter(f=>r.time-f.start<(f.kind==='bossBreak'||f.kind==='bells'?3.5:f.kind==='slamImpact'?1.85:1.30))
    if(r.pulseAt&&r.time>=r.pulseAt)pulse()
    advanceBellWave()
    r.enemies=r.enemies.filter(e=>e.hp>0&&!e.escaped)
    if(r.ending){
      p.walking=false
      if(r.time>=r.ending+4.2)end(true)
      return
    }
    p.cooldown=Math.max(0,p.cooldown-dt)
    const input=Math.hypot(ix,iz)
    p.walking=input>.09&&p.staggerUntil<=r.time
    if(p.walking){
      const [x,z]=direction(ix,iz)
      if(p.attack<=r.time)p.angle=Math.atan2(x,z)
      const run=dt*6.1*Math.min(1,input)*beltFactor(p)
      move(p,x*run,z*run)
    }
    pickUp()
    advanceEnemies(dt)
    if(r.lights===0&&!r.enemies.some(e=>e.carrying&&!e.escaped&&e.hp>0)){end(false,'tree');return}
    r.drops=r.drops.filter(g=>!g.used&&r.time-g.start<24)
    waves()
    if(r.time>=LIMIT&&!r.ending)end(false,'time')
  }
  spawn('doll',.48,-.06)
  spawn('doll',-2.93,3.85)
  return {r,steer,strike,step}
}
