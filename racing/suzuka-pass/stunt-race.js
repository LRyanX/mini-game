import { clamp, mix } from './track.js'
import { deck, jumps, stuntGoal } from './stunt-course.js'

const {abs,cos,sin,sign,PI}=Math
const turn=2*PI
const level=angle=>angle-turn*Math.round(angle/turn)
const ease=(from,to,rate,dt)=>mix(from,to,1-Math.exp(-rate*dt))

export function stuntRace(config,at,effect) {
  const r={
    s:0,x:0,v:30,yaw:0,roll:0,pitch:0,wheel:0,steer:0,brake:0,slide:0,suspension:0,
    run:false,done:false,time:0,elapsed:0,distance:0,gear:3,rpm:.68,engineLoad:.6,
    slip:0,wet:0,spray:0,traffic:[],splits:[],impact:0,collisionMoment:0,hazard:0,hits:0,
    damageLoad:0,damage:[0,0,0,0],flame:0,boost:0,surge:0,shiftPulse:0,handbrakePressure:0,
    jump:0,landed:0,stunts:0,rotations:0,rings:0,crashes:0,marks:jumps.map(()=>0),
    fuel:1,air:false,airY:0,airRoll:0,airPitch:0,airTime:0,rotation:0,
    stabilizing:false,returnIn:0,limit:42,warning:false,nextTurn:0,
  }
  let wheel=0, brake=0, action=false, lateral=0, flySpeed=0, vertical=0, rollRate=0, pitchRate=0
  let rollOrigin=0, ownPitch=0, naturalPitch=0, hoopCleared=false, wallCooldown=0

  function controls(steer,stabilizer,_handbrake,_throttle,boostOrFlip=false) {
    wheel=clamp(steer,-1,1)
    brake=clamp(stabilizer,0,1)
    action=boostOrFlip
  }
  function finish() {
    r.done=true
    r.win=r.s>=config.length&&r.stunts>=stuntGoal
    r.timedOut=r.s<config.length
    effect('',r.win?'win':'lose')
  }
  function crash(reason) {
    r.returnIn=.75
    r.crashes++
    r.hits++
    r.impact=.84
    r.collisionMoment=.42
    r.boost=0
    effect(reason,'stunt-crash',.9)
  }
  function respawn(jump) {
    r.s=jump.from-99
    r.x=jump.side*.7
    r.v=31
    r.air=false
    r.yaw=r.roll=r.pitch=r.wheel=0
    r.airRoll=r.airPitch=r.rotation=0
    r.fuel=1
    lateral=0
  }
  function takeoff(jump) {
    r.s=jump.from
    r.air=true
    r.airTime=0
    r.airY=at(jump.from).y
    flySpeed=r.v*cos(r.yaw)
    lateral=clamp(lateral,-3.45,3.45)
    vertical=r.v*jump.rise+1.1
    ownPitch=rollRate=pitchRate=r.rotation=0
    rollOrigin=r.airRoll=r.roll
    naturalPitch=Math.atan2(vertical,flySpeed)
    r.airPitch=naturalPitch
    hoopCleared=false
    r.boost=0
    effect('腾空','stunt-launch',1)
  }
  function touchdown(jump) {
    const landing=deck(r.s)
    if(abs(r.x-landing.x)>landing.half-.83){crash('偏离落地区');return}
    const upright=abs(level(r.airRoll))<.63&&abs(level(ownPitch))<.64
    if(!upright){crash('车身未回正');return}
    if(abs(vertical)>26){crash('落地过重');return}
    const didStunt=r.rotation>=5.95&&(!jump.hoop||hoopCleared)
    r.air=false
    r.landed++
    r.marks[r.jump]=didStunt?2:1
    if(didStunt){
      r.stunts++
      r.rotations+=Math.max(1,Math.floor((r.rotation+.34)/turn))
    }
    if(hoopCleared)r.rings++
    r.jump++
    r.fuel=1
    r.yaw=clamp(Math.atan2(lateral,r.v),-.14,.14)
    r.roll=level(r.airRoll)*.18
    r.pitch=clamp(level(r.airPitch)*.2,-.10,.10)
    r.suspension=-.14
    r.impact=.15
    r.surge=.35
    r.airRoll=r.airPitch=0
    effect(didStunt?'特技落地':jump.hoop&&!hoopCleared?'错过空中圆环':'落地稳定 · 未翻转',
      didStunt?'stunt-score':'stunt-land',didStunt?1:.66)
  }
  function fly(dt,jump) {
    const lastS=r.s
    const lastY=r.airY
    r.airTime+=dt
    r.stabilizing=brake>.32
    if(r.stabilizing){
      rollRate=ease(rollRate,0,19,dt)
      pitchRate=ease(pitchRate,0,19,dt)
      r.airRoll-=clamp(level(r.airRoll),-dt*4.8,dt*4.8)
      ownPitch-=clamp(level(ownPitch),-dt*4.9,dt*4.9)
    }else{
      rollRate=ease(rollRate,wheel*7.9,10,dt)
      pitchRate=ease(pitchRate,action?-6.8:0,10,dt)
      r.airRoll+=rollRate*dt
      ownPitch+=pitchRate*dt
      if(abs(rollRate)>.2)r.rotation=Math.max(r.rotation,abs(r.airRoll-rollOrigin))
      if(abs(pitchRate)>.2)r.rotation=Math.max(r.rotation,abs(ownPitch))
    }
    // Lateral speed comes mostly from the run-up. A slight correction remains
    // available when the car is upright, including while lining up the hoop.
    lateral=ease(lateral,r.stabilizing?0:wheel*1.65*cos(r.airRoll),r.stabilizing?1.58:.95,dt)
    flySpeed=Math.max(12,flySpeed-dt*.66)
    vertical-=12.25*dt
    r.s+=flySpeed*dt
    r.x+=lateral*dt
    r.v=flySpeed
    r.airY+=vertical*dt
    naturalPitch=ease(naturalPitch,Math.atan2(vertical,flySpeed)*.43,4.2,dt)
    r.airPitch=ownPitch+naturalPitch
    r.yaw=ease(r.yaw,0,2.8,dt)
    if(jump.hoop&&lastS<jump.hoop.s&&r.s>=jump.hoop.s){
      const p=jump.hoop
      const centre=at(jump.from).y+p.height
      const crossing=mix(lastY,r.airY,(p.s-lastS)/(r.s-lastS))
      hoopCleared=Math.hypot(r.x-p.x,crossing+.68-centre)<p.radius-.74
      if(hoopCleared)effect('穿环成功','stunt-hoop',.89)
    }
    const road=at(r.s)
    if(r.s>=jump.to&&r.airY<=road.y&&vertical<0){
      if(lastS<jump.to&&lastY<at(jump.to).y-.35)crash('起跳距离不足')
      else touchdown(jump)
    }else if(r.airY<at(jump.to).y-12||r.s>jump.to+135)crash('未到达落台')
  }
  function drive(dt,jump) {
    const road=at(r.s)
    const lane=deck(r.s)
    const distance=jump?jump.from-r.s:Infinity
    const inBoostZone=distance>0&&distance<120
    if(action&&inBoostZone&&r.fuel>.001){
      if(r.boost===0)effect('跳台推力','boost',.72)
      r.boost=.15
      r.fuel=Math.max(0,r.fuel-dt*.92)
      r.flame=.78+.16*sin(r.time*45)
    }else r.boost=Math.max(0,r.boost-dt)
    const desiredSteer=wheel*1.36 - road.k*r.v*.55 - (r.x-lane.x)*.086
    r.yaw=clamp(ease(r.yaw,desiredSteer*.23,5.6,dt),-.32,.32)
    lateral=sin(r.yaw)*r.v
    r.x+=lateral*dt
    const limit=lane.half-.72
    if(abs(r.x-lane.x)>limit){
      const side=sign(r.x-lane.x)
      r.x=lane.x+side*limit
      if(wallCooldown===0){
        wallCooldown=.93
        r.v*=.78
        r.yaw=-side*.09
        r.hazard=side
        r.impact=.55
        r.collisionMoment=.35
        r.hits++
        effect('擦到护栏','impact',.55,side)
      }
    }
    const speedTarget=clamp(43-abs(road.k)*355,33,43)
    r.limit=speedTarget
    r.warning=abs(road.k)>.009&&r.v>speedTarget+3
    r.nextTurn=road.k
    r.v=clamp(r.v+dt*((speedTarget-r.v)*.72+(r.boost>0?12.8:0)-r.brake*23-road.g*4),8,49)
    r.roll=ease(r.roll,clamp(road.k*r.v*.13+wheel*.095,-.13,.13),7.2,dt)
    r.pitch=ease(r.pitch,-r.brake*.079,7.2,dt)
    r.s+=cos(r.yaw)*r.v*dt/clamp(1-road.k*r.x,.88,1.14)
    if(jump&&r.s>=jump.from)takeoff(jump)
  }
  function step(dt) {
    if(!r.run||r.done)return
    r.time+=dt
    r.elapsed+=dt
    if(r.elapsed>=120){finish();return}
    const jump=jumps[r.jump]
    r.impact=Math.max(0,r.impact-dt*2.7)
    r.collisionMoment=Math.max(0,r.collisionMoment-dt)
    wallCooldown=Math.max(0,wallCooldown-dt)
    if(r.returnIn>0){
      r.returnIn=Math.max(0,r.returnIn-dt)
      if(r.returnIn===0)respawn(jump)
      else{r.airY-=dt*9;r.airRoll+=dt*1.1}
      return
    }
    r.steer=wheel
    r.wheel=ease(r.wheel,r.air?0:wheel*.29,12,dt)
    r.brake=ease(r.brake,r.air?0:brake,12,dt)
    r.suspension=ease(r.suspension,0,8,dt)
    r.flame=Math.max(0,r.flame-dt*3.4)
    const speed=r.v
    if(r.air)fly(dt,jump)
    else drive(dt,jump)
    r.distance+=r.v*dt
    r.rpm=.39+(r.v%10)/16
    r.gear=clamp(Math.floor(r.v/10)+1,1,6)
    r.engineLoad=r.air?.32:clamp(.78-r.brake*.69,0,1)
    r.surge=ease(r.surge,clamp((r.v-speed)/Math.max(dt,.0001)/13,0,1),5.6,dt)
    if(r.s>=config.length&&!r.air){r.s=config.length;finish()}
  }
  return {r,controls,step,begin(){if(!r.done)r.run=true},warm(){},pedal(){}}
}
