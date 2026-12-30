import * as T from 'three'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {V,tau,rand,attach,group,mesh,canvasTex,glow,lights,sparks} from './lights.js'
import {file,hangar} from './world.js'
import {river as rx,fade,mix,arch,fuses,step,gate,stops,zero,speed,landing} from './flight.mjs'
import {clamp} from './route.mjs'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.25,700)
const reflect=new T.WebGLRenderTarget(225,440),mirror=camera.clone()
const fx=sparks(scene),models={},towns=[],wires=[],stars=[],gates=[],lamps=[]
let plane,sky,starField,water,ren,rotor,clouds,last=-1,flash=0,field,wing=[],streak=[],lamp
const basic=color=>new T.MeshBasicMaterial({color})
const gold=basic(0xffce68),cool=basic(0x66eaff),red=basic(0xff2548),iron=new T.MeshStandardMaterial({color:0x224670,roughness:.32,metalness:.57}),off=basic(0x12172b)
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
 c+=vec3(.03,.62,.52)*dark*pow(max(0.,1.-abs(y-.32-.13*sin(7.*p.x+clock*.32))*4.),2.)*a*(.44+.56*abs(sin(71.*p.x))); gl_FragColor=vec4(c*(1.-dark*.20)+vec3(.14,.064,.15)*lit*a,1.);}`}))
 sky.renderOrder=-3
 const vert=[]
 for(let i=0;i<2450;i++){let a=rand()*tau,r=rand()*1.4;vert.push(240*Math.sin(a)*Math.cos(r),240*Math.sin(r),240*Math.cos(a)*Math.cos(r))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vert,3))
 starField=new T.Points(g,new T.PointsMaterial({color:0xfff6df,size:.46,fog:false,opacity:.74,transparent:true}));scene.add(starField)
}
function river(){
 water=mesh(scene,new T.PlaneGeometry(560,1700),new T.ShaderMaterial({
 uniforms:{image:{value:reflect.texture},time:{value:0},dark:{value:0}},
 vertexShader:`varying vec4 clip;varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=clip;}`,
 fragmentShader:noise+`varying vec4 clip;varying vec3 world;uniform float time,dark;uniform sampler2D image;
 void main(){
 vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
 vec2 p=world.xz*vec2(.46,3.);
 float a=fog(p+vec2(time,time*3.))+.52*fog(p*2.2-time*3.)+.3*fog(p*4.+time);
 float b=fog(p*.27-vec2(0.,time));
 vec2 o=vec2((b-.5)*.035,(a-.9)*.044+(b-.5)*.053);
 vec3 r=texture2D(image,clamp(uv+o,.002,.998)).rgb;
 r+=texture2D(image,clamp(uv+o*.39,.002,.998)).rgb*.38;
 vec3 c=vec3(.004,.014,.054)*(1.-dark*.78)+r*r*vec3(.44,.48,.57);
 c+=vec3(.008,.036,.08)*smoothstep(1.14,1.6,a)*(1.-dark);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 }),0,0,-490);water.rotation.x=-Math.PI/2
}
function place(p,k,h,x,z,y=0,yaw=0){
 let m=models[k].clone(),b=new T.Box3().setFromObject(m),s=h/(b.max.y-b.min.y)
 let pivot=group(p,x,y,-z);pivot.rotation.y=yaw
 m.scale.setScalar(s);m.position.copy(b.getCenter(new V())).multiplyScalar(-s);m.position.y=-b.min.y*s;pivot.add(m)
 return pivot
}
const cube=new T.BoxGeometry()
function batch(p,list,mat){
 const b=new T.InstancedMesh(cube,mat,list.length)
 list.forEach(([x,y,z,w,h,d,a=0],i)=>{
 let m=new T.Matrix4().makeRotationZ(a);m.scale(new V(w,h,d));m.setPosition(x,y,z);b.setMatrixAt(i,m)
 })
 p.add(b);return b
}
const glass=new T.ShaderMaterial({
 uniforms:{theme:{value:0}},vertexShader:`
 varying vec3 coord,norm;varying float id;
 void main(){
 vec4 wp=instanceMatrix*vec4(position,1.);coord=wp.xyz;
 id=instanceMatrix[3].x;norm=normal;
 gl_Position=projectionMatrix*modelViewMatrix*wp;}`,
 fragmentShader:`varying vec3 coord,norm;varying float id;uniform float theme;
 float rnd(vec2 v){return fract(sin(dot(v,vec2(14.1,79.72)))*1535.25);}
 void main(){
 float side=abs(norm.x);vec2 uv=vec2(coord.z*side+coord.x*(1.-side),coord.y)*vec2(.78,.52);
 float k=rnd(floor(uv)+id),t=fract(id*12.);
 vec3 body=mix(vec3(.034,.045,.13),vec3(.105,.22,.36),side*.62+t*.4);
 vec3 lamp=mix(vec3(1.,.53,.16),vec3(.23,.7,1.),step(.5,t));
 vec2 uv1=abs(fract(uv)-.5);
 float pane=(1.-smoothstep(.30,.39,uv1.x))*(1.-smoothstep(.23,.38,uv1.y));
 vec3 col=body+pane*mix(lamp,vec3(1.,.92,.68),k*k)*step(.48,k)*(.66+.28*sin(id+floor(uv.y)));
 col+=vec3(.05,.1,.24)*step(.455,uv1.x);
 col+=mix(vec3(.026,.083,.18),vec3(.75,.19,.56),theme*.5)*step(.96,fract(coord.y*.11))*step(.57,t);
 if(abs(norm.y)>.5)col=vec3(.14,.18,.29);
 float d=length(cameraPosition-coord);
 gl_FragColor=vec4(mix(col,vec3(.39,.25,.53),smoothstep(73.,410.,d)*.88),1.);}`})
