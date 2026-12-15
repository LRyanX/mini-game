import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {V,group,add,orb,rod,box,light,glow,batch,black,steel,gold,ivory,ring,paint,canvasMap,panel,warm} from './art.js';
import {texture} from './captain.js';
export async function model(name){
 const o=(await new GLTFLoader().loadAsync('./assets/'+name+'.glb')).scene;
 const b=new T.Box3().setFromObject(o,true),q=b.getSize(V()),c=b.getCenter(V());
 o.traverse(k=>{if(k.isMesh){k.material.roughness=.77;k.material.metalness=.19}});
 return (p,x,y,z,h,yaw=0)=>{
  const root=group(p,x,y,z),a=o.clone();root.add(a);
  a.position.sub(c).y+=q.y*.5;root.scale.setScalar(h/q.y);root.rotation.y=yaw;
  return root
 }
}
const smokeTex=canvasMap(128,128,c=>{
 for(let j=0;j<85;j++){
  const r=Math.random()*37,ang=j*5.38,x=64+r*Math.sin(ang),y=64+r*Math.cos(ang);
  const g=c.createRadialGradient(x,y,0,x,y,22);g.addColorStop(0,'#ffffff66');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
 }
});
export function smoke(scene,x,y,z){
 const root=group(scene,x,y,z),fire=glow(root,0xff690d,0,.48,0,5,1);
 const puff=Array.from({length:12},(_,i)=>add(root,new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,color:i%2?0x231c26:0x544e59}))));
 return t=>{
  puff.forEach((p,i)=>{
   const s=(i/12+t*.142)%1;
   p.position.set(s*3+Math.sin(i*35+s*4)*s,s*14,Math.sin(i*73));
   p.scale.setScalar(.9+s*7);p.material.opacity=.85*(1-s)
  });
  fire.scale.setScalar(3+Math.sin(t*22))
 }
}
export function shadow(p,x,z,w,l){
 const s=add(p,new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({transparent:true,opacity:.76,depthWrite:false,map:canvasMap(128,128,c=>{
 const g=c.createRadialGradient(64,64,12,64,64,64);g.addColorStop(0,'#05070b');g.addColorStop(1,'#05070b00');c.fillStyle=g;c.fillRect(0,0,128,128)
 })})),x,.024,z);s.rotation.x=-Math.PI/2;return s
}
