import * as T from 'three'
import {inlet,floePose,windGap,gustPose,clamp} from './game.js'
import {ground,group,mesh,box,ball,star,glow,tube,mat,random,tau} from './geometry.js'

function oval(root,m,e,y,radius){
  const p=[]
  for(let j=0;j<=66;j++){
    const a=j*tau/66
    p.push([e.x+e.rx*Math.cos(a),y,e.z+e.rz*Math.sin(a)])
  }
  return tube(root,m,p,radius)
}
function dockPillars(root,m,map,x,z){
  for(const side of [-1,1]){
    const p=group(root,x,0,z+side*.94)
    box(p,m.trim,0,.68,0,.14,1.36,.15)
    box(p,m.snow,0,1.33,0,.25,.08,.22)
    box(p,m.lamp,0,1.51,0,.21,.23,.21)
    glow(p,map,0xffc080,0,1.52,0,1.49,.62)
  }
}
export function createChallenges(scene,m,map){
  const root=group(scene)
  const rim=mat(0x67b3d5,{roughness:.48,metalness:.30})
  const deckColor=mat(0x9be0ed,{map:m.thin.map,normalMap:m.thin.normalMap,roughness:.54})
  const rippleMat=new T.MeshBasicMaterial({color:0xa3e5ff,transparent:true,opacity:.45,side:T.DoubleSide,depthWrite:false})
  ground(root,m.water,inlet,-.205)
  oval(root,rim,inlet,.013,.070)
  const pink=mat(0xfaa19b,{emissive:0xbd4739,emissiveIntensity:.72})
  const teal=mat(0x82ffee,{emissive:0x1baa98,emissiveIntensity:.71})
  for(const side of [-1,1]){
    const x=inlet.x+side*(inlet.rx+.18)
    dockPillars(root,m,map,x,inlet.z)
    const step=box(root,m.wood,x,.035,inlet.z,.76,.10,1.45);step.rotation.y=.04*side
    for(let k=0;k<5;k++)box(root,m.brass,x-side*.20,.093,inlet.z+(k-2)*.245,.065,.034,.19)
  }
  const ferry=group(root,0,0,inlet.z),body=group(ferry),radii=floePose(0)
  const plane={x:0,z:0,rx:radii.rx,rz:radii.rz}
  ground(body,deckColor,plane,.210)
  oval(body,rim,plane,.052,.164)
  oval(body,m.snow,plane,.183,.095)
  for(const side of [-1,1]){
    const z=side*1.25
    box(body,m.green,0,.333,z,1.36,.25,.14)
    for(const x of [-.59,.59]){
      box(body,m.brass,x,.67,z,.11,.62,.115)
      ball(body,m.gold,x,1.00,z,.063)
    }
    box(body,m.red,0,.92,z,1.38,.08,.082)
  }
  for(let i=0;i<7;i++){
    const r=-1.11+i*.37
    box(body,m.brass,r,.225,0,.024,.025,1.34)
  }
  const signals=[-1,1].map(side=>{
    const x=side*1.29,z=side*.42
    const g=group(body,x,.20,z)
    box(g,m.brass,0,.52,0,.12,1.02,.12)
    const light=ball(g,teal,0,1.09,0,.12),lightFX=glow(g,map,0x91ffea,0,1.10,0,1.27,.80)
    return {light,lightFX}
  })
  const ripples=Array.from({length:9},(_,i)=>{
    const o=mesh(ferry,new T.RingGeometry(.29,.342,20,1,.6,Math.PI*1.67),rippleMat.clone(),0,-.178,0)
    o.rotation.x=-Math.PI*.50
    return {o,offset:i/9}
  })

  const flags=[]
  for(const [x,z] of [[-9.93,-16.06],[-4.25,-16.07],[-8.0,-21.57],[-5.13,-19.93]]){
    const pin=group(root,x,.02,z)
    box(pin,m.brass,0,.85,0,.085,1.70,.085)
    ball(pin,m.gold,0,1.77,0,.065)
    const fabric=new T.PlaneGeometry(.78,.31,14,3)
    const rest=fabric.attributes.position.array.slice()
    const color=mat(0xe4bf83,{emissive:0x5f3a55,side:T.DoubleSide})
    const flag=group(pin,0,1.42,0)
    mesh(flag,fabric,color,.38,0,0)
    glow(pin,map,0xffbf82,.026,.29,.016,.63,.29)
    flags.push({flag,fabric,rest,color})
  }
  const lee=ground(root,new T.MeshBasicMaterial({color:0xf3c777,transparent:true,opacity:.23,depthWrite:false}),
    {x:windGap.rock.x+1.68,z:windGap.rock.z,rx:1.66,rz:.70},.038)
  const shelterGlow=glow(root,map,0xffc678,windGap.rock.x+.19,.87,windGap.rock.z+.44,1.42,.68)
  star(root,m.gold,windGap.rock.x+.27,.70,windGap.rock.z+.52,.15)
  const streaks=Array.from({length:39},(_,i)=>{
    const p=glow(root,map,0xc8ecff,0,0,0,1,0)
    const len=.71+random(i+73)*1.87
    p.scale.set(len,.06+random(i+83)*.17,1);p.material.rotation=.07
    return {p,seed:random(i+152),y:.25+random(i+815)*2.60,z:windGap.z1+random(i+912)*(windGap.z2-windGap.z1)}
  })
  return {
    draw(r,wall){
      const current=floePose(r.floeTime),next=floePose(r.floeTime+.04)
      ferry.position.x=current.x
      ferry.position.y=Math.sin(wall*2.1)*.023
      const velocity=(next.x-current.x)/.04,sign=Math.sign(velocity)||1
      const dockSafe=current.dock&&(current.remaining>.39||r.floeHold>0)
      for(const {light,lightFX} of signals){
        light.material=dockSafe?teal:pink
        lightFX.material.color.setHex(dockSafe?0x91ffea:0xffa68d)
        lightFX.material.opacity=.54+Math.sin(wall*(dockSafe?4.1:8.1))*.20
      }
      for(const {o,offset} of ripples){
        const t=(offset+wall*.83)%1
        o.position.set(-sign*(1.05+t*2.01),-.178,(offset-.50)*1.86)
        o.scale.setScalar(.45+t*.72)
        o.material.opacity=(1-t)*clamp(Math.abs(velocity)*.29)
      }

      const wind=gustPose(r.time),strength=wind.force+wind.warning*.38
      lee.material.opacity=.20+strength*.22
      shelterGlow.material.opacity=.38+wind.force*.38
      for(const {flag,fabric,color,rest} of flags){
        flag.rotation.z=-.63+strength*.58
        color.color.setHex(wind.warning||wind.force>.07?0xef7886:0xe9c083)
        const a=fabric.attributes.position
        for(let i=0;i<a.count;i++){
          const x=rest[i*3]
          a.setZ(i,Math.sin(x*7.7-wall*(6+strength*12))*(x+.41)*(.07+strength*.38))
        }
        a.needsUpdate=true
      }
      for(const {p,seed,y,z} of streaks){
        const f=(seed+wall*(.18+strength*.41))%1
        const x=windGap.x1+f*(windGap.x2-windGap.x1)
        const lee=x>windGap.rock.x&&x<windGap.rock.x+3.55&&Math.abs(z-windGap.rock.z)<.72
        p.position.set(x,y,z+Math.sin(seed*32+wall)*.13)
        p.material.opacity=(lee?.11:.57)*strength
      }
    },
  }
}
