import {drones} from './drones.js'
import * as T from 'three'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js'
import {V,tau,rand,attach,group,mesh,canvasTex,glow,lights,sparks} from './lights.js'
import {clamp,tones} from './show.mjs'
export const file=k=>window.iceFiles?.[k]||'assets/'+k
export const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.12,480)
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#scene'),antialias:true,powerPreference:'high-performance'})
const reflect=new T.WebGLRenderTarget(320,570),mirror=camera.clone()
const {burst,update}=sparks(scene)
const gold=new T.MeshStandardMaterial({color:0xe6a450,metalness:.78,roughness:.23,emissive:0x582208})
const basic=c=>new T.MeshBasicMaterial({color:c})
const trim=basic(0xffdc88),night=new T.MeshStandardMaterial({color:0x161833,metalness:.54,roughness:.21})
const models={},boats=[],piers=[],arches=[],buildings=group(scene),beacons=[],flights=[],landmarks=[]
let swarm,water,sky,sign,stage,base,starField,flash=0,nightfall=0,zoom
export function resize(){
 const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(2,1400/h,1500/w));renderer.setSize(w,h,false)
 camera.aspect=w/h;zoom=Math.min(1.06,.73/camera.aspect)
 camera.fov=2*Math.atan(.5/(zoom*camera.aspect))*180/Math.PI;camera.updateProjectionMatrix()
 reflect.setSize(288,Math.round(288/camera.aspect))
}
resize();window.addEventListener('resize',resize)
export async function load(){
 const gltf=new GLTFLoader()
 await Promise.all(['ice-sculpture-star','bridge','eiffel-tower','concert-stage','spotlight','yacht'].map(async key=>{
  let o=(await gltf.loadAsync(file(key+'.glb'))).scene,b=new T.Box3().setFromObject(o),size=b.getSize(new V())
  const root=new T.Group();root.add(o);o.position.sub(b.getCenter(new V()));root.scale.setScalar(1/Math.max(...size.toArray()))
  o.traverse(m=>{
   if(!m.isMesh)return
   let mat=m.material
   if(/lens|glow/.test(mat.name)){mat.emissive.copy(mat.color);mat.emissiveIntensity=2}
   if(/window/.test(mat.name))mat.emissive.set(0xda6618)
   if(key==='yacht'||key==='concert-stage'){mat.color.multiplyScalar(.38);mat.metalness=.47;mat.roughness=.32}
   if(key==='eiffel-tower'){mat.color.set(0xf8a74f);mat.emissive.set(0xdd6810);mat.metalness=.5}
   if(key==='bridge'){mat.emissive.set(0x160c19);mat.color.set(0x685376)}
  })
  models[key]=root
 }).concat(new HDRLoader().loadAsync(file('night.hdr')).then(t=>{t.mapping=T.EquirectangularReflectionMapping;scene.environment=t;scene.environmentIntensity=.23})))
 build();buildSkyGame()
}
function model(key,p,size,...pos){const o=models[key].clone();o.scale.multiplyScalar(size);return attach(p,o,...pos)}
function box(p,m,w,h,d,...q){return mesh(p,new T.BoxGeometry(w,h,d),m,...q)}
const noise=`
float hash(vec2 p){return fract(sin(dot(p,vec2(59.1,271.3)))*41531.);}
float fog(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
`
function skybox(){
 sky=mesh(scene,new T.SphereGeometry(390,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{clock:{value:0},lit:{value:0},dark:{value:0}},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:noise+`varying vec3 v;uniform float clock,lit,dark;
 void main(){
 vec3 d=normalize(v);float y=max(0.,d.y);
 vec2 p=vec2(d.x,y*1.7);p.x+=clock*.005;
 float a=fog(p*5.)+.5*fog(p*12.)+.2*fog(p*23.)+.1*fog(p*70.);
 vec3 c=mix(vec3(.95,.29,.27),vec3(.21,.09,.41),smoothstep(-.08,.22,y+.057*a));
 c=mix(c,vec3(.028,.072,.23),smoothstep(.08,.49,y));
 c=mix(c,vec3(.012,.023,.092),smoothstep(.43,.94,y));
 c+=vec3(.054,.026,.11)*pow(a,2.)*(.23+.6*exp(-abs(y-.28)*8.));
 c+=vec3(.02,.13,.2)*exp(-abs(y-.38-.15*sin(p.x*4.))*8.)*a*.57;
 gl_FragColor=vec4(c*(1.-dark*.73)+vec3(.14,.064,.15)*lit*a,1.);}`}))
 sky.renderOrder=-3
 const vert=[]
 for(let i=0;i<2450;i++){let a=rand()*tau,r=rand()*1.4;vert.push(240*Math.sin(a)*Math.cos(r),240*Math.sin(r),240*Math.cos(a)*Math.cos(r))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vert,3))
 starField=new T.Points(g,new T.PointsMaterial({color:0xfff6df,size:.46,fog:false,opacity:.74,transparent:true}));scene.add(starField)
}
function river(){
 water=mesh(scene,new T.PlaneGeometry(320,600),new T.ShaderMaterial({
 uniforms:{image:{value:reflect.texture},time:{value:0},dark:{value:0}},
 vertexShader:`varying vec4 clip;varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=clip;}`,
 fragmentShader:noise+`varying vec4 clip;varying vec3 world;uniform float time,dark;uniform sampler2D image;
 void main(){
 vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
 vec2 p=world.xz*vec2(2.,16.);
 float a=fog(p+vec2(time,time*3.))+.52*fog(p*2.2-time*3.)+.3*fog(p*4.+time);
 float b=fog(p*.27-vec2(0.,time));
 vec2 o=vec2((b-.5)*.035,(a-.9)*.115+(b-.5)*.053);
 vec3 r=texture2D(image,clamp(uv+o,.002,.998)).rgb;
 r+=texture2D(image,clamp(uv+o*.39,.002,.998)).rgb*.38;
 vec3 c=vec3(.004,.014,.054)*(1.-dark*.78)+r*vec3(.52,.56,.68);
 c+=vec3(.016,.063,.12)*smoothstep(1.14,1.6,a)*(1.-dark);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 }),0,0,-90);water.rotation.x=-Math.PI/2
}
function skyline(){
 let windows=canvasTex(512,1024,(g,w,h)=>{
  g.fillStyle='#090f2a';g.fillRect(0,0,w,h)
  for(let j=0;j<64;j++)for(let i=0;i<22;i++){
   const x=i*23+4,y=16*j
   g.fillStyle=rand()<.56?'#192444':['#f3a554','#ffda91','#f2bb77','#8ebbff','#5578b5'][Math.floor(rand()*5)]
   g.globalAlpha=.39+rand()*.61;g.fillRect(x,y,17,9);g.fillRect(x,y,17,2)
  }
 })
 const glass=new T.MeshBasicMaterial({map:windows})
 const instances=new T.InstancedMesh(new T.BoxGeometry(),glass,134)
 const temp=new T.Object3D()
 for(let i=0;i<134;i++){
  let far=i>=100,x=far?(i-117)*6:(i%2?1:-1)*(23+rand()*18),y=far?7+rand()*21:4+rand()*14,z=far?-215-rand()*18:14-5.2*Math.floor(i/2)
  temp.position.set(x,y/2-.1,z);temp.scale.set(4+rand()*5,y,5+rand()*5);temp.updateMatrix()
  instances.setMatrixAt(i,temp.matrix);instances.setColorAt(i,new T.Color().setScalar(.62+rand()*.54))
 }
 buildings.add(instances);buildings.userData.glass=glass
 for(let side of [-1,1]){
  box(scene,night,5,2,245,side*19,.06,-99)
  let dots=[]
  for(let j=0;j<330;j++)dots.push([side*16.43,1.22,10-j*.69,j%8?0xffbd5a:0xfff1b2])
  lights(buildings,dots,.093)
 }
 for(const [x,z,h] of [[-21,-73,34],[20,-206,44]]){
  let o=group(scene,x,0,z);model('eiffel-tower',o,h,0,h/2,0)
  let dots=[]
  for(let i=0;i<60;i++)for(let side of [-1,1])dots.push([h*side*(.013+.195*(1-i/60)**3),i/60*h,h*(.015+.16*(1-i/60)**3),0xffdc66])
  lights(o,dots,.123);glow(o,0xff8b1e,h*.77,0,h*.64,0,.34);landmarks.push(o)
 }
 for(let z of [-47,-92,-140]){
  let o=group(scene,0,0,z);arches.push(o)
  model('bridge',o,39,0,3.4,0)
  let dots=[]
  for(let i=-47;i<=47;i++){
   let x=i*.39;dots.push([x,4.95,5.91,i%4?0xffda80:0xff834a])
   dots.push([x,4.42-.22*Math.cos(x*.52),5.95,0xffb541])
  }
  lights(o,dots,.12)
  for(let side of [-1,1])for(let j=0;j<4;j++)glow(o,0xff9449,3.5,side*(4+j*3.7),4.98,6,.6)
 }
}
export function salute(t){
 for(let i=-2;i<=2;i++){
  let p=new V(i*7,21+5*(2-Math.abs(i)),-192)
  burst(t+.12*Math.abs(i),p,[0xff463c,0x1ce7ff,0xffbb24,0xc791ff,0xff234a][i+2],10,'willow',0xfff986)
  burst(t+.12*Math.abs(i),p,0xffaf33,5,'shell',0xffef67,.58)
 }
}
function board(){
 let p=group(scene,0,0,-179)
 model('concert-stage',p,27,0,5,0)
 const tex=canvasTex(1024,256,()=>{})
 const plane=mesh(p,new T.PlaneGeometry(17,4.25),new T.MeshBasicMaterial({map:tex}),0,6,8)
 sign={tex,last:'',plane}
 const dots=[]
 for(let side of [-1,1]){
 for(let j=0;j<41;j++)dots.push([(j-20)*.42,6+side*2.2,8,0xffcc65])
 for(let j=0;j<4;j++)spot(p,side*(8.5+j*1.28),1.7,8.76,side*2+j)
 }
 lights(p,dots,.11)
 return p
}
function writeSign(str){
 if(sign.last===str)return
 sign.last=str
 const g=sign.tex.image.getContext('2d')
 g.fillStyle='#180e2c';g.fillRect(0,0,1024,256)
 g.fillStyle='#ffe7ac';g.textAlign='center';g.shadowColor='#f69835';g.shadowBlur=25
 g.font='900 '+(str.length>5?97:243)+'px Time, sans-serif';g.fillText(str,512,str.length>5?162:202,984)
 sign.tex.needsUpdate=true
}
function spot(p,x,y,z,i){
 const s=group(p,x,y,z)
 model('spotlight',s,1.38,0,.68,0)
 const cone=mesh(s,new T.ConeGeometry(2,25,16,1,true),new T.ShaderMaterial({
 uniforms:{tint:{value:new T.Color(i%2?0xffb667:0x77aaff)}},
 vertexShader:'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying float v;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,.066*v*v);}',
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),0,12.8,0)
 cone.geometry.rotateZ(Math.PI);let beam=group(s,0,1,0);beam.add(cone)
 glow(s,0xffeab5,2,0,1,.35)
 beacons.push({beam,i})
}
const clouds=[]
function glowSky(t,v,c,size){
 const o=glow(scene,c,size*2.85,...v.toArray(),.36)
 clouds.push({o,t})
}
function boat(i){
 const p=group(scene),m=basic(0xffaf47)
 const disk=(r,h,y,mat)=>mesh(p,new T.CylinderGeometry(r,r*.92,h,48),mat,0,y,0)
 disk(1.32,.36,.12,night);disk(1.34,.053,.25,gold);disk(1.28,.12,.34,m);disk(1.24,.1,.44,night)
 const ring=mesh(p,new T.TorusGeometry(1.08,.035,8,60),m,0,.51,0);ring.rotation.x=Math.PI/2
 let spots=[]
 for(let j=0;j<22;j++)spots.push([1.17*Math.cos(j*tau/22),.528,1.17*Math.sin(j*tau/22),0xffedbe])
 lights(p,spots,.034)
 for(let j=-2;j<=2;j++){
 let stand=group(p,j*.29,.56,0);stand.rotation.z=-j*.22
 mesh(stand,new T.CylinderGeometry(.13,.13,.45,14),gold,0,.12,0)
 mesh(stand,new T.CylinderGeometry(.14,.14,.088,14),m,0,.36,0)
 }
 const light=glow(p,0xffca35,2.1,0,.97,.12)
 const bulb=glow(p,0xffffff,.9,0,1.02,.15)
 const echo=mesh(p,new T.TorusGeometry(.94,.05,7,50),trim,0,.73,0);echo.rotation.x=Math.PI/2
 const mist=glow(p,0x9983c8,4,0,1,0,0)
 mist.material.blending=T.NormalBlending
 boats.push({p,m,ring,light,echo,bulb,mist,smog:-50})
}
// One reusable buffer for all rising comet trails, including the mirror pass.
const size=1450,pos=new Float32Array(size*3),tint=new Float32Array(size*3)
const trails=new T.BufferGeometry()
trails.setAttribute('position',new T.BufferAttribute(pos,3))
trails.setAttribute('color',new T.BufferAttribute(tint,3))
const dot=canvasTex(32,32,g=>{let gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');g.fillStyle=gr;g.fillRect(0,0,32,32)})
const stream=new T.Points(trails,new T.PointsMaterial({map:dot,size:.101,transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending}))
stream.frustumCulled=false;stream.renderOrder=5
function build(){
 scene.add(stream)
 scene.fog=new T.FogExp2(0x292053,.0074)
 scene.add(new T.HemisphereLight(0xffecdc,0x688aff,.67))
 attach(scene,new T.DirectionalLight(0xffd2aa,1.34),8,13,4)
 attach(scene,new T.DirectionalLight(0x4f7dff,1.08),-6,4,-5)
 skybox();river();skyline();swarm=drones(scene)
 stage=board()
 for(let i=0;i<3;i++)boat(i)
 base=group(scene)
 for(let s of [-1,1]){
  let yacht=model('yacht',base,5.3,s*5.89,.87,-13.9);yacht.rotation.y=Math.PI+s*.24
  piers.push(yacht)
  const rail=group(base,s*1.69,0,-2.4)
  spot(rail,0,.38,0,s)

 }
}
export const xy=v=>{let p=v.clone().project(camera);return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]}
export const site=i=>boats[i].p.position.clone().add(new V(0,1,0))
export function positions(){return boats.map(b=>xy(b.p.position))}
export function animate(t,part,focus,target,smoke,idle){
 const f=idle?0:t
 const z=-Math.min(f,74)*2.09
 const settle=1-clamp((f-52)/14),x=2.5*Math.sin(f*.23)*settle,yaw=(-.11*Math.cos(f*.23)+.035*Math.sin(f*.64))*settle
 const end=clamp((f-73)/8)**1.1,pitch=.052/Math.max(.41,camera.aspect)
 camera.position.set(x,3.62+Math.cos(t*1.6)*.05+end*13,z+end*25)
 camera.rotation.set(pitch-.173*end,yaw*(1-end),0,'YXZ');camera.updateMatrixWorld()
 base.position.set(x,0,z);base.rotation.y=yaw; base.visible=f<77; base.position.z+=Math.max(0,f-74)**2*3
 swarm(f<72?0:72+(f-72),camera,zoom,renderer.domElement.width)
 const dark=clamp((f-62)/8)*(1-clamp((f-73.9)*8))
 nightfall=dark;flash*=.8
 sky.position.copy(camera.position);starField.position.copy(camera.position)
 sky.material.uniforms.lit.value=flash;sky.material.uniforms.dark.value=dark;sky.material.uniforms.clock.value=t
 water.material.uniforms.dark.value=dark;water.material.uniforms.time.value=t
 buildings.userData.glass.color.setScalar(1-dark*.96+flash*.7)
 for(let b of arches){
  const d=z-b.position.z
  b.visible=d>13&&d<76
  b.position.y=-.57-7*clamp((25-d)/12)**2-7*clamp((d-64)/12)**2
 }
 for(let b of landmarks)b.visible=z-b.position.z>0&&z-b.position.z<109
 stage.visible=f>=46;stage.scale.setScalar(.001+.999*clamp((f-46)/4))
 stage.position.z=-186
 writeSign(f<64?'2026':f<74?String(Math.ceil(74-f)):f<78?'2027':'HAPPY NEW YEAR')
 for(let {i,beam} of beacons){
  beam.rotation.z=.68*Math.sin(t*.83+i*.72)
  beam.rotation.x=-.37+.2*Math.cos(t+i)
  beam.visible=dark<.94
 }
 piers.forEach((o,j)=>{o.position.y=.84+.08*Math.cos(t*1.7+j);o.position.z=-14-2*Math.sin(t*.33+j);o.rotation.z=.021*Math.sin(t*2)})
 for(let [i,b] of boats.entries()){
  const d=(i===1?9.2:11.6)+.76*Math.cos(t*.49+i)
  const width=d/zoom
  let xx=(i-1)*width*.302+.29*Math.sin(i+t*.61)
  const a=new V(xx,.035*Math.sin(t*2+i),-d).applyAxisAngle(new V(0,1,0),yaw)
  b.p.position.copy(a).add(base.position);b.p.rotation.y=yaw
  b.p.scale.setScalar(width*.087);b.p.visible=f<76
  const active=focus.includes(i),old=target===i
  b.m.color.set(active?0xfffada:smoke===i?0xb55d62:tones[part])
  b.light.material.color.set(tones[part]);b.light.material.opacity=active?1:old?.82:.46
  b.bulb.material.opacity=.65+.28*Math.cos(t*4*Math.PI)
  let age=t-b.smog
  b.mist.position.y=.5+age*.86
  b.mist.material.opacity=age>0?.88*clamp(1-age/2.4):0
  b.echo.visible=old||idle
  b.echo.position.y=.59+((t%1)+1)%1*.88
  b.echo.scale.setScalar(1+((t%1)+1)%1*.38)
 }
}
export function air(i,level){
 const depth=16+level*2.9
 const h=[.14,.205,.275,.245][level]/Math.min(.71,camera.aspect)
 let target=new V((i-1)*depth*.249/zoom,depth*(h/zoom+.026),-depth)
 target.applyAxisAngle(new V(0,1,0),camera.rotation.y)
 return target.add(camera.position)
}
export function launch(t,end,from,to,part,echo=false,id=-1){
 let c=tones[part],head=glow(scene,c,1.12,0,0,0)
 flights.push({t,end,origin:site(from),from,to,part,head,echo,id,last:-1})
}
export function bloom(t,j,k,mega=0,center=null){
 const v=center||air(j,k),c=tones[k],alt=[0xffed80,0xddfcff,0xff9e39,0xff437c][k]
 const size=(center?3.2:k===0?5.35:k===1?6.4:k===2?7:8)*(1+mega*.22)
 burst(t,v,c,size,['willow','ring','heart','shell'][k],alt)
 if(mega===2)burst(t,v,0xffda35,size*1.15,'crown',0xffffdc)
 glowSky(t,v,c,size)
 burst(t,v,alt,size*.54,'shell',c,.32)
 if(mega){
  burst(t,v,0xffbd54,size*1.2,'willow',c)
  for(let s of [-1,1])burst(t,site(s+1),0xffcc52,4.1,'fan',c)
 }
 flash=.69
}
export function fountain(t,j,k){burst(t,site(j),tones[k],2.03,'fan',0xffed88,.54)}
export function render(t){
 let index=0
 for(let j=flights.length-1;j>=0;j--){
  const f=flights[j],u=clamp((t-f.t)/(f.end-f.t))
  if(t<f.t||u>=1){
   scene.remove(f.head);f.head.material.dispose();flights.splice(j,1);continue
  }
  let a=f.destination?skyPoint(f.destination):air(f.to,f.part),p=f.head.position
  p.lerpVectors(f.origin,a,u);p.y+=Math.sin(u*Math.PI)*(f.echo?1.32:2.47)
  p.x+=(f.echo?-1.34:1.34)*Math.sin(Math.PI*u)
  f.head.scale.setScalar((f.echo?2.08:1.63)+.27*Math.cos(t*13))
  const col=new T.Color(tones[f.part])
  for(let i=0;i<157&&index<size;i++){
   const h=i/156,v=u-h*Math.min(1,.57/(f.end-f.t))
   if(v<0)break
   let q=f.origin.clone().lerp(a,v);q.y+=Math.sin(v*Math.PI)*(f.echo?1.32:2.47)
   q.x+=(f.echo?-1.34:1.34)*Math.sin(Math.PI*v)
   q.x+=h*h*.33*Math.sin(i*284+t*3);q.y+=h*.086*Math.cos(i*43+t*2)
   q.toArray(pos,index*3)
   const power=(1-h)**1.8
   tint[3*index]=col.r*power;tint[3*index+1]=col.g*power;tint[3*index+2]=col.b*power
   index++
  }
 }
 trails.setDrawRange(0,index)
 trails.attributes.position.needsUpdate=trails.attributes.color.needsUpdate=true
 for(let i=clouds.length-1;i>=0;i--){
  let {o,t:start}=clouds[i],age=t-start
  o.material.opacity=.2*Math.exp(-age*2.23)
  o.visible=age>=0;if(age>1.82||age< -1){scene.remove(o);o.material.dispose();clouds.splice(i,1)}
 }
 update(t,renderer.domElement.width*zoom)
 mirror.copy(camera);mirror.position.y*=-1;mirror.rotation.x*=-1
 water.visible=false;renderer.setRenderTarget(reflect);renderer.render(scene,mirror)
 water.visible=true;renderer.setRenderTarget(null);renderer.render(scene,camera)
}
export function cancel(id){
 for(let f of flights)if(!f.echo&&id===f.id)f.end=-1
}
export function resetFX(){
 update(-999,1);for(let b of boats)b.smog=-50
 for(let f of flights){scene.remove(f.head);f.head.material.dispose()}
 flights.length=0
}
export function waterfall(t){
 for(let i=0;i<17;i++)burst(t+.02*i,new V((i-8)*1.54,6.3,-174),0xffac23,5.6,'rain',0xffeb89,.14)
}
export function haze(i,t){boats[i].smog=t}


// All live and replay shots share the same moving launch frame.
const gameSky=group(scene),pieces=[],threads=[],rings=[]
const white=basic(0xfff5ac),blue=basic(0x64ebff),red=basic(0xff385b)
function hoop(o,r,w,m){
 return mesh(o,new T.TorusGeometry(r,w,7,56),m)
}
function buildSkyGame(){
 // Keep the sculpted star, without its exhibition stand.
 const geo=models['ice-sculpture-star'].getObjectByName('ice-sculpture-star_body').geometry.clone()
 const idx=geo.index.array,verts=geo.attributes.position,faces=[]
 for(let j=0;j<idx.length;j+=3){
  const tri=[idx[j],idx[j+1],idx[j+2]]
  if(tri.some(i=>verts.getY(i)>.83)&&tri.every(i=>verts.getY(i)>.35))faces.push(...tri)
 }
 geo.setIndex(faces);geo.translate(0,-1.08,0);geo.scale(.84,.84,.84)
 const honey=new T.MeshStandardMaterial({color:0xffcf45,metalness:.62,roughness:.16,emissive:0xe78100})
 const shell=new T.IcosahedronGeometry(.62,0)
 const smoke=new T.MeshStandardMaterial({color:0x351328,metalness:.6,roughness:.24,emissive:0x67041f})
 for(let j=0;j<11;j++){
  const root=group(gameSky),star=group(root),rock=mesh(star,geo,honey)
  const ice=group(star)
  mesh(ice,shell,new T.MeshBasicMaterial({color:0x0acaff,transparent:true,opacity:.38,depthWrite:false}))
  attach(ice,new T.LineSegments(new T.EdgesGeometry(shell),new T.LineBasicMaterial({color:0xb3faff})))
  glow(star,0xffac00,2,0,0,-.34,.72)
  const mine=group(root)
  mesh(mine,new T.SphereGeometry(.4,20,14),smoke)
  for(let k=0;k<10;k++){
   let a=k*tau/10
   mesh(mine,new T.ConeGeometry(.093,.26,6),red,Math.sin(a)*.431,Math.cos(a)*.431,0).rotation.z=-a
  }
  for(let k of [-1,1])box(mine,red,.085,.48,.08,0,0,.39).rotation.z=k*.79
  glow(mine,0xff0022,2.2,0,0,-.16)
  const clock=group(root)
  mesh(clock,new T.CircleGeometry(.66,44),night)
  hoop(clock,.64,.047,gold)
  const rim=hoop(clock,.56,.019,trim)
  for(let k=0;k<12;k++)box(clock,white,.022,.073,.014,.48*Math.sin(k*tau/12),.48*Math.cos(k*tau/12),.04).rotation.z=-k*tau/12
  let hand=group(clock);box(hand,white,.048,.46,.055,0,.2,.07)
  box(clock,white,.048,.34,.055,-.091,.116,.07).rotation.z=.65
  const comet=group(root)
  mesh(comet,new T.OctahedronGeometry(.56),new T.MeshStandardMaterial({color:0xffaae6,emissive:0xd824bc,metalness:.7,roughness:.21}))
  hoop(comet,.6,.05,white).scale.y=.58
  glow(comet,0xff32c0,3,0,0,-.15)
  for(let n=1;n<6;n++)glow(comet,0xff80ca,1,-n*.33,.05*n,0,1-n*.16)
  pieces.push({root,star,rock,ice,mine,clock,hand,rim,comet})
  const wire=new T.BufferGeometry().setFromPoints([new V(),new V()])
  const thread=new T.Line(wire,new T.LineBasicMaterial({color:0xffde85}))
  thread.frustumCulled=false;threads.push(thread);gameSky.add(thread)
  const marker=group(gameSky)
  const ring=hoop(marker,1,.015,j===0?white:blue)
  const core=hoop(marker,.18,.024,ring.material)
  const halo=hoop(marker,1,.025,ring.material)
  rings.push({marker,halo,core,ring})
 }
}
function field(){
 const w=Math.min(innerWidth,innerHeight*.68),h=Math.min(w*.66,innerHeight*.35)
 return {w,h,l:(innerWidth-w)/2,y:innerHeight*.38-h/2}
}
export function inputPoint(x,y){
 const a=field()
 return {x:clamp(100*(x-a.l)/a.w,3,97),y:clamp(66*(y-a.y)/a.h,2,64)}
}
export function screen(q){
 const a=field();return [a.l+q.x*a.w/100,a.y+q.y*a.h/66]
}
function skyPoint(q){
 const [x,y]=screen(q),d=16+(q.z||0)
 return new V((x-innerWidth*.5)*d/(zoom*innerWidth),(innerHeight*.5-y)*d/(zoom*innerWidth),-d).applyQuaternion(camera.quaternion).add(camera.position)
}
export function aim(t,round,preview,echoes){
 const unit=field().w/(zoom*innerWidth)*.16
 const unlocked=!round.targets.some(b=>b.hp&&b.kind==='star')
 for(let [i,o] of pieces.entries()){
  const b=round.targets[i];o.root.visible=!!b?.hp;threads[i].visible=false
  if(!o.root.visible)continue
  o.root.position.copy(skyPoint(b));o.root.quaternion.copy(camera.quaternion)
  o.root.scale.setScalar((!round.wave?1:.25+.75*clamp((t-round.wave*6)*4.5))*unit*(b.kind==='clock'?13:10)*(1+.055*Math.cos(4*Math.PI*t)))
  o.comet.visible=b.kind==='comet';o.comet.rotation.z=.28*Math.sin(3*t);o.star.visible=b.kind==='star';o.mine.visible=b.kind==='mine';o.clock.visible=b.kind==='clock'
  o.hand.rotation.z=-t*Math.PI/3;o.rim.material=unlocked?white:red
  o.rock.rotation.y=.54*Math.sin(i+t*2.83);o.rock.rotation.z=.16*Math.sin(i+t*2.3)
  o.ice.visible=b.hp>1;o.ice.rotation.y=t*1.61
  o.mine.rotation.z=.12*Math.cos(t*4)
  if(b.kind!=='star')continue
  const a=round.targets.find(c=>c.id<i&&c.g===b.g&&c.hp>0)
  if(a){
   const wire=threads[i],attr=wire.geometry.attributes.position
   wire.visible=true
   for(const [k,v] of [a,b].entries()){
    const pt=skyPoint(v);attr.setXYZ(k,pt.x,pt.y,pt.z)
   }
   attr.needsUpdate=true
  }
 }
 for(let [j,{marker,halo,ring,core}] of rings.entries()){
  const q=j===0?preview:echoes[j-1]
  marker.visible=!!q
  if(!q)continue
  marker.position.copy(skyPoint(q));marker.quaternion.copy(camera.quaternion)
  marker.scale.setScalar(unit*(q.big?17:8.6))
  core.visible=!j;ring.visible=!j
  halo.scale.setScalar(j?.24+.48*clamp((q.at-t)/1.25):q.big?1.08:.3+.68*q.hold)
 }
}
export function shot(t,q){
 const j=clamp(Math.floor(q.x*.03),0,2)
 launch(t,q.at,j,1,q.part,!!q.echo)
 flights.at(-1).destination=q
 if(!q.echo)fountain(t,j,q.part)
}
export function explode(t,e){
 let q=e.q,p=skyPoint(q)
 if(e.mine){burst(t,p,0xff1734,3,'ring',0xf11e3f);haze(Math.floor(q.x*.03),t);return}
 if(e.count>0){
  bloom(t,1,q.part,e.clock?2:e.count>3?1:0,p)
  for(let [i,b] of e.broken.entries())burst(t+.063*i,skyPoint(b),0xffb535,2.34,'ring',0xfff0a3,.6)
  if(e.clock)waterfall(t);if(e.comet)burst(t,p,0xff42a1,5,'heart',0xffee72)
 }else burst(t,p,e.cracks.length?0x63eeff:tones[q.part],2,'shell',0xffeec1,.45)
}

export function chime(t,bright){
 const p=air(1,2)
 for(let j=0;j<3;j++)burst(t+.125*j,p,bright?[0x55fff0,0xe468ff,0xffc84a][j]:0xffc650,4+j*2,'ring',0xffeca7)
}
export function curtain(t){
 for(let i=0;i<7;i++)burst(t+i*.061,new V((i-3)*4.5,12,-188),i%2?0x51ffae:0x9251ff,8,'fan',0x72efff,.76)
}
