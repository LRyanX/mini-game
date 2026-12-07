import * as T from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {sides,cast,arc,dock,beam,roof,angleWrap,covering} from './level.js';

const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const up=vec(0,1,0);
const material=(color,roughness=.54,metalness=.23)=>new T.MeshStandardMaterial({color,roughness,metalness});
const glow=(color,intensity=.65)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.34});
const angle={left:-Math.PI/2,right:Math.PI/2,front:0};
const dir=theta=>vec(Math.sin(theta),0,-Math.cos(theta));

function signTexture(title,sub,tint){
 const c=document.createElement('canvas');c.width=768;c.height=206;
 const g=c.getContext('2d');
 g.fillStyle='#172126';g.fillRect(0,0,768,206);
 g.strokeStyle=tint;g.lineWidth=4;g.strokeRect(13,13,742,180);g.strokeRect(23,23,722,160);
 g.fillStyle=tint;g.textAlign='center';g.font='900 67px sans-serif';
 g.fillText(title,384,95,681);
 g.fillStyle='#f5e2ab';g.font='bold 28px sans-serif';g.fillText(sub,384,152,659);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=80;
 const g=c.getContext('2d'),paint=g.createRadialGradient(40,40,0,40,40,39);
 paint.addColorStop(0,'#ffffff');paint.addColorStop(.27,'#ffffffb4');paint.addColorStop(1,'#ffffff00');
 g.fillStyle=paint;g.fillRect(0,0,80,80);return new T.CanvasTexture(c);
}
function metalSurface(){
 const c=document.createElement('canvas');c.width=c.height=256;
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(256,256);
 let seed=391;
 for(let y=0;y<256;y++){
  for(let x=0;x<256;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const grain=(seed>>>24)/255;
   const shade=Math.round(216+Math.sin(x*.21)*3+Math.sin(y*.079)*2+grain*14);
   const i=(y*256+x)*4;
   pixels.data.set([shade,shade,shade,255],i);
  }
 }
 ctx.putImageData(pixels,0,0);
 ctx.fillStyle='#969b9a5a';
 for(let i=0;i<26;i++)ctx.fillRect(i*57%256,i*73%256,1,6+i*13%69);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.anisotropy=4;
 return texture;
}
function lowerArm(shoulder,elbow,sign){
 if(!shoulder||!elbow)return;
 shoulder.updateWorldMatrix(true,true);
 const rest=elbow.getWorldPosition(vec()).sub(shoulder.getWorldPosition(vec())).normalize();
 const rotation=shoulder.parent.getWorldQuaternion(new T.Quaternion());
 shoulder.quaternion.premultiply(rotation.clone().invert().multiply(new T.Quaternion().setFromUnitVectors(rest,vec(sign*.20,-.94,.12).normalize())).multiply(rotation));
}

