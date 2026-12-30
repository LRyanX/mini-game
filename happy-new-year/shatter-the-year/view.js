import * as T from 'three'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js'
import {FontLoader} from './vendor/FontLoader.js'
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js'
import {tau} from './arena.mjs'
export const V=T.Vector3, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.08,170)
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,powerPreference:'high-performance',alpha:false})
renderer.autoClear=false
export function resize(){
 let w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(1.85,1240/h,1700/w));renderer.setSize(w,h,false)
 cam.aspect=w/h;cam.fov=2*Math.atan(Math.max(.310/cam.aspect,.616))*180/Math.PI;cam.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
export function put(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
export const group=(p,...pos)=>put(p,new T.Group(),...pos)
export const mesh=(p,g,m,...pos)=>put(p,new T.Mesh(g,m),...pos)
export const flat=color=>new T.MeshBasicMaterial({color}),metal=(color,m=.7,r=.28,e=0)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,emissive:e})
export const gold=metal(0xffb236,.68,.21,0x573008),champ=metal(0xffd279,.72,.21,0x9d4a0a),ink=metal(0x172449,.64,.24),lit=flat(0xffecae),cyan=flat(0x96faff)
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
let font
export async function load(){
 let loader=new GLTFLoader()
 await Promise.all(['bell','gear-set','ice-block','clock-tower','neuschwanstein-castle','alpine-chalet','snowy-pine-tree','mountain-range'].map(async key=>{
 let {scene:o}=await loader.loadAsync('assets/'+key+'.glb')
 let box=new T.Box3().setFromObject(o),size=box.getSize(new V()),c=box.getCenter(new V());let g=new T.Group()
 g.add(o);o.position.sub(c);g.scale.setScalar(1/Math.max(...size.toArray()))
 o.traverse(m=>{if(!m.isMesh)return;let a=m.material;a.side=T.FrontSide
 if(/window|glow/.test(a.name)){a.emissive.set(0xffae48);a.emissiveIntensity=1.8}
 if(key==='clock-tower'&&!/gold|clock_face/.test(a.name))a.color.multiplyScalar(.33)
 if(key==='bell'){let pos=m.geometry.attributes.position;m.updateWorldMatrix(true,false);let inv=m.matrixWorld.clone().invert();for(let i=0;i<pos.count;i++){let v=new V().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);if(v.y>.035){v.y=.035;v.applyMatrix4(inv);pos.setXYZ(i,v.x,v.y,v.z)}}a.metalness=.65;a.roughness=.2;a.emissive.set(0x9c4b0b)}
 if(key==='mountain-range'||key==='snowy-pine-tree')a.color.set(0x5077af)
 });models[key]=g
 }).concat([new HDRLoader().loadAsync('assets/bridge.hdr').then(h=>{h.mapping=T.EquirectangularReflectionMapping;scene.environment=h;scene.environmentIntensity=.68}),new FontLoader().loadAsync('assets/bold.json').then(f=>font=f)]))
}
export const state={gears:[],stars:[],lights:[],digits:[],sky:null,time:0}
function world(){
 scene.fog=new T.FogExp2(0x27396b,.016)
 scene.add(new T.HemisphereLight(0xf1fbff,0x8794ed,.84))
 let key=put(scene,new T.DirectionalLight(0xffe5bd,2.12),6,13,7)
 key.castShadow=true;Object.assign(key.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:38});key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.025;key.shadow.bias=-.00035
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 put(scene,new T.DirectionalLight(0x67dfff,2.5),-6,5,-9)
 state.light=put(scene,new T.PointLight(0xff9944,0,27),0,6,3)
 state.sky=mesh(scene,new T.SphereGeometry(126,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{u:{value:0},light:{value:0},mood:{value:0}},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 v;uniform float u,light,mood;
 void main(){vec3 d=normalize(v);float h=max(0.,d.y);float a=atan(d.z,d.x);
 vec3 col=mix(vec3(.81,.37,.52),vec3(.18,.24,.57),smoothstep(-.08,.18,d.y));col=mix(col,vec3(.016,.038,.135),smoothstep(.09,.6,h));
 for(int i=0;i<3;i++){float s=float(i);float t=a+.016*u+.11*s;
 float f=.23+.09*s+.14*sin(3.*t+sin(t*6.))+.037*cos(14.*t+.75*sin(22.*t));
 float k=h-f;float b=.58+.25*cos(a*75.+u*.4+s)+.08*cos(a*221.);
 col+=mix(vec3(.03,.67,.66),vec3(.38,.13,.68),s*.48)*b*exp(-abs(k)*10.)*smoothstep(-.027,.016,k);}
 if(mood>1.5)col=mix(col,vec3(col.b*.82,col.g*.68,col.b+.08),.64);
 else if(mood>.5)col=mix(col,vec3(col.g+.21*(1.-h),col.g*.54,col.b*.9),.7);
 gl_FragColor=vec4(col+vec3(.3,.13,.06)*light,1.);}`}))
 let stars=[],lights=[],snow=[]
 for(let i=0;i<3100;i++){let a=Math.random()*tau,y=Math.random()*94;stars.push([84*Math.cos(a),y,84*Math.sin(a),Math.random()<.3?0xffdfa3:0xdff9ff])}
 scatter(scene,stars,.89)
 for(let i=0;i<800;i++)snow.push([70*Math.random()-35,Math.random()*32-2,70*Math.random()-35,0xceeeff])
 state.snow=scatter(scene,snow,.145,glowTex,.85)
 for(let j=0;j<10;j++){
 let a=tau*j/10,g=group(scene);g.rotation.y=a
 let m=model('mountain-range',g,48,0,3+Math.sin(j*3)*2,-60);m.scale.y*=1.44;m.rotation.y=j%2*.6
 }
 for(let j=0;j<6;j++){
 let g=group(scene);g.rotation.y=tau*j/6+.35
 if(j%2===0)model('neuschwanstein-castle',g,25,0,3.05,-37)
 else model('clock-tower',g,12,0,4.8,-34)
 for(let s of [-1,1]){let h=model('alpine-chalet',g,6,8*s,1.05,-29);h.rotation.y=s*.26;model('snowy-pine-tree',g,6.6,12*s,2.08,-29)}
 }
 for(let i=0;i<660;i++){
 let a=i*tau/660,r=26+Math.cos(8*a)*1.1
 lights.push([r*Math.cos(a),-.45+Math.sin(a*28)*.3,r*Math.sin(a),0xffad48])
 if(i%3===0)lights.push([r*Math.cos(a),Math.random()*3,r*Math.sin(a),0xffdf82])
 }
 state.lamps=scatter(scene,lights,1.42)
 scatter(scene,lights,.55)
 makeLake()
}
let lake,rt,mirror
function makeLake(){
 rt=new T.WebGLRenderTarget(384,512);mirror=cam.clone()
 lake=mesh(scene,new T.PlaneGeometry(210,210),new T.ShaderMaterial({uniforms:{map:{value:rt.texture},tm:{value:new T.Matrix4()},u:{value:0}},vertexShader:`uniform mat4 tm;varying vec4 coord;varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;coord=tm*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`uniform sampler2D map;uniform float u;varying vec4 coord;varying vec3 p;
 float noise(vec2 p){return fract(sin(dot(p,vec2(43.32,88.45)))*23847.54);}
 void main(){vec2 uv=coord.xy/coord.w*.5+.5;vec2 pos=p.xz;
 float wave=sin(pos.y*4.+u+cos(pos.x*2.+pos.y))*sin(pos.x*1.7+u*.7)+sin(pos.y*27.+u*2.+pos.x*3.5)*.4;
 float n=noise(floor(pos*vec2(7.,25.)));
 vec3 refl=texture2D(map,uv+vec2(.002,.009)*(wave+n*.48)).rgb;
 float f=smoothstep(6.,34.,length(pos));vec3 col=mix(vec3(.022,.12,.23),vec3(.2,.285,.52),f)+sqrt(refl)*vec3(.46,.53,.67)*(.9+n*.13);
 gl_FragColor=vec4(col+.019*wave,1.);}`}),0,-.82,0);lake.rotation.x=-Math.PI/2
}
let frame=0
export function render(t,ui,cam2){
 if(frame++%3===0||state.fast){
 let v=cam.getWorldDirection(new V());v.y*=-1
 mirror.copy(cam);mirror.position.y=-1.64-cam.position.y;mirror.up.set(0,-1,0);mirror.lookAt(mirror.position.clone().add(v));mirror.updateMatrixWorld()
 lake.visible=false;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,mirror);renderer.setRenderTarget(null);lake.visible=true
 lake.material.uniforms.tm.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 }
 lake.material.uniforms.u.value=t;state.sky.material.uniforms.u.value=t
 state.snow.rotation.y=t*.016;state.snow.position.y=-(t*.5%6)
 renderer.clear();renderer.render(scene,cam)
 if(ui.visible){renderer.clearDepth();renderer.render(ui,cam2)}
}
function textureIce(){
 const t=tex(512,(g,n)=>{
 let grad=g.createLinearGradient(0,0,n*.5,n);grad.addColorStop(0,'#d2ffff');grad.addColorStop(.28,'#63d7fa');grad.addColorStop(.57,'#0a68bc');grad.addColorStop(.87,'#1994de');grad.addColorStop(1,'#bbfeff')
 g.fillStyle=grad;g.fillRect(0,0,n,n)
 for(let i=0;i<130;i++){let x=Math.random()*n,y=Math.random()*n;g.fillStyle=Math.random()<.5?'#e9ffff19':'#01187511';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*170-70,y+Math.random()*270-140);g.lineTo(x+Math.random()*130,y+Math.random()*100);g.fill()}
 function crack(x,y,a,m,s){
 g.strokeStyle='rgba(224,255,255,'+s+')';g.lineWidth=.55+s;g.beginPath();g.moveTo(x,y);let branch
 for(let i=0;i<m;i++){let b=a+(Math.random()-.5)*1.48;x+=Math.cos(b)*12;y+=Math.sin(b)*12;g.lineTo(x,y);if(i===4)branch=[x,y]}
 g.stroke();if(m>7&&s>.13)crack(...branch,a+.8,Math.floor(m*.62),s*.54)}
 for(let i=0;i<34;i++)crack(Math.random()*n,Math.random()*n,Math.random()*tau,Math.random()*12+5,.18+Math.random()*.64)
 for(let i=0;i<900;i++){g.fillStyle='#f9ffff99';g.fillRect(Math.random()*n,Math.random()*n,Math.random()*2,1.5)}
 });t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
