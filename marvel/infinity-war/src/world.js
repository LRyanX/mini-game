import {district} from './district.js?en01';
import * as T from 'three';
import {V,group,add,box,ring,paint,light,glow,batch,canvasMap} from './art.js?g02';
import {texture} from './ensemble.js?g02';
const TAU=Math.PI*2;
const cache=new Map();
function backdrop(i){
 return canvasMap(960,1900,c=>{
  const sky=c.createLinearGradient(0,0,400,1700);
  ['#090621','#341446','#b64c48','#451d45','#0a0719'].forEach((s,j)=>sky.addColorStop([0,.19,.33,.51,1][j],[s,['#07152e','#026791','#feb882','#315555','#070d24'][j],['#08071e','#35166c','#2589c3','#152544','#0d0b2a'][j],['#160621','#5e124f','#bb7dff','#310756','#070326'][j]][i]));
  c.fillStyle=sky;c.fillRect(0,0,960,1900);
  function grad(x,y,r,col){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  c.globalCompositeOperation='lighter';
  for(let j=0;j<280;j++){
   const x=Math.random()*960,y=520-x*.39+(Math.random()-.5)*284;
   grad(x,y,Math.random()*145,i?'#4d85c014':'#ff966613')
  }
  for(let j=0;j<4800;j++){
   const x=Math.random()*960,y=Math.random()*1900,r=Math.random()**8*2.8+.45;
   c.fillStyle='#fff3d299';c.fillRect(x,y,r,r);
   if(r>3)grad(x,y,15,'#c4dfff80')
  }
  const x=i===3?480:i===2?730:277,y=i===3?340:424,r=i===1?130:203;
  grad(x,y,r*1.95,i?'#51caff':'#ffb15b');
  c.globalCompositeOperation='source-over';
  const g=c.createRadialGradient(x-r*.35,y+r*.29,r*.49,x,y,r);
  for(const [d,col] of [[0,'#1a1233'],[.69,i?'#274a77':'#4e244c'],[.94,i?'#6cb6db':'#d07458'],[1,'#fff8d1']])g.addColorStop(d,col);
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=g;c.fill();
  c.save();c.clip();
  for(let j=0;j<500;j++)grad(x+(Math.random()-.5)*470,y+(Math.random()-.5)*460,Math.random()*56,'#10082232');
  c.restore();
  for(let j=0;j<12;j++){
   c.beginPath();c.ellipse(x,y,412+j*3,40+j*2,-.27,0,Math.PI);c.strokeStyle='#ffedd59a';c.lineWidth=Math.random()*3;c.stroke()
  }
  grad(x+r*.64,y-r*.76,114,'#ffffd4');
  if(i===3){
   c.fillStyle='#0d011b';c.beginPath();c.arc(x,y,r*.91,0,TAU);c.fill();
   for(let j=0;j<55;j++){
    c.beginPath();c.ellipse(x,y,245+j*5,25+j*.54,.25,0,TAU);c.strokeStyle='#ff9cff55';c.stroke()
   }
  }
 })
}
export async function world(scene,s){
 const i=s.stage;
 if(cache.has(i)){const data=cache.get(i);scene.add(data.root);scene.background=data.bg;scene.fog=data.fog;return data}
 const path=['rocky_terrain_03','mossy_sandstone','metal_plate_02','metal_plate_02'][i];
 const [map,normalMap,rock,env]=await Promise.all([texture(path+'_Diffuse.jpg'),texture(path+'_nor_gl.jpg',false),texture('rock.jpg'),texture('sky.jpg')]);
 env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.62;
 const bg=scene.background=i<2?env:backdrop(i),root=group(scene),base=group(root),sky=group(root);
 const color=[0xffb151,0x41faff,0xb499ff,0xff7ef7][i],trim=paint([0xda9142,0xd3b46a,0xbcc9fe,0xecaefc][i],.72,.32),neon=light(color),shade=paint(0x26253a,.7,.45);
 const slate=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.78,.78),color:[0xc38d78,0xb5ddcf,0x828ab9,0x704594][i],metalness:i===2?.6:.19,roughness:i===2?.39:.83});
 const rubble=new T.MeshStandardMaterial({map:rock,color:[0xc28f73,0x83b9a4,0x837394,0x775a88][i],roughness:.9,flatShading:true});
 const geo=new T.DodecahedronGeometry(1,0);
 function stone(parent,x,y,z,w,h,d,m=rubble){
  const o=add(parent,new T.Mesh(geo,m),x,y,z);o.scale.set(w,h,d);o.rotation.set(x*.27,x*2.17,y*.15);return o
 }
 function disc(parent,m,x,y,z,r,h,n=12){
  return add(parent,new T.Mesh(new T.CylinderGeometry(r,r*1.045,h,n),m),x,y,z)
 }
 function band(parent,m,x,y,z,r,t){return ring(parent,m,x,y,z,r,t).rotateX(Math.PI/2)}
 const details=await district(scene,s,{root,base,sky,slate,rubble,stone,disc,trim,neon,shade});
 const templates={};
 for(const k of ['rock','bridge','tower','crystal','shard','shot']){
  const g=templates[k]=new T.Group();
  if(k==='tower'){
   disc(g,shade,0,0,0,.55,2.74,8);
   for(const y of [-1.31,-1.04,1.14,1.31])disc(g,trim,0,y,0,.69,.16,8);
   for(let j=0;j<8;j++){
    const d=j*TAU/8;
    box(g,j%2?trim:neon,.55*Math.sin(d),0,.55*Math.cos(d),.087,2.1,.08).rotateY(d)
   }
   disc(g,neon,0,1.42,0,.36,.09,8);stone(g,0,1.73,0,.24,.49,.24,neon)
  }
  if(k==='bridge'){
   box(g,shade,0,-.056,0,4.12,.34,1.53,.08);
   for(let j=-4;j<=4;j++)box(g,slate,j*.45,.167,0,.436,.2,1.45,.035);
   for(const d of [-1,1]){
    box(g,trim,0,.09,d*.76,4.15,.22,.13);box(g,neon,0,.215,d*.76,4.15,.034,.064);
    box(g,trim,d*1.82,-.78,0,.36,1.37,1.22)
   }
  }
  if(k==='rock'||k==='shard'){
   const r=k==='rock'?.76:.34;
   stone(g,.01,0,0,r,r*.9,r);
   for(let j=0;j<6;j++)stone(g,r*Math.cos(j)*.58,r*(j%2?.38:-.21),r*Math.sin(j)*.58,r*.31,r*.42,r*.28,j%3?rubble:trim)
  }
  if(k==='crystal'){
   const m=paint(0xe7153b,.44,.24);m.emissive.setHex(0x61031b);
   for(let j=-1;j<=1;j++){
    const o=add(g,new T.Mesh(new T.OctahedronGeometry(1),m),j*.49,0,0);
    o.scale.set(.51,j?1.03:1.42,.64);o.rotation.z=-.33*j
   }
  }
  if(k==='shot')stone(g,0,0,0,.124,.124,.124,light(0xffffff));
  batch(g);g.children.forEach(m=>m.castShadow=k!=='shot');
  if(k==='tower'||k==='crystal')glow(g,k==='tower'?color:0xff1c41,0,k==='tower'?1.77:.23,0,1.77,.84);
 }
 const data={root,sky,bg,templates,color,...details};cache.set(i,data);return data
}
