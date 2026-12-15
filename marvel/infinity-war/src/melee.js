import {charging} from './tactics.js?en01';
import {Vector3 as Vec} from '../vendor/three.module.js';
import {constrain} from './land.js?en01';
const clamp=x=>Math.min(1,Math.max(0,x));
const reach={jab:1.67,lift:1.55,hook:1.64,split:1.64,slam:1.6};
const P=1,S=2,R=4,T=8,M=16,O=32;
const motion={[P]:'slam',[S]:'hook',[R]:'split',[T]:'lift',[M]:'jab',[O]:'hook'};
const title={[P]:'Ground slam',[S]:'Vortex',[R]:'Crystal trap',[T]:'Reversal',[M]:'Betrayal',[O]:'Drain'};
const viable=b=>b?.live&&!b.rewind&&!b.held;
export const price=20;
export class Melee{
 constructor(s){
  this.s=s;this.action=this.lock=this.pin=null;
  this.last=-10;this.chain=this.hits=this.stop=this.misses=0;
  this.active=false;this.readyAt={};this.pending=0;this.autoAt=0;
  this.history=[];this.casts=0;this.lastStone=-10;
 }
 begin(){
  this.s.start();this.active=true
 }
 focus(b){
  if(!viable(b)||!b.person||b===this.s.me)return;
  this.pin=this.pin===b?null:b;
  this.begin()
 }
 target(){
  if(viable(this.pin))return this.pin;
  if(viable(this.lock)&&!this.lock.confuse)return this.lock;
  const distance=b=>b.p.distanceTo(this.s.me.p)+(b.confuse?40:0);
  return this.s.opponents().filter(viable).sort((a,b)=>distance(a)-distance(b))[0]
 }
 cooldown(bit){return Math.max(0,(this.readyAt[bit]||0)-this.s.t)}
 use(bit){
  const s=this.s;
  if(!motion[bit]||!['ready','play'].includes(s.mode)||!this.target(bit))return false;
  if(this.cooldown(bit)||this.pending||this.action?.mask&&!this.action.hit)return false;
  if(!s.free&&s.energy<price)return false;
  this.begin();
  if(!s.free)s.energy-=price;
  this.readyAt[bit]=s.t+(s.free?1.1:5);
  this.pending=bit;this.intent=this.target();
  const b=this.intent;
  this.parry=charging(b)&&bit===M;
  if(this.parry){
   b.lunge=b.warning=0;b.stun=1;b.v.multiplyScalar(.1);
   s.event('block',s.center(b),0xffdc38,.7)
  }
  // These defenses take effect immediately even if the fist is still recovering.
  if(bit===T){
   s.evade=1.75;s.snared=0;
   for(const o of s.bodies)if(o.live&&o.shot&&o.team&&o.trail.length>2)s.reverse(o);
   if(s.well)s.well.turn*=-1;
   for(const block of s.land.blocks)if(block.fraction>.08&&block.speed>=0)s.land.cast(s,T,block.p,block);
   s.land.cast(s,T,s.me.p);
   for(const tile of s.plates)tile.height=tile.original
  }
  return true
 }
 dispatch(){
  const s=this.s,mask=this.pending;
  if(!this.active||s.dash||s.me.rewind||(!mask&&s.t<this.autoAt))return;
  const target=mask&&viable(this.intent)?this.intent:this.target();
  if(!target)return;

  const kind=motion[mask]||['jab','split','lift','hook','jab'][this.hits%5];
  this.pending=0;
  const from=s.me.p.clone(),dir=target.p.clone().sub(from).setY(0);
  if(dir.length()<.05)dir.set(Math.sin(s.me.yaw),0,Math.cos(s.me.yaw));
  dir.normalize();
  const dist=target.p.distanceTo(from);
  const wind=(kind==='jab'?.17:kind==='slam'?.28:.23)+Math.min(.41,Math.max(0,dist-2)*.036);
  this.action={parry:mask&&this.parry&&target===this.intent,kind,target,dir,from,age:0,wind,dist,mask,aim:new Vec(),hit:false,element:mask};
  s.me.v.set(0,0,0);s.me.cast=0;
  s.event('rush',from,mask,Math.min(1,dist*.19+.38))
 }
 tick(dt){
  if(!this.action)this.dispatch();
  const a=this.action;if(!a)return;
  const s=this.s,me=s.me,b=a.target;
  if(!a.hit&&!viable(b)){
   this.action=null;
   if(a.mask){this.pending=a.mask;this.intent=null;this.parry=false}
   return
  }
  a.age+=dt;
  if(!a.hit&&viable(b)){
   const u=clamp(a.age/a.wind),k=u*u*(3-2*u);
   const dir=b.p.clone().sub(a.from).setY(0);
   if(!a.flank&&dir.length()>.3)a.dir.lerp(dir.normalize(),.22).normalize();
   const end=b.p.clone().addScaledVector(a.dir,-reach[a.kind]);
   constrain(s.stage,end);
   // Near the edge, step around the opponent instead of backing through a wall.
   if(end.clone().sub(b.p).setY(0).length()<1.27||s.terrain(end.x,end.z)>b.p.y+.34){
    for(const turn of [.5,-.5,1,-1,1.5,-1.5,2]){
     const d=a.dir.clone().applyAxisAngle(new Vec(0,1,0),turn*Math.PI/2);
     const q=b.p.clone().addScaledVector(d,-reach[a.kind]);constrain(s.stage,q);
     if(q.clone().sub(b.p).setY(0).length()>1.45&&s.terrain(q.x,q.z)<=b.p.y+.34){end.copy(q);a.dir.copy(d);a.flank=true;break}
    }
   }
   me.p.lerpVectors(a.from,end,k);
   const arc=a.kind==='hook'?-1:a.kind==='split'?1:0;
   me.p.addScaledVector(new Vec(a.dir.z,0,-a.dir.x),arc*Math.sin(u*Math.PI)*.72);
   constrain(s.stage,me.p);
   me.p.y+=Math.sin(u*Math.PI)*(a.kind==='slam'?1.58:a.kind==='lift'&&a.dist<4?0:Math.min(.85,a.dist*.071));
   const floor=s.terrain(me.p.x,me.p.z);
   me.p.y=Math.max(me.p.y,Math.min(floor,b.p.y+.34),floor*(1-k)+me.p.y*k);
   me.yaw=Math.atan2(a.dir.x,a.dir.z);
   a.aim.copy(b.p).addScaledVector(a.dir,-.23);
   a.aim.y+=b.kind==='fox'?1.13:b.kind==='hulk'||b.kind==='tree'?1.81:1.49;
   if(u===1){
    a.hit=true;a.contact=this.sample?.(a)??a.aim.clone();
    a.gap=a.contact.distanceTo(a.aim);
    if(a.gap<.59)this.impact(a);
    else{this.misses++;if(a.mask){this.pending=a.mask;this.intent=null;this.parry=false}s.event('text',a.aim,0,1,'Miss')}
   }
  }else if(!a.hit||a.age-a.wind>(this.pending?.135:.315)){
   this.action=null;
   this.dispatch()
  }else{
   const r=clamp((a.age-a.wind)/.315);
   if(a.kind==='lift')me.p.y+=dt*3.6*(1-r);
   else if(a.kind==='slam')me.p.y=Math.max(s.terrain(me.p.x,me.p.z),me.p.y-dt*12)
  }
 }
 // Direct scenery interaction costs energy, but never queues a gem or changes focus.
 demolish(block){
  const s=this.s;
  if(!['ready','play'].includes(s.mode)||!s.land.blocks.includes(block)||block.speed||block.fraction||(!s.free&&s.energy<price))return false;
  this.begin();
  if(!s.free)s.energy-=price;
  s.land.cast(s,P,block.p,block);return true
 }
 impact(a){
  const s=this.s,b=a.target,p=a.contact,m=a.mask,t=s.t;
  this.chain=t-this.last<2.1?this.chain+1:1;
  this.last=t;this.lock=b;this.hits++;this.maxGap=Math.max(this.maxGap||0,a.gap);
  this.autoAt=t+(m?.84:1.02);
  b.recoil={t,dir:a.dir.clone(),kind:a.kind};
  if(!m){
   this.stop=.04;s.event('punch',p,0,.56);
   s.damage(b,8,'Punch');
   if(b.live&&b.broken>t&&!charging(b)&&!(b.suspend>t)&&!b.frozen){
    b.v.addScaledVector(a.dir,2.6);
    if(a.kind==='lift'){b.v.y=6.5;b.stun=.38}
   }
   return
  }
  this.casts++;this.lastStone=t;this.lastMask=m;s.used|=m;
  this.history=this.history.filter(x=>t-x.at<=4.5);
  this.history.push({at:t,m});
  const sequence=this.history.reduce((set,x)=>set|x.m,0);
  if(sequence!==m)s.combos.add(sequence);
  const group=s.opponents().filter(o=>viable(o)&&o!==b&&o.p.distanceTo(b.p)<(m===S?14:m===O?7.5:4.7));
  const targets=[b,...group],ground=b.p.clone();
  ground.y=s.terrain(ground.x,ground.z);
  const fall=s.land.blocks.find(o=>o.speed>0&&o.fraction<.89);
  const high=b.p.y-ground.y>1.1,crystal=!!b.frozen,charge=a.parry||charging(b);
  this.name=title[m];this.stop=m===P?.106:.075;
  s.event('punch',p,m,m===P?1.32:1.08,this.name);
  if(m===O){
   for(const o of targets)o.bond=4.65;
   const gain=s.me.live?Math.min(s.me.max-s.me.hp,7+group.length*4):0;
   s.me.hp+=gain;
   if(gain>0)s.event('num',s.center(s.me),0xffb664,1,'+'+Math.round(gain))
  }
  if(m===T){
   for(const o of targets){
    o.suspend=t+2.32;o.warning=o.lunge=0;o.v.multiplyScalar(.1);
    o.echo=0;
   }
  }
  if(m===M){
   b.confuse=4.25;b.warning=b.lunge=0;b.stun=.05;b.cool=.15;
   if(charge){
    const ally=s.aim(b);
    if(ally){
     s.event('betray',s.center(ally),0xffdb30,1);
     s.damage(ally,49,'Backlash')
    }
    s.damage(b,34,'Backlash')
   }
  }
  s.damage(b,({[P]:36,[S]:14,[R]:15,[T]:12,[M]:13,[O]:19})[m],m===P?'Smash':'Stone');
  if(m===S){
   s.snared=0;
   // Falling structures and the eye of a storm make temporary gravity wells.
   const at=fall?new Vec(0,0,fall.p.z):s.sky?.p.clone()||ground;
   at.y=s.terrain(at.x,at.z);
   if(s.well)s.well.p.copy(at).add(new Vec(0,1.1,0));
   s.event('vortex',at,0x4fcfff,1);
   for(const o of targets){
    if(!o.live)continue;
    const d=at.clone().sub(o.p),dist=d.length();
    o.grounded=t+4.2;o.punched=t;
    if(o!==b&&o.frozen)s.damage(o,15,'Collision');
    s.impulse(o,d.multiplyScalar(Math.min(3.75,34/Math.max(1,dist))).setY(Math.min(2,d.y)),.8);
    o.stun=1.15;
    if(dist>1.2)s.event('pull',s.center(o),2,.5)
   }
   for(const o of s.bodies)if(!o.person&&o.live&&!o.fixed&&!o.shot&&!o.rewind&&o.p.distanceTo(at)<8){
    s.impulse(o,s.center(b).sub(o.p).normalize().multiplyScalar(13).setY(2.7),1)
   }
   if(high)s.damage(b,25,'Fall')
  }
  if(m===R){
   for(const o of targets)if(o.live)s.crystallize(o);
   for(const o of s.bodies)if(o.live&&!o.person&&o.p.distanceTo(p)<5.2&&(o.kind==='tower'||o.shot))s.crystallize(o);
   s.land.cast(s,R,ground)
  }
  if(m===P){
   const tower=s.land.blocks.filter(o=>!o.fraction&&!o.speed)
    .sort((u,v)=>u.p.distanceTo(ground)-v.p.distanceTo(ground))[0];
   s.land.cast(s,P,ground,tower?.p.distanceTo(ground)<5.45?tower:null);
   s.map.pads.forEach(([x,z,r],i)=>{if(Math.hypot(x-ground.x,z-ground.z)<r+1.3)s.plates[i].height=.06});
   s.event('crush',ground,1,crystal?1.48:1);
   for(const o of targets){
    if(!o.live)continue;
    const direct=o===b;
    if(!direct)s.damage(o,crystal?33:22,'Shockwave');
    o.punched=t;
    const v=direct?a.dir.clone():o.p.clone().sub(b.p).normalize();
    s.impulse(o,v.multiplyScalar(direct?12:8).setY(direct&&high?-14:4.3),.88)
   }
   for(const o of [...s.bodies])if(o.live&&!o.person&&!o.shot&&!o.rewind&&o.kind!=='shard'&&o.p.distanceTo(p)<5.4){
    const v=o.p.clone().sub(ground).normalize().multiplyScalar(10).setY(5);
    s.impulse(o,v);s.damage(o,o.frozen?110:55,'Shockwave')
   }
  }
 }
}
