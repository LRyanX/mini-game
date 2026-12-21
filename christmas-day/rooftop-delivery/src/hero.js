import * as T from 'three'
import {group,ball,block,mesh,material,V,decoratedBox,tube,star} from './art.js'
import {clamp,soft} from './route.js'

function knitted(color){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const p=canvas.getContext('2d')
  p.fillStyle='#dbc8bf';p.fillRect(0,0,128,128)
  for(let y=0;y<128;y+=8)for(let x=0;x<128;x+=8){
    const k=(x+y)%16===0?1:-1
    p.strokeStyle='#ffffff88';p.lineWidth=1.25
    p.beginPath();p.moveTo(x+2,y+1);p.quadraticCurveTo(x+3+k,y+5,x+5,y+7);p.stroke()
    p.strokeStyle='#806d6f47';p.beginPath();p.moveTo(x+1,y+2);p.lineTo(x+3,y+7);p.stroke()
  }
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1)
  return material(color,{map:t,roughness:.86})
}
function profile(root,m,points,x=0,y=0,z=0){
  return mesh(root,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),32),m,x,y,z)
}
function stitch(root,m,a,b,offset){
  for(let i=0;i<7;i++){
    const t=(i+.5)/7
    const o=ball(root,m,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,offset,.014,.008,.010)
    o.rotation.z=.35
  }
}
function curvedCap(root,m){
  const ring=24,slices=17,vertices=[],uv=[],indices=[]
  for(let i=0;i<=slices;i++){
    const t=i/slices,r=.265*(1-t)**.84+.016
    for(let j=0;j<=ring;j++){
      const a=j/ring*Math.PI*2
      vertices.push(Math.sin(a)*r-.28*t*t,t*.46-.081*t**4,Math.cos(a)*r*.86-.115*t*t)
      uv.push(j/ring,t)
      if(i<slices&&j<ring){
        const k=i*(ring+1)+j
        indices.push(k,k+1,k+ring+1,k+1,k+ring+2,k+ring+1)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  mesh(root,geometry,m)
}
export function makeElf(scene,town,map){
  const m=town.m,coat=knitted(0x15816c),red=knitted(0xc62e4f),trouser=knitted(0x214052)
  const skin=material(0xe8a479,{roughness:.54}),cheek=material(0xea8c7d),hair=material(0x51332c)
  const fur=material(0xf3e4cb,{roughness:.94}),boot=material(0x4e2f36,{roughness:.55}),leather=material(0x382730)
  const iris=material(0x31606c),pupil=material(0x1c1527),eyeWhite=material(0xfff1e3)
  const actor=group(scene),body=group(actor)
  const coatShape=profile(body,coat,[[0,.59],[.27,.60],[.31,.64],[.27,.72],[.217,.87],[.208,.98],[.245,1.14],[.285,1.23],[.252,1.33],[.14,1.40],[0,1.41]])
  coatShape.scale.z=.71
  profile(body,fur,[[.264,.63],[.31,.613],[.316,.632],[.299,.663],[.284,.67]]).scale.z=.73
  profile(body,leather,[[.222,.803],[.245,.81],[.245,.875],[.224,.891]]).scale.z=.78
  const buckle=mesh(body,new T.TorusGeometry(.061,.013,10,4),m.gold,0,.85,.204)
  buckle.rotation.z=Math.PI*.25
  block(body,m.gold,0,.852,.215,.092,.013,.018)
  const seam=[[0,.883,.164],[0,1.04,.176],[0,1.27,.215]]
  tube(body,m.green,seam,.014)
  for(const y of [.944,1.035,1.13,1.216])ball(body,m.gold,.034,y,.204,.025,.021,.017)
  for(const side of [-1,1])stitch(body,m.cream,[side*.15,.68],[side*.22,.80],.158)
  const scarf=profile(body,red,[[.11,1.341],[.193,1.352],[.216,1.379],[.211,1.436],[.160,1.465],[.11,1.445]])
  scarf.scale.z=.87
  const tail=group(body,.16,1.37,-.12)
  tube(tail,red,[[0,0,0],[.13,-.085,-.15],[.22,-.26,-.19],[.21,-.39,-.24]],.064)
  for(let n=0;n<5;n++)ball(tail,m.cream,.176+n*.021,-.397,-.245,.011,.040,.013)
  const head=group(body,0,1.44,.006)
  ball(head,skin,0,.167,0,.249,.247,.205)
  ball(head,hair,0,.259,-.080,.253,.183,.149)
  for(const side of [-1,1]){
    const ear=ball(head,skin,side*.244,.181,.008,.095,.051,.044)
    ear.rotation.z=side*.52
    const inner=ball(head,cheek,side*.257,.181,.037,.055,.029,.022)
    inner.rotation.z=side*.52
    ball(head,m.gold,side*.239,.139,.036,.017)
    ball(head,cheek,side*.135,.112,.165,.061,.027,.026)
    const eye=group(head,side*.089,.204,.178)
    ball(eye,eyeWhite,0,0,0,.063,.059,.025)
    ball(eye,iris,side*.006,.001,.020,.035,.047,.015)
    ball(eye,pupil,side*.006,.001,.033,.018,.031,.010)
    ball(eye,eyeWhite,-.009,.016,.042,.010,.011,.006)
    tube(head,hair,[[side*.046,.278,.171],[side*.089,.293,.185],[side*.136,.278,.177]],.013)
  }
  ball(head,skin,0,.151,.208,.046,.039,.045)
  tube(head,cheek,[[-.058,.092,.178],[0,.074,.198],[.059,.098,.181]],.010)
  const hat=group(head,0,.299,-.012)
  curvedCap(hat,red)
  const band=mesh(hat,new T.TorusGeometry(.248,.045,12,38),fur,0,.019,.002)
  band.rotation.x=Math.PI*.5;band.scale.y=.85
  const pom=ball(hat,fur,-.28,.381,-.115,.074)
  for(let i=0;i<8;i++)ball(hat,fur,-.28+Math.sin(i*2.39)*.047,.381+Math.cos(i*2.39)*.036,-.11,.038)
  const pack=decoratedBox(body,m,.40,.43,.235,m.red)
  pack.position.set(0,.814,-.282);pack.rotation.y=Math.PI+.09
  for(const side of [-1,1]){
    tube(body,leather,[[side*.15,.89,-.291],[side*.19,1.28,-.119],[side*.18,1.28,.116],[side*.116,.99,.167]],.029)
    ball(body,m.gold,side*.115,1.014,.190,.029,.037,.011)
  }
  const arms=[],legs=[]
  for(const side of [-1,1]){
    const upper=group(body,side*.256,1.224,0)
    const sleeve=ball(upper,coat,side*.022,-.121,0,.097,.178,.099)
    sleeve.rotation.z=side*.13
    const lower=group(upper,side*.043,-.244,0)
    ball(lower,coat,side*.012,-.087,0,.082,.115,.079)
    ball(lower,fur,side*.013,-.171,.002,.089,.044,.084)
    ball(lower,red,side*.015,-.225,.012,.077,.073,.065)
    ball(lower,red,side*-.028,-.225,.046,.041,.042,.045)
    arms.push([upper,lower])
    const leg=group(actor,side*.116,.652,0)
    ball(leg,trouser,0,-.139,.002,.106,.183,.103)
    const shin=group(leg,0,-.276,0)
    ball(shin,trouser,0,-.093,0,.083,.125,.077)
    const cuff=profile(shin,fur,[[.067,-.151],[.102,-.15],[.106,-.193],[.078,-.21]])
    cuff.scale.z=.87
    ball(shin,boot,0,-.250,.025,.090,.098,.100)
    ball(shin,boot,0,-.309,.102,.101,.053,.169)
    ball(shin,leather,0,-.344,.106,.104,.026,.172)
    ball(shin,m.gold,0,-.278,.213,.018)
    legs.push([leg,shin])
  }
  const extra=decoratedBox(body,m,.26,.26,.25,m.green)
  extra.position.set(-.345,.78,.195);extra.rotation.y=.31
  const snowKey=star(body,m.gold,.29,1.03,-.31,.13)
  const shade=mesh(scene,new T.PlaneGeometry(1.15,1.08),new T.MeshBasicMaterial({map,color:0x382a46,transparent:true,opacity:.57,depthWrite:false}),0,0,0)
  shade.rotation.x=-Math.PI*.5
  let gait=0,yaw=Math.PI,strength=0
  function draw(r,dt,time,snap=false){
    const p=r.player,speed=Math.hypot(p.vx,p.vz),run=Boolean(p.on&&speed>.14&&p.moving),air=!p.on&&!r.resetAt
    const turn=r.finishAt?Math.atan2(.56,-1):r.started?p.yaw:-.49
    yaw+=Math.atan2(Math.sin(turn-yaw),Math.cos(turn-yaw))*(snap?1:Math.min(1,dt*15))
    actor.position.set(p.x,p.y,p.z);actor.rotation.y=yaw
    if(snap)gait=0
    if(run)gait+=dt*(7.2+speed*2.45)
    strength=T.MathUtils.lerp(strength,run?clamp(speed/2.8):0,Math.min(1,dt*11))
    const bob=Math.abs(Math.sin(gait))*strength*.051
    body.position.y=bob+(run?0:.011*Math.sin(time*2.9))
    body.rotation.x=run?.105:air?-.095:0
    body.rotation.z=Math.sin(gait)*.047*strength
    const cheer=r.finishAt?soft(1-Math.max(0,r.finishAt-r.time)/3):0
    head.rotation.z=Math.sin(gait+.6)*.046*strength
    head.rotation.x=air?-.14:Math.sin(time*2.7)*.025
    tail.rotation.x=-.35*strength-.30*(air?1:0)
    tail.rotation.z=Math.sin(time*7+gait*.67)*(.12+.16*strength)
    pom.scale.y=.074*(1+.09*Math.sin(gait))
    for(let i=0;i<2;i++){
      const phase=gait+i*Math.PI,swing=Math.sin(phase)
      const [leg,knee]=legs[i],[shoulder,elbow]=arms[i]
      leg.rotation.x=air?(i===0?-.57:.36):.60*swing*strength
      knee.rotation.x=air?.54:Math.max(0,-Math.cos(phase))*strength*.82
      shoulder.rotation.x=air?-1.05:-.66*swing*strength-cheer*.68
      shoulder.rotation.z=(i===0?1:-1)*(.12+.20*(air?1:0))
      elbow.rotation.x=-.15-.26*strength-cheer*.68
    }
    extra.visible=r.carrying
    snowKey.visible=r.garden.hasStar&&!r.garden.cleared
    snowKey.rotation.y=time*1.7
    shade.visible=Boolean(p.on);shade.position.set(p.x,p.y+.045,p.z)
  }
  return {draw}
}
