import {areaAt, nearbyAlcove, zones, kitchen, bridge, breaker, pressure, exitZ, exitArea, storageArea, cart} from './level.js';

const radius=.21;
const dividerHalf=.15;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function roomHalf(area){
 if(area===1)return 3.50;
 return area>=3?2.30:area===2?2.11:2.05;
}
export function coverAt(x,z){
 const area=areaAt(z);
 return Math.abs(x)>roomHalf(area)-.04?nearbyAlcove(area,z,Math.sign(x)):null;
}
export function stickVector(dx,dy,size){
 const distance=Math.hypot(dx,dy);
 if(distance<.13*size)return {side:0,forward:0};
 const magnitude=clamp((distance/size-.13)/.87,0,1);
 return {side:dx/distance*magnitude,forward:-dy/distance*magnitude};
}
function doorOccupies(z,at,closed){
 return closed&&Math.abs(z-at)<radius+.14;
}
function dividerOccupies(x,z){
 if(Math.abs(x)>dividerHalf+radius)return false;
 return z<=kitchen.gate+radius&&z>=kitchen.gap[1]-radius||z<=kitchen.gap[0]+radius&&z>=kitchen.join-radius;
}
export function floorAllows(x,z,condition){
 if(z>zones[0].start+1.46||z<exitZ+.30)return false;
 const area=areaAt(z),width=roomHalf(area);
 if(Math.abs(x)>width-radius){
  const bay=nearbyAlcove(area,z,Math.sign(x));
  if(!bay||Math.abs(z-bay.z)>bay.depth-radius||Math.abs(x)>width+1.39)return false;
  if(Math.abs(Math.abs(x)-width-1.26)<.27+radius&&Math.abs(z-bay.z+.34)<.39+radius)return false;
 }
 if(area===1&&dividerOccupies(x,z))return false;
 if(area===2&&z<bridge.front+radius&&z>bridge.back-radius){
  if(!condition.bridge||Math.abs(x)>1.23-radius)return false;
 }
 if(doorOccupies(z,breaker.shutter,!condition.shutter)||doorOccupies(z,pressure.gate,!condition.pressure))return false;
 if(area===storageArea&&condition.trolley&&!condition.trolley.pushing){
  const rig=condition.trolley;
  if(Math.abs(z-rig.z)<.42+radius&&Math.abs(x-rig.x)<cart.width+radius)return false;
 }
 return true;
}
export function movePlayer(player,side,forward,speed,dt,condition){
 let dx=side*speed*dt;
 let dz=-forward*speed*dt;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.088));
 dx/=steps;dz/=steps;
 for(let i=0;i<steps;i++){
  const x=player.x+dx,z=player.z+dz;
  if(floorAllows(x,player.z,condition))player.x=x;
  if(floorAllows(player.x,z,condition))player.z=z;
 }
}
