import { clamp } from './track.js'
import { monzaBrakePoint, pools, puddleLevel, steeringGain } from './drive.js'
import { driftZones, serviceLanes } from './race-formats.js'
import { deck, jumps } from './stunt-course.js'
import { ringShortcuts } from './ring-shortcuts.js'
import { arena, dashCost, obstacles, repairBays } from './derby-race.js'

function derbyDriver() {
  let dashHeld=false
  const angle=value=>Math.atan2(Math.sin(value),Math.cos(value))
  return r=>{
    const enemies=r.cars.filter(car=>!car.dead&&car!==r)
    const cost=car=>Math.hypot(car.x-r.x,car.s-r.s)
      +Math.abs(angle(Math.atan2(car.x-r.x,car.s-r.s)-r.heading))*4+car.hp*.16
    const target=enemies.reduce((a,b)=>a&&cost(a)<cost(b)?a:b,null)
    if(!target)return {steer:0,brake:1}
    const x=target.x-r.x,s=target.s-r.s
    let gap=Math.hypot(x,s)
    const intercept=clamp(gap*.038,.2,1)
    let aim=Math.atan2(x+target.vx*intercept,s+target.vs*intercept)
    if(r.hp<69&&r.time>8&&(r.time<62||r.hp<35)){
      const bays=repairBays.filter((bay,i)=>r.time>=r.pitTimes[i])
      const distance=bay=>Math.hypot(bay.x-r.x,bay.s-r.s)
      const bay=bays.reduce((a,b)=>a&&distance(a)<distance(b)?a:b,null)
      if(bay){aim=Math.atan2(bay.x-r.x,bay.s-r.s);gap=0}
    }
    const fX=Math.sin(r.heading),fS=Math.cos(r.heading)
    for(const object of obstacles){
      const side=(object.x-r.x)*fS-(object.s-r.s)*fX
      const ahead=(object.x-r.x)*fX+(object.s-r.s)*fS
      if(ahead>0&&ahead<10.5&&Math.abs(side)<object.radius+1.67){
        aim=r.heading-Math.sign(side||1)*1.22;gap=0
      }
    }
    if(Math.hypot((r.x+fX*6)/arena.x,(r.s+fS*6)/arena.s)>.965||r.zone){
      aim=Math.atan2(-r.x,-r.s);gap=0
    }
    const error=angle(aim-r.heading)
    const action=!dashHeld&&gap>5&&gap<20&&Math.abs(error)<.264&&r.chargeMeter>=dashCost&&r.dash<=0
    dashHeld=action
    return {steer:clamp(error*1.52,-1,1),brake:clamp((Math.abs(error)-.62)*1.31,0,.9),action}
  }
}

