import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RADIUS,LAST,sections,deliveries,driftSites,crossSection,isGap,sweepPose,doorX,sleigh,clamp,lerp} from './course.js'
import {addRouteMechanisms,addStationShows} from './stations.js'

const TAU=Math.PI*2
const asset=name=>new URL('../assets/'+name,import.meta.url).href
const v=(x,y,z)=>new T.Vector3(x,y,z)
const random=n=>T.MathUtils.euclideanModulo(Math.sin(n*631.491+97.143)*43687.1331,1)
const cube=new T.BoxGeometry()
const sphere=new T.SphereGeometry(1,20,14)
const tile=new T.PlaneGeometry()
const ring=new T.RingGeometry(.83,1,48)
const traction={snow:0xb7dce9,wood:0xe2aa79,ice:0x7ae6ef}

function mat(color,other={}){
  return new T.MeshStandardMaterial({color,roughness:.69,...other})
}
function mesh(p,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o
}
function box(p,m,x,y,z,w,h,d){
  const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o
}
function ball(p,m,x,y,z,r){
  const o=mesh(p,sphere,m,x,y,z);o.scale.setScalar(r);return o
}
function rod(p,m,a,b,w,d=w){
  const q=v(...a),r=v(...b),d0=r.clone().sub(q),c=q.lerp(r,.5)
  const o=box(p,m,c.x,c.y,c.z,w,d0.length(),d)
  o.quaternion.setFromUnitVectors(v(0,1,0),d0.normalize());return o
}
function tube(p,m,points,width,segments=28){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(t=>v(...t))),segments,width,8,false),m)
}
function glowTex(){
  const c=document.createElement('canvas');c.width=c.height=64
  const ctx=c.getContext('2d')
  const g=ctx.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.19,'#ffffff9e');g.addColorStop(1,'#ffffff00')
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  return new T.CanvasTexture(c)
}
function star(p,m,x,y,z,r){
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,rr=r*(i%2?.43:1)
    const px=Math.cos(a)*rr,py=Math.sin(a)*rr
    if(i)shape.lineTo(px,py);else shape.moveTo(px,py)
  }
  shape.closePath()
  return mesh(p,new T.ExtrudeGeometry(shape,{depth:r*.13,bevelThickness:.024,bevelSize:.02,bevelSegments:1}),m,x,y,z)
}
function batch(root){
  root.updateMatrixWorld(true)
  const batches=new Map(),inverse=root.matrixWorld.clone().invert()
  root.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return
    const g=o.geometry.clone()
    for(const [name,a] of Object.entries(g.attributes)){
      if(!a.normalized&&!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array)continue
      const array=new Float32Array(a.count*a.itemSize)
      for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)array[i*a.itemSize+j]=a.getComponent(i,j)
      g.setAttribute(name,new T.BufferAttribute(array,a.itemSize))
    }
    const key=o.material.id+'/'+Boolean(g.index)+'/'+Object.keys(g.attributes).sort().join('/')
    if(!batches.has(key))batches.set(key,{material:o.material,geometries:[]})
    batches.get(key).geometries.push(g.applyMatrix4(inverse.clone().multiply(o.matrixWorld)))
  })
  const out=new T.Group()
  for(const {material,geometries} of batches.values()){
    const geometry=mergeGeometries(geometries)
    if(geometry){mesh(out,geometry,material);for(const g of geometries)g.dispose()}
    else for(const g of geometries)mesh(out,g,material)
  }
  return out
}
function put(root,model,x,y,s,scale,yaw=0){
  const o=model.clone(true);o.position.set(x,y,-s);o.scale.setScalar(scale);o.rotation.y=yaw;root.add(o);return o
}
function ribbon(root,section,materials){
  const top=[],topuv=[],sides=[],sideuv=[],corners=[]
  const breaks=[section.start,...(section.gap||[]),section.end]
  const steps=breaks.slice(1).flatMap((end,i)=>{
    const start=breaks[i],count=Math.ceil((end-start)/.29)
    return Array.from({length:count},(_,j)=>[lerp(start,end,j/count),lerp(start,end,(j+1)/count)])
  })
  function triangle(p,t,a,b,c){
    p.push(...a,...b,...c)
    for(const point of [a,b,c])t.push(point[0]*.185,-point[2]*.19)
  }
  for(const [i,[s,end]] of steps.entries()){
    const center=(s+end)*.5
    if(isGap(section,center)||(section.key==='main2'&&center>64.70&&center<66.40))continue
    const a=crossSection(section,s),b=crossSection(section,end)
    const coords=[v(a.x-a.width,a.y,-s),v(a.x+a.width,a.y,-s),v(b.x-b.width,b.y,-end),v(b.x+b.width,b.y,-end)].map(q=>q.toArray())
    const [l,r,left,right]=coords
    triangle(top,topuv,l,r,left);triangle(top,topuv,r,right,left)
    for(const [from,to] of [[l,left],[right,r]]){
      const below=[from[0],from[1]-.38,from[2]],below2=[to[0],to[1]-.38,to[2]]
      triangle(sides,sideuv,from,to,below);triangle(sides,sideuv,to,below2,below)
    }
    if(i%8===0)corners.push([s,l,r])
  }
  const make=(points,uv,material)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
    mesh(root,g,material)
  }
  make(top,topuv,materials[section.kind])
  make(sides,sideuv,materials.edge)
  for(const [s,l,r] of corners){
    for(const f of [l,r]){
      box(root,materials.snow,f[0],f[1]-.02,-s,.16,.12,.34)
      if((Math.floor(s*10)+section.dir)%3!==0)box(root,materials.brass,f[0],f[1]-.115,-s,.18,.08,.30)
    }
  }
}
function ravine(root,m){
  const points=[],uv=[]
  const width=9,depth=93
  function point(x,s){
    const bank=1.44*(Math.abs(x)/14)**1.33
    const dip=Math.cos(x*.44+s*.12)*.19+Math.sin(x*.80+s*.30)*.13
    return [x,11.82-s*.071+bank+dip,-s]
  }
  function emit(x,s){
    points.push(...point(x,s));uv.push(x*.13,s*.12)
  }
  for(let z=0;z<depth;z++){
    const s=-7+z*2.15
    for(let k=0;k<width;k++){
      const x=-16+k*3.56,y=x+3.56,t=s+2.15
      emit(x,s);emit(y,s);emit(x,t);emit(y,s);emit(y,t);emit(x,t)
    }
  }
  const shelf=new T.BufferGeometry()
  shelf.setAttribute('position',new T.Float32BufferAttribute(points,3))
  shelf.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shelf.computeVertexNormals()
  mesh(root,shelf,m.snow)
  const river=[]
  for(let i=0;i<=110;i++){
    const s=i*1.65
    river.push([1.55*Math.sin(s*.095),11.81-s*.071,-s])
  }
  tube(root,m.ice,river,.93,157)
}
function skyMap(){
  const c=document.createElement('canvas');c.width=256;c.height=256
  const ctx=c.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,226)
  gradient.addColorStop(0,'#395f9e');gradient.addColorStop(.26,'#76a4cc');gradient.addColorStop(.46,'#f6c2a2');gradient.addColorStop(.70,'#ffd9a9');gradient.addColorStop(1,'#ffecd4')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
