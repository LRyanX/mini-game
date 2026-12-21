export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const mix=(a,b,t)=>a+(b-a)*t
const mag=(x,z)=>Math.hypot(x,z)
const length=(a,b)=>mag(a.x-b.x,a.z-b.z)
export const lake={x:0,z:-5.5,rx:15.5,rz:23.2}
export const quay={x:0,z:11.48,r:2.65}
export const start={x:.18,z:8.87}
export const inlet={x:9.07,z:-11.45,rx:3.12,rz:2.49,west:6.62,east:11.54}
const floePeriod=10.8
const ease=t=>t*t*(3-2*t)
export function floePose(time){
  const t=time%floePeriod
  const base={z:inlet.z,rx:1.69,rz:1.66}
  if(t<2.4)return {...base,x:inlet.east,dock:'east',remaining:2.4-t}
  if(t<5.4)return {...base,x:mix(inlet.east,inlet.west,ease((t-2.4)/3)),dock:null}
  if(t<7.8)return {...base,x:inlet.west,dock:'west',remaining:7.8-t}
  return {...base,x:mix(inlet.west,inlet.east,ease((t-7.8)/3)),dock:null}
}
export const windGap={x1:-12.2,x2:-2.06,z1:-21.42,z2:-16.12,rock:{x:-10.26,z:-19.38,r:.82}}
export function gustPose(time){
  const t=(time+1.25)%6.4
  return {warning:clamp((t-2.12)/.82)*Number(t<2.94),
    force:ease(clamp((t-2.94)/.33))*ease(clamp((4.90-t)/.48)),cycle:Math.floor((time+1.25)/6.4)}
}
export function sheltered(p){
  return p.x>windGap.rock.x&&p.x<windGap.rock.x+3.55&&Math.abs(p.z-windGap.rock.z)<.72
}
export function windForce(p,time){
  const w=windGap
  if(p.x<w.x1||p.x>w.x2||p.z<w.z1||p.z>w.z2)return 0
  return gustPose(time).force*(sheltered(p)?.075:1)
}
export const deerSpots=[
  {x:-4.35,z:-.76,name:'Pine',color:0xffcf71},
  {x:inlet.east-.24,z:inlet.z-.31,name:'Berry',color:0xff8fa9},
  {x:-7.4,z:-21.67,name:'Starlight',color:0xb1edff},
]
export const sheets=[
  {x:-2.67,z:3.22,rx:3.15,rz:2.78,strength:1.67},
  {x:5.15,z:-4.85,rx:3.36,rz:3.87,strength:1.50},
  {x:-5.6,z:-10.55,rx:3.43,rz:2.90,strength:1.73},
  {x:-4.46,z:-17.25,rx:3.24,rz:2.49,strength:1.51},
  {x:3.35,z:-16.85,rx:3.19,rz:3.47,strength:1.46},
  {x:4.55,z:2.30,rx:2.37,rz:2.08,strength:1.66},
]
export const rocks=[
  {x:1.65,z:1.30,r:1.03},{x:-7.20,z:2.44,r:1.09},
  {x:-.23,z:-6.64,r:1.68},{x:8.93,z:-3.89,r:.95},
  {x:-.2,z:-13.16,r:1.10},{x:9.93,z:-16.42,r:1.18},
  {x:-10.47,z:-14.87,r:1.06},{x:-1.28,z:-22.95,r:1.45},
  {x:-8.24,z:-6.60,r:.78},{x:8.03,z:4.86,r:.88},
  windGap.rock,
]
export const islands=[
  {x:-4.35,z:-.76,rx:1.97,rz:1.45},
  {x:-7.4,z:-21.67,rx:2.06,rz:1.82},
  {x:0,z:12.52,rx:4.56,rz:4.20},
]
export const duration=120
const ellipse=(p,e,scale=1)=>Math.hypot((p.x-e.x)/e.rx,(p.z-e.z)/e.rz)<scale
export const aboard=(p,time)=>ellipse(p,floePose(time),1.02)
export const inInlet=(p,time)=>ellipse(p,inlet,.979)&&!aboard(p,time)
export function onSnow(p){return islands.some(i=>ellipse(p,i))||!ellipse(p,lake,.945)}
export function elevation(p,time){return time!==undefined&&aboard(p,time)?.21:onSnow(p)?.12:0}

