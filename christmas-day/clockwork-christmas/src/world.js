import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {columns, ramps, cap, level, TREE, TREE_LIGHTS, TREE_CHARGE, targetsInRange, kingGuard, guardsAgainst} from './battle.js'
import {buildSpectacle} from './spectacle.js'

const TAU=Math.PI*2
const V=(x,y,z)=>new T.Vector3(x,y,z)
const url=name=>new URL('../assets/'+name,import.meta.url).href
const surface=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.54,...options})
const light=(color)=>new T.MeshBasicMaterial({color,toneMapped:false})
const boxGeo=new T.BoxGeometry()
const ballGeo=new T.SphereGeometry(1,16,10)
const ringGeo=new T.RingGeometry(.91,1,48)
const planeGeo=new T.PlaneGeometry()
const random=n=>T.MathUtils.euclideanModulo(8471.5*Math.sin(142.6+n*273.87),1)
const ease=(from,to,k)=>from+(to-from)*k
function mesh(p,g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o
}
function box(p,m,x,y,z,w,h,d){
  const o=mesh(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o
}
function ball(p,m,x,y,z,r){
  const o=mesh(p,ballGeo,m,x,y,z);o.scale.setScalar(r);return o
}
function cylinder(p,m,x,y,z,a,b,h,n=24){return mesh(p,new T.CylinderGeometry(a,b,h,n),m,x,y,z)}
function lamp(p,m,x,y,z,t,l,n=32){
  const o=mesh(p,new T.TorusGeometry(t,l,8,n),m,x,y,z);return o
}
function beam(p,m,from,to,width,depth=width){
  const a=V(...from),b=V(...to),d=b.clone().sub(a),c=a.lerp(b,.5)
  const o=box(p,m,c.x,c.y,c.z,width,d.length(),depth)
  o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
  return o
}
function stamp(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function star(p,m,x,y,z,r){
  const s=new T.Shape()
  for(let i=0;i<10;i++){
    const a=Math.PI*.5+i*Math.PI/5,l=r*(i%2?.46:1)
    i?s.lineTo(l*Math.cos(a),l*Math.sin(a)):s.moveTo(l*Math.cos(a),l*Math.sin(a))
  }
  s.closePath()
  return mesh(p,new T.ExtrudeGeometry(s,{depth:.08,bevelEnabled:true,bevelThickness:.029,bevelSize:.027,bevelSegments:2,steps:1}),m,x,y,z)
}
function tile(t,x,z,gamma=false){
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(x,z);t.anisotropy=8
  if(gamma)t.colorSpace=T.SRGBColorSpace
  return t
}
function flatten(p){
  const groups=new Map()
  for(const o of [...p.children]){
    if(!o.isMesh||Array.isArray(o.material))continue
    const a=o.geometry
    const key=[o.material.id,Boolean(a.index),Object.keys(a.attributes).sort().join('.')].join('/')
    const g=groups.get(key)??[]
    g.push(o);groups.set(key,g)
  }
  for(const items of groups.values()){
    if(items.length<4)continue
    const copies=items.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)})
    const combined=mergeGeometries(copies)
    copies.forEach(g=>g.dispose())
    if(!combined)continue
    p.remove(...items)
    mesh(p,combined,items[0].material,0,0,0)
  }
}
function fit(source,height,maxWidth=Infinity){
  if(!source)return new T.Group()
  source.updateMatrixWorld(true)
  const b=new T.Box3().setFromObject(source)
  const d=b.getSize(V()),c=b.getCenter(V()),s=Math.min(height/(d.y||1),maxWidth/(Math.max(d.x,d.z)||1))
  const holder=new T.Group()
  holder.add(source)
  source.scale.multiplyScalar(s)
  source.position.multiplyScalar(s).sub(V(c.x*s,b.min.y*s,c.z*s))
  return holder
}
function posed(source){
  const result=source.clone(true)
  const originals=new Map(),clones=new Map()
  function pair(a,b){
    originals.set(b,a);clones.set(a,b)
    a.children.forEach((o,i)=>pair(o,b.children[i]))
  }
  pair(source,result)
  result.traverse(o=>{
    if(o.isSkinnedMesh){
      const a=originals.get(o),sk=a.skeleton.clone()
      sk.bones=a.skeleton.bones.map(b=>clones.get(b))
      o.bind(sk,a.bindMatrix)
    }
  })
  return result
}
function present(p,m,r,x,y,z,w,h,d,angle){
  const group=new T.Group()
  p.add(group);group.position.set(x,y,z);group.rotation.y=angle
  box(group,m,0,h*.46,0,w,h*.92,d)
  box(group,m,0,h*.94,0,w*1.05,h*.14,d*1.05)
  box(group,r,0,h*.524,0,w*.21,h*1.05,d*1.06)
  box(group,r,0,h*.524,0,w*1.06,h*1.05,d*.18)
  const a=lamp(group,r,-w*.11,h*1.06,0,w*.11,.024,20)
  a.rotation.z=.35
  const b=lamp(group,r,w*.11,h*1.06,0,w*.11,.024,20)
  b.rotation.z=-.35
  return group
}

