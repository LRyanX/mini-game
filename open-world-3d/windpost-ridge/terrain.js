export const tide=-1.55;
export const coastBounds=78;
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,n)=>{
 const t=clamp((n-a)/(b-a),0,1);
 return t*t*(3-2*t);
};
const hills=[
 [-5,-4,18,44,52],[-6,33,20.5,17,18],[-28,2,19.5,20,24],
 [29,-10,24.6,21,22],[2,-42,34,18,20],[-45,24,13,12,15],
 [46,19,13.1,14,13],[-42,-39,12,13,16],[44,-48,10,9,14],[-55,-2,6.3,11,10]
];
const plates=[[-5,34,7.0,.9],[-19,10,5.8,.86],[-30,-6,4.6,.90],[28,8,6.2,.86]];
const headlands=[[-39,-18,10.6,11,9],[47,-22,10.4,9,14],[16,39,6.7,9,10],[-17,-43,7.8,11,9]];
export const mailDepartures=[
 {width:3.8,points:[[-20,8,9.67],[-24,8.4,9.32],[-28,6.6,8.86],[-30.5,2.6,8.48],[-30,-2.2,8.12]]},
 {width:3.5,points:[[-31,-7,11.84],[-27.4,-9.1,10.93],[-23.6,-10.4,10.21],[-19.4,-10.2,9.78],[-15.2,-8.4,9.40]]}
];

export function departureAt(route,x,z){
 const {points}=route,first=points[0];
 if(Math.abs(x-first[0])>30||Math.abs(z-first[1])>25)return null;
 let best=Infinity,grade=0,forwardX=0,forwardZ=0;
 for(let i=1;i<points.length;i++){
  const [ax,az,ay]=points[i-1],[bx,bz,by]=points[i];
  const dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/len2,0,1);
  const d2=(x-ax-dx*t)**2+(z-az-dz*t)**2;
  if(d2>=best)continue;
  best=d2;grade=mix(ay,by,t);
  const length=Math.sqrt(len2);forwardX=dx/length;forwardZ=dz/length;
 }
 return {distance:Math.sqrt(best),grade,forwardX,forwardZ};
}
function raw(x,z){
 let elevation=0;
 for(const [cx,cz,amplitude,rx,rz] of hills){
  elevation=Math.max(elevation,amplitude*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2)));
 }
 const ripples=Math.sin(x*.16+z*.12)*.70+Math.cos(z*.33-x*.18)*.43+
  Math.sin((z+x)*.53)*.14;
 let bluff=0;
 for(const [cx,cz,high,rx,rz] of headlands){
  const contour=Math.hypot((x-cx)/rx,(z-cz)/rz)+.046*Math.sin(x*1.28+z*.34);
  bluff=Math.max(bluff,high*(1-smooth(.58,1,contour)));
 }
 return elevation+bluff-5.4+ripples*smooth(-3,2,elevation-5.4);
}
export function heightAt(x,z){
 let ground=raw(x,z);
 for(const [cx,cz,r,strength] of plates){
  const dist=Math.hypot(x-cx,z-cz);
  if(dist<r){ground=mix(raw(cx,cz),ground,1-strength+strength*smooth(r*.30,r,dist));break;}
 }
 for(const [i,route] of mailDepartures.entries()){
  const lane=departureAt(route,x,z);
  if(!lane||lane.distance>route.width+4.15||ground<=lane.grade)continue;
  const [mx,mz]=mailDepartures[1-i].points[0];
  const shoulder=1-smooth(route.width-.70,route.width+4.15,lane.distance);
  const otherPad=smooth(2.2,4.8,Math.hypot(x-mx,z-mz));
  ground=mix(ground,lane.grade,shoulder*otherPad);
 }
 return ground;
}
export const launch={x:-5,z:35,y:heightAt(-5,35),name:'白帆驿'};
export const pads=[
 {x:-20,z:8,y:heightAt(-20,8)+.63,r:3.65,name:'风铃果园'},
 {x:-31,z:-7,y:heightAt(-31,-7)+.66,r:3.25,name:'山腰邮筒'}
];
export const gates=[
 {x:25,z:1,y:Math.max(21.2,heightAt(25,1)+4.1),r:3.75,name:'下风环'},
 {x:33,z:-15,y:Math.max(26.8,heightAt(33,-15)+4.1),r:3.73,name:'上风环'}
];
export const summit={x:1,z:-41.3,y:36.7,r:4.05,heightScale:1.28,name:'山顶灯塔'};
export const nest={x:44,z:20,y:heightAt(44,20)+2.6,r:7};
export const bottle={x:-44,z:24.7,y:heightAt(-44,24.7)+.52};
export const stations=[launch,{x:-16.9,z:18.7,y:heightAt(-16.9,18.7),name:'果园停机台'},
 {x:28,z:10,y:heightAt(28,10),name:'东岬测风台'},{x:5,z:-22,y:heightAt(5,-22),name:'中脊起飞点'}];
