import {mitigate,release} from './tactics.js?en01';
import {Melee} from './melee.js?en01';
import {Land,span,constrain} from './land.js?en01';
import {Vector3} from '../vendor/three.module.js';
export const V=(...a)=>new Vector3(...a),limit=(x,l,h)=>Math.max(l,Math.min(h,x)),sat=x=>limit(x,0,1);
export const P=1,S=2,R=4,T=8,M=16,O=32;
export const gems=[
 [P,'Power',0xb658ff,'Launch enemies and shatter the ground and towers. '],
 [S,'Space',0x249bff,'Draw enemies and debris together, aiming for falling buildings or storms. '],
 [R,'Reality',0xff284a,'Freeze nearby foes and raise the ground. '],
 [T,'Time',0x25f293,'Rebuild towers, reverse shots, and echo damage dealt in stasis. '],
 [M,'Mind',0xffdc38,'Turn an enemy and steal a charged attack. '],
 [O,'Soul',0xff8629,'Link nearby foes to share damage and drain health. ']
];
export const count=n=>gems.filter(([b])=>b&n).length,cost=n=>[0,13,24,37,54,72,94][count(n)];
export const maps=[
 {title:'New York',place:'Manhattan',reserve:[['quill',3.2,-4.6,190,1.2],['drax',-3.6,1.1,249,0]],crew:[['iron',-1.67,-4.33,174,3.89],['doc',1.1,-8.07,212,0],['web',2.47,-.95,152,0]],props:[['bridge',.23,-8.07],['rock',-2.8,-.6],['rock',3.16,1.3],['rock',-1.36,-5.29]],pads:[]},
 {title:'Wakanda',place:'Golden City',reserve:[['wing',-2.96,-4.64,211,1.44],['wong',3.62,-4.82,226,0]],crew:[['cat',-.05,-3.18,210,0],['vision',-1.39,-5.47,188,1.83],['buck',2.25,-2.46,140,0]],props:[['tower',-4.56,-5.4],['tower',4.07,-4.81],['bridge',-.18,-3.18],['rock',-2.35,1.78],['rock',3.29,.12],['rock',-3.88,3.33]],pads:[[0,-5.34,2.13,1.29],[-3.05,-2.92,1.65,.54],[2.11,-2.42,1.43,1.17],[-.61,4.3,1.64,1.73]]},
 {title:'Bifrost',place:'Nine Realms',reserve:[['tree',-2.8,-2.65,262,0],['fox',2.15,-4.9,159,.55]],crew:[['thor',.17,-6.64,294,0],['hulk',-2.55,-.38,283,0],['rhodes',2.21,-2.83,177,1.59]],props:[['tower',-3.52,-3.84],['tower',-2.92,-9.62],['rock',-1.03,-4.66],['rock',2.43,1.46],['rock',-1.56,1.2]],pads:[]}
,
 {title:'Time Rift',place:'Stellar Echo',crew:[['doc',0,-5.42,218,.39],['web',-2.76,-1.44,178,0],['vision',3.05,-.65,202,.78]],reserve:[['iron',-2.5,-4.9,207,1.75],['thor',2.88,-4.56,270,0]],props:[['tower',-3.47,-3.8],['tower',3.28,-3.94],['rock',3.81,2.8],['rock',-2.83,2.56],['rock',-.94,-2.8],['rock',2.58,-2.61]],pads:[[0,-5.41,2.01,2.03],[-3.45,-.43,1.41,1.01],[3.46,-.43,1.41,1.01]]}
];
export const names={tit:'Thanos',tree:'Groot',fox:'Rocket',wing:'Falcon',wong:'Wong',iron:'Iron Man',doc:'Strange',web:'Spider-Man',cat:'Panther',vision:'Vision',rhodes:'Rhodes',buck:'Bucky',thor:'Thor',hulk:'Hulk',quill:'Star-Lord',drax:'Drax',bridge:'Bridge',rock:'Boulder',tower:'Tower',shard:'Shard',crystal:'Crystal',shot:'Bolt'};
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),diff=(a,b)=>a.clone().sub(b);
const near=(a,b)=>diff(a,b).setY(0).normalize();
export const unit=(p)=>p.clone().normalize();
const melee=['hulk','cat','drax','tree'];
const colors={web:0xadeeff,doc:0xff901c,iron:0x36cfff,vision:0xffc441,thor:0x7bdfff,cat:0xe952ff,hulk:0xb3ff55};
const table={rock:[.64,35],bridge:[1.04,61],tower:[.78,50],shard:[.31,15],crystal:[.67,37],shot:[.18,1]};
export class Battle{
 constructor(stage=0,free=false,emit=()=>{}){
  this.land=new Land(stage);this.map={...maps[stage],pads:maps[stage].pads.map(p=>p.slice())};this.plates=this.map.pads.map(p=>({height:p[3],original:p[3],memory:[p[3]]}));this.stage=stage;this.free=free;this.emit=emit;this.bodies=[];this.heroes=[];this.t=0;this.energy=100;this.cool=0;this.gates=null;this.historyClock=0;this.serial=0;this.action=0;this.mode='ready';this.used=0;this.combos=new Set();this.breaks=0;this.teleports=0;this.impacts=0;this.returns=0;this.snared=0;this.well=stage===3?{p:V(1.06,2.35,-1.35),turn:1,force:1}:null;this.reinforced=false;this.nextSky=8;this.sky=null;
  this.melee=new Melee(this);
  this.me=this.add('tit',-.48,4.39,215);
  for(const [kind,x,z] of this.map.props)this.add(kind,x,z);
  this.map.crew.forEach(([id,x,z,hp,fly],i)=>{
   const b=this.add(id,x,z,Math.round(hp*1.45),fly);b.cool=2.65+i*1.85;b.slot=i;b.home=b.p.clone();this.heroes.push(b)
  });
 }
 terrain(x,z,omit){
  let h=this.land.height(x,z);
  for(const [a,b,r,y] of this.map.pads)if(Math.hypot(x-a,z-b)<r)h+=y;
  for(const o of this.bodies)if(o!==omit&&o.live&&o.fixed&&!o.rewind&&o.kind==='bridge'&&Math.abs(o.p.x-x)<2.06&&Math.abs(o.p.z-z)<.8)h=Math.max(h,o.p.y+.28);
  return h
 }
 add(kind,x,z,hp=0,fly=0){
  const person=hp>0,[r,max]=person?[kind==='tit'?.83:kind==='hulk'?.77:.546,hp]:table[kind];
  const lift=person?0:kind==='tower'?1.46:kind==='bridge'?1.49:r;
  const p=V(x,this.terrain(x,z)+lift+fly,z);
  const b={id:++this.serial,kind,p,v:V(),r,person,live:true,fly,hp:max,max,born:this.t,deadAt:0,rot:V(),fixed:!person&&['tower','bridge','crystal'].includes(kind),yaw:kind==='tit'?Math.PI:0,
   team:person&&kind!=='tit'?1:0,cool:0,warning:0,hit:0,stun:0,confuse:0,bond:0,frozen:0,gate:0,cast:0,hot:0,trail:[],rewind:null,spin:0,shot:kind==='shot',lock:0,run:0,contacts:new Set()};
  if(!person&&!b.shot)for(let i=0;i<4;i++)b.trail.push({p:p.clone(),rot:V(),fixed:b.fixed,hp:max});
  this.bodies.push(b);return b
 }
 center(b){return b.p.clone().add(V(0,b.person?b.r*1.83:0,0))}
 side(b){return b.confuse>0?0:b.team}
 opponents(){return this.heroes.filter(b=>b.live)}
 start(){if(this.mode==='ready')this.mode='play'}
 event(type,p,c=0xffdc86,k=1,msg=''){this.emit({type,p:p.clone(),c,k,msg})}
 text(t,p=this.me.p,c=0xffe699){this.event('text',p,c,1,t)}
 damage(b,n,source,indirect=false){
  if(!b.live||b.shot||b.rewind)return;
  const enemy=b.person&&b!==this.me;
  if(b===this.me){
   if(this.me.hit>.17||this.free||this.evade>0)return;
   if(this.melee.active)n*=this.energy<20?2.52:.8;
   this.event('hurt',this.center(b),0xff3941,.55)
  }
  if(enemy&&this.melee.active&&!indirect){
   n=mitigate(this,b,n,source);
   if(b.suspend>this.t&&source!=='Echo')b.echo=(b.echo||0)+n*.82
  }
  if(!this.melee.active&&enemy&&!indirect&&(source==='Power'||source==='Melee')){
   if(this.t<b.guard&&!b.frozen&&!b.confuse)n*=.36;
   b.guard=this.t+2.92
  }
  if(!this.melee.active&&enemy&&b.frozen&&!indirect){n*=1.48;b.frozen=0;this.event('break',this.center(b),0xff2747,.75)}
  if(enemy&&!this.melee.active&&b.kind==='vision'&&!b.stun&&this.bodies.some(q=>q.kind==='tower'&&q.fixed&&q.live&&!q.frozen)&&!b.bond)n*=.29;
  n=Math.min(n,b.hp);b.hp=Math.max(0,b.hp-n);b.hit=.31;
  if(b.person)this.event('num',this.center(b),enemy?0xffe1a1:0xff595b,1,'−'+Math.round(n));
  if(b.bond&&!indirect&&b!==this.me){
   if(!b.person)n*=.56;
   const before=this.me.hp;
   if(this.me.live)this.me.hp=Math.min(this.me.max,this.me.hp+Math.min(18,n*(source==='Punch'?.12:.18)));
   if(this.me.hp-before>1)this.event('num',this.center(this.me),0xffb664,1,'+'+Math.round(this.me.hp-before));
   for(const c of this.bodies)if(c!==b&&c.bond&&c.live&&c.person&&c!==this.me)this.damage(c,n*.38,source,true)
  }
  if(!b.hp){
   b.live=false;b.held=false;b.deadAt=this.t;
   if(b.person){
    this.event('down',this.center(b),b===this.me?0xff4949:0xffdb79,1.35);
    if(b===this.me){this.mode='lost';this.reason=source||'Siege'}
    else this.text(names[b.kind]+' out',b.p)
   }else this.fracture(b)
  }
 }
 fracture(b){
  this.breaks++;this.event('break',b.p,b.frozen?0xff254b:0xff9942,b.r*1.18);
  if(b.kind==='shard'||this.bodies.length>100)return;
  for(let j=0;j<(b.r>.7?6:3);j++){
   const a=j*2.39996+b.id,r=this.add('shard',b.p.x,b.p.z);
   r.p.copy(b.p).add(V(.3*Math.cos(a),.12*j,.3*Math.sin(a)));r.v.set(5*Math.cos(a),3+j*.68,5*Math.sin(a)).addScaledVector(b.v,.41);
   r.hot=1.63;r.spin=4+j;r.parent=b.id;r.bond=b.bond;r.seek=b.seek
  }
 }
 aim(b){
  const set=this.side(b)===0?this.heroes.filter(x=>x.live&&this.side(x)===1):[this.me,...this.heroes.filter(x=>x.live&&this.side(x)===0)];
  return set.sort((a,c)=>a.p.distanceToSquared(b.p)-c.p.distanceToSquared(b.p))[0]
 }
 impulse(b,v,heat=1.6){
  b.fixed=false;b.falling=false;b.lunge=0;b.held=false;b.v.copy(v);b.hot=heat;b.spin=b.person?0:Math.min(5,v.length()*.56);b.contacts.clear();
  if(b.person){b.stun=Math.max(b.stun,.53);b.warning=0;b.cool=Math.max(b.cool,1.2)}
 }
 healShot(b){
  b.team=0;b.hot=3;b.contacts.clear();b.ttl=4
 }
 portal(a,z){
  if(a.distanceTo(z)<1.92)a=this.center(this.me).add(V(0,0,-.85));
  if(a.distanceTo(z)<1.92)a=V(z.x>0?-2.7:2.7,1.43,-3.64);
  for(const b of this.bodies)b.inGate=false;
  this.gates={a:a.clone(),z:z.clone(),life:7.5};
  this.event('gate',z,0x269eff,.82)
 }
 transfer(b,a,z){
  const v=b.v.clone(),line=diff(z,a).normalize(),speed=v.length();
  b.inGate=true;b.gate=1.41;b.fixed=false;
  b.p.copy(z).addScaledVector(line,.36);constrain(this.stage,b.p);if(b.person)b.p.y-=.55;
  b.p.y=Math.max(b.p.y,this.terrain(b.p.x,b.p.z,b)+(b.person?.32:b.r));
  if(b.shot){
   this.healShot(b);
   const target=this.aim(b);if(target)v.copy(diff(this.center(target),b.p).normalize()).multiplyScalar(Math.max(7,speed))
  }else if(!b.person&&speed<2)v.copy(line).multiplyScalar(6.5).setY(2);
  this.impulse(b,v);this.teleports++;this.event('warp',b.p,0x55bcff,.44)
 }
 crystallize(b){
  if(b.shot){b.shot=false;b.kind='crystal';b.r=.68;b.hp=b.max=31;b.ttl=0;b.team=0;b.changed=true}
  b.frozen=b.person&&this.melee.active?3.2:5.6;b.lunge=0;b.v.multiplyScalar(.08);b.warning=0;b.hot=0;
  if(!b.person&&b.kind!=='bridge'){b.fixed=true;b.spin=0}
 }
 cast(mask,source,end,target=null,grab=null,building=null){
  if(this.mode!=='play')return false;
  const me=this.me,bill=this.free?0:cost(mask);
  if(!mask)return false;
  if(this.cool>.02||this.energy<bill){this.text(this.energy<bill?'Low energy, objects can still move':'Recharging');return false}
  this.energy-=bill;this.cool=.32;me.cast=.56;this.used|=mask;if(count(mask)>1)this.combos.add(mask);
  me.yaw=Math.atan2(source.x-me.p.x,source.z-me.p.z);
  const a=source.clone(),z=end.clone(),move=a.distanceTo(z)>1.08;
  if(mask&S){this.portal(move?a:this.center(me).add(V(0,0,-2.49)),z)}
  if(this.well){
   if(mask&S)this.well.p.copy(z).setY(1.07);
   if(mask&T){this.well.turn*=-1;this.text(this.well.turn<0?'Reversed · Push':'Restored · Pull',a)}
   if(mask&R)this.well.force=.14;
   if(mask&P)this.well.force=1.72;
  }
  this.land.cast(this,mask,a,building);
  const zones=mask&S?[this.gates.a,this.gates.z]:[a];
  const radius=mask===63?5.27:mask&P?3.06:3.54;
  const pick=[...this.bodies].filter(b=>b!==me&&(b.live||mask&T&&!b.person&&this.t-b.deadAt<4)&&(b===target||b===grab||zones.some(p=>this.center(b).distanceTo(p)<radius+b.r*.4)));
  // The same area used for moving bodies also includes the load-bearing terrain.
  this.map.pads.forEach(([x,z,r,h],i)=>{
   const tile=this.plates[i];
   if(!zones.some(v=>Math.hypot(v.x-x,v.z-z)<r+radius*.52))return;
   if(mask&T){
    tile.height=tile.memory.length?tile.memory[0]:tile.original;tile.memory=[]
   }
   if(mask&P)tile.height=.06;
   if(mask&R)tile.height=mask&P?1.98:2.77;
   if(mask&(R|T|P))this.event('terrain',V(x,h,z),mask&R?0xff2c55:mask&P?0xc375ff:0x21ffae,r)
  });
  if(mask&R&&!pick.some(b=>b.live&&this.center(b).distanceTo(a)<1.12)){
   const newWall=this.add('crystal',a.x,a.z);newWall.p.y=this.terrain(a.x,a.z)+.92;pick.push(newWall)
  }
  if(mask&T&&this.center(me).distanceTo(a)<2.18&&me.trail.length>4){this.dash=null;this.reverse(me)}
  if(mask&O)for(const b of pick)b.bond=8.6;
  for(const b of pick){
   if(b.rewind){if(mask&~T)b.queued={mask:(b.queued?.mask||0)|(mask&~T),a:a.clone(),z:z.clone()};continue}
   if(mask&T&&b.trail.length>3){this.reverse(b);b.queued={mask:mask&~T,a:a.clone(),z:z.clone()};continue}
   if(b.live)this.apply(b,mask,a,z)
  }
  for(const point of zones)this.event('pulse',point,mask,count(mask));
  if(!pick.length&&mask&M)this.text('No targets nearby',a);
  if(!pick.length&&mask&O&&!(mask&M))this.text('No souls nearby',a);
  return true
 }
 apply(b,mask,a,z){
  if(!b.live||b===this.me)return;
  const c=this.center(b),radial=near(c,a);
  if(mask&O)b.bond=8.6;
  if(mask&M){
   if(b.person){b.confuse=5.9;b.cool=.32;b.warning=0;b.lunge=0}
   else{b.seek=6;if(b.shot)this.healShot(b)}
  }
  if(mask&R)this.crystallize(b);
  if(mask&S&&this.gates&&c.distanceTo(this.gates.a)<1.83+b.r)this.transfer(b,this.gates.a,this.gates.z);
  if(mask&P){
   const direct=c.distanceTo(a)<1.28+b.r;
   if(b.shot){this.healShot(b);b.v.multiplyScalar(-1.28);b.seek=2;return}
   const dir=a.distanceTo(z)>1.08?near(z,a):radial;
   if(dir.lengthSq()<.1)dir.copy(near(c,this.me.p));
   this.impulse(b,dir.multiplyScalar(b.person?4.96:8.31).setY(b.person?4.53:6.29));
   this.damage(b,b.person?(direct?27:18):b.kind==='shard'?9:direct?58:24,'Power')
  }else if(mask&M&&!b.person&&!b.fixed&&!b.shot){
   b.hot=2.3;b.v.y+=3.3
  }
 }
 reverse(b){
  if(b.rewind)return;
  b.rewind={from:b.p.clone(),left:b.trail.length};b.live=true;b.deadAt=0;b.warning=0;b.contacts.clear();
  if(b.shot)this.healShot(b);
  if(!b.person&&b.hp<=0)b.hp=b.max;
  this.returns++;
  if(b.kind!=='shard')this.event('reverse',b.p,0x21ffab,.45)
 }
 rewindBody(b,dt){
  const r=b.rewind;
  r.left-=dt*56;
  const i=Math.max(0,Math.ceil(r.left)-1),frame=b.trail[i];
  b.p.lerpVectors(frame.p,b.trail[i+1]?.p||r.from,sat(r.left-i));b.rot.copy(frame.rot);
  if(!b.person&&(frame.p.distanceToSquared(r.from)>.01||b.shot))this.collideHeroes(b,true);
  if(r.left<=0){
   b.p.copy(frame.p);b.v.set(0,0,0);b.fixed=frame.fixed;b.spin=0;b.hot=0;
   if(!b.person){b.hp=frame.hp;if(b.shot)b.live=false}
   if(b.fixed)for(const c of this.bodies)if(c.parent===b.id){c.live=false;c.deadAt=-99;c.rewind=null}
   b.trail=[];b.rewind=null;
   if(b.queued){const {mask,a,z}=b.queued;b.queued=null;this.apply(b,mask,a,z)}
  }
 }
 throwBody(b,end){
  const a=b.p.clone(),d=diff(end,a),duration=limit(.19+d.length()*.043,.33,.75);
  this.impulse(b,d.divideScalar(duration).add(V(0,9*duration,0)),1.42);
  this.me.cast=.54;this.event('throw',a,0xffc975,.41)
 }
 move(p){
  const m=this.me;if(this.dash||m.rewind)return;
  const to=constrain(this.stage,p.clone());to.y=this.terrain(to.x,to.z);this.dash={from:m.p.clone(),to,age:0,duration:.23+Math.min(.46,to.distanceTo(m.p)*.053)};
  this.evade=.36;m.yaw=Math.atan2(p.x-m.p.x,p.z-m.p.z);this.event('throw',m.p,0xefc880,.56)
 }
 collideHeroes(b,back=false){
  if(b===this.me||!back&&(!b.hot||b.v.length()<2.41))return;
  for(const h of this.heroes){
   if(!h.live||h===b||b.contacts.has(h.id)||h.rewind)continue;
   // A cluster of debris crossing the same hero is one impact, not one hit per triangle.
   if(!b.shot&&h.lock>0&&b.kind!=='bridge'&&!back)continue;
   const p=this.center(h),c=this.center(b);
   if(Math.abs(c.y-p.y)>b.r+1.01||flat(c,p)>b.r+.68)continue;
   b.contacts.add(h.id);this.impacts++;h.lock=.37;
   const force=b.shot?19:b.kind==='shard'?6:back?19:b.kind==='bridge'?38:this.t-b.punched<.98?8:24;
   this.damage(h,back&&b.shot?38:force,back&&b.shot?'Backlash':'Collision');h.stun=.49;h.warning=0;h.cool=Math.max(.83,h.cool);
   h.v.addScaledVector(near(h.p,b.p),2.87);h.v.y=2.94;
   this.event('hit',p,back?0x30ffad:0xffb25a,.56);
   if(b.shot){b.live=false;b.deadAt=this.t;break}
  }
 }
 tick(dt){
  if(this.mode!=='play')return;
  if(this.melee.stop>0){this.melee.stop-=dt;return}
  this.land.tick(this,dt);this.t+=dt;this.energy=Math.min(100,this.energy+dt*5.45);this.cool=Math.max(0,this.cool-dt);
  this.evade=Math.max(0,(this.evade||0)-dt);this.snared=Math.max(0,this.snared-dt);
  if(this.gates&&(this.gates.life-=dt)<=0)this.gates=null;
  const me=this.me;
  this.melee.tick(dt);
  if(this.well)this.well.force+=(1-this.well.force)*dt*.53;
  if(this.stage!==1&&this.t>=this.nextSky&&this.bodies.length<70){
   const at=me.p.clone();at.y=this.terrain(at.x,at.z)+.1;
   this.sky={p:at,t:2.15};this.nextSky=this.t+(this.stage===2?this.reinforced?4:6:10)
  }
  if(this.sky&&(this.sky.t-=dt)<=0){
   const p=this.sky.p;this.sky=null;
   if(this.stage===2){
    this.event('strike',p,0x98faff,1);
    for(const b of [...this.bodies])if(b.live&&flat(p,b.p)<2.06&&b.kind!=='thor')this.damage(b,b===me?21:48,'Storm')
   }else{
    const rock=this.add('rock',p.x,p.z);rock.p.y+=5.5;rock.v.y=-4;rock.hot=2;rock.falling=true;
   }
  }
  if(this.dash){
   const d=this.dash;d.age+=dt*(this.snared?.46:1);const f=sat(d.age/d.duration);
   me.p.lerpVectors(d.from,d.to,f);me.p.y+=Math.sin(Math.PI*f)*1.69;
   if(f>=1){
    this.dash=null;
    if(this.gates&&!me.gate){
     const {a,z}=this.gates,c=this.center(me);
     if(c.distanceTo(a)<1.76)this.transfer(me,a,z);else if(c.distanceTo(z)<1.76)this.transfer(me,z,a)
    }
    this.event('hit',me.p,0xffce74,.56);
    for(const h of this.heroes)if(h.live&&flat(h.p,me.p)<2.42&&Math.abs(h.p.y-me.p.y)<2.49){
     this.damage(h,16,'Melee');this.impulse(h,near(h.p,me.p).multiplyScalar(4.7).setY(4.2))
    }
   }
  }
  this.historyClock+=dt;const record=this.historyClock>=.0625;if(record)this.historyClock-=.0625;
  this.map.pads.forEach((pad,i)=>{
   const tile=this.plates[i];
   if(record){tile.memory.push(pad[3]);if(tile.memory.length>66)tile.memory.shift()}
   const delta=limit(tile.height-pad[3],-dt*4.8,dt*5.7);
   if(!delta)return;
   pad[3]+=delta;
   for(const b of this.bodies)if(b.live&&b.fixed&&!b.rewind&&Math.hypot(b.p.x-pad[0],b.p.z-pad[1])<pad[2])b.p.y+=delta
  });
  for(const b of this.bodies){
   if(!b.live)continue;
   for(const k of ['gate','hit','hot','cast','stun','lock','bond','confuse','frozen','seek'])if(b[k]>0)b[k]=Math.max(0,b[k]-dt);
   if(b.strain&&b.stun<=0&&!b.frozen&&!(b.suspend>this.t))b.strain=Math.max(0,b.strain-dt*3.3);
   if(b.echo&&!(b.suspend>this.t)){
    const n=b.echo;b.echo=0;
    this.event('echo',this.center(b),0x35ffa8,.82);this.damage(b,n,'Echo');
    if(!b.live)continue
   }
   if(b.rewind){this.rewindBody(b,dt);continue}
   if(record){b.trail.push({p:b.p.clone(),rot:b.rot.clone(),fixed:b.fixed,hp:b.hp});if(b.trail.length>66)b.trail.shift()}
   if(b.held||b===me&&(this.dash||this.melee.action)||b.suspend>this.t)continue;
   if(b.person&&b!==me&&!b.lunge)this.brain(b,dt);
   if(b.lunge>0){
    b.lunge=Math.max(0,b.lunge-dt);
    const a=this.aim(b);
    if(a&&this.center(a).distanceTo(this.center(b))<1.94){
     this.damage(a,b.kind==='hulk'?22:15,b.kind);b.lunge=0;b.v.multiplyScalar(-.31)
    }
   }
   if(this.gates&&!b.gate&&!b.fixed&&!b.inGate&&(b!==me||this.dash)){
    const {a,z}=this.gates,c=this.center(b);
    if(c.distanceTo(a)<1.16+b.r*.4)this.transfer(b,a,z);
    else if(c.distanceTo(z)<1.16+b.r*.4)this.transfer(b,z,a)
   }
   if(b.inGate&&(!this.gates||[this.gates.a,this.gates.z].every(p=>p.distanceTo(this.center(b))>1.33+b.r*.4)))b.inGate=false;
   if(!b.live||b.fixed)continue;
   if(this.well&&b!==me&&!b.frozen){
    const g=this.well,d=diff(g.p,b.p),r=Math.max(1,d.length());
    const k=g.turn*g.force*(b.person?5.45:b.shot?11:13)*dt/(r+.9);
    b.v.x+=k*(d.x+d.z*.87);b.v.z+=k*(d.z-d.x*.87);
    if(!b.person&&!b.shot){
     if(b.p.y<1.37&&r<3.6&&g.turn>0)b.v.y+=dt*22;
     if(b.v.length()>3)b.hot=Math.max(.15,b.hot)
    }
   }
   if(b.seek){
    const h=this.aim(b);
    if(h)b.v.lerp(unit(diff(this.center(h),b.p)).multiplyScalar(10.3),1-Math.exp(-dt*7.3))
   }
   if(b.shot){this.projectile(b,dt);continue}
   const p=b.p;const ground=this.terrain(p.x,p.z,b);
   if(b.person&&b.fly&&!(b.grounded>this.t)&&!b.stun&&!b.frozen){
    const to=ground+b.fly+.26*Math.sin(this.t*2+b.slot);
    b.v.y+=(to-p.y)*dt*32-b.v.y*dt*8.81
   }else b.v.y-=dt*18;
   p.addScaledVector(b.v,dt);
   if(!b.person&&b.spin){b.rot.z+=dt*b.spin;b.rot.x+=dt*b.spin*.47}
   if(!b.lunge)this.collideHeroes(b);
   const bottom=this.terrain(p.x,p.z,b)+(b.person?0:b.r*.81);
   if(b.falling&&b.hot&&this.center(me).distanceTo(b.p)<1.52){this.damage(me,16,'Meteor');b.falling=false}
   if(p.y<bottom){
    if(b.person&&b!==me&&b.v.y< -9&&b.hot&&this.melee.active){
     this.damage(b,21,'Fall');this.event('terrain',p,0xe6b8ff,1.45)
    }
    b.falling=false;
    if(b.v.y< -6&&!b.person){
     this.event('hit',p,0xffb155,b.r*.44);
     if(b.kind==='tower'||b.kind==='bridge')this.damage(b,100,'Drop')
    }
    p.y=bottom;b.v.y=b.v.y< -3.2&&!b.person?-b.v.y*.32:0;b.spin*=.58;
    b.v.x*=Math.exp(-dt*5.27);b.v.z*=Math.exp(-dt*5.27)
   }
   const ox=p.x,oz=p.z;constrain(this.stage,p);
   if(ox!==p.x)b.v.x*=-.55;if(oz!==p.z)b.v.z*=-.55;
   if(b.person){
    const wall=this.land.wall(this.center(b),.18);
    if(wall&&!wall.speed&&!wall.fraction&&b!==me&&b.hot&&b.v.x*wall.dir<-3.2){
     this.land.cast(this,1,wall.p,wall);this.damage(b,25,'Wall');b.v.x*=-.5
    }
    if(wall&&wall.fraction<.1)p.x=wall.p.x+wall.dir*(wall.width*.5+.34)
   }
   if(b.person){
    b.v.x*=Math.exp(-dt*2.16);b.v.z*=Math.exp(-dt*2.16);
    for(const o of this.bodies){
     if(o===b||!o.live||!o.fixed||o.kind==='bridge'||Math.abs(o.p.y-p.y-1)>1.64)continue;
     const q=flat(p,o.p),r=o.r+b.r*.72;
     if(q<r&&q>.01)p.addScaledVector(near(p,o.p),r-q)
    }
   }
   if(b.kind==='shard'&&this.t-b.born>8){b.live=false;b.deadAt=-99}
  }
  this.bodies=this.bodies.filter(b=>b.live||b.person||this.t-b.deadAt<4);
  if(!this.reinforced&&this.opponents().length<=1&&this.mode==='play'){
   this.reinforced=true;
   for(const [id,x,z,hp,fly] of this.map.reserve){
    const b=this.add(id,x,z,Math.round(hp*1.45),fly);b.slot=this.heroes.length;b.p.y+=2.42;b.cool=2.26+b.slot*.23;
    this.heroes.push(b);this.event('warp',b.p,0x87eeff,.83)
   }
   if(this.stage===0){
    this.text('Meteors');
    for(const [x,z] of [[-1.5,-2],[1.7,.15],[0,3.1]]){
     const r=this.add('rock',x,z);r.p.y=5.3;r.hot=2;r.falling=true
    }
   }else if(this.stage===1){
    this.text('Rift open · Shots pass through');
    this.portal(V(-2,1.27,-3),V(2,1.41,2))
   }else{
    if(this.well){
     this.well.force=2.8;this.well.turn*=-1;
     this.text('Last echo · Gravity reversed');
     for(const x of [-2,2]){const r=this.add('rock',x,1);r.p.y=3.31;r.hot=1.6}
    }else{
    this.text('Groot blocks the field · Storms intensify');
    for(const x of [-1.9,1.9])this.add('tower',x,1)}
   }
  }
  if(!this.opponents().length&&this.mode==='play')this.mode='won'
 }
 brain(b,dt){
  b.run=0;
  if(b.frozen||b.stun||b.hot>.93)return;
  const a=this.aim(b);if(!a)return;
  const p=this.center(a),to=diff(p,this.center(b)),d=to.length();
  b.yaw=Math.atan2(to.x,to.z);
  const slow=melee.includes(b.kind);
  if(b.warning>0){
   b.warning-=dt;
   if(b.warning<=0){
    release(this,b,a);
    b.cast=.52;b.cool=slow?3.1:3.4+b.slot*.21;
    const v=unit(diff(b.target,this.center(b)));
    if(slow){
     this.impulse(b,v.multiplyScalar(13.4).setY(2.17),.78);b.lunge=.64
    }else{
     const spread=['quill','rhodes','fox','iron'].includes(b.kind)?[-.29,0,.29]:[0];
     for(const angle of spread){
     const r=this.add('shot',b.p.x,b.p.z);
     r.p.copy(this.center(b));r.owner=b.kind;r.v.copy(v).applyAxisAngle(V(0,1,0),angle).multiplyScalar(b.kind==='web'?5.61:6.78);
     r.team=this.side(b);r.hot=5;r.ttl=4;r.color=colors[b.kind]||0xff9654;r.contacts.add(b.id);
     if(!angle)this.event('fire',r.p,r.color,.33)
     }
    }
   }
  }else if((b.cool-=dt)<=0&&(!slow||d<5.7)){
   b.warning=b.wind=this.melee.active?(b.kind==='thor'?2.32:1.83):b.kind==='thor'?1.57:1.17;b.target=p.clone();this.event('warn',b.p,colors[b.kind]||0xff6855,.56)
  }else{
   const z=limit(a.p.z-7.84+3.67*Math.cos(this.t*.56+b.slot*2.82),-11.7,3.5);
   const [mid,r]=span(this.stage,z);
   const orbit=slow?a.p:V(mid+(r-1.22)*Math.sin(this.t*.43+b.slot*2.4+this.stage),0,z);
   const n=near(orbit,b.p);
   if(flat(orbit,b.p)>.28){b.v.addScaledVector(n,dt*(slow?13:7.61));b.run=.71}
  }
 }
 projectile(b,dt){
  b.p.addScaledVector(b.v,dt);b.ttl-=dt;
  if(b.ttl<0||b.p.length()>24){b.live=false;b.deadAt=-99;return}
  if(this.land.wall(b.p)){this.event('block',b.p,0xffbf65,.42);b.live=false;b.deadAt=this.t;return}
  if(b.p.y<this.terrain(b.p.x,b.p.z)&&!this.bodies.some(o=>o.live&&o.kind==='bridge'&&Math.abs(o.p.x-b.p.x)<2.13&&Math.abs(o.p.z-b.p.z)<.85)){
   this.event('block',b.p,0xffb059,.43);b.live=false;b.deadAt=this.t;return
  }
  for(const o of this.bodies){
   if(o.person||o.shot||!o.live||o.held&&o.kind==='shard'||o===b||o.kind==='shard')continue;
   const rel=diff(b.p,o.p);
   const inside=o.kind==='bridge'?Math.abs(rel.x)<2.12&&Math.abs(rel.z)<.84&&Math.abs(rel.y)<.53:
    Math.hypot(rel.x,rel.z)<o.r+.16&&Math.abs(rel.y)<(o.kind==='tower'?1.57:o.r+.35);
   if(!inside)continue;
   this.damage(o,19,'Shot');this.event('block',b.p,0xffc174,.66);b.live=false;b.deadAt=this.t;return
  }
  if(b.team===0)this.collideHeroes(b);
  else for(const a of [this.me,...this.heroes.filter(h=>h.confuse>0&&h.live)]){
   if(b.p.distanceTo(this.center(a))>a.r+.48)continue;
   this.damage(a,b.owner==='thor'?24:13,b.owner);
   if(b.owner==='web'&&a===this.me)this.snared=2.63;
   b.live=false;b.deadAt=this.t;break
  }
 }
}
