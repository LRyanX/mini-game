import {populate,touchArena,releaseArena,cancelArena,tickArena} from './arena.js';
import {levels} from './levels.js';
import {setupField,advanceField,resolveField,dragField} from './encounters.js';
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u;
export const pt=(x,y,z=16)=>({x,y,z});
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Interactions use the plane 16 m downrange. Keep perspective when a ship dives.
export function world(x,y,z=16){const k=(z+8.1)/24.1;return pt(x*k,1.46+(y-1.46)*k,z)}
export class Run{
 constructor(emit=()=>{},random=Math.random){
  this.emit=emit;this.random=random;this.index=this.t=this.time=this.faults=this.score=this.bursts=this.saved=this.combo=this.best=0;
  this.lives=4;this.prepare();this.mode='ready'
 }
 get level(){return levels[this.index]}
 get zone(){return this.level.zone}
 get kind(){return this.level.kind}
 get step(){return this.level.step}
 get flying(){return this.kind==='T'}
 get web(){return this.kind==='C'}
 get cycle(){return (this.phase%2.82)/2.82}
 get guard(){return this.kind==='G'}
 get boss(){return this.foes.some(o=>o.type==='core'||o.type==='hull')}
 get final(){return !!this.done&&this.index===levels.length-1}
 get attack(){return this.move?.age??-1}
 get locked(){return !!(this.done||this.move||this.field.shot||this.field.fly||this.field.fire||this.field.strike||this.field.board||this.field.drop||this.field.counter||this.field.return||this.stun>0||this.mode==='hurt')}
 get delay(){return this.final?2.1:this.kind==='S'?1.42:this.move?1.18:.78}
 get speed(){return this.mode==='flight'?this.flying?10:5+this.press*3:0}
 get d(){return this.base+(this.flying?this.phase*10:this.kind==='S'?0:Math.min(32,this.phase*2.42))}
 get point(){return pt(this.x,this.y)}
 get cab(){return pt(3.36*Math.sin(this.phase*.87),-.82)}
 get gate(){return this.gap||pt(0,0,this.base+24)}
 get left(){return this.gate.z-this.d}
 get progress(){return this.done?1:clamp(this.field.progress||this.gain/this.need,0,1)}
 get radius(){return .94+1.45*clamp((this.focus-.16)/.72,0,1)}
 get volley(){return this.move?.split}
 get duration(){return 1}
 get powered(){return this.held}
 get aligned(){return this.foes.some(o=>o.lock)}
 prepare(){
  this.field={};this.base=this.zone===1?14:this.zone===3?118:10+this.index%4*27;
  this.mode='flight';this.done=this.after=this.phase=this.elapsed=this.gain=this.focus=this.press=this.travel=this.sub=0;
  this.flash=this.pulse=this.stun=this.heat=this.burst=this.vx=this.vy=this.x=this.tx=0;
  this.ty=this.y=1.46;this.held=false;this.move=this.gap=this.spark=null;
  this.part=0;this.flank=-1;this.foes=[];this.feedback='';this.need=this.level.n;
  this.plates=this.step==='finish'?3:0;
  this.seed=this.random()*6.28;
  if(this.kind==='A')populate(this);else if(this.web)this.spawn();else setupField(this)
 }
 spawn(){
  if(this.step==='squad')return this.formWing();
  const spots=[[-3.55,3.8],[-1.52,2.1],[1.94,4.45],[3.79,1.82],[.32,-.36]];
  const flip=this.random()<.5?1:-1;
  this.foes=spots.slice(0,this.need).map(([x,y],j)=>({j,x:x*flip,y,hx:x*flip,hy:y,z:17,
   angle:this.seed+j*2.4,age:0,limit:(this.index?8.4:7)+this.random()*2.6+j*.57,dead:false,lock:false}));
  this.position(0)
 }
 formWing(){
  const flip=this.random()>.5?1:-1;
  this.foes=Array.from({length:3},(_,j)=>({j,angle:this.seed+j*1.8,age:0,limit:8+j*.5,flip,lock:false,dead:false}));
  this.position(0)
 }
 position(dt){
  for(const o of this.foes){
   if(o.dead)continue;
   o.age+=dt;
   const a=o.angle+this.phase*(.93+o.j*.09),dive=clamp((o.age/o.limit-.65)/.35,0,1);
   o.x=o.hx+Math.cos(a)*.99;o.y=o.hy+.82*Math.sin(a*1.37)-1.5*dive;
   if(this.step==='swarm'){
    const dir=o.j<2?1:-1;
    o.x=dir*2.71+.65*Math.sin(this.phase+dir)+(o.j%2?1:-1)*(1.67+.67*Math.sin(this.phase*1.6+dir));
    o.y=2.5+dir*1.24*Math.sin(this.phase*1.5)+.54*(o.j%2?1:-1)
   }
   if(this.step==='drift'){
    const angle=this.seed+o.j*1.257+this.phase*.89,r=3.32+1.29*Math.sin(o.j*2.1+this.phase*1.71);
    o.x=r*Math.cos(angle);o.y=1.72+r*.79*Math.sin(angle)
   }
   o.shield=this.step==='mirror'?Math.sin(this.phase*1.86+o.j*1.63+this.seed)>.17:
    this.step==='jam'&&o.j!==4&&!this.foes[4].dead;
   if(this.step==='jam'&&o.j===4){o.y=1.68+Math.sin(a)*1.54;o.x=1.62*Math.sin(a*.81)}
   if(this.step==='squad'){
    o.shield=o.j===2;
    const t=this.phase+this.gain*.12;
    o.x=o.shield?o.flip*(3.3+Math.sin(t*2)):o.flip*(-2.3+Math.sin(t)*.69)+(o.j?1:-1)*(1.45+.91*Math.sin(t*1.6));
    o.y=o.shield?1.68+2.47*Math.cos(t*1.63):2.53+1.56*Math.cos(t*1.24)+.65*o.j
   }
   o.z=17+2.62*Math.sin(a)-8*dive;
   o.danger=dive;
   if(dive>.15&&!o.warned){o.warned=true;this.emit('warning',o.x/5)}
   if(dive>=1){this.fail('A diver broke through');return}
  }
 }
 begin(p){
  if(this.locked||!['flight','ready'].includes(this.mode))return;
  if(this.mode==='ready'){this.mode='flight';this.emit('switch')}
  this.held=true;this.focus=this.travel=0;this.start=p;this.last=p;this.slash=null;
  this.emit('cable',clamp(p.x/6,-1,1));
  if(this.kind==='A')touchArena(this,p,null);
  this.drag(p)
 }
 drag(p){
  if(!this.held||this.locked)return;
  const dx=p.x-this.last.x,dy=p.y-this.last.y,len=dist(this.last,p);
  this.travel+=len;
  // A quick cut hits the first hull crossed, even when events are coalesced.
  if(this.web&&len>.01&&this.focus<.38&&!this.slash&&this.step!=='swarm'){
   let first=Infinity;
   for(const o of this.foes){
    if(o.dead||o.shield&&this.step!=='mirror'&&this.step!=='squad'||this.step==='squad'&&!o.shield)continue;
    const u=clamp(((o.x-this.last.x)*dx+(o.y-this.last.y)*dy)/(len*len),0,1);
    if(u<first&&dist(o,pt(this.last.x+dx*u,this.last.y+dy*u))<1.01){
     this.slash=o;first=u
    }
   }
  }
  const previous=this.last;this.last=p;
  this.tx=clamp(p.x,-5.9,5.9);this.ty=clamp(p.y,-5.3,7.24);
  if(this.kind==='A')touchArena(this,p,previous);else if(!this.web)dragField(this,p);
  else this.sense()
 }
 sense(){
  for(const o of this.foes){
   const caught=this.held&&!o.dead&&!o.shield&&dist(o,{x:this.tx,y:this.ty})<=this.radius;
   if(caught&&!o.lock)this.emit('lock',o.x/6);
   o.lock=caught
  }
 }
 cancel(){
  if(this.kind==='A')cancelArena(this);
  const f=this.field;
  f.grip=null;f.pull=0;
  if(!f.shot){
   f.draw=0;
   if(this.step==='sling'){f.dx=f.target=0;f.dy=1}
  }
  this.held=false;this.focus=0;
  for(const o of this.foes)o.lock=false
 }
 release(){
  if(!this.held||this.locked)return;
  if(this.kind==='A'){releaseArena(this);this.held=false;return}
  if(!this.web){resolveField(this);this.held=false;return}
  this.sense();
  if(this.focus<.38&&this.travel>1.48&&this.slash){
   const hit=this.slash;
   for(const o of this.foes)o.lock=o===hit;
   this.flank=this.tx<this.start.x?-1:1;
   const len=Math.max(.01,dist(this.start,this.last));
   this.launch(pt(hit.x,hit.y),[hit]);
   this.move.cut=pt((this.tx-this.start.x)/len,(this.ty-this.start.y)/len);
   this.emit('dash',hit.x/6);this.held=false;return
  }
  if(this.step==='squad'&&this.foes[0].lock!==this.foes[1].lock)this.foes[0].lock=this.foes[1].lock=false;
  if(this.step==='swarm')for(const o of this.foes)if(!this.foes[o.j^1].lock)o.lock=false;
  const caught=this.foes.filter(o=>o.lock);
  if(!caught.length||this.focus<.2&&this.travel<.42){
   this.miss(caught.length?'Web still forming':this.step==='swarm'?'Twin shield held':this.foes.some(o=>o.shield&&dist(o,this.last)<this.radius)?'Shield repelled the web':'Miss');this.cancel();return
  }
  this.flank=(Math.abs(this.tx-this.start.x)>.6?this.tx-this.start.x:this.tx)<0?-1:1;
  const center=pt(this.tx,this.ty);
  this.launch(center,caught,this.step==='swarm'||this.step==='drift');this.held=false
 }
 launch(center,targets,split=false){
  this.move={age:0,center,captured:targets.map(o=>({...o})),split};
  this.emit('shove',center.x/7)
 }
 impact(){
  const {center,captured,cut}=this.move;
  for(const o of captured)if(this.foes[o.j])this.foes[o.j].dead=true;
  const n=captured.length;
  this.gain+=n;this.bursts++;if(this.step==='finish')this.plates=6;this.emit('impact',center.x/6);
  this.reward(n,this.step==='finish'?'Mothership down!':cut?'Flying kick':n>1?'Web blast × '+n:'Strike');
  if(this.gain>=this.need){this.done=1;this.after=0;return}
  this.spark=center;this.burst=.57;this.move=null;this.stun=.16;this.cancel();
  if(this.step==='squad'&&this.foes.every(o=>o.dead))this.formWing()
 }
 reward(n,msg){
  this.combo+=n;this.best=Math.max(this.best,this.combo);this.score+=n*n*100+this.combo*25;
  this.feedback=msg;this.flash=.58
 }
 miss(text){this.feedback=text;this.flash=.53;this.emit('loose')}
 complete(text){
  this.cancel();this.done=1;this.after=0;this.reward(2,text);this.emit('gate')
 }
 fail(text){
  this.cancel();this.lives--;this.faults++;this.combo=0;this.text=text;this.mode='hurt';this.hurt=0;this.emit('hit')
 }
 retry(){
  if(this.kind==='A'){const beat=this.field.beat;this.prepare();populate(this,beat);return}
  const keep=this.step==='finish'?(this.gain>=4?4:this.gain>=2?2:0):0;
  this.prepare();
  if(keep){this.gain=keep;this.field={};setupField(this)}
 }
 tick(dt){
  this.t+=dt;
  if(['ready','won','lost'].includes(this.mode))return;
  this.time+=dt;
  if(this.mode==='hurt'){
   if((this.hurt+=dt)>.94){if(!this.lives){this.mode='lost';this.emit('lost')}else this.retry()}
   return
  }
  for(const k of ['flash','stun','pulse','burst'])this[k]=Math.max(0,this[k]-dt);
  if(this.done){
   if(this.kind==='A')tickArena(this,dt);
   if(this.move)this.move.age+=dt;
   if((this.after+=dt)>=this.delay){
    if(this.final){this.mode='won';this.emit('win');return}
    if(this.index%4===3)this.lives=Math.min(4,this.lives+1);
    this.index++;this.emit('switch');this.prepare()
   }
   return
  }
  if(this.move){
   const prev=this.move.age;this.move.age+=dt;
   if(prev<.48&&this.move.age>=.48)this.emit('beam',this.move.center.x/7);
   if(this.move.age>=.65)this.impact();
   return
  }
  this.phase+=dt;this.elapsed+=dt;
  if(this.held)this.focus+=dt;
  this.press=mix(this.press,this.held?1:0,1-Math.exp(-13*dt));
  const k=1-Math.exp(-dt*(this.flying?5.9:17));
  const dx=(this.tx-this.x)*k,dy=(this.ty-this.y)*k;
  this.x+=dx;this.y+=dy;this.vx=mix(this.vx,dx/dt,.19);this.vy=mix(this.vy,dy/dt,.19);
  if(this.kind==='A')tickArena(this,dt);
  else if(this.web){this.position(dt);this.sense()}else advanceField(this,dt)
 }
}
