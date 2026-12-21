import * as T from 'three'
import {terrain,course,seals,goal,clamp,mix,soft,stairPose,bridgeLength,liftY,swingAngle,parcelScale,trolleyZ} from './route.js'

const cube=new T.BoxGeometry()
const sphere=new T.SphereGeometry(1,21,14)
const cylinder=new T.CylinderGeometry(1,1,1,23)
const cone=new T.ConeGeometry(1,1,10)
export const V=(...p)=>new T.Vector3(...p)
const TAU=Math.PI*2
export const rand=i=>T.MathUtils.euclideanModulo(Math.sin(i*217.838+37.31)*7468.312,1)
export const material=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.68,...options})
export function mesh(root,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m)
  o.position.set(x,y,z);root.add(o);return o
}
export function group(root,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);root.add(o);return o
}
export function block(root,m,x,y,z,w,h,d){
  const o=mesh(root,cube,m,x,y,z);o.scale.set(w,h,d);return o
}
export function ball(root,m,x,y,z,w,h=w,d=w){
  const o=mesh(root,sphere,m,x,y,z);o.scale.set(w,h,d);return o
}
export function tube(root,m,positions,r){
  const curve=new T.CatmullRomCurve3(positions.map(p=>V(...p)))
  return mesh(root,new T.TubeGeometry(curve,Math.max(13,positions.length*2),r,7,false),m)
}
export function strut(root,m,a,b,w,d=w){
  const start=V(...a),delta=V(...b).sub(start),mid=start.addScaledVector(delta,.5)
  const o=block(root,m,mid.x,mid.y,mid.z,w,delta.length(),d)
  o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o
}
export function texGlow(){
  const c=document.createElement('canvas');c.width=c.height=64
  const p=c.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.21,'#ffffffaa');g.addColorStop(.62,'#ffffff28');g.addColorStop(1,'#ffffff00')
  p.fillStyle=g;p.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}
