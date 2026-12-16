import * as T from 'three'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {mix,clamp} from './track.js'
import {pools, puddleLevel} from './drive.js?v=en-release'
import {clipEdge, driftZones, rainAt, serviceLanes, spaSectors} from './race-formats.js'
import {circuitClearance, roadsideTerrain} from './scenery-clearance.js'
import {raceEffects} from './race-effects.js?v=en-release'
import {mountBodyDamage} from './car-damage.js?v=en-release'
import {buildStuntScene} from './stunt-scene.js'
import {ringShortcuts} from './ring-shortcuts.js'
import {buildRingBridges} from './ring-scene.js'
import {buildDerbyArena} from './derby-scene.js?v=en-release'
import {derbyCars, derbyHealth} from './derby-race.js?v=en-release'
const {sin,cos,PI,abs,max,min,random}=Math
function texture(w,h,draw){
 let cn=document.createElement('canvas');cn.width=w;cn.height=h;draw(cn.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex
}
const rgb=(r,g,b,a)=>'rgba('+[r,g,b,a].join(',')+')'
function radial(opacity,shape=1){
 return texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [x,a] of [[0,1],[.38,shape],[.85,.12],[1,0]])g.addColorStop(x,rgb(255,255,255,a*opacity))
 c.fillStyle=g;c.fillRect(0,0,128,128)})
}
function tree(pine){
 return texture(384,512,c=>{
 c.fillStyle='#443932';c.fillRect(187,125,10,385)
 let leaf=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
 for(let j=0;j<190;j++){
 let a=random()*6.28,b=random()**.5,t=random()
 let x=192+sin(a)*b*(pine?t*140:136),y=pine?45+t*380:217+cos(a)*b*168
 c.strokeStyle='#3e3225';c.lineWidth=2;c.beginPath();c.moveTo(192,y+38);c.lineTo(x,y);c.stroke()
 for(let i=0;i<105;i++){
 let dx=(random()-.5)*68,dy=(random()-.5)*58
 let v=clamp(.18+(.5-y/600)*.4+random()*.33-dy/110-dx/300,0,1)
 leaf(x+dx,y+dy,2+random()*9,'hsl('+(pine?117:84)+',33%,'+(9+v*(pine?28:38))+'%)')
 }
 }})
}
function mark(text,col,checker=false){
 return texture(1024,128,c=>{
 c.fillStyle='#101923';c.fillRect(0,0,1024,128)
 for(let i=-1;i<33;i++)for(let j=0;j<4;j++){
 if(checker){if((i+j)%2&& (i<7||i>24)){c.fillStyle='#fafafa';c.fillRect(i*32,j*32,32,32)}}
 else{c.fillStyle=i%2?col:'#262d34';c.beginPath();c.moveTo(i*80,0);c.lineTo(i*80+36,0);c.lineTo(i*80-24,128);c.lineTo(i*80-60,128);c.fill()}
 }
 if(!checker){c.fillStyle='#111824';c.fillRect(166,0,692,128)}
 c.fillStyle='white';c.textAlign='center';c.font='italic 900 84px Arial';c.fillText(text,512,94,675)
 })
}
export async function world(C,at,canvas){
 const L=C.length,m=C.mode,stunt=Boolean(C.stunt),wet=m===2&&!stunt,drag=m===4,derby=Boolean(C.derby)
 const bridges=C.shortcuts?ringShortcuts(at):[]
 const puddles=wet?pools(L):[]
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=wet?1.03:1.08
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(57,1,.08,850)
 function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setPixelRatio(min(2,devicePixelRatio,1100/h));renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 let gltf=new GLTFLoader(),tex=new T.TextureLoader()
 let [sky,road,car,opp,terrainMaps,arenaModels]=await Promise.all([tex.loadAsync('assets/sky.jpg'),tex.loadAsync('assets/asphalt.jpg'),gltf.loadAsync('assets/'+C.car+'.glb'),m===1||m===3||stunt?null:gltf.loadAsync('assets/gemera.glb'),
  stunt?Promise.all(['rock','normal','sand'].map(name=>tex.loadAsync('assets/canyon-'+name+'.jpg'))):null,
  derby?Promise.all(['cento','laf'].map(name=>gltf.loadAsync('assets/'+name+'.glb'))):null])
 sky.mapping=T.EquirectangularReflectionMapping;sky.colorSpace=T.SRGBColorSpace
 scene.environment=scene.background=sky;scene.environmentIntensity=wet?1.12:1.4;scene.backgroundIntensity=wet?.28:1.16
 scene.backgroundRotation.y=scene.environmentRotation.y=derby?1.2:stunt?.92:[1,-.4,1.5,2.8,1.15][m]
 scene.fog=new T.FogExp2(derby?0xb5b3ac:stunt?0xd3b7a4:wet?0x253456:drag?0xffc09c:m===3?0xc8baa1:0xb6c9db,derby?.0039:stunt?.0024:wet?.009:.0039)
 scene.add(new T.HemisphereLight(wet?0xa5cfff:0xe4f1ff,wet?0x343954:0x998a79,wet?.86:1.12))
 let sun=new T.DirectionalLight(wet?0x97caff:m>=3?0xffc184:0xffebd1,wet?1.6:2.25);sun.position.set(32,wet?45:36,-24);scene.add(sun)
 let edge=new T.DirectionalLight(wet?0xff64a5:0xffdbbc,wet?1.65:.85);edge.position.set(-8,2,5);scene.add(edge)
 if(derby){
  sun.color.setHex(0xffc090);sun.intensity=2.8;sun.position.set(-31,28,-14)
  edge.color.setHex(0x9ed9ff);edge.intensity=1.34;edge.position.set(22,11,24)
 }
 road.wrapS=road.wrapT=T.RepeatWrapping;road.colorSpace=T.SRGBColorSpace;road.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy())
 const mat=(color,opts={})=>new T.MeshStandardMaterial({color,side:T.DoubleSide,...opts})
 const plain=(color,opts={})=>new T.MeshBasicMaterial({color,side:T.DoubleSide,...opts})
 const asphalt=mat(wet?0x53647b:0x94979d,{map:road,roughness:wet?.24:.86,metalness:wet?.48:.035})
 const start=-55,end=L+90
 const serviceLights=[],clipLights=[]
 const shadow=radial(.98),glow=radial(.9,.22)
 const plane=new T.PlaneGeometry()
 const shade=plain(0x050815,{map:shadow,transparent:true,opacity:.63,depthWrite:false})
 function strip(left,right,ha,hb,material,scale=9,across=1,from=start,to=end){
 let vs=[],uv=[],idx=[]
 for(let s=from,j=0;s<=to;s+=2,j+=2){
  for(let i=0;i<2;i++){
   let a=at(s,i?right:left,i?hb:ha);vs.push(a.x,a.y,a.z);uv.push(i*across,s/scale)
  }
  if(j)idx.push(j-2,j-1,j,j,j-1,j+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 let obj=new T.Mesh(g,material);scene.add(obj);return obj
 }
 const stuntWorld=stunt?buildStuntScene(C,at,scene,road,terrainMaps,document.documentElement.lang==='en'):null
 if(!stunt&&!derby){
 const clearance=circuitClearance(at,start,end)
 const branchGround=bridges.map(b=>circuitClearance(b.at,b.from,b.to))
 const hiddenByBridge=(x,z)=>branchGround.some(sample=>sample(x,z,16).distance<7.4)
 const terrainClearance=(x,z,radius)=>{
  const ground=clearance(x,z,radius)
  for(const sample of branchGround){
   const branch=sample(x,z,15)
   if(branch.distance<10){
    ground.distance=Math.min(ground.distance,branch.distance)
    ground.low=Math.min(ground.low,branch.height)
   }
  }
  return ground
 }
 if(wet){
  const water = texture(96,256,(ctx,w,h)=>{
   const fade=ctx.createLinearGradient(0,0,w,0)
   for(const [p,a] of [[0,0],[.12,.76],[.4,.94],[.7,1],[.91,.85],[1,0]]) fade.addColorStop(p,`rgba(161,201,235,${a})`)
   ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
   for(let i=0;i<42;i++){
    ctx.fillStyle='rgba(201,240,255,.18)';ctx.fillRect(12+random()*65,random()*h,9+random()*47,1)
   }
  })
  const wetSurface=mat(0x789bc0,{map:water,roughness:.085,metalness:.42,transparent:true,opacity:.65,depthWrite:false,emissive:0x142b55,emissiveIntensity:.4})
  for(const pool of puddles){
   const patch=wetSurface.clone()
   patch.opacity=.17+.48*rainAt((pool.from+pool.to)/2)
   strip(pool.x-2.5,pool.x+2.5,.017,.017,patch,8,1,pool.from,pool.to)
  }
 }
 if(drag){
  for(const lane of [-2.25,2.25]) {
   strip(lane-.76,lane+.76,.016,.016,mat(0x40474a,{map:road,roughness:1}),3,1,start,460)
   for(const edge of [-1,1]) strip(lane+edge*.77,lane+edge*.82,.020,.020,plain(0xffb457,{opacity:.62,transparent:true}),4,1,start,460)
  }
 }
 const curb=texture(32,128,c=>{c.fillStyle='#df1923';c.fillRect(0,0,32,128);c.fillStyle='#fafaff';c.fillRect(0,0,32,64)})
 const fence=texture(128,128,c=>{c.strokeStyle='#4f555d';c.lineWidth=2;for(let i=-128;i<=128;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i+128,128);c.moveTo(i+128,0);c.lineTo(i,128);c.stroke()}})
 const grass=mat(m===3?0xaea659:0x88a34c,{map:road})
 const white=mat(0xf7f4e9),red=mat(0xbb1019)
 strip(-6.3,6.3,0,0,asphalt,8,1.65)
 let rubber=texture(256,256,c=>{for(let i=0;i<4500;i++){let x=random()*256;c.fillStyle=rgb(10,12,20,random()*.09*sin(x/256*PI));c.fillRect(x,random()*256,1,random()*140)}})
 for(let u of [-1,1]){
  strip(u*.55,u*2.15,.012,.012,plain(0x13202a,{map:rubber,transparent:true,depthWrite:false}),12)
  strip(u*6,u*6.17,.023,.023,white)
  strip(u*6.25,u*7.18,.01,.095,mat(0xffffff,{map:curb}),4.4)
  strip(u*7.18,u*9.4,.08,-.015,mat(m===1?0xc34123:m===3?0x6c8946:0x297962,{map:road}),5)
  const rails=mat(0x989a9b,{map:road})
  const railLabel=mat(0xffffff,{map:mark(['SUZUKA','SPA','CATALUNYA','SPIELBERG','MONZA'][m],C.color)})
  const railMesh=plain(0xdddddd,{map:fence,alphaTest:.16,transparent:true,depthWrite:false})
  let begin=start
  const openings=bridges.filter(b=>b.side===u)
  for(const route of [...openings,{from:end+14,to:end}]){
   strip(u*9.35,u*9.35,-.25,1.05,rails,4,1,begin,route.from-14)
   strip(u*9.32,u*9.32,.24,.75,railLabel,10,1,begin,route.from-14)
   strip(u*9.4,u*9.4,1,3.85,railMesh,3,1,begin,route.from-14)
   begin=route.to+10
  }
  strip(u*9.39,u*9.39,.04,-1.45,mat(0x635b51,{map:road}),12)
 }
 {
  const terrain=roadsideTerrain(at,start,end,terrainClearance), geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(terrain.vertices,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(terrain.uv,2))
  geometry.setIndex(terrain.faces)
  geometry.computeVertexNormals()
  scene.add(new T.Mesh(geometry,grass))
 }
 const boxes=[],pines=[],o=new T.Object3D()
 function block(s,x,h,w,a,d,color,rz=0){
 let b=at(s,x,h);o.position.copy(b);o.rotation.set(b.g,-b.t,rz,'YXZ');o.scale.set(w,a,d);o.updateMatrix()
 boxes.push([o.matrix.clone(),new T.Color(color)])
 }
 function batch(items,geo,material){
 if(!items.length)return
 const mesh=new T.InstancedMesh(geo,material,items.length)
 items.forEach(([ma,co],i)=>{mesh.setMatrixAt(i,ma);if(co)mesh.setColorAt(i,co)})
 mesh.computeBoundingSphere();scene.add(mesh)
 }
 function slab(s,x,h,w,a,material,flat=false){
 let p=at(s,x,h);let obj=new T.Mesh(plane,material);obj.position.copy(p);obj.scale.set(w,a,1)
 obj.rotation.set(flat?p.g-PI/2:0,-p.t,0,'YXZ');scene.add(obj);return obj
 }
 const woodland=tree(m===1||m===3)
 for(let s=start;s<end;s+=4){
  for(let u of [-1,1]){
   const sideOfBridge=bridges.some(b=>b.side===u&&s>=b.from-14&&s<=b.to+10)
   if(!sideOfBridge){
   block(s,u*9.45,2.3,.095,3.5,.095,0x343942)
   if((s-start)%12===0){
    block(s,u*8.93,.55,.14,.84,.13,0xe3e3e4);block(s,u*8.93,.8,.17,.14,.15,0xe33a1a)
   }
   }
   if(wet||drag&&s<460){block(s,u*(wet?2:3.6),.02,.09,.02,2.2,0xefefdf)}
   if(s<300&&m!==3&&!wet&&s<154){block(s,u*2,.021,2.38,.02,.13,0xf5f4ec);block(s-.5,u*3.12,.02,.14,.02,1.1,0xf5f4ec)}
   for(let j=0;j<2;j++){
    let cx=12+random()*26,h=8+random()*(m===1?14:9)
    if(s<300&&m!==3)cx+=15
    const treeS=s+random()*4
    const a=at(treeS,u*cx,h/2)
    const ground=clearance(a.x,a.z,48)
    if(ground.distance<10+h*.47||hiddenByBridge(a.x,a.z))continue
    a.y=ground.height-1+h/2
    o.position.copy(a);o.rotation.set(0,-a.t+u*(j?.74:.23),0);o.scale.set(h*.84,h,1);o.updateMatrix()
    let foliage=new T.Color().setScalar(.55+random()*.7)
    pines.push([o.matrix.clone(),foliage])
    o.rotation.y+=PI/2;o.updateMatrix();pines.push([o.matrix.clone(),foliage])
   }
   if(!sideOfBridge&&(s-start)%(wet?24:56)===0){
    block(s,u*9.68,5,.16,10,.16,0x323744);block(s,u*8.4,9.8,2.8,.13,.2,0xbac2cc)
    block(s,u*7.2,9.67,1.1,.19,.36,0xf4ffff)
    if(wet){
     let a=at(s,u*7.2,9.58)
     const sp=new T.Sprite(new T.SpriteMaterial({map:glow,color:u>0?0x70cfff:0xfeadb9,blending:T.AdditiveBlending,depthWrite:false}))
     sp.position.copy(a);sp.scale.set(6,6,1);scene.add(sp)
     slab(s,u*4.6,.045,4,22,plain(u>0?0x71ceff:0xff699e,{map:glow,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}),true)
    }
   }
  }
  if((s-start)%160===156||s+4>=end){
   batch(boxes.splice(0),new T.BoxGeometry(),mat(0xffffff))
   batch(pines.splice(0),plane,new T.MeshLambertMaterial({map:woodland,alphaTest:.54,side:T.DoubleSide}))
  }
 }
 function arch(s,name,finish=false){
  for(let u of [-1,1]){block(s,u*9,3.5,.52,7,.52,0x47505b);block(s,u*9,1.65,.68,3.3,.69,C.color)}
  block(s,0,7,19,2.4,.52,0x202731)
  slab(s-.31,0,7,18.9,2.37,plain(0xffffff,{map:mark(name,C.color,finish)}))
  if(finish)slab(s,0,.055,12,1.65,plain(0xffffff,{map:texture(384,48,c=>{for(let i=0;i<24;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#15161f':'#fafafa';c.fillRect(i*16,j*16,16,16)}})}),true)
 }
 if(m===1)for(const [i,s] of spaSectors.entries()){
  arch(s,`SECTOR ${i+1}`)
  slab(s,0,.034,12,.38,plain(0x47eaff),true)
 }
 if(wet)for(const lane of serviceLanes){
  const color=lane.change==='wet'?0x67edff:0xffdb8c
  const surface=plain(color,{transparent:true,opacity:.26,depthWrite:false})
  serviceLights.push(surface)
  strip(2.85,5.85,.026,.026,surface,6,1,lane.from,lane.to)
  for(let d=lane.from;d<lane.to;d+=6){
   for(const side of [2.92,5.76])block(d,side,.034,.09,.07,.92,color)
  }
  const board=lane.change==='wet'?'WET TYRES  ↘':'SLICKS  ↘'
  slab(lane.from-43,8.6,2.55,3.9,1.18,plain(0xffffff,{map:mark(board,lane.change==='wet'?'#67edff':'#ffdb8c')}))
  slab(lane.from+1,8.4,2,2.9,.94,plain(0xffffff,{map:mark('PIT  97','#67edff')}))
 }
 if(m===3&&!C.shortcuts)for(const [i,zone] of driftZones.entries()){
  const surface=plain(0xffcb57,{transparent:true,opacity:.43,depthWrite:false})
  clipLights.push(surface)
  const x=zone.outside*clipEdge, edge=zone.outside*5.76
  strip(x,edge,.021,.021,plain(0xffca5c,{transparent:true,opacity:.11,depthWrite:false}),7,1,zone.from,zone.to)
  strip(zone.outside*5.05,edge,.032,.032,surface,7,1,zone.from,zone.to)
  for(let s=zone.from+2;s<zone.to;s+=8){
   strip(x,x+zone.outside*.092,.035,.035,surface,4,1,s,s+4)
   block(s,zone.outside*6.38,.21,.12,.44,.15,0xffc448)
  }
  slab(zone.from-28,zone.outside*7.4,2,4.9,1.43,plain(0xffffff,{map:mark(`DRIFT  ${i+1}`,'#ffcf62')}))
 }
 arch(drag?18:65,['SUZUKA','SPA  •  01','CATALUNYA','SPIELBERG','MONZA'][m])
 if(L>800&&m!==1)arch(Math.round(L*.62),C.en.toUpperCase())
 arch(L,'FINISH',true)
 // Grandstands and glazed pit buildings
 const crowd=texture(512,128,c=>{c.fillStyle='#505465';c.fillRect(0,0,512,128);for(let j=0;j<16;j++)for(let i=0;i<110;i++){c.fillStyle=['#ede9df','#224471','#822524','#293043','#e6ac58','#101f26'][Math.floor(random()*6)];c.fillRect(i*5,j*8,4,6)}})
 for(let s=-22;s<(m===3?-30:m===1?96:280);s+=24){
  let u=m===1?1:-1
  for(let i=0;i<4;i++)block(s,u*(13+i*2.3),1+i*1.5,2.4,2+i*3,24,0x6a7583)
  let a=slab(s,u*16,5,24,11,mat(0xffffff,{map:crowd}))
  a.rotateY(-u*PI/2);a.rotateX(-.93)
  block(s,u*17,11,14,.45,24,0xd5d3c6,-u*.14);block(s,u*10.2,12,.22,.66,24,C.color)
  for(let i=-10;i<=10;i+=5)block(s+i,u*20,6,.31,11,.35,0x414651)
  if(m!==3){
   block(s,-u*16,3.8,10,8,24,0x999da6)
   for(let y of [3.3,6.6]){
    block(s,-u*10.92,y,.35,1.7,23.9,0x213443);block(s,-u*10.64,y+1.08,1.4,.31,24,0xe2e1da)
    for(let j=-12;j<12;j+=3)block(s+j,-u*10.62,y,.23,1.8,.12,0x929697)
   }
  }
 }
 // Trackside lighting, corner shadows and control tower
 const streak=texture(256,128,c=>{
  c.fillStyle='rgba(6,13,29,.8)';c.beginPath();c.moveTo(0,0);c.lineTo(256,0);c.lineTo(256,128);c.lineTo(43,128);c.fill()
 })
 for(let s of [drag?18:65,L,...(L>800?[m===1?1015:Math.round(L*.62)]:[])]){
  let sh=slab(s-4,0,.026,18,3,plain(0x020d28,{map:streak,transparent:true,opacity:wet?.15:.35,depthWrite:false}),true)
  sh.rotateZ(.22)
 }
 if(m===1||m===3){
  let partial=texture(256,256,c=>{
   for(let i=0;i<900;i++){c.fillStyle=rgb(3,8,14,random()*.18);c.beginPath();c.arc(random()*256,random()*256,1+random()*7,0,PI*2);c.fill()}
  })
  for(let s=12;s<L;s+=28+random()*45)slab(s,-3,.036,11,6+random()*9,plain(0x131a27,{map:partial,transparent:true,opacity:.51,depthWrite:false}),true).rotateZ(-.65)
 }
 if(m!==3){
  let s=drag?118:171
  block(s,15,10,6,24,8,0x455162)
  for(let y=13;y<27;y+=3){
   block(s,15,y,10,2.8,12,wet?0x698da6:0x192f44)
   block(s,15,y+1.1,10.4,.35,12.6,y===25?C.color:0xdcdde2)
  }
  block(s,15,30,.1,10,.1,0x7b8b93)
 }
 if(m===0){
 let p=at(160,-29,36),wheel=new T.Group();wheel.position.copy(p);wheel.rotation.y=-p.t+.55;scene.add(wheel)
 for(let r of [20,23])wheel.add(new T.Mesh(new T.TorusGeometry(r,.31,6,80),red))
 for(let i=0;i<28;i++){let a=PI*i/14,v=new T.Mesh(new T.BoxGeometry(.115,46,.1),white);v.rotation.z=a;wheel.add(v);let pod=new T.Mesh(new T.SphereGeometry(1.4,8,6),i%2?red:white);pod.position.set(23*cos(a),23*sin(a),0);wheel.add(pod)}
 for(let u of [-1,1])block(160,-29+5*u,17,1,37,1.2,0xeeeeee,u*.38)
 }
 for(let s=30;s<L-45;s+=4){
  if(abs(at(s).k)<.006)continue
  let limit=0;for(let z=0;z<100;z+=5)limit=max(limit,abs(at(s+z).k))
  let speed=Math.round(Math.sqrt(16/limit)*.36)*10,u=Math.sign(at(s).k)
  let plate=texture(160,160,c=>{c.fillStyle='#121526';c.fillRect(0,0,160,160);c.fillStyle='#ffbb24';c.beginPath();c.moveTo(80-u*41,6);c.lineTo(80+u*46,44);c.lineTo(80-u*41,82);c.lineTo(80-u*5,44);c.fill();c.font='900 62px Arial';c.textAlign='center';c.fillStyle='white';c.fillText(speed,80,143)})
  for(let d of [80,40])slab(s-d,-u*7.5,2.1,2.6,2.6,plain(0xffffff,{map:plate}))
  s+=124
 }
 batch(boxes,new T.BoxGeometry(),mat(0xffffff))
 if(bridges.length)buildRingBridges(scene,at,bridges,road,clearance,document.documentElement.lang==='en')
 }


 const plumeCone=new T.ConeGeometry(.18,1,12,7,true).rotateX(PI/2).translate(0,0,.48)
 const flameOrange=new T.ShaderMaterial({
  uniforms:{power:{value:0},phase:{value:0}},
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
   uniform float phase;
   varying float axial;
   void main(){
    vec3 tapered=position;
    axial=clamp(tapered.z,0.0,1.0);
    tapered.xy*=1.0+sin(axial*30.0-phase*43.0)*axial*.26;
    tapered.x+=sin(axial*20.0-phase*52.0)*axial*.072;
    tapered.y+=cos(axial*15.0-phase*35.0)*axial*.058;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(tapered,1.0);
   }
  `,
  fragmentShader:`
   uniform float power;
   uniform float phase;
   varying float axial;
   void main(){
    float flicker=.62+.38*sin(axial*39.0-phase*39.0);
    float alpha=smoothstep(0.0,.11,axial)*(1.0-smoothstep(.37,.97,axial));
    vec3 color=mix(vec3(.43,.63,1.0),vec3(1.0,.30,.052),smoothstep(.13,.58,axial));
    gl_FragColor=vec4(color,alpha*(.70+.3*flicker)*power);
   }
  `,
 })
 const flameCore=new T.MeshBasicMaterial({color:0x8ebeff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false})
 const ghostGlass=new T.MeshBasicMaterial({color:0x47dfff,transparent:true,opacity:.37,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,toneMapped:false})
 function vehicle(g,n,col,isRival=false,isGhost=false){
  let mesh=g.scene.clone(),root=new T.Group(),body=new T.Group()
  if(['lambo','senna','laf'].includes(n))mesh.rotation.y+=PI
  mesh.updateMatrixWorld(true)
  let b=new T.Box3().setFromObject(mesh,true),sz=b.getSize(new T.Vector3()),k=({lambo:4.92,senna:4.74,laf:4.7,gemera:4.95,cento:4.65})[n]/sz.z
  let center=b.getCenter(new T.Vector3());body.add(mesh);body.scale.setScalar(k)
  body.position.set(-center.x*k,.035-b.min.y*k,-center.z*k)
  const paint=new T.MeshPhysicalMaterial({color:col,metalness:.56,roughness:.215,clearcoat:1,clearcoatRoughness:.11,envMapIntensity:1.35,side:T.DoubleSide})
  const glass=mat(0x091526,{metalness:.4,roughness:.15,envMapIntensity:1.15})
  const carbon=mat(0x202126,{metalness:.33,roughness:.39})
  const led=mat(0xbd1020,{emissive:0xff0a03,emissiveIntensity:1.42})
  const wheelParts=[]
  mesh.traverse(obj=>{
   if(!obj.isMesh)return
   let a=obj.material.name
   obj.userData.originalFinish=a
   if(/^(body|Body_Colour|car_paint|Paint1Mtl|Main_Body)/.test(a))obj.material=paint
   if(/^(window|Windows|GA_Generic|Material.001$)/.test(a)&&n!=='senna'||a==='window')obj.material=glass
   if(/^(bklights|R1Mtl|light.001|HeadlightTail_light_Plastic)/.test(a))obj.material=led
   if(n==='laf'&&a.startsWith('car_paint')){
    const geo=obj.geometry.clone(),pos=geo.attributes.position,colors=[]
    for(let j=0;j<pos.count;j++){
     const y=pos.getY(j),z=pos.getZ(j),x=Math.abs(pos.getX(j))
     let dark=y<.8||(z< -6.6&&y<1.4&&x<2.91)||(z< -7&&x<.27&&y<2.36)||(y>3.53&&x<2.3)||(z< -2.65&&x<1.12&&y>2.94)
     if(dark)colors.push(.018,.019,.023);else colors.push(paint.color.r,paint.color.g,paint.color.b)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));obj.geometry=geo
    obj.material=paint.clone();obj.material.color.set(0xffffff);obj.material.vertexColors=true
   }
   if(n==='laf'&&/Leather|Fabric|material_0|Rubber/.test(a))obj.material=carbon
   if(n==='laf'&&/Silver|Steel|Bare/.test(a))obj.material=mat(0x8e929c,{metalness:.89,roughness:.27})
   const meshNumber = Number(obj.name.match(/^Object_(\d+)/)?.[1])
   const isPart = {
    lambo: (meshNumber>=4&&meshNumber<=10)||(meshNumber>=14&&meshNumber<=21)||meshNumber===23,
    laf: [76,78,80,82].includes(meshNumber),
    cento: a==='Wheel1Mtl',
    gemera: [18,19,20,21,22,30,31,45,53].includes(meshNumber),
    senna: a==='Material_0',
   }[n]
   if(isPart)wheelParts.push(obj)
  })
  root.add(body);root.updateMatrixWorld(true)
  const susp = new T.Group()
  root.remove(body);susp.add(body);root.add(susp);root.updateMatrixWorld(true)
  const renderDamage=isRival&&!derby?null:mountBodyDamage(mesh,wheelParts)
  const pivots = []
  const wheelCenters = {
   lambo: [[.86,.393,-1.22],[.83,.41,1.445]],
   laf: [[.82,.373,-1.16],[.81,.376,1.48]],
   cento: [[.88,.384,-1.34],[.86,.395,1.40]],
   gemera: [[.86,.375,-1.475],[.86,.386,1.54]],
   senna: [[.79,.387,-1.14],[.81,.399,1.52]],
  }[n]
  for(const [axle,coords] of wheelCenters.entries()){
   for(const side of [-1,1]){
    const [trackY,height,z]=coords
    const pivot=new T.Group(), roll=new T.Group()
    pivot.position.set(side*trackY,height,z)
    root.add(pivot);pivot.add(roll)
    pivots.push({pivot,roll,front:axle===0,radius:height-.036})
   }
  }
  const point=new T.Vector3()
  for(const original of wheelParts){
   const geometry=original.geometry.clone().applyMatrix4(original.matrixWorld)
   const vertices=geometry.attributes.position,index=geometry.index
   const partitions=pivots.map(()=>[])
   for(let i=0;i<(index?.count??vertices.count);i+=3){
    const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2
    const x=(vertices.getX(a)+vertices.getX(b)+vertices.getX(c))/3
    const z=(vertices.getZ(a)+vertices.getZ(b)+vertices.getZ(c))/3
    partitions[(z<0?0:2)+(x<0?0:1)].push(a,b,c)
   }
   if(n!=='senna'){
    for(const [i,indices] of partitions.entries()){
     if(!indices.length)continue
     const {pivot,roll}=pivots[i]
     const part=geometry.clone()
     part.setIndex(indices);part.translate(-pivot.position.x,-pivot.position.y,-pivot.position.z)
     // The vertex bounds include the source's other wheels, so use index bounds for culling.
     part.boundingBox = new T.Box3()
     for(const ix of indices)part.boundingBox.expandByPoint(point.fromBufferAttribute(part.attributes.position,ix))
     part.boundingSphere=part.boundingBox.getBoundingSphere(new T.Sphere())
     roll.add(new T.Mesh(part,original.material))
    }
   }
   original.visible=false
  }
  if(n==='senna'){
   const tyre=mat(0x14171e,{roughness:.83})
   const rim=mat(0x555d67,{metalness:.87,roughness:.26})
   const hub=mat(0x282b33,{metalness:.68,roughness:.46})
   for(const {roll,pivot,radius,front} of pivots){
    const width=front?.235:.29, side=Math.sign(pivot.position.x)
    const surface=new T.Mesh(new T.CylinderGeometry(radius,radius,width,26,1,true),tyre)
    surface.rotation.z=PI/2;roll.add(surface)
    for(const x of [-1,1]){
     const sidewall=new T.Mesh(new T.RingGeometry(radius*.65,radius,26),tyre)
     sidewall.rotation.y=PI/2;sidewall.position.x=x*width/2;roll.add(sidewall)
    }
    const disc=new T.Mesh(new T.CylinderGeometry(radius*.66,radius*.66,.037,24),hub)
    disc.rotation.z=PI/2;disc.position.x=side*.068;roll.add(disc)
    for(let i=0;i<10;i++){
     const angle=i/10*PI*2
     const spoke=new T.Mesh(new T.BoxGeometry(.034,.039,radius*.51),rim)
     spoke.position.set(side*(width/2-.014),sin(angle)*radius*.36,cos(angle)*radius*.36)
     spoke.rotation.x=-angle;roll.add(spoke)
    }
   }
  }
  let foot=new T.Mesh(plane,shade);foot.rotation.x=-PI/2;foot.scale.set(4.35,7.64,1);foot.position.y=.045;root.add(foot)
  let under=foot.clone();under.scale.set(3.1,6.4,1);under.position.x=.13;under.position.y=.051;root.add(under)
  const lights=[]
  for(let side of [-1,1]){
   let flare=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff200a,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
   flare.position.set(side*(n==='laf'?.77:.75),n==='lambo'?.68:n==='gemera'?.81:.72,n==='gemera'?2.35:2.22)
   lights.push(flare);root.add(flare)
   if(wet){
    let tail=new T.Mesh(plane,plain(0xff1231,{map:glow,transparent:true,opacity:.77,blending:T.AdditiveBlending,depthWrite:false}))
    tail.rotation.x=-PI/2;tail.scale.set(.94,9,1);tail.position.set(side*.68,.072,4.6);root.add(tail)
    let beam=tail.clone();beam.material=tail.material.clone();beam.material.color.set(0xc4edff);beam.scale.set(4,15,1);beam.position.set(side*.84,.07,-6.6);root.add(beam)
   }
  }
  const jets=[]
  if(!isRival){
   const [spacing,y,z]=({senna:[.22,.76,2.05],lambo:[.32,.49,2.23],cento:[.43,.38,2.1],gemera:[.57,.54,2.28],laf:[.56,.42,2.13]})[n]
   for(const side of [-1,1]){
    const jet=new T.Group()
    jet.position.set(spacing*side,y,z)
    const orange=new T.Mesh(plumeCone,flameOrange)
    const core=new T.Mesh(plumeCone,flameCore);core.scale.set(.50,.57,.54)
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff7c28,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
    halo.scale.setScalar(1.08);halo.position.z=.19
    jet.add(orange,core,halo);susp.add(jet);jets.push(jet)
   }
  }
  if(isGhost){
   root.traverse(obj=>{if(obj.isMesh)obj.material=ghostGlass})
   foot.visible=under.visible=false
   for(const light of lights)light.material.color.set(0x53e2ff)
   const marker=new T.Sprite(new T.SpriteMaterial({map:mark('GHOST','#59eaff'),transparent:true,depthWrite:false,toneMapped:false}))
   marker.position.set(0,2.3,0);marker.scale.set(3.2,.4,1);root.add(marker)
  }
  const tilt=stunt?new T.Group():null
  if(tilt){
   const chassis=new T.Group()
   for(const child of [...root.children])chassis.add(child)
   chassis.position.y=-.58
   tilt.add(chassis);root.add(tilt)
  }
  scene.add(root)
  return ({s,x,yaw=0,brake=0,roll=0,pitch=0,suspension=0,wheel=0,distance=s,rearDistance=distance,slip=0,damage=null,impact=0,flame=0,visible=true,air=false,airY=0,airRoll=0,airPitch=0,routeAt=at,dead=false,scorch=0,hitFlash=0,repairFlash=0,hitCorner=0})=>{
   root.visible=visible;if(!visible)return
   let p=routeAt(s,x)
   root.position.copy(p);root.rotation.set(p.g,-p.t-yaw,0,'YXZ')
   if(tilt){
    root.position.y=(air?airY:p.y)+.58
    if(air)root.rotation.x=0
    tilt.rotation.set(air?airPitch:0,0,air?airRoll:0,'XYZ')
    foot.visible=under.visible=!air
   }
   susp.position.y=suspension-Math.abs(roll)*.08
   susp.rotation.set(pitch,0,roll)
   for(const {pivot,roll:rotor,front,radius} of pivots) {
    pivot.rotation.y=front ? -wheel : 0
    rotor.rotation.x=-(front?distance:rearDistance)/radius + (front?0:slip*.15)
   }
   if(damage&&renderDamage)renderDamage(damage,scorch,hitFlash,repairFlash,hitCorner)
   led.emissiveIntensity=dead?0:brake?3.6:1.05
   for(const [i,jet] of jets.entries()){
    jet.visible=flame>.06
    if(jet.visible){
     const flicker=.78+.22*sin(distance*4.3+i*5)
     jet.scale.set(.45+flame*.8,.45+flame*.8,(.40+flame*1.38)*flicker)
     jet.children[2].material.opacity=flame*.8
    }
   }
   if(jets.length){
    flameOrange.uniforms.power.value=flame*.89
    flameOrange.uniforms.phase.value=distance*.037
    flameCore.opacity=flame*.33
   }
   for(const [index,light] of lights.entries()){
    light.visible=!dead
    const broken=damage?.[index+2]??0
    light.scale.setScalar((brake?1.58:wet?.97:.54)*(1-broken*.35))
    light.material.opacity=(brake?.9:wet?.73:.44)*(1-broken*.77)
   }
  }
 }
 if(derby){
  const models={gemera:car,cento:arenaModels[0],laf:arenaModels[1]}
  const racers=derbyCars.map((spec,i)=>vehicle(models[spec.model],spec.model,spec.colour,i>0))
  const arenaView=buildDerbyArena(scene,cam,road,glow,canvas)
  return (r,dt)=>{
   for(const [i,actor] of r.cars.entries()){
    const hit=actor.lastDamage
    const health=derbyHealth(actor)
    const hitFlash=!actor.dead&&hit?clamp(1-(r.time-hit.time)/.32,0,1)*hit.power:0
    const repairFlash=i===0&&r.lastRepair?clamp(1-(r.time-r.lastRepair.time)/.92,0,1):0
    const scorch=actor.dead?.90:clamp((.62-health)*1.04,0,.60)
    const collapsed=actor.dead?.095:0
    racers[i]({...actor,yaw:actor.heading,brake:actor.brake>.27,scorch,hitFlash,repairFlash,
     hitCorner:hit?.corner??0,suspension:-collapsed,pitch:actor.pitch+collapsed*.68,roll:actor.roll-collapsed*.40})
   }
   arenaView(r,dt)
   renderer.render(scene,cam)
  }
 }
 let hero=vehicle(car,C.car,[0xfd4e08,0x10a3ed,0xebeeff,0xffc216,0xe30912][m])
 const ghost=m===1?vehicle(car,C.car,0x4adfff,true,true):null
 let rivals=opp?Array.from({length:drag?1:wet?7:5},(_,i)=>vehicle(opp,'gemera',(wet?[0xff0721,0x838695,0xa8becf,0x736481,0xc4bdb9,0x937964,0x595b69]:[0x0d76cd,0xeeeeef,0xffba12,0x55515a,0xde1425])[i],true)):[]
 let playerRoad=at
 const effects=raceEffects(C,(s,x,y)=>playerRoad(s,x,y),scene,renderer)
 let elapsed=0, warmSpin=0, lastCarS=0, finishAge=0, lastCar, fov=57, bump=0
 const v1=new T.Vector3(),v2=new T.Vector3()
 function show(r,dt){
  playerRoad=bridges[r.shortcut]?.at??at
  const {s,x,yaw}=r,p=playerRoad(s,x)
  elapsed+=dt
  if(r!==lastCar || s<lastCarS)warmSpin=0
  if(r.warming)warmSpin+=dt*(16+r.heat*17)
  else if(r.drifting)warmSpin+=dt*r.v*.18
  lastCarS=s;lastCar=r
  finishAge=r.done?Math.min(1.08,finishAge+dt):0
  const bodyHeading=yaw+r.slide
  const drama=r.reduceMotion ? .22 : 1
  hero({ ...r, yaw:bodyHeading, rearDistance:r.distance+warmSpin,routeAt:playerRoad,
    roll:r.roll-Math.sign(r.slide)*Math.min(.13,abs(r.slide)*.25),
    brake:r.brake>.15||r.impact>0 })
  stuntWorld?.(r,elapsed)
  if(ghost){
   ghostGlass.opacity=.25*(1-clamp(r.ghostWarp/.54,0,.82))
   ghost({...r.ghost,visible:!r.done&&r.ghost.s>s-16&&r.ghost.s<s+150})
  }
  bump=mix(bump,r.collisionMoment*2.3,min(1,dt*14))
  rivals.forEach((fn,i)=>{
   const car=r.traffic[i]
   const curve=at(car.s).k
   fn({s:car.s,x:car.x,wheel:clamp(curve*5,-.31,.31),roll:clamp(curve*car.v*.12,-.07,.07),brake:abs(curve)>.006,visible:car.s>s-25&&car.s<s+210})
  })
  serviceLights.forEach((surface,i)=>{surface.opacity=i<r.service?.15:.29+Math.sin(elapsed*4+i)*.08})
  clipLights.forEach((surface,i)=>{
   surface.opacity=i<r.zone?.21:.52+Math.sin(elapsed*5+i)*.10
   surface.color.setHex(r.judged[i]===2?0xb5ffad:0xffcb57)
  })
  if(wet)asphalt.roughness=mix(.69,.22,r.rain)
  effects(r,dt,puddles,puddleLevel)
  let speed=r.run?r.v:0
  let dist=[7.15,7.18,7.34,8.85,6.8][m],height=[2.52,1.9,1.98,3.88,1.47][m]
  const thrust=clamp(r.surge*.85+r.boost*.25+r.driftBoost*.45,0,1)
  let look=[10,14,12,8,3][m],side=-yaw*1.9,raise=[.43,.24,.29,.6,.38][m]
  if(r.run&&!r.done){
   dist+=thrust*1.68*drama+bump*.54*drama
   height+=thrust*.17*drama
   look+=thrust*6.1*drama
  }
  if(!r.run&&!drag){side=[-1.39,-1.15,-1.21,2.6][m];dist+=m===1?2.4:.13;look=m===1?2.4:-.25;raise=.88}
  if(drag){
   let z=clamp(s/76,0,1);side=mix(4.15,1,z);dist=mix(7.2,7.7,z);height+=z*1.02;look=mix(-.12,6,z)+thrust*4.5*drama;dist+=thrust*1.22*drama;raise=.66
  }
  if(r.done){
   const finishMove=1-Math.exp(-finishAge*3.4)
   side=mix(side,3.5,finishMove);dist=mix(dist,6.1,finishMove)
   look=mix(look,.6,finishMove);height=mix(height,1.44,finishMove);raise=mix(raise,.63,finishMove)
  }else if((r.drifting||r.driftBoost>0)&&!r.bonnet){
   const driftView=clamp(Math.max(abs(r.slide)*2.15,r.driftBoost*.92),0,1)*drama
   side-=r.driftSide*driftView*2.9
   height+=driftView*1.3
   dist+=driftView*1.1
   look=mix(look,4.1,driftView*.89)
  }
  if(!r.run&&drag)dist+=.45
  if(stunt){
   const y=r.air?r.airY:p.y
   const offset=r.air?clamp(.45+r.airTime*.99,.64,2.75):r.run?.59:1.32
   const a=at(s-(r.air?9.15:r.run?8.8:9.55),x+offset)
   const target=at(s+(r.air?19:r.run?13:13.2),x*.64)
   a.y=y+(r.air?4.0:r.run?3.35:3.68)
   target.y=r.air?mix(y+.58,target.y+.96,.34):mix(y, target.y,.65)+.43
   const reset=r!==lastStunt||Math.abs(s-lastStuntS)>35
   const t=reset||dt===0?1:1-Math.exp(-dt*(r.air?9:11.5))
   cam.position.lerp(a,t)
   stuntAim.lerp(target,t)
   cam.lookAt(stuntAim)
   cam.fov=mix(cam.fov,clamp((r.air?64:57)+r.v*.14+(0.46-cam.aspect)*41,56,76),t)
   cam.updateProjectionMatrix();renderer.render(scene,cam)
   lastStunt=r;lastStuntS=s
   return
  }
  let a=playerRoad(s-dist,clamp(x+side,-8.83,8.83),height),target=playerRoad(s+look,x*(drag?1:.95),raise)
  let hood=r.run&&!r.done&&r.bonnet
  if(hood){
   const a1=at(s+.78,x+sin(yaw)*.9,1.25),a2=at(s+17,x+sin(yaw)*7,.26)
   a=a1;target=a2
  }
  let t=!r.run||dt===0?1:1-Math.exp(-dt*12)
  // Smooth camera offset in the car's local frame so speed cannot pull it away.
  v1.set(a.x-p.x,a.y-p.y,a.z-p.z).applyAxisAngle(axis,p.t)
  v2.set(target.x-p.x,target.y-p.y,target.z-p.z).applyAxisAngle(axis,p.t)
  if(!hood&&r.run&&!r.done){
   v1.z=max(v1.z,dist-.15);v1.x=clamp(v1.x,r.drifting?-2.75:-1.55,r.drifting?2.75:1.55)
   v2.x=clamp(v2.x,-1.14,1.14)
  }
  if(hood!==prev){t=1;prev=hood}
  camOff.lerp(v1,t);aimOff.lerp(v2,t)
  cam.position.copy(camOff).applyAxisAngle(axis,-p.t).add(p);cam.position.y+=sin(elapsed*71)*r.impact*.19*drama
  cam.position.addScaledVector(v1.set(cos(p.t),0,sin(p.t)),-r.hazard*bump*.29*drama)
  cam.lookAt(v2.copy(aimOff).applyAxisAngle(axis,-p.t).add(p));cam.rotateZ((-yaw*.067-r.slide*.081+sin(elapsed*50)*r.impact*.025)*drama)
  const wantedFov=clamp([58,58,55,59,57][m]+speed*.108+thrust*8.8*drama+(0.46-cam.aspect)*56,48,81)
  fov=(!r.run||dt===0)?wantedFov:mix(fov,wantedFov,min(1,dt*9))
  cam.fov=hood?Math.min(81,67+speed*.092+thrust*5.4*drama):fov
  cam.updateProjectionMatrix();renderer.render(scene,cam)
 }
 let prev,lastStunt,lastStuntS=-999
 const axis=new T.Vector3(0,1,0),camOff=new T.Vector3(),aimOff=new T.Vector3(),stuntAim=new T.Vector3()
 return show
}
