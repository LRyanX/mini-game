import {CatmullRomCurve3,MathUtils,Vector3} from 'three';
import {refuge} from './flight-data.js';

const from=coordinates=>new Vector3(...coordinates);
const {smoothstep}=MathUtils;
const approach=new CatmullRomCurve3([
 from(refuge.ship),from([-5.25,3.55,17.2]),from([-7.6,4.9,14.4]),from(refuge.hold)
]);
const docking=new CatmullRomCurve3([from(refuge.hold),from([-7.25,5.30,9.95]),from(refuge.berth)]);
const departure=new CatmullRomCurve3([from(refuge.berth),from([-7.4,6.15,5.6]),from([-9.2,8.9,1.5]),from([-12,13,-5.5])]);
export function createRefuge(){
 return {power:0,signal:0,approach:0,dock:0,plants:0,airlock:0,depart:0,entered:false,distressAt:0,
  position:from(refuge.ship),phase:'adrift'};
}

export function advanceRefuge(state,pods,time,dt,departing){
 const previous=state.phase;
 if(pods[0].done)state.power=Math.min(1,state.power+dt*.59);
 if(pods[1].done){
  state.signal=Math.min(1,state.signal+dt*1.45);
  state.approach=Math.min(1,state.approach+dt*.245);
 }
 if(pods[2].done)state.plants=Math.min(1,state.plants+dt*.49);
 if(state.approach===1&&state.power>.87)state.dock=Math.min(1,state.dock+dt*.32);
 if(state.dock===1&&state.plants>.62)state.airlock=Math.min(1,state.airlock+dt*.74);
 if(departing)state.depart=Math.min(1,state.depart+dt*.215);

 if(departing){
  departure.getPointAt(smoothstep(state.depart,0,1),state.position);
  state.phase=state.depart===1?'cleared':'departing';
 }else if(state.dock>0){
  docking.getPointAt(smoothstep(state.dock,0,1),state.position);
  state.phase=state.dock===1?'berthed':'docking';
 }else if(state.approach>0){
  approach.getPointAt(smoothstep(state.approach,0,1),state.position);
  state.phase=state.approach===1?'holding':'approaching';
 }else{
  state.position.set(refuge.ship[0]+Math.sin(time*.81)*.21,refuge.ship[1]+Math.cos(time*1.12)*.28,refuge.ship[2]);
  state.phase='adrift';
 }
 return previous!==state.phase?state.phase:null;
}
