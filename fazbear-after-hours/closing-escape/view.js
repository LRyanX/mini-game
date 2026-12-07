import * as T from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {zones,alcoves,actorSpecs,floorAt,exitZ,escapeTiming,kitchen,breaker,musicBox,steam,bridge,cart,pressure,storageArea,exitArea} from './level.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const up=v(0,1,0);
const mat=(color,roughness=.53,metalness=.16)=>new T.MeshStandardMaterial({color,roughness,metalness});
const bright=(color,power=.8)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:power,roughness:.3});

function grain(color,lines=false){
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,128,128);
 let seed=1410;
 for(let i=0;i<1150;i++){
  seed=(seed*16807)%2147483647;
  const x=seed%128;
  seed=(seed*16807)%2147483647;
  const y=seed%128;
  g.fillStyle=i%4?'#14122320':'#eecca623';
  g.fillRect(x,y,lines?12+seed%22:2,1);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;
 return t;
}

function labelTexture(word,small,ink){
 const c=document.createElement('canvas');c.width=640;c.height=176;
 const g=c.getContext('2d');
 g.fillStyle='#152128';g.fillRect(0,0,640,176);
 g.strokeStyle=ink;g.lineWidth=4;g.strokeRect(11,11,618,154);
 g.fillStyle=ink;g.textAlign='center';g.font='bold 67px sans-serif';
 g.fillText(word,320,91,596);
 g.fillStyle='#d4d6b5';g.font='bold 26px sans-serif';g.fillText(small,320,138,590);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function morningTexture(){
 const c=document.createElement('canvas');c.width=384;c.height=256;
 const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,0,256);
 sky.addColorStop(0,'#536c9b');sky.addColorStop(.58,'#829cb1');sky.addColorStop(1,'#efb480');
 g.fillStyle=sky;g.fillRect(0,0,384,256);
 g.fillStyle='#ffe0a4';g.beginPath();g.arc(220,181,24,0,Math.PI*2);g.fill();
 for(const [x,y,width] of [[0,203,56],[52,219,41],[91,197,42],[130,229,30],[260,222,29],[286,198,49],[332,208,52]]){
  g.fillStyle='#43505c';g.fillRect(x,y,width,256-y);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function steamTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const g=canvas.getContext('2d'),gradient=g.createRadialGradient(32,32,1,32,32,31);
 gradient.addColorStop(0,'#effaffba');gradient.addColorStop(.45,'#deeff87d');gradient.addColorStop(1,'#dfedff00');
 g.fillStyle=gradient;g.fillRect(0,0,64,64);
 return new T.CanvasTexture(canvas);
}
function sparkTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=48;
 const g=canvas.getContext('2d'),gradient=g.createRadialGradient(24,24,1,24,24,24);
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.22,'#ffffffd0');gradient.addColorStop(1,'#fff0');
 g.fillStyle=gradient;g.fillRect(0,0,48,48);
 return new T.CanvasTexture(canvas);
}
function poseArm(joint,elbow,side){
 if(!joint||!elbow)return;
 joint.updateWorldMatrix(true,true);
 const before=elbow.getWorldPosition(v()).sub(joint.getWorldPosition(v())).normalize();
 const target=v(side*.19,-.98,.1).normalize();
 const parent=joint.parent.getWorldQuaternion(new T.Quaternion());
 joint.quaternion.premultiply(parent.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(before,target)).multiply(parent));
}

