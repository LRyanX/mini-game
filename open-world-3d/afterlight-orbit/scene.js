import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from './lighting.js';
import {orbitalSky} from './orbital-sky.js';
import {fields,fieldPoints,icePoints,mirrorTarget,passNormal,probeDock,probeOrbit} from './exploration.js';
import {archive,cargo,hazards,hoops,refuge,sectors,service,start,stowaway} from './flight-data.js';

export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const from=p=>vec(...p);
const tau=Math.PI*2;
const metal=(color,roughness=.42,metalness=.57)=>new T.MeshStandardMaterial({color,metalness,roughness});
const light=(color,intensity=1.6)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.36});
const hull=metal(0xc6c9dc,.34,.53),steel=metal(0x293954,.42,.67),orange=metal(0xef8552,.36,.36);
const teal=light(0x73ecff),gold=light(0xffae68),violet=light(0xeaa1ff),leaf=metal(0xa7ffaf,.48,.14);
const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,20,13);
function group(parent,p=[0,0,0]){
 const g=new T.Group();g.position.set(...p);parent.add(g);return g;
}
function mesh(parent,geometry,material,p=[0,0,0]){
 const node=new T.Mesh(geometry,material);node.position.set(...p);parent.add(node);return node;
}
function box(parent,p,size,material){
 const node=mesh(parent,boxGeo,material,p);node.scale.set(...size);return node;
}
function ring(parent,r,w,material,p=[0,0,0],arc=tau){
 return mesh(parent,new T.TorusGeometry(r,w,8,Math.max(18,Math.ceil(16*r)),arc),material,p);
}
function ball(parent,r,material,p=[0,0,0]){
 const node=mesh(parent,sphereGeo,material,p);node.scale.setScalar(r);return node;
}
function bar(parent,a,b,r,material){
 const start=from(a),delta=from(b).sub(start);
 const beam=mesh(parent,new T.CylinderGeometry(r,r,delta.length(),8),material,start.addScaledVector(delta,.5).toArray());
 beam.quaternion.setFromUnitVectors(vec(0,1,0),delta.normalize());return beam;
}
function random(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function spriteTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,31);
 [[0,.85],[.15,.47],[.4,.17],[1,0]].forEach(([t,a])=>g.addColorStop(t,`rgba(255,255,255,${a})`));
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}
function glimmer(parent,texture,color,size,p=[0,0,0]){
 const node=new T.Sprite(new T.SpriteMaterial({map:texture,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.7}));
 node.position.set(...p);node.scale.set(size,size,1);parent.add(node);return node;
}
function modelLoader(){
 const loader=new GLTFLoader(),cache=new Map();
 async function model(name){
  if(!cache.has(name))cache.set(name,loader.loadAsync(`./assets/${name}.glb`).then(({scene})=>scene));
  return (await cache.get(name)).clone(true);
 }
 return async (parent,name,size,{style='default',spin=0,radius=false}={})=>{
  const obj=await model(name),bounds=new T.Box3().setFromObject(obj),s=bounds.getSize(vec());
  const center=bounds.getCenter(vec());
  const scale=size/(radius?bounds.getBoundingSphere(new T.Sphere()).radius:Math.max(s.x,s.y,s.z));
  const pivot=group(parent),placement=group(pivot);
  pivot.scale.setScalar(scale);pivot.rotation.y=spin;placement.position.copy(center).negate();placement.add(obj);
  obj.traverse(node=>{
   if(!node.isMesh)return;
   node.material=node.material.clone();
   node.material.roughness=style==='rock'?.88:style==='ice'?.38:.46;
   node.material.metalness=style==='rock'?.12:.42;
   if(style==='rock')node.material.color.set(0x796f86);
   if(style==='ice')node.material.color.lerp(new T.Color(0x77bee3),.33);
   if(style==='ship')node.material.color.lerp(new T.Color(0xffdfb5),.13);
  });
  return pivot;
 };
}
function lighting(renderer,scene){
 const generator=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
 const environment=generator.fromScene(room,.05);room.dispose();generator.dispose();
 scene.environment=environment.texture;scene.environmentIntensity=.57;
 scene.add(new T.HemisphereLight(0xdad7ff,0x29214e,1.53));
 const key=new T.DirectionalLight(0xffd1a6,2.72);key.position.set(-32,29,28);scene.add(key);
 const rim=new T.DirectionalLight(0x8f9dff,2.12);rim.position.set(28,4,-30);scene.add(rim);
 const front=new T.DirectionalLight(0x9eedff,.87);front.position.set(3,-12,27);scene.add(front);
}
function makeStation(scene,glow,place,pending){
 const station=group(scene);
 const core=mesh(station,new T.CylinderGeometry(2.58,2.85,4.1,12),hull);
 for(const y of [-1.96,-.8,.9,2.02])mesh(station,new T.CylinderGeometry(2.91,2.91,.18,12),steel,[0,y,0]);
 const shell=ring(station,4.1,.15,orange,[0,-1,0]);shell.rotation.x=Math.PI/2;
 const mainRing=ring(station,5.72,.25,steel,[0,-.68,0]);mainRing.rotation.x=Math.PI/2;
 const surface=ring(station,5.75,.14,hull,[0,-.40,0]);surface.rotation.x=Math.PI/2;
 const lampRing=ring(station,5.75,.047,gold,[0,-.22,0]);lampRing.rotation.x=Math.PI/2;
 const rails=[ring(station,5.94,.036,hull,[0,-.92,0]),ring(station,5.42,.026,orange,[0,-.92,0])];
 rails.forEach(r=>r.rotation.x=Math.PI/2);
 const beacons=[],bodies=[];
 for(let i=0;i<24;i++){
  const a=i*tau/24,x=Math.cos(a),z=Math.sin(a);
  beacons.push(box(station,[x*5.72,-.27,z*5.72],[.21,.14,.21],i%4===0?teal:gold));
  if(i%3===0){
   bar(station,[x*2.8,-1.5,z*2.8],[x*5.68,-.70,z*5.68],.16,hull);
   const module=group(station,[x*3.34,-.9,z*3.34]);module.rotation.y=-a;
   pending.push(place(module,'corridor-window',1.98));
   box(station,[x*3.15,-1.25,z*3.15],[.52,.47,.36],steel);
  }
  bodies.push({center:vec(x*5.73,-.70,z*5.73),radius:.79});
 }
 const greenery=group(station,[0,3.55,0]);
 mesh(greenery,new T.CylinderGeometry(2.55,2.7,.72,16),orange,[0,-.31,0]);
 ring(greenery,2.36,.11,hull,[0,.05,0]).rotation.x=Math.PI/2;
 const glass=new T.MeshPhysicalMaterial({color:0x8ddcff,metalness:.14,roughness:.14,transparent:true,opacity:.33,depthWrite:false,side:T.DoubleSide,emissive:0x56dfbb,emissiveIntensity:0});
 const dome=mesh(greenery,new T.SphereGeometry(2.52,30,20,0,tau,0,Math.PI/2),glass);
 const gardenLight=glimmer(greenery,glow,0x93ffc4,7.7,[0,1,0]);gardenLight.material.opacity=.2;
 const flowers=[];
 for(let i=0;i<14;i++){
  const a=i*2.39,r=1.99*Math.sqrt(i/14),plant=group(greenery,[Math.cos(a)*r,0,Math.sin(a)*r]);
  const top=.42+(i%6)*.13;
  bar(plant,[0,0,0],[.08,top,0],.042,leaf);
  const blossom=ball(plant,.18,i%4===0?gold:i%3===0?violet:teal,[.08,top,0]);blossom.scale.y=.10;
  flowers.push(plant);
 }
 const upper=group(station,[-4.0,3.3,1.2]);
 const dish=group(upper);
 pending.push(place(dish,'satellitedish-detailed',3.35));
 bar(station,[-2.1,1.5,.5],upper.position.toArray(),.26,steel);
 const dishLamp=glimmer(dish,glow,0x8cefff,3.7,[0,1,0]);
 const radioRings=Array.from({length:3},()=>ring(upper,1,.031,teal,[0,1.35,.2]));
 const sails=Array.from({length:2},(_,i)=>{
  const sign=i?1:-1,g=group(station,[sign*3.53,-1.6,0]);
  for(let j=0;j<6;j++){
   const panel=group(g,[sign*(.98+j*.76),0,0]);
   box(panel,[0,0,0],[.7,.08,1.85],hull);
   box(panel,[0,.055,0],[.61,.027,1.78],metal(0x5a61aa,.28,.7));
   for(let line=-1;line<=1;line++)box(panel,[0,.074,line*.49],[.59,.02,.033],steel);
  }
  return g;
 });
 const coreGlow=glimmer(station,glow,0xffbc7a,11,[0,0,0]);
 return {core,dome,lampRing,beacons,bodies,flowers,gardenLight,dish,dishLamp,radioRings,sails,coreGlow};
}
function makeRefuge(scene,glow,place,pending){
 const red=light(0xff746e),green=light(0x99ffc4,1.8);
 const rescueRed=metal(0xe65558,.36,.38);
 const capsule=group(scene,refuge.ship);
 pending.push(place(capsule,'craft-cargob',3.05,{style:'ship',spin:Math.PI}));
 for(const side of [-1,1]){
  box(capsule,[side*.89,.13,.18],[.18,.38,1.26],rescueRed);
  box(capsule,[side*.98,.25,.18],[.038,.14,.68],hull);
 }
 const canopy=ball(capsule,.45,metal(0x5f98aa,.21,.58),[0,.43,-.36]);
 canopy.scale.set(1,.51,1.17);
 box(capsule,[0,.59,.28],[.79,.12,.70],hull);
 box(capsule,[0,.66,.27],[.15,.021,.51],rescueRed);
 box(capsule,[0,.66,.27],[.51,.021,.15],rescueRed);
 const beacon=ball(capsule,.20,red,[0,.92,.29]);
 const distress=glimmer(capsule,glow,0xff6d61,4.65,[0,.91,.29]);
 const engines=[-.52,.52].map(x=>glimmer(capsule,glow,0x99edff,3.15,[x,-.09,1.11]));
 const flares=Array.from({length:4},()=>ball(capsule,.07,red));
 const receiver=group(scene,refuge.berth);
 const trusses=[-1,1].map(sign=>{
  const frame=group(receiver,[sign*1.32,-1.0,-.22]);
  bar(frame,[0,0,-1],[0,0,2.72],.105,hull);
  bar(frame,[0,-.31,-1],[0,0,2.42],.070,orange);
  for(let i=0;i<4;i++)box(frame,[0,.11,i*.81-.53],[.27,.085,.105],gold);
  return frame;
 });
 const guideLight=ring(receiver,1.92,.037,teal,[0,.12,.66],Math.PI*1.45);
 const energyRuns=[
  [cargo[0].dock,[0,-.15,8],[-2.1,1.1,6.6],refuge.berth],
  [cargo[1].dock,[-6.2,6.45,5],[-4.0,4.3,1.5]],
  [cargo[2].dock,[6.7,-2.7,3.1],[4.1,1.7,2],[2.45,3.85,1.32],[1.15,5.4,4.4],refuge.oxygen]
 ].map((points,i)=>{
  const color=new T.Color(cargo[i].color),mat=light(color,.9);
  const parts=points.slice(1).map((point,j)=>bar(scene,points[j],point,.044,mat));
  const flow=new T.CatmullRomCurve3(points.map(from));
  const lights=Array.from({length:5},()=>ball(scene,.074,mat));
  return {parts,flow,lights};
 });
 const greenhouse=[-1,1].map(sign=>{
  const panel=group(scene,[sign*2.36,3.59,.42]);
  box(panel,[sign*.92,0,0],[2.0,.28,1.28],steel);
  box(panel,[sign*.92,.16,0],[1.92,.11,1.13],metal(0x86b27d,.35,.27));
  for(let i=0;i<6;i++){
   const x=sign*(.39+i%3*.48),z=i<3?.33:-.33;
   bar(panel,[x,.15,z],[x,.48,z],.036,leaf);
   const sprout=ball(panel,.17,i%3===1?green:leaf,[x,.48,z]);sprout.scale.set(.19,.11,.17);
  }
  return {panel,sign};
 });
 const gate=group(scene,refuge.airlock);
 ring(gate,2.21,.126,hull);ring(gate,2.07,.055,steel);
 const liveRim=ring(gate,2.08,.041,green);
 const seal=group(gate,[0,0,-.05]);
 for(let i=0;i<6;i++){
  const r=group(seal);r.rotation.z=i*Math.PI/3;
  box(r,[0,.75,0],[.94,1.38,.13],steel);box(r,[0,1.45,.08],[.47,.17,.076],red);
 }
 const petals=[-1,1].map(sign=>box(gate,[sign*1.26,0,-.02],[.46,2.15,.18],orange));
 const portal=group(scene,refuge.oxygen);
 ring(portal,1.18,.096,hull);const valve=ring(portal,.88,.075,green);
 const oxygenBeacon=glimmer(portal,glow,0x93ffc2,4.7);
 const supplyLine=bar(scene,refuge.oxygen,refuge.berth,.057,green);
 const transferPath=new T.CatmullRomCurve3([from(refuge.oxygen),vec(-2.56,5.7,6.65),from(refuge.berth)]);
 const bubbles=Array.from({length:8},()=>ball(scene,.121,green));
 const lanes=[
  [[-3.9,7.0,6.5],[-7.6,9.1,2.2],[-13.4,11.4,-3],[-16.8,11.6,-8.4],cargo[1].from],
  [[4.2,-2.7,6.6],[8.2,-5.6,2.6],[11.8,-10.4,-1.6],[16.5,-11.2,-9.0],cargo[2].from]
 ].map((p,i)=>{
  const color=new T.Color(cargo[i+1].color);
  const course=new T.CatmullRomCurve3(p.map(from));
  const glowColor=new T.MeshBasicMaterial({color,toneMapped:false});
  const pathMaterial=new T.MeshBasicMaterial({color,transparent:true,opacity:.33,depthWrite:false,toneMapped:false});
  const stripe=mesh(scene,new T.TubeGeometry(course,39,.033,5,false),pathMaterial);
  const dots=Array.from({length:7},()=>ball(scene,.115,glowColor));
  const lamp=glimmer(scene,glow,color,4.4,p[0]);
  return {course,dots,lamp,stripe};
 });
 const hullSafety={center:from(refuge.ship),radius:1.48,enabled:true};
 const gateSafety={center:from(refuge.airlock),radius:1.81,enabled:true};
 const lastCapsule=from(refuge.ship),motion=vec();
 function update(time,dt,flight){
  const state=flight.rescue,player=flight.player.pos;
  capsule.position.copy(state.position);
  hullSafety.center.copy(state.position);
  vaultGate(state,player,time);
  motion.copy(state.position).sub(lastCapsule);
  const moving=state.phase==='approaching'||state.phase==='docking'||state.phase==='departing';
  if(moving&&motion.lengthSq()>1e-5){
   const angle=Math.atan2(-motion.x,-motion.z)-capsule.rotation.y;
   capsule.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*3.6));
  }else if(state.phase==='adrift')capsule.rotation.y=.48+Math.sin(time*.8)*.11;
  lastCapsule.copy(state.position);
  const safe=state.phase==='berthed'||flight.lightOn;
  capsule.rotation.z=moving?Math.sin(time*2)*.12:safe?0:Math.sin(time*1.8)*.16-.14;
  beacon.material=safe?green:state.signal>.8?teal:red;
  distress.material.color.set(safe?0x9cffbd:state.signal>.8?0x89eaff:0xff8d6c);
  distress.material.opacity=safe?.62:.57+Math.sin(time*(moving?6:4.9))*.32;
  engines.forEach(engine=>{engine.visible=moving;engine.material.opacity=.32+Math.sin(time*20)*.13;});
  flares.forEach((spark,i)=>{
   const t=(time*1.65+i*.22)%1;
   spark.visible=state.phase==='adrift'&&t<.62;
   spark.position.set(.65+t*.84,.11+Math.sin(i*1.85)*t*.42,1.0+t*.82);
   spark.scale.setScalar((1-t)*.066);
  });
  trusses.forEach((t,i)=>{t.rotation.x=(1-state.power)*(i?1.20:-1.20);t.position.y=-1+(1-state.power)*.52;});
  guideLight.visible=state.power>.13;guideLight.rotation.z=.2+time*.22;
  energyRuns.forEach(({parts,flow,lights},i)=>{
   const amount=i===0?state.power:i===1?state.signal:state.plants;
   parts.forEach((part,j)=>{part.visible=amount>(j+.05)/parts.length;});
   lights.forEach((item,j)=>{
    const t=(time*.53+j/lights.length)%1;
    item.visible=t<amount; if(item.visible)flow.getPointAt(t,item.position);
   });
  });
  greenhouse.forEach(({panel,sign})=>{panel.rotation.z=sign*(1-state.plants)*1.39;panel.visible=state.plants>.03;});
  lanes.forEach(({course,dots,lamp,stripe},i)=>{
   const visible=flight.phase==='play'&&flight.pods[0].done&&!flight.pods[i+1].done&&flight.tow!==i+1&&player.length()<45;
   lamp.visible=visible;lamp.material.opacity=.41+Math.sin(time*3+i)*.19;
   stripe.visible=visible;
   dots.forEach((dot,j)=>{
    dot.visible=visible;
    if(visible){course.getPointAt((time*.33+j/dots.length)%1,dot.position);dot.scale.setScalar(.105+Math.sin(time*4+j)*.024);}
   });
  });
  supplyLine.visible=flight.lightOn;
  bubbles.forEach((bubble,j)=>{bubble.visible=flight.lightOn;if(bubble.visible)transferPath.getPointAt((time*.67+j/bubbles.length)%1,bubble.position);});
 }
 function vaultGate(state,player,time){
  gate.visible=player.distanceTo(gate.position)<5.8||state.airlock>.1;
  gateSafety.enabled=state.airlock<.86;
  seal.visible=gateSafety.enabled;
  seal.scale.setScalar(Math.max(.05,1-state.airlock));seal.rotation.z=state.airlock*1.85;
  petals.forEach((panel,i)=>{panel.position.x=(i?1:-1)*(1.26+state.airlock*1.16);});
  liveRim.visible=state.airlock>.13;
  liveRim.scale.setScalar(state.entered?1:.99+Math.sin(time*6)*.025);
  portal.visible=state.entered||state.airlock>.83;
  valve.rotation.z=time*.62;
  oxygenBeacon.material.opacity=state.entered?.88:.22;
 }
 return {update,bodies:[hullSafety,gateSafety]};
}
function targets(scene,glow,place,pending){
 return cargo.map((spec,i)=>{
  const color=new T.Color(spec.color),lamp=light(color);
  const buoy=group(scene,spec.from),pod=group(buoy);
  const models=['machine-generator','craft-cargob','hangar-roundglass'];
  pending.push(place(pod,models[i],spec.size,{style:'ship',spin:i===1?Math.PI*.55:0}));
  const outlines=Array.from({length:2},(_,n)=>ring(pod,spec.size*(.57+n*.112),.017,lamp));
  outlines[0].rotation.x=Math.PI/2;outlines[1].rotation.y=Math.PI/2;
  const buoyGlow=glimmer(buoy,glow,color,3.75);
  const returnRim=ring(buoy,spec.size*1.06,.033,lamp);returnRim.rotation.x=Math.PI/2;returnRim.visible=false;
  const berth=group(scene,spec.dock);
  const trim=ring(berth,2.5,.11,hull,[0,0,-.37],tau*.83);trim.rotation.z=-.1;
  ring(berth,2.38,.038,lamp,[0,0,-.29],tau*.80).rotation.z=-.1;
  const focus=ring(berth,1.88,.026,lamp,[0,0,-.36]);
  const jaws=[];
  for(let j=0;j<6;j++){
   const a=j*tau/6;
   const jaw=group(berth,[Math.cos(a)*2.51,Math.sin(a)*2.51,-.31]);jaw.rotation.z=a;
   box(jaw,[0,0,0],[.34,.27,.57],steel);
   box(jaw,[.17,0,.22],[.07,.13,.21],lamp);
   jaws.push(jaw);
  }
  const soft=glimmer(berth,glow,color,8.5,[0,0,-.48]);soft.material.opacity=.24;
  return {buoy,pod,outlines,buoyGlow,returnRim,berth,focus,soft,jaws};
 });
}
function obstacles(scene,place,pending){
 const rand=random(42),out=[];
 hazards.filter(h=>h.type!=='station').forEach((config,i)=>{
  const root=group(scene,config.p);
  const rotation=rand()*tau;
  root.rotation.set(rand()*.8,rotation,rand()*.9);
  root.scale.set(...config.stretch);
  pending.push(place(root,config.model,config.radius,{style:config.type==='ice'?'ice':'rock',radius:true,spin:i*.41}));
  out.push(root);
 });
 for(let i=0;i<8;i++){
  const theta=i*2.399,rr=164+rand()*38;
  const root=group(scene,[Math.cos(theta)*rr,(rand()-.45)*100,Math.sin(theta)*rr]);
  root.rotation.set(rand()*tau,rand()*tau,rand()*tau);
  pending.push(place(root,i%3?'meteor':'meteor-detailed',1.3+rand()*8.5,{style:'rock',radius:true}));
 }
 const localPoints=[];
 for(let i=0;i<227;i++){
  const a=rand()*tau,r=17+rand()*131;
  localPoints.push(Math.cos(a)*r,(rand()-.49)*82,Math.sin(a)*r-4);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(localPoints,3));
 const motes=new T.Points(geo,new T.PointsMaterial({color:0xb5b7eb,size:.062,transparent:true,opacity:.22}));
 scene.add(motes);
 return motes;
}
function makeOutposts(scene,glow,place,pending){
 return sectors.map((spec,i)=>{
  const root=group(scene,spec.center),detail=group(root),signal=group(scene,spec.p);
  const luminous=light(spec.color,1.4);
  const facing=i===2?.63:0;
  root.rotation.y=facing;
  const platform=mesh(root,new T.CylinderGeometry(i===0?3.08:3.55,3.62,.83,10),steel,[0,-1.6,0]);
  ring(root,3.51,.095,hull,[0,-1.19,0]).rotation.x=Math.PI/2;
  const marker=ring(signal,1.22,.054,luminous);
  signal.rotation.x=-.24;
  const glowMark=glimmer(signal,glow,spec.color,4.7);
  const model=(parent,asset,p,size,spin=0)=>pending.push(place(group(parent,p),'station-'+asset,size,{spin}));
  const electronics=group(root,[0,.52,0]),moving=group(root),secondary=[];
  if(i===0){
   model(detail,'floor-detail',[0,-1.08,0],5.4);
   model(detail,'computer-system',[-1.48,-.30,1.2],1.6);
   model(detail,'pipe-ring-colored',[0,.24,1.48],2.6);
   model(detail,'structure-barrier-high',[2.38,-.34,0],2.45,Math.PI/2);
   bar(root,[0,-.65,0],[0,3.25,0],.26,hull);
   electronics.position.set(0,3.02,0);
   pending.push(place(electronics,'satellitedish-detailed',4.30));
   for(let j=0;j<3;j++){
    const pivot=group(moving,[0,.04,0]);pivot.rotation.y=j*Math.PI*2/3;const leaf=group(pivot);
    bar(leaf,[1.42,0,0],[4.35,0,0],.13,hull);
    box(leaf,[3.32,.08,0],[1.92,.14,1.03],metal(0x526ca1,.28,.64));
    for(const sign of [-1,1])box(leaf,[3.32,.17,sign*.48],[1.92,.042,.051],luminous);
    secondary.push(leaf);
   }
  }else if(i===1){
   model(detail,'floor-panel-end',[-.74,-1.00,1.35],3.8);
   model(detail,'container-tall',[1.97,0,-.74],2.12);
   model(detail,'door-double',[0,1.06,-1.73],2.9);
   model(detail,'wall-corner-round',[-1.88,.12,-1.39],2.85,.9);
   bar(root,[-2.32,-1.38,0],[-2.32,1.56,0],.19,hull);
   moving.position.set(-2.32,1.56,0);
   bar(moving,[0,0,0],[.34,.54,2.60],.14,orange);
   ball(moving,.23,teal,[.34,.54,2.55]);
   const mineral=mesh(electronics,new T.OctahedronGeometry(.6,0),new T.MeshPhysicalMaterial({color:0x90f2ff,metalness:.33,roughness:.18,emissive:0x67d4ff,emissiveIntensity:.40}));
   mineral.position.z=1.8;mineral.scale.set(.71,1.12,.78);
   secondary.push(mineral);
  }else{
   model(detail,'balcony-rail',[0,-.44,2.37],3.9);
   model(detail,'wall-window',[0,.08,-1.61],3.29);
   model(detail,'computer-system',[1.45,-.42,.95],1.48,.45);
   for(let j=0;j<3;j++){
    const arc=ring(moving,2.76-j*.70,.085,j===2?luminous:hull,[0,1.14,0],Math.PI*1.83);
    arc.rotation.set(.2+j*.61,j*.71,.25+j*.61);secondary.push(arc);
   }
   ball(electronics,.64,new T.MeshPhysicalMaterial({color:0x7e79df,metalness:.5,roughness:.18,clearcoat:.9}),[0,.58,0]);
  }
  return {root,detail,signal,glowMark,marker,electronics,moving,secondary,platform};
 });
}
function makeFlightFields(scene,glow,place,pending){
 const [pass,ice,probe,mirror]=fields;
 const quiet=metal(0x6a7b91,.48,.58),soft=metal(0x927cad,.36,.58);
 const blueGlow=light(0x80e7ff,1.4),amberGlow=light(0xffb873,1.23),pinkGlow=light(0xebaaff,1.55);
 const passage=group(scene,pass.p);
 passage.quaternion.setFromUnitVectors(vec(0,0,1),passNormal);
 passage.updateMatrixWorld(true);
 const passRim=ring(passage,2.62,.13,quiet);ring(passage,2.48,.043,amberGlow);
 const movingRocks=[-1,1].map(sign=>{
  const pivot=group(passage,[sign*.9,0,0]);
  pending.push(place(pivot,'meteor-detailed',1.23,{style:'rock',radius:true,spin:sign*.31}));
  box(pivot,[0,.26,.97],[.32,.15,.075],amberGlow);
  return {pivot,sign,body:{center:vec(),radius:1.02,velocity:vec()}};
 });
 const bodies=movingRocks.map(rock=>rock.body);
 for(const sign of [-1,1]){
  const rock=group(passage,[sign*4.44,.19,-1.28]);
  pending.push(place(rock,'meteor',2.11,{style:'rock',radius:true,spin:sign*.62}));
  const center=passage.localToWorld(rock.position.clone());
  bodies.push({center,radius:2.04});
 }
 const passageLine=new T.CatmullRomCurve3([fieldPoints[0].clone(),vec(-43,7.5,-33),vec(-50,10,-40),vec(-60,15,-44)]);
 const trail=Array.from({length:5},()=>ball(scene,.12,amberGlow));
 const iceNodes=icePoints.map((point,i)=>{
  const root=group(scene,point.toArray());
  const core=mesh(root,new T.IcosahedronGeometry(.79,0),new T.MeshPhysicalMaterial({color:0x92eeff,metalness:.28,roughness:.19,emissive:0x4fb6fd,emissiveIntensity:.42}));
  const shell=ring(root,1.28,.038,blueGlow);shell.rotation.x=Math.PI/2;
  const meter=ring(root,1.47,.064,blueGlow);meter.rotation.x=Math.PI/2;
  const haze=glimmer(root,glow,ice.color,6.8);
  const rock=group(root,[i%2===0?2.9:-3.4,-1.81,1.1]);
  pending.push(place(rock,'rock-crystalslargea',1.75,{style:'ice',radius:true,spin:i*.51}));
  bodies.push({center:point.clone().add(rock.position),radius:1.65});
  return {root,core,shell,meter,haze};
 });
 const coldBelt=group(scene,ice.p);
 const flecks=[],rand=random(223);
 for(let i=0;i<309;i++){
  const t=rand()*2-1,a=rand()*tau,r=rand()**.71*(1.2+6.3*(1-t*t));
  flecks.push(t*16+Math.sin(a)*r,Math.cos(a)*r*.48+Math.sin(t*2.1)*2.4,
   -t*13+Math.sin(a)*r*.84);
 }
 const beltGeometry=new T.BufferGeometry();beltGeometry.setAttribute('position',new T.Float32BufferAttribute(flecks,3));
 coldBelt.add(new T.Points(beltGeometry,new T.PointsMaterial({color:0xabeaff,size:.081,transparent:true,opacity:.59,depthWrite:false})));
 [[-3.3,-7,3.5,2.92],[6.1,-7.1,-6.5,2.48],[15.7,-8.1,-13.6,3.6],[-12.5,-3.8,8.1,2.75]].forEach(([x,y,z,size],i)=>{
  const crystal=group(coldBelt,[x,y,z]);
  pending.push(place(crystal,i%2?'meteor-detailed':'rock-crystalslargea',size,{style:'ice',radius:true,spin:.84+i*.6}));
  bodies.push({center:fieldPoints[1].clone().add(vec(x,y,z)),radius:size*.90});
 });
 const cache=group(scene,[55,-15,-48]);
 const cistern=mesh(cache,new T.CylinderGeometry(.73,.8,1.74,14),soft);
 const filled=mesh(cache,new T.CylinderGeometry(.66,.66,1.52,14),blueGlow,[0,-.74,0]);
 ring(cache,.8,.06,quiet,[0,.82,0]).rotation.x=Math.PI/2;
 ring(cache,.8,.06,quiet,[0,-.82,0]).rotation.x=Math.PI/2;
 const receiver=group(scene,probeDock.toArray());
 pending.push(place(receiver,'station-floor-detail',3.25));
 const workshop=group(receiver,[-4.0,-1.55,-.73]);
 pending.push(place(workshop,'craft-cargob',4.6,{style:'ship',spin:.48}));
 bodies.push({center:probeDock.clone().add(workshop.position),radius:1.9});
 for(const side of [-1,1]){
  bar(receiver,[side*1.35,-.16,-1.38],[side*1.35,-.16,1.38],.11,quiet);
  box(receiver,[side*1.40,-.05,1.02],[.15,.18,.28],amberGlow);
  bar(receiver,[side*1.41,-.36,-1.19],[side*1.41,1.21,-1.0],.14,quiet);
  bar(receiver,[side*1.41,1.21,-1],[side*.9,1.78,-.48],.085,amberGlow);
 }
 const receiverLamp=glimmer(receiver,glow,probe.color,5.9,[0,1,0]);
 const drone=group(scene,probe.p);
 pending.push(place(drone,'satellitedish-detailed',1.78,{style:'ship'}));
 box(drone,[0,-.44,.05],[1.35,.14,.87],quiet);
 box(drone,[.63,-.27,0],[.11,.08,.70],amberGlow);
 const droneLamp=glimmer(drone,glow,probe.color,4.8,[0,.55,.16]);
 const probeTrail=Array.from({length:5},(_,i)=>ball(scene,.116-i*.012,amberGlow));
 const mirrorBase=group(scene,[mirror.p[0],mirror.p[1]-1.93,mirror.p[2]+.75]);
 pending.push(place(mirrorBase,'station-wall-window',2.75,{spin:.78}));
 box(mirrorBase,[0,-.78,0],[3.5,.40,2.35],quiet);
 const mirrorHalo=ring(scene,1.32,.052,pinkGlow,mirror.p);mirrorHalo.rotation.x=Math.PI/2;
 const collector=group(scene,mirrorTarget.toArray());
 const lens=ball(collector,1.35,metal(0xa786d5,.19,.63));lens.scale.z=.15;
 ring(collector,1.45,.10,hull);
 const receiverGlow=glimmer(collector,glow,mirror.color,8.5);
 const shine=new T.MeshBasicMaterial({color:mirror.color,transparent:true,opacity:.82,depthWrite:false,toneMapped:false});
 const beam=bar(scene,mirror.p,mirrorTarget.toArray(),.072,shine);
 const reflected=bar(scene,mirrorTarget.toArray(),[54,24,42],.052,
  new T.MeshBasicMaterial({color:mirror.color,transparent:true,opacity:.46,depthWrite:false,toneMapped:false}));
 const sparks=Array.from({length:6},()=>ball(scene,.094,pinkGlow));
 const longBeacons=fields.map((spec,i)=>glimmer(scene,glow,spec.color,5.55,[spec.p[0],spec.p[1]+1.9,spec.p[2]]));
 const rockCenter=vec();
 function layout(state,dt=0){
  movingRocks.forEach(({pivot,sign,body})=>{
   pivot.position.x=sign*(.88+state.gate*2.9);
   passage.localToWorld(rockCenter.copy(pivot.position));
   if(dt>0)body.velocity.copy(rockCenter).sub(body.center).multiplyScalar(1/dt).clampLength(0,8);
   body.center.copy(rockCenter);
  });
 }
 function update(time,state,p){
  layout(state);
  const nearby=fields.map((_,i)=>p.distanceTo(fieldPoints[i])<54);
  coldBelt.visible=nearby[1];
  passage.visible=nearby[0];passRim.material=state.done[0]?blueGlow:quiet;
  trail.forEach((dot,i)=>{
   dot.visible=nearby[0]&&state.done[0];
   if(dot.visible)passageLine.getPointAt((time*.43+i/trail.length)%1,dot.position);
  });
  iceNodes.forEach(({root,core,shell,meter,haze},i)=>{
   const amount=state.sample[i],finished=amount>=1;
   root.visible=p.distanceTo(icePoints[i])<44;
   core.rotation.y=time*.64+i;core.rotation.z=time*.29;
   core.scale.setScalar(finished?.37:1.22-amount*.53);
   shell.visible=!finished;shell.position.y=Math.sin(time*2.2+i)*.22;
   meter.visible=amount>.01;meter.scale.setScalar(finished?1.33:.28+amount*.90);
   haze.material.opacity=finished?.26:.51+Math.sin(time*3.3+i)*.12;
  });
  cache.visible=p.distanceTo(cache.position)<32;
  const fill=state.sample.reduce((sum,value)=>sum+Math.min(1,value),0)/iceNodes.length;
  cistern.visible=fill<.12;filled.visible=fill>=.12;filled.scale.y=Math.max(.02,fill);filled.position.y=-.74+fill*.74;
  receiver.visible=nearby[2];drone.visible=nearby[2];drone.position.copy(state.probe);
  drone.rotation.y=state.captured?-.55+state.returning*.6:time*.48;
  drone.rotation.z=state.captured?0:Math.sin(time*2)*.27;
  droneLamp.material.opacity=state.done[2]?.65:.56+Math.sin(time*3.8)*.28;
  receiverLamp.material.opacity=state.done[2]?.91:.22;
  probeTrail.forEach((point,i)=>{
   point.visible=drone.visible&&!state.captured;
   if(point.visible)probeOrbit(point.position,time-(i+1)*.24);
  });
  mirrorBase.visible=nearby[3];mirrorHalo.visible=nearby[3];collector.visible=nearby[3];
  mirrorHalo.scale.setScalar(state.done[3]?1.32:1+state.mirror*.29);
  beam.visible=nearby[3]&&(state.mirror>.04||state.done[3]);
  reflected.visible=nearby[3]&&state.done[3];
  shine.opacity=state.done[3]?.82:Math.max(.12,state.mirror);
  receiverGlow.material.opacity=state.done[3]?.86:.34+state.mirror*.45;
  sparks.forEach((spark,i)=>{
   spark.visible=beam.visible;if(spark.visible)spark.position.lerpVectors(fieldPoints[3],mirrorTarget,(time*.48+i/sparks.length)%1);
  });
  longBeacons.forEach((lamp,i)=>{
   lamp.visible=p.distanceTo(fieldPoints[i])<63&&!state.done[i];
   lamp.material.opacity=.42+.17*Math.sin(time*2.1+i*.77);
  });
 }
 return {bodies,layout,update};
}
function makeSide(scene,glow,place,pending){
 const relay=group(scene,archive);
 pending.push(place(relay,'structure-detailed',2.9));
 const dish=group(relay,[.14,.96,.21]);pending.push(place(dish,'satellitedish-detailed',1.61));
 const flare=glimmer(relay,glow,0xddbaff,3.4,[0,1.33,.43]);
 const toy=group(scene,stowaway);pending.push(place(toy,'barrels',1.1));
 const egg=group(toy,[0,.64,0]);pending.push(place(egg,'astronautb',.88,{style:'ship'}));
 const surprise=glimmer(egg,glow,0xffb174,2.7);
 const rings=hoops.map((point,i)=>{
  const p=group(scene,point);
  const n=from(i===0?start:hoops[i-1]).sub(from(point)).normalize();
  p.quaternion.setFromUnitVectors(vec(0,0,1),n);
  const trim=ring(p,2.12,.105,steel);
  ring(p,2.02,.051,gold);ring(p,2.29,.032,gold);
  const tick=glimmer(p,glow,0xffbd67,5.4);tick.material.opacity=.36;
  return {p,trim,tick};
 });
 return {relay,dish,flare,toy,egg,surprise,rings};
}
function makeTug(scene,glow,place,pending){
 const root=group(scene,start),body=group(root);
 pending.push(place(body,'craft-miner',2.5,{style:'ship',spin:Math.PI}));
 const cockpit=mesh(body,new T.SphereGeometry(1,24,15),new T.MeshPhysicalMaterial({color:0x39819e,metalness:.58,roughness:.165,clearcoat:.86,clearcoatRoughness:.14}),[0,.26,-.37]);
 cockpit.scale.set(.38,.205,.43);
 const canopyLine=ring(body,.29,.027,steel,[0,.29,-.365]);canopyLine.rotation.x=Math.PI/2;canopyLine.scale.y=1.25;
 for(const side of [-1,1]){
  box(body,[side*.63,.18,-.1],[.21,.11,.81],orange);
  for(let i=0;i<3;i++)box(body,[side*.74,.186,.12+i*.127],[.21,.048,.035],steel);
  box(body,[side*.23,.14,.49],[.17,.11,.32],steel);
  box(body,[side*.28,.214,.51],[.032,.013,.19],teal);
 }
 const engines=[];
 for(const x of [-.51,.51]){
  const motor=group(body,[x,-.12,.73]);
  const pipe=mesh(motor,new T.CylinderGeometry(.185,.16,.34,13),steel);pipe.rotation.x=Math.PI/2;
  ring(motor,.187,.035,orange,[0,0,.10]);
  ring(motor,.163,.026,teal,[0,0,.172]);
  const trail=mesh(motor,new T.ConeGeometry(.155,1.29,11),new T.MeshBasicMaterial({color:0x76e9ff,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false}),[0,0,.72]);
  trail.rotation.x=Math.PI/2;
  const bloom=glimmer(motor,glow,0x8de8ff,2,[0,0,.41]);
  engines.push({trail,bloom});
 }
 const port=ball(body,.083,gold,[.61,.21,0]),starboard=ball(body,.083,teal,[-.61,.21,0]);
 const tetherGeo=new T.BufferGeometry(),linePts=new Float32Array(16*3);
 tetherGeo.setAttribute('position',new T.BufferAttribute(linePts,3));
 const line=new T.Line(tetherGeo,new T.LineBasicMaterial({color:0x8defff,transparent:true,opacity:.97,depthWrite:false}));
 line.frustumCulled=false;scene.add(line);
 const knots=Array.from({length:8},()=>ball(scene,.069,teal));
 const looseEnds=Array.from({length:2},()=>{
  const points=new Float32Array(8*3),geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(points,3));
  const strand=new T.Line(geo,new T.LineBasicMaterial({color:0xff7251,transparent:true,depthWrite:false,toneMapped:false}));
  strand.frustumCulled=false;strand.visible=false;scene.add(strand);
  return {strand,points};
 });
 const fault=glimmer(body,glow,0xff753c,2.8,[.43,.11,.78]);fault.visible=false;
 return {root,body,engines,port,starboard,line,linePts,knots,looseEnds,fault};
}
function makeServiceRing(scene,glow){
 const root=group(scene,service);
 const emissive=light(0x49ffd8,1.2);
 const deck=mesh(root,new T.CylinderGeometry(1.65,1.96,.73,10),steel,[0,-2.55,0]);
 ring(root,1.41,.09,hull,[0,-2.17,0]).rotation.x=Math.PI/2;
 const segments=[0,1,2].map(i=>{
  const angle=i*tau/3,x=Math.cos(angle),z=Math.sin(angle);
  bar(root,[x*1.25,-2.19,z*1.25],[x*2.43,-.05,z*2.43],.145,hull);
  const head=group(root,[x*2.43,-.05,z*2.43]);head.rotation.y=-angle;
  box(head,[0,0,0],[.57,.30,.85],steel);box(head,[-.24,.07,0],[.12,.15,.63],emissive);
  const segment=ring(root,2.26,.045,emissive,[0,.18,0],1.22);
  segment.rotation.set(Math.PI/2,0,-angle-.65);
  return {segment,head};
 });
 const beam=mesh(root,new T.CylinderGeometry(.94,1.25,2.04,16,1,true),new T.MeshBasicMaterial({
  color:0x82ffe9,opacity:.14,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),[0,-.84,0]);
 const scan=ring(root,1.19,.029,emissive);scan.rotation.x=Math.PI/2;
 const lamp=glimmer(root,glow,0x81ffe0,4.1,[0,-1.5,0]);
 const cross=group(root,[0,2.8,0]);
 box(cross,[0,0,0],[.68,.15,.12],emissive);box(cross,[0,0,0],[.15,.68,.12],emissive);
 const beacon=new T.Sprite(new T.SpriteMaterial({map:glow,color:0x6affdb,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 beacon.scale.set(3.1,3.1,1);cross.add(beacon);
 function update(t,flight){
  const {hull,camera}=flight,active=hull.integrity<1;
  const landing=hull.recoverAt!==null&&hull.returned;
  const working=landing||hull.repair>0;
  emissive.emissiveIntensity=active?1.6+Math.sin(t*3)*.35:.50;
  beam.visible=active;beam.material.opacity=working?.26:.075;
  scan.visible=working;scan.position.y=-1.72+(t*1.55%1)*2.95;
  lamp.material.opacity=working?.70:active?.32:.09;
  cross.visible=active;
  if(active){cross.lookAt(camera);beacon.material.opacity=.45+.24*Math.sin(t*4.8);}
  segments.forEach(({segment,head},i)=>{
   const sweep=.5+.5*Math.sin(t*5-i*2.1);
   segment.scale.setScalar(working?1+.06*sweep:1);
   const phase=i*tau/3,reach=2.43-(working?.44:active?.12*sweep:0);
   head.position.set(Math.cos(phase)*reach,-.05,Math.sin(phase)*reach);
  });
 }
 const body={center:from(service).add(deck.position),radius:1.75};
 return {update,body};
}
export function createScene(renderer){
 const scene=new T.Scene(),glow=spriteTexture();
 scene.fog=new T.FogExp2(0x151328,.013);
 lighting(renderer,scene);
 const space=orbitalSky(scene,glow),pending=[...space.pending],place=modelLoader();
 const motes=obstacles(scene,place,pending);
 const station=makeStation(scene,glow,place,pending);
 const rescue=makeRefuge(scene,glow,place,pending);
 const stock=targets(scene,glow,place,pending);
 const side=makeSide(scene,glow,place,pending);
 const outposts=makeOutposts(scene,glow,place,pending);
 const fieldsView=makeFlightFields(scene,glow,place,pending);
 const ship=makeTug(scene,glow,place,pending);
 const serviceView=makeServiceRing(scene,glow);
 const scan=ring(scene,1,.024,new T.MeshBasicMaterial({color:0x9ed9ff,transparent:true,opacity:0,depthWrite:false}));
 scan.rotation.x=Math.PI/2;
 const pulseHorizon=group(scene),pulseGeometry=new T.RingGeometry(.992,1,96);
 const pulseBands=[0,1,2].map(i=>{
  const band=mesh(pulseHorizon,pulseGeometry,new T.MeshBasicMaterial({color:i===0?0xaeebff:0x75aaff,
   transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,blending:T.AdditiveBlending}));
  if(i===0)band.rotation.x=Math.PI/2;
  if(i===2)band.rotation.y=Math.PI/2;
  return band;
 });
 pulseHorizon.visible=false;
 const bursts=Array.from({length:26},(_,i)=>{
  const seed=random(101+i),v=vec(seed()-.5,seed()-.5,seed()-.5).normalize().multiplyScalar(2+seed()*4);
  return {v,part:ball(scene,.05+seed()*.085,i%3?gold:teal)};
 });
 const burstPosition=vec(),snapPoint=vec();
 const sparkOrigin=vec(),sparkNormal=vec(),movingSpark=vec();
 const sparkGeometry=new T.OctahedronGeometry(1);
 const sparks=Array.from({length:20},(_,i)=>{
  const seed=random(617+i*13),spread=vec(seed()-.5,seed()-.5,seed()-.5).normalize().multiplyScalar(.7+seed()*3.4);
  const part=mesh(scene,sparkGeometry,new T.MeshBasicMaterial({color:i%3===0?0xfffbcb:0xff922e,transparent:true,depthWrite:false,toneMapped:false}));
  part.visible=false;return {part,spread};
 });
 let strikeAt=-20,strength=0;
 let burstAt=-20,scanAt=-20,cableCut=null,transmission=null;
 function burst(p,time){burstPosition.copy(p);burstAt=time;}
 function pulse(p,time){scan.position.copy(p);scanAt=time;}
 function strike(p,normal,speed,time){
  sparkOrigin.copy(p);sparkNormal.copy(normal);strikeAt=time;strength=speed;
 }
 function transmit(p,at,range,duration){
  pulseHorizon.position.copy(p);transmission={at,range,duration};
 }
 function breakTow(index,player,parcel,time){
  cableCut={index,time};snapPoint.lerpVectors(player,parcel,.53);burst(snapPoint,time);
 }
 function update(time,dt,flight){
  const {player,heading,load,tow,steer,ascend,phase,lightOn,flightStep,archiveDone,eggFound,hull}=flight;
  space.update(time,flight.camera);
  motes.rotation.y=time*.008;
  ship.root.position.copy(player.pos);
  ship.root.rotation.y=heading;
  const recovery=hull.recoverAt!==null,impactAge=time-hull.lastAt,damage=1-hull.integrity;
  ship.root.visible=!recovery||time-hull.recoverAt<.50||hull.returned;
  const kick=hull.side*Math.min(.42,hull.impact*.043)*Math.exp(-impactAge*3.7)*Math.cos(impactAge*9);
  const shudder=load>.59?Math.sin(time*52)*(load-.56)*.29:0;
  ship.body.rotation.z=T.MathUtils.damp(ship.body.rotation.z,steer.x*.39+shudder+kick,12,dt);
  ship.body.rotation.x=T.MathUtils.damp(ship.body.rotation.x,ascend*.21+steer.z*.13,6,dt);
  ship.body.position.y=Math.sin(time*4.9)*.054;
  ship.engines.forEach(({trail,bloom},i)=>{
   const cut=time<hull.lockUntil||recovery;
   const sputter=i===0?1-damage*(.44+.37*Math.sin(time*31)):1-damage*.23;
   const power=cut?.02:(.22+Math.min(1,player.vel.length()/8)*.61+Math.sin(time*38+i)*.11)*sputter;
   trail.scale.y=.50+power*1.05;trail.material.opacity=power*.83;
   trail.material.color.set(damage>.12&&i===0?0xff9c64:0x76e9ff);
   bloom.scale.setScalar(.52+power*1.52);bloom.material.opacity=.25+power*.50;
  });
  ship.fault.visible=damage>.11&&(!recovery||!hull.returned);
  ship.fault.material.opacity=Math.min(.76,damage*1.9)*(.22+.72*Math.max(0,Math.sin(time*21)));
  serviceView.update(time,flight);
  ship.port.visible=Math.sin(time*5)<.7;
  const target=tow<0?null:flight.pods[tow].pos;
  ship.line.visible=!!target;
  ship.knots.forEach(knot=>{knot.visible=!!target;});
  if(target){
   const a=player.pos,b=target;
   const hot=flight.overload>.56,warm=load>.60;
   ship.line.material.color.set(hot?0xff624f:warm?0xffa76c:0x92f4ff);
   ship.line.material.opacity=hot?.76+.23*Math.sin(time*39):.97;
   const wave=(1-load)*.29;
   for(let i=0;i<16;i++){
    const t=i/15;
    ship.linePts[i*3]=T.MathUtils.lerp(a.x,b.x,t);
    ship.linePts[i*3+1]=T.MathUtils.lerp(a.y,b.y,t)-Math.sin(t*Math.PI)*wave+shudder*Math.sin(t*14+time*31);
    ship.linePts[i*3+2]=T.MathUtils.lerp(a.z,b.z,t);
   }
   ship.line.geometry.attributes.position.needsUpdate=true;
   ship.knots.forEach((knot,i)=>{
    const t=(i/8+time*.85)%1;
    knot.material=warm?gold:teal;
    knot.position.lerpVectors(a,b,t);knot.position.y-=Math.sin(t*Math.PI)*wave;
   });
  }
  const cutAge=cableCut?time-cableCut.time:5;
  ship.looseEnds.forEach(({strand,points},index)=>{
   strand.visible=cutAge<.55&&flight.hasTowed;
   if(!strand.visible)return;
   const anchor=index===0?player.pos:flight.pods[cableCut.index].pos;
   const fraction=1-T.MathUtils.smoothstep(cutAge,0,.55);
   strand.material.opacity=fraction;
   for(let i=0;i<8;i++){
    const t=i/7*fraction;
    points[i*3]=T.MathUtils.lerp(anchor.x,snapPoint.x,t);
    points[i*3+1]=T.MathUtils.lerp(anchor.y,snapPoint.y,t)+Math.sin(i*1.3+cutAge*29)*cutAge*.76*t;
    points[i*3+2]=T.MathUtils.lerp(anchor.z,snapPoint.z,t);
   }
   strand.geometry.attributes.position.needsUpdate=true;
  });
  stock.forEach((view,i)=>{
   const pod=flight.pods[i],active=flight.pin===i;
   view.buoy.position.copy(pod.pos);view.buoy.visible=!pod.cooldown;
   view.pod.rotation.set(Math.sin(time*.61+i)*.24,time*(i+1)*.23,Math.cos(time*.46+i)*.22);
   if(tow===i&&load>.53){view.pod.rotation.x+=Math.sin(time*8)*(load-.50)*.63;view.pod.rotation.z+=Math.cos(time*9)*(load-.50)*.83;}
   if(pod.done)view.pod.rotation.set(0,Math.PI*.22,0);
   view.berth.visible=pod.done||tow===i;
   view.jaws.forEach((jaw,j)=>{
    const angle=j*tau/view.jaws.length;
    const depth=pod.done?1:flight.settle[i];
    const radius=T.MathUtils.damp(Math.hypot(jaw.position.x,jaw.position.y),2.51-depth*.68,6,dt);
    jaw.position.x=Math.cos(angle)*radius;jaw.position.y=Math.sin(angle)*radius;
   });
   view.outlines[1].rotation.z=time*.64;
   const received=flight.returnCargo===i&&tow<0&&!pod.done;
   const signal=(time*1.22)%1;
   view.returnRim.visible=received;view.returnRim.scale.setScalar(1+signal*.58);
   view.buoyGlow.material.opacity=pod.done?.33:received?.48+.49*(1-signal):(active?.78:.55)+Math.sin(time*4+i)*.13;
   view.focus.rotation.z=time*.82;view.focus.visible=!pod.done&&(tow===i||flight.settle[i]>.01);
   const rim=2.18+(tow===i?.18*Math.sin(time*7):0)-flight.settle[i]*.42;
   view.focus.scale.setScalar(rim/1.88);
   view.soft.material.opacity=pod.done?.73:tow===i?.48:.20;
  });
  station.lampRing.visible=flight.pods[0].done;
  station.beacons.forEach((node,i)=>{node.visible=flight.pods[0].done||i%5===0;});
  station.coreGlow.material.opacity=flight.pods[0].done?.93:.16;
  station.dish.rotation.y=flight.pods[1].done?time*.74:.2;
  station.dish.rotation.z=flight.pods[1].done?-.24:.19;
  station.dishLamp.material.opacity=flight.pods[1].done?.83:.13;
  station.radioRings.forEach((r,i)=>{
   r.visible=flight.rescue.phase==='approaching';
   const t=(time*.39+i/3)%1;
   r.scale.setScalar(.42+t*3.2);r.position.y=1.22+t*3.8;r.rotation.x=-.75;
  });
  station.flowers.forEach((plant,i)=>{
   const open=flight.pods[2].done?1:0;
   plant.scale.setScalar(T.MathUtils.damp(plant.scale.x,open,3,dt));
   plant.rotation.z=Math.sin(time*2.8+i)*.055;
  });
  station.gardenLight.material.opacity=lightOn?.98:flight.pods[2].done?.61:.12;
  station.dome.material.emissiveIntensity=T.MathUtils.damp(station.dome.material.emissiveIntensity,lightOn?.58:flight.pods[2].done?.24:0,2.1,dt);
  station.sails.forEach((sail,i)=>{
   const sign=i?1:-1;
   sail.rotation.z=T.MathUtils.damp(sail.rotation.z,(lightOn||flightStep===hoops.length)?sign*.17:sign*1.21,2.5,dt);
   sail.rotation.y=sign*Math.sin(time*.43)*.065;
  });
  rescue.update(time,dt,flight);
  fieldsView.update(time,flight.exploration,player.pos);
  side.rings.forEach(({p,tick},i)=>{
   const distance=player.pos.distanceTo(p.position);
   p.visible=flightStep<hoops.length&&(i===flightStep?distance<(i===0?14.5:21):i===flightStep+1&&flightStep>0&&distance<17);
   tick.material.opacity=i===flightStep?.60+Math.sin(time*4)*.15:i<flightStep?.14:.065;
   tick.scale.setScalar(i===flightStep?5.4:2);
  });
  side.dish.rotation.y=archiveDone?time*.8:Math.sin(time*.55)*.27;
  side.flare.material.opacity=archiveDone?.72:.29+.11*Math.sin(time*4);
  side.egg.position.y=.64+(eggFound?.37+Math.sin(time*3)*.2:0);
  side.egg.rotation.y=eggFound?time*1.71:.35;
  side.surprise.material.opacity=eggFound?.66:player.pos.distanceTo(side.toy.position)<6?.28+.12*Math.sin(time*5):0;
  outposts.forEach(({root,detail,signal,glowMark,marker,electronics,moving,secondary},i)=>{
   const distance=player.pos.distanceTo(root.position),online=flight.sectorDone[i];
   root.visible=distance<79;
   detail.visible=distance<47;
   signal.visible=phase==='play'&&distance<30&&!online;
   glowMark.material.opacity=.44+.18*Math.sin(time*2.6+i);
   marker.rotation.z=time*.25;
   if(i===0){
    electronics.rotation.y=online?time*.49:.25;
    secondary.forEach(leaf=>{leaf.rotation.z=T.MathUtils.damp(leaf.rotation.z,online?0:1.22,2.6,dt);});
   }else if(i===1){
    moving.rotation.x=T.MathUtils.damp(moving.rotation.x,online?-.88:.26,2.4,dt);
    secondary[0].visible=online;secondary[0].rotation.y=time*.67;
   }else{
    moving.rotation.y=T.MathUtils.damp(moving.rotation.y,online?-.72:.34,2.4,dt);
    if(online)secondary.forEach((arc,j)=>{arc.rotation.z+=dt*(.20+j*.07);});
   }
  });
  const pop=time-burstAt;
  bursts.forEach(({v,part})=>{
   part.visible=pop<1.2;part.position.copy(burstPosition).addScaledVector(v,pop);part.scale.setScalar(Math.max(.002,(1-pop/1.2)*.10));
  });
  const hitAge=time-strikeAt;
  sparks.forEach(({part,spread},i)=>{
   const life=.34+.12*(i%4)+Math.min(.18,strength*.012);
   part.visible=hitAge<life&&i<(strength<4.55?8:sparks.length);
   if(!part.visible)return;
   const trail=1-hitAge/life;
   movingSpark.copy(spread).addScaledVector(sparkNormal,1.35+strength*.36);
   part.position.copy(sparkOrigin).addScaledVector(movingSpark,hitAge);
   part.rotation.set(i+hitAge*10,hitAge*7,i*.6);
   part.scale.set(.125*trail,.046*trail,.047*trail);part.material.opacity=trail;
  });
  const age=time-scanAt;
  scan.visible=age<1.03;scan.scale.setScalar(.25+age*21);scan.material.opacity=Math.max(0,.92-age);
  const t=transmission?(time-transmission.at)/transmission.duration:1;
  pulseHorizon.visible=phase==='play'&&t<1;
  if(pulseHorizon.visible){
   pulseHorizon.scale.setScalar(.65+t*transmission.range);
   pulseBands.forEach((band,i)=>{band.material.opacity=(1-t)**1.35*(i===0?.76:.34);});
  }
 }
 const bodies=[...hazards.map(({p,radius,stretch})=>({center:from(p),radius:radius*(stretch?Math.max(...stretch):1)})),
  ...station.bodies,...rescue.bodies,...fieldsView.bodies,serviceView.body,...sectors.map(spec=>({center:from(spec.center),radius:spec.radius}))];
 return {scene,assets:Promise.all(pending),update,burst,pulse,strike,transmit,breakTow,station,stock,side,ship,rescue,fieldsView,bodies,fixedBodyCount:bodies.length};
}
