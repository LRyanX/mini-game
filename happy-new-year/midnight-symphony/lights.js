import * as T from 'three'
export const V=T.Vector3
export const tau=2*Math.PI, rand=Math.random
export function attach(p,obj,x=0,y=0,z=0){p.add(obj);obj.position.set(x,y,z);return obj}
export const group=(p,...pos)=>attach(p,new T.Group(),...pos)
export const mesh=(p,g,m,...pos)=>attach(p,new T.Mesh(g,m),...pos)
export function canvasTex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const radial=canvasTex(128,128,g=>{
 let d=g.createRadialGradient(64,64,0,64,64,64)
 for(const [p,v] of [[0,1],[.08,.86],[.23,.42],[.56,.09],[1,0]])d.addColorStop(p,'rgba(255,255,255,'+v+')')
 g.fillStyle=d;g.fillRect(0,0,128,128)
})
export function glow(p,c,size,x,y,z,opacity=.8){
 let b=attach(p,new T.Sprite(new T.SpriteMaterial({map:radial,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity})),x,y,z)
 b.scale.setScalar(size);return b
}
export function lights(parent,ps,r=.1){
 const m=new T.InstancedMesh(new T.SphereGeometry(r,5,4),new T.MeshBasicMaterial(),ps.length)
 for(let i=0;i<ps.length;i++){
  const [x,y,z,c]=ps[i];m.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z));m.setColorAt(i,new T.Color(c))
 }
 parent.add(m)
}
export function sparks(scene){
 // Each shell is a fan of analytical 3D trajectories. Historical samples form the tails.
 const shells=[],timed=[],geos=new Map(),pixel={value:1}
 const vertex=`
 attribute float tail,seed;
 uniform float age,speed,life,fall,scale,px,mode;
 varying float a,head;
 varying vec3 rgb;
 uniform vec3 hue,alt;
 void main(){
  float u=age-seed*.052-tail*(mode==2.?1.43:mode==3.?.19:.89);
  float duration=life*(.67+.42*fract(seed*321.));
  float t=max(0.,u);
  vec3 pos=position*speed*(1.-exp(-1.85*t))*.59;
  pos.y-=fall*t*t;
  pos.x+=sin(seed*197.+t*5.)*t*.096;
  vec4 mv=modelViewMatrix*vec4(pos,1.);
  gl_Position=projectionMatrix*mv;
  head=1.-smoothstep(0.,.09,tail);
  float blink=mix(.31,1.,smoothstep(.0,.4,sin(seed*614.+t*28.)));
  a=step(0.,u)*(1.-smoothstep(duration*.41,duration,t))*pow(1.-tail,1.65);
  a*=mix(1.,blink,smoothstep(.25,.82,t/duration));
  a*=mix(.19,.83,head);
  rgb=mix(hue,alt,step(.77,fract(seed*79.)));
  rgb=mix(rgb,vec3(1.,.92,.69),head*(.055+.38*exp(-t*5.)));
  gl_PointSize=clamp(px*scale*(.034+.082*head+.06*fract(seed*76.))/max(.1,-mv.z),1.,32.);
 }`
 const fragment=`varying vec3 rgb;varying float a,head;
 void main(){
  vec2 q=gl_PointCoord-.5;float r=length(q);
  float f=exp(-24.*r*r)+.7*exp(-168.*r*r);
  gl_FragColor=vec4(rgb*(.92+.36*head),min(1.,f*a*1.45));
 }`
 function path(kind,n){
  const key=kind+n
  if(geos.has(key))return geos.get(key)
  let v=[],tails=[],seeds=[]
  for(let j=0;j<n;j++){
   let a=tau*(j/n),b=j*2.39996,y=1-2*j/n,u=Math.sqrt(1-y*y),s=.68+rand()*.35,x=u*Math.cos(b),z=u*Math.sin(b)
   if(kind==='ring'){x=Math.sin(a);y=Math.cos(a);z=rand()*.25;s=.95+rand()*.05}
   if(kind==='crown'){
    const u=j/n;x=(u*2-1)*.86;y=.75*(1.-Math.abs((u*8)%2-1))+.2;z=.18*Math.cos(a);s=1
   }
   if(kind==='heart'){x=Math.sin(a)**3;y=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16;z=rand()*.14;s=.96+rand()*.04}
   if(kind==='rain'){x=rand()*.24-.12;y=-.85+rand()*.95;z=.14*rand();s=.85+rand()*.25}
   if(kind==='fan'){let k=(j%11-5)*.196;x=Math.sin(k)+rand()*.05;y=Math.cos(k);z=rand()*.22;s=.7+rand()*.32}
   if(kind==='willow'){s=.87+rand()*.18;y=y*.75+.17}
   if(kind==='comet'){x=rand()-.5;y=rand()-.5;z=rand()-.5}
   const seed=rand(),l=kind==='comet'?4:kind==='willow'?60:40
   for(let k=0;k<l;k++){v.push(x*s,y*s,z*s);tails.push((k/l)**1.27);seeds.push(seed)}
  }
  const g=new T.BufferGeometry()
  for(let [key,data,sz] of [['position',v,3],['tail',tails,1],['seed',seeds,1]])g.setAttribute(key,new T.Float32BufferAttribute(data,sz))
  geos.set(key,g);return g
 }
 const color=c=>new T.Color(c)
 function burst(time,pos,c,size=4,kind='shell',alt=0xffc058,rich=1){
  let mode=kind==='willow'?2:kind==='comet'?3:1
  const life=mode===2?2.78:mode===3?.53:kind==='fan'?1.26:1.73
  let values={hue:color(c),alt:color(alt),speed:size*1.98,mode,life,fall:mode===2?1.48:mode===3?.57:.98,scale:mode===3?.57:.98,age:0}
  const uniforms={px:pixel};for(let k in values)uniforms[k]={value:values[k]}
  let mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  let o=new T.Points(path(kind,Math.ceil((mode===3?16:kind==='fan'?90:kind==='ring'?136:225)*rich)),mat)
  o.position.copy(pos);o.frustumCulled=false;o.renderOrder=6
  let flash=mode===3||kind==='rain'?null:glow(scene,c,size*2.5,...pos.toArray(),0)
  scene.add(o);shells.push({o,time,life,flash})
 }
 function update(t,width){
  pixel.value=width
  for(let i=shells.length-1;i>=0;i--){
   let {o,time,life,flash}=shells[i],age=t-time
   if(age<-1||age>life*1.16){
    scene.remove(o);o.material.dispose()
    if(flash){scene.remove(flash);flash.material.dispose()}
    shells.splice(i,1)
   }else{
    o.visible=age>=0;o.material.uniforms.age.value=age
    if(flash)flash.visible=age>=0; if(flash)flash.material.opacity=.93*Math.exp(-age*5.3)+.08*(1-age/life)
   }
  }
 }
 return {burst,update}
}
