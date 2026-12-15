import * as T from 'three';
import {V,group,add,orb,light,glow,ring,steel} from './art.js';
import {s,view,sky,mark,actor,flash,tell,finish,hurt,fx,bolt,beam,pillar,boom,assets,clamp,mix,ease,TAU,project,cam} from './engine.js';
import {sound} from './audio.js';
import {air,slab,drone,skyline,heli} from './city.js';
import {device} from './siege.js';
const red=0xff250d,gold=0xffb222,blue=0x28caff;
export const fall={title:'Cityfall',assets:[...skyline,'coast-guard-rescue-helicopter','iron','thor','cap','vision','widow','hawkeye'],setup(g){
 const clouds=air(g),ship=heli(g),top=group(g),central=device(top),deck=slab(g,7,8);
 deck.position.y=-21;
 const isles=Array.from({length:7},(_,i)=>{
  const a=i*TAU/7,r=slab(top,3.53,7,i);
  r.position.set(6.5*Math.sin(a),-.73,6.5*Math.cos(a));
  assets[i===3?'baroque-church':i%2?'italian-apartment-building':'roman-aqueduct'](r,0,-.15,0,i===3?8.9:4.7,a);
  return {r,home:r.position.clone(),a}
 });
 const hub=slab(top,3.82,12);
 const plan=[[2, -2,2.36],[5.32,2.12,.18],[8.73,-2.16,-1.1,1],[12.63,1.92,2.48],[14.49,-.52,.62],[17.88,2,-1.07,1],[20,-2.4,1.85],[22.72,1.36,1.28]];
 const debris=plan.map(([when,x,y,heavy],i)=>{
  const p=group(g);
  const rock=add(p,new T.Mesh(new T.DodecahedronGeometry(heavy?1.05:.65),new T.MeshStandardMaterial({map:assets.rock,flatShading:true,color:heavy?0x6295ad:0xd3876a})));
  glow(p,heavy?blue:red,0,0,0,heavy?4.1:3.14);
  ring(p,light(heavy?blue:red),0,0,.21,heavy?1.26:.77,.053);
  return {p,rock,heavy,when,x,y,i}
 });
 return ()=>{
  sky(0xcd8762,.019,1.16);
  const a=actor('iron',0,.6,2,Math.PI),b=actor('thor',0,5,0,Math.PI);
  a.floor=b.floor=-20;
  const position=V(0,1,2),smite=V(),target=V();let firing=0;
  let time=0,kick=-1,crack=-1,split=false,burst=0,land=false,strike=0,previous=-1;
  for(const d of debris){d.done=false;d.p.visible=false}
  top.visible=ship.p.visible=central.p.visible=true;deck.visible=false;
  function smash(d){
   d.done=true;d.p.visible=false;boom(d.p.position,d.heavy?1.47:.97);
   if(d.heavy){smite.copy(d.p.position);strike=.79;pillar(d.p.position);sound('thunder');flash('Thunder strike',.8)}
   else{firing=.26;target.copy(d.p.position);sound('shot');fx.hit(target,.64,blue)}
   s.hits++
  }
  const nearby=d=>Math.hypot(d.p.position.x-a.p.x,d.p.position.y-a.p.y-1)<1.97;
  return {input(k,q,d){
   if(land)return;
   if(crack>=0){
    if(k==='down'&&!split&&crack>.65){
     split=true;kick=0;sound('thunder');flash('Pincer strike · Core overloaded',1.36)
    }
    return
   }
   if(k==='start'||k==='move'){
    const ray=V(q.x*2-1,1-q.y*2,.52).unproject(cam).sub(cam.position);
    position.copy(cam.position).addScaledVector(ray,(2-cam.position.z)/ray.z);
    position.x=clamp(position.x,-3.32,3.32);position.y=clamp(position.y-1,-1.13,5.12)
   }
   if(k==='up'){
    const o=debris.find(o=>o.heavy&&!o.done&&o.p.visible);
    if(o){bolt(b.hand,o.p.position,blue,.181);smash(o)}
   }
  },tick(dt){
   time+=dt;
   clouds(s.time,-Math.min(9,time*.31));
   const t=s.time;ship.rot.rotation.y=t*42;
   if(land){view([.2,1.42,5.21],[0,1.1,.2],.49);return}
   if(crack<0&&time>=26){crack=0;flash('Last flight clear')}
   central.core.rotation.y=t*5;
   if(crack<0){
    view([0,2.86,12],[0,2.86,0],.45);
    top.position.set(Math.sin(time*.33)*3.43,1+2.93*Math.cos(time*.31),-26+time*.56);
    top.rotation.set(.17+time*.018,time*.132,.22+.19*Math.sin(time*.43));
    for(const o of isles){o.r.rotation.set(0,0,0);o.r.position.copy(o.home)}
    hub.position.y=0;
    ship.p.position.set(Math.sin(t*.72)*.91,-.92,4.87);ship.p.rotation.z=Math.cos(t*1.17)*.1;
    b.p.set(-2.93+Math.sin(t)*.76,4.52+Math.sin(t*2)*.81,-2);b.lift=.62;
    strike=Math.max(0,strike-dt);b.cast=strike;
    const dx=position.x-a.p.x;a.p.lerp(position,1-Math.exp(-dt*8));
    a.tilt=clamp(dx*.42,-.92,.92);a.run=.52;a.cast=.4;
    b.weapon=null;
    if(strike>0){
     b.weapon=smite.clone().lerp(b.hand,ease(1-strike/.79));
     b.weapon.y+=Math.sin(Math.PI*strike/.79);b.spin=strike*17;
     bolt(b.hand,b.weapon,blue,.04)
    }
    firing=Math.max(0,firing-dt);
    const live=[];
    for(const d of debris){
     const age=time-d.when;
     if(d.done||age<0)continue;
     const r=clamp(age/2.68),p=d.p.position;
     d.p.visible=true;d.rock.rotation.set(t*2,d.i,t*1.73);
     p.set(d.x*(1.04+1.32*(1-r)),d.y+3.24+2.89*(1-r),2-12*(1-r));
     beam(p,p.clone().add(V(d.x*.41,1.37,-3.57)),d.heavy?blue:red,.081);
     if(!d.heavy&&r>.63&&nearby(d)){smash(d);continue}
     if(r>=1){
      const j=ease((age-2.68)/.83);p.lerp(ship.p.position.clone().add(V(0,1,0)),j);
      if(j>=1){
       d.p.visible=false;d.done=true;boom(p,.95);hurt(d.heavy?'Swipe up for Thor to shatter blue rocks':'Move Stark in front of red rocks');continue
      }
     }
     live.push(d);
     if(d.heavy||r<.78)mark('rock'+d.i,p,d.heavy?'Boulder':'Rock',d.heavy?'#72efff':'#ffaf85',null,-.066);
     if(previous<d.i){sound('alarm',d.x*14+50,.42);previous=d.i}
    }
    if(firing){
     a.cast=1;a.yaw=Math.atan2(target.x-a.p.x,target.z-a.p.z);
     beam(a.hand,target,blue,.11*firing/.26);
    }else a.yaw=Math.PI;
    tell('Protect the last helicopter · '+Math.floor(time/26*100)+'%',live.some(d=>d.heavy)?'Swipe up for Thor to break blue rocks':'Drag Stark near red rocks to fire','Drag to fire','↑ Thor')
    s.info={rocks:live.map(d=>({i:d.i,heavy:d.heavy,...project(d.p.position)})),crack}
   }else{
    crack+=dt;if(kick>=0)kick+=dt;
    const r=ease(crack/1.28),k=clamp(kick),f=clamp((kick-1)/3.2);
    b.weapon=null;ship.p.visible=crack<1.3;ship.p.position.y+=dt*7.8;
    top.position.lerp(V(0,1,0),1-Math.exp(-dt*5));top.rotation.set((.17+26*.018)*(1-r),26*.132+r*(TAU-26*.132),(.22+.19*Math.sin(26*.43))*(1-r));
    const near=[isles[0],isles[1],isles[2]];
    for(const o of near)o.r.position.y=o.home.y-r*13;
    view([r*(7+Math.sin(t*.86)*3),2.86+r*.84+f*9,12+f*16],[0,2,0],.45);
    a.p.lerp(V(.14,-3.59,5.91).addScaledVector(V(-10,8,0),f),1-Math.exp(-dt*4));a.run=0;a.cast=1;a.yaw=2.6;a.tilt=-.42;
    b.p.set(.33,6.63-5.16*ease(k)+f*11,.37);b.cast=k;b.lift=1-k;
    const heart=V(0,2.65,0);
    if(!f){beam(a.hand,V(.24,-3.1,2.45),blue,.196);bolt(b.hand,heart,blue,.09,2)}
    if(k>=1){
     if(burst===0){pillar(heart,23);boom(heart,3.26);sound('crash');burst++;flash('Sokovia shatters',1.37)}
     central.p.visible=f<.15;hub.position.y=-f*f*39;
     for(const [i,o] of isles.entries()){
      const phase=clamp((f-.049*i)*1.73);
      if(burst===i+1&&phase>0){boom(o.r.position,1.5+i*.17);burst++}
      o.r.position.copy(o.home).multiplyScalar(1+phase*1.67);
      o.r.position.y+=(near.includes(o)?-13:0)+phase*(i%2?11:4)-phase*phase*23;
      o.r.rotation.set(o.a*phase,0,phase*4)
     }
     if(f>.09)boomTrail();
    }
    function boomTrail(){
     if(t>strike&&f<.85){strike=t+.16;const p=V(Math.sin(t*23)*5,Math.sin(t*11)*3,Math.cos(t*33)*4);fx.hit(p,1.4,gold);bolt(heart,p,blue,.137)}
    }
    tell('Stark seals the core from below',split?'Break the city apart before impact':'Swipe down to strike from above');
    s.info={crack,kick};
    if(kick>4.67){
     land=true;top.visible=false;deck.visible=true;deck.position.y=0;sky(0xcea087,.044,1.19);
     delete s.pawns.iron;delete s.pawns.thor;
     actor('cap',-.46,0,1.25);actor('widow',.52,0,1.14);actor('vision',1.51,.38,.12);actor('hawkeye',-1.58,0,.34);
     view([.2,1.42,5.21],[0,1.1,.2],.49);flash('Avengers, assemble!');tell('Survivors evacuated','A new team stands guard');finish(1.41)
    }
   }
  }}
 }
}};
