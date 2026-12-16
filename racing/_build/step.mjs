import assert from 'node:assert/strict'
import fs from 'node:fs'
import { road } from './track.js'
import { launchWindow, race } from './drive.js'
import { shiftGoal } from './race-formats.js'
import { jumps, stuntGoal, stuntRoad } from './stunt-course.js'
import { stuntRace } from './stunt-race.js'
import { ringShortcuts } from './ring-shortcuts.js'
import { arena, arenaPoint, derbyRace, knockoutGoal, repairBays } from './derby-race.js'
import { vibrationPattern } from './haptics.js'
import { lessonDuration, lessonInput, stageLesson } from './mobile-lesson.js'
import { driver } from './testdriver.js'
import { circuitClearance, roadsideTerrain } from './scenery-clearance.js'

const games=JSON.parse(fs.readFileSync(new URL('../games.json',import.meta.url)))
for(const {slug} of games){
  const config=(await import('../'+slug+'/config.js')).default
  const at=config.derby?arenaPoint:config.stunt?stuntRoad(config.length):road(config)
  const simulation=config.derby?(_config,_at,fx)=>derbyRace(fx):config.stunt?stuntRace:race
  for(const skilled of [false,true]){
    const control=driver(config,at)
    const sound=[], events=[]
    const sim=simulation(config,at,(label,type)=>{sound.push(type);events.push(label)})
    const {r}=sim
    sim.begin()
    if(config.mode===4){
      sim.pedal('press')
      for(let i=0;i<(skilled?60:15);i++)sim.step(.01)
      sim.pedal('release')
    }
    for(let i=0;i<14000&&!r.done;i++){
      if(skilled){
        const {steer,brake,handbrake,shift,boost,action}=control(r)
        sim.controls(steer,brake,handbrake,0,action)
        if(shift)sim.pedal('shift')
        if(boost)sim.boost()
      }
      sim.step(.01)
      assert.ok(Number.isFinite(r.x)&&Number.isFinite(r.yaw)&&Number.isFinite(r.v))
    }
    assert.ok(r.done,slug+' never finished')
    assert.equal(r.win,skilled,slug+' unexpected result')
    assert.equal(sound.at(-1),skilled?'win':'lose')
    assert.ok(r.elapsed>=60&&r.elapsed<=120.02,slug+' run duration '+r.elapsed)
    if(!skilled&&config.mode<4)assert.ok(sound.some(key=>['impact','stunt-crash','derby-hurt'].includes(key)))
    if(skilled&&config.mode===0)assert.ok(r.boostPasses>=1&&sound.includes('boost'))
    if(skilled&&config.mode===1){
      assert.equal(r.splits.length,3)
      assert.ok(r.splits.filter(delta=>delta<0).length>=2)
      assert.ok(Math.abs(r.splits.reduce((sum,delta)=>sum+delta,0)-r.delta)<.001)
    }
    if(skilled&&config.stunt){
      assert.ok(r.stunts>=stuntGoal&&r.rings===1)
      assert.equal(sound.filter(event=>event==='stunt-launch').length,jumps.length)
      assert.equal(r.crashes,0)
    }
    if(skilled&&config.shortcuts){
      assert.ok(r.shortcuts>0&&r.time<=config.goal)
      assert.ok(events.includes('近道通过'))
    }
    if(config.derby){
      if(skilled){
        assert.equal(r.remaining,1)
        assert.ok(r.knockouts>=knockoutGoal&&r.hp>0)
        assert.ok(sound.includes('derby-hit')&&sound.includes('derby-warn')&&events.includes('击毁对手'))
      }else assert.ok(!r.win&&r.knockouts<knockoutGoal)
    }
    if(skilled&&config.mode===4){
      assert.ok(r.cleanShifts>=shiftGoal&&r.cleanShifts<=5)
      assert.ok(r.launchHeat>=.55&&r.launchHeat<=.78)
      assert.ok(launchWindow(r.launchHeat).low<launchWindow(.25).low)
    }
    console.log(slug, skilled?'win':'loss',r.time.toFixed(2),'driven seconds',r.elapsed.toFixed(2),
      'passes',r.boostPasses??0,'splits',r.splits?.map(v=>v.toFixed(2))??[],'stunts',r.stunts??0,
      'shortcuts',r.shortcuts??0,'knockouts',r.knockouts??0,'shifts',r.cleanShifts??0)
  }
  if(config.derby){
    const collision=(heading,hp=62)=>{
      const sim=derbyRace(()=>{})
      sim.begin()
      const {r}=sim, target=r.cars[1]
      Object.assign(r,{x:0,s:0,heading:0,v:25,vs:25,vx:0})
      Object.assign(target,{x:0,s:3.02,heading,hp,v:0,vx:0,vs:0,decision:5})
      sim.controls(0,0,false,0,true)
      sim.step(.01)
      return {r,target,loss:hp-target.hp}
    }
    const flank=collision(Math.PI/2),nose=collision(Math.PI)
    assert.ok(flank.loss>nose.loss+9,'An open side takes more damage than the armoured front')
    assert.ok(flank.target.damage.some(amount=>amount>.13))
    assert.equal(flank.target.lastDamage.amount,flank.loss)
    assert.ok(flank.r.feedback.some(event=>event.kind==='contact'&&event.player&&event.ram))
    const wreck=collision(Math.PI/2,6)
    assert.ok(wreck.target.dead&&wreck.r.knockouts===1)
    assert.ok(wreck.r.feedback.some(event=>event.kind==='wreck'&&event.car===wreck.target.id&&event.player))
    const repaired=derbyRace(()=>{})
    repaired.begin()
    Object.assign(repaired.r,{x:repairBays[0].x,s:repairBays[0].s,hp:52})
    repaired.step(.01)
    assert.ok(repaired.r.hp>72&&repaired.r.pitTimes[0]>20)
    assert.equal(repaired.r.lastRepair.amount,25)
    for(const opponentScore of [1,2]){
      const timed=derbyRace(()=>{})
      timed.begin()
      Object.assign(timed.r,{time:arena.seconds-.005,knockouts:2,x:0,s:0})
      timed.r.cars[1].knockouts=opponentScore
      timed.step(.01)
      assert.equal(timed.r.win,opponentScore===1)
    }
    continue
  }
  const incomplete=simulation(config,at,()=>{})
  Object.assign(incomplete.r,{run:true,s:config.length-.01,time:76.15,v:28,
    points:config.goal,splits:config.mode===1?[.28,.29]:[]})
  if(config.stunt)incomplete.r.jump=jumps.length
  for(const [i,car] of incomplete.r.traffic.entries())car.s=config.length-120-i*12
  incomplete.step(.01)
  assert.ok(incomplete.r.done&&!incomplete.r.win,slug+' accepted a finish without its required mechanic')
  if(config.mode===0){
    const demoEvents=[]
    const demo=race(config,at,(_,event)=>demoEvents.push(event))
    stageLesson(demo.r)
    demo.begin()
    for(let i=0;i<lessonDuration*100;i++){
      const {steer,brake,handbrake}=lessonInput(demo.r,at)
      demo.controls(steer,brake,handbrake)
      demo.step(.01)
      assert.ok(!demo.r.off)
    }
    assert.equal(demo.r.hits,0)
    assert.deepEqual(demoEvents,['drift-start','drift-exit'])
    const simulation=race(config,at,()=>{})
    simulation.begin()
    Object.assign(simulation.r,{x:8.16,yaw:.43,v:37})
    simulation.controls(1,0)
    for(let i=0;i<4;i++)simulation.step(.01)
    assert.ok(simulation.r.damage[1]>.25&&simulation.r.damageLoad>.20)
    const compare=loss=>{
      const clean=race(config,at,()=>{})
      clean.begin()
      clean.r.damageLoad=loss
      Object.assign(clean.r,{s:360,v:26})
      for(let i=0;i<85;i++)clean.step(.01)
      return clean.r.v
    }
    assert.ok(compare(simulation.r.damageLoad)<compare(0)-.75)
    const pack=race(config,at,()=>{})
    pack.begin()
    pack.r.draft=1
    pack.r.x=pack.r.traffic[0].x
    pack.boost()
    assert.equal(pack.r.boost,0,'boost must wait for an open lane')
    pack.r.x=2.6
    pack.r.traffic.splice(1)
    pack.boost()
    assert.ok(pack.r.flame>.6&&pack.r.boost>0)
  }
  if(config.mode===1){
    const start=-55, end=config.length+90
    const {vertices}=roadsideTerrain(at,start,end,circuitClearance(at,start,end))
    const floor=new Map()
    for(let i=0;i<vertices.length;i+=3)
      floor.set(vertices[i]/6+':'+vertices[i+2]/6,vertices[i+1])
    let smallestGap=Infinity
    for(let distance=0;distance<=config.length;distance++){
      for(let lane=-6;lane<=6;lane+=1.5){
        const p=at(distance,lane)
        const ix=Math.floor(p.x/6), iz=Math.floor(p.z/6)
        const x=p.x/6-ix, z=p.z/6-iz
        const a=floor.get(ix+':'+iz), b=floor.get(ix+1+':'+iz)
        const c=floor.get(ix+':'+(iz+1)), d=floor.get(ix+1+':'+(iz+1))
        const groundY=x+z<=1 ? a*(1-x-z)+b*x+c*z : d*(x+z-1)+b*(1-z)+c*(1-x)
        const gap=p.y-groundY
        assert.ok(gap>.20,'Spa terrain crosses the road at '+distance+' m, lane '+lane)
        smallestGap=Math.min(smallestGap,gap)
      }
    }
    console.log('Spa minimum clearance above terrain:',smallestGap.toFixed(2)+' m')
  }
  if(config.stunt){
    const flat=simulation(config,at,()=>{})
    const simple=driver(config,at,false)
    flat.begin()
    while(!flat.r.done){
      const {steer,brake,action}=simple(flat.r)
      flat.controls(steer,brake,false,0,action)
      flat.step(.01)
    }
    assert.equal(flat.r.landed,jumps.length)
    assert.equal(flat.r.stunts,0)
    assert.equal(flat.r.win,false,'Simply landing does not earn stunts')
    const fail=simulation(config,at,()=>{})
    fail.begin()
    Object.assign(fail.r,{s:jumps[1].from-.1,jump:1,stunts:1,marks:[2,0,0,0],v:32,x:4.8})
    for(let i=0;i<500&&fail.r.crashes===0;i++)fail.step(.01)
    assert.equal(fail.r.crashes,1)
    for(let i=0;i<80;i++)fail.step(.01)
    assert.ok(!fail.r.air&&fail.r.s<jumps[1].from-65&&fail.r.stunts===1)
  }
  if(config.mode===3){
    const [bridge]=ringShortcuts(at)
    const entrance=(x,v)=>{
      const sim=race(config,at,()=>{})
      sim.begin()
      Object.assign(sim.r,{s:bridge.from-.09,x,v})
      sim.step(.01)
      return sim.r.shortcut
    }
    assert.equal(entrance(0,29),-1)
    assert.equal(entrance(bridge.offset,39),-1)
    assert.equal(entrance(bridge.offset,29),0)
    const straight=(s,x=0)=>({x,y:0,z:-s,t:0,k:0,g:0})
    const advance=(sim,steer,handbrake,steps)=>{
      sim.controls(steer,0,handbrake)
      for(let i=0;i<steps;i++)sim.step(.01)
      return {x:sim.r.x,yaw:sim.r.yaw,slide:sim.r.slide,pressure:sim.r.handbrakePressure}
    }
    const start=()=>{
      const sim=race(config,straight,()=>{})
      sim.begin()
      sim.r.v=25
      return sim
    }
    const noSteer=advance(start(),0,true,50)
    assert.equal(noSteer.x,0,'handbrake alone must not kick the car sideways')
    assert.equal(noSteer.slide,0)
    const coast=advance(start(),.6,false,50)
    assert.equal(coast.slide,0)
    for(const side of [-1,1]){
      const sim=start()
      const tap=advance(sim,side*.3,true,15)
      const hold=advance(sim,side*.3,true,35)
      assert.ok(hold.pressure>tap.pressure+.5&&side*(hold.slide-tap.slide)>.10)
      assert.ok(side*hold.x>0&&side*(hold.yaw+hold.slide)>side*hold.yaw,
        'initial turn follows the steering and the tail swings away from the turn')
      const stronger=advance(start(),side*.6,true,50)
      assert.ok(side*(stronger.slide-hold.slide)>.10)
      const countersteer=advance(sim,-side*.4,true,27)
      assert.equal(countersteer.pressure,1)
      assert.ok(Math.abs(countersteer.slide)<.04,'countersteer must reduce slip with the handbrake still held')
      const release=advance(sim,0,false,20)
      assert.equal(release.pressure,0)
      assert.ok(Math.abs(release.slide)<Math.abs(countersteer.slide))

      const k=side*.018
      const bend=(s,x=0)=>({x:(1-Math.cos(k*s))/k+x*Math.cos(k*s),y:0,
        z:-Math.sin(k*s)/k+x*Math.sin(k*s),t:k*s,k,g:0})
      const long=race(config,bend,()=>{})
      long.begin()
      Object.assign(long.r,{x:-side*2.6,yaw:-side*.028})
      long.controls(side*.32,0,true)
      for(let i=0;i<240;i++){
        long.r.v=25
        long.step(.01)
        assert.ok(side*long.r.x>-3.2&&!long.r.off,'sustained steering should keep the drift on the bend')
      }
      assert.ok(long.r.drifting&&side*long.r.slide>.20)
    }
    console.log('Handbrake input, steering angle, mirrored slip and countersteer verified')
  }
}

assert.deepEqual(vibrationPattern('impact',.85),[65,30,90])
assert.ok(vibrationPattern('drift-start'))
