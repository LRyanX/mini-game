export const places={
  booth:{p:[0,.12,7.3],cover:true},
  westNest:{p:[-3.95,.12,5.31],cover:true},
  eastNest:{p:[3.95,.12,5.31],cover:true},
  lobby:{p:[0,.12,4]},
  westWing:{p:[-4.03,.12,.94]},
  eastWing:{p:[4.03,.12,.94]},
  eastCurtain:{p:[4.05,.12,-2.57],cover:true},
  aisle:{p:[0,.12,.30]},
  aislePocket:{p:[-1.04,.12,.42],cover:true},
  parts:{p:[-4.02,.12,-4.20],cover:true},
  costume:{p:[4.04,.12,-4.18]},
  stage:{p:[0,.12,-3.88]},
  westRamp:{p:[-4.02,.12,-6.66],cover:true},
  eastRamp:{p:[4.02,.12,-6.66],cover:true},
  underpass:{p:[0,.12,-6.84],cover:true},
  westDeck:{p:[-4.02,2.78,-10.32]},
  eastDeck:{p:[4.02,2.78,-10.32]},
  gantry:{p:[0,2.78,-10.32],cover:true},
  westService:{p:[-4.02,2.78,-11.57],cover:true},
  eastService:{p:[4.02,2.78,-11.57],cover:true},
  gantryPocket:{p:[0,2.78,-11.57],cover:true},
  roofTerminal:{p:[1.92,2.78,-11.77],cover:true},
};
export const links=[
  ['booth','westNest'],['booth','eastNest'],['booth','lobby'],
  ['westNest','westWing'],['eastNest','eastWing'],
  ['lobby','aisle'],['aisle','aislePocket'],['westWing','aisle'],['eastWing','aisle'],
  ['westWing','parts'],['eastWing','eastCurtain'],['eastCurtain','costume'],['aisle','stage'],
  ['stage','parts'],['stage','costume'],['stage','underpass'],
  ['parts','westRamp'],['costume','eastRamp'],['westRamp','underpass'],['eastRamp','underpass'],
  ['westRamp','westDeck'],['eastRamp','eastDeck'],['westDeck','gantry'],['eastDeck','gantry'],
  ['westDeck','westService'],['westService','gantryPocket'],['gantry','gantryPocket'],['gantryPocket','eastService'],['eastService','eastDeck'],
  ['gantryPocket','roofTerminal'],
];
const distance=(a,b)=>Math.hypot(...places[a].p.map((axis,index)=>axis-places[b].p[index]));
export const exits=Object.fromEntries(Object.keys(places).map(name=>[name,links.filter(edge=>edge.includes(name)).map(edge=>edge.find(end=>end!==name))]));
export const rampEdges={west:['westRamp','westDeck'],east:['eastRamp','eastDeck']};
export const roverSpeed=4.40;
export const dressingRun={entry:'eastWing',threshold:'eastCurtain',fuse:'costume',window:2.48,pickup:.95};
export const rampWindow=2.66;
export const relayRadius=2.25;
export const beacon={points:['westNest','eastWing','underpass','eastRamp','westDeck','eastDeck'],duration:5.8,recovery:3.8,range:10.6};
export const shutter={edge:['aisle','lobby'],period:5.2};
export const plates=[
  {id:'parts',edge:['westWing','parts'],part:.60,phase:1},
  {id:'wardrobe',edge:['eastWing','eastCurtain'],part:.57,phase:2,afterPickup:true},
  {id:'calibration',edge:['westWing','aisle'],part:.50,phase:4,afterPickup:true},
  {id:'returnWest',edge:['westNest','booth'],part:.32,phase:4,afterPickup:true,relay:true},
  {id:'returnEast',edge:['eastNest','booth'],part:.32,phase:4,afterPickup:true,relay:true},
];
export const matchesEdge=(edge,a,b)=>edge[0]===a&&edge[1]===b||edge[1]===a&&edge[0]===b;
export function plateAvailable(plate,restored,carrying){
  return restored>=plate.phase&&(!plate.afterPickup||restored>plate.phase||carrying);
}
export const contactRadius=.84;
const contactHeight=.62;
export function sweptContact(playerBefore,playerAfter,roleBefore,roleAfter){
  const x=playerBefore.x-roleBefore.x,y=playerBefore.y-roleBefore.y,z=playerBefore.z-roleBefore.z;
  const dx=playerAfter.x-roleAfter.x-x,dy=playerAfter.y-roleAfter.y-y,dz=playerAfter.z-roleAfter.z-z;
  let low=0,high=1;
  if(Math.abs(dy)>.00001){
    const a=(-contactHeight-y)/dy,b=(contactHeight-y)/dy;
    low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
  }else if(Math.abs(y)>contactHeight)return false;
  if(low>high)return false;
  const t=Math.max(low,Math.min(high,-(x*dx+z*dz)/Math.max(.00001,dx*dx+dz*dz)));
  return (x+dx*t)**2+(z+dz*t)**2<=contactRadius**2;
}
export function canCross(a,b,closedRamp,dressingLocked=false){
  const edge=rampEdges[closedRamp];
  if(edge?.includes(a)&&edge.includes(b))return false;
  if(dressingLocked&&(a===dressingRun.fuse||b===dressingRun.fuse)){
    return a===dressingRun.threshold||b===dressingRun.threshold;
  }
  return true;
}

