export const low = -.60, high = 1.60;
export const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
export const mix = (a,b,t) => a+(b-a)*t;
export function smooth(a,b,x) {
 const t=clamp((x-a)/(b-a),0,1);
 return t*t*(3-2*t);
}
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const places = {
 start:{x:0,z:34}, archive:{x:0,z:12,id:'archive',name:'潮汐档案馆',icon:'⌂'},
 east:{x:22,z:-27,id:'east',name:'沉船声筒',icon:'◈'},
 west:{x:-24,z:-25,id:'west',name:'船钟原谱',icon:'♬'},
 keeper:{x:-31,z:22,id:'keeper',name:'引航员码头',icon:'⚑'},
 egg:{x:38,z:32,id:'egg',name:'',icon:'✦'}
};
export const gauges = [
 {x:2,z:25,id:'tide',name:'潮位站',icon:'↕',bank:-1},
 {x:23,z:-13,id:'tide',name:'东湾潮位站',icon:'↕',bank:1},
 {x:-25,z:-12,id:'tide',name:'西湾潮位站',icon:'↕',bank:-1}
];
export const gateX = 18, westRoof = 1.35;
export const tideWays = [
 {x:-gateX,z:1,id:'west-gate',name:'矮拱',icon:'↓',color:'#ffd18d',limit:westRoof-1.28},
 {x:gateX,z:1,id:'east-gate',name:'礁道',icon:'↑',color:'#a2f7e4',limit:.94}
];
export function gateIsOpen(i,level){
 return i===0?level<=tideWays[i].limit:level>=tideWays[i].limit;
}
export const lanternApproach = [[-15.5,12],[-19,15.7],[-23.4,17.9],[-27.6,20.1],[-30.5,21.5]];
export const coveRipples = [[20,25.5],[21.6,29.2],[20.5,34.2],[20.9,39.1],[26,42.6],[31.2,42.7],[35.6,39.8],[37.9,35.3]];
export const buoys = [
 {x:-35,z:8,id:'buoy',name:'漂流灯',icon:'⚑',i:0},
 {x:8,z:38,id:'buoy',name:'漂流灯',icon:'⚑',i:1},
 {x:32,z:13,id:'buoy',name:'漂流灯',icon:'⚑',i:2}
];
export const land = [
 [-46,24,11,26,7.5], [45,13,11,27,7.8],
 [-44,-24,9,22,7], [43,-27,10,22,9],
 [-27,-46,19,9,6], [21,-48,18,10,7],
 [-8,-34,13,17,7], [1,-15,7.4,17,8], [0,2,8.8,11,7],
 [-18,43,12,6.4,5], [27,36,8.5,5.6,4.4], [31,24,7,4.5,3.7],
 [-32,-14,4.8,8,3.9], [34,-15,6.4,6.2,4.3],
 [46,36,8,9,6], [-45,-7,10,9,5], [18,-43,7,7,4.5]
];
export function bed(x,z) {
 let y = -3.9+.19*Math.sin(x*.49+z*.21)+.14*Math.cos(z*.57-x*.43);
 for (const [cx,cz,sx,sz,h] of land) {
  if (Math.abs(x-cx)>sx||Math.abs(z-cz)>sz) continue;
  const r=Math.hypot((x-cx)/sx,(z-cz)/sz)+.036*Math.sin(x*.77+z*.54);
  y=Math.max(y,-3.8+h*(1-smooth(.39,1.03,r)));
 }
 // The old granite causeway has just two openings.
 const wall = 1-smooth(1.5,3.5,Math.abs(z+1));
 const gapEast=1-smooth(4.1,5.8,Math.abs(x-gateX));
 const gapWest=1-smooth(4.6,6.15,Math.abs(x+gateX));
 y=Math.max(y,mix(-4,2.55,wall*(1-Math.max(gapEast,gapWest))));
 const reef=(1-smooth(3,5.1,Math.abs(x-gateX)))*(1-smooth(1.5,4.5,Math.abs(z+1)));
 y=Math.max(y,mix(-4,.32+.11*Math.sin(x*2+z),reef));
 // A triangle of shoals makes the east bay approach bend after the causeway.
 const bar=(1-smooth(.28,1,Math.hypot((x-17.8)/5.5,(z+17)/7.3)));
 y=Math.max(y,mix(-4,1.30,bar));
 const apron=(1-smooth(2.75,4.8,Math.abs(x)))*smooth(4.1,6.1,z)*(1-smooth(9.9,11.4,z));
 y=mix(y,Math.min(y,1.53),apron);
 return y;
}
export const hullRadius = 1.0;
export const moored = {
 wreck:{x:32.5,z:-27.1,angle:.31,width:3.15,length:6.75},
 cargo:{x:36.4,z:8.2,angle:.42,width:2.51,length:6.5},
 house:{x:10.4,z:32.2,angle:.22,width:1.55,length:2.58},
 keeper:{x:-36,z:21,angle:Math.PI/4,width:1.02,length:2.20},
 keeperDock:{x:-35.3,z:25.3,angle:0,width:3.35,length:3.32},
 winch:{x:-28,z:-23,angle:0,width:2.27,length:2.04}
};
export function harborObstruction(x,z){
 for(const body of Object.values(moored)){
  const dx=x-body.x,dz=z-body.z,c=Math.cos(body.angle),s=Math.sin(body.angle);
  const lateral=dx*c-dz*s,forward=dx*s+dz*c;
  if(Math.hypot(Math.max(0,Math.abs(lateral)-body.width),Math.max(0,Math.abs(forward)-body.length))<.72)return true;
 }
 return gauges.some(site=>Math.hypot(x-site.x-site.bank*3.35,z-site.z)<1.77);
}
export function waterAccess(x,z,level) {
 if (Math.abs(x)>46||z>46||z<-43) return 'shore';
 if (x<-13.55&&x>-22.45&&Math.abs(z+1)<2.2&&!gateIsOpen(0,level)) return 'arch';
 if (Math.abs(x-gateX)<4.2&&Math.abs(z+1)<1.65&&!gateIsOpen(1,level)) return 'shoal';
 const r=hullRadius*.77;
 if (Math.max(bed(x,z),bed(x+r,z),bed(x-r,z),bed(x,z+r),bed(x,z-r))>level-.49) {
  return Math.abs(x-gateX)<7&&Math.abs(z+1)<6?'shoal':'shore';
 }
 return '';
}
export function current(x,z) {
 const west=(1-smooth(2.4,8,Math.abs(x+18)))*(1-smooth(4.5,14,Math.abs(z+7)));
 const east=(1-smooth(3,9,Math.abs(x-23)))*(1-smooth(4,15,Math.abs(z+22)));
 return {x:west*(.82+.44*Math.sin(z*.58))-east*.47,z:-west*.73+east*.78};
}
export function drumPosition(time) {
 return {x:places.east.x+Math.cos(time*.72)*2.2,z:places.east.z+Math.sin(time*.72)*2.35};
}
export function whalePosition(age,level) {
 const rise=Math.sin(clamp(age/8,0,1)*Math.PI);
 return {x:39.9-age*.66,y:level-1.24+rise*2.95,z:36.3+age*.70};
}