export class Shaft {
 constructor(element){
  this.element=element;
  this.scene=new T.Scene();
  this.scene.background=new T.Color(0x101c24);
  this.scene.fog=new T.Fog(0x101c24,5.2,27);
  this.camera=new T.PerspectiveCamera(88,1,.045,62);
  this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.50));
  this.renderer.outputColorSpace=T.SRGBColorSpace;
  this.renderer.toneMapping=T.ACESFilmicToneMapping;
  this.renderer.toneMappingExposure=1.10;
  element.append(this.renderer.domElement);
  this.geo=new Map();this.actors={};this.landings={};
  this.m={
   wall:material(0x3c575b,.80,.07),panel:material(0x607271,.63,.16),steel:material(0x788d86,.32,.59),
   frame:material(0x314247,.37,.53),rubber:material(0x18242a,.84,.10),warm:material(0x8e6155,.75,.08),
   brass:material(0xc89251,.37,.55),grate:material(0x555b63,.48,.58),paint:material(0xd0a264,.62,.10),
   ice:glow(0x99e4ef,.78),amber:glow(0xffba74,.78),red:glow(0xf97760,.84),
   mint:glow(0x92e5b9,.91),
  };
  const texture=metalSurface();
  for(const key of ['wall','panel','steel','frame','grate']){
   this.m[key].map=texture;
   this.m[key].bumpMap=texture;
   this.m[key].bumpScale=key==='wall'?.013:.007;
  }
  this.wallColors=[
   [-3.25,6.14,0x504e5f],[6.14,11.14,0x374c6d],[11.14,16.44,0x3e797a],
   [16.44,22.85,0x67465d],[22.85,28.44,0x634e42],[28.44,38,0x45435d],
  ].map(([low,high,color])=>{
   const surface=this.m.wall.clone();
   surface.color.setHex(color);
   return {low,high,material:surface};
  });
  this.dot=glowTexture();
  this.fill=new T.HemisphereLight(0x9edcff,0x966e68,.94);this.scene.add(this.fill);
  this.closeLight=this.light(0xffb278,11,10);
  this.lookLight=this.light(0xaad6ff,8,12);
  this.signalLight=this.light(0xff845b,0,10);
  this.galleryLight=this.light(0xb6b0ff,34,12);
  this.stageLight=this.light(0xffc68b,0,22);this.stageLight.position.set(0,roof+4.6,-5.4);
  this.build();
  this.camYaw=0;this.camPitch=.22;this.camHeight=1.59;
  this.camera.position.set(0,1.59,.62);this.camera.lookAt(0,2.18,-5);
  this.resize();new ResizeObserver(()=>this.resize()).observe(element);
 }
 box(w,h,d,x,y,z,mat,parent=this.scene){
  const key=w+'|'+h+'|'+d;
  if(!this.geo.has(key))this.geo.set(key,new T.BoxGeometry(w,h,d));
  const mesh=new T.Mesh(this.geo.get(key),mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 bar(a,b,r,mat,parent=this.scene){
  const from=vec(...a),end=vec(...b),delta=end.clone().sub(from);
  const rod=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),8),mat);
  rod.position.copy(from).lerp(end,.5);rod.quaternion.setFromUnitVectors(up,delta.normalize());parent.add(rod);
  return rod;
 }
 light(color,strength,range){
  const light=new T.PointLight(color,strength,range,2);
  this.scene.add(light);return light;
 }
 decal(parent,title,sub,w,x,y,z,color){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,w*.30),new T.MeshBasicMaterial({map:signTexture(title,sub,color),toneMapped:false}));
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 wallSpan(group,min,max,open=false){
  if(max-min<.025)return;
  const m=this.m,len=max-min,y=(min+max)/2;
  for(const zone of this.wallColors){
   const from=Math.max(zone.low,min),to=Math.min(zone.high,max);
   if(to<=from)continue;
   if(open){
    for(const x of [-3.40,3.40])this.box(1.7,to-from,.32,x,(from+to)/2,-3.94,zone.material,group);
   }else this.box(8.5,to-from,.32,0,(from+to)/2,-3.94,zone.material,group);
  }
  for(const x of [-2.95,2.95])this.box(.18,len,.09,x,y,-3.74,m.frame,group);
  for(const x of [-2.51,2.51]){
   this.box(.022,len,.034,x,y,-3.75,m.panel,group);
   for(let rivet=min+.50;rivet<max-.17;rivet+=1.36)this.box(.07,.075,.026,x-.07,rivet,-3.751,m.steel,group);
  }
  for(let seam=min+.76;seam<max-.23;seam+=1.46){
   if(open)for(const x of [-3.40,3.40])this.box(1.63,.034,.058,x,seam,-3.75,m.grate,group);
   else this.box(8.41,.034,.058,0,seam,-3.75,m.grate,group);
  }
 }
 landing(group,height,key,caption){
  const m=this.m;
  const lamp=glow(0x7797a4,.38);
  this.box(3.10,.20,4.48,0,height-.12,-5.99,m.grate,group);
  this.box(3.15,.11,.19,0,height+.03,-3.74,m.brass,group);
  this.box(.26,2.70,4.53,-1.54,height+1.35,-5.91,m.frame,group);
  this.box(.26,2.70,4.53,1.54,height+1.35,-5.91,m.frame,group);
  this.box(3.08,.20,4.53,0,height+2.67,-5.91,m.wall,group);
  this.box(3.10,2.67,.17,0,height+1.35,-8.19,m.wall,group);
  for(const x of [-1.64,1.64]){
   this.box(.17,2.81,.42,x,height+1.40,-3.73,m.steel,group);
   this.box(.125,.30,.115,x,height+2.13,-3.46,lamp,group);
  }
  this.box(3.55,.195,.32,0,height+2.83,-3.69,m.frame,group);
  this.box(.84,.057,.30,0,height+2.70,-5.44,lamp,group);
  if(key!=='FAZBEAR')this.decal(group,key,caption,2.36,0,height+3.25,-3.60,'#d2e1ce');
  else {
   this.decal(group,key,caption,2.07,0,height+2.28,-8.07,'#ffdda1');
   this.light(0xff996f,25,7).position.set(0,1.9,-7.2);
   this.light(0xd05bf4,34,9).position.set(-1.10,1.5,-5.9);
   for(const x of [-1.36,1.36]){
    this.box(.20,2.33,.16,x,1.17,-5.82,m.warm,group);
    for(let y=.24;y<2.36;y+=.34)this.box(.115,.112,.088,x,y,-5.71,m.amber,group);
   }
   this.box(2.92,.18,.13,0,2.38,-5.82,m.warm,group);
   const crate=material(0x765647,.91,.1),paper=material(0xab4f54,.58,.04);
   for(const [x,y,z] of [[-.94,.31,-6.7],[-.75,.86,-6.83],[.91,.35,-7.1]]){
    this.box(.72,.58,.70,x,y,z,crate,group);
    this.box(.077,.586,.705,x,y,z,m.paint,group);
    this.box(.725,.077,.705,x,y,z,m.paint,group);
   }
   for(let i=0;i<6;i++)this.box(.28,.14,.03,(i-2.5)*.43,1.25,-8.075,i%2?paper:m.panel,group);
   for(const [x,z,tilt] of [[-.83,-6.74,-.24],[.93,-7.15,.20]]){
    const hat=new T.Mesh(new T.ConeGeometry(.19,.40,16),paper);
    hat.position.set(x,x<0?1.35:.84,z);hat.rotation.z=tilt;group.add(hat);
   }
  }
  if(['PARTS','SERVICE','DRESSING','STAGE'].includes(key)){
   for(const x of [-1.40,1.40]){
    this.box(.097,.153,1.64,x,height-.10,-3.01,m.grate,group);
    this.box(.063,.065,1.52,x,height-.019,-2.99,m.amber,group);
   }
   for(let i=0;i<9;i++)this.box(2.82,.058,.061,0,height-.053,-2.23-i*.194,m.steel,group);
   this.box(2.91,.082,.081,0,height-.053,-2.21,m.brass,group);
  }
  if(['PARTS','SERVICE','DRESSING'].includes(key)){
   const purple=material(0x882e70,.72,.1);
   for(const x of [-1.25,1.25]){
    this.box(.27,2.02,.19,x,height+1.02,-7.32,purple,group);
    for(let j=0;j<4;j++)this.box(.11,.15,.055,x,height+.35+j*.44,-7.19,m.amber,group);
   }
   if(key==='DRESSING'){
    this.box(1.94,.16,.68,0,height+.83,-7.75,m.brass,group);
    this.box(1.84,.83,.11,0,height+1.45,-8.06,m.steel,group);
   }
  }
  for(let j=0;j<7;j++)for(const k of [-1,1])this.box(.26,.024,.32,k*.24,height+.003,-4.12-j*.53,j%2?m.paint:m.frame,group);
  this.landings[key]=lamp;
 }
 buildWalls(){
  const m=this.m;
  const definitions={
   left:[{y:4.59,key:'PARTS',sub:'01  •  PUPPET STORAGE'},{y:21.2,key:'SERVICE',sub:'04B  •  COSTUME GALLERY'},{y:25.42,key:'HEADROOM',sub:'05  •  SLOW .88'}],
   right:[{y:9.22,key:'LIVE RAIL',sub:'02  •  WAIT GREEN'},{y:14.48,key:'COOLANT',sub:'03  •  STOP AT BLUE'},{y:18.8,key:'DRESSING',sub:'04A  •  MAKEUP BALCONY'}],
   front:[{y:0,key:'FAZBEAR',sub:'BACKSTAGE LIFT'},{y:31.62,key:'STAGE',sub:'06  •  CENTER STAGE'}],
   back:[],
  };
  for(const [side,list] of Object.entries(definitions)){
   const group=new T.Group();group.rotation.y=-(angle[side]??Math.PI);
   this.scene.add(group);
   let current=-3.25;
   const span=(from,to)=>{
    if(side==='front'){
     this.wallSpan(group,from,Math.min(to,3.15));
     this.wallSpan(group,Math.max(from,3.15),Math.min(to,31.52),true);
     this.wallSpan(group,Math.max(from,31.52),to);
    }else if(side==='back'){
     this.wallSpan(group,from,.06);
     this.wallSpan(group,.06,30.2,true);
     this.wallSpan(group,30.2,to);
    }else this.wallSpan(group,from,to);
   };
   for(const opening of list){
    span(current,opening.y-.10);
    this.landing(group,opening.y,opening.key,opening.sub);
    for(const x of [-2.94,2.94])this.box(2.55,2.98,.32,x,opening.y+1.39,-3.94,m.wall,group);
    current=opening.y+2.91;
   }
   span(current,side==='front'?34.14:36.9);
   for(const x of [-3.41,3.41]){
    this.bar([x,-3.40,-3.81],[x,37.1,-3.81],.10,m.steel,group);
    for(let y=-1.6;y<36;y+=2.40){
     this.box(.30,.18,.21,x,y,-3.60,m.grate,group);
    }
   }
   const points=side==='front'?[1.5,5.5,7.8,11.7,16.1,19.1,23.6,26.3,29.1]:[.8,4.5,8.2,11.9,15.6,19.3,23,26.7,30.4,34.0];
   this.bar([-3.17,-3.02,-3.50],[-3.17,36.72,-3.50],.051,m.brass,group);
   for(const y of points){
    this.box(.083,.92,.048,-2.72,y,-3.54,side==='back'?m.ice:m.amber,group);
    this.box(.48,.096,.11,-2.49,y-.20,-3.58,m.frame,group);
   }
  }
  for(const [x,z] of [[-1.9,-1.9],[1.9,-1.9],[-1.9,1.9],[1.9,1.9]]){
   this.box(.17,38.9,.18,x,16.6,z,m.steel);
   for(let y=-1.8;y<36;y+=1.48){
    this.box(.22,.11,.23,x,y,z,m.frame);
    if(y%2>1)this.box(.087,.39,.083,x,y,z,m.brass);
   }
  }
  for(let y=2.25;y<36;y+=4.32){
   for(const x of [-3.44,3.44])this.box(.23,.23,6.82,x,y,0,m.frame);
   const lamp=y%3.8>1.3?m.ice:m.amber;
   for(const x of [-2.92,2.92])this.box(.098,.051,1.29,x,y-.16,0,lamp);
  }
  this.box(8,.21,8,0,-3.18,0,m.frame);
 }
 buildFlyGallery(){
  const m=this.m;
  const shadow=material(0x171825,.94,.04),velvet=material(0x521b3f,.88,.06);
  const steel=material(0x3b4662,.38,.34),treads=material(0x775343,.67,.23);
  const tungsten=glow(0xffb868,.88),mercury=glow(0x9cb9ff,.62);
  this.box(9.7,34,.33,0,14.7,-12.8,shadow);
  this.box(9.5,34,.33,0,14.7,10.7,shadow);
  for(const x of [-.71,.71])this.bar([x,-1.40,6.02],[x,32.1,6.02],.052,steel);
  this.counterweight=new T.Group();this.counterweight.position.z=5.98;this.scene.add(this.counterweight);
  this.box(1.24,2.3,.49,0,0,0,m.grate,this.counterweight);
  for(let i=0;i<8;i++){
   const y=(i-3.5)*.27;
   this.box(1.19,.058,.072,0,y,-.25,i%2?m.brass:m.panel,this.counterweight);
  }
  this.box(.14,.16,.077,0,1.23,-.27,tungsten,this.counterweight);
  this.box(4.58,.19,2.89,0,.08,7.51,steel);
  for(const x of [-1.98,1.98]){
   this.box(.16,1.05,.17,x,.62,6.19,steel);
   this.box(.094,.116,.078,x,1.21,6.13,mercury);
  }
  this.box(4.03,.085,.090,0,1.16,6.19,m.brass);
  for(const x of [-4.49,4.49]){
   this.box(.46,33,9.18,x,14,-8.3,shadow);
   this.box(.37,33,7.4,x,14,7.07,shadow);
   for(const z of [-10.68,-6.77,7.68]){
    this.box(.18,33,.21,x*.92,14.4,z,steel);
    this.bar([x*.91,-.44,z+.47],[x*.91,31.7,z+.47],.032,m.brass);
   }
  }
  const bridgeLevels=[4.46,9.75,14.04,19.25,24.04,28.91];
  for(const [i,y] of bridgeLevels.entries()){
   const z=-7.43-(i%3)*1.04;
   const swatch=i%2?tungsten:mercury;
   this.box(8.22,.23,1.54,0,y,z,steel);
   this.box(8.17,.10,.098,0,y+.87,z+.66,m.brass);
   for(let j=-4;j<=4;j++){
    this.box(.075,.88,.067,j*.92,y+.44,z+.65,steel);
    if(j%2===0)this.box(.24,.060,.075,j*.92,y+.12,z+.79,swatch);
   }
   for(const side of [-1,1]){
    this.bar([side*3.75,y-.10,z+.64],[side*2.12,y-1.74,z+.64],.055,steel);
    const d=side*(i%2===0?1:-1);
    this.box(.28,.39,3.40,d*3.87,y-.09,z-1.88,treads);
   }
   if(i===0||i===3||i===5){
    this.box(4.68,.14,.15,0,y+2.31,z+.11,m.brass);
    for(let n=0;n<13;n++){
     const x=(n-6)*.34;
     if(Math.abs(x)<(i===3?.83:.45))continue;
     const fold=new T.Mesh(new T.CylinderGeometry(.22,.23,1.61+.12*Math.cos(n*1.2),10),velvet);
     fold.position.set(x,y+1.48,z+.02-.06*Math.cos(n));this.scene.add(fold);
    }
   }
  }
  for(let bay=0;bay<4;bay++){
   const side=bay%2?1:-1,y=4.1+bay*6.7,x=side*2.11;
   for(const delta of [-.71,.71]){
    this.bar([x+delta,y-1.2,7.18],[x+delta,y+4.0,7.18],.048,m.steel);
   }
   for(let j=0;j<10;j++){
    this.box(.27,.21,.52,x,y+j*.22,7.3,treads);
   }
   this.box(1.82,.16,2.15,x,y-1.16,7.62,steel);
   this.box(1.61,.074,.064,x,y-.98,6.56,mercury);
  }
  this.flyDrop=new T.Group();
  this.flyDrop.position.set(.36,8.6,-6.03);this.scene.add(this.flyDrop);
  const midnight=material(0x233752,.71,.13);
  for(const x of [-.97,.97]){
   this.box(.13,2.8,.16,x,0,0,steel,this.flyDrop);
   this.bar([x,1.4,0],[x,3.05,0],.026,m.brass,this.flyDrop);
  }
  this.box(2.0,.17,.15,0,1.4,0,m.brass,this.flyDrop);
  this.box(1.85,2.64,.064,0,0,-.048,midnight,this.flyDrop);
  for(const [x,y] of [[-.54,.44],[.46,.74],[-.25,-.22],[.61,-.52]]){
   const star=new T.Mesh(new T.OctahedronGeometry(.13),tungsten);
   star.position.set(x,y,.04);star.scale.set(.72,1.46,.36);this.flyDrop.add(star);
  }
 }
 buildCage(){
  const m=this.m;
  this.cage=new T.Group();this.scene.add(this.cage);
  this.box(3.10,.20,3.23,0,-.12,0,m.grate,this.cage);
  for(let i=0;i<13;i++)this.box(2.91,.022,.052,0,.012,(i-6)*.235,i%4===0?m.brass:m.steel,this.cage);
  for(const x of [-1.48,1.48])for(const z of [-1.49,1.49]){
   this.box(.11,3.64,.11,x,1.76,z,m.steel,this.cage);
   this.box(.18,.18,.18,x,3.55,z,m.brass,this.cage);
  }
  for(const x of [-1.49,1.49])this.box(.08,.093,3.10,x,3.55,0,m.frame,this.cage);
  for(const z of [-1.5,1.5])this.box(3.08,.063,.071,0,3.55,z,m.frame,this.cage);
  for(const x of [-1.43,1.43]){
   this.box(.15,.17,.58,x,.19,.98,m.warm,this.cage);
   this.box(.11,.04,.47,x,.29,.99,m.amber,this.cage);
  }
  this.shield=new T.Group();this.cage.add(this.shield);
  this.box(2.64,.65,.148,0,.38,-1.48,m.steel,this.shield);
  this.box(2.57,.115,.165,0,.72,-1.48,m.brass,this.shield);
  this.box(2.58,.065,.081,0,3.39,-1.48,m.frame,this.shield);
  for(const x of [-1.19,1.19])this.box(.055,2.66,.072,x,2.04,-1.48,m.steel,this.shield);
  this.shieldLight=glow(0x7ddbb0,.42);
  this.shieldLatch=new T.Group();this.shield.add(this.shieldLatch);
  this.box(2.35,.25,.095,0,.58,-1.42,m.frame,this.shieldLatch);
  this.box(2.40,.053,.106,0,.70,-1.42,m.steel,this.shieldLatch);
  for(const x of [-1.02,1.02])this.box(.29,.075,.049,x,.65,-1.36,this.shieldLight,this.shieldLatch);
  this.gear=new T.Mesh(new T.TorusGeometry(.132,.041,12,24),m.brass);this.gear.position.set(0,.28,-1.28);this.shield.add(this.gear);
 }
 buildHazards(){
  const m=this.m;
  this.arcParts=[];
  const arcVisibleHeight=arc.height+1.28;
  for(const x of [-2.65,2.65]){
   this.box(.56,.64,.57,x,arcVisibleHeight,-1.34,m.grate);
   this.box(.27,.18,.41,x,arcVisibleHeight+.27,-1.35,m.amber);
  }
  const core=new T.MeshBasicMaterial({color:0xc9e9ff});
  const fork=new T.MeshBasicMaterial({color:0x618fff});
  for(const [count,start,end,radius,material] of [[14,0,1,.020,core],[7,.17,.72,.011,fork]]){
   const path={start,end,parts:[],nodes:Array.from({length:count+1},()=>vec())};
   const rod=new T.CylinderGeometry(radius,radius,1,5);
   for(let i=0;i<count;i++){
    const part=new T.Mesh(rod,material);part.visible=false;this.scene.add(part);path.parts.push(part);
   }
   this.arcParts.push(path);
  }
  this.arcDelta=vec();
  this.arcGlow=new T.Sprite(new T.SpriteMaterial({map:this.dot,color:0x83e9ff,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending}));
  this.arcGlow.position.set(0,arcVisibleHeight,-1.36);this.arcGlow.scale.set(4.9,1,1);this.arcGlow.visible=false;this.scene.add(this.arcGlow);
  this.dockLight=glow(0x77caff,.78);
  for(const x of [-1.94,1.94]){
   this.box(.63,.24,1.23,x,dock.height+.07,0,m.frame);
   this.box(.16,.093,1.02,x,dock.height+.213,0,this.dockLight);
  }
  this.box(2.99,.073,.07,0,dock.height+1.55,-3.66,this.dockLight);
  this.decal(this.scene,'COOLANT','STOP AT BLUE',1.98,0,dock.height+2.08,-3.64,'#91dffa');
  this.clutch=new T.Group();this.clutch.position.y=dock.gate+.30;this.scene.add(this.clutch);
  for(const x of [-1.55,1.55])this.box(.74,.13,.39,x,0,-1.89,m.brass,this.clutch);
  this.speedLamp=glow(0xf5bd77,.65);
  const beamHeight=beam.height+2.78;
  this.flyBar=new T.Group();this.scene.add(this.flyBar);
  for(const z of [-1.68,1.64]){
   this.box(7.06,.27,.19,0,beamHeight,z,m.brass,this.flyBar);
   for(let i=-6;i<=6;i++){
    const x=i*.50;
    this.box(.34,.24,.026,x,beamHeight,z+.104,i%2?m.rubber:m.brass,this.flyBar);
   }
   this.box(2.3,.07,.057,0,beamHeight-.16,z,this.speedLamp,this.flyBar);
  }
  this.decal(this.scene,'HEADROOM','05  •  SLOW .88',2.16,0,beamHeight-.51,-3.67,'#ffca78');
 }
 buildFlySystem(){
  const m=this.m;
  const pink=material(0x953b77,.56,.22),midnight=material(0x302e69,.49,.35);
  const gold=material(0xe7ac5f,.41,.32);
  const crescent=new T.Shape();
  crescent.moveTo(.42,.68);
  crescent.bezierCurveTo(-.37,1.15,-1.04,.33,-.70,-.40);
  crescent.bezierCurveTo(-.44,-.98,.28,-1.01,.73,-.47);
  crescent.bezierCurveTo(.08,-.53,-.29,.16,.42,.68);
  const star=new T.Shape();
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5+Math.PI/2,r=i%2?.35:.81,x=Math.cos(a)*r,y=Math.sin(a)*r;
   if(!i)star.moveTo(x,y);
   else star.lineTo(x,y);
  }
  star.closePath();
  for(const [form,x,y,size,surface] of [[star,-1.62,4.45,1.20,gold],[crescent,1.55,5.31,1.02,pink],[star,1.69,22.86,.71,gold]]){
   this.bar([x,y+.35,-3.35],[x,y+2.7,-3.35],.021,m.steel);
   const mesh=new T.Mesh(new T.ExtrudeGeometry(form,{depth:.115,bevelSize:.039,bevelThickness:.033,bevelSegments:2,curveSegments:24}),surface);
   mesh.position.set(x,y,-3.37);mesh.scale.setScalar(size);mesh.rotation.z=x*.11;this.scene.add(mesh);
  }
  const body=new T.CylinderGeometry(.62,.62,2.4,24);
  for(const x of [-1.84,1.84]){
   const tank=new T.Mesh(body,x<0?midnight:m.panel);
   tank.position.set(x,dock.height+1.2,-3.36);this.scene.add(tank);
   for(const y of [dock.height+.38,dock.height+1.9]){
    const collar=new T.Mesh(new T.TorusGeometry(.62,.051,10,28),m.steel);
    collar.rotation.x=Math.PI/2;collar.position.set(x,y,-3.36);this.scene.add(collar);
   }
   this.box(.056,1.41,.057,x+.17,dock.height+1.28,-2.72,this.dockLight);
   this.bar([x,dock.height+2.40,-3.36],[x,dock.height+3.22,-3.36],.102,m.steel);
  }
  for(const x of [-1.58,0,1.58]){
   const housing=new T.Mesh(new T.CylinderGeometry(.265,.38,.51,16),midnight);
   housing.rotation.x=Math.PI*.60;housing.position.set(x,arc.height+2.56,-3.28);this.scene.add(housing);
   const lens=new T.Mesh(new T.CircleGeometry(.252,24),this.landings['LIVE RAIL']);
   lens.rotation.x=-.31;lens.position.set(x,arc.height+2.45,-2.99);this.scene.add(lens);
  }
 }
 buildTheatre(){
  const m=this.m,velvet=material(0x761526,.86,.10),foldShade=material(0x4f0e20,.91,.08);
  const stage=material(0x8e4d38,.43,.21),brass=material(0xc58241,.36,.56),night=material(0x251b33,.78,.08);
  const seat=material(0x6c244c,.61,.11);
  this.box(10.9,.27,9.56,0,roof-.14,-6.39,stage);
  for(let i=-10;i<=10;i++){
   this.box(.018,.013,9.5,i*.51,roof-.005,-6.39,brass);
  }
  for(const x of [-3.90,3.90]){
   this.box(.48,5.22,.61,x,roof+2.6,-4.83,velvet);
   for(let h=.36;h<5;h+=.47)this.box(.139,.127,.098,x,roof+h,-4.45,m.amber);
  }
  this.box(8.2,.48,.61,0,roof+5.18,-4.83,velvet);
  this.decal(this.scene,'FAZBEAR THEATRE','THE MAIN STAGE',3.72,0,roof+3.56,-10.8,'#ffcf91');
  this.curtains=[];
  for(const side of [-1,1]){
   const group=new T.Group();group.position.set(side*1.98,roof,-4.85);this.scene.add(group);
   this.box(3.94,4.91,.13,0,2.46,0,velvet,group);
   for(let i=0;i<17;i++){
    const x=(i-8)*.231;
    const fold=new T.Mesh(new T.CylinderGeometry(.063,.109,4.91,10),i%3===0?foldShade:velvet);
    fold.position.set(x,2.46,.077+Math.sin(i*2.2)*.039);
    group.add(fold);
   }
   this.box(3.91,.105,.144,0,.16,.077,brass,group);
   this.curtains.push({group,side});
  }
  this.audienceLights=[];
  for(let row=0;row<9;row++){
   const z=-12.03-row*1.32,y=roof-.38+row*.30;
   const light=glow(0xcca2fd,0);
   this.box(12,.35,1.44,0,y-.20,z,night);
   for(const side of [-1,1]){
    for(let i=0;i<4;i++){
     const x=side*(1.46+i*.96);
     this.box(.77,.22,.58,x,y+.22,z,seat);
     this.box(.76,.67,.14,x,y+.46,z-.32,seat).rotation.x=.19;
     this.box(.097,.36,.57,x+side*.39,y+.28,z,m.frame);
    }
    this.box(.10,.075,.42,side*.95,y+.03,z,light);
   }
   this.audienceLights.push(light);
  }
  this.box(15.2,11.8,.49,0,roof+4.4,-24.45,night);
  for(const x of [-6.74,6.74]){
   this.box(.43,9.7,16.5,x,roof+3.3,-16.11,night);
   for(let i=0;i<4;i++)this.box(.096,.10,1.14,x*.94,roof+2.98+i*.63,-14.7-i*1.93,m.amber);
  }
  this.houseLights=[this.light(0xb26fff,0,15),this.light(0xffae78,0,17)];
  this.houseLights[0].position.set(-3.75,roof+4.6,-12.2);
  this.houseLights[1].position.set(3.75,roof+5.0,-17.2);
  this.stageGlints=[];
  for(let i=0;i<3;i++){
   const sprite=new T.Sprite(new T.SpriteMaterial({map:this.dot,color:i===1?0xffbb70:0xbf8aff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
   sprite.position.set(i*2.65-2.65,roof+2.85,-10.5);sprite.scale.set(3.1,3.1,1);this.scene.add(sprite);this.stageGlints.push(sprite);
  }
  const foil=[0xe2a267,0xc569af,0x9d92e0,0xf3d2ab].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
  const piece=new T.PlaneGeometry(.060,.19);
  this.confetti=Array.from({length:112},(_,i)=>{
   const mesh=new T.Mesh(piece,foil[i%4]);
   this.scene.add(mesh);mesh.visible=false;return mesh;
  });
 }
 build(){
  this.buildWalls();this.buildFlyGallery();this.buildCage();this.buildHazards();this.buildFlySystem();this.buildTheatre();
 }
 async load(){
  this.actors=Object.fromEntries(await Promise.all(Object.entries(cast).map(async ([id,spec])=>{
   const path=`assets/cast/Retro ${spec.file}/`,loader=new FBXLoader();loader.setResourcePath(path);
   const [asset,texture]=await Promise.all([loader.loadAsync(`${path}Retro ${spec.file}.fbx`),new T.TextureLoader().loadAsync(`${path}${spec.file} Texture.png`)]);
   texture.colorSpace=T.SRGBColorSpace;
   const bounds=new T.Box3().setFromObject(asset),center=bounds.getCenter(vec());
   asset.position.sub(vec(center.x,bounds.min.y,center.z));
   const root=new T.Group(),rig=new T.Group(),bones=new Map();
   rig.scale.setScalar(2.10/Math.max(.001,bounds.max.y-bounds.min.y));
   rig.add(asset);root.add(rig);this.scene.add(root);root.visible=false;
   asset.traverse(node=>{
    if(node.isMesh){
     node.frustumCulled=false;
     for(const mat of [].concat(node.material)){mat.map??=texture;mat.color?.setHex(0xffffff);mat.shininess=20;mat.specular?.setHex(0x655952);}
    }
    if(node.isBone&&node.name!==node.parent?.name&&!bones.has(node.name)&&!(node.name==='Head'&&node.parent?.name!=='Chest'))bones.set(node.name,node);
   });
   for(const [s,sign] of [['L',1],['R',-1]])lowerArm(bones.get('Upperarm'+s),bones.get('Lowerarm'+s),sign);
   const joints=Object.fromEntries(['Head','Jaw','UpperarmL','UpperarmR','ThighL','ThighR'].filter(name=>bones.has(name)).map(name=>[name,{bone:bones.get(name),rest:bones.get(name).rotation.clone()}]));
   return [id,{root,rig,joints}];
  })));
 }
 reset(y,theta){
  this.camYaw=theta;this.camPitch=.22;this.camHeight=y+1.57;
  this.camera.position.set(0,this.camHeight,.59);
 }
 draw(state,dt){
  const p=state.height,t=state.t,shot=state.shot;
  const finale=shot?.kind==='roof'?shot.elapsed:state.mode==='won'?4.35:0;
  const walk=T.MathUtils.smoothstep(finale,1.01,3.10);
  const struck=shot?.kind==='hit';
  const caught=struck&&shot.enemy;
  const focus=caught?sides[shot.side]:state.lookYaw;
  this.camYaw=angleWrap(this.camYaw+angleWrap(focus-this.camYaw)*(1-Math.exp(-dt*(caught?13:15))));
  const aim=caught?T.MathUtils.clamp((shot.landing-p)*.60+.40,-.22,.60):state.lookPitch;
  this.camPitch=T.MathUtils.damp(this.camPitch,aim,15,dt);
  const yaw=this.camYaw*(1-walk);
  const point=dir(yaw);
  const sway=Math.sin(t*17)*Math.min(.024,Math.abs(state.speed)*.017);
  const contact=state.contact?t-state.contact.time:10;
  const recoilTime=struck?shot.elapsed:contact;
  const recoil=Math.sin(recoilTime*23)*Math.exp(-recoilTime*5.2)*(struck ? .24 : .085);
  this.camHeight=T.MathUtils.damp(this.camHeight,p+1.56+sway+recoil,13,dt);
  this.camera.position.set(-point.x*(.18+recoil),this.camHeight,.19-point.z*(.21+recoil)-5.45*walk);
  const pitch=this.camPitch*(1-walk)-.035*walk;
  this.camera.lookAt(this.camera.position.clone().add(vec(point.x,Math.tan(pitch),point.z)));
  this.cage.position.y=p;
  this.shield.rotation.y=-state.shieldAngle;
  const focusThreat=state.active.find(item=>item.event.id===state.focus);
  const engaging=state.mode==='playing'&&focusThreat&&covering(state.shieldAngle,focusThreat.event.side);
  const blocked=state.t<state.blockGlow;
  this.shieldLatch.position.y=T.MathUtils.damp(this.shieldLatch.position.y,engaging||blocked ? .49 : 0,15,dt);
  this.shieldLight.emissiveIntensity=blocked ? 3.2 : engaging ? 1.65 : .58;
  this.gear.rotation.z=t*state.speed*.75;
  this.closeLight.position.set(point.x*.67,p+2.20,point.z*.67);
  this.lookLight.position.set(point.x*3.02,p+3.2,point.z*3.02);
  const bearing=dir(angle[shot?.side??focusThreat?.event.side??'front']);
  const threatPhase=focusThreat?.phase;
  const lowLight=.78+.22*Math.sin(t*9.3);
  const threatDistance=caught?2.09:threatPhase?Math.max(2.8,threatPhase.distance-.88):3.4;
  const threatHeight=shot?.landing??focusThreat?.event.height??p;
  this.signalLight.position.set(bearing.x*threatDistance,threatHeight+2.46,bearing.z*threatDistance);
  const urgent=caught||threatPhase?.kind==='grab';
  this.signalLight.color.setHex(caught?0xff7352:urgent?0xff432b:threatPhase?.kind==='ready'?0x9ba3ff:0xffb481);
  this.signalLight.intensity=(caught?36:urgent?36:threatPhase?.kind==='advance'?25:threatPhase?.kind==='ready'?17:0)*(urgent?lowLight:1);
  this.fill.intensity=T.MathUtils.damp(this.fill.intensity,.99+walk*.85-(urgent ? .24 : 0),4.2,dt);
  this.closeLight.intensity=urgent?7+lowLight*5:12;
  const galleryY=4.46+Math.floor((p+1.6)/4.85)*4.85;
  this.galleryLight.position.set(-2.87,galleryY,-6.9);
  this.galleryLight.color.setHex(Math.floor(galleryY/4.85)%2?0xe884ba:0x8d9dff);
  this.galleryLight.intensity=32+(state.arcPhase==='hot'?12*Math.sin(t*8.2):0);
  this.flyDrop.position.y=8.60+Math.sin(t*.61)*.49;
  this.flyDrop.rotation.y=Math.sin(t*.96)*.18;
  this.counterweight.position.y=29-p*.82;
  this.drawTheatre(finale);
  const atArc=state.arcPhase==='hot'&&Math.abs(p-arc.height)<5.8;
  this.drawArc(atArc,t);
  this.arcGlow.visible=atArc;
  this.arcGlow.material.opacity=.30+.14*Math.sin(t*47);
  const arcHue=state.arcPhase==='hot'?0xff8a71:state.arcPhase==='warn'?0xffc079:0x88f3c6;
  this.landings['LIVE RAIL'].emissive.setHex(arcHue);
  this.landings['LIVE RAIL'].emissiveIntensity=Math.abs(p-arc.height)<4.8?2.1:.46;
  this.speedLamp.emissive.setHex(Math.abs(state.speed)>beam.limit?0xff9871:0xa1ffc3);
  const barClear=p>=beam.near&&p<beam.height+3.4&&Math.abs(state.speed)<=beam.limit;
  this.flyBar.position.y=T.MathUtils.damp(this.flyBar.position.y,barClear?1.63:0,8,dt);
  this.clutch.position.y=T.MathUtils.damp(this.clutch.position.y,state.coupled?dock.gate+1.26:dock.gate+.30,6,dt);
  this.dockLight.emissive.setHex(state.coupled?0x90ffd0:0x90caff);
  this.dockLight.emissiveIntensity=state.coupled?.43:.76+state.dockProgress*1.1;
  for(const item of state.active){
   const event=item.event;
   const key={first:'PARTS',east:'DRESSING',west:'SERVICE',roof:'STAGE'}[event.id];
   const lamp=this.landings[key];
   lamp.emissive.setHex(item.phase.kind==='grab'?0xff5139:item.phase.kind==='advance'?0xffbb67:0x809bf3);
   lamp.emissiveIntensity=item.phase.kind==='grab'?1.74+lowLight*.80:item.phase.kind==='advance'?1.65:item.phase.kind==='ready'?1.30:.41;
  }
  this.putActors(state.active,shot,state.contact,t);
  this.renderer.render(this.scene,this.camera);
 }
 drawArc(active,t){
  for(const [branch,{parts,nodes,start,end}] of this.arcParts.entries()){
   if(active)nodes.forEach((node,i)=>{
    const span=i/(nodes.length-1),p=T.MathUtils.lerp(start,end,span);
    const jag=Math.sin(p*Math.PI)*(.16*Math.sin(p*54+t*24)+.08*Math.sin(i*6.4+t*37));
    const curve=branch?Math.sin(span*Math.PI)*.43:0;
    node.set(-2.65+p*5.3,arc.height+1.28+jag+curve,-1.34+Math.sin(p*Math.PI)*.15*Math.cos(p*35+t*22));
   });
   for(const [i,part] of parts.entries()){
    part.visible=active;
    if(!active)continue;
    const delta=this.arcDelta.subVectors(nodes[i+1],nodes[i]);
    part.position.copy(nodes[i]).lerp(nodes[i+1],.5);
    part.scale.y=delta.length()+.012;
    part.quaternion.setFromUnitVectors(up,delta.normalize());
   }
  }
 }
 drawTheatre(elapsed){
  const open=T.MathUtils.smoothstep(elapsed,.40,2.82);
  this.scene.fog.far=22+open*16;
  this.stageLight.intensity=9+open*137;
  for(const {group,side} of this.curtains){
   group.position.x=side*(1.98+open*2.62);
   group.scale.x=1-open*.32;
  }
  for(const [i,light] of this.houseLights.entries())light.intensity=210*T.MathUtils.smoothstep(elapsed,1.39+i*.28,2.6+i*.49);
  for(const [i,lamp] of this.audienceLights.entries())lamp.emissiveIntensity=1.94*T.MathUtils.smoothstep(elapsed,1.47+i*.14,1.73+i*.14);
  for(const [i,glint] of this.stageGlints.entries())glint.material.opacity=.53*T.MathUtils.smoothstep(elapsed,1.5+i*.17,2.9+i*.23);
  for(const [i,piece] of this.confetti.entries()){
   const age=elapsed-1.40-i%19*.092;
   piece.visible=age>0&&age<2.9;
   if(!piece.visible)continue;
   piece.position.set((i*19%115-57)*.068+Math.sin(age*2+i)*.29,roof+3.98+i%7*.23-age*(.91+i%4*.15),-5.8-i*23%94*.085);
   piece.rotation.set(age*2.1+i,age*3.6+i*.61,age*1.3+i*.53);
  }
 }
 putActors(active,shot,contact,t){
  for(const [id,asset] of Object.entries(this.actors)){
   const attack=shot?.kind==='hit'&&shot.enemy===id?shot:null;
   const item=active.find(entry=>entry.event.name===id);
   asset.root.visible=!!(item||attack);
   if(!asset.root.visible)continue;
   const side=attack?.side??item.event.side;
   const heading=angle[side],p=dir(heading);
   const blockAge=contact?.event.name===id?t-contact.time:10;
   const pressed=blockAge<.74;
   const impact=pressed?Math.sin(Math.PI*T.MathUtils.clamp(blockAge/.74,0,1)):0;
   const lunge=attack?T.MathUtils.smoothstep(attack.elapsed,.07,.40):0;
   const phase=item?.phase;
   const reach=attack?1.08:phase.kind==='grab' ? .80+Math.sin(phase.progress*4)*.16 : 0;
   const distance=attack?2.39-1.46*lunge:phase.distance+impact*.27;
   const height=attack?T.MathUtils.lerp(attack.landing,attack.height+.10,lunge):item.event.height;
   asset.root.position.set(p.x*distance,height,p.z*distance);
   asset.root.rotation.y=Math.atan2(-p.x,-p.z);
   const stride=!attack&&['advance','withdraw'].includes(phase.kind)?Math.sin(t*(id==='foxy'?17:12.5))*.40:0;
   asset.rig.position.y=Math.abs(stride)*.14;
   asset.rig.rotation.x=(attack ? .19*lunge : reach*.13)-impact*.19;
   asset.rig.rotation.z=impact*.11;
   const stare=phase?.kind==='ready' ? .65 : 0;
   const motion={Head:attack?Math.sin(attack.elapsed*15)*.14:Math.sin(t*1.8)*.065+stare*.14,
    Jaw:attack?.78*lunge:.06+reach*.26,
    UpperarmL:reach*.90+stride*.72-impact*.48,UpperarmR:reach*.82-stride*.72-impact*.48,
    ThighL:-stride,ThighR:stride};
   for(const [name,{bone,rest}] of Object.entries(asset.joints)){
    bone.rotation.copy(rest);
    if(name==='Head')bone.rotation.y+=motion[name];
    else bone.rotation.x+=motion[name];
   }
  }
 }
 resize(){
  const {clientWidth:w,clientHeight:h}=this.element;
  if(!w||!h)return;
  this.camera.aspect=w/h;
  this.camera.fov=T.MathUtils.clamp(2*Math.atan(Math.tan(61*Math.PI/360)/this.camera.aspect)*180/Math.PI,56,108);
  this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
 }
}
