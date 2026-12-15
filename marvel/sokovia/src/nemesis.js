import * as T from 'three';
import {V,group,add,orb,glow,light} from './art.js';
import {s,view,sky,actor,flash,tell,finish,hurt,fx,bolt,beam,pillar,boom,assets,clamp,ease,mix,project,TAU} from './engine.js';
import {stormfront} from './tempest.js';
import {sound} from './audio.js';
import {drone} from './city.js';
const red=0xff1806,blue=0x28dfff,gold=0xffae24,pink=0xff0738;
const plus=(p,x,y,z)=>p.clone().add(V(x,y,z));
const reach=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const arc=t=>Math.sin(Math.PI*clamp(t));
const names={ram:'Dive',cut:'Heat ray',field:'Gravity field',hook:'Pursuit',core:'Mind transfer'};
export const sever={title:'Ultron Strikes',assets:['rock','ruined-skyscraper','italian-apartment-building','baroque-church','roman-aqueduct','vision','iron','thor','ultron'],setup(g){
 const world=stormfront(g);
 const core=group(g);
 for(let i=0;i<2;i++)glow(core,i?red:0xffb96f,0,0,0,i?1.36:.45,.91);
 const satellites=[-1,1].map(d=>({d,p:drone(g)}));
 const chunks=Array.from({length:8},(_,i)=>{
  const p=group(g);const piece=add(p,new T.Mesh(new T.DodecahedronGeometry(.34+i%4*.103),new T.MeshStandardMaterial({map:assets.rock,flatShading:true,color:0x815765,roughness:.62})));
  piece.scale.y=.64;glow(p,red,0,0,0,1.76,.41);return p
 });
 const bar=document.createElement('div');bar.id='foeBar';bar.hidden=true;bar.innerHTML='<div><em>Ultron</em><strong></strong></div><section><b></b><i></i></section>';
 document.querySelector('main').appendChild(bar);
 const trail=bar.querySelector('b'),meter=bar.querySelector('i'),label=bar.querySelector('strong');
 return ()=>{
  sky(0x3e344c,.034,.56);world.restart();
  const u=actor('ultron',.52,.72,-1.85),a=actor('iron',-1.44,.17,1.04,2.8),v=actor('vision',2.27,1.6,-1.6,-1.39),b=actor('thor',-3.22,0,-3,.88);
  u.size=1.48;
  let x=-1.26,dx=0,rush=8,shift=8,throwT=8,rep=8,power=0,pulsing=false;
  let hp=277,air=false,elapsed=0,fall=0,phase='attack',move='ram',serial=0,locked=false,lock=x,base=2.66;
  let strike=false,evaded=false,stagger=0,stun=0,smash=0,launch=0,react=0,heroHit=0,streak=0,total=0;
  let weak=0,fractured=0,blocked=0,finishT=0;
  const launchPos=V(),dashOrigin=V(),flyOrigin=V(),launchHammer=V(),lastPos=V(),cam=V(.46,1.99,6.13),at=V(.08,1.78,-.25);
  let aim=-1,history=[],lastInput=-8,lastMode='',links=2;
  const clocks=()=>({vision:Math.max(0,3.05-shift),thor:Math.max(0,3.62-throwT)});
  const face=()=>plus(u.p,0,2.64,.21),chest=()=>plus(u.p,0,1.96,.31);
  const bank=()=>x>0?1:-1;
  function next(){
   serial++;elapsed=0;strike=locked=evaded=false;stun=0;
   if(phase==='transfer'){move='core';base=4.62;return}
   const types=air?['hook','field','cut','ram']:['ram','cut','field','hook'];
   const counter=history.slice(-3);
   move=types[serial%4];
   if(counter.length===3&&counter.every(m=>m==='gun')&&lastMode!=='field')move='field';
   if(counter.length===3&&counter.every(m=>m==='dash')&&lastMode!=='cut')move='cut';
   if(move===lastMode)move=types[(types.indexOf(move)+1)%4];
   lastMode=move;base=(move==='hook'?1.92:move==='field'?2.56:2.24)-(air?.24:0)
  }
  function hit(n,kind,heavy=false){
   if(phase==='end'||phase==='drop')return;
   if(phase==='transfer')return;
   const go=chest();const z=kind==='vision'?gold:kind==='iron'?blue:kind==='slam'?0x579aff:0xff6925;
   hp=Math.max(0,hp-n);react=.28;total++;s.hits++;
   if(s.t-lastInput>2.6)streak=0;
   streak++;lastInput=s.t;
   if(heavy){
    world.shatter(go,z,.88,54);fx.hit(go,.49,z);fx.accent(.135);sound('break',project(go).x*100)
   }else{world.shatter(go,z,.45,12);sound('clang',project(go).x*100,.47)}
  }
  function smashGround(p){
   world.shatter(p,0xff9226,1.36,96);fx.hit(p,.92,blue);sound('thunder');fx.accent(.18);
   for(let j=0;j<5;j++){
    const angle=j*2.4;
    bolt(p,plus(p,Math.cos(angle)*3.82,.13,Math.sin(angle)*3.82),blue,.058,1)
   }
  }
  function phaseStrike(){
   if(shift<3.05)return;
   shift=0;flyOrigin.copy(v.p);sound('phase',project(v.p).x*100);
   if(phase==='transfer')return;
   aim=bank()
  }
  function aimHammer(){
   if(throwT<3.62)return;
   throwT=0;launchHammer.copy(b.hand);sound('drive',24,.8)
  }
  function fire(){
   if(rep<.37)return;
   rep=0;pulsing=power>=2;
   if(pulsing)power=0;
   sound(pulsing?'cannon':'shot',project(a.p).x*100,.82);
   if(phase==='transfer')return;
   if(move==='field'&&!strike&&!stun&&elapsed>.41&&shift>1.19){
    blocked=.47;flash('Field deflects repulsors',.57);return
   }
   hit(pulsing?19:weak||stagger?7:3,'iron',pulsing);
   if(pulsing){flash('Full power unibeam',.67);stagger=.68}
  }
  function hurtHero(msg){
   heroHit=.62;streak=0;power=0;hurt(msg);
   world.shatter(plus(a.p,0,1,0),red,.87,44);sound('crash',project(a.p).x*100,.7)
  }
  function cutLink(){
   const alive=satellites.filter(q=>q.on);
   if(!alive.length)return;
   const q=alive[0];q.on=false;links--;base=elapsed+4.62;strike=locked=false;
   boom(q.p.position,.86);world.shatter(q.p.position,gold,1,52);power=2;
   flash('Relay offline · '+(2-links)+'/2',.74);
   if(!links){phase='end';finishT=0;lastPos.copy(u.p);sound('phase');flash('Vision has cut the last link',1.18)}
  }
  function resolve(){
   strike=true;
   if(phase==='transfer'){
    const relay=satellites.find(q=>q.on);
    if(relay){bolt(relay.p.position,a.p,red,.18);boom(a.p,.79);hurtHero('Ultron hit back! Swipe up to sever links')}
    return
   }
   const side=lock>0?1:-1,away=Math.abs(a.p.x-lock)>1.24,vision=shift<1.07;
   evaded=!!(stun||vision||away&&move!=='cut'||move==='cut'&&rush<.69||move==='field'&&throwT<1.03);
   if(evaded){
    power=Math.min(2,power+1);
    if(!stun&&move==='ram'&&!air&&away&&world.breakPier(side)){
     hit(13,'ram',true);stagger=1.1;fractured++;
     flash('Pillar destroyed',.85);smashGround(V(side*2.16,.32,2.58))
    }else if(!stun){
     stagger=.91;
     if(vision)flash('Phase shift',.62);
     else if(rush<.36){power=2;fx.accent(.17);flash('Perfect dodge · Unibeam ready',.85)}
     else flash('Dodged! Counter now',.58)
    }
   }else{
    hurtHero(move==='field'?'Gravity trap! Break it with lightning':move==='cut'?'Dash over the beam or call Vision':'Wait for target lock before dodging');
    if(move!=='cut')boom(plus(a.p,0,.62,0),.75)
   }
   if(move==='ram'||move==='hook')sound('break',50+side*32,.77);
   if(move==='cut')sound('cannon',50+side*34);
   if(move==='field')sound('thunder')
  }
  function beginDrop(){
   phase='drop';elapsed=0;stun=launch=stagger=smash=0;strike=false;lastPos.copy(u.p);shift=throwT=8;rep=8;
   sound('rip');flash('Ultron rips the bridge apart',1.2)
  }
  function beginTransfer(){
   phase='transfer';elapsed=0;strike=locked=stun=launch=smash=0;shift=throwT=9;hp=0;
   for(const d of satellites)d.on=true;
   move='core';base=5.5;flash('Ultron is moving his mind',.94);sound('alarm')
  }
  function response(k){
   if(phase==='end'||phase==='drop')return;
   if(k==='up'){phaseStrike();history.push('phase')}
   if(k==='down'){aimHammer();history.push('hammer')}
   if(k==='tap'){fire();history.push('gun')}
   if((k==='left'||k==='right')&&rush>.33){
    dx=k==='left'?-1:1;
    x=(Math.sign(x)===dx?-dx:dx)*1.56;dx=Math.sign(x);
    dashOrigin.copy(a.p);rush=0;history.push('dash');sound('drive',50+dx*41,.72)
   }
   if(history.length>6)history.shift()
  }
  return {chain:true,input:response,tick(dt,frame){
   const t=s.time;
   rush+=dt;rep+=dt;shift+=dt;throwT+=dt;elapsed+=dt;
   stun=Math.max(0,stun-dt);heroHit=Math.max(0,heroHit-dt);stagger=Math.max(0,stagger-dt);launch=Math.max(0,launch-dt);
   smash=Math.max(0,smash-dt);react=Math.max(0,react-dt);blocked=Math.max(0,blocked-dt);weak=Math.max(0,weak-dt);
   const drop=phase==='drop',fading=phase==='end',link=phase==='transfer';
   const duel=phase==='attack'||link;
   let remaining=base-elapsed,warning=move==='hook'?1.03:1.31;
   const dive=move==='ram'||move==='hook',cannon=move==='cut';
   if(duel&&!locked&&remaining<warning){
    lock=x;locked=true;launchPos.copy(u.p);sound(move==='field'?'rip':'danger',50+lock*21,.81)
   }
   const threat=duel&&locked&&!strike&&!stun;
   const closing=ease((.52-remaining)/.56);
   const charge=threat?clamp(1-remaining/warning):0;
   const height=air?1.14:0;
   const bossGoal=V(-bank()*(.53+.36*Math.sin(t*1.66)),height+.83+Math.cos(t*1.55)*.27,-1.26+Math.sin(t*1.3)*.5);
   if(s.mode==='ready'){
    u.p.copy(bossGoal);u.p.x=.33;u.p.z=-.74;u.p.y=.66+.13*Math.sin(t*1.8);
    v.p.set(1.83,1.34+.3*Math.sin(t*1.7),-.92);b.p.set(-2.41,.47,-2.11)
   }
   if(duel&&locked){
    if(dive){
     const pos=V(lock*1.41,height+.04,air?1.72:2.22);
     bossGoal.copy(launchPos).lerp(pos,closing);
     bossGoal.y+=arc(charge)*1.27;
     if(strike)bossGoal.lerp(V(-bank()*.83,height+.79,-1.86),ease((-remaining-.23)/.98));
    }else{
     bossGoal.x=lock>0?-.63:.63;bossGoal.y+=charge*.77;
    }
   }
   if(drop){
    const d=ease(elapsed/.75),up=ease((elapsed-.8)/1.15);
    bossGoal.copy(lastPos).lerp(V(0,3.28,-.51),d).lerp(V(.52,1.14,-2.14),up);
    if(elapsed>.67&&fall===0){
     for(const i of [-1,0,1]){world.shatter(V(i*2.4,.12,-.55),red,1.55,81);boom(V(i*2.62,0,-.78),1.24)}
     fx.accent(.28);sound('crash')
    }
    if(elapsed>.67)fall+=dt;
    if(elapsed>2.21){air=true;phase='attack';serial=-1;next();power=2}
   }else if(air)fall+=dt;
   if(fading){
    finishT+=dt;const q=ease((finishT-1.85)/1.72);
    bossGoal.copy(lastPos).lerp(V(.45,1.58,-.64),ease(finishT/.66));bossGoal.y-=q*15;bossGoal.z-=q*5
   }
   if(launch>0)bossGoal.y+=arc(1-launch/1.48)*2.56;
   if(smash>0)bossGoal.y*=1-ease(smash/.39)*.95;
   if(stagger>0&&dive&&strike&&!air)bossGoal.z=Math.max(bossGoal.z,.56);
   bossGoal.z-=react*1.65;
   u.p.lerp(bossGoal,1-Math.exp(-dt*(dive&&threat?19:12)));
   u.p.y=Math.max(fading?-19:0,u.p.y);
   const shot=chest();
   const back=arc(Math.min(1,heroHit/.62)),dash=arc(rush/.52);
   a.p.set(mix(a.p.x,fading?1.75:x,18,dt),height+.27+.107*Math.sin(t*3.3)+dash*(cannon?2.44:.61),1.51+back*.8);
   if(drop)a.p.y+=ease(elapsed/1.22)*1.14;
   if(fading)a.p.z=1.51-2.22*ease(finishT/.64);
   a.yaw=reach(a.p,u.p);a.tilt=-.78*dash*dx+.31*back;a.run=dash*.73;a.cast=fading?.83:clamp((.48-rep)*5);a.guard=back;
   a.floor=b.floor=u.floor=v.floor=air?-20:0;
   if(rush<.46)for(const d of [-1,1])beam(plus(dashOrigin,.14*d,.1,0),plus(a.p,.16*d,.1,.13),blue,.042*(1-rush/.47));
   u.yaw=reach(u.p,a.p)*clamp(1-closing*.73);u.lean=stagger?-.46:charge*.43+closing*(dive?.54:0);
   u.side=lock>0?1:-1;u.lift=drop?.87:move==='field'?.43:0;u.cast=cannon?charge:0;u.windup=dive?charge*(1-closing):0;
   u.punch=dive?closing*clamp((remaining+.56)*3):0;u.tilt=-.45*arc(closing)*u.side+.26*stagger;
   if(s.mode==='ready'){u.cast=.84;u.lean=.18;u.yaw=-.34;u.tilt=-.13;u.lift=.24;v.cast=.41}
   u.guard=move==='field'?1:0;u.crouch=.78*smash;u.recoil=react*3;
   if(fading){u.lean=-.48*ease(finishT/1.51);u.tilt=ease((finishT-1.82)/1.49)*4.84}
   if(duel&&remaining<=0&&!strike)resolve();
   if(duel&&remaining<-(stagger?.97:1.18)){next()}
   const ironTarget=plus(a.p,0,1.1,0),lockAt=V(lock,height+.92,1.55);
   core.position.copy(shot);core.scale.setScalar(.58+charge*.84);core.visible=!fading;
   if(duel&&dive&&remaining>1.05){
    for(let i=0;i<3;i++){
     const ang=t*3+i*TAU/3;
     const h=plus(shot,1.42*Math.cos(ang),1.39*Math.sin(ang),-.5);
     bolt(h,shot,red,.032,1)
    }
   }
   if(threat&&dive){
    for(let i=0;i<3;i++){
     const h=i-1;
     beam(plus(shot,.25*h,.06*h,.1),plus(lockAt,.08*h,.15*h,0),red,.012+charge*.026)
    }
    if(closing)for(let d of [-1,1])beam(plus(launchPos,.4*d,1.95,0),plus(u.p,.44*d,1.68,0),red,.149*arc(closing))
   }
   if(duel&&cannon&&!stun&&remaining<1.31&&remaining>-.45){
    const sweep=clamp((.42-remaining)/.83),end=V((sweep-.5)*9*Math.sign(lock),height+1,2.24);
    for(const d of [-1,1])beam(plus(face(),d*.081,0,.01),plus(end,d*.17,0,0),red,remaining>.41?.022:.133);
    if(remaining<.41)world.shatter(end,red,.48,4)
   }
   chunks.forEach((o,i)=>{
    const q=i*TAU/8+t*2.14;
    o.visible=duel&&move==='field'&&remaining<1.94&&remaining>-.5;
    if(!o.visible)return;
    const pos=plus(shot,Math.cos(q)*2.39,Math.sin(q)*1.94,-.31+.55*Math.sin(q*2));
    o.position.copy(pos).lerp(lockAt,ease((.55-remaining)/.68));
    o.rotation.set(t*1.93,i,t);
    if(!stun)beam(o.position,shot,red,.021);
    else o.position.y-=9*ease(1.2-stun)
   });
   for(const q of satellites){
    q.p.visible=link&&q.on;
    if(!q.p.visible)continue;
    q.p.position.set(q.d*2.21,3.97+Math.sin(t*2+q.d)*.49,-1.44);q.p.rotation.z=q.d*.27;
    bolt(shot,q.p.position,pink,.048,1)
   }
   // Vision passes through the shell and solidifies behind it. His forehead
   // beam pins a relay or a staggered target without any aiming cursor.
   const pass=clamp(shift/.72),solid=ease((shift-.39)/.38);
   const perch=V(bank()*-1.86,1.5+height+.39*Math.sin(t*2),-.4);
   if(shift<1.64){
    const exit=plus(u.p,aim*.74,.61,-1.07);
    perch.copy(flyOrigin).lerp(exit,pass);perch.y+=.42*Math.sin(pass*Math.PI);
    v.phase=arc(shift/1.02);
    if(shift>=.48&&shift-dt<.48){
     if(link)cutLink();
     else if(!fading&&!drop){
      hit(9,'vision',true);launch=1.48;weak=2.25;stun=1.14;stagger=1.12;
      flash('Density shift · Launch',.74)
     }
    }
   }else v.phase=0;
   if(fading)perch.set(-1.43,1.57,.47);
   v.p.lerp(perch,1-Math.exp(-dt*(shift<.82?22:6)));
   v.yaw=reach(v.p,u.p);v.lift=arc(shift/1.36)*.53;v.cast=shift<1.3?solid:.13;
   v.tilt=arc(shift/.79)*aim*.75;
   const mind=plus(v.p,0,1.82,.07);
   if(shift<.72)beam(flyOrigin.clone().add(V(0,1,0)),plus(v.p,0,1,0),gold,.076*arc(shift/.72));
   if((shift>.57&&shift<1.64&&!fading)||fading&&finishT<2.06)beam(mind,shot,gold,fading?.13:.061);
   if(throwT<1.62){
    const pull=ease(throwT/.48),ret=ease((throwT-.64)/.95);
    const tip=launchHammer.clone().lerp(shot,pull).lerp(b.hand,ret);
    tip.y+=arc(throwT/.48)*1.64+arc(ret)*.82;
    b.weapon=tip;b.spin=throwT*16;
    beam(plus(tip,.3,.19,.22),tip,blue,.064);
    if(throwT<.67)bolt(b.hand,tip,blue,.038,1);
    if(throwT>=.48&&throwT-dt<.48&&!fading){
     const heavy=launch>0;
     if(link){const q=satellites.find(o=>o.on);if(q){bolt(tip,q.p.position,blue,.11);base+=.82}}
     else{hit(heavy?22:9,'slam',true);if(heavy)flash('Vision × Thor · Thunder slam',.98)}
     if(heavy||move==='field'){stun=1.53;stagger=1.28}
     launch=0;smash=.86;smashGround(plus(u.p,0,.2,0))
    }
    if(throwT>.34&&throwT<.9)pillar(tip,13)
   }else b.weapon=null;
   const lift=arc(throwT/1.78);
   b.p.lerp(fading?V(-.84,4.18,-1.47):V(bank()*2.52,air?1.05+lift*1.8:lift*2.71,-2.45+lift*3.09),1-Math.exp(-dt*4.86));
   b.lift=.6*lift;b.cast=lift;b.yaw=reach(b.p,u.p);
   if(rep<(pulsing?.63:.3)){
    const origin=pulsing?plus(a.p,0,1.38,-.22):a.hand;
    const relay=link?satellites.find(o=>o.on):null;
    const end=relay?relay.p.position:shot;
    beam(origin,end,blue,pulsing?.15:.057);
    if(pulsing)for(let i=0;i<4;i++)bolt(origin,end,blue,.031,1)
   }
   if(blocked)beam(shot,plus(a.p,1.3,1,.7),red,.071*blocked*2);
   if(fading){
    if(finishT<1.89){beam(b.hand,shot,blue,.061);bolt(b.hand,shot,blue,.062,2);beam(plus(a.p,0,1.38,0),shot,blue,.089)}
    if(finishT>1.71&&finishT-dt<=1.71){world.shatter(shot,gold,1.39,136);boom(shot,1.26);fx.accent(.22);sound('rip')}
    if(finishT>3.6)finish(.87)
   }
   if(!drop&&!fading&&!link){
    if(!air&&hp<=150)beginDrop();
    else if(air&&hp<=0)beginTransfer()
   }
   world.paintWorld(t,frame,fall,u.p,charge);
   const target=V(0,height+1.76,-.53),eye=V(.33+Math.sin(t*.57)*.35,height+2.24,6.72);
   const impactZoom=clamp(stagger*1.42)*.68;
   if(dive&&locked&&remaining<.49){
    eye.x+=bank()*1.68*arc((.49-remaining)/1.5);eye.z+=1.33;target.z+=1.04
   }
   if(impactZoom){
    target.lerp(shot,impactZoom);
    eye.lerp(plus(shot,bank()*2.63,.61,4.13),impactZoom)
   }
   if(drop){eye.set(3.7,3.38+arc(elapsed/2.2)*3.26,8.42);target.copy(shot).multiplyScalar(.61)}
   if(link&&!fading){eye.z+=1.21;eye.y+=.43}
   if(fading){eye.set(-.39,2.24,5.91+3.63*ease((finishT-1.7)/1.59));target.set(0,2.94-3*ease((finishT-2.04)/1.53),-.64)}
   cam.lerp(eye,1-Math.exp(-frame*7));at.lerp(target,1-Math.exp(-frame*9));view(cam.toArray(),at.toArray(),.453);
   const cd=clocks();
   const hint=link?'Vision can cut the links to the drones':drop?'Bridge down! Take to the sky':fading?'Mind Stone locks onto the last fragment':s.mode==='ready'?'Dodge sideways to bait a pillar crash':launch?'Airborne! Use Thor to slam him down':power===2?'Unibeam charged · Tap to fire':move==='field'?'Field up! Overload it with lightning':cannon?'Dash over the sweeping heat ray':threat?'Locked! Dodge or phase through':'Fire repulsors. Punish staggers';
   tell(link?'Transferring · Relays '+links:fading?'Triple strike':drop?'Gravity shift':(air?'Air battle':'Broken bridge')+' · '+(streak>1&&s.t-lastInput<2.6?streak+' hits':names[move]),hint,
    ...(drop||fading?[]:[power>=2?'+Tap Beam':'Tap Fire','↔ Dash',cd.vision?'-Vision '+cd.vision.toFixed(1):'+↑ Vision',cd.thor?'-Thor '+cd.thor.toFixed(1):'↓ Thor']));
   bar.hidden=s.mode==='lost'||s.mode==='win'||s.mode==='out';
   label.textContent=link?'Counter in '+Math.max(0,remaining).toFixed(1)+'s':air?'Air battle':'Vibranium';
   meter.style.transform='scaleX('+(link?clamp(1-remaining/4.62):hp/277)+')';trail.style.transform=meter.style.transform;
   s.info={phase,air,move,serial,hp,remaining:base-elapsed,cd,locked,evaded,stun,links,x,shift,throwT,rep,power,launch,stagger,fractured,finishT,total}
  }}
 }
}};
