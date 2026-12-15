import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {V,group,box,add,light,ring,orb,rod,batch,glow,paint,canvasMap} from './art.js';
import {disc} from './field.js?melee02';
const pi=Math.PI,tau=2*pi,navy=paint(0x172343,.59,.26),brass=paint(0xb86a25,.74,.32),gold=light(0xffb444),silver=paint(0x8eabbe,.83,.23),blue=light(0x65e8ff),pink=light(0xff4774);
let r=374;
const random=()=>((r=r*16807%2147483647)/2147483647);
function sky(c1,c2,c3){
 const map=canvasMap(1024,1024,g=>{
  const a=g.createLinearGradient(0,0,0,1024);a.addColorStop(0,c1);a.addColorStop(.58,c2);a.addColorStop(.84,c3);a.addColorStop(1,c1);g.fillStyle=a;g.fillRect(0,0,1024,1024);
  for(let i=0;i<900;i++){
   g.fillStyle=i%3?'#ffe7bdab':'#f8dfea6c';g.fillRect(random()*1024,random()*772,random()*2.7,1.6)
  }
 });
 return new T.MeshBasicMaterial({map,fog:false,depthWrite:false})
}
function background(root,...pal){
 const s=add(root,new T.Mesh(new T.PlaneGeometry(102,85),sky(...pal)),0,16,-39);s.renderOrder=-2
}
function palace(g){
 for(let i=-13;i<=13;i++){
  const x=i*1.19,z=-20+Math.abs(i)*.45,h=4+(14-Math.abs(i))*.85+random()*4;
  const o=add(g,new T.Mesh(new T.CylinderGeometry(.45,1.2,h,8),brass),x,h*.5-6,z);
  add(g,new T.Mesh(new T.ConeGeometry(.6,4,8),brass),x,h-4,z);
  box(g,gold,x,h*.5-6,z+.86,.06,h,.12)
 }
 for(const s of [-1,1])for(let i=0;i<7;i++){
  const x=s*(3+i*.46);
  box(g,i%2?brass:silver,x,0,-1,.23,17,1);
  box(g,gold,x,0,-.39,.044,15,.14)
 }
}
function strata(root,y,c,n=40){
 const geo=new T.DodecahedronGeometry(1);
 for(let i=0;i<n;i++){
  const s=i%2?1:-1,x=s*(2.45+random()*13),z=-random()*20;
  const o=add(root,new T.Mesh(geo,c),x,y+random()*2,z);
  o.scale.set(1.5,1+random()*4,2.4);o.rotation.set(.22,i*.41,random()*.62)
 }
}
export async function sets(scene){
 const roots=Array.from({length:5},()=>group(scene)),[nexus,ny,asgard,cliff,lake]=roots;
 const ringSets=[];
 const q=group(nexus);
 background(nexus,'#040614','#1c2160','#25a5bb');
 for(let j=0;j<8;j++){
  const p=group(nexus,0,1.88,-5-j*2.76),r=6.22+j*.31;
  ring(p,j%2?blue:pink,0,0,0,r,.036);
  ring(p,silver,0,0,0,r+.13,.104);
  for(let n=0;n<48;n++){
   const a=tau*n/48;
   box(p,n%4?navy:silver,Math.sin(a)*r,Math.cos(a)*r,0,n%4?.36:.67,n%4?.15:.46,.49).rotation.z=-a;
   box(p,n%5?blue:gold,Math.sin(a)*r,Math.cos(a)*r,.28,.18,.069,.05).rotation.z=-a
  }
  batch(p);ringSets.push(p)
 }
 for(let i=0;i<110;i++){
  const a=i*2.4,b=random()*18+4.22;
  const x=Math.cos(a)*b,y=Math.sin(a)*b;
  rod(q,i%9?blue:pink,[x,y,-29],[x,y,-22+random()*12],.017)
 }
 for(let j=0;j<10;j++){
  const r=1.93+j*.58;
  disc(q,j%2?navy:silver,0,.06-j*.04,.12,r,.14,72);
  ring(q,j%2?pink:blue,0,.137-j*.04,.12,r-.03,.023).rotation.x=pi/2
 }
 batch(q);
 background(ny,'#15304c','#80b4c9','#f9ddb1');
 const city=group(ny);
 for(let j=0;j<40;j++){
  const x=(j%2?1:-1)*(3.65+random()*11),z=-5-random()*27,h=4+random()*15;
  box(city,navy,x,h*.5-9,z,1.87,h,1.62);
  for(let i=0;i<14;i++)box(city,i%3?silver:gold,x,h*i/14-8.84,z+.83,1.76,.07,.075)
 }
 box(city,silver,0,-.12,1,9,.24,8);batch(city);
 try{
  const model=(await new GLTFLoader().loadAsync('assets/art-deco-skyscraper.glb')).scene;
  const bounds=new T.Box3().setFromObject(model),s=24/bounds.getSize(V()).y;
  model.scale.setScalar(s);model.position.copy(bounds.getCenter(V()).multiplyScalar(-s)).add(V(-2.32,.18,-12));
  ny.add(model)
 }catch(e){console.warn('City fallback',e)}
 background(asgard,'#291a47','#ef8363','#ffe892');
 const spires=group(asgard);palace(spires);disc(spires,brass,0,-.14,0,6,.28);batch(spires);
 background(cliff,'#0a0920','#652e6b','#ff905c');
 const rocks=group(cliff);
 strata(rocks,-2.86,navy);
 for(const s of [-1,1]){box(rocks,navy,s*4.5,3,-9,2.46,19,2).rotation.z=-s*.15}
 box(rocks,navy,-.21,-2,.18,4.6,4,3.54,.49);batch(rocks);
 orb(cliff,light(0x211836),.7,6.25,-20,4.86);glow(cliff,0xff7962,.76,6.25,-21,24,.94);ring(cliff,gold,.7,6.25,-20,4.93,.063);
 background(lake,'#2c405b','#f19b79','#ffcc87');orb(lake,light(0xffefce),-.2,3.62,-31,2.41,2.41,2.41);glow(lake,0xffaf65,0,3.66,-32,24,1);
 const land=group(lake);box(land,paint(0x455167,.61,.19),0,-.52,-8,60,.4,42);
 strata(land,-3.22,paint(0x2c302c,.14,.84));
 for(let i=0;i<25;i++)box(land,paint(i%2?0x653e30:0x845040,.12,.72),0,0,4-i*.32,5.8,.19,.3);
 for(let i=0;i<430;i++)box(land,i%2?gold:silver,(random()-.5)*14,-.296,-2-random()*21,random()*.61,.017,.051);
 batch(land);
 return (index,t)=>{
  roots.forEach((p,i)=>p.visible=index===i);ringSets.forEach((g,i)=>g.rotation.z=t*(i%2?.17:-.22))
 }
}
