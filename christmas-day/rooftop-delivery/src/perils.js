import * as T from 'three'
import {roofDangers,bellPose,lipPhase,iciclePose,windPose} from './hazards.js'
import {mesh,group,block,ball,glow,material,tube,rand} from './art.js'

function hangingBell(scene,m,spec){
  const frame=group(scene,spec.x,spec.y,spec.z)
  const arm=group(frame)
  block(frame,m.frame,0,.05,0,.26,.17,1.20)
  for(const z of [-.71,.67]){
    block(frame,m.wood,0,-1.24,z,.15,2.76,.14)
    block(frame,m.brass,0,-.08,z,.25,.13,.25)
  }
  for(let i=0;i<5;i++){
    const link=mesh(arm,new T.TorusGeometry(.080,.018,8,16),m.brass,0,-.26-i*.184,0)
    link.rotation.y=i%2?Math.PI*.5:0
  }
  const form=[[0,.37],[.15,.33],[.27,.20],[.35,-.04],[.43,-.19],[.49,-.26],[.44,-.34],[.35,-.25],[.28,-.12],[.20,.16],[0,.26]]
  mesh(arm,new T.LatheGeometry(form.map(p=>new T.Vector2(...p)),30),m.gold,0,-spec.length,0)
  const ring=mesh(arm,new T.TorusGeometry(.45,.042,8,30),m.brass,0,-spec.length-.26,0)
  ring.rotation.x=Math.PI*.5
  ball(arm,m.red,0,-spec.length-.37,0,.12)
  for(const side of [-1,1]){
    const knot=ball(arm,m.red,side*.20,-spec.length+.30,.023,.24,.071,.073)
    knot.rotation.z=side*.36
  }
  return arm
}

function brittleRoof(scene,m){
  const s=roofDangers.lip,roof=group(scene,(s.x1+s.x2)*.5,s.y,(s.z1+s.z2)*.5)
  const pieces=[]
  const w=(s.x2-s.x1)/4,d=(s.z2-s.z1)/5
  const damaged=new T.MeshStandardMaterial({color:0xa07583,map:m.tiles.map,normalMap:m.tiles.normalMap,roughness:.87})
  const warning=new T.MeshBasicMaterial({color:0x422d3d})
  for(let i=0;i<20;i++){
    const x=(i%4-1.5)*w,z=(Math.floor(i/4)-2)*d
    const piece=block(roof,i%3===0?damaged:m.tiles,x,-s.thick*.5,z,w-.013,s.thick,d-.014)
    pieces.push({piece,x,z})
  }
  const cracks=[]
  for(const side of [-1,1]){
    const x=side*.62
    cracks.push(tube(roof,warning,[[x-.27,.014,-1.37],[x+.03,.014,-.81],[x-.15,.014,-.37],[x+.22,.014,.08],[x-.21,.014,.70],[x+.12,.014,1.33]],.021))
    cracks.push(tube(roof,warning,[[x+.14,.014,.12],[x+.43,.014,.42],[x+.38,.014,.86]],.015))
  }
  block(scene,m.gold,s.x2+.105,s.y+.028,(s.z1+s.z2)*.5,.075,.035,s.z2-s.z1-.11)
  return r=>{
    const pose=lipPhase(r)
    roof.visible=pose.drop<.72
    for(const crack of cracks)crack.visible=!pose.broken
    for(const [i,tile] of pieces.entries()){
      const {piece,x,z}=tile,t=Math.max(0,pose.drop-(i%5)*.024)
      const tremor=pose.age&&!pose.broken?Math.sin(r.time*49+i*1.91)*.022:0
      piece.position.set(x+(rand(i+3)-.5)*t,tremor-s.thick*.5-7.4*t*t,z+(rand(i+221)-.5)*t)
      piece.rotation.set((rand(i+25)-.5)*4*t,0,(rand(i+46)-.5)*4.6*t)
    }
    warning.color.setHex(pose.age&&Math.sin(r.time*36)>.12?0xf88578:0x533746)
  }
}

