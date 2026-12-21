import * as T from 'three'
import {course,snowballPose,snowGateRise} from './route.js'
import {mesh,group,block,ball,star,glow,material,rand} from './art.js'

export function snowGarden(scene,town,map){
  const {garden}=course,m=town.m,gate=garden.gate
  const baseY=garden.y
  const root=group(scene)
  const ice=material(0x99c8dd,{roughness:.57,metalness:.13})
  const lantern=material(0xffbd79,{emissive:0xdc702c,emissiveIntensity:.52,roughness:.48})
  const danger=0xff6268
  const safe=0x72f6da
  const socket=group(root,gate.x,baseY,gate.z)
  const door=group(socket)
  const lock=new T.MeshStandardMaterial({color:0x8bcadb,emissive:0x448087,roughness:.37,metalness:.54,emissiveIntensity:.29})

  for(const [lo,hi] of [[-6.64,gate.x-gate.halfWidth],[gate.x+gate.halfWidth,9.06]]){
    const span=hi-lo,x=(lo+hi)*.5
    block(root,m.wood,x,baseY+.18,gate.z,span,.36,gate.depth+.10)
    block(root,m.green,x,baseY+1.57,gate.z,span,.23,gate.depth+.04)
    block(root,m.roofSnow,x,baseY+1.70,gate.z,span+.04,.08,gate.depth+.12)
    block(root,m.brass,x,baseY+.55,gate.z,span,.062,.09)
    for(let n=0;n<Math.ceil(span/.53);n++){
      const b=lo+.17+n*.53
      block(root,n%2?m.wood:m.frame,b,baseY+.95,gate.z,.118,1.26,.13)
      if(n%2===0)ball(root,lantern,b,baseY+1.38,gate.z+.12,.064)
    }
  }
  for(const side of [-1,1]){
    block(socket,m.frame,side*1.25,1.16,0,.28,2.32,.31)
    block(socket,m.brass,side*1.25,2.29,0,.37,.11,.48)
    block(socket,m.brass,side*1.25,.16,0,.35,.29,.39)
  }
  block(socket,m.wood,0,2.37,0,2.82,.19,.27)
  block(socket,m.roofSnow,0,2.48,0,2.87,.075,.34)
  block(door,lock,0,1.78,0,2.38,.092,.28)
  block(door,lock,0,.10,0,2.38,.14,.29)
  for(let i=0;i<7;i++){
    block(door,lock,(i-3)*.324,.95,0,.095,1.73,.17)
  }
  const badge=group(door,0,1.06,.16)
  mesh(badge,new T.CylinderGeometry(.37,.37,.10,20),m.brass).rotation.x=Math.PI*.5
  star(badge,lock,0,0,.07,.29)
  const badgeGlow=glow(badge,map,danger,0,0,.12,1.10,.43)

  const [sx,sy,sz]=garden.star
  const pedestal=group(root,sx,sy,sz)
  mesh(pedestal,new T.CylinderGeometry(.48,.61,.088,10),m.green,0,.050,0)
  mesh(pedestal,new T.TorusGeometry(.47,.027,9,32),m.gold,0,.10,0).rotation.x=Math.PI*.5
  const starKey=star(pedestal,m.gold,0,.66,0,.31)
  const keyHalo=glow(pedestal,map,0xffc576,0,.68,0,1.66,.71)
  const keyRing=mesh(pedestal,new T.RingGeometry(.423,.456,28),new T.MeshBasicMaterial({
    color:0xffcc80,transparent:true,opacity:.62,side:T.DoubleSide,fog:false
  }),0,.102,0)
  keyRing.rotation.x=Math.PI*.5

  const trackStart=-6.30,trackEnd=8.72
  const trackWidth=trackEnd-trackStart,trackCenter=(trackEnd+trackStart)*.5
  const lanes=garden.lanes.map((lane,i)=>{
    const z=lane.z,radius=lane.radius
    const signals=[]
    block(root,ice,trackCenter,baseY+.032,z,trackWidth, .031,.53)
    for(const side of [-1,1]){
      block(root,m.brass,trackCenter,baseY+.046,z+side*.272,trackWidth,.026,.031)
      for(let n=0;n<17;n++){
        const signal=block(root,new T.MeshBasicMaterial({color:0xa0bfd5}),trackStart+.29+n*.89,baseY+.064,z+side*.35,.098,.037,.102)
        signals.push(signal)
      }
    }
    const signX=lane.from>0?8.24:-5.86
    const launcher=group(root,signX,baseY,z)
    block(launcher,m.frame,0,.72,0,.30,1.4,1.14)
    block(launcher,m.roofSnow,0,1.48,0,.40,.10,1.35)
    block(launcher,m.brass,0,.15,0,.37,.27,1.20)
    const lens=mesh(launcher,new T.SphereGeometry(.133,16,12),new T.MeshBasicMaterial({color:danger}),0,1.57,.35)
    const warning=glow(launcher,map,danger,0,1.58,.36,1.13,0)
    const shell=group(root)
    const rolling=group(shell)
    ball(rolling,m.roofSnow,0,0,0,radius)
    for(let k=0;k<23;k++){
      const tilt=Math.acos(1-2*((k+.5)/23)),a=k*2.39996
      const x=Math.sin(tilt)*Math.cos(a),y=Math.cos(tilt),z=Math.sin(tilt)*Math.sin(a)
      ball(rolling,k%4===0?ice:m.frost,x*radius*.93,y*radius*.93,z*radius*.93,.048+rand(k+i*19)*.102)
    }
    const balls=garden.delays.map((delay,i)=>{
      const copy=i===0?shell:shell.clone(true)
      if(i!==0)root.add(copy)
      const dust=Array.from({length:5},()=>glow(root,map,0xc9e4ff,0,0,0,.58,0))
      return {delay,shell:copy,rolling:copy.children[0],dust}
    })
    return {lane,balls,signals,lens,warning}
  })
  function draw(r,now){
    const state=r.garden
    door.position.y=snowGateRise(r)
    badgeGlow.material.color.setHex(state.hasStar?safe:danger)
    lock.emissive.setHex(state.hasStar?0x118379:0x426579)
    lock.emissiveIntensity=state.hasStar?.64:.23
    starKey.visible=keyHalo.visible=keyRing.visible=!state.hasStar
    starKey.position.y=.69+Math.sin(now*3.8)*.11
    starKey.rotation.y=now*1.02
    keyHalo.position.y=starKey.position.y
    for(const item of lanes){
      const {lane,balls,signals,lens,warning}=item
      const pose=snowballPose(r,lane)
      const pulse=pose.warning?(.54+.46*Math.cos(now*20)):0
      const side=Math.sign(lane.to-lane.from)
      const moving=[]
      for(const ball of balls){
        const path=ball.delay?snowballPose(r,lane,ball.delay):pose
        ball.shell.visible=path.moving
        if(path.moving)moving.push(path.x)
        ball.shell.position.set(path.x,baseY+lane.radius,lane.z)
        ball.rolling.rotation.z=-(path.x-lane.from)/lane.radius
        for(const [n,puff] of ball.dust.entries()){
          const a=(now*2.3+n*.177)%1
          puff.visible=path.moving
          puff.position.set(path.x-side*(.45+a*1.23),baseY+.14+.26*a,lane.z+(rand(n+247)-.5)*.58)
          puff.scale.setScalar(.31+a*.57)
          puff.material.opacity=(1-a)*.65
        }
      }
      lens.material.color.setHex(pose.warning?danger:0x687891)
      warning.material.opacity=pulse*.88
      for(const signal of signals){
        const nearby=moving.some(x=>Math.abs(signal.position.x-x)<1.21)
        signal.material.color.setHex(nearby||pulse>.46?danger:state.cleared?safe:0x92b9cb)
      }
    }
  }
  return {draw}
}
