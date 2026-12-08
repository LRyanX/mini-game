import { Vector3 } from 'three';
import { elevation, personRadius } from './terrain.js';

export function createCollision() {
 const bodies=[];
 const check=new Vector3();
 function add(x,z,halfX,halfZ,minY,maxY,yaw=0,solid=true){
  bodies.push({x,z,halfX,halfZ,minY,maxY,c:Math.cos(yaw),s:Math.sin(yaw),solid});
 }
 function blocked(x,z,y,ignore){
  return bodies.some((b,i)=>{
   if(i===ignore||!b.solid||y>=b.maxY-.03||y+1.68<=b.minY+.05)return false;
   const dx=x-b.x,dz=z-b.z;
   const ex=Math.max(0,Math.abs(dx*b.c-dz*b.s)-b.halfX);
   const ez=Math.max(0,Math.abs(dx*b.s+dz*b.c)-b.halfZ);
   return ex*ex+ez*ez<personRadius*personRadius;
  });
 }
 function sweep(from,to,margin=.24){
  let limit=1;
  for(const b of bodies){
   const x=from.x-b.x,z=from.z-b.z,dx=to.x-from.x,dz=to.z-from.z;
   const start=[x*b.c-z*b.s,from.y,z*b.c+x*b.s];
   const delta=[dx*b.c-dz*b.s,to.y-from.y,dz*b.c+dx*b.s];
   const min=[-b.halfX-margin,b.minY-margin,-b.halfZ-margin];
   const max=[b.halfX+margin,b.maxY+margin,b.halfZ+margin];
   let enter=0,leave=limit;
   for(let i=0;i<3&&enter<=leave;i++){
    if(Math.abs(delta[i])<1e-6){
     if(start[i]<min[i]||start[i]>max[i])enter=2;
     continue;
    }
    const a=(min[i]-start[i])/delta[i],c=(max[i]-start[i])/delta[i];
    enter=Math.max(enter,Math.min(a,c));leave=Math.min(leave,Math.max(a,c));
   }
   if(enter<=leave&&leave>0&&enter>0&&enter<limit)limit=enter;
  }
  return limit;
 }
 function contains(point,margin=.23){
  return bodies.some(b=>{
   if(point.y<=b.minY-margin||point.y>=b.maxY+margin)return false;
   const x=point.x-b.x,z=point.z-b.z;
   return Math.abs(x*b.c-z*b.s)<b.halfX+margin&&Math.abs(x*b.s+z*b.c)<b.halfZ+margin;
  });
 }
 function cameraEye(anchor,desired,output){
  const dx=desired.x-anchor.x,dy=desired.y-anchor.y,dz=desired.z-anchor.z;
  const span=Math.hypot(dx,dy,dz);
  let t=sweep(anchor,desired);
  if(t<1)t=Math.max(0,t-.25/Math.max(span,.25));
  const steps=Math.max(2,Math.ceil(span/.34));
  for(let i=1;i<=steps;i++){
   const f=t*i/steps;
   check.lerpVectors(anchor,desired,f);
   if(check.y<elevation(check.x,check.z)+.40){
    t=t*(i-1)/steps;break;
   }
  }
  output.lerpVectors(anchor,desired,t);
  return t;
 }
 return {add,blocked,sweep,contains,cameraEye,bodies};
}
