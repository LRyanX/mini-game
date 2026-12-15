import {troop} from './legions.js?melee02';
import * as T from 'three';
import {V,group,box,add,light,ring,orb,rod,batch,glow,paint,canvasMap} from './art.js';
import {texture} from './ensemble.js?melee02';
import {HDRLoader} from '../vendor/addons/loaders/HDRLoader.js';
import {shock} from './storm.js';
import {fireball} from './blast.js';
import {clamp} from './war.js?melee02';
const pi=Math.PI,tau=pi*2,sides=[-1,1];
let seed=9123;
function rand(){return (seed=seed*16807%2147483647)/2147483647}
const basalt=paint(0x272431,.43,.62),steel=paint(0x444955,.74,.41),gold=paint(0x9e6a41,.64,.33);
const heat=light(0xff5419),skyblue=light(0x62d6ff),fire=light(0xffaf48);
const stone=new T.DodecahedronGeometry(1,0);
function rock(g,x,y,z,w,h,d,m=basalt){
 const o=add(g,new T.Mesh(stone,m),x,y,z);o.scale.set(w,h,d);o.rotation.set(rand()*.42,rand()*6.28,rand()*.55);return o
}
export function disc(g,c,x,y,z,r,h){return add(g,new T.Mesh(new T.CylinderGeometry(r,r,h,32),c),x,y,z)}
export function portal(g,r,i=0){
 const p=group(g),orange=light(0xff9c22),c=light(0xffe279);
 const tex=canvasMap(256,256,ctx=>{
  const sun=ctx.createRadialGradient(112,122,0,114,128,139);
  sun.addColorStop(0,'#fff9bd');sun.addColorStop(.45,['#dd9065','#4e83be','#edb260'][i%3]);sun.addColorStop(1,'#fd7e14');
  ctx.fillStyle=sun;ctx.fillRect(0,0,256,256);
  if(i%3===2){
   const g=ctx.createLinearGradient(0,0,0,256);
   g.addColorStop(0,'#17153b');g.addColorStop(.6,'#a54e85');g.addColorStop(.86,'#ffa985');
   ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
   for(let j=0;j<165;j++){ctx.fillStyle='#ffeccf';ctx.fillRect(rand()*256,rand()*160,1,1)}
   ctx.shadowColor='#ff955c';ctx.shadowBlur=18;ctx.strokeStyle='#ffd39a';ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(122,106,59,0,tau);ctx.stroke();ctx.fillStyle='#220e2e';ctx.fill();ctx.shadowBlur=0;
   for(let j=0;j<3;j++){
    ctx.beginPath();ctx.moveTo(0,260);
    for(let k=0;k<=16;k++)ctx.lineTo(k*16,104+rand()*37+70*Math.sin(k*pi/16)+j*16);
    ctx.lineTo(256,260);ctx.fillStyle=['#623353','#3f2241','#140d29'][j];ctx.fill()
   }
   return
  }
  if(i%3===1){
   for(let j=0;j<25;j++){
    const x=j*11,h=77+108*Math.exp(-((x-128)**2)/660)+rand()*31;
    ctx.beginPath();ctx.moveTo(x-17,256);ctx.lineTo(x-4,279-h);ctx.lineTo(x,256-h);ctx.lineTo(x+4,279-h);ctx.lineTo(x+13,256);
    ctx.fillStyle=j%2?'#db8b33':'#8a4f25';ctx.fill();ctx.fillStyle='#ffe7a0';ctx.fillRect(x,289-h,1.6,h)
   }
   return
  }
  for(let j=0;j<34;j++){
   ctx.fillStyle=j%2?'#4e3b3c':'#8c5646';const x=rand()*256,h=20+rand()*80;
   ctx.fillRect(x,220-h,rand()*16+3,h+40);
   for(let k=0;k<5;k++){ctx.fillStyle='#ffd275';ctx.fillRect(x+2,224-h+k*12,1,3)}
  }
 });
 add(p,new T.Mesh(new T.CircleGeometry(r*.97,48),new T.MeshBasicMaterial({map:tex})));
 const spark=group(p);
 for(let j=0;j<85;j++){
  const a=j*2.4,u=r*(.97+rand()*.14),l=r*(.07+rand()*.2);
  const o=box(spark,j%3?orange:c,Math.cos(a)*u,Math.sin(a)*u,.08,l,.019*r,.021*r);o.rotation.z=a+1.2
 }
 batch(spark);ring(p,c,0,0,.05,r,.026*r);
 const a=shock(p,0xff8b12);a.scale.setScalar(r*1.19);a.position.z=.12;
 glow(p,0xff8929,0,0,.24,4*r,.21);
 return {p,update(t){a.rotation.z=t*1.8;spark.rotation.z=t*3}}
}
export async function landscape(scene,cam){
 const [sky,ground,normal]=await Promise.all([new HDRLoader().loadAsync('./assets/fireSky.hdr').catch(()=>null),texture('rocky_terrain_03_Diffuse.jpg'),texture('rocky_terrain_03_nor_gl.jpg',false)]);
 if(sky){sky.mapping=T.EquirectangularReflectionMapping;scene.background=scene.environment=sky;scene.backgroundRotation.y=2.32;scene.backgroundIntensity=.72;scene.environmentIntensity=.49}
 else scene.background=new T.Color(0xed9367);
 scene.fog=new T.FogExp2(0xad7967,.019);
 add(scene,new T.HemisphereLight(0xfff2e3,0xc2928e,1.06));
 add(scene,new T.DirectionalLight(0xffb278,3.6),-5,5,-7);
 add(scene,new T.DirectionalLight(0xc7daff,1.4),6,7,5);
 const ship=group(scene,1,14,-43),ruins=group(scene),rubble=group(scene);
 for(const side of sides){
  for(let j=0;j<18;j++){
   const x=side*(1.18*j),z=-j*.45,y=j*.065+Math.sin(j*.33);
   const u=group(ship,x,y,z);u.rotation.z=side*.14;
   box(u,steel,0,0,0,1.45,3.8-.15*j,11-j*.4);
   box(u,basalt,0,-.7,-.15,1.61,2.82-.1*j,12-j*.48);
   for(let k=0;k<4;k++)box(u,k===1?skyblue:gold,0,k*.34-.96,6.1-j*.245,.94,.075,.16);
   box(u,steel,0,-1.81,-1,.56,1+rand()*2.7,5);
   box(u,heat,0,-2,2,.084,.16,1.46)
  }
  for(let j=0;j<50;j++){
   const z=10-rand()*70,x=side*(8+rand()*13+Math.max(0,-z)*.19);
   const h=1+rand()*Math.max(2,-z*.36);
   const d=group(ruins,x,h*.32,z);d.rotation.z=side*(.21+rand()*.69);
   box(d,basalt,0,0,0,2.28,h,2.51);
   for(let k=0;k<7;k++){
    box(d,k%3?steel:gold,0,k*.14*h-h*.46,0,2.47,.18,2.65);
    box(d,steel,rand()*2-1,h*.49,rand(),.089,rand()*4,.086)
   }
  }
 }
 batch(ruins);batch(ship);
 ground.repeat.set(9,14);normal.repeat.copy(ground.repeat);
 const floor=new T.MeshStandardMaterial({map:ground,normalMap:normal,normalScale:new T.Vector2(.7,.7),color:0x806269,roughness:.72});
 const geo=new T.PlaneGeometry(56,95,76,128);geo.rotateX(-pi/2);
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i);p.setY(i,rand()*.11-.1+Math.max(0,Math.abs(x)-6)*rand()*.24)}
 geo.computeVertexNormals();
 const land=add(scene,new T.Mesh(geo,floor),0,0,-24);
 for(let j=0;j<780;j++){
  const x=(rand()-.5)*36,z=rand()*59-48,w=.075+rand()**3*(Math.abs(x)>5?2:.31);
  rock(rubble,x,-.06,z,w,w*(rand()+.33),w*1.32,j%5===0?steel:basalt);
  if(j%5===0)box(rubble,heat,x,.04,z,rand()*.27,.016,.03).rotation.y=rand()*4
 }
 batch(rubble);
 const smoke=canvasMap(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.56,'#ffffff88');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 const fires=[];
 for(let j=0;j<21;j++){
  const z=-rand()*36,x=(j%2?1:-1)*(5.4+rand()*6),p=group(scene,x,0,z);
  const f=fireball(p);f.position.y=.46;glow(p,0xff5105,0,.66,0,5,.83);
  const mist=add(p,new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,opacity:.72,depthWrite:false,color:0x352b35})));
  fires.push({f,mist})
 }
 const shades=Array.from({length:18},()=>{const o=add(scene,new T.Mesh(new T.PlaneGeometry(2.9,1.6),new T.MeshBasicMaterial({map:smoke,color:0x080510,transparent:true,opacity:.86,depthWrite:false})));o.rotation.x=-pi/2;return o});
 let used=0;
 return {fires,visible(b){for(const o of [ship,land,ruins,rubble,...fires.map(q=>q.f.parent)])o.visible=b},ship,land,rubble,city:ruins,shadow(x,z,r){const o=shades[used++];if(!o)return;o.visible=true;o.position.set(x,.04,z);o.scale.setScalar(r)},
 update(t,dist){
  for(const o of shades)o.visible=false;used=0;
  ship.position.y=14+Math.sin(t*.49);ship.rotation.z=Math.sin(t*.26)*.075;
  land.position.z=-24+dist%6.7857;rubble.position.z=dist%26;
  fires.forEach(({f,mist},i)=>{
   const k=(i*.47+t*.23)%1;
   f.material.uniforms.age.value=(i*.45+t*.6)%1*.69;f.scale.set(1.42,1.54+.62*Math.sin(t*6+i),1.35);
   mist.position.set(k*2.1,1+k*7,0);mist.scale.setScalar(3.6+k*4.5);mist.material.opacity=.71*Math.sin(k*pi)
  })
 }}
}
// A single instanced mesh for soldiers, armor, moving limbs and torn fragments.
export function armies(scene,actors){
 const force=troop(scene,false,actors,352);
 const mesh=add(scene,new T.InstancedMesh(stone,new T.MeshStandardMaterial({roughness:.51,metalness:.43,flatShading:true}),4600));
 mesh.frustumCulled=false;
 const tmp=new T.Object3D(),col=new T.Color();
 let n=0;
 function part(x,y,z,w,h,d,a,b,c,hex){
  if(n>=mesh.instanceMatrix.count)return;
  tmp.position.set(x,y,z);tmp.rotation.set(a,b,c);tmp.scale.set(w,h,d);tmp.updateMatrix();
  mesh.setMatrixAt(n,tmp.matrix);mesh.setColorAt(n++,col.setHex(hex))
 }
 function unit(x,y,z,phase,r,good=false,hit=false,fly=false){
  const i=force.o.count++;
  tmp.position.set(x,y,z);tmp.rotation.set(fly?.94:.14,good?Math.PI:Math.sin(phase*.14)*.16,fly?.33*Math.cos(phase*.63):0);
  tmp.scale.setScalar(.88*r);tmp.updateMatrix();force.o.setMatrixAt(i,tmp.matrix);
  force.o.setColorAt(i,col.setHex(hit?0xff9343:fly?0xcc99ff:0xffffff));
  force.gait.setXYZ(i,Math.sin(phase)*(fly?.19:.74),fly?-1.16:-.38,.072*Math.abs(Math.sin(phase)));
 }
 return {part,unit,draw(t,dist,fade){
  for(let i=0;i<234;i++){
   const z=-47+((i*7.291+t*1.96+dist)%29),x=(i*19.27%31)-15.5;
   if(fade*250>i)continue;
   unit(x,.05,z,i+t*8,.61+i%5*.11)
  }
 },begin(){force.o.count=0;n=0},end(){force.o.visible=!!force.o.count;force.o.instanceMatrix.needsUpdate=force.gait.needsUpdate=true;if(force.o.instanceColor)force.o.instanceColor.needsUpdate=true;mesh.count=n;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}}
}
