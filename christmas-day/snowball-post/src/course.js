export const RADIUS=.69
export const LIMIT=120
export const LAST=169.5
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const lerp=(a,b,t)=>a+(b-a)*t
const smooth=x=>x*x*(3-2*x)
const progress=(s,a,b)=>clamp((s-a)/(b-a),0,1)
const spine=s=>.80*Math.sin(s*.108)+.36*Math.sin(s*.236)
export const baseHeight=s=>17.2-s*.071+.21*Math.sin(s*.21)

const forks=[
  {start:7,end:28.2,spread:3.13,left:{key:'roof',rise:1.51,kind:'wood',width:1.51,gap:[17.8,19.76],action:'jump'},right:{key:'garden',rise:-.68,kind:'snow',width:2.03,curve:.69}},
  {start:35.6,end:59.2,spread:3.51,left:{key:'bridge',rise:1.66,kind:'wood',width:1.58,gap:[44.8,47.18],action:'bridge'},right:{key:'river',rise:-1.08,kind:'ice',width:1.57,gap:[49.76,53.05],action:'ferry'}},
  {start:67,end:91.2,spread:3.50,left:{key:'market',rise:-.86,kind:'snow',width:1.89,action:'pad'},right:{key:'belfry',rise:1.69,kind:'ice',width:1.29}},
  {start:99.3,end:126.2,spread:3.66,left:{key:'spiral',rise:-.62,kind:'snow',width:1.88,curve:1.19},right:{key:'drop',rise:2.02,kind:'wood',width:1.33,gap:[111.9,113.38],action:'drop'}},
  {start:134.7,end:164.8,spread:3.67,left:{key:'square',rise:-.69,kind:'snow',width:1.85,curve:.92},right:{key:'aurora',rise:1.17,kind:'ice',width:1.54,action:'gust'}},
]
const mainRanges=[[-5,7],[28.2,35.6],[59.2,67],[91.2,99.3],[126.2,134.7],[164.8,181]]
export const sections=[
  ...mainRanges.map(([start,end],i)=>({key:'main'+i,start,end,kind:'snow',width:2.90,dir:0})),
  ...forks.flatMap(f=>[{...f.left,start:f.start,end:f.end,spread:f.spread,dir:-1},
    {...f.right,start:f.start,end:f.end,spread:f.spread,dir:1}]),
]

export const deliveries=[
  {s:32.35,bias:.65,name:'Rooftop Post',color:0xec5056,scene:'post',celebrate:'The mailbox bursts with gifts'},
  {s:63.4,bias:-.52,name:'Frostbridge',color:0x58e1d5,scene:'bridge',celebrate:'The ice bridge unfolds'},
  {s:96.15,bias:.59,name:'Gingerbread Market',color:0xffa863,scene:'market',celebrate:'The candy stalls open',mode:'dock'},
  {s:130.8,bias:-.43,name:'Bell Tower',color:0xb79bff,scene:'tower',celebrate:'Three bells ring out'},
  {s:LAST,bias:.05,name:'Christmas Square',color:0xffc85b,scene:'square',celebrate:'A giant present opens',mode:'sleigh'},
].map(d=>({...d,x:spine(d.s)+d.bias,y:baseHeight(d.s)}))
export const driftSites=[
  {s:80.46,path:'belfry',speed:1.61,offset:1.26},
  {s:149.38,path:'square',speed:1.58,offset:2.11},
]
export const pad={s:78.13,gate:79.44,key:'market',slow:1.18}
export const gustRange={start:144.5,end:157.0,key:'aurora'}
export const ferry={start:49.76,end:53.05,width:1.31}
export const landing={start:111.90,end:113.38,shift:1.65}
export const sleigh={travel:1.52,catchWidth:1.05}
export const routeSigns=[
  {s:6.98,left:'Roof Jump',right:'Snow Path',leftIcon:'↗',rightIcon:'→'},
  {s:35.58,left:'Drawbridge',right:'Ice Ferry',leftIcon:'↕',rightIcon:'↔'},
  {s:66.98,left:'Brake Pad',right:'Ice Beam',leftIcon:'↓',rightIcon:'│'},
  {s:99.28,left:'Tower Bend',right:'Air Transfer',leftIcon:'↶',rightIcon:'↘'},
  {s:134.68,left:'Sheltered Lane',right:'Wind Shortcut',leftIcon:'→',rightIcon:'≋'},
]

