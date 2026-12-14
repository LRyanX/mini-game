import {pt,clamp,world} from './mission.js';
const sat=x=>clamp(x,0,1);
function drone(s,x,y,z=16){
 const o={...pt(x,y,z),j:s.foes.length,angle:s.seed+s.foes.length,danger:0,dead:false};
 s.foes.push(o);return o
}
function smash(s,p,label,progress=true){
 s.spark=pt(p.x,p.y,s.step==='sling'?p.z:16);s.burst=.57;s.pulse=.25;s.emit('impact',p.x/6);s.reward(1,label);s.bursts++;
 if(progress)s.gain++;
 if(s.gain>=s.need)s.complete('Team strike')
}
function squad(s){
 const f=s.field;
 s.foes=[];f.volley++;f.clock=0;
 for(const side of [-1,1]){
  for(let j=0;j<3;j++){
   const a=side*(.44+.12*Math.sin(s.seed+f.volley*2)),length=3.9+2.28*j;
   const o=drone(s,0,0,9+7*j);Object.assign(o,{side,length,a});
  }
 }
}
function lineUp(s){
 const f=s.field;
 for(const o of s.foes){
  if(o.dead)continue;
  // Keep each bank in formation so the flight passes through all three ships.
  const a=o.a+.115*Math.sin(s.phase*(.5+.3*f.volley)+o.side);
  o.x=Math.sin(a)*o.length;o.y=-2.58+Math.cos(a)*o.length;
  o.lock=s.held&&f.target===o.side;
  if(o.lock){f.dx=Math.sin(a);f.dy=Math.cos(a)}
 }
}
function aimSling(s,p){
 // Use finger displacement, not the clipped coordinates of the combat plane.
 const f=s.field,x=p.x-s.start.x,y=p.y-s.start.y,r=Math.hypot(x,y);
 const previous=f.target;
 f.draw=sat(r/1.42);
 f.target=0;f.dx=0;f.dy=1;
 if(r>=(previous ? .32 : .51)){
  // Screen-left always means left, even if the thumb arcs downward.
  // For a vertical swipe prefer the bank under the finger, then the survivor.
  const horizontal=Math.abs(x)>.19;
  const preferred=horizontal?Math.sign(x):previous||Math.sign(s.start.x)||-1;
  const live=s.foes.find(o=>!o.dead&&o.side===preferred);
  f.target=live?preferred:horizontal?0:-preferred;
  if(f.target&&f.target!==previous)s.emit('lock',f.target*.65);
  if(!f.target){f.dx=preferred*.48;f.dy=.877}
 }else f.dx=x*.7;
 lineUp(s)
}
function flySling(s,dt){
 const f=s.field;
 if(!f.shot){lineUp(s);return}
 f.shot+=dt;
 const travel=Math.min(1,f.shot/.86)*f.range;
 for(const o of s.foes){
  if(o.dead||o.side!==f.target||travel<o.length-.4)continue;
  o.dead=true;o.lock=false;f.combo++;smash(s,world(o.x,o.y,o.z),'Pierced × '+f.combo,f.combo===3)
 }
 if(f.shot>1.23){
  f.shot=f.draw=f.target=f.dx=0;f.dy=1;
  lineUp(s)
 }
}

export function setupField(s){
 Object.assign(s.field,{mode:'sling',volley:0,draw:0,shot:0,dx:0,dy:1,range:0});
 squad(s);lineUp(s)
}
export {aimSling as dragField,flySling as advanceField};
export function resolveField(s){
 const f=s.field;
 if(!f.target){s.miss(f.draw>.35?'Side cleared':'Slide to stretch the web');f.draw=f.dx=0;f.dy=1;return}
 f.range=9.4+1.6*f.draw;
 f.shot=.001;f.combo=0;s.emit('dash',f.dx)
}
