import * as T from 'three';
import {group,box,rod,orb,glow,light,paint,steel,black,ivory,warm,batch,canvasMap,panel} from './art.js';
const rail=paint(0x222a35,.57,.38),concrete=paint(0xb7a78f,.22,.7);
function cladding(n){
 const tile=canvasMap(512,1024,c=>{
  const color=['#896050','#6a7886','#ae9075'][n];
  c.fillStyle=color;c.fillRect(0,0,512,1024);
  for(let j=0;j<16;j++){
    c.fillStyle='#20171a4c';c.fillRect(0,j*64,512,6);
    c.fillStyle='#f7d7b054';c.fillRect(0,j*64+6,512,1);
    for(let i=0;i<8;i++){
      let x=i*64,y=j*64;
      const off=n===1?3:12;
      c.fillStyle='#1f2333';c.fillRect(x+off-2,y+8,68-2*off,49);
      const g=c.createLinearGradient(0,y,0,y+52);
      const lit=Math.cos(i*431+j*12)>.93;
      g.addColorStop(0,lit?'#b16b23':'#152133');g.addColorStop(1,lit?'#ffd89b':n===1?'#6492ac':'#384859');
      c.fillStyle=g;c.fillRect(x+off,y+11,64-2*off,43);
      c.fillStyle='#141d29';c.fillRect(x+31,y+10,2,44);c.fillRect(x+off,y+30,64-2*off,2);
      c.fillStyle='#d7c1ab';c.fillRect(x+off-4,y+55,72-2*off,3);
      if(!lit&&Math.sin(i*5+j*71)>.38){c.fillStyle='#ffe8d52d';c.fillRect(x+off,y+11,64-2*off,9+4*Math.sin(j*12))}
    }
  }
 });
 return new T.MeshStandardMaterial({map:tile,metalness:n===1?.46:.15,roughness:n===1?.3:.71});
}
export function details(scene){
 const mats=[0,1,2].map(cladding),near=group(scene);
 const blocks=group(near);
 for(let j=0;j<16;j++)for(const side of [-1,1]){
   if((j+side+1)%4===3)continue;
   const z=9-22*j,x=side*12.04,h=24+12*(.5+.5*Math.cos(j*451+side*25));
   const n=(j+side+1)%3;
   box(blocks,mats[n],x+side*2.2,h/2-13,z,4.58,h,19);
   box(blocks,concrete,x+side*2.1,h-12.86,z,5.03,.38,19.43);
   box(blocks,rail,x,-9.93,z,.4,.34,19);
   for(let level=0;level<4;level++){
     const y=-8.16+level*4;
     box(blocks,steel,x-side*.15,y,z,.39,.152,19);
     if(n===1)continue;
     box(blocks,rail,x-side*.81,y,z+3.6,1.58,.13,4.1);
     rod(blocks,rail,[x-side*1.55,y+1.16,z+1.5],[x-side*1.55,y+1.16,z+5.66],.051);
     for(let k=0;k<9;k++)box(blocks,rail,x-side*1.55,y+.56,z+1.58+.5*k,.056,1.13,.055);
     if(level!==3)rod(blocks,rail,[x-side*.96,y,z+1.68],[x-side*.96,y+4,z+5.6],.09);
   }
   if(j%3===0){
     box(blocks,rail,x-side*.85,-5.57,z+8.5,1.9,6.1,.37);
     box(blocks,light(0xe44521),x-side*1.8,-5.57,z+8.5,.1,6.23,.4);
     for(let k=0;k<5;k++)box(blocks,warm,x-side*.95,-3.46-k,z+8.71,1.22,.17,.08);
   }
 }
 batch(blocks);
 const traffic=group(near);
 for(let j=0;j<7;j++){
   const k=j%2?1:-1,z=3-j*46;
   rod(traffic,steel,[k*9.83,-6.7,z],[k*5.71,-6.7,z],.074);
   box(traffic,rail,k*7.66,-6.16,z,4.37,.96,.28);
   panel(traffic,k*7.66,-6.16,z+.157,4.24,.86,(42+j)+' St   /   Park Av','#07503e','#fbf6df');
 }
 batch(traffic);
 const smokeMap=canvasMap(96,96,c=>{
  const gradient=c.createRadialGradient(48,48,0,48,48,47);
  gradient.addColorStop(0,'#ffffffbe');gradient.addColorStop(.38,'#ffffff7f');gradient.addColorStop(1,'#ffffff00');
  c.fillStyle=gradient;c.fillRect(0,0,96,96);
 });
 const plumes=Array.from({length:4},(_,j)=>{
   const p=group(near,j%2?10.15:-10.15,-12.87,-34-77*j);
   const flare=glow(p,0xff6418,0,1,0,6,1.4);
   const smoke=Array.from({length:11},(_,k)=>{
    const el=new T.Sprite(new T.SpriteMaterial({map:smokeMap,transparent:true,color:k%2?0x1c2735:0x514a47,depthWrite:false}));
    p.add(el);return el;
   });
   return {p,flare,smoke};
 });
 const ground=group(scene);
 box(ground,0x323b46,0,-13.51,-359,220,.93,136);
 for(let j=0;j<7;j++)box(ground,steel,(j-3)*18,-12.82,-365,16,.42,97);
 batch(ground);
 return s=>{
   near.visible=s.zone!==1&&s.zone!==4;
   plumes.forEach(({p,flare,smoke})=>{
     p.visible=Math.abs(p.position.z+s.d)<72;
     flare.scale.setScalar(6+Math.sin(s.t*14)*.74);
     smoke.forEach((o,k)=>{
       const u=(s.t*.14+k/11)%1;
       o.position.set(1.87*Math.sin(5*u)+1.7*u,1+u*21,Math.cos(7*u));
       o.scale.setScalar(4+12*u);o.material.opacity=(1-u)*.85;
     });
   });
 };
}