export function driver(config, at, stuntInputs=true) {
  if(config.derby)return derbyDriver()
  const mode=config.mode
  if(config.stunt)return r=>{
    const jump=jumps[r.jump]
    if(r.air){
      const rotating=stuntInputs&&r.rotation<6.04
      const roll=r.jump%2===0
      return {steer:rotating&&roll?.97:0,brake:Number(stuntInputs&&!rotating),action:rotating&&!roll}
    }
    const lane=deck(r.s), gap=jump?jump.from-r.s:Infinity
    const target=gap<105?jump.side:lane.x
    const steepness=at(r.s).k
    const steer=((target-r.x)*.097+(r.x-lane.x)*.086+steepness*r.v*.55)/1.36
    return {steer:clamp(steer,-1,1),brake:0,action:gap<31&&r.jump===3}
  }
  const routes=config.shortcuts?ringShortcuts(at):[]
  const wetPatches=mode===2?pools(config.length):[]
  let drafting=true, passSide=0
  return r => {
    const bridge=routes[r.shortcut]
    const currentRoad=bridge?.at??at
    const curvature=(currentRoad(r.s+2).t-currentRoad(r.s-2).t)/4
      /(bridge?clamp(currentRoad(r.s).ratio,.57,1.2):1)
    let line=0
    if(mode===0||mode===2){
      let best=Infinity
      for(const lane of [-4.5,-2.25,0,2.25,4.5]){
        let cost=Math.abs(lane)*.10+Math.abs(lane-r.x)*.27
        for(const car of r.traffic){
          const gap=car.s-r.s
          if(gap>-7&&gap<45&&Math.abs(lane-car.x)<2.16)
            cost+=Math.max(0,2.2-Math.abs(lane-car.x))*(2+(48-Math.max(0,gap))/7)
        }
        if(mode===2)for(let delay=0;delay<=2;delay+=.5)
          cost+=puddleLevel(r.s+delay*r.v,lane,wetPatches)*1.3
        if(cost<best){best=cost;line=lane}
      }
    }
    let desiredSpeed=r.limit*(mode===3?.81:.91)
    const nextRoute=routes[r.bridgeCursor]
    if(config.shortcuts&&!bridge&&nextRoute&&nextRoute.from-r.s<143){
      line=nextRoute.offset
      desiredSpeed=Math.min(desiredSpeed,27+Math.max(0,nextRoute.from-r.s-28)*.22)
    }
    if(bridge)desiredSpeed=Math.min(desiredSpeed,bridge.side>0?30:37)
    if(mode===0&&drafting){
      const rival=r.traffic[0]
      if(r.draft>=.995||r.s>135||r.hits){
        drafting=false
        if(r.draft>=.995) passSide=Math.sign(rival.x)||-1
      }
      else {
        line=rival.x
        desiredSpeed=Math.min(desiredSpeed,rival.v+(rival.s-r.s-16)*.7)
      }
    }
    if(passSide){
      if(r.s>r.traffic[0].s+7||r.hits>0)passSide=0
      else line=passSide*4.9
    }
    const service=serviceLanes[r.service]
    if(mode===2&&service&&service.from-r.s<143){
      line=4.4
      desiredSpeed=Math.min(desiredSpeed,23+Math.max(0,service.from-r.s-40)*.18)
    }
    if(mode===4){
      line=r.s<monzaBrakePoint ? 2.25 : -.35*Math.sign(curvature)
      if(r.s>=monzaBrakePoint-35){
        for(let distance=0;distance<138;distance+=4){
          const preview=r.s+distance
          const sharpness=Math.abs((at(preview+1).t-at(preview-1).t)*.5)
          desiredSpeed=Math.min(desiredSpeed,Math.sqrt(12.7/Math.max(.0001,sharpness)+distance*27))
        }
      }
    }
    const zone=driftZones[r.zone]
    const handbrake=mode===3&&!config.shortcuts&&zone&&r.s>=zone.from&&r.s<zone.to-13&&Math.abs(curvature)>.0025&&r.v>17&&Math.abs(r.x)<5.5
    if(mode===3&&!config.shortcuts&&zone&&zone.from-r.s<112){
      line=zone.outside*3.25
      desiredSpeed=Math.min(desiredSpeed,34)
    }
    const target=clamp((line-r.x)*.095,-.34,.34)
    const assist=[.24,.24,.28,.20,0][mode], power=steeringGain(mode,r.s)
    let steer=clamp((curvature*r.v*(1-assist)+(target-r.yaw)*3.6+r.yaw*2.12-r.slide*power*.12)/(power*.36),-1,1)
    if(handbrake&&Math.abs(r.slide)<.16)steer=clamp(steer-zone.outside*.22,-1,1)
    const brake=mode===4&&r.s<monzaBrakePoint-35?0:clamp((r.v-desiredSpeed)*.21,0,1)
    return {steer,brake,handbrake,throttle:mode===4&&brake<.09?1:0,shift:mode===4&&r.rpm>=.88&&r.gear<6,boost:mode===0&&r.draft>=.995&&r.passingClear}
  }
}