function architecture(scene,m,windowMap,cabinet,fir,glow){
  const p=new T.Group();scene.add(p)
  const windows=[],fixtures=[],pools=[]
  function fixture(x,y,z,color,scale,delay){
    const o=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
    o.position.set(x,y,z);o.scale.setScalar(scale);p.add(o)
    fixtures.push({o,scale,delay,color})
  }
  box(p,m.platform,0,-.27,2.20,24,.52,26)
  box(p,m.wood,0,-.023,5.45,16.2,.04,17.46)
  box(p,m.velvet,0,.004,2.67,3.58,.018,11.47)
  for(const sign of [-1,1]){
    box(p,m.ornGold,sign*1.72,.018,2.67,.048,.007,11.48)
    box(p,m.fur,sign*1.57,.016,2.67,.033,.009,11.48)
    for(let i=0;i<13;i++)box(p,m.fur,sign*1.54,.022,-2.57+i*.85,.13,.009,.027)
  }
  for(const sign of [-1,1]){
    box(p,m.marble,sign*5.24,-.013,-4.4,5.72,.036,2.65)
    box(p,m.marble,sign*8.68,-.015,2.7,1.16,.035,23)
    box(p,m.edge,sign*8.12,.019,-.54,.18,.044,16.30)
    box(p,m.brass,sign*7.97,.022,-.52,.035,.03,16.3)
    box(p,m.ink,sign*9.2,3.5,-3.85,.23,7.2,13.1)
    box(p,m.edge,sign*9.05,.32,-3.8,.29,.64,13)
    box(p,m.brass,sign*9.02,.68,-3.8,.10,.045,13)
    for(const z of [1.35,-2.15,-5.7]){
      const panel=box(p,m.wall,sign*9.04,2.53,z,.29,3,2.52)
      panel.rotation.y=.003
      box(p,m.brass,sign*8.88,1.07,z,.045,.031,2.45)
      box(p,m.edge,sign*8.87,4.11,z,.22,.17,2.74)
    }
    for(let i=0;i<24;i++){
      const z=-7.34+i*.594,y=level(sign*8.07,z)
      ball(p,i%5===0?m.berry:i%4===0?m.iceLamp:m.lamp,sign*7.97,y+.162,z,.068)
      fixture(sign*7.96,y+.174,z,i%5===0?0xff557e:i%4===0?0x80ffce:0xffcc73,.42,.32+i*.044)
    }
  }
  box(p,m.stage,0,.723,-7.57,16.3,1.446,3.76)
  box(p,m.marbleStage,0,1.435,-7.57,16.31,.05,3.77)
  for(const sign of [-1,1]){
    for(const [middle,width] of [[3.29,1.94],[7.43,1.48]]){
      box(p,m.brass,sign*middle,1.32,-5.67,width,.066,.15)
      box(p,m.edge,sign*middle,.965,-5.69,width,.25,.15)
      box(p,m.brass,sign*middle,.50,-5.64,width,.045,.13)
      for(let i=0;i<4;i++)box(p,m.brass,sign*(middle+(i-1.5)*width/5),1.08,-5.60,.03,.49,.055)
    }
  }
  const rampLength=Math.hypot(1.46,2.60),slope=Math.atan2(1.46,2.60)
  const ramp=box(p,m.ramp,0,.700,-4.42,4.64,.067,rampLength)
  ramp.rotation.x=slope
  const carpet=box(p,m.velvet,0,.746,-4.425,3.58,.025,rampLength+.043)
  carpet.rotation.x=slope
  for(const sign of [-1,1]){
    const strip=box(p,m.brass,sign*2.25,.747,-4.42,.10,.055,rampLength)
    strip.rotation.x=slope
    for(let i=0;i<7;i++){
      box(p,m.rampEdge,sign*2.1,.143+i*.207,-3.31-i*.37,.27,.018,.041)
      const x=sign*1.62,y=.17+i*.207,z=-3.31-i*.37
      ball(p,m.lamp,x,y,z,.052)
      fixture(x,y,z,0xffd384,.27,.36+(6-i)*.065)
    }
  }
  for(const lane of ramps.filter(r=>r.x!==0)){
    const planks=box(p,m.ramp,lane.x,.700,-4.42,lane.width,.067,rampLength)
    planks.rotation.x=slope
    const fabric=box(p,m.iceCloth,lane.x,.746,-4.425,1.91,.025,rampLength+.027)
    fabric.rotation.x=slope
    for(const sign of [-1,1]){
      const rail=box(p,m.brass,lane.x+sign*1.11,.785,-4.42,.078,.058,rampLength)
      rail.rotation.x=slope
      for(let i=0;i<6;i++){
        const x=lane.x+sign*.94,y=.13+.229*i,z=-3.23-i*.419
        ball(p,m.iceLamp,x,y,z,.044)
        fixture(x,y,z,0x76f0ff,.28,.28+(5-i)*.07)
      }
    }
  }
  for(const [x,z] of columns){
    cylinder(p,m.edge,x,.078,z,.62,.62,.15,12)
    cylinder(p,m.brass,x,.253,z,.55,.61,.23,16)
    cylinder(p,m.stage,x,.92,z,.40,.455,1.23,20)
    cylinder(p,m.brass,x,1.53,z,.49,.43,.11,20)
    cylinder(p,m.edge,x,1.63,z,.47,.47,.12,20)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      box(p,m.wall,x+.406*Math.sin(a),.88,z+.406*Math.cos(a),.042,.91,.054)
    }
    for(let i=0;i<3;i++){
      const band=cylinder(p,i%2===0?m.velvet:m.fur,x,.56+i*.29,z,.44,.448,.142,24)
      band.rotation.z=i%2===0?.062:-.062
    }
    const jewel=ball(p,m.lamp,x,1.80,z,.17);jewel.scale.y=.85
    const upper=cylinder(p,m.glass,x,1.86,z,.18,.20,.24,10)
    upper.rotation.y=.31
    cylinder(p,m.brass,x,2.01,z,.10,.22,.12,10)
    fixture(x,1.86,z,0xffce84,.89,z<0?.52:.92)
    const pool=mesh(p,planeGeo,translucent(0xffb064,.19),x,.027,z)
    pool.material.map=glow;pool.rotation.x=-Math.PI/2;pool.scale.set(3.06,3.06,1)
    pools.push(pool)
    const crown=lamp(p,m.brass,x,1.70,z,.36,.034);crown.rotation.x=-Math.PI/2
  }
  const floorEmblem=stamp(512,512,(c,w,h)=>{
    const gold='#b78445'
    c.translate(w/2,h/2);c.lineWidth=3;c.strokeStyle=gold;c.fillStyle=gold
    for(const r of [144,164,222,230]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
    for(let i=0;i<24;i++){
      c.save();c.rotate(i*TAU/24);c.beginPath();c.moveTo(0,-222);c.lineTo(i%2?4:8,-201);c.lineTo(0,-209);c.lineTo(i%2?-4:-8,-201);c.closePath();c.fill();c.restore()
    }
    for(let i=0;i<8;i++){
      c.save();c.rotate(i*TAU/8);c.beginPath();c.moveTo(0,-131);c.lineTo(15,-44);c.lineTo(0,-13);c.lineTo(-15,-44);c.closePath();c.stroke();c.restore()
    }
  })
  const seal=mesh(p,planeGeo,new T.MeshBasicMaterial({map:floorEmblem,transparent:true,opacity:.57,depthWrite:false}),0,.006,1.12)
  seal.rotation.x=-Math.PI/2;seal.position.y=.017;seal.scale.set(7.35,7.35,1)

  box(p,m.ink,0,5.15,-9.83,18.4,10.3,.38)
  box(p,m.edge,0,2.16,-9.55,18.4,1.40,.25)
  box(p,m.brass,0,2.88,-9.38,18.4,.054,.092)
  box(p,m.brass,0,7.57,-9.59,18.4,.10,.16)
  box(p,m.wall,0,7.86,-9.58,18.4,.35,.25)
  for(const x of [-6.07,-3.04,0,3.04,6.07]){
    const glass=mesh(p,planeGeo,new T.MeshBasicMaterial({map:windowMap,transparent:true,depthWrite:false,color:x===0?0xffffff:0xd4e9ff,toneMapped:false}),x,5.17,-9.56)
    glass.scale.set(2.46,4.65,1)
    windows.push(glass)
    fixture(x,5.45,-9.46,0xffc978,2.36,.18+Math.abs(x)*.065)
    for(const side of [-1,1]){
      box(p,m.edge,x+1.12*side,4.44,-9.45,.11,2.98,.18)
      box(p,m.brass,x+1.06*side,4.44,-9.39,.043,2.95,.10)
    }
    for(let j=0;j<16;j++){
      const a=j*Math.PI/16,b=(j+1)*Math.PI/16
      beam(p,m.brass,[x+Math.cos(a)*1.10,5.86+Math.sin(a)*1.58,-9.42],[x+Math.cos(b)*1.10,5.86+Math.sin(b)*1.58,-9.42],.062,.1)
    }
    box(p,m.brass,x,5.08,-9.43,2.12,.045,.095)
    box(p,m.brass,x,3.83,-9.43,2.12,.045,.095)
    box(p,m.brass,x,4.61,-9.43,.051,3.47,.095)
    box(p,m.edge,x,2.94,-9.42,2.43,.16,.27)
  }

  const ribbon=m.velvet
  const mint=surface(0xf1e2c7,{metalness:.05,roughness:.30})
  const wrapping=[surface(0xc82a32,{metalness:.27}),surface(0x08795a,{metalness:.20}),surface(0x1978b6,{metalness:.25}),surface(0xd59429,{metalness:.32})]
  const needled=surface(0x105738,{roughness:.94,side:T.DoubleSide,emissive:0x054331,emissiveIntensity:.25})
  const tips=surface(0x2c8a49,{roughness:.82,side:T.DoubleSide})
  for(const sign of [-1,1]){
    // Wreaths and velvet banners are behind the platform and never cover an enemy.
    const x=sign*4.54
    for(let i=0;i<27;i++){
      const a=i*TAU/27
      const tuft=ball(p,i%4===0?tips:needled,x+Math.sin(a)*.49,6.53+Math.cos(a)*.49,-9.33,.18)
      tuft.scale.set(.13,.22,.13)
      tuft.rotation.z=a+.8
      if(i%4===0)ball(p,m.ornRed,x+Math.sin(a)*.50,6.54+Math.cos(a)*.50,-9.18,.073)
    }
    for(let i=0;i<2;i++){
      const v=lamp(p,ribbon,x+(i===0?-.15:.15),6.05,-9.14,.16,.062)
      v.scale.set(1.18,.55,1);v.rotation.z=i===0?-.36:.36
    }
    beam(p,ribbon,[x,6.04,-9.12],[x-sign*.17,5.62,-9.09],.11,.031)
    beam(p,ribbon,[x,6.04,-9.12],[x+sign*.21,5.69,-9.09],.11,.031)
    const bx=sign*7.56
    for(let i=0;i<9;i++){
      const z=-9.40+.11*Math.cos(i*Math.PI)
      box(p,ribbon,bx+(i-4)*.098,5.30,z,.098,3.94,.14)
    }
    box(p,m.brass,bx,7.38,-9.31,1.20,.085,.19)
    const ornament=star(p,m.ornGold,bx,5.44,-9.18,.30)
    ornament.scale.y=1.13
    const cx=sign*2.54
    const cane=new T.CatmullRomCurve3(Array.from({length:31},(_,i)=>{
      if(i<16)return V(cx,1.50+i*.081,-5.79)
      const a=(i-16)/14*Math.PI*.91
      return V(cx+sign*(1-Math.cos(a))*.20,2.72+Math.sin(a)*.22,-5.79)
    }))
    const spiral=new T.TubeGeometry(cane,46,.072,9,false)
    for(let i=0;i<46;i+=4)spiral.addGroup(i*54,Math.min(4,46-i)*54,Math.floor(i/4)%2)
    mesh(p,spiral,[mint,ribbon],0,0,0)
    cylinder(p,m.brass,cx,1.519,-5.79,.13,.18,.13,12)
    for(const wx of [sign*3.04,sign*6.08]){
      const y=wx*sign>5?5.93:6.34
      for(let i=0;i<8;i++){
        const a=i*TAU/8,tip=[wx+Math.sin(a)*.24,y+Math.cos(a)*.24,-9.25]
        beam(p,m.ornIce,[wx,y,-9.25],tip,.017)
        for(const dir of [-1,1]){
          const b=a+dir*.75
          const q=[tip[0]-Math.sin(a)*.074,tip[1]-Math.cos(a)*.074,-9.25]
          beam(p,m.ornIce,q,[q[0]-Math.sin(b)*.062,q[1]-Math.cos(b)*.062,-9.25],.015)
        }
      }
    }
  }
  for(const sign of [-1,1]){
    if(cabinet){
      const o=fit(cabinet.clone(true),2.74,2.88)
      o.position.set(sign*7.12,1.46,-8.94)
      o.rotation.y=sign*-.20;p.add(o)
    }
    for(let i=0;i<10;i++){
      const stage=i<6,x=sign*(stage?2.6+i*.91:8.64),z=stage?-8.67+random(i+sign)*.9:6.6-(i-6)*1.08
      const w=.32+random(i+18)*.53,h=.34+random(i+73)*.63
      present(p,wrapping[(i+5+sign)%4],i%3===0?ribbon:m.brass,x,stage?1.46:0,z,w,h,w*.8,random(i+sign)*.7)
    }
  }
  if(fir){
    fir.traverse(o=>{
      if(!o.isMesh)return
      o.material=o.material.clone()
      o.material.envMapIntensity=.68;o.material.color.setRGB(.45,1.15,.53)
    })
    const tree=fit(fir,5.28,4.6);tree.position.set(0,1.52,-8.19);p.add(tree)
  }
  // Supplemental boughs give the sapling a full Christmas-tree silhouette.
  const boughs=new T.BufferGeometry(),positions=[],tints=[]
  const leafColor=new T.Color()
  for(let i=0;i<3300;i++){
    const a=random(i+13)*TAU,f=random(i+894),tip=(1-f)*1.73+.11
    const rr=tip*(.40+random(i+397)*.59)
    const x=Math.cos(a)*rr,y=1.93+f*4.70,z=-8.17+Math.sin(a)*rr
    const d=.095+.18*random(i+378),c=.017+random(i+289)*.026
    positions.push(x-Math.sin(a)*c,y,z+Math.cos(a)*c,x+Math.sin(a)*c,y+.035,z-Math.cos(a)*c,x+Math.cos(a)*d,y+random(i+734)*.15-.053,z+Math.sin(a)*d)
    leafColor.setHex(i%4===0?0x37974c:i%3===0?0x1b643c:0x074935)
    for(let j=0;j<3;j++)tints.push(leafColor.r,leafColor.g,leafColor.b)
  }
  boughs.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  boughs.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  boughs.computeVertexNormals()
  mesh(p,boughs,surface(0xc8ffca,{vertexColors:true,side:T.DoubleSide,roughness:.91,emissive:0x05411e,emissiveIntensity:.31}),0,0,0)
  const skirt=cylinder(p,ribbon,0,1.55,-8.18,1.15,1.5,.17,40)
  skirt.rotation.y=.10
  cylinder(p,m.brass,0,1.67,-8.18,.65,.64,.18,40)
  const topper=star(p,m.lamp,0,7.02,-8.16,.44)
  topper.rotation.y=.12
  const glints=[]
  const ornaments=[m.ornRed,m.ornGold,m.ornIce]
  for(let i=0;i<96;i++){
    const a=i*2.39996,f=random(i+22),y=2.02+f*4.22,r=(1-f)*1.56+.20
    const x=Math.sin(a)*r,z=-8.16+Math.cos(a)*r
    if(i%3===0)ball(p,ornaments[Math.floor(i/3)%3],x,y,z,.105+random(i+56)*.069)
    ball(p,i%4===0?m.berry:m.lamp,x,y,z,i%4===0?.035:.048)
    if(i%3===0){
      const o=new T.Sprite(new T.SpriteMaterial({map:glow,color:i%4===0?0xff5e74:0xffbc52,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}))
      o.position.set(x,y,z+.025);o.scale.setScalar(.36);p.add(o);glints.push(o)
    }
  }
  const garland=new T.CatmullRomCurve3(Array.from({length:105},(_,i)=>{
    const f=i/104,a=f*TAU*5.1,r=(1-f)*1.68+.27
    return V(Math.sin(a)*r,2.2+f*4.36,-8.12+Math.cos(a)*r)
  }))
  mesh(p,new T.TubeGeometry(garland,104,.024,5,false),m.brass,0,0,0)
  const string=new T.CatmullRomCurve3(Array.from({length:72},(_,i)=>{
    const x=(i/71-.5)*16.9
    return V(x,7.89-.48*Math.abs(Math.sin((x+8.45)*Math.PI/3.37)),-9.25)
  }))
  mesh(p,new T.TubeGeometry(string,71,.017,5,false),m.brass,0,0,0)
  for(let i=0;i<56;i++){
    const v=string.getPoint(i/55),color=i%5===0?0xff5270:i%4===0?0x85eac6:0xffcd86
    ball(p,i%5===0?m.berry:m.lamp,v.x,v.y-.045,v.z,.038)
    if(i%2===0){
      const o=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,opacity:.63,blending:T.AdditiveBlending,depthWrite:false}))
      o.position.set(v.x,v.y-.04,v.z+.033);o.scale.setScalar(.42);p.add(o);glints.push(o)
    }
  }
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffc05a,transparent:true,opacity:.74,blending:T.AdditiveBlending,depthWrite:false}))
  halo.position.set(0,7.04,-7.95);halo.scale.setScalar(2);p.add(halo)
  flatten(p)
  return {glints,fixtures,windows,pools,seal,halo,topper}
}

