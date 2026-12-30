import {fuseRadius,sectors,sideSpot} from './parade.mjs'
import * as T from 'three'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js'
import {FontLoader} from './vendor/FontLoader.js'
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js'
const tau=Math.PI*2
export const V=T.Vector3, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.08,170)
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,powerPreference:'high-performance',alpha:false})
renderer.autoClear=true
export function resize(){
 let w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(1.65,1240/h,1700/w));renderer.setSize(w,h,false)
 cam.aspect=w/h;cam.fov=2*Math.atan(Math.max(.38/cam.aspect,.67))*180/Math.PI;cam.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
export function put(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
export const group=(p,...pos)=>put(p,new T.Group(),...pos)
export const mesh=(p,g,m,...pos)=>put(p,new T.Mesh(g,m),...pos)
export const flat=color=>new T.MeshBasicMaterial({color}),metal=(color,m=.7,r=.28,e=0)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,emissive:e})
export const gold=metal(0xffb236,.68,.21,0x573008),champ=metal(0xffd279,.72,.21,0xb9580a),ink=metal(0x172449,.64,.24),lit=flat(0xfff3b8),cyan=flat(0x96faff)
export function hoop(p,r,t,m,...pos){return mesh(p,new T.TorusGeometry(r,t,7,80),m,...pos)}
export function disc(p,r,h,m,y){return mesh(p,new T.CylinderGeometry(r,r,h,80),m,0,y)}
export function tex(size,draw){
 let c=document.createElement('canvas');c.width=c.height=size;let g=c.getContext('2d');draw(g,size)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export const glowTex=tex(128,(g,n)=>{let grad=g.createRadialGradient(64,64,0,64,64,64);for(let [i,a] of [[0,1],[.1,.78],[.28,.32],[.58,.075],[1,0]])grad.addColorStop(i,'rgba(255,255,255,'+a+')');g.fillStyle=grad;g.fillRect(0,0,n,n)})
export function glow(p,c,s,x=0,y=0,z=0,opacity=.75){
 let o=put(p,new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity})),x,y,z);o.scale.setScalar(s);return o
}
export function scatter(p,arr,size,map=glowTex,opacity=1){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr.flatMap(a=>a.slice(0,3)),3));g.setAttribute('color',new T.Float32BufferAttribute(arr.flatMap(a=>new T.Color(a[3]).toArray()),3))
 let pts=new T.Points(g,new T.PointsMaterial({map,size,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true}));p.add(pts);return pts
}
export const models={}
export function model(key,parent,scale,x=0,y=0,z=0){
 let o=models[key].clone();o.scale.multiplyScalar(scale);return put(parent,o,x,y,z)
}
let font,waterPlane,floor,mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(320,640),maps=[]
export function paint(){
 if(cam.position.y>0){
 mirror.copy(cam);mirror.position.y*=-1;mirror.rotation.order="YXZ";mirror.rotation.x*=-1
 waterPlane.visible=floor.visible=false
 renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
 waterPlane.visible=floor.visible=true
 }
 renderer.render(scene,cam)
}
export const state={flash:0}
const R=Math.random
export async function load(){
 maps=await Promise.all(['Color','NormalGL','Roughness'].map(async k=>{
 let t=await new T.TextureLoader().loadAsync('assets/'+k+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2.6,3.49);t.anisotropy=4;return t}))
 maps[0].colorSpace=T.SRGBColorSpace
 const gltf=new GLTFLoader()
 await Promise.all('king disco-ball top-hat beanie snowman sled firework-rocket balloon hot-air-balloon snowy-cabin igloo-house iceberg ferris-wheel snowy-pine-tree'.split(' ').map(async key=>{
  let {scene:o}=await gltf.loadAsync('assets/'+key+'.glb'),box=new T.Box3().setFromObject(o),size=box.getSize(new V()),g=new T.Group()
  g.add(o);o.position.sub(box.getCenter(new V()));g.scale.setScalar(1/Math.max(size.x,size.y,size.z))
  o.traverse(m=>{if(!m.isMesh)return;let a=m.material;a.side=T.FrontSide
  if(/bulb|glow/.test(a.name)){a.emissive.set(0xffad42);a.emissiveIntensity=2}
  if(key==='king'){a.roughness=.68}
 if(key==='firework-rocket'){a.emissive.set(0x422003)}
 
  })
  if(key==='king'){for(let [i,m] of [...o.children].entries()){let k=new T.Group();k.add(m);k.scale.setScalar(1/1.15);models[i?'chick':'king']=k}}
  else models[key]=g
 }).concat([new HDRLoader().loadAsync('assets/winter.hdr').then(h=>{h.mapping=T.EquirectangularReflectionMapping;scene.environment=h;scene.environmentIntensity=.38;scene.background=h;scene.backgroundIntensity=.48}),new FontLoader().loadAsync('assets/bold.json').then(f=>font=f)]))
}
export function block(p,w,h,d,m,...pos){return mesh(p,new T.BoxGeometry(w,h,d),m,...pos)}
function letter(p,char,size,m,x,y,z){
 let geo=new T.ExtrudeGeometry(font.generateShapes(char,size),{depth:.17,bevelThickness:.047,bevelSize:.048,bevelSegments:4,curveSegments:10})
 geo.center();return mesh(p,geo,m,x,y,z)
}
const rose=flat(0xff4676),aqua=flat(0x70ffff)
function bulbs(parent,ps,r){
 const dots=new T.InstancedMesh(new T.SphereGeometry(r,7,6),flat(0xffffff),ps.length)
 ps.forEach(([x,y,z,c],i)=>{dots.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z));dots.setColorAt(i,new T.Color(c))})
 parent.add(dots);scatter(parent,ps,r*11,glowTex,.76)
}
const palette=[0xffe792,0xff6299,0x55ffff,0xffec83,0xffedbd]
function ice(){
 const m=new T.MeshStandardMaterial({map:maps[0],color:0x69d4fd,normalMap:maps[1],normalScale:new T.Vector2(.22,.22),metalness:.22,roughness:.52,roughnessMap:maps[2],emissive:0x041731,envMapIntensity:.65})
 m.onBeforeCompile=s=>{
 s.uniforms.reflectTex={value:target.texture}
 s.vertexShader='varying vec4 clipPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nclipPos=gl_Position;')
 s.fragmentShader='uniform sampler2D reflectTex;varying vec4 clipPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 p=clipPos.xy/clipPos.w*vec2(.5,-.5)+.5;
 vec2 jitter=(texture2D(normalMap,vNormalMapUv).xy-.5)*.02;
 vec3 mirrorColor=texture2D(reflectTex,p+jitter).rgb;
 vec2 worldXZ=(vMapUv/vec2(2.6,3.49)-.5)*vec2(32.,-43.);
 vec4 glowDist=vec4(length(worldXZ-vec2(0.,9.)),length(worldXZ-vec2(-8.,-2.)),length(worldXZ-vec2(8.,-2.)),length(worldXZ-vec2(0.,-15.)));
 vec4 halo=exp(-abs(glowDist-vec4(2.25,3.65,1.95,2.25))*1.85);
 outgoingLight+=mat4x3(vec3(1.,.39,.03),vec3(1.,.03,.32),vec3(.05,1.,.79),vec3(.43,.08,1.))*halo*.57;
 
 float fres=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 outgoingLight=mix(outgoingLight*.58,mirrorColor,.18+.48*fres);
 #include <opaque_fragment>`)
 }
 floor=mesh(scene,new T.PlaneGeometry(32,43),m);floor.rotation.x=-Math.PI/2
 const lights=[]
 for(let i of [-1,1]){
 for(let [x,z,w,d] of [[16*i,0,.48,43],[0,21.5*i,32,.48]]){
 block(scene,w,1,d,ink,x,-.22,z);block(scene,w+.06,.13,d+.06,lit,x,.28,z)
 block(scene,w+.03,.11,d+.03,rose,x,.15,z)
 }
 for(let z=-21;z<22;z++)lights.push([15.9*i,.42,z,palette[Math.abs(z)%5]])
 for(let x=-15;x<16;x++)lights.push([x,.42,21.4*i,palette[Math.abs(x)%5]])
 }
 bulbs(scene,lights,.115)
 const water=metal(0x184073,.35,.18,0x10153b);waterPlane=mesh(scene,new T.PlaneGeometry(240,240),water,0,-.63);waterPlane.rotation.x=-Math.PI/2
}
export function ramp(x,z){
 const p=group(scene,x,0,z)
 for(let d of [1,-1]){
 let r=group(p,0,.34,d*1.44);r.rotation.x=d*.315
 block(r,3.24,.26,2.52,metal(0x1b5f81,.67,.21,0x10385a),0,-.13,0)
 for(let s of [-1,1]){
 block(r,.1,.11,2.5,aqua,1.55*s,0,0)
 for(let i=0;i<3;i++)block(r,1.32,.05,.25,lit,s*.56,.03,d*(i*.72-.7)).rotation.y=-s*d*.52
 }}
 block(p,3.24,.79,.6,cyan,0,.35,0)
}
// Horizontal camera depth remains valid for a full turn and in the reflection pass.
function depthAt(x,z){
 return (cam.position.x-x)*Math.sin(cam.rotation.y)+(cam.position.z-z)*Math.cos(cam.rotation.y)
}
let mirrorBall,streamers,haloLights
const dummy=new T.Object3D()
function carnival(){
 const chain=[],flags=[],colors=[],ribbon=[0xff2563,0xffba12,0xff456d,0x18dace,0xffcb3b]
 const span=(x1,z1,x2,z2,y,drop,n)=>{
  const at=t=>[mix(x1,x2,t),y-drop*Math.sin(Math.PI*t),mix(z1,z2,t)]
  for(let i=0;i<=n;i++){
   chain.push([...at(i/n),i%3===1?0xff8855:0xffeb95])
   if(i%2===1){
    const [x,h,z]=at(i/n)
    flags.push(...at((i-.79)/n),...at((i+.79)/n),x,h-.91,z)
    const c=new T.Color(ribbon[(i>>1)%5])
    for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)
   }
  }
 }
 for(let s of [-1,1]){
  for(let j=-1;j<1;j++){
   span(16.4*s,j*21,16.4*s,(j+1)*21,10.4,3.1,30)
   span(j*16.4,s*21,(j+1)*16.4,s*21,10.4,2.75,24)
  }
  for(let z of [-21,0,21])far.push(block(scene,.12,10.5,.12,gold,16.4*s,5.17,z))
  far.push(model('snowy-cabin',scene,8.2,11*s,3.45,27))
  far.at(-1).rotation.y=Math.PI+s*.42
  far.push(model('balloon',scene,5.6,s*7,2.97,23))
  model('hot-air-balloon',scene,6,s*20,12,20)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(flags,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 mesh(scene,geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 bulbs(scene,chain,.105)
 const south=group(scene,0,0,26)
 south.rotation.y=Math.PI;far.push(south)
 const ruby=metal(0xae052c,.44,.24,0x660023)
 block(south,15,2.66,.58,ruby,0,5.6,0)
 letter(south,'HAPPY NEW YEAR',1.12,lit,0,5.6,.38)
 letter(south,'2027',2.76,champ,0,2.27,.38)
 let edge=[]
 for(let s of [-1,1]){
  block(south,.23,7,.24,champ,s*7.36,3.5,0)
  for(let j=-17;j<=17;j++)edge.push([j*.42,5.6+s*1.11,.4,0xffd569])
 }
 bulbs(south,edge,.083)
 mirrorBall=model('disco-ball',scene,3.65,0,12,-22)
 haloLights=group(scene,0,0,-22)
 const rays=[]
 for(let j=0;j<48;j++){
  let a=tau*j/48
  rays.push([Math.cos(a)*2.21,Math.sin(a)*2.21,0,palette[j%5]])
 }
 bulbs(haloLights,rays,.095)
 hoop(haloLights,2.2,.045,champ)
 streamers=new T.InstancedMesh(new T.PlaneGeometry(.091,.27),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffffff}),460)
 for(let i=0;i<460;i++)streamers.setColorAt(i,new T.Color(ribbon[i%5]))
 streamers.frustumCulled=false;scene.add(streamers)
}
function party(t,round,elapsed){
 const won=round.state==='win',lit=round.lit
 const y=won?13.3-2.93*Math.min(elapsed*.5,1):12.5+.35*Math.sin(t*1.8)
 mirrorBall.position.y=haloLights.position.y=y
 mirrorBall.rotation.y=t*1.6;haloLights.rotation.z=t*.58
 streamers.count=won?460:66+lit*48
 for(let i=0;i<streamers.count;i++){
  let a=i*2.4,x,z
  if(won){x=8*Math.sin(a);z=-16+6*Math.cos(i*3.7)}
  else{
   const area=round.stations[i%4],perimeter=!area.lit
   x=perimeter?15.75*Math.cos(a):area.x+Math.cos(a)*3
   z=perimeter?21*Math.sin(a):area.z+Math.sin(a)*3
  }
  const h=12-((i*5.374+t*(2.45+.65*Math.cos(i)))%12)
  dummy.position.set(x+.5*Math.sin(t*2+i),h,z)
  dummy.rotation.set(t*4+i,a+t*3,t+i)
  dummy.scale.setScalar(depthAt(x,z)<6.65?0:won?1.32:.84)
  dummy.updateMatrix();streamers.setMatrixAt(i,dummy.matrix)
 }
 streamers.instanceMatrix.needsUpdate=true
}

