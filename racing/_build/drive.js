import { clamp, mix } from './track.js'
import { clipEdge, driftClipGoal, driftZones, rainAt, rainDamageLimit, serviceLanes, serviceSpeed, shiftGoal, spaPaceCar, spaSectors } from './race-formats.js'
import { ringShortcuts, shortcutGateSpeed, shortcutWidth } from './ring-shortcuts.js'

const { abs, min, max, sin, cos, sign, sqrt } = Math
const presets = [
  { top: 59, grip: 18, power: 16.8, brake: 25, assist: .24 },
  { top: 70, grip: 19, power: 18.1, brake: 29, assist: .24 },
  { top: 56, grip: 15, power: 16.2, brake: 25, assist: .28 },
  { top: 48, grip: 17, power: 16.4, brake: 26, assist: .20 },
  { top: 97, grip: 16, power: 14, brake: 25, assist: .0 },
]
const grids = [
  [[10,-2.7,32],[21,2.3,34],[40,-2.2,35],[58,2.5,36],[69,-.8,39]],
  [],
  [[32,-1.4,35],[124,3.8,36],[300,-3.8,36],[521,1,35],[820,4,37],[1320,-2.8,34],[1930,2.5,34]],
  [],
  [[0,-2.3,0]],
]
export const monzaBrakePoint=460
export const shiftBand={low:.78,high:1.035}
const aLaunchRate=1.35
export const steeringGain = (mode,s) => mode === 4 && s<monzaBrakePoint ? 1.55 : 3.55
const gears = [21, 33, 46, 60, 76, 96]
const poolFractions = [
  [.10,.13,2.5], [.20,.24,-2.9], [.32,.36,2.8], [.43,.47,-2.75],
  [.55,.57,2.9], [.65,.70,-2.9], [.77,.80,2.9], [.87,.92,-2.7],
]
export const pools = length => poolFractions.map(([a,b,x]) => ({ from:a*length, to:b*length, x, width:5 }))
export function puddleLevel(s, x, patches) {
  for (const pool of patches) {
    if (s > pool.from && s < pool.to && abs(x-pool.x) < pool.width*.5) {
      return clamp(min(s-pool.from, pool.to-s)/6, 0, 1)
    }
  }
  return 0
}

export function launchWindow(heat) {
  const ideal = 1-Math.min(1,Math.abs(heat-.67)*2.3)
  return { low:.79-.11*ideal, high:.90+.065*ideal, ideal }
}

