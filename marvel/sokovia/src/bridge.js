import {V,group,add,box,orb,ring,rod,light,glow,black,steel,gold,ivory,paint,batch} from './art.js';
import {s,view,sky,mark,actor,flash,tell,finish,hurt,fx,bolt,beam,line,pillar,boom,gem,assets,clamp,mix,ease,TAU,project,pedestrian} from './engine.js';
import {sound} from './audio.js';
import {air,slab,drone,skyline} from './city.js';
const blue=0x2ccaff,sun=0xffbe30,red=0xff390e;
export const rescue={title:'One Last Child',assets:[...skyline,'hawkeye','ultron','yellow-taxi-cab'],setup(g){
 const clouds=air(g);
 const path=[[-2.3,0,5.9],[2.3,.74,2.9],[-2.1,2.1,-.34],[2.3,.28,-3.87],[-2.1,1.12,-7.28],[1.1,2.31,-11.81]];
 const platforms=path.map(([x,y,z],i)=>{
  const p=slab(g,i===5?3.31:1.97,4+i*.49,i);p.position.set(x,y,z);
  const a=group(p);for(let i=-1;i<=1;i++)box(a,ivory,.5*i,.051,.7,.31,.024,.62);
  box(a,black,0,.04,-1.29,2.33,.08,.22);batch(a);
  const mast=group(p,0,0,-1.32);rod(mast,steel,[0,0,0],[0,3.74,0],.072);box(mast,black,0,3.6,0,.62,.38,.26,.07);
  const diode=orb(mast,light(sun),0,3.59,.17,.17);
  const halo=glow(mast,sun,0,3.59,.23,1.72);
  return {p,diode,halo,mast,home:V(x,y,z)}
 });
 const car=assets['yellow-taxi-cab'](platforms[5].p,.48,0,-.9,1.45,1.74);
 const child=pedestrian(g,1,true),attacker=drone(g);
 const wall=assets['roman-aqueduct'](g,-9.2,-6.3,-7,6.8,1.4);
 const stairs=assets['italian-apartment-building'](g,9,-7.9,-5,11,-1.6);
 const barrier=group(g);box(barrier,gold,0,0,0,6.51,.44,.54,.14);for(let j=-3;j<=3;j++)box(barrier,black,j*.83,.02,.29,.39,.47,.052);
 return ()=>{
  sky(0xa58386,.023,1.13);
  const h=actor('hawkeye',...path[0],Math.PI),u=actor('ultron',-.9,5.52,-15.3);
  let current=0,jump=-1,dir=0,from=V(),hang=0,got=-1,broken=false,carried=false,focus=V(...path[0]),danger=0,burstAt=0;
  child.g.visible=true;car.position.x=.48;
  const pos=i=>platforms[i].p.position;
  const ready=()=>current<5&&Math.abs(pos(current+1).y-pos(current).y)<2.23;
  function leap(d){
   if(jump>=0||current===5||done())return;
   if(d!==Math.sign(pos(current+1).x-h.p.x)){flash('Swing to the far ledge',.66);return}
   if(!ready()){flash('Too steep! Wait for the gap to close',.88);sound('alarm',50,.52);return}
   dir=d;jump=0;from.copy(h.p);sound('shot',d>0?80:20)
  }
  const done=()=>got>=0;
  return {input(k){
   if(k==='left'||k==='right')leap(k==='left'?-1:1);
   if(k==='up'&&current===5&&!carried){carried=true;got=0;sound('catch')}
  },tick(dt,frame){
   const t=s.t;clouds(t);
   if(jump>=0)jump+=dt;if(got>=0)got+=frame;
   for(const [i,o] of platforms.entries()){
    const drift=i!==5&&i!==0?Math.sin(t*1.47+i*1.87)*.89:0;
    o.p.position.y=o.home.y+drift-(i<current?clamp(hang+(current-i-1),0,2)**2*6:0);
    o.p.rotation.z=i<current?(i%2?1:-1)*hang:.024*Math.sin(t+i);
    o.p.visible=i>=current-1||got>=0&&i===5;
    o.mast.visible=i!==5||current!==5;o.halo.visible=i===current+1;
    o.diode.material=light(i===current+1?ready()?0x55ff99:red:0x48576b)
   }
   const end=pos(5);
   child.g.position.copy(end).add(V(-1.27,.11,.41));child.g.rotation.y=.73;
   attacker.position.set(4+Math.sin(t*1.38)*2,6.11,-12.66);
   u.p.set(-2.13+Math.sin(t)*1.46,5.69,-16.28);u.cast=.9;
   barrier.visible=!broken;barrier.position.copy(pos(3)).add(V(0,1.09,0));
   if(current===2&&!broken){
    if(jump>=0){broken=true;boom(barrier.position,.97);sound('clang')}
    else beam(barrier.position,attacker.position,red,.03)
   }
   if(current<5){
    hang+=dt;danger+=dt;
    const goal=pos(current+1),tip=goal.clone().add(V(0,3.59,-1.19)),p=pos(current);
    h.yaw=Math.atan2(goal.x-p.x,goal.z-p.z);
    h.floor=p.y;h.p.copy(p);h.lift=0;h.cast=.22;h.tilt=0;h.run=.18;
    if(jump>=0){
     const f=clamp(jump/1.74),a=ease((f-.12)/.88);
     h.p.lerpVectors(from,goal,a);h.p.y+=Math.sin(a*Math.PI)*(1.24+Math.max(0,goal.y-from.y)*.54);
     h.cast=1;h.tilt=-dir*.32*Math.sin(a*Math.PI);h.lift=.42;h.run=.66;
     if(f<.91){
      const end=h.hand.clone().lerp(tip,clamp(f*7));
      line(h.hand,end,.016,0xd6dce4,.97);
      if(f<.143)beam(end.clone().lerp(h.hand,.22),end,sun,.045)
     }
     if(f===1){
      current++;jump=-1;danger=0;hang=0;
      boom(p,.82);sound('burst');fx.hit(goal,.56,blue);h.p.copy(goal)
     }
    }else{
     const ok=ready();mark('rope',goal.clone().add(V(0,.34,.1)),ok?'In reach':'Too steep',ok?'#7effc3':'#ff966c',null,.015);
     if(danger>6){beam(attacker.position,h.p,red,.031);if(danger>8.42){hurt('Exposed! Swing to the next span');danger=0}}
    }
    focus.lerp(p.clone().lerp(goal,.44),clamp(frame*4));
    view([focus.x*.3+dir*.42,focus.y+5.41,focus.z+10.67],[focus.x*.61,focus.y+1.21,focus.z-.62],.474);
    tell('Hawkeye spots a child · Span '+Math.min(current+1,5)+'/5',jump>=0?'The bridge is sinking under your weight':'Swipe across when the ledges align')
   }else{
    const f=ease(got/1.49),save=ease((got-2.94)/.55),pull=ease((got-3.21)/2.52);
    h.p.copy(end).add(V(-.71,.03,.71));h.yaw=-1.03+f*3.86;h.run=0;h.cast=.73;h.crouch=.39;h.tilt=0;h.lift=0;
    h.p.x-=save*1.63;h.p.z+=save*.61;
    child.g.position.lerp(h.p.clone().add(V(-.26,.41,.31)),f);
    car.position.x=.48-save*1.81;
    view([end.x+3.7-6.18*pull,4.96+1.12*pull,end.z+5.81+3.66*pull],[end.x-.26-save*1.21,3.64,end.z-.88],.476);
    if(!carried){mark('boy',child.g.position,'Child','#ffdc86',null,-.151);tell('There he is!','Swipe up to pick him up')}
    else{
     if(got>1.18&&got<3.27){
      for(let i=0;i<3;i++){
       const b=h.p.clone().add(V(.28*i,.26+i*.42,.41));line(attacker.position,b,.037,red,.75);
       const speed=clamp((got-1.76-i*.21)*.74);beam(attacker.position.clone().lerp(b,speed),attacker.position.clone().lerp(b,clamp(speed+.096)),sun,.11)
      }
     }
     if(got>2.85&&got<4.62){
      for(let i=0;i<12;i++){
       const edge=V(end.x+7,2.4+i*.116,end.z+.1);
       line(edge,edge.clone().add(V(-13*ease((got-2.85)/.57),Math.sin(i)*.4,.18)),.019+.051*Math.random(),i%2?0xa4eaff:0xffffff,clamp((4.62-got)*1.62))
      }
     }
     if(got>2.94&&burstAt===0){burstAt++;fx.hit(end.clone().add(V(0,1,0)),1.42,blue,true);sound('rebound');flash('Quicksilver!');s.saved++}
     if(got>3.54&&burstAt===1){burstAt++;boom(end.clone().add(V(1,.35,-.23)),1.44);sound('crash')}
     tell(got<2.94?'Ultron strafes the street':'Pietro saves Hawkeye and the child',got<2.94?'Hawkeye shields the child':'Pietro falls. Wanda feels it.');
     if(got>6.36)finish(.57)
    }
   }
   s.info={current,jump,ready:ready(),side:current<5?Math.sign(pos(current+1).x-pos(current).x):0,got}
  }}
 }
}};
