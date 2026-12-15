// Jewels move on a shallow plane above the cast. Inputs are reprojected to
// this plane so a flick and a moving shard can meet between rendered frames.
const sat=x=>Math.max(0,Math.min(x,1));
const sep=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function dist(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,k=sat(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1));
 return Math.hypot(p.x-a.x-x*k,p.y-a.y-y*k)
}
function enter(s,i){
 s.trip={i,age:0,items:(i===0?[0,1,2]:i===1?[3,3,3]:[4]).map((id,k)=>({id,k,x:0,y:0})),
  tries:0,last:-2};
 s.aim=null;layout(s.trip);s.emit('warp',{x:(i-1)*1.1,z:0})
}
function layout(a){
 for(const b of a.items){
  if(b.hit!=null)continue;
  const t=a.age,k=b.k;
  if(!a.i){
   b.x=(k-1)*1.33+.15*Math.sin(t*2.1+k*2);
   b.y=3.51+(k===1?.61:0)+.18*Math.sin(t*2.5+k)
  }else if(a.i===1){
   b.x=(k-1)*1.21+.34*Math.sin(t*2.26+k*1.9);
   b.y=3.78+.31*Math.sin(t*3.1+k*2)
  }else{
   b.x=1.52*Math.sin(2.34*t+.69);
   b.y=3.24+.78*Math.cos(t*2.81)
  }
 }
}
function take(s,id){
 if(s.found&1<<id)return;
 s.found|=1<<id;s.pickups[id]=s.t;
 s.emit('stone',{id,x:0,z:0})
}
function hit(s,b){
 if(b.hit!=null)return;
 const a=s.trip;
 b.hit=a.age;a.last=a.age;
 if(a.i===1){
  s.emit('arc',{x:b.x,y:b.y,z:1});
  if(a.items.every(o=>o.hit!=null)){take(s,3);a.done=a.age}
 }else{
  take(s,b.id);
  if(a.i===2)a.cliff=Math.max(a.age+.44,1.09);
  else if(a.items.every(o=>o.hit!=null))a.done=a.age
 }
}
function throwShield(s,p){
 const a=s.trip;
 if(a.throw)return;
 const targets=a.items.filter(b=>b.hit==null).sort((x,y)=>sep(x,p)-sep(y,p));
 const first=targets[0];
 if(!first)return;
 const reach=a.tries>=2?Infinity:1.09;
 const fast=s.aim.travel>.12&&p.y>s.aim.height+.28;
 // A centre strike splits to both sides. A moving throw has enough energy
 // for a third bounce even when the first target is on the outside.
 const chain=sep(first,p)<=reach||fast?targets.slice(0,first.k===1||fast?3:2):[];
 a.throw={at:a.age,chain:chain.map(b=>b.k),target:p,count:0};
 s.emit('swing',{x:p.x,z:1})
}
function sweep(s,p){
 const a=s.trip,v=s.aim;
 if(!v||!a||a.done||a.cliff)return;
 const q={x:p.hx,y:p.hy};
 v.travel=Math.max(v.travel,Math.hypot((v.ox-p.u)*.64,v.oy-p.w));
 if(a.i===1){
  for(const b of a.items)if(b.hit==null&&dist(b,v.pos,q)<(a.tries>1?1.34:.84))hit(s,b)
 }else if(a.i===2){
  const b=a.items[0];
  if(!v.hold&&dist(b,v.pos,q)<1.12){v.hold=true;v.grabY=b.y;s.emit('thread',{x:b.x,z:1})}
  if(v.hold){
   b.x=q.x;b.y=q.y;
   if(sep(q,{x:0,y:2.06})<1.23||q.y<v.grabY-.84)hit(s,b)
  }
 }
 v.pos=q
}
export function beginHeist(s,p){
 if(s.revive)return;
 const a=s.trip;
 if(!a){
  if(!(p.route>=0&&p.route<=2))return;
  s.queue=[p.route,...[0,1,2].filter(i=>i!==p.route)];
  enter(s,s.queue.shift());return
 }
 if(a.done||a.cliff||a.throw)return;
 a.tries++;
 s.aim={ox:p.u,oy:p.w,height:p.hy,pos:{x:p.hx,y:p.hy},travel:0,charge:0};
 sweep(s,p)
}
export function moveHeist(s,p){sweep(s,p)}
export function releaseHeist(s,p){
 const a=s.trip,v=s.aim;
 if(!a||!v)return;
 sweep(s,p);
 if(!a.done&&!a.cliff){
  if(!a.i)throwShield(s,v.pos);
  if(a.i===1&&a.tries>=2){
   const b=a.items.filter(b=>b.hit==null).sort((x,y)=>sep(x,v.pos)-sep(y,v.pos))[0];
   if(b)hit(s,b)
  }
  if(a.i===2){
   const close=v.hold&&v.pos.y<v.grabY-.19;
   if(close||a.tries>=2)hit(s,a.items[0]);
   else if(v.hold)a.pulse=a.age
  }
 }
 s.aim=null
}
export function advanceHeist(s,dt){
 if(s.revive){
  const before=s.revive;s.revive+=dt;
  if(s.revive>=1.14&&before<1.14)s.emit('undo',{x:0,z:0});
  if(s.revive>=1.95){s.round(0);s.emit('change',{x:0,z:0})}
  return
 }
 const a=s.trip;
 if(!a)return;
 a.age+=dt;
 if(!s.aim?.hold)layout(a);
 if(a.pulse!=null&&a.age-a.pulse>.56&&!s.aim&&a.last<0)hit(s,a.items[0]);
 if(a.throw){
  const q=a.throw,t=a.age-q.at;
  if(q.count<q.chain.length&&t>=.23+.168*q.count)hit(s,a.items[q.chain[q.count++]]);
  if(t>.52+.168*Math.max(0,q.chain.length-1))a.throw=null
 }
 if(a.i===1&&s.aim&&!a.done){
  for(const b of a.items)if(b.hit==null&&sep(b,s.aim.pos)<.82)hit(s,b)
 }
 // A successful partial strike lets the partner recover stragglers.
 if(a.i!==2&&!a.done&&a.last>=0&&a.age-a.last>1.09&&!a.throw){
  hit(s,a.items.find(b=>b.hit==null))
 }
 if(a.cliff&&!a.done&&a.age-a.cliff>1.26){take(s,5);a.done=a.age}
 if(a.done!=null&&a.age>Math.max(a.done+(a.i===2?.79:.72),a.i===0?1.92:1.56)){
  s.aim=null;
  if(s.queue.length)enter(s,s.queue.shift());
  else{s.trip=null;s.revive=.001;s.emit('align',{x:0,z:0})}
 }
}