function skyline(p,i){
 let walls=[],trim=[],bulbs=[],base=[],seed=1937
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let dir of [-1,1]){
  for(let z=-65;z<1160;z+=19){
   let quay=rx(i,z)+dir*[33,28,22][i]
   base.push([quay+dir*47,.1,-z,94,3,20])
   for(let a=-9;a<10;a+=2)bulbs.push([quay,1.8,-z+a,a%3?0xffcf75:0xfff8db])
   for(let row=0;row<4;row++){
    let x=quay+dir*(11+row*21+r()*4),h=5+(r()**1.4+.1)*[29,18,76][i]*(1+row*.45)
    if(i===1&&z>230&&z<395&&row<2)continue
    if(i===0&&z<150&&row===0)continue
    if(i<2&&row===0&&z>210&&z<850)continue
    let w=12+r()*6
    walls.push([x,h/2,-z,w,h,16])
    if(r()<.55)walls.push([x,h+1.2,-z,w*.77,2.4,12])
    if(r()<.5)trim.push([x,h-.1,-z,w+.16,.32,16.2])
   }
  }
 }
 batch(p,walls,glass);batch(p,trim,i===1?gold:cool);batch(p,base,iron);lights(p,bulbs,.26)
}
function opera(p,x,z){
 const podium=group(p,x,0,-z);podium.rotation.y=-.61
 box(podium,iron,48,4,35,0,1,0);box(podium,gold,48,.33,35,0,3.1,0)
 for(let i=0;i<3;i++)for(let d of [-1,1]){
  let k=1-i*.16,roof=group(podium,(i-1)*14,3,d*7)
  const geo=new T.SphereGeometry(1,32,30,0,Math.PI,0,1.47)
  const m=mesh(roof,geo,new T.MeshStandardMaterial({color:0xffedcc,roughness:.27,emissive:0x2d2434,side:T.DoubleSide}))
  m.scale.set(9*k,24*k,14*k);m.rotation.set(d<0?0:0,d>0?0:Math.PI,d*.39)
 }
}
function landmarks(p,i){
 let x=z=>rx(i,z)
 if(i===0){
  field=place(p,'runway',1,0,27)
  let d=new T.Box3().setFromObject(field).getSize(new V())
  field.scale.set(42/d.x,.55,119/d.z)
  place(p,'airport-terminal',26,-37,42,0,Math.PI/2)
  place(p,'airport-terminal',19,37,20,0,-Math.PI/2)
  let dots=[],lines=[]
  for(let z=-26;z<82;z+=2){for(let dir of [-1,1])dots.push([dir*10,.82,-z,z%6?0x66ffff:0xffecac])
  if(!(z%6))lines.push([0,.78,-z,.54,.02,3.7])}
  lights(p,dots,.21);batch(p,lines,basic(0xfeffff))
  harbour(p);opera(p,38,260);opera(p,-39,673)
  for(let z of [155,240,391,578,695,800])place(p,'yacht',13,x(z)+(z%2?1:-1)*23,z,0,z)
 }else if(i===1){
  place(p,'clock-tower',87,-47,359,1,.4)
  place(p,'yacht',9,16,247)
  place(p,'yacht',10,-13,232)
  london(p)
 }else{
  square(p)
  for(let z of [114,380,596,829])place(p,'art-deco-skyscraper',112,x(z)+(z===380||z===829?1:-1)*27,z,.6,.3)
 }
}
function broadway(p){
 const pavement=new T.ShaderMaterial({
 uniforms:{now:{value:0}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
 fragmentShader:noise+`varying vec3 v;uniform float now;
 void main(){
 float x=v.x;
 float lane=abs(x)/4.6;
 vec3 col=vec3(.055,.06,.12)+vec3(.038,.05,.1)*fog(v.xz*5.);
 float stripe=step(.97,fract(lane))*step(.36,fract(v.z/6.));
 col+=vec3(.48,.45,.39)*(stripe+step(abs(x),.21)+step(20.,abs(x)));
 col+=smoothstep(12.,24.,abs(x))*vec3(.2,.02,.24)*fog(v.xz*.09);
 float t=v.z+sign(x)*now*13.+floor(lane)*7.;
 float car=1.-smoothstep(.19,.22,abs(fract(lane)-.5));
 float d=abs(fract(t/25.)-.5);
 col+=car*step(d,.095)*vec3(.17,.17,.24);
 vec3 light=x>0.?vec3(1.,.1,.01):vec3(.52,.71,1.);
 col+=light*step(.08,d)*step(d,.1)*car;
 col+=light*exp(-d*10.)*exp(-abs(fract(lane)-.5)*6.);
 col+=step(1.-step(.0,mod(v.z,66.))*.12,fract(v.x*.42))*step(mod(v.z,66.),3.)*.65;
 gl_FragColor=vec4(col,1.);}`
 })
 const street=mesh(p,new T.PlaneGeometry(180,1480).rotateX(-Math.PI/2).translate(0,.33,-520),pavement)
 p.userData.road=pavement
 const ads=[]
 for(let j=0;j<4;j++){
  let bg=['#dc1648','#5120bd','#006fb3','#ed4d15'][j]
  let map=canvasTex(256,512,c=>{
   let fill=c.createLinearGradient(0,0,240,490)
   fill.addColorStop(0,bg);fill.addColorStop(1,'#110621')
   c.fillStyle=fill;c.fillRect(0,0,256,512);c.fillStyle='#ffedac'
   c.fillRect(10,11,236,4);c.fillRect(10,497,236,4)
   c.textAlign='center';c.font='bold 28px sans-serif';c.fillText('N E W  Y O R K',128,61)
   c.fillStyle='#fffbe6';c.font='164px Ticket';c.fillText('20',128,229);c.fillText('27',128,370)
   c.font='bold 32px sans-serif';c.fillText('✦  NYE  ✦',128,464)
   for(let y=0;y<512;y+=6){c.fillStyle='#07052b44';c.fillRect(0,y,256,1)}
  })
  ads.push(new T.MeshBasicMaterial({map}))
 }
 for(let j=0;j<24;j++){
  let z=j*39+50,d=j%2?1:-1,x=rx(2,z)+d*20.6
  let ad=mesh(p,new T.PlaneGeometry(9.5,19),ads[j%4],x,15+11*Math.sin(j*1.26)**2,-z)
  ad.rotation.y=-d*.99
  glow(p,j%2?0xff19ce:0x12aaff,23,x-d*2,ad.position.y,-z,.29)
 }
}

function district(i){
 let p=group(scene);towns.push(p);if(i===2)broadway(p);skyline(p,i);landmarks(p,i)
}
function cloudBank(){
 let map=canvasTex(256,192,c=>{
  for(let j=0;j<135;j++){
   let x=124+(rand()-.5)*162,y=108+(rand()-.5)*63,r=rand()*36+13
   let grad=c.createRadialGradient(x,y-r*.4,0,x,y,r)
   grad.addColorStop(0,'#fffefa77');grad.addColorStop(.51,'#b2cfff44');grad.addColorStop(1,'#849cf100')
   c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
  }
 })
 clouds=group(scene)
 for(let i=0;i<54;i++){
  let m=attach(clouds,new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,opacity:.17})),(rand()-.5)*300,48+rand()*47,-rand()*1090)
  m.scale.set(119,49,1)
 }
}
export async function build(){
 let h=hangar();ren=h.ren;scene.environment=h.env;scene.environmentIntensity=.092
 let l=new GLTFLoader()
 await Promise.all(['clock-tower','art-deco-skyscraper','ferris-wheel','yacht','runway','airport-terminal','disco-ball'].map(async k=>models[k]=(await l.loadAsync(file(k+'.glb'))).scene))
 models.rocket=h.shell.clone()
 for(let ob of Object.values(models))ob.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.emissiveIntensity=.5}})
 models.rocket.traverse(o=>{if(o.isMesh){o.material.emissive.setHex(0xff6117);o.material.emissiveIntensity=.29}})
 models.runway.traverse(o=>{if(o.isMesh&&!o.name.includes('glow'))o.material.color.multiplyScalar(.36)})
 plane=group(scene)
 let jet=h.jet.clone();jet.scale.multiplyScalar(10.8);jet.rotation.y=Math.PI;plane.add(jet)
 jet.traverse(o=>{if(o.name.includes('wheel')){o.visible=true;wing.push(o)}if(o.isMesh&&!o.name.includes('window')){o.material=o.material.clone();o.material.emissive.setHex(0x1f0801);o.material.metalness=.42;o.material.roughness=.245;o.material.color.setHex(0xffba4a)}})
 let shade=canvasTex(128,128,c=>{
 const a=c.createRadialGradient(64,64,10,64,64,62);a.addColorStop(0,'#01051be0');a.addColorStop(1,'#02032100');c.fillStyle=a;c.fillRect(0,0,128,128)
 })
 const shadow=mesh(scene,new T.PlaneGeometry(15,16),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.85,0)
 shadow.rotation.x=-Math.PI/2;plane.userData.shadow=shadow
 for(let s of [-1,1]){
  glow(plane,s<0?0xff2848:0x3cff9a,1.5,s*4.56,.09,1.24)
  glow(plane,0x83e8ff,1.1,s*1.08,.07,2.72)
  let b=mesh(scene,new T.BufferGeometry(),new T.MeshBasicMaterial({color:s<0?0xffac40:0x83faff,side:T.DoubleSide,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false}))
  let idx=[]
  for(let i=0;i<30;i+=2)idx.push(i,i+1,i+2,i+2,i+1,i+3)
  b.geometry.setIndex(idx);b.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(96),3));b.frustumCulled=false
  streak.push({b,s,ps:[]})
 }
 scene.fog=new T.FogExp2(0x674880,.004)
 skybox();river();cloudBank()
 attach(scene,new T.HemisphereLight(0xc4edff,0x855af7,.58))
 attach(scene,new T.DirectionalLight(0xffddae,1.11),-10,16,8)
 attach(scene,new T.DirectionalLight(0x6faaff,1.4),15,6,-6)
 lamp=attach(scene,new T.PointLight(0xff6720,0,39))
 for(let i=0;i<3;i++)district(i)
 grandFinale()
}
const amber=0xffb332,ice=0x61eaff,green=0x52ffc0,rose=0xff3575
let ball,wheel,receiver,spire,dock,beam
function tube(p,points,r,mat){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(points.length*2,12),r,6,false),mat)
}
function harbour(p){
 const beams=[],bulbs=[]
 box(p,iron,25,2,545,0,6,-370)
 for(let s of [-1,1]){
  for(let z of [99,640]){
   box(p,iron,6,26,8,15*s,13,-z);box(p,gold,6.3,.63,8.5,15*s,25,-z)
   glow(p,amber,7,15*s,26,-z+4,.72)
  }
  for(let dy of [0,-2.5]){
   let pts=Array.from({length:91},(_,j)=>new V(11*s,arch(100+6*j)+dy,-100-j*6))
   tube(p,pts,.55,iron);tube(p,pts.map(q=>q.clone().add(new V(0,.55,0))),.102,cool)
  }
  for(let z=102;z<640;z+=8){
   beams.push([s*6,7.01,-z,.21,.02,4])
   bulbs.push([s*5.8,7.13,-z,0xffc346])
  }
  for(let z=106;z<640;z+=6){
   let h=arch(z)-7
   beams.push([11*s,h/2+7,-z,.28,h,.28])
   bulbs.push([11*s,7.4,-z,0xffc760],[11*s,h+7.5,-z,0x70d5ff])
  }
 }
 batch(p,beams,iron);lights(p,bulbs,.27)
 for(let [n,side] of fuses.entries()){
  let z=(3.55+n*2.14)*speed
  let q=group(p),mat=basic(amber)
  let pts=Array.from({length:14},(_,k)=>new V(10*side,arch(z+k*3.75)+1.2,-z-k*3.75))
  tube(q,pts,.6,mat)
  let bulbs=[]
  for(let k=0;k<14;k+=2){
   let v=pts[k]
   let b=mesh(q,new T.OctahedronGeometry(.94),mat,v.x,v.y+.8,v.z)
   bulbs.push(glow(q,amber,7,b.position.x,b.position.y,b.position.z,.86))
  }
  wires.push({q,mat,bulbs,pts})
 }
}
function london(p){
 wheel=place(p,'ferris-wheel',66,0,300,0,0)
 rotor=wheel.getObjectByName('ferris-wheel_rotor')
 const center=rotor.getWorldPosition(new V())
 const pivot=group(p,0,center.y,center.z+5)
 p.userData.axis=pivot
 for(let i=0;i<6;i++){
  let x=Math.sin(i*step)*25,y=Math.cos(i*step)*25
  let m=basic(amber),h=group(pivot,x,y,0)
  const shape=new T.Shape()
  for(let k=0;k<10;k++){
   let r=k%2?1.91:4.45,a=k*Math.PI/5
   shape[k?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
  }
  shape.closePath()
  const obj=mesh(h,new T.ExtrudeGeometry(shape,{depth:.8,bevelThickness:.24,bevelSize:.18,bevelSegments:2}),m)
  let ray=tube(pivot,[new V(0,0,0),new V(.48*x,.48*y,0),new V(x,y,0)],.39,basic(0x6a579a))
  let halo=glow(h,amber,18,0,0,1,.84)
  stars.push({m,obj,halo,h,ray})
 }
 const hub=group(p,0,center.y,center.z+6)
 mesh(hub,new T.CylinderGeometry(5.8,5.8,1,40),off).rotation.x=Math.PI/2
 mesh(hub,new T.TorusGeometry(5.8,.25,6,50),gold)
 for(let j=0;j<12;j++){
  const angle=j*Math.PI/6
  box(hub,gold,.36,1,.25,4.87*Math.sin(angle),4.87*Math.cos(angle),.52).rotation.z=-angle
 }
 box(hub,gold,.51,4,.35,0,2,.67)
 box(hub,gold,.43,3.6,.38,-.9,1.32,.77).rotation.z=.62
 receiver=group(p,0,center.y+25,center.z+7)
 for(let d of [-1,1]){
  box(receiver,cool,1.21,11,1,d*6.45,0,0)
  for(let a of [-1,1])box(receiver,cool,3.8,1.24,1,d*5.15,a*5.25,0)
 }
 beam=glow(receiver,ice,21,0,1,.9,.6)
}
function square(p){
 const tower=group(p,0,0,-295)
 spire=tower
 ball=group(tower,0,157,0)
 const disco=models['disco-ball'].getObjectByName('disco-ball_globe').clone()
 disco.position.set(0,0,0);disco.scale.setScalar(31);ball.add(disco)
 disco.material.metalness=.68;disco.material.roughness=.18;disco.material.emissive.setHex(0x174674);disco.material.emissiveIntensity=1
 const bulbs=[]
 for(let j=-5;j<=5;j++){
  let a=j*.25,r=3.23*Math.cos(a)
  for(let k=0;k<26;k++){
   let b=k*tau/26+j*.11
   bulbs.push([r*Math.cos(b),3.23*Math.sin(a),r*Math.sin(b),[amber,0xfff8da,ice,0xff98a8][(j+k+12)%4]])
  }
 }
 lights(ball,bulbs,.164);glow(ball,ice,16,0,0,1,.6)
 box(tower,iron,.82,163,.82,0,82,-.1)
 for(let side of [-1,1]){
  box(tower,iron,1.12,154,1.9,side*13,82,0)
  box(tower,gold,.24,154,.3,side*13,82,1)
  for(let j=0;j<5;j++){
   let v=group(tower,side*17,30+j*29,-4)
   let map=canvasTex(256,512,c=>{
    let gr=c.createLinearGradient(0,0,0,512);gr.addColorStop(0,j%2?'#132d9c':'#bb1847');gr.addColorStop(1,'#150729')
    c.fillStyle=gr;c.fillRect(0,0,256,512);c.fillStyle='#ffeac7';c.textAlign='center';c.font='bold 27px sans-serif';c.fillText('★   N Y C   ★',128,67)
    c.font='182px Ticket';c.fillText('20',128,219);c.fillText('27',128,362);c.font='bold 32px sans-serif';c.fillText('MIDNIGHT',128,452)
   })
   mesh(v,new T.PlaneGeometry(8,22),new T.MeshBasicMaterial({map}))
   glow(v,rose,15,0,0,1,.32)
  }
 }
 for(let d of stops){
  let y=157-d*10,g=group(tower,0,y,0),m=basic(rose),leaves=[]
  for(let s of [-1,1]){
   let l=group(g)
   box(l,iron,13,1.45,6,0,0,0);box(l,m,13.1,.61,6.15,0,.2,0)
   for(let j=-5;j<=5;j+=2)box(l,m,.52,.18,5.7,j,.83,0).rotation.y=.18
   glow(l,rose,8,-s*5,.22,3,.58)
   leaves.push(l)
  }
  gates.push({g,m,leaves})
 }
 dock=group(tower,0,21,0)
 box(dock,iron,24,6,11,0,-2,0);box(dock,gold,25,.67,12,0,1,0)
 glow(dock,amber,20,0,0,1,.82)
}
const shots=[]
const shellGeo=new T.SphereGeometry(.4,7,6)
function launch(start,from,to,size,kind,hue,delay,rich=.76){
 const s=group(scene)
 const h=mesh(s,shellGeo,basic(hue))
 glow(s,hue,6,0,0,0,.91)
 const line=mesh(s,new T.CylinderGeometry(.25,.035,1,6),basic(hue))
 shots.push({s,h,line,from,to,start,size,kind,hue,delay,rich})
}
function shells(now,amp){
 for(let j=shots.length-1;j>=0;j--){
  const {s,h,line,from,to,start,size,kind,hue,delay,rich}=shots[j]
  const k=(now-start)/delay
  s.visible=k>=0
  if(k>=1){
   fx.burst(now,to,hue,size,kind,0xffce54,rich)
   flash=Math.max(flash,amp)
   scene.remove(s);s.traverse(o=>{if(o.material)o.material.dispose()});line.geometry.dispose()
   shots.splice(j,1);continue
  }
  if(k<0)continue
  let v=to.clone().sub(from)
  s.position.copy(from).addScaledVector(v,k*(1.48-.48*k))
  line.quaternion.setFromUnitVectors(new V(0,1,0),v.clone().normalize())
  line.scale.y=Math.min(v.length()*k,16);line.position.copy(v.normalize().multiplyScalar(-line.scale.y/2))
 }
}
export function pulse(g,now,kind,n){
 if(kind==='fuse'){
  let w=wires[n],v=w.pts[1]
  for(let k=0;k<5;k++)fx.burst(now+k*.12,w.pts[k*3],amber,4,'fan',0xff9554,.46)
  flash=.4
 }else if(kind==='star'){
  const p=receiver.position
  launch(now,p,p.clone().add(new V(n%2?12:-12,15,-9)),12,'shell',n%2?rose:ice,.46)
 }else if(kind==='pass'||kind==='bump'){
  fx.burst(now,ball.getWorldPosition(new V()),kind==='pass'?green:rose,7,'fan',amber,.63)
 }
}
export function shoot(g,now,beat){
 const i=g.leg,all=g.count===[8,6,4][i]
 if(i===0){
  let z=644-beat*52
  for(let d of [-1,1]){
   let p=new V(d*11,arch(z),-z)
   fx.burst(now,p,amber,17,'fan',0xff6a16,.78)
   launch(now,p,new V(d*(12+11*Math.sin(beat*2)**2),68+19*Math.cos(beat)**2,-565),26,'willow',beat%2?0xffb333:rose,.76)
  }
 }else if(i===1){
  let center=towns[1].userData.axis.position
  for(let d of [-1,1]){
   let a=beat*.63*d
   const p=new V(Math.sin(a)*25,Math.cos(a)*25+center.y,center.z)
   launch(now,p,new V(Math.sin(a)*41,center.y+21+36*Math.cos(a),-298),13,'shell',beat%2?ice:0xff58bc,.55)
  }
  if(beat%3===0)fx.burst(now,center,0xff9920,34,'ring',0xacfaff,1.1)
 }else{
  for(let d of [-1,1]){
   let v=new V(d*12,25,-292)
   launch(now,v,new V(d*(15+9*Math.cos(beat)**2),beat%2?91:38,-297),19,beat%2?'willow':'shell',[0xff2876,0x54ecff,0xffc448][beat%3],.66)
   fx.burst(now,new V(d*13,26+beat*5,-295),amber,10,'fan',0xffdf82,.62)
  }
 }
 if(i===0&&beat>0){
  for(let dir of [-1,1]){
   const dest=new V(dir*22,52+rand()*16,-643)
   launch(now,new V(dir*13,23,-641),dest,18,beat%2?'shell':'fan',dir>0?0x61ccff:amber,.62,.64)
  }
 }
 if(i===1&&beat%2===1){
  const center=towns[1].userData.axis.position
  for(let k=0;k<9;k++){
   let a=k*tau/9+beat*.36
   fx.burst(now+k*.041,new V(32*Math.sin(a),center.y+32*Math.cos(a),-291),7,'shell',k%2?amber:rose,ice,.43)
  }
 }
 if(i===2&&beat%2===0){
  fx.burst(now,new V(0,38,-271),amber,24,'fan',rose,.9)
 }
 if(beat===2||beat===6||beat===9){
  const p=i===0?new V(0,95,-582):i===1?new V(0,79,-303):new V(0,95,-303)
  fx.burst(now,p,0xffc34b,31,beat===6?'heart':'crown',0xff7491,1.24)
  if(all)fx.burst(now+.20,p,0x70e8ff,39,'ring',0xff63e2,1.25)
 }
}
function lightBridge(g,now){
 const a=g.t
 for(let [j,{q,mat,bulbs}] of wires.entries()){
  let ok=g.marks[j],off=ok===false,dt=3.55+j*2.14-a
  const hue=ok===true?green:off?0x442954:amber
  mat.color.setHex(hue)
  for(let [k,b] of bulbs.entries()){
   b.material.color.setHex(hue);b.material.opacity=off?0:.69+.31*Math.cos(now*7-k*.63)
  }
 }
}
export function render(g,now){
 const i=g.leg,a=g.t,z=a*speed
 lamps.forEach(o=>{o.visible=g.won&&a>zero;o.material.uniforms.age.value=a-zero;o.material.uniforms.pixels.value=ren.domElement.height})
 const intro=g.play?1-fade(a/1.6):1
 const take=fade((a-.8)/1.96), up=fade((a-25.75)/2.3),down=i?1-fade(a/2.36):0
 let y=mix(1.73,g.y,take)+fade((a-20.3)/3.1)*75
 plane.position.set(g.x,y,-z)
 plane.rotation.set(.2*Math.sin(take*Math.PI)+.64*fade((a-20.1)/1.63),-g.vx*.009,-g.vx*.024,'YXZ')
 for(let tire of wing){tire.visible=i===0&&a<1.9;tire.scale.setScalar(Math.max(.001,1-fade((a-1.2)/.7)))}
 plane.updateMatrixWorld();plane.visible=i===0&&a<23
 const sh=plane.userData.shadow;sh.visible=i===0&&a<2.5;sh.position.x=g.x;sh.position.z=-z;sh.material.opacity=1-take
 let ratio=ren.domElement.height/ren.domElement.width
 let dist=Math.max(26,11*ratio)-intro*6.45
 camera.aspect=1/ratio;camera.fov=57+8*fade(a/2.5)
 const framing=Math.max(.96,ratio/2.16)
 const after=fade((a-20.35)/2.08)
 if(i===0){
  lightBridge(g,now)
  camera.position.set(g.x*.70+intro*(5.8+1.1*Math.sin(now*.6)),mix(5.7,y+5.1,take)+intro*1.6,-z+dist)
  camera.rotation.set(-.115+.081*take-.206*intro+.115*Math.cos(Math.PI*clamp((z-74)/540))*take,intro*.32,.003*g.vx,'YXZ')
  if(after>0){
   // The camera hangs back as the jet peels away over the far end.
   let v=new V(0,0,-1).applyQuaternion(camera.quaternion).multiplyScalar(65).add(camera.position)
   camera.position.lerp(new V(18*Math.sin((a-22)*.41),52+up*70,-762-(framing-1)*150),after)
   camera.lookAt(v.lerp(new V(0,49,-533),after).add(new V(90*Math.sin(after*Math.PI),0,0)))
  }
 }else if(i===1){
  receiver.visible=a<zero;const axis=towns[1].userData.axis;axis.rotation.z=rotor.rotation.z=g.angle
  stars.forEach(({m,obj,h,halo,ray},j)=>{
   const col=g.marks[j]?green:g.near===j&&g.aligned?0xfffecc:amber
   m.color.setHex(col);ray.material.color.setHex(g.marks[j]?green:0x465494)
   h.rotation.z=-g.angle;halo.material.color.setHex(col)
   halo.material.opacity=.5+.36*Math.sin(now*5+j)
   obj.scale.setScalar(g.marks[j]?.76:1.04)
  })
  beam.material.opacity=.32+1.3*g.lock
  camera.position.set(9*Math.sin(a*.31),40+down*44+up*60,-300+(123+down*69+after*35)*framing)
  camera.lookAt(0,39+11*after,-299)
 }else{
  const y=157-g.depth*10
  ball.position.y=y;ball.rotation.y=now*1.23
  for(let [j,o] of gates.entries()){
   let f=gate(j,a)
   const hue=g.marks[j]===false?0x6f1c45:g.marks[j]?0x54ccff:f>=.67?green:rose
   o.m.color.setHex(hue)
   for(let [k,b] of o.leaves.entries()){
    b.position.x=(k?1:-1)*(6.5+f*6.45)
    b.children.at(-1).material.color.setHex(hue)
   }
  }
  let pull=g.arrived?fade((a-20.9)/2.34):0
  for(let ob of spire.children){
   if(ob===ball||ob===dock)continue
   if(ob.userData.py===undefined)ob.userData.py=ob.position.y
   ob.position.y=ob.userData.py-(g.arrived?179*fade((a-20.9)/1.47):0)
  }
  camera.position.set(5*Math.sin(a*.49),y+11+down*20+pull*3+up*32,-295+(51+17*down+69*pull)*framing)
  camera.lookAt(0,y-9+pull*33,-295)
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 towns.forEach((p,k)=>p.visible=i===k)
 glass.uniforms.theme.value=i
 sky.position.copy(camera.position);starField.position.copy(camera.position)
 sky.material.uniforms.clock.value=now;sky.material.uniforms.dark.value=i===1?.9:i*.11
 sky.material.uniforms.lit.value=flash;water.material.uniforms.time.value=now
 shells(now,.71)
 function project(pos){let v=pos.clone().project(camera);return {x:v.x*.5,y:.5-v.y*.5}}
 const light=flash*Math.exp(-Math.max(0,now-last)*6)
 lamp.position.copy(plane.position);lamp.position.y+=6;lamp.intensity=light*450;flash=light
 for(let {s,b,ps} of streak){
  if(now-last>.07||a<.05)ps.length=0
  if(now>last)ps.unshift(plane.localToWorld(new V(4.56*s,.06,1.26)))
  if(ps.length>11)ps.pop()
  b.visible=plane.visible&&a>1.1&&ps.length>1
  let buf=b.geometry.attributes.position
  for(let j=0;j<ps.length;j++)for(let k=0;k<=1;k++){
   let q=ps[j];buf.setXYZ(j*2+k,q.x+(2*k-1)*(.077-j*.0048),q.y,q.z)
  }
  b.geometry.setDrawRange(0,Math.max(0,ps.length-1)*6);buf.needsUpdate=true
 }
 last=now
 fx.update(now,ren.domElement.height*(a>21?5:3.5))
 mirror.copy(camera);mirror.position.y*=-1;mirror.rotation.x*=-1;mirror.rotation.z*=-1
 water.visible=false
 if(i!==2){
  ren.setRenderTarget(reflect);ren.render(scene,mirror);ren.setRenderTarget(null);water.visible=true
 }else towns[2].userData.road.uniforms.now.value=now
 ren.render(scene,camera)
 return {top:i===1?project(receiver.position):null,ball:i===2?project(ball.getWorldPosition(new V())):null,
  fog:Math.max(fade((a-26.88)/1.12),i?1-fade(a/.94):0)}
}

// Sparks use world coordinates, so the bridge curtain also appears in the water pass.
function glitter(p,points,mode){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{age:{value:0},pixels:{value:800},curtain:{value:mode}},
  vertexShader:`
  uniform float age,pixels,curtain;varying float alpha,seed;
  float hash(float n){return fract(sin(n*32.131)*43758.54);}
  void main(){
   vec3 v=position;
   seed=hash(float(gl_VertexID)+.177);
   float p=hash(float(gl_VertexID)*2.33+1.);
   float r=hash(float(gl_VertexID)*.119+10.);
   float sz=1.;
   if(curtain>.5){
    float d=age-(630.+position.z)*.0042;
    float u=fract(d*(.43+p*.23)+seed);
    v.x+=sign(v.x)*u*(2.+p*8.);
    v.y+=u*11.-u*u*48.;
    v.z+=r*2.*u;
    alpha=.52*smoothstep(.0,.3,d)*(1.-u*u)*step(1.,v.y);
    sz=clamp(280./length(cameraPosition-v),.6,2.);
   }else{
    float d=age-1.45-.23*r;
    float k=1.-pow(1.-clamp(d*1.12,0.,1.),3.);
    v.xy=mix(vec2(0.,24.),v.xy,k);
    v.z+=4.*seed;
    v.x+=(p-.5)*.74;
    v.y+=sin(d*4.+r*16.)*.23;
    float fall=max(0.,d-3.1);
    v+=vec3((p-.5)*7.,seed*4.-8.*fall,0.)*fall;
    alpha=.78*smoothstep(.0,.28,d)*(1.-smoothstep(3.6,4.5,d))*(.74+.26*sin(d*19.+seed*20.));
    sz=1.25;
   }
   gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
   gl_PointSize=clamp(pixels*.009*(.48+.75*r)*sz,1.,24.);
  }`,
  fragmentShader:`varying float alpha,seed;
  void main(){
   float d=length(gl_PointCoord-.5);
   vec3 c=mix(vec3(1.,.28,.04),vec3(1.,.98,.58),seed);
   gl_FragColor=vec4(c,alpha*(exp(-d*d*30.)+.14*exp(-d*d*9.)));
  }`})
 const o=attach(p,new T.Points(geo,mat));o.frustumCulled=false;o.renderOrder=8;return o
}
function grandFinale(){
 const v=[]
 for(let n=0;n<10300;n++){
  const z=121+rand()*521
  v.push((n%2?1:-1)*11,arch(z)+1,-z)
 }
 lamps.push(glitter(towns[0],v,1))
 const tex=canvasTex(520,186,c=>{
  c.font='177px Ticket';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText('2027',260,93)
 })
 const dots=[],img=tex.image.getContext('2d').getImageData(0,0,520,186).data
 for(let y=0;y<186;y+=3)for(let x=0;x<520;x+=3)if(img[4*(x+y*520)+3]>128)dots.push((x-260)*.133,66+(93-y)*.133,-285)
 lamps.push(glitter(towns[2],dots,0));tex.dispose()
}
