import * as T from 'three'
export const tau=Math.PI*2
export const random=n=>T.MathUtils.euclideanModulo(Math.sin(n*114.413+31.1)*11458.27,1)
export const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.65,...options})
const boxGeometry=new T.BoxGeometry(1,1,1)
const sphere=new T.SphereGeometry(1,18,12)
export const vec=(...p)=>new T.Vector3(...p)
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
export function mesh(g,geometry,material,x=0,y=0,z=0){
  const o=new T.Mesh(geometry,material);o.position.set(x,y,z);g.add(o);return o
}
export function box(g,m,x,y,z,w,h,d){
  const o=mesh(g,boxGeometry,m,x,y,z);o.scale.set(w,h,d);return o
}
export function ball(g,m,x,y,z,rx,ry=rx,rz=rx){
  const o=mesh(g,sphere,m,x,y,z);o.scale.set(rx,ry,rz);return o
}
export function tube(g,m,points,r=.03){
  const c=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
  return mesh(g,new T.TubeGeometry(c,Math.max(10,points.length*4),r,7,false),m)
}
export function segment(g,m,a,b,r){
  const d=vec(...b).sub(vec(...a)),mid=vec(...a).addScaledVector(d,.5)
  const o=mesh(g,new T.CylinderGeometry(r*.85,r,d.length(),10),m,...mid.toArray())
  o.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize())
  return o
}
export function haloTexture(){
  const c=document.createElement('canvas');c.width=c.height=64
  const p=c.getContext('2d'),g=p.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.32,'#ffffffa9');g.addColorStop(1,'#ffffff00')
  p.fillStyle=g;p.fillRect(0,0,64,64)
  return new T.CanvasTexture(c)
}
export function glow(g,map,color,x,y,z,size,opacity=.60){
  const o=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  o.position.set(x,y,z);o.scale.setScalar(size);g.add(o);return o
}
export function star(g,m,x,y,z,r=.25){
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const a=Math.PI*.5+Math.PI*.20*i,k=r*(i%2?.45:1)
    i?shape.lineTo(Math.cos(a)*k,Math.sin(a)*k):shape.moveTo(Math.cos(a)*k,Math.sin(a)*k)
  }
  shape.closePath()
  return mesh(g,new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelThickness:.018,bevelSize:.017,bevelSegments:2}),m,x,y,z)
}
export function ground(g,m,e,y,holes=[]){
  const s=new T.Shape()
  s.absellipse(e.x,-e.z,e.rx,e.rz,0,tau,false,0)
  for(const h of holes){
    const p=new T.Path();p.absellipse(h.x,-h.z,h.rx,h.rz,0,tau,true,0)
    s.holes.push(p)
  }
  const geo=new T.ShapeGeometry(s,54)
  const a=geo.getAttribute('position'),uv=geo.getAttribute('uv')
  for(let i=0;i<a.count;i++)uv.setXY(i,a.getX(i)/5,a.getY(i)/5)
  const o=mesh(g,geo,m,0,y,0);o.rotation.x=-Math.PI*.5;return o
}
