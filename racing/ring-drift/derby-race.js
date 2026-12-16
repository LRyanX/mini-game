import { clamp, mix } from './track.js'

export const arena = {x:44,s:52,seconds:105,shrinkAt:61}
export const knockoutGoal=2
export const dashCost=.70
export const obstacles = [{x:-14,s:7,radius:3.1},{x:14,s:-8,radius:3.1}]
export const repairBays = [{x:-28,s:-11},{x:26,s:16}]
export const derbyCars = [
  {model:'gemera', colour:0xffad35, x:0, s:-30, heading:0, hp:100},
  {model:'cento', colour:0x46d8ed, x:-2, s:-10, heading:-.49, hp:62},
  {model:'laf', colour:0xf55447, x:13, s:25, heading:2.66, hp:71},
  {model:'gemera', colour:0xac77f1, x:-26, s:19, heading:2.06, hp:74},
  {model:'cento', colour:0x50df91, x:22, s:3, heading:-1.55, hp:67},
  {model:'laf', colour:0xe0e6ef, x:-25, s:-22, heading:1.09, hp:63},
]
export const derbyHealth=car=>clamp(car.hp/derbyCars[car.id].hp,0,1)
export function derbyCondition(car) {
  if(car.dead)return 'wrecked'
  const health=derbyHealth(car)
  return health<=.28?'critical':health<.97?'damaged':'healthy'
}

const {abs,atan2,cos,sin,hypot,PI}=Math
const turnAngle=angle=>atan2(sin(angle),cos(angle))
const ease=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-rate*dt))
export const arenaPoint=(s,x=0,y=0)=>({x,y,z:-s,t:0,g:0,k:0})
export function arenaScale(time) {
  const first=mix(1,.59,clamp((time-arena.shrinkAt)/18,0,1))
  return first-.13*clamp((time-84)/13,0,1)
}

function combatCar(spec,id) {
  return {...spec,id,v:0,vx:0,vs:0,heading:spec.heading,steer:0,wheel:0,brake:0,
    drift:0,roll:0,pitch:0,slip:0,distance:0,flame:0,dash:0,surge:0,impact:0,
    damage:[0,0,0,0],dead:false,hitWait:0,wallWait:0,
    target:-1,decision:0,charge:0,aim:0,recover:0,attackWait:2.6+id*.67,
    lastPlayerHit:-100,knockouts:0,rpm:.33,engineLoad:.5,shiftPulse:0,
  }
}

// Two small contact circles follow the length of each car. They give the
// physics a narrower side profile and keep nose and rear hits distinct.
function contact(a,b) {
  let closest=null,dist=2.29
  for(const noseA of [-1.04,1.04])for(const noseB of [-1.04,1.04]){
    const ax=a.x+sin(a.heading)*noseA, as=a.s+cos(a.heading)*noseA
    const bx=b.x+sin(b.heading)*noseB, bs=b.s+cos(b.heading)*noseB
    const dx=bx-ax, ds=bs-as, length=hypot(dx,ds)
    if(length<dist){
      dist=length
      const axis=length>.01?atan2(dx,ds):atan2(b.x-a.x,b.s-a.s)
      closest={x:(ax+bx)*.5,s:(as+bs)*.5,nx:sin(axis),ns:cos(axis),depth:2.29-length,
        noseA,noseB}
    }
  }
  return closest
}

function part(d,angle) {
  const along=cos(angle-d.heading)
  return {armour:along>.49?.65:along<-.49?1.25:1.13,front:along>.49}
}

