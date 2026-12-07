import * as T from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {cast,exhibits,hall,darkroom,shelter,patrolPath,clamp} from './level.js';

const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const paint=(color,roughness=.6,metalness=.08)=>new T.MeshStandardMaterial({color,roughness,metalness});
const emissive=(color,intensity=.82)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.3});
const colors={pink:0xff72ae,mint:0x9beaa7,amber:0xfeb876,blue:0x74bffd};
const axis=vec(0,1,0);
const point=(item,part)=>vec(item.x,item.y+part,item.z);

function canvasTexture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
function floorTexture(){
 const texture=canvasTexture(384,384,(ctx,w,h)=>{
  ctx.fillStyle='#533b50';ctx.fillRect(0,0,w,h);
  const tiles=['#b5929b','#58465e','#78627d','#d3aa98'];
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
   ctx.fillStyle=tiles[(x+y*3)%4];
   ctx.fillRect(x*96+2,y*96+2,93,93);
   const light=ctx.createLinearGradient(x*96,y*96,x*96+96,y*96+96);
   light.addColorStop(0,'#ffdfbb38');light.addColorStop(1,'#29193550');
   ctx.fillStyle=light;ctx.fillRect(x*96+3,y*96+3,91,91);
  }
  for(let i=0;i<1550;i++){
   const x=i*171%w,y=(i*167+Math.floor(i/17)*3)%h;
   ctx.fillStyle=i%2?'#fbdcdb1e':'#29142f24';ctx.fillRect(x,y,i%4+1,1);
  }
 });
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(7.5,3.7);texture.anisotropy=6;
 return texture;
}
function radialTexture(){
 return canvasTexture(128,128,ctx=>{
  const gradient=ctx.createRadialGradient(64,64,0,64,64,62);
  gradient.addColorStop(0,'#ffffffdf');gradient.addColorStop(.35,'#ffffff7f');gradient.addColorStop(1,'#ffffff00');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 });
}
function signTexture(title,caption,color){
 return canvasTexture(768,248,(ctx,w,h)=>{
  ctx.fillStyle='#231528';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle=color;ctx.lineWidth=5;ctx.strokeRect(12,12,w-24,h-24);
  ctx.strokeStyle='#ffddb079';ctx.lineWidth=2;ctx.strokeRect(25,25,w-50,h-50);
  ctx.textAlign='center';ctx.fillStyle=color;ctx.font='900 69px Georgia';
  ctx.fillText(title,w/2,115,w-100);
  ctx.fillStyle='#ffe2b8';ctx.font='700 25px sans-serif';ctx.fillText(caption,w/2,183,w-100);
 });
}
function lowerArm(upper,lower,sign){
 if(!upper||!lower)return;
 upper.updateWorldMatrix(true,true);
 const rest=lower.getWorldPosition(vec()).sub(upper.getWorldPosition(vec())).normalize();
 const frame=upper.parent.getWorldQuaternion(new T.Quaternion());
 const rotate=new T.Quaternion().setFromUnitVectors(rest,vec(sign*.12,-.98,.08).normalize());
 upper.quaternion.premultiply(frame.clone().invert().multiply(rotate).multiply(frame));
}

