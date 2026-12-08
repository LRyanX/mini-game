import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {levels,loft,places,seeds,seedTrails,prismTrail,potBench,mirrors,prism,gardenBeds,lightOrigin,angleTo,aimRay,crownAt,crownWindow,distance,smooth,mix} from './garden.js?v=3';

const PI=Math.PI, TAU=PI*2, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const pos=p=>V(p.x,p.y,p.z);
const boxG=new T.BoxGeometry(1,1,1),orbG=new T.IcosahedronGeometry(1,2),tubeG=new T.CylinderGeometry(1,1,1,13,1,true);
const seedG=new T.OctahedronGeometry(.28);
const mat=(color,roughness=.70,metalness=.02)=>new T.MeshStandardMaterial({color,roughness,metalness});
const lit=(color,intensity=.72)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.40});
const limestone=mat(0xcec39d,.86),ledge=mat(0x547887,.62),iron=mat(0x173f40,.38,.34),brass=mat(0xb07437,.30,.74);
const cream=mat(0xf5c871,.41,.25),copper=mat(0xc05836,.26,.49),rubber=mat(0x1b292b,.93);
const soil=mat(0x403b32,.93),green=mat(0x286652,.59),vine=mat(0x4d9058,.56),mint=lit(0xacffde),honey=lit(0xffd279),pink=lit(0xff8fae,.48);
const yAxis=V(0,1,0),zAxis=V(0,0,1);
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
}
function box(parent,m,x,y,z,w,h,d){
 const item=mesh(parent,boxG,m,x,y,z);item.scale.set(w,h,d);item.castShadow=item.receiveShadow=true;return item;
}
function ball(parent,m,x,y,z,r){
 const o=mesh(parent,orbG,m,x,y,z);o.scale.setScalar(r);return o;
}
function cylinder(parent,m,x,y,z,r,height,top=r,n=24){
 const o=mesh(parent,new T.CylinderGeometry(top,r,height,n),m,x,y,z);o.castShadow=o.receiveShadow=true;return o;
}
function torus(parent,m,x,y,z,r,w=.07){
 const o=mesh(parent,new T.TorusGeometry(r,w,10,48),m,x,y,z);return o;
}
function line(parent,m,a,b,r){
 const d=b.clone().sub(a);
 const o=cylinder(parent,m,0,0,0,r,d.length(),r,9);
 o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(yAxis,d.normalize());return o;
}
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;
 const x=c.getContext('2d'),a=x.createRadialGradient(32,32,0,32,32,32);
 for(const [at,v] of [[0,1],[.21,.73],[.47,.24],[1,0]])a.addColorStop(at,'rgba(255,255,255,'+v+')');
 x.fillStyle=a;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}
