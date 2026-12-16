import * as T from 'three'
import { arena, arenaScale, derbyCars, derbyCondition, obstacles, repairBays } from './derby-race.js?v=en-release'
import { clamp } from './track.js'
import { derbyLabels } from './derby-labels.js?v=en-release'

const {sin,cos,PI,random,hypot}=Math
const tau=2*PI
function mat(color,extra={}) {
  return new T.MeshStandardMaterial({color,...extra})
}
function flat(color,extra={}) {
  return new T.MeshBasicMaterial({color,...extra})
}
function canvasMap(w,h,draw) {
  const page=document.createElement('canvas')
  page.width=w;page.height=h
  draw(page.getContext('2d'),w,h)
  const image=new T.CanvasTexture(page);image.colorSpace=T.SRGBColorSpace
  return image
}

export function buildDerbyArena(scene,camera,road,glow,canvas) {
  const blockGeo=new T.BoxGeometry()
  const body=new T.Object3D()
  const boxes=new Map()
  const steel=mat(0x38454a,{metalness:.43,roughness:.57})
  const structure=mat(0x5f6970,{metalness:.17,roughness:.81})
  const concrete=mat(0x7d8183,{map:road,roughness:.93})
  const barrier=mat(0x273434,{roughness:.72})
  const orange=mat(0xe86531,{emissive:0x772108,emissiveIntensity:.35,roughness:.66})
  const white=mat(0xd9e3df,{roughness:.67})
  const green=flat(0x62f9c4)
  const yellow=flat(0xffc558)
  const glass=mat(0x162f3c,{metalness:.62,roughness:.16})
  function box(x,y,z,w,h,d,material,rotation=0) {
    body.position.set(x,y,z);body.scale.set(w,h,d);body.rotation.set(0,rotation,0);body.updateMatrix()
    if(!boxes.has(material))boxes.set(material,[])
    boxes.get(material).push(body.matrix.clone())
  }
  function floor(x,z,width,depth,material,y=-.02) {
    const plane=new T.Mesh(new T.PlaneGeometry(width,depth),material)
    plane.rotation.x=-PI*.5;plane.position.set(x,y,z);scene.add(plane);return plane
  }
  function line(cx,cz,rx,rz,w,material,y) {
    const data=[],indices=[],count=112
    for(let i=0;i<=count;i++){
      const t=i/count*tau
      for(const delta of [-w,w])data.push(cx+(rx+delta)*sin(t),y,cz+(rz+delta)*cos(t))
      if(i){const n=i*2;indices.push(n-2,n-1,n,n,n-1,n+1)}
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setIndex(indices);g.computeVertexNormals()
    const mesh=new T.Mesh(g,material);scene.add(mesh);return mesh
  }
  const asphalt=road.clone()
  asphalt.repeat.set(21,26);asphalt.needsUpdate=true
  floor(0,0,120,133,mat(0x8b9293,{map:asphalt,roughness:.83}))
  const asphaltOuter=road.clone()
  asphaltOuter.repeat.set(37,36);asphaltOuter.needsUpdate=true
  floor(0,0,224,226,mat(0x626567,{map:asphaltOuter,roughness:.93}),-.06)

  const paint=flat(0xc3cecb,{transparent:true,opacity:.33,side:T.DoubleSide,depthWrite:false})
  line(0,0,arena.x-2.1,arena.s-2.2,.12,paint,.013)
  line(0,0,arena.x-5.1,arena.s-5.2,.16,paint,.014)
  const zones=flat(0xe3ad59,{transparent:true,opacity:.44,side:T.DoubleSide,depthWrite:false})
  const mark=flat(0xcddbcd,{side:T.DoubleSide,transparent:true,opacity:.41,depthWrite:false})
  const logo=canvasMap(512,256,(c,w,h)=>{
    c.strokeStyle='#c4dccc';c.lineWidth=10;c.strokeRect(23,26,w-46,h-53)
    c.lineWidth=2;c.strokeRect(39,43,w-78,h-87)
    c.fillStyle='#e8eae0';c.textAlign='center';c.font='900 italic 82px Arial';c.fillText('IMPACT',w/2,123)
    c.fillStyle='#df9d59';c.font='800 29px Arial';c.fillText('ARENA',w/2,169)
  })
  floor(0,0,13.2,6.6,flat(0xffffff,{map:logo,transparent:true,opacity:.50,depthWrite:false}),.024)
  const skidMap=canvasMap(1024,1024,(c,w,h)=>{
    let seed=1650
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    c.lineCap='round'
    for(let i=0;i<153;i++){
      const x=rand()*w,y=rand()*h,a=rand()*tau,radius=40+rand()*230
      if(hypot((x-w/2)/(w*.45),(y-h/2)/(h*.45))>.80)continue
      for(const side of [-1,1]){
        c.beginPath();c.arc(x,y,radius+side*4.9,a,a+.12+rand()*.92)
        c.lineWidth=1+rand()*3
        c.strokeStyle='rgba(25,20,17,'+(.12+rand()*.31)+')'
        c.stroke()
      }
    }
  })
  floor(0,0,90,104,flat(0xffffff,{map:skidMap,transparent:true,opacity:.84,depthWrite:false}),.019)
  for(let side of [-1,1]){
    for(let j=0;j<5;j++){
      const startSign=floor(side*1.77,29.6+j*.74,.63,.38,j%2?mark:zones,.027)
      startSign.rotation.z=side*.66
    }
  }
  for(let i=0;i<34;i++){
    const angle=i*tau/34
    const x=sin(angle)*(arena.x-6.4),z=cos(angle)*(arena.s-6.4)
    const stripe=floor(x,z,.38,1.7,i%3===0?zones:mark,.023)
    stripe.rotation.z=-angle-.44
  }

  const railRadius=arena.x+.34, railDepth=arena.s+.50
  for(let i=0;i<96;i++){
    const a=i*tau/96,x=sin(a)*railRadius,z=cos(a)*railDepth
    const t=atanTangent(a,railRadius,railDepth)
    const size=hypot(cos(a)*railRadius,sin(a)*railDepth)*tau/96
    box(x,.40,z,size+.05,.82,.92,i%6<3?orange:barrier,t)
    box(x,.91,z,size+.05,.16,.80,structure,t)
    box(x,1.18,z,size+.08,.13,.20,steel,t)
    if(i%2===0){
      box(x,2.25,z,.143,2.79,.15,steel,t)
      box(x,.72,z,.26,.19,.82,i%4===0?yellow:white,t)
    }
  }
  const fence=canvasMap(128,128,(c,w,h)=>{
    c.strokeStyle='rgba(58,68,67,.88)';c.lineWidth=3
    for(let i=-128;i<128;i+=16){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+h,h);c.stroke()
      c.beginPath();c.moveTo(i+w,0);c.lineTo(i,w);c.stroke()
    }
  })
  const fencing=mat(0xffffff,{map:fence,transparent:true,alphaTest:.28,side:T.DoubleSide,depthWrite:false})
  const meshData=[],meshUV=[],meshIndex=[]
  for(let i=0;i<=96;i++){
    const a=i*tau/96
    for(const [j,y] of [[0,1.4],[1,3.70]]){
      meshData.push(sin(a)*railRadius,y,cos(a)*railDepth);meshUV.push(i*.62,j)
    }
    if(i){const n=i*2;meshIndex.push(n-2,n-1,n,n,n-1,n+1)}
  }
  const fenceGeometry=new T.BufferGeometry()
  fenceGeometry.setAttribute('position',new T.Float32BufferAttribute(meshData,3))
  fenceGeometry.setAttribute('uv',new T.Float32BufferAttribute(meshUV,2))
  fenceGeometry.setIndex(meshIndex);fenceGeometry.computeVertexNormals()
  scene.add(new T.Mesh(fenceGeometry,fencing))

  // Low, rounded concrete islands give an approaching driver two clear exits.
  for(const {x,s,radius} of obstacles){
    const platform=new T.Mesh(new T.CylinderGeometry(radius,radius+.32,1.1,32),concrete)
    platform.position.set(x,.55,-s);scene.add(platform)
    const cap=new T.Mesh(new T.CylinderGeometry(radius-.12,radius-.12,.13,32),barrier)
    cap.position.set(x,1.14,-s);scene.add(cap)
    line(x,-s,radius+.44,radius+.44,.11,zones,.020)
    for(let i=0;i<14;i++){
      const a=i*tau/14
      box(x+sin(a)*(radius-.15),.66,-s+cos(a)*(radius-.15),.32,.32,.085,i%2===0?orange:white,a)
    }
    box(x,1.64,-s,.30,1.05,.30,steel)
    box(x,2.20,-s,.55,.19,.54,yellow)
  }
  const repairMap=canvasMap(256,256,(c,w,h)=>{
    c.fillStyle='#105144';c.fillRect(0,0,w,h)
    c.strokeStyle='#92ffe0';c.lineWidth=10;c.strokeRect(8,8,w-16,h-16)
    c.fillStyle='#88ffd5';c.fillRect(97,60,62,135);c.fillRect(60,97,135,62)
    c.lineWidth=2;c.strokeRect(22,22,w-44,h-44)
  })
  const padLights=[]
  for(const {x,s} of repairBays){
    const pad=floor(x,-s,6.15,6.15,flat(0xffffff,{map:repairMap,transparent:true,opacity:.84}),.036)
    padLights.push(pad.material)
    for(const side of [-1,1]){
      box(x+side*3.5,.20,-s,.25,.43,2.4,steel)
      box(x+side*3.5,.45,-s,.27,.10,2.5,green)
    }
  }

  const banner=canvasMap(960,236,(c,w,h)=>{
    c.fillStyle='#182325';c.fillRect(0,0,w,h)
    c.fillStyle='#f39b4d';c.fillRect(0,h-20,w,20)
    for(let i=0;i<13;i++){
      c.fillStyle=i%2?'#9da9a4':'#222d2c'
      c.fillRect(i*19,22,9,76)
    }
    c.font='900 italic 118px Arial';c.fillStyle='#edf2e6';c.textAlign='center';c.fillText('IMPACT ARENA',w*.56,155)
  })
  for(const side of [-1,1]){
    const sign=new T.Mesh(new T.PlaneGeometry(28,6.88),flat(0xffffff,{map:banner,side:T.DoubleSide}))
    sign.position.set(0,6.8,side*58.17);sign.rotation.y=side===1?PI:0;scene.add(sign)
    box(0,6.8,side*59,29,7,1.5,steel)
    for(const x of [-14.4,14.4])box(x,3.6,side*59,1.38,7.2,1.38,structure)
    for(const y of [9.78,3.76])box(0,y,side*58.02,26,.16,.31,orange)
    for(const sideX of [-1,1]){
      for(let j=0;j<6;j++)box(sideX*(15.1+j*.47),5.72+j*.32,side*58,.26,1.31,.49,j%2?yellow:orange)
    }
    for(const xs of [-1,1]){
      const x=xs*39,z=side*46
      box(x,6,z,.53,12,.53,steel)
      box(x,11.3,z,3.6,.55,.64,steel)
      for(let j=-1;j<=1;j++)box(x+j*.97,11.28,z-side*.42,.54,.32,.29,white)
    }
    for(let row=0;row<7;row++){
      const x=side*(49+row*1.2), rising=.53+row*.59
      box(x,rising*.5,0,1.16,rising,52,structure)
      for(let j=-22;j<=22;j+=2.1)
        box(x,rising+.18,j,.62,.34,.79,j%3<1.18?barrier:j%4>.8?orange:steel)
    }
    box(side*58,6.1,1,2.15,3.4,57,glass)
    box(side*58,8.16,1,6.1,.38,63,steel)
    for(const z of [-24,0,24]){
      box(side*69,2.45,z,12.5,4.9,12,concrete)
      box(side*68.6,3,z,12.43,.76,12.13,orange)
      box(side*70.6,5.27,z,14,.21,13,structure)
    }
  }
  for(const [material,matrices] of boxes){
    const mesh=new T.InstancedMesh(blockGeo,material,matrices.length)
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    mesh.computeBoundingSphere();scene.add(mesh)
  }

  const warningMat=flat(0xf8aa63,{transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false})
  const shrinking=line(0,0,arena.x,arena.s,.23,warningMat,.042)
  const outerShade=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{scale:{value:1},warningOpacity:{value:0},radius:{value:new T.Vector2(arena.x,arena.s)}},
    vertexShader:`
     varying vec2 ground;
     void main(){vec4 p=modelMatrix*vec4(position,1.);ground=p.xz;
      gl_Position=projectionMatrix*viewMatrix*p;}
    `,
    fragmentShader:`
     varying vec2 ground;
     uniform float scale;uniform float warningOpacity;uniform vec2 radius;
     void main(){float d=length(ground/radius);
       float band=smoothstep(scale,scale+.05,d)*(1.-smoothstep(.99,1.01,d));
       float stripe=smoothstep(.34,.64,fract((ground.x+ground.y)*.30));
       gl_FragColor=vec4(1.,.33,.07,(.075+stripe*.115)*band*warningOpacity);}
    `,
  })
  const hotZone=floor(0,0,arena.x*2+4,arena.s*2+4,outerShade,.038)
  hotZone.visible=false;shrinking.visible=false

  const labels=derbyLabels(canvas,camera)
  const flareMap=canvasMap(192,192,(c,w,h)=>{
    const centre=w/2
    const ray=c.createRadialGradient(centre,centre,0,centre,centre,centre)
    ray.addColorStop(0,'rgba(255,255,255,1)')
    ray.addColorStop(.17,'rgba(255,255,255,.98)')
    ray.addColorStop(.41,'rgba(255,255,255,.55)')
    ray.addColorStop(.70,'rgba(255,255,255,.14)')
    ray.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=ray;c.beginPath();c.ellipse(centre,centre,centre,centre*.68,0,0,tau);c.fill()
    c.translate(centre,centre)
    for(const [i,width] of [.85,.67,.32,.56,.77,.38].entries()){
      c.rotate(PI/6)
      const draw=c.createLinearGradient(-centre,0,centre,0)
      draw.addColorStop(0,'rgba(255,255,255,0)')
      draw.addColorStop(.5,'rgba(255,255,255,.84)')
      draw.addColorStop(1,'rgba(255,255,255,0)')
      c.fillStyle=draw
      const length=centre*width,r=i%2?2.6:4.8
      c.beginPath();c.moveTo(-length,0);c.lineTo(0,-r);c.lineTo(length,0);c.lineTo(0,r);c.fill()
    }
  })
  function sprite(tex,tone) {
    const light=new T.Sprite(new T.SpriteMaterial({map:tex,color:tone,transparent:true,opacity:0,
      depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
    light.visible=false;scene.add(light);return light
  }
  const ringGeometry=new T.RingGeometry(.83,1,48)
  function luminousRing(color) {
    const signal=new T.Mesh(ringGeometry,flat(color,{transparent:true,opacity:0,depthWrite:false,
      side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}))
    signal.rotation.x=-PI/2
    signal.visible=false;scene.add(signal);return signal
  }
  const tyreGlow=new T.PlaneGeometry(1,1)
  const carLights=derbyCars.map(()=>{
    const warning=line(0,0,2.86,2.86,.17,flat(0xff542c,{side:T.DoubleSide,transparent:true,opacity:.73,depthWrite:false}),.052)
    const light=new T.Mesh(tyreGlow,flat(0x55ffc5,{map:glow,transparent:true,depthWrite:false,
      opacity:0,blending:T.AdditiveBlending,toneMapped:false}))
    light.rotation.x=-PI/2;light.visible=false;scene.add(light)
    return {warning,light,flare:sprite(glow,0xff732e),scan:luminousRing(0x77ffe1),repairAge:2,deadAge:2}
  })
  const flashes=Array.from({length:18},()=>({
    flare:sprite(flareMap,0xffae5a),
    halo:sprite(glow,0xff7624),
    ring:luminousRing(0xffac56),
    echo:luminousRing(0xff6525),
    event:null,age:0,
  }))
  let nextFlash=0

  const dustPool=Array.from({length:71},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({
      map:glow,transparent:true,depthWrite:false,color:0x86827d,
      opacity:0,
    }))
    sprite.visible=false;scene.add(sprite)
    return {sprite,age:0,life:0,x:0,y:0,z:0,vx:0,vz:0,vy:0,size:1,opacity:.38}
  })
  const sparkLimit=198
  const shards=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),flat(0xffffff,{toneMapped:false}),sparkLimit)
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage);shards.count=0;shards.frustumCulled=false;scene.add(shards)
  const streaks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),flat(0xffffff,{toneMapped:false,
    transparent:true,opacity:.63,blending:T.AdditiveBlending,depthWrite:false}),sparkLimit)
  streaks.instanceMatrix.setUsage(T.DynamicDrawUsage);streaks.count=0;streaks.frustumCulled=false;scene.add(streaks)
  let sparks=[],dustIndex=0,lastSerial=0,lastRace,burstAge=0,shake=0,dustClock=0
  let cameraHeading=0,previousX=0,previousS=0
  const dustColor=new T.Color()
  const sparkColor=new T.Color()
  const direction=new T.Vector3()
  const up=new T.Vector3(0,1,0)
  const cameraAim=new T.Vector3(),wantPosition=new T.Vector3(),wantAim=new T.Vector3()
  function dust(x,y,z,size,type) {
    const entry=dustPool[dustIndex++%dustPool.length]
    entry.sprite.material.color.copy(dustColor.setHex(type))
    entry.sprite.material.rotation=random()*tau
    Object.assign(entry,{x,y,z,size,age:0,life:.83+random()*1.02,vx:(random()-.5)*1.9,
      vz:(random()-.5)*1.9,vy:.81+random()*.81,opacity:.46})
    entry.sprite.visible=true
  }
  function startFlash(event) {
    const pulse=flashes[nextFlash++%flashes.length]
    pulse.event=event
    pulse.age=0
    const primary=event.kind==='repair'?0x78ffdc:event.kind==='wreck'?0xffdc93:0xffd188
    const secondary=event.kind==='repair'?0x27eab5:event.kind==='wreck'?0xff5227:0xff8030
    pulse.flare.material.color.setHex(primary)
    pulse.halo.material.color.setHex(secondary)
    pulse.ring.material.color.setHex(primary)
    pulse.echo.material.color.setHex(secondary)
  }
  function burst(event,reduced){
    const wreck=event.kind==='wreck', repair=event.kind==='repair'
    const count=Math.round((wreck?73:repair?36:event.kind==='rail'?17:24+32*event.power)*(reduced?.62:1))
    for(let i=0;i<count;i++){
      const a=wreck||repair?random()*tau:event.angle+PI*.5+(random()-.5)*1.95+(i%2?PI:0)
      const spread=repair?.48+random()*1.8:(4.1+random()*(wreck?13:10))*((event.power??.78)+.38)
      const radius=repair?.65+random()*2.4:.11+random()*.35
      const hot=repair||i%7!==0
      sparks.push({x:event.x+sin(a)*radius,y:.19+random()*.57,z:-event.s-cos(a)*radius,
        vx:sin(a)*spread,vz:-cos(a)*spread,vy:repair?1.9+random()*3.9:1.7+random()*(wreck?9.3:6.3),
        size:hot?.028+random()*.071:.062+random()*.088,age:0,life:.28+random()*(wreck?1.30:.84),
        color:repair?(i%3===0?0xbbffe9:0x56ffc8):hot?(i%3?0xffa74c:0xffe1a2):0x777d7e,hot,repair})
    }
    if(sparks.length>sparkLimit)sparks=sparks.slice(-sparkLimit)
    if(!repair)dust(event.x,.52,-event.s,wreck?2.7:1.10+event.power, wreck?0x4c433d:0x8e8272)
    if(wreck)for(let i=0;i<7;i++)dust(event.x+(random()-.5)*2.1,.80,-event.s+(random()-.5)*2.2,1.7,0x4e4140)
    startFlash(event)
  }
  const stains=new T.InstancedMesh(new T.PlaneGeometry(),flat(0x121a1d,{transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide}),500)
  stains.instanceMatrix.setUsage(T.DynamicDrawUsage);stains.count=0;stains.frustumCulled=false;scene.add(stains)
  let stainIndex=0, stainClock=0

  return (r,dt)=>{
    const reset=lastRace!==r
    if(reset){
      lastRace=r;lastSerial=0;sparks=[];stains.count=0;stainIndex=0;shake=0
      for(const dust of dustPool){dust.life=0;dust.sprite.visible=false}
      for(const fx of flashes){
        fx.event=null;fx.flare.visible=fx.halo.visible=fx.ring.visible=fx.echo.visible=false
      }
      for(const light of carLights){light.repairAge=light.deadAge=2}
    }
    const fresh=r.feedback.filter(event=>event.serial>lastSerial)
    for(const event of fresh){
      lastSerial=event.serial
      if(event.kind==='damage'){
        if(event.car===0)shake=Math.max(shake,event.power*.86)
        if(event.cause==='zone')startFlash({...event,kind:'rail'})
        continue
      }
      burst(event,r.reduceMotion)
      if(event.kind==='repair')carLights[event.car].repairAge=0
      if(event.kind==='wreck')carLights[event.car].deadAge=0
      if(event.player&&event.kind!=='repair')shake=Math.max(shake,event.power*.66)
    }
    const scale=arenaScale(r.time)
    shrinking.scale.set(scale,1,scale)
    shrinking.visible=hotZone.visible=scale<.998
    outerShade.uniforms.scale.value=scale
    outerShade.uniforms.warningOpacity.value=scale<.999?1:0
    warningMat.opacity=.35+.18*sin(r.time*4)
    padLights.forEach((material,i)=>{
      const repaired=r.lastRepair?.bay===i&&r.time-r.lastRepair.time<.36
      material.opacity=repaired?1:r.time>=r.pitTimes[i]?.90:.18
    })
    for(const [i,signal] of carLights.entries()){
      const car=r.cars[i],condition=derbyCondition(car)
      const repairing=clamp(1-signal.repairAge/1.35,0,1)
      signal.repairAge+=dt
      signal.deadAge+=dt
      signal.warning.visible=!car.dead&&(car.charge>0||car.dash>0&&i!==0)
      if(signal.warning.visible){
        signal.warning.position.set(car.x,0,-car.s)
        signal.warning.scale.setScalar(1+(r.reduceMotion?0:.075*sin(r.time*31)))
        signal.warning.material.opacity=car.charge>0?.75:.42
      }
      signal.light.visible=repairing>0||condition==='critical'||condition==='wrecked'
      if(signal.light.visible){
        signal.light.position.set(car.x,.049,-car.s)
        signal.light.scale.set(5.35,7.35,1)
        signal.light.material.color.setHex(repairing>0?0x47ffc1:condition==='critical'?0xff5d39:0xfa5c20)
        signal.light.material.opacity=repairing>0?.82*repairing:.18+.11*sin(burstAge*8+i)
      }
      signal.scan.visible=repairing>0
      if(signal.scan.visible){
        const scan=r.reduceMotion?.70:.28+signal.repairAge*1.67
        signal.scan.scale.setScalar(1.55+signal.repairAge*.61)
        signal.scan.position.set(car.x,scan,-car.s)
        signal.scan.material.opacity=repairing*.82
      }
      signal.flare.visible=condition==='wrecked'
      if(signal.flare.visible){
        signal.flare.position.set(car.x+sin(car.heading)*.8,.88,-car.s-cos(car.heading)*.8)
        signal.flare.scale.set(1.22+Math.max(0,1-signal.deadAge)*1.34,.71,1)
        signal.flare.material.opacity=.27+.10*sin(burstAge*14+i)
      }
    }
    for(const fx of flashes){
      const event=fx.event
      if(!event)continue
      const wreck=event.kind==='wreck',repair=event.kind==='repair'
      const duration=wreck?1.07:repair?1.32:.57
      const t=fx.age/duration
      fx.age+=dt
      if(t>=1){
        fx.event=null
        fx.flare.visible=fx.halo.visible=fx.ring.visible=fx.echo.visible=false
        continue
      }
      const power=event.power??.89
      const light=Math.max(0,1-fx.age/(wreck?.33:.22))
      const scale=wreck?1.85+fx.age*7.8:repair?1.44+fx.age*4:1.1+power*.62+fx.age*4.8
      fx.flare.visible=light>.025
      fx.flare.position.set(event.x,repair?1.1:.81,-event.s)
      fx.flare.scale.set(scale,scale*.85,1)
      fx.flare.material.opacity=light*(r.reduceMotion?.57:.93)
      fx.halo.visible=true
      fx.halo.position.set(event.x,wreck?1.03:repair?.63:.44,-event.s)
      fx.halo.scale.setScalar(scale*(wreck?1.15:1.02))
      fx.halo.material.opacity=(1-t)**2*(wreck?.81:.52)
      fx.ring.visible=fx.echo.visible=true
      fx.ring.position.set(event.x,repair?.22+fx.age*.43:.059,-event.s)
      fx.echo.position.set(event.x,repair?.38+fx.age*1.31:.061,-event.s)
      fx.ring.scale.setScalar(scale)
      fx.echo.scale.setScalar(scale*(repair?.72:1.36))
      fx.ring.material.opacity=(1-t)*(wreck?.94:repair?.78:.62)
      fx.echo.material.opacity=(1-t)**2*(wreck?.65:.36)
    }
    burstAge+=dt
    dustClock+=dt;stainClock+=dt
    if(dustClock>.12){
      dustClock=0
      for(const car of r.cars){
        const condition=derbyCondition(car)
        if(condition==='wrecked'||condition==='critical'&&r.run){
          const size=car.dead?2.03:1.18
          dust(car.x+sin(car.heading)*.77,1.04,-car.s-cos(car.heading)*.77,size,car.dead?0x4a3e39:0x685b52)
        }else if(car.slip>.29&&car.v>7&&r.run)
          dust(car.x-sin(car.heading)*1.4,.21,-car.s+cos(car.heading)*1.4,.67,0x827b70)
      }
    }
    if(stainClock>.049&&r.run&&!r.done){
      stainClock=0
      for(const car of r.cars)if(!car.dead&&car.slip>.33&&car.v>6){
        for(const side of [-1,1]){
          const x=car.x-sin(car.heading)*1.27+side*cos(car.heading)*.79
          const z=-car.s+cos(car.heading)*1.27+side*sin(car.heading)*.79
          body.position.set(x,.017,z);body.rotation.set(-PI*.5,0,-car.heading,'XYZ')
          body.scale.set(.15,clamp(car.v*.061,.5,1.65),1);body.updateMatrix()
          stains.setMatrixAt(stainIndex++%500,body.matrix);stains.count=Math.min(500,stainIndex)
        }
        stains.instanceMatrix.needsUpdate=true
      }
    }
    for(const entry of dustPool){
      if(entry.life===0)continue
      entry.age+=dt
      if(entry.age>=entry.life){entry.life=0;entry.sprite.visible=false;continue}
      const age=entry.age/entry.life
      entry.sprite.position.set(entry.x+entry.vx*entry.age,entry.y+entry.vy*entry.age,entry.z+entry.vz*entry.age)
      entry.sprite.scale.setScalar(entry.size*(1+age*1.67))
      entry.sprite.material.opacity=4*age*(1-age)*entry.opacity
    }
    sparks=sparks.filter(p=>p.age<p.life)
    for(const [i,p] of sparks.entries()){
      p.age+=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=dt*(p.repair?1.7:13.3)
      if(p.y<.044){p.y=.044;p.vy=Math.abs(p.vy)*.36;p.vx*=.83;p.vz*=.83}
      body.position.set(p.x,p.y,p.z);body.rotation.set(p.age*9,p.vx,p.vz)
      const k=Math.max(.08,1-p.age/p.life)
      body.scale.set(p.size*k,p.size*k*2.8,p.size*k);body.updateMatrix()
      shards.setMatrixAt(i,body.matrix);shards.setColorAt(i,sparkColor.setHex(p.color))
      direction.set(p.vx,p.vy,p.vz)
      const trail=p.hot?clamp(direction.length()*.069,.16,1.3):.018
      body.position.set(p.x-p.vx*.014,p.y-p.vy*.014,p.z-p.vz*.014)
      if(direction.lengthSq()>.001)body.quaternion.setFromUnitVectors(up,direction.normalize())
      body.scale.set(p.size*k*.67,trail*k,p.size*k*.72)
      body.updateMatrix();streaks.setMatrixAt(i,body.matrix);streaks.setColorAt(i,sparkColor)
    }
    shards.count=sparks.length;shards.instanceMatrix.needsUpdate=true
    if(shards.instanceColor)shards.instanceColor.needsUpdate=true
    streaks.count=sparks.length;streaks.instanceMatrix.needsUpdate=true
    if(streaks.instanceColor)streaks.instanceColor.needsUpdate=true

    const turn=Math.atan2(sin(r.heading-cameraHeading),cos(r.heading-cameraHeading))
    const snap=reset||hypot(r.x-previousX,r.s-previousS)>15
    cameraHeading=snap?r.heading:cameraHeading+turn*(1-Math.exp(-dt*8.4))
    previousX=r.x;previousS=r.s
    const fX=sin(cameraHeading),fS=cos(cameraHeading)
    const dist=r.run?10.6+Math.min(1,r.v/21)*2.2:11.8
    const side=r.run?.85:2.2
    const perimeter=hypot(r.x/arena.x,r.s/arena.s)
    shake=Math.max(0,shake-dt*2.35)
    const jitter=r.reduceMotion?.18:1
    wantPosition.set(r.x-fX*dist+fS*side,
      5.54+Math.max(0,perimeter-.68)*6+sin(burstAge*63)*shake*.55*jitter,-r.s+fS*dist+fX*side)
    const cover=hypot(wantPosition.x/arena.x,wantPosition.z/arena.s)/1.085
    if(cover>1){wantPosition.x/=cover;wantPosition.z/=cover}
    wantAim.set(r.x+fX*7,1.05,-r.s-fS*7)
    camera.position.copy(wantPosition)
    cameraAim.copy(wantAim)
    camera.lookAt(cameraAim)
    camera.fov=64+Math.min(5,r.v*.17)+Math.max(0,.48-camera.aspect)*37
    camera.updateProjectionMatrix()
    labels(r,dt,fresh,reset)
  }
}

function atanTangent(a,rx,rz) {
  return Math.atan2(rz*sin(a),rx*cos(a))
}