export function addRoofDangers(scene,town,map){
  const m=town.m
  const bells=roofDangers.bells.map(b=>hangingBell(scene,m,b))
  const drawBrittle=brittleRoof(scene,m)
  const iceMaterial=material(0x94d3e4,{roughness:.26,metalness:.19})
  const glaze=material(0x7ec6d8,{roughness:.28,metalness:.21,transparent:true,opacity:.34,depthWrite:false})
  block(scene,glaze,-1.075,2.961,-48.28,4.35,.021,3.97)
  block(scene,m.green,-3.98,2.969,-48.16,1.13,.036,3.98)
  for(let i=0;i<8;i++)block(scene,m.brass,-3.98,2.993,-46.34-i*.49,.84,.021,.030)

  const shards=roofDangers.icicles.map(c=>{
    const g=group(scene,c.x,c.y,c.z)
    const ice=group(g)
    const geo=new T.ConeGeometry(.28,.91,7,1)
    mesh(ice,geo,iceMaterial,0,.46,0).rotation.z=Math.PI
    mesh(ice,new T.ConeGeometry(.14,.65,6),m.frost,.18,.59,.089).rotation.z=Math.PI+.15
    ball(ice,m.roofSnow,.01,.89,0,.28,.084,.23)
    const warning=mesh(g,new T.RingGeometry(c.radius*.79,c.radius,40),new T.MeshBasicMaterial({
      color:0xff6576,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,toneMapped:false}),0,.064,0)
    warning.rotation.x=-Math.PI*.5
    const flash=glow(g,map,0x80e5ff,0,.20,0,2.14,0)
    return {ice,warning,flash}
  })

  const winds=roofDangers.winds.map(w=>{
    const root=group(scene)
    const approach=w.z2+.40
    const streamers=[]
    for(const x of [w.x1+.42,-.88,w.x2-.64]){
      block(root,m.frame,x,w.y+.68,approach,.10,1.32,.095)
      ball(root,m.gold,x,w.y+1.34,approach,.073)
      const flag=group(root,x,w.y+1.19,approach)
      const cloth=material(0xe9bd77,{emissive:0x754c2f,emissiveIntensity:.46,side:T.DoubleSide})
      const plane=new T.PlaneGeometry(.65,.26,9,2)
      const orig=plane.attributes.position.array.slice()
      mesh(flag,plane,cloth,w.dir*.325,0,0)
      streamers.push({flag,plane,orig,cloth})
    }
    const snow=Array.from({length:18},(_,i)=>{
      const streak=glow(root,map,0xb9eafa,0,0,0,.48+rand(i+5)*.70,0)
      streak.scale.set(1.20+rand(i+62)*1.36,.09+rand(i+13)*.15,1)
      streak.material.rotation=w.dir*.08
      return streak
    })
    const floor=mesh(root,new T.PlaneGeometry(w.x2-w.x1,w.z2-w.z1),new T.MeshBasicMaterial({color:0x8bc6ed,
      transparent:true,opacity:.11,depthWrite:false,side:T.DoubleSide}), (w.x1+w.x2)*.5,w.y+.047,(w.z1+w.z2)*.5)
    floor.rotation.x=-Math.PI*.5
    return {streamers,snow,floor,w}
  })
  return {
    draw(r){
      for(const [i,arm] of bells.entries())arm.rotation.x=-bellPose(roofDangers.bells[i],r.time).angle
      drawBrittle(r)
      for(const [i,o] of shards.entries()){
        const c=roofDangers.icicles[i],p=iciclePose(c,r.time)
        o.ice.visible=p.visible;o.ice.position.y=p.y-c.y
        o.warning.material.opacity=p.warning?(p.warning*.78+.18):p.dropping?.86:0
        o.flash.material.opacity=p.impact?.97:0
      }
      for(const row of winds){
        const {w,streamers,snow,floor}=row,pose=windPose(w,r.time)
        const strength=pose.strength+pose.warning*.42
        floor.material.opacity=.075+strength*.17
        for(const {flag,plane,orig,cloth} of streamers){
          flag.rotation.z=w.dir*(strength*.25-.41)
          cloth.color.setHex(strength>.42?0xf96b70:0xdbb975)
          const a=plane.attributes.position
          for(let j=0;j<a.count;j++){
            const x=orig[j*3]
            a.setZ(j,Math.sin(x*8.1-r.time*(6+strength*11))*(x*w.dir+.36)*(.11+strength*.29))
          }
          a.needsUpdate=true
        }
        for(const [i,d] of snow.entries()){
          const f=(r.time*(.32+strength*.49)+rand(i+71))%1
          d.position.set(w.dir>0?w.x1+f*(w.x2-w.x1):w.x2-f*(w.x2-w.x1),
            w.y+.13+rand(i+26)*1.31,w.z1+rand(i+107)*(w.z2-w.z1))
          d.material.opacity=strength*(.41+rand(i+200)*.34)
        }
      }
    },
  }
}
