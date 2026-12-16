import { clamp, mix } from './track.js'

export const shortcutWidth=2.7
export const shortcutGateSpeed=36
const entryLane=3.35
const sections=[
  {from:378,to:607,side:1,height:9.8},
  {from:840,to:1120,side:-1,height:10.8},
  {from:1195,to:1431,side:-1,height:8.4},
]

export function ringShortcuts(at) {
  return sections.map(section=>{
    const {from,to,side,height}=section
    const offset=side*entryLane
    const a=at(from,offset),b=at(to,offset)
    const span=to-from
    const handle=span*(side===1?.29:.32)
    const c={x:a.x+Math.sin(a.t)*handle,z:a.z-Math.cos(a.t)*handle}
    const d={x:b.x-Math.sin(b.t)*handle,z:b.z+Math.cos(b.t)*handle}
    function sample(s,x=0,h=0){
      if(s<from||s>to)return at(s,offset+x,h)
      const u=clamp((s-from)/span,0,1),v=1-u
      const tangentX=v*v*(c.x-a.x)+2*u*v*(d.x-c.x)+u*u*(b.x-d.x)
      const tangentZ=v*v*(c.z-a.z)+2*u*v*(d.z-c.z)+u*u*(b.z-d.z)
      let t=Math.atan2(tangentX,-tangentZ)
      const reference=at(s).t
      t+=2*Math.PI*Math.round((reference-t)/(2*Math.PI))
      const px=v**3*a.x+3*v*v*u*c.x+3*v*u*u*d.x+u**3*b.x
      const pz=v**3*a.z+3*v*v*u*c.z+3*v*u*u*d.z+u**3*b.z
      const rise=Math.sin(Math.PI*u)
      const ratio=Math.hypot(tangentX,tangentZ)*3/span
      const g=Math.atan((b.y-a.y+height*Math.PI*Math.sin(2*Math.PI*u))/span/Math.max(.25,ratio))
      return {x:px+x*Math.cos(t),z:pz+x*Math.sin(t),y:mix(a.y,b.y,u)+height*rise*rise+h,t,g,ratio}
    }
    return {...section,offset,at:sample}
  })
}