function laneTexture(kind){
  const c=document.createElement('canvas');c.width=c.height=256
  const p=c.getContext('2d')
  if(kind==='wood'){
    const colors=['#d08b67','#bc725b','#d78162','#c27b59','#df9874','#b76c53']
    for(let i=0;i<6;i++){
      const x=i*256/6;widthFill(x,0,256/6,256,colors[i])
      widthFill(x,0,2,256,'#7b5045');widthFill(x+3,0,1,256,'#efd0a47a')
      widthFill(x,Math.floor(random(i)*220),256/6,2,'#925747')
    }
    for(let i=0;i<260;i++){
      const x=random(i)*256,y=random(i+81)*256,len=4+random(i+723)*36
      widthFill(x,y,.7,len,i%2?'#7e493619':'#fff3c824')
    }
  }else{
    widthFill(0,0,256,256,'#70bfda')
    for(let i=0;i<95;i++){
      const x=random(i+214)*256,y=random(i+87)*256
      p.beginPath();p.moveTo(x,y)
      p.lineTo(x+3+random(i)*18,y+15+random(i+36)*72)
      p.strokeStyle=i%4?'#ceffff48':'#438fb963';p.lineWidth=i%3===0?.85:1.50;p.stroke()
    }
  }
  function widthFill(x,y,w,h,color){p.fillStyle=color;p.fillRect(x,y,w,h)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6;return t
}
function lanternGlow(parent,texture,x,y,z,scale,color=0xffbe76){
  const o=new T.Sprite(new T.SpriteMaterial({map:texture,color,transparent:true,opacity:.81,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  o.position.set(x,y,z);o.scale.setScalar(scale);parent.add(o);return o
}
function marker(parent,m,door,index,texture){
  const root=new T.Group();root.position.set(door.x,door.y,-door.s);parent.add(root)
  const banner=new T.Group();root.add(banner)
  const cloth=mat(door.color,{roughness:.65,emissive:door.color,emissiveIntensity:.10})
  if(door.mode==='sleigh'){
    for(const sign of [-1,1]){
      box(parent,m.brass,door.x,door.y+.025,-door.s+sign*.56,2*(sleigh.travel+1.57),.062,.083)
      tube(root,m.brass,[[sign*1.53,.09,-.73],[sign*1.53,.076,.13],[sign*1.53,.085,.56],[sign*1.53,.33,.78]],.074,18)
      box(root,m.rose,sign*1.53,.19,.035,.34,.39,1.23)
      ball(parent,m.rose,door.x+sign*(sleigh.travel+1.58),door.y+.11,-door.s,.113)
    }
  }
  for(const sign of [-1,1]){
    box(banner,m.base,sign*1.53,.17,0,.48,.34,.50)
    box(banner,m.cream,sign*1.53,1.31,0,.25,2.43,.36)
    for(let i=0;i<6;i++){
      const band=box(banner,cloth,sign*1.53,.43+i*.292,.008,.28,.105,.369)
      band.rotation.z=sign*.18
    }
    ball(banner,m.bright,sign*1.53,2.47,0,.15)
    lanternGlow(banner,texture,sign*1.53,2.47,.10,1.05)
  }
  const arch=Array.from({length:16},(_,i)=>{
    const a=i*Math.PI/15
    return [1.53*Math.cos(a),2.35+1.05*Math.sin(a),0]
  })
  tube(banner,m.brass,arch,.096,35)
  tube(banner,cloth,arch.map(([x,y,z])=>[x*.99,y+.14,z]),.081,35)
  const bell=new T.Group();banner.add(bell);bell.position.y=3.21
  const bellShape=new T.LatheGeometry([
    new T.Vector2(.035,0),new T.Vector2(.38,0),new T.Vector2(.32,.13),new T.Vector2(.23,.365),new T.Vector2(.10,.49),new T.Vector2(.031,.49)
  ],32)
  mesh(bell,bellShape,m.brass,0,-.57,0)
  ball(bell,m.bright,0,-.61,0,.092)
  const badge=star(banner,cloth,0,3.61,.05,.27)
  const floor=mesh(root,ring,new T.MeshBasicMaterial({color:door.color,transparent:true,opacity:.83,side:T.DoubleSide,depthWrite:false,toneMapped:false}),0,.037,0)
  floor.rotation.x=-Math.PI/2;floor.scale.setScalar(door.mode==='sleigh'?sleigh.catchWidth:1.37)
  const growth=lanternGlow(root,texture,0,1.57,-.04,3.70,door.color);growth.material.opacity=.29
  const number=new T.Group()
  number.position.set(0,3.27,.243);root.add(number)
  for(let k=0;k<=index;k++)ball(number,m.bright,(k-index*.5)*.134,0,.02,.036)
  return {root,bell,badge,floor,growth,hit:-100}
}

export async function createWorld(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.42))
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene()
  scene.background=skyMap()
  scene.fog=new T.FogExp2(0xabcbdf,.014)
  const world=new T.Group();scene.add(world)
  const camera=new T.PerspectiveCamera(55,1,.13,170)
  const light=new T.DirectionalLight(0xffe1c7,2.91)
  light.position.set(-8,20,6);scene.add(light,light.target)
  light.castShadow=true;light.shadow.mapSize.set(1024,1024)
  Object.assign(light.shadow.camera,{left:-15,right:15,top:16,bottom:-16,near:.2,far:57})
  light.shadow.normalBias=.07;light.shadow.bias=-.00027;light.shadow.radius=2
  const blue=new T.DirectionalLight(0xb6dfff,1.08);blue.position.set(12,10,-25);scene.add(blue)
  scene.add(new T.HemisphereLight(0xbeebff,0xa1667b,1.43))
  const loader=new GLTFLoader(),texLoader=new T.TextureLoader()
  const files=['cottage','fir','gift','tree','stall','lamp']
  const [snow,normal,environment,...gltf]=await Promise.all([
    texLoader.loadAsync(asset('snow.jpg')),texLoader.loadAsync(asset('snow-norm.jpg')),
    new HDRLoader().loadAsync(asset('day.hdr')),...files.map(n=>loader.loadAsync(asset(n+'.glb')))
  ])
  const tones={snow:0xe6f4fb,ginger:0xca8059,red:0xb92b46,wood:0x734740,green:0x206d55,gold:0xe3ab51,glow:0xffd577}
  const models=Object.fromEntries(files.map((key,i)=>{
    gltf[i].scene.traverse(o=>{
      if(o.isMesh&&o.material?.name in tones)o.material.color.setHex(tones[o.material.name])
    })
    return [key,batch(gltf[i].scene)]
  }))
  snow.colorSpace=T.SRGBColorSpace
  for(const t of [snow,normal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6}
  environment.mapping=T.EquirectangularReflectionMapping;scene.environment=environment;scene.environmentIntensity=.64
  const glow=glowTex()
  const m={
    snow:mat(0xe3f4fb,{map:snow,normalMap:normal,normalScale:new T.Vector2(.23,.23),roughness:.87,side:T.DoubleSide}),
    wood:mat(0xd6ad95,{map:laneTexture('wood'),roughness:.56,side:T.DoubleSide}),
    ice:mat(0x8dd6e5,{map:laneTexture('ice'),metalness:.27,roughness:.26,side:T.DoubleSide,emissive:0x235879,emissiveIntensity:.12}),
    edge:mat(0x516b8e,{roughness:.82,side:T.DoubleSide}),
    base:mat(0x326569,{roughness:.59}),cream:mat(0xf8e8d2,{roughness:.58}),
    brass:mat(0xe8ac3f,{metalness:.77,roughness:.29,emissive:0x5b2c08,emissiveIntensity:.13}),
    rose:mat(0x9f2540,{roughness:.44}),green:mat(0x296c64,{roughness:.70}),
    bright:new T.MeshBasicMaterial({color:0xffdc9e,toneMapped:false}),
    stone:mat(0x9ebbcd,{roughness:.97})
  }
  const staticRoot=new T.Group();world.add(staticRoot)
  ravine(staticRoot,m)
  for(const section of sections)ribbon(staticRoot,section,m)
  const jumpPath=sections.find(section=>section.action==='jump')
  for(let i=0;i<3;i++){
    const s=15.51+i*.70,p=crossSection(jumpPath,s)
    for(const side of [-1,1]){
      rod(staticRoot,m.brass,[p.x+side*.57,p.y+.046,-s+.19],[p.x,p.y+.058,-s-.13],.087,.059)
    }
  }
  const entry=crossSection(sections[0],4.62)
  const opening=new T.Group();opening.position.set(entry.x,entry.y,-4.62);staticRoot.add(opening)
  for(const side of [-1,1]){
    const x=side*2.67
    box(opening,m.rose,x,1.53,0,.22,3.07,.28)
    box(opening,m.brass,x,.35,0,.37,.14,.39)
    box(opening,m.snow,x,3.20,0,.34,.19,.36)
    put(opening,models.gift,x+side*.29,.13,-.39,1.48+side*.25,side*.32)
    ball(opening,m.bright,x,3.42,0,.11)
  }
  const swag=Array.from({length:19},(_,i)=>{
    const t=i/18
    return [-2.66+t*5.32,3.21+Math.sin(t*Math.PI)*.70,0]
  })
  tube(opening,m.green,swag,.17)
  for(let i=1;i<swag.length-1;i++){
    const [x,y,z]=swag[i]
    ball(opening,i%3===0?m.rose:i%3===1?m.brass:m.bright,x,y-.094,z+.12,.068+i%2*.04)
  }
  star(opening,m.brass,0,4.29,.047,.29)
  // The scenery sits below the playfield so the roof lanes read as elevated structures.
  for(let i=0;i<37;i++){
    const s=4+i*4.88
    for(const side of [-1,1]){
      const groundY=12.3-s*.074+random(i+side*3)*.83
      const slope=mesh(staticRoot,new T.IcosahedronGeometry(1,1),m.stone,side*(8.02+random(i*19+side)*2.25),groundY-.93,-s)
      slope.scale.set(5.88,1.55+random(i+33)*1.25,4.53)
      const snowbank=mesh(staticRoot,new T.IcosahedronGeometry(1,1),m.snow,slope.position.x,groundY-.41,-s+.08)
      snowbank.scale.set(5.85,.90,4.55)
      const nx=side*(7.41+random(i+740)*3.2)
      if(i%2===0||side===1)put(staticRoot,models.fir,nx,groundY,s,1.25+random(i*43+side)*.96,random(i+3)*TAU)
      if(i%6===0||i%7===4){
        const x=side*(i===0?5.63:8.13)
        put(staticRoot,models.cottage,x,groundY+.65,s-1,1.82+random(i+17)*.55,side*.49)
      }
      if(i%3===0)put(staticRoot,models.fir,side*(11.35+random(i+65)*4.72),groundY-.07,s+1,1.53+random(i+513)*1.89,random(i)*TAU)
    }
  }
  for(let i=0;i<33;i++){
    const x=(i%11-5)*11.8,s=34+Math.floor(i/11)*57+random(i+630)*38
    if(Math.abs(x)<16)continue
    const peak=mesh(staticRoot,new T.IcosahedronGeometry(1,1),mat(i%3===0?0x9eb9ce:0xaac9d5),x,4,-s)
    peak.scale.set(10.7+random(i+22)*14.6,8.76+random(i+54)*12.2,12.0+random(i+935)*23)
  }
  for(const section of sections){
    for(let s=section.start+.8;s<section.end-.6;s+=4.6){
      if(isGap(section,s))continue
      const p=crossSection(section,s)
      const sign=section.dir||(Math.floor(s/4)%2?1:-1)
      const x=p.x+sign*(p.width+.23)
      put(staticRoot,models.lamp,x,p.y-0.16,s,1.09,0)
      if(Math.floor(s)%3!==0){
        const w=lanternGlow(world,glow,x,p.y+1.54,-s+.07,.96)
        w.material.opacity=.58
      }
    }
  }
  // Exposed rafters under the upper roof route and the jump make elevation visible.
  for(const section of sections.filter(p=>p.rise>0)){
    for(let s=section.start+4.9;s<section.end-4.1;s+=3.5){
      if(isGap(section,s))continue
      const q=crossSection(section,s)
      for(const sign of [-1,1]){
        const x=q.x+sign*(q.width-.28)
        rod(staticRoot,m.rose,[x,q.y-.3,-s],[x+sign*.76,q.y-3.55,-s+.62],.165)
        rod(staticRoot,m.base,[x,q.y-.22,-s],[q.x-sign*.30,q.y-1.52,-s],.118)
      }
    }
  }
  for(const [i,d] of deliveries.entries()){
    const sign=i===1?-1:1
    const market=d.mode==='dock',plaza=d.mode==='sleigh'
    put(staticRoot,models.cottage,d.x+sign*(plaza?5.82:market?6.83:4.02),d.y-(market?1.92:1.25),d.s+(market?5.21:1.90),1.64,-sign*.68)
    put(staticRoot,models.tree,d.x-sign*(plaza?5.23:market?5.50:3.67),d.y-.73,d.s+(market?4.20:3.02),1.60,0)
    const giftsStart=plaza?4.13:market?3.35:2.10
    for(let j=0;j<5;j++)put(staticRoot,models.gift,d.x+sign*(giftsStart+j*.38),d.y-.15,d.s-1.0+j*.31,1.2+random(j+i)*.52,j*.42)
  }
  for(let i=0;i<8;i++){
    const x=(i-3.5)*2.78
    put(staticRoot,i%2?models.stall:models.cottage,x,4.67,174.9+random(i+19)*4.72,1.25+i%3*.13,i*.12-.32)
  }
  put(staticRoot,models.tree,0,5.08,176.15,3.29,0)
  const merged=batch(staticRoot);world.remove(staticRoot);world.add(merged)
  merged.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
  const doors=deliveries.map((d,i)=>marker(world,m,d,i,glow))
  const mechanisms=addRouteMechanisms(world,m,{box,ball,rod,star})
  const shows=addStationShows(world,{m,glow},models,{box,ball,star,mesh,put,lanternGlow})
  const arms=driftSites.map((site,i)=>{
    const root=new T.Group();world.add(root)
    const axle=cylinder(root,m.cream,.22,.26,.84)
    axle.position.y=.49
    box(root,m.brass,0,.98,0,1.34,.12,.29)
    for(const side of [-1,1]){
      const tip=ball(root,i%2?m.green:m.rose,side*.64,.95,0,.26)
      tip.scale.set(.72,.75,1)
    }
    star(root,m.bright,0,1.12,.10,.20)
    return {root,site}
  })
  const snowman=new T.Group();world.add(snowman)
  const rollRoot=new T.Group();snowman.add(rollRoot)
  const body=mesh(rollRoot,new T.SphereGeometry(RADIUS,38,26),mat(0xfffbf2,{map:snow,normalMap:normal,normalScale:new T.Vector2(.34,.34),roughness:.67}))
  body.castShadow=true;body.receiveShadow=true
  const band=mesh(rollRoot,new T.TorusGeometry(RADIUS*.985,.073,10,56),m.rose)
  band.rotation.x=Math.PI/2
  const equator=mesh(rollRoot,new T.TorusGeometry(RADIUS*.989,.041,10,54),m.brass)
  equator.rotation.y=Math.PI/2
  const caps=Array.from({length:6},(_,i)=>{
    const a=i*TAU/6
    return star(rollRoot,m.brass,Math.cos(a)*RADIUS*.94,.17,Math.sin(a)*RADIUS*.94,.155)
  })
  for(let i=0;i<caps.length;i++)caps[i].rotation.y=Math.PI/2-i*TAU/6
  const parcel=put(snowman,models.gift,0,.90,0,1.12,0)
  const parcelBelt=tube(snowman,m.rose,[[.55,.40,0],[.33,.89,0],[0,1.0,0],[-.33,.89,0],[-.55,.40,0]],.071,26)
  const shadowMat=new T.MeshBasicMaterial({color:0x244d61,map:glow,transparent:true,opacity:.53,depthWrite:false})
  const shadow=mesh(world,tile,shadowMat);shadow.rotation.x=-Math.PI/2;shadow.scale.set(2.22,2.15,1)
  const trailMesh=new T.InstancedMesh(new T.CircleGeometry(1,12),new T.MeshBasicMaterial({color:0x547d95,transparent:true,opacity:.19,side:T.DoubleSide,depthWrite:false}),96)
  trailMesh.frustumCulled=false;world.add(trailMesh)
  const dustG=new T.BufferGeometry(),dustPos=new Float32Array(1300*3),dustColor=new Float32Array(1300*3)
  dustG.setAttribute('position',new T.BufferAttribute(dustPos,3).setUsage(T.DynamicDrawUsage))
  dustG.setAttribute('color',new T.BufferAttribute(dustColor,3).setUsage(T.DynamicDrawUsage))
  const dust=new T.Points(dustG,new T.PointsMaterial({size:.145,map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,toneMapped:false}))
  dust.frustumCulled=false;world.add(dust)
  const snowG=new T.BufferGeometry(),flake=new Float32Array(232*3)
  snowG.setAttribute('position',new T.BufferAttribute(flake,3))
  const snowfall=new T.Points(snowG,new T.PointsMaterial({size:.117,color:0xeffaff,map:glow,transparent:true,depthWrite:false,opacity:.88,toneMapped:false}))
  snowfall.frustumCulled=false;scene.add(snowfall)
  const bits=new T.InstancedMesh(cube,m.brass,65)
  for(let i=0;i<65;i++)bits.setColorAt(i,new T.Color(i%4===0?0xf3818d:i%3===0?0x82e3d7:0xffdc82))
  bits.frustumCulled=false;world.add(bits)
  const flight=put(world,models.gift,0,0,0,1.20)
  let events=[],w=0,h=0,time=0,kick=0,prevS=0
  const die=new T.Object3D(),look=v(0,16,-12),eye=v(0,27,10),projected=v(0,0,0),tint=new T.Color()
  function react(e){
    if(e.kind==='start'){events=[];for(const d of doors)d.hit=-100}
    if(e.kind==='post')doors[e.index].hit=e.time
    if(['post','finale','fall','launch','drop','land','bump','miss','padOpen','crossBridge','ferry'].includes(e.kind))events.push(e)
    if(e.kind==='land'||e.kind==='bump')kick=e.kind==='land'?.20:.12
  }
  function draw(r,dt){
    time+=dt
    if(canvas.clientWidth!==w||canvas.clientHeight!==h){
      w=canvas.clientWidth;h=canvas.clientHeight;renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.fov=clamp(59+(0.56-camera.aspect)*31,51,69)
      camera.updateProjectionMatrix()
    }
    const p=r.ball
    const along=clamp(p.s,-4,LAST+2)
    const turn=clamp(p.vx*.065+r.inputX*.086,-.20,.20)
    const hop=events.findLast(e=>(e.kind==='launch'||e.kind==='drop')&&r.time-e.time<1.65)
    const finale=r.finishAt?1-clamp((r.finishAt-r.time)/2.62,0,1):0
    const ceremony=r.posted&&r.time-r.postAt<1.30?Math.sin(Math.PI*clamp((r.time-r.postAt)/1.30,0,1)):0
    const side=[-1,0,1,-1,0][r.posted-1]||0
    kick*=Math.exp(-dt*10)
    const snap=Math.abs(prevS-along)>5||dt===0
    eye.lerp(v(p.x*.78+side*ceremony*.88,p.y+7.75+finale*1.7+kick*Math.sin(time*65),-along+10.2+(hop?1.64:0)-ceremony*1.19),snap?1:.079)
    look.lerp(v(p.x*.39+side*ceremony*1.55,p.y+.12+finale*.9+ceremony*.45,-along-8.65+ceremony*2.2),snap?1:.093)
    prevS=along
    camera.position.copy(eye)
    camera.up.set(turn,1,0).normalize();camera.lookAt(look)
    scene.fog.density=.014-finale*.004
    light.target.position.set(p.x*.23,p.y-2,-along-8)
    light.position.set(p.x*.23-10,p.y+18,-along-2)
    snowman.position.set(p.x,p.y,-p.s)
    snowman.rotation.z=lerp(snowman.rotation.z,-turn*.64,.085)
    body.rotation.set(0,.17,0)
    rollRoot.rotation.set(-p.rollX,0,-p.rollZ,'ZXY')
    parcel.rotation.set(.09*Math.sin(time*7),time*.40,.07*Math.cos(time*8))
    parcelBelt.visible=r.posted<deliveries.length
    parcel.visible=r.posted<deliveries.length
    shadow.position.set(p.x,p.y-RADIUS+.013,-p.s)
    shadow.visible=p.ground&&!r.resetAt
    shadow.scale.setScalar(2.1)
    for(const [i,d] of doors.entries()){
      const active=i===r.posted,age=r.time-d.hit
      d.root.position.x=doorX(deliveries[i],r)
      d.bell.rotation.z=age<2?Math.sin(age*14)*Math.exp(-age*1.73)*.68:active?.075*Math.sin(time*4):0
      d.floor.visible=active
      d.floor.material.opacity=.69+.21*Math.sin(time*5.0)
      d.growth.material.opacity=active?.25+.14*Math.sin(time*4.7):age<2?.67*(1-age/2):.10
      d.badge.rotation.y=active?Math.sin(time*3)*.34:0
    }
    for(const {root,site} of arms){
      const q=sweepPose(site,r.time)
      root.position.set(q.x+q.offset,q.y,-site.s)
      root.rotation.y=.59*Math.sin(r.time*site.speed+site.offset)
      root.rotation.z=.08*Math.cos(r.time*site.speed+site.offset)
    }
    mechanisms.draw(r)
    shows.draw(r,doors)
    for(let i=0;i<232;i++){
      const x=random(i+65)*32-16,s=random(i+42)*48-12
      flake[i*3]=x+Math.sin(time*.5+i)*.85
      flake[i*3+1]=p.y-4+T.MathUtils.euclideanModulo(random(i+83)*18-time*(.52+random(i+594)*.52),18)
      flake[i*3+2]=-along-s
    }
    snowG.attributes.position.needsUpdate=true
    trailMesh.count=0
    for(const a of r.trail){
      if(r.time-a.time>6.0)continue
      const fade=1-(r.time-a.time)/6
      die.position.set(a.x,a.y+.011,-a.s);die.rotation.set(-Math.PI/2,0,0)
      die.scale.set(.35*fade,.18*fade,1);die.updateMatrix();trailMesh.setMatrixAt(trailMesh.count++,die.matrix)
    }
    trailMesh.instanceMatrix.needsUpdate=true
    events=events.filter(e=>r.time-e.time<(e.kind==='finale'?3.6:1.6))
    const current=events.findLast(e=>e.kind==='post')
    flight.visible=!!current&&r.time-current.time<.81
    if(flight.visible){
      const t=(r.time-current.time)/.81
      const fling=[-2.32,.18,2.42,-2.58,0][current.index]
      const lift=[1.41,1.88,2.10,2.95,3.38][current.index]
      flight.position.set(current.x+t*fling,current.y+1.18+t*.36+Math.sin(t*Math.PI)*lift,-current.s-t*(current.index===4?2.8:.72))
      flight.rotation.set(t*3,t*(current.index===3?12:6),t*2);flight.scale.setScalar(1.24*(1-.44*t))
    }
    let n=0
    for(let i=0;i<Math.min(44,p.vs*13)&&n<1300;i++){
      if(!p.ground||r.resetAt)break
      const s=random(i+53)*.43,j=n++*3
      const shift=T.MathUtils.euclideanModulo(time*2.21+random(i+178),1)
      dustPos[j]=p.x+(random(i+26)-.5)*s*2.65+shift*(-p.vx)*.11
      dustPos[j+1]=p.y-.65+Math.sin(Math.PI*shift)*(.11+s*.64)
      dustPos[j+2]=-p.s+shift*(.21+s*2.24)
      tint.setHex(traction[r.theme])
      dustColor[j]=tint.r*(1-shift);dustColor[j+1]=tint.g*(1-shift);dustColor[j+2]=tint.b*(1-shift)
    }
    for(const e of events){
      const t=r.time-e.time,post=e.kind==='post'||e.kind==='finale'
      const splash=['land','bump','launch','drop','padOpen','crossBridge','ferry'].includes(e.kind)
      if(!post&&!splash)continue
      const count=e.kind==='finale'?470:post?175:58
      for(let i=0;i<count&&n<1300;i++){
        const j=n++*3,a=random(i+e.s)*TAU,l=.4+random(i+165)*(post?3.7:1.8)
        dustPos[j]=e.x+Math.sin(a)*l*t
        dustPos[j+1]=e.y+.15+Math.max(0,t*(1.4+random(i+17)*(post?7.2:3.0))-t*t*(post?2.5:4.0))
        dustPos[j+2]=-e.s+Math.cos(a)*l*t
        const c=post?(deliveries[e.index??deliveries.length-1].color):0xd0efff
        tint.setHex(i%3===0?0xffedd0:c).multiplyScalar(clamp(1-t/(post?2.4:1.2),0,1))
        dustColor[j]=tint.r;dustColor[j+1]=tint.g;dustColor[j+2]=tint.b
      }
    }
    dustG.setDrawRange(0,n);dustG.attributes.position.needsUpdate=dustG.attributes.color.needsUpdate=true
    bits.visible=!!current
    if(current){
      const t=r.time-current.time
      for(let i=0;i<65;i++){
        const a=random(i+154)*TAU
        die.position.set(current.x+Math.sin(a)*random(i+2)*t*5.1,current.y+.8+Math.max(0,(random(i+7)*5.9+2.5)*t-3.9*t*t),-current.s+Math.cos(a)*random(i+2)*t*5.1)
        die.rotation.set(t*7+i,t*5+i,t*8+i)
        const q=(.19+random(i+47)*.38)*(1-clamp((t-.72)/.90,0,1))
        die.scale.set(q*.20,q,.024);die.updateMatrix();bits.setMatrixAt(i,die.matrix)
      }
      bits.instanceMatrix.needsUpdate=true
    }
    renderer.render(scene,camera)
  }
  function screen(x,y,s){
    projected.set(x,y,-s).project(camera)
    return {x:(projected.x*.5+.5)*w,y:(.5-projected.y*.5)*h}
  }
  return {draw,react,screen}
}

function cylinder(p,m,a,b,height){
  return mesh(p,new T.CylinderGeometry(a,b,height,16),m)
}