export function glow(root,map,color,x,y,z,s,opacity=.57){
  const m=new T.SpriteMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.setScalar(s);root.add(o);return o
}
export function star(root,m,x,y,z,r){
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,c=r*(i%2?.45:1)
    if(i)shape.lineTo(Math.cos(a)*c,Math.sin(a)*c)
    else shape.moveTo(Math.cos(a)*c,Math.sin(a)*c)
  }
  shape.closePath()
  return mesh(root,new T.ExtrudeGeometry(shape,{depth:r*.09,bevelThickness:.018,bevelSize:.019,bevelSegments:2}),m,x,y,z)
}
export function pack(source){
  const b=new T.Box3().setFromObject(source),size=b.getSize(V()),c=b.getCenter(V())
  source.position.set(-c.x,-b.min.y,-c.z)
  return {source,width:size.x,height:size.y,depth:size.z}
}
export function prop(root,asset,x,y,z,height,yaw=0){
  const o=group(root,x,y,z);o.scale.setScalar(height/asset.height);o.rotation.y=yaw
  o.add(asset.source.clone(true));return o
}
function batch(scene,root){
  const batches=new Map(),remove=[]
  root.updateMatrixWorld(true)
  root.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return
    const key=o.geometry.id+':'+o.material.id
    if(!batches.has(key))batches.set(key,[])
    batches.get(key).push(o)
  })
  for(const list of batches.values()){
    if(list.length<4)continue
    const o=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
    for(const [i,m] of list.entries()){o.setMatrixAt(i,m.matrixWorld);remove.push(m)}
    o.computeBoundingSphere();scene.add(o)
  }
  for(const o of remove)o.removeFromParent()
}
function patchySnow(root,m,s,i){
  const w=s.x2-s.x1,d=s.z2-s.z1,x=(s.x1+s.x2)*.5,z=(s.z1+s.z2)*.5
  block(root,i<2?m.rock:m.wood,x,s.y-s.thick*.50,z,w,s.thick,d)
  block(root,i<2?m.snow:s.id.startsWith('low')?m.lowTiles:m.tiles,x,s.y-.010,z,w,.066,d)
  if(i>=2){
    block(root,m.red,x,s.y-.34,z,w+.06,.16,d+.07)
    for(const side of [-1,1]){
      block(root,m.brass,x+side*w*.5,s.y-.252,z,.080,.075,d)
      const c=side<0?s.x1:s.x2
      for(let j=0;j<Math.floor(d/.89);j++){
        const az=s.z1+.39+j*.88
        ball(root,m.frost,c+side*.066,s.y-.067,az,.09,.12+rand(i+j*11)*.12,.19)
      }
    }
  }
  for(let n=0;n<Math.max(6,Math.floor(d*1.85));n++){
    const x=s.x1+w*rand(i*109+n+34),z=s.z1+d*rand(i*173+n+152)
    if(i<2){
      const p=ball(root,m.ice,x,s.y+.025,z,.21+rand(n+5)*.83,.008,.21+rand(n+25)*.43)
      p.rotation.y=rand(n+81)*TAU
    }else{
      const side=n%2?-1:1,ex=(side<0?s.x1:s.x2)-side*(.08+rand(n+i*103)*.55)
      ball(root,m.roofSnow,ex,s.y+.034,z,.16+rand(n+221)*.33,.048,.20+rand(n+233)*.47)
      if(n%4===0)ball(root,m.roofSnow,x,s.y+.025,z,.10+rand(n+41)*.20,.021,.079+rand(n+13)*.33)
    }
  }
}
function winterTrees(root,m,models){
  for(let i=0;i<98;i++){
    const sign=i%2?-1:1,z=5.1-rand(i+27)*133
    const x=sign*(12+rand(i+302)*21)
    prop(root,models.fir,x,-4.9,z,2.60+rand(i*9+27)*6.2,rand(i+503)*TAU)
    if(i%4!==0)continue
    const rock=mesh(root,new T.IcosahedronGeometry(1,1),m.rock,sign*(6.9+rand(i+933)*11.2),-4.2,z+.43)
    rock.scale.set(1.43+rand(i+221)*3.2,1.9+rand(i+440)*2.8,2.4+rand(i+257)*3.5)
    const snow=mesh(root,new T.IcosahedronGeometry(1,1),m.frost,rock.position.x,-3.4,z+.41)
    snow.scale.copy(rock.scale).multiply(V(.99,.73,1.00))
  }
}
function ribbons(root,m,knots,map,color){
  tube(root,m.green,knots,.047)
  const curve=new T.CatmullRomCurve3(knots.map(p=>V(...p)))
  const n=Math.max(6,Math.ceil(curve.getLength()/.56))
  for(let i=0;i<n;i++){
    const p=curve.getPointAt(i/(n-1)),light=i%3===0?m.mint:i%3===1?m.yellow:m.pink
    ball(root,light,p.x,p.y-.051,p.z,.063,.084,.058)
    if(i%4===0)glow(root,map,color,p.x,p.y-.039,p.z,.57,.60)
  }
}
function pane(root,m,x,y,z,w,h,deep=.048){
  block(root,m.dark,x,y,z,w+.13,h+.12,deep)
  block(root,m.frame,x,y,z+.040,w+.043,h+.034,deep)
  block(root,m.lit,x,y,z+.069,w,h,.045)
  block(root,m.frame,x,y,z+.098,.031,h+.012,.043)
  block(root,m.frame,x,y,z+.098,w+.01,.033,.043)
  block(root,m.snow,x,y-h*.53,z+.102,w+.19,.047,.17)
}
function cottage(root,m,models,map,x,y,z,h,yaw){
  const o=group(root,x,y,z)
  o.rotation.y=yaw
  const w=h*.96,d=h*.72,eave=h*.59,peak=h*.89
  const plaster=rand(x+z)>.55?m.plaster:m.greenPlaster
  block(o,m.rock,0,.091,0,w+.08,.20,d+.10)
  block(o,plaster,0,eave*.52,0,w,eave,d)
  const shape=new T.Shape()
  shape.moveTo(-w*.5,eave);shape.lineTo(0,peak);shape.lineTo(w*.5,eave);shape.closePath()
  const gable=mesh(o,new T.ExtrudeGeometry(shape,{depth:d-.02,bevelEnabled:false}),plaster,0,0,-d*.49)
  gable.castShadow=false
  const pitch=Math.atan2(peak-eave,w*.5),slope=Math.hypot(peak-eave,w*.5)
  for(const side of [-1,1]){
    const r=group(o,side*w*.259,(peak+eave)*.50,0)
    r.rotation.z=-side*pitch
    block(r,m.tiles,0,.035,0,slope+.29,.16,d+.37)
    block(r,m.roofSnow,0,.148,0,slope+.25,.095,d+.37)
    for(let i=0;i<11;i++){
      const p=(i/10-.5)*(d+.3)
      ball(r,m.frost,side*slope*.47,.097,p,.116,.097+(i%3)*.016,.19)
    }
    block(o,m.frame,side*w*.47,eave*.54,d*.5+.023,.11,eave*.96,.087)
    pane(o,m,side*w*.304,eave*.60,d*.501,h*.14,h*.194)
    glow(o,map,0xffa75d,side*w*.304,eave*.59,d*.524,h*.31,.36)
  }
  const front=d*.5+.083
  block(o,m.frame,0,eave*.55,front,.12,eave*1.1,.066)
  block(o,m.frame,0,eave*.97,front,w+.14,.12,.077)
  block(o,m.red,0,eave*.26,front+.043,h*.254,eave*.49,.105)
  const doorPane=ball(o,m.lit,0,eave*.35,front+.108,h*.054,h*.060,.024)
  doorPane.rotation.y=.04
  ball(o,m.gold,h*.075,eave*.24,front+.115,.032)
  prop(o,models.wreath,0,eave*.61,front+.105,h*.137,0)
  pane(o,m,0,eave+(peak-eave)*.31,front,h*.13,h*.13)
  const chimneyX=w*.28
  block(o,m.brick,chimneyX,peak-.09,-d*.18,.31,.78,.39)
  block(o,m.dark,chimneyX,peak+.32,-d*.18,.40,.115,.49)
  block(o,m.roofSnow,chimneyX,peak+.38,-d*.18,.40,.067,.48)
  ribbons(o,m,[[-w*.48,eave-.033,front],[0,eave-.25,front+.022],[w*.48,eave-.033,front]],map,0xffad79)
  return o
}
export function decoratedBox(root,m,w,h,d,tint){
  const o=group(root)
  block(o,tint,0,h*.46,0,w,h*.92,d)
  block(o,m.gold,0,h*.92,0,w*1.044,h*.16,d*1.045)
  block(o,m.cream,0,h*.49,d*.51,w*.16,h*.88,.036)
  block(o,m.cream,w*.51,h*.49,0,.040,h*.88,d*.16)
  block(o,m.cream,0,h*1.01,0,w*.15,.03,d*1.055)
  block(o,m.cream,0,h*1.02,0,w*1.055,.03,d*.15)
  for(const side of [-1,1]){
    const bow=ball(o,m.gold,side*w*.19,h*1.08,0,w*.22,h*.09,d*.14)
    bow.rotation.z=side*.40
  }
  ball(o,m.cream,0,h*1.10,0,w*.10,h*.081,d*.095)
  return o
}
function toad(root,m,asset,x,y,z,s){
  return prop(root,asset,x,y,z,s,Math.atan2(-x,-.8)*.70)
}