export class Gallery{
 constructor(host){
  this.host=host;
  this.scene=new T.Scene();
  this.scene.background=new T.Color(0x151022);
  this.scene.fog=new T.FogExp2(0x151022,.049);
  this.camera=new T.PerspectiveCamera(88,1,.06,54);
  this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));
  this.renderer.toneMapping=T.ACESFilmicToneMapping;
  this.renderer.toneMappingExposure=1.07;
  host.append(this.renderer.domElement);
  this.scene.add(new T.HemisphereLight(0xffc8d6,0x867cb1,1.20));
  this.flood=this.light(0xffe9cf,19,12);
  this.flashLight=this.light(0xffecde,0,13);
  this.danger=this.light(0xff6270,0,9);
  this.patrolLight=this.light(0xf2a66c,0,6.5);
  this.m={
   charcoal:paint(0x20172c,.8),ruby:paint(0x653044,.52,.24),blue:paint(0x393871,.53,.26),
   wall:paint(0x59435e,.85),velvet:paint(0x792752,.83),gold:paint(0xc28c58,.33,.59),
   pearl:paint(0xe2aa9b,.48,.13),spruce:paint(0x245b55,.58,.29),steel:paint(0x4e5a73,.31,.59),
   panel:paint(0x365265,.38,.47),tread:paint(0x473448,.82),ink:paint(0x201426,.55),
   pink:emissive(colors.pink),mint:emissive(colors.mint),amber:emissive(colors.amber),sky:emissive(colors.blue),
  };
  this.dot=radialTexture();this.markers=[];this.actors={};this.occluders=[];
  this.patrolRoutes=new Map();
  this.look=vec();this.snap=true;
  this.build();
  this.resize();new ResizeObserver(()=>this.resize()).observe(host);
 }
 box(w,h,d,x,y,z,mat,parent=this.scene){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 rod(a,b,r,mat,parent=this.scene){
  const start=vec(...a),delta=vec(...b).sub(start);
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),10),mat);
  mesh.position.copy(start).addScaledVector(delta,.5);
  mesh.quaternion.setFromUnitVectors(axis,delta.normalize());
  parent.add(mesh);return mesh;
 }
 light(color,power,distance){
  const l=new T.PointLight(color,power,distance,2);
  this.scene.add(l);return l;
 }
 panel(title,sub,width,x,y,z,color,tilt=0){
  const map=signTexture(title,sub,color);
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*.323),new T.MeshBasicMaterial({map,toneMapped:false}));
  mesh.position.set(x,y,z);mesh.rotation.y=tilt;
  this.scene.add(mesh);return mesh;
 }
 shadow(x,y,z,width,depth){
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map:this.dot,color:0x180b1d,transparent:true,opacity:.75,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);this.scene.add(mesh);return mesh;
 }
 orb(x,y,z,color,power=.41,size=1){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:this.dot,color,opacity:power,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sprite.position.set(x,y,z);sprite.scale.set(size,size,1);
  this.scene.add(sprite);return sprite;
 }
 blocker(w,h,d,x,y,z,mat,parent=this.scene){
  const part=this.box(w,h,d,x,y,z,mat,parent);
  this.occluders.push({part,bounds:new T.Box3()});
  return part;
 }
 lamps(x,y,z,color){
  const l=this.light(color,17,8);
  l.position.set(x,y,z);
  this.orb(x,y,z,color,.44,.98);
 }
 arch(x,y,z,width,height,mat,trim){
  for(const side of [-1,1]){
   this.box(.18,height,.35,x+side*(width/2-.11),y+height/2,z,mat);
   this.box(.048,height-.2,.079,x+side*(width/2-.07),y+height/2,z+.21,trim);
  }
  const curve=new T.EllipseCurve(x,y+height, width/2-.1,.40,0,Math.PI);
  const points=curve.getPoints(18).map(p=>vec(p.x,p.y,z+.09));
  const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.068,8,false),trim);
  this.scene.add(mesh);
 }
 buildHall(){
  const m=this.m;
  const surface=paint(0xc0a7ad,.36,.26);surface.map=floorTexture();
  const floor=new T.Mesh(new T.PlaneGeometry(30,15),surface);
  floor.rotation.x=-Math.PI/2;floor.position.set(0,-.018,-1.65);this.scene.add(floor);
  this.box(30,.24,3.52,0,-.07,4.91,m.ruby);
  const rearFloor=paint(0x273c42,.48,.28);
  this.box(29.5,.014,1.42,0,.056,5.82,rearFloor);
  for(const z of [3.11,6.62])this.box(30,.055,.075,0,.064,z,m.gold);
  this.retreatSignal=emissive(colors.mint,.27);
  for(let i=-13;i<=13;i++){
   const x=i*.97;
   if(x>shelter.min-.32&&x<shelter.right+.15)continue;
   this.box(.77,.012,.087,x,.080,hall.retreat,this.retreatSignal);
   for(const side of [-1,1]){
    const dash=this.box(.19,.012,.056,x+side*.081,.08,hall.retreat+.34,this.retreatSignal);
    dash.rotation.y=side*.58;
   }
  }
  for(const x of [-11.3,-7.65,-4.70,-1.28,1.92,4.65,7.30,11.57]){
   this.box(.14,.29,.16,x,.195,hall.retreat-.05,m.steel);
   this.box(.18,.081,.17,x,.34,hall.retreat-.05,this.retreatSignal);
  }
  for(const [length,x] of [[23.86,-3.07],[3.64,13.17]]){
   this.box(length,.20,.34,x,.52,6.65,m.ruby);
   this.box(length,.055,.067,x,.65,6.68,m.gold);
  }
  for(let i=-13;i<=13;i++){
   if(i*.97<8.90||i*.97>11.35)this.box(.065,.52,.065,i*.97,.31,6.65,m.gold);
   const tile=this.box(.52,.016,.42,i*.84,.057,3.36,i%3?m.tread:m.gold);
   tile.rotation.y=i%2?.08:-.08;
  }
  this.box(29,7,.29,0,3.4,-7.75,m.wall);
  this.box(29,7,.30,0,3.4,7.0,m.charcoal);
  this.box(29,.24,15.4,0,6.70,-.3,m.charcoal);
  for(const x of [-14.35,14.35])this.box(.32,7.04,15.3,x,3.42,-.31,m.wall);
  for(let i=-4;i<=4;i++){
   const x=i*3.12;
   this.box(.24,.2,14.12,x,6.40,-.54,m.ruby);
   this.box(.079,.053,2.8,x,6.251,2.16,i%2?m.mint:m.pink);
   this.box(2.68,.075,.07,x,1.06,6.76,m.gold);
   this.box(2.72,2.94,.09,x,2.78,6.79,i%2?m.ink:m.velvet);
   for(const dy of [.22,2.77])this.box(2.69,.045,.075,x,1.38+dy,6.70,m.gold);
   for(const z of [-2.3,2.08]){
    this.rod([x,6.35,z],[x,5.46,z],.032,m.gold);
    const mount=new T.Mesh(new T.CylinderGeometry(.37,.52,.16,24),m.steel);
    mount.position.set(x,5.49,z);this.scene.add(mount);
    const lens=new T.Mesh(new T.CylinderGeometry(.43,.44,.04,22),i%2?m.pink:m.amber);
    lens.position.set(x,5.39,z);this.scene.add(lens);
    this.orb(x,5.37,z,i%2?colors.pink:colors.amber,.27,.79);
   }
  }
  for(const z of [-5.5,5.74]){
   this.box(29,.34,.79,0,4.99,z,m.velvet);
   this.box(29,.059,.64,0,4.79,z+.04,m.gold);
  }
  for(const x of [-13.0,13.0]){
   this.arch(x,.03,-1.4,1.32,3.45,m.ruby,m.gold);
   this.lamps(x,2.55,-.73,colors.pink);
  }
  this.panel('ONE LAST SHOT','THE PHOTO PARLOUR',3.1,0,3.80,6.81,'#e595c3',Math.PI);
 }
 buildPatrolRoutes(){
  for(const [i,e] of exhibits.entries()){
   if(!e.guard)continue;
   const track=[];
   for(let k=0;k<13;k++){
    const progress=k/12;
    const {x,z}=patrolPath(e.x,1,progress);
    const color=emissive(colors.amber,.10);
    const dots=this.box(.24,.025,.23,x,.082,z,color);
    dots.rotation.y=k%2?.31:-.31;
    track.push(color);
   }
   this.patrolRoutes.set(i,track);
  }
 }
 buildSets(){
  const m=this.m;
  for(const [index,e] of exhibits.entries()){
   const color='#'+e.color.toString(16);
   const back=[m.velvet,m.ruby,m.blue,m.spruce][index], accent=emissive(e.color,.80);
   const floorZ=e.z+.27, depth=index===2?2.72:3.81;
   this.box(4.78,.28,depth,e.x,e.y-.13,floorZ,back);
   for(let i=0;i<5;i++)this.box(.63,.032,.084,e.x+(i-2)*.87,e.y+.026,floorZ+depth/2-.10,i%2?m.gold:accent);
   this.arch(e.x,e.y,floorZ+depth/2-.11,4.52,3.08,back,m.gold);
   this.panel(e.sign,e.sub,3.52,e.x,e.y+3.06,floorZ+depth/2-.12,color);
   this.box(4.79,3.70,.17,e.x,e.y+1.76,e.z-1.55,back);
   for(let ix=-6;ix<=6;ix++){
    const x=e.x+ix*.33;
    this.box(.068,2.58,.11,x,e.y+1.34,e.z-1.43,ix%3?back:m.gold);
    if(ix%2===0)this.box(.16,.072,.045,x,e.y+2.77,e.z-1.41,accent);
   }
   for(const side of [-1,1]){
    const x=e.x+side*1.99;
    this.lamps(x,e.y+2.56,e.z+1.30,e.color);
    for(let n=0;n<4;n++)this.box(.13,.12,.054,x,e.y+n*.29+.84,e.z-1.35,accent);
   }
   this.shadow(e.x,e.y+.024,e.z,3.44,1.66);
   const marker=emissive(e.color,.09);
   this.markers.push(marker);
   for(let i=0;i<7;i++){
    const x=e.x+(index===3?1.80:0)+(i-3)*(index===3?.19:.32);
    this.box(index===3?.15:.24,.011,.17,x,.064,3.41,marker);
   }
  }
  this.buildPortraits();
  this.buildBirthday();
  this.buildPirate();
  this.buildGroup();
 }
 buildPortraits(){
  const m=this.m,x=exhibits[0].x,z=-2.83;
  const circle=new T.Mesh(new T.TorusGeometry(.81,.071,12,38),m.pink);
  circle.position.set(x,1.70,z-.50);this.scene.add(circle);
  const inner=new T.Mesh(new T.TorusGeometry(.94,.037,9,40),m.gold);
  inner.position.copy(circle.position);this.scene.add(inner);
  for(const side of [-1,1]){
   const xx=x+side*1.66;
   this.box(.55,.28,.51,xx,.14,z+.58,m.ruby);
   this.box(.43,.065,.41,xx,.30,z+.58,m.gold);
   const shade=new T.Mesh(new T.ConeGeometry(.36,.57,20),side===1?m.ruby:m.blue);
   shade.position.set(xx,1.35,z+.45);this.scene.add(shade);
   this.rod([xx,.30,z+.45],[xx,1.18,z+.45],.042,m.gold);
   this.orb(xx,1.23,z+.61,colors.pink,.48,1.03);
  }
 }
 buildBirthday(){
  const m=this.m,x=exhibits[1].x;
  this.blocker(1.42,2.57,.19,x+.02,1.28,-.16,m.ruby);
  this.box(1.55,.105,.45,x+.02,.12,-.18,m.gold);
  this.box(1.42,.12,.25,x+.02,2.59,-.16,m.gold);
  this.panel('PRIVATE','ON THE OTHER SIDE',1.28,x,1.56,-.055,'#ffb890');
  for(const side of [-1,1]){
   for(let i=0;i<4;i++){
    const bx=x+side*(1.24+.18*i),y=2.10+Math.sin(i*1.9)*.29;
    const balloon=new T.Mesh(new T.SphereGeometry(.29,16,12),[m.pearl,m.blue,m.velvet,m.spruce][i]);
    balloon.scale.set(.85,1.19,.82);balloon.position.set(bx,y,-2.41-.15*i);this.scene.add(balloon);
    this.rod([bx,y-.22,-2.41-.15*i],[x+side*1.65,.45,-2.66],.012,m.gold);
   }
   this.box(.81,.62,.78,x+side*1.65,.31,-2.65,m.charcoal);
   this.box(.12,.64,.79,x+side*1.65,.31,-2.65,m.gold);
  }
 }
 buildPirate(){
  const m=this.m,x=exhibits[2].x;
  this.rod([x-2.15,.05,-2.56],[x-2.15,1.59,-2.56],.09,m.steel);
  this.rod([x+2.15,.05,-2.56],[x+2.15,1.59,-2.56],.09,m.steel);
  for(let i=0;i<5;i++){
   this.box(.55,.23,.44,x+1.69,.12+i*.285,-1.28-i*.22,m.panel);
   this.box(.45,.042,.065,x+1.69,.25+i*.285,-1.10-i*.22,m.sky);
  }
  this.shutter=new T.Group();this.shutter.position.set(x,0,-2.05);this.scene.add(this.shutter);
  const shutter=this.blocker(5.52,2.39,.18,0,2.61,0,m.steel,this.shutter);
  shutter.material=paint(0x4d6887,.38,.46);
  for(let i=0;i<11;i++)this.box(5.51,.05,.067,0,1.55+i*.213,.12,i%3?m.panel:m.steel,this.shutter);
  this.box(5.53,.114,.19,0,1.41,.05,m.gold,this.shutter);
  this.liftSignal=emissive(colors.amber,1.2);
  for(const side of [-1,1]){
   this.box(.17,5.4,.24,x+side*2.73,2.69,-2.04,m.gold);
   this.box(.076,.59,.097,x+side*2.75,2.52,-1.88,this.liftSignal);
  }
 }
 buildGroup(){
  const m=this.m,x=exhibits[3].x;
  this.blocker(.47,3.53,.30,x,1.765,.04,m.spruce);
  for(const side of [-1,1]){
   this.box(.05,3.43,.09,x+side*.20,1.78,.19,m.gold);
   this.blocker(.43,2.72,.24,x+side*2.18,1.35,-.45,m.spruce);
  }
  this.box(1.34,.29,1.28,x+1.33,.142,-3.06,m.spruce);
  this.box(1.35,.053,1.28,x+1.33,.285,-3.06,m.gold);
  const arch=new T.Mesh(new T.TorusGeometry(1.27,.063,10,36,Math.PI),m.mint);
  arch.position.set(x,2.28,-4.73);this.scene.add(arch);
  this.box(.18,1.33,.21,x,.66,-4.69,m.gold);
  this.panel('HOLD STILL','GROUP EXPOSURE',1.14,x,2.61,.211,'#e8e9b5');
 }
 buildDarkroom(){
  const m=this.m,{x,z}=darkroom;
  this.box(2.37,.13,2.08,x,.05,z+.6,m.steel);
  this.arch(x,.12,z,2.19,2.75,m.ink,m.gold);
  this.box(2.46,2.92,.27,x,1.42,z-.80,m.ruby);
  for(const sign of [-1,1]){
   this.box(.18,2.83,.84,x+sign*1.15,1.46,z-.36,m.ruby);
   this.box(.064,.77,.073,x+sign*1.10,2.3,z+.25,m.pink);
  }
  this.panel('DARKROOM','DEVELOP THE EXPOSURES',2.43,x,3.15,z+.07,'#ffd3a9');
  this.labDoor=new T.Group();
  this.labDoor.position.set(x,.12,z-.10);this.scene.add(this.labDoor);
  this.box(1.93,2.68,.15,0,1.33,0,m.charcoal,this.labDoor);
  for(let i=0;i<9;i++)this.box(1.93,.059,.078,0,i*.29+.109,.07,i%3?m.ruby:m.gold,this.labDoor);
  this.labLight=this.light(0xff546e,9,7);
  this.labLight.position.set(x,2.61,z+.39);
  this.labBeacon=emissive(0xff6274,.50);
  this.box(.61,.104,.088,x,2.57,z+.18,this.labBeacon);
  this.box(.62,.78,.37,x+.72,.50,z+.43,m.steel);
  this.labTray=this.box(.44,.063,.31,x+.72,.91,z+.43,m.pearl);
 }
 buildShelter(){
  const m=this.m,{front,right,min,center}=shelter;
  const left=min-.32,width=right-left,x=(right+left)*.5;
  const frontPanel=this.box(width,1.66,.19,x,.83,front,m.spruce);
  this.coverBounds=new T.Box3().setFromObject(frontPanel);
  this.box(width,.37,.19,x,2.145,front,m.spruce);
  this.box(width,.06,.214,x,1.65,front,m.gold);
  this.box(width,.07,.214,x,1.96,front,m.gold);
  for(let i=0;i<8;i++){
   const stanchion=left+.085+i*(width-.17)/7;
   this.box(.027,.32,.057,stanchion,1.82,front,m.steel);
  }
  this.box(.13,2.33,1.51,left,1.165,front+.69,m.spruce);
  this.box(width,.15,1.40,x,.04,front+.69,m.steel);
  this.box(width,.13,.21,x,2.39,front,m.gold);
  this.box(width,.12,.21,x,.19,front+.12,m.gold);
  this.box(width*.94,.61,.065,x,.77,front+.11,m.panel);
  for(let i=0;i<6;i++)this.box(width*.83,.028,.037,x,.55+i*.087,front+.151,i%3?m.steel:m.gold);
  this.coverSignal=emissive(colors.mint,.48);
  this.box(.094,1.72,.08,right+.042,1.30,front+.16,this.coverSignal);
  this.box(.56,.06,.058,right+.24,2.07,front+.17,this.coverSignal);
  this.box(.43,.013,.75,right+.29,.133,front+.46,this.coverSignal);
  this.box(.72,.013,.09,center,.135,front+.81,this.coverSignal);
  this.panel('COVER','BEHIND THE CABINET',1.23,x,1.42,front-.123,'#a7efb9',Math.PI);
  this.coverLight=this.light(colors.mint,6,4.2);this.coverLight.position.set(right+.28,.88,front+.39);
 }
 build(){
  this.buildHall();this.buildSets();this.buildDarkroom();this.buildShelter();this.buildPatrolRoutes();
  this.scene.updateMatrixWorld(true);
  for(const {part,bounds} of this.occluders)bounds.setFromObject(part);
 }
 async load(){
  const models=await Promise.all(Object.entries(cast).map(async ([id,spec])=>{
   const folder=`assets/cast/Retro ${spec.file}/`;
   const loader=new FBXLoader();loader.setResourcePath(folder);
   const [asset,texture]=await Promise.all([loader.loadAsync(`${folder}Retro ${spec.file}.fbx`),new T.TextureLoader().loadAsync(`${folder}${spec.file} Texture.png`)]);
   texture.colorSpace=T.SRGBColorSpace;
   const box=new T.Box3().setFromObject(asset),center=box.getCenter(vec());
   const root=new T.Group(),rig=new T.Group(),bones=new Map();
   asset.position.sub(vec(center.x,box.min.y,center.z));
   rig.scale.setScalar(spec.height/Math.max(.01,box.max.y-box.min.y));
   rig.add(asset);root.add(rig);root.visible=false;this.scene.add(root);
   asset.traverse(obj=>{
    if(obj.isMesh){
     obj.frustumCulled=false;
     for(const mat of [].concat(obj.material)){
      mat.map??=texture;mat.color?.setHex(0xffffff);mat.shininess=26;mat.specular?.setHex(0x72666e);
     }
    }
    if(obj.isBone&&obj.name!==obj.parent?.name&&!bones.has(obj.name)&&!(obj.name==='Head'&&obj.parent?.name!=='Chest'))bones.set(obj.name,obj);
   });
   for(const [side,sign] of [['L',1],['R',-1]])lowerArm(bones.get('Upperarm'+side),bones.get('Lowerarm'+side),sign);
   const names=['Head','Jaw','UpperarmL','UpperarmR','ThighL','ThighR'];
   const joints=Object.fromEntries(names.filter(name=>bones.has(name)).map(name=>[name,{bone:bones.get(name),rest:bones.get(name).rotation.clone()}]));
   const shadow=this.shadow(0,.028,0,1.98,1.35);shadow.visible=false;
   return [id,{root,rig,joints,shadow}];
  }));
  this.actors=Object.fromEntries(models);
 }
 reset(){this.snap=true;}
 update(state,dt){
  const exhibition=exhibits[Math.min(state.index,exhibits.length-1)];
  const focus=state.pose??point(exhibition,1.35);
  const step=Math.sin(state.t*14)*Math.min(.037,Math.abs(state.speed)*.012);
  const eye=vec(state.x,(state.hiding?1.43:hall.eye)+step,state.z+.045*Math.sin(state.x*.32));
  if(state.shot?.kind==='hit')eye.y-=.07*Math.sin(state.shot.time*22)*Math.exp(-state.shot.time*3);
  const dx=focus.x-eye.x,dz=focus.z-eye.z;
  const yaw=Math.atan2(dx,-dz)+state.yaw;
  const seesRetreat=state.index<exhibits.length&&state.z>hall.shootLimit;
  const dip=seesRetreat ? .09+clamp((state.z-hall.shootLimit)/1.18,0,1)*.24 : 0;
  const pitch=clamp(Math.atan2(focus.y-eye.y,Math.hypot(dx,dz))+state.pitch-dip,-.80,.88);
  const direction=vec(Math.sin(yaw),Math.tan(pitch),-Math.cos(yaw));
  if(this.snap){
   this.camera.position.copy(eye);this.look.copy(direction);this.snap=false;
  }else{
   this.camera.position.lerp(eye,1-Math.exp(-19*dt));
   this.look.lerp(direction,1-Math.exp(-12*dt));
  }
  this.camera.lookAt(this.camera.position.clone().add(this.look));
  const tight=state.index>=exhibits.length?1.07:Math.abs(this.camera.position.x-exhibition.x)<3.9?1.13:1;
  const zoom=T.MathUtils.damp(this.camera.zoom,tight,7.2,dt);
  if(Math.abs(zoom-this.camera.zoom)>.001){this.camera.zoom=zoom;this.camera.updateProjectionMatrix();}
  this.camera.updateMatrixWorld();
  this.flood.position.set(state.x,2.36,state.z-1.30);
  const unset=.69+.30*Math.sin(state.t*19.1);
  this.flood.intensity=state.danger==='rush'||state.danger==='search'?7.3:
   state.pressure>.56||state.danger==='windup'?11.5+unset*5.8:17;
  this.flashLight.position.copy(this.camera.position);
  this.flashLight.intensity=state.flash?.elapsed<.24?198*(1-state.flash.elapsed/.24):0;
  this.danger.position.set(state.threat?.x??exhibition.x,2.14,state.threat?.z??exhibition.z+.80);
  const warningAge=state.t-(state.threat?.launch??state.t);
  this.danger.intensity=state.danger==='windup'&&state.index<exhibits.length?17+9*Math.sin(warningAge*7.3)+warningAge*5.1:
   state.danger&&state.danger!=='retreat'?24+10*Math.sin(state.t*14):state.pressure>.56?12*unset:0;
  const guard=state.patrol;
  this.patrolLight.intensity=guard?.crossing?10.5:guard?.cue?12.4:0;
  if(guard)this.patrolLight.position.set(guard.x,1.71,guard.z+.53);
  const warnRetreat=guard?.cue||state.index<exhibits.length&&state.danger;
  this.retreatSignal.emissiveIntensity=warnRetreat?1.55+.36*Math.sin(state.t*6.5):state.z>=hall.retreat ? .83 : .39;
  for(const [index,track] of this.patrolRoutes){
   const active=guard&&state.index===index;
   const wave=active&&guard.side<0?1-guard.progress:guard?.progress??0;
   track.forEach((color,k)=>{
    if(!active)color.emissiveIntensity=.10;
    else if(guard.cue){
     const from=guard.side===1?k:track.length-1-k;
     color.emissiveIntensity=.72+.67*Math.max(0,Math.cos(state.t*8.6-from*.65));
    }else color.emissiveIntensity=.39+Math.max(0,1-Math.abs(k/(track.length-1)-wave)*6)*1.44;
   });
  }
  this.shutter.position.y=state.shutter*2.95;
  this.shutter.updateMatrixWorld(true);
  for(const {part,bounds} of this.occluders)bounds.setFromObject(part);
  this.liftSignal.emissive.setHex(state.shutter>.89?colors.mint:colors.amber);
  this.labDoor.position.y=.12+clamp((state.develop-.47)/.53,0,1)*2.68;
  this.labLight.intensity=state.index===exhibits.length?31+state.develop*54:9;
  this.labLight.color.setHex(state.develop>.87?colors.mint:0xff6578);
  this.labBeacon.emissiveIntensity=state.index===exhibits.length?1.55+state.develop:0.50;
  this.labTray.position.z=darkroom.z+.43+state.develop*.28;
  const danger=state.labPhase==='alert';
  this.coverSignal.emissiveIntensity=danger?1.85+unset*.95:state.hiding?1.5:.51;
  this.coverLight.intensity=danger?11+unset*7:6;
  for(const [i,bulb] of this.markers.entries()){
   bulb.emissiveIntensity=i===state.index?1.16+.28*Math.sin(state.t*3.3):i<state.index?.43:.15;
  }
  this.updateActors(state);
 }
 updateActors(state){
  for(const [id,visual] of Object.entries(this.actors)){
   const actor=state.subjects.find(a=>a.id===id);
   visual.root.visible=!!actor;
   visual.shadow.visible=!!actor;
   if(!actor)continue;
   visual.root.position.copy(point(actor,0));
   visual.shadow.position.set(actor.x,actor.y+.019,actor.z);
   visual.root.rotation.y=actor.yaw;
   const moving=actor.moving??.24;
   const steps=Math.sin(state.t*(moving>1?17:8.4)+actor.x*.9)*moving;
   const reach=actor.reach??0;
   visual.rig.rotation.x=reach*.17;
   visual.rig.rotation.z=Math.sin(state.t*2+actor.x)*.027;
   visual.rig.position.y=Math.abs(steps)*.055;
   for(const [name,{bone,rest}] of Object.entries(visual.joints)){
    bone.rotation.copy(rest);
    if(name==='Head')bone.rotation.y+=Math.sin(state.t*1.7+actor.x)*.16;
    else if(name==='Jaw')bone.rotation.x+=reach*.57+.08;
    else if(name==='UpperarmL')bone.rotation.x+=reach*.84+steps*.48;
    else if(name==='UpperarmR')bone.rotation.x+=reach*.79-steps*.48;
    else bone.rotation.x+=name==='ThighL'?steps*.53:-steps*.53;
   }
  }
 }
 panTo(x,z){
  const dx=x-this.camera.position.x,dz=z-this.camera.position.z;
  const side=(dz*this.look.x-dx*this.look.z)/Math.max(.01,Math.hypot(this.look.x,this.look.z));
  return clamp(side/Math.max(2.10,Math.hypot(dx,dz)*.85),-.87,.87);
 }
 coverBlocks(actor,x,z){
  const origin=vec(actor.x,actor.y+1.52,actor.z),target=vec(x,1.43,z);
  const ray=new T.Ray(origin,target.clone().sub(origin).normalize());
  const hit=ray.intersectBox(this.coverBounds,vec());
  return !!hit&&origin.distanceToSquared(hit)<origin.distanceToSquared(target);
 }
 inspect(subjects,guard=null,limits=null){
  if(!subjects.length)return {reason:'walk'};
  let left=1e5,right=-1e5,top=1e5,bottom=-1e5;
  const size=this.host.getBoundingClientRect(),origin=this.camera.position;
  const next=vec(),ray=new T.Ray();
  const anchors=[];
  const body=guard?.crossing?new T.Sphere(point(guard,1.22),.56):null;
  const mask=guard?.crossing?new T.Sphere(point(guard,1.80),.41):null;
  for(const actor of subjects){
   const torso=point(actor,1.20);
   const head=point(actor,cast[actor.id].height*.87);
   const obstruction=part=>{
    ray.set(origin,part.clone().sub(origin).normalize());
    const d=origin.distanceTo(part)-.06;
    if([body,mask].some(sphere=>sphere&&ray.intersectSphere(sphere,next)&&next.distanceTo(origin)<d))return 'patrol';
    return this.occluders.some(({bounds})=>ray.intersectBox(bounds,next)&&next.distanceTo(origin)<d)?'blocked':null;
   };
   const why=obstruction(torso)??obstruction(head);
   if(why)return {reason:why};
   anchors.push(point(actor,cast[actor.id].height*.75).project(this.camera));
   for(const sample of [point(actor,.31),point(actor,cast[actor.id].height+.10)]){
    const p=sample.project(this.camera);
    if(p.z>1||Math.abs(p.x)>.80||Math.abs(p.y)>.78)return {reason:'frame'};
    const x=(p.x*.5+.5)*size.width,y=(.5-p.y*.5)*size.height;
    const half=clamp(size.width*1.33/origin.distanceTo(torso),24,88)*.62;
    left=Math.min(left,x-half);right=Math.max(right,x+half);
    top=Math.min(top,y-7);bottom=Math.max(bottom,y+9);
   }
  }
  if(left<5||right>size.width-5)return {reason:'frame'};
  const dx=anchors.reduce((sum,p)=>sum+p.x,0)/anchors.length;
  const dy=anchors.reduce((sum,p)=>sum+p.y,0)/anchors.length;
  const aim={x:(dx*.5+.5)*size.width,y:(.5-dy*.5)*size.height,dx,dy};
  const aligned=!limits||Math.hypot(dx/limits.aimX,dy/limits.aimY)<=1;
  return {reason:aligned?'clear':'aim',bounds:{left,right,top,bottom},aim};
 }
 draw(){this.renderer.render(this.scene,this.camera);}
 photo(bounds){
  this.draw();
  const source=this.renderer.domElement,scale=source.width/this.host.clientWidth;
  const midX=bounds?(bounds.left+bounds.right)*.5*scale:source.width*.5;
  const midY=bounds?(bounds.top+bounds.bottom)*.5*scale:source.height*.45;
  const needed=bounds?Math.max((bounds.right-bounds.left)*scale*1.18,(bounds.bottom-bounds.top)*scale*1.39):source.width;
  const w=Math.min(source.width,needed),h=w/1.34;
  const canvas=document.createElement('canvas');canvas.width=400;canvas.height=298;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(source,clamp(midX-w/2,0,source.width-w),clamp(midY-h/2,0,source.height-h),w,h,0,0,400,298);
  return canvas.toDataURL('image/jpeg',.85);
 }
 resize(){
  const w=this.host.clientWidth,h=this.host.clientHeight;
  if(!w||!h)return;
  this.camera.aspect=w/h;
  this.camera.fov=clamp(2*Math.atan(Math.tan(58*Math.PI/360)/this.camera.aspect)*180/Math.PI,55,104);
  this.camera.updateProjectionMatrix();
  this.renderer.setSize(w,h,false);
 }
}