function constrain(p,radius){
  const dx=(p.x-lake.x)/(lake.rx-.37),dz=(p.z-lake.z)/(lake.rz-.39)
  const n=mag(dx,dz)
  if(n>1){
    p.x=lake.x+dx*(lake.rx-.37)/n;p.z=lake.z+dz*(lake.rz-.39)/n
    p.vx*=.43;p.vz*=.43
  }
  let impact=0
  for(const b of rocks){
    const x=p.x-b.x,z=p.z-b.z,d=mag(x,z)
    if(d>=b.r+radius||d<.0001)continue
    const nx=x/d,nz=z/d
    p.x=b.x+nx*(b.r+radius);p.z=b.z+nz*(b.r+radius)
    const normal=p.vx*nx+p.vz*nz
    if(normal<0){impact=Math.max(impact,-normal);p.vx-=normal*1.14*nx;p.vz-=normal*1.14*nz}
  }
  return impact
}
const makeBody=(p,yaw=0)=>({...p,vx:0,vz:0,yaw})
export function createRescue(emit=()=>{}){
  const sled=makeBody(start,Math.PI)
  const deer=deerSpots.map((p,i)=>({...makeBody(p,Math.PI+(-1)**i*.63),id:i,home:false,lockAt:0,
    lastSafe:i===1?{x:inlet.x+inlet.rx+.27,z:inlet.z+.27}:{x:p.x,z:p.z}}))
  const ice=sheets.map(()=>({stress:0,brokenAt:null,warned:false}))
  const r={time:0,sled,deer,ice,rope:null,saved:0,active:false,recoverAt:0,result:null,incidents:0,
    lastImpact:-1,finishAt:0,lastWind:-1,onFloe:false,floeTime:0,floeHold:0,heldDock:-1}
  let ix=0,iz=0
  function fire(kind,data={}){emit({kind,time:r.time,...data})}
  function steer(x,z){
    const n=Math.max(1,mag(x,z));ix=x/n;iz=z/n
    if(!r.active&&mag(ix,iz)>.12){r.active=true;fire('start')}
  }
  function detach(d,kind,restore=false){
    d.vx=0;d.vz=0;d.lockAt=r.time+.95
    if(restore){d.x=d.lastSafe.x;d.z=d.lastSafe.z}
    r.rope=null
    if(kind){r.incidents++;fire(kind,{x:d.x,z:d.z,id:d.id})}
  }
  function winch(){
    if(!r.rope||r.recoverAt||r.finishAt||r.result)return
    r.rope.long=!r.rope.long
    fire('winch',{long:r.rope.long,x:sled.x,z:sled.z})
  }
  function carryFloe(dt){
    const before=r.floeTime,old=floePose(before)
    const dockId=Math.floor(before/floePeriod)*2+Number(old.dock==='west')
    if(old.dock&&old.remaining<.54&&r.heldDock!==dockId&&r.rope?.id===1&&!r.rope.long
      &&(aboard(sled,before)||aboard(deer[1],before))){
      r.heldDock=dockId;r.floeHold=1.65
      fire('dock-hold',{x:old.x,z:old.z})
    }
    if(r.floeHold>0)r.floeHold=Math.max(0,r.floeHold-dt)
    else r.floeTime+=dt
    const shift=floePose(r.floeTime).x-old.x
    if(aboard(sled,before)&&!r.recoverAt)sled.x+=shift
    for(const d of deer)if(!d.home&&aboard(d,before))d.x+=shift
  }
  function checkWater(){
    const load=r.rope?deer[r.rope.id]:null
    if(load&&inInlet(load,r.floeTime))detach(load,'deer-slip',true)
    if(inInlet(sled,r.floeTime))fallIn('inlet')
  }
  function fallIn(cause){
    if(r.rope)detach(deer[r.rope.id],null,true)
    r.recoverAt=r.time+.94;r.incidents++;sled.vx*=.23;sled.vz*=.23
    fire('fall',{cause,x:sled.x,z:sled.z})
  }
  function moveSled(dt){
    const speed=mag(sled.vx,sled.vz),deck=aboard(sled,r.floeTime),snow=deck||onSnow(sled),loaded=Boolean(r.rope)
    const throttle=mag(ix,iz),top=deck?2.95:loaded?4.75:6.33
    const accel=throttle>.09?snow?5.30:3.12:snow?6.6:2.72
    const grip=1-Math.exp(-dt*accel)
    sled.vx=mix(sled.vx,ix*top,grip);sled.vz=mix(sled.vz,iz*top,grip)
    sled.x+=(sled.vx+windForce(sled,r.time)*3.84)*dt;sled.z+=sled.vz*dt
    const hit=constrain(sled,.52)
    if(hit>2.05&&r.time-r.lastImpact>.48){
      r.lastImpact=r.time;fire('bump',{x:sled.x,z:sled.z})
    }
    if(speed>.17||throttle>.15){
      const yaw=Math.atan2(sled.vx,sled.vz)
      sled.yaw+=Math.atan2(Math.sin(yaw-sled.yaw),Math.cos(yaw-sled.yaw))*Math.min(1,dt*10)
    }
  }
  function moveDeer(dt,d){
    const x=sled.x-d.x,z=sled.z-d.z,dist=Math.max(.0001,mag(x,z))
    const rope=r.rope
    const wanted=length(sled,quay)<2.10?2.32:rope.long?3.64:2.48
    rope.length=mix(rope.length,wanted,Math.min(1,dt*3.25))
    const along=(d.vx*x+d.vz*z)/dist
    const force=clamp((dist-rope.length)*(rope.long?7.45:9.6)-along*.83,0,16.4)
    const grip=1-Math.exp(-dt*(onSnow(d)||aboard(d,r.floeTime)?2.4:1.42))
    d.vx=(1-grip)*d.vx+x/dist*force*dt
    d.vz=(1-grip)*d.vz+z/dist*force*dt
    const n=mag(d.vx,d.vz)
    if(n>5.36){d.vx*=5.36/n;d.vz*=5.36/n}
    d.x+=(d.vx+windForce(d,r.time)*(rope.long?2.73:1.84))*dt;d.z+=d.vz*dt
    constrain(d,.44)
    if(n>.12){
      const yaw=Math.atan2(d.vx,d.vz)
      d.yaw+=Math.atan2(Math.sin(yaw-d.yaw),Math.cos(yaw-d.yaw))*Math.min(1,dt*7)
    }
    if(!ellipse(d,inlet,1.05)&&!sheets.some(s=>ellipse(d,s,1.06)))d.lastSafe={x:d.x,z:d.z}
    const stretch=length(d,sled)
    const excess=stretch-rope.length
    rope.tension=mix(rope.tension,clamp((excess-.19)/1.62),Math.min(1,dt*8))
    rope.over=excess>1.79?Math.min(1,rope.over+dt):Math.max(0,rope.over-dt*1.5)
    if(excess>2.67||rope.over>.62)detach(d,'snap')
  }
  function iceBelow(dt){
    const load=r.rope?deer[r.rope.id]:null
    for(const [i,tile] of ice.entries()){
      const s=sheets[i]
      const runner=ellipse(sled,s,.99),hoof=load&&ellipse(load,s,.95)
      if(tile.brokenAt===null){
        const added=(runner?(load?1.20:.56):0)+(hoof?1.02:0)
        const before=tile.stress
        tile.stress=clamp(tile.stress+dt*(added||-.115),0,s.strength)
        if(!tile.warned&&before<s.strength*.49&&tile.stress>=s.strength*.49){
          tile.warned=true;fire('crack',{id:i,x:s.x,z:s.z})
        }
        if(tile.stress<s.strength*.28)tile.warned=false
        if(tile.stress===s.strength){
          tile.brokenAt=r.time;fire('break',{id:i,x:s.x,z:s.z})
        }
      }
      if(tile.brokenAt===null)continue
      if(hoof&&r.rope)detach(load,'deer-slip',true)
      if(runner){fallIn('ice');return}
    }
  }
  function interact(){
    if(r.rope){
      const d=deer[r.rope.id]
      if(length(sled,quay)<1.98&&length(d,quay)<3.07){
        r.rope=null;d.home=true;d.vx=d.vz=0
        d.x=quay.x-2.82+r.saved*2.28;d.z=quay.z+2.83;d.yaw=-.19+r.saved*.23
        r.saved++
        fire('rescue',{x:quay.x,z:quay.z,id:d.id,saved:r.saved})
        if(r.saved===deer.length){r.finishAt=r.time+2.80;fire('finale',{x:quay.x,z:quay.z})}
      }
      return
    }
    const choice=deer.filter(d=>!d.home&&r.time>=d.lockAt)
      .sort((a,b)=>length(a,sled)-length(b,sled))[0]
    if(!choice||length(choice,sled)>2.29||mag(sled.vx,sled.vz)>2.85)return
    if(aboard(choice,r.floeTime)&&!aboard(sled,r.floeTime)&&!floePose(r.floeTime).dock)return
    r.rope={id:choice.id,tension:0,over:0,long:false,length:2.48}
    sled.vx*=.35;sled.vz*=.35
    fire('attach',{x:choice.x,z:choice.z,id:choice.id})
  }
  function step(dt){
    if(!r.active||r.result)return
    dt=clamp(dt,0,.032)
    r.time+=dt
    if(r.finishAt){
      sled.vx*=.86;sled.vz*=.86
      if(r.time>=r.finishAt){r.result={win:true,time:r.finishAt-2.80,saved:r.saved,incidents:r.incidents};fire('end')}
      return
    }
    if(r.time>=duration){
      r.result={win:false,time:duration,saved:r.saved,incidents:r.incidents};fire('timeout');return
    }
    carryFloe(dt)
    if(r.recoverAt){
      if(r.time>=r.recoverAt){
        Object.assign(sled,makeBody(start,Math.PI));r.recoverAt=0;fire('recovered')
      }
      return
    }
    moveSled(dt)
    if(r.rope)moveDeer(dt,deer[r.rope.id])
    checkWater()
    if(!r.recoverAt)iceBelow(dt)
    const onFloe=aboard(sled,r.floeTime)
    if(onFloe&&!r.onFloe)fire('board',{x:sled.x,z:sled.z})
    r.onFloe=onFloe
    const gust=gustPose(r.time)
    if(gust.warning&&r.lastWind!==gust.cycle&&sled.x<windGap.x2+1.4&&sled.z<windGap.z2+1.45&&sled.z>windGap.z1-1.7){
      r.lastWind=gust.cycle;fire('wind',{x:sled.x,z:sled.z})
    }
    if(!r.recoverAt)interact()
  }
  return {r,steer,step,winch}
}
