import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {heightAt,tide,launch,pads,gates,gateAt,summit,thermals,stations,nest,birdAt,bottle,linked,smooth,parcelAt,mailDepartures,departureAt} from './terrain.js';

const tau=Math.PI*2;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const color=x=>new T.Color(x);
const mat=(c,roughness=.65,metalness=.04)=>new T.MeshStandardMaterial({color:c,roughness,metalness});
const light=(c,strength=.8)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:strength,roughness:.36});
const wood=mat(0x956448),gold=mat(0xe9b452,.36,.51),linen=mat(0xffe2a5,.59),teal=mat(0x316967,.58),paper=light(0xffd48a,.36);
const rock=mat(0x7a8c88,.89),stone=mat(0xb6b29a,.79),coral=mat(0xb75d3f,.57);
const boxGeometry=new T.BoxGeometry(1,1,1);
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
}
function box(parent,material,x,y,z,a,b,c){
 const m=mesh(parent,boxGeometry,material,x,y,z);m.scale.set(a,b,c);m.castShadow=m.receiveShadow=true;return m;
}
function torus(parent,r,t,m,arc=tau){return mesh(parent,new T.TorusGeometry(r,t,7,44,arc),m);}
function chevron(parent,tint,width=1){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([
  -1,-.19,0,0,.68,0,0,.32,0,-1,-.19,0,0,.32,0,-1,-.53,0,
  1,-.19,0,0,.68,0,0,.32,0,1,-.19,0,0,.32,0,1,-.53,0
 ],3));
 const item=mesh(parent,geo,new T.MeshBasicMaterial({color:tint,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
 item.scale.setScalar(width);return item;
}
function sphere(parent,r,m,x=0,y=0,z=0){return mesh(parent,new T.IcosahedronGeometry(r,2),m,x,y,z);}
function rod(parent,a,b,r,m){
 const p=v(...a),q=v(...b),axis=q.clone().sub(p);
 const body=mesh(parent,new T.CylinderGeometry(r,r,axis.length(),7),m);
 body.position.copy(p).lerp(q,.5);body.quaternion.setFromUnitVectors(v(0,1,0),axis.normalize());
 return body;
}
function seeded(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
function spotTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;
 const cx=c.getContext('2d'),g=cx.createRadialGradient(32,32,1,32,32,31);
 [[0,1],[.23,.62],[.58,.20],[1,0]].forEach(([x,a])=>g.addColorStop(x,'rgba(255,255,255,'+a+')'));
 cx.fillStyle=g;cx.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}
function glow(parent,tex,c,size,x=0,y=0,z=0){
 const p=new T.Sprite(new T.SpriteMaterial({map:tex,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
 p.scale.set(size,size,1);p.position.set(x,y,z);parent.add(p);return p;
}
function terrain(scene){
 const width=207,n=156;
 const geometry=new T.PlaneGeometry(width,width,n,n).rotateX(-Math.PI/2);
 const p=geometry.attributes.position;const rgb=[];
 const sand=color(0xdac390),sward=color(0x72a15b),grass=color(0x31655a),ridge=color(0xa3aa84),cliff=color(0x718b90),moss=color(0xb5bd72);
 const curr=new T.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),h=heightAt(x,z);
  const nx=heightAt(x-.70,z)-heightAt(x+.70,z),nz=heightAt(x,z-.70)-heightAt(x,z+.70);
  const slope=Math.hypot(nx,nz)/1.4;
  curr.copy(sward).lerp(grass,smooth(7,25,h)*.57+.11*Math.cos(x*.17-z*.22));
  curr.lerp(moss,.23*(.5+.5*Math.sin(x*.39+z*.21)));
  curr.lerp(ridge,smooth(16,27,h)*.34);
  const layers=.79+.14*Math.sin(h*1.8+x*.12)+.05*Math.cos(h*4.8+z*.28);
  curr.lerp(cliff,smooth(.49,1.23,slope)*smooth(0,7,h)*layers);
  curr.lerp(sand,(1-smooth(tide-.7,3.2,h))*.90);
  curr.multiplyScalar(.97+.075*Math.sin(x*.83+z*.69)*Math.cos(z*.53-x*.85));
  rgb.push(curr.r,curr.g,curr.b);p.setY(i,h);
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geometry.computeVertexNormals();
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.91});
 const land=mesh(scene,geometry,m);land.receiveShadow=true;land.castShadow=true;
}
function skySea(scene){
 const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{festival:{value:0}},vertexShader:`
 varying vec3 wd; void main(){wd=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 uniform float festival;varying vec3 wd;
 void main(){
  vec3 ray=normalize(wd);float h=ray.y;
  vec3 gold=vec3(.79,.68,.47),mint=vec3(.195,.51,.59),blue=vec3(.075,.30,.48);
  vec3 base=mix(gold,mint,smoothstep(-.105,.215,h));
  base=mix(base,blue,smoothstep(.18,.86,h));
  float s=max(0.,dot(ray,normalize(vec3(-.62,.42,-.51))));
  base+=vec3(.88,.55,.24)*pow(s,28.)*.34+vec3(1.,.81,.45)*smoothstep(.9978,.9993,s);
  base=mix(base,base*vec3(1.13,.93,.87)+vec3(.07,.028,.009),festival*.61);
  gl_FragColor=vec4(base,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
 `});
 const dome=mesh(scene,new T.SphereGeometry(530,38,22),sky);dome.renderOrder=-10;dome.frustumCulled=false;
 const sea=new T.ShaderMaterial({uniforms:{time:{value:0},eye:{value:v()},festival:{value:0}},vertexShader:`
 varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
 `,fragmentShader:`
 varying vec3 world;uniform float time;uniform float festival;uniform vec3 eye;
 void main(){
  vec2 p=world.xz;float d=distance(world,eye);
  float rip=sin(p.x*.38+p.y*.24+time*1.42)+.55*sin(-p.x*.83+p.y*.69-time*1.79)+.35*sin(p.x*1.77+p.y*.94+time*2.);
  float calm=1.-smoothstep(10.,93.,d);
  vec3 n=normalize(vec3(cos(p.x*.46+p.y*.46+time*1.3)*.048*calm,1.,sin(p.y*.74-p.x*.28-time*1.4)*.077*calm));
  vec3 direction=normalize(eye-world);
  float sheen=pow(1.-max(.0,dot(n,direction)),3.3);
  float sun=pow(max(.0,dot(reflect(-normalize(vec3(-.62,.42,-.51)),n),direction)),22.);
  vec3 a=mix(vec3(.055,.31,.35)+vec3(.015,.035,.031)*rip*(1.-smoothstep(25.,99.,d)),vec3(.47,.63,.64),sheen*.68);
  a+=vec3(.77,.51,.24)*sun*(.22+festival*.11);
  float shore=max(0.,1.-d/99.);a+=vec3(.13,.18,.15)*smoothstep(1.44,1.82,rip)*shore;
  a=mix(a,vec3(.56,.68,.65),smoothstep(81.,330.,d)*.77);
  gl_FragColor=vec4(a,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
 `});
 const seaPlane=mesh(scene,new T.PlaneGeometry(900,900).rotateX(-Math.PI/2),sea,0,tide,0);
 seaPlane.renderOrder=-1;
 const cloudTex=document.createElement('canvas');cloudTex.width=192;cloudTex.height=96;
 const c=cloudTex.getContext('2d'),rand=seeded(283);
 for(let i=0;i<42;i++){
  const x=35+rand()*122,y=35+rand()*26,r=14+rand()*25;
  const g=c.createRadialGradient(x,y,1,x,y,r);
  const strength=.18+rand()*.39;
  g.addColorStop(0,'rgba(255,246,213,'+strength+')');g.addColorStop(1,'rgba(232,236,220,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 const clouds=new T.CanvasTexture(cloudTex);clouds.colorSpace=T.SRGBColorSpace;
 const wisps=Array.from({length:33},(_,i)=>{
  const a=i*2.399,len=i<12?110+rand()*80:175+rand()*180;
  const s=new T.Sprite(new T.SpriteMaterial({map:clouds,transparent:true,depthWrite:false,opacity:i<12?.41:.59,color:i%5?0xf9f4d7:0xe4f3e9}));
  s.position.set(Math.cos(a)*len,31+rand()*62,Math.sin(a)*len);
  const scale=24+rand()*52;s.scale.set(scale,scale*.37,1);scene.add(s);return {s,x:s.position.x,drift:.26+rand()*.64};
 });
 return (t,camera,celebrate)=>{
  dome.position.copy(camera.position);sky.uniforms.festival.value=celebrate;
  sea.uniforms.time.value=t;sea.uniforms.eye.value.copy(camera.position);sea.uniforms.festival.value=celebrate;
  wisps.forEach(({s,x,drift})=>{s.position.x=x+Math.sin(t*.047+x)*9+t*.09*drift;});
 };
}
function buildWing(parent){
 const r=group(parent);
 const panels=[mat(0xe69444,.49,.16),mat(0xfcbd65,.56,.10),mat(0xf4d59c,.64,.07),mat(0x274d52,.57)];
 panels.forEach(m=>m.side=T.DoubleSide);
 const left=[[-3.35,.66,.54],[-2.3,1.02,-.62],[-1.15,1.25,-1.05],[0,1.44,-1.75]];
 const rear=[[-3.35,.66,.54],[-2.3,.79,1.01],[-1.15,.98,1.44],[0,1.18,1.52]];
 for(const s of [-1,1]){
  const wing=group(r);wing.scale.x=s;
  for(let i=0;i<3;i++){
   const edge=left[i],next=left[i+1],trail=rear[i],back=rear[i+1];
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute([...edge,...trail,...next,...next,...trail,...back],3));geo.computeVertexNormals();
   const fabric=mesh(wing,geo,panels[i]);fabric.castShadow=true;
   rod(wing,edge,next,.050,panels[3]);if(i>0)rod(wing,edge,trail,.032,linen);
   rod(wing,trail,back,.032,gold);
  }
  rod(r,[s*2.88,.84,.43],[s*.48,-.31,.34],.023,linen);
  rod(r,[s*1.58,1.05,1.05],[s*.52,-.23,.61],.031,gold);
 }
 rod(r,[0,1.4,-1.68],[0,.01,.90],.048,gold);
 rod(r,[-.55,-.20,.11],[.55,-.20,.11],.067,teal);
 rod(r,[-.55,-.20,.11],[0,1.13,-.89],.055,gold);
 rod(r,[.55,-.20,.11],[0,1.13,-.89],.055,gold);
 const bag=box(r,coral,0,-.21,.79,.70,.54,.43);
 box(bag,linen,0,0,.53,.66,.13,.10);
 return r;
}
function makeGlider(scene){
 const root=group(scene),body=group(root),wing=buildWing(body);
 const pilot=group(body,0,-.62,.28);
 const scarf=box(body,coral,0,.36,.58,.62,.14,.38);
 const liftMarks=Array.from({length:4},()=>chevron(scene,0xbaffed,.32));
 const shadow=mesh(scene,new T.CircleGeometry(1,36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x233e37,transparent:true,opacity:.25,depthWrite:false}));
 return {root,body,wing,pilot,scarf,shadow,liftMarks};
}
function vane(parent,c){
 const o=group(parent);
 rod(o,[0,-.8,0],[0,1.27,0],.06,gold);
 const plate=box(o,light(c,.45),0,.75,.43,.055,.55,1.09);plate.rotation.x=-.15;
 return o;
}
function ringGate(scene,r,c,tex){
 const root=group(scene);
 const metal=torus(root,r,.13,teal,tau*.90);
 torus(root,r-.19,.057,light(c,1),tau*.92).rotation.z=.1;
 const halo=glow(root,tex,c,r*2.74);halo.material.opacity=.28;
 const arc=torus(root,r+.26,.074,light(c,1.2),.72);
 const dots=[];
 for(let i=0;i<6;i++){
  const a=i*tau/6;
  const ball=sphere(root,.13,light(c,.81),Math.sin(a)*r,Math.cos(a)*r,0);dots.push(ball);
 }
 return {root,metal,halo,arc,dots};
}
function landingPad(scene,p,i){
 const root=group(scene,p.x,p.y-.08,p.z),c=i?0xffaf75:0xffd283,m=light(c,.62);
 const floor=mesh(root,new T.CylinderGeometry(p.r,.99*p.r,.45,18),wood,0,-.32,0);floor.receiveShadow=true;floor.castShadow=true;
 for(let i=0;i<4;i++){
  const a=(i+.5)*tau/4,x=Math.cos(a)*p.r*.71,z=Math.sin(a)*p.r*.71;
  const top=root.position.y-.46,bottom=heightAt(p.x+x,p.z+z)-.18;
  if(top-bottom>.28)box(root,wood,x,(top+bottom)*.5-root.position.y,z,.36,top-bottom,.36);
 }
 const rim=torus(root,p.r-.23,.064,m);rim.rotation.x=Math.PI/2;
 const target=mesh(root,new T.CircleGeometry(p.r-.37,36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}),0,.035,0);
 for(let j=0;j<6;j++){
  const a=j*tau/6;
  const rail=box(root,stone,Math.sin(a)*p.r,-.35,Math.cos(a)*p.r,.19,.57,.18);rail.rotation.y=a;
  sphere(root,.105,m,rail.position.x,.14,rail.position.z);
 }
 const mail=group(root,0,.25,0);
 const base=box(mail,teal,0,.17,0,1.25,.71,.88);base.castShadow=true;
 const cap=group(mail,0,.52,-.46);
 box(cap,linen,0,.01,.54,1.29,.13,1.04);
 const pocket=box(mail,mat(0x283d40),0,.325,.46,.76,.11,.08);
 const flag=group(mail,.69,.30,.11);
 rod(flag,[0,0,0],[0,.96,0],.036,gold);box(flag,coral,.33,.80,0,.61,.41,.07);
 return {root,rim,target,mail,flag,pocket,cap};
}
export async function createWorld(renderer){
 const scene=new T.Scene(),tex=spotTexture();scene.fog=new T.FogExp2(0xabcfc6,.0068);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const sun=new T.DirectionalLight(0xffd9a0,2.72);
 const ambient=new T.HemisphereLight(0xe5f4f0,0x69847d,2.02);
 scene.add(sun,ambient,sun.target);sun.position.set(-52,68,-30);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-44,right:44,top:46,bottom:-46,near:6,far:177});
 sun.shadow.normalBias=.11;sun.shadow.bias=-.00023;
 terrain(scene);const updateSky=skySea(scene);
 const loader=new GLTFLoader(),pending=[],cache=new Map(),rand=seeded(31831),collision=[];
 function model(name,parent,size,angle=0,center=false){
  if(!cache.has(name))cache.set(name,loader.loadAsync('assets/'+name+'.glb'));
  const slot=group(parent);slot.rotation.y=angle;
  pending.push(cache.get(name).then(gltf=>{
   const asset=name==='pilot'?gltf.scene:gltf.scene.clone(true);
   const bounds=new T.Box3().setFromObject(asset),measure=bounds.getSize(v()),middle=bounds.getCenter(v());
   const scale=size/Math.max(measure.x,measure.y,measure.z,.001);
   asset.position.set(-middle.x,center?-middle.y:-bounds.min.y,-middle.z);
   slot.scale.setScalar(scale);slot.add(asset);
   asset.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});
  }).catch(error=>{throw Error('无法载入 '+name+'.glb',{cause:error});}));
  return slot;
 }
 function landModel(name,x,z,size,angle=0,y=0){
  const root=group(scene,x,heightAt(x,z)+y,z);model(name,root,size,angle);return root;
 }
 function obstacle(x,y,z,r,height){collision.push({x,y,z,r,height});}
 function nearDeparture(x,z,margin){
  return mailDepartures.some(route=>(departureAt(route,x,z)?.distance??Infinity)<route.width+margin);
 }
 function path(points,width,tint){
  const positions=[],indices=[];
  const curve=new T.CatmullRomCurve3(points.map(p=>v(p[0],0,p[1])));
  const steps=80;
  for(let i=0;i<=steps;i++){
   const p=curve.getPointAt(i/steps),d=curve.getTangentAt(i/steps);
   for(const sign of [-1,1]){
    const x=p.x+d.z*width*.5*sign,z=p.z-d.x*width*.5*sign;
    positions.push(x,heightAt(x,z)+.09,z);
   }
   if(i>0){const j=i*2;indices.push(j-2,j,j-1,j,j+1,j-1);}
  }
  const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  const m=mat(tint,.98);m.side=T.DoubleSide;mesh(scene,g,m).receiveShadow=true;
 }
 path([[-8,40],[-5,33],[-10,26],[-16,17],[-20,10],[-27,3],[-31,-7]],1.50,0xc6ad79);
 path([[28,20],[29,12],[24,3],[29,-7],[34,-16],[28,-22]],1.35,0xbdb393);
 const departureTint=0xa6ffdf,flagMaterial=light(0x4cc2a4,.25),guideStone=mat(0x426862,.87);
 flagMaterial.side=T.DoubleSide;
 const flagGeo=new T.BufferGeometry();
 flagGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,-.58,0,1.10,-.20,0],3));flagGeo.computeVertexNormals();
 const departureGuides=mailDepartures.map(route=>{
  const curve=new T.CatmullRomCurve3(route.points.map(([x,z])=>v(x,0,z)));
  const signals=[],flags=[];
  const root=group(scene);
  for(const u of [.26,.48,.69,.89]){
   const p=curve.getPointAt(u),d=curve.getTangentAt(u);
   const arrow=chevron(root,departureTint,1.13);
   arrow.rotation.order='YXZ';arrow.rotation.set(-Math.PI/2,Math.atan2(-d.x,-d.z),0);
   arrow.position.set(p.x,heightAt(p.x,p.z)+.43,p.z);
   signals.push(arrow);
   if(u===.48)continue;
   for(const sign of [-1,1]){
    const x=p.x+sign*d.z*route.width,z=p.z-sign*d.x*route.width;
    const marker=group(root,x,heightAt(x,z),z);
    box(marker,guideStone,0,.13,0,.38,.30,.42);
    rod(marker,[0,.14,0],[0,1.79,0],.044,wood);
    sphere(marker,.14,light(departureTint,.58),0,1.75,0);
    const flag=mesh(marker,flagGeo,flagMaterial,0,1.59,0);
    const angle=Math.atan2(-d.z,d.x);
    flag.rotation.y=angle;flags.push({flag,angle});
   }
  }
  return {root,signals,flags};
 });
 const village=group(scene,-5,launch.y+.02,35);
 box(village,wood,0,.21,-1.15,6.6,.40,7.4);
 for(let i=0;i<10;i++)box(village,i%3?linen:gold,-2.85+i*.63,.432,-3.70,.10,.045,2.6);
 for(const x of [-3.1,3.1])for(const z of [-3.9,2.0])rod(village,[x,.10,z],[x,1.52,z],.105,wood);
 model('structure',group(village,-4.5,0,1.4),4.8,.13);
 model('structure-roof',group(village,-4.5,2.9,1.4),4.9,.13);
 model('crate',group(village,2.5,.44,1.36),1.25,.3);
 model('barrel',group(village,1.9,.44,2.25),.93,.5);
 const launchFlags=vane(group(village,3.0,2.45,-3.9),0xffd997);
 const returnStrip=group(scene);
 const runwayMaterial=new T.MeshBasicMaterial({color:0xffdc91,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const runway=Array.from({length:4},(_,i)=>{
  const floor=chevron(returnStrip,0xffdc91,1.02);floor.rotation.x=-Math.PI/2;
  floor.position.z=-1.36-i*1.25;floor.material.dispose();floor.material=runwayMaterial;return floor;
 });
 const tip=glow(returnStrip,tex,0xffc881,2.22,0,.32,-6.4);
 const headwind=chevron(returnStrip,0xffe0a8,.78);headwind.rotation.x=.21;
 const orchard=[[-20,3.6,2.25],[-23.6,13.2,2.7],[-28,11.6,2.8],[-16,6,2.4],[-25,1,3.2],[-25.4,-3,2.46],[-35,-3,2.6],[-35,-7,3.03],[-33,-12,2.3],[-24,-16,2.6]];
 orchard.forEach(([x,z,s])=>landModel('tree-plateau-fall',x,z,s,rand()*tau));
 landModel('structure',-26,15,4.1,-.3);landModel('structure-roof',-26,15,4.29,-.3,2.45);
 landModel('bridge-straight',-20,16,4.55,Math.PI/2,.07);
 landModel('bridge-center-stone',-47,29,4.1,.26);
 const cliffArch=landModel('wall-doorway',-46,28,6.2,.26);
 obstacle(cliffArch.position.x-2.14,cliffArch.position.y,28,.78,3.6);
 obstacle(cliffArch.position.x+2.14,cliffArch.position.y,28,.78,3.6);
 model('boat-row-small',group(scene,-52,tide+.07,29),3.15,.8);
 model('boat-row-small',group(scene,48,tide+.08,29),3.1,-.8);
 const towerA=landModel('tower-watch',30,11,7.0,-.35);
 obstacle(30,towerA.position.y,11,1.8,6.1);
 const windVane=vane(group(scene,30,towerA.position.y+6.9,11),0x8ee8ce);
 const windHub=group(scene,30,towerA.position.y+7.25,12.15),windCloth=light(0xa7f4df,.54);
 sphere(windHub,.23,gold);
 for(let i=0;i<4;i++){
  const wing=group(windHub);wing.rotation.z=i*tau/4;
  rod(wing,[0,0,0],[0,2.08,0],.058,wood);
  const sail=box(wing,windCloth,.30,1.43,0,.57,1.19,.092);sail.rotation.z=.11;
 }
 const windLink=new T.CatmullRomCurve3([v(gates[1].x,gates[1].y,gates[1].z),v(28,25,-23),v(22,23,-22),v(18,21,-18)]);
 const windSignals=Array.from({length:8},(_,i)=>{
  const mark=glow(scene,tex,0x8affdf,1.7+i*.07);mark.visible=false;return mark;
 });
 landModel('mast-ropes',39,-14,5.3,.22);
 const top=heightAt(1,-49);
 const tower=group(scene,1,top,-49);
 model('tower-hexagon-base',group(tower,0,0,0),6.5);
 model('tower-hexagon-mid',group(tower,0,3.08,0),5.9);
 model('tower-hexagon-top',group(tower,0,6.17,0),5.18);
 model('tower-hexagon-roof',group(tower,0,7.37,0),5.5);
 obstacle(1,top,-49,2.45,10.1);
 const lantern=group(tower,0,12.91,0);
 const housing=mesh(lantern,new T.CylinderGeometry(.72,.85,.28,12),gold,0,-.68,0);housing.castShadow=true;
 const bulb=light(0xffd779,.17);sphere(lantern,.61,bulb);
 const crown=glow(lantern,tex,0xffb63f,14);crown.material.opacity=.2;
 const signal=new T.PointLight(0xffc887,0,36,1.55);lantern.add(signal);
 const rotatingLight=group(lantern),beamPaint=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  blending:T.AdditiveBlending,toneMapped:false,vertexShader:`
  varying vec2 tex;varying vec3 norm;varying vec3 viewRay;
  void main(){tex=uv;norm=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);viewRay=-p.xyz;gl_Position=projectionMatrix*p;}
  `,fragmentShader:`
  varying vec2 tex;varying vec3 norm;varying vec3 viewRay;
  void main(){float shade=pow(abs(dot(normalize(norm),normalize(viewRay))),1.9);
   float lengthFade=smoothstep(.05,.54,tex.y)*(1.-smoothstep(.97,1.,tex.y));
   gl_FragColor=vec4(1.,.70,.30,shade*lengthFade*.095);
  }
  `});
 const lighthouseBeam=mesh(rotatingLight,new T.ConeGeometry(4.7,37,27,1,true),beamPaint,0,0,18.4);
 lighthouseBeam.rotation.x=-Math.PI/2;
 const lamps=Array.from({length:14},(_,i)=>{
  const a=tau*i/14;
  return glow(scene,tex,i%2?0xffb977:0xe5d78a,1.65,1+Math.sin(a)*13,top+6.0,-43+Math.cos(a)*13);
 });
 const festivalKites=Array.from({length:8},(_,i)=>{
  const root=group(scene),sail=mat(i%3===0?0xcd6549:i%3===1?0xf2cd76:0x6fd6c4,.65);
  sail.side=T.DoubleSide;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([0,.78,0,-.66,0,0,0,0,.22,0,.78,0,0,0,.22,.66,0,0,
   -.66,0,0,0,-.92,0,0,0,.22,.66,0,0,0,0,.22,0,-.92,0],3));geo.computeVertexNormals();
  mesh(root,geo,sail);rod(root,[0,.68,.09],[0,-.87,.09],.02,linen);
  const tails=Array.from({length:5},(_,j)=>box(root,j%2?sail:linen,0,-.89-j*.24,0,.10,.28,.046));
  return {root,tails};
 });
 const orchardKites=festivalKites.slice(0,3).map(({root},i)=>{
  const kite=root.clone(true);kite.scale.setScalar(1.44+i*.22);scene.add(kite);return kite;
 });
 const stringLights=[];
 for(let i=0;i<19;i++){
  const side=(i%2?1:-1),j=Math.floor(i/2),x=-20+side*(2.7+j*.91),z=13.2-j*.36;
  const p=group(scene,x,heightAt(x,z)+.25,z);
  rod(p,[0,0,0],[0,1.4,0],.052,wood);
  stringLights.push({head:box(p,linen,0,1.41,0,.33,.39,.33),glow:glow(p,tex,0xffc76c,1.5,0,1.41,0)});
 }
 const orchardBanner=group(scene,-20,heightAt(-20,12.5),12.5),orchardFlags=[];
 const pennantGeo=new T.BufferGeometry();
 pennantGeo.setAttribute('position',new T.Float32BufferAttribute([-.34,0,0,.34,0,0,0,-.69,0],3));pennantGeo.computeVertexNormals();
 const flagCloth=[light(0xffbd70,.31),light(0xffe7a7,.18),light(0xdc744c,.28)];
 flagCloth.forEach(m=>{m.side=T.DoubleSide;});
 const ropePoint=i=>[-5.4+i*1.20,3.61-Math.sin(i*Math.PI/9)*.89,1.65];
 for(let i=0;i<10;i++){
  const [x,y,z]=ropePoint(i);
  if(i>0)rod(orchardBanner,ropePoint(i-1),[x,y,z],.022,linen);
  if(i===0||i===9)rod(orchardBanner,[x,-1.6,z],[x,y+.34,z],.047,wood);
  orchardFlags.push(mesh(orchardBanner,pennantGeo,flagCloth[i%3],x,y,z));
 }
 for(let i=0;i<95;i++){
  const x=(rand()-.5)*116,z=(rand()-.5)*124,h=heightAt(x,z);
  if(h<2.8||h>23.8||nearDeparture(x,z,.65)||Math.hypot(x+5,z-34)<8||Math.hypot(x+20,z-8)<8||
   Math.hypot(x+31,z+7)<9||Math.hypot(x-26,z-10)<8||Math.hypot(x-1,z+43)<8||
   thermals.some(t=>!t.relay&&Math.hypot(x-t.x,z-t.z)<t.r*.48))continue;
  const size=1.5+rand()**1.6*3.85;
  landModel(i%4===0?'tree-pinetalla-detailed':'tree-pinedefaultb',x,z,size,rand()*tau);
  if(size>3.1)obstacle(x,h,z,.40,size*.77);
 }
 for(let i=0;i<91;i++){
  const x=(rand()-.5)*134,z=(rand()-.5)*132,h=heightAt(x,z);
  if(h<-.8||nearDeparture(x,z,1.15)||Math.hypot(x+5,z-35)<7||pads.some(p=>Math.hypot(x-p.x,z-p.z)<5))continue;
  const sz=.26+rand()**2*1.62;
  const m=mesh(scene,new T.DodecahedronGeometry(sz,0),i%4?rock:stone,x,h+sz*.21,z);
  m.scale.set(1,.59+rand()*.37,.87);m.rotation.set(rand(),rand()*tau,0);m.castShadow=sz>1.0;
  if(sz>1.2)obstacle(x,h,z,sz*.72,sz*.88);
 }
 const padsView=pads.map((p,i)=>landingPad(scene,p,i));
 const rings=gates.map(g=>ringGate(scene,g.r,0x84faec,tex));
 const summitRing=ringGate(scene,summit.r,0xffd494,tex);
 summitRing.root.position.set(summit.x,summit.y,summit.z);
 summitRing.root.scale.y=summit.heightScale;
 const signalOrbit=torus(summitRing.root,summit.r-.25,.045,light(0xffdc8c,1.23),tau*.91);
 const currents=thermals.map(w=>{
  const y=heightAt(w.x,w.z),root=group(scene,w.x,y,w.z),points=new Float32Array(78*3);
  const buffer=new T.BufferGeometry();buffer.setAttribute('position',new T.BufferAttribute(points,3));
  const dashed=new T.Points(buffer,new T.PointsMaterial({color:w.color,map:tex,size:.35,opacity:.64,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  dashed.frustumCulled=false;root.add(dashed);
  const base=torus(root,w.r*.43,.057,light(w.color,.61),5.1);base.rotation.x=Math.PI/2;base.position.y=.32;
  const arrows=Array.from({length:3},()=>chevron(root,w.color,.62));
  const stems=Array.from({length:9},(_,i)=>{
   const x=Math.cos(i*tau/9)*w.r*.47,z=Math.sin(i*tau/9)*w.r*.47;
   const p=group(root,x,heightAt(w.x+x,w.z+z)-y+.07,z);
   return vane(p,w.color);
  });
  return {root,base,points,buffer,dashed,stems,arrows,y,w};
 });
 const birdRoot=group(scene),wingA=group(birdRoot),wingB=group(birdRoot);
 const birdBody=sphere(birdRoot,.29,linen);birdBody.scale.set(.77,.61,1.55);
 const wing1=box(wingA,linen,.43,.05,.04,.83,.059,.29);
 const wing2=box(wingB,linen,-.43,.05,.04,.83,.059,.29);
 wing1.rotation.y=.28;wing2.rotation.y=-.28;
 const gulls=Array.from({length:9},()=>birdRoot.clone(true));gulls.forEach(p=>scene.add(p));
 const nestRing=torus(group(scene,nest.x,nest.y-2.48,nest.z),2.45,.045,light(0xd0c8ff,.58),5.14);nestRing.rotation.x=Math.PI/2;
 const hiddenBottle=group(scene,bottle.x,bottle.y,bottle.z);
 const glass=new T.MeshPhysicalMaterial({color:0x74cdbe,roughness:.20,metalness:.09,clearcoat:.95});
 mesh(hiddenBottle,new T.CylinderGeometry(.21,.26,.67,10),glass);
 box(hiddenBottle,wood,0,.42,0,.22,.13,.20);const note=glow(hiddenBottle,tex,0xedc4ff,2.14,0,.38,0);
 const flying=makeGlider(scene);
 model('pilot',flying.pilot,1.34,Math.PI);
 const drops=group(scene);
 const parcelBox=box(drops,paper,0,0,0,.58,.43,.54);
 box(parcelBox,coral,0,.047,.52,.27,.24,.054);
 const chute=mesh(drops,new T.SphereGeometry(.67,18,9,0,tau,0,Math.PI*.5),mat(0xeab37a,.64),0,1.05,0);
 for(const s of [-1,1])rod(drops,[s*.08,.05,0],[s*.55,1.03,0],.012,linen);
 const aimRoot=group(scene),aimColor=light(0xffe6a3,.78),aim=torus(aimRoot,1.02,.079,aimColor);aim.rotation.x=Math.PI/2;
 const ticks=Array.from({length:4},(_,i)=>{
  const a=i*tau/4;
  const target=box(aimRoot,aimColor,Math.cos(a)*.83,0,Math.sin(a)*.83,.42,.032,.057);
  target.rotation.y=-a;return target;
 });
 const aimingDots=Array.from({length:10},()=>sphere(scene,.109,aimColor));
 const missSpot=group(scene),missTint=light(0xff8658,.93);
 const missRim=torus(missSpot,1.15,.064,missTint);missRim.rotation.x=Math.PI/2;
 rod(missSpot,[-.62,.06,-.62],[.62,.06,.62],.081,missTint);
 rod(missSpot,[-.62,.06,.62],[.62,.06,-.62],.081,missTint);
 const burst=new T.Group();scene.add(burst);
 const bits=Array.from({length:22},(_,i)=>{
  const body=box(burst,i%3===0?teal:i%3===1?linen:gold,0,0,0,.11,.058,.18);
  return {body,vel:v(rand()-.5,.26+rand()*.60,rand()-.5).multiplyScalar(4+rand()*5)};
 });
 let burstAt=-20;
 function pop(p,t){burst.position.set(p.x,p.y,p.z);burstAt=t;}
 await Promise.all(pending);
 function update(s,camera,dt){
  const t=s.time,complete=linked(s),night=s.won?1:0;
  updateSky(t,camera,night);scene.fog.color.set(s.won?0xd4c2a1:0xabcfc6);
  const p=s.p;
  flying.root.position.set(p.x,p.y,p.z);flying.root.rotation.y=-s.heading;
  flying.body.rotation.z=T.MathUtils.damp(flying.body.rotation.z,s.mode==='crash'?-1.35:-s.bank*.48,8,dt);
  flying.body.rotation.x=T.MathUtils.damp(flying.body.rotation.x,s.braking?-.14:.075,6,dt);
  const fold=s.phase==='intro'?.89:s.mode==='ground'?.43:s.braking?.77:1;
  flying.wing.scale.x=T.MathUtils.damp(flying.wing.scale.x,fold,7,dt);
  flying.scarf.rotation.x=Math.sin(t*11)*.23-(s.mode==='air'?.19:0);
  flying.pilot.position.y=s.mode==='ground'?-.20:-.62;
  const ground=heightAt(p.x,p.z),alt=p.y-ground;
  departureGuides.forEach(({root,signals,flags},i)=>{
   const pad=pads[i],distance=Math.hypot(p.x-pad.x,p.z-pad.z);
   root.visible=s.phase==='play'&&distance<40&&alt<23;
   if(!root.visible)return;
   const active=distance<17||s.parcel?.pad===i||(s.delivered[i]&&t-s.mailAt[i]<7);
   signals.forEach((arrow,j)=>{
    arrow.material.opacity=(active?.75:.32)+(active?.24:.15)*Math.sin(t*5-j*1.22);
   });
   flags.forEach(({flag,angle},j)=>{flag.rotation.y=angle+.22*Math.sin(t*5+j*.4);});
  });
  flying.shadow.visible=ground>tide&&alt<15;
  flying.shadow.position.set(p.x,ground+.11,p.z);flying.shadow.scale.set(1.5+alt*.17,1,1.01+alt*.12);
  flying.shadow.material.opacity=.28*(1-smooth(0,15,alt));
  flying.root.visible=s.mode!=='crash'||s.crashTime<.34;
  flying.liftMarks.forEach((arrow,i)=>{
   arrow.visible=s.mode==='air'&&s.lift>1.45&&s.vel.y>.44;
   if(!arrow.visible)return;
   const phase=(t*1.12+(i%2)*.47)%1,side=i<2?-1:1;
   const x=p.x+Math.cos(s.yaw)*side*2.85,z=p.z+Math.sin(s.yaw)*side*2.85;
   arrow.position.set(x,p.y-.24+phase*2.33,z);
   arrow.rotation.y=Math.atan2(camera.position.x-x,camera.position.z-z);
   arrow.material.opacity=.85*(1-phase)*smooth(.45,2.6,s.vel.y);
  });
  returnStrip.visible=s.mode==='ground'&&Boolean(s.returning);
  if(returnStrip.visible){
   returnStrip.position.set(s.returning.x,s.returning.y+.12,s.returning.z);returnStrip.rotation.y=-s.heading;
   runway.forEach((tile,i)=>{
    const x=returnStrip.position.x-Math.sin(s.heading)*tile.position.z,z=returnStrip.position.z+Math.cos(s.heading)*tile.position.z;
    tile.position.y=heightAt(x,z)-s.returning.y;
    tile.scale.setScalar(.87+.16*Math.sin(t*7-i*.89));
   });
   tip.material.opacity=.48+.41*Math.sin(t*5);
   headwind.position.set(0,2.45+Math.sin(t*4.2)*.32,-6.2);
   headwind.material.opacity=.79;
  }
  launchFlags.rotation.y=-.8+Math.sin(t*.89)*.28;
  windVane.rotation.y=s.windStep===2?t*.85:Math.sin(t*.78)*.37;
  windHub.rotation.z=s.windStep===2?t*1.7:.26;
  windCloth.emissiveIntensity=s.windStep===2?1.02:.09;
  windSignals.forEach((mark,i)=>{
   mark.visible=s.windStep===2;
   if(!mark.visible)return;
   const travel=(t*.38-i*.08+8)%1;
   windLink.getPointAt(travel,mark.position);mark.material.opacity=(.40+Math.sin(travel*Math.PI)*.31);
  });
  signal.intensity=s.won?45:0;bulb.emissiveIntensity=s.won?2.1:.14;crown.material.opacity=s.won?.52+.08*Math.sin(t*3):.11;
  rotatingLight.visible=s.won;rotatingLight.rotation.y=t*.47;
  festivalKites.forEach(({root,tails},i)=>{
   root.visible=s.won;if(!root.visible)return;
   const a=t*(.21+i*.013)+i*tau/8,dist=6+(i%4)*2.5;
   root.position.set(1+Math.cos(a)*dist,top+8.7+(i%3)*1.4+Math.sin(t*1.8+i)*.9,-44+Math.sin(a)*dist);
   root.rotation.set(.27,-a+.16,Math.sin(t*2+i)*.34);
   tails.forEach((tail,j)=>{tail.position.x=Math.sin(t*7-j*.71+i)*(.04+j*.031);});
  });
  lamps.forEach((q,i)=>{q.visible=s.won;q.material.opacity=.16+.26*(.5+.5*Math.sin(t*3.2-i*.75));});
  const both=s.delivered.every(Boolean);
  orchardBanner.visible=both;
  orchardFlags.forEach((flag,i)=>{flag.rotation.x=.34*Math.sin(t*5.4-i*.7);});
  const mailAge=t-Math.max(...s.mailAt);
  orchardKites.forEach((kite,i)=>{
   kite.visible=both;
   if(!kite.visible)return;
   const rise=smooth(.16+i*.13,2.2+i*.18,mailAge),a=t*.43+i*tau/3;
   kite.position.set(-34+Math.cos(a)*(3.7+i*2.3),pads[1].y+1+rise*(8.7+i*2.12)+Math.sin(a)*.56,
    -6.6+Math.sin(a)*(3.2+i*1.7));
   kite.rotation.set(.26,-a+.54,Math.sin(t*2.2+i)*.31);
  });
  stringLights.forEach(({head,glow:p},i)=>{
   const index=i<9?0:1,age=t-s.mailAt[index];
   p.visible=s.delivered[index]&&age>(i%9)*.09;
   p.material.opacity=.57+.24*Math.sin(t*3+i*.53)+.24*(1-smooth(.12,1.8,age));head.visible=p.visible;
  });
  padsView.forEach(({rim,target,flag,cap},i)=>{
   const good=s.aim?.landing.index===i&&!s.delivered[i];
   target.material.color.set(s.delivered[i]?0xffc66e:good?0x8dffd9:0xffce86);
   target.material.opacity=s.delivered[i]?.41:good?.56:.14+.08*Math.sin(t*4+i);
   rim.material.emissive.set(good?0xa9ffd2:0xffd691);
   flag.rotation.z=T.MathUtils.damp(flag.rotation.z,s.delivered[i]?-.16:-1.42,4,dt);
   const since=t-s.mailAt[i],incoming=s.parcel?.landing.index===i;
   cap.rotation.x=T.MathUtils.damp(cap.rotation.x,incoming||since<.65?-1.10:0,6.9,dt);
  });
  rings.forEach(({root,halo,arc},i)=>{
   const point=gateAt(i,t);root.position.set(point.x,point.y,point.z);
   root.visible=i>=s.windStep||p.x>16;
   const centered=i===s.windStep&&Math.abs(p.z-point.z)<13&&Math.hypot(p.x-point.x,p.y-point.y)<point.r*.85;
   halo.material.opacity=i<s.windStep?.69:i===s.windStep?(centered?.61:.29)+.13*Math.sin(t*5):.11;
   arc.rotation.z=t*(i?.98:.51);
  });
  summitRing.root.visible=complete;summitRing.arc.rotation.z=t*.49;
  signalOrbit.rotation.set(.28,.84+t*.75,.27);
  summitRing.halo.material.opacity=s.won?.20:.37+.13*Math.sin(t*4.2);
  currents.forEach(({root,base,points,buffer,dashed,stems,arrows,y,w},index)=>{
   root.visible=(!w.summit||complete)&&(!w.relay||s.windStep===2);
   if(!root.visible)return;
   const scale=s.liftIndex===index?1.25:1;
   const contact=Math.hypot(p.x-w.x,p.z-w.z)<29;
   dashed.material.opacity=(contact?.42:.18)*scale;base.rotation.z=t*.35;
   arrows.forEach((arrow,i)=>{
    arrow.visible=contact&&s.phase==='play';if(!arrow.visible)return;
    const phase=(i/3+t*.56)%1,a=t*.86+i*tau/3,r=w.r*.22;
    arrow.position.set(Math.cos(a)*r,1.35+phase*Math.min(w.cap-y,13),Math.sin(a)*r);
    arrow.rotation.y=Math.atan2(camera.position.x-w.x,camera.position.z-w.z);
    arrow.material.opacity=.79*Math.sin(Math.PI*phase);
   });
   for(let i=0;i<78;i++){
    const phase=(i/78+t*(w.summit?.16:.23))%1,angle=i*2.399+t*.83+phase*5.6;
    const radius=w.r*(.31+.28*Math.sin(i*1.59)+phase*.36);
    points[i*3]=Math.cos(angle)*radius;points[i*3+1]=.45+phase*(w.cap-y+.3);points[i*3+2]=Math.sin(angle)*radius;
   }
   buffer.attributes.position.needsUpdate=true;
   stems.forEach((stem,i)=>{stem.rotation.y=t*.69+i*.42;});
  });
  const bird=birdAt(s.birdDone?t*.51:t);
  birdRoot.position.set(bird.x,bird.y,bird.z);birdRoot.rotation.y=bird.heading;wingA.rotation.z=Math.sin(t*10)*.48;wingB.rotation.z=-wingA.rotation.z;
  const close=Math.hypot(p.x-nest.x,p.z-nest.z)<47;
  birdRoot.visible=close;nestRing.visible=close;
  gulls.forEach((g,i)=>{
   g.visible=(s.birdDone||s.won)&&close;
   if(g.visible){g.position.copy(birdRoot.position).add(v((i%3-1)*2.8,Math.sin(t*1.6+i)*.77,1.1+Math.floor(i/3)*2));g.rotation.y=bird.heading;}
  });
  hiddenBottle.visible=!s.bottleFound&&Math.hypot(p.x-bottle.x,p.z-bottle.z)<22;
  hiddenBottle.rotation.y=t*.31;note.material.opacity=.45+.26*Math.sin(t*3);
  drops.visible=Boolean(s.parcel);
  if(s.parcel){const q=parcelAt(s.parcel,t-s.parcel.start);drops.position.set(q.x,q.y,q.z);drops.rotation.y=t*1.92;chute.scale.setScalar(.8+.10*Math.sin(t*12));}
  const active=Boolean(s.aim)&&!s.parcel;
  aimRoot.visible=active;
  if(active){
   const {landing}=s.aim;
   aimRoot.position.set(landing.x,landing.y+.17,landing.z);
   const ready=landing.index>=0;
   aimColor.color.set(ready?0x9bffe0:0xffb878);aimColor.emissive.copy(aimColor.color);
   aimRoot.scale.setScalar(ready?1.14+.12*Math.sin(t*8.1):1+.06*Math.sin(t*5));
   ticks.forEach(tick=>{tick.visible=ready;});
  }
  aimingDots.forEach((dot,i)=>{
   dot.visible=active;
   if(active){const q=parcelAt(s.aim,s.aim.landing.time*(i+1)/11);dot.position.set(q.x,q.y,q.z);}
  });
  const missed=s.miss,missAge=missed?t-missed.time:10;
  missSpot.visible=missAge<1.9;
  if(missSpot.visible){
   missSpot.position.set(missed.p.x,missed.p.y+.15,missed.p.z);
   missSpot.scale.setScalar(1+smooth(0,.54,missAge)*.42);missTint.emissiveIntensity=1.4-smooth(.85,1.9,missAge)*1.27;
  }
  const age=t-burstAt;burst.visible=age<1.1;
  if(burst.visible)bits.forEach(({body,vel},i)=>{
   const ease=Math.max(.08,1-age/1.1);
   body.position.copy(vel).multiplyScalar(age);body.position.y-=age*age*1.7;body.rotation.set(age*5+i,age*6,age*4);
   body.scale.set(.11*ease,.058*ease,.18*ease);
  });
 }
 return {scene,collision,update,pop,flying};
}