export function derbyRace(effect) {
  const cars=derbyCars.map(combatCar)
  const r=cars[0]
  Object.assign(r,{time:0,elapsed:0,run:false,done:false,win:false,timedOut:false,
    yaw:r.heading,slide:0,gas:0,heat:0,gear:1,wet:0,spray:0,suspension:0,lock:0,
    integrity:1,damageLoad:0,boost:0,chargeMeter:1,collisionMoment:0,hazard:0,slip:0,
    knockouts:0,remaining:cars.length,threat:-1,threatAngle:0,hitTotal:0,cars,
    traffic:cars.slice(1),feedback:[],lastHit:null,lastRepair:null,pitTimes:repairBays.map(()=>0),
    zone:false,repairCount:0,timeout:arena.seconds,outcome:'',
  })
  let steering=0,braking=0,wantDash=false,lastDash=false,warnWait=0,feedbackSerial=0
  const pairWait=new Map()

  function controls(steer,brake,_drift,_throttle,dash=false) {
    steering=clamp(steer,-1,1);braking=clamp(brake,0,1)
    wantDash=dash
    if(!r.run||r.done)lastDash=dash&&!r.run
  }

  function finish(win,outcome) {
    r.done=true;r.win=win;r.outcome=outcome;r.timedOut=outcome==='time'
    effect('',win?'win':'lose')
  }

  function feedback(kind,detail) {
    const event={kind,time:r.time,serial:++feedbackSerial,...detail}
    r.feedback.push(event)
    if(r.feedback.length>64)r.feedback.shift()
    return event
  }
  function audible(point,kind,power) {
    const dx=point.x-r.x, ds=point.s-r.s
    const distance=hypot(dx,ds)
    const falloff=1-distance/47
    if(falloff<=0)return
    const side=(dx*cos(r.heading)-ds*sin(r.heading))/Math.max(9,distance)
    effect('',kind,clamp(power*falloff,.08,1),clamp(side,-1,1))
  }

  function damage(car,amount,angle,by,point,cause='impact') {
    if(car.dead||amount<.38)return
    const before=car.hp
    car.hp=Math.max(0,car.hp-amount)
    const side=sin(angle-car.heading)
    const corner=(cos(angle-car.heading)<0?2:0)+(side>=0?1:0)
    car.damage[corner]=clamp(car.damage[corner]+amount*.034,0,1)
    if(amount>20)car.damage[corner^1]=clamp(car.damage[corner^1]+amount*.0075,0,1)
    car.impact=clamp(amount*.035,0,1)
    const hit=feedback('damage',{car:car.id,amount:before-car.hp,corner,power:car.impact,
      x:point.x,s:point.s,angle,player:by===r,cause})
    car.lastDamage=hit
    if(by===r&&car!==r){
      car.lastPlayerHit=r.time
      r.hitTotal+=amount
    }
    if(car===r){
      r.collisionMoment=clamp(amount*.024,.11,.51)
      r.hazard=side>=0?1:-1
      r.lastHit=hit
      if(amount>4.5)effect('',cause==='zone'?'derby-zone':'derby-hurt',clamp(amount*.038,.29,.95),side)
    }
    if(car.hp>0)return
    car.dead=true;car.dash=car.charge=0;car.hitWait=.42
    const finisher=by??(r.time-car.lastPlayerHit<4.1?r:null)
    if(finisher&&finisher!==car)finisher.knockouts++
    if(car===r||finisher===r)effect(car===r?'车体报废':'击毁对手','derby-wreck',1,side)
    else audible(point,'derby-distant-wreck',.78)
    feedback('wreck',{car:car.id,x:car.x,s:car.s,angle,power:1,player:finisher===r})
  }

  function move(car,steer,brake,target,dt) {
    car.impact=Math.max(0,car.impact-dt*3.5)
    car.hitWait=Math.max(0,car.hitWait-dt)
    car.wallWait=Math.max(0,car.wallWait-dt)
    car.dash=Math.max(0,car.dash-dt)
    car.brake=ease(car.brake,brake,10,dt)
    const mobility=car.dead?0:(.75+Math.min(1,car.hp/derbyCars[car.id].hp)*.25)
    const speed=hypot(car.vx,car.vs)
    const turn=steer*(car.charge>0?.64:1)*(1.82+brake*.77)*clamp(speed/5.4,.59,1)*(1-(car.dash>0?.24:0))
    car.heading=turnAngle(car.heading+turn*dt*(car.dead?.22:1))
    const fX=sin(car.heading),fS=cos(car.heading)
    const rX=fS,rS=-fX
    const forward=fX*car.vx+fS*car.vs
    const lateral=rX*car.vx+rS*car.vs
    const drive=car.dead?0:target*mobility
    const nextForward=ease(forward,drive,car.dead?1.9:car.hitWait>0?2.0:car.dash>0?4.2:2.5,dt)
    const nextLateral=ease(lateral,0,car.dead?2.8:car.hitWait>0?1.93:brake>.55?3.3:5.2,dt)
    car.vx=fX*nextForward+rX*nextLateral
    car.vs=fS*nextForward+rS*nextLateral
    car.x+=car.vx*dt;car.s+=car.vs*dt
    car.v=hypot(car.vx,car.vs)
    car.distance+=car.v*dt
    car.wheel=ease(car.wheel,steer*.36,12,dt)
    car.roll=ease(car.roll,car.dead?0:clamp(-turn*speed*.007,-.12,.12),8,dt)
    car.pitch=ease(car.pitch,car.brake*-.079-car.impact*.05,7,dt)
    car.slip=clamp(abs(nextLateral)*.15+brake*speed*.022,0,1)
    car.surge=ease(car.surge,clamp((car.v-speed)/Math.max(dt,.001)/15,0,1),5,dt)
    car.flame=car.dash>0?.77+sin(r.time*60)*.14:Math.max(0,car.flame-dt*4)
    car.rpm=clamp(.28+car.v*.03,0,1)
    car.engineLoad=car.dead?0:clamp(.67-brake*.53+car.dash*.24,.16,1)
  }

  function touchWall(car,nx,ns) {
    const along=car.vx*nx+car.vs*ns
    if(along<=0)return
    car.vx-=nx*along*1.50;car.vs-=ns*along*1.50
    car.hitWait=.32
    // Give a trapped car a way back off the rail even at low speed.
    const inward=atan2(-nx,-ns)
    const turn=turnAngle(inward-car.heading)
    car.heading=turnAngle(car.heading+Math.sign(turn||1)*clamp(abs(turn)*.45,.13,.96))
    if(along<4||car.wallWait>0||car.dead)return
    car.wallWait=.80
    const loss=clamp((along-3)*.84,0,11.8)
    const point={x:car.x+nx,s:car.s+ns}
    const power=clamp(.24+along*.026,.34,.92)
    feedback('rail',{...point,car:car.id,angle:atan2(nx,ns),power})
    audible(point,'derby-scrape',power)
    damage(car,loss,atan2(nx,ns),null,point,'rail')
  }

  function confine(car) {
    const ax=arena.x-1.55,az=arena.s-1.55
    const margin=hypot(car.x/ax,car.s/az)
    if(margin>1){
      car.x/=margin;car.s/=margin
      const nx=car.x/(ax*ax), ns=car.s/(az*az), n=hypot(nx,ns)
      touchWall(car,nx/n,ns/n)
    }
    for(const object of obstacles){
      const dx=object.x-car.x,ds=object.s-car.s,d=hypot(dx,ds)
      const stop=object.radius+1.09+abs(sin(atan2(dx,ds)-car.heading+PI*.5))*.68
      if(d>=stop||d<.01)continue
      const nx=dx/d,ns=ds/d
      car.x=object.x-nx*stop;car.s=object.s-ns*stop
      touchWall(car,nx,ns)
    }
  }

  function collide(a,b,i,j) {
    if(a.dead&&b.dead)return
    const hit=contact(a,b)
    if(!hit)return
    const {nx,ns,depth,noseA,noseB}=hit
    const weightA=a.dead?.23:b.dead?.87:.5, weightB=1-weightA
    a.x-=nx*depth*weightA;a.s-=ns*depth*weightA
    b.x+=nx*depth*weightB;b.s+=ns*depth*weightB
    const relative=(a.vx-b.vx)*nx+(a.vs-b.vs)*ns
    if(relative<=0)return
    const push=relative*1.21
    a.vx-=nx*push*weightA;a.vs-=ns*push*weightA
    b.vx+=nx*push*weightB;b.vs+=ns*push*weightB
    if(relative<3.55)return
    const key=i*8+j
    if((pairWait.get(key)??0)>r.time)return
    pairWait.set(key,r.time+.44)
    const angle=atan2(nx,ns)
    a.heading=turnAngle(a.heading+sin(angle-a.heading)*noseA*relative*.012)
    b.heading=turnAngle(b.heading+sin(angle+PI-b.heading)*noseB*relative*.012)
    a.hitWait=b.hitWait=.27
    const aStrike=Math.max(0,a.vx*nx+a.vs*ns+push*weightA)
    const bStrike=Math.max(0,-b.vx*nx-b.vs*ns+push*weightB)
    const total=Math.max(.01,aStrike+bStrike)
    const aPart=part(a,angle), bPart=part(b,angle+PI)
    const force=clamp((relative-2.7)*1.28,1.4,26)
    const initialFactor=r.time<9?.77:1
    const aDash=a.dash>0&&aPart.front, bDash=b.dash>0&&bPart.front
    const aDamage=force*aPart.armour*(.36+1.26*bStrike/total)*(bDash?1.45:1)*(aDash?.56:1)
    const bDamage=force*bPart.armour*(.36+1.26*aStrike/total)*(aDash?1.62:1)*(bDash?.56:1)
    const power=clamp(relative/21,.30,1)
    const involvesPlayer=a===r||b===r
    feedback('contact',{x:hit.x,s:hit.s,angle,power,player:involvesPlayer,ram:aDash||bDash})
    audible(hit,'derby-metal',power)
    damage(a,aDamage*(a===r?.69:initialFactor),angle,b,hit)
    damage(b,bDamage*(b===r?.69:initialFactor),angle+PI,a,hit)
    if(aDash||bDash){
      if(aDash)a.dash=Math.min(a.dash,.23)
      if(bDash)b.dash=Math.min(b.dash,.23)
    }
    if(!a.dead&&!b.dead){
      const involved=a===r||b===r
      const delivered=a===r?bDamage:aDamage
      if(involved&&delivered>11&&(a===r?aStrike>1.5:bStrike>1.5))
        effect('', 'derby-hit',clamp(delivered/38,.43,1))
    }
  }

  function pickTarget(car) {
    let target=null, best=Infinity
    for(const other of cars){
      if(other===car||other.dead)continue
      const gap=hypot(other.x-car.x,other.s-car.s)
      const defend=other===r?(r.time<9?7:car.id%2?1:-4):0
      const offset=abs(turnAngle(atan2(other.x-car.x,other.s-car.s)-car.heading))*3.3
      const cost=gap+defend+offset-(other.hp<23?5:0)
      if(cost<best){best=cost;target=other}
    }
    return target??r
  }

  function bot(car,dt) {
    car.attackWait=Math.max(0,car.attackWait-dt)
    car.recover=Math.max(0,car.recover-dt)
    car.decision-=dt
    if(car.dead){move(car,0,0,0,dt);return}
    const duel=r.remaining===2
    if(car.decision<=0||cars[car.target]?.dead){
      car.decision=.63+car.id*.091
      if(car.charge<=0&&car.dash<=0)car.target=pickTarget(car).id
    }
    const target=cars[car.target]??r
    const dx=target.x-car.x, ds=target.s-car.s, gap=hypot(dx,ds)
    const forecast=clamp(gap*.019,.18,.65)
    const oldCharge=car.charge
    car.charge=Math.max(0,car.charge-dt)
    if(oldCharge>0&&car.charge===0){
      car.dash=1.13
      if(car.target===0&&gap<29)effect('','derby-charge',.50,sin(atan2(-dx,-ds)-r.heading))
    }
    let aim=atan2(dx+target.vx*forecast,ds+target.vs*forecast)
    const unsafe=hypot((car.x+sin(car.heading)*8)/arena.x,(car.s+cos(car.heading)*8)/arena.s)>.96
    const scale=arenaScale(r.time)
    const farOut=hypot(car.x/arena.x,car.s/arena.s)>scale+.035
    if(unsafe||farOut){
      aim=atan2(-car.x,-car.s)
      if(car.charge>0){car.charge=0;car.attackWait=1.7}
    }
    const aiming=turnAngle(aim-car.heading)
    if(!unsafe&&!farOut&&r.time>4&&car.attackWait===0&&car.recover===0
      &&gap>(duel?6:10)&&gap<29&&abs(aiming)<(duel?.57:.36)&&car.dash<=0){
      car.charge=duel?.65:.58
      car.aim=aim
      car.attackWait=duel?2.8:4.5+car.id*.63
    }
    for(const ob of obstacles){
      const ahead=(ob.x-car.x)*sin(car.heading)+(ob.s-car.s)*cos(car.heading)
      const offset=(ob.x-car.x)*cos(car.heading)-(ob.s-car.s)*sin(car.heading)
      if(ahead>0&&ahead<11&&abs(offset)<ob.radius+1.95){
        aim=car.heading-(Math.sign(offset)||1)*.93
        car.charge=0
      }
    }
    if(car.charge>0||car.dash>0&&!unsafe&&!farOut)aim=car.aim
    const error=turnAngle(aim-car.heading)
    const steering=clamp(error*1.39,-1,1)
    const speed=car.charge>0?11.5:car.dash>0?24.8:car.recover>0&&duel?6.6:mix(14.3+car.id*.42,7.4,clamp(abs(error)/2.1,0,1))
    const opening=car.id===1&&r.time<1.42?.60:1
    const wasDashing=car.dash>0
    move(car,steering,abs(error)>.93?.61:0,speed*opening,dt)
    if(wasDashing&&car.dash<=0)car.recover=duel?1.14:.43
  }

  function step(dt) {
    if(!r.run||r.done)return
    r.time+=dt;r.elapsed=r.time
    while(r.feedback.length&&r.feedback[0].time<r.time-2.3)r.feedback.shift()
    warnWait=Math.max(0,warnWait-dt)
    r.collisionMoment=Math.max(0,r.collisionMoment-dt*1.9)
    if(wantDash&&!lastDash){
      if(r.chargeMeter>=dashCost&&r.dash<=0){
        r.dash=1.37;r.chargeMeter-=dashCost
        effect('冲撞加速','boost',.89)
      }else effect(r.dash>0?'冲撞持续中':'冲撞能量未满','derby-dry',.42)
    }
    lastDash=wantDash
    r.chargeMeter=Math.min(1,r.chargeMeter+dt*(r.time>=arena.shrinkAt?.092:.073))
    const throttle=r.dash>0?29.4:17.2
    move(r,steering,braking,mix(throttle,4.2,braking*.98),dt)
    r.steer=steering;r.yaw=r.heading
    r.boost=r.dash
    for(const car of r.traffic)bot(car,dt)
    for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)
      collide(cars[i],cars[j],i,j)
    const scale=arenaScale(r.time)
    for(const car of cars){
      confine(car)
      const zone=hypot(car.x/(arena.x*scale),car.s/(arena.s*scale))>1.01
      if(car===r)r.zone=zone
      if(zone&&r.time>arena.shrinkAt&&r.time%1<dt)
        damage(car,car===r?6.1:9.3,atan2(car.x,car.s),null,car,'zone')
    }
    for(const [i,bay] of repairBays.entries()){
      if(!r.dead&&r.hp<83&&r.time>=r.pitTimes[i]&&hypot(r.x-bay.x,r.s-bay.s)<3.08){
        r.pitTimes[i]=r.time+24
        const before=r.hp
        r.hp=Math.min(100,r.hp+25)
        for(let d=0;d<4;d++)r.damage[d]*=.77
        r.repairCount++
        r.lastRepair=feedback('repair',{car:0,bay:i,x:bay.x,s:bay.s,amount:r.hp-before})
        effect('维修完成','derby-repair',.91)
      }
    }
    r.threat=-1
    let distance=28
    for(const car of cars.slice(1)){
      if(car.dead||car.target!==0||(car.charge<=0&&car.dash<=0))continue
      const gap=hypot(car.x-r.x,car.s-r.s)
      if(gap<distance){
        distance=gap;r.threat=car.id
        r.threatAngle=turnAngle(atan2(car.x-r.x,car.s-r.s)-r.heading)
      }
    }
    if(r.threat>=0&&warnWait===0){
      warnWait=1.55
      effect('','derby-warn',.61,sin(r.threatAngle))
    }
    r.yaw=r.heading
    r.gear=clamp(Math.floor(r.v/6.5)+1,1,5)
    r.integrity=r.hp/100;r.damageLoad=1-r.integrity
    r.remaining=cars.filter(car=>!car.dead).length
    if(r.dead)finish(false,'wreck')
    else if(r.remaining===1)finish(r.knockouts>=knockoutGoal,r.knockouts>=knockoutGoal?'survive':'knockouts')
    else if(r.time>=arena.seconds){
      const rivalBest=Math.max(...r.traffic.map(car=>car.knockouts))
      const leads=r.knockouts>=knockoutGoal&&r.knockouts>rivalBest
      finish(leads,leads?'score':'time')
    }
  }

  return {r,controls,step,begin(){if(!r.done)r.run=true},warm(){},pedal(){}}
}