const effectPalette={treeHurt:0xff4353,return:0xffe47c,charge:0xffdc83,spawn:0xe29058,burst:0xffb046,slash:0xffcd75,ribbon:0xff5dc4,break:0xffb66a,upgrade:0x7bf4b7,reveal:0xffac48,bossBreak:0xffda85,bells:0xffdd8b,bellHit:0xa2faff,slamImpact:0xff9e61,snowBurst:0x8ae8ff,starCast:0xffd16b,starBurst:0xffd16b,guard:0x84e8ff}
const impact=new Set(['treeHurt','return','burst','break','bossBreak','reveal','upgrade','bells','bellHit','slamImpact','snowBurst','starBurst','guard'])
function translucent(color,opacity=1){
  return new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending})
}
function makeFx(scene,f,glow){
  const color=effectPalette[f.kind],group=new T.Group()
  group.position.set(f.x,f.y+.025,f.z);scene.add(group)
  const material=translucent(color)
  const wave=mesh(group,ringGeo,material,0,0,0);wave.rotation.x=-Math.PI/2
  const orb=impact.has(f.kind)?mesh(group,planeGeo,translucent(color,.3),0,0,0):null
  if(orb)orb.rotation.x=-Math.PI/2
  let light=null
  if(impact.has(f.kind)&&orb){
    light=new T.Sprite(new T.SpriteMaterial({color,map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
    light.position.y=.46;group.add(light)
  }
  if(f.kind==='slash'){
    wave.geometry=new T.RingGeometry(.74,1,28,1,0,Math.PI*1.20)
    wave.position.y=.62;wave.rotation.set(-Math.PI*.43,0,f.angle)
  }
  let sweep=null
  if(f.kind==='ribbon'){
    const points=Array.from({length:26},(_,i)=>{
      const s=i/25
      return V(Math.sin(f.angle)*f.radius*s+Math.cos(f.angle)*Math.sin(s*Math.PI)*.76,.42+Math.sin(s*Math.PI)*.86,Math.cos(f.angle)*f.radius*s-Math.sin(f.angle)*Math.sin(s*Math.PI)*.76)
    })
    sweep=mesh(group,new T.TubeGeometry(new T.CatmullRomCurve3(points),26,.065,6,false),translucent(0xffd18c,.92),0,0,0)
  }
  return {group,wave,orb,light,sweep}
}

function festiveCap(parent,m,height,type){
  const elf=type==='doll',drum=type==='drum'
  const hat=elf?m.fir:drum?m.iceCloth:m.velvet
  const n=type==='boss'?.28:elf?.29:.28
  const y=height*.92,r=height*n
  const brim=cylinder(parent,m.fur,0,y,0,r*.94,r*.99,height*.084,24)
  brim.rotation.z=-.095
  const cloth=mesh(parent,new T.LatheGeometry([
    new T.Vector2(r*.90,0),new T.Vector2(r*.87,height*.052),new T.Vector2(r*.66,height*.16),
    new T.Vector2(r*.46,height*.225),new T.Vector2(r*.23,height*.264),new T.Vector2(.012,height*.28)
  ],24),hat,0,y,0)
  const vertices=cloth.geometry.attributes.position
  for(let i=0;i<vertices.count;i++){
    const t=vertices.getY(i)/(height*.28)
    vertices.setX(i,vertices.getX(i)+t*t*r*(elf?1.1:.98))
    vertices.setY(i,vertices.getY(i)-t*t*height*.056)
  }
  cloth.geometry.computeVertexNormals()
  ball(parent,elf||type==='boss'?m.ornGold:m.fur,r*(elf?1.12:1.0),y+height*.221,0,height*.071)
  if(type==='boss'){
    const badge=star(parent,m.ornGold,0,y+height*.052,r*.83,height*.086)
    badge.rotation.y=.16
  }
}

function festiveScarf(parent,m,height,type){
  const y=height*.69,c=type==='drum'?m.iceCloth:m.velvet
  const collar=lamp(parent,type==='boss'?m.fur:c,0,y,0,height*.247,height*.037,24)
  collar.rotation.x=-Math.PI/2
  for(let i=0;i<2;i++){
    const tail=box(parent,c,(i-.5)*height*.087,y-height*(.14+i*.018),height*.20,height*.106,height*.32,.045)
    tail.rotation.z=(i===0?-.1:.16)
    for(let j=0;j<2;j++)box(parent,m.fur,(i-.5)*height*.091,y-height*(.20+j*.055+i*.018),height*.224,height*.089,height*.018,.04)
  }
}

function reindeer(p,m,s=1){
  for(const sign of [-1,1]){
    const x=sign*.30*s
    const a=[x,.48*s,.05*s],b=[sign*.42*s,.90*s,-.05*s],c=[sign*.60*s,1.17*s,-.12*s]
    beam(p,m.ornGold,a,b,.064*s)
    beam(p,m.ornGold,b,c,.052*s)
    beam(p,m.ornGold,b,[sign*.21*s,1.09*s,.03*s],.049*s)
    beam(p,m.ornGold,c,[sign*.54*s,1.29*s,-.26*s],.043*s)
  }
  ball(p,m.berry,0,.33*s,.81*s,.102*s)
}

function botFactory(gltf,m){
  const tint={hero:[0x2e8b70,0xd4ceaa,0x1b3430],doll:[0xad243c,0xc79968,0x40242d],drum:[0xe4eef2,0x559bb4,0x254657],boss:[0xa31439,0xf0bf57,0x582136]}
  const skins={}
  if(gltf)for(const [key,row] of Object.entries(tint)){
    const materials=new Map()
    gltf.scene.traverse(o=>{
      if(!o.isMesh||materials.has(o.material.name))return
      const m=o.material.clone(),j=m.name==='Main'?0:m.name==='Grey'?1:2
      m.color.set(row[j]);m.roughness=j===0?.25:.42;m.metalness=j===1?.8:.42
      m.emissive.set(row[j]);m.emissiveIntensity=key==='hero'?.20:.12
      materials.set(m.name,m)
    })
    skins[key]=materials
  }
  return (key,height)=>{
    const root=new T.Group()
    if(!gltf)return {root,pose:root}
    const figure=posed(gltf.scene),skin=skins[key]
    figure.traverse(o=>{if(o.isMesh){o.material=skin.get(o.material.name);o.frustumCulled=false}})
    const pose=fit(figure,height)
    root.add(pose)
    const capRig=new T.Group(),scarfRig=new T.Group()
    festiveCap(capRig,m,height,key)
    festiveScarf(scarfRig,m,height,key)
    flatten(capRig);flatten(scarfRig)
    root.add(capRig,scarfRig)
    const head=figure.getObjectByName('Head'),body=figure.getObjectByName('Body')
    if(head)head.attach(capRig)
    if(body)body.attach(scarfRig)
    const mixer=new T.AnimationMixer(figure)
    const actions=Object.fromEntries(gltf.animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
    actions.Idle.play()
    return {root,pose,mixer,actions,act:'Idle'}
  }
}

function animate(actor,key,dt){
  if(!actor.mixer)return
  if(actor.act!==key&&actor.actions[key]){
    actor.actions[actor.act].fadeOut(.11)
    actor.actions[key].reset().setEffectiveWeight(1).fadeIn(.11).play()
    actor.act=key
  }
  actor.mixer.update(dt)
}

export async function makeWorld(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45))
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.46
  const scene=new T.Scene()
  scene.background=new T.Color(0x302137)
  scene.fog=new T.FogExp2(0x3d2f48,.015)
  const camera=new T.PerspectiveCamera(56,1,.12,70)
  const eye=V(0,13,16.7),look=V(0,.4,-.65)
  const ambient=new T.HemisphereLight(0xe2f6ff,0x76846c,1.96)
  scene.add(ambient)
  const key=new T.DirectionalLight(0xffe6c5,2.83)
  key.position.set(-4,11,4);scene.add(key)
  const rim=new T.DirectionalLight(0x88c8ff,2.17)
  rim.position.set(5,7,-7);scene.add(rim)
  const scenery=new T.PointLight(0xff994b,87,16,2)
  scenery.position.set(0,4.7,-6.1);scene.add(scenery)
  const floorLights=[[-5,3,1],[5,3,1],[-5,4,-6],[5,4,-6]].map(([x,y,z],i)=>{
    const v=new T.PointLight(i<2?0xffd686:0xffb176,24,11,2)
    v.position.set(x,y,z);scene.add(v);return v
  })
  const loader=new GLTFLoader(),image=new T.TextureLoader()
  const list=await Promise.allSettled([
    loader.loadAsync(url('guard.glb')),loader.loadAsync(url('toycar.glb')),
    loader.loadAsync(url('fir/scene.gltf')),loader.loadAsync(url('cabinet/scene.gltf')),new HDRLoader().loadAsync(url('winter-room.hdr')),
    ...['wood.jpg','wood-normal.jpg','wood-rough.jpg','stone.jpg','stone-normal.jpg'].map(f=>image.loadAsync(url(f)))
  ])
  const [guard,car,fir,cabinet,hdr,wood,norm,rough,stone,stoneNorm]=list.map(x=>x.value)
  if(!guard||!car||!fir||!cabinet)throw new Error('The workshop models failed to load')
  if(hdr){hdr.mapping=T.EquirectangularReflectionMapping;scene.environment=hdr;scene.environmentIntensity=.88}
  const windowMap=stamp(256,512,(ctx,w,h)=>{
    ctx.save();ctx.beginPath();ctx.moveTo(13,h);ctx.lineTo(13,199)
    ctx.ellipse(w/2,199,115,189,0,Math.PI,TAU)
    ctx.lineTo(w-13,h);ctx.closePath();ctx.clip()
    const sky=ctx.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#173d8a');sky.addColorStop(.61,'#4c9dd0');sky.addColorStop(1,'#9bdef1')
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
    const light=ctx.createRadialGradient(144,173,1,144,173,110)
    light.addColorStop(0,'rgba(203,237,255,.8)');light.addColorStop(1,'rgba(166,204,242,0)')
    ctx.fillStyle=light;ctx.fillRect(0,0,w,h)
    for(let i=0;i<140;i++){
      ctx.fillStyle=i%6===0?'rgba(246,248,255,.8)':'rgba(217,229,246,.35)'
      ctx.beginPath();ctx.arc(random(i)*w,random(i+432)*h,.35+random(i+74)*1.55,0,TAU);ctx.fill()
    }
    for(let i=0;i<20;i++){
      const x=i*14,z=370+random(i+13)*110
      ctx.fillStyle=i%3===0?'#135b83':'#2e739e'
      ctx.beginPath();ctx.moveTo(x,z-85);ctx.lineTo(x-17,z+22);ctx.lineTo(x+24,z+22);ctx.fill()
    }
    ctx.restore()
  })
  const glow=stamp(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'rgba(255,255,255,.94)');g.addColorStop(.23,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  const woodM=surface(0x438b7d,{roughness:.55,emissive:0x063c42,emissiveIntensity:.25})
  if(wood&&norm&&rough){woodM.map=tile(wood,5.4,3.4,true);woodM.normalMap=tile(norm,5.4,3.4);woodM.normalScale.set(.36,.36);woodM.roughnessMap=tile(rough,5.4,3.4)}
  const marble=surface(0x93cfe8,{roughness:.37,metalness:.10})
  if(stone&&stoneNorm){marble.map=tile(stone,2,3.6,true);marble.normalMap=tile(stoneNorm,2,3.6);marble.normalScale.set(.34,.34)}
  const marbleStage=marble.clone()
  marbleStage.color.set(0x71c1b2)
  const m={
    wood:woodM, marble, marbleStage,
    ramp:surface(0x357374,{roughness:.70}), rampEdge:surface(0xd2ab54),
    brass:surface(0xcd8c34,{metalness:.73,roughness:.31,envMapIntensity:1.2}),edge:surface(0x204c51,{metalness:.19,roughness:.49}),
    platform:surface(0x142f39),stage:surface(0x99332c,{roughness:.45,metalness:.26}),
    wall:surface(0x145b62,{roughness:.62}),ink:surface(0x174454),
    lamp:light(0xffdb96),berry:light(0xff637f),iceLamp:light(0x9dffe2),
    velvet:surface(0xb91732,{roughness:.85,emissive:0x8d0b24,emissiveIntensity:.23}),
    fir:surface(0x117d51,{roughness:.66,emissive:0x064128,emissiveIntensity:.24}),
    iceCloth:surface(0x1b8fc5,{roughness:.66}),
    fur:surface(0xffe9ce,{roughness:.97}),
    glass:surface(0xffbd70,{roughness:.34,emissive:0xffa134,emissiveIntensity:.63}),
    ornIce:surface(0xc7d8d6,{metalness:.70,roughness:.2}),ornGold:surface(0xda9940,{metalness:.85,roughness:.19}),ornRed:surface(0xb82b32,{metalness:.38,roughness:.23}),
  }
  const decor=architecture(scene,m,windowMap,cabinet.scene,fir.scene,glow)
  const spectacle=buildSpectacle(scene,m)
  const bell=new T.Group();bell.position.set(0,2.52,-7);scene.add(bell)
  const bellBody=cylinder(bell,m.ornGold,0,-.47,0,.25,.49,.69,32)
  const bellRim=lamp(bell,m.ornGold,0,-.80,0,.45,.069);bellRim.rotation.x=-Math.PI/2
  const clapper=ball(bell,m.lamp,0,-.79,-.031,.112)
  lamp(bell,m.brass,0,.02,0,.18,.058)
  bellBody.scale.z=.83
  const stageSeal=mesh(scene,ringGeo,translucent(0x79ffe0,.66),TREE.x,TREE.y+.029,TREE.z+.68)
  stageSeal.rotation.x=-Math.PI/2;stageSeal.scale.setScalar(2.41)
  const heartLights=Array.from({length:TREE_LIGHTS},(_,i)=>{
    const x=(i-2)*.66,y=4.20+Math.cos((i-2)*.6)*.54,z=-6.79+.22*Math.cos((i-2)*.52)
    const rim=star(scene,m.brass,x,y,z,.30)
    const spark=star(scene,light(0xffdf7b),x,y,z+.064,.237)
    const aura=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffca55,opacity:.77,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    aura.position.set(x,y,z+.10);aura.scale.setScalar(1.15);scene.add(aura)
    return {rim,spark,aura}
  })
  const chimes=Array.from({length:TREE_CHARGE},(_,i)=>ball(scene,light(0x587687),(i-1)*.39,TREE.y+.28,TREE.z+1.63,.126))
  const bots=botFactory(guard,m)
  const player=bots('hero',2.18)
  scene.add(player.root)
  const shield=mesh(scene,new T.SphereGeometry(1,28,18),new T.MeshBasicMaterial({color:0xffdf75,transparent:true,opacity:.13,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),TREE.x,TREE.y+1.35,TREE.z)
  shield.scale.set(2.12,1.91,1.63)
  const shieldEdge=lamp(scene,translucent(0xffdc82,.82),TREE.x,TREE.y+.08,TREE.z,2.02,.025);shieldEdge.rotation.x=-Math.PI/2
  const strikeMark=mesh(scene,ringGeo,translucent(0xffe880,.85),0,0,0)
  strikeMark.rotation.x=-Math.PI/2
  const giftTones={snow:0x50dbff,ribbon:0xf44573,star:0xffd26b}
  const backpack=ball(scene,light(0xc0ffe9),0,0,0,.145)
  const lightsAcross=Array.from({length:38},(_,i)=>{
    const x=(i%7-3)*2.48,z=Math.floor(i/7)*2.35-7.5
    const v=mesh(scene,planeGeo,translucent(i%4===0?0xff87b0:i%3===0?0xa5ffee:0xffd677,0),x,level(x,z)+.035,z)
    v.material.map=glow;v.rotation.x=-Math.PI/2;v.scale.set(4.8,4.8,1)
    return {v,delay:.23+Math.hypot(x,(z-TREE.z)*.8)*.065}
  })
  const bossLights=Array.from({length:14},(_,i)=>{
    const x=(i%7-3)*1.78,z=i<7?-5.59:5.7
    const v=mesh(scene,planeGeo,translucent(0xff5362,.3),x,level(x,z)+.049,z)
    v.material.map=glow;v.rotation.x=-Math.PI/2;v.scale.set(2.7,2.7,1)
    return v
  })
  const heroSeal=mesh(scene,ringGeo,translucent(0x78f7df,.89),0,.035,0)
  heroSeal.rotation.x=-Math.PI/2;heroSeal.scale.setScalar(.64)
  const shadowTex=stamp(64,64,c=>{
    const g=c.createRadialGradient(32,32,1,32,32,32)
    g.addColorStop(0,'rgba(4,5,15,.86)');g.addColorStop(1,'rgba(4,5,15,0)')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  const shadowMaterial=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false})
  function shadow(){
    const v=mesh(scene,planeGeo,shadowMaterial,0,.016,0);v.rotation.x=-Math.PI/2;return v
  }
  const playerShadow=shadow()
  for(const [x,z] of columns){
    const halo=shadow();halo.position.set(x,.017,z);halo.scale.set(2.23,1.85,1)
  }
  car.scene.remove(...car.scene.children.filter(o=>o.name==='Fabric'||o.isCamera))
  const reserve={doll:[],car:[],drum:[],boss:[]}
  const shieldShape=new T.Shape()
  shieldShape.moveTo(-.77,.57);shieldShape.lineTo(.77,.57);shieldShape.lineTo(.67,-.18)
  shieldShape.quadraticCurveTo(.49,-.58,0,-.84)
  shieldShape.quadraticCurveTo(-.49,-.58,-.67,-.18);shieldShape.closePath()
  const shieldPlate=new T.ShapeGeometry(shieldShape)
  function makeEnemy(e){
    let actor=reserve[e.type].pop()
    if(!actor){
      if(e.type==='car'){
        const root=fit(car.scene.clone(true),.92,1.85)
        reindeer(root,m,.85)
        for(const sign of [-1,1]){
          beam(root,m.ornGold,[sign*.52,.08,-.65],[sign*.52,.12,.61],.043)
          beam(root,m.ornGold,[sign*.52,.12,.61],[sign*.52,.32,.84],.043)
        }
        actor={root,pose:root}
      }else{
        actor=bots(e.type,e.type==='boss'?3.30:e.type==='drum'?1.59:1.51)
        if(e.type==='boss'){
          lamp(actor.root,m.brass,0,1.92,-.35,.41,.082)
          ball(actor.root,m.lamp,0,1.73,.46,.10)
          actor.guard=new T.Group()
          actor.guard.position.set(0,1.65,.89);actor.root.add(actor.guard)
          const blueShield=new T.MeshBasicMaterial({color:0x1486d0,side:T.DoubleSide,transparent:true,opacity:.86,depthWrite:false,toneMapped:false})
          mesh(actor.guard,shieldPlate,blueShield,0,0,0)
          const profile=new T.BufferGeometry().setFromPoints(shieldShape.getPoints(22).map(p=>V(p.x,p.y,.018)))
          actor.guard.add(new T.LineLoop(profile,new T.LineBasicMaterial({color:0xc6f7ff,toneMapped:false})))
          const badge=star(actor.guard,m.iceLamp,0,.07,.027,.26)
          badge.scale.z=.49
        }
        if(e.type==='drum'){
          cylinder(actor.root,m.ornGold,0,.70,.39,.33,.33,.38,18).rotation.x=Math.PI/2
          cylinder(actor.root,m.ornIce,0,.70,.602,.28,.28,.051,18).rotation.x=Math.PI/2
          lamp(actor.root,m.brass,0,.70,.635,.28,.052,24)
          for(let i=0;i<7;i++){
            const a=i*TAU/7
            beam(actor.root,m.velvet,[0,.70,.639],[Math.sin(a)*.235,.70+Math.cos(a)*.235,.644],.058)
          }
        }
      }
      actor.shadow=shadow()
      actor.mark=mesh(scene,ringGeo,translucent(0xff63ce,.78),0,0,0)
      actor.mark.rotation.x=-Math.PI/2
      actor.loot=star(actor.root,m.lamp,0,e.type==='boss'?3.34:e.type==='car'?1.35:1.77,.16,.26)
      actor.link=mesh(scene,boxGeo,translucent(0xff5067,.80),0,0,0)
    }
    scene.add(actor.root,actor.shadow,actor.mark,actor.link)
    return actor
  }
  const enemyMap=new Map(),fxMap=new Map(),dropMap=new Map()
  const bands=Array.from({length:10},()=>{
    const line=new T.BufferGeometry()
    line.setAttribute('position',new T.BufferAttribute(new Float32Array(66),3))
    const cord=new T.Line(line,new T.LineBasicMaterial({color:0xff54bd,toneMapped:false,transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false}))
    cord.frustumCulled=false;cord.visible=false;scene.add(cord)
    return cord
  })
  function release(map,active,remove){
    for(const [id,x] of map)if(!active.has(id)){remove(x);map.delete(id)}
  }
  function remove(o){o.removeFromParent()}
  const starsGeo=new T.BufferGeometry()
  const snowPoints=new Float32Array(252*3),snowOrigins=Array.from({length:252},(_,i)=>[random(i+17)*20-10,random(i+245)*11,random(i+649)*21-11])
  starsGeo.setAttribute('position',new T.BufferAttribute(snowPoints,3))
  const snow=new T.Points(starsGeo,new T.PointsMaterial({color:0xe4efff,size:.071,map:glow,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending}))
  snow.frustumCulled=false;scene.add(snow)
  const motes=new T.BufferGeometry(),motePos=new Float32Array(1800*3),moteRGB=new Float32Array(1800*3)
  motes.setAttribute('position',new T.BufferAttribute(motePos,3))
  motes.setAttribute('color',new T.BufferAttribute(moteRGB,3))
  const sparks=new T.Points(motes,new T.PointsMaterial({vertexColors:true,size:.18,map:glow,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  sparks.frustumCulled=false;scene.add(sparks)
  const color=new T.Color(), projection=V(0,0,0), origin=V(0,0,0)
  let height=0,width=0,wallTime=0,lastShake=0
  function impactPose(model,who,time,heavy=false){
    const impact=who.impact,u=impact?cap((time-impact.from)/.32,0,1):1
    const slide=1-(1-u)**3
    const bounce=Math.sin(Math.PI*u)*(heavy?.16:impact?.kind==='bells'?.71:.38)
    model.root.position.set(ease(impact?.x??who.x,who.x,slide),ease(impact?.y??who.y,who.y,slide)+bounce,ease(impact?.z??who.z,who.z,slide))
    model.pose.rotation.x=-bounce*(heavy?.41:.76)
    model.pose.rotation.z=bounce*(heavy?.31:.93)*((who.id??0)%2===0?1:-1)
    return u<1
  }

  function draw(r,dt){
    wallTime+=dt
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(width!==w||height!==h){
      width=w;height=h
      renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.fov=cap(55+(0.59-camera.aspect)*42,51,70)
      camera.updateProjectionMatrix()
    }
    const p=r.p
    const blast=r.effects.findLast(f=>f.kind==='burst'||f.kind==='bossBreak'||f.kind==='bells'||f.kind==='treeHurt'||f.kind==='slamImpact')
    const blastTime=blast?cap(1-(r.time-blast.start)/.28,0,1):0
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const strong=blast?.kind==='slamImpact'||blast?.kind==='bossBreak'||blast?.kind==='bells'
    lastShake=ease(lastShake,reduced?0:blastTime*(strong?.32:.11),.35)
    const aspect=camera.aspect
    const cameraDistance=aspect>.95?15.9:17.0
    const sceneMotion=reduced?0:strong?blastTime*.37:0
    const edgePan=aspect<.82?Math.sign(p.x)*Math.max(0,Math.abs(p.x)-3.0)*.66:0
    eye.lerp(V(p.x*.23+edgePan+Math.sin(wallTime*94)*lastShake,12.15+p.y*.25-sceneMotion,cameraDistance+p.z*.065-sceneMotion),.10)
    look.lerp(V(p.x*.18+edgePan,.85+p.y*.13,-1.03+p.z*.09),.082)
    camera.position.copy(eye);camera.lookAt(look)
    const knocked=impactPose(player,p,r.time)
    const a=p.angle-player.root.rotation.y
    player.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*.34
    animate(player,r.ending?'Wave':knocked?'No':p.attack>r.time?'Punch':p.walking?'Running':'Idle',dt*(p.attack>r.time?1.39:1))
    playerShadow.position.set(p.x,p.y+.013,p.z);playerShadow.scale.set(1.85,1.15,1)
    heroSeal.position.set(p.x,p.y+.030,p.z);heroSeal.material.opacity=.83
    heroSeal.material.color.setHex(p.held?giftTones[p.held]:0x7affa5)
    backpack.visible=!!p.held
    backpack.position.set(p.x-.38,p.y+1.08+Math.sin(wallTime*5)*.08,p.z+.26)
    if(p.held)backpack.material.color.setHex(giftTones[p.held])
    shield.visible=shieldEdge.visible=r.ward
    const target=targetsInRange(r)[0]
    strikeMark.visible=!!target&&!r.ending&&p.cooldown<.36
    if(target){
      strikeMark.material.color.setHex(guardsAgainst(target,p,r.time)?0x85daff:0xffe880)
      strikeMark.position.set(target.x,target.y+.052,target.z)
      strikeMark.scale.setScalar((target.type==='boss'?1.32:.79)+.055*Math.sin(wallTime*6))
    }
    const danger=r.enemies.some(e=>e.hp>0&&e.phase==='steal')
    stageSeal.material.color.setHex(danger?0xff385e:0x79ffe0)
    stageSeal.material.opacity=danger?.70+.26*Math.sin(wallTime*15):.52
    for(let i=0;i<heartLights.length;i++){
      const lit=i<r.lights,{spark,aura}=heartLights[i]
      spark.material.color.setHex(lit?0xffde70:0x45576b)
      aura.visible=lit
      aura.material.opacity=.59+.18*Math.sin(wallTime*3+i)
    }
    for(let i=0;i<chimes.length;i++)chimes[i].material.color.setHex(i<r.charge?0xffd56a:0x587687)
    const bellAge=r.time-r.bellLight
    const swing=bellAge>=0?Math.sin(bellAge*14)*Math.exp(-bellAge*1.58)*.61:0
    bell.rotation.z=swing
    clapper.position.x=-swing*.28
    const bellPulse=(delay,hold=.77)=>cap((bellAge-delay)*8,0,1)*cap((2.94-bellAge+hold*.17)*1.7,0,1)
    const swell=bellPulse(.0)
    const siege=r.boss&&!r.ending?1:0
    ambient.intensity=1.96+swell*.36
    key.intensity=2.83+swell*.48
    rim.intensity=2.17+swell*.56
    renderer.toneMappingExposure=1.20+swell*.12
    for(let i=0;i<floorLights.length;i++){
      const warm=floorLights[i],flash=bellPulse(.21+i*.18)
      warm.intensity=23+flash*106
      warm.color.setHex(siege&&flash<.1&&i>=2?0xff867c:i>=2?0x96ffdc:0xffd197)
    }
    for(let i=0;i<decor.windows.length;i++){
      const f=bellPulse(.16+Math.abs(i-2)*.19)
      decor.windows[i].material.color.setRGB(1+f*.66,.94+f*.34,1-f*.29-siege*.065)
    }
    for(const light of decor.fixtures){
      const f=bellPulse(light.delay)
      light.o.material.opacity=(light.delay<.60&&light.scale>2?.07:.49)+f*.70
      light.o.scale.setScalar(light.scale*(1+f*(light.scale>2?.5:1.16)))
    }
    for(const pool of decor.pools)pool.material.opacity=.17+swell*.26
    for(const light of lightsAcross){
      const f=bellPulse(light.delay)
      light.v.visible=f>.005
      light.v.material.opacity=f*(.27+.15*Math.sin(bellAge*5-light.delay*3)**2)
    }
    for(let i=0;i<bossLights.length;i++){
      const v=bossLights[i]
      v.visible=!!siege&&swell<.52
      v.material.opacity=(.17+.12*Math.sin(wallTime*4.5+i*.33)**2)*(1-swell)
    }
    decor.halo.material.opacity=.64+swell*.51
    decor.halo.scale.setScalar(2+swell*2.5)
    const victory=r.ending?cap((r.time-r.ending)/1.05,0,1):0
    decor.topper.rotation.y=.12+swell*Math.sin(bellAge*3.5)*.44+victory*wallTime*.18
    decor.topper.position.y=7.02+victory*.64
    decor.seal.material.opacity=.57+swell*.39
    const enemies=new Set()
    let bandCount=0
    for(const e of r.enemies){
      enemies.add(e.id)
      let actor=enemyMap.get(e.id)
      if(!actor){actor=makeEnemy(e);actor.type=e.type;enemyMap.set(e.id,actor)}
      const knocked=impactPose(actor,e,r.time,e.type==='boss')
      const guarded=kingGuard(e,r.time)
      if(actor.guard)actor.guard.visible=guarded&&(!e.slam||r.time<e.slam.from+.48)
      const angle=(guarded?e.guardAngle:e.angle)-actor.root.rotation.y
      actor.root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*.24
      const stealing=e.phase==='steal',bound=e.stun>r.time&&!e.carrying
      const n=e.type==='boss'?1.52:e.type==='car'?1.28:.82
      actor.shadow.position.set(e.x,e.y+.013,e.z);actor.shadow.scale.set(n*1.8,n*1.1,1)
      const frozen=e.frozen>r.time
      actor.mark.visible=frozen||stealing||e.carrying||bound||e.flash>r.time||e.type==='boss'
      actor.mark.position.set(e.x,e.y+.046,e.z)
      actor.mark.scale.setScalar(n*(bound?1+.055*Math.sin(wallTime*18):1))
      actor.mark.material.color.setHex(frozen?0x99eaff:bound?0xff5ac7:e.flash>r.time?0xffe3ba:0xff694a)
      actor.mark.material.opacity=bound?.96:.65
      if(guarded){
        actor.mark.material.color.setHex(0x72e2ff)
        actor.mark.material.opacity=.90
      }
      if(e.type==='boss'&&!guarded&&!e.carrying){
        actor.mark.material.color.setHex(0xffce59)
        actor.mark.material.opacity=.88
      }
      actor.root.scale.y=e.flash>r.time?.95:stealing?.95+.05*Math.sin(wallTime*16):1
      let flying=false
      if(e.slam){
        const t=cap((r.time-e.slam.from-.51)/.53,0,1),crouch=cap((r.time-e.slam.from)/.51,0,1)
        flying=t>0
        actor.root.position.y+=Math.sin(t*Math.PI)*2.18
        actor.root.scale.y=flying?1.025:1-crouch*.24
        actor.pose.rotation.x=flying?.24+t*.49:-crouch*.34
        actor.pose.rotation.z=flying?-.22:0
      }else if(e.phase==='recover'){
        actor.root.scale.y=.83+cap(1-(e.exposedUntil-r.time)/1.68,0,1)*.17
        actor.pose.rotation.x=.41*cap((e.exposedUntil-r.time)/1.68,0,1)
      }
      actor.loot.visible=e.carrying||stealing
      actor.loot.rotation.y+=dt*2.35
      actor.loot.scale.setScalar(stealing?.62+.30*Math.sin(wallTime*13)**2:1)
      actor.link.visible=stealing
      if(stealing){
        const point=V(e.x,e.y+.81,e.z),end=V(TREE.x,TREE.y+2.35,TREE.z)
        const axis=end.clone().sub(point)
        actor.link.position.copy(point.lerp(end,.50))
        actor.link.quaternion.setFromUnitVectors(V(0,1,0),axis.clone().normalize())
        const progress=cap((r.time-e.stealFrom)/(e.stealAt-e.stealFrom),0,1)
        actor.link.scale.set(.043+progress*.077,axis.length(),.050+progress*.042)
        actor.link.material.opacity=.52+progress*.38
        actor.link.material.color.setHex(e.type==='drum'?0xff3f8c:0xff5067)
        actor.mark.material.color.setHex(0xff415d)
        actor.mark.scale.multiplyScalar(1.25)
      }
      if((bound||frozen)&&bandCount<bands.length){
        const cord=bands[bandCount++],points=cord.geometry.attributes.position
        cord.material.color.setHex(frozen?0xabf3ff:0xff54bd)
        const a=wallTime*5+e.id,r=e.type==='boss'?.81:e.type==='car'?.59:.44
        for(let i=0;i<points.count;i++){
          const u=i/(points.count-1),b=a+u*TAU*2.05
          points.setXYZ(i,e.x+Math.sin(b)*r,e.y+.18+u*(e.type==='boss'?2.2:e.type==='car'?.52:1),e.z+Math.cos(b)*r)
        }
        points.needsUpdate=true;cord.visible=true
      }
      const action=flying?'Jump':e.slam||e.phase==='recover'?'Punch':knocked?'No':bound||frozen?'Idle':stealing?'Punch':e.type==='drum'?'Walking':'Running'
      animate(actor,action,dt*(frozen?.14:e.type==='boss'?.84:1))
    }
    for(let i=bandCount;i<bands.length;i++)bands[i].visible=false
    release(enemyMap,enemies,actor=>{remove(actor.root);remove(actor.shadow);remove(actor.mark);remove(actor.link);reserve[actor.type].push(actor)})
    spectacle.draw(r,wallTime,dt)
    const activeFx=new Set()
    let num=0
    for(const f of r.effects){
      const age=r.time-f.start,duration=f.kind==='bells'?3.15:f.kind==='bossBreak'?2.3:f.kind==='slamImpact'?1.36:f.kind==='reveal'?1.1:f.kind==='slash'?.25:f.kind==='ribbon'?.27:.68,t=age/duration
      if(t>1)continue
      activeFx.add(f.id)
      let v=fxMap.get(f.id)
      if(!v){v=makeFx(scene,f,glow);fxMap.set(f.id,v)}
      v.wave.scale.setScalar(f.radius*(.18+.87*Math.sin(cap(t*1.22,0,1)*Math.PI/2)))
      v.wave.material.opacity=f.kind==='charge'||f.kind==='bells'||f.kind==='slamImpact'?0:(1-t)*.83
      if(v.sweep){
        v.sweep.material.opacity=(1-t)**1.45*.98
        v.sweep.scale.y=1+t*.48
      }
      if(v.orb){
        v.orb.scale.setScalar(f.radius*(.4+t)*1.9)
        v.orb.material.opacity=(1-t)**3*(f.kind==='bells'?.045:.18)
      }
      if(v.light){
        v.light.scale.setScalar(Math.min(f.radius,5.5)*(.34+t*2))
        v.light.material.opacity=Math.max(0,1-t*1.65)**2*(f.kind==='bells'?.27:.76)
      }
      color.setHex(effectPalette[f.kind])
      if(f.kind==='charge'||f.kind==='return'){
        for(let i=0;i<16&&num<1800;i++){
          const u=cap(t-i*.022,0,1),off=num++*3
          motePos[off]=ease(f.x,TREE.x,u)+Math.sin(i*2+u*4)*.087
          motePos[off+1]=ease(f.y+.51,TREE.y+1.16,u)+Math.sin(u*Math.PI)*1.92
          motePos[off+2]=ease(f.z,TREE.z+.8,u)
          const a=(1-i/17)*(1-u*.42)
          moteRGB[off]=color.r*a;moteRGB[off+1]=color.g*a;moteRGB[off+2]=color.b*a
        }
        if(f.kind==='charge')continue
      }
      const count=f.kind==='bells'?365:f.kind==='slamImpact'?210:f.kind==='bossBreak'?160:impact.has(f.kind)?52:f.kind==='ribbon'?32:15
      for(let i=0;i<count&&num<1800;i++){
        const a=random(f.id+i*13)*TAU,power=.35+random(i+f.id*17)
        const rad=f.radius*(.18+power*t)
        const off=num++*3
        motePos[off]=f.x+Math.cos(a)*rad
        motePos[off+1]=f.y+.13+Math.max(0,(1.3+f.radius*.28)*Math.sin(t*Math.PI)*power)+random(i)*(f.kind==='bells'?1.8:.32)
        motePos[off+2]=f.z+Math.sin(a)*rad
        if(f.kind==='bells'&&i%3===0)color.setHex(i%2?0xffd588:0xea5c86)
        else if(f.kind==='bells')color.setHex(i%7===0?0xbbffea:effectPalette.bells)
        const alpha=(1-t)*(.67+random(i+64)*.45)
        moteRGB[off]=color.r*alpha;moteRGB[off+1]=color.g*alpha;moteRGB[off+2]=color.b*alpha
      }
    }
    release(fxMap,activeFx,o=>{
      remove(o.group);o.wave.material.dispose()
      if(o.wave.geometry!==ringGeo)o.wave.geometry.dispose()
      if(o.orb)o.orb.material.dispose()
      if(o.light)o.light.material.dispose()
      if(o.sweep){o.sweep.geometry.dispose();o.sweep.material.dispose()}
    })
    motes.setDrawRange(0,num);motes.attributes.position.needsUpdate=true;motes.attributes.color.needsUpdate=true
    const aliveDrops=new Set()
    for(const d of r.drops){
      aliveDrops.add(d.id)
      let prize=dropMap.get(d.id)
      if(!prize){
        prize=present(scene,d.kind==='snow'?m.iceCloth:d.kind==='star'?m.ornGold:m.velvet,m.fur,d.x,d.y,d.z,.46,.42,.40,0)
        const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:giftTones[d.kind],opacity:.76,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
        halo.position.y=.19;halo.scale.setScalar(1.25);prize.add(halo)
        dropMap.set(d.id,prize)
      }
      prize.position.set(d.x,d.y+.045+Math.sin(wallTime*5+d.id)*.032,d.z);prize.rotation.y+=dt*1.62
    }
    release(dropMap,aliveDrops,o=>{o.children.find(c=>c.isSprite)?.material.dispose();remove(o)})
    for(let i=0;i<snowOrigins.length;i++){
      const [x,y,z]=snowOrigins[i],off=i*3
      snowPoints[off]=x+.30*Math.sin(wallTime*.7+i)
      snowPoints[off+1]=T.MathUtils.euclideanModulo(y-wallTime*(.23+random(i)*.42),11)
      snowPoints[off+2]=z+.2*Math.cos(wallTime*.5+i)
    }
    starsGeo.attributes.position.needsUpdate=true
    for(let i=0;i<decor.glints.length;i++){
      const v=decor.glints[i],pulsing=bellPulse(i<32?.02:.38+Math.abs(i-45)*.014)
      v.material.opacity=(.19+r.lights/TREE_LIGHTS*.29)+.16*Math.sin(i*2+wallTime*1.61)+pulsing*.61
    }
    scenery.intensity=87+swell*135+(r.ending?45:0)
    renderer.render(scene,camera)
  }

  function screen(x,y,z){
    origin.set(x,y,z);projection.copy(origin).project(camera)
    return {x:(projection.x*.5+.5)*width,y:(.5-projection.y*.5)*height}
  }
  return {draw,screen}
}