export const thermals=[
 {x:-11,z:22,r:8.4,cap:25.9,lift:4.6,color:'#f4d08b'},
 {x:-31,z:-3,r:10,cap:27.5,lift:4.6,color:'#f4b676'},
 {x:23,z:10,r:8.4,cap:27.2,lift:4.9,color:'#89e9dc'},
 {x:34,z:-9,r:8.8,cap:31.8,lift:5.0,color:'#89e9dc'},
 {x:4,z:-28,r:11.5,cap:42.4,lift:6.1,color:'#ffd989',summit:true},
 {x:18,z:-18,r:7.65,cap:29.5,lift:4.1,color:'#93f5df',relay:true}
];
export function windAt(x,z,t){
 return {x:.80+.80*Math.sin(t*.62+z*.073),z:.38+.66*Math.cos(t*.43-x*.067)};
}
export function gateAt(i,t){
 const gate=gates[i];
 return {...gate,x:gate.x+(i?1.60*Math.sin(t*.72):.47*Math.sin(t*.63)),
  y:gate.y+(i?1.02*Math.cos(t*.94):.39*Math.cos(t*.68))};
}
export function birdAt(t){
 const a=t*.57;
 return {x:nest.x+Math.cos(a)*7.1,z:nest.z+Math.sin(a)*6.4,
  y:nest.y+3.3+Math.sin(a*1.35)*2,heading:-a};
}
export function liftAt(x,y,z,linked,windReady){
 let lift=0,index=-1;
 thermals.forEach((t,i)=>{
  if(t.summit&&!linked||t.relay&&!windReady)return;
  const radial=Math.hypot(x-t.x,z-t.z)/t.r;
  const value=t.lift*(1-smooth(.18,1,radial))*(1-smooth(t.cap-3.2,t.cap,y));
  if(value>lift){lift=value;index=i;}
 });
 return {lift,index};
}
export function linked(s){return s.delivered.every(Boolean)&&s.windStep===2;}
export function parcelAt(parcel,t){
 return {x:parcel.x+parcel.vx*t,z:parcel.z+parcel.vz*t,y:parcel.y-1.2*t-2.50*t*t};
}
export function parcelLanding(parcel){
 for(let t=.045;t<=4;t+=.045){
  const p=parcelAt(parcel,t);
  const index=pads.findIndex(site=>Math.hypot(site.x-p.x,site.z-p.z)<site.r);
  if(index>=0&&p.y<=pads[index].y)return {...p,y:pads[index].y,time:t,index};
  const ground=Math.max(tide,heightAt(p.x,p.z));
  if(p.y<=ground)return {...p,y:ground,time:t,index:-1};
 }
 const p=parcelAt(parcel,4);
 return {...p,time:4,index:-1};
}
export function crossing(before,after,ring){
 const dz=after.z-before.z;
 if(Math.abs(dz)<.0001)return null;
 const ratio=(ring.z-before.z)/dz;
 if(ratio<0||ratio>1)return null;
 return Math.hypot(mix(before.x,after.x,ratio)-ring.x,mix(before.y,after.y,ratio)-ring.y);
}
