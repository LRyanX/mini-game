import {startRun,fly,launch,latch} from './swing.js';
import {advanceHeist,beginHeist,moveHeist,releaseHeist} from './heist.js';
import {runFilm,muster,steer,clash} from './line.js?en02';
export const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),mix=(a,b,f)=>a+(b-a)*f;
export const names={cap:'Captain America',wing:'Falcon',widow:'Black Widow',hawkeye:'Hawkeye',iron:'Iron Man',cat:'Black Panther',web:'Spider-Man',doc:'Doctor Strange',thor:'Thor',hulk:'Hulk',tit:'Thanos',rhodes:'War Machine'};
export const colors=[0x4aaaff,0xffc43e,0x31ff99,0xff3054,0xb27aff,0xff7419];
export const chapters=[
 ['Thunderstrike','Hold back the army','Hold on a group, then release to strike'],
 ['Avengers Assemble','Break through the enemy line','Slide under a commander to team up'],
 ['Web Run','Carry the Gauntlet through the ruins','Hold left or right to swing. Release to fly'],
 ['The Last Snap','Take back all six Stones','Release when Tony’s fingers meet'],
 ['The Promise','Pass the shield to Falcon','Drag the shield to Sam'],
 ['Time Heist','Travel back and recover the six Stones','Choose a portal'],
 ['Rain of Fire','Reflect the barrage back at the ship','Move the gold portal under falling shells']
];
export class War{
 constructor(emit,start=5){
  this.emit=emit;this.total=0;this.kills=0;this.check=0;this.round(start)
 }
 round(i){
  this.stage=i;this.t=0;this.mode='ready';this.hp=100;this.next=0;this.finish=0;
  this.foes=[];this.attacks=[];this.aim=null;this.cd=0;this.wave=0;this.gates=[];this.startKills=this.kills;
  this.initAct(i);
  if(i===0){this.spawn(0);this.next=4.9}
 }
 initAct(i){
  this.shield={x:0,z:-4};this.shells=[];this.reflected=0;this.trip=null;this.boss=null;this.revive=0;this.found=0;this.handOver=0;this.solo=0;this.hasSnap=false;
  this.threats=[];this.dist=0;
  this.gems=0;this.magnet=null;this.flash=0;this.pop=0;this.surge=0;this.intro=0;
  this.line=i===1?muster():null;
  this.queue=[];this.pickups=[];
  this.swing=i===2?startRun():null;
  if(i===3){this.sucked=0;this.taken=[];this.pinch=0;this.miss=0}
 }
 kill(o,x){
  o.dead=this.t;o.dx=(o.x-x)*1.46+(o.id%2?1:-1)*1.6;this.kills++
 }
 steal(dt){
  // One theft, then let the player physically bring the two fingers together.
  const n=Math.min(6,Math.max(0,Math.floor((this.t-.17)*9)));
  while(this.sucked<n){
   const id=this.sucked++;this.taken.push(this.t);
   this.emit('take',{id,x:0,z:2})
  }
  if(this.sucked===6&&this.aim){
   this.pinch=clamp(Math.hypot((this.aim.u-this.aim.startX)*.62,this.aim.startY-this.aim.w)*5.55);
   if(this.pinch>=.88&&!this.aim.latched){
    this.aim.latched=true;this.emit('click',{x:0})
   }
  }else this.pinch=Math.max(0,this.pinch-dt*5)
 }
 spawn(i){
  const [x,z,n,kind]=[
   [0,-7,10,'swarm'],[-4.9,-13,9,'runner'],[5,-16,8,'swarm'],[0,-13,4,'giant'],
   [-4,-11,6,'air'],[4,-16,9,'runner'],[0,-17,6,'guard']
  ][i];
  for(let j=0;j<n;j++){
   const side=(j%4-1.5)*1.25,depth=Math.floor(j/4)*1.81;
   this.foes.push({id:i*20+j,x:x+side,z:z-depth,y:kind==='air'?3.75:0,kind,hp:kind==='giant'?3:kind==='guard'?2:1,
    speed:kind==='runner'?2.46:kind==='giant'?1.19:1.52,phase:j*1.47,hurt:0})
  }
  this.wave++;this.emit('warn',{x,z})
 }
 duel(dt){
  const b=this.boss;
  if(!b){
   this.boss={x:0,z:-12,age:0,hp:100,stun:0,turn:0};
   this.emit('duel',{x:0,z:-11});return
  }
  b.stun=Math.max(0,b.stun-dt);b.age+=dt;
  const k=b.age%4.42;
  b.x=Math.sin(b.age*1.11)*1.88*(1-b.stun);
  b.z=-8+Math.min(1,b.age/1.3)*2-3*b.stun+4.97*clamp((k-2.2)/.89)*(1-clamp((k-3.18)/1.19));
  b.rush=k>=1.75&&k<3.38;
  if(k>3.1&&b.turn===Math.floor(b.age/4.42)){
   b.turn++;
   if(!b.blocked&&!b.stun)this.hurt(24,b);
   b.blocked=false
  }
  if(b.hp<=0)this.complete()
 }
 rain(dt){
  if(this.aim){
   const q=this.shield,dx=this.aim.x-q.x,dz=this.aim.z-q.z,d=Math.max(.01,Math.hypot(dx,dz));
   q.x+=dx*Math.min(1,dt*16/d);q.z+=dz*Math.min(1,dt*16/d)
  }
  if(this.t>=this.next){
   const phase=this.wave++%8;
   const x=[-2.75,2.78,1.7,-2.44,3,-.43,-2.54,2.46][phase];
   const z=[-3,-6,-1,-7,-2,-5,-.98,-6][phase];
   this.shells.push({x,z,at:this.t+(this.wave<3?3.5:2.68),side:Math.sign(x)});
   this.next=this.t+(this.wave<3?3.88:3.03);
   this.emit('warn',{x,z})
  }
  for(const o of this.shells){
   if(o.done||o.at>this.t)continue;
   o.done=true;
   if(Math.hypot(o.x-this.shield.x,(o.z-this.shield.z)*.85)<=2.12){
    o.reflected=true;this.reflected++;this.emit('returnFire',o);
    if(this.reflected>=5){this.complete();this.finish=3.76;return}
   }else this.hurt(26,o)
  }
  this.shells=this.shells.filter(a=>this.t<a.at+1.44)
 }
 press(p){
  if(this.finish||this.mode==='lost'||this.mode==='won')return;
  this.mode='play';
  if(this.stage===6)this.aim={...p,charge:0};
  if(this.stage===5)beginHeist(this,p);
  if(this.stage===4&&!this.handOver&&p.u<.55&&this.t>=2.45)this.aim={...p,charge:0};
  if(this.stage===1){this.aim={...p,charge:0};steer(this,p)}
  if(this.stage===2)latch(this,p);
  if(this.stage===3)this.aim={...p,startX:p.u,startY:p.w,charge:0};
  if(this.stage===0&&!this.cd){
   this.aim={...p,charge:0};this.emit('charge',p)
  }
 }
 move(p){if(this.stage===5)moveHeist(this,p);else if(this.stage===1)steer(this,p);else if(this.aim)Object.assign(this.aim,p)}
 release(p){
  const a=this.aim;
  if(this.stage===5){releaseHeist(this,p);return}
  if(this.stage===3&&a&&!this.finish){
   this.move(p);this.steal(0);
   if(this.pinch>=.88){this.emit('snap',{x:0,z:2});this.complete()}
   else this.miss=this.t+.96
  }
  if(this.stage===6&&a){this.aim={...p,charge:0};return}
  if(this.stage===4&&a&&p.u>.52&&this.t>2.45){this.handOver=.001;this.emit('catch',{x:1,z:0})}
  if(this.stage===1&&a)steer(this,p);
  if(this.stage===2&&a)this.passTo(p.mate);
  this.aim=null;
  if(!a||this.finish||this.mode!=='play')return;
  if(this.stage===0){
   const charge=clamp(a.charge/.96),r=1.55+charge*2.58;
   this.attacks.push({...p,r,charge,age:0,at:.43,life:1.16,type:'smash'});
   this.cd=1.03;this.emit('swing',p)
  }
 }
 hurt(n,p){
  if(this.finish||this.mode!=='play')return;
  this.hp=Math.max(0,this.hp-n);this.emit('hurt',p);
  if(!this.hp){this.mode='lost';this.aim=null;this.emit('lost',p)}
 }
 strike(a){
  let count=0;
  for(const o of this.foes){
   if(o.dead)continue;
   const d=Math.hypot(o.x-a.x,(o.z-a.z)*.78);
   if(d>a.r+.53)continue;
   if(a.type==='cat'&&o.y>2)continue;
   if(a.type==='web'){o.y=0;o.z=a.z+(o.z-a.z)*.25;o.x=a.x+(o.x-a.x)*.32}
   o.hp-=a.type==='cat'?4:a.charge>.69?2:1;o.hurt=.43;
   if(o.hp<=0){
    this.kill(o,a.x);count++
   }else o.z-=2.36
  }
  if(this.boss){
   const b=this.boss;
   if(Math.hypot(b.x-a.x,(b.z-a.z)*.74)<a.r+1.19){
    b.hp=Math.max(0,b.hp-(b.rush?11:3)-Math.floor(a.charge*(b.rush?15:8)));
    b.stun=.61;
    if(b.rush)b.blocked=true
   }
  }
  this.emit('blast',{...a,count})
 }
 complete(){
  if(this.finish)return;
  this.aim=null;this.finish=this.stage===3?4.44:2.15;if(this.stage!==3)this.emit('clear',{x:0,z:-7})
 }
 tick(dt){
  if(this.mode!=='play')return;
  if(this.line?.film){runFilm(this,dt);return}
  this.t+=dt;this.total+=dt;this.cd=Math.max(0,this.cd-dt);
  if(this.finish){
   if(this.stage===3&&!this.hasSnap&&this.finish<4.31){this.hasSnap=true;this.emit('fate',{x:0,z:0})}
   this.finish-=dt;
   if(this.finish<=0){
    if(this.stage<4||this.stage===6){this.round(this.stage===1?6:this.stage===6?2:this.stage+1);this.mode='play';this.emit('change',{x:0,z:0})}
    else{this.mode='won';this.emit('won',{})}
   }
   return
  }
  if(this.aim)this.aim.charge+=dt;
  if(this.stage===5){advanceHeist(this,dt);return}
  if(this.stage===6){this.rain(dt);return}
  if(this.stage===4){
   if(this.handOver&&(this.handOver+=dt)>2.5){this.mode='won';this.emit('won',{})}
   return
  }
  if(this.stage===2){fly(this,dt);return}
  if(this.stage===3){this.steal(dt);return}
  if(this.stage===1){clash(this,dt);return}
  for(const a of this.attacks){
   a.age+=dt;if(!a.hit&&a.age>=a.at){a.hit=true;this.strike(a)}
  }
  this.attacks=this.attacks.filter(a=>a.age<a.life);
  this.foes=this.foes.filter(o=>!o.dead||this.t-o.dead<1.1);
  for(const o of this.foes){
   if(o.dead)continue;
   o.hurt=Math.max(0,o.hurt-dt);
   if(o.hurt)continue;
   o.z+=dt*o.speed;
   o.x+=dt*(-o.x*(.105)+Math.sin(o.phase+this.t*1.5)*.55);
   if(o.z>1.45){o.dead=this.t;o.dx=2;this.hurt(o.kind==='giant'?20:9,o)}
  }
  if(this.stage!==0)return;
  if(this.wave<7&&(this.t>this.next||!this.foes.some(o=>!o.dead)&&this.next-this.t<2.64)){
   this.spawn(this.wave);this.next=this.t+4.6
  }
  if(this.wave===7&&!this.foes.some(o=>!o.dead)&&this.mode==='play')this.duel(dt)
 }
}