const lookup=new Map(sections.map(s=>[s.key,s]))
export function crossSection(section,s){
  const enter=smooth(progress(s,section.start,section.start+4.85))
  const exit=1-smooth(progress(s,section.end-4.8,section.end))
  const curve=enter*exit
  const weave=(section.curve||0)*Math.sin((s-section.start)*.32)*curve
  const afterDrop=section.action==='drop'&&s>=landing.end
  const blend=afterDrop?1-smooth(progress(s,landing.end+2.60,section.end-2)):0
  const drop=-1.60*blend
  const offset=-landing.shift*blend
  const crest=section.action==='jump'?.46*(smooth(progress(s,15.1,17.8))-smooth(progress(s,17.8,19.76))):0
  const plaza=section.key==='main5'?1.10*smooth(progress(s,165.8,169)):0
  return {x:spine(s)+section.dir*(section.spread||0)*curve+weave+offset,
    y:baseHeight(s)+(section.rise||0)*curve+drop+crest,
    width:section.dir?lerp(1.68,section.width,curve)-blend*.31:section.width+plaza,kind:section.kind,key:section.key}
}
export function sectionAt(key,s){return crossSection(lookup.get(key),s)}
export function isGap(section,s){
  return !!section.gap&&s>section.gap[0]&&s<section.gap[1]
}
export function activeSections(s){
  return sections.filter(path=>s>=path.start-.00001&&s<=path.end+.00001)
}
export function bridgeState(time){
  const t=(time+.32)%4.65
  const flat=smooth(progress(t,.62,1.04))*(1-smooth(progress(t,3.83,4.22)))
  return {flat,open:flat>.965}
}
export function gust(time){return Math.sin(time*1.48+.66)}
export function ferryShift(time){return Math.sin(time*1.37+1.25)*1.29}
export function doorX(door,state){
  if(door.mode!=='sleigh')return door.x
  return state.sleighX??(door.x+Math.sin(state.time*1.92+.71)*sleigh.travel)
}
export function trackAt(x,s,state){
  let best=null
  for(const section of activeSections(s)){
    const gap=isGap(section,s)
    const iceFerry=gap&&section.action==='ferry'&&state
    if(gap&&!iceFerry&&(section.action!=='bridge'||!state?.bridgeCrossing))continue
    const row=crossSection(section,s)
    if(iceFerry){
      row.x+=ferryShift(state.time)
      row.width=ferry.width
    }
    const d=Math.abs(x-row.x)
    if(d<=row.width-.16&&(!best||d<best.d))best={...row,d}
  }
  return best
}
export function sweepPose(site,time){
  const row=sectionAt(site.path,site.s)
  return {...row,s:site.s,offset:Math.sin(time*site.speed+site.offset)*(row.width-.39)}
}

const surface={
  snow:{drag:2.17,speed:2.22},
  ice:{drag:.96,speed:2.94},
  wood:{drag:1.58,speed:2.62},
}

