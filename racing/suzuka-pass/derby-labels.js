import * as T from 'three'
import { derbyCars, derbyCondition, derbyHealth, repairBays } from './derby-race.js?v=en-release'
import { choose } from './locale.js?v=en-release'
import { clamp } from './track.js'

const conditionName={
  healthy:choose('良好','Good'),
  damaged:choose('受损','Damaged'),
  critical:choose('重伤','Critical'),
  wrecked:choose('报废','Wrecked'),
}
const motionName={charge:choose('蓄力','Charging'),dash:choose('冲撞','Ramming')}

export function derbyLabels(canvas,camera) {
  const layer=document.createElement('div')
  layer.className='derby-scene-labels'
  layer.setAttribute('aria-hidden','true')
  canvas.after(layer)
  const point=new T.Vector3()
  const labels=derbyCars.slice(1).map((spec,i)=>{
    const el=document.createElement('div')
    el.className='derby-car-tag'
    el.style.setProperty('--car','#'+spec.colour.toString(16).padStart(6,'0'))
    el.innerHTML='<div class="derby-tag-text"><b></b><span></span><strong></strong></div><div class="derby-tag-health"><i></i><i></i></div><em></em>'
    el.querySelector('b').textContent=String(i+2).padStart(2,'0')
    el.hidden=true
    layer.append(el)
    const [tail,fill]=el.querySelectorAll('i')
    return {el,tail,fill,hp:el.querySelector('strong'),label:el.querySelector('span'),
      motion:el.querySelector('em'),rear:1,state:'',moving:'',previous:null}
  })
  const bays=repairBays.map(()=>{
    const el=document.createElement('div')
    el.className='derby-bay-tag'
    el.hidden=true
    layer.append(el)
    return el
  })
  const pops=Array.from({length:16},()=>{
    const el=document.createElement('div')
    el.className='derby-impact-label'
    el.hidden=true
    layer.append(el)
    return {el,age:0,event:null}
  })
  let popCursor=0

  function project(x,s,y,width,height) {
    point.set(x,y,-s).project(camera)
    if(point.z>=1||point.z< -1||Math.abs(point.x)>1.07||Math.abs(point.y)>1.1)return null
    return {x:(point.x*.5+.5)*width,y:(.5-point.y*.5)*height}
  }

  function place(el,x,y) {
    el.style.left=Math.round(x)+'px'
    el.style.top=Math.round(y)+'px'
  }

  function add(event) {
    if(!['damage','wreck','repair'].includes(event.kind))return
    const previous=event.kind==='damage'&&pops.find(({event:old})=>old?.kind==='damage'
      &&old.car===event.car&&event.time-old.time<.18)
    const pop=previous||pops[popCursor++%pops.length]
    const amount=Math.max(1,Math.round((event.amount??0)+(previous?.event?.amount??0)))
    pop.event=previous?{...event,amount:previous.event.amount+event.amount}:event
    pop.age=0
    pop.el.textContent=event.kind==='wreck'
      ?event.player?choose('击毁','WRECK'):choose('报废','OUT')
      :event.kind==='repair'?choose('维修 +','REPAIR +')+amount:'−'+amount
    pop.el.dataset.pop=event.kind==='damage'?(event.car===0?'hurt':event.player?'hit':'damage'):event.kind
  }

  return (r,dt,events,reset)=>{
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(reset){
      for(const label of labels){label.rear=1;label.previous=null}
      for(const pop of pops){pop.event=null;pop.el.hidden=true}
    }
    for(const event of events){
      const close=Math.hypot(event.x-r.x,event.s-r.s)<41
      if(close||event.car===0||event.player)add(event)
    }
    camera.updateMatrixWorld()
    const occupied=[]
    const floor=height*.735
    const cars=r.traffic.map((car,i)=>({car,tag:labels[i],distance:Math.hypot(car.x-r.x,car.s-r.s)}))
    cars.sort((a,b)=>a.distance-b.distance)
    for(const {car,tag,distance} of cars){
      const screen=distance<55?project(car.x,car.s,2.42,width,height):null
      const health=derbyHealth(car)
      tag.rear=car.dead?0:Math.max(health,tag.rear-dt*1.47)
      if(!screen||screen.y>floor+12||screen.y<height*.18){
        tag.el.hidden=true
        continue
      }
      const state=derbyCondition(car)
      const moving=car.dead?'':car.charge>0?'charge':car.dash>0?'dash':''
      tag.el.hidden=false
      if(state!==tag.state){
        tag.state=tag.el.dataset.condition=state
        tag.label.textContent=conditionName[state]
      }
      if(moving!==tag.moving){
        tag.moving=tag.el.dataset.motion=moving
        tag.motion.textContent=motionName[moving]??''
      }
      const percent=Math.round(health*100)
      if(tag.previous!==percent){tag.previous=percent;tag.hp.textContent=percent+'%'}
      tag.fill.style.transform='scaleX('+health+')'
      tag.tail.style.transform='scaleX('+tag.rear+')'
      const x=clamp(screen.x,50,width-50)
      let y=Math.max(screen.y,height*.225)
      for(let attempt=0;attempt<4&&occupied.some(other=>Math.abs(x-other.x)<90&&Math.abs(y-other.y)<34);attempt++)y+=34
      if(y>floor){tag.el.hidden=true;continue}
      occupied.push({x,y,car:car.id})
      place(tag.el,x,y)
    }
    for(const [i,el] of bays.entries()){
      const bay=repairBays[i]
      const screen=Math.hypot(bay.x-r.x,bay.s-r.s)<29?project(bay.x,bay.s,1.97,width,height):null
      el.hidden=!screen||screen.y>floor||screen.y<height*.24||occupied.some(o=>Math.abs(screen.x-o.x)<75&&Math.abs(screen.y-o.y)<27)
      if(el.hidden)continue
      const time=Math.max(0,Math.ceil(r.pitTimes[i]-r.time))
      el.dataset.cooling=String(time>0)
      const text=time?choose('维修站 ', 'REPAIR ')+time+'s':choose('维修区 +25','REPAIR +25')
      if(el.textContent!==text)el.textContent=text
      place(el,clamp(screen.x,54,width-54),screen.y)
    }
    for(const pop of pops){
      if(!pop.event)continue
      const event=pop.event
      const life=event.kind==='damage'?.76:1.27
      const age=pop.age
      pop.age+=dt
      if(age>life){pop.event=null;pop.el.hidden=true;continue}
      const car=r.cars[event.car]
      const screen=project(car.x,car.s,event.kind==='damage'?2.11:3.36,width,height)
      if(!screen){pop.el.hidden=true;continue}
      const ascent=r.reduceMotion?0:Math.round(48*age)
      const nudge=event.car===0?-25:event.car%2===0?20:-17
      const x=clamp(screen.x+nudge,52,width-52)
      const tag=occupied.find(slot=>slot.car===event.car)
      const top=Math.max(height*.238,214)
      let y=clamp(screen.y-ascent,top,floor-12)
      if(tag){
        if(event.kind==='wreck')y=clamp(Math.min(y,tag.y-51),top,floor-12)
        else if(event.kind==='damage')y=clamp(Math.max(y,tag.y+12),top,floor-12)
      }
      pop.el.hidden=false
      pop.el.style.opacity=clamp((life-age)*4,0,1)
      pop.el.style.transform='translate(-50%, -50%) scale('+(r.reduceMotion?1:1+.26*Math.exp(-age*11))+')'
      place(pop.el,x,y)
    }
  }
}
