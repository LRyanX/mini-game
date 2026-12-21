import * as T from 'three'
import {group,mesh,star,rand,V,glow} from './art.js'
import {course,gust,clamp,soft,mix} from './route.js'

const TAU=Math.PI*2
function silk(parent,color){
  const n=40,positions=new Float32Array(n*6),ix=[]
  const geo=new T.BufferGeometry()
  for(let j=0;j<n-1;j++){const i=j*2;ix.push(i,i+1,i+2,i+1,i+3,i+2)}
  geo.setIndex(ix)
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
  const m=new T.MeshBasicMaterial({color,transparent:true,opacity:0,side:T.DoubleSide,
    blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
  const o=mesh(parent,geo,m);o.frustumCulled=false
  return {
    draw(alpha,fn){
      o.visible=alpha>.005
      if(!o.visible)return
      m.opacity=alpha
      for(let j=0;j<n;j++){
        const [x,y,z,w,angle]=fn(j/(n-1))
        const l=j*6
        const horizontal=Math.cos(angle)*w,vertical=Math.sin(angle)*w
        positions[l]=x-horizontal;positions[l+1]=y-vertical;positions[l+2]=z
        positions[l+3]=x+horizontal;positions[l+4]=y+vertical;positions[l+5]=z
      }
      geo.attributes.position.needsUpdate=true
    },
  }
}
export function sleighTakeoff(scene,town,map){
  const assembly=group(scene),color=[0xffc071,0xfff7cb,0x8ff6e6,0xff8fa2]
  const ribbon=color.map(c=>silk(assembly,c))
  const glowball=glow(assembly,map,0xffb56c,0,0,0,1,.7)
  const halo=mesh(assembly,new T.RingGeometry(.89,1.0,56),new T.MeshBasicMaterial({
    color:0xffdfae,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  const stars=Array.from({length:21},(_,i)=>{
    const m=new T.MeshBasicMaterial({color:color[i%color.length],transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
    return star(assembly,m,0,0,0,.113+(i%4)*.018)
  })
  const start=town.sleigh.position.clone(),position=V()
  function track(f,to){
    const t=soft((f-.27)/.73)
    return to.set(start.x+1.91*t+Math.sin(t*Math.PI)*.23,start.y+t*t*4.7,
      start.z-t*7.9)
  }
  function draw(r,t){
    const active=t>0&&t<=1
    assembly.visible=active
    if(!active)return
    const flight=clamp((t-.26)/.74)
    track(t,position)
    const l=soft(flight*3)
    glowball.position.copy(position).add(V(0,.9,-.28))
    glowball.scale.setScalar(2.5+4*l)
    glowball.material.opacity=l*(1-flight*.50)
    halo.position.copy(position);halo.position.y+=.65
    halo.rotation.set(Math.PI*.40,0,t*.62)
    halo.scale.setScalar(l*(1+flight*.9))
    halo.material.opacity=l*.77*(1-flight*.63)
    for(const [i,line] of ribbon.entries()){
      line.draw(l*(1-flight*.36)*.78,s=>{
        const p=track(Math.max(.22,t-s*(.26+i*.044)),V()),a=s*10+t*11+i*TAU/4
        return [p.x+Math.sin(a)*(.28+s*.58),p.y+.56+Math.cos(a)*(.21+s*.33),p.z+.72,
          (.088+i*.010)*Math.sin((s+.06)*2.9),a]
      })
    }
    for(const [i,o] of stars.entries()){
      const age=flight-.12-(i%4)*.046
      const boom=clamp(age*3.1),phase=i*2.4
      o.visible=age>0
      o.position.set(start.x+2.5+Math.sin(phase)*boom*(3.2+rand(i+3)*2.2),
        start.y+3.7+Math.cos(phase)*boom*3.6,-116.8-(i%3)*1.44-boom*.72)
      o.material.opacity=(1-boom)*.96
      o.scale.setScalar(.2+Math.sin(Math.PI*boom)*1.38)
      o.rotation.set(phase+t,t*4+phase,phase+t*5)
    }
  }
  return {draw,track}
}

export function craftEffects(scene,map){
  const {bridge}=course,root=group(scene)
  const sheets=[0xffc272,0xffedd2,0x81ffe4].map(c=>silk(root,c))
  const gustBands=[0xffd58d,0xfff0c9,0x83eaf4,0xffa8be].map(c=>silk(root,c))
  const charge=glow(root,map,0xffc46c,gust.x,gust.y+.09,gust.z,3,0)
  const ring=mesh(root,new T.TorusGeometry(.48,.028,10,40),new T.MeshBasicMaterial({
    color:0xffdcab,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  ring.rotation.x=Math.PI*.5
  let unwrap=-9,boost=-9
  return {
    reset(){unwrap=boost=-9},
    react(e){
      if(e.kind==='wake'&&e.tag==='bridge')unwrap=e.time
      if(e.kind==='gust')boost=e.time
    },
    draw(r){
      const opened=clamp((r.time-unwrap)/1.64),power=clamp((r.time-boost)/1.35)
      for(const [i,tape] of sheets.entries()){
        tape.draw(Math.sin(Math.PI*opened)*.96,s=>{
          const phase=s*9-i*TAU/3+opened*7,cast=soft(opened*1.07),z=bridge.z-bridge.length*s*cast
          return [bridge.x+Math.cos(phase)*(.42+i*.24)*s,Math.sin(phase)*(.30+s*.53)+.35+s*.53,z,
            (.11+i*.016)*(1-s*.80),phase+1.08]
        })
      }
      for(const [i,tape] of gustBands.entries()){
        const a=(1-power)**1.4*(power>0?.93:0)
        tape.draw(a,s=>{
          const phase=s*13+i*1.57+power*8.8
          return [mix(gust.x,r.player.x,s)+Math.cos(phase)*(.4+s*.41),
            gust.y+.12+s*Math.max(.59,r.player.y-gust.y+1.38)+Math.sin(phase)*.12,
            mix(gust.z,r.player.z,s)+Math.sin(phase)*(.35+s*.49),.093*(1-s*.75),phase]
        })
      }
      charge.material.opacity=(1-power)**2*.83*(power>0?1:0)
      ring.visible=power>0&&power<1
      ring.position.set(gust.x,gust.y+.11+power*.4,gust.z)
      ring.scale.setScalar(1+power*4.7)
      ring.material.opacity=(1-power)*.83
    },
  }
}