export function createCourse(emit=()=>{}){
  const ball={x:spine(0),s:0,y:baseHeight(0)+RADIUS,vx:0,vs:0,vy:0,ground:true,rollX:0,rollZ:0,hitAt:-2,on:'main0'}
  const r={ball,inputX:0,inputY:0,active:false,time:0,last:0,posted:0,faults:0,bonks:0,resetAt:0,finishAt:0,result:null,theme:'snow',trail:[],
    bridgeCrossing:false,bridgeWaiting:false,padCharge:0,padOpen:false,postAt:-10,resumeAt:0,
    dockCharge:0,sleighX:null}
  let trailAt=0,lastNotice=-10
  function event(kind,extra){emit({kind,time:r.time,...extra})}
  function steer(x,y){
    r.inputX=clamp(x,-1,1);r.inputY=clamp(y,-1,1)
    if(!r.active&&!r.result&&Math.hypot(x,y)>.12){
      r.active=true;ball.vs=1.72;event('start')
    }
  }
  function outcome(won){
    r.result={won,time:r.time,posted:r.posted,faults:r.faults,bonks:r.bonks}
    event(won?'win':'loss')
  }
  function resetFrom(s,kind){
    r.faults++
    r.resetAt=r.time+.54
    r.spawn=s
    event(kind,{s:ball.s,x:ball.x,y:ball.y})
  }
  function reset(){
    const s=r.spawn
    r.resetAt=0;r.bridgeCrossing=false;r.bridgeWaiting=false;r.dockCharge=0
    Object.assign(ball,{x:spine(s),s,y:baseHeight(s)+RADIUS,ground:true,vx:0,vy:0,vs:1.62,on:'main0'})
    r.theme='snow'
    event('reset')
  }
  function routeGates(oldS,previous,dt){
    r.bridgeWaiting=false
    if(ball.s>47.46)r.bridgeCrossing=false
    if(ball.ground&&previous?.key==='bridge'&&oldS<=44.72&&ball.s>=44.36){
      if(bridgeState(r.time).open){
        if(!r.bridgeCrossing)event('crossBridge',{s:ball.s,x:ball.x,y:ball.y})
        r.bridgeCrossing=true
      }else if(!r.bridgeCrossing){
        ball.s=Math.min(ball.s,44.58)
        ball.vs=Math.min(ball.vs,.17)
        r.bridgeWaiting=true
      }
    }
    if(previous?.key!==pad.key||!ball.ground||r.padOpen)return
    const point=sectionAt(pad.key,pad.s)
    if(Math.abs(ball.s-pad.s)<.64&&Math.abs(ball.x-point.x)<.96&&ball.vs<pad.slow){
      r.padCharge+=dt
      if(r.padCharge>=.44){
        r.padOpen=true
        event('padOpen',{s:pad.s,x:point.x,y:point.y})
      }
    }else r.padCharge=Math.max(0,r.padCharge-dt*.56)
    if(!r.padOpen&&oldS<pad.gate&&ball.s>=pad.gate){
      ball.s=pad.s-.66
      ball.x=lerp(ball.x,point.x,.55)
      ball.vs=.70;ball.vx=0
      if(r.time-lastNotice>1.2){event('padBlocked',{s:pad.gate,x:point.x,y:point.y});lastNotice=r.time}
    }
  }
  function step(dt){
    if(!r.active||r.result)return
    dt=clamp(dt,0,.035);r.time+=dt
    if(r.finishAt){
      if(r.time>=r.finishAt)outcome(true)
      return
    }
    if(r.time>=LIMIT){outcome(false);return}
    if(r.resumeAt>r.time)return
    if(r.resetAt){
      if(r.time>=r.resetAt)reset()
      else if(!ball.ground){ball.vy-=10.4*dt;ball.y+=ball.vy*dt}
      return
    }
    const oldX=ball.x,oldS=ball.s,oldY=ball.y
    const onFerry=ball.ground&&ball.on==='river'&&oldS>ferry.start&&oldS<ferry.end
    const previous=trackAt(oldX,oldS,onFerry?{time:r.time-dt}:r)
    const data=surface[ball.ground&&previous?previous.kind:r.theme]
    const steerAccel=ball.ground?9.18:ball.on==='drop'?4.18:2.86
    const windy=previous?.key===gustRange.key&&ball.s>gustRange.start&&ball.s<gustRange.end&&ball.ground
    const sideWind=windy?gust(r.time)*(.94+ball.vs*.53):0
    ball.vx=clamp((ball.vx+(r.inputX*steerAccel+sideWind)*dt)*Math.exp(-(ball.ground?data.drag:.48)*dt),-4.65,4.65)
    const wish=clamp(data.speed+(r.inputY>0?1.36*r.inputY:1.99*r.inputY)+(windy?.29:0),.60,4.52)
    if(ball.ground)ball.vs=lerp(ball.vs,wish,clamp(dt*(r.inputY<-.25?3.45:2.03),0,1))
    const raftMotion=onFerry?ferryShift(r.time)-ferryShift(r.time-dt):0
    ball.x+=ball.vx*dt+raftMotion;ball.s+=ball.vs*dt
    routeGates(oldS,previous,dt)
    const row=trackAt(ball.x,ball.s,r)
    if(ball.ground&&!row){
      ball.ground=false
      const oldSection=lookup.get(previous?.key)
      const start=oldSection?.gap?.[0]
      const enterGap=start!==undefined&&oldS<=start&&ball.s>start
      const jump=enterGap&&oldSection.action==='jump'
      const drop=enterGap&&oldSection.action==='drop'
      ball.vy=jump?1.22+.65*ball.vs:drop?.66:.02
      if(jump||drop)event(jump?'launch':'drop',{s:ball.s,x:ball.x,y:ball.y})
    }
    if(ball.ground&&row){
      ball.y=row.y+RADIUS;ball.on=row.key;r.theme=row.kind
      if(!onFerry&&row.key==='river'&&ball.s>ferry.start&&ball.s<ferry.end)event('ferry',{s:ball.s,x:ball.x,y:ball.y})
    }else{
      ball.vy-=9.45*dt
      ball.y+=ball.vy*dt
      if(row&&ball.vy<=0&&oldY>=row.y+RADIUS-.18&&ball.y<=row.y+RADIUS){
        ball.y=row.y+RADIUS;ball.vy=0;ball.ground=true;ball.on=row.key;r.theme=row.kind
        event('land',{s:ball.s,x:ball.x,y:ball.y})
      }
      if(ball.y<baseHeight(ball.s)-2.88){resetFrom(r.last,'fall');return}
    }
    if(ball.ground&&r.time-ball.hitAt>1.05){
      for(const site of driftSites){
        if(Math.abs(site.s-ball.s)>.63)continue
        const sweep=sweepPose(site,r.time),gap=ball.x-sweep.x-sweep.offset
        if(Math.abs(ball.y-RADIUS-sweep.y)>.44||Math.abs(gap)>1.08)continue
        ball.hitAt=r.time
        ball.vx=Math.sign(gap||Math.cos(r.time*site.speed+site.offset))*2.74
        ball.vs*=.59;r.bonks++
        event('bump',{s:ball.s,x:ball.x,y:ball.y})
        break
      }
    }
    ball.rollX+=(ball.s-oldS)/RADIUS
    ball.rollZ-=(ball.x-oldX)/RADIUS
    if(ball.ground&&r.time>=trailAt){
      trailAt=r.time+.071
      r.trail.push({x:ball.x,s:ball.s,y:ball.y-RADIUS,theme:r.theme,time:r.time})
      if(r.trail.length>95)r.trail.shift()
    }
    const door=deliveries[r.posted]
    if(!door)return
    const target=doorX(door,r)
    const width=door.mode==='dock'?1.39:door.mode==='sleigh'?sleigh.catchWidth:1.28
    const aligned=Math.abs(target-ball.x)<width
    const levelWithDoor=ball.ground&&Math.abs(ball.y-RADIUS-door.y)<.55
    const docking=door.mode==='dock'&&ball.s>=door.s-.81&&ball.s<door.s+1.03
    if(docking&&aligned&&levelWithDoor&&ball.vs<1.25)r.dockCharge+=dt
    else r.dockCharge=Math.max(0,r.dockCharge-dt*.80)
    const accepted=door.mode==='dock'?r.dockCharge>=.27:ball.s>=door.s
    if(accepted&&ball.s<door.s+1.12&&aligned&&levelWithDoor){
      const index=r.posted++
      r.last=door.s+.62;r.postAt=r.time;r.resumeAt=r.time+.68
      ball.vs=Math.min(ball.vs,1.56)
      if(door.mode==='sleigh')r.sleighX=target
      event('post',{index,s:door.s,x:target,y:door.y})
      if(r.posted===deliveries.length){
        r.finishAt=r.time+2.48;event('finale',{s:door.s,x:target,y:door.y})
      }
    }else if(ball.s>=door.s+1.12){
      resetFrom(Math.max(r.last,door.s-(door.mode?4.8:5.7)),door.mode==='dock'?'dockMiss':'miss')
    }
  }
  return {r,steer,step}
}
