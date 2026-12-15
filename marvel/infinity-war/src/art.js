import * as T from 'three';
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js';
export const V=(...args)=>new T.Vector3(...args);
const Y=V(0,1,0), colors=new Map();
export function paint(c,metal=.25,rough=.49){
  if(c.isMaterial)return c;
  const id=[c,metal,rough].join();
  if(!colors.has(id))colors.set(id,new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough}));
  return colors.get(id);
}
export function light(color){
  if(!colors.has(color))colors.set(color,new T.MeshBasicMaterial({color}));
  return colors.get(color);
}
export const black=paint(0x132239,.54,.35), steel=paint(0x56617b,.72,.36), ivory=paint(0xfff6e6,.23,.29),
  glass=paint(0x07162c,.56,.19), gold=paint(0xff8b08,.35,.31), jade=paint(0x05baad,.3,.33),
  mint=light(0x73ffed),warm=light(0xffed9c),red=light(0xff4829);
export function add(p,obj,x=0,y=0,z=0){p.add(obj);obj.position.set(x,y,z);return obj}
export function group(p,...xyz){return add(p,new T.Group(),...xyz)}
const unit=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,10),tube=new T.CylinderGeometry(1,1,1,12);
function mesh(p,g,m,x,y,z){return add(p,new T.Mesh(g,paint(m)),x,y,z)}
const cache=new Map();
function round(w,h,d,r){
  const id=[w,h,d,r].join();
  if(cache.has(id))return cache.get(id);
  const g=new T.BoxGeometry(1,1,1,5,5,5), {position,normal}=g.attributes;
  const offset=V(w/2-r,h/2-r,d/2-r),pt=V(),n=V();
  for(let i=0;i<position.count;i++){
    n.fromBufferAttribute(position,i);
    pt.copy(n).set(Math.sign(n.x),Math.sign(n.y),Math.sign(n.z)).multiply(offset);
    n.multiplyScalar(5).sub(V(Math.sign(n.x)*.5,Math.sign(n.y)*.5,Math.sign(n.z)*.5)).normalize();
    pt.addScaledVector(n,r);
    position.setXYZ(i,...pt);normal.setXYZ(i,...n);
  }
  cache.set(id,g);return g;
}
export function box(p,c,x,y,z,w,h,d,r=0){
  const o=mesh(p,r?round(w,h,d,Math.min(w/2,h/2,d/2,r)):unit,c,x,y,z);
  if(!r)o.scale.set(w,h,d);return o;
}
export function orb(p,c,x,y,z,w,h=w,d=w){const o=mesh(p,ball,c,x,y,z);o.scale.set(w,h,d);return o}
export function orient(o,a,b,r){
  const n=V().subVectors(b,a);
  o.position.copy(a).lerp(b,.5);o.scale.set(r,n.length(),r);o.quaternion.setFromUnitVectors(Y,n.normalize());return o;
}
export function rod(p,c,a,b,r){return orient(mesh(p,tube,c,0,0,0),V(...a),V(...b),r)}
export function ring(p,c,x,y,z,r,w){return mesh(p,new T.TorusGeometry(r,w,8,30),c,x,y,z)}
// Merge static pieces in local space by material to keep mobile draw calls low.
export function batch(p){
  const sets=new Map();p.updateWorldMatrix(true,true);
  const inverse=p.matrixWorld.clone().invert();
  p.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    if(!sets.has(o.material))sets.set(o.material,[]);
    sets.get(o.material).push(g.index?g.toNonIndexed():g);
  });
  p.clear();
  for(const [m,gs] of sets){
    const geo=mergeGeometries(gs);p.add(new T.Mesh(geo,m));gs.forEach(g=>g.dispose());
  }
  return p;
}
export function canvasMap(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const bloom=canvasMap(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#fff');g.addColorStop(.17,'#ffffff93');g.addColorStop(.55,'#ffffff23');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128);
});
export function glow(p,color,x,y,z,size,alpha=.65){
  const o=add(p,new T.Sprite(new T.SpriteMaterial({map:bloom,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:alpha})),x,y,z);
  o.scale.setScalar(size);return o;
}
export function panel(p,x,y,z,w,h,str,bg,fg){
  const m=new T.MeshBasicMaterial({map:canvasMap(512,144,c=>{
    c.fillStyle=bg;c.fillRect(0,0,512,144);c.fillStyle=fg;c.font='900 110px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,256,78,480);
  })});
  return add(p,new T.Mesh(new T.PlaneGeometry(w,h),m),x,y,z);
}