export const coverBlocks=[
  [-2.02,-1.25,1.0,2.75],[2.02,-1.25,1.0,2.75],
  [-2.18,-5.55,1.16,1.52],[2.18,-5.55,1.16,1.52],
  [-2.35,2.32,.97,1.04],[2.35,2.32,.97,1.04],
];
export const scanner={position:[2.85,.12,-4.85],radius:2.80,halfAngle:.34,period:5.8};
export const scannerAngle=time=>1.06+Math.sin(time*2*Math.PI/scanner.period)*1.12;
export const sight={radius:3.55,halfAngle:.69};
export function unobstructedDistance(x,z,dx,dz,limit){
  for(const [cx,cz,w,d] of coverBlocks){
    let low=0,high=limit;
    for(const [p,direction,mid,half] of [[x,dx,cx,w/2],[z,dz,cz,d/2]]){
      if(Math.abs(direction)<.00001){
        if(Math.abs(p-mid)>half)high=-1;
      }else{
        const a=(mid-half-p)/direction,b=(mid+half-p)/direction;
        low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));
      }
      if(high<low)break;
    }
    if(high>=low)limit=Math.min(limit,low);
  }
  return limit;
}
export const fuses=[
  {place:'parts',name:'Parts Room',tint:0x79f1e3},
  {place:'underpass',name:'Back Passage',tint:0x87c2ff},
  {place:'costume',name:'Costume Room',tint:0xffba77,inspection:true},
  {place:'gantry',name:'Upper Catwalk',tint:0xd2a2ff,ramp:rampWindow},
  {place:'westWing',name:'West Panel',tint:0x87ffbe,calibration:'aislePocket',shutter:1.9,alarm:2.85},
  {place:'roofTerminal',name:'Catwalk Terminal',tint:0xffdc97,ramp:2.52,shutter:2.62,alarm:4.0},
];
export const patrols=[
  {name:'freddy',file:'Freddy Fazbear', color:0xe8a578, phase:0, senses:'sight', speed:1.69, route:['stage','aisle','lobby','aisle','stage','underpass','stage']},
  {name:'bonnie',file:'Bonnie', color:0xb3aaff, phase:1, senses:'hearing', speed:1.47, route:['westRamp','underpass','stage','parts','westWing','parts','westRamp']},
  {name:'chica',file:'Chica', color:0xffdd81, phase:2, senses:'sight', speed:1.72, route:['costume','eastWing','lobby','eastWing'], inspectionRoute:['eastRamp','underpass','stage','aisle','lobby','aisle','stage','underpass']},
  {name:'foxy',file:'Foxy', color:0xff8069, phase:3, senses:'hearing', speed:2.24, route:['westDeck','gantry','eastDeck','gantry'], terminalRoute:['westDeck','gantry','eastDeck','eastRamp','underpass','westRamp','westDeck']},
];
export function routeBetween(start,end,closedRamp=null,dressingLocked=false,avoid=null) {
  if(end===avoid)return [];
  const open=new Set(Object.keys(places));
  if(avoid&&avoid!==start)open.delete(avoid);
  const back={};const costs={[start]:0};
  while(open.size){
    const node=Array.from(open).sort((a,b)=>(costs[a]??Infinity)-(costs[b]??Infinity))[0];
    if(node===end)break;
    open.delete(node);
    for(const neighbor of exits[node]){
      if(!open.has(neighbor)||!canCross(node,neighbor,closedRamp,dressingLocked))continue;
      const cost=costs[node]+distance(node,neighbor);
      if(cost<(costs[neighbor]??Infinity)){costs[neighbor]=cost;back[neighbor]=node;}
    }
  }
  if(start!==end&&!back[end])return [];
  const path=[];
  for(let point=end;point!==start;point=back[point])path.unshift(point);
  return path;
}