let sky,snow,wheel,show,far=[]
export function world(){
 scene.fog=new T.FogExp2(0x444e94,.012)
 scene.add(new T.HemisphereLight(0xf0f6ff,0x7499e1,1.15))
 const key=put(scene,new T.DirectionalLight(0xffdead,2.36),4,12,6)
 put(scene,new T.DirectionalLight(0x73c4ff,2.3),-6,5,-9)
 sky=mesh(scene,new T.SphereGeometry(120,60,32),new T.ShaderMaterial({depthWrite:false,transparent:true,side:T.BackSide,uniforms:{t:{value:0},f:{value:0}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;uniform float t,f;
 void main(){vec3 d=normalize(v);float a=atan(d.z,d.x);float h=d.y;
 vec3 s=mix(vec3(.97,.38,.55),vec3(.25,.17,.59),smoothstep(-.04,.13,h));s=mix(s,vec3(.025,.035,.20),smoothstep(.11,.44,h));
 float u=h-.24-.07*sin(a*5.+t*.4)-.05*cos(9.*a-t*.3);
 s+=vec3(.02,.62,.49)*exp(-abs(u)*11.)*(.8+.14*sin(a*68.+u*3.+t));
 gl_FragColor=vec4(s+f*.17,.27+.66*smoothstep(.02,.34,h));}`}))
 sky.renderOrder=-5;ice();carnival()
 const stars=[]
 for(let j=0;j<1600;j++){let a=R()*tau,h=R()*1.4;stars.push([Math.cos(a)*78*Math.cos(h),Math.sin(h)*78,Math.sin(a)*78*Math.cos(h),0xffffff])}
 const st=scatter(scene,stars,.54);st.material.fog=false
 snow=scatter(scene,Array.from({length:900},()=>[(R()-.5)*58,R()*24,(R()-.5)*65,0xc9faff]),.19)
 for(let s of [-1,1]){
 for(let i=0;i<6;i++){
 let p=group(scene,s*20,-.44,i*8-20);far.push(p)
 if(i%2===0){model('snowy-cabin',p,6.6,0,3.2).rotation.y=-s*1.15;model('snowy-pine-tree',p,4.2,-s*1.6,2,3.4)}
 else model('igloo-house',p,6.9,0,1.52).rotation.y=-s*.98
 model('iceberg',scene,12,s*29,2.4,i*11-29)
 }
 for(let i=-2;i<=2;i++){model('iceberg',scene,14,i*12,2.4,s*35)}
 for(let z of [-17,-1,16])far.push(model('balloon',scene,4.1,s*16,2.29,z))
 model('hot-air-balloon',scene,6.4,s*13,10,-27)
 }
 wheel=model('ferris-wheel',scene,17,-10,7,-30)
 far.push(model('snowy-cabin',scene,10,10,4,-28))
 for(let i=-2;i<3;i++)far.push(model('snowy-pine-tree',scene,4.2+Math.cos(i*4)*1.3,i*2.6,1.55,-25.4))
 
 show=group(scene,0,0,-22)
 for(let s of [-1,1])block(show,.33,7,.4,gold,s*5.8,3.5,0)
 block(show,12.6,4.6,.72,ink,0,5.4,0)
 for(let i=0;i<4;i++)letter(show,'2027'[i],2.78,metal(0xffdc7c,.55,.21,0xd57616),(i-1.5)*2.58,5.48,.51)
 let dots=[]
 for(let s of [1,-1])for(let i=-14;i<=14;i++)dots.push([i*.43,5.4+s*2.02,.5,palette[Math.abs(i)%5]])
 bulbs(show,dots,.115)
 for(let side of [-1,1]){
 let path=[]
 for(let j=0;j<=28;j++){
 let x=5.88+10.1*j/28,y=7.3+2.8*j/28-2.2*Math.sin(Math.PI*j/28)
 path.push([side*x,y,-21+.1*j,palette[j%5]])
 }
 bulbs(show,path.map(([x,y,z,c])=>[x,y,z+22,c]),.133)
 let posts=[]
 for(let j=0;j<38;j++){
 let z=j-19
 posts.push([side*15.9,1.2+.34*Math.cos(z*.7),z,palette[j%5]])
 }
 bulbs(scene,posts,.117)
 
 }
 
}
export function ambience(t,p,hidden,round,elapsed){
 party(t,round,elapsed)
 show.position.y=-8.2*hidden
 show.visible=hidden<.998
 sky.material.uniforms.t.value=t;sky.material.uniforms.f.value=state.flash;state.flash*=.91
 snow.position.y=-t%13;snow.position.x=Math.sin(t)*1.7
 for(let o of far)o.visible=depthAt(o.position.x,o.position.z)>4.45
}

const shade=tex(128,(g,n)=>{let a=g.createRadialGradient(64,64,0,64,64,62);a.addColorStop(0,'#000629ce');a.addColorStop(.5,'#02143370');a.addColorStop(1,'#02173500');g.fillStyle=a;g.fillRect(0,0,n,n)})
const shadowMat=new T.MeshBasicMaterial({transparent:true,map:shade,depthWrite:false})
function shadow(p,r){let o=mesh(p,new T.PlaneGeometry(r,r),shadowMat,0,.027);o.rotation.x=-Math.PI/2;return o}
function halo(p,r,w,m,y=.05){let o=mesh(p,new T.RingGeometry(r-w,r,72),m,0,y);o.rotation.x=-Math.PI/2;return o}
function animateBody(mesh){
 const uniform={value:new T.Vector3()}
 mesh.material=mesh.material.clone()
 mesh.material.onBeforeCompile=s=>{
 s.uniforms.pose=uniform
 s.vertexShader='uniform vec3 pose;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 vec3 transformed=position;
 float side=sign(position.x);
 float wing=smoothstep(.179,.232,abs(position.x))*(1.-smoothstep(.62,.79,position.y))*smoothstep(.19,.33,position.y);
 float a=pose.x*wing;
 vec2 w=vec2(abs(position.x)-.17,position.y-.705);
 transformed.xy=mix(position.xy,vec2(side*(.17+cos(a)*w.x-sin(a)*w.y),.705+sin(a)*w.x+cos(a)*w.y),wing);
 float foot=(1.-smoothstep(.055,.195,position.y))*smoothstep(-.19,-.11,position.z);
 transformed.z+=side*pose.y*foot*.09;
 transformed.y+=max(0.,side*pose.y)*foot*.04;
 transformed.z+=pose.z*position.y*position.y*.18;
 `)
 }
 // All birds share the compiled program. Each bird supplies its own pose.
 return uniform.value
}
export function bird(hero,i=0){
 const root=group(scene),base=group(root),actor=group(base)
 const body=model(hero?'king':'chick',actor,1)
 const pose=animateBody(body.children[0])
 const hat=model(hero?'top-hat':'beanie',actor,hero?.34:.259,0,hero?1.06:1.04,.036)
 const ribbon=metal(hero?0xe51734:[0x00d6d3,0xff4d8b,0xffae11,0x6694ff][i%4],.13,.48)
 if(!hero)hat.traverse(n=>{if(n.isMesh){n.material=n.material.clone();n.material.color.copy(ribbon.color).multiplyScalar(2.2)}})
 const scarf=group(actor,0,.774,.006)
 for(let j=0;j<3;j++){
 let edge=hoop(scarf,.133,.031,ribbon,0,(j-1)*.034,0)
 edge.rotation.x=Math.PI/2+j*.07;edge.rotation.y=-.11+j*.09;edge.scale.y=.94
 }
 const knot=mesh(scarf,new T.SphereGeometry(.061,14,12),ribbon,-.129,0,-.052)
 const tail=mesh(actor,new T.PlaneGeometry(.112,.51,4,14),ribbon,0,.76,-.095);ribbon.side=T.DoubleSide
 const cloth=tail.geometry.attributes.position,shadowObj=shadow(root,1.34)
 if(hero){halo(root,.58,.047,lit);halo(root,.67,.014,gold);glow(root,0xffcf53,1.7,0,.06,0,.36)}
 return (b,t,speed)=>{
 let moving=hero||b.state==='chain',run=moving?Math.min(1,speed/5):0
 const phase=t*(run>0?9:3)+i*.48,hop=b.state==='party'||b.state==='sent'
 const turn=Math.sin(b.a-actor.rotation.y)
 actor.rotation.y+=Math.atan2(turn,Math.cos(b.a-actor.rotation.y))*(hero?.55:.22)
 let lean=run*(.12*Math.sin(phase)+.38*turn)
 actor.rotation.z=lean;actor.rotation.x=-.025*run
 let lift=Math.max(0,b.y),scale=hero?1.97:1.24
 base.position.y=lift+.02+(hop?.34*Math.abs(Math.sin(phase*1.67)):.021*Math.cos(phase*2))
 base.scale.setScalar(scale);shadowObj.scale.setScalar(scale/(1+lift*.4));root.position.set(b.x,0,b.z)
 pose.set(.21+.12*Math.sin(phase)+.29*run+Math.min(1,lift)*.8+(hop?.52:0),Math.cos(phase)*run,run*.92)
 hat.position.z=.014+pose.z*.18;hat.rotation.z=-.12
 scarf.position.z=.016+pose.z*.108;tail.position.z=-.095+pose.z*.1
 for(let j=0;j<=14;j++){
 let u=j/14
 for(let k=0;k<5;k++)cloth.setXYZ(5*j+k,(k-2)*.028+u*(.07*Math.sin(t*7-u*4)+lean*.3),-.49*u*(1-run*.84)+.042*u*Math.sin(t*10-u*7),-.08-Math.sin(u*1.8)*.12-run*u*.41)
 }
 cloth.needsUpdate=true
 root.visible=hero||((b.cd<=0||Math.sin(t*30)>-.35)&&depthAt(b.x,b.z)>2.56)
 }
}
function segment(parent,inner,outer,start,arc,material,height=.062){
 const node=mesh(parent,new T.RingGeometry(inner,outer,28,1,-start-arc,arc),material,0,height)
 node.rotation.x=-Math.PI/2
 return node
}
function signalPad(root,r,m){
 disc(root,r,.11,ink,.06)
 halo(root,r,.075,m,.13)
 glow(root,m.color,2.4,0,.15,0,.45)
}
export function station(s){
 const p=group(scene,s.x,0,s.z),m=metal(s.col,.52,.28),light=flat(s.col),id=s.id
 const platform=group(p,0,.03,id===3?-3.62:id===0?-1.1:0)
 const gems=[],bands=[],pads=[]
 let gate,progress
 const columns=[]
 if(id===2){
 gate=group(p,0,3.88,0)
 hoop(gate,2.03,.15,gold);hoop(gate,1.88,.07,light);hoop(gate,2.23,.038,lit)
 const lamps=[]
 for(let i=0;i<40;i++){
 const a=i*tau/40;lamps.push([2.05*Math.cos(a),2.05*Math.sin(a),.13,i%2?0xfff7c6:s.col])
 }
 bulbs(gate,lamps,.068)
 for(let d of [-1,1]){
 const r=group(p,2.93*d,0,0); columns.push(r)
 disc(r,.47,1.05,ink,.54);disc(r,.49,.11,gold,1.07)
 model('firework-rocket',r,1.4,0,1.75).rotation.z=-d*.14
 }
 platform.scale.setScalar(.68);gate.add(platform);platform.position.y=2.18
 }else{
 shadow(platform,4.1)
 disc(platform,1.12,.24,ink,.12);disc(platform,1.15,.08,gold,.24);disc(platform,1,.12,m,.31)
 const sparks=[]
 for(let i=0;i<30;i++){let a=i*tau/30;sparks.push([Math.sin(a)*1.145,.29,Math.cos(a)*1.145,0xffd660])}
 bulbs(platform,sparks,.057)
 for(let side of [1,-1])model('firework-rocket',platform,1.1,side*.96,.78,-.1).rotation.z=-side*.19
 if(id===1){
 for(let r of [2.39,4.91])halo(p,r,.056,light)
 for(let i=0;i<sectors;i++){
 const a=i*tau/sectors,arc=tau/sectors,mat=new T.MeshBasicMaterial({color:s.col,transparent:true,opacity:.33,depthWrite:false})
 const seg=segment(p,2.42,4.86,a+.012,arc-.024,mat)
 const x=fuseRadius*Math.cos(a+arc/2),z=fuseRadius*Math.sin(a+arc/2)
 const pearl=mesh(p,new T.OctahedronGeometry(.197),lit,x,.24,z)
 const flare=glow(p,s.col,1.45,x,.26,z)
 bands.push({seg,pearl,flare})
 }
 }else{
 halo(p,2.31,.13,light);halo(p,2.09,.026,lit)
 if(id===0){
 for(let i=0;i<3;i++)gems.push(mesh(p,new T.SphereGeometry(.15,12,10),ink,Math.sin(i-1)*2.19,.16,Math.cos(i-1)*2.19))
 }else{
 for(let i=0;i<4;i++){
 const point=sideSpot(i),a=group(p,point.x,0,point.z-s.z)
 signalPad(a,.54,light);pads.push(disc(a,.39,.065,ink,.125))
 }
 for(let side of [-1,1]){
 block(p,1.3,.04,.08,light,side*.92,.07,-.76)
 let mast=group(p,side*3.32,0,-2.18)
 model('firework-rocket',mast,1.92,0,.91).rotation.z=side*-.19
 }
 progress=segment(p,1.71,2.02,0,tau,lit,.11)
 }
 }
 }
 const digit=letter(platform,'2027'[id],1.58,champ,0,1.44,0)
 const g=glow(platform,s.col,4,0,.52,0,.44)
 const wings=[]
 if(id===3){
 for(let i=0;i<4;i++){
 const pos=sideSpot(i),o=glow(p,0xffba22,2.2,pos.x,.44,pos.z-s.z)
 wings.push(o)
 }
 }
 let raised=0
 return (q,t,round)=>{
 const depth=depthAt(s.x,s.z)
 digit.rotation.y=cam.rotation.y
 raised=mix(raised,id===0&&q.lit?1:0,.19)
 digit.position.y=1.44+Math.sin(t*2.8+q.id)*.085+raised*4
 if(id===0){
 platform.position.y=.03-raised*.62
 digit.visible=raised<.96
 }
 digit.material=q.lit?lit:champ;g.material.opacity=q.lit?.75:.36+.12*Math.sin(t*5)
 light.color.set(q.lit?0xffe08a:q.col)
 gems.forEach((o,i)=>o.material=i<q.n?lit:ink)
 if(gate){
 for(const column of columns)column.visible=depthAt(s.x+column.position.x,s.z)>3.85
 gate.position.x=round.hoop-s.x;gate.position.y=q.lit?5.4:3.88
 gate.visible=depthAt(round.hoop,s.z)>3.8
 }else{
 platform.visible=depthAt(s.x,s.z+platform.position.z)>4.16
 platform.scale.setScalar(q.lit?.65:1)
 }
 if(id===1)bands.forEach(({seg,pearl,flare},i)=>{
 const on=round.fuse[i]
 seg.material.color.set(on?0xffad3c:0xf41867)
 seg.material.opacity=on?.88:.32+.12*Math.cos(t*4-i)
 pearl.visible=!on;pearl.rotation.y=t*3
 flare.material.color.set(on?0xffb12f:s.col);flare.material.opacity=on?.86:.38
 })
 if(progress){
 light.color.set(!round.ready?0x7878aa:round.sleds[2].blocked?0xff3444:q.col)
 progress.geometry.setDrawRange(0,Math.floor(Math.min(1,round.hold/1.25)*28)*6)
 pads.forEach((o,i)=>{
 const active=round.spread>.92&&!round.sleds[2].blocked
 o.material=active?lit:ink
 wings[i].material.opacity=active?.6+.38*Math.sin(9*t):0
 })
 }
 }
}
export function hazard(){
 let p=group(scene);shadow(p,3.9)
 model('sled',p,3.26,0,.35);model('snowman',p,1.96,0,1.39).rotation.y=1.18
 halo(p,1.6,.11,rose);glow(p,0xff1945,4,0,.35)
 const stripe=block(p,5,.027,.14,rose,3.5,.06,0)
 for(let i=0;i<3;i++)for(let side of [-1,1])block(p,.51,.037,.1,rose,2+i*1.2,.07,side*.16).rotation.y=side*.7
 return s=>{p.position.set(s.x,0,s.z);p.rotation.y=s.dir<0?Math.PI:0;p.visible=depthAt(s.x,s.z)>4.12}
}
export function star(s){
 let p=group(scene,s.x,0,s.z);model('balloon',p,3,0,1.59);halo(p,1.18,.105,lit);glow(p,0xffcf44,3,0,.66)
 let shape=new T.Shape()
 for(let i=0;i<10;i++){let a=i*Math.PI/5,r=i%2?.28:.53;shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}
 let gem=mesh(p,new T.ExtrudeGeometry(shape,{depth:.1,bevelThickness:.04,bevelSize:.04}),champ,0,.84,.32)
 return (b,t)=>{p.visible=!b.used&&depthAt(b.x,b.z)>4.35;gem.rotation.y=t*2}
}

const streaks=[]
export function skid(p,dt,speed,clear){
 if(!streaks.length){
 for(let i=0;i<48;i++){
 let m=flat(0xddffff);m.transparent=true;m.depthWrite=false;m.blending=T.AdditiveBlending
 let o=mesh(scene,new T.PlaneGeometry(.042,1),m);o.rotation.order='YXZ';o.rotation.x=-Math.PI/2
 streaks.push(o)
 }}
 for(let o of streaks){if(clear)o.visible=false
 o.material.opacity-=dt*1.63
 if(o.material.opacity<=0)o.visible=false}
 const last=state.last
 if(clear||p.y>.18){state.last=null;return}
 if(!last){state.last={...p};return}
 let length=Math.hypot(p.x-last.x,p.z-last.z)
 if(length<.18)return
 if(speed>1.8&&length<1.2)for(let side of [-1,1]){
 let o=streaks.shift();streaks.push(o)
 o.visible=true;o.material.opacity=.78
 o.rotation.y=Math.atan2(p.x-last.x,p.z-last.z)
 o.scale.y=length+.035
 o.position.set((p.x+last.x)/2+side*.165*Math.cos(o.rotation.y),.058,(p.z+last.z)/2-side*.165*Math.sin(o.rotation.y))
 }
 state.last={...p}
}
