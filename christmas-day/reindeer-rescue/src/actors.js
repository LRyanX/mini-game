import * as T from 'three'
import {mix,elevation} from './game.js'
import {group,mesh,box,ball,tube,segment,mat,glow,star,vec} from './geometry.js'

function shadow(root,map,w,d){
  const o=mesh(root,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
    map,color:0x10243d,transparent:true,opacity:.70,depthWrite:false
  }))
  o.rotation.x=-Math.PI*.5;return o
}
function roundedShape(points){
  const s=new T.Shape()
  for(const [i,p] of points.entries())i?s.lineTo(...p):s.moveTo(...p)
  s.closePath()
  return new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:true,bevelSegments:3,bevelThickness:.06,bevelSize:.06})
}
export function sledModel(scene,m,map){
  const root=group(scene),body=group(root),shadowBlob=shadow(scene,map,2.45,3.9)
  const chassis=roundedShape([[-1.28,.03],[1.12,.03],[1.48,.23],[1.42,.52],[1.05,.56],[.72,.38],[-.84,.51],[-1.28,.70],[-1.39,.49]])
  for(const sign of [-1,1]){
    const x=sign*.62
    mesh(body,chassis,m.red,x,.27,0).rotation.y=-Math.PI*.5
    tube(body,m.gold,[[x,.89,-1.28],[x,.76,-.88],[x,.67,-.04],[x,.64,.70],[x,.90,1.41]],.038)
    tube(body,m.brass,[[x,.11,-1.48],[x,.088,-.81],[x,.088,.70],[x,.17,1.38],[x,.46,1.65],[x,.59,1.57]],.072)
    for(const z of [-.86,.72])segment(body,m.brass,[x,.125,z],[x,.41,z],.055)
    for(const z of [-1.0,-.7,.68,1])ball(body,m.gold,x+sign*.045,.49,z,.037)
    ball(body,m.lamp,x,.77,1.33,.117,.094,.102)
    glow(body,map,0xffc575,x,.78,1.45,.87,.82)
  }
  box(body,m.wood,0,.42,0,1.22,.17,2.64)
  ball(body,m.green,0,.63,-.41,.54,.19,.68)
  box(body,m.green,0,1.01,-.94,1.05,.67,.18)
  tube(body,m.gold,[[-.56,.72,-1.1],[-.51,1.33,-1.02],[0,1.39,-1.0],[.51,1.33,-1.02],[.56,.72,-1.1]],.040)
  const emblem=star(body,m.gold,.0,.70,1.39,.22)
  emblem.rotation.y=0
  ball(body,m.brass,0,.28,-1.48,.082)
  const driver=group(body,0,.65,-.33)
  ball(driver,m.coat,0,.34,.05,.32,.36,.22)
  ball(driver,m.fur,0,.60,.08,.30,.10,.24)
  ball(driver,m.skin,0,.84,.11,.226,.235,.195)
  ball(driver,m.hair,0,.88,-.02,.238,.218,.119)
  for(const side of [-1,1]){
    ball(driver,m.skin,side*.224,.864,.102,.075,.056,.058)
    ball(driver,m.eyes,side*.071,.87,.279,.019,.028,.013)
    segment(driver,m.coat,[side*.26,.46,.09],[side*.35,.22,.57],.080)
    ball(driver,m.fur,side*.35,.22,.56,.09)
    ball(driver,m.leather,side*.35,.21,.62,.075)
  }
  ball(driver,m.skin,0,.82,.295,.042)
  const hat=mesh(driver,new T.ConeGeometry(.23,.44,27),m.hat,0,1.207,.076);hat.rotation.z=.28
  ball(driver,m.fur,0,1.0,.105,.24,.056,.21)
  ball(driver,m.fur,-.06,1.43,.081,.066)
  tube(driver,m.red,[[.19,.62,.08],[.30,.56,-.125],[.37,.42,-.31],[.33,.25,-.46]],.060)
  tube(body,m.brass,[[-.43,.84,.49],[-.40,.93,.73],[0,.951,.80],[.40,.93,.73],[.43,.84,.49]],.035)
  return {
    root,
    update(p,t,dt,recover,clock){
      const base=elevation(p,clock)
      root.position.set(p.x,base-(recover?Math.min(.99,recover*.92):0),p.z)
      root.rotation.y=p.yaw;body.rotation.x=recover?.28:0
      const speed=Math.hypot(p.vx,p.vz)
      body.rotation.z=mix(body.rotation.z,Math.sin(t*13)*speed*.0027,dt*8)
      shadowBlob.position.set(p.x,base+.012,p.z);shadowBlob.rotation.z=-p.yaw
    }
  }
}