function holidayTree(root,m,map,x,y,z,height){
  const o=group(root,x,y,z)
  o.scale.setScalar(height/3.5)
  block(o,m.wood,0,.27,0,.29,.54,.29)
  const needles=[m.deepFir,m.pine,m.green]
  const color=[m.blownRed,m.glassGold,m.glassMint]
  for(let k=0;k<6;k++){
    const base=.46+k*.43,r=1.24-k*.168,h=1.10-(k/6)*.37
    const ring=[]
    for(let i=0;i<=12;i++){
      const angle=i/12*TAU,extent=r*(.97+Math.sin(angle*5)*.032)
      ring.push([Math.sin(angle)*extent,base+.14+Math.cos(angle*4)*.025,Math.cos(angle)*extent])
    }
    const profile=[[0,base-.04],[r*.66,base],[r,base+.058],[r*.98,base+.15],[r*.78,base+.38],[0,base+h]]
    mesh(o,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),36),needles[k%3])
    tube(o,m.roofSnow,ring,.053+k*.001)
    const chain=[]
    for(let i=0;i<=15;i++){
      const angle=i/15*TAU+k*.59,radius=r*(.99+.024*Math.sin(angle*2))
      chain.push([Math.cos(angle)*radius,base+.09+Math.sin(angle*3+k)*.09,Math.sin(angle)*radius])
      if(i===15)continue
      const b=chain[i]
      ball(o,color[(i+k)%3],b[0]*1.025,b[1]-.14,b[2]*1.025,.066+(i%4)*.012)
      ball(o,m.gold,b[0]*1.025,b[1]-.071,b[2]*1.025,.029,.027,.029)
      if(i%3===0)glow(o,map,i%2?0xffb060:0xa1f3e2,b[0]*1.04,b[1],b[2]*1.04,.38,.60)
    }
    tube(o,m.brass,chain,.016)
  }
  const topper=star(o,m.gold,0,3.48,.015,.252)
  glow(o,map,0xffcd83,0,3.53,.08,1.31,.61)
  return topper
}