export class Corridor {
 constructor(element){
  this.root=element;
  this.scene=new T.Scene();
  this.scene.background=new T.Color(0x101822);
  this.scene.fog=new T.Fog(0x121825,10,30);
  this.camera=new T.PerspectiveCamera(85,1,.05,66);
  this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
  this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.toneMapping=T.ACESFilmicToneMapping;
  this.renderer.toneMappingExposure=1.16;
  element.append(this.renderer.domElement);
  this.models={};this.pockets=[];this.zoneIndicators=[];this.geometry=new Map();
  this.m={
   plaster:mat(0x727f7b,.75,.03),charcoal:mat(0x363a45,.63,.22),steel:mat(0x829091,.32,.63),
   frame:mat(0x394853,.46,.49),roof:mat(0x363f4b,.82,.13),warm:mat(0xbf906a,.66,.04),
   white:mat(0xc8c1a6,.59,.08),brick:mat(0x89675e,.71,.04),wood:mat(0x8e6352,.64,.12),
   purple:mat(0x633b60,.78,.06),amber:bright(0xffb667,1.01),mint:bright(0x77f6d3,.82),
   ice:bright(0x9dccff,.69),red:bright(0xff6351,1.2),pipe:mat(0x8f6660,.49,.35),
  };
  this.m.floor=new T.MeshStandardMaterial({map:grain('#6c6f64',true),roughness:.68});
  this.m.deck=new T.MeshStandardMaterial({map:grain('#636e80',true),roughness:.38,metalness:.53});
  this.m.panel=new T.MeshStandardMaterial({map:grain('#a29b81'),roughness:.69});
  this.fill=new T.HemisphereLight(0xa7c7ef,0x755758,1.28);this.scene.add(this.fill);
  this.front=this.light(0xffe1bb,16,10);
  this.distanceLamp=this.light(0x7cc6ed,13,10);
  this.threat=this.light(0xff6d69,0,10);
  this.exitGlow=this.light(0x9dffdf,15,9);
  this.exitGlow.position.set(0,2.40,exitZ-.75);
  this.morning=this.light(0xffbd89,0,19);
  this.morning.position.set(0,4.1,exitZ-5.8);
  this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.build();
  this.camera.position.set(0,1.63,3.3);
  this.camera.lookAt(0,1.54,-7);
  this.resize();new ResizeObserver(()=>this.resize()).observe(element);
 }
 light(color,intensity,range){
  const light=new T.PointLight(color,intensity,range,2);
  this.scene.add(light);return light;
 }
 box(w,h,d,x,y,z,material,parent=this.scene){
  const key=w+'|'+h+'|'+d;
  if(!this.geometry.has(key))this.geometry.set(key,new T.BoxGeometry(w,h,d));
  const mesh=new T.Mesh(this.geometry.get(key),material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 pipe(a,b,r,material,parent=this.scene){
  const from=v(...a),to=v(...b),dir=to.clone().sub(from);
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,dir.length(),10),material);
  mesh.position.copy(from).lerp(to,.5);mesh.quaternion.setFromUnitVectors(up,dir.normalize());parent.add(mesh);
  return mesh;
 }
 sign(word,small,x,y,z,w,ink='#aaf5da'){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,w*.275),new T.MeshBasicMaterial({map:labelTexture(word,small,ink),toneMapped:false}));
  mesh.position.set(x,y,z);this.scene.add(mesh);
 }
 frame(z,w=4,roof=2.91,color=this.m.ice){
  const y=floorAt(z),m=this.m;
  for(const x of [-w/2,w/2]){
   this.box(.22,roof,.37,x,y+roof/2,z,m.frame);
   this.box(.08,roof-.60,.07,x,y+roof/2,z+.22,m.steel);
  }
  this.box(w+.30,.19,.36,0,y+roof-.06,z,m.frame);
  this.box(w*.40,.046,.105,0,y+roof-.16,z+.17,color);
 }
 floor(width,beg,end,material){
  const a=v(0,floorAt(beg)-.076,beg),b=v(0,floorAt(end)-.076,end),run=b.clone().sub(a);
  const mesh=this.box(width,.14,run.length(),0,0,0,material);
  mesh.position.copy(a).lerp(b,.5);
  mesh.rotation.x=Math.atan2(run.y,-run.z);
  return mesh;
 }
 wall(x,a,b,style,section){
  if(a-b<.012)return;
  const m=this.m,y=floorAt((a+b)/2),h=section>=3?3.52:2.93,mid=(a+b)/2,len=a-b;
  this.box(.20,h,len,x,y+h/2,mid,style);
  this.box(.051,.71,len,x-Math.sign(x)*.119,y+.36,mid,m.charcoal);
  this.box(.081,.055,len,x-Math.sign(x)*.13,y+.77,mid,m.steel);
  this.box(.070,.046,len,x-Math.sign(x)*.129,y+2.09,mid,section===0?m.purple:m.frame);
 }
 hall(section,front,back,width,style,material){
  const m=this.m;
  this.floor(width+.25,front,back,material);
  this.box(width+.25,.18,front-back,0,section>=3?3.63:3.02,(front+back)/2,m.roof);
  for(const side of [-1,1]){
   const openings=alcoves.filter(a=>a.area===section&&a.side===side);
   let last=front;
   for(const pocket of openings){
    this.wall(side*width/2,last,pocket.z+pocket.depth,style,section);
    this.buildPocket(pocket,width*.5,style);
    last=pocket.z-pocket.depth;
   }
   this.wall(side*width/2,last,back,style,section);
  }
  for(let z=front-1.35;z>back+.5;z-=3.83){
   this.box(width*.94,.14,.24,0,section>=3?3.43:2.93,z,m.frame);
   this.box(.92,.055,.24,0,section>=3?3.34:2.82,z,section===0?m.amber:m.ice);
   for(const x of [-width*.39,width*.39])this.box(.047,.023,.36,x,.013,z,m.white);
  }
 }
 buildPocket(pocket,edge,style){
  const m=this.m,{side,z,depth}=pocket,y=floorAt(z);
  const center=side*(edge+.77);
  const signal=bright(0x6ac5b3,.76);
  this.box(1.73,.15,depth*2+.16,center,y-.075,z,m.deck);
  this.box(.21,2.75,depth*2+.15,side*(edge+1.62),y+1.37,z,style);
  this.box(1.66,2.75,.19,center,y+1.38,z-depth-.05,m.charcoal);
  this.box(1.66,2.75,.19,center,y+1.38,z+depth+.05,m.charcoal);
  this.box(1.64,.19,depth*2,center,y+2.79,z,m.roof);
  for(const offset of [-1,1]){
   this.box(.13,2.22,.14,side*(edge-.03),y+1.11,z+offset*depth*.91,m.steel);
   this.box(.095,1.02,.075,side*(edge-.10),y+.84,z+offset*depth*.91,signal);
   this.box(.13,.04,.50,side*(edge-.17),y+.026,z+offset*depth*.82,signal);
  }
  this.box(.12,.09,depth*1.56,side*(edge-.038),y+2.47,z,signal);
  for(const offset of [-.42,.42]){
   const chevron=new T.Shape();
   chevron.moveTo(-.26,-.15);chevron.lineTo(.26,0);chevron.lineTo(-.26,.15);chevron.lineTo(-.05,0);chevron.closePath();
   const arrow=new T.Mesh(new T.ShapeGeometry(chevron),signal);
   arrow.rotation.x=-Math.PI/2;
   if(side<0)arrow.rotation.z=Math.PI;
   arrow.position.set(side*(edge-.52),y+.025,z+offset);this.scene.add(arrow);
  }
  this.box(.53,.56,.78,side*(edge+1.26),y+.28,z-.34,m.wood);
  this.box(.58,.09,.8,side*(edge+1.26),y+.59,z-.34,m.frame);
  this.baySigns??=new Map();
  for(const facing of [1,-1]){
   const pointsLeft=side*facing>0;
   const arrow=pointsLeft?'‹':'›';
   if(!this.baySigns.has(arrow)){
    this.baySigns.set(arrow,new T.MeshBasicMaterial({map:labelTexture(arrow,'Hall','#a6eed1'),toneMapped:false}));
   }
   const sign=new T.Mesh(new T.PlaneGeometry(.77,.34),this.baySigns.get(arrow));
   sign.position.set(center,y+1.67,z-facing*(depth-.052));
   sign.rotation.y=facing===1?0:Math.PI;
   this.scene.add(sign);
  }
  this.pockets.push({pocket,signal});
 }
 build(){
  const m=this.m;
  this.hall(0,4.8,-13.08,4.1,m.panel,m.floor);
  this.hall(1,-13.08,-32.02,7.0,m.plaster,m.floor);
  this.hall(3,-49.10,zones[storageArea].start,4.6,m.brick,m.deck);
  this.hall(storageArea,zones[storageArea].start,zones[storageArea].end,4.6,m.panel,m.deck);
  this.hall(exitArea,zones[exitArea].start,exitZ-.42,4.6,m.brick,m.floor);
  this.gallery();
  for(const [i,zone] of zones.entries()){
   const z=zone.start-.47,w=i===1?5.1:i>=3?4.16:3.93;
   this.frame(z,w,i>=3?3.43:2.90,i===0?m.amber:i===3?m.red:m.ice);
   this.sign(zone.english,'FAZBEAR  •  SERVICE',0,floorAt(z)+(i>=3?2.98:2.62),z+.24,i===0?2.6:2.2,i===3?'#ffb28a':'#a9e9e4');
   const signal=bright(0x8e8981,.34);
   for(const side of [-1,1]){
    this.box(.20,.17,.12,side*(w/2-.19),floorAt(z)+2.15,z+.21,signal);
   }
   this.zoneIndicators.push(signal);
  }
  this.party();
  this.kitchen();
  this.loading();
  this.scenery();
  this.vestibule();
 }
 party(){
  const m=this.m;
  for(const side of [-1,1]){
   for(let i=0;i<11;i++){
    const z=.91-i*1.19;
    if(alcoves.some(p=>p.area===0&&p.side===side&&Math.abs(p.z-z)<p.depth))continue;
    this.box(.105,.145,.58,side*1.91,1.03,z,i%2?m.white:m.purple);
    this.box(.046,.073,.09,side*1.882,.64,z,m.warm);
   }
   this.box(.50,.53,.69,side*1.68,.265,1.76,m.wood);
   this.box(.53,.08,.72,side*1.68,.57,1.76,m.steel);
  }
  for(let i=0;i<9;i++){
   const x=(i-4)*.44;
   const flag=new T.Mesh(new T.CircleGeometry(.21,3),[m.amber,m.purple,m.mint,m.ice][i%4]);
   flag.position.set(x,2.56+(x*x)*.08,-3.50);flag.rotation.z=Math.PI/3;this.scene.add(flag);
  }
  this.frame(-5.14,3.86,2.90,m.amber);
  this.frame(-10.88,3.86,2.90,m.amber);
  this.musicLamp=bright(0xd9a879,.52);
  this.box(.25,.27,.48,-2.63,1.34,musicBox.lever-.51,m.steel);
  this.box(.12,.19,.27,-2.50,1.43,musicBox.lever-.49,this.musicLamp);
  this.box(.31,.09,.40,-2.56,1.21,musicBox.lever-.48,m.warm);
  this.box(.53,.54,.62,2.84,.27,musicBox.source,m.wood);
  this.box(.59,.11,.64,2.84,.57,musicBox.source,m.frame);
  this.box(.27,.13,.29,2.80,.63,musicBox.source,this.musicLamp);
 }
 kitchen(){
  const m=this.m;
  this.kitchenLights={};
  this.steamLights={};this.steamPuffs={};
  const smoke=steamTexture();
  for(const [a,b] of [[kitchen.gate,kitchen.gap[1]],[kitchen.gap[0],kitchen.join]]){
   this.box(.30,2.53,a-b,0,1.27,(a+b)/2,m.frame);
   for(const x of [-.16,.16])this.box(.04,.23,a-b,x,2.05,(a+b)/2,m.steel);
  }
  for(const side of [-1,1]){
   const x=side*kitchen.lane;
   const sign=side<0?'PREP':'DISH';
   this.sign(sign,'←   SERVICE   →',x,2.67,-17.37,1.83,side<0?'#71e6d5':'#ffc484');
   const signal=bright(0x87e8cf,.55);
   this.box(.27,.21,.11,x,2.28,-17.31,signal);
   this.kitchenLights[side]=signal;
   const pressure=bright(0x98968b,.32);
   this.steamLights[side]=pressure;
   for(const z of [steam.front-.32,steam.back+.31]){
    this.pipe([side*3.37,2.28,z],[side*2.38,2.28,z],.068,m.pipe);
    this.box(.43,.23,.35,side*2.31,2.21,z,m.frame);
    this.box(.22,.05,.11,side*2.29,2.11,z+.10,pressure);
   }
   this.steamPuffs[side]=Array.from({length:17},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,opacity:0,depthWrite:false,color:0xd8ecfd}));
    sprite.visible=false;this.scene.add(sprite);return sprite;
   });
   for(let i=0;i<10;i++){
    const z=-18.46-i*1.05;
    this.box(.34,.024,.25,x,.022,z,side<0?m.mint:m.amber);
    if(i%2===0){
     this.box(.44,.84,.85,side*3.16,.42,z,m.steel);
     this.box(.53,.082,.94,side*3.12,.89,z,m.frame);
    }
   }
  }
  this.valveLamp=bright(0xffbb7a,.80);
  this.box(.33,.43,.35,0,1.26,steam.valve,m.frame);
  this.pipe([0,.07,steam.valve],[0,1.58,steam.valve],.075,m.pipe);
  const ring=new T.Mesh(new T.TorusGeometry(.25,.047,11,32),this.valveLamp);
  ring.position.set(0,1.32,steam.valve+.22);this.scene.add(ring);
  this.valveSpoke=this.box(.07,.42,.045,0,1.32,steam.valve+.24,this.valveLamp);
  this.frame(-26.1,6.66,2.89,m.ice);
 }
 gallery(){
  const m=this.m;
  this.floor(4.24,-32,-36.90,m.deck);this.floor(4.25,-36.90,bridge.front,m.deck);
  this.floor(4.25,bridge.back,-45.9,m.deck);this.floor(4.24,-45.9,-49.13,m.deck);
  this.box(5.60,.12,.86,0,2.397,bridge.crossing,m.deck);
  this.bridgeDeck=new T.Group();this.bridgeDeck.position.set(0,2.42,bridge.front);this.scene.add(this.bridgeDeck);
  const span=bridge.front-bridge.back;
  this.box(2.46,.14,span,0,0,-span*.50,m.deck,this.bridgeDeck);
  for(let n=0;n<8;n++)this.box(2.40,.025,.073,0,.081,-(n+.5)*span/8,n%3===0?m.amber:m.steel,this.bridgeDeck);
  this.bridgeDeck.rotation.x=Math.PI*.47;
  this.bridgeLamp=bright(0xff9b74,.79);
  this.box(.25,.42,.29,2.67,3.76,bridge.wheel-.92,m.frame);
  this.box(.095,.21,.20,2.52,3.82,bridge.wheel-.90,this.bridgeLamp);
  const wheel=new T.Mesh(new T.TorusGeometry(.181,.030,10,32),this.bridgeLamp);
  wheel.position.set(2.51,3.82,bridge.wheel-.90);wheel.rotation.y=Math.PI/2;this.scene.add(wheel);
  this.box(.18,.31,.26,1.84,3.72,bridge.back-.67,m.frame);
  this.box(.06,.16,.15,1.72,3.74,bridge.back-.64,this.bridgeLamp);
  this.box(11.8,.27,16.95,0,-.27,-40.55,m.charcoal);
  for(const side of [-1,1]){
   this.box(.35,5.9,17.04,side*5.6,2.52,-40.46,m.charcoal);
   for(let j=0;j<8;j++){
    const z=-33.2-j*1.93;
    this.box(.42,4.60,.46,side*5.25,2.29,z,m.frame);
    this.box(.22,.065,.38,side*4.98,2.39,z,j%2===0?m.mint:m.amber);
    this.box(.79,.96,.9,side*3.87,.44,z,m.wood);
   }
   for(let z=-32.25;z>-49;z-=1.1){
    const y=floorAt(z);
    if(alcoves.some(p=>p.area===2&&p.side===side&&Math.abs(z-p.z)<p.depth+.10))continue;
    this.box(.098,.91,.098,side*2.11,y+.45,z,m.steel);
    const next=Math.max(-49,z-1.08);
    if(!alcoves.some(p=>p.area===2&&p.side===side&&Math.abs((z+next)/2-p.z)<p.depth+.05))this.pipe([side*2.11,y+.92,z],[side*2.11,floorAt(next)+.92,next],.046,m.steel);
   }
  }
  for(const pocket of alcoves.filter(p=>p.area===2))this.buildPocket(pocket,2.1,m.plaster);
  for(const z of [-36.88,-41.1,-45.45]){
   const y=floorAt(z);
   this.box(4.35,.09,.21,0,y+.045,z,m.frame);
   this.box(8.4,.37,.31,0,y+3.02,z,m.frame);
   this.box(.97,.079,.16,0,y+2.83,z,m.ice);
  }
  const rampY=floorAt(-34.29);
  this.sign('CATWALK','UPPER SERVICE',0,rampY+2.87,-34.29,2.14);
 }
 loading(){
  const m=this.m;
  for(const side of [-1,1]){
   this.pipe([side*2.04,3.04,-49.4],[side*2.04,3.04,-66.69],.10,m.pipe);
   for(const z of [-51.08,-56.19,-61.19,-65.09]){
    this.box(.32,1.04,.61,side*2.06,.52,z,m.wood);
    this.box(.32,.10,.65,side*2.06,1.06,z,m.frame);
   }
  }
  this.frame(-55.8,4.26,3.25,m.red);
  this.frame(-61.0,4.26,3.25,m.red);
  this.breakerBoxes={};
  for(const side of [-1,1]){
   const signal=bright(0x77f6d3,.60);
   this.box(.30,.52,.37,side*2.46,1.43,breaker.z-.72,m.frame);
   this.box(.10,.31,.18,side*2.66,1.43,breaker.z-.71,signal);
   this.box(.13,.09,.12,side*2.72,1.43,breaker.z-.71,m.frame);
   this.box(.38,.21,.086,side*2.17,2.03,breaker.z+.79,signal);
   this.breakerBoxes[side]=signal;
  }
  this.interlock=new T.Group();this.interlock.position.z=breaker.shutter;this.scene.add(this.interlock);
  this.box(4.55,2.88,.17,0,1.44,0,m.frame,this.interlock);
  for(let i=0;i<12;i++)this.box(4.38,.030,.055,0,.14+i*.23,.104,i%4===0?m.steel:m.charcoal,this.interlock);
  this.box(1.05,.095,.06,0,1.72,.13,m.red,this.interlock);
 }
 scenery(){
  const m=this.m;
  const fabric=mat(0x465e5f,.9,.03);
  for(const side of [-1,1]){
   for(const z of [-69.90,-74.30,-77.14,-82.92]){
    if(alcoves.some(bay=>bay.area===storageArea&&bay.side===side&&Math.abs(bay.z-z)<bay.depth+.38))continue;
    this.box(.37,2.21,.77,side*2.01,1.11,z,m.frame);
    for(const y of [.31,.85,1.40,1.94])this.box(.49,.060,.83,side*2.01,y,z,m.steel);
    this.box(.40,.38,.53,side*1.98,.55,z,m.wood);
    this.box(.14,1.48,.49,side*1.99,1.55,z-.56,fabric);
   }
   this.box(.038,.026,8.79,side*.86,.028,(cart.start+cart.park)/2,m.steel);
  }
  this.box(2.15,.019,.13,0,.036,cart.park,m.amber);
  this.sign('PARK','SCENERY CART',0,2.55,cart.park-.28,1.56,'#f5d098');
  this.trolley=new T.Group();this.scene.add(this.trolley);
  this.box(1.75,.22,.80,0,.25,0,m.steel,this.trolley);
  this.box(1.68,.80,.27,0,.83,-.09,fabric,this.trolley);
  this.box(1.74,.064,.31,0,1.26,-.09,m.steel,this.trolley);
  this.box(1.35,.095,.10,0,.76,.43,m.amber,this.trolley);
  for(const x of [-.74,.74]){
   this.box(.065,1.07,.13,x,.75,-.08,m.frame,this.trolley);
   this.box(.22,.30,.29,x,.17,.29,m.charcoal,this.trolley);
  }
 }
 vestibule(){
  const m=this.m;
  for(const side of [-1,1]){
   this.pipe([side*2.11,3.07,zones[exitArea].start-.36],[side*2.11,3.07,pressure.gate-.76],.096,m.pipe);
   for(const z of [pressure.first,pressure.second])this.pipe([side*2.17,3.08,z],[side*2.17,1.04,z],.072,m.pipe);
  }
  this.pressureValves=[];
  for(const [stage,z] of [pressure.first,pressure.second].entries()){
   for(const side of [-1,1]){
    const signal=bright(0x779986,.42);
    this.box(.47,.30,.08,side*2.10,2.03,z+.73,signal);
    this.box(.27,.45,.35,side*2.48,1.38,z-.69,m.frame);
    const valve=new T.Mesh(new T.TorusGeometry(.183,.036,12,28),signal);
    valve.rotation.y=Math.PI/2;valve.position.set(side*2.34,1.41,z-.68);this.scene.add(valve);
    const beacon=new T.Group();
    beacon.position.set(side*1.86,2.30,z+.90);this.scene.add(beacon);
    const badge=new T.Mesh(new T.PlaneGeometry(.65,.35),new T.MeshBasicMaterial({map:labelTexture(stage===0?'①':'②','OPEN','#afffe0'),toneMapped:false,side:T.DoubleSide}));
    beacon.add(badge);
    const lead=new T.Shape();
    lead.moveTo(0,-.24);lead.lineTo(.15,.09);lead.lineTo(-.15,.09);lead.closePath();
    const arrow=new T.Mesh(new T.ShapeGeometry(lead),new T.MeshBasicMaterial({color:0x9effdb,side:T.DoubleSide,toneMapped:false}));
    arrow.position.set(0,-.29,.023);beacon.add(arrow);
    const trail=new T.Mesh(new T.RingGeometry(.22,.28,20),new T.MeshBasicMaterial({color:0xa4ffdb,side:T.DoubleSide,toneMapped:false}));
    trail.rotation.x=-Math.PI/2;trail.position.set(side*1.66,.019,z+.08);this.scene.add(trail);
    this.pressureValves.push({stage,side,signal,beacon,trail,arrow});
   }
   this.sign(stage===0?'VALVE 1':'VALVE 2','PRESSURE RELAY',0,2.72,z+1.36,1.71,'#ffbba5');
  }
  this.frame(pressure.gate,4.25,3.35,m.red);
  this.pressureShutter=new T.Group();this.pressureShutter.position.z=pressure.gate;this.scene.add(this.pressureShutter);
  this.box(4.54,2.81,.23,0,1.40,0,m.frame,this.pressureShutter);
  for(let i=0;i<10;i++)this.box(4.38,.04,.07,0,.16+i*.258,.15,i%2?m.charcoal:m.steel,this.pressureShutter);
  this.box(1.28,.099,.07,0,1.73,.16,m.red,this.pressureShutter);
  this.sign('EXIT','HOLD TO RELEASE',0,2.73,exitZ-.26,2.21);
  this.gate=new T.Group();this.gate.position.set(0,0,exitZ-.35);this.scene.add(this.gate);
  this.box(2.43,2.48,.20,0,1.24,0,m.frame,this.gate);
  for(let i=0;i<10;i++)this.box(2.34,.042,.045,0,.13+i*.235,.12,i%3===0?m.steel:m.charcoal,this.gate);
  this.box(.30,.41,.081,.91,1.18,.131,m.mint,this.gate);
  this.floor(5.40,exitZ-.40,exitZ-8.1,m.floor);
  for(const side of [-1,1]){
   this.box(.32,2.65,8.4,side*2.70,1.32,exitZ-4.5,m.brick);
   for(const z of [exitZ-1.8,exitZ-4.8])this.box(.074,.48,.39,side*2.49,1.79,z,m.mint);
  }
  this.floor(6.4,exitZ-7.9,exitZ-14.1,m.floor);
  const sky=new T.Mesh(new T.PlaneGeometry(16,9),new T.MeshBasicMaterial({map:morningTexture(),toneMapped:false,fog:false}));
  sky.position.set(0,4.2,exitZ-13.95);this.scene.add(sky);
  this.buildExitEffect();
 }
 buildExitEffect(){
  const m=this.m;
  this.exitLock=bright(0xff9e63,.72);
  for(const side of [-1,1]){
   this.box(.27,.58,.20,side*1.27,1.31,exitZ-.08,m.frame);
   this.box(.11,.31,.087,side*1.27,1.32,exitZ+.045,this.exitLock);
  }
  this.exitLights=Array.from({length:9},(_,i)=>{
   const glow=bright(0x6fa998,.35),z=exitZ+1.84-i*.83;
   for(const side of [-1,1]){
    this.box(.24,.053,.37,side*(i<3?1.48:1.85),.047,z,m.frame);
    this.box(.115,.029,.25,side*(i<3?1.48:1.85),.082,z,glow);
   }
   return glow;
  });
  this.exitFlash=new T.Sprite(new T.SpriteMaterial({map:sparkTexture(),color:0xffdcab,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
  this.exitFlash.position.set(.08,1.73,exitZ-.58);
  this.exitFlash.scale.set(5.3,3.7,1);
  this.scene.add(this.exitFlash);
  this.exitRays=[];
  for(let i=0;i<4;i++){
   const offset=i-1.5,side=i%2?-1:1;
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute([
    offset*.28,2.58,exitZ-.80,offset*.28+.24,2.42,exitZ-.80,offset*.69+side*.67,.21,exitZ+4.4,
    offset*.28+.24,2.42,exitZ-.80,offset*.69+side*.67+.91,.24,exitZ+4.4,offset*.69+side*.67,.21,exitZ+4.4,
   ],3));
   geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,0,1,1,0,1],2));
   const material=new T.ShaderMaterial({
    uniforms:{strength:{value:0},tint:{value:new T.Color(i%2?0xbcfff0:0xffce8f)}},
    vertexShader:'varying vec2 rayUv; void main(){rayUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float strength; uniform vec3 tint; varying vec2 rayUv; void main(){float edge=sin(3.14159*rayUv.x);float falloff=(1.0-rayUv.y)*(1.0-rayUv.y);gl_FragColor=vec4(tint,edge*falloff*strength);}',
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   });
   const ray=new T.Mesh(geometry,material);ray.visible=false;this.exitRays.push(ray);this.scene.add(ray);
  }
  this.exitDust=new Float32Array(104*3);
  const dustGeometry=new T.BufferGeometry();
  dustGeometry.setAttribute('position',new T.BufferAttribute(this.exitDust,3));
  const colors=new Float32Array(this.exitDust.length);
  for(let i=0;i<104;i++){
   const tint=new T.Color(i%3===0?0x88f9e1:0xffca83);
   colors.set([tint.r,tint.g,tint.b],i*3);
  }
  dustGeometry.setAttribute('color',new T.BufferAttribute(colors,3));
  this.escapeSparks=new T.Points(dustGeometry,new T.PointsMaterial({map:sparkTexture(),size:.11,opacity:0,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  this.escapeSparks.frustumCulled=false;
  this.escapeSparks.visible=false;
  this.scene.add(this.escapeSparks);
 }
 drawExitEffect(time,outside){
  const smooth=T.MathUtils.smoothstep;
  const light=outside?1:time<0?0:smooth(time,.29,1.46);
  this.exitLock.emissive.setHex(outside||time>=.24?0x91ffda:0xffa471);
  this.exitLock.emissiveIntensity=.68+(outside?1.0:smooth(time,.02,.35)*1.46);
  for(const [i,signal] of this.exitLights.entries()){
   const lit=outside?1:time<0?0:smooth(time,.36+i*.095,.76+i*.095);
   signal.emissiveIntensity=.32+lit*3.9;
   signal.emissive.setHex(i%3===0?0xffd99b:0x8afbe6);
  }
  const burst=time<0?0:smooth(time,.32,.71)*(1-smooth(time,1.02,1.84));
  this.exitFlash.material.opacity=burst*(this.reducedMotion?.30:.78);
  this.exitFlash.visible=burst>.002;
  for(const [i,ray] of this.exitRays.entries()){
   const value=burst*(this.reducedMotion?.12:.35+i*.046);
   ray.visible=value>.001;
   ray.material.uniforms.strength.value=value;
  }
  const dust=smooth(time,.39,.73)*(1-smooth(time,2.49,3.28));
  this.escapeSparks.visible=!this.reducedMotion&&dust>.012;
  if(this.escapeSparks.visible){
   for(let i=0;i<104;i++){
    const offset=i*3,side=i%2===0?-1:1;
    const age=Math.max(0,time-.44-(i%13)*.037);
    const launch=i<56;
    const spread=Math.sin(i*1.79)*.41;
    this.exitDust[offset]=launch?side*(1.02-age*.45)+spread*age:Math.sin(i*2.77)*(1.66+age*.57);
    this.exitDust[offset+1]=launch?1.12+(i%9)*.16+age*(.74+spread)-age*age*.62:.23+(i%11)*.23+age*(.69+spread)-age*age*.11;
    this.exitDust[offset+2]=launch?exitZ-.50+age*(1.71+spread):exitZ-2.0-(i%8)*.53+age*.55;
   }
   this.escapeSparks.material.opacity=dust*.93;
   this.escapeSparks.geometry.attributes.position.needsUpdate=true;
  }
  return light;
 }
 async loadActors(){
  this.models=Object.fromEntries(await Promise.all(Object.entries(actorSpecs).map(async ([id,spec])=>{
   const base=`assets/cast/Retro ${spec.file}/`;
   const loader=new FBXLoader();loader.setResourcePath(base);
   const [body,texture]=await Promise.all([loader.loadAsync(`${base}Retro ${spec.file}.fbx`),new T.TextureLoader().loadAsync(`${base}${spec.file} Texture.png`)]);
   texture.colorSpace=T.SRGBColorSpace;
   const bounds=new T.Box3().setFromObject(body),center=bounds.getCenter(v());
   body.position.sub(v(center.x,bounds.min.y,center.z));
   const model=new T.Group(),rig=new T.Group(),bones=new Map();
   rig.scale.setScalar(2.09/(bounds.max.y-bounds.min.y));rig.add(body);model.add(rig);this.scene.add(model);
   body.traverse(node=>{
    if(node.isMesh){
     node.frustumCulled=false;
     for(const material of [].concat(node.material)){
      material.map??=texture;material.color?.setHex(0xffffff);material.shininess=24;material.specular?.setHex(0x645351);
     }
    }
    if(node.isBone&&node.name!==node.parent?.name&&!bones.has(node.name)&&!(node.name==='Head'&&node.parent.name!=='Chest'))bones.set(node.name,node);
   });
   for(const [suffix,sign] of [['L',1],['R',-1]])poseArm(bones.get('Upperarm'+suffix),bones.get('Lowerarm'+suffix),sign);
   const joints=Object.fromEntries(['Head','Jaw','UpperarmL','UpperarmR','ThighL','ThighR'].filter(name=>bones.has(name)).map(name=>[name,{bone:bones.get(name),rest:bones.get(name).rotation.clone()}]));
   model.visible=false;
   return [id,{model,rig,joints}];
  })));
 }
 reset(p){
  this.camera.position.set(p.x,floorAt(p.z)+1.65,p.z);
 }
 draw(p,actor,area,time,dt,shot,latch,covered,warnings,activeLane,power,mechanisms){
  const y=floorAt(p.z);
  const crouch=area===storageArea&&mechanisms.trolley.pushing?.24:0;
  const goal=v(p.x,y+1.63-crouch+(shot?.kind==='hit'?Math.sin(shot.elapsed*28)*.075:Math.sin(time*10)*p.step*.032),p.z);
  this.camera.position.lerp(goal,1-Math.exp(-dt*13));
  const aim=v(Math.sin(p.yaw),p.pitch-.065,-Math.cos(p.yaw)).add(this.camera.position);
  this.camera.lookAt(aim);
  this.front.position.set(p.x*.73,y+2.55,p.z-1.18);
  this.front.intensity=T.MathUtils.damp(this.front.intensity,covered?18:area===0?26:21,5,dt);
  this.front.color.setHex(area===1?0xb7e1e8:area===2?0xc7cff8:0xffd8b1);
  this.distanceLamp.position.set(actor?.x??0,actor?floorAt(actor.z)+2.30:y+2.30,actor?.z??p.z-7.15);
  this.distanceLamp.intensity=actor?19:12;
  this.threat.position.set(actor?.x??0,actor?floorAt(actor.z)+1.55:y+1.55,actor?.z??p.z-5);
  const alarm=actor&&['windup','rush'].includes(actor.status);
  this.threat.intensity=T.MathUtils.damp(this.threat.intensity,alarm?22:mechanisms.sight*25,6,dt);
  this.fill.intensity=T.MathUtils.damp(this.fill.intensity,shot?.kind==='escape'?1.55:alarm?.92:1.22,4,dt);
  for(const [i,signal] of this.zoneIndicators.entries()){
   signal.color.setHex(i===area&&alarm?0xff6b53:0x92e2ce);signal.emissive.copy(signal.color);
   signal.emissiveIntensity=i===area?.98:.25;
  }
  for(const {pocket,signal} of this.pockets){
   signal.emissiveIntensity=warnings.includes(pocket)?2.34:p.bay===pocket?1.18:.68;
  }
  for(const [side,signal] of Object.entries(this.kitchenLights)){
   const occupied=Number(side)===activeLane;
   signal.color.setHex(occupied?0xff7a58:0x87e8cf);signal.emissive.copy(signal.color);
   signal.emissiveIntensity=occupied?2.42:.70;
  }
  this.musicLamp.emissiveIntensity=mechanisms.music?1.45+.65*Math.sin(time*7):.44;
  this.bridgeDeck.rotation.x=(1-mechanisms.deck)*Math.PI*.47;
  this.bridgeLamp.emissive.setHex(mechanisms.wheel?0x91f5cf:0xffab75);
  this.bridgeLamp.emissiveIntensity=mechanisms.wheel?1.35:.48;
  this.valveLamp.emissive.setHex(mechanisms.venting?0xa4eede:0xffbf80);
  this.valveSpoke.rotation.z=T.MathUtils.damp(this.valveSpoke.rotation.z,mechanisms.venting?1.35:0,7,dt);
  for(const [side,puffs] of Object.entries(this.steamPuffs)){
   const active=Number(side)===mechanisms.steamLane&&mechanisms.steam!=='clear';
   const hot=active&&mechanisms.steam==='hot';
   const signal=this.steamLights[side],color=hot?0xff7259:active?0xffc67d:0x87929b;
   signal.emissive.setHex(color);signal.emissiveIntensity=hot?2.2:active?1.36:.28;
   for(const [i,sprite] of puffs.entries()){
    sprite.visible=active;
    if(!active)continue;
    const cycle=(time*(hot?1.72:1.04)+i*.147)%1;
    const spread=hot?1+.91*cycle:.36+.26*cycle;
    sprite.position.set(Number(side)*(2.34-cycle*(hot?.86:.23))+Math.sin(i*2.12)*.23,2.13-cycle*(hot?1.73:.52),steam.front-.25-(i%4)*.51+Math.cos(i*3.31)*.17);
    sprite.scale.set(spread,spread*1.08,1);
    sprite.material.opacity=Math.sin(cycle*Math.PI)*(hot?.61:.25);
   }
  }
  for(const [side,signal] of Object.entries(this.breakerBoxes)){
   const active=power.side===Number(side);
   const color=active?0x8ff6ce:0x928299;
   signal.color.setHex(color);signal.emissive.setHex(color);
   signal.emissiveIntensity=active?(power.on?.62:1.06+power.progress*.64):.10;
  }
  this.interlock.position.y=T.MathUtils.damp(this.interlock.position.y,power.on?3.11:0,7,dt);
  this.trolley.position.set(mechanisms.trolley.x,0,mechanisms.trolley.z);
  for(const {stage,side,signal,beacon,trail,arrow} of this.pressureValves){
   const correct=stage===0?side===mechanisms.pressure.first:side===-mechanisms.pressure.first;
   const active=correct&&stage===Number(mechanisms.pressure.primed)&&!mechanisms.pressure.open;
   const color=active?0x84ffd1:correct&&(mechanisms.pressure.primed||mechanisms.pressure.open)?0xffa86e:0x68798a;
   signal.emissive.setHex(color);signal.color.setHex(color);
   signal.emissiveIntensity=active?1.79:.36;
   beacon.visible=trail.visible=active;
   if(active)arrow.position.y=-.28+Math.sin(time*4.4)*.043;
  }
  this.pressureShutter.position.y=T.MathUtils.damp(this.pressureShutter.position.y,mechanisms.pressure.open?3.18:0,7,dt);
  const escapeTime=shot?.kind==='escape'?shot.elapsed:-1;
  const rise=T.MathUtils.smoothstep(escapeTime,escapeTiming.lift,escapeTiming.open);
  const outside=p.z<exitZ-.22;
  this.gate.position.y=outside?2.66:escapeTime>=0?.21+rise*2.45:T.MathUtils.damp(this.gate.position.y,latch*.21,5,dt);
  const dawn=this.drawExitEffect(escapeTime,outside);
  this.morning.intensity=T.MathUtils.damp(this.morning.intensity,20+dawn*179,4.6,dt);
  this.exitGlow.intensity=15+dawn*50;
  for(const [id,cast] of Object.entries(this.models)){
   const present=actor?.id===id;
   cast.model.visible=present;
   if(!present)continue;
   const attack=shot?.kind==='hit';
   const stride=actor.status==='rush'?.43:['prowl','cross','divert'].includes(actor.status)?.27:0;
   const gait=Math.sin(time*(actor.status==='rush'?16.7:9.4))*stride;
   cast.model.position.set(actor.x,floorAt(actor.z),actor.z);
   cast.model.rotation.y=actor.heading??0;
   cast.rig.position.y=Math.abs(gait)*.13-(actor.status==='windup'?.17:0);
   cast.rig.rotation.x=actor.status==='windup'?.24:attack?.23:0;
   const motions={Head:attack?.29:Math.sin(time*1.6)*.10,Jaw:attack?.56:actor.status==='windup'?.32:.09,UpperarmL:gait*.64,UpperarmR:-gait*.64,ThighL:-gait,ThighR:gait};
   for(const [part,{bone,rest}] of Object.entries(cast.joints)){
    bone.rotation.copy(rest);
    if(part==='Head')bone.rotation.y+=motions[part];
    else bone.rotation.x+=motions[part];
   }
  }
  this.renderer.render(this.scene,this.camera);
 }
 resize(){
  const w=this.root.clientWidth,h=this.root.clientHeight;
  if(!w||!h)return;
  this.camera.aspect=w/h;
  const horizontal=48*Math.PI/180;
  this.camera.fov=T.MathUtils.clamp(2*Math.atan(Math.tan(horizontal/2)/this.camera.aspect)*180/Math.PI,58,96);
  this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
 }
}
