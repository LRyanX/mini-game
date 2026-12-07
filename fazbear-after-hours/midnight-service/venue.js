import * as T from './vendor/three.module.js';

import {FBXLoader} from './vendor/addons/loaders/FBXLoader.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {places,links,fuses,patrols,coverBlocks,scanner,sight,unobstructedDistance,relayRadius,contactRadius,plates,shutter,beacon,plateAvailable} from './level.js';
const v=(x,y,z)=>new T.Vector3(x,y,z);
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);

const fieldSteps=36;
function sensorField(color){
  const geometry=new T.BufferGeometry();
  const vertices=new T.BufferAttribute(new Float32Array((fieldSteps+2)*3),3);
  vertices.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',vertices);
  const triangles=[];
  for(let i=1;i<=fieldSteps;i++)triangles.push(0,i,i+1);
  geometry.setIndex(triangles);
  const material=new T.MeshBasicMaterial({color,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide});
  const field=new T.Mesh(geometry,material);
  field.frustumCulled=false;
  return field;
}
function paintSensor(field,origin,angle,radius,aperture) {
  const points=field.geometry.getAttribute('position');
  for(let i=0;i<=fieldSteps;i++){
    const offset=aperture*(2*i/fieldSteps-1),heading=angle+offset;
    const reach=origin.y>1.50?radius:unobstructedDistance(origin.x,origin.z,Math.sin(heading),Math.cos(heading),radius);
    points.setXYZ(i+1,Math.sin(offset)*reach,0,Math.cos(offset)*reach);
  }
  points.needsUpdate=true;
}
function surface(color,roughness=.5,metalness=.18) {
  return new T.MeshStandardMaterial({color,roughness,metalness});
}
function glow(color,intensity=1.3) {
  return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.36,metalness:.11});
}
function aimBone(bone,child,direction) {
  if(!bone||!child)return;
  bone.updateWorldMatrix(true,true);
  const rest=child.getWorldPosition(v(0,0,0)).sub(bone.getWorldPosition(v(0,0,0))).normalize();
  const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
  const turn=new T.Quaternion().setFromUnitVectors(rest,direction.normalize());
  bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
  bone.updateWorldMatrix(false,true);
}
function panelTexture(title,sub,color) {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#11192b';ctx.fillRect(0,0,512,192);
  ctx.strokeStyle=color;ctx.lineWidth=5;ctx.strokeRect(7,7,498,178);
  ctx.fillStyle=color;ctx.fillRect(17,20,6,152);ctx.fillRect(489,20,6,152);
  ctx.textAlign='center';ctx.fillStyle='#f4e9de';ctx.font='900 59px ui-monospace, monospace';
  ctx.fillText(title,256,89,440);
  ctx.fillStyle=color;ctx.font='800 29px ui-monospace, monospace';
  ctx.fillText(sub,256,142,438);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function environmentTexture() {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d');
  const bg=ctx.createLinearGradient(0,0,0,256);
  bg.addColorStop(0,'#9caed8');bg.addColorStop(.4,'#586384');bg.addColorStop(.57,'#32415f');bg.addColorStop(1,'#18162a');
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,256);
  for (const [x,y,w,h,color] of [[23,28,101,33,'#d1deff'],[145,55,49,64,'#ffc897'],[286,39,111,25,'#e2f7ff'],[407,65,51,41,'#acabff']]) {
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.mapping=T.EquirectangularReflectionMapping;
  return texture;
}

export class Venue {
  constructor(container) {
    this.container=container;
    this.scene=new T.Scene();
    this.scene.background=new T.Color(0x111527);
    this.scene.fog=new T.Fog(0x17172b,28,49);
    this.scene.environment=environmentTexture();
    this.scene.environmentIntensity=.55;
    this.camera=new T.OrthographicCamera(-6,6,12,-12,.07,90);
    this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.25;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    container.append(this.renderer.domElement);
    this.aim=v(0,.76,-2.05);
    this.swivel=this.targetSwivel=.09;
    this.elevation=this.targetElevation=.79;
    this.cache=new Map();
    this.cast=new Map();
    this.markers={};this.fuseModels=[];this.props=[];
    this.mats={
      base:surface(0x19243a,.63,.17),tile:surface(0x323c56,.54,.22),tileAlt:surface(0x26334a,.69,.18),
      dark:surface(0x1c1e32,.45,.32),iron:surface(0x70788d,.32,.66),
      alloy:surface(0x8b7f80,.35,.62),wood:surface(0x775047,.52,.16),stripe:surface(0xb4824c,.57,.28),
      rubber:surface(0x241b31,.86,.03),white:surface(0xd1bba2,.38,.22),
      moon:glow(0x76f9df),sun:glow(0xffb762),violet:glow(0xbb96ff),red:glow(0xf76466,1.5),
    };
    this.makeVenue();
    new ResizeObserver(()=>this.resize()).observe(container);
    this.resize();
  }
  box(w,h,d,x,y,z,mat,parent=this.scene,shadow=true) {
    const key=[w,h,d].join('|');
    if(!this.cache.has(key))this.cache.set(key,new T.BoxGeometry(w,h,d));
    const mesh=new T.Mesh(this.cache.get(key),mat);
    mesh.position.set(x,y,z);
    mesh.castShadow=shadow;mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  rounded(w,h,d,r,x,y,z,material,parent=this.scene) {
    const key=['r',w,h,d,r].join('|');
    if(!this.cache.has(key)) {
      const a=w/2-r,b=h/2-r;
      const s=new T.Shape();
      s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
      const geometry=new T.ExtrudeGeometry(s,{depth:Math.max(.01,d-2*r),bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:r,bevelThickness:r});
      geometry.translate(0,0,-(d-2*r)/2);
      this.cache.set(key,geometry);
    }
    const mesh=new T.Mesh(this.cache.get(key),material);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  cylinder(r,h,x,y,z,material,parent=this.scene,steps=16) {
    const key=['c',r,h,steps].join('|');
    if(!this.cache.has(key))this.cache.set(key,new T.CylinderGeometry(r,r,h,steps));
    const mesh=new T.Mesh(this.cache.get(key),material);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  sphere(x,y,z,rx,ry,rz,material,parent) {
    const key='sphere';
    if(!this.cache.has(key))this.cache.set(key,new T.SphereGeometry(1,16,12));
    const mesh=new T.Mesh(this.cache.get(key),material);
    mesh.scale.set(rx,ry,rz);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  beam(a,b,w,material,parent=this.scene) {
    const distance=a.distanceTo(b);
    const piece=this.box(w,distance,w,0,0,0,material,parent);
    piece.position.copy(a).lerp(b,.5);
    piece.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());
    return piece;
  }
  light(color,power,x,y,z,distance) {
    const light=new T.PointLight(color,power,distance,2);
    light.position.set(x,y,z);this.scene.add(light);return light;
  }
  sign(title,sub,c,x,y,z,w) {
    this.rounded(w+.12,w*.36,.14,.045,x,y,z-.07,this.mats.dark);
    const texture=panelTexture(title,sub,c);
    const material=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:0xffffff,emissiveIntensity:.65,roughness:.52});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,w*.375),material);
    mesh.position.set(x,y,z+.015);this.scene.add(mesh);
  }
  makeVenue() {
    const m=this.mats;
    this.roomFill=new T.HemisphereLight(0xa9c7ff,0x45233e,1.16);
    this.scene.add(this.roomFill);
    const key=new T.DirectionalLight(0xffdbc1,1.66);
    key.position.set(-7,15,4);key.target.position.set(0,0,-3);key.castShadow=true;
    key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-9,right:9,top:12,bottom:-12,near:.45,far:40});
    key.shadow.normalBias=.029;
    this.scene.add(key,key.target);
    const fill=new T.DirectionalLight(0x829bff,1.05);
    fill.position.set(5,9,-12);this.scene.add(fill);
    this.dawn=this.light(0xffc995,0,0,8,-5,25);
    this.light(0x856fff,105,0,6.2,-9,18);
    this.light(0x55eddf,33,-4.4,3,-3.1,9);
    this.light(0xff9b5d,36,4.4,3,-3.3,9);
    this.light(0x92b8ff,34,0,3.3,7.3,10);
    this.patrolLight=this.light(0xe9a25f,0,0,.72,0,5.4);
    this.patrolFloor=new T.Mesh(new T.RingGeometry(.43,.51,48),new T.MeshBasicMaterial({color:0xffb070,transparent:true,opacity:.50,depthWrite:false,side:T.DoubleSide}));
    this.patrolFloor.rotation.x=-Math.PI/2;this.patrolFloor.visible=false;
    this.scene.add(this.patrolFloor);
    this.box(12.2,.34,22.5,0,-.19,-1.53,m.base);
    const checker=new T.InstancedMesh(new T.BoxGeometry(1.09,.035,1.13),m.tile,198);
    const matrix=new T.Matrix4();
    let cell=0;
    for(let row=0;row<19;row++)for(let col=0;col<10;col++)
      if((row+col)%2===0)checker.setMatrixAt(cell++,matrix.makeTranslation((col-4.5)*1.11,.005,(row-10.0)*1.16));
    checker.count=cell;checker.receiveShadow=true;this.scene.add(checker);
    for(const side of [-1,1]){
      this.box(.25,.43,21.9,side*5.85,.20,-1.48,m.alloy);
      for(let i=0;i<7;i++){
        const z=-11.6+i*3.1;
        this.box(.36,4.18,.43,side*5.72,2.02,z,m.dark);
        this.box(.06,3.24,.24,side*5.50,2.18,z,m.alloy);
        this.box(.50,.15,.59,side*5.71,.10,z,m.iron);
        if(i%2===0)this.box(.10,.67,.15,side*5.44,2.96,z,side<0?m.moon:m.sun);
        if(i<6)this.beam(v(side*5.72,3.75,z+.1),v(side*5.72,2.85,z+2.57),.11,m.iron);
      }
      this.prop('industrial_wall_lamp',side*5.44,3.08,-2.4,.49,side<0?Math.PI/2:-Math.PI/2);
    }
    this.box(12.4,5.85,.32,0,2.89,-12.65,m.dark);
    for(let i=0;i<10;i++){
      const x=(i-4.5)*1.15;
      this.box(.039,5.49,.055,x,2.76,-12.46,m.iron);
      this.box(.88,1.43,.11,x,1.05,-12.38,i%3?m.base:m.rubber);
    }
    this.sign('FAZBEAR','BACKSTAGE SERVICE','#c4b3ff',0,4.16,-12.34,4.90);
    this.sign('SPARES','PARTS BAY','#80f5df',-4.14,2.50,-5.73,2.20);
    this.sign('WARDROBE','COSTUME BAY','#ffbc78',4.13,2.51,-5.74,2.21);
    for(const [x,z,w,d] of coverBlocks){
      const tall=d>1.3;
      this.rounded(w,tall?1.89:1.23,d,.075,x,tall?.94:.61,z,tall?m.dark:m.wood);
      for(const xOff of [-1,1])this.box(.055,tall?1.67:1.06,d+.05,x+xOff*(w/2-.10),tall?.96:.62,z,m.iron);
      if(tall){
        this.rounded(w*.79,1.56,.072,.032,x,.94,z+d/2+.02,m.alloy);
        this.rounded(w*.68,1.44,.056,.022,x,.94,z+d/2+.059,m.base);
        for(const dz of [-.48,0,.48])this.box(w+.07,.07,.08,x,1.53,z+dz,m.alloy);
        this.box(.46,.10,.044,x,1.26,z+d/2+.02,m.stripe);
        for(let slit=0;slit<5;slit++)this.box(w*.37,.024,.043,x,1.40+slit*.045,z+d/2+.093,m.iron);
        this.box(.077,.26,.072,x+w*.21,.94,z+d/2+.091,m.iron);
        this.box(.09,.046,.071,x-w*.21,1.13,z+d/2+.095,x<0?m.moon:m.sun);
      }else this.box(.72,.026,.66,x,1.239,z,m.stripe);
    }
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*5.17,z=-7.1+i*3.18;
      this.rounded(.60,.33+(i%2)*.25,.69,.052,x,.19+(i%2)*.12,z,m.wood);
      this.box(.52,.03,.10,x,.36+(i%2)*.25,z,m.alloy);
    }
    this.makeLevelGeometry();
    this.makeCabinet();
    this.rover=this.makeRover();
    this.makeFuses();
    this.makeSecurity();
    this.makeRelaySensor();
    this.makeObstacles();
    this.makeShotEffects();
  }
  makeRelaySensor(){
    this.relaySignal=glow(0xffb576,1.72);
    this.relayHalo=new T.Mesh(new T.RingGeometry(relayRadius-.045,relayRadius+.021,72),new T.MeshBasicMaterial({color:0xffbd7e,transparent:true,opacity:.68,side:T.DoubleSide,depthWrite:false}));
    this.relayHalo.rotateX(-Math.PI/2);this.relayHalo.position.set(0,.058,7.3);
    this.scene.add(this.relayHalo);
    for(const x of [-1.26,1.26]){
      this.rounded(.25,.72,.29,.065,x,.40,5.64,this.mats.iron);
      this.box(.15,.27,.089,x,.63,5.48,this.relaySignal);
    }
  }
  updateRelay(active,blocked,time){
    const hue=blocked?0xff7673:0x8affda;
    this.relayHalo.visible=active;
    this.relayHalo.material.color.setHex(hue);
    this.relayHalo.material.opacity=blocked?.75+.12*Math.sin(time*10):.66;
    this.relaySignal.color.setHex(active?hue:0x4f657d);
    this.relaySignal.emissive.copy(this.relaySignal.color);
    this.relaySignal.emissiveIntensity=active?1.55:.14;
  }
  makeObstacles(){
    const m=this.mats;
    const center=v(...places[shutter.edge[0]].p).lerp(v(...places[shutter.edge[1]].p),.5);
    this.midShutter=this.makeGrille(center.x,2.13,center.z);
    this.midStatus=glow(0x71929a,.32);
    for(const offset of [-.89,.89]){
      this.rounded(.23,1.63,.34,.045,center.x+offset,.82,center.z,m.iron);
      this.box(.16,.21,.10,center.x+offset,1.52,center.z+.18,this.midStatus);
    }
    const calibrationSpot=v(...places.aislePocket.p);
    this.calibrationSignal=glow(0x90ffdb,.52);
    this.calibrationPad=this.rounded(.92,.15,.83,.07,calibrationSpot.x,.113,calibrationSpot.z,m.iron);
    this.calibrationRing=new T.Mesh(new T.TorusGeometry(.27,.031,10,40),this.calibrationSignal);
    this.calibrationRing.rotation.x=-Math.PI/2;
    this.calibrationRing.position.set(calibrationSpot.x,.205,calibrationSpot.z);
    this.scene.add(this.calibrationRing);
    this.plates=plates.map(spec=>{
      const [a,b]=spec.edge.map(id=>v(...places[id].p));
      const group=new T.Group();group.position.copy(a).lerp(b,spec.part);group.position.y=.027;
      group.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
      const signal=glow(0xffc878,.49);
      this.rounded(1.35,.062,.60,.024,0,0,0,m.iron,group);
      for(let index=0;index<5;index++)this.box(1.13,.016,.035,0,.043,(index-2)*.100,m.rubber,group);
      for(const x of [-.62,.62])this.box(.054,.018,.50,x,.044,0,signal,group);
      this.scene.add(group);
      return {spec,group,signal};
    });
    this.emitterPosts=new Map();
    for(const id of beacon.points){
      const spot=v(...places[id].p);
      const group=new T.Group();group.position.copy(spot);group.position.x-=.33;
      this.scene.add(group);
      const signal=glow(0x62e4fe,.35);
      this.rounded(.22,.22,.21,.034,0,.14,0,m.dark,group);
      this.rounded(.11,.25,.09,.035,0,.31,0,signal,group);
      this.emitterPosts.set(id,{group,signal});
    }
    this.beaconLight=this.light(0x56e5ff,0,0,0,0,4.4);
    this.beaconWaves=Array.from({length:2},()=>{
      const ripple=new T.Mesh(new T.RingGeometry(.90,1,48),new T.MeshBasicMaterial({color:0x76ebff,transparent:true,opacity:.47,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
      ripple.rotateX(-Math.PI/2);ripple.visible=false;this.scene.add(ripple);return ripple;
    });
  }
  updateCalibration(active,time){
    this.calibrationPad.visible=active;
    this.calibrationRing.visible=active;
    if(active)this.calibrationSignal.emissiveIntensity=1.38+.52*Math.sin(time*5.5);
  }
  updateObstacles(time,delta,phase,carrying,plateUntil,shut,decoyAt,selecting){
    const useShutter=!!fuses[phase]?.shutter&&carrying;
    this.midShutter.position.y=T.MathUtils.damp(this.midShutter.position.y,shut?.12:2.13,10,delta);
    this.midShutter.visible=shut||this.midShutter.position.y<2.03;
    this.midStatus.emissive.setHex(shut?0xff7970:useShutter?0x8bf1cd:0x55637d);
    this.midStatus.emissiveIntensity=useShutter?1.9:.24;
    for(const {spec,group,signal} of this.plates){
      group.visible=plateAvailable(spec,phase,carrying);
      const tripped=(plateUntil[spec.id]??0)>time;
      signal.emissive.setHex(tripped?0xff685e:0xffc878);
      signal.emissiveIntensity=tripped?1.4+.55*Math.sin(time*8):.87;
    }
    this.beaconLight.intensity=0;
    for(const [id,post] of this.emitterPosts){
      post.group.visible=phase>=3||places[id].p[1]<1.5;
      const on=id===decoyAt;
      post.signal.emissiveIntensity=on?2.8+.6*Math.sin(time*8):selecting?1.3:.44;
      if(on){
        this.beaconLight.position.copy(post.group.position).add(v(0,.56,0));
        this.beaconLight.intensity=10;
      }
    }
    for(const [index,wave] of this.beaconWaves.entries()){
      wave.visible=!!decoyAt;
      if(!decoyAt)continue;
      const post=this.emitterPosts.get(decoyAt).group;
      const strength=(time*.91+index*.5)%1;
      wave.position.copy(post.position).add(v(0,.035,0));
      wave.scale.setScalar(.27+strength*2.65);
      wave.material.opacity=(1-strength)*.52;
    }
  }
  makeShotEffects(){
    const m=this.mats;
    this.shotLight=this.light(0xff8170,0,0,0,0,7.6);
    this.shotCrystal=this.rounded(.25,.48,.19,.065,0,0,0,glow(0xd8b4ff,2.5));
    this.shotCrystal.visible=false;
    const shade=new T.MeshBasicMaterial({color:0xffae73,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});
    this.shotSparks=new T.InstancedMesh(new T.BoxGeometry(.044,.044,.135),shade,64);
    this.shotSparks.frustumCulled=false;this.shotSparks.visible=false;
    this.scene.add(this.shotSparks);
    this.shotSeed=Array.from({length:64},(_,i)=>{
      const a=i*2.399963;
      return {x:Math.cos(a),z:Math.sin(a),up:.55+(i%13)*.18,pace:1.2+(i%9)*.22,delay:(i%6)*.021};
    });
    this.particle=new T.Object3D();
    this.shotPulse=new T.Mesh(new T.RingGeometry(.88,1,64),new T.MeshBasicMaterial({color:0xffdc95,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
    this.shotPulse.rotateX(-Math.PI/2);this.shotPulse.visible=false;
    this.scene.add(this.shotPulse);
    this.relaySocket=this.sockets.at(-1).position.clone().add(v(0,0,-.04));
  }
  sparks(origin,t,warm){
    const active=t>=0&&t<1.15;
    this.shotSparks.visible=active;
    if(!active)return;
    this.shotSparks.material.color.setHex(warm?0xffe2a6:0xff9874);
    this.shotSparks.material.opacity=.86*(1-ease(t,.22,1.15));
    for(const [index,seed] of this.shotSeed.entries()){
      const life=Math.max(0,t-seed.delay);
      const dot=this.particle;
      dot.position.set(origin.x+seed.x*seed.pace*life,origin.y+seed.up*life-2.15*life**2,origin.z+seed.z*seed.pace*life);
      dot.rotation.set(life*4.2,index*.77,life*2.4);
      const size=t>=seed.delay&&dot.position.y>origin.y-.87?Math.max(.10,1-life*.66):0;
      dot.scale.set(size,size,size*(1.1+seed.pace*.32));
      dot.updateMatrix();
      this.shotSparks.setMatrixAt(index,dot.matrix);
    }
    this.shotSparks.instanceMatrix.needsUpdate=true;
  }
  shotCamera(focus,position,blend,zoom){
    this.camera.position.lerp(position,blend);
    this.camera.lookAt(this.aim.clone().lerp(focus,blend));
    this.camera.zoom=1+(zoom-1)*blend;
    this.camera.updateProjectionMatrix();
  }
  animateShot(shot){
    this.renderer.toneMappingExposure=1.25;
    this.shotLight.intensity=0;
    this.shotCrystal.visible=false;
    this.shotPulse.visible=false;
    this.shotSparks.visible=false;
    if(!shot)return;
    const t=shot.elapsed;
    const calm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(shot.kind==='catch'){
      const item=this.cast.get(shot.enemy.name);
      const aim=shot.enemy.position.clone().sub(shot.impact);aim.y=0;
      if(aim.lengthSq()<.014)aim.set(-.22,0,-1);
      aim.normalize();
      const lunge=ease(t,.26,.65)*(1-ease(t,.78,1.37));
      item.group.position.addScaledVector(aim,-.40*lunge);
      item.group.rotation.y=Math.atan2(-aim.x,-aim.z);
      item.group.rotation.x=.13*lunge;
      item.light.intensity=4.8+10*lunge;
      for(const part of ['left','right','jaw']){
        const joint=item.joints[part];
        if(joint)joint.bone.rotation.x=joint.x+(part==='jaw'?.51:-1.02)*lunge;
      }
      this.rover.g.rotation.z=calm?0:Math.sin(t*27)*.29*(1-ease(t,.42,1.12));
      this.rover.g.rotation.x=-.14*lunge;
      this.rover.pulse.visible=false;
      const focus=shot.enemy.position.clone().add(v(0,1.06,0)).lerp(shot.impact.clone().add(v(0,.59,0)),.29);
      const side=v(-aim.z,0,aim.x);
      const camera=focus.clone().addScaledVector(aim,-5.1).addScaledVector(side,.90-Math.sin(t*2.5)*.52).add(v(0,4.25,0));
      const weight=ease(t,0,.53)*(1-.12*ease(t,1.27,1.79));
      this.shotCamera(focus,camera,weight,calm?1.72:3.15+lunge*.28);
      this.renderer.toneMappingExposure=1.25-.58*weight+.17*lunge;
      this.shotLight.color.setHex(0xff5747);
      this.shotLight.position.copy(shot.impact).addScaledVector(side,1.12).add(v(0,1.37,.16));
      this.shotLight.intensity=16*weight+24*lunge;
      this.sparks(shot.impact.clone().add(v(0,.70,0)),t-.34,false);
      return;
    }
    const charge=ease(t,1.06,2.04);
    const rise=ease(t,.10,1.12);
    const focus=v(1.30,1.04,7.65);
    const position=focus.clone().add(v(-3.85+.66*ease(t,.75,1.72),4.5,-5.48));
    const blend=ease(t,0,.55)*(1-ease(t,1.75,3.16));
    this.shotCamera(focus,position,blend,calm?1.30:2.85);
    this.shotCrystal.visible=t<1.13;
    this.shotCrystal.position.copy(shot.impact).add(v(0,.79,0)).lerp(this.relaySocket,rise);
    this.shotCrystal.position.y+=Math.sin(Math.PI*rise)*.58;
    this.shotCrystal.rotation.set(t*.9,t*5,.3*(1-rise));
    for(const [index,socket] of this.sockets.entries()){
      socket.material.emissiveIntensity=.27+3.2*ease(t,1.11+index*.12,1.44+index*.12);
    }
    this.shotLight.position.copy(this.relaySocket).add(v(0,.55,-.88));
    this.shotLight.intensity=63*ease(t,.95,1.44)*(1-.64*ease(t,1.55,2.72));
    this.shotLight.color.setHex(0xffcd8f);
    this.dawn.intensity=176*charge;
    this.shotPulse.visible=t>1.12&&t<2.40;
    const spread=ease(t,1.12,2.4);
    this.shotPulse.position.set(this.relaySocket.x,.083,this.relaySocket.z);
    this.shotPulse.scale.setScalar(.24+spread*5.9);
    this.shotPulse.material.opacity=.65*(1-spread);
    this.sparks(this.relaySocket,t-1.13,true);
  }
  makeSecurity() {
    const m=this.mats;
    const origin=v(...scanner.position);
    this.scanField=sensorField(0xffbf76);
    this.scanField.position.copy(origin);
    this.scanField.position.y=.062;
    this.scene.add(this.scanField);
    this.scanHead=new T.Group();
    this.scanHead.position.set(origin.x,2.44,origin.z);
    this.scene.add(this.scanHead);
    this.box(.27,.53,.32,origin.x,2.68,origin.z,m.dark);
    this.rounded(.48,.30,.44,.061,0,0,0,m.iron,this.scanHead);
    this.rounded(.28,.16,.10,.042,0,0,.24,m.sun,this.scanHead);
    this.scanRing=new T.Mesh(new T.RingGeometry(.54,.61,40),new T.MeshBasicMaterial({color:0xffce83,side:T.DoubleSide}));
    this.scanRing.position.set(4.04,.095,-4.18);this.scanRing.rotation.x=-Math.PI/2;
    this.scene.add(this.scanRing);
    this.box(.37,1.43,.98,5.08,.74,-2.57,m.dark);
    this.box(.043,1.23,.70,4.87,.74,-2.56,m.moon);
    this.rampGates={};
    this.rampExits={};
    for(const [side,x] of [['west',-4.02],['east',4.02]]){
      this.rampGates[side]=this.makeGrille(x,4.38,-9.92);
      this.rampExits[side]=this.makeGrille(x,2.13,-6.70);
    }
    this.dressingGate=this.makeGrille(4.04,2.13,.26);
    this.dressingSideGates=[this.makeGrille(3.08,2.13,-4.18,Math.PI/2),this.makeGrille(4.03,2.13,-5.12)];
    this.dressingLamp=glow(0x75f4c9,1.55);
    this.box(1.13,.041,.09,4.04,.115,.35,this.dressingLamp);
  }
  makeGrille(x,y,z,yaw=0){
    const m=this.mats;
    const gate=new T.Group();gate.position.set(x,y,z);gate.rotation.y=yaw;
    gate.visible=false;
    this.scene.add(gate);
    this.box(1.41,.13,.13,0,.02,0,m.iron,gate);
    this.box(1.41,.13,.13,0,1.1,0,m.iron,gate);
    for(let index=0;index<6;index++)this.box(.055,1.15,.058,(index-2.5)*.247,.56,0,m.alloy,gate);
    this.box(1.11,.047,.072,0,.08,.086,m.red,gate);
    return gate;
  }
  prop(name,x,y,z,height,rotation=0) {
    const loader=new GLTFLoader();
    this.props.push(loader.loadAsync(`assets/environment/${name}/${name}_1k.gltf`).then(({scene})=>{
      const dims=new T.Box3().setFromObject(scene);
      const middle=dims.getCenter(v(0,0,0));
      scene.position.sub(v(middle.x,dims.min.y,middle.z));
      const mount=new T.Group();
      mount.scale.setScalar(height/Math.max(.01,dims.max.y-dims.min.y));
      mount.rotation.y=rotation;mount.position.set(x,y,z);mount.add(scene);this.scene.add(mount);
      scene.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});
    }));
  }
  makeLevelGeometry() {
    const m=this.mats;
    this.rampLandings={};
    this.rounded(9.59,.26,2.93,.09,0,2.60,-10.79,m.iron);
    this.box(8.05,.025,.073,0,2.75,-11.58,m.moon);
    for(const x of [-2.14,2.14]){
      this.rounded(1.48,.57,.20,.045,x,3.02,-10.96,m.dark);
      this.box(1.33,.05,.24,x,3.31,-10.96,m.alloy);
    }
    for(const x of [-4.35,-2.5,0,2.5,4.35]){
      this.box(.18,2.51,.18,x,1.26,-10.93,m.iron);
      this.beam(v(x,.11,-10.92),v(x,2.47,-9.53),.105,m.iron);
    }
    for(const x of [-4.62,-3.18,-1.68,-.2,1.3,2.8,4.62]){
      this.box(.055,.81,.065,x,3.14,-9.56,m.iron);
      this.box(.052,.78,.062,x,3.12,-12.10,m.iron);
    }
    this.box(9.16,.065,.066,0,3.52,-12.10,m.iron);
    this.box(6.15,.055,.071,0,3.54,-9.54,m.iron);
    for(const side of [-1,1]){
      const x=side*4.02;
      const start=v(x,.09,-6.66),end=v(x,2.73,-10.32);
      const halfway=start.clone().lerp(end,.5);
      const span=this.box(1.45,.132,start.distanceTo(end),0,0,0,m.iron);
      span.position.copy(halfway);
      span.quaternion.setFromUnitVectors(v(0,0,1),end.clone().sub(start).normalize());
      for(let j=0;j<10;j++){
        const p=start.clone().lerp(end,(j+.4)/10);
        this.box(1.38,.043,.073,x,p.y+.095,p.z,m.stripe);
        if(j%3===0){
          this.box(.057,.76,.055,x-.68,p.y+.41,p.z,m.iron);
          this.box(.057,.76,.055,x+.68,p.y+.41,p.z,m.iron);
        }
      }
      for(const offset of [-.68,.68]){
        this.beam(start.clone().add(v(offset,.79,0)),end.clone().add(v(offset,.79,0)),.059,m.iron);
      }
      const landingSignal=glow(0x5e748c,.28);
      this.box(.28,.18,.53,x,.09,-6.38,landingSignal);
      this.rampLandings[side<0?'west':'east']=landingSignal;
    }
    for(const [id,place] of Object.entries(places)){
      const [x,y,z]=place.p;
      const ring=new T.Mesh(new T.RingGeometry(.20,.27,24),new T.MeshBasicMaterial({color:place.cover?0x53b9a3:0x8293ba,transparent:true,opacity:.52,side:T.DoubleSide}));
      ring.position.set(x,y-.046,z);ring.rotation.x=-Math.PI/2;
      this.scene.add(ring);this.markers[id]=ring;
    }
    for(const [a,b] of links){
      const start=v(...places[a].p),end=v(...places[b].p);
      if(Math.abs(start.y-end.y)>.4)continue;
      const steps=Math.ceil(start.distanceTo(end)/.47);
      for(let i=1;i<steps;i++){
        const p=start.clone().lerp(end,i/steps);
        this.cylinder(.024,.012,p.x,p.y-.075,p.z,m.iron,this.scene,7);
      }
    }
  }
  updateRampLanding(exit,time){
    for(const [side,signal] of Object.entries(this.rampLandings)){
      const active=exit?.side===side;
      const color=active?(exit.blocked?0xff8062:0x92f6d5):0x5e748c;
      signal.color.setHex(color);
      signal.emissive.setHex(color);
      signal.emissiveIntensity=active?1.18+.35*Math.sin(time*7):.28;
    }
  }
  makeCabinet() {
    const m=this.mats;
    const cabinetX=1.90;
    this.rounded(2.45,.25,1.44,.12,cabinetX,.15,7.94,m.dark);
    this.rounded(1.86,1.60,.57,.14,cabinetX,.95,8.38,m.iron);
    this.rounded(1.38,1.13,.19,.09,cabinetX,1.03,8.00,m.dark);
    this.sockets=[];
    for(const y of [1.30,.82])for(const x of [-.41,0,.41]){
      this.rounded(.23,.36,.08,.038,cabinetX+x,y,7.88,m.rubber);
      this.sockets.push(this.box(.145,.25,.060,cabinetX+x,y,7.83,glow(0x808fae,.30)));
    }
    this.sign('RELAY','POWER CABINET','#90f1d4',cabinetX,2.15,8.23,1.88);
    this.prop('power_box_01',3.31,.38,7.78,.91,.14);
  }
  makeRover() {
    const m=this.mats,g=new T.Group();
    this.scene.add(g);
    this.rounded(.91,.39,1.03,.15,0,.31,0,surface(0x82b5b4,.27,.48),g);
    this.rounded(.67,.18,.69,.07,0,.58,-.03,m.dark,g);
    this.sphere(0,.68,.09,.25,.14,.24,m.iron,g);
    this.rounded(.30,.12,.11,.032,0,.672,.29,m.moon,g);
    this.rounded(.54,.06,.14,.024,0,.22,.54,m.sun,g);
    for(const x of [-.45,.45])for(const z of [-.33,.33]){
      this.cylinder(.168,.16,x,.17,z,m.rubber,g).rotation.z=Math.PI/2;
      this.cylinder(.088,.176,x,.17,z,m.iron,g).rotation.z=Math.PI/2;
    }
    this.beam(v(.20,.64,-.17),v(.24,1.03,-.26),.025,m.iron,g);
    this.sphere(.24,1.03,-.26,.047,.047,.047,m.violet,g);
    const pulse=new T.Mesh(new T.RingGeometry(.96,1.02,48),new T.MeshBasicMaterial({color:0x8cf5db,transparent:true,opacity:.45,side:T.DoubleSide}));
    pulse.rotation.x=-Math.PI/2;pulse.position.y=.023;g.add(pulse);
    const cargo=this.rounded(.26,.35,.12,.05,0,.80,-.33,m.sun,g);
    return {g,pulse,cargo};
  }
  makeFuses() {
    for(const item of fuses){
      const model=new T.Group();
      const [x,y,z]=places[item.place].p;
      model.position.set(x,y,z);this.scene.add(model);
      this.cylinder(.47,.17,0,.035,0,this.mats.iron,model,8);
      const lamp=glow(item.tint,1.65);
      this.cylinder(.34,.052,0,.131,0,lamp,model,8);
      const crystal=this.rounded(.33,.53,.29,.069,0,.58,0,lamp,model);
      const cap=this.rounded(.26,.075,.25,.024,0,.85,0,this.mats.iron,model);
      this.fuseModels.push({model,crystal,cap});
    }
  }
  async load() {
    await Promise.all([...this.props,...patrols.map(role=>this.loadActor(role))]);
  }
  async loadActor(role) {
    const path=`assets/cast/Retro ${role.file}/`;
    const loader=new FBXLoader();
    loader.setResourcePath(path);
    const [model,texture]=await Promise.all([
      loader.loadAsync(`${path}Retro ${role.file}.fbx`),
      new T.TextureLoader().loadAsync(`${path}${role.file} Texture.png`),
    ]);
    texture.colorSpace=T.SRGBColorSpace;
    const size=new T.Box3().setFromObject(model);
    const center=size.getCenter(v(0,0,0));
    model.position.sub(v(center.x,size.min.y,center.z));
    const group=new T.Group();
    const scaler=new T.Group();
    scaler.scale.setScalar(2.18/Math.max(.01,size.max.y-size.min.y));
    scaler.add(model);group.add(scaler);
    const bones=new Map();
    model.traverse(node=>{
      if(node.isMesh){
        node.castShadow=node.receiveShadow=true;node.frustumCulled=false;
        for(const mat of [].concat(node.material)){
          if(!mat.map)mat.map=texture;
          mat.color?.setHex(0xffffff);mat.shininess=23;mat.specular?.setHex(0x4c4144);
        }
      }
      if(!node.isBone||node.name===node.parent.name) return;
      if(node.name==='Head'&&node.parent.name!=='Chest') return;
      if(!bones.has(node.name))bones.set(node.name,node);
    });
    for(const side of ['L','R']){
      const shoulder=bones.get(`Upperarm${side}`),elbow=bones.get(`Lowerarm${side}`),hand=bones.get(`Hand${side}`);
      const spread=side==='L'?.18:-.23;
      aimBone(shoulder,elbow,v(spread,-.96,.10));
      const raised=role.name==='freddy'&&side==='R'||role.name==='chica'&&side==='L';
      aimBone(elbow,hand,raised?v(-spread,.23,.81):v(spread*.45,-.94,.18));
    }
    const parts={head:'Head',jaw:'Jaw',left:'UpperarmL',right:'UpperarmR',leftLeg:'ThighL',rightLeg:'ThighR'};
    const joints=Object.fromEntries(Object.entries(parts).map(([part,name])=>{
      const bone=bones.get(name);
      return [part,bone?{bone,x:bone.rotation.x,y:bone.rotation.y,z:bone.rotation.z}:null];
    }));
    const light=new T.PointLight(role.color,2.35,4.3,2);
    light.position.set(0,1.68,.66);group.add(light);
    const disk=new T.Mesh(new T.RingGeometry(.70,.752,32),new T.MeshBasicMaterial({color:role.color,transparent:true,opacity:.63,side:T.DoubleSide}));
    disk.rotation.x=-Math.PI/2;disk.position.y=.015;group.add(disk);
    const field=sensorField(role.senses==='hearing'?0xbfa6ff:role.color);
    field.position.y=.013;
    group.add(field);this.scene.add(group);
    this.cast.set(role.name,{group,joints,light,field,disk});
  }
  placeRover(player,time,carrying) {
    const {g,pulse,cargo}=this.rover;
    g.position.copy(player.position);g.rotation.y=player.angle;
    g.rotation.x=g.rotation.z=0;
    pulse.visible=true;
    const scale=player.moving?1.23+.33*(1+Math.sin(time*9)):.71;
    pulse.scale.setScalar(scale);pulse.material.color.setHex(player.moving?0xffca86:0x8bffe1);
    pulse.material.opacity=.56;
    cargo.visible=carrying;
  }
  placeActor(enemy,time,paused,reaches) {
    const item=this.cast.get(enemy.name);
    item.group.position.copy(enemy.position);item.group.rotation.y=enemy.angle;
    item.group.rotation.x=0;
    const stride=enemy.moving&&!paused?Math.sin(time*9)*.31:0;
    for(const [part,amount] of Object.entries({left:stride*.43,right:-stride*.43,leftLeg:-stride,rightLeg:stride,jaw:Math.sin(time*3)*.045+(enemy.state==='hunt'?.22:0)})){
      const joint=item.joints[part];
      if(joint)joint.bone.rotation.x=joint.x+amount;
    }
    if(item.joints.head)item.joints.head.bone.rotation.y=item.joints.head.y+Math.sin(time*2.2)*.13;
    const lured=enemy.state==='lured';
    const alarm=enemy.state==='hunt'||enemy.state==='search';
    const listening=enemy.warning;
    if(listening&&item.joints.head)item.joints.head.bone.rotation.y=item.joints.head.y+Math.sin((listening.until-time)*5)*.19;
    item.light.intensity=listening?5.0:alarm?6.3:2.32;
    const hearing=enemy.senses==='hearing';
    item.field.material.color.setHex(lured?0x7ce7ff:listening?0xffbd79:alarm?0xff8071:hearing?0xae9bff:enemy.color);
    item.field.material.opacity=listening?.30:alarm?.23:hearing?.114:.19;
    paintSensor(item.field,enemy.position,enemy.angle,hearing?reaches:sight.radius,hearing?Math.PI:sight.halfAngle);
    item.disk.material.color.setHex(lured?0x7ce7ff:listening?0xffbd79:alarm?0xff817a:enemy.color);
  }
  updatePatrolWarning(warning,time,dt){
    this.roomFill.intensity=T.MathUtils.damp(this.roomFill.intensity,warning?.91:1.16,4,dt);
    this.patrolFloor.visible=!!warning;
    if(warning){
      const [x,y,z]=places[warning.target].p;
      const color=warning.kind==='hunt'?0xff7667:0xffb478;
      const progress=1-(warning.until-time)/warning.duration;
      this.patrolLight.color.setHex(color);
      this.patrolLight.position.set(x,y+.65,z);
      this.patrolFloor.material.color.setHex(color);
      this.patrolFloor.material.opacity=.61+.23*progress;
      this.patrolFloor.position.set(x,y+.033,z);
      this.patrolFloor.scale.setScalar(1.62-.61*progress);
    }
    this.patrolLight.intensity=T.MathUtils.damp(this.patrolLight.intensity,warning?19:0,9,dt);
  }
  updateSecurity(scanning,heading,locked,progress,closedRamp,delta,{scanOpen=false,gateShut=null}={}) {
    this.scanField.visible=scanning;
    this.scanRing.visible=scanning;
    this.scanHead.rotation.y=heading;
    if(scanning){
      this.scanField.rotation.y=heading;
      this.scanField.material.opacity=.31;
      paintSensor(this.scanField,this.scanField.position,heading,scanner.radius,scanner.halfAngle);
      this.scanRing.material.color.setHex(locked?0xff856d:0x91f6d9);
      this.scanRing.scale.setScalar(1+progress*.34);
    }
    for(const [side,gate] of Object.entries(this.rampGates)){
      const closed=side===closedRamp;
      gate.position.y=T.MathUtils.damp(gate.position.y,closed?2.68:4.38,8,delta);
      gate.visible=closed||gate.position.y<4.30;
    }
    const dressingCol=scanning?(scanOpen?0x75f4c9:0xff816b):0x6d7788;
    this.dressingLamp.color.setHex(dressingCol);
    this.dressingLamp.emissive.setHex(dressingCol);
    this.dressingLamp.emissiveIntensity=scanning?1.9:.16;
    const groundGates=[
      [this.dressingGate,scanning&&!scanOpen],
      ...this.dressingSideGates.map(gate=>[gate,scanning]),
      ...Object.entries(this.rampExits).map(([side,gate])=>[gate,side===gateShut]),
    ];
    for(const [gate,closed] of groundGates){
      gate.position.y=T.MathUtils.damp(gate.position.y,closed?.12:2.13,10,delta);
      gate.visible=closed||gate.position.y<2.03;
    }
  }
  updateProps(time,collected,carrying,dawn) {
    for(const [index,fuse] of this.fuseModels.entries()){
      fuse.model.visible=index>=collected&&!(index===collected&&carrying);
      fuse.crystal.visible=fuse.cap.visible=index===collected;
      fuse.crystal.position.y=.62+Math.sin(time*3.7+index)*.075;
      fuse.crystal.rotation.y=time*1.28+index;
      fuse.crystal.material.emissiveIntensity=index===collected?1.78:.16;
      const socket=this.sockets[index].material;
      socket.color.setHex(index<collected?fuses[index].tint:0x57677e);
      socket.emissive.copy(socket.color);
      socket.emissiveIntensity=index<collected?1.55:.18;
    }
    this.dawn.intensity=dawn?146:0;
  }
  resize() {
    const w=this.container.clientWidth,h=this.container.clientHeight;
    if(!w||!h)return;
    this.renderer.setSize(w,h,false);
    const aspect=w/h,halfHeight=Math.max(10.7,5.78/aspect);
    Object.assign(this.camera,{top:halfHeight,bottom:-halfHeight,left:-halfHeight*aspect,right:halfHeight*aspect});
    this.camera.updateProjectionMatrix();
    this.updateCamera(1);
  }
  orbit(dx,dy) {
    this.targetSwivel=T.MathUtils.clamp(this.targetSwivel-dx*.005,-.51,.51);
    this.targetElevation=T.MathUtils.clamp(this.targetElevation+dy*.0032,.69,1.01);
  }
  updateCamera(delta) {
    if(this.camera.zoom!==1){this.camera.zoom=1;this.camera.updateProjectionMatrix();}
    this.swivel=T.MathUtils.damp(this.swivel,this.targetSwivel,12,delta);
    this.elevation=T.MathUtils.damp(this.elevation,this.targetElevation,12,delta);
    const reach=27*Math.cos(this.elevation);
    const lift=27*Math.sin(this.elevation);
    this.camera.position.set(Math.sin(this.swivel)*reach,lift+this.aim.y,this.aim.z+Math.cos(this.swivel)*reach);
    this.camera.lookAt(this.aim);this.camera.updateMatrixWorld();
  }
  place(el,position,minTop=0) {
    if(!position){el.hidden=true;return;}
    const clip=position.clone().project(this.camera);
    el.style.left=(50+50*clip.x)+'%';
    const top=(50-50*clip.y)+'%';
    el.style.top=minTop?`max(${minTop}px, ${top})`:top;
  }
  render() {this.renderer.render(this.scene,this.camera);}
}
