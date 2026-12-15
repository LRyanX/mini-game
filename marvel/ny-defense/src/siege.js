import {V,group,box,orb,ring,rod,glow,light,steel,black,gold,batch,paint} from './art.js';
import {s,cam,clamp,ease,camera,scene,fx,burst,speak,spot,ray,lightning,finish,hurt,project} from './field.js';
import {sound} from './audio.js';

const sides=[-1,1],heroes=['cap','hulk','thor','hawkeye'];
const blue=0x34cbff,fire=0xff5316,pink=0xff4081;
const sideName=d=>d<0?'Left':'Right';
const mix=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
const pos=o=>o.getWorldPosition(V());
const world=(o,x,y,z)=>o.localToWorld(V(x,y,z));

function conductor(g,d){
 const tower=group(g,d*5.76,0,-.45),base=group(tower),mast=group(tower);
 box(base,steel,0,-10,0,2.4,21,3.2);
 for(let i=0;i<16;i++){
  box(base,black,0,-i*1.1,0,2.48,.73,3.28);
  for(let k=-1;k<=1;k++)box(base,light(i%3?0x5997ae:0xfebb60),k*.68,-i*1.1,1.65,.42,.34,.04)
 }
 box(base,gold,0,.53,0,2.57,.23,3.49,.06);batch(base);
 for(const k of sides){
  rod(mast,steel,[k*.86,.5,0],[k*.09,7,0],.12);
  for(let j=1;j<6;j++)rod(mast,gold,[k*(.92-j*.12),j,0],[-k*(.8-j*.12),j+1,0],.065)
 }
 for(let i=0;i<4;i++){
  box(mast,black,0,5.35+.34*i,0,1.2,.31,1.2,.12);
  box(mast,light(0xff9f14),0,5.53+.34*i,0,1.25,.085,1.25)
 }
 rod(mast,steel,[0,6,0],[0,8.16,0],.084);batch(mast);
 const top=group(mast,0,7.09,0);
 orb(top,light(0xfff0ad),0,0,0,.33);glow(top,0xff8000,0,0,0,3.5);
 return {tower,mast,top,d}
}
function heart(parent,x,y,z,c){
 const root=group(parent,x,y,z),coil=group(root);
 orb(root,black,0,0,0,.91,.91,.48);
 orb(root,light(c),0,0,.4,.64,.64,.39);
 orb(root,light(0xfff6e6),0,0,.73,.31,.31,.08);
 ring(coil,gold,0,0,.35,.81,.103);ring(coil,light(c),0,0,.42,.97,.04);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  box(coil,steel,.91*Math.cos(a),.91*Math.sin(a),.52,.41,.25,.36,.055).rotation.z=a
 }
 batch(coil);glow(root,c,0,0,.68,3.8,.7);
 return {root,coil}
}
export function buildSiege(g,body,bones){
 const sky=group(g),towers=sides.map(d=>conductor(sky,d)),deck=group(sky);
 // A tower cap below the jumping team, clear of the creature's path.
 const alloy=paint(0x403f55,.82,.36);
 box(deck,alloy,0,-9,5.93,9.6,18,4.5,.17);
 for(let i=-4;i<=4;i++){
  box(deck,steel,i*1.03,0,5.93,1,.1,4.4);
  box(deck,light(0x54c2ff),i*1.03,.069,3.85,.73,.03,.1);
 }
 for(const d of sides)box(deck,gold,d*4.59,.11,5.93,.11,.18,4.5);
 batch(deck);
 const gates=[3,6,9].flatMap((index,row)=>sides.map(d=>{
  const node=heart(bones[index],d*(1.42-row*.18),1.37-row*.19,.08,row===1?0xfe47bf:d<0?0x19bfff:0xff7900);
  node.root.rotation.x=-1.38;node.root.scale.setScalar(.76);
  return {...node,index,row,d}
 }));
 const core=heart(bones[0],0,-.18,2.46,pink);
 const jaws=sides.map(d=>{
  const a=group(bones[0],d*1.19,-.32,1.68);
  box(a,gold,d*.16,-.16,.47,.82,1.36,1.78,.17);
  for(let i=0;i<3;i++)box(a,black,d*.16,-.49+i*.3,1.38,.69,.15,.13,.04);
  batch(a);return a
 });
 const chunks=Array.from({length:32},(_,i)=>box(sky,i%3?gold:steel,0,0,0,.23+(i%4)*.1,.24,.69,.06));
 // The skyline drops away in the overhead tracking shot.
 const canyon=group(sky);
 box(canyon,0x23253b,0,-28,0,44,1,106);
 for(const d of sides){
  box(canyon,0xc19745,d*.4,-27.47,0,.2,.1,106);
  for(let j=-8;j<6;j++){
   box(canyon,0xaaa6b4,d*3,-27.47,j*6,.16,.1,3);
   box(canyon,j%3?0x4e505a:0xf6a947,d*4.9,-27.1,j*7+1,1.31,.9,2.73,.11);
  }
 }
 batch(canyon);
 function hide(){sky.visible=core.root.visible=false;for(const o of [...gates,...jaws]) (o.root||o).visible=false}
 hide();
 function begin({team,cool,stats,fight,combo,lastHero,onBack,city}){
  sky.visible=true;
  let stage=0,age=0,time=0,bank=0,speed=0,mark=0,lift=0,guard=0,charge=0;
  let lane=-1,row=0,side=-1,wind=6.6,alert=false,aim=0,open=0,hp=84;
  let rail=0,roll=0,zoom=0,camX=0,camY=onBack?10:5.38,camZ=onBack?17:10.18;
  let gazeY=2,gazeZ=-2.84,track=0,last=combo?0:-10,deadline=0,blast=10,origin=V(),ending=0;
  let stepTime=0,beaten=0,started=onBack?1:0;
  const acts=[],sources=Object.fromEntries(heroes.map(id=>[id,team[id].p.clone()]));
  for(const t of towers){t.broken=false;t.fall=0;t.mast.rotation.z=0}
  for(const n of gates){n.max=[16,19,21][n.row];n.hp=n.max;n.mark=0}
  const head=bones[0],mouth=()=>world(head,0,0,2.88);
  const pair=()=>gates.filter(n=>n.row===row&&n.hp>0);
  const name=['Twin Towers','Spine Run','The Heart'];
  const kit={cap:1.39,hulk:1.72,thor:2.38,hawkeye:1.13};
  function shatter(p,k){
   burst(p,k);sound('crash',project(p).x*100,.8);blast=0;origin.copy(p)
  }
  function change(n){
   stage=n;age=0;wind=n===1?4.8:5.3;alert=false;mark=lift=guard=charge=0;
   speed=0;aim=0;side=lane;acts.length=0;deadline=0;
   fight.zone=3+n;fight.area=name[n];
   sound('thunder',50,.72);s.shake=.29;
   sound('roar',50,.84);
   speak(n===0?'Leviathan inbound':n===1?'Overload! Jump aboard':'Core exposed',1.15)
  }
  change(0);
  function strike(id,dir,q){
   if(ending||time<deadline||cool[id]>.11)return;
   if(stage===1&&id==='hulk'&&dir!==lane){lane=dir;roll=1}
   const active=pair(),tag=stage===1?active.find(n=>n.d===(id==='hawkeye'?(q.x<.5?-1:1):lane))||active[0]:null;
   const dest=tag?pos(tag.root):mouth();
   if(!stage&&id==='hulk')dest.x-=dir*1.85;
   if(!stage&&id==='thor')dest.y+=1.78;
   if(stage===1&&id==='hulk'&&tag?.d!==lane)dest.copy(world(bones[2+row*3],lane,1.8,0));
   stats[id]++;s.orders++;deadline=time+.105;
   cool[id]=stage===1&&id==='hulk'?.7:kit[id];
   acts.push({id,dir,dest,tag,t:0,hit:false,delay:id==='hawkeye'?.14:id==='thor'?.36:.26});
   sound(id==='hawkeye'?'shot':'burst',project(dest).x*100,.45)
  }
  function input(k,d,q){
   if(k==='start'){d.begin=q;d.old=0;return}
   if(!d.begin||k==='cancel'||ending)return;
   const x=q.x-d.begin.x,y=(q.y-d.begin.y)/cam.aspect;
   if(Math.hypot(x,y)>.091){
    const sign=Math.abs(x)>Math.abs(y)*.83?Math.sign(x):2*Math.sign(y);
    if(sign!==d.old){strike(Math.abs(sign)===1?'hulk':sign<0?'cap':'thor',sign,d.begin);d.old=sign}
    d.begin=q
   }else if(k==='end'&&!d.old&&d.age<.5)strike('hawkeye',0,q)
  }
  function hitNode(n,power){
   if(!n||!n.hp)return;
   n.hp=Math.max(0,n.hp-power);
   if(!n.hp){shatter(pos(n.root),1.02);beaten++;n.root.visible=false}
  }
  function hit(a){
   const {id,dir,tag,dest}=a,linked=lastHero!==id&&time-last<2.85;
   combo=linked?combo+1:1;
   if(linked)fight.combinations++;
   lastHero=id;last=time;fight.best=Math.max(fight.best,combo);s.bestChain=Math.max(s.bestChain||0,combo);
   const tint={thor:blue,hulk:0xacff33,cap:0x33bcff,hawkeye:0xdb69ff}[id];
   fx.hit(dest,id==='hawkeye'?.61:1.04,tint,false);
   sound({cap:'rebound',hulk:'punch',thor:'thunder',hawkeye:'lock'}[id],project(dest).x*100,.7);
   if(!stage){
    if(id==='hulk'){
     const force=2.75+(lift>0?2.18:0)+(mark>0?1.31:0)+(charge>0?1.63:0);
     speed=dir*force;lift=0;speak(force>4?'Power Flip':'Body Check',.58)
    }else if(id==='cap'){lift=3.4;guard=2.25;speak('Shield Lift',.75)}
    else if(id==='hawkeye'){mark=5;speak('Anchored',.75)}
    else{charge=4.4;speed+=Math.sign(bank||speed)*2.35;speak('Thunder Roll',.75)}
   }else if(stage===1){
    const n=tag?.hp?tag:pair().find(n=>n.d===lane),other=pair().find(o=>o!==n);
    if(!n||id==='hulk'&&n.d!==dir)return;
    const close=lane===n.d;
    if(id==='hawkeye'){n.mark=5;hitNode(n,2.8);speak('Conductive',.58)}
    if(id==='hulk'){hitNode(n,n.mark?7:4);speak('Leap Strike',.59)}
    if(id==='cap'){
     guard=1.6;hitNode(n,(close?6.6:2.1)+(n.mark?2.2:0));
     if(other&&n.mark){lightning(pos(n.root),pos(other.root),blue,.09);hitNode(other,4)}
     speak(close?'Armor Break':'Glancing Blow',.56)
    }
    if(id==='thor'){
     hitNode(n,linked?7.4:4.5);
     if(other&&(other.mark||n.mark||row===1)){
      lightning(pos(n.root),pos(other.root),blue,.14);hitNode(other,8.5);speak('Double Arc',.63)
     }
    }
   }else{
    let power={cap:3,hulk:5,thor:6,hawkeye:2}[id];
    if(id==='cap'){guard=2.1;if(wind<2.1){open=4.2;power+=9;speak('Counterstrike',.8)}}
    if(id==='hawkeye'){mark=4.7;speak('Jaw Locked',.54)}
    if(id==='hulk'&&mark){open=4.2;speak('Jaw Breaker',.66)}
    if(id==='thor'&&guard){open=3.6;power+=3;speak('Shield Storm',.64)}
    if(linked)power+=2.4;
    if(!open)power*=.39;
    if(!linked&&hp<=power){power=Math.max(0,hp-1);speak('Finish with a team attack',1.2)}
    hp=Math.max(0,hp-power);
    if(!hp){ending=.001;shatter(mouth(),2.16);speak('Team Finisher',1.87)}
   }
  }
  function movement(dt,frame){
   started=clamp(started+frame*.81);
   const intro=ease(started),fly=stage===1?clamp(age*.65):0;
   track=mix(track,stage===1?1:0,2.5,frame);
   rail=mix(rail,stage===1?row*7.04:0,2.3,frame);
   roll=Math.max(0,roll-dt*1.89);stepTime=Math.max(0,stepTime-dt*1.6);
   city.position.set(0,-16+track*6,(time*6.8)%30);
   canyon.position.z=(time*8)%6;
   sky.visible=true;
   deck.position.y=-track*16-(1-intro)*2.5;
   deck.visible=track<.8;
   scene.fog.color.setHex(stage===1?0x353453:0x4d4161);
   body.scale.setScalar(1.24+track*.19+zoom*.18);
   body.position.set(bank,3.4+Math.sin(time*1.36)*.31+(1-intro)*2+clamp(lift)*.86-4*ending*ending,-1.71-(1-intro)*9-zoom*1.8);
   for(const [i,b] of bones.entries()){
    const wiggle=Math.sin(time*1.53-i*.53);
    b.position.set(wiggle*(.19+i*.165)-bank*clamp(i*.22)*.71,
     i*(.39-track*.4)+Math.sin(i*.63-time*1.66)*.27+(1-track)*Math.pow(i*.235,2),-i*(1.87-.021*i));
    b.rotation.set(.07*wiggle+(1-track)*i*.056,.15*Math.cos(time*1.53-i*.53),-.074*bank+.14*wiggle+ending*.8)
   }
   for(const [i,o] of jaws.entries()){
    o.visible=stage===2;o.rotation.z=sides[i]*(.14+clamp(open*2)*1.22);
    o.position.x=sides[i]*(.59+clamp(open*2)*.94)
   }
   core.root.visible=stage===2;core.coil.rotation.z+=frame*2.9;
   for(const n of gates){
    n.root.visible=stage===1&&n.hp>0;
    n.root.scale.setScalar(n.row===row?.77:.51);
    n.coil.rotation.z+=frame*(n.mark?6:1.5);
    n.mark=Math.max(0,n.mark-dt)
   }
   for(const t of towers){
    t.tower.visible=!stage||age<1.5&&stage===1;
    t.tower.position.z=-.45+(stage?age*7:0);
    if(t.broken){t.fall+=dt;t.mast.rotation.z=-t.d*clamp(t.fall*.76)**2*2.72}
   }
   const home={
    cap:V(-.91,.1,5.83),hulk:V(1.63,.1,5.28),hawkeye:V(-2.81,.1,4.76),thor:V(2.76,3.68+.43*Math.sin(time*3),2.54)
   };
   const foot=bones[1+row*3],previousFoot=bones[Math.max(0,row*3-2)];
   const positions={cap:[lane*1.05,1.51-row*.18,0],hulk:[-lane*.96,1.48-row*.18,-.84],hawkeye:[0,1.74-row*.18,1.37],thor:[-lane*2.49,3.16,-2.11]};
   for(const id of heroes){
    const h=team[id],p=home[id],u=positions[id];
    if(stage===1&&age<1.54)p.y+=Math.sin(Math.PI*fly)*4;
    const onBody=world(foot,...u);
    if(stage===1&&stepTime){
     onBody.lerp(world(previousFoot,...u),ease(stepTime));onBody.y+=Math.sin(stepTime*Math.PI)*1.58
    }
    p.lerp(onBody,track);
    if(stage===2)p.y+=Math.sin(Math.PI*track)*4.7;
    if(stage===1&&id==='cap'&&roll){p.x-=lane*roll*2.61;p.y+=Math.sin(roll*Math.PI)*1.9}
    h.p.copy(sources[id]).lerp(p,intro);h.p.y+=Math.sin(Math.PI*intro)*3.78;
    h.run=stepTime>0?.84:0;h.yaw=Math.PI+(stage===1?0:p.x*.09);h.guard=id==='cap'&&guard?1:0;
    h.tilt=track*.12*Math.sin(time*2);h.cast=0;h.lift=id==='thor'?.72:0;
    h.floor=id==='thor'?-12:track>.1?p.y-.03:.08;
    cool[id]=Math.max(0,cool[id]-dt);fight.cool[id]=clamp(cool[id]/(stage===1&&id==='hulk'?.7:kit[id]))
   }
   for(let i=acts.length-1;i>=0;i--){
    const a=acts[i],{id,dest}=a,h=team[id];a.t+=dt;
    const f=a.t/a.delay;
    if(f>=1&&!a.hit){a.hit=true;hit(a)}
    const k=f<1?ease(f):1-ease(clamp((a.t-a.delay)/.61));
    if(f>1&&k<=0){acts.splice(i,1);continue}
    h.cast=clamp(k*1.63);h.yaw=Math.atan2(dest.x-h.p.x,dest.z-h.p.z);
    if(id==='hawkeye'){
     ray(h.hand,h.hand.clone().lerp(dest,clamp(f)),0xde63ff,.053)
    }else{
     const aimAt=dest.clone();aimAt.z+=.74;aimAt.y-=stage===1?.31:1.04;
     const start=h.p.clone();start.y+=.81;h.p.lerp(aimAt,k);
     h.p.y+=Math.sin(Math.PI*k)*(id==='thor'?2.74:1.55);
     h.lift=k;h.tilt=k*(id==='hulk'?-.58*a.dir:.44);
     ray(start,h.hand,id==='hulk'?0x9af83f:blue,.064);
     if(id==='thor'&&f>.66&&f<1.93){
      lightning(dest.clone().add(V(-3,17,0)),dest,blue,.155);
      lightning(dest.clone().add(V(4,17,0)),dest,blue,.08)
     }
    }
   }
   blast+=frame;
   chunks.forEach((c,i)=>{
    c.visible=blast<1.6;
    if(c.visible){
     c.position.copy(origin).add(V(Math.sin(i*83)*6*blast,(i%7+3)*blast-10*blast**2,Math.cos(i*63)*blast*5));
     c.rotation.set(i+blast*i,.5*i,blast*4)
    }
   });
  }
  function warning(dt){
   wind-=dt;
   if(wind>1.96)return;
   if(!alert){
    alert=true;side=lane;aim=bank;sound('alarm',stage===1?50+side*32:50,.83)
   }
   const a=mouth(),b=team.cap.p.clone().add(V(0,1,0));
   if(stage===1){
    for(let j=0;j<6;j++){
     const i=j+row*3;
     const start=world(bones[i],side*1.36,1.68-row*.19,0);
     const end=world(bones[i+1],side*1.36,1.68-row*.19,0);
     ray(start,end,fire,.084+.07*Math.cos(14*time));
     if(wind<.42)lightning(start,end,fire,.17)
    }
    spot('danger',world(bones[2+3*row],side*1.35,1.84,0),sideName(side)+' discharge','#ff8065',.1,.065)
   }else{
    ray(a,b,fire,.031+.014*Math.sin(13*time));
    if(wind<.48)lightning(a,b,fire,.14)
   }
   if(wind>0)return;
   if(stage===1&&side!==lane){
    const node=pair().find(n=>n.d===side);
    if(node){lightning(world(bones[2+row*3],side*1.3,2,0),pos(node.root),fire,.18);hitNode(node,row===2?node.max:8)}
   }
   const safe=guard>0||(stage===0&&Math.abs(aim-bank)>1.52)||(stage===1&&side!==lane)||stage===2&&open;
   if(safe){burst(b,.57,'rebound');speak(stage===1&&side!==lane?'Backlash!':guard?'Blocked':'Evaded',.68)}
   else{
    burst(b,.73);fight.wounds+=2;combo=0;last=-10;
    if(fight.wounds>=3){fight.wounds=0;hurt(stage===1?'Switch sides or block the shock.':'Shield Lift can stop a charge.')}
    else speak('Line hit',.73)
   }
   wind=stage===0?6.2:stage===1?4.76:4.18;alert=false
  }
  function tilt(dt){
   const damping=mark||lift?.042:.235;
   speed-=bank*damping*dt;bank+=speed*dt;speed*=Math.exp(-1.18*dt);
   bank=clamp(bank,-3.46,3.46);
   for(const t of towers){
    if(!t.broken&&bank*t.d>=3.19){
     t.broken=true;speed=-t.d*3.73;mark=lift=charge=0;
     shatter(pos(t.top).add(V(0,-2,0)),1.87);speak(sideName(t.d)+' tower down',.9);wind=6.4;alert=false
    }
    if(!t.broken){
     const point=pos(t.top);lightning(point,world(head,t.d*1.45,.74,0),0xffac2e,.045,1);
     spot('tower'+t.d,point,sideName(t.d)+' tower','#ffde73',.16,-.041)
    }
   }
   const remain=towers.filter(t=>!t.broken);
   if(!remain.length){change(1);ride(0);return}
   fight.progress=(2-remain.length+(remain.some(t=>t.d*bank>0)?Math.abs(bank)/3.46:0))*14;
   fight.goal='Ram it into '+(remain.length===2?'both towers':sideName(remain[0].d)+' tower');
   s.event=alert?'Incoming charge · Shove or block':lift?'Off balance · Double shove':mark?'Anchored · Stack hits':'Swipe sideways to ram. Lift for power.';
  }
  function ride(dt){
   bank=mix(bank,0,4,dt);
   if(!pair().length){
    if(row===2){change(2);finale();return}
    row++;stepTime=.98;wind=4.65;alert=false;side=lane;roll=0;sound('catch');if(row===2)wind=3.4
   }
   for(const n of pair()){
    const p=pos(n.root);
    spot('plate'+n.d,p,n.mark?'Charged':n.d===lane?'Near':'Far',n.mark?'#df9fff':'#ffdb88',.18,-.06);
    Object.assign(s.hits.at(-1),{foe:true,hp:n.hp/n.max*100});
    if(n.mark)lightning(team.hawkeye.hand,p,0xb943ff,.033)
   }
   const nodes=pair();
   if(row===1&&nodes.length===2)lightning(pos(nodes[0].root),pos(nodes[1].root),pink,.07);
   fight.progress=28+gates.reduce((sum,n)=>sum+1-n.hp/n.max,0)*7;
   fight.goal=['Break both flanks','Break linked plates','Cut tail power'][row]+' '+beaten+'/6';
   s.event=alert?sideName(side)+' surge · '+(lane!==side?'Clear':'Dodge or block'):!nodes.some(n=>n.d===lane)?'Swipe across to reach the other side':row===1?'Linked plates share lightning damage':row===2?'Dodge to overload the tail':'Switch sides to hit up close';
  }
  function finale(){
   fight.progress=70+30*(1-hp/84);
   fight.goal='Break the heart';
   spot('heart',mouth(),open?'Core exposed':alert?'Charging':'Jaws shut',open?'#fff687':'#ff947a',.23,-.095);
   Object.assign(s.hits.at(-1),{foe:true,hp:hp/84*100,danger:alert});
   s.event=open?'Open! Chain hits now':mark?'Locked · Smash the jaws':'Pair Cap + Thor or Hawk + Hulk';
  }
  return {input,view(dt,frame){
   zoom=mix(zoom,stage===2?1:0,2.34,frame);
   const wide=1-track,push=acts.reduce((p,a)=>Math.max(p,Math.sin(clamp(a.t/.79)*Math.PI)),0);
   camX=mix(camX,wide*(bank*.47+zoom*Math.sin(time*.93)*2.83)+track*(lane*.9+Math.sin(time)*.61),3,frame);
   camY=mix(camY,wide*(10.9-zoom*5.47)+track*15.61+ending*3,3.3,frame);
   camZ=mix(camZ,wide*(17.36-zoom*4.86)+track*(5.7-rail),4,frame);
   gazeY=mix(gazeY,2.64+track*2.51,4,frame);gazeZ=mix(gazeZ,wide*(-2.8+zoom*2.6)+track*(-7.09-rail),4,frame);
   camera([camX,camY-.57*push,camZ-.82*push],[bank*wide*.67,gazeY,gazeZ],.457)
  },tick(dt,frame){
   if(s.mode==='lost')return;
   time+=dt;age+=dt;guard=Math.max(0,guard-dt);mark=Math.max(0,mark-dt);
   lift=Math.max(0,lift-dt);charge=Math.max(0,charge-dt);open=Math.max(0,open-dt);
   movement(dt,frame);
   if(ending){
    ending+=dt;
    if(ending<1.51){
     const p=pos(bones[Math.min(12,Math.floor(ending*8))]);
     lightning(team.thor.hand,p,blue,.159);lightning(p,p.clone().add(V(-2,20,0)),blue,.136);
     if(Math.floor(ending*4)!==Math.floor((ending-dt)*4))burst(p,1.64)
    }
    fight.progress=100;s.event='Leviathan Down';
    if(ending>2.2)finish('Widow is chasing Loki');
    return
   }
   if(time-last>2.85)combo=0;
   if(!stage)tilt(dt);else if(stage===1)ride(dt);else finale();
   if(dt&&!ending)warning(dt);
   fight.combo=combo;fight.siege={stage,bank,towers:towers.filter(t=>!t.broken).map(t=>t.d),row,lane,side,wind,open,hp,nodes:pair().map(n=>n.d)};
   s.tip=''
  }}
 }
 begin.hide=hide;
 return begin
}