function halo(parent,tex,tint,r,x=0,y=0,z=0){
 const o=new T.Sprite(new T.SpriteMaterial({map:tex,color:tint,transparent:true,opacity:.69,depthWrite:false,blending:T.AdditiveBlending}));
 o.position.set(x,y,z);o.scale.set(r,r,1);parent.add(o);return o;
}
function floorTexture(renderer){
 const c=document.createElement('canvas');c.width=c.height=512;
 const a=c.getContext('2d'),rnd=seed(11024);
 a.fillStyle='#586660';a.fillRect(0,0,512,512);
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const h=146+Math.floor(rnd()*31);
  a.fillStyle='rgb('+h+','+(h+10)+','+(h-12)+')';
  a.fillRect(i*64+1,j*64+1,62,62);
  a.fillStyle='#e8e7bf80';a.fillRect(i*64+2,j*64+1,60,1);
  a.fillStyle='#516b6133';a.fillRect(i*64+2,j*64+61,60,1);
  for(let k=0;k<15;k++){
   a.fillStyle=k%2?'#ffffdc28':'#50655d24';
   a.fillRect(i*64+2+rnd()*57,j*64+2+rnd()*57,rnd()*7+1,1+rnd()*3);
  }
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.repeat.set(5,5);texture.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());return texture;
}
function atmosphere(scene){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 r;void main(){r=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 r;
 void main(){vec3 d=normalize(r);float h=d.y, sun=dot(d,normalize(vec3(-.54,.38,-.76)));
 vec3 c=mix(vec3(.57,.76,.63),vec3(.31,.56,.69),smoothstep(-.04,.78,h));
 c=mix(c,vec3(1.,.69,.40),pow(max(0.,sun),4.)*.81);
 c+=vec3(.85,.54,.21)*pow(max(0.,sun),42.);
 c=mix(c,vec3(1.0,.90,.61),smoothstep(.997,.9992,sun));
 float cloud=sin(d.z*18.+h*14.)+.62*sin(d.x*21.-h*36.)+.35*sin(d.z*49.+h*46.);
 c+=vec3(.17,.19,.15)*smoothstep(.45,1.54,cloud)*smoothstep(.06,.15,h)*(1.-smoothstep(.23,.47,h));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const o=mesh(scene,new T.SphereGeometry(290,26,18),m);o.renderOrder=-20;o.frustumCulled=false;return o;
}
function makeEnvironment(renderer){
 const world=new T.Scene();world.background=new T.Color(0x4c6762);
 const plate=(c,x,y,z,a,b,d)=>box(world,new T.MeshBasicMaterial({color:c}),x,y,z,a,b,d);
 plate(0xffe2a2,-5,4,-3,2.5,7,6);plate(0xabe4f1,5,2,2,3,5,3);
 plate(0xfff2e5,0,7,0,12,1,8);plate(0x6b9a82,0,-6,0,12,1,12);
 const pmrem=new T.PMREMGenerator(renderer),rt=pmrem.fromScene(world,.07,.1,45);
 pmrem.dispose();world.traverse(o=>o.material?.dispose());return rt;
}
function beam(scene,color,radius,alpha){
 const main=mesh(scene,tubeG,new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));
 const core=mesh(scene,tubeG,new T.MeshBasicMaterial({color,transparent:true,opacity:alpha*2.2,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));
 const vector=V(),origin=V(),end=V();
 function draw(a,b,show,strength=1){
  main.visible=core.visible=show;
  if(!show)return;
  origin.set(a.x,a.y,a.z);end.set(b.x,b.y,b.z);vector.copy(end).sub(origin);
  const length=vector.length();vector.normalize();main.position.copy(origin).lerp(end,.5);
  main.quaternion.setFromUnitVectors(yAxis,vector);main.scale.set(radius,length,radius);
  core.position.copy(main.position);core.quaternion.copy(main.quaternion);core.scale.set(radius*.21,length,radius*.21);
  main.material.opacity=alpha*strength;core.material.opacity=alpha*2.2*strength;
 }
 return {draw};
}
function flower(parent,x,y,z,petals,stemScale=1){
 const root=group(parent,x,y,z);
 line(root,vine,V(0,0,0),V(0,.87,0),.047);
 for(const sign of [-1,1]){
  const leaf=ball(root,vine,sign*.16,.42,0,.32);leaf.scale.set(.29,.069,.14);leaf.rotation.z=sign*.49;
 }
 const head=group(root,0,.91,0);
 for(let j=0;j<7;j++){
  const a=j*TAU/7,petal=ball(head,petals,Math.cos(a)*.29,.03,Math.sin(a)*.29,1);
  petal.scale.set(.31,.065,.143);petal.rotation.y=-a;
 }
 ball(head,honey,0,.076,0,.16);
 root.scale.setScalar(stemScale);return root;
}
function ramp(scene,d){
 const length=d.z1-d.z0,width=d.x1-d.x0,x=(d.x0+d.x1)/2,z=(d.z0+d.z1)/2;
 const deck=box(scene,limestone,x,loft/2-.19,z,width,.33,Math.hypot(length,loft));
 deck.rotation.x=Math.atan2(loft,length);
 for(const sign of [-1,1]){
  const edge=x+sign*(width/2-.05);
  line(scene,iron,V(edge,loft+1.01,d.z0),V(edge,1.01,d.z1),.075);
  for(let k=0;k<=7;k++){
   const p=k/7,pz=mix(d.z0,d.z1,p),y=mix(loft,0,p);
   line(scene,iron,V(edge,y,pz),V(edge,y+1.04,pz),.063);
  }
 }
 for(let j=1;j<15;j++){
  const v=j/15,y=loft*(1-v),p=box(scene,ledge,x,y+.014,mix(d.z0,d.z1,v),width-.3,.023,.18);
  p.rotation.x=deck.rotation.x;
 }
}
function platform(scene,d,edge=true){
 const x=(d.x0+d.x1)/2,z=(d.z0+d.z1)/2,w=d.x1-d.x0,l=d.z1-d.z0;
 box(scene,ledge,x,loft-.72,z,w,1.32,l);box(scene,limestone,x,loft-.10,z,w+.08,.20,l+.08);
 for(const side of [-1,1])for(let j=0;j<5;j++){
  const px=x+side*(w/2-.60),pz=mix(d.z0+1.2,d.z1-1.2,j/4);
  cylinder(scene,limestone,px,1.86,pz,.57,3.72,.47,12);
 }
 if(edge){
  for(const z of [d.z0+.15,d.z1-.15]){
   const start=d===levels.east&&z>d.z1-1?[[d.x0,17],[23,d.x1]]:d===levels.gallery&&z>d.z1-1?[[-2.9,d.x1]]:[[d.x0,d.x1]];
   for(const [a,b] of start){
    line(scene,iron,V(a,loft+.94,z),V(b,loft+.94,z),.064);
    for(let j=0;j<=4;j++)line(scene,iron,V(mix(a,b,j/4),loft,z),V(mix(a,b,j/4),loft+1,z),.062);
   }
  }
 }
}
function inlay(scene,points,width,color){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>V(x,.011,z))),vertices=[],indices=[];
 for(let i=0;i<=52;i++){
  const p=curve.getPoint(i/52),q=curve.getTangent(i/52);
  for(const sign of [-1,1])vertices.push(p.x+q.z*width*.5*sign,p.y,p.z-q.x*width*.5*sign);
  if(i>0){const k=i*2;indices.push(k-2,k-1,k,k-1,k+1,k);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
 const material=mat(color,.84);material.side=T.DoubleSide;
 mesh(scene,g,material).receiveShadow=true;
}
export async function createGarden(renderer){
 const scene=new T.Scene(),rnd=seed(8877),tex=glowTexture();
 const room=makeEnvironment(renderer);scene.environment=room.texture;scene.environmentIntensity=.63;
 scene.fog=new T.FogExp2(0xcbd4ad,.0090);
 const sky=atmosphere(scene);
 const ambient=new T.HemisphereLight(0xffeed0,0x5c9d88,1.62);
 const sun=new T.DirectionalLight(0xffdda0,3.05);sun.position.set(-27,32,17);sun.castShadow=true;
 sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:1.5,far:97});
 sun.shadow.normalBias=.091;sun.shadow.bias=-.00019;
 scene.add(ambient,sun,sun.target);
 const cold=new T.DirectionalLight(0x9ce8f6,1.18);cold.position.set(21,9,-23);scene.add(cold);
 const tile=new T.MeshStandardMaterial({map:floorTexture(renderer),color:0xa0b096,roughness:.69});
 const foundation=mesh(scene,new T.PlaneGeometry(60,62).rotateX(-PI/2),tile,0,-.025,1);
 foundation.receiveShadow=true;
 box(scene,soil,0,-.88,1,62,1.70,63);
 inlay(scene,[[0,29],[0,23],[.55,14],[0,6],[0,0]],1.32,0x91a58b);
 inlay(scene,[[0,18],[-3.5,15],[-6.2,12.8],[-7.8,9.8]],.86,0xb3ad7e);
 inlay(scene,[[0,17.2],[4.1,16],[7.2,15],[9.5,13.7]],.84,0x83ad98);
 for(const z of [27.3,19.7,13.7,5.4]){
  const detail=torus(scene,brass,0,.026,z,.53,.025);detail.rotation.x=-PI/2;
  const jewel=box(scene,copper,0,.023,z,.28,.023,.28);jewel.rotation.y=.785;
 }
 for(const x of [-28.9,28.9])for(let z=-28;z<=29;z+=7.2){
  box(scene,limestone,x,.44,z,1.35,.92,7.30);
  cylinder(scene,iron,x,4.6,z,.13,8.1,.13,10);
  box(scene,brass,x,.97,z,.65,.17,.65);
 }
 const glass=new T.MeshPhysicalMaterial({color:0x9fddce,metalness:.06,roughness:.19,transparent:true,opacity:.105,depthWrite:false,side:T.DoubleSide});
 const exteriorGlass=new T.MeshPhysicalMaterial({color:0xc8fcde,roughness:.18,transparent:true,opacity:.135,depthWrite:false,side:T.DoubleSide});
 const roofSections=[];
 for(let j=0;j<8;j++){
  const z=-28+j*8.0;
  const rib=group(scene),infill=group(scene);
  roofSections.push({z,rib,infill});
  const points=Array.from({length:21},(_,i)=>{
   const a=i*PI/20;return V(Math.cos(a)*28.9,8.45+Math.sin(a)*8.45,z);
  });
  const arc=new T.CatmullRomCurve3(points);
  mesh(rib,new T.TubeGeometry(arc,24,.105,6,false),iron);
  if(j<7)for(let k=0;k<12;k++){
   const angle=(k+.5)*PI/12,cx=Math.cos(angle)*28.9,cy=8.45+Math.sin(angle)*8.45;
   if(k%3!==1){
    const pane=mesh(infill,new T.PlaneGeometry(7.42,5.7),glass,cx,cy,z+4);
    pane.rotation.set(0,PI/2,0);pane.rotateY(PI/2-angle);
    pane.material=glass;
   }
   const a=V(cx,cy,z),b=V(cx,cy,z+8);
   line(infill,iron,a,b,.060).castShadow=false;
  }
 }
 for(const z of [-29,30])for(let i=-4;i<=4;i++){
  if(z>0&&Math.abs(i)<2)continue;
  const pane=mesh(scene,new T.PlaneGeometry(6.42,7.4),exteriorGlass,i*6.42,4.65,z);
  pane.renderOrder=4;
  line(scene,iron,V(i*6.42-3.2,.60,z),V(i*6.42-3.2,8.25,z),.095);
 }
 const importer=new GLTFLoader(),cache=new Map(),pending=[];
 function asset(parent,pack,name,x,y,z,size,angle=0){
  const url='./assets/'+pack+'/'+name+'.glb';
  const root=group(parent,x,y,z);root.rotation.y=angle;
  if(!cache.has(url))cache.set(url,importer.loadAsync(url));
  pending.push(cache.get(url).then(({scene:source})=>{
   const copy=source.clone(true),bounds=new T.Box3().setFromObject(copy),v=bounds.getSize(V());
   const center=bounds.getCenter(V());copy.position.set(-center.x,-bounds.min.y,-center.z);
   root.scale.setScalar(size/Math.max(v.x,v.y,v.z,.001));
   copy.traverse(o=>{if(o.isMesh){o.castShadow=size>1.15;o.receiveShadow=true;}});
   root.add(copy);
  }));
  return root;
 }
 const nature=(name,x,y,z,s,a=0)=>asset(scene,'nature',name,x,y,z,s,a);
 const architecture=(name,x,y,z,s,a=0)=>asset(scene,'castle',name,x,y,z,s,a);
 architecture('tower-square-arch',0,0,-27.6,8.8,0);
 architecture('tower-square-arch',-24.3,0,-22.6,6.3,.25);
 architecture('rocks-small',26.1,loft,-23.1,2.8,1.1);
 platform(scene,levels.east);platform(scene,levels.gallery);
 ramp(scene,levels.eastRamp);ramp(scene,levels.westRamp);
 const bridge=group(scene,7,-1.25,-19.5);
 for(let i=0;i<13;i++)box(bridge,i%3===0?brass:limestone,(i-6)*.47,0,0,.451,.28,3.98);
 for(const side of [-1,1]){
  line(bridge,iron,V(-3.15,.87,side*1.93),V(3.15,.87,side*1.93),.066);
  for(let j=0;j<5;j++){
   const x=-2.90+j*1.45;line(bridge,iron,V(x,.08,side*1.93),V(x,.88,side*1.93),.063);
  }
 }
 const bridgeGlow=halo(scene,tex,0x99ffda,5,7,loft+.22,-19.5);
 const flora=['flower_yellowB','flower_purpleA','flower_redB','plant_bushDetailed','plant_flatTall'];
 gardenBeds.forEach((p,index)=>{
  const y=p.y??0,root=group(scene,p.x,y,p.z);
  cylinder(root,ledge,0,.23,0,p.r,.46,p.r*.95,12);
  cylinder(root,soil,0,.47,0,p.r*.89,.14,p.r*.91,12);
  const band=torus(root,brass,0,.51,0,p.r*.92,.042);band.rotation.x=-PI/2;
  for(let j=0;j<6;j++){
   const a=j*TAU/6+.30*index,r=.18+rnd()*.57;
   nature(flora[(index+j)%flora.length],p.x+Math.cos(a)*p.r*r,y+.52,p.z+Math.sin(a)*p.r*r,.79+rnd()*1.64,rnd()*TAU);
  }
  if(index%3===0){
   const spread=1.2+rnd()*.67;
   nature('plant_flatTall',p.x,y+.48,p.z,spread*1.6,rnd()*TAU);
   flower(root,-.5,.49,.45,pink,spread);
  }
 });
 for(let i=0;i<34;i++){
  const a=i*2.399,p=V(Math.sin(a)*(40+rnd()*38),-6-rnd()*3,Math.cos(a)*(40+rnd()*38));
  const mountain=mesh(scene,new T.ConeGeometry(5+rnd()*14,10+rnd()*18,5),mat(i%2?0x749e82:0x648c87),p.x,p.y,p.z);
  mountain.rotation.y=rnd()*TAU;
 }
 const tree=group(scene,places.tree.x,0,places.tree.z);
 cylinder(tree,ledge,0,.25,0,3.55,.52,3.48,30);
 cylinder(tree,soil,0,.55,0,3.18,.18,3.24,30);
 const ring=torus(tree,brass,0,.56,0,3.44,.094);ring.rotation.x=-PI/2;
 const trunk=group(tree,0,.6,0),bark=mat(0x714a36,.89),leaves=mat(0x56905b,.76);
 const blossoms=[];
 line(trunk,bark,V(0,0,0),V(-.42,5.3,.52),.39);
 for(let i=0;i<10;i++){
  const a=i*TAU/10,r=1.44+(i%4)*.52,top=3.1+(i%4)*.68;
  const end=V(Math.cos(a)*r,top,Math.sin(a)*r*.93);
  line(trunk,bark,V(-.14,1.45+i*.23,.19),end,.105+i%3*.025);
  const o=ball(trunk,leaves,end.x,end.y,end.z,.58+i%4*.15);
  o.scale.y*=.7;blossoms.push(flower(trunk,end.x,end.y-.26,end.z,i%2?pink:honey,1.2+i%4*.35));
 }
 const roots=Array.from({length:12},(_,i)=>{
  const a=i*TAU/12,x=Math.cos(a),z=Math.sin(a);
  return line(tree,honey,V(x*.43,.64,z*.43),V(x*3.05,.60,z*3.05),.046);
 });
 const coreGlow=halo(tree,tex,0xffd276,15,0,3.0,0);const coreLight=new T.PointLight(0xffc766,0,22,1.5);coreLight.position.set(0,3,0);tree.add(coreLight);
 const panel=group(scene,places.panel.x,.10,places.panel.z-1.35);
 cylinder(panel,iron,0,.30,0,.54,.60,.46,12);cylinder(panel,brass,0,.66,0,.46,.14,.42);
 ball(panel,honey,0,.91,0,.22);const panelGlow=halo(panel,tex,0xffdc8b,2.4,0,1,0);
 const flowerBed=group(scene,-19.6,0,-2.5);
 cylinder(flowerBed,ledge,0,.29,0,1.37,.62,1.37,16);cylinder(flowerBed,soil,0,.65,0,1.12,.13);
 const westFlowers=Array.from({length:15},(_,i)=>{
  const a=i*2.399,r=.13+i*.065;return flower(flowerBed,Math.cos(a)*r,.79,Math.sin(a)*r,i%2?pink:honey,.52+rnd()*.55);
 });
 const nursery=group(scene,potBench.x,0,potBench.z);
 box(nursery,iron,0,.62,0,2.48,1.23,1.82);box(nursery,limestone,0,1.31,0,2.84,.26,2.08);
 const trays=[],potClues=[];
 for(const [i,d] of [-1,1].entries()){
  cylinder(nursery,copper,d*.65,1.49,0,.35,.40,.53,12);
  cylinder(nursery,soil,d*.65,1.70,0,.45,.057);
  trays.push(flower(nursery,d*.65,1.72,0,d<0?pink:honey,.96));
  const socket=torus(nursery,lit(seeds[i].tint,.68),d*.65,1.74,0,.36,.044);socket.rotation.x=-PI/2;
  const ghost=mesh(nursery,seedG,new T.MeshBasicMaterial({color:seeds[i].tint,wireframe:true,transparent:true,opacity:.79}),d*.65,2.08,0);
  ghost.scale.set(.79,1.2,.79);potClues.push({socket,ghost});
 }
 const nurseryGlow=halo(nursery,tex,0xf2baff,3.8,0,2.45,0);
 const traysAhead=[[-7.95,18],[-10.2,16.37],[-13.3,17.12]].map(([x,z])=>{
  const cue=halo(scene,tex,0xddb0ff,1.37,x,.60,z);
  return cue;
 });
 const pods=seeds.map((p,i)=>{
  const g=group(scene,p.x,p.y+.35,p.z),m=i?pink:honey;
  const seed=mesh(g,seedG,m,0,.47,0);seed.scale.set(1.48,1.84,1.48);
  const glow=halo(g,tex,p.tint,4.2,0,.50,0);
  const trail=seedTrails[i].map(([x,z],j)=>{
   const anchor=group(scene,x,.24,z);
   const lamp=mesh(anchor,seedG,m,0,.21,0);lamp.scale.setScalar(.25+j*.085);
   return {anchor,glow:halo(anchor,tex,p.tint,1.30+j*.23,0,.31,0)};
  });
  return {g,seed,glow,trail};
 });
 const egg=group(scene,places.egg.x,loft,places.egg.z);
 cylinder(egg,ledge,0,.21,0,.87,.41,.81,8);
 const eggShell=mesh(egg,new T.OctahedronGeometry(.70),new T.MeshPhysicalMaterial({color:0xa9b9ff,metalness:.32,roughness:.16,clearcoat:1,iridescence:.72}),0,1.0,0);
 const eggHalo=halo(egg,tex,0xbda2ff,4.0,0,1.0,0);
 const prismGlints=prismTrail.map(([x,z],i)=>{
  const g=group(scene,x,loft+.105,z),dots=[];
  for(let j=0;j<3;j++){
   const tint=[0xf097dc,0xa1c3ff,0xb3ffad][(i+j)%3];
   const m=mesh(g,seedG,new T.MeshBasicMaterial({color:tint,toneMapped:false,transparent:true,opacity:.71,depthWrite:false}),(j-1)*.36,.12,(j-1)*.25);
   m.scale.set(.49,.12,.80);dots.push(m);
  }
  return {g,dots,glow:halo(g,tex,0xbd9cff,1.89,0,.29,0)};
 });
 nature('mushroom_tanGroup',25.75,loft,-20.7,1.5,1.02);
 const rainbow=[];
 for(let j=0;j<5;j++){
  const c=[0xf16d94,0xf3b95f,0xb9ee6e,0x66d7f3,0xbd8deb][j];
  const m=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.84,depthWrite:false,toneMapped:false});
  rainbow.push(mesh(egg,new T.TorusGeometry(2.05+j*.135,.045,8,52,PI),m,0,.66,-.38));
 }
 const device=mirrors.map((p,i)=>{
  const color=p.tint,base=group(scene,p.x,p.floor,p.z);
  cylinder(base,limestone,0,.13,0,1.17,.27,1.20,10);
  cylinder(base,iron,0,.57,0,.59,.82,.47,15);
  cylinder(base,brass,0,1.08,0,.43,.28,.37,18);
  cylinder(base,iron,0,1.50,0,.24,.66,.24,16);
  line(base,brass,V(0,1.72,0),V(0,p.y-p.floor-.11,0),.095);
  const diamond=ball(base,i?mint:honey,0,1.10,.69,.14);
  const baseRing=torus(base,lit(color),0,.267,0,1.09,.056);baseRing.rotation.x=-PI/2;
  const pivot=group(scene,p.x,p.y,p.z),glassFace=new T.MeshPhysicalMaterial({
   color:i===0?0xbde4de:0xadebe6,roughness:.14,metalness:.76,clearcoat:1,clearcoatRoughness:.085,side:T.DoubleSide,
   emissive:color,emissiveIntensity:.16
  });
  mesh(pivot,new T.CircleGeometry(.90,48),glassFace,0,0,.024);
  mesh(pivot,new T.CircleGeometry(.90,48),glassFace,0,0,-.024);
  const rim=torus(pivot,brass,0,0,0,.91,.115);rim.castShadow=true;
  torus(pivot,lit(color,.44),0,0,.08,.825,.034);
  torus(pivot,brass,0,0,-.08,.827,.036);
  for(const sign of [-1,1])ball(pivot,cream,sign*1.02,0,.05,.119);
  for(let a=0;a<9;a++){const th=a*TAU/9;ball(pivot,cream,Math.cos(th)*.92,Math.sin(th)*.92,.052,.063);}
  const glow=halo(scene,tex,color,4.35,p.x,p.y,p.z);
  return {pivot,diamond,glow,baseRing};
 });
 const fixedSource=group(scene,lightOrigin.x,lightOrigin.y,lightOrigin.z);
 torus(fixedSource,brass,0,0,0,1.13,.13);
 torus(fixedSource,honey,0,0,.025,.93,.08);
 ball(fixedSource,honey,0,0,0,.43);
 halo(fixedSource,tex,0xffd28a,8);line(scene,iron,V(lightOrigin.x,11,lightOrigin.z),V(lightOrigin.x,16.33,lightOrigin.z),.13);
 const receiver=(where,color,r)=>{
  const g=group(scene,where.x,where.y,where.z),light=lit(color,.46),pivot=group(g);
  torus(pivot,brass,0,0,0,r,.14);torus(pivot,light,0,0,.10,r-.16,.065);
  for(let i=0;i<6;i++){const a=i*TAU/6;ball(pivot,light,Math.cos(a)*r,Math.sin(a)*r,.044,.112);}
  const glow=halo(g,tex,color,4.8);return {g,pivot,glow,light};
 };
 const well=receiver(mirrors[0].to,0xffd07d,.93);
 line(scene,iron,V(-19.6,.74,-2.5),V(-19.6,2.43,-2.5),.145);
 const aperture=receiver(prism,0xa5ffe1,1.13);
 line(scene,iron,V(prism.x,0,prism.z),V(prism.x,prism.y-1.05,prism.z),.19);
 const crown=receiver(crownAt(0),0xa4f5ff,1.16),shades=[];
 for(let i=0;i<6;i++){
  const g=group(crown.pivot);g.rotation.z=i*TAU/6;
  const blade=box(g,brass,0,.39,.045,.61,1.06,.12);shades.push(blade);
 }
 const ticks=Array.from({length:7},(_,i)=>{
  const a=-.19+(i-3)*.285,m=ball(crown.pivot,lit(0xbaffc6,.99),Math.sin(a)*1.44,Math.cos(a)*1.44,.0,.091);
  return m;
 });
 const pillarAnchor=V(mirrors[2].to.x-.25,loft+.3,mirrors[2].to.z);
 const liftArm=mesh(scene,tubeG,iron);
 const incoming=[beam(scene,0xffdc91,.24,.119),beam(scene,0xffe9a3,.29,.111)];
 const beams=mirrors.map(p=>beam(scene,p.tint,.27,.17));
 const splashes=mirrors.map(m=>halo(scene,tex,m.tint,3.4));
 const robot=group(scene),frame=group(robot);frame.scale.setScalar(1.22);
 const chassis=mesh(frame,new T.CapsuleGeometry(.59,.50,8,26),copper,0,.59,.13);
 chassis.rotation.z=PI/2;chassis.scale.set(.83,.98,1.26);chassis.castShadow=chassis.receiveShadow=true;
 cylinder(frame,brass,0,.40,.0,.61,.16,.63,16);
 cylinder(frame,iron,0,.98,-.17,.35,.15,.31,19);
 const head=group(frame,0,1.14,-.27);
 const cap=mesh(head,new T.SphereGeometry(.53,29,20),cream,0,.08,0);cap.scale.set(1,.69,.88);cap.castShadow=true;
 const face=mesh(head,new T.SphereGeometry(.49,24,16),mat(0x153f40,.13,.46),0,.07,-.22);face.scale.set(.86,.51,.52);
 for(const x of [-.18,.18]){ball(head,mint,x,.114,-.437,.082);halo(head,tex,0x87ffbc,.55,x,.115,-.465);}
 line(head,brass,V(.28,.30,.18),V(.37,.79,.24),.024);ball(head,pink,.37,.81,.24,.09);
 const wheels=[];
 for(const side of [-1,1]){
  const rail=mesh(frame,new T.CapsuleGeometry(.198,.86,5,12),rubber,side*.64,.25,.13);
  rail.rotation.x=PI/2;rail.castShadow=true;
  for(const z of [-.29,.10,.53]){
   const g=group(frame,side*.66,.25,z);
   const wheel=cylinder(g,iron,side*.055,0,0,.203,.13,.203,19);wheel.rotation.z=PI/2;
   const cover=cylinder(g,brass,side*.126,0,0,.133,.045,.13,13);cover.rotation.z=PI/2;
   box(g,cream,side*.155,.048,0,.045,.16,.037);
   wheels.push(g);
  }
 }
 box(frame,iron,0,.79,.63,.62,.32,.28);
 line(frame,brass,V(-.31,.79,.77),V(.31,.79,.77),.031);
 const loadedSeeds=seeds.map((p,i)=>{
  const m=mesh(frame,seedG,lit(p.tint,.60),(i-.5)*.34,1.0,.70);
  m.scale.set(.62,.83,.62);return m;
 });
 const foot=mesh(scene,new T.PlaneGeometry(3.1,3.5).rotateX(-PI/2),new T.MeshBasicMaterial({map:tex,color:0x183b33,opacity:.32,transparent:true,depthWrite:false}));
 const pollen=Array.from({length:52},(_,i)=>{
  const m=ball(scene,i%3?pink:honey,0,0,0,.045+i%6*.012);
  const orbit=rnd()*TAU,height=rnd()*13+1,radius=2+rnd()*14;
  return {m,orbit,height,radius};
 });
 const motes=Array.from({length:17},(_,i)=>halo(scene,tex,i%2?0xebfc99:0xffebba,.57+i%3*.13));
 await Promise.all(pending);
 function update(s,camera,dt){
  const t=s.t;sky.position.copy(camera.position);
  const minZ=Math.min(camera.position.z,s.z)-1.7,maxZ=Math.max(camera.position.z,s.z)+1.2;
  const overhead=camera.position.y>12.9&&s.y>1.5;
  for(const {z,rib,infill} of roofSections){
   rib.visible=!overhead||z<minZ||z>maxZ;
   infill.visible=!overhead||z+8<minZ||z>maxZ;
  }
  robot.position.set(s.x,s.y,s.z);robot.rotation.y=-s.heading;
  frame.rotation.z=s.bank;head.rotation.y=.14*Math.sin(t*2.6)*(1-smooth(.3,4,s.speed));
  cap.position.y=.08+.015*Math.sin(t*4.7);wheels.forEach(g=>g.rotation.x+=dt*s.speed*4.8);
  foot.position.set(s.x,s.y+.02,s.z);
  const active=[true,true,s.done[1]],target=crownAt(t);
  const optics=mirrors.map((mirror,i)=>{
   const fixed=i===2&&s.done[2];
   return aimRay(i,fixed?angleTo(mirror,target):s.angles[i],t,fixed);
  });
  incoming.forEach((b,i)=>b.draw(lightOrigin,mirrors[i],true,s.adjust<0?.67:s.adjust===i?.46:.19));
  well.pivot.lookAt(pos(mirrors[0]));aperture.pivot.lookAt(pos(mirrors[1]));
  crown.g.position.set(target.x,target.y,target.z);
  crown.pivot.lookAt(pos(mirrors[2]));
  const window=crownWindow(t),apertureOpen=window.open||s.done[2];
  const shade=T.MathUtils.damp(shades[0].position.y,apertureOpen?1.12:.34,11,dt);
  shades.forEach(g=>{g.position.y=shade;g.scale.y=mix(1,.58,smooth(.34,1.12,shade));});
  crown.light.emissive.set(apertureOpen?0x8fffc2:0xff965f);
  crown.light.color.copy(crown.light.emissive);
  ticks.forEach((m,i)=>{
   m.visible=s.done[1]&&(s.adjust===2||!s.done[2]);
   const active=apertureOpen?i/7<window.remaining:i===Math.floor(t*4)%7;
   const tint=apertureOpen?0xacffc0:0xffb17f;
   m.material.color.set(tint);m.material.emissive.set(tint);m.material.emissiveIntensity=active?1.42:.07;
  });
  const edge=V(target.x-.16,target.y-.72,target.z),strut=edge.clone().sub(pillarAnchor);
  liftArm.position.copy(pillarAnchor).lerp(edge,.5);liftArm.scale.set(.11,strut.length(),.11);
  liftArm.quaternion.setFromUnitVectors(yAxis,strut.normalize());
  for(const [i,part] of device.entries()){
   const m=mirrors[i],ray=optics[i],from=i===2?mirrors[1]:lightOrigin;
   const incident=pos(m).sub(pos(from)).normalize(),out=pos(ray.dir);
   const normal=incident.sub(out).normalize();
   part.pivot.quaternion.setFromUnitVectors(zAxis,normal);
   part.glow.material.opacity=active[i]?(s.adjust===i?.80:.34)+.13*Math.sin(t*5+i):.10;
   part.diamond.visible=active[i];
   part.baseRing.visible=active[i];
   beams[i].draw(ray.from,ray.to,active[i],s.adjust===i?1:s.adjust>=0?.22:ray.hit?.80:.48);
   const splash=splashes[i];splash.visible=active[i]&&(s.adjust===i||ray.aligned);
   splash.position.set(ray.to.x,ray.to.y,ray.to.z);
   splash.material.opacity=ray.closed?.75:ray.hit?.83:.22;
   splash.material.color.set(ray.closed?0xff925e:m.tint);
  }
  well.glow.material.opacity=s.done[0]?.88:optics[0].hit?.69:.33;
  aperture.glow.material.opacity=s.done[1]?.65:optics[1].windowGood?.65:.25;
  crown.glow.material.color.set(apertureOpen?0xa1ffb7:0xffa365);
  crown.glow.material.opacity=s.done[2]?.77:apertureOpen?.59:.26;
  const age=t-s.mirrorAt[2],raise=s.done[2]?smooth(0,2.2,age):0;
  bridge.position.y=mix(-1.25,loft-.13,raise);
  bridgeGlow.material.opacity=s.done[2]?.45+.25*Math.sin(t*3.3):0;
  westFlowers.forEach((f,i)=>{
   const k=s.done[0]?smooth(i*.037,1.42+i*.037,t-s.mirrorAt[0]):0;
   f.visible=k>.002;f.scale.setScalar(k*(.65+(i%4)*.16));
  });
  const festival=s.endingAt<0?0:smooth(0,3.5,t-s.endingAt);
  roots.forEach((p,i)=>{p.visible=festival>(i+1)/25;});
  blossoms.forEach((p,i)=>{
   const k=smooth(i*.043,i*.043+.55,festival);p.visible=k>0;p.scale.setScalar(k*(1.4+i%4*.35));
  });
  coreGlow.material.opacity=.12+festival*.74;coreLight.intensity=festival*86;
  panelGlow.material.opacity=s.done[0]&&s.done[2]?.83:.14;
  trays.forEach((f,i)=>{
   f.visible=s.sideDone;f.rotation.y=t*.47+i;
  });
  nurseryGlow.material.opacity=s.sideDone?.82:s.seed.every(Boolean)?.77:.33+.14*Math.sin(t*3.5);
  potClues.forEach(({socket,ghost},i)=>{
   socket.visible=ghost.visible=!s.sideDone;ghost.rotation.y=t*.7+i;
   ghost.material.opacity=s.seed[i]?.46:.72;
  });
  traysAhead.forEach((p,i)=>{
   p.visible=s.phase==='play'&&!s.sideDone&&(!s.sideStarted||s.seed.every(Boolean));
   p.material.opacity=.49+.33*Math.sin(t*5.15-i*.85);
  });
  loadedSeeds.forEach((p,i)=>{p.visible=s.seed[i]&&!s.sideDone;});
  pods.forEach(({g,seed,glow,trail},i)=>{
   g.visible=!s.seed[i];g.position.y=seeds[i].y+.33+.17*Math.sin(t*3+i);
   seed.rotation.y=t*1.37+i;glow.material.opacity=.69+.23*Math.sin(t*4.4+i);
   trail.forEach(({anchor,glow:h},j)=>{
    anchor.visible=!s.seed[i]&&s.phase==='play'&&distance(s,anchor.position)<(s.sideStarted?18:13.5);
    anchor.position.y=.22+.11*Math.sin(t*3.1-j);
    h.material.opacity=.49+.33*Math.sin(t*5.2-j*.86);
   });
  });
  const eggAge=s.eggAt<0?-1:t-s.eggAt;eggShell.rotation.y=.67*t;eggShell.position.y=1+.18*Math.sin(t*2.2);
  eggHalo.material.opacity=.45+.21*Math.sin(t*3)+(eggAge>=0?.20:0);
  prismGlints.forEach(({g,dots,glow},i)=>{
   g.visible=eggAge<0&&s.y>3.6&&distance(s,g.position)<16.5;
   glow.material.opacity=.45+.37*Math.sin(t*4.8-i*.94);
   dots.forEach((p,j)=>{p.material.opacity=.57+.34*Math.sin(t*6.2-i*1.2-j*.39);p.rotation.y=t*.6+i*.43;});
  });
  rainbow.forEach((m,i)=>{
   m.visible=eggAge>=0&&eggAge<8;if(!m.visible)return;
   m.rotation.y=-.26+eggAge*.22;m.material.opacity=smooth(0,.9,eggAge)*(1-smooth(5.5,8,eggAge))*.91;
   m.scale.setScalar(.7+smooth(0,2.2,eggAge)*.40+i*.009);
  });
  pollen.forEach(({m,orbit,height,radius},i)=>{
   m.visible=festival>.06||(s.sideDone&&i<12);if(!m.visible)return;
   const a=orbit+t*(.20+i%5*.027),spread=festival?radius*(.32+festival*.68):radius*.25,centre=festival?places.tree:places.nursery;
   m.position.set(centre.x+Math.cos(a)*spread,1.4+(height+t*.72)%13,centre.z+Math.sin(a)*spread);
  });
  motes.forEach((p,i)=>{
   const a=i*2.399+t*.17,r=2+i*.44;
   p.position.set(-2+Math.cos(a)*r,1.2+(i*.77+t*.37)%10,5+Math.sin(a)*r*1.48);
   p.material.opacity=.31+.29*Math.sin(t*2.3-i);
  });
 }
 return {scene,update};
}