export function buildTown(scene,models,texture,map){
  const m={
    snow:material(0xd7e7ee,{map:texture.snow,normalMap:texture.snowNormal,normalScale:new T.Vector2(.29,.29),roughness:.83}),
    frost:material(0xf2f6ff,{roughness:.80}),
    roofSnow:material(0xcbdcea,{map:texture.snow,roughness:.92}),
    ice:material(0xaad7e7,{metalness:.08,roughness:.58}),
    rock:material(0x8193a1,{map:texture.stone,normalMap:texture.stoneNormal,normalScale:new T.Vector2(.44,.44),roughness:.77}),
    blue:material(0x4a779b,{roughness:.59}),pine:material(0x276955,{roughness:.72}),deepFir:material(0x173d43,{roughness:.83}),
    wood:material(0x936350,{map:texture.wood,normalMap:texture.woodNormal,normalScale:new T.Vector2(.33,.33),roughness:.65}),
    tiles:material(0xb097a1,{map:texture.roof,normalMap:texture.roofNormal,roughnessMap:texture.roofRough,normalScale:new T.Vector2(.41,.41),roughness:.76}),
    lowTiles:material(0x80b0af,{map:texture.roof,normalMap:texture.roofNormal,roughnessMap:texture.roofRough,normalScale:new T.Vector2(.34,.34),roughness:.84}),
    plaster:material(0xb47c60,{roughness:.89,normalMap:texture.stoneNormal,normalScale:new T.Vector2(.19,.19)}),
    greenPlaster:material(0x638b90,{roughness:.88,normalMap:texture.stoneNormal,normalScale:new T.Vector2(.16,.16)}),
    brick:material(0x7d4b4e,{map:texture.stone,normalMap:texture.stoneNormal,roughness:.88}),
    frame:material(0x55374b,{map:texture.wood,roughness:.78}),
    dark:material(0x344455),red:material(0x9d3453,{roughness:.52,metalness:.1}),green:material(0x257d69,{roughness:.57,metalness:.1}),
    cream:material(0xeed9af),gold:material(0xd8a94e,{metalness:.70,roughness:.29}),
    brass:material(0xae773c,{metalness:.73,roughness:.35}),
    blownRed:material(0xbb2d4c,{metalness:.51,roughness:.20,emissive:0x501124,emissiveIntensity:.56}),
    glassGold:material(0xdab45f,{metalness:.65,roughness:.21}),
    glassMint:material(0x61b9b1,{metalness:.42,roughness:.19}),
    lit:material(0xfbc692,{emissive:0xff9552,emissiveIntensity:1.52,roughness:.36}),
    mint:new T.MeshBasicMaterial({color:0x8debd5,toneMapped:false}),
    pink:new T.MeshBasicMaterial({color:0xff91a9,toneMapped:false}),
    yellow:new T.MeshBasicMaterial({color:0xffd898,toneMapped:false}),
  }
  const root=group(scene)
  const valley=mesh(root,new T.PlaneGeometry(185,185),m.snow,0,-5.33,-55)
  valley.rotation.x=-Math.PI/2
  const water=material(0x367693,{metalness:.24,roughness:.37,emissive:0x1d4368,emissiveIntensity:.30})
  const stream=block(root,water,-.31,-4.89,-8.77,25.8,.091,4.42)
  stream.rotation.y=.042
  for(let i=0;i<31;i++){
    const o=block(root,i%3?m.ice:m.frost,rand(i+72)*22-11,-4.83,-10.45+rand(i+882)*3.54,.26+rand(i+583)*1.25,.018,.071+rand(i+148)*.21)
    o.rotation.y=rand(i+380)*TAU
  }
  for(const s of [-1,1]){
    for(let i=0;i<22;i++){
      const z=4-rand(i+307)*127,x=s*(16.5+rand(i+78)*18),h=5.6+rand(i+222)*10
      const peak=mesh(root,new T.IcosahedronGeometry(1,1),m.blue,x,-4.6,z)
      peak.scale.set(5.7+rand(i+49)*7,h,7.9+rand(i+54)*8)
      const ice=mesh(root,new T.IcosahedronGeometry(1,1),m.frost,x,-3.7,z+.17)
      ice.scale.copy(peak.scale).multiply(V(.97,.86,.97))
    }
  }
  winterTrees(root,m,models)
  for(const [i,s] of terrain.entries()){
    patchySnow(root,m,s,i)
    const w=s.x2-s.x1,d=s.z2-s.z1
    if(i<2){
      for(const side of [-1,1]){
        const xx=(s.x1+s.x2)*.5+side*w*.48
        const b=mesh(root,new T.IcosahedronGeometry(1,1),m.rock,xx,-2.79,(s.z1+s.z2)*.5)
        b.scale.set(1.62,2.93,d*.54)
      }
      continue
    }
    block(root,(i%3===0?m.blue:m.wood),(s.x1+s.x2)*.50,(s.y-3.43)*.50,(s.z1+s.z2)*.50,w-.40,s.y+3.43,d-.52)
    for(const side of [-1,1]){
      const x=side<0?s.x1+.13:s.x2-.13
      for(let j=0;j<Math.floor(d/1.55);j++){
        const z=s.z1+1.18+j*1.48,h=s.y-.86
        boxWindow(root,m,x,h,z,side)
        if(j%3===0)glow(root,map,0xffa255,x+side*.22,h,z,1.28,.44)
      }
    }
  }
  for(const [i,[x,y,z,h,angle]] of [
    [-4.62,0,-1.02,3.4,.33],[4.43,0,-2.57,3.87,-.34],[-5.62,-.05,-14.11,4.28,.52],[5.78,.06,-14.87,3.53,-.42],
    [-6.70,.63,-22.55,5.19,.47],[6.65,.8,-24.73,4.37,-.57],[-7.58,.46,-37.3,6.06,.55],
    [10.46,1.2,-40.5,4.8,-.36],[.93,.31,-55.55,3.12,.21],[-8.32,3.22,-62.6,5.53,.45],[9.39,3.06,-61.23,5.40,-.55],
    [7.51,-.27,-69.9,5.53,-.68],[-7.91,2.50,-74.85,6.50,.47],[7.0,3.38,-81.5,4.7,-.57],
    [-7.25,1.75,-46.9,4.75,.46],[-7.30,1.32,-54.93,4.44,.55],[-1.55,0,-46.8,2.31,.20],
    [-6.91,4.30,-89.1,5.1,.55],[6.05,3.15,-91.8,4.6,-.60],[-8.2,4.18,-99.2,5.83,.63],
    [6.1,3.54,-102.78,5.43,-.38],[-8.6,1.64,-114.6,7.80,.43],[6.23,3.20,-113.14,5.65,-.56],
  ].entries()){
    cottage(root,m,models,map,x,y,z,h,angle+i%2*.08)
  }
  holidayTree(root,m,map,3.12,.05,-4.66,3.72)
  for(let i=0;i<14;i++)prop(root,models.gift,2.88+(rand(i+33)-.5)*1.75,.04,-4.20+rand(i+835)*.71,.18+rand(i+605)*.31,i*.79)
  ribbons(root,m,[[-3.2,3.26,-4.02],[-1.55,3.05,-4.02],[0,2.96,-4.02],[1.68,2.95,-4.02],[3.84,3.14,-4.02]],map,0xffc886)
  for(const [i,p] of [[-3.25,0,-4.97],[1.21,.09,-12.23],[-3.92,.09,-16.33],[4.48,1.82,-23.56],[-4.73,1.82,-28.90],
      [-4.65,4.10,-32.65],[-4.94,4.10,-38.73],[7.41,4.23,-39.62],[7.54,4.35,-52.95],[-4.74,4.51,-64.39],
      [-5.0,4.76,-72.65],[1.75,4.76,-75.77],[-.19,4.77,-82.35],[5.05,4.77,-82.6],
      [-4.17,6.50,-90.64],[3.42,6.50,-93.68],[-7.06,6.74,-98.70],[1.29,6.74,-103.09],[-3.53,6.78,-110.04],[3.23,6.78,-113.15]].entries()){
    prop(root,models.lamp,...p,1.53,.08)
    glow(root,map,0xffb875,p[0],p[1]+1.27,p[2]+.039,1.87,.52)
    if(i%3===0)toad(root,m,models.nutcracker,p[0]-.40,p[1],p[2]-.49,.92)
  }
  for(const s of [-1,1]){
    const x=s===1?7.97:2.78,base=course.parcel.y,z=course.parcel.z
    block(root,m.wood,x,base+1.55,z,.18,3.10,.25)
    const win=prop(root,models.wreath,x,base+1.71,z+.40,.55,0)
    win.rotation.y=.02
  }
  ribbons(root,m,[[2.53,7.42,-55.64],[4.81,7.13,-55.63],[5.80,7.49,-55.62],[6.93,7.17,-55.62],[8.51,7.42,-55.57]],map,0xffc584)
  for(const [i,b] of course.barriers.entries()){
    const x=(b.x1+b.x2)*.50,z=(b.z1+b.z2)*.50,w=b.x2-b.x1,d=b.z2-b.z1
    if(b.id==='sled')continue
    block(root,i%2?m.red:m.wood,x,b.y-b.thick*.50,z,w,b.thick,d)
    block(root,m.frost,x,b.y+.015,z,w+.067,.093,d+.073)
    if(i===5)prop(root,models.tree,x,b.y,z,2.08,.51)
  }
  holidayTree(root,m,map,-2.78,6.78,-114.55,4.0)
  const sleigh=group(scene,1.94,6.80,-113.30)
  prop(sleigh,models.sled,0,0,0,.64)
  block(sleigh,m.red,0,.38,.48,1.06,.52,.81)
  block(sleigh,m.gold,0,.66,.53,1.10,.080,.73)
  for(const side of [-1,1]){
    const x=side*.57
    block(sleigh,m.red,x,.42,.20,.15,.44,1.35)
    tube(sleigh,m.brass,[[x,.14,.94],[x,.11,.35],[x,.11,-.65],[x,.16,-1.02],[x,.42,-1.22],[x,.62,-1.13]],.05)
    const z=side>0?-2.91:-2.14
    prop(sleigh,models.reindeer,side*.53,-.025,z,1.34)
    tube(sleigh,m.gold,[[side*.30,.81,.02],[side*.59,.58,-.74],[side*.69,.63,z+.65],[side*.53,.83,z+.31]],.028)
  }
  prop(sleigh,models.santa,-.04,.44,.21,1.44,-.24)
  for(let i=0;i<3;i++)prop(sleigh,models.gift,(i-1)*.31,.68,.61,.31+i*.05,i*.40)
  for(let i=0;i<9;i++){
    const z=-119-i*2.1
    for(const side of [-1,1]){
      const x=side*(6.3+rand(i+12)*10)
      prop(root,models.fir,x,-4.8,z,6.0+rand(i+341)*6.4,rand(i+735)*TAU)
    }
  }
  const landingPad=mesh(root,new T.RingGeometry(.57,.68,46),new T.MeshBasicMaterial({color:0xffd47d,transparent:true,opacity:.88,side:T.DoubleSide}),
    goal[0],goal[1]+.037,goal[2])
  landingPad.rotation.x=-Math.PI*.50
  const padStar=star(scene,m.gold,goal[0],goal[1]+.24,goal[2],.31)
  const padGlow=glow(scene,map,0xffc575,goal[0],goal[1]+.12,goal[2],1.48,.74)
  batch(scene,root)
  return {m,sleigh,landingPad,padStar,padGlow}
}
function boxWindow(root,m,x,y,z,side){
  const frame=group(root,x+side*.07,y,z);frame.rotation.y=side*Math.PI*.5
  pane(frame,m,0,0,0,.40,.57)
  for(const s of [-1,1]){
    block(frame,m.green,s*.34,0,.015,.18,.61,.042)
    for(let j=0;j<5;j++)block(frame,m.frame,s*.34,-.23+j*.114,.043,.16,.034,.025)
  }
}
