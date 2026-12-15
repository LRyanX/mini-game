import {alliance} from './alliance.js?v=eng06';
import * as T from 'three';
import {V,group,add,box,ring,rod,glow,orb,light,orient,ivory,steel,warm,black,gold,batch,paint,canvasMap,panel} from './art.js';
import {shock} from './storm.js';
import {fx,spawn,fly,path,s,phase,finish,speak,hurt,spot,unit,near,distance,project,plane,burst,ray,lightning,charge,camera,clamp,ease,assets,load,scene,cam,cast} from './field.js';
import {texture} from './captain.js';
import {sound} from './audio.js';
import {shadow,smoke} from './props.js';
const cyan=light(0x5dfcff),amber=light(0xff913e),rose=light(0xff4243),jade=light(0x69ff98),blue='#8bf7ff',yellow='#ffda82',red='#ffa093',green='#95ffb9';
const smooth=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-dt*rate));
function setting(color,density,brightness){scene.fog.color.setHex(color);scene.fog.density=density;scene.backgroundIntensity=brightness}
function look(a,p){a.yaw=Math.atan2(p.x-a.p.x,p.z-a.p.z)}
function tell(e,t){s.event=e;s.tip=t}
function bad(msg){speak(msg);sound('alarm',50,.49)}
function dash(a,to,sec,arc,then,side){
 s.orders++;sound('burst',project(a.p).x*100,.56);fly(a,to,sec,arc,then,side)
}
function crew(g,count){
 const p=group(g),people=[];
 for(let i=0;i<count;i++){
  const h=group(p,(i%3-1)*.51,0,Math.floor(i/3)*.52),skin=i%2?0x9a5b40:0xffc28d;
  const shirt=[0xf4b73e,0x3f5b83,0xae5343,0xa8e1e3,0xece7df][i%5];
  box(h,shirt,0,.87,0,.35,.54,.23,.062);orb(h,skin,0,1.28,0,.14,.166,.146);orb(h,0x251923,0,1.36,-.03,.15,.115,.154);
  for(let d of [-1,1]){rod(h,shirt,[.18*d,1.06,0],[d*.24,.68,.18],.065);rod(h,black,[d*.094,.68,0],[d*.105,.04,d*.08],.088)}
  shadow(p,h.position.x,h.position.z,.9,.68);h.scale.setScalar(.82+i%3*.065);batch(h);people.push(h)
 }
 return {p,run(t,moving){people.forEach((h,i)=>{h.position.y=Math.abs(Math.sin(t*10+i))*(moving?.15:.016);h.rotation.x=moving?.2:-.08})}}
}
function towerBlock(g){
 const b=group(g);const wall=paint(0x9a7465,.15,.76);
 for(const d of [-1,1]){
  box(b,wall,d*8,4,-1,3,9,32);
  for(let k=0;k<12;k++){
   const z=8-k*2.24;
   rod(b,ivory,[d*6.23,0,z],[d*6.23,6,z],.26);
   box(b,black,d*6.43,2.2,z+1,.2,3,1.31);
   box(b,warm,d*6.29,3,z+1,.22,.71,1)
  }
 }
 box(b,wall,0,4,-13,18,9,3);
 for(let i=-4;i<=4;i++){
  rod(b,0xd3ba97,[i*1.5,0,-11],[i*1.5,7,-11],.32);
  box(b,warm,i*1.5+.72,3,-11.44,.62,3,.13)
 }
 for(let i=0;i<5;i++)box(b,0x948177,0,.11*i,-8-i*.4,12,.18,3);
 box(b,0xd1b48e,0,7,-11.1,15,.54,1.2);
 for(const d of [-1,1])for(let k=0;k<3;k++){
  const x=(k+1)*1.5*d;box(b,0x7a252c,x,4.53,-10.63,.77,3.86,.09);box(b,gold,x,2.65,-10.58,.79,.124,.061);
  ring(b,gold,x,4.93,-10.56,.258,.042);
  box(b,ivory,x,.45,-10.97,.94,1.04,.94);box(b,gold,x,6.73,-10.94,.72,.14,.74);
  glow(g,0xff9732,x,1.25,-10.52,2.6,.74);
 }
 for(let i=0;i<4;i++)box(b,i%2?gold:ivory,0,7.34+i*.17,-11.1,15.4+i*.29,.15,1.5);
 
 batch(b)
}
export const plaza={title:'Showdown',place:'Stuttgart / Find the Cube',async setup(g){
 towerBlock(g);
 const ground=group(g);
 for(let x=-6;x<=6;x++)for(let j=-10;j<=8;j++)box(ground,(x+j)%2?0x42506c:0x384562,x,-.09,j,.982,.16,.986);
 for(let d of [-1,1])for(let i=-2;i<3;i++){
  const x=4.42*d,z=i*3.8;
  rod(ground,black,[x,0,z],[x,3.6,z],.063);orb(ground,warm,x,3.6,z,.19);glow(g,0xffbe63,x,3.6,z,2);
  box(ground,gold,d*3.68,.02,z,.056,.028,3.81)
 }
 batch(ground);
 const crowd=crew(g,9),lightningOrb=glow(g,0x41ff90,0,0,0,2.1),mirrors=[-1,1].map(d=>{
  const m=cast.loki.root.clone();m.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setHex(0xb2ffde)}});g.add(m);return m
 });
 const safe=ring(g,light(0x69ffda),1.75,.03,.12,1.16,.026);safe.rotation.x=Math.PI/2;
 const sigil=shock(g,0x18f986),inner=shock(g,0x93ff57);
 const storm=group(g);
 for(let i=0;i<12;i++){
  const stone=box(storm,steel,0,0,0,.11+.12*(i%3),.13,.32);
  stone.rotation.set(i*6,i*4,i);
 }
 const glowLight=add(g,new T.PointLight(0x21ff9a,14,7));
 return ()=>{
  setting(0x161939,.042,.16);cast.loki.scepter.visible=true;
  const cap=spawn('cap',-.65,0,4.57,-2.67),iron=spawn('iron',-1.68,1.43,-.18,2.67),loki=spawn('loki',.02,0,-3.94,.22);
  crowd.p.position.set(1.78,0,.07);
  const target=V(1.67,0,-.9),ward=V(1.74,.92,.4);
  let parry=0,braced=false,guard=false,shot=0,fade=0,real=1,lock=false,rush=false;
  const sites=[-2.6,0,2.6].map(x=>V(x,0,-4.06+Math.abs(x)*.37));
  function startMirrors(){
   real=Math.floor(Math.random()*3);loki.p.copy(sites[real]);mirrors.forEach((m,i)=>m.position.copy(sites.filter((_,k)=>k!==real)[i]));phase(1);
   dash(iron,[-2.42,1.16,1.16],1.16,.52,()=>{iron.yaw=2.45});sound('alarm')
  }
  function save(){
   if(rush)return;rush=true;dash(cap,target,.81,.74,()=>{
    guard=true;cap.guard=1;look(cap,loki.p);sound('clang');fx.hit(cap.hand,.93,0x27eeff);s.saved+=9;
   },-.53)
  }
  return {view(dt,frame){
   const k=smooth(fade,s.phase?1:0,2,frame);fade=k;
   const v=!s.phase&&rush?clamp(1-cap.p.z/4.57)*(1-satBack()):0;
   function satBack(){return clamp((shot-1.7)*1.9)}
   camera([-.35+k*1.12-2.32*v,4.51+k*1.94-v*2,9.7-k*.95-4.34*v],[.03+v*.97,1.17+v*.24,.31-k*1.29-2.48*v],.341+.078*v)
  },input(k,d,q,id){
   if(k!=='end'&&k!=='move'&&k!=='start')return;
   if(!s.phase){
    if(k==='start'&&!rush)save();
    if(k==='end'&&rush&&!parry){
     if(guard&&shot>=.52&&shot<2.18&&d.age>.21){
      parry=1;cap.cast=1;fx.hit(cap.hand,1.56,0x0eb9ff,true);sound('rebound');speak('Beam deflected',1)
     }else if(guard){bad('Hold until impact, then release')}
    }
   }else if(s.phase===1&&s.age>.57&&k==='end'){
    const index=sites.findIndex((p,i)=>id==='suspect'+i||near(q,p.clone().add(V(0,1.35,0)),.21));
    if(index===real){
     phase(2);iron.cast=1;fx.hit(loki.p.clone().add(V(0,1,0)),.9,0x1edcff);sound('catch');
     mirrors.forEach(m=>fx.hit(m.position.clone().add(V(0,1,0)),.72,0x53ff86));
     speak('Illusions down',1)
    }else if(index!==-1)hurt('Decoy! Look for a shadow.')
   }
  },tick(dt,frame){
   const source=loki.p.clone().add(V(.37,1.99,.22));glowLight.position.copy(source);lightningOrb.position.copy(source);lightningOrb.visible=!s.phase;glowLight.intensity=0;
   mirrors.forEach(m=>m.visible=s.phase===1||s.phase===2&&!lock);
   safe.visible=!rush;storm.visible=sigil.visible=inner.visible=!s.phase&&!parry;
   const orbCenter=V(.11,1.46,-4.86),time=s.time;
   if(!s.phase){
    sigil.position.copy(orbCenter);inner.position.copy(orbCenter);
    sigil.scale.setScalar(2.54+.18*Math.sin(time*3));inner.scale.setScalar(2.1);
    sigil.rotation.z=time*.72;inner.rotation.z=-time;inner.rotation.x=.45*Math.sin(time);
    storm.children.forEach((o,i)=>{const a=i*2.4+time*.63;
     o.position.set(2.37*Math.sin(a),1.52+2.11*Math.cos(a),-3.66+.74*Math.sin(time+i));o.rotation.x+=frame*2
    });
    glowLight.intensity=parry?1:32;
    if(!rush){
     spot('crowd',ward,'Protect them',yellow,.22,-.11);
     tell('Shield the crowd from Loki','Hold to block. Release on impact.');
     for(let i=0;i<3;i++){
      const a=time*1.45+i*2.094;
      lightning(source,orbCenter.clone().add(V(Math.sin(a)*2,Math.cos(a)*2,0)),0x12ee68,.036,1)
     }
    }else if(!guard){tell('Cap moves in','Keep holding');ray(cap.hand,V(-.62,1,4.57),0x0086ff,.07)}
    if(guard){
     shot+=dt;crowd.p.position.x+=dt*1.12;crowd.p.position.z+=dt*3.33;
     if(!parry){
      const f=clamp(shot/.55);
      ray(source,source.clone().lerp(cap.hand,f),0x05e961,.128);
      if(f===1){lightning(source,cap.hand,0x06fe91,.08);if(!braced){fx.hit(cap.hand,1.14,0x0eed9d);braced=true;sound('clang')}}
      cap.p.z=-.9+Math.min(.6,shot*.37);cap.guard=1;
      tell('Loki is pushing Cap back',f<1?'Brace the shield':'Release now!');
      if(shot>2.18){hurt('Release at impact');shot=0;braced=false}
     }else{
      parry+=dt;
      ray(cap.hand,iron.hand,0x1fbfff,.103);lightning(iron.hand,source,0x3abcff,.12);iron.cast=1;
      tell('Deflected','Iron Man redirects the beam');
      if(parry>1.66){fx.hit(source,1.3,0x38ddff);startMirrors();crowd.p.visible=false}
     }
    }else crowd.p.visible=true;
    crowd.run(time,guard)
   }else if(s.phase===1){
    tell('Only the real Loki casts a shadow','Swipe at the real Loki');
    mirrors.forEach(m=>m.position.y=.21+.16*Math.sin(time*4));sites.forEach((p,i)=>spot('suspect'+i,p.clone().add(V(0,1.33,0))));iron.cast=.13
   }else if(s.phase===2){
    tell('Surrounded','Iron Man pins Loki. Cap strikes.');ray(iron.hand,source,0x53bfff,.11);
    if(!lock){lock=true;cap.guard=0;dash(cap,loki.p.clone().add(V(.47,0,.74)),.73,.67,()=>{
     cap.cast=1;burst(loki.p.clone().add(V(0,1,0)),1.23,'clang');loki.tilt=-.55;phase(3);
     dash(iron,[-1.04,1.03,-2],1.13,.65,()=>{look(iron,loki.p);iron.cast=1;finish('Loki captured · To the carrier')})
    },-1.12)}
   }
  }}
 }
}};
function deck(g){
 const b=group(g);
 box(b,0x273752,0,-.68,0,11,1.26,33);
 for(let j=-8;j<=7;j++){
  box(b,j%2?0x354452:0x3e4e62,0,-.05,j*2,10,.096,1.97);
  for(const d of [-1,1]){
   box(b,0xffce54,d*3.97,.012,j*2,.11,.015,2);box(b,ivory,d*.118,.01,j*2,.067,.017,1.1);
   box(b,black,d*5,.19,j*2,.33,.39,1.97);box(b,cyan,d*5,.4,j*2,.27,.043,.37)
  }
 }
 for(let k=-4;k<=4;k++)box(b,0xb0c3ca,k*.92,.01,-11,.49,.018,3.2);
 batch(b);assets['aircraft-carrier'](g,-16,-3,-37,11,.26);
 for(let i=0;i<3;i++)assets['shipping-container'](g,(i%2?-1:1)*4.38,0,-10+i*4,1.71,.13);
}
const deckAssets=()=>load('aircraft-carrier','shipping-container','jet-engine-turbofan');
export const engine={title:'Free Fall',place:'Helicarrier / Engine 3',warm:deckAssets,async setup(g){
 await Promise.all([deckAssets(),load('coast-guard-rescue-helicopter')]);deck(g);
 const landing=group(g,0,.025,5.1);
 ring(landing,warm,0,0,0,2.37,.083).rotation.x=-Math.PI/2;
 for(const d of [-1,1])box(landing,ivory,d*.72,.02,0,.29,.045,2.53);
 box(landing,ivory,0,.02,0,1.44,.045,.29);
 const engines=[-1,1].map(d=>{
  const pod=group(g,d*4.1,0,4.6);
  orb(pod,black,0,0,0,1.16,.74,1.72);
  for(let i=0;i<3;i++)ring(pod,i===1?cyan:steel,0,.27+i*.19,0,1.1-i*.14,.09).rotation.x=Math.PI/2;
  glow(pod,0x00cbff,0,.7,0,3);
  return pod
 });
 const rescue=group(g);
 assets['coast-guard-rescue-helicopter'](rescue,0,0,0,2.4,-1.07);
 const rotor=group(rescue,0,2,0);
 for(const d of [-1,1])box(rotor,black,d*1.7,0,0,3.38,.035,.14);
 const capBase=V(-2.18,1.74,-2.18);
 const tower=group(g,-2.09,0,-3.7),arm=group(tower,0,2.28,1.23);
 box(tower,steel,0,.84,0,2.93,1.66,3.5);box(tower,black,0,1.65,0,3,.16,3.5);
 const lever=box(arm,rose,0,0,.41,.92,.19,.21,.04);for(const k of [-1,1])rod(arm,ivory,[k*.3,0,0],[k*.3,0,.42],.057);
 box(tower,steel,0,2.21,.84,1.34,1,.78,.06);
 const fan=group(g,1.64,1.72,-3.72);
 assets['jet-engine-turbofan'](g,1.64,-.3,-6,4.3);
 orb(fan,black,0,0,0,1.82,1.82,.21);ring(fan,steel,0,0,.16,1.8,.145);
 const spinner=group(fan,0,0,.3);
 for(let i=0;i<13;i++){const a=group(spinner);a.rotation.z=6.283*i/13;const blade=box(a,i===2?gold:steel,.22,.95,0,.25,1.31,.11,.048);blade.rotation.z=-.26;blade.rotation.y=.4}
 orb(spinner,ivory,0,0,.06,.33,.33,.33);const fire=glow(fan,0xff7732,0,0,.8,6);
 const fog=smoke(g,3,.3,-5);
 return ()=>{
  g.rotation.z=0;rescue.visible=false;arm.rotation.x=0;lever.material=rose;
  setting(0x9aaec6,.016,1.23);
  const cap=spawn('cap',-1.04,0,3,-2.9),iron=spawn('iron',1.47,.9,1.66,2.8);
  let on=false,fix=false,spinning=0,spin=0,arrived=false,drive=0,roll=0;
  const tp=V(-2.05,2.42,-2.31),fp=V(1.64,1.72,-3.2);
  let bank=.24,rate=0,trim=0,power=0,descent=0,engaged=false,warning=false,damaged=0;
  const gust=Math.random()<.5?-1:1;
  function balance(dt){
   const u=descent/13.5,wind=.31*Math.sin(u*8.6+.89)+gust*.26*Math.sin(u*17);
   power=smooth(power,trim,6,dt);
   rate+=(wind+.91*power-1.05*bank-1.54*rate)*dt;
   bank=clamp(bank+rate*dt,-.52,.52);
   const tilt=Math.abs(bank),safe=tilt<.155;
   if(engaged&&tilt>.45){
    damaged+=dt;
    if(damaged>1.25){hurt('Deck tipping! Boost the low side.');damaged=0;rate=-bank*.5;bank*=.56;trim=0}
   }else damaged=0;
   if(tilt>.32&&!warning){warning=true;sound('alarm',bank>0?18:82,.57)}
   if(tilt<.22)warning=false;
   if(engaged&&tilt<.27)descent=Math.min(13.5,descent+dt*(safe?1:.65));
   g.rotation.z=bank;
   cap.p.copy(g.localToWorld(capBase.clone()));cap.tilt=bank;cap.guard=1;cap.floor=cap.p.y;
   iron.p.set(power*3.56,1.46+Math.cos(s.time*3)*.25,9.21);iron.floor=-5;
   iron.tilt=-power*.51;iron.lift=.9;
   for(const [i,e] of engines.entries()){
    const d=i*2-1,pressure=clamp(.34+d*power*.66),p=e.getWorldPosition(V());
    const end=p.clone().add(V(0,-1.5-pressure*4,0));
    ray(p,end,0x26bffa,.19+pressure*.28);
    if(d*power>.11)lightning(iron.hand,p,0x56cdff,.077,1);
    spot(d<0?'port':'starboard',p,d<0?'Port':'Starboard',safe?green:d*bank<0?red:blue,.18,.072)
   }
   rescue.visible=true;
   const touch=ease(clamp((u-.8)*5));
   rescue.rotation.z=-bank*(1-touch);
   rotor.rotation.y+=dt*24;
   const target=V(2.36*(1-u)*Math.sin(s.time*.69),.08+7.2*(1-u),5.1-6.3*(1-u));
   rescue.position.copy(g.worldToLocal(target));
   tell('Landing  '+Math.floor(u*100)+'% · Tilt  '+Math.round(tilt*57.3)+'°',!engaged?'Slide to boost the lower side':!safe?'Slide low. Center to ease off.':'Steady · Keep it level');
   if(descent>=13.5&&safe){speak('Landed',1);finish('Rescue flight secured')}
  }
  function send(id){
   if(id==='cap'&&!on){
    on=true;path(cap,[[[-1.52,0,.32],.87,0],[[ -2.18,1.74,-2.18],1.03,1.4]],()=>{cap.yaw=Math.PI;arrived=true;sound('clang');speak('Cap at the switch')})
   }
   if(id==='iron'&&!fix){
    fix=true;dash(iron,[.89,.61,-1.62],1.83,1.63,()=>{iron.cast=1;look(iron,fp);speak('Iron Man on the turbine')},1.02)
   }
  }
  function engage(){
   if(spin<.62){bad('Spin the blades faster');return}
   arm.rotation.x=1.18;lever.material=cyan;cap.cast=1;phase(1);burst(fp,.45,'clang');
   fly(iron,[2.54,1.1,1.58],1.27,1.62,()=>{iron.yaw=-2.53;phase(2);speak('Crosswind!',1.24)},1.14)
  }
  return {view(dt){
   const z=clamp((cap.p.z+2.2)/5.25);
   const f=s.phase===2?1:s.phase===1?ease(clamp(s.age/1.25)):0;
   camera([-.51*(1-f),6.66+z*.82+f*.93,7.12+z*2.68+f*10.88],[0,1.08+f*1.17,-1.88+z*2+f*5.63],.402+.049*f)
  },input(k,d,q,id){
   if(s.phase===2){
    if(k==='start'||k==='move'){engaged=true;trim=clamp((q.x-.5)*2.45,-1,1)}
    else trim=0;
    return
   }
   if(s.phase)return;
   if(k==='start'&&!on){send('cap');send('iron')}
   if(k==='move'&&fix){
    const c=project(fp),angle=p=>Math.atan2((p.y-c.y)/cam.aspect,p.x-c.x);
    const delta=angle(q)-angle(d.prev),turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    if(distance(q,c)>.052&&distance(q,c)<.52&&Math.abs(turn)<1.32){
     drive+=turn;spin=clamp(Math.abs(drive)/8);
     if(spin>.68&&!spinning){spinning=1;sound('catch')}
    }
   }
   if(k==='end'&&spin>=.62){if(arrived)engage();else spinning=2}
  },tick(dt,frame){
   fog(s.time);fire.material.opacity=s.phase?.16:.67+.18*Math.sin(s.time*13);
   if(s.phase)spin=1;
   else if(arrived&&spinning===2)engage();
   else if(!s.drag&&spinning!==2){drive*=Math.exp(-dt*.28);spin=clamp(Math.abs(drive)/8);if(spin<.6)spinning=0}
   spinner.rotation.z-=(drive<0?-1:1)*frame*(.25+spin*18);
   if(fix&&!iron.moving&&!s.phase)ray(iron.hand,fp,0x32e3ff,.08);
   if(s.phase===2){balance(dt);return}
   if(s.phase){tell('Power restored','Iron Man pulls clear');return}
   if(spin>.45)lightning(fp,tp,0xfdb752,.035,2);
   spot('switch',tp,arrived?'Ready':'Repairing',spin>=.62?green:yellow,.227,-.15);
   spot('fan',fp,fix&&!iron.moving?'Speed  '+Math.round(spin*100)+'%':'Stalled',spin>=.62?green:red,.277,-.152);
   tell('The carrier is banking left',spin<.62?'Circle the turbine to spin it':'Release to restore power!');
   if(dt){roll+=dt;cam.rotation.z=.026*Math.sin(s.time);if(roll>25){roll=10;hurt('Engine stall! Spin up faster.')}}
  }}
 }
}};
export const stealth={title:'Break the Spell',place:'Hangar / Free Hawkeye',warm:deckAssets,async setup(g){
 await deckAssets();deck(g);
 const cover=[V(-1.72,0,.65),V(1.68,0,-2.57)];
 for(const [i,p] of cover.entries()){
  const c=assets['shipping-container'](g,p.x,0,p.z,1.34,0);c.scale.x*=2;c.scale.z*=.7;
 }
 const zone=group(g,0,.039,-6.6);
 const cone=add(zone,new T.Mesh(new T.CircleGeometry(13.4,32,Math.PI/2-.247,.494),new T.MeshBasicMaterial({transparent:true,color:0xff3226,opacity:.47,depthWrite:false,side:T.DoubleSide})));
 cone.rotation.x=Math.PI/2;
 const aura=glow(g,0x39baff,0,1.69,-6.54,1.33,1);
 return ()=>{
  setting(0x4b5a84,.031,.44);
  const hawk=spawn('hawkeye',0,0,-6.63,0),widow=spawn('widow',.76,0,3.53,-2.56),cap=spawn('cap',-1.05,0,3.77,2.91);
  let t=0,noise=0,finishAt=0,stun=0;
  const end=V(.14,0,-6.33);
  zone.visible=aura.visible=true;hawk.cast=.94;
  const route=new T.CatmullRomCurve3([widow.p.clone(),V(-1.62,0,1.56),V(-.28,0,-.64),V(1.53,0,-1.74),V(-.03,0,-3.67),V(.14,0,-5.67)]);
  let meters=0,sprint=false,distraction=1,exposed=0;
  return {view(){
   const k=clamp((3.53-widow.p.z)/9.86);
   camera([.65-k*1.52,8.99-k*3.36,9.23-7.12*k],[0,.74,-1.29-k*4.38],.355)
  },input(k,d,q,id){
   if(s.phase)return;
   if(k==='start'&&d.id==='cap'&&distraction){
    distraction=0;noise=3.46;cap.cast=1;sound('clang');speak('Distracted! Move!');fx.hit(cap.hand,.72,0xffc64a);return
   }
   sprint=k==='start'||k==='move'
  },tick(dt,frame){
   t+=frame;noise=Math.max(0,noise-dt);stun=Math.max(0,stun-dt);
   if(s.phase){hawk.tilt*=.94;tell('Hawkeye is back','Leave the hangar');if((finishAt-=dt)<0)finish('A rift opens over New York');return}
   const angle=noise?-.62:Math.sin(t*1.48)*.56;zone.rotation.y=angle;hawk.yaw=angle;
   const v=widow.p.clone().sub(hawk.p);const inside=Math.abs(Math.atan2(v.x,v.z)-angle)<.228;
   if(noise){ray(hawk.hand,cap.hand,0xff734a,.026)}else cap.cast=0;
   if(inside&&sprint&&!noise&&!stun){
    exposed+=dt;ray(hawk.hand,widow.hand,0xff3212,.055);
    if(exposed>.31){hurt('Release to hide from the scan');stun=1.1;meters=Math.max(0,meters-.1);exposed=0;fx.hit(widow.hand,.61,0xff680e)}
   }else exposed=0;
   const running=sprint&&!stun;
   if(running)meters=clamp(meters+dt*.155);
   const dest=route.getPoint(meters);widow.p.copy(dest);look(widow,route.getPoint(clamp(meters+.04)));
   widow.guard=running?0:1;widow.run=running?1:0;const vault=Math.max(0,1-Math.abs(meters-.267)*15,1-Math.abs(meters-.697)*14);
   widow.p.y=(running?0:-.16)+Math.sin(vault*1.57)*1.59;widow.lift=vault*.56;
   if(distraction&&meters<.52)unit(cap,'Distract',blue);
   spot('hawk',hawk.p.clone().add(V(0,1.2,0)),noise?'Distracted':'Hawk',noise?green:red);
   tell(noise?'Cap draws his gaze':inside?'Spotted! Hide!':'Reach Hawkeye','Hold to sneak. Release in red.');
   if(meters>.996){phase(1);finishAt=1.86;widow.cast=1;zone.visible=aura.visible=false;
    dash(widow,end,.63,.96,()=>{burst(hawk.p.clone().add(V(0,1,0)),.73,'clang');hawk.tilt=-.88;hawk.cast=0});
    fly(cap,[1.21,0,-4.8],1.7,.29)
   }
  }}
 }
}};
let street;
const manhattan=()=>Promise.all([street??=texture('asphalt.jpg').then(map=>{
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(4,15);
 assets.pavement=new T.MeshStandardMaterial({map,roughness:.92,color:0xadaec3})
}),load('yellow-school-bus','yellow-taxi-cab','ruined-skyscraper','new-york-city-building','art-deco-skyscraper','coast-guard-rescue-helicopter')]);
function avenue(g,top=false){
 const b=group(g);
 for(let j=0;j<7;j++)for(let d of [-1,1]){
  const id=['new-york-city-building','art-deco-skyscraper','ruined-skyscraper'][(j+(d===1?1:0))%3];
  const a=assets[id](g,d*(top?14:11),top?-19:0,1-15*j,22+((j+11*d+33)%5)*6,-d*1.57);
  const size=new T.Box3().setFromObject(a).getSize(V());
  a.scale.x*=13/size.z;a.scale.z*=10/size.x
 }
 if(top)return;
 box(b,0x343a47,0,-.19,-26,22,.36,79);
 const road=add(g,new T.Mesh(new T.PlaneGeometry(22,79),assets.pavement),0,-.002,-26);road.rotation.x=-Math.PI/2;
 for(const d of [-1,1]){
  box(b,gold,d*.116,.009,-26,.08,.015,79);
  box(b,0x999a98,d*5.4,.04,-26,1.6,.14,79);
  for(let i=0;i<19;i++){
   box(b,ivory,d*2.41,.006,8-i*4,.12,.014,1.6);
   if(i%3===0){
    const z=7-i*4;
    rod(b,steel,[d*4.92,0,z],[d*4.92,5,z],.078);rod(b,steel,[d*4.92,5,z],[d*3.74,5.39,z],.064);box(b,warm,d*3.74,5.39,z,.54,.108,.47)
   }
  }
 }
 for(let j=0;j<3;j++)for(let i=-6;i<=6;i++)box(b,0xd2cfc9,i*.69,.014,-4-j*17,.43,.02,2.23);
 for(let j=0;j<5;j++)assets['yellow-taxi-cab'](g,(j%2?1:-1)*3.33,0,-17-j*8,1.37,j*.41-.48);
 batch(b)
}
function rubble(g,x,z){
 const p=group(g,x,0,z);
 for(let i=0;i<39;i++){
  const radius=(i/39)**.6;
  const a=box(p,[0x423c44,0x784e42,0x8e8983,0x635857][i%4],radius*Math.sin(i*13)*1.61,.22+1.4*(1-radius),radius*Math.cos(i*14)*1.72,.44+(i%3)*.24,.46,.85);
  a.rotation.set(i*.14,i*7,.5*Math.sin(i))
 }
 return batch(p)
}
// Parallax comes from moving formations and real projectiles crossing the skyline.
function invasion(g){
 const fleet=group(g),wings=[];
 for(let i=0;i<9;i++){
  const m=skiff(fleet);m.scale.setScalar(.45+.12*(i%4));wings.push(m)
 }
 const arch=rift(fleet),origin=V(0,15,-43);
 return (time,z=0,y=0)=>{
  fleet.position.set(0,y,z);arch.update(time,origin,11.4);
  wings.forEach((m,i)=>{
   const u=(time*(.088+i*.0023)+i*.383)%1,d=i%2?-1:1;
   m.position.set(d*(2+Math.sin(time*.67+i*5)*2.61+u**5*12),13-7.9*u+1.83*Math.sin(u*6.28+i),-41+47*u);
   m.rotation.set(.32-u*.57,d*u*.3,d*.54*Math.sin(i+time*1.2));
   const a=m.position.clone().add(fleet.position);
   ray(a,a.clone().add(V(-d*.49,.3,-2-u*4)),0x009dff,.047);
   if((i===1||i===6)&&u>.41&&u<.78){
    const b=V(d*5,y+.5,z-9);
    const v=clamp((u-.41)/.37);
    const end=a.clone().lerp(b,v);ray(end,end.clone().lerp(a,.19),0xff6516,.068);
    if(v>.9&&!m.userData.hit){m.userData.hit=true;fx.hit(b,1.18,0xff6811)}
   }else m.userData.hit=false
  })
 }
}
export const orders={title:'Take Command',place:'Manhattan / Divide the team',warm:manhattan,async setup(g){
 await manhattan();avenue(g);const assault=invasion(g);
 const bus=assets['yellow-school-bus'](g,-2.04,0,-9.25,2.25,0);
 if(new T.Box3().setFromObject(bus).getSize(V()).x>4)bus.rotation.y=Math.PI/2;
 const damage=rubble(g,-1.94,-3.14),exit=rubble(g,2.44,-5.59),ash=group(g),cloud=smoke(ash,2.72,.42,-5.4);
 const civ=crew(g,6),evac=group(g,0,0,-8.4),poles=group(evac);
 for(const d of [-1,1]){
  box(poles,steel,d*.94,1.4,0,.16,2.8,.21);box(poles,cyan,d*.94,2.4,0,.19,.27,.24)
 }
 panel(poles,0,2.86,0,2.26,.6,'SUBWAY','#006c61','#ffffff');
 batch(poles);
 return ()=>{
  setting(0x75526a,.014,.74);
  const cap=spawn('cap',0,0,4.14,-2.91),hulk=spawn('hulk',-1.62,0,1.08,2.65),iron=spawn('iron',1.93,1.55,1.6,-2.54);
  const sites=[{id:'bus',label:'Bus',pos:V(-1.91,1.29,-3.41),mesh:damage,eta:14},{id:'door',label:'Subway',pos:V(2.34,1.37,-5.43),mesh:exit,eta:11}];
  for(const n of sites){n.mesh.visible=true;n.mesh.scale.setScalar(1);n.mesh.position.y=0}
  civ.p.position.set(2.23,0,-7.36);civ.p.visible=false;bus.position.z=-9.25;
  let march=0,chosen=null,hold=false;
  const urgent=sites[Math.floor(Math.random()*2)];
  urgent.eta=6.65;
  sites.find(n=>n!==urgent).eta=14;
  function dispatch(a,n){
   if(!a||!n||a.task||n.who){bad('Send help to both sites');return}
   chosen=null;n.who=a;a.task=n.id;
   cap.cast=1;
   fly(cap,[n.pos.x*.21,0,sites.every(o=>o.who)?.42:2.18],.84,.07,()=>{look(cap,n.pos);cap.cast=1});
   sound('safe',project(n.pos).x*100,.61);
   const smash=a===hulk,dest=n.pos.clone().add(V(0,0,1.41));dest.y=smash?0:1.38;
   a.lift=smash?.93:0;
   dash(a,dest,smash?2.14:1.68,smash?3.18:1.61,()=>{
    a.lift=0;a.cast=1;n.work=0;look(a,n.pos);if(smash){burst(n.pos,1.3);a.guard=.8}
   },smash?-.49:.48)
  }
  function lead(){
   if(hold)return;hold=true;cap.guard=.95;speak('Cap leads the way');sound('clang');s.orders++;
   path(cap,[[[1.46,0,-3.45],1.68,.12],[[.13,0,-8.04],1.92,.14]],()=>{s.saved+=6;speak('Passengers safe');phase(2);cap.yaw=0;cap.guard=0});
  }
  return {view(dt){
   march=smooth(march,s.phase>0?clamp((-cap.p.z+.15)/8):0,2.6,dt);
   camera([.71-1.47*march,8.28-2.48*march,10.32-7.1*march],[0,.45,-.81-5.87*march],.375)
  },input(k,d,q,id){
   if(s.phase===1&&k==='end'&&d.len>.08&&(id==='people'||q.y<.54)){lead();return}
   if(s.phase!==0)return;
   if(k==='start')chosen=['hulk','iron'].includes(id)?s.pawns[id]:null;
   if(k==='move'&&(chosen||d.id==='cap')){cap.cast=.93;look(cap,plane(q))}
   if(k!=='end'||d.len<.074)return;
   const n=sites.find(o=>o.id===id)||sites.find(o=>near(q,o.pos,.254));
   if(d.id==='cap')chosen=[hulk,iron].find(a=>!a.task);
   if(chosen&&n)dispatch(chosen,n);
   else bad('Swipe from a hero to a site')
  },tick(dt,frame){
   assault(s.time);ash.visible=!sites[1].done;if(ash.visible)cloud(s.time);
   cap.cast=Math.max(0,cap.cast-dt*1.3);
   if(s.phase===0){
    const officer=hulk.task?iron:hulk;
    const assigned=sites.every(n=>n.who);
    tell(assigned?'Clearing rubble':hulk.task?'Iron Man awaits orders':'Hulk is faster. Watch the clocks.',assigned?'Reach the evacuees':'Swipe Cap to a site for '+(officer===hulk?'Hulk':'Iron Man'));
    if(!assigned)spot('cap',cap.p.clone().add(V(0,1,0)),'Cap',blue,.17,.075);
    if(!hulk.task)unit(hulk,'Hulk');if(!iron.task)unit(iron,'Iron Man');
    for(const n of sites){
     if(n.done)continue;
     n.eta-=dt;if(n.eta<=0){hurt(n.label+',  needs backup');n.eta=9}
     if(!n.who){spot(n.id,n.pos,n.label+' '+Math.ceil(n.eta)+'s',n.eta<5?red:yellow,.235,-.089);continue}
     if(n.work==null)continue;
     n.work+=dt/(n.who===hulk?.91:4.16);
     if(n.who===iron){ray(iron.hand,n.pos,0x75eaff,.091);charge(n.pos,n.work)}
     n.mesh.scale.y=clamp(1-n.work*.93);n.mesh.position.y=.19*Math.sin(n.work*23);
     if(n.work>=1){
      n.who.cast=n.who.guard=0;n.mesh.visible=false;n.done=true;burst(n.pos,.74);
      if(n.id==='bus'){s.saved+=12;speak('Bus freed')}
      else{civ.p.visible=true;speak('Subway clear')}
      fly(n.who,[n.pos.x>0?3.52:-3.44,n.who===iron?1.67:0,-2.17],1.1,.56)
     }
    }
    if(sites.every(n=>n.done)){phase(1);cap.yaw=3.13;cap.guard=.5}
   }
   if(sites[0].done)bus.position.z+=frame*3.5;
   if(s.phase===1){
    tell('Road open','Lead Cap to the survivors');
    if(!hold){unit(cap,'Cap');spot('people',civ.p.position.clone().add(V(0,.82,0)),'Survivors',yellow)}
    if(hold){
     civ.p.position.lerp(V(.12,0,-8.7),dt*.74);
     cap.guard=1;ray(V(4,6,-10),cap.hand,0xff5928,.056)
    }
   }
   civ.run(s.time,hold);
   if(s.phase===2){civ.p.position.z-=dt*3;gate(civ.p,s.age);if(s.age>1.18)finish('More civilians need help')}
  }}
 }
}};
function gate(p,t){p.visible=t<.97}
function beast(g){
 const spine=[],armor=paint(0x332e48,.76,.34),shell=paint(0x957949,.85,.36);
 for(let j=0;j<13;j++){
  const p=group(g),body=group(p),r=j===0?1.42:1.55-j*.087;
  orb(body,black,0,0,0,1.63*r,.82*r,1.62);
  for(const d of [-1,1]){
   orb(body,armor,d*r*.85,.1,0,.82*r,.81*r,1.4);
   const fin=group(body,d*r*1.24,.13,-.12);fin.rotation.z=d*(j%2?.29:.65);fin.rotation.y=d*.63;
   orb(fin,shell,d*.57*r,0,0,1.16*r,.135,.48);
   orb(fin,light(0x54c5f4),d*.91*r,0,.18,.8*r,.042,.17);
   const plate=group(body,d*r*.94,.62*r,.14);
   plate.rotation.z=-d*.53;plate.rotation.y=-d*.27;
   box(plate,shell,0,.07,0,1.21*r,.34*r,1.85,.14);
   box(plate,armor,d*.14,.26,0,.71*r,.18,1.74,.07);
   box(plate,amber,d*.15,.35,.4,.051,.035,.68);
   for(let q=0;q<3;q++){
    const tooth=add(body,new T.Mesh(new T.ConeGeometry(.27*r,1.8*r,5),shell),d*(1.26+q*.22)*r,.16-q*.2,.1-q*.49);
    tooth.rotation.set(-1.88,0,-d*1.13)
   }
   if(!j){
    const jaw=group(body,d*1.17,-.31,1.67);jaw.rotation.z=d*.18;jaw.rotation.y=-d*.39;
    box(jaw,armor,0,0,0,.64,1.29,1.92,.21);
    box(jaw,shell,d*.29,.16,-.11,.18,.77,1.92,.07);
    const fang=add(jaw,new T.Mesh(new T.ConeGeometry(.28,1.53,6),shell),0,-.52,1.21);
    fang.rotation.x=2.3;
    const brow=group(body,d*.81,.57,1.69);brow.rotation.z=d*.39;
    box(brow,black,0,0,0,1.49,.77,1.18,.24);
    box(brow,shell,0,.34,.1,1.83,.27,1.27,.09);
    box(brow,rose,0,0,.597,1.21,.116,.07);
    glow(p,0xff2309,d*.87,.56,2.35,1.33,.9)
   }
  }
  box(body,armor,0,.69*r,.02,1.63*r,.57*r,1.98,.24);
  box(body,shell,0,.96*r,.01,.47*r,.22*r,2.06,.082);
  if(!j){
   box(body,black,0,-.22,1.61,1.76,1.34,1.23,.26);
   for(let i=-3;i<=3;i++)box(body,i%2?shell:steel,.19*i,-.24,2.24,.107,.87-.087*Math.abs(i),.19);
   box(body,armor,0,-.92,1.8,1.83,.33,1.31,.13)
  }
  batch(body);spine.push(p)
 }
 return spine
}
function portal(p){
 const root=group(p);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:{value:0}},vertexShader:'varying vec2 pt;void main(){pt=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 pt;uniform float clock;
 void main(){
   float r=length(pt);float a=atan(pt.y,pt.x);float t=clock;
   float spiral=sin(a*7.-r*25.+t*3.)*.015+sin(a*13.+r*14.-t*3.)*.013+sin(a*23.-t*1.5)*.009;
   float band=r-.62+spiral;
   spiral+=.01*sin(49.*a+t*6.);float f=exp(-abs(band)*17.)+.3*exp(-abs(band)*5.);
   float gas=.5+.5*sin(a*3.+t-r*33.+3.*sin(a*5.+r*6.-t)+sin(14.*a+15.*r+t)+.68*sin(a*29.+r*9.));
   vec3 c=mix(vec3(.001,.004,.026),vec3(.056,.046,.355),gas*r);
   c+=vec3(.04,.85,1.)*f*(.65+gas)+vec3(.74,.87,1.)*exp(-abs(band)*71.);
   c*=.28+.72*smoothstep(.25,.62,r);float alpha=1.-smoothstep(.59,.98,r);
   gl_FragColor=vec4(c,alpha);
   #include <colorspace_fragment>
 }`});
 const disc=add(root,new T.Mesh(new T.PlaneGeometry(2,2),mat));
 for(let i=0;i<3;i++){
  const arc=new T.Mesh(new T.TorusGeometry(.655+i*.041,.0043,4,62,3.92),i%2?cyan:light(0xffffff));
  arc.rotation.z=i*2.1;root.add(arc);
 }
 return {root,mat};
}
function skiff(g){
 const p=group(g),hub=group(p);
 orb(hub,steel,0,0,0,.72,.36,1.72);orb(hub,black,0,.16,.21,.59,.29,1.17);
 for(const d of [-1,1]){
  const fin=group(hub,.76*d,0,.02);fin.rotation.y=-.44*d;
  orb(fin,gold,0,0,0,.26,.23,1.53);orb(fin,black,0,.1,-.58,.16,.24,1.18);
  orb(fin,cyan,0,.0,1.22,.15,.15,.61);
  glow(p,0x24cfff,d*.51,0,1.73,1.54,.88)
 }
 batch(hub);return p
}
function platform(g,y,z){
 const h=group(g,0,y,z);
 box(h,steel,0,-.48,0,10,.93,9);
 for(let i=-4;i<=4;i++){
  box(h,i%2?0x3b4b61:0x44546d,i,-.03,0,.97,.05,9);
  if(i%2===0)box(h,cyan,i,-.37,4.52,1.22,.118,.09)
 }
 for(const d of [-1,1]){box(h,black,4.7*d,.18,0,.46,.35,9);box(h,cyan,4.51*d,.39,0,.15,.03,9)}
 batch(h);return h
}
export const ascent={title:'Shield Vault',place:'Stark Tower / Take a skiff',warm:manhattan,async setup(g){
 await manhattan();avenue(g,true);
 const deck=platform(g,0,4.1),roof=platform(g,23,-31);
 const craft=skiff(g),beam=glow(g,0x8be5ff,0,0,0,2),warning=ring(g,amber,0,0,0,1.1,.062);warning.rotation.x=Math.PI/2;
 const columns=group(g),blocks=[];
 for(let i=0;i<5;i++){
  const z=-6-i*4.3,d=i%2?-1:1,up=2+(-z-2)*.811;
  const x=d*(i===2?1.1:2.24);const h=up+2.26;
  const r=group(columns,x,h,z);box(r,black,0,-22,0,3.73,44,1.25);
  for(let k=0;k<6;k++)box(r,k%2?0x626a78:0x385276,0,-.61-k*1.32,.61,3.56,1.12,.27);
  box(r,gold,0,.076,0,3.8,.2,1.28);
  for(let k=-1;k<=1;k++)orb(r,rose,k*1.44,.22,.42,.125);
  blocks.push({x,z,r});batch(r)
 }
 return ()=>{
  setting(0x93a6ba,.016,.89);
  const cap=spawn('cap',.78,0,2.13,-2.79),nat=spawn('widow',-.58,0,4.84,-3.04);
  let x=0,clock=0,air=0,dir=0,zoom=0,run=0,from=0,locked=false;
  blocks.forEach(b=>{b.seen=false;b.r.visible=true});craft.visible=true;columns.visible=false;deck.visible=true;beam.visible=true;
  return {view(dt,frame){
   zoom=smooth(zoom,s.phase>0?1:0,1.5,frame);
   const k=zoom;
   camera([.21+nat.p.x*k*.57,4.6+(nat.p.y+1.14)*k,11.24+(nat.p.z-4.4)*k],[0,.87+nat.p.y*k,1.5+(nat.p.z-4.91)*k],.38)
  },input(k,d,q,id){
   if(s.phase===0&&k==='start')d.jumpWindow=Math.abs(x)<1.89;
   if(s.phase===0&&k==='end'&&d.len>.065&&!locked){
    if(!near(q,cap.p.clone().add(V(0,1,0)),.218)){bad('Use the shield as a ramp');return}
    if(Math.abs(x)>1.89&&!(d.jumpWindow&&d.age<.65)){bad('Wait for the skiff');return}
    locked=true;cap.guard=1;cap.lift=1;sound('catch');dash(nat,[.67,.92,2.24],.73,.47,()=>{
     cap.cast=1;sound('clang');nat.guard=.69;phase(1);
     dash(nat,[x,2.35,-1.72],1.48,2.23,()=>{
      nat.guard=.52;nat.yaw=Math.PI;phase(2);columns.visible=true;dir=x;deck.visible=false
     },-.91)
    })
   }
   if(s.phase===2&&(k==='start'||k==='move'))dir=clamp((q.x-.5)*8,-2.77,2.77)
  },tick(dt,frame){
   if(s.phase===0){
    clock+=frame;x=locked?x:3.27*Math.cos(clock*1.04);craft.position.set(x,1.93,-1.72);
    warning.visible=true;warning.position.set(x,.065,-.19);warning.material=Math.abs(x)<1.89?cyan:amber;
    cap.guard=.8;unit(nat,'Widow');unit(cap,'Vault',yellow);
    spot('craft',craft.position,Math.abs(x)<1.89?'Jump now':'Incoming',Math.abs(x)<1.89?green:yellow,.18,-.088);
    tell('Widow takes the skiff','Swipe Widow to Cap as it nears')
   }else if(s.phase===1){warning.visible=false;tell('Air relay','Board the skiff')}
   else if(s.phase===2){
    tell('Watch the gaps','Drag the skiff through the gaps');
    run+=dt*1.74;const z=-1.72-run;
    x=smooth(x,dir,6.6,frame);craft.position.set(x,1.93+run*.87,z);
    craft.rotation.z=(x-dir)*.12;nat.p.copy(craft.position).y+=.4;nat.tilt=craft.rotation.z;
    for(const b of blocks){
     if(!b.seen&&z<b.z+.31){
      b.seen=true;
      if(Math.abs(x-b.x)<1.88){hurt('Hit a wall! Aim for open space.');burst(nat.p,.78)}
      else sound('catch',50+x*14,.69)
     }
     b.r.visible=z>b.z-.31
    }
    if(z< -25.68){
     phase(3);nat.tilt=0;nat.guard=0;dash(nat,[.24,23,-30.1],1.47,2.71,()=>{burst(nat.p,.46,'clang');finish('Widow reaches the roof')});
    }
   }else{craft.position.x-=dt*8;craft.position.z-=dt*5;tell('Vault','Roof secured')}
   beam.position.copy(craft.position);beam.position.z+=1.64;
  }}
 }
}};
function device(g,x,z){
 const p=group(g,x,0,z);
 orb(p,black,0,.35,0,1.42,.46,1.42);
 for(let i=0;i<8;i++){
  const q=group(p);q.rotation.y=i*Math.PI/4;
  box(q,steel,0,.92,1.08,.41,1.04,.46,.084);box(q,cyan,0,1.28,1.33,.22,.19,.062)
 }
 for(let i=0;i<3;i++){
  const band=ring(p,i===1?cyan:gold,0,1.49,.0,1.02+i*.11,.042);
  band.rotation.x=1.34+i*.26
 }
 const core=box(p,cyan,0,1.57,0,.76,.76,.76,.08);
 glow(p,0x3aafff,0,1.6,.1,3.91);return core
}
export const tower={title:'The Last Key',place:'Rooftop / Take the scepter',warm:manhattan,async setup(g){
 await manhattan();avenue(g,true);platform(g,0,.42);
 const raid=invasion(g),core=device(g,1.67,-2.45),screen=orb(g,new T.MeshBasicMaterial({color:0x278bff,transparent:true,opacity:.29,depthWrite:false}),1.67,1.04,-2.45,2,2.61,2);
 const staff=group(g);rod(staff,gold,[0,0,0],[0,2.19,0],.042);orb(staff,cyan,0,2.15,0,.14,.26,.14);
 for(const d of [-1,1])orb(staff,gold,d*.146,2.16,0,.065,.41,.078);glow(staff,0x5dcfff,0,2.21,0,.89);
 const wards=[-1,0,1].map((side,i)=>{
  const p=group(g);
  const color=[0x59ee99,0xbf59ff,0xff9951][i];
  const gem=add(p,new T.Mesh(new T.OctahedronGeometry(.51),paint(color,.34,.21)));
  gem.scale.y=1.36;ring(p,light(color),0,0,0,.71,.034);glow(p,color,0,0,0,2,.88);
  return p
 });
 const spell=group(g);
 orb(spell,light(0xe9fff6),0,0,0,.29);glow(spell,0x27fc9c,0,0,0,2.74,1);
 const wakeRing=shock(spell,0x60ffce);wakeRing.scale.setScalar(.64);
 const coils=group(g);
 for(let i=0;i<3;i++){const b=ring(coils,light(0x8bd2ff),0,0,0,.75+i*.36,.057);b.rotation.x=.13;b.rotation.z=i*.4}
 return ()=>{
  setting(0x5c6893,.018,.59);
  const n=spawn('widow',1.01,0,3.63,-2.88),l=spawn('loki',-1.31,0,-1.55,.44),h=spawn('hulk',-1.34,0,3.43,3.03);
  let guard=0,u=0,ash=0,lock=false,latch=0,opening=-1,gap=-1;
  cast.loki.scepter.visible=true;staff.visible=false;screen.visible=true;const node=V(1.67,1.57,-2.45),pickup=V(-.28,0,.23);
  wards.forEach(p=>p.visible=true);spell.visible=true;
  let state='in',turn=0,clock=0,receiver=n,shot=V(),velocity=V(),bounces=0;
  const remaining=()=>wards.filter(p=>p.visible);
  function redirect(d,q){
   const dx=q.x-d.start.x,dy=(q.y-d.start.y)/cam.aspect;
   if(dy>-.06){bad('Fling the orb at a crystal');return}
   const finish=remaining().find(p=>near(q,p.position,.21));
   shot.copy(spell.position);
   velocity.set(dx,-dy*.88,dy*1.81);
   if(finish)velocity.subVectors(finish.position,shot);
   else{
    const center=project(shot),dir=new T.Vector2(dx,-dy).normalize();
    let best=.82;
    for(const p of remaining()){
     const pt=project(p.position),v=new T.Vector2(pt.x-center.x,(center.y-pt.y)/cam.aspect).normalize();
     if(v.dot(dir)>best){best=v.dot(dir);velocity.subVectors(p.position,shot)}
    }
   }
   velocity.normalize().multiplyScalar(8.2);bounces=0;state='out';clock=0;
   receiver.cast=1;receiver.guard=0;sound('rebound');fx.hit(shot,.85,0x28fcee);
  }
  function resetSpell(){
   turn++;receiver=turn%2?h:n;clock=0;state='in';h.cast=n.cast=0;h.guard=n.guard=0
  }
  function duel(dt){
   clock+=dt;
   const live=remaining(),source=l.hand.clone().add(V(0,.28,0));
   wards.forEach((p,i)=>{
    if(!p.visible)return;
    const side=i-1;
    p.position.set(side*2.33+.39*Math.sin(s.time*1.31+i),3.38+(i===1?1.14:0)+.27*Math.cos(s.time*1.77+i),-2.06+.35*Math.sin(s.time+i));
    p.children[0].rotation.y=s.time*2.7;p.rotation.z=s.time*(i%2?-1:1);
    ray(p.position,source,[0x20ed95,0xac51fe,0xff9621][i],.037);
    spot('rune'+i,p.position,['Curve','Bind','Bounce'][i],yellow,.2,-.064)
   });
   const hand=receiver.p.clone().add(V(0,1.34,.14)),ball=spell.position;
   coils.visible=true;coils.position.copy(l.p).y+=1.21;coils.rotation.y=s.time;
   if(state==='in'){
    const u=clamp(clock/2.16);
    ball.lerpVectors(source,hand,u);ball.y+=Math.sin(u*Math.PI)*1.43;
    if(wards[0].visible)ball.x+=Math.sin(u*Math.PI*2)*.68;
    receiver.guard=u;wakeRing.rotation.z=s.time*4;
    ray(source,ball,0x02f976,.06);
    if(u>=1){state='held';clock=0;fx.hit(ball,.73,0x17efaf);sound('catch')}
   }else if(state==='held'){
    ball.copy(hand);receiver.guard=1;
    if(clock>(wards[1].visible?3.85:6.6)){hurt('Overload! Fling at a crystal.');resetSpell()}
   }else{
    const before=ball.clone();ball.addScaledVector(velocity,dt);ray(before.addScaledVector(velocity,-.23),ball,0x1debbd,.107);
    if(Math.abs(ball.x)>3.61&&bounces<2&&wards[2].visible){velocity.x*=-1;ball.x=clamp(ball.x,-3.61,3.61);bounces++;sound('clang')}
    const hit=live.find(m=>ball.distanceTo(m.position)<1.12);
    if(hit){
     const i=wards.indexOf(hit);
     hit.visible=false;burst(hit.position,1.14,'clang');lightning(ball,source,0x50fdab,.11);
     speak(['Curve disabled','More catch time','Bounce disabled'][i]);
     if(remaining().length)resetSpell();
     else{spell.visible=false;coils.visible=false;s.age=0;lock=false;guard=0;l.tilt=-.39;fx.hit(source,1.53,0x82fcff,true)}
    }else if(clock>1.55){bad('Fling from the catch point');resetSpell()}
   }
   if(state!=='out')spot('spell',ball,state==='held'?'Return':receiver===h?'Hulk':'Widow',green,.17,.077);
   tell('Loki’s ward · '+(3-live.length)+' / 3','Fling the orb at any crystal')
  }
  return {view(dt,frame){
   ash=smooth(ash,s.phase>=2?1:0,2,frame);
   camera([-.85+ash*3.82,5.26-ash*1.72,10.55-ash*6.76],[ash*.98,1.08,-.29-ash*1.21],.356+ash*.046)
  },input(k,d,q,id){
   if(spell.visible){
    if(k==='end'&&d.len>.074){
     if(state==='held'||state==='in'&&clock>1.49)redirect(d,q);
     else if(state==='in')bad('Catch the orb first')
    }
    return
   }
   // A gesture begun on a lit opening remains valid during its follow-through.
   if(k==='start'){
    d.open=s.time-opening<.23;d.gap=s.time-gap<.23;return
   }
   if(k!=='end'&&k!=='move')return;
   if(!s.phase&&!lock&&k==='end'&&d.len>.083){
    if(id!=='loki'&&!near(q,l.p.clone().add(V(0,1,0)),.26)){bad('Intercept Loki');return}
    if(guard>.33&&!(d.open&&d.age<.75)&&s.time-opening>.13){hurt('Wait for Loki to cast');return}
    lock=true;
    dash(h,[-1.66,0,-.42],.73,.81,()=>{
     h.cast=1;l.tilt=-1.14;burst(l.p.clone().add(V(0,.83,0)),1.14);
     fly(l,[-3.3,.54,-1.97],1.09,1.2,()=>{l.tilt=-1.45;l.p.y=.48});
     cast.loki.scepter.visible=false;staff.visible=true;sound('clang');phase(1);fx.hit(l.hand,1.53,0x78ff43,true)
    },-.31)
   }else if(s.phase===1&&k==='end'&&!latch){
    if(s.age<.51){bad('Scepter rising');return}
    if(s.age>2.29){bad('Wait for the next toss');return}
    latch=1;
    dash(n,[-.21,0,.44],.74,1.12,()=>{
     phase(2);n.guard=.45;look(n,node);sound('catch');fx.hit(n.hand,.79,0x33ccff);
     dash(n,[.43,0,-1.09],1.04,.25,()=>{n.cast=1;latch=2;phase(3);sound('shot')})
    })
   }else if(s.phase===3&&k==='end'&&d.len>.08){
    if(id!=='gap'&&!near(q,node,.32)){bad('Aim for the Cube');return}
    if(u>.54||d.gap&&d.age<.75||s.time-gap<.13){screen.visible=false;phase(4);burst(node,1.35,'clang');n.cast=1}
    else bad('Wait for the field to shrink')
   }
  },tick(dt,frame){
   raid(s.time);core.rotation.y+=frame*1.66;core.rotation.x=.4;
   const volume=clamp(.41+.56*Math.sin(s.time*2.16));u=1-volume;
   screen.scale.set(1.26+volume,1.45+volume,1.26+volume);screen.material.opacity=.12+volume*.21;
   if(spell.visible){duel(dt);return}
   if(!s.phase){
    if(!lock)l.tilt*=.88;
    guard=clamp(.39+.66*Math.cos(s.time*2.19));coils.position.copy(l.p).y+=1.21;
    if(guard<=.33)opening=s.time;
    coils.visible=guard>.33;coils.rotation.y=s.time;coils.rotation.x=s.time*.82;
    unit(h,'Hulk',green);unit(l,guard>.33?'Shield up':'Exposed',guard>.33?red:green);
    tell('Loki still guards the device','Swipe Hulk at exposed Loki');
    if(guard<.2)ray(l.hand,n.p.clone().add(V(0,1,0)),0x4ef79c,.064)
   }else{
    coils.visible=false;
    if(s.phase===1){
     if(s.age>2.88&&!latch){hurt('Missed! Jump as it falls.');s.age=0}
     const a=clamp(s.age/2.63);
     staff.position.lerpVectors(V(-1.6,1,-1.22),pickup,a);staff.position.y+=Math.sin(a*Math.PI)*2.68+.14;staff.rotation.z=-6.8*a;
     const can=s.age>=.51&&s.age<2.29;
     spot('staff',staff.position,can?'Catch!':'Scepter',can?green:yellow,.19,-.064);
     tell('Hulk strikes the scepter','Release as the scepter rises')
    }else{
     staff.position.copy(n.hand);staff.rotation.set(-.03,.45,.28);
     if(s.phase===2)tell('Relay complete','Widow reaches the Cube')
     if(s.phase===3){
      if(u>.54)gap=s.time;
      tell('The barrier pulses','Swipe into the exposed Cube');
      staff.rotation.set(-1.04,-.62,.09);spot('gap',node,u>.54?'Strike':'Expanding',u>.54?green:red,.21,-.144)
     }
     if(s.phase===4){
      ray(n.hand,node,0x4dfaff,.073);tell('Device secured','Wait for Iron Man');
      if(s.age>1.18)finish('Keep the portal open')
     }
    }
   }
   if(s.phase<4){ray(node,V(1.67,12,-2.45),0x499bff,.167);lightning(node,V(1.67,13,-2.45),0x154eff,.076)}
  }}
 }
}};
function rift(g){
 const gate=portal(g);gate.root.scale.setScalar(5.8);
 const bloom=glow(g,0x159cff,0,0,0,11,.54);
 return {update(t,point,size){
  gate.root.position.copy(point);gate.root.scale.setScalar(size);gate.root.rotation.z=t*.49;gate.mat.uniforms.clock.value=t;
  bloom.position.copy(point);bloom.scale.setScalar(size*2.14)
 }}
}
export const flight={title:'Into the Rift',place:'Above New York / Iron Man',warm:manhattan,async setup(g){
 await manhattan();avenue(g,true);
 const gate=rift(g),carrier=group(g);
 orb(carrier,ivory,0,0,0,1.82,.248,.251);orb(carrier,black,1.18,0,0,.72,.241,.242);
 for(let i=0;i<4;i++){
  const a=group(carrier);a.rotation.x=Math.PI*.5*i;
  box(a,steel,-1.25,.27,0,.58,.43,.074);box(a,amber,-.41,.222,0,.2,.041,.17)
 }
 orb(carrier,light(0xffdc73),-2.16,0,0,.91,.15,.15);glow(carrier,0xff702b,-2.14,0,0,1.81);
 const stars=group(g);for(let i=0;i<120;i++){
  const angle=i*3.48,rad=2.7+i%9;
  box(stars,light(i%4?0x9be6ff:0xffdd96),Math.sin(angle)*rad,Math.cos(angle)*rad,-(i%40),.021,.021,.24+.131*(i%6))
 }
 batch(stars);
 const walls=Array.from({length:5},(_,i)=>{
  const g0=group(g);
  for(const d of [-1,1]){
   const tip=group(g0,d*3.11,0,0);
   box(tip,black,0,0,0,.88,1.23,1.61,.22);
   for(let j=-1;j<2;j++)box(tip,rose,-d*.39,j*.31,.32,.57,.11,.89);
   glow(tip,0xff2403,-d*.51,0,.34,2.32,.9)
  }
  return {g:g0,at:3.51+i*3.43}
 });
 const hull=group(g,0,14,-34);
 for(let i=-3;i<=3;i++){
  const q=group(hull,i*1.26,.38*Math.abs(i),0);q.rotation.z=.27*i;
  box(q,steel,0,0,0,1.12,3.7-.81*Math.abs(i),1.64,.16);
  for(let j=0;j<6;j++)box(q,j%3?amber:rose,0,.21*j-.34,.83,.88,.073,.08)
 }
 batch(hull);
 const wallY=(t)=>2+12*clamp(t/20);
 return ()=>{
  setting(0x394570,.011,.77);
  const iron=spawn('iron',-1.28,0,2.08,2.83);
  let lift=0,v=0,boost=false,t=0,passed=0,chain=0;
  const point=V(0,14,-47),left=Math.random()<.5?-1:1;
  const pattern=[left,-left,left,1,-1];
  walls.forEach((o,i)=>{o.sign=pattern[i];o.g.visible=false;o.g.position.set(0,wallY(o.at)+1.27+o.sign*.9,-3.6-o.at*2.11)});
  carrier.visible=true;carrier.rotation.set(0,0,0);stars.visible=hull.visible=false;
  return {view(dt,frame){

   const p=iron.p,y=wallY(s.age);
   if(s.phase===1)camera([2.3+Math.sin(t*.62)*1.14,y+1.8+lift*.23,p.z+8.74],[0,y+2.24,p.z-3.5],.428)
   else if(s.phase===2)camera([3.39*Math.sin(s.age),16.26,-36],[0,15,-47],.53);
   else camera([.21+p.x*.5,2.28+p.y,p.z+7.4],[p.x*.25,2.45+p.y,p.z-4.32],.366)
  },input(k,d,q,id){
   if(!s.phase&&k==='end'&&!iron.moving&&d.len>.08){
    if(near(q,carrier.position,.3)||id==='incoming'){
     iron.lift=1;dash(iron,carrier.position.clone().add(V(0,-1.83,0)),1.35,1.7,()=>{
      phase(1);sound('catch');iron.yaw=Math.PI;carrier.rotation.y=1.57;fx.hit(iron.hand,.92,0x25afff)
     },.49)
    }else bad('Swipe at the target')
   }else if(s.phase===1){
    boost=k==='start'||k==='move';
    if(k==='start')sound('burst',50,.5)
   }
  },tick(dt,frame){
   t+=frame;
   if(!s.phase){
    if(!iron.moving)carrier.position.set(2.17*Math.sin(t*.95),3.42,-3.6);
    gate.update(t,point,11);unit(iron,'Iron Man');spot('incoming',carrier.position,'Missile',red,.226,-.082);
    tell('Iron Man takes it out of the city','Swipe at the missile to catch it')
   }else if(s.phase===1){
    const u=s.age,y=wallY(u);
    v=clamp(v+(boost?7.1:-6.3)*dt,-3.84,3.93);
    lift=clamp(lift+v*dt,-2.35,2.4);if(Math.abs(lift)>=2.35)v*=.6;
    const f=clamp((20-u)/2.9);
    iron.run=.46;iron.tilt=-v*.052;
    iron.p.set(f*1.07*Math.sin(u*.57),y+lift*f,-3.6-u*2.11);iron.floor=0;
    carrier.position.copy(iron.p).add(V(0,1.86,-.91));carrier.rotation.x=.31;
    gate.update(t,point,7.72);
    stars.visible=true;stars.position.copy(iron.p);stars.position.z+=s.time*7%6;
    for(const d of [-1,1]){
     const a=iron.p.clone().add(V(d*.21,.12,.1));
     ray(a,a.clone().add(V(.04,boost?-2.5:-.18,boost?3:1.4)),0x199dff,boost?.099:.043)
    }
    walls.forEach((o,i)=>{
     const dist=o.at-u;o.g.visible=dist<5.7&&dist>-.18;
     if(!o.g.visible)return;
     const a=o.g.position.clone().add(V(-2.71,0,0)),b=a.clone().add(V(5.42,0,0));
     lightning(a,b,0xff3212,.06,2);ray(a,b,0xff2607,.08);
     if(i===passed){
      const safe=lift*o.sign<-.18;
      spot('barrier',o.g.position,safe?'Clear':o.sign>0?'High grid':'Low grid',safe?green:red,.19,o.sign>0?-.056:.071);
      if(dist<=0){
       if(!safe){hurt('Clipped the grid! Adjust earlier.');burst(iron.hand,.86)}else{fx.hit(iron.hand,.58,0x00caff);sound('catch')}
       passed++
      }
     }
    });
    tell('Grids  '+passed+' / 5 · '+(v>0?'Rising':'Diving'),'Hold to rise. Release to dive.');
    if(u>=20){phase(2);iron.lift=0;carrier.visible=false;stars.visible=false;hull.visible=true;hull.position.z=-49;burst(point,2.36);sound('thunder')}
   }else{
    gate.update(t,point,Math.max(0,7.6-s.age*4));iron.tilt+=dt*1.34;iron.p.z+=dt*1.21;
    hull.rotation.z=s.age*.31;hull.position.y=14-s.age*s.age*.58;
    if(chain<5&&s.age>.52+.36*chain){
     burst(V([2.7,-3.1,.8,-1.8,0][chain],14+Math.sin(chain),-47.3),chain===4?2.5:1.18);chain++
    }
    if(s.age>2.3)hull.visible=false;
    tell('Mothership destroyed','Iron Man goes dark');
    if(s.age>3.04)finish('When should we close the portal?',1.67)
   }
  }}
 }
}};
export const close={title:'Bring Him Home',place:'Stark Tower / Close the portal',warm:manhattan,async setup(g){
 await manhattan();avenue(g,true);platform(g,0,1.8);
 const gate=rift(g),orbital=V(0,6.7,-8.4),core=device(g,1.68,.77),halo=glow(g,0xfff1bf,0,0,0,6,.9);
 const meteors=Array.from({length:5},(_,i)=>{
  const p=group(g);
  orb(p,steel,0,0,0,.31,.43,.41);orb(p,amber,0,.13,-.33,.23,.36,.75);glow(p,0xff5921,0,-.1,0,2.13,.9);
  return p
 });
 return ()=>{
  setting(0x5d738e,.017,.83);
  const nat=spawn('widow',.62,0,1.86,2.62),cap=spawn('cap',-1.04,0,3.44,-2.81),h=spawn('hulk',-2.65,0,-1.37,2.62),iron=spawn('iron',0,6.71,-11.2,0);
  let begun=false,guard=0,seq=0,defense=0,jump=false,caught=false,final=0;
  const key=V(1.68,1.69,.77);iron.tilt=.51;
  function catchUp(){
   jump=true;h.lift=1;dash(h,[-.69,1.46,-.17],1.12,2.1,()=>{
    h.guard=.8;h.lift=0;h.cast=1;iron.tilt=-1.31;burst(V(-.8,1.04,.21),.57,'clang');caught=true;speak('Caught!');
    fly(h,[-.46,0,1.31],1.13,1.18,()=>{finish('All six are home',2.15)})
   })
  }
  return {view(dt,frame){
   final=smooth(final,s.mode==='won'?1:s.phase>=2?.44:0,2.51,frame);
   camera([-.18+final*.82,3.63-final*.81,10.91-final*1.4],[0,2.66-.57*final,-1.21],.406)
  },input(k,d,q,id){
   if(k!=='start'&&k!=='move'&&k!=='end')return;
   if(s.phase===0){
    if(k==='start'){begun=true;cap.guard=1}
    if(k==='move'||k==='start')guard=clamp((q.x-.5)*9,-2.31,2.31);
    if(k==='end'&&id==='core'&&d.id==='widow'&&d.len>.1){hurt('Cover the roof first')}
   }else if(s.phase===1&&k==='end'&&(near(q,key,.277)||id==='core')){
    nat.cast=1;phase(2);sound('catch');burst(key,.96,'safe');fx.hit(orbital,2.96,0x148dff,true);sound('rebound')
   }else if(s.phase===2&&!jump&&k==='end'&&d.len>.06){
    if(s.age<.59){bad('Wait until he falls closer');return}
    if(d.start.y-q.y>.08||near(q,iron.p.clone().add(V(0,.86,0)),.34))catchUp()
   }
  },tick(dt,frame){
   const complete=s.mode==='won';
   const r=s.phase<2?5.16:Math.max(0,5.16-s.age*5.1);
   gate.update(s.time,orbital,r);
   if(r>.08){
    for(let i=0;i<3;i++){
     const a=s.time*1.37+i*2.094;
     lightning(orbital.clone().add(V(Math.cos(a)*r*.64,Math.sin(a)*r*.64,0)),orbital.clone().add(V(Math.cos(a+1.05)*r*.75,Math.sin(a+1.05)*r*.75,0)),0x117dff,.065)
    }
   }
   core.rotation.y+=frame*2;
   halo.visible=s.phase===1;halo.position.copy(iron.p).y+=1;
   for(const m of meteors)m.visible=false;
   if(complete){
    if(!s.pawns.thor){
     spawn('thor',-1.37,0,-1.72,.23);spawn('hawkeye',1.46,0,-1.31,-.31);
     fly(cap,[-.44,0,1.73],1.24,.06,()=>cap.yaw=.17);cap.guard=0;
     fly(nat,[1.43,0,1.22],1.17,.13,()=>nat.yaw=-.28);nat.cast=0;
     fly(h,[-2.54,0,.26],1.63,.15,()=>h.yaw=.58);h.cast=h.guard=0;
     fly(iron,[.1,1.59,-1.8],1.68,.41,()=>iron.yaw=0);iron.tilt=0;
    }
    core.parent.visible=false;
    return
   }
   core.parent.visible=true;
   if(s.phase===0){
    tell('Iron Man is still outside','Drag Cap to block debris');
    spot('core',key,'Wait',yellow,.15,-.119);
    if(!begun){unit(cap,'Cap');return}
    cap.p.x=smooth(cap.p.x,guard,8.8,dt);cap.p.z=2.67;cap.run=clamp(Math.abs(guard-cap.p.x)*1.3);cap.yaw=3.1+cap.p.x*.17;
    defense+=dt;const n=clamp(Math.floor(defense/2.24),0,4),v=(defense-n*2.24)/2.24;
    const m=meteors[n],x=[-1.98,1.65,-.74,2.02,-1.73][n];
    m.visible=true;m.position.set(x,6.2-4.96*v,-5.16+v*7.51);m.rotation.x=-.62;ray(m.position,m.position.clone().add(V(0,2.3,-3.7)),0xff5105,.137);
    spot('shard',m.position,'',red);
    if(v>.87&&seq===n){
     seq++;if(Math.abs(cap.p.x-x)<1.46){sound('clang');burst(cap.hand,.31,'catch')}else if(seq%2===0)hurt('Block debris with the shield');
    }
    if(defense>=11.21){phase(1);cap.run=0;iron.p.set(0,5.17,-6);sound('alarm');iron.tilt=.61}
   }else if(s.phase===1){
    iron.p.z+=dt*1.5;iron.p.y-=dt*.34;iron.tilt+=dt*.41;
    tell('Signal restored · He made it','Tap the Cube to close the portal');
    spot('core',key,'Close',green,.22,-.12);unit(iron,'Back',green);
    if(s.age>5.16){hurt('Close the portal now!');s.age=0;iron.p.set(0,5.17,-6)}
   }else{
    tell('Iron Man is falling','Swipe Hulk up to catch him');
    if(!jump){iron.p.set(-.18,4.89-s.age*.86,-3.42+s.age*1.02);iron.tilt=s.age*.94;
     unit(h,'Hulk',green);unit(iron,s.age>.59?'Catch him':'Falling',yellow);
     if(s.age>4.82){hurt('Iron Man slipped past');s.age=.05}
    }else if(!caught){iron.p.lerp(h.p.clone().add(V(-.24,.76,0)),dt*4.9);iron.tilt=-1.37}
    else{iron.p.copy(h.p).add(V(-.68,1.41,.42));h.yaw=.37}
   }
  }}
 }
}};

export const [convoy,titan]=alliance({manhattan,avenue,invasion,beast,skiff,crew,setting});
