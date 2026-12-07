import {nearbyAlcove} from './level.js';
import {roomHalf} from './movement.js';

export const angleWrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function angleToCover(player,bay){
 const x=bay.side*(roomHalf(bay.area)+.14);
 return Math.atan2(x-player.x,player.z-bay.z);
}

export function lookTowardRoute(player,area,side){
 if(player.bay){
  const bay=player.bay;
  if(side*bay.side<-.20)return 0;
  if(side*bay.side>.24)return bay.side*.54;
  const across=Math.max(.25,Math.abs(player.x)-roomHalf(area)+.12);
  const opening=clamp(player.z-(bay.z-bay.depth)-.14,.10,.38);
  return Math.atan2(-bay.side*across,opening);
 }
 if(Math.abs(side)<.24||Math.abs(player.x)<.43||player.x*side<0)return 0;
 const sign=Math.sign(side);
 if(!nearbyAlcove(area,player.z,sign))return 0;
 return sign*clamp(.34+Math.abs(player.x)*.16,.34,.79);
}

export function reverseLook(look,input,dt){
 const threshold=look.reverseTime>=.22?-.22:-.44;
 look.reverseTime=input.forward<threshold?look.reverseTime+dt:0;
 if(look.reverseTime<.22)return null;
 return Math.atan2(Math.abs(input.side)>.13?input.side:0,input.forward);
}

export function smoothLook(player,yaw,dt,speed){
 const factor=1-Math.exp(-dt*speed);
 const turn=angleWrap(yaw-player.yaw)*factor;
 player.yaw=angleWrap(player.yaw+clamp(turn,-6*dt,6*dt));
 player.pitch*=1-factor;
}
