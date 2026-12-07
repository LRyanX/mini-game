export const sections=[
 {name:'Scenery Lift',low:0},
 {name:'Live Light Bridge',low:6.14},
 {name:'Coolant Tank',low:11.14},
 {name:'Dressing Rooms',low:16.44},
 {name:'Fly Loft Beams',low:22.85},
 {name:'Main Stage',low:28.44},
];
export const sides={left:-1.38,front:0,right:1.38};
export const sideLabels={left:'Left',front:'Front',right:'Right'};
export const threats=[
 {id:'first',name:'bonnie',side:'left',height:4.59,section:0,start:1.20,tell:.86,walk:1.02,hold:2.24},
 {id:'east',name:'chica',side:'right',height:18.8,section:3,start:16.40,tell:.70,walk:.80,hold:2.60},
 {id:'west',name:'freddy',side:'left',height:21.20,section:3,start:18.26,tell:.75,walk:.80,hold:2.56},
 {id:'roof',name:'foxy',side:'front',height:31.62,section:5,start:28.38,tell:1.10,walk:.54,hold:2.32},
];
export const cast={
 bonnie:{file:'Bonnie',label:'Bonnie',color:0xaa9dff},
 chica:{file:'Chica',label:'Chica',color:0xffce73},
 freddy:{file:'Freddy Fazbear',label:'Freddy',color:0xe39967},
 foxy:{file:'Foxy',label:'Foxy',color:0xff7c78},
};
export const arc={height:9.22,trigger:6.18,cycle:7.6,warning:1.18,hot:1.87,clear:4.70};
export const dock={height:14.48,gate:14.65,range:.60,hold:1.27};
export const beam={height:25.42,near:24.18,band:.48,limit:.88};
export const roof=34.32;
export const motor={speed:1.82,down:1.08,accel:3.25,brake:7.2};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function sectionAt(height){return sections.findLastIndex(s=>height>=s.low);}
export function arcPhase(elapsed){
 if(elapsed<0)return 'clear';
 const cycle=elapsed%arc.cycle;
 return cycle>=arc.hot&&cycle<arc.clear?'hot':cycle>=arc.warning&&cycle<arc.hot?'warn':'clear';
}
export function approachAt(event,elapsed){
 if(elapsed<0)return null;
 const pace=elapsed%9.4;
 const swing=event.tell+event.walk;
 const retreat=swing+event.hold;
 const deep=event.id==='roof'?6.95:6.18;
 if(pace<event.tell)return {kind:'ready',distance:deep,progress:pace/event.tell};
 if(pace<swing){
  const progress=(pace-event.tell)/event.walk;
  return {kind:'advance',distance:deep-(deep-2.40)*progress**1.42,progress};
 }
 if(pace<retreat)return {kind:'grab',distance:2.40,progress:(pace-swing)/event.hold};
 const easing=clamp((pace-retreat)/1.25,0,1);
 return {kind:easing===1?'waiting':'withdraw',distance:2.40+easing*(deep-2.40),progress:easing};
}
export function crossed(before,after,height,radius){
 return Math.min(before,after)<height+radius&&Math.max(before,after)>height-radius;
}
export const angleWrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
export const covering=(angle,side)=>Math.abs(angleWrap(angle-sides[side]))<.37;
