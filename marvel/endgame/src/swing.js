// Coordinates are metres from the takeoff point. Y is the hero's centre of mass.
// Barriers and the renderer use the same volumes, including the moving aircraft.
export const length=468;
const layout=[
 [34,'low'],[62,'left'],[96,'high'],[121,'right'],[149,'low'],
 [181,'jet',-1],[217,'left'],[239,'high'],[259,'low'],[289,'right'],
 [322,'jet',1],[349,'low'],[370,'high'],[396,'left'],[417,'right'],[443,'low']
];
const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
export function startRun(){
 return {x:0,y:1.08,vx:0,vy:0,v:9,rope:null,last:-3,all:0,clear:0,boost:0,roll:0,
  obstacles:layout.map(([at,type,side=0])=>({at,type,side,done:false,hit:false}))}
}
export function zone(o,dist){
 const side=o.type==='left'?-1:o.type==='right'?1:0;
 if(side){
  // Damaged pylons near the end topple inward over their last 23 metres.
  const fall=o.at>285?limit(1-(o.at-dist)/23,0,1):1;
  return {x:side*(3+3.3*(1-fall)),y:5,w:4.18,h:5.8}
 }
 if(o.type==='jet')return {x:limit((o.at-dist)*.159,-3,3)*o.side,y:4.25,w:2.85,h:2.23};
 if(o.type==='high')return {x:0,y:6.05,w:6.8,h:1.77};
 return {x:0,y:1.46,w:6.8,h:o.at>300?2.37:1.88}
}
export function latch(s,p){
 const r=s.swing;
 if(r.rope||s.t-r.last<.09)return;
 const side=p.u<.5?-1:1;
 r.rope={x:side*6.85,y:13.5,at:s.dist+8.8,side,since:s.t};
 r.all++;s.emit('thread',{x:side*4,z:-8})
}
export function launch(s){
 const r=s.swing;
 if(!r.rope)return;
 if(s.t-r.rope.since>.26&&r.vy>2){
  r.roll=.63;r.boost=.82;r.vy=Math.min(9.75,r.vy+1.35);
  s.emit('launch',{x:r.x,z:0})
 }
 r.rope=null;r.last=s.t
}
export function fly(s,dt){
 const r=s.swing;
 r.roll=Math.max(0,r.roll-dt);r.boost=Math.max(0,r.boost-dt);
 r.v=9.1+2.55*s.dist/length+r.boost*2.94;
 s.dist+=dt*r.v;
 if(r.rope&&s.dist>r.rope.at+3.75)launch(s);
 const a=r.rope;
 if(a){
  // The web pulls toward a fixed point on the tower until trailing behind it.
  const dx=a.x-r.x,dy=a.y-r.y,dz=a.at-s.dist;
  const len=Math.hypot(dx,dy,dz);
  const pull=limit((len-4.3)*4.4,17,48);
  r.vx+=dt*(pull*dx/len-r.vx*2.16);
  r.vy+=dt*pull*dy/len
 }else r.vx*=Math.exp(-dt*1.99);
 r.vx=limit(r.vx,-8.7,8.7);r.vy=limit(r.vy-15.6*dt,-13,9.4);
 r.x+=r.vx*dt;r.y+=r.vy*dt;
 if(Math.abs(r.x)>4.25){r.x=limit(r.x,-4.25,4.25);r.vx*=.24}
 if(r.y<1.08){r.y=1.08;r.vy=0;r.roll=0}
 if(r.y>9.35){r.y=9.35;r.vy=Math.min(0,r.vy)}
 for(const o of r.obstacles){
  if(o.done)continue;
  if(o.type==='jet'&&o.at-s.dist<17&&o.at-s.dist>4&&r.y>6.8&&!r.rope){
   o.done=o.destroyed=true;r.clear++;r.assist=s.t;
   s.hp=Math.min(100,s.hp+11);s.emit('intercept',{x:0,y:4,z:s.dist-o.at});continue
  }
  const d=o.at-s.dist;
  if(d>1.2)break;
  const b=zone(o,s.dist);
  if(Math.abs(r.x-b.x)<b.w+.28&&Math.abs(r.y-b.y)<b.h+.56){
   o.hit=o.done=true;r.hit=s.t;r.reason=o.type;
   r.rope=null;r.boost=r.roll=0;
   s.hurt(21,{x:r.x,y:r.y,z:0});
   if(s.mode==='lost')return
  }else if(d<-.77){
   o.done=true;r.clear++;r.safe=s.t;
   s.emit('evade',{x:r.x,y:r.y,z:0})
  }
 }
 if(s.dist>=length)s.complete()
}