const frozen=textureIce()
export const ice=new T.MeshPhysicalMaterial({map:frozen,bumpMap:frozen,bumpScale:.11,emissiveMap:frozen,emissive:0x0b2654,metalness:.35,roughness:.17,clearcoat:1,clearcoatRoughness:.09})
export const rim=metal(0xa9faff,.48,.13,0x13679b)

function bevel(w,h,d,b=.09){
 b=Math.min(w*.12,h*.12,b);let s=new T.Shape(),x=w/2-b,y=h/2-b
 s.moveTo(-x+b,-y);s.lineTo(x-b,-y);s.lineTo(x,-y+b);s.lineTo(x,y-b);s.lineTo(x-b,y);s.lineTo(-x+b,y);s.lineTo(-x,y-b);s.lineTo(-x,-y+b);s.closePath()
 return new T.ExtrudeGeometry(s,{depth:d-b*2,bevelSize:b,bevelThickness:b,bevelSegments:1}).translate(0,0,-d/2)
}
export function chip(k,p){
 let pos=[],uv=[],{source,cell}=k
 for(let f of cell.faces)for(let i=1;i<f.length-1;i++)for(let j of [f[0],f[i],f[i+1]]){
  let v=cell.vertices[j]
  pos.push(...v.toArray());uv.push(.5+(v.x+cell.cx)/source.w,.5+(v.y+cell.cy)/source.h)
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
 let front=(cell.faces[0].length-2)*6
 geo.addGroup(0,front,0);geo.addGroup(front,pos.length/3-front,1)
 const metal=source.type==='clock'||source.type==='span'||source.type==='bell'
 const face=source.type==='clock'?brokenDial:metal?ink:ice
 let m=mesh(p,geo,[face,metal?gold:rim]);m.castShadow=true;m.position.copy(k.b.position);m.quaternion.copy(k.b.quaternion);return m
}
export function remove(o){
 o.removeFromParent();o.traverse(m=>{if(m.isMesh)m.geometry.dispose()})
}

function gear(parent,x,y,z,r){
 let src=models['gear-set'].getObjectByName('gear-set_rotor_a')
 let o=mesh(parent,src.geometry.clone().center(),metal(0xe89827,.8,.25,0x572400),x,y,z);o.rotation.x=Math.PI/2
 o.geometry.computeBoundingBox();let box=o.geometry.boundingBox.getSize(new V());o.scale.setScalar(2*r/Math.max(box.x,box.y,box.z));o.userData.rotor=true
 if(r>2){
 let hub=group(parent,x,y,z+.06)
 for(let t of [r*.66,r*.81])hoop(hub,t,.037,champ)
 ticks(hub,r*.74,40,.065,.14,ink)
 }
 return o
}
function ticks(p,r,n,w,h,m){
 let pieces=[]
 for(let i=0;i<n;i++)pieces.push(new T.BoxGeometry(w,h,.05).translate(0,r,0).rotateZ(i*tau/n))
 return mesh(p,mergeGeometries(pieces),m)
}
export function letters(text,p){
 let g=group(p)
 for(let j=0;j<4;j++){
 let goldYear=text==='2027'
 let geo=new T.ExtrudeGeometry(font.generateShapes(text[j],2.3),{depth:.55,bevelSize:.064,bevelThickness:.09,bevelSegments:2,curveSegments:10});geo.center();geo.computeBoundingBox()
 let s=geo.boundingBox.getSize(new V()),uv=geo.attributes.uv,pos=geo.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/s.x+.5,pos.getY(i)/s.y+.5)
 let o=mesh(g,geo,goldYear?[metal(0xffdd88,.59,.21,0xc57110),gold]:[ice,rim],(j-1.5)*2.57,0,.1);o.scale.set(2.32/s.x,3.28/s.y,1)
 let outline=new T.LineSegments(new T.EdgesGeometry(geo,32),new T.LineBasicMaterial({color:goldYear?0xfff7c6:0xc8fbff,transparent:true,opacity:.69}));o.add(outline)
 }
 return g
}
export function stage(){
 world()
 let root=group(scene);state.root=root
 let table=group(root)
 disc(table,7.24,.89,ink,-.49);state.podium=disc(table,7.25,.075,ice.clone(),-.035)
 state.podium.material.color.set(0x6285c1);state.podium.receiveShadow=true
 let trim=group(table,0,.013);trim.rotation.x=-Math.PI/2;ticks(trim,6.51,120,.044,.41,gold)
 for(let y of [-.1,-.52,-.68])hoop(table,7.25,.068,y===-.52?cyan:gold,0,y).rotation.x=Math.PI/2
 let band=group(table,0,-.31);band.rotation.x=Math.PI/2;ticks(band,7.28,156,.075,.22,champ)
 for(let r of [2.1,3.7,5.95,6.8])hoop(table,r,.032,r===5.95?lit:champ,0,.02).rotation.x=Math.PI/2
 for(let j=0;j<12;j++){let g=group(table);g.rotation.y=j*tau/12
 let m=model('ice-block',g,1.36+Math.sin(j*21)*.43,0,-.91,7.52+.67*Math.sin(4*j));m.scale.y*=.42;m.rotation.y=Math.sin(j)*.82;m.rotation.z=Math.cos(j)*.22
 glow(g,0x00bbff,3.1,0,-.3,7.25)
 }
 state.year=letters('2027',root);state.year.visible=false
 state.aura=glow(state.year,0xffa428,18,0,0,-.65,.88)
 state.old=letters('2026',root);state.old.visible=false
 for(let d of state.old.children)d.scale.set(2.4/d.geometry.boundingBox.getSize(new V()).x,3.54/d.geometry.boundingBox.getSize(new V()).y,1.76)
}
export function bow(){
 let ui=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,20);camera.position.z=6
 ui.environment=scene.environment;ui.environmentIntensity=.8;ui.add(new T.HemisphereLight(0xfffedf,0x8ad6ff,2));put(ui,new T.DirectionalLight(0xffe9ab,2.6),-3,3,2)
 let root=group(ui,0,-.627),orb=group(root)
 for(let s of [-1,1]){
 let wing=group(root);wing.scale.x=s
 let line=(a,r,m)=>mesh(wing,new T.TubeGeometry(new T.CatmullRomCurve3(a.map(v=>new V(...v))),32,r,9,false),m)
 let arc=[[.01,-.19,0],[.097,-.097,0],[.207,-.052,.01],[.26,.03,0],[.294,.047,.02]]
 line(arc,.026,ink);for(let j of [-1,1])line(arc.map(([x,y,z])=>[x,y+j*.023,z+.01]),.006,champ)
 line([[.09,-.09,0],[.193,-.09,0],[.266,-.06,0],[.31,.006,0]],.009,gold)
 for(let j=0;j<3;j++){let d=mesh(wing,new T.OctahedronGeometry(.024),j%2?gold:cyan,.195+j*.038,-.067+j*.025,.02);d.scale.set(.68,1.76,1);d.rotation.z=-.93+j*.28}
 hoop(wing,.029,.007,champ,.283,.04,.022);glow(wing,0xffba33,.15,.283,.04,.036)
 }
 hoop(orb,.099,.008,champ);hoop(orb,.114,.002,lit)
 mesh(orb,new T.SphereGeometry(.08,32,24),gold)
 let star=mesh(orb,new T.OctahedronGeometry(.057),lit,0,0,.087);star.scale.y=1.13
 glow(orb,0xff8515,.28,0,0,.09,.82)
 let string=mesh(root,new T.BoxGeometry(1,.004,.004),lit)
 let second=string.clone();root.add(second)
 function update(x,y,t){
 let aspect=cam.aspect;camera.left=-aspect;camera.right=aspect;camera.updateProjectionMatrix()
 root.scale.setScalar(Math.min(1.07,aspect/.47))
 orb.position.set(x,y,.045);orb.scale.setScalar(1+Math.sin(t*4)*.033)
 for(let [o,k] of [[string,-1],[second,1]]){
 let dx=x-k*.283,dy=y-.04;o.scale.x=Math.hypot(dx,dy);o.rotation.z=Math.atan2(dy,dx);o.position.set(x-dx*.5,y-dy*.5,.02)}
 }
 return {ui,camera,update,orb}
}


