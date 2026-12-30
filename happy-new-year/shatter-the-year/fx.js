import * as T from 'three'
import {V,scene,cam,glowTex,mesh,hoop,flat,group,state as S,renderer,clamp} from './view.js'
import {play} from './sound.js'
const tau=Math.PI*2,R=Math.random
let pool=[],ripples=[],rockets=[],uniforms={glow:{value:glowTex},age:{value:0},scale:{value:1},gravity:{value:5}}
const base=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms,
 vertexShader:`uniform float age,scale,gravity;attribute vec3 velocity;attribute vec3 hue;attribute vec4 params;
 varying vec4 rgba;
 void main(){
 float t=age-params.y;float f=t/params.x;
 vec3 p=position+velocity*((1.-exp(-1.48*max(t,0.)))/1.48);p.y-=gravity*t*t*.5;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float blink=.8+.2*cos(26.*t+params.w);
 float strength=step(0.,t)*max(0.,1.-f*f)*exp(-params.y*8.)*blink;
 rgba=vec4(mix(hue,vec3(1.,.95,.83),.55*exp(-t*5.)),strength);
 gl_PointSize=max(1.,scale*params.z*(.54+.46*strength)/-mv.z);
 gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform sampler2D glow; varying vec4 rgba;void main(){float r=length(gl_PointCoord-.5);float a=texture2D(glow,gl_PointCoord).a;gl_FragColor=vec4(rgba.rgb,(a+(.5-smoothstep(.01,.16,r)*.5))*rgba.a);}`
})
export function burst(origin,color=0xffb73b,count=55,speed=9,life=1.2,kind='ice',second=0xfff5c4){
 let pos=[],vel=[],rgb=[],pr=[],trail=kind==='ice'?3:kind==='dust'?0:13,grav=kind==='ice'?12:kind==='dust'?0:3.4
 for(let j=0;j<count;j++){
 let a=j*tau/count,z=R()*2-1,r=Math.sqrt(1-z*z),u=Math.cos(a)*r,v=Math.sin(a)*r,k=(.75+.3*R())*speed
 if(kind==='ring'){u=Math.cos(a);v=Math.sin(a)*.4;z=Math.sin(a)*.9;k=speed}
 if(kind==='heart'){u=Math.sin(a)**3;v=(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(a*4))/16;z=R()*.07;k=speed}
 if(kind==='willow'){k=speed*(.63+R()*.47);v+=.46;grav=4.1}
 if(kind==='fan'){u=(R()-.5)*.42;v=1;z=(R()-.5)*.38;k=speed*(.42+R()*.62);grav=9}
 if(kind==='ice'){v+=.44;k*=.3+R()}
 if(kind==='heart'||kind==='ring'){
  let yaw=Math.atan2(cam.position.x,cam.position.z),co=Math.cos(yaw),si=Math.sin(yaw)
  let tmp=u*co+z*si;z=z*co-u*si;u=tmp
 }
 let c=new T.Color(R()<.27?second:color),lifeJ=life*(.74+.45*R()),size=(.12+.19*R())*(trail===13?1.5:1.2)
 for(let h=0;h<=trail;h++){
 pos.push(0,0,0);vel.push(u*k,v*k,z*k);rgb.push(c.r,c.g,c.b);pr.push(lifeJ,h*.015,h?size*.67:size*1.55,a*383)
 }}
 let g=new T.BufferGeometry()
 for(let [key,data,num] of [['position',pos,3],['velocity',vel,3],['hue',rgb,3],['params',pr,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,num))
 let m=base.clone();m.uniforms.glow.value=glowTex;m.uniforms.gravity.value=grav
 let o=new T.Points(g,m);o.frustumCulled=false;o.position.copy(origin);scene.add(o);pool.push({o,m,age:0,life:life*1.21+.26})
}
export function pulse(point,size,color=0x98faff,water=false){
 let m=flat(color);m.transparent=true;m.depthWrite=false;m.blending=T.AdditiveBlending
 let o=hoop(scene,1,.018,m);o.position.copy(point);if(water)o.rotation.x=Math.PI/2;else o.quaternion.copy(cam.quaternion)
 ripples.push({o,age:0,size,life:water?1.7:.54})
}
export function launch(x,y,z,c,c2,kind,speed){
 let end=new V(x,y,z),start=new V(x*1.29,0,z),elapsed=0
 rockets.push({start,end,elapsed,c,c2,kind,speed,delay:0})
}
export function update(dt){
 const scale=innerHeight*renderer.getPixelRatio()*.5/Math.tan(cam.fov*Math.PI/360)
 pool=pool.filter(e=>{e.age+=dt;e.m.uniforms.age.value=e.age;e.m.uniforms.scale.value=scale
 if(e.age>e.life){dispose(e.o);return false}return true})
 ripples=ripples.filter(e=>{e.age+=dt;let u=e.age/e.life;e.o.material.opacity=Math.max(0,1-u);e.o.scale.setScalar(e.size*(1-(1-u)**3))
 if(u>1){dispose(e.o);return false}return true})
 rockets=rockets.filter(e=>{
 let p=e.elapsed/.67;e.elapsed+=dt;let t=Math.min(1,e.elapsed/.67)
 for(let i=p;i<t;i+=.025)burst(e.start.clone().lerp(e.end,i),0xffbd46,3,.64,.48,'dust')
 if(t===1){burst(e.end,e.c,e.kind==='willow'?195:128,e.speed,e.kind==='willow'?3.6:2.24,e.kind,e.c2)
 burst(e.end,0xfff5ae,42,e.speed*.4,1,'sphere',e.c)
 pulse(e.end,e.speed*.45,e.c);play('bang',.35,e.end.x*.062,.75+R()*.5);S.sky.material.uniforms.light.value=.59;return false}
 return true})
}
function dispose(o){o.removeFromParent();o.geometry.dispose();o.material.dispose()}
export function reset(){debris(3);for(let e of [...pool,...ripples])dispose(e.o);pool=[];ripples=[];rockets=[]}

// A second, wider layer of ballistic ice lenses and powder beyond the rigid chunks.
const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({color:0xa6faff,emissive:0x175b91,metalness:.42,roughness:.13,flatShading:true}),620)
shards.frustumCulled=false;shards.count=0;scene.add(shards)
const temp=new T.Object3D()
let hail=[],mist=[]
const puffTexture=(()=>{
 let canvas=document.createElement('canvas');canvas.width=canvas.height=192
 let ctx=canvas.getContext('2d')
 for(let i=0;i<125;i++){
  let a=Math.random()*tau,r=Math.random()*68,x=96+r*Math.cos(a),y=96+r*Math.sin(a),s=10+Math.random()*24
  let grad=ctx.createRadialGradient(x,y,1,x,y,s);grad.addColorStop(0,'rgba(209,247,255,.28)');grad.addColorStop(1,'rgba(81,163,243,0)')
  ctx.fillStyle=grad;ctx.fillRect(x-s,y-s,s*2,s*2)
 }
 return new T.CanvasTexture(canvas)
})()
export function avalanche(p,big){
 const count=big?103:40
 for(let i=0;i<count;i++){
  const v=R()*tau,r=1+R()*(big?13:8)
  hail.push({p:new V().copy(p),v:new V(Math.sin(v)*r,R()*10-2,Math.cos(v)*r+1.7),t:0,size:(.05+R()*.145)*(big?1.34:1),a:v})
 }
 if(hail.length>620)hail.splice(0,hail.length-620)
 for(let j=0;j<(big?12:5);j++){
  const o=new T.Sprite(new T.SpriteMaterial({map:puffTexture,opacity:0,transparent:true,depthWrite:false,rotation:R()*tau}))
  scene.add(o);mist.push({o,p:new V().copy(p),v:new V((R()-.5)*11,R()*4-1,R()*7-2),t:0,s:big?7:4})
 }
}
export function debris(dt){
 let n=0
 hail=hail.filter(k=>{
  k.t+=dt;let t=k.t
  temp.position.copy(k.p).addScaledVector(k.v,t);temp.position.y-=9*t*t
  if(t>1.92||temp.position.y<-.8)return false
  temp.rotation.set(k.a+t*6,2*k.a-t*5,k.a+t*9)
  let size=k.size*Math.min(1,(1.92-t)*2)
  temp.scale.set(size*.42,size*1.76,size*.66);temp.updateMatrix();shards.setMatrixAt(n++,temp.matrix)
  return true
 })
 shards.count=n;shards.instanceMatrix.needsUpdate=true
 mist=mist.filter(k=>{
  let t=k.t+=dt
  if(t>1.58){k.o.removeFromParent();k.o.material.dispose();return false}
  k.o.position.copy(k.p).addScaledVector(k.v,1-Math.exp(-2*t))
  k.o.material.opacity=.44*Math.min(1,t*9)*(1-t/1.58)**2
  k.o.scale.setScalar(.88+k.s*Math.sqrt(t));return true
 })
}

