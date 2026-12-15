import * as T from 'three';
import {V,group,add,box,orb,ring,rod,light,glow,black,steel,gold,ivory,paint,batch} from './art.js';
import {s,view,sky,mark,actor,flash,tell,finish,hurt,fx,bolt,beam,line,pillar,boom,gem,assets,clamp,mix,ease,TAU,project,pedestrian} from './engine.js';
import {sound} from './audio.js';
import {air,slab,drone,skyline} from './city.js';
const fire=0xff3712,ice=0x41caff,amber=0xffb921;
export function device(g){
 const p=group(g),base=group(p);
 for(let j=0;j<10;j++){
  const a=group(base);a.rotation.y=j*TAU/10;box(a,steel,0,.62,1.16,.61,1.25,.4,.08).rotation.x=-.31;
  box(a,light(ice),0,.74,1.4,.11,.58,.042).rotation.x=-.31
 }
 for(let j=0;j<5;j++)ring(base,j%2?gold:black,0,.21+j*.22,0,1.01,.15).rotation.x=1.57;
 batch(base);const core=gem(p,ice,.84);core.position.y=1.66;
 return {p,core}
}
export const siege={title:'Hold the Core',assets:[...skyline,'cap','thor','hulk','ultron','hawkeye'],setup(g){
 const cloud=air(g);slab(g,9.73,12);
 assets['baroque-church'](g,.8,-.09,-10,13,.09);
 const central=device(g);central.p.position.z=1.94;
 const chunks=group(g);for(let j=0;j<39;j++){
  const a=group(chunks);a.rotation.y=j*2.4;
  box(a,j%2?steel:0x736358,0,0,5.92+.66*Math.sin(j*2),.55,.3+(j%4)*.19,.63).rotation.z=j
 }
 batch(chunks);
 const data=[
  [['scout',-1],['ram',1]],
  [['shield',1],['gun',0],['scout',-1]],
  [['gun',1],['gun',-1],['ram',0]],
  [['ram',-1],['shield',0],['ram',1]],
  [['shield',-1],['gun',1],['shield',0]]
 ];
 const flock=data.flatMap((wave,i)=>wave.map(([k,d],j)=>{
  const root=group(g),p=drone(root),bubble=orb(root,new T.MeshBasicMaterial({color:ice,transparent:true,opacity:.23,depthWrite:false}),0,0,0,1.36,1.11,1.21);
  if(k==='ram')for(const r of [-1,1])box(p,gold,.52*r,0,.79,.31,.32,1.17).rotation.y=r*.15;
  if(k==='shield')ring(p,light(ice),0,0,.42,.96,.078);
  return {k,d,i,j,root,p,bubble,pos:root.position}
 }));
 return ()=>{
  sky(0x996767,.024,.93);const home={cap:V(-1.14,0,2.84),hulk:V(1.56,0,2.52),thor:V(0,3.28,.29)};
  const eye=V(0,5.76,10.72),aim=V(0,1.83,-1.08);
  let highlight=null,throws=[],flights=[];
  const team={},cd={},moves={},reload={cap:1.06,hulk:1.9,thor:3};
  for(const id in home){team[id]=actor(id,...home[id].toArray(),Math.PI);cd[id]=0}
  const u=actor('ultron',.51,4.32,-6.7);u.floor=-12;
  let wave=0,clock=0,kills=0,chain=0,lastId='',last=-8,completed=false;
  const living=()=>flock.filter(f=>f.i===wave&&f.hp>0);
  function launch(){
   clock=0;
   for(const f of flock){
    f.root.visible=f.i===wave;
    if(!f.root.visible)continue;
    f.hp=f.max=({scout:6,shield:9,gun:8,ram:11})[f.k];
    f.remaining=(f.k==='ram'?3.93:6.3)+f.j*.72;f.exposed=0;f.shock=0;f.launched=0;f.push=0
   }
  }
  launch();
  function damage(f,n){
   if(!f.hp)return;
   f.hp=Math.max(0,f.hp-n);f.shock=.18;
   if(!f.hp){f.root.visible=false;kills++;boom(f.pos,.82);s.hits++}
  }
  function strike(id,f,dir){
   if(!f||cd[id]>0)return;
   const dest=f.pos.clone();moves[id]={elapsed:0,dest,f,dir,hit:false};
   if(!highlight&&id!=='cap'&&(f.launched||f.k==='ram'||f.hp<=5||id==='thor'&&wave===0)){
    highlight={point:dest.clone(),at:0,dir,hero:id}
   };cd[id]=reload[id];
   sound('burst',project(dest).x*100,.5)
  }
  function connect(id,m){
   const f=m.f.hp?m.f:living()[0];if(!f)return;
   const a=living(),linked=s.t-last<2.58&&lastId!==id;
   chain=linked?chain+1:1;last=s.t;lastId=id;
   const p=f.pos,other=a.filter(o=>o!==f).sort((b,c)=>b.pos.distanceTo(p)-c.pos.distanceTo(p))[0];
   let n=3,word='';
   if(id==='hulk'){
    n=f.k==='ram'?9:f.k==='gun'&&!f.launched?2:6;
    word='Armor crushed';f.exposed=3.4;
    const next=a.filter(o=>o!==f&&m.dir*(o.pos.x-p.x)>.18).sort((a,b)=>Math.abs(a.pos.x-p.x)-Math.abs(b.pos.x-p.x))[0];
    if(next){
     word='Line broken';throws.push({from:p.clone(),target:next,time:0,force:f.launched?8:5});
    }else if(f.k==='ram'){n=14;word='Counter smash'}
    f.push=m.dir*2.1;f.remaining+=.74
    sound('punch')
   }
   if(id==='cap'){
    n=3.7;f.exposed=4;f.launched=2;f.remaining=Math.max(f.remaining,2.82);word='Shield broken';
    m.first=p.clone();
    if(other){m.second=other;flights.push({from:p.clone(),target:other,time:0});word='Double ricochet'}
    if(f.k==='shield')for(const o of a)o.exposed=4;
    sound('rebound')
   }
   if(id==='thor'){
    n=f.launched?9.2:5.1;word=f.launched?'Sky finisher':'Chain lightning';sound('thunder');
    for(const o of a)if(o!==f){
     bolt(p,o.pos,ice,.122);damage(o,o.exposed?5:2.5)
    }
   }
   if(id!=='cap'&&!f.exposed&&a.some(o=>o.k==='shield'&&!o.exposed)){n*=.35;word='Blocked by the blue shield'}
   damage(f,n+(linked?1.4:0));fx.hit(p,.83,id==='thor'?ice:amber,chain%4===0);
   flash(word+(linked?' · '+chain+' hits':''),.68)
  }
  return {chain:true,input(k,q,d){
   const id=({tap:'cap',up:'cap',left:'hulk',right:'hulk',down:'thor'})[k];if(!id)return;
   const score=f=>{const p=project(f.pos);return Math.hypot(d.x-p.x,d.y-p.y)};
   const target=living().sort((a,b)=>score(a)-score(b))[0];
   strike(id,target,k==='left'?-1:1)
  },tick(dt,frame){
   clock+=dt;cloud(s.time);
   const t=s.time;
   central.core.rotation.set(.2,t*1.9,.26);u.p.set(2.53*Math.sin(t*.75),4.68+.71*Math.cos(t*1.82),-6.4);u.cast=.86;
   const rest=V(Math.sin(t*.64)*1.31,5.62+.43*Math.cos(t),10.35),focus=V(0,1.83,-1.08);
   if(highlight){
    const a=highlight;a.at+=dt;const weight=ease(a.at/.29)*(1-ease((a.at-.38)/.52));
    const close=a.point.clone().add(V(-a.dir*2.36,a.hero==='thor'?2.31:.5,4.86));
    rest.lerp(close,weight*.88);focus.lerp(a.point,weight);
    if(a.at>.91)highlight=null
   }
   eye.lerp(rest,1-Math.exp(-frame*15));aim.lerp(focus,1-Math.exp(-frame*15));
   view(eye.toArray(),aim.toArray(),.47);
   function rebound(m,heavy){
    if(m.target.i!==wave||!m.target.hp)return false;
    m.time+=dt;const k=clamp(m.time/(heavy?.36:.26));
    const point=u=>m.from.clone().lerp(m.target.pos,u).add(V(0,Math.sin(u*Math.PI)*(heavy?.73:1.24),.29));
    const p=point(k),q=point(Math.max(0,k-.34));
    line(q,p,heavy?.17:.048,heavy?0xff9457:ice,.6);
    if(k<1)return true;
    if(heavy){m.target.shock=.41;fx.hit(p,.69,amber,true);sound('break');flash('Midair crash',.57)}
    else{m.target.launched=1.24;fx.hit(p,.46,ice);sound('clang')}
    damage(m.target,heavy?m.force:2.74);return false
   }
   throws=throws.filter(m=>rebound(m,true));flights=flights.filter(m=>rebound(m,false));
   const foes=living(),relay=foes.find(o=>o.k==='shield'&&!o.exposed);
   if(relay&&clock>.84){
    beam(u.hand,relay.pos,fire,.047);
    relay.hp=Math.min(relay.max,relay.hp+dt*.64)
   }
   for(const f of foes){
    f.exposed=Math.max(0,f.exposed-dt);f.launched=Math.max(0,f.launched-dt);f.shock=Math.max(0,f.shock-dt);f.remaining-=dt;
    const dive=f.k==='ram'?clamp(1-f.remaining/2):0,incoming=ease(clock/.96);
    f.pos.copy(u.p).lerp(V(f.d*3.16+.45*Math.sin(t*2.5+f.j*2),f.k==='gun'?3.78:1.77,-3.82+Math.abs(f.d)*2.43),incoming);
    f.pos.x+=f.push;f.push*=Math.exp(-dt*4);f.pos.y+=Math.cos(t*3+f.d)*.36+clamp(f.launched*2)*.83;
    f.pos.lerp(V(0,1.75,1.78),dive*.94);f.root.rotation.z=Math.sin(t*4+f.i+f.d)*.23+f.shock*4;
    f.bubble.visible=!!relay&&!f.exposed;
    if(f.bubble.visible&&f!==relay)beam(relay.pos,f.pos,ice,.048);
    if(f.remaining<1.96)beam(f.pos,V(0,1.46,2),fire,.014+.029*(2-f.remaining));
    if(f.remaining<=0){hurt('Core hit! Target the red beam first');boom(V(0,1.57,2),.89);f.remaining=5.8}
    if(incoming>.66&&(!highlight||highlight.at>.57))mark('foe'+f.j,f.pos,({ram:'Tank',gun:'Flier',shield:'Shield',scout:'Drone'})[f.k],f.remaining<1.95?'#ff9075':f.bubble.visible?'#83eeff':'#ffdb9e',f.hp/f.max,-.061)
   }
   for(const [id,h] of Object.entries(team)){
    const move=moves[id];cd[id]=Math.max(0,cd[id]-dt);h.weapon=null;h.p.copy(home[id]);h.cast=h.lift=h.tilt=h.punch=h.windup=h.run=h.lean=0;h.yaw=Math.PI;
    if(id==='thor'){h.lift=.52;h.p.y+=Math.sin(t*3)*.46;h.floor=-6}
    if(!move)continue;
    move.elapsed+=dt;
    const age=move.elapsed,follow=move.f.hp?move.f.pos:move.dest,k=age<.29?ease(age/.29):1-ease((age-.29)/.59);
    if(age>=.29&&!move.hit){move.hit=true;connect(id,move)}
    h.p.lerp(follow.clone().add(V(0,-.92,.68)),id==='cap'?k*.46:k);
    if(id==='hulk'){
     h.p.x-=move.dir*1.35*k;h.side=move.dir;h.punch=k;h.windup=Math.sin(k*Math.PI);h.run=.4*(1-k)
    }
    h.p.y+=Math.sin(k*Math.PI)*(id==='hulk'?2.85:1.44);
    h.yaw=Math.atan2(follow.x-h.p.x,follow.z-h.p.z);h.lift=id==='thor'?.62*(1-k):0;h.cast=id==='hulk'?0:k;h.tilt=(id==='cap'?.21:.06)*k;
    if(id==='cap'&&age<.88){
     const q=move.first||follow;
     h.weapon=h.hand.clone().lerp(q,ease(age/.29));h.spin=age*24;
     if(move.second){
      const v=clamp((age-.29)/.26);
      if(!move.landing&&v>=1)move.landing=move.second.pos.clone();
      h.weapon.lerp(move.landing||move.second.pos,v);h.weapon.y+=Math.sin(v*Math.PI)*1.24
     }
     h.weapon.lerp(h.hand,ease((age-.55)/.33))
    }
    if(id==='thor'&&age>.18&&age<.65)pillar(follow);
    if(k>0&&id==='thor')bolt(home[id].clone().add(V(0,1,0)),h.hand,ice,.041);
    if(age>.88)moves[id]=null
   }
   if(!living().length&&!completed){
    if(wave===data.length-1){completed=true;actor('hawkeye',2.62,.04,1.51,.51);pillar(V(0,1.6,1.94));finish(.74)}
    else{wave++;launch()}
   }
   tell('Defend the core · '+kills+'/'+flock.length,relay?'Break the blue shield source first':wave<2?'Swipe toward a drone to cause a crash':'Hulk breaks armor. Thor hits fliers',...['cap','hulk','thor'].map((id,i)=>(cd[id]>.15?'-':'')+['Tap Shield','↔ Punch','↓ Bolt'][i]));
   s.info={cd,wave,kills,foes:living().map(o=>({id:'foe'+o.j,k:o.k,hp:o.hp,ttl:o.remaining}))}
  }}
 }
}};
