import {roofDangers,bellPose,lipPhase,iciclePose,windPose,windAt} from './hazards.js'

export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const soft=t=>clamp(t)**2*(3-2*clamp(t))
export const RADIUS=.225
const HEAD=1.27,STEP=.36
const MAX_SPEED=3.23
const GRAVITY=15.5
const slab=(id,x1,x2,z1,z2,y,thick=.42)=>({id,x1,x2,z1,z2,y,thick})
export const terrain=[
  slab('yard',-4.75,4.75,-6.35,3.55,0,.77),
  slab('island',-5.20,5.15,-18.90,-11.31,.09,.76),
  slab('roof',-5.35,5.12,-29.77,-21.61,1.82,.58),
  slab('terrace',-5.40,-.92,-41.41,-31.83,4.10,.55),
  slab('gable',3.92,8.13,-45.60,-36.72,4.23,.47),
  slab('gableTop',roofDangers.lip.x2,7.52,-49.36,-46.58,4.70,.43),
  slab('landing',2.34,8.74,-58.81,-50.21,4.35,.63),
  slab('garden',-6.30,8.72,-66.65,-58.73,4.51,.64),
  slab('station',-6.12,1.98,-76.80,-71.72,4.76,.58),
  slab('eaves',-.45,5.52,-83.12,-77.76,4.77,.52),
  slab('highRoof',-4.60,3.75,-94.40,-84.39,6.50,.62),
  slab('lanternRoof',-7.55,1.83,-105.30,-95.61,6.74,.53),
  slab('finish',-4.10,3.68,-115.60,-106.61,6.78,.62),
  slab('lowGallery',-4.97,1.10,-50.66,-44.27,2.93,.50),
  slab('lowCourt',-5.45,1.15,-58.73,-50.75,2.98,.58),
]
const bridge={x:-1.03,z:-6.19,length:5.43,half:1.24}
const stairs=[
  {x1:1.55,x2:3.64,z1:-18.25,z2:-16.59,y:.58},
  {x1:1.42,x2:3.83,z1:-19.85,z2:-18.22,y:1.08},
  {x1:1.19,x2:4.04,z1:-21.89,z2:-19.81,y:1.58},
]
const lift={x1:-4.57,x2:-2.32,z1:-31.94,z2:-29.65,lo:1.82,hi:4.12}
const swing={x:-1.12,z:-39.14,length:5.34,half:.87,y:4.10}
const forks={
  high:{x:-1.74,z:-38.45,radius:.66,target:1,label:'High · Roof gaps and a bell',color:0xffcb76},
  low:{x:-3.11,z:-40.18,radius:.75,target:0,label:'Low · Eaves and a gift delivery',color:0x79f5d6},
}
const stocking={
  gift:[.29,2.98,-51.75], hearth:[-3.64,2.98,-54.41], bell:[7.12,4.23,-41.14],
  steps:[
    slab('candy',-5.14,-2.01,-55.31,-54.08,3.28,.30),
    slab('candy',-5.14,-2.01,-56.45,-55.29,3.59,.61),
    slab('candy',-5.14,-2.01,-57.53,-56.43,3.90,.92),
    slab('candy',-5.14,-2.01,-58.68,-57.50,4.22,1.24),
    slab('candy',-5.14,-2.01,-59.05,-58.65,4.48,1.50),
  ],
}
const parcel={x:5.82,z:-55.64,y:4.35,w:1.73,d:1.41,h:2.89}
const trolley={x:-3.62,lower:-66.05,upper:-71.76,y:4.55,width:2.20,depth:1.96}
const garden={
  y:4.51,star:[-1.75,4.51,-62.24],period:5.70,release:.84,travel:3.70,delays:[0,.85],
  gate:{x:trolley.x,z:-64.88,halfWidth:1.20,depth:.38,height:1.83},
  lanes:[
    {z:-60.93,radius:.58,from:9.63,to:-7.22,offset:0},
    {z:-63.48,radius:.63,from:-7.22,to:9.63,offset:2.32},
  ],
}
const barriers=[
  slab('woodGate',-.38,.13,-14.46,-12.89,1.39,1.30),
  slab('woodGateWing',.13,2.53,-13.13,-12.74,1.34,1.25),
  slab('roofCrates',-2.18,-.58,-25.86,-24.67,2.61,.79),
  slab('roofCrates2',-1.24,-.60,-26.40,-25.86,2.37,.55),
  slab('watch',-5.39,-4.28,-36.12,-34.11,5.90,1.80),
  slab('gateWest',2.25,4.92,-56.02,-55.25,7.44,3.09),
  slab('gateEast',6.72,8.84,-56.02,-55.25,7.44,3.09),
  slab('roofVentBox',2.06,3.53,-89.3,-86.7,7.53,1.03),
  slab('ridgePlanter',-.29,1.83,-98.79,-96.73,7.94,1.20),
  slab('sled',.84,3.19,-114.19,-111.75,7.88,1.10),
]
export const seals={
  bridge:{point:[-.91,.21,-4.91],look:[-.91,.98,-4.91],label:'Unwrap the bridge',action:'Build bridge',radius:5.58,color:0x70ffe0},
  stairs:{point:[2.60,.26,-16.05],look:[2.60,1.00,-16.05],label:'Unwrap the stairs',action:'Open stairs',radius:3.55,color:0xffbf79},
  lift:{point:[-3.49,1.84,-30.64],look:[-3.49,2.85,-30.64],label:'Board the lift and grow the weight',action:'Raise lift',radius:3.32,color:0xaec5ff},
  parcel:{point:[5.84,4.52,-54.17],look:[5.84,5.48,-54.17],label:'Shrink the gift blocking the gate',action:'Shrink gift',radius:3.16,color:0xffc77d},
}
const checkpoints=[
  {id:'yard',pos:[.03,0,.45],objective:'Unwrap a bridge across the gap'},
  {id:'island',pos:[-1.02,.09,-11.93],objective:'Climb the gift stairs'},
  {id:'roof',pos:[2.35,1.82,-22.22],objective:'Dodge the bells and reach the lift'},
  {id:'terrace',pos:[-3.48,4.10,-32.47],objective:'Choose a bell to turn the bridge'},
  {id:'gable',pos:[4.45,4.23,-39.16],objective:'Jump the gaps and watch for loose tiles'},
  {id:'landing',pos:[5.96,4.35,-50.68],objective:'Shrink the giant gift'},
  {id:'garden',pos:[5.82,4.51,-59.40],objective:'Dodge snowballs and find the key'},
  {id:'station',pos:[-3.61,4.76,-72.35],objective:'Go right and jump the gap'},
  {id:'eaves',pos:[1.15,4.77,-78.36],objective:'Jump into the golden chimney draft'},
  {id:'highRoof',pos:[1.22,6.50,-85.01],objective:'Wait for a lull before jumping'},
  {id:'lanternRoof',pos:[-1.95,6.74,-96.13],objective:'Find a lull and jump to the sleigh roof'},
  {id:'finish',pos:[-1.29,6.78,-107.22],objective:'Deliver the gift to Santa'},
]
const lowCheckpoints={
  4:{id:'lowGallery',pos:[-1.10,2.93,-45.19],objective:'Dodge falling ice on the eaves'},
  5:{id:'lowCourt',pos:[-.05,2.98,-51.37],objective:'Deliver a gift to the stocking'},
  6:{id:'garden',pos:[-3.52,4.51,-59.42],objective:checkpoints[6].objective},
}
export const goal=[.13,6.78,-112.75]
export const gust={x:1.20,y:4.77,z:-82.43,radius:.80}
export const course={bridge,stairs,lift,swing,forks,stocking,parcel,trolley,garden,barriers,checkpoints}
export const currentStop=r=>(r.branch==='low'&&lowCheckpoints[r.checkpoint])||checkpoints[r.checkpoint]
export const windPower=t=>.58+.42*(.5+.5*Math.sin(t*2.2))
export function liftY(r){return mix(lift.lo,lift.hi,soft(r.lift))}
export function bridgeLength(r){return mix(.51,bridge.length,soft(r.bridge))}
export function swingAngle(r){return Math.PI*.5*r.swing}
export function candyPose(s,r){
  const i=stocking.steps.indexOf(s),a=soft((r.candy-i*.12)/.52)
  return {...s,y:mix(2.96,s.y,a),open:a}
}
export function stairPose(item,r){
  const h=mix(.17,item.y,soft(r.stairs))
  const zSpan=mix(.37,1,soft(r.stairs))
  const half=(item.z2-item.z1)*.5
  const z=(item.z2+item.z1)*.5
  return slab('step',item.x1,item.x2,z-half*zSpan,z+half*zSpan,h,.36+(h-.17)*.68)
}
const liftSurface=r=>slab('lift',lift.x1,lift.x2,lift.z1,lift.z2,liftY(r),.46)
const bridgeSurface=r=>slab('bridge',bridge.x-bridge.half,bridge.x+bridge.half,bridge.z-bridgeLength(r),bridge.z,.04,.24)
export function parcelScale(r){return mix(1,.22,soft(r.parcel))}
export function snowballPose(r,lane,delay=0){
  const {period,release,travel}=garden
  const clock=r.garden.startedAt===null?0:r.time-r.garden.startedAt+lane.offset
  const phase=clock%period
  const start=release+delay,progress=clamp((phase-start)/travel)
  const playing=r.garden.startedAt!==null&&!r.garden.cleared
  return {
    x:mix(lane.from,lane.to,progress),progress,run:Math.floor(clock/period),
    warning:playing&&phase<release?phase/release:0,
    moving:playing&&phase>=start&&phase<start+travel,
  }
}
export function snowGateRise(r){return 2.04*soft(r.garden.gate)}
export function trolleyZ(r){
  if(r.bellReturnAt){
    return mix(r.bellReturnFrom,trolley.lower,soft(1-(r.bellReturnAt-r.time)/1.16))
  }
  const t=r.shuttle%6.8
  if(t<.95)return trolley.lower
  if(t<3.32)return mix(trolley.lower,trolley.upper,soft((t-.95)/2.37))
  if(t<4.42)return trolley.upper
  return mix(trolley.upper,trolley.lower,soft((t-4.42)/2.38))
}
function extraSurfaces(r){
  const scale=parcelScale(r),w=parcel.w*scale*.50,d=parcel.d*scale*.50,z=trolleyZ(r)
  return [
    slab('parcel',parcel.x-w,parcel.x+w,parcel.z-d,parcel.z+d,parcel.y+parcel.h*scale,parcel.h*scale),
    slab('trolley',trolley.x-trolley.width*.50,trolley.x+trolley.width*.50,z-trolley.depth*.50,z+trolley.depth*.50,trolley.y,.34),
  ]
}
function gardenSurfaces(r){
  const {x,z,halfWidth,depth,height}=garden.gate
  const z1=z-depth*.5,z2=z+depth*.5
  return [
    slab('gardenRailing',-6.64,x-halfWidth,z1,z2,garden.y+height,height),
    slab('gardenRailing',x+halfWidth,9.06,z1,z2,garden.y+height,height),
    slab('snowGate',x-halfWidth,x+halfWidth,z1,z2,garden.y+height+snowGateRise(r),height),
  ]
}
function surfaces(r){
  const lip=roofDangers.lip
  return [...terrain,...barriers,bridgeSurface(r),...stairs.map(b=>stairPose(b,r)),liftSurface(r),...extraSurfaces(r),...gardenSurfaces(r),
    ...(!lipPhase(r).broken?[slab('iceLip',lip.x1,lip.x2,lip.z1,lip.z2,lip.y,lip.thick)]:[]),
    ...(r.stocked?stocking.steps.map(s=>candyPose(s,r)):[]),
    {id:'swing',rot:true,x:swing.x,z:swing.z,y:swing.y,thick:.23,a:swingAngle(r),length:swing.length,half:swing.half}]
}
function local(x,z,a){
  const dx=x-a.x,dz=z-a.z
  return {along:dx*Math.sin(a.a)-dz*Math.cos(a.a),side:dx*Math.cos(a.a)+dz*Math.sin(a.a)}
}
function overlap(x,z,s,pad=0){
  if(s.rot){
    const q=local(x,z,s)
    return q.along>=-pad&&q.along<=s.length+pad&&Math.abs(q.side)<=s.half+pad
  }
  return x>=s.x1-pad&&x<=s.x2+pad&&z>=s.z1-pad&&z<=s.z2+pad
}
export function targetFor(r){
  const p=r.player
  let selected=null,best=Infinity
  for(const [key,item] of Object.entries(seals)){
    if(key!=='lift'&&r[key]>.01)continue
    if(key==='lift'&&r.checkpoint>=3)continue
    const [x,y,z]=item.point,d=Math.hypot(p.x-x,p.z-z)
    if(d<best&&d<=item.radius&&Math.abs(p.y-y)<1.51){selected=key;best=d}
  }
  return selected
}
export function createRoute(emit=()=>{}){
  const p={x:.03,y:0,z:.45,vx:0,vy:0,vz:0,yaw:Math.PI,on:'yard',moving:false}
  const r={time:0,started:false,result:null,player:p,checkpoint:0,falls:0,bridge:0,stairs:0,lift:0,swing:.52,parcel:0,shuttle:0,
    choice:null,swingFrom:.52,swingAt:0,branch:null,bell:false,bellUsed:false,
    bellReturnAt:0,bellReturnFrom:trolley.lower,holdUntil:0,carrying:false,stocked:false,candy:0,
    garden:{startedAt:null,hasStar:false,gate:0,cleared:false,hits:0,knocked:false,rolls:[-1,-1]},
    roof:{lipAt:null,lipBroken:false,hit:false,hits:0,cues:{}},
    raise:false,deploy:{bridge:false,stairs:false,parcel:false},resetAt:0,finishAt:0}
  let ix=0,iz=0,jump=.0,coyote=0
  function fire(kind,extra={}){emit({kind,time:r.time,x:p.x,y:p.y,z:p.z,...extra})}
  function start(){
    if(!r.started&&!r.result){r.started=true;fire('start')}
  }
  function steer(x,z){
    const d=Math.max(1,Math.hypot(x,z))
    ix=x/d;iz=z/d
    if(Math.hypot(ix,iz)>.09)start()
  }
  function hop(){
    if(r.result||r.resetAt||r.finishAt)return
    start();jump=r.time+.13
  }
  function magic(key=targetFor(r)){
    if(r.result||r.resetAt||r.finishAt||!seals[key])return false
    start()
    const target=seals[key]
    const [x,y,z]=target.point
    if(Math.hypot(x-p.x,z-p.z)>target.radius||Math.abs(y-p.y)>1.51)return false
    if(key==='lift'){
      if(r.checkpoint>=3)return false
      if(p.on!=='lift'){
        if(r.lift>.20){r.raise=false;fire('recall',{tag:key});return true}
        fire('aboard',{tag:key});return false
      }
      r.raise=!r.raise
      fire(r.raise?'wake':'recall',{tag:key})
    }else{
      if(r.deploy[key])return false
      r.deploy[key]=true
      fire('wake',{tag:key})
    }
    return true
  }
  function restore(){
    const c=currentStop(r)
    const [x,y,z]=r.checkpoint===6&&r.garden.cleared?[trolley.x,garden.y,-65.31]:c.pos
    Object.assign(p,{x,y,z,vx:0,vy:0,vz:0,on:c.id,moving:false,yaw:Math.PI})
    r.resetAt=0;jump=coyote=0
    r.roof.hit=false
    if(r.checkpoint<=4){r.roof.lipAt=null;r.roof.lipBroken=false}
    if(r.garden.knocked){
      r.garden.knocked=false;r.garden.startedAt=r.time;r.garden.rolls.fill(-1)
    }
    if(r.checkpoint<3){r.lift=0;r.raise=false}
    fire('reset')
  }
  function mechanisms(dt){
    const previousLift=liftY(r),previousSwing=swingAngle(r),previousTrolley=trolleyZ(r)
    for(const [key,duration] of [['bridge',1.40],['stairs',1.23],['parcel',.94]]){
      if(!r.deploy[key]||r[key]>=1)continue
      r[key]=Math.min(1,r[key]+dt/duration)
      if(r[key]===1)fire('settle',{tag:key})
    }
    if(r.choice){
      const t=clamp((r.time-r.swingAt)/1.25)
      if(r.swing!==forks[r.choice].target){
        r.swing=mix(r.swingFrom,forks[r.choice].target,soft(t))
        if(t===1)fire('fork-docked',{route:r.choice})
      }
    }
    if(r.stocked)r.candy=clamp(r.candy+dt/.99)
    r.garden.gate=clamp(r.garden.gate+(r.garden.hasStar?1:-1)*dt/.72)
    const before=r.lift
    r.lift=clamp(r.lift+(r.raise?1:-1)*dt/2.39)
    if(r.raise&&before<1&&r.lift===1)fire('settle',{tag:'lift'})
    if(p.on==='lift')p.y+=liftY(r)-previousLift
    if(r.bellReturnAt&&r.time>=r.bellReturnAt){
      r.bellReturnAt=0;r.holdUntil=r.time+3.5
      r.shuttle=Math.ceil(r.shuttle/6.8)*6.8+.92
      fire('trolley-hold',{x:trolley.x,z:trolley.lower})
    }
    if(p.on==='trolley'&&r.holdUntil>r.time+.43)r.holdUntil=r.time+.43
    if(r.checkpoint>=6&&!r.bellReturnAt&&r.time>=r.holdUntil)r.shuttle+=dt
    if(p.on==='trolley')p.z+=trolleyZ(r)-previousTrolley
    if(p.on==='swing'){
      const a=swingAngle(r)-previousSwing,x=p.x-swing.x,z=p.z-swing.z
      p.x=swing.x+x*Math.cos(a)-z*Math.sin(a)
      p.z=swing.z+x*Math.sin(a)+z*Math.cos(a)
    }
  }
  function near(pos,radius){
    return Math.abs(p.y-pos[1])<.74&&Math.hypot(p.x-pos[0],p.z-pos[2])<radius
  }
  function roofHit(hazard,x,z){
    r.roof.hit=true;r.roof.hits++
    const d=Math.hypot(p.x-x,p.z-z)||1
    p.vx=(p.x-x)/d*1.75;p.vz=(p.z-z)/d*1.75;p.vy=2.65;p.on=null
    r.resetAt=r.time+.43
    fire('roof-hit',{hazard})
  }
  function roofHazards(){
    if(p.on==='iceLip'&&r.roof.lipAt===null){
      r.roof.lipAt=r.time;fire('roof-crack')
    }
    if(!r.roof.lipBroken&&lipPhase(r).broken){
      r.roof.lipBroken=true
      fire('roof-break',{x:5.49,y:4.70,z:-48.03})
    }
    if(r.checkpoint===2&&p.y>1.59){
      for(const [i,bell] of roofDangers.bells.entries()){
        const {angle,y,z}=bellPose(bell,r.time)
        const swing=Math.floor((r.time+bell.offset)*2/bell.period)
        if(Math.abs(angle)>.72&&Math.hypot(p.x-bell.x,p.z-z)<3.4&&r.roof.cues['bell'+i]!==swing){
          r.roof.cues['bell'+i]=swing
          fire('bell-swing',{x:bell.x,y,z})
        }
        const dy=Math.max(p.y+.08-y,y-p.y-HEAD,0)
        if(Math.hypot(p.x-bell.x,p.z-z,dy)>=bell.radius+RADIUS*.66)continue
        roofHit('bell',bell.x,z);return
      }
    }
    if(r.branch==='low'&&r.checkpoint===4&&p.y>2.76){
      for(const [i,ice] of roofDangers.icicles.entries()){
        const pose=iciclePose(ice,r.time)
        const distance=Math.hypot(p.x-ice.x,p.z-ice.z)
        if(pose.warning&&distance<4.2&&r.roof.cues['ice'+i]!==pose.cycle){
          r.roof.cues['ice'+i]=pose.cycle
          fire('ice-warning',{x:ice.x,y:ice.y,z:ice.z})
        }
        const overhead=pose.dropping&&pose.y<p.y+HEAD&&pose.y+.80>p.y
        const shatter=pose.impact&&p.y<ice.y+.55
        if(distance<ice.radius&&(overhead||shatter)){roofHit('ice',ice.x,ice.z);return}
      }
    }
    if(r.checkpoint===9||r.checkpoint===10){
      const i=r.checkpoint-9,w=roofDangers.winds[i],pose=windPose(w,r.time)
      if(pose.warning&&p.z<w.z2+2.50&&r.roof.cues['wind'+i]!==pose.cycle){
        r.roof.cues['wind'+i]=pose.cycle
        fire('wind-warning',{x:p.x,y:w.y,z:w.z2})
      }
    }
  }
  function gardenChallenge(){
    const state=r.garden
    if(r.checkpoint!==6||state.cleared)return
    if(!state.hasStar&&p.on==='garden'&&near(garden.star,.73)){
      state.hasStar=true
      fire('snow-key',{x:garden.star[0],z:garden.star[2]})
    }
    const atGate=p.on==='garden'||p.on==='trolley'
    if(state.hasStar&&atGate&&p.z<garden.gate.z-.32&&Math.abs(p.x-garden.gate.x)<garden.gate.halfWidth+.12){
      state.cleared=true
      fire('snow-clear')
      return
    }
    for(const [i,lane] of garden.lanes.entries()){
      const pose=snowballPose(r,lane)
      if(pose.warning&&state.rolls[i]!==pose.run&&Math.abs(p.z-lane.z)<5.0){
        state.rolls[i]=pose.run
        fire('snow-warning',{x:lane.from,z:lane.z})
      }
      if(p.y<garden.y-.20)continue
      const center=garden.y+lane.radius
      const dy=Math.max(p.y+.08-center,center-(p.y+HEAD),0)
      const hit=garden.delays.some(delay=>{
        const ball=snowballPose(r,lane,delay)
        return ball.moving&&Math.hypot(p.x-ball.x,p.z-lane.z,dy)<lane.radius+RADIUS*.44
      })
      if(!hit)continue
      const lostKey=state.hasStar
      state.knocked=true;state.hits++;state.hasStar=false
      p.vx=Math.sign(lane.to-lane.from)*1.35;p.vz=1.75;p.vy=2.65;p.on=null
      r.resetAt=r.time+.45
      fire('snow-hit',{lostKey})
      return
    }
  }
  function seasonalInteractions(){
    if(p.on==='terrace'&&r.checkpoint===3){
      for(const [key,choice] of Object.entries(forks)){
        if(key===r.choice||!near([choice.x,swing.y,choice.z],choice.radius))continue
        r.choice=key;r.swingFrom=r.swing;r.swingAt=r.time
        fire('fork',{route:key})
      }
    }
    if(!r.bell&&p.on==='gable'&&near(stocking.bell,.72)){r.bell=true;fire('bell')}
    if(!r.stocked&&!r.carrying&&p.on==='lowCourt'&&near(stocking.gift,.88)){r.carrying=true;fire('pickup')}
    if(r.carrying&&near(stocking.hearth,.89)){
      r.carrying=false;r.stocked=true
      fire('stocking',{x:stocking.hearth[0],z:stocking.hearth[2]})
    }
    if(r.bell&&!r.bellUsed&&r.garden.cleared&&p.on==='garden'&&Math.abs(p.x-trolley.x)<1.40){
      r.bellUsed=true;r.bellReturnFrom=trolleyZ(r);r.bellReturnAt=r.time+1.16
      fire('trolley-call',{x:trolley.x,z:trolley.lower})
    }
  }
  function sideMove(dx,dz,solids){
    // A solid can obstruct the body while roofs above the head remain clear.
    const x=p.x+dx,z=p.z+dz
    for(const s of solids){
      if(s.y<=p.y+STEP||p.y+HEAD<s.y-s.thick+.04)continue
      if(!overlap(p.x,p.z,s,RADIUS*.80)&&overlap(x,z,s,RADIUS*.80))return false
    }
    p.x=x;p.z=z;return true
  }
  function walk(dt,solids){
    const wasGround=Boolean(p.on)
    const onIce=p.on==='lowGallery'&&p.x>-3.25&&p.z<-46.28&&p.z>-50.27
    const movingInput=Math.abs(ix)+Math.abs(iz)>.05
    const grip=onIce?(movingInput?8.8:5.9):(movingInput?16:20)
    const gain=1-Math.exp(-dt*(wasGround?grip:5.3))
    p.vx=mix(p.vx,ix*MAX_SPEED,gain);p.vz=mix(p.vz,iz*MAX_SPEED,gain)
    if(Math.hypot(p.vx,p.vz)>.10)p.yaw=Math.atan2(p.vx,p.vz)
    const beforeX=p.x,beforeZ=p.z
    const wind=windAt(p,r.time)*(wasGround?3.93:5.10)
    if(!sideMove((p.vx+wind)*dt,0,solids))p.vx=0
    if(!sideMove(0,p.vz*dt,solids))p.vz=0
    p.moving=Math.hypot(p.x-beforeX,p.z-beforeZ)>.009
    if(wasGround)coyote=r.time+.107
    if(jump>r.time&&coyote>r.time){
      const draft=p.on==='eaves'&&Math.hypot(p.x-gust.x,p.z-gust.z)<gust.radius
      p.vy=draft?8.42+windPower(r.time)*1.45:6.10
      p.on=null;jump=coyote=0
      fire(draft?'gust':'jump')
    }
    const oldY=p.y
    p.vy-=GRAVITY*dt
    p.y+=p.vy*dt
    let floor=null
    if(p.vy<=0){
      for(const s of solids){
        if(!overlap(p.x,p.z,s,RADIUS*.60))continue
        const rise=s.y-oldY
        const threshold=wasGround?STEP:.038
        if(rise>threshold||p.y>s.y+.018||floor&&s.y<=floor.y)continue
        floor=s
      }
    }
    if(floor){
      if(!p.on&&p.vy< -1.52)fire('land',{floor:floor.id})
      p.on=floor.id;p.vy=0;p.y=floor.y
    }else p.on=null
  }
  function advanceStage(){
    if(!p.on)return
    const next=r.checkpoint+1
    if(next===7&&!r.garden.cleared)return
    if(r.checkpoint>=3&&r.checkpoint<=5&&(p.on==='lowGallery'||p.on==='lowCourt')&&r.branch!=='low'){
      r.branch='low';r.checkpoint=p.on==='lowGallery'?4:5
      fire('checkpoint',{checkpoint:r.checkpoint})
    }else if(r.checkpoint>=3&&r.checkpoint<=5&&p.on==='gable'&&r.branch!=='high'){
      r.branch='high';r.checkpoint=4
      fire('checkpoint',{checkpoint:4})
    }else if(next<checkpoints.length&&p.on===((r.branch==='low'&&lowCheckpoints[next])||checkpoints[next]).id){
      r.checkpoint=next
      if(next===6)r.garden.startedAt=r.time
      fire('checkpoint',{checkpoint:next})
    }
    if(p.on==='finish'&&Math.hypot(p.x-goal[0],p.z-goal[2])<.76){
      r.finishAt=r.time+FINALE_TIME
      fire('deliver')
    }
  }
  function step(dt){
    if(!r.started||r.result)return
    dt=clamp(dt,0,.03);r.time+=dt
    if(r.finishAt){
      p.moving=false
      if(r.time>=r.finishAt){
        r.result={time:r.finishAt-FINALE_TIME,falls:r.falls,branch:r.branch,bell:r.bell,stocked:r.stocked,snowHits:r.garden.hits,roofHits:r.roof.hits}
        fire('finish')
      }
      return
    }
    if(r.resetAt){
      if(r.time>=r.resetAt)restore()
      else{
        p.vy-=GRAVITY*dt;p.y+=p.vy*dt
        if(r.garden.knocked||r.roof.hit){p.x+=p.vx*dt;p.z+=p.vz*dt}
      }
      return
    }
    mechanisms(dt)
    walk(dt,surfaces(r))
    if(p.y<currentStop(r).pos[1]-2.15){
      r.falls++;r.resetAt=r.time+.58
      fire('fall');return
    }
    seasonalInteractions()
    advanceStage()
    roofHazards()
    if(r.resetAt)return
    gardenChallenge()
  }
  return {r,steer,hop,magic,step}
}
export const FINALE_TIME=3.70