const sapphire=metal(0x164189,.44,.18,0x0b1b52)
const luminous=flat(0xffb554)
const dialTex=tex(1024,(g,n)=>{
 g.translate(n/2,n/2)
 let gradient=g.createRadialGradient(0,0,70,0,0,505)
 gradient.addColorStop(0,'#144682');gradient.addColorStop(.75,'#06163b');gradient.addColorStop(1,'#145099')
 g.fillStyle=gradient;g.fillRect(-512,-512,n,n)
 g.font="bold 75px Georgia,serif";g.textBaseline='middle';g.textAlign='center';g.fillStyle='#ffe9ac';g.strokeStyle='#ffc260'
 for(let r of [295,315,437,470,476]){
 g.lineWidth=r===315?7:3;g.beginPath();g.arc(0,0,r,0,tau);g.stroke()}
 for(let s of 'XII I II III IV V VI VII VIII IX X XI'.split(' ')){
 g.fillText(s,0,-380)
 g.rotate(tau/12)
 }
 for(let k=0;k<60;k++){g.fillRect(-3,-468,6,k%5?14:27);g.rotate(tau/60)}
})
const brokenDial=new T.MeshStandardMaterial({map:dialTex,emissiveMap:dialTex,emissive:0x544121,roughness:.34})
function combine(p,m,geo){
 const merged=mergeGeometries(geo)
 for(let g of geo)g.dispose()
 return mesh(p,merged,m)
}
function frost(p,length,y,z,n){
 let geo=[]
 for(let i=0;i<n;i++){
 let f=i/n,len=.16+Math.random()**2*.71
 geo.push(new T.ConeGeometry(.07+Math.random()*.095,len,5).rotateZ(Math.PI).translate(length*(f-.5),y-len/2,z))
 }
 combine(p,rim,geo)
}
const crackMat=flat(0xff7139)
function fault(g,y,z,w){
 const pts=[]
 for(let j=0;j<=14;j++)pts.push(new V(-w*.5+w*j/14,y+.17*Math.sin(j*2.13)+(j/14-.5)*.38,z))
 mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),36,.038,4),crackMat)
 glow(g,0xff4600,w*1.14,0,y,z+.07,.78)
}
export function structure(arena){
 let root=group(scene),gears=[]
 const paired=arena.level===2,rose=metal(0xff83d8,.52,.24,0x8c1d67)
 const accent=paired?rose:champ
 const plated=metal(0x183654,.74,.19,0x120e23)
 for(let o of arena.blocks){
  let g=o.view=group(root);g.position.copy(o.p)
  if(o.type==='pier'){
   mesh(g,bevel(1.12,4.58,1.12,.113),o.armor?[plated,gold]:[ice,paired?rose:rim])
   if(o.armor){
    for(let j of [-1,0,1]){
     mesh(g,bevel(1.26,.8,1.26,.09),[plated,champ],0,j*1.05)
     let bolt=mesh(g,new T.OctahedronGeometry(.18),gold,0,j*1.05,.65)
     bolt.scale.y=1.55
    }
   }
   let rail=[]
   for(let y of [-1,1]){
    mesh(g,bevel(1.49,.42,1.49),[sapphire,rim],0,2.255*y)
    mesh(g,bevel(1.33,.17,1.33,.05),champ,0,1.993*y)
    mesh(g,bevel(1.26,.24,1.26,.05),ice,0,1.79*y)
    mesh(g,bevel(1.2,.052,1.2,.01),lit,0,1.62*y)
    for(let z of [-1,1])rail.push(new T.CylinderGeometry(.055,.06,3.4,6).translate(.46*y,0,z*.46))
   }
   combine(g,accent,rail)
   o.warning=group(g)
   for(let k=0;k<4;k++){
    let f=group(o.warning);f.rotation.y=k*Math.PI/2;fault(f,0,.59,1)
   }
   o.warning.visible=false
  }
  if(o.type==='span'){
   mesh(g,bevel(5.32,.86,4.32),[ink,sapphire])
   for(let i of [-1,1]){
    let plate=group(g,0,i*.436);plate.rotation.x=i*Math.PI/2
    gear(plate,0,0,.01,1.51)
    hoop(plate,1.8,.06,gold)
   }
   for(let y of [-.32,.32])mesh(g,bevel(5.33,.11,4.34,.04),champ,0,y)
   let fringe=[]
   for(let s of [-1,1]){
    frost(g,5,-.4,2.03*s,19)
    for(let j=-6;j<=6;j++)fringe.push(new T.OctahedronGeometry(.105).translate(j*.376,0,2.17*s))
    for(let z of [-1,1]){
     let a=group(g,1.38*s,-.45,z*1.48)
     let corbel=mesh(a,new T.CylinderGeometry(.915,.53,.82,8),ice,0,-.38)
     corbel.rotation.y=.39
    }
   }
   combine(g,lit,fringe)
   o.warning=group(g)
   for(let s of [-1,1])fault(o.warning,0,s*2.21,5)
   o.warning.visible=false
  }
  if(o.type==='digit'){
   let m=state.old.children[o.index].clone();m.position.set(0,0,0);g.add(m)
   glow(g,0x117afa,4.6,0,0,-.91,.8)
  }
  if(o.type==='spire'&&arena.level===1){
   mesh(g,bevel(2.36,.34,1.9),[sapphire,gold],0,-1.34)
   for(let j of [-1,1]){
    let arm=group(g,.93*j,-.47);arm.rotation.z=-j*.23
    mesh(arm,new T.CylinderGeometry(.069,.16,1.84,8),champ)
    mesh(arm,new T.OctahedronGeometry(.16),lit,0,.94).scale.y=2
   }
   hoop(g,1.08,.087,champ);hoop(g,.93,.022,lit)
   gear(g,0,0,0,.9)
   mesh(g,new T.CylinderGeometry(.1,.11,1.56,10),gold).rotation.x=Math.PI/2
   for(let j of [-1,1]){
    let needle=mesh(g,new T.OctahedronGeometry(.32),lit,0,0,.24*j);needle.scale.y=1.62
    glow(g,0xff721b,2.6,0,0,.47*j,.66)
   }
   mesh(g,new T.ConeGeometry(.25,.84,6),champ,0,1.38)
  }
  if(o.type==='spire'&&arena.level!==1){
   mesh(g,bevel(2.37,.36,2.1),[ice,champ],0,-1.36)
   mesh(g,new T.CylinderGeometry(.88,1.04,.94,8),ice,0,-.76)
   mesh(g,new T.CylinderGeometry(1.13,1.02,.19,8),gold,0,-.31)
   mesh(g,new T.ConeGeometry(1.16,2.04,8),ice,0,.75)
   let ribs=[]
   for(let j=0;j<8;j++){
    ribs.push(new T.CylinderGeometry(.034,.048,2.25,5).rotateZ(.505).translate(.56,.73,0).rotateY(j*tau/8))
    ribs.push(new T.BoxGeometry(.095,.75,.07).translate(0,-.76,.91).rotateY(j*tau/8))
   }
   combine(g,champ,ribs)
   mesh(g,new T.OctahedronGeometry(.17),lit,0,1.86).scale.y=2
   glow(g,0xffb443,2,0,1.86,0)
   frost(g,2,-1.51,1,10)
  }
  if(o.type==='clock'){
   if(paired)g.scale.set(.79,.79,.85)
   mesh(g,bevel(5.37,.37,2.04),[sapphire,champ],0,-2.55)
   let m=disc(g,2.67,1.6,ice,0);m.rotation.x=Math.PI/2
   for(let side of [-1,1]){
    let d=group(g,0,0,side*.825);d.rotation.y=side<0?Math.PI:0
    mesh(d,new T.CircleGeometry(2.47,80),new T.MeshBasicMaterial({map:dialTex}))
    hoop(d,2.46,.094,accent);hoop(d,2.62,.044,paired?lit:cyan)
    ticks(d,2.64,72,.058,.155,champ)
    gear(d,0,0,.06,1.26)
    let hand=group(d,0,0,.27);hand.rotation.z=.106
    mesh(hand,new T.BoxGeometry(.074,2.4,.09),lit,0,.82)
    mesh(d,new T.BoxGeometry(.14,1.43,.08),champ,0,.47,.31).rotation.z=.012
    mesh(d,new T.SphereGeometry(.18,14,12),lit,0,0,.36)
    for(let k=0;k<12;k++){
     let r=group(d);r.rotation.z=k*tau/12
     mesh(r,new T.OctahedronGeometry(.134),lit,0,2.6,.09)
     glow(r,0xffb435,1.25,0,2.6,.14,.73)
    }
   }
   let spines=[]
   for(let k=-4;k<=4;k++){
    let x=k*.49,h=.55+1.33*Math.exp(-Math.abs(k)*.72)
    spines.push(new T.ConeGeometry(.27,h,5).translate(x,Math.sqrt(6.76-x*x)+h*.5-.12,0))
   }
   combine(g,rim,spines);glow(g,0x1a97ff,10,0,.48,-1.15,.66)
   mesh(g,new T.OctahedronGeometry(.245),lit,0,4.41);glow(g,0xffc552,2.4,0,4.4,0)
  }
  if(o.type==='bell'){
   if(arena.level===1){
    mesh(g,new T.CylinderGeometry(.082,.102,3.98,12),gold,0,1.94)
    hoop(g,1.12,.079,champ)
    let fire=glow(g,0xff832d,3.4,0,-.21,1.17,.8)
    g.userData.fire=fire
    let arrow=group(g,0,-.05,1.27)
    mesh(arrow,new T.BoxGeometry(1.44,.38,.07),ink,.03,0,-.14)
    mesh(arrow,new T.ConeGeometry(.5,.76,5),ink,.73,0,-.14).rotation.z=-Math.PI/2
    mesh(arrow,new T.BoxGeometry(1.18,.18,.14),lit)
    mesh(arrow,new T.ConeGeometry(.34,.55,5),lit,.66,0,0).rotation.z=-Math.PI/2
    g.userData.arrow=arrow
   }
   if(paired){
    let hours=group(g,0,-.6)
    for(let i of [-1,1]){
     mesh(hours,new T.ConeGeometry(.76,1.54,8),ice,0,i*.77).rotation.z=i>0?Math.PI:0
     hoop(hours,.76,.1,rose,0,i*1.55).rotation.x=Math.PI/2
    }
    glow(hours,0xd262ff,3,0,0,.4)
   }else{
   let bell=model('bell',g,3.48,0,.91,0);bell.scale.y*=1.06
   mesh(g,new T.CylinderGeometry(.14,.17,1.65,12),gold,0,.9)
   mesh(g,new T.SphereGeometry(.24,20,12),champ,0,-1)
   glow(g,0xff9323,3.42,0,-.66,.86,.48)
   }
  }
  if(paired&&o.type==='span'){
    for(let z of [-2.18,2.18])mesh(g,new T.BoxGeometry(5.27,.071,.042),rose,0,.21,z)
  }
  g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}if(m.userData.rotor)gears.push(m)})
 }
 let arch
 if(paired){
  arch=group(root)
  for(let sign of [-1,1]){
   const path=[]
   for(let j=0;j<=40;j++){
    let t=j/40,x=(t-.5)*5.36
    path.push(new V(x,11.56+(1.46+.105*sign)*Math.sin(t*Math.PI),x*1.12/2.68-1.03))
   }
   mesh(arch,new T.TubeGeometry(new T.CatmullRomCurve3(path),34,.038,6),sign>0?rose:lit)
  }
  mesh(arch,new T.OctahedronGeometry(.35),rose,0,13,-1.03).scale.y=1.72
  glow(arch,0xff4fbb,2.8,0,13,-.64,.92)
 }
 return {root,gears,arch,warnings:arena.blocks.map(o=>o.warning)}
}

