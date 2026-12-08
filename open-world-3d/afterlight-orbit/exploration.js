import {MathUtils,Vector3} from 'three';

const vector=p=>new Vector3(...p);
const temp=new Vector3(),forward=new Vector3();
export const fields=[
 {id:'pass',code:'∥',name:'西北碎石门',color:'#ffbb79',p:[-37,6,-25],radius:25},
 {id:'ice',code:'◇',name:'冰尘带',color:'#91f0ff',p:[36,-11,-36],radius:25},
 {id:'probe',code:'⌁',name:'漂流探针',color:'#ffcd9b',p:[-43,-9,41],radius:27},
 {id:'mirror',code:'✦',name:'晨光反射架',color:'#e5b3ff',p:[35,12,34],radius:26}
];
export const fieldPoints=fields.map(spec=>vector(spec.p));
export const passNormal=vector([-.55,0,-.84]).normalize();
export const iceSamples=[[31,-9,-31],[37,-14.5,-40],[45.5,-7.1,-45]];
export const icePoints=iceSamples.map(vector);
export const probeDock=vector([-49,-9.4,35.6]);
export const mirrorTarget=vector([45.5,12.8,40.7]);
const sampleDuration=1.04;

export function createExploration(){
 return {known:fields.map(()=>false),done:fields.map(()=>false),previous:null,gate:0,
  sample:[0,0,0],activeSample:-1,probe:fieldPoints[2].clone(),probeVelocity:new Vector3(),
  captured:false,returning:0,catchPoint:new Vector3(),mirror:0,mirrorAligned:false};
}

export function stepFieldMotion(state,time,dt){
 const phase=(time%5.2)/5.2;
 const window=MathUtils.smoothstep(phase,.19,.36)*(1-MathUtils.smoothstep(phase,.70,.91));
 state.gate=state.done[0]?1:window;
 if(state.captured){
  state.returning=Math.min(1,state.returning+dt*.28);
  const t=MathUtils.smoothstep(state.returning,0,1);
  state.probe.lerpVectors(state.catchPoint,probeDock,t);
  state.probe.y+=Math.sin(t*Math.PI)*1.78;
  return;
 }
 const a=time*.43,b=time*.31;
 probeOrbit(state.probe,time);
 state.probeVelocity.set(5.5*.43*Math.cos(a),-2.85*.31*Math.sin(b),-4.7*.43*Math.sin(a));
}

export function probeOrbit(position,time){
 const a=time*.43,b=time*.31,origin=fieldPoints[2];
 return position.set(origin.x+5.5*Math.sin(a),origin.y+2.85*Math.cos(b),origin.z+4.7*Math.cos(a));
}

export function fieldTarget(state,index){
 if(index===1)return icePoints[state.sample.findIndex(value=>value<1)]??fieldPoints[1];
 if(index===2)return state.probe;
 return fieldPoints[index];
}

export function proximityField(state,position){
 let best=null;
 fields.forEach((spec,index)=>{
  const p=fieldTarget(state,index);
  const d=p.distanceTo(position);
  if(!state.done[index]&&d<54&&(!best||d<best.distance))best={p,index,distance:d,color:spec.color,kind:'field'};
 });
 return best;
}

export function exploreStep(state,player,yaw,tow,dt){
 const p=player.pos;
 const speed=player.vel.length();
 const events=[];
 fields.forEach((spec,index)=>{
  const current=fieldTarget(state,index);
  if(!state.known[index]&&current.distanceToSquared(p)<spec.radius**2){
   state.known[index]=true;events.push({kind:'discover',index,p:current});
  }
 });
 if(state.previous&&state.gate>.7&&!state.done[0]){
  const entry=fieldPoints[0];
  const from=temp.copy(state.previous).sub(entry).dot(passNormal);
  const to=temp.copy(p).sub(entry).dot(passNormal);
  if(from*to<=0&&Math.abs(from-to)>.002){
   temp.lerpVectors(state.previous,p,from/(from-to));
   if(temp.distanceToSquared(entry)<1.92**2){
    state.done[0]=true;events.push({kind:'complete',index:0,p:entry});
   }
  }
 }
 if(state.previous)state.previous.copy(p);else state.previous=p.clone();

 state.activeSample=-1;
 if(!state.done[1]&&tow<0){
  icePoints.forEach((point,index)=>{
   if(state.sample[index]>=1)return;
   const near=p.distanceToSquared(point)<2.92**2;
   if(near)state.activeSample=index;
   state.sample[index]=near&&speed<3.2?Math.min(1,state.sample[index]+dt/sampleDuration):Math.max(0,state.sample[index]-dt*.8);
   if(state.sample[index]===1)events.push({kind:'sample',index:1,p:point});
  });
  if(state.sample.every(value=>value>=1)){
   state.done[1]=true;events.push({kind:'complete',index:1,p:icePoints.at(-1)});
  }
 }
 if(state.captured&&!state.done[2]&&state.returning===1){
  state.done[2]=true;events.push({kind:'complete',index:2,p:probeDock});
 }
 state.mirrorAligned=false;
 if(!state.done[3]&&tow<0){
  const near=p.distanceToSquared(fieldPoints[3])<4.3**2;
  if(near){
   forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
   temp.copy(mirrorTarget).sub(p);temp.y=0;temp.normalize();
   state.mirrorAligned=forward.dot(temp)>.935&&speed<3.2;
  }
  state.mirror=state.mirrorAligned?Math.min(1,state.mirror+dt*.94):Math.max(0,state.mirror-dt*1.15);
  if(state.mirror===1){
   state.done[3]=true;events.push({kind:'complete',index:3,p:fieldPoints[3]});
  }
 }
 return events;
}

export function captureProbe(state,player){
 if(state.captured||player.pos.distanceToSquared(state.probe)>6.15**2)return false;
 if(temp.copy(player.vel).sub(state.probeVelocity).length()>5.1)return false;
 state.captured=true;state.catchPoint.copy(state.probe);
 return true;
}
