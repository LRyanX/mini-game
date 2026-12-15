import {fireball} from './blast.js';
import * as T from 'three';
import {group,V,paint,batch,box,light,glow,add,ring,rod} from './art.js';
import {zone} from './swing.js';
const pi=Math.PI;
export function corridor(scene){
 const root=group(scene);root.visible=false;
 const iron=paint(0x352d37,.62,.45),steel=paint(0x706170,.67,.46),ash=paint(0x5d4841,.19,.96);
 const amber=light(0xffbc5b),red=light(0xff3721),blue=light(0x6cdbff);
 function pylon(){
  const m=group(root);
  box(m,iron,0,6.4,0,2.2,13.7,4);
  for(const side of [-1,1])for(let k=0;k<6;k++){
   box(m,steel,side*1.16,1.2+k*2.2,0,.15,.27,4.4);
   box(m,k%3?amber:blue,side*1.25,1.41+k*2.2,0,.046,.062,3.51);
   box(m,steel,.49*side,1.3+2.23*k,2.23,.24,2.45,.44).rotation.z=side*.53
  }
  box(m,steel,0,13.3,0,2.84,.94,4.33);
  box(m,blue,0,13.52,0,2.99,.21,4.51);
  batch(m);return m
 }
 const row=pylon();
 for(const d of [-1,1]){
  box(root,steel,d*7.12,13.5,-24,.59,.48,81);
  box(root,blue,d*6.82,13.55,-24,.048,.061,81)
 }
 const flame=Array.from({length:15},()=>{
  const f=fireball(root);
  f.material.fragmentShader=f.material.fragmentShader.replace('gl_FragColor=vec4(c,', 'float edge=1.-smoothstep(.42,.94,q.y+f*.58);gl_FragColor=vec4(c,edge*');
  return f
 });
 const blocks=Array.from({length:16},()=>add(root,row.clone()));
 const units=[];
 const rubble=new T.DodecahedronGeometry(1,0);
 for(const type of ['left','right','low','high','jet']){
  const p=group(root);
  if(type==='low'){
   for(let j=0;j<25;j++){
    const x=j*.087-1;
    const o=add(p,new T.Mesh(rubble,j%3?ash:iron),x,-.22,0);
    o.rotation.set(0,j,j*3.8);o.scale.set(.117,1.2,.88);
    box(p,j%2?red:amber,x,.77,.15+j%4*.083,.013,.51,.33).rotation.z=.16
   }
   box(p,iron,0,.73,.05,2.09,.27,.68);
   box(p,red,0,.94,.3,2.09,.081,.18);
  }else if(type==='high'){
   for(const side of [-1,1]){
    box(p,steel,0,side*.78,0,2.09,.39,1.41);
    box(p,red,0,side*.96,.71,2.09,.072,.16);
    for(let j=-3;j<=3;j++){
     box(p,iron,j*.3,.01,.33,.08,1.7,.69).rotation.z=side*.153;
     box(p,amber,j*.3,.01,.74,.029,.34,.04)
    }
   }
  }else if(type==='jet'){
   for(const d of [-1,1]){
    box(p,steel,d*.54,0,0,.99,.124,.68).rotation.z=.23*d;
    box(p,red,d*.51,-.07,.37,.93,.054,.14).rotation.z=.23*d;
    const q=ring(p,iron,.58*d,.09,.21,.28,.069);q.scale.y=1.2;
    ring(p,red,.58*d,.09,.29,.217,.024);
   }
   box(p,iron,0,0,.09,.46,.68,1.24);
   box(p,red,0,.09,.77,.29,.12,.18)
  }else{
   box(p,iron,0,0,0,1.94,2,1.38);
   for(let i=-4;i<=4;i++){
    const x=i*.228;
    box(p,steel,x,0,.76,.097,1.89,.28);
    box(p,ash,x,.38,.93,.186,.43,.16).rotation.z=.06;
    box(p,i%2?amber:red,x,.42,1.03,.048,.14,.04);
    for(const sign of [-1,1])box(p,steel,x,-.51,.87,.062,.78,.09).rotation.z=sign*.31
   }
   for(const d of [-1,1]){
    box(p,red,d*.966,0,.73,.036,2,.16);
    box(p,red,0,d*.974,.78,1.98,.042,.16);
    box(p,steel,0,d*.825,.72,2,.08,.42)
   }
  }
  batch(p);
  if(type==='jet')glow(p,0xff4d0d,0,0,.91,1.82,.72);
  units.push({type,p,second:add(root,p.clone())})
 }
 return {root,draw(s,t,fx){
  const r=s.swing;
  root.visible=true;
  for(const f of flame)f.visible=false;
  const near=r.obstacles.find(o=>o.type==='low'&&!o.done&&o.at>s.dist);
  if(near&&near.at-s.dist<43){
   const b=zone(near,s.dist);
   flame.forEach((f,i)=>{
    f.visible=true;
    f.position.set(i*.94-6.58,b.y+b.h-.55+Math.sin(i*11)*.23,s.dist-near.at+.75+.31*Math.sin(i*12));
    f.material.uniforms.age.value=(i*.35+t*.63)% .69;
    f.scale.set(.86+.3*Math.cos(i*4),1.41+Math.sin(i*7+t*4)*.62,.94)
   })
  }
  row.visible=false;
  blocks.forEach((p,i)=>{
   const d=i%2?1:-1,j=i>>1,z=(s.dist+j*9.5)%76-62;
   const area=s.dist-z,sky=area>152&&area<328;
   p.position.set(d*8.1,0,z);p.rotation.z=d*.012*Math.sin(j);
   p.visible=!sky||j%3===1;
   p.scale.x=area>300?.66:1;
   p.scale.z=sky?.8:1.4;
   p.scale.y=sky?1.35:1+.08*Math.cos(j*13);
  });
  for(const {type,p,second} of units){
   let used=0;
   p.visible=second.visible=false;
   for(const o of r.obstacles){
    const z=s.dist-o.at;
    if(o.type!==type||z< -63||z>1.52||o.hit||o.destroyed)continue;
    const b=zone(o,s.dist),q=used++?second:p;
    q.visible=true;q.position.set(b.x,b.y,z);q.scale.set(b.w,b.h,type==='jet'?2:1.14);
    q.rotation.z=type==='jet'?.21*Math.sin(t*3):0;
    if(z>0)q.scale.multiplyScalar(1-z/1.52);
    if(type==='jet')for(const d of [-1,1])fx.beam(V(b.x+d*1.5,b.y,z),V(b.x+2*d,b.y,z-4.5),0xff3911,.13);
    if(type==='low')for(let i=0;i<23;i++){
     const v=(t*1.64+i*.372)%1,x=i*.6-6.6;
     fx.line(V(x,b.y+b.h+v*.83,z),V(x+.07,b.y+b.h+v*1.12,z+.33),.069*(1-v),0xff8521,2)
    }
   }
  }
 }}
}
