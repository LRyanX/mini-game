import {Vector3} from '../vendor/three.module.js';
const v=(...args)=>new Vector3(...args),sat=n=>Math.min(1,Math.max(0,n));
const smooth=n=>sat(n)**2*(3-2*sat(n));
export function span(i,z){
 if(i===2)return [Math.sin((z-4)*.29)*1.5,2.65+1.55*(.5+.5*Math.cos(z*.95))];
 if(i===3)return [Math.cos(z*.52)*1.21,4.55+1.35*Math.sin(z*.9)];
 return [0,i?6.6:5.38]
}
export function constrain(i,p){
 p.z=Math.max(-12.4,Math.min(6.5,p.z));
 const [x,r]=span(i,p.z);p.x=Math.max(x-r,Math.min(x+r,p.x));return p
}
export class Land{
 constructor(i){
  this.i=i;this.revision=0;this.changes=[];this.blocks=[];
  const config=[
   [[-5.36,-5,9,3.48],[5.42,-7.7,11,3.53],[-5.77,-11.4,14,3.85],[6.83,-1.2,10,3.55]],
   [[-5.7,-6.8,7,2.71],[5.27,-8.27,8,2.86]],
   [],[]
  ][i];
  for(const [x,z,n,width] of config){
   const ground=this.base(x,z),step=i?1.11:1.26;
   const block={p:v(x,ground,z),n,width,step,height:n*step,dir:-Math.sign(x),fraction:0,speed:0,pieces:[],hits:new Set()};
   this.blocks.push(block);this.updateFloors(block)
  }
 }
 base(x,z){
  switch(this.i){
   case 0:return smooth((Math.abs(x)-3.38)*7)*.17;
   case 1:return .55*Math.sin(z*.4)+.17*Math.cos(x*.7)+smooth((Math.abs(x+Math.sin(z*.65)*1.7)-1.4)/1.7)*1.66+smooth((-z-3)*.31)*1.6;
   case 2:return 1.65*Math.sin((-z+3)*.24)+.16*Math.cos(x*.71);
   default:return Math.sin(.6*x+.3*z)*1.14+Math.cos(z*.64)*.73+.31*Math.sin(z-x)
  }
 }
 surface(x,z){
  let h=this.base(x,z);
  for(const m of this.changes){
   const d=((x-m.x)**2+(z-m.z)**2)/m.r2;
   if(d<1)h+=m.y*smooth(1-d)
  }
  return h
 }
 height(x,z){
  let h=this.surface(x,z);
  for(const b of this.blocks){
   if(!b.fraction||Math.abs(z-b.p.z)>b.width*.61)continue;
   for(const f of b.pieces)if(f.settled&&Math.abs(x-f.p.x)<b.width*.42)h=Math.max(h,f.p.y+.33)
  }
  return h
 }
 wall(p,r=0){
  return this.blocks.find(b=>b.pieces.some(f=>!f.settled&&Math.abs(p.x-f.p.x)<b.width*.5+r&&Math.abs(p.z-f.p.z)<b.width*.52+r&&Math.abs(p.y-f.p.y)<b.step*.6+r))
 }
 updateFloors(b){
  for(let j=0;j<b.n;j++){
   const f=b.pieces[j]??={p:v()};
   const t=sat((b.fraction-j*.014)/(1-j*.014)),u=t*t;
   const a=u*1.45;
   const x=b.p.x+b.dir*(j+.5)*b.step*Math.sin(a)*.76,z=b.p.z+Math.sin(4*j)*u*.53;
   const floor=this.surface(x,z)+.34+.23*Math.sin(j*4)+j*.037;
   const y=b.p.y+(j+.5)*b.step*Math.cos(a);
   f.p.set(x,Math.max(floor,y-u*1.4),z);f.turn=-b.dir*a*(1-.83*smooth((t-.78)*5));
   f.twist=.18*Math.sin(j*6.93)*u;f.settled=t>.94;f.squash=1-.53*smooth((t-.74)*4)
  }
 }
 cast(s,mask,point,building){
  const power=mask&1,reality=mask&4,time=mask&8;
  if(!power&&!reality&&!time)return;
  const distance=b=>Math.hypot(point.x-b.p.x,point.z-b.p.z);
  for(const b of this.blocks){
   if(b!==building&&distance(b)>2.55)continue;
   if(time&&b.fraction>0&&b.speed>=0){
    b.speed=-.92;b.hits.clear();s.event('reverse',point,0x43ffbe,.89);s.returns++;
   }else if(power&&b.fraction===0&&!b.speed){
    b.speed=.64;b.hits.clear();s.breaks++;s.event('collapse',b.p.clone().add(v(0,3,0)),0xff994d,1.12)
   }
  }
  if(time)for(const m of this.changes)if(Math.hypot(point.x-m.x,point.z-m.z)<4.85)m.to=0;
  if(power||reality){
   const nearby=this.changes.find(m=>Math.hypot(point.x-m.x,point.z-m.z)<1.93);
   const m=nearby||{x:point.x,z:point.z,y:0};
   m.to=reality?(power?1.95:2.74):-1.26;m.r2=reality?10.7:8.1;
   if(!nearby){this.changes.push(m);if(this.changes.length>28)this.changes.shift()}
  }
 }
 tick(s,dt){
  let changed=false;
  for(const m of this.changes)if(m.y!==m.to){
   m.y+=Math.sign(m.to-m.y)*Math.min(dt*5.8,Math.abs(m.to-m.y));changed=true
  }
  if(changed){this.revision++;this.changes=this.changes.filter(m=>m.to||m.y)}
  for(const b of this.blocks){
   if(!b.speed){if(changed&&b.fraction)this.updateFloors(b);continue}
   const prev=b.fraction;b.fraction=sat(b.fraction+b.speed*dt);
   this.updateFloors(b);
   if(b.speed>0&&b.fraction>.25){
    for(const hero of s.opponents()){
     const p=s.center(hero);
     if(b.hits.has(hero.id)||!b.pieces.some(f=>!f.settled&&Math.abs(p.x-f.p.x)<b.width*.61&&Math.abs(p.z-f.p.z)<b.width*.65&&Math.abs(p.y-f.p.y)<1.97))continue;
     b.hits.add(hero.id);s.impacts++;s.damage(hero,72,'Collapse');s.impulse(hero,v(b.dir*5,5,1));s.event('crash',p,0xffb364,1.18)
    }
   }
   if(b.speed>0&&Math.floor(prev*5)!==Math.floor(b.fraction*5)){
    const f=b.pieces[Math.floor(b.n*b.fraction*.91)];
    s.event('break',f.p,0xff9b49,.87);
    if(b.fraction>.98)s.event('crash',f.p,0xff8742,1.5)
    for(let k=0;k<3;k++){
     const o=s.add('shard',f.p.x,f.p.z);o.p.copy(f.p);o.sourceBlock=b;
     s.impulse(o,v(b.dir*(3+k),2.4+k,(k-1)*3.4))
    }
   }
   if(b.fraction===1||!b.fraction){
    b.speed=0;
    if(!b.fraction)for(const o of s.bodies)if(o.sourceBlock===b){o.live=false;o.deadAt=-99}
    s.text(b.fraction?'Tower down · Rubble blocks shots':'Rewind · Rebuilt')
   }
  }
 }
}
