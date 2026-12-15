import {V,group,box,orb,ring,rod,light,glow,black,steel,gold,ivory,paint,batch} from './art.js';
import {s,view,sky,mark,actor,flash,tell,finish,hurt,fx,bolt,beam,line,pillar,boom,gem,assets,clamp,mix,ease,TAU} from './engine.js';
import {sound} from './audio.js';
import {lab} from './awakening.js';
const blue=0x36bfff,red=0xff2917,amber=0xffac15;
function cradle(parent){
 const p=group(parent),a=group(p);
 box(a,ivory,0,.18,0,1.54,.46,3.41,.19);
 box(a,black,0,.46,0,1.24,.32,3.26,.13);
 for(const d of [-1,1]){
  box(a,steel,d*.68,.69,0,.23,.67,3.27,.071);
  box(a,light(blue),d*.81,.62,0,.049,.077,2.85);
  for(let j=0;j<4;j++)box(a,ivory,d*.64,.91,-1.3+j*.85,.27,.44,.59,.056)
 }
 batch(a);
 const cover=box(p,paint(0x475c72,.62,.21),0,1,0,1.31,.48,3.09,.19);
 const panel=box(p,light(blue),0,1.255,0,.18,.048,2.13);
 return {p,cover,panel}
}
export const train={title:'Seoul Pursuit',assets:['cap','widow','ultron','ruined-skyscraper','art-deco-skyscraper'],setup(g){
 const world=group(g),track=group(world);
 for(let i=-9;i<4;i++){
  for(const d of [-1,1]){
   const z=i*8;
   box(track,steel,d*4.12,-3,z,.16,7,.16);
   box(track,ivory,d*4.11,.2,z,.23,.28,7.99);box(track,gold,d*4.11,0,z,.3,.091,8);
   box(track,black,d*2.86,-1.82,z,.34,.28,8);
   box(track,light(blue),d*4.1,.38,z,.46,.059,.51)
  }
  box(track,black,0,-2.33,i*8,9.05,.45,7.95);
  for(let j=0;j<6;j++)box(track,steel,0,-2.05,i*8+j*1.3,7.65,.21,.44)
 }
 batch(track);
 for(let i=-4;i<2;i++)for(const d of [-1,1])assets[i%2?'ruined-skyscraper':'art-deco-skyscraper'](world,15*d,-17,16*i,32+12*Math.sin(3.3*i*d+1.8),d*1.57);
 const roof=group(g);
 for(let i=-5;i<=1;i++){
  const z=i*9;
  box(roof,steel,0,-.88,z,5.79,1.75,8.8,.25);
  for(const d of [-1,1]){
   box(roof,light(0x9ab9db),2.66*d,.011,z,.071,.04,8.3);
   for(let j=-3;j<4;j++)box(roof,black,1.65*d,.029,z+j*.54,.85,.07,.24);
   box(roof,black,2.91*d,-.9,z,.07,.74,7.42)
  }
 }
 batch(roof);
 const pod=cradle(g);pod.p.rotation.y=.14;
 const hazards=['wall','bar','wall','beam','wall','bar','beam'].map((type,i)=>{
  const p=group(g),dir=[-1,0,1,0,-1,0,0][i];
  if(type==='wall'){
   box(p,black,0,1.61,0,3.61,3.21,1.75,.18);
   for(let j=0;j<8;j++)box(p,j%2?gold:steel,-1.46+j*.42,1.57,.94,.16,2.73,.13).rotation.z=.26;
   box(p,light(red),0,2.95,.96,3.4,.12,.12)
  }else{
   for(const d of [-1,1]){box(p,steel,d*3.21,1.77,0,.31,4.5,.51);orb(p,light(red),d*3.21,.77,0,.34)}
   if(type==='bar')box(p,black,0,.48,0,6.26,.94,.91,.15);
  }
  batch(p);return {p,type,dir,at:[3.34,6.13,8.75,11.16,14.52,17.02,19.75][i]}
 });
 const anchor=group(g);
 for(const d of [-1,1])box(anchor,light(amber),d*.85,0,0,.15,.25,.6);
 return ()=>{
  sky(0x6482a0,.021,.98);roof.rotation.z=0;
  const c=actor('cap',0,0,3,Math.PI),u=actor('ultron',.31,.6,-7),w=actor('widow',0,0,-9,Math.PI);
  let lane=0,air=9,n=0,attack=-1,step=0,flip=Math.random()>.5?1:-1;
  let pressure=0,velocity=108,overload=0,halt=0,braking=0,distance=0,hand=0,dragging=false;
  const heat=[.17,.08];
  return {input(k,q){
   if(attack>=1.7){
    if(k==='end'||k==='cancel')dragging=false;
    if(k==='start'||k==='move'){
     dragging=true;const next=q.x<.5?0:1;
     if(hand!==next||k==='start')sound('catch',next?84:16,.52);
     hand=next
    }
    return
   }
   if(k==='left'||k==='right'){lane=k==='left'?-1:1;sound('burst',50+lane*29,.43)}
   if(k==='up'&&air>1.1){air=0;sound('catch',50,.59)}
   if((k==='down'||k==='tap')&&n===hazards.length&&attack<0){attack=0;sound('rebound')}
  },tick(dt,frame){
   const t=s.t;
   air+=dt;const jump=Math.sin(clamp(air/1.23)*Math.PI);
   world.position.z=t*10%32;
   const dest=lane*1.83,brake=ease((t-18)/3),speed=clamp(1-t/21);
   c.p.set(mix(c.p.x,dest,10,dt),jump*2.56,3);c.tilt=(c.p.x-dest)*.25;c.run=1;c.lift=jump;c.guard=.79;
   pod.p.position.set(.26,.01,-13+brake*9);
   u.p.set(.33+.76*Math.sin(t),.81+.21*Math.sin(t*3),-9+brake*7);u.cast=.93;u.lift=.31;
   w.p.set(-1.52,0,-16+brake*11);w.run=.8;
   for(const [i,h] of hazards.entries()){
    const dist=h.at-t,z=3-10*dist;
    h.p.visible=dist<3.2&&dist>-.48;
    if(!h.p.visible)continue;
    h.p.position.set(h.dir*flip*1.11,0,z);
    const a=V(-3.18,.85,z),b=V(3.18,.85,z);
    if(h.type!=='wall'){
     if(h.type==='beam')bolt(a,b,red,.093);
     beam(a,b,red,.091)
    }
    if(i===n){
     const safe=h.type==='wall'?c.p.x*h.dir*flip<-.88:jump>.4;
     mark('block',V(h.p.position.x,h.type==='wall'?3.2:1.04,z),h.type==='wall'?'Wall':h.type==='bar'?'Barrier':'Arc',safe?'#74ffbd':'#ffb68d');
     if(dist<.88&&h.type==='beam')beam(u.hand,a,red,.052);
     if(dist<=0){
      if(!safe){boom(c.p.clone().add(V(0,1,0)),.72);hurt(h.type==='wall'?'Wall hit! Switch to the open side':'Jump closer to the barrier')}
      else{sound('burst',50,.45);fx.hit(c.p,.47,blue)}
      n++
     }
    }
   }
   const h=hazards[n];s.info={n,lane,side:h?.dir*flip||0,until:h?h.at-t:0,attack};
   view([c.p.x*.63,3.67+jump*.6,8.5+brake*.83],[c.p.x*.25,1.47,-3.1],.482);
   if(!h){
    if(attack<0){mark('pod',u.p.clone().add(V(0,2.6,0)),'Ultron');tell('Widow is near the Cradle','Swipe down to cover her with the shield');return}
    attack+=frame;
    const f=ease(attack/.76);
    c.p.lerp(V(0,.19,-.9),f);c.p.y+=Math.sin(f*Math.PI)*2;c.cast=1;
    u.p.x+=ease((attack-.47)/.94)*8;u.p.y+=f*1.51;
    c.weapon=null;
    if(attack<1.09){
     const f=Math.sin(Math.PI*attack/1.09);
     c.weapon=c.hand.clone().lerp(V(.33+.76*Math.sin(t),2.52,-2),f);
     c.weapon.x+=Math.sin(attack*5.76)*.81;c.spin=attack*24
    }
    if(attack>.24&&attack<.86){
     w.yaw=1.03;w.crouch=.54;
     const chest=u.p.clone().add(V(0,1.22,0));
     bolt(w.hand,chest,blue,.041);
     bolt(w.p.clone().add(V(.37,1.24,.21)),chest,blue,.036);
     u.tilt=.29*Math.sin(attack*52)
    }
    if(attack>.6&&!step){step++;boom(u.p,1.42);sound('punch');flash('Shield × Widow’s Bite',.85)}
    pod.p.position.x-=ease((attack-.66)/1.4)*3.4;w.p.copy(pod.p.position).add(V(-.72,.1,.64));w.cast=1;
    view([4.9*f,3.88-f,7.42-5*f],[0,1.43,-1.58],.52);
    tell('Cradle secured','Tony prepares to upload JARVIS');
    if(attack>=1.7){
     const z=ease((attack-1.7)/1.12);
     if(!braking){braking=1;distance=t*10;flash('The twins defect. Runaway train!',1.5);sound('alarm')}
     pressure=mix(pressure,dragging?1:0,8,dt);
     const side=hand?1:-1;
     const active=dragging&&!halt&&overload<=0;
     overload=Math.max(0,overload-dt);
     for(let i=0;i<2;i++){
      const firing=active&&hand===i;
      heat[i]=clamp(heat[i]+dt*(firing?.37:-.45));
      if(heat[i]>=1){overload=.72;heat[i]=.39;hurt('Overheated! Switch sides before it fills')}
     }
     if(active)velocity=Math.max(0,velocity-dt*(12.35-heat[hand]*2));
     distance+=velocity*.114*dt;world.position.z=distance%32;
     c.p.set(-1.18*z,.04,-.83+z*2);c.run=0;c.guard=.91;c.cast=.51;c.crouch=.59;
     pod.p.position.x=-1.29;pod.p.position.z=-3.37;w.p.set(1.22,0,-1.03+z*2.17);w.run=0;w.guard=.91;w.crouch=.69;w.yaw=3.14;
     u.p.y=-60;u.floor=-80;
     const roll=active?side*.061*pressure:0;roof.rotation.z=mix(roof.rotation.z,roll,7,dt);
     view([4.9*(1-z)+roll*6,2.88+z*4.31,2.42+z*5.81],[0,1.43-.97*z,-1.58],.54);
     for(const i of [0,1]){
      const d=i?1:-1,x=2.79*d,start=V(x,.14,5.73),end=V(x,.14,-7);
      const hot=heat[i]>.71,burning=active&&i===hand;
      beam(start,end,hot?red:0xff0762,burning?.155:.039);
      if(burning){
       for(let j=0;j<4;j++){
        const p=V(x,.12,-6+(j*2.9+s.time*8)%11.65);
        bolt(p,p.clone().add(V(d*.73,1.12,.67)),0xff174e,.052,1)
       }
      }
      if(!halt&&z>.52)mark('rail'+i,V(x,.3,3.28),hot?'Hot':burning?'Braking':'Brake',hot?'#ff8866':'#ffbbd7',heat[i],0)
     }
     const clear=(attack-1.7)*.29;
     if(clear>0&&clear<1.2){
      for(let i=0;i<8;i++){
       const p=V(1.86*Math.sin(clear*9),.07+.069*i,-37*clear);
       beam(p,p.clone().add(V(-.4,0,7.27)),0x62d8ff,.038)
      }
     }
     if(!velocity){
      if(!halt){flash('Everyone is safe');sound('safe');fx.hit(V(0,.43,-4),1.15,blue)}
      halt+=dt;dragging=false;tell('Train stopped','Wanda and Pietro have joined us');
      if(halt>1.12)finish(.4)
     }else tell((clear<1?'Pietro clears the track':'Wanda slows the train')+' · '+Math.ceil(velocity)+' km/h',dragging?'Slide across before you overheat':'Hold one side, then switch to brake');
     Object.assign(s.info,{heat,velocity,hand,halt})
    }
   }else tell('Cap pursues Ultron. Widow takes the Cradle',t<4?'Dodge walls and jump low barriers':'Protect the train carrying the new body','↔ Shift','↑ Jump')
  }}
 }
}};
export const vision={title:'Vision Is Born',assets:['vision','thor','iron','hulk','cap'],setup(g){
 lab(g);const boxset=cradle(g);boxset.p.rotation.y=0;
 const towers=[[-2.38,0,1.68],[0,0,3.14],[2.38,0,1.68]].map(([x,y,z])=>{
  const p=group(g,x,y,z);
  box(p,black,0,.07,0,1.17,.22,1.07,.11);
  const cells=Array.from({length:6},(_,i)=>box(p,steel,0,.28+i*.262,0,.86,.207,.84,.048));
  const top=gem(p,amber,.34);top.position.y=1.98;
  return {p,cells,top}
 });
 const stone=gem(g,0xffb617,.12);
 const consoleA=group(g);
 for(const d of [-1,1]){
  const screen=box(consoleA,black,1.03*d,1.09,-.35,.45,.072,.83,.029);
  screen.rotation.z=d*.38;
  for(let j=0;j<5;j++)box(consoleA,light(j===2?amber:blue),1.03*d,1.137,-.67+.15*j,.31,.013,.047).rotation.z=d*.38
 }
 const ringA=ring(g,light(blue),0,1,0,1.79,.026);ringA.rotation.x=Math.PI/2;
 return ()=>{
  sky(0x23273e,.027,.78);
  const v=actor('vision',0,.59,-.2),a=actor('iron',2.28,1.5,-1.74,-.84),r=actor('thor',-2.22,.41,-1.86,.83);
  const banner=actor('hulk',-1.41,0,-.52,1.24),cap=actor('cap',4.22,0,-2.1,-1.09);
  banner.change=0;
  let levels=Math.random()<.5?[6,0,3]:[3,6,0],flow=1,src=-1,awaken=-1,surge=0;
  const point=i=>towers[i].p.position.clone().add(V(0,1.98,0));
  return {input(k,q,d,id){
   if(k!=='tap'||awaken>=0||flow<.38)return;
   const i=id?.startsWith('cell')?Number(id[4]):q.x<.34?0:q.x<.66?1:2;
   if(levels[i]<2||levels.some((x,j)=>j!==i&&x>=6)){flash('Tap the fullest cell to share power');sound('alarm',50,.44);return}
   src=i;flow=0;levels=levels.map((x,j)=>x+(j===i?-2:1));sound('lock',20+i*30);
   if(levels.every(x=>x===3)){awaken=0;sound('alarm');flash('Stop! We can’t make another Ultron',1.62)}
  },tick(dt,frame){
   const t=s.time;flow+=dt;if(awaken>=0)awaken+=frame;
   const beat=awaken,riseTime=beat-1.78;
   const block=ease(beat/.87),strike=ease((beat-1.18)/.81);
   const rise=ease((riseTime-.45)/1.95),close=ease((riseTime-1.96)/1.52);
   const offer=ease((beat-5.23)/1.05),take=ease((beat-6.88)/.81);
   const crowd=block*(1-strike);
   const eye=V(.15*Math.sin(t),5.77,9.11).lerp(V(-1,2.43,4.72),crowd)
    .lerp(V(1.77,2.41,5.82),strike).lerp(V(-.43,2.15,4.85),close);
   const look=V(0,1.05,.54).lerp(V(.24,1.38,-.48),crowd)
    .lerp(V(0,1.5+1.63*rise,0),strike).lerp(V(0,1.38+.17*offer,.51),close);
   view(eye.toArray(),look.toArray(),.461-.072*close);
   const clear=ease(beat/.91);
   for(const {p} of towers)p.position.y=-3.4*clear;
   boxset.cover.position.x=-3.82*ease((riseTime-.08)/.96);boxset.panel.position.x=boxset.cover.position.x;
   boxset.p.position.y=consoleA.position.y=-1.28*close;
   v.p.set(.88*close,.52+1.82*rise-2.34*close,1.04-1.73*rise+1.51*close);
   v.pitch=-Math.PI*.5*(1-rise);v.lift=rise*(.42*(1-close)+.47*offer*(1-take));
   v.p.y+=Math.sin(t*2.17)*.12*rise*(1-close);v.floor=close>.94?0:-9;
   v.yaw=-1.06*close;v.cast=close*(.88-.83*take);v.crouch=.46*close*(1-offer);
   stone.position.set(0,1.43+.04*Math.sin(3*t),-.76);
   stone.rotation.y=t*2;stone.visible=riseTime<.6;
   const retreat=ease((beat-1.48)/1.09);
   a.p.set(1.42+retreat*1.3,.11+.07*Math.sin(t*2)+retreat*1.48,-.52-retreat*1.36);
   a.cast=1-retreat;a.yaw=-1.28+.52*block;a.guard=crowd;
   banner.p.set(-1.41-retreat*.94,0,-.43-1.73*retreat);banner.cast=.85*(1-retreat);banner.crouch=.17+.48*strike;
   cap.p.set(4.22-3.82*block+1.22*retreat-1.89*close,0,-2.1+.34*block-1.11*retreat);
   cap.run=4*block*(1-block);cap.guard=.57*block*(1-close);cap.cast=crowd*.28;cap.yaw=-1.09+1.37*block;
   r.p.set(-2.55+1.42*strike+.21*close,12*(1-strike)**3+.38*strike*(1-close),-.83+1.62*close);
   r.floor=0;r.yaw=1.07;r.lift=strike*(1-close);r.cast=strike*(1-close)+take*.86;r.crouch=.44*(1-close)*strike;
   r.weapon=null;
   if(beat>3.41&&take<1){
    const rest=V(-.13,.34,.84);
    r.weapon=r.hand.clone().lerp(rest,ease((beat-3.41)/.85));
    const grip=v.hand.clone().add(V(-.06,.21,.048));
    r.weapon.lerp(grip,ease((beat-4.94)/.55)).lerp(r.hand,take);
    r.spin=.12*(1-offer);r.weaponYaw=.28;r.roll=1.61*offer;
   }
   ringA.visible=beat<3.99;ringA.rotation.z=t;ringA.position.y=.89+.25*Math.sin(t*2)+rise*1.9;
   if(beat<1.95){
    for(const d of [-1,1])beam(V(d,1.14,-.37),stone.position,d>0?amber:blue,.018);
    if(beat<0)mark('gem',stone.position,'Mind Stone','#ffe89e',null,-.07)
   }
   towers.forEach(({p,cells,top},i)=>{
    const n=levels[i];top.rotation.y=t*2.6;
    cells.forEach((c,j)=>c.material=j<n?light(n>3?0xff5022:n===3?0x23ffe2:0x46b3ff):black);
    if(awaken<0)mark('cell'+i,p.position.clone().add(V(0,1.89,0)),n+' / 3',n>3?'#ff8357':n===3?'#68ffcf':'#8adaff');
    if(flow<.52&&src>=0&&i!==src)bolt(point(src),point(i),blue,.039);
    if(beat>=0&&beat<.46)bolt(point(i),stone.position,blue,.037)
   });
   if(beat<0)tell('Stark and Banner link JARVIS to Ultron’s new body','Tap the fullest column. Get 3 in each');
   else if(beat<1.78)tell('Cap races to stop the test','Will JARVIS become another Ultron?');
   else if(beat<4.72){
    if(!surge){surge=1;sound('thunder');flash('Upload complete · Thor strikes',1.1)}
    const p=v.p.clone().add(V(0,1.53*Math.cos(v.pitch),1.53*Math.sin(v.pitch)));
    if(riseTime<1.73){bolt(r.hand,p,blue,.098);pillar(r.hand,8);bolt(V(1.19,9,-1.25),p,blue,.11)}
    if(riseTime>.69&&surge===1){surge++;fx.hit(p,1.42,blue,true);sound('phase');fx.accent(.13)}
    tell('Lightning powers the Cradle','The Mind Stone awakens Vision')
   }else{
    if(offer>.46&&surge===2){surge++;sound('safe');flash('Vision lifts Mjolnir',1.32)}
    tell('Vision chooses life',take>0?'He returns the hammer and joins the team':'He can block Ultron’s escape online');
    if(beat>8.24)finish(.44)
   }
   s.info={levels,awaken,flow}
  }}
 }
}};