export function race(config, at, effect) {
  const {mode, length} = config
  const spec = presets[mode]
  const sprint = mode === 4
  const patches = mode === 2 ? pools(length) : []
  const pace = mode === 1 ? spaPaceCar(at, length, config.goal) : null
  const bridges=config.shortcuts?ringShortcuts(at):[]
  const r = {
    s:0, x:sprint?2.25:0, v:sprint?0:23, w:0, time:0, elapsed:0, run:false,
    done:false, points:0, slide:0, combo:0, hits:0, impact:0, gear:sprint?1:3,
    rpm:sprint?.16:.65, perfect:0, gas:0, brake:0, held:false, steer:0, handbrake:false,
    rank:grids[mode].length+1, yaw:0, wheel:0, roll:0, pitch:0, suspension:0, distance:0,
    turn:0, slip:0, wet:0, off:false, engineLoad:0, warning:false, nextTurn:0,
    limit:spec.top, lock:0, kick:0, grip:1, drifting:false, hazard:0,
    draft:0, boost:0, boostUses:0, boostPasses:0, wake:false, heat:.25, warming:false,
    ghost:pace?.sample(0), ghostWarp:0, delta:0, splitAt:0, splits:[], spray:0, waterCarry:0, chain:1,
    tyres:'slick', changes:0, fittedWet:false, rain:mode===2?rainAt(0):0, service:0, serviceMiss:false,
    passingClear:false, wakeCar:-1, clips:0, judged:driftZones.map(()=>0), zone:0,
    shortcut:-1, bridgeCursor:0, shortcuts:0, bridgeScuffed:false, bridgeMarks:bridges.map(()=>0),
    pending:0, driftDirection:0, chainUntil:0, driftSide:0, driftBoost:0, handbrakePressure:0,
    damage:[0,0,0,0], damageLoad:0, damageCorner:0, impactS:0, collisionMoment:0,
    accel:0, surge:0, flame:0, throttle:0, shiftPulse:0, cleanShifts:0,
    traffic:grids[mode].map(([s,x,speed])=>({s,x,base:x,speed,v:sprint?0:25,cool:0})),
  }
  let driftDirection = 0
  let slideTime = 0
  let driftMeter = 0
  let driftBank = 0
  let wallCooldown = 0
  let warningCooldown = 0
  let wasOff = false
  let wasWet = false
  let shiftCut = 0
  let rumbleCooldown = 0
  let brakePressure = 0
  let steerDemand = 0
  let bankSide = 0
  const cleanGears = new Set()
  let clipTime = 0
  let bankClip = -1

  function clearToPass() {
    return !r.off && !r.traffic.some(car => {
      const gap=car.s-r.s
      return gap>-4 && gap<max(15, (r.v-car.v)*1.45+12) && abs(car.x-r.x)<2.25
    })
  }

  function begin() {
    if (!sprint && !r.done) r.run = true
  }

  function boost() {
    if (mode!==0 || !r.run || r.done || r.boost>0 || r.draft<.995) return
    if (!clearToPass()) {
      effect('前方被挡 · 切到空位','warning',.52)
      return
    }
    r.boost = 2.65
    r.draft = 0
    r.boostUses++
    r.flame = 1
    for(const car of r.traffic)car.boostTarget=car.s>r.s&&car.s-r.s<68
    effect('超车加速','boost',1)
  }

  function warm(held) {
    r.warming = sprint && !r.run && !r.held && held
  }

  function controls(steer, brake, handbrake=false) {
    steerDemand = clamp(steer,-1,1)
    brakePressure = clamp(brake,0,1)
    r.handbrake = (!sprint||r.s>=monzaBrakePoint-50) && handbrake
  }

  // The sprint has a distinct clutch release and gear input.
  function pedal(action) {
    if (!sprint || r.done) return
    if (action === 'cancel' && !r.run) {
      r.warming = false
      r.held = false; r.gas = 0; r.rpm = .16
    } else if (action === 'press' && !r.run) {
      r.warming = false
      r.held = true
    } else if (action === 'release' && !r.run && r.held) {
      r.held = false; r.run = true
      const window = launchWindow(r.heat)
      r.launchHeat = r.heat
      const perfect = r.rpm >= window.low && r.rpm <= window.high
      r.v = perfect ? 6.1 + window.ideal*2.4 : 2.4
      r.perfect = Number(perfect)
      r.lock = perfect ? 0 : .34
      r.kick = perfect ? .72 : 0
      if(perfect)r.flame = .78
      if (!perfect && r.rpm > window.high) r.slip = .78
      effect(perfect ? '漂亮起步' : r.rpm > window.high ? '起步打滑' : '起步转速不足', 'launch', perfect ? 1 : .42)
    } else if (action === 'shift' && r.run && r.gear < gears.length && r.lock <= .02) {
      const perfect = r.rpm >= shiftBand.low && r.rpm <= shiftBand.high
      if (r.rpm < shiftBand.low) {
        effect('等升挡键亮绿','warning',.48)
        return
      }
      r.gear++
      r.perfect += Number(perfect)
      if(perfect){cleanGears.add(r.gear);r.cleanShifts=cleanGears.size}
      r.lock = perfect ? .10 : .29
      r.kick = perfect ? .44 : 0
      r.shiftPulse = .26
      if(perfect)r.flame = .82
      effect(perfect ? '完美升挡' : r.rpm < shiftBand.low ? '升挡过早' : '升挡过晚', 'shift', perfect ? 1 : .5)
    }
  }

  function hit(label, impact, pan, rear=false) {
    const corner=(rear?2:0)+(pan>0?1:0)
    const loss=clamp((impact-.18)*.78,.045,.63)
    r.damage[corner]=clamp(r.damage[corner]+loss,0,1)
    if(impact>.55){
      const adjacent=corner^2
      r.damage[adjacent]=min(1,r.damage[adjacent]+loss*.32)
    }
    r.damageCorner=corner
    r.impactS=r.s
    r.damageLoad=clamp(Math.max(...r.damage)*.47+r.damage.reduce((sum,value)=>sum+value,0)*.125,0,1)
    r.collisionMoment=.44
    r.driftBoost=0
    r.boost=0
    driftDirection=0
    slideTime=0
    driftMeter=0
    r.hits++
    r.impact = impact
    r.hazard = pan
    r.combo = 0
    r.chain = 1
    r.chainUntil = 0
    driftBank = 0
    clipTime = 0
    bankClip = -1
    effect(label, 'impact', impact, pan)
  }

  function planCorner() {
    r.limit = spec.top
    r.nextTurn = 0
    const maxBrake = mode === 2 ? 9 : 13
    const bridge=bridges[r.shortcut]
    for (let d = 0; d < (sprint?144:112); d += 5) {
      const s=r.s+d, path=bridge&&s<bridge.to?bridge.at:at
      const scale=path===at?1:clamp(path(s).ratio,.57,1.2)
      const curvature = sprint||bridge ? (path(s+1).t-path(s-1).t)*.5/scale : at(s).k
      const safe = sqrt((spec.grip*.79)/max(.00004,abs(curvature)) + d*2*maxBrake)
      if (safe < r.limit) {
        r.limit = safe
        r.nextTurn = curvature
      }
    }
  }

  function steerStep(dt) {
    const {v} = r
    // Use the local centreline tangent only as a coordinate frame. A heading
    // error integrates into lateral travel, including when input is released.
    const bridge=bridges[r.shortcut]
    const path=bridge?.at??at
    const ratio=bridge?clamp(path(r.s).ratio,.57,1.2):1
    const curvature = (path(r.s+1).t-path(r.s-1).t)*.5/ratio
    const cornerRate = curvature * v
    r.wet = puddleLevel(r.s,r.x,patches)*r.rain
    // A fast crossing carries water on the tyres briefly after the puddle ends.
    const fastWater = r.wet * clamp((v-24)/22,0,1)
    r.waterCarry = mix(r.waterCarry,fastWater,min(1,dt*(fastWater>r.waterCarry?3.9:1.2)))
    r.off = abs(r.x) > (bridge?shortcutWidth-.55:sprint&&r.s<monzaBrakePoint ? 4.75 : 6.30)
    const wetTyres = r.tyres==='wet'
    const rainGrip = mix(wetTyres?.92:1.14,wetTyres?1.08:.78,r.rain)
      - r.wet*(wetTyres?.18:.40) - r.waterCarry*(wetTyres?.08:.18)
    const surfaceGrip = r.off ? .56 : mode === 2 ? rainGrip : 1
    r.grip = surfaceGrip
    r.steer = steerDemand
    r.brake = mix(r.brake,brakePressure,min(1,dt*17))
    r.wheel = mix(r.wheel,steerDemand*.36,min(1,dt*19))
    const steerRate = r.wheel*steeringGain(mode,r.s)*clamp(v/13,.32,1)
    const handbrakeOn = r.handbrake && v>11 && !r.off && wallCooldown<.12
    r.handbrakePressure=clamp(r.handbrakePressure+dt*(handbrakeOn?2.4:-6.4),0,1)
    if(!handbrakeOn)driftDirection=0
    if(handbrakeOn&&driftDirection===0&&abs(steerDemand)>.12){
      driftDirection=sign(steerDemand)
      r.driftSide=driftDirection
    }

    // Positive slide means the nose is to the right of the direction of travel.
    // Steering toward the slide builds angle, while countersteer unwinds it.
    const aligned = steerDemand*driftDirection
    const rearSlip = driftDirection*(.51*max(0,aligned)+.11*min(1,max(0,aligned)*4))
    const slideTarget = rearSlip*(.37+.63*r.handbrakePressure)
    const settlingRate = !handbrakeOn ? 7.1 : aligned<-.10 ? 11.4 : 7.8
    r.slide=mix(r.slide,slideTarget,min(1,dt*settlingRate))
    const sliding=abs(r.slide)>.075
    if(sliding&&handbrakeOn&&!r.drifting)effect('','drift-start',.7)
    r.drifting=sliding&&v>11&&!r.off
    if(r.drifting&&handbrakeOn){
      slideTime+=dt
      driftMeter+=v*dt
    }

    // Front tyres act in their world-facing direction. Rotate the velocity
    // vector separately from the car body, with no extra lateral shove.
    const frontGrip=spec.grip*surfaceGrip*(1-r.brake*.23)*(1-r.damageLoad*.14)
    const maxRate=frontGrip/max(12,v)*(1-min(.16,abs(r.slide)*.23))
    const frontSteering=steerRate+r.slide*steeringGain(mode,r.s)*.12
    const correction=clamp(cornerRate*spec.assist,-maxRate*.4,maxRate*.4)
    // While the front wheels keep pointing into the bend, sustain its turning rate
    // up to the tyre limit. Countersteering immediately leaves that support.
    const followsBend=sliding&&cornerRate*driftDirection>0&&aligned>.12
    const supportedTurn=abs(cornerRate)*clamp((aligned-.12)/.18,0,1)
    const steeringResponse=followsBend
      ? driftDirection*max(driftDirection*(frontSteering+correction),supportedTurn)
      : frontSteering+correction
    const yawVelocity=clamp(steeringResponse,-maxRate*1.25,maxRate*1.25)
    r.yaw=clamp(r.yaw+(yawVelocity-cornerRate-r.yaw*2.12)*dt,-.91,.91)
    r.w=sin(r.yaw)*v
    const scrub=max(0,abs(frontSteering+correction)-maxRate)*.37
    r.slip=mix(r.slip,clamp(abs(r.slide)*2.7+scrub+r.wet*.33+(r.off?.29:0),0,1),min(1,dt*14))
    const previousX=r.x
    r.x += r.w*dt
    const barrier = bridge?shortcutWidth:8.18
    if (abs(r.x)>barrier) {
      const side = sign(r.x)
      r.x = side*barrier
      if (wallCooldown<=0 && abs(r.w)>1.15) {
        const impact = clamp(abs(r.w)/21+.31,.31,1)
        hit('撞上护墙',impact,side,r.slide*side<-.19)
        if(bridge)r.bridgeScuffed=true
        r.v *= 1-impact*.58
        r.yaw = -.18*side
        r.slide *= .25
        wallCooldown = .62
      }
      r.yaw -= side*max(0,side*r.yaw)*min(1,dt*6)
    }
    if (r.off && !wasOff && mode===1) {
      r.time += 3
      effect('越界 +3 秒','kerb',.85,sign(r.x))
    }
    if (r.wet>.32 && !wasWet) effect('积水 · 抓地下降','splash',.72,sign(r.x))
    if (!r.off && wasOff) effect('','kerb',.4,sign(previousX))
    if(!r.off&&abs(r.x)>5.68&&v>18&&rumbleCooldown===0){
      effect('','rumble',.27,sign(r.x))
      rumbleCooldown=.38
    }
    wasOff = r.off
    wasWet = r.wet > .32
    const kerb = abs(r.x)>5.63 && abs(r.x)<7.02
    r.suspension = mix(r.suspension,(kerb?.042*sin(r.distance*22):0)-r.impact*.034,min(1,dt*19))
    r.roll = mix(r.roll,clamp(yawVelocity*v*.0054,-.105,.105),min(1,dt*7))
    r.turn = yawVelocity*v
    const ds = max(0,cos(r.yaw)*r.v*dt / (ratio*clamp(1-curvature*r.x,.69,1.26)))
    r.s += ds
    r.distance += r.v*dt

    if(!handbrakeOn&&!sliding&&slideTime>0){
      if(!r.off && slideTime>=.22 && driftMeter>=3.2){
        r.driftBoost=.64
        r.flame=.86
        effect('漂移出弯加速','drift-exit',.75)
      }
      slideTime=0
      driftMeter=0
    }

    if (mode===3&&!config.shortcuts) {
      if(r.chainUntil<r.time)r.chain=1
      const angle = abs(r.slide)
      while(r.zone<driftZones.length&&r.s>=driftZones[r.zone].to)r.zone++
      const zone=driftZones[r.zone]
      const judging=zone&&r.s>=zone.from&&r.slide*zone.outside<0
      if (judging&&r.drifting&&wallCooldown<.02) {
        if(!r.combo)bankSide=r.driftSide
        r.combo+=dt
        const close=r.x*zone.outside>=clipEdge
        clipTime=close ? clipTime+dt : 0
        if(clipTime>.14&&r.judged[r.zone]!==2)bankClip=r.zone
        driftBank+=dt*(84+angle*320)*clamp(v/25,.64,1.26)*(close?1.85:1)
      }
      if(!judging||!r.drifting)clipTime=0
      if(r.off){
        driftBank=0;r.combo=0;r.chain=1;r.chainUntil=0;bankClip=-1
      }else if(r.combo>0&&!r.handbrake&&angle<.10){
        if(driftBank>=16){
          const links=r.chainUntil>=r.time&&r.driftDirection!==0&&bankSide!==r.driftDirection
          r.chain=links?min(3,r.chain+1):1
          r.chainUntil=r.time+9
          r.driftDirection=bankSide
          const score=(driftBank+(bankClip>=0?80:0))*(1+(r.chain-1)*.40)
          r.points+=score
          if(bankClip>=0){r.judged[bankClip]=2;r.clips++}
          effect((bankClip>=0?'擦线收分 +':links?'反向连漂 +':'顺利出弯 +')+Math.round(score),'bank')
        }
        driftBank=0;r.combo=0;bankClip=-1
      }
      r.pending=Math.round(driftBank)
    }
  }

  function updateFormat(dt, previousS) {
    if(config.shortcuts){
      const bridge=bridges[r.bridgeCursor]
      if(bridge&&r.shortcut>=0&&r.s>=bridge.to){
        r.x+=bridge.offset
        r.bridgeMarks[r.bridgeCursor]=r.bridgeScuffed?1:2
        if(!r.bridgeScuffed)r.shortcuts++
        effect(r.bridgeScuffed?'擦撞近道 · 未计入':'近道通过',r.bridgeScuffed?'warning':'route-clear',.85)
        r.shortcut=-1
        r.bridgeCursor++
      }else if(bridge&&r.shortcut<0&&previousS<bridge.from&&r.s>=bridge.from){
        const inLane=abs(r.x-bridge.offset)<shortcutWidth-.45
        if(inLane&&r.v<=shortcutGateSpeed&&!r.off){
          r.shortcut=r.bridgeCursor
          r.x-=bridge.offset
          r.bridgeScuffed=false
          effect('进入高架近道','route-enter',.78,bridge.side)
        }else{
          if(inLane)effect('入弯太快 · 留在主路','warning',.58,bridge.side)
          r.bridgeCursor++
        }
      }
    }
    if(pace){
      r.ghostWarp=max(0,r.ghostWarp-dt)
      const gate=spaSectors[r.splits.length]
      if(gate!==undefined&&r.s>=gate){
        const split=r.time-dt*clamp((r.s-gate)/max(.001,r.s-previousS),0,1)-pace.timeAt(gate)
        const sector=split-r.splitAt
        r.splits.push(sector)
        r.splitAt=split
        r.ghostWarp=.54
        effect('','split',sector<=0?1:.48)
      }
      r.delta=r.time-pace.timeAt(r.s)
      r.ghost=pace.sample(r.time-r.splitAt)
    }
    if(mode===2){
      r.rain=rainAt(r.s)
      const lane=serviceLanes[r.service]
      if(!lane)return
      if(r.tyres===lane.change){r.service++;return}
      if(r.s>lane.to){
        if(r.tyres!==lane.change)effect('驶过换胎区','warning',.36)
        r.service++
        r.serviceMiss=false
      }else if(r.s>=lane.from&&r.x>2.85&&r.x<5.85){
        if(r.v<=serviceSpeed&&r.tyres!==lane.change){
          r.tyres=lane.change
          if(r.tyres==='wet')r.fittedWet=true
          r.changes++
          r.service++
          r.serviceMiss=false
          effect(lane.change==='wet'?'已换雨胎':'已换干胎','service',1,.65)
        }else if(r.v>serviceSpeed&&!r.serviceMiss){
          r.serviceMiss=true
          effect('过快 · 降速才能换胎','warning',.45,.65)
        }
      }
    }
  }

  function moveOpponents(dt) {
    r.rank = 1
    let wake = false, spray = 0
    r.wakeCar=-1
    for (const [index, car] of r.traffic.entries()) {
      if (sprint&&car.s<monzaBrakePoint) {
        car.v = 103*(1-Math.exp(-r.time*.147))
      } else if(sprint){
        let cap=51.5
        for(let look=0;look<150;look+=7){
          const curve=abs(at(car.s+look).k)
          cap=min(cap,sqrt(16/max(.0001,curve)+look*27))
        }
        car.v+=clamp((cap-car.v)*2,-21,10.0)*dt
        const target=-2.78+clamp(at(car.s+12).k*82,-1.7,1.7)
        car.x=mix(car.x,target,min(1,dt*.86))
      } else {
        let cap = car.speed
        for (let d=0;d<85;d+=8) {
          const k=abs(at(car.s+d).k)
          cap=min(cap,sqrt(15/max(.0001,k)+25*d))
        }
        if(mode===2 && puddleLevel(car.s,car.x,patches)>.32)cap*=index===0?.83:.91
        car.v += clamp((cap-car.v)*2,-17,9)*dt
        const base = car.base + sin(car.s*.013+index)*.63
        const defend = mode===0 && car.s-r.s>4 && car.s-r.s<24 ? clamp((r.x-base)*.43,-1.42,1.42) : 0
        car.x = mix(car.x,base+defend,min(1,dt*1.5))
      }
      car.s += car.v*dt
      car.cool = max(0,car.cool-dt)
      const ahead=car.s-r.s, side=car.x-r.x
      if(r.boost>0&&car.boostTarget&&ahead<-2.8&&abs(side)>1.92){
        car.boostTarget=false
        r.boostPasses++
        effect('加速超车完成','bank',1,Math.sign(side))
      }
      if (ahead>0 && (mode!==2 || index===0)) r.rank++
      if(mode===0 && ahead>6 && ahead<32 && abs(side)<1.65 && !r.off){wake=true;r.wakeCar=index}
      if(mode===2 && ahead>3 && ahead<29 && abs(side)<2.2){
        const water=puddleLevel(car.s,car.x,patches)
        spray=max(spray,(1-ahead/30)*clamp(1-abs(side)/2.2,0,1)*(.34+water*.66))
      }
      if (abs(ahead)<4.1 && abs(side)<1.96 && car.cool<=0) {
        car.cool=.9
        const direction=sign(side)||1
        const magnitude=clamp(abs(r.v-car.v)/25+abs(r.w)/23+.26,.27,.94)
        r.v *= 1-magnitude*.52
        r.x=clamp(r.x-direction*.56,-8.1,8.1)
        r.yaw=clamp(r.yaw-direction*.12,-.68,.68)
        if(mode===0)r.draft*=.55
        hit('车辆碰撞',magnitude,direction,ahead<-1.25)
      }
    }
    r.wake = wake
    if (mode===0){
      if(wake&&r.boost<=0)r.draft=min(1,r.draft+dt*.54)
      r.passingClear=clearToPass()
    }
    if (mode===2) r.spray = mix(r.spray,spray*r.rain,min(1,dt*(spray>r.spray?4.5:1.2)))
  }

  function step(dt) {
    if (r.done) return
    if (!r.run) {
      if(sprint){
        r.heat=r.held?min(.68,r.heat+dt*.83):clamp(r.heat+dt*(r.warming?.34:-.033),.17,1)
      }
      if (sprint && r.held) {
        r.gas+=dt
        r.rpm=min(.87,.16+aLaunchRate*r.gas)
      } else if (sprint) {
        r.rpm = r.warming ? .68 + sin(r.heat*31)*.057 : .16
      }
      return
    }
    r.time+=dt
    r.elapsed+=dt
    r.impact=max(0,r.impact-dt*2.55)
    r.collisionMoment=max(0,r.collisionMoment-dt)
    r.driftBoost=max(0,r.driftBoost-dt)
    r.shiftPulse=max(0,r.shiftPulse-dt)
    r.flame=max(0,r.flame-dt*3.8)
    shiftCut=max(0,shiftCut-dt)
    rumbleCooldown=max(0,rumbleCooldown-dt)
    r.boost=max(0,r.boost-dt)
    wallCooldown=max(0,wallCooldown-dt)
    warningCooldown=max(0,warningCooldown-dt)
    planCorner()
    const previousS=r.s
    steerStep(dt)
    updateFormat(dt,previousS)
    r.warning=(!sprint||r.s>monzaBrakePoint-90) && r.limit+2<r.v
    if (r.warning && !r.off && r.brake<.2 && warningCooldown===0) {
      effect('','warning',.48,sign(r.nextTurn))
      warningCooldown=2.7
    }
    const grade = (bridges[r.shortcut]?.at??at)(r.s).g
    const before = r.v
    const tyreDrag = 5.4*abs(r.slide) + (r.off?10:0) + (r.wet?2*r.wet:0)
    if (sprint) {
      r.lock=max(0,r.lock-dt)
      r.kick=max(0,r.kick-dt)
      const throttle=mix(r.throttle,1-clamp(r.brake*1.55,0,1),min(1,dt*9.5))
      if(r.throttle<.43&&throttle>=.43&&r.rpm>.43)r.flame=.82
      r.throttle=throttle
      const groove = abs(r.x-2.25)
      const penalty = r.s<monzaBrakePoint ? clamp((groove-.72)*1.8,0,7) : 0
      const drive=(16.4-r.v*.157+4.6*Number(r.kick>0)+5.2*Number(r.driftBoost>0))*(1-r.damageLoad*.28)
      const acceleration = r.lock ? -.42 : drive*throttle-2.55*(1-throttle)-penalty
      r.v=clamp(r.v+(acceleration-r.brake*spec.brake*r.grip-tyreDrag-r.handbrakePressure*5.4)*dt,5,
        gears[r.gear-1]*(1-r.damageLoad*.09))
      if(r.s>monzaBrakePoint&&r.gear>1&&r.v<gears[r.gear-2]*.79){
        r.gear--
        r.shiftPulse=.16
        effect('','shift',.35)
      }
      r.rpm=max(.21,r.v/gears[r.gear-1]*1.055)
    } else {
      const recovery=(r.driftBoost>0?6.8:0)
      const torque=spec.power*(1-r.damageLoad*.29)*(shiftCut>0?.48:1)
      const acceleration=torque-r.v*.112-grade*15-tyreDrag+(r.boost>0?12.4:0)+recovery
      const brakePower = spec.brake*r.grip*r.brake + r.handbrakePressure*6.1
      r.v=clamp(r.v+(acceleration-brakePower)*dt,6,spec.top*(1-r.damageLoad*.12)+(r.boost>0?13:0))
      let gear = r.gear
      if (gear<6 && r.v>gear*10.6) gear++
      else if (gear>1 && r.v<(gear-1)*10.6-2.5) gear--
      if (gear>r.gear&&r.time>.42){
        shiftCut=.078
        r.shiftPulse=.21
        effect('','shift',.42)
      }
      r.gear=gear
      r.rpm=clamp(.35 + (r.v-(gear-1)*10.6)/16, .24,1)
    }
    const acceleration = (r.v-before)/max(.0001,dt)
    if(r.boost>0||r.driftBoost>0)r.flame=max(r.flame,.76+.16*sin(r.elapsed*52))
    if(!sprint&&acceleration>10&&r.accel<8&&r.brake<.1)r.flame=max(r.flame,.65)
    r.accel=mix(r.accel,acceleration,min(1,dt*8))
    if(acceleration>8&&sprint&&r.throttle>.81)r.flame=max(r.flame,.48)
    r.pitch=clamp(r.accel*.0064-r.impact*.048,-.14,.14)
    r.surge=mix(r.surge,clamp(r.accel/16+Number(r.boost>0)*.37+Number(r.kick>0)*.30,0,1),
      min(1,dt*7))
    r.engineLoad=(1-r.brake*.9)*clamp(.51+r.accel*.034,.12,1)*(sprint?.22+.78*r.throttle:1)
    moveOpponents(dt)
    if (r.s >= length) {
      r.time -= (r.s-length)/max(1,r.v)
      r.s = length
      r.done = true
      if(pace){r.delta=r.time-config.goal;r.splits.push(r.delta-r.splitAt)}
      r.win = [
        r.rank===1&&r.boostPasses>0,
        r.time<=config.goal&&r.splits.filter(delta=>delta<0).length>=2,
        r.time<=config.goal&&r.damageLoad<rainDamageLimit&&r.fittedWet,
        config.shortcuts?r.time<=config.goal&&r.shortcuts>0:r.points>=config.goal&&r.clips>=driftClipGoal,
        r.rank===1&&r.cleanShifts>=shiftGoal,
      ][mode]
      effect('',r.win?'win':'lose')
    }else if(r.elapsed>=120){
      r.done=true
      r.win=false
      r.timedOut=true
      effect('', 'lose')
    }
  }

  return {r, begin, controls, pedal, boost, warm, step}
}