export function deerModel(scene,m,map,spec){
  const root=group(scene),body=group(root),shadowBlob=shadow(scene,map,1.8,2.8)
  const ribbon=mat(spec.color,{metalness:.06,roughness:.40})
  ball(body,m.furBrown,0,1.03,-.19,.34,.38,.62)
  ball(body,m.furLight,0,.92,.03,.295,.27,.53)
  ball(body,m.furBrown,0,1.245,.35,.255,.39,.29).rotation.x=.27
  ball(body,m.furLight,0,1.27,.49,.195,.36,.175)
  ball(body,m.furBrown,0,1.15,-.70,.115,.11,.20).rotation.x=.29
  ball(body,m.furLight,0,1.15,-.81,.084,.075,.104)
  const head=group(body,0,1.64,.47)
  ball(head,m.furBrown,0,.06,.071,.231,.236,.249)
  ball(head,m.furLight,0,-.075,.269,.168,.122,.184)
  ball(head,m.eyes,0,-.026,.395,.102,.064,.069)
  const eyeShine=new T.MeshBasicMaterial({color:0xffeff2})
  for(const side of [-1,1]){
    const ear=ball(head,m.furBrown,side*.232,.122,-.045,.164,.056,.102)
    ear.rotation.z=side*.54;ear.rotation.y=-side*.30
    const inner=ball(head,m.ear,side*.258,.133,.024,.091,.024,.067)
    inner.rotation.z=side*.36
    ball(head,m.eyes,side*.158,.104,.245,.042,.054,.030)
    ball(head,eyeShine,side*.151,.122,.272,.012)
    tube(head,m.antler,[[side*.121,.193,-.044],[side*.173,.307,-.072],[side*.246,.477,-.068],[side*.292,.67,.024],[side*.285,.782,.107]],.031)
    tube(head,m.antler,[[side*.193,.379,-.069],[side*.161,.482,.064],[side*.15,.592,.097]],.022)
    tube(head,m.antler,[[side*.262,.533,-.046],[side*.377,.656,-.125],[side*.390,.735,-.122]],.022)
    tube(head,m.antler,[[side*.28,.611,-.010],[side*.21,.706,.103],[side*.20,.751,.103]],.018)
  }
  mesh(body,new T.TorusGeometry(.235,.043,12,28),ribbon,0,1.33,.402).rotation.x=Math.PI*.42
  ball(body,m.gold,0,1.225,.646,.073)
  glow(body,map,spec.color,0,1.18,.676,.58,.38)
  const legs=[]
  for(const side of [-1,1])for(const front of [-1,1]){
    const pivot=group(body,side*.215,.953,front>0?.265:-.524)
    ball(pivot,m.furBrown,0,-.151,-.029,.098,.202,.107)
    const shin=group(pivot,0,-.322,-.049)
    ball(shin,m.furLight,0,-.172,.027,.059,.201,.081)
    ball(shin,m.leather,0,-.325,.045,.079,.096,.107)
    legs.push({pivot,shin,phase:side*front*Math.PI*.5})
  }
  return {
    root,
    update(d,sled,t,dt,visible=true,clock){
      root.visible=shadowBlob.visible=visible
      if(!visible)return
      const speed=Math.hypot(d.vx,d.vz)
      const step=speed>.13?Math.min(1,speed/3.3):0
      const base=elevation(d,clock)
      root.position.set(d.x,base,d.z);root.rotation.y=d.yaw
      const target=step?0:Math.atan2(sled.x-d.x,sled.z-d.z)-d.yaw
      head.rotation.y=mix(head.rotation.y,Math.max(-.51,Math.min(.51,Math.atan2(Math.sin(target),Math.cos(target)))),dt*2.2)
      head.rotation.x=Math.sin(t*2.9+d.id)*.07
      body.position.y=Math.sin(t*11.8)*.066*step
      for(const leg of legs){
        const stride=Math.sin(t*(7.2+speed*.81)+leg.phase)
        leg.pivot.rotation.x=.59*stride*step
        leg.shin.rotation.x=Math.max(0,-stride)*-.59*step
      }
      shadowBlob.position.set(d.x,base+.014,d.z);shadowBlob.rotation.z=-d.yaw
    }
  }
}
export function tether(scene,m){
  const rope=new T.Group();scene.add(rope)
  const pieces=Array.from({length:13},()=>mesh(rope,new T.CylinderGeometry(.027,.031,1,8),m.rope.clone()))
  const a=vec(),b=vec(),direction=vec(),axis=vec(0,1,0),tint=new T.Color(),strained=new T.Color(0xff6a62)
  return (r,time)=>{
    rope.visible=Boolean(r.rope)
    if(!r.rope)return
    const p=r.sled,d=r.deer[r.rope.id]
    const gx=Math.sin(p.yaw),gz=Math.cos(p.yaw)
    const side=(d.x-p.x)*gx+(d.z-p.z)*gz
    const grip=Math.max(-.92,Math.min(.99,side*.46))
    const sx=p.x+grip*gx,sz=p.z+grip*gz
    const slack=(r.rope.long?.55:.30)*(1-r.rope.tension)
    tint.set(0xe9cc88).lerp(strained,r.rope.tension)
    const point=(t,out)=>out.set(mix(sx,d.x,t)+Math.sin(t*Math.PI)*Math.sin(time*13)*slack*.22,
      mix(elevation(p,r.floeTime)+.47,elevation(d,r.floeTime)+1.08,t)-Math.sin(t*Math.PI)*slack,mix(sz,d.z,t))
    for(const [i,o] of pieces.entries()){
      point(i/pieces.length,a);point((i+1)/pieces.length,b)
      direction.subVectors(b,a)
      o.position.copy(a).lerp(b,.5);o.scale.y=direction.length()+.012
      o.quaternion.setFromUnitVectors(axis,direction.normalize());o.material.color.copy(tint)
    }
  }
}
