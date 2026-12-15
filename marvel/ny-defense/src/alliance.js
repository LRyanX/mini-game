import * as T from 'three';
import {V,group,add,box,ring,glow,orb,light,steel,black,gold,batch,paint} from './art.js';
import {s,spawn,project,fx,clamp,ease,assets,scene,cam,burst,ray,lightning,camera,spot,finish,speak,hurt,crossOver,distance} from './field.js';
import {sound} from './audio.js';
import {shock} from './storm.js';
import {smoke} from './props.js';

import {buildSiege} from './siege.js';
const route=[
 ['Crossing','Stop the dive',['dart','dart','ram']],
 ['School bus','Break both claws',['snare','snare','bomb']],
 ['Helipad','Drop both wings',['wing','wing','fuel']]
];
// Name, integrity, time to first attack, hue, archetype
const types={
 dart:['Scout',9,5.7,0x18afff,'jet'],ram:['Ram',11,4.4,0xff5e28,'jet'],
 bomb:['Mine',6,4.5,0xff462c,'mine'],
 snare:['Claw',13,7.4,0xfa45bb,'arm'],
 fuel:['Fuel',4,0,0xffb321,'mine'],
 wing:['Wing',14,6.9,0xdad2ff,'jet']
};
const kit={cap:[1.52,0x44caff,'Shield Lift'],hulk:[2.14,0x90ef30,'Smash'],thor:[2.64,0x437bff,'Bolt'],hawkeye:[1.29,0xee7bff,'Marked']};
const names=Object.keys(kit),shell=paint(0x3b314a,.78,.31);
const follow={
 cap:{hulk:'Sky Slam',thor:'Thunderfall',hawkeye:'Air Pin'},
 hulk:{cap:'Ricochet',thor:'Aftershock',hawkeye:'Piercing Shot'},
 thor:{cap:'Arc Shield',hulk:'Volt Smash',hawkeye:'Arc Shot'},
 hawkeye:{cap:'Homing Shield',hulk:'Breakthrough',thor:'Chain Lightning'}
};
const damp=(a,b,v,dt)=>a+(b-a)*(1-Math.exp(-v*dt));
function enemyMesh(parent,kind,skiff){
 const [, , ,c,shape]=types[kind],root=group(parent),model=group(root),hot=light(c);
 if(shape==='jet'){
  const vehicle=skiff(model);vehicle.rotation.y=Math.PI;
  if(kind==='ram')for(const d of [-1,1]){
   const blade=box(model,hot,d*.78,.05,.86,.17,.12,1.4);blade.rotation.y=-d*.42
  }
 }else{
  add(model,new T.Mesh(new T.IcosahedronGeometry(.74,1),shape==='mine'?black:shell));
  if(shape==='arm'){
   box(model,steel,0,-.83,0,1.69,.42,1.07,.18);
   for(const d of [-1,1]){
    const arm=box(model,gold,d*.71,0,.04,.44,1.42,.87,.1);arm.rotation.z=.41*d;
    box(model,black,d*.38,.15,.69,.48,.48,1.46,.09);box(model,hot,d*.38,.16,1.45,.3,.31,.09);
   }
  }else{
   for(let j=0;j<8;j++){
    const p=group(model);p.rotation.z=j*Math.PI/4;
    const fin=box(p,j%2?steel:gold,0,.74,0,.36,shape==='mine'?.46:.23,.78,.049);
    box(p,hot,0,.72,.4,.11,.25,.08)
   }
   ring(model,hot,0,0,0,1.04,.032);
  }
 }
 orb(model,hot,0,.13,shape==='jet'?1.59:.72,.28,.17,.16);
 glow(model,c,0,.11,1,1.95,.8);
 const warning=shock(root,0xff3108),lock=shock(root,0xea57ff);
 root.visible=warning.visible=lock.visible=false;
 return {root,model,warning,lock}
}
export function alliance({manhattan,avenue,invasion,beast,skiff,crew,setting}){
 async function setup(g){
  await manhattan();
  const street=group(g);avenue(street);
  // Extend the vanishing point behind the scrolling city blocks.
  const farRoad=box(street,0x313344,0,-.31,-84,10,.55,43);
  const divider=box(street,gold,0,-.021,-84,.15,.02,43);
  const city=group(g);avenue(city,true);
  const crowd=crew(g,9),bus=assets['yellow-school-bus'](g,-2,0,-9,2,0),chopper=assets['coast-guard-rescue-helicopter'](g,0,0,-10,2.87,-.37);
  if(new T.Box3().setFromObject(bus).getSize(V()).x>4)bus.rotation.y=Math.PI/2;
  const distanceFleet=group(g);distanceFleet.position.z=-6;const formation=invasion(distanceFleet),beastRoot=group(g),segments=beast(beastRoot);
  const createSiege=buildSiege(g,beastRoot,segments);
  const clouds=group(g),plumes=[smoke(clouds,-4,0,-8),smoke(clouds,4,-.3,-14)];
  const pool=[],arena=group(g);
  const bases={cap:V(-.83,0,2.38),hulk:V(1.92,0,1.21),thor:V(-2.71,1.86,-1.27),hawkeye:V(-2.28,0,.57)};
  const dims=[[-2.28,2.73,-4.1],[2.17,2.22,-3.66],[0,4.24,-6.87],[-.59,1.11,-2.64]];
  const form=(kind,i)=>{
   let q=pool.find(m=>m.kind===kind&&!m.root.visible);
   if(!q){q=Object.assign(enemyMesh(arena,kind,skiff),{kind});pool.push(q)}
   q.root.visible=q.model.visible=true;q.root.rotation.set(0,0,0);q.model.rotation.set(0,0,0);q.model.position.setScalar(0);
   q.root.scale.setScalar(1);return q
  };
  return ()=>{
   createSiege.hide();clouds.visible=true;
   const onBack=s.bossOnly||s.scene===(s.excerpt?1:5);
   setting(0x524055,.017,.71);
   pool.forEach(o=>o.root.visible=false);
   let zone=0,progress=0,clock=0,miles=0,focus=null,combo=0,lastHit=-10,lastHero='',serial=0;
   let boss=null,angle=0,shieldBank=0;
   const foes=[],acts=[],trail=[],cool={},team={},stats={cap:0,hulk:0,thor:0,hawkeye:0};
   const fight=s.battle={combo:0,cool:{},area:'',goal:'',progress:0,wounds:0,stats,best:0,zone,targets:[],combinations:0};
   for(const id of names){const a=bases[id];team[id]=spawn(id,a.x,a.y,a.z,3.08);cool[id]=0}
   function launch(kinds){
    const swap=Math.random()<.5?1:-1;
    const occupied=foes.filter(e=>e.hp>0);
    const used=new Set(occupied.map(e=>e.slot));
    // Keep one orientation within a formation.
    const flip=occupied.length?occupied[0].flip:swap;
    for(const kind of kinds){
     let slot=[0,1,2,3].find(i=>!used.has(i));if(slot==null)break;
     used.add(slot);
     const [,hp,delay,,type]=types[kind],o=form(kind,slot),[x,y,z]=dims[slot];
     const home=V(x*flip,y,z);
     if(type==='arm')home.y=1.21;
     if(kind==='fuel')home.y=1.1;
     const e={...o,flip,home,kind,type,key:'foe'+(++serial),slot,hp,max:hp,p:o.root.position,life:0,timer:delay+slot*.94,delay,flash:0,air:0,stun:0,charge:0,tag:0,slide:0,spin:0,tilt:0,warningSound:false,stagger:0,last:'',until:0};
     e.p.copy(home);e.p.z-=2.4;e.p.y+=1.5;
     foes.push(e)
    }
   }
   function area(n){
    zone=n;fight.zone=n;fight.area=route[n][0];fight.goal=(n+1)+'/3 '+route[n][1];
    progress=0;launch(route[n][2]);
   }
   function mount(){
    if(!onBack){s.saved+=9;crossOver()}
    street.visible=crowd.p.visible=distanceFleet.visible=bus.visible=chopper.visible=false;
    city.visible=beastRoot.visible=true;
    clouds.visible=false;
    fight.wounds=0;fight.targets=[];s.hits=[];
    boss=createSiege({team,cool,stats,fight,combo,lastHero,onBack,city});boss.tick(0,0);
   }
   if(onBack)mount();else area(0);
   const living=()=>foes.filter(e=>e.hp>0);
   function target(q,prior){
    const all=living(),tp=e=>distance(q,project(e.p));
    const close=all.sort((a,b)=>tp(a)-tp(b))[0];
    if(close&&tp(close)<.29)return close;
    if(prior?.hp>0)return prior;
    if(focus?.hp>0&&clock-lastHit<2.45)return focus;
    return all.sort((a,b)=>(a.timer||10)-(b.timer||10))[0]
   }
   function damage(e,power,origin,via=''){
    if(e.hp<=0)return;
    e.hp=Math.max(0,e.hp-power);e.flash=.15;
    if(e.hp>0)return;
    e.root.visible=false;burst(e.p,e.max>=18?1.41:.81);
    if(e.kind==='fuel'||e.kind==='bomb'){
     const center=e.p.clone();
     for(const o of living())if(o.p.distanceTo(center)<6.6){
      linkRay(center,o.p,0xff7118);o.stun=1.3;damage(o,8,center,'crash')
     }
    }
    if(e.kind==='snare'){fight.wounds=Math.max(0,fight.wounds-1);sound('safe',50,.46)}
   }
   function linkRay(a,b,c){trail.push({a:a.clone(),b:b.clone(),c,ttl:.32})}
   function wound(e){
    if(s.immune>0||s.mode!=='play')return;
    if(shieldBank){shieldBank--;fx.hit(team.cap.hand,.8,0x26cfff);sound('rebound');return}
    fight.wounds++;combo=0;lastHit=-10;
    if(fight.wounds>=3){fight.wounds=0;hurt(types[e.kind][0]+' broke through')}
    else{s.immune=.69;s.shake=.23;sound('hit',51,.7);speak(types[e.kind][0]+' hit the line',.54)}
   }
   function connect(a){
    const id=a.id,e=a.e.hp>0?a.e:target(project(a.dest));
    if(!e)return;
    a.e=e;const pos=e.p.clone(),all=living();
    const previous=e.until>clock?e.last:'',air=e.air>0,charged=e.charge>0,tagged=e.tag>0;
    const recent=clock-lastHit<2.7,repeat=e.last===id;
    const paired=previous&&previous!==id?previous:recent&&lastHero!==id?lastHero:'';
    combo=recent&&lastHero!==id?combo+1:1;lastHit=clock;lastHero=id;focus=e;
    fight.best=Math.max(fight.best,combo);s.bestChain=Math.max(s.bestChain||0,combo);
    let label=kit[id][2],power=3.2;
    if(paired){fight.combinations++;label=follow[paired][id];power+=1.34}
    const danger=e.timer<1.37&&e.delay;
    if(id==='cap'){
     e.air=2.78;e.stun=1.38;
     if(danger){power+=3;label='Shield Counter';shieldBank=1}
     if(charged||tagged){
      const other=all.filter(o=>o!==e).sort((x,y)=>x.p.distanceTo(pos)-y.p.distanceTo(pos))[0];
      if(other){linkRay(pos,other.p,0x37d4ff);damage(other,4.5,pos,'pierce')}
     }
     sound('rebound',project(pos).x*100,.63)
    }else if(id==='hawkeye'){
     power-=1.04;e.tag=4.8;e.charge=charged?3:e.charge;
     if(danger||air){e.stun=1.63;e.timer=Math.max(e.timer,3.3);power+=1.7}
     if(charged)for(const o of all)if(o!==e){o.tag=3;linkRay(pos,o.p,0xce4aff)}
     sound('lock',project(pos).x*100,.91)
    }else if(id==='hulk'){
     const side=a.side;
     const other=all.filter(o=>o!==e&&(o.p.x-pos.x)*side>.1&&Math.abs(o.p.z-pos.z)<5.8)
      .sort((x,y)=>x.p.distanceTo(pos)-y.p.distanceTo(pos))[0];
     e.slide=side*2.49;e.spin=side;e.stun=1.12;power+=tagged?3.1:1;
     if(other){
      label=air?'Air Crash':'Collision';e.slide=other.p.x-pos.x;
      linkRay(pos,other.p,0xc0ff49);other.stun=1.44;
      damage(other,air?7.7:5.5,pos,'crash');power+=1.73
     }else if(pos.x*side>1.22){label='Wall Smash';power+=2.1;fx.hit(pos.clone().add(V(side*1.29,0,0)),.7,0xeaff83)}
     if(charged){power+=2.1;e.charge=0}
     sound('punch',project(pos).x*100,.8)
    }else{
     e.charge=3.4;power+=1.12;
     if(air){power+=4.2;e.air=0;e.stun=2;e.stagger=.42;label='Thunderfall'}
     for(const o of all)if(o!==e&&(o.tag||tagged||o.p.distanceTo(pos)<(air?5.62:3.62))){
      linkRay(pos,o.p,0x208aff);o.charge=3;
      damage(o,tagged||air?4.7:2.52,pos,'chain');if(!air)label='Chain Lightning'
     }
     sound('thunder',project(pos).x*100,.57)
    }
    if(tagged&&id!=='hawkeye')power+=1.65;
    if(repeat&&e.max>=13){power*=.72;label='Chain hits to break armor'}
    e.last=id;e.until=clock+3.28;e.timer=Math.max(e.timer,danger&&id==='cap'?4.3:.44);
    fx.hit(pos,paired?.89:.55,kit[id][1],combo>0&&combo%7===0);
    damage(e,power,pos,id==='hawkeye'?'pierce':'');
    if(e.hp<=0&&combo%4===0&&combo>1)shieldBank=1;
    speak(label,.79)
   }
   function strike(id,e,side){
    if(!e||s.mode==='lost')return;
    if(cool[id]>.22){
     if(cool[id]<.47)team[id].buffer={e,side};
     else if(s.alert<=0)speak('Recovering',.36);
     return
    }
    const hero=team[id],dest=e.p.clone();
    stats[id]++;s.orders++;cool[id]=kit[id][0];hero.buffer=null;
    acts.push({id,e,side,dest,t:0,hit:false,contact:id==='hawkeye'?.145:id==='thor'?.33:.24});
    sound(id==='hawkeye'?'shot':id==='thor'?'catch':'burst',project(dest).x*100,.29);
    focus=e
   }
   function attackInput(k,d,q){
    if(k==='cancel')return;
    if(k==='start'){d.startAt=q;d.victim=target(q);d.next=0;return}
    const dx=q.x-d.startAt.x,dy=(q.y-d.startAt.y)/cam.aspect;
    const dist=Math.hypot(dx,dy);
    if(dist>.09){
     const horizontal=Math.abs(dx)>Math.abs(dy)*.86;
     const id=horizontal?'hulk':dy<0?'cap':'thor',dir=horizontal?Math.sign(dx):Math.sign(dy)*2;
     if(!d.used||d.dir!==dir&&clock>d.next){
      const e=d.victim?.hp>0?d.victim:target(q,focus);
      strike(id,e,Math.sign(dx)||1);
      d.used=true;d.dir=dir;d.next=clock+.085;d.startAt=q;d.victim=e
     }else if(d.dir===dir)d.startAt=q
    }else if(k==='end'&&!d.used&&d.age<.48)strike('hawkeye',d.victim,1)
   }
   function driveHeroes(dt){
    for(const id of names){
     const a=team[id],home=bases[id];
     cool[id]=Math.max(0,cool[id]-dt);fight.cool[id]=cool[id]/kit[id][0];
     if(a.buffer&&cool[id]<.02){const order=a.buffer;a.buffer=null;if(order.e.hp>0)strike(id,order.e,order.side)}
     a.p.copy(home);a.yaw=3.14+home.x*.1;a.cast=a.guard=a.lift=a.tilt=0;
     a.run=id==='thor'?0:.88;a.floor=0;
     if(id==='thor'){a.lift=.65;a.p.y+=.31*Math.sin(clock*3)}
     if(id==='cap'&&shieldBank)a.guard=1;
    }
    for(let i=acts.length-1;i>=0;i--){
     const a=acts[i],h=team[a.id],k=a.id;
     a.t+=dt;const u=a.t/a.contact;
     if(u>=1&&!a.hit){a.hit=true;connect(a)}
     const end=a.e.hp>0?a.e.p:a.dest;
     const f=u<1?ease(u):1-ease(clamp((a.t-a.contact)/.57));
     if(f<=0&&u>1){acts.splice(i,1);continue}
     h.yaw=Math.atan2(end.x-h.p.x,end.z-h.p.z);h.cast=clamp(f*1.7);
     if(k==='hawkeye'){
      h.p.y+=.73*Math.sin(f*1.68);h.guard=.36;
      if(u<2.3)ray(h.hand,h.hand.clone().lerp(end,clamp(u)),0xe66dff,.056)
     }else{
      const p=end.clone();p.z+=k==='thor'?1.64:.86;p.x-=k==='hulk'?.75*a.side:0;
      p.y=Math.max(.04,p.y-(k==='hulk'?1.16:1.03));
      h.p.lerp(p,f);h.p.y+=Math.sin(f*Math.PI)*(k==='thor'?2.56:k==='hulk'?1.59:.88);
      h.tilt=(k==='hulk'?-.49*a.side:.36)*f;h.lift=k==='thor'?1:.5*f;
      if(k==='cap')h.guard=.91;
      const trace=h.p.clone();trace.y+=1;const old=bases[k].clone().lerp(trace,clamp(f*.6));old.y+=.4;
      ray(old,trace,kit[k][1],.06);
      if(k==='thor'&&u>.61&&u<2.11){
       lightning(V(end.x-1,13,end.z-1),h.hand,0x188fff,.105);lightning(h.hand,end,0x32abff,.08);
      }
     }
    }
    for(let i=trail.length-1;i>=0;i--){
     const b=trail[i];if((b.ttl-=dt)<=0){trail.splice(i,1);continue}
     lightning(b.a,b.b,b.c,.062,2)
    }
   }
   function advanceFoe(e,dt){
    const {kind:k,home,p,root,model}=e;
    e.life+=dt;
    for(const name of ['stun','charge','air','tag','flash','stagger'])e[name]=Math.max(0,e[name]-dt);
    if(!e.stun&&e.delay>0)e.timer-=dt;
    const dive=k==='ram'||k==='bomb';
    const danger=e.timer<=1.6&&e.delay>0&&!e.stun;
    const rush=dive?clamp(1-e.timer/2.15):0,arrival=clamp(1-e.life/.78);
    const drift=e.type==='jet'?.64:e.type==='mine'?.38:.13;
    const a=clock*1.82+e.slot*2.21;
    e.slide*=Math.exp(-dt*3.2);e.spin*=Math.exp(-dt*3.65);
    p.set(clamp(home.x+Math.sin(a)*drift+e.slide,-3.31,3.31),home.y+drift*.6*Math.cos(a)+arrival*1.45,home.z-arrival*5);
    if(k==='wing'){p.x=Math.sin(a*.73)*2.84;p.y+=.82*Math.sin(a)}
    if(dive)p.lerp(V(.03,1,1.09),rush*.81);
    p.y+=clamp(e.air*1.37)*1.29-e.stagger*.93;
    root.rotation.set(.1*Math.sin(a),.16*Math.sin(a*.68),e.spin*.81-e.slide*.29+.16*Math.sin(a+1));
    model.rotation.z=e.type==='orb'||e.type==='mine'?clock*(e.charge?3:.73):0;
    model.position.x=e.flash*Math.sin(clock*71);
    e.warning.visible=danger;e.lock.visible=e.tag>0||e.charge>0;
    e.lock.material.color.setHex(e.tag>0?0xe358ff:0x16adff);
    for(const disc of [e.warning,e.lock])if(disc.visible){disc.quaternion.copy(cam.quaternion);disc.rotation.z+=clock;disc.scale.setScalar(disc===e.lock?1.47:1.51+.36*e.timer)}
    if(k==='snare')ray(p,bus.position.clone().add(V(0,1.55,0)),0xef36ab,.064);
    if(danger){
     if(!e.warningSound){e.warningSound=true;sound('alarm',project(p).x*100,.51)}
     if(!dive){
      const aim=V(-.26,.99,1.96);
      ray(p,aim,0xf93518,.015+.024*(1-e.timer/1.6));
     }
     if(e.timer<=0){
      const dest=V(-.26,.99,1.96);linkRay(p,dest,0xff4610);
      wound(e);e.timer=e.delay+.9;e.warningSound=false;
      if(k==='bomb')damage(e,50,p,'crash');
     }
    }else e.warningSound=false;
    if(e.hp<=0)return;
    const label=danger?'!'+types[k][0]:e.tag?'Lock':e.air?'Airborne':e.charge?'Charged':types[k][0];
    spot(e.key,p,label,danger?'#fff':e.tag?'#ffc0ff':e.air?'#aaff73':'#ffe6b6',.18,-.072);
    Object.assign(s.hits.at(-1),{foe:true,danger,hp:Math.ceil(e.hp/e.max*100)})
   }
   function scenery(frame){
    angle=damp(angle,(zone-1)*.91,1.8,frame);
    street.visible=crowd.p.visible=distanceFleet.visible=true;street.position.set(0,0,miles%40);
    city.visible=false;crowd.p.position.set(.31*Math.sin(clock),0,3.4);crowd.run(clock,true);
    bus.visible=zone===1;bus.position.set(-2.14,.08,-7+progress*2.3);
    chopper.visible=zone===2;chopper.position.set(1.28*Math.cos(clock),3+progress*4,-9-progress*4);
    beastRoot.visible=zone===2;
    beastRoot.position.set(0,7-progress*3,-31+progress*21);
    beastRoot.scale.setScalar(1.38);
    segments.forEach((o,i)=>{
     o.position.set(.51*Math.sin(clock*1.07-i*.36),.24*Math.cos(clock*2+i*.43),-i*1.94);
     o.rotation.set(.11*Math.sin(clock),.13*Math.sin(clock+i*.67),.23*Math.sin(clock*1.8+i*.53))
    });
    formation(clock,0,-1.62);plumes.forEach(f=>f(clock));
    scene.fog.color.setHex(zone<2?0x905863:0x613442);
   }
   return {
    input(...args){if(boss)boss.input(...args);else attackInput(...args)},
    view(dt,frame){
     if(boss)return boss.view(dt,frame);
     const surge=acts.reduce((f,a)=>Math.max(f,Math.sin(Math.PI*clamp(a.t/(a.contact+.57)))),0);
     camera([angle+Math.sin(clock*.73)*.36,5.38-.47*surge,10.18-.69*surge],[0,1.98,-2.84],.438)
    },
    tick(dt,frame){
     if(boss)return boss.tick(dt,frame);
     clock+=frame;
     if(s.mode==='lost')return;
     driveHeroes(dt);
     for(let i=foes.length-1;i>=0;i--)if(foes[i].hp<=0)foes.splice(i,1);
     for(const e of [...foes])advanceFoe(e,dt);
     miles+=dt*(combo>=5?4.46:4.05);
     const required=route[zone][2].slice(0,zone?2:3);
     const remaining=living().filter(e=>required.includes(e.kind));
     progress=1-remaining.reduce((v,e)=>v+e.hp/e.max,0)/required.length;
     if(dt&&!remaining.length){
      for(const e of living()){e.hp=0;e.root.visible=false}
      if(zone===route.length-1){mount();return}
      sound('safe',50,.55);area(zone+1)
     }
     if(clock-lastHit>2.7)combo=0;
     fight.combo=combo;fight.progress=(zone+progress)/route.length*100;
     fight.targets=living().map(e=>({id:e.key,kind:e.kind,hp:e.hp,tag:e.tag,air:e.air,timer:e.timer,charged:e.charge}));
     s.event=s.orders&&fight.best?fight.area+' · Best '+fight.best+'  hits':'Swipe a jet, then turn to chain hits';
     s.tip='';scenery(frame)
    }
   }
  }
 }
 return [{title:'Street Rescue',place:'42nd Street',warm:manhattan,setup},{title:'Leviathan',place:'Above Manhattan',shared:true}]
}
