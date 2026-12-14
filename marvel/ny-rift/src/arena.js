// All positions use the camera's interaction plane. Depth is retained for
// projection, approach speed, blast radius and physical contact.
import {pt,clamp,dist,mix} from './mission.js';
const sat=x=>clamp(x,0,1);
const alive=s=>s.foes.filter(o=>!o.dead);
import {configure,windup,weakness,tickBolts,links,split} from './threats.js';
export function populate(s,checkpoint=0){
 const beats=s.level.beats;
 const count=(sum,b)=>sum+b.length;
 s.need=beats.reduce(count,0);
 s.gain=beats.slice(0,checkpoint).reduce(count,0);
 s.field={mode:'arena',beat:checkpoint,events:[],effects:[],streak:0,charge:0,chain:0,clock:0};
 deploy(s)
}
function deploy(s){
 const f=s.field;
 f.clock=0;f.next=0;f.bolts=[];f.cuts=[];f.safe=0;f.parry=null;f.grip=null;f.target=null;f.paths=[];f.shake=0;
 const flip=s.index===2?1:s.random()<.5?1:-1;
 s.foes=s.level.beats[f.beat].map(([type,x,y,z,style],j)=>{
  const o={j,type,x:x*flip,y,z,hx:x*flip,hy:y,hz:z,style,angle:s.seed+j*2.4,vx:0,vy:0};
  configure(o);
  if(s.index===2)o.limit+=4;
  if(style==='strike')o.limit=3.22+j*.41;
  return o
 });
 s.emit('cable',s.foes[0].x/6);position(s,0)
}
function position(s,dt){
 const f=s.field;
 links(s);
 const magnet=alive(s).find(o=>o.type==='siphon'&&!o.open&&!o.shield);
 for(const o of alive(s)){
  const attached=s.held&&f.grip===o;
  o.open=Math.max(0,o.open-dt);o.air=Math.max(0,o.air-dt);
  o.block=Math.max(0,(o.block||0)-dt);
  o.stress=Math.max(0,o.stress-dt*3);
  windup(s,o,dt,attached);
  if(s.mode!=='flight')return;
  const a=o.angle+f.clock*(o.type==='dart'?1.71:.9);
  let x=o.hx+(o.fixed?.14:.54)*Math.sin(a),y=o.hy+.36*Math.cos(1.23*a),z=o.hz+1.24*Math.sin(a);
  if(o.style==='cross')x=o.hx*Math.cos(f.clock*.86);
  if(o.style==='dive'){y+=1.44*Math.sin(a);z+=5*Math.cos(a)}
  if(o.style==='wheel'){x=o.hx*Math.cos(f.clock*.6)-(o.hy-2)*Math.sin(f.clock*.6);y=2+o.hx*Math.sin(f.clock*.6)+(o.hy-2)*Math.cos(f.clock*.6)}
  if(o.style==='rush')z+=6*Math.sin(f.clock*1.13+o.j);
  const u=o.danger;
  if(o.attack==='dive'){x*=1-.56*u;y=mix(y,-1.8,u*u);z=mix(z,4,u*u)}
  if(o.attack==='ram'){x=mix(x,-1.43*Math.sign(x),u**3);y=mix(y,-1.7,u*u);z=mix(z,5,u**3)}
  if(o.attack==='punch'){x*=1-.53*u**3;y+=1.36*Math.sin(u*3.14)-2.92*u**3;z=mix(z,5,u**3)}
  if(o.attack==='fence'){y=mix(y,-1.47,u*u);z=mix(z,6,u*u)}
  if(o.type==='mine')z-=u*4;

  if(magnet&&!o.fixed&&o!==magnet&&!o.air){
   const pull=.39*magnet.danger;
   x=mix(x,magnet.x,pull);y=mix(y,magnet.y,pull);z=mix(z,magnet.z,pull)
  }
  if(o.air){y=o.lift+.6*Math.sin(o.air*2);z=12}
  if(attached){
   const k=o.type==='siphon'?.29:o.type==='claw'?.56:o.type==='hull'?.45:o.fixed?.16:.9;
   x=mix(x,s.tx,k);y=mix(y,s.ty+.37,k);z=mix(z,8,k);
  }
  o.vx*=Math.exp(-8*dt);o.vy*=Math.exp(-8*dt);
  const follow=dt?1-Math.exp(-dt*(attached?26:8)):1;
  o.x=mix(o.x,clamp(x+o.vx,-4.83,4.83),follow);
  o.y=mix(o.y,clamp(y+o.vy,-2.4,5.85),follow);
  o.z=mix(o.z,z+Math.max(0,.55-f.clock)**2*34,follow)
 }
}
function segment(a,b,p){
 const x=b.x-a.x,y=b.y-a.y,t=sat(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1));
 return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)
}
function aim(s){
 const f=s.field,d=dist(s.start,s.last),x=(s.last.x-s.start.x)/(d||1),y=(s.last.y-s.start.y)/(d||1);
 let best=Infinity,target=null;
 const g=f.grip;
 for(const o of alive(s)){
  if(o===g)continue;
  const dx=o.x-s.start.x,dy=o.y-s.start.y,range=Math.hypot(dx,dy);
  const align=(dx*x+dy*y)/(range||1),near=dist(o,s.last);
  if(d>.51&&(near<o.r+1.05||align>.79)){
   const score=near*(1.05-align)+.27*near;
   if(score<best){best=score;target=o}
  }
 }
 if(!g&&f.paths.length)target=f.paths.at(-1);
 if(target!==f.target&&target)s.emit('lock',target.x/6);
 f.target=target;
 f.pull=d;f.dx=x;f.dy=y;
 for(const o of s.foes)o.lock=!o.dead&&(o===g||o===target||f.paths.includes(o))
}
function crosses(a,b,c,d){
 const orient=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 return orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0
}
export function touchArena(s,p,previous){
 const f=s.field;
 if(!previous){
  f.paths=[];f.cuts=[];f.parry=f.bolts.find(b=>!b.done&&dist(b,p)<=b.r+.31);
  f.grip=f.parry?null:alive(s).filter(o=>dist(p,o)<o.r+.35).sort((a,b)=>dist(p,a)-dist(p,b))[0]||null;
  if(f.grip||f.parry)s.emit('lock',p.x/6)
 }else if(!f.grip&&!f.parry){
  const bolt=f.bolts.find(b=>!b.done&&segment(previous,p,b)<b.r+.22);
  if(bolt){f.parry=bolt;s.emit('power',bolt.x/6)}
  for(const wire of f.links)if(!f.cuts.some(w=>w.to===wire.to)&&crosses(previous,p,wire.from,wire.to)){
   f.cuts.push(wire);s.emit('lock',wire.to.x/6)
  }
  for(const o of alive(s))if(segment(previous,p,o)<o.r+.18&&!f.paths.includes(o)){
   f.paths.push(o);s.emit('lock',o.x/6)
  }
 }
 aim(s)
}
export function cancelArena(s){
 const f=s.field;f.parry=null;f.cuts=[];f.grip=f.target=null;f.paths=[];f.pull=0;
 for(const o of s.foes)o.lock=false
}
export function releaseArena(s){
 const f=s.field,g=f.grip,t=f.target;
 const moving=f.pull>.58||s.travel>.95;
 const gather=!moving&&s.focus>.32&&g;
 const bolt=f.parry,cut=[];
 const target=g||t||f.cuts[0]?.from||(bolt&&s.foes[bolt.owner]);
 if(!target||!moving&&!gather){
  s.miss(target?'Grab and fling':'Start on a drone');cancelArena(s);return
 }
 const victims=new Map();
 const strike=(o,n)=>{if(o&&!o.dead)victims.set(o,Math.max(n,victims.get(o)||0))};
 let kind,end=t||target;
 if(bolt){
  kind='reflect';bolt.done=true;
  const owner=s.foes[bolt.owner];
  end=owner&&!owner.dead?owner:t||alive(s)[0];
  if(!end){cancelArena(s);return}
  strike(end,bolt.heavy?5:3);
 }else if(!g&&f.cuts.length){
  kind='sever';end=f.cuts[0].from;
  for(const w of f.cuts){
   cut.push(w.from,w.to);strike(w.from,2);
   strike(w.to,w.type==='fence'?3:1)
  }
  for(const o of f.paths)strike(o,1)
 }else if(!g){
  kind='dash';
  const path=f.paths.length?f.paths:[t];
  path.forEach(o=>strike(o,o.air||o.open?3:1));
  end=path.at(-1)
 }else if(g.type==='siphon'&&f.pull>1.63){
  kind='escape';end=g;strike(g,2);
  for(const o of alive(s))if(o!==g&&dist(o,g)<3.65)strike(o,2)
 }else if(g.type==='hull'&&moving&&f.dx*g.hx>.6){
  kind='peel';end=g;strike(g,2)
 }else if(g.type==='prism'&&moving){
  kind='redirect';end=t||g;strike(g,2);strike(t,3)
 }else if(g.type==='brood'&&(gather||f.dy<-.61)){
  kind='bind';end=g;strike(g,2)
 }else if(gather){
  kind='web';end=g;
  for(const o of alive(s))if(dist(o,g)<3.15)strike(o,1)
 }else if(g.type==='claw'&&t){
  kind='counter';strike(g,3);strike(t,3)
 }else if(g.fixed){
  kind='rip';end=g;strike(g,g.open?3:2)
 }else if(t){
  kind='throw';strike(g,2);strike(t,2)
 }else if(f.dy>.54){
  kind='lift';strike(g,1)
 }else{
  kind='slam';strike(g,2);
  for(const o of alive(s))if(dist(o,g)<2.65&&Math.abs(o.z-g.z)<8)strike(o,1)
 }
 if(g?.danger>.28||t?.danger>.28){
  for(const [o,n] of victims)strike(o,n+2)
 }
 const side=['dash','sever','reflect'].includes(kind)?'iron':'web';
 const follow=f.chain>0&&f.lastSide!==side;
 const duo=follow&&f.charge>=1;
 const event={kind,side,duo,follow,cut,bolt,from:{...s.start},end:pt(end.x,end.y,end.z),
  target:end,grip:g,dx:f.dx,dy:f.dy,victims:[...victims],age:0,hit:false};
 if(duo)for(const o of alive(s))if(dist(o,end)<4.25)strike(o,3);
 event.victims=[...victims];
 f.events.push(event);s.emit(kind==='dash'?'dash':'shove',end.x/6);
 cancelArena(s)
}
const names={escape:'Gravity backlash',bind:'Nest sealed',peel:'Hull Breach',redirect:'Ricochet',sever:'Link severed',reflect:'Shell returned',counter:'Counterpunch',throw:'Web collision',web:'Web blast',dash:'Jet punch',lift:'Uppercut',slam:'Gravity slam',rip:'Armor ripped'};
function impact(s,e){
 const f=s.field;
 const hits=new Map(e.victims.filter(([o])=>!o.dead));
 if(!hits.size)return;
 const explosive=new Set();
 if(e.kind==='sever')for(const o of e.cut)o.severed=true;
 for(const [o] of hits){
  if(o.type==='twin'&&e.kind==='throw'&&e.grip?.type==='twin'&&e.target?.type==='twin')
   for(const twin of alive(s))if(twin.type==='twin'){twin.severed=true;hits.set(twin,3)}
  if(o.type==='mine'){
   const origin=e.grip===o?e.end:o;
   for(const v of alive(s))if(dist(origin,v)<4.45&&Math.abs(origin.z-v.z)<10){hits.set(v,3);explosive.add(v)}
  }
 }
 let kills=0,landed=0,reason='',special='';
 for(const [o,amount] of hits){
  links(s);
  const [n,label]=weakness(o,e,amount,explosive.has(o));
  if(!n){
   reason=label;o.block=.44;continue
  }
  landed++;
  if(label)special=label;
  if(o.type==='warden')o.ice=!o.ice;
  if(o.type==='guard'||o.type==='frost')o.cracked=true;
  o.hp=Math.max(0,o.hp-n);o.stress=1;o.age=o.danger=0;o.warning=false;
  o.open=o.type==='warden'?0:e.kind==='dash'?.8:2.45;
  o.vx=e.dx*1.46;o.vy=e.dy*1.34;
  if(e.kind==='lift'){o.air=2.34;o.lift=Math.min(o.y+2,5)}
  if(o.hp===0){
   o.dead=true;kills++;s.gain++;
   if(o.type==='brood'&&e.kind!=='bind'&&!explosive.has(o))split(s,o);
  }
  const at=e.kind==='throw'&&o===e.grip?e.end:o;
  f.effects.push({at:pt(at.x,at.y,at.z),age:0,scale:o.dead?o.fixed?1.5:.83:.43});
 }
 links(s);
 if(!landed){
  f.advice=reason;f.notice=1.3;
  s.miss(reason||'Blocked');return
 }
 f.advice='';f.notice=0;
 if(e.follow){f.charge=e.duo?0:f.charge+1;s.emit('power',e.end.x/6)}
 f.chain=2.6;f.lastSide=e.side;f.streak++;
 const n=landed;
 f.shake=e.duo?.26:.14;
 s.bursts++;s.pulse=e.duo?.24:.105;
 const title=e.duo?'Twin blast':special?special:e.follow?'Team · '+names[e.kind]:names[e.kind];
 s.reward(n,title+(n>1?' × '+n:''));
 s.emit(kills?'blast':'impact',e.end.x/6);
 if(s.gain===s.need){s.complete(s.step==='finish'?'Ship collapsing':title);return}
 if(!alive(s).length){f.bolts=[];f.next=.44}
}
export function tickArena(s,dt){
 const f=s.field;
 f.clock+=dt;f.chain=Math.max(0,f.chain-dt);f.shake=Math.max(0,f.shake-dt);
 if(!f.chain){f.lastSide=null;f.streak=0}
 for(const v of f.effects)v.age+=dt;
 f.effects=f.effects.filter(v=>v.age<.68);
 for(const e of f.events){
  e.age+=dt;
  if(!s.done&&!e.hit&&e.age>=.18){e.hit=true;impact(s,e)}
 }
 f.events=f.events.filter(e=>e.age<.64);
 if(s.done)return;
 if(f.next>0){
  f.next-=dt;
  if(f.next<=0){s.cancel();f.beat++;deploy(s)}
  return
 }
 tickBolts(s,dt);f.notice=Math.max(0,(f.notice||0)-dt);
 if(f.grip?.dead||f.paths.some(o=>o.dead)){f.paths=f.paths.filter(o=>!o.dead);if(f.grip?.dead)f.grip=null}
 position(s,dt);
 if(s.held)aim(s)
}
