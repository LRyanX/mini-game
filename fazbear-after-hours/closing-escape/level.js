export const zones=[
 {name:'Party Hall',english:'PARTY HALL',start:3,end:-13,actor:'bonnie',trigger:.05},
 {name:'Kitchen',english:'KITCHEN',start:-13,end:-32,actor:'chica',trigger:-14.0},
 {name:'Catwalk',english:'CATWALK',start:-32,end:-49,actor:'freddy',trigger:-35.8},
 {name:'Loading Bay',english:'LOADING',start:-49,end:-67.2,actor:'foxy',trigger:-50.5},
 {name:'Scenery Store',english:'SCENERY',start:-67.2,end:-85.6,actor:'chica',trigger:-69.9},
 {name:'Fire Vestibule',english:'FIRE VESTIBULE',start:-85.6,end:-107.1,actor:'foxy',trigger:-87.0},
];
export const storageArea=4, exitArea=zones.length-1;
export const alcoves=[
 {area:0,z:-2.26,side:-1,depth:1.36},
 {area:0,z:-7.37,side:1,depth:1.37},
 {area:0,z:-10.32,side:-1,depth:1.24},
 {area:2,z:-39.1,side:1,depth:1.33},
 {area:2,z:-45.6,side:-1,depth:1.35},
 {area:3,z:-53.37,side:-1,depth:1.47},
 {area:3,z:-58.72,side:1,depth:1.46},
 {area:3,z:-58.72,side:-1,depth:1.46},
 {area:3,z:-63.0,side:-1,depth:1.33},
 {area:storageArea,z:-78.90,side:-1,depth:1.53},
 {area:storageArea,z:-83.90,side:1,depth:1.38},
 {area:exitArea,z:-89.82,side:1,depth:1.47},
 {area:exitArea,z:-89.82,side:-1,depth:1.47},
 {area:exitArea,z:-95.89,side:1,depth:1.53},
 {area:exitArea,z:-95.89,side:-1,depth:1.53},
 {area:exitArea,z:-102.05,side:1,depth:1.33},
];
export const actorSpecs={
 bonnie:{file:'Bonnie',color:0x8d85ff,name:'Bonnie'},
 chica:{file:'Chica',color:0xffce72,name:'Chica'},
 freddy:{file:'Freddy Fazbear',color:0xf4a378,name:'Freddy'},
 foxy:{file:'Foxy',color:0xff665e,name:'Foxy'},
};
export const kitchen={split:-16.08,gate:-18.18,gap:[-25.30,-23.03],join:-29.7,lane:1.77};
export const musicBox={lever:-2.26,source:-7.37,depth:2.79,hold:3.5};
export const steam={valve:-24.20,front:-26.18,back:-28.40,cycle:7.5,warning:3.25,hot:4.25,purge:5.7};
export const bridge={wheel:-39.10,front:-42.22,back:-44.16,crossing:-41.69,hold:5.15,deploy:.48};
export const cart={start:-71.20,park:-79.98,follow:1.09,width:.84,speed:2.03};
export const pressure={first:-89.82,second:-95.89,gate:-100.32,window:12};
export const walkSpeed=3.13;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
export function floorAt(z){
 if(z> -36.9&&z< -32)return (-32-z)/4.9*2.48;
 if(z<=-36.9&&z>=-45.9)return 2.48;
 if(z< -45.9&&z> -49)return (z+49)/3.1*2.48;
 return 0;
}
export function areaAt(z){
 const area=zones.findIndex(zone=>z>zone.end);
 return area===-1?zones.length-1:area;
}
export function nearbyAlcove(area,z,side){
 return alcoves.find(pocket=>pocket.area===area&&pocket.side===side&&Math.abs(z-pocket.z)<pocket.depth);
}
export function steamPhase(elapsed,remaining){
 if(remaining>0||elapsed<0)return 'clear';
 const phase=elapsed%steam.cycle;
 return phase>=steam.hot?'hot':phase>=steam.warning?'warning':'clear';
}
const linear=(start,end,ratio)=>start+(end-start)*clamp(ratio,0,1);
export function musicDetour(elapsed,fromZ){
 const approach=Math.abs(musicBox.source-fromZ)/1.97;
 const turn=1.35;
 if(elapsed<approach)return {x:0,z:linear(fromZ,musicBox.source,elapsed/approach),status:'prowl'};
 const phase=elapsed-approach;
 if(phase<turn)return {x:linear(0,musicBox.depth,phase/turn),z:musicBox.source,status:'divert',heading:Math.PI/2};
 if(phase<turn+musicBox.hold)return {x:musicBox.depth,z:musicBox.source,status:'distracted',heading:Math.PI/2};
 if(phase<turn*2+musicBox.hold)return {x:linear(musicBox.depth,0,(phase-turn-musicBox.hold)/turn),z:musicBox.source,status:'divert',heading:-Math.PI/2};
 const again=phase-turn*2-musicBox.hold;
 return again<4.62?{x:0,z:linear(musicBox.source,1.7,again/4.62),status:'prowl'}:null;
}
export function encounterFrame(area,elapsed,side){
 if(area===0){
   if(elapsed<1.0)return {x:0,z:-10.95,status:'listen'};
   if(elapsed<7.4)return {x:0,z:linear(-10.95,1.7,(elapsed-1)/6.4),status:'prowl'};
   return null;
 }
 if(area===1){
   const x=side*kitchen.lane;
   if(elapsed<1.05)return {x,z:-27.65,status:'listen'};
   if(elapsed<7.40)return {x,z:linear(-27.65,-15.2,(elapsed-1.05)/6.35),status:'prowl'};
   return null;
 }
 if(area===2){
   const cycle=elapsed%8.1,z=bridge.crossing;
   if(cycle<1.10)return {x:side*2.70,z,status:'listen'};
   if(cycle<3.75)return {x:linear(side*2.70,-side*2.70,(cycle-1.10)/2.65),z,status:'cross',heading:side<0?Math.PI/2:-Math.PI/2};
   return {x:-side*2.70,z,status:'pass',heading:side<0?Math.PI/2:-Math.PI/2};
 }
 if(area===3){
   if(elapsed<1.26)return {x:0,z:-64.9,status:'windup'};
   if(elapsed<3.66)return {x:0,z:linear(-64.9,-48.8,(elapsed-1.26)/2.40),status:'rush'};
   if(elapsed<7.25)return null;
   if(elapsed<8.36)return {x:0,z:-49.1,status:'windup',heading:Math.PI};
   if(elapsed<10.94)return {x:0,z:linear(-49.1,-65.0,(elapsed-8.36)/2.58),status:'rush',heading:Math.PI};
   return null;
 }
 if(area===storageArea){
   const phase=elapsed%8.9;
   const x=1.32*side,z=-82.05;
   if(phase<.90)return {x,z,status:'listen',heading:.27*-side};
   if(phase<4.62)return {x,z,status:'watch',heading:.27*-side};
   return {x,z,status:'pass',heading:Math.PI};
 }
 if(elapsed<1.25)return {x:0,z:-103.6,status:'windup'};
 if(elapsed<4.25)return {x:0,z:linear(-103.6,-85.45,(elapsed-1.25)/3),status:'rush'};
 return null;
}
export function pressureRush(elapsed){
 if(elapsed<0)return null;
 if(elapsed<1.18)return {x:0,z:-86.22,status:'windup',heading:Math.PI};
 if(elapsed<4.39)return {x:0,z:linear(-86.22,-104.9,(elapsed-1.18)/3.21),status:'rush',heading:Math.PI};
 return null;
}
export const exitZ=-106.31;
export const escapeTiming={lift:.36,open:1.16,walk:.91,arrival:2.69,settle:3.30};
export const breaker={z:-58.72,shutter:-61.23,hold:1.35};
