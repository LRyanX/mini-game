import * as T from 'three'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js'
import {V,group,mesh,glow,lights,sparks,attach,tau} from './lights.js'
import {clamp,RAD} from './route.mjs'
export const file=n=>window.iceFiles?.[n]||'assets/'+n
export const tint=[0xffba40,0x4adfff]
const ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:true})
export const view=ren.domElement
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,150),globe=group(scene),R=5
const earth=group(globe),craft=[],trails=[],paths=new Map()
let W,H,scale,secs=0,sun,fx=sparks(scene),lastPop=0,rocket,boostTime=-10
const mat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})
const vtx='varying vec2 v; varying vec3 n,eye; void main(){v=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}'
export function position(c,r=R){return new V().setFromSphericalCoords(r,(90-c.lat)*RAD,c.lon*RAD)}
function arc(a,b,f){
 let u=position(a,1),v=position(b,1),angle=u.angleTo(v)
 return u.multiplyScalar(Math.sin((1-f)*angle)).addScaledVector(v,Math.sin(f*angle)).normalize().multiplyScalar(R+.075+Math.sin(f*Math.PI)*(.22+.64*angle))
}
function tube(ps,w,c,o){return mesh(earth,new T.TubeGeometry(new T.CatmullRomCurve3(ps),48,w,6),mat(c,o))}
function path(p){
 let k=p.to.i
 if(!paths.has(k)){
 let a=p.at,b=p.to,ps=Array.from({length:41},(_,i)=>arc(a,b,i/40))
 let tr=tube(ps,.026,tint[p.id],.9),trail=tube(ps,.071,tint[p.id],.19)
 let ghost=attach(earth,new T.Line(new T.BufferGeometry().setFromPoints(ps),new T.LineDashedMaterial({dashSize:.08,gapSize:.11,color:tint[p.id],transparent:true,opacity:.86})))
 ghost.computeLineDistances()
 paths.set(k,{tr,trail,ghost,a,b,p})
 }
 return paths.get(k)
}
function reset(){
 for(let item of paths.values())for(let m of [item.tr,item.trail,item.ghost]){
 earth.remove(m);m.geometry.dispose();m.material.dispose()
 }
 paths.clear();lastPop=0
}
export function resize(w,h,ratio){
 W=w;H=h
 ren.setPixelRatio(ratio);ren.setSize(w,h,false)
 cam.aspect=w/h;scale=Math.min(w*.49,h*.281)
 cam.fov=360/Math.PI*Math.atan(h*R/Math.sqrt(20**2-R**2)/2/scale)
 cam.position.set(0,0,20);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
export async function init(){
 let l=new GLTFLoader(),tx=new T.TextureLoader()
 const [land,cloud,env,a,b,m]=await Promise.all([tx.loadAsync(file('earth.jpg')),tx.loadAsync(file('clouds.png')),new HDRLoader().loadAsync(file('night.hdr')),l.loadAsync(file('private-jet.glb')),l.loadAsync(file('passenger-airplane.glb')),l.loadAsync(file('firework-rocket.glb'))])
 rocket=group(scene)
 attach(rocket,m.scene,0,-.31,0).scale.setScalar(2.3)
 glow(rocket,0xff9c33,1.4,0,-.28,0,.96)
 env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.48
 land.anisotropy=4
 let geo=new T.SphereGeometry(R,144,100)
 const uniforms={land:{value:land},cloud:{value:cloud},shift:{value:0},wave:{value:0},finish:{value:0}}
 sun=uniforms
 mesh(earth,geo,new T.ShaderMaterial({uniforms,vertexShader:vtx,fragmentShader:`
 varying vec2 v; varying vec3 n,eye;
 uniform sampler2D land,cloud;uniform float shift,wave,finish;
 void main(){
 vec3 a=texture2D(land,v).rgb;
 vec4 fog=texture2D(cloud,vec2(fract(v.x+shift),v.y));float c=fog.a*fog.r;
 float rim=1.-clamp(dot(normalize(eye),normalize(n)),0.,1.);
 float key=smoothstep(.05,.95,dot(normalize(n),normalize(vec3(-.78,.73,.1))));
 float behind=smoothstep(-.02,.028,v.x-wave);
 vec3 col=vec3(.012,.049,.156)+vec3(.044,.205,.32)*smoothstep(.055,.29,a.b);
 col+=a.rgb*vec3(.13,.1,.26);
 float hot=max(0.,a.r-.058);
 col+=vec3(1.,.64,.21)*hot*(1.67+1.64*behind+finish*1.26)+vec3(.19,.076,.01)*smoothstep(.22,.5,hot);
 col+=vec3(.20,.51,.83)*c*(.19+key*1.25);
 col+=vec3(.025,.16,.38)*key;
 col+=pow(rim,3.)*vec3(.08,.48,.95)+pow(rim,12.)*vec3(.53,.87,1.);
 float strip=abs(v.x-wave);
 col+=vec3(1.,.62,.23)*(exp(-strip*170.)*.33+exp(-strip*1500.)*.83)*smoothstep(.03,.18,v.y)*smoothstep(.01,.14,1.-v.y);
 gl_FragColor=vec4(col,1.0);
 }`}))
 earth.children[0].rotation.y=-Math.PI/2
 // A view-space scattering shell fades out above the horizon.
 mesh(globe,new T.SphereGeometry(5.57,100,80),new T.ShaderMaterial({vertexShader:vtx,fragmentShader:`
 varying vec3 n,eye;void main(){float f=clamp(1.-abs(dot(normalize(n),normalize(eye)))*2.32,0.,1.);
 gl_FragColor=vec4(.11,.49,1.,(1.-f)*(1.-f)*.78);}`,side:T.BackSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 attach(scene,new T.DirectionalLight(0xfff9fa,1.15),5,7,8)
 attach(scene,new T.DirectionalLight(0xc7daff,1.05),-5,0,3)
 attach(scene,new T.HemisphereLight(0xfaf7ff,0x7776af,.67))
 for(let [id,g] of [a.scene,b.scene].entries()){
 g.traverse(o=>{if(!o.isMesh)return
 if(o.name.includes('wheel'))o.visible=false
 else if(o.name.includes('window'))o.material.emissive.setHex(0x071831)
 else{o.material.color.setHex(id?0x90d9ff:0xecc486);o.material.emissive.setHex(id?0x0a2c51:0x351c0b)}
 })
 let body=group(scene),m=group(body);m.add(g)
 let box=new T.Box3().setFromObject(g),d=box.getSize(new V())
 g.position.sub(box.getCenter(new V()));m.scale.setScalar(1/d.z)
 for(let s of [-1,1]){
 glow(body,tint[id],.32,s*.394,.017,-.1,.65)
 glow(body,0xfffbeb,.128,s*.394,.017,-.1,1)
 }
 glow(body,tint[id],.64,0,0,-.38,.8)
 craft.push(body)
 }
}
const keys=[[0,152,-24],[2,151,-23],[5,145,0],[12,125,3],[18,104,3],[23,84,16],[28,56,24],[34,34,13],[40,21,14],[45,6,10],[50,-11,14],[54,-26,16],[59,-50,7],[65,-68,10],[71,-87,23],[76,-105,30],[82,-119,41],[84,-122,39],[90,-243,12]]
function orient(g){
 let i=Math.max(1,keys.findIndex(k=>k[0]>=g.t)),a=keys[i-1],b=keys[i]
 let u=clamp((g.t-a[0])/(b[0]-a[0]));u=u*u*(3-2*u)
 let lat=a[2]+(b[2]-a[2])*u,lon=a[1]+(b[1]-a[1])*u
 earth.rotation.set(lat*RAD,-lon*RAD,0,'XYZ')
 globe.position.y=(!g.run?-.57:-.11-.46*clamp(1-g.t/2))
 globe.scale.setScalar(1+.136*Math.sin(Math.PI*clamp(g.t/2))+.019*Math.sin(Math.PI*clamp((secs-boostTime)/.68))-.19*clamp((g.t-83)/4))
 globe.updateMatrixWorld(true)
}
function screen(x){let p=x.clone().project(cam);return {x:(1+p.x)*.5*W,y:(1-p.y)*.5*H}}
export function project(c,r=5.07){
 let w=earth.localToWorld(position(c,r))
 return {...screen(w),z:w.z}
}
const pos=q=>earth.localToWorld(q)
function flight(g,p){
 let ob=craft[p.id]
 if(!g.run||g.t<1.38&&p.id===0){
 if(p.id===1&&!g.run){ob.visible=false;return}
 let u=clamp(g.t/1.38),w=u*u*(3-2*u)
 ob.visible=true
 let s=g.run?g.t:secs
 ob.position.set(-.22+Math.sin(s*.83)*.16,.56+Math.sin(s*1.62)*.07,8.3)
 let at=p.to?pos(arc(p.from,p.to,p.f)):pos(position(p.at,5.26))
 ob.position.lerp(at,w)
 ob.rotation.set(-.27,.54,.25+Math.sin(s*1.5)*.077)
 ob.rotateX(.24);ob.rotateY(.89);ob.rotateZ(-.56)
 ob.scale.setScalar(4.13-3.07*w)
 if(p.to){
 let next=pos(arc(p.from,p.to,clamp(p.f+.008)))
 let dir=next.sub(at).normalize(),up=at.clone().sub(globe.position).normalize(),right=up.clone().cross(dir).normalize()
 ob.quaternion.slerp(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,dir.clone().cross(right),dir)),w)
 }
 return
 }
 ob.visible=!g.finale
 if(p.to){
 let t=p.f,a=p.from,b=p.to
 let here=pos(arc(a,b,t)),dir=pos(arc(a,b,t+.003)).sub(here).normalize(),up=here.clone().sub(globe.position).normalize(),right=up.clone().cross(dir).normalize()
 ob.position.copy(here);ob.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,dir.clone().cross(right),dir))
 ob.rotateZ(.38*Math.sin(t*tau));ob.scale.setScalar(1.06+.52*Math.sin(t*Math.PI))
 }else{
 let q=pos(position(p.at,5.18));ob.position.copy(q);ob.visible=q.z>1.02&&!g.finale
 ob.rotation.set(.97,-.36,.72);ob.scale.setScalar(.64)
 }
}
export function spectacle(type,city,at){
 if(type==='start'){reset();boostTime=-10}
 if(type==='rush')boostTime=at
 if(type==='twin')fx.burst(at+.35,new V(0,3.78,5.32),0xffcf42,2.4,'crown',0xff52ce,.97)
 if(type==='midnight'||type==='land'||type==='rush'){
 let point=pos(position(city,5.51)),color=[0xffbc43,0xf63b9c,0x65f3ff,0xd1ff7b][city.i%4]
 if(type==='midnight'){
 fx.burst(at,point,color,1.43,'ring',0xffce77,.65)
 point.y+=.81;point.z+=.86;fx.burst(at+.09,point,0xffb445,1.73,'shell',color,.68)
 }else if(type==='land')fx.burst(at,point,0x4deaff,.64,'ring',0xffee91,.28)
 }
}
export function render(g,t){
 secs=t;orient(g)
 if(!g.run&&paths.size)reset()
 let rescue=g.towns.find(c=>c.state==='express');rocket.visible=!!rescue
 if(rescue){
 let f=g.t-rescue,b=pos(position(rescue,R+.3));rocket.position.set(0,-5,7).lerp(b,f)
 rocket.position.z+=Math.sin(Math.PI*f)*2
 rocket.rotation.z=-Math.atan2(b.x,b.y+5)
 }
 sun.shift.value=t*.00052;sun.wave.value=clamp((180+15*(51-g.t)/4)/360,.005,.995)
 sun.finish.value=clamp((g.t-83)/3)
 for(let p of g.planes){if(p.to)path(p);flight(g,p)}
 for(let {p,a,b,tr,trail,ghost} of paths.values()){
 let active=p.to===b,f=active?p.f:1
 ghost.visible=active;tr.geometry.setDrawRange(0,Math.floor(48*f)*36)
 trail.geometry.setDrawRange(0,Math.floor(48*f)*36);tr.material.opacity=active?1:.42;trail.material.opacity=active&&p.speed>1?.52:active?.22:.06
 }
 if((!g.run||g.finale)&&t>=lastPop){
 lastPop=t+(g.finale?.29:1.05)
 let x=g.finale?(Math.random()-.5)*7.75:(Math.round(t/1.05)%2?1:-1)*(1.5+Math.random()*1.26),y=g.finale?Math.random()*7-1.9:3.5+Math.random()*1.42
 fx.burst(t,new V(x,y,5.7),[0xffab35,0x69cfff,0xff58b5][Math.floor(Math.random()*3)],g.finale?2.93:1.71,Math.random()<.35?'willow':'shell',0xffdc73,.78)
 }
 if(g.finale&&g.won){
 craft.forEach((o,i)=>{
 let phase=clamp((g.t-83.48-i*.57)/3.35)
 o.visible=phase>0&&phase<1
 o.position.set(-7+14*phase,-3.1+3.6*phase-i*.72,6.4+Math.sin(phase*Math.PI)*2.82)
 o.rotation.set(-.43,1.28,.24);o.rotateZ(-1.17)
 o.scale.setScalar(1+Math.sin(Math.PI*phase)*1.46)
 })
 }
 fx.update(t,Math.min(1900,view.height)*.77);ren.render(scene,cam)
}

export function hangar(){return {ren,env:scene.environment,jet:craft[0].children[0],shell:rocket.children[0]}}

// Synchronized salvos along the illuminated limb on a three-city win.
export function salute(t){
 for(let d of [-1,1])for(let j=0;j<12;j++){
  let a=j*.305+.08
  fx.burst(t+j*.20,new V(d*3.35*Math.sin(a),.4+3.46*Math.cos(a),5.14),
    [0xffbd3b,0x58efff,0xff478c][j%3],1.35+j*.062,j%3?'shell':'fan',0xffdd66,.56)
 }
 fx.burst(t+.64,new V(0,4.18,4.35),0xffb755,2.4,'crown',0xff679e,.98)
}
