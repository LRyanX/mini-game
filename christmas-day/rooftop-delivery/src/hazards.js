const phase=(time,period)=>(time%period+period)%period
const ease=t=>t*t*(3-2*t)
const clamp=x=>Math.min(1,Math.max(0,x))

export const roofDangers={
  bells:[
    {x:.38,y:4.46,z:-24.20,period:3.24,offset:0,length:1.62,radius:.50},
    {x:-1.97,y:4.47,z:-25.21,period:3.66,offset:1.48,length:1.62,radius:.49},
  ],
  lip:{x1:4.36,x2:6.69,z1:-49.36,z2:-46.58,y:4.70,thick:.43,delay:.73},
  icicles:[
    {x:.44,z:-47.43,y:2.93,offset:.85,radius:.86},
    {x:-1.13,z:-48.08,y:2.93,offset:2.45,radius:1.04},
    {x:-2.42,z:-49.33,y:2.93,offset:3.66,radius:.87},
  ],
  winds:[
    {x1:-4.86,x2:3.85,z1:-94.25,z2:-91.01,y:6.50,dir:-1,offset:0},
    {x1:-7.70,x2:2.03,z1:-105.45,z2:-102.94,y:6.74,dir:1,offset:1.12},
  ],
}

export function bellPose(b,time){
  const angle=.88*Math.sin((time+b.offset)*Math.PI*2/b.period)
  return {angle,y:b.y-Math.cos(angle)*b.length,z:b.z+Math.sin(angle)*b.length}
}

export function lipPhase(r){
  if(r.roof.lipAt===null)return {age:0,drop:0,broken:false}
  const age=r.time-r.roof.lipAt
  return {age,drop:Math.max(0,age-roofDangers.lip.delay),broken:age>=roofDangers.lip.delay}
}

export function iciclePose(c,time){
  const elapsed=phase(time+c.offset,4.86),fall=clamp((elapsed-1.12)/.46)
  return {
    warning:elapsed<1.12?elapsed/1.12:0,
    dropping:elapsed>=1.12&&elapsed<1.58,
    impact:elapsed>=1.58&&elapsed<1.74,
    y:c.y+.05+2.76*(1-fall*fall),
    visible:elapsed<1.58,
    cycle:Math.floor((time+c.offset)/4.86),
  }
}

export function windPose(w,time){
  const elapsed=phase(time+w.offset,4.65)
  return {
    warning:elapsed>=1.68&&elapsed<2.43?(elapsed-1.68)/.75:0,
    strength:ease(clamp((elapsed-2.43)/.25))*ease(clamp((3.94-elapsed)/.35)),
    cycle:Math.floor((time+w.offset)/4.65),
  }
}

export function windAt(p,time){
  for(const w of roofDangers.winds){
    if(p.y<w.y-.18||p.x<w.x1||p.x>w.x2||p.z<w.z1||p.z>w.z2)continue
    return w.dir*windPose(w,time).strength
  }
  return 0
}
