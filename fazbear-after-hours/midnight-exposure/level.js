export const hall={min:-12,max:12,aisle:3.85,near:3.40,shootLimit:4.63,retreat:5.11,rear:6.20,eye:1.67};
export const exhibits=[
 {name:'Portrait Booth',sign:'PORTRAITS',sub:'PORTRAITS WHILE YOU WAIT',x:-8.85,z:-2.82,y:0,cast:['bonnie'],color:0xc961bf,hold:.56,release:1.10,aimX:.24,aimY:.108},
 {name:'Birthday Set',sign:'BIRTHDAY SET',sub:'PLEASE STAND CLEAR',x:-3.02,z:-3.12,y:0,cast:['chica'],color:0xf8aa64,hold:.82,release:.95,aimX:.132,aimY:.080,guard:'freddy'},
 {name:'Pirate Deck',sign:'PIRATE DECK',sub:'SHUTTER IN MOTION',x:3.11,z:-4.16,y:1.54,cast:['foxy'],color:0x58b3d4,hold:.82,release:.83,aimX:.128,aimY:.072,guard:'chica'},
 {name:'Group Set',sign:'GROUP PHOTO',sub:'KEEP BOTH IN FRAME',x:9.05,z:-3.53,y:0,cast:['freddy','bonnie'],color:0x9cdfa4,hold:1.06,release:.82,aimX:.117,aimY:.075,guard:'foxy'},
];
export const cast={
 bonnie:{file:'Bonnie',name:'Bonnie',height:2.19},
 chica:{file:'Chica',name:'Chica',height:2.13},
 foxy:{file:'Foxy',name:'Foxy',height:2.13},
 freddy:{file:'Freddy Fazbear',name:'Freddy',height:2.16},
};
export const startX=-10.08;
export const darkroom={x:11.73,z:1.35,reach:11.18,develop:2.42,turnAt:.43};
export const shelter={min:9.18,center:9.82,inside:10.04,front:4.60,right:10.72};
export const portraitRush={warning:2.25,lunge:1.55,linger:.43,withdraw:1.11};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
export const smooth=v=>{const u=clamp(v,0,1);return u*u*(3-2*u);};

export function shutterCycle(t,seed){
 const phase=pirateCycle(t,seed);
 if(phase<1.55)return 0;
 if(phase<2.24)return smooth((phase-1.55)/.69);
 if(phase<4.46)return 1;
 if(phase<5.30)return 1-smooth((phase-4.46)/.84);
 return 0;
}

const pirateCycle=(t,seed)=>(t+seed*.63)%7.4;
const blend=(a,b,t)=>a+(b-a)*smooth(t);

export function aisleDepth(x,developing){
 return hall.aisle+(developing?1.82*smooth((11.26-x)/.95):0);
}

export function subjectPositions(index,time,seed=0){
 const e=exhibits[index];
 if(index===0){
  const phase=(time+1.86+seed*.11)%7.2;
  const ready=phase>=1.62&&phase<4.24;
  const away=phase<1.62?1-smooth(phase/1.62):smooth((phase-4.24)/1.48);
  return [{id:'bonnie',x:e.x-.24+away*.945,y:0,z:e.z-away*1.25,
   yaw:ready ? -.12 : phase<1.62 ? -.69 : 2.65,moving:ready ? .18 : .81,ready}];
 }
 if(index===1){
  const phase=(time+seed*.53)%8.6;
  const right=phase<1.32?blend(-.84,.88,phase/1.32):phase<3.86 ? .88 :
   phase<5.22?blend(.88,-.84,(phase-3.86)/1.36):-.84;
  const ready=(phase>=1.32&&phase<3.86)||phase>=5.22;
  const z=e.z-(ready?0:.32);
  const sway=ready ? .24*Math.sin(time*2.28+seed) : 0;
  return [{id:'chica',x:e.x+right+sway,y:0,z,yaw:ready ? .09 : phase<1.32 ? 1.12 : -1.18,moving:ready ? .34 : .91,ready}];
 }
 if(index===2){
  const phase=pirateCycle(time,seed);
  const shift=blend(-.82,.77,(phase-1.42)/3.10);
  const ready=phase>2.49&&phase<4.24;
  return [{id:'foxy',x:e.x+shift,y:e.y,z:e.z,yaw:ready ? -.14 : 1.06,moving:ready ? .25 : .83,ready}];
 }
 const phase=(time+seed*.74)%9.2;
 const ready=phase>3.08&&phase<6.23;
 const away=phase<3.08?1-smooth(phase/3.08):smooth((phase-6.23)/2.1);
 const travel=ready ? blend(-.54,.61,(phase-3.08)/3.15) : phase<3.08 ? -.54 : .61;
 return [
  {id:'freddy',x:e.x-1.24-away*.83+travel,y:0,z:e.z-.35-away,yaw:ready ? .13 : 1.04,moving:ready ? .42 : .83,ready},
  {id:'bonnie',x:e.x+1.33+away*.79+travel,y:.29,z:e.z+.47-away*.76,yaw:ready ? -.24 : -1.02,moving:ready ? .49 : .93,ready},
 ];
}

export function patrolPath(center,side,progress){
 const swing=Math.sin(progress*Math.PI);
 return {x:center+side*(3.57-7.14*progress),z:-.47+swing**1.65*3.87};
}

export function patrolFrame(index,elapsed,seed){
 const section=exhibits[index];
 if(!section?.guard||elapsed<0)return null;
 const period=10.38-index*.16;
 const count=Math.floor(elapsed/period);
 const phase=elapsed%period;
 const side=(count+seed+index)%2===0?1:-1;
 const enters=2.14, travel=4.68;
 if(phase>=enters+travel)return null;
 const path=clamp((phase-enters)/travel,0,1);
 const position=patrolPath(section.x,side,path);
 const dz=Math.cos(path*Math.PI)*5.0;
 return {id:section.guard,...position,y:0,yaw:Math.atan2(-side*7.14,dz),
  side,moving:phase<enters ? .14 : 1.04,cue:phase<enters,crossing:phase>=enters,cycle:count,progress:path};
}

export function inCabinet(x,z){
 const front=x>shelter.min-.40&&x<shelter.right+.10&&Math.abs(z-shelter.front)<.17;
 const side=Math.abs(x-(shelter.min-.32))<.14&&z>shelter.front-.04&&z<shelter.front+1.49;
 return front||side;
}
