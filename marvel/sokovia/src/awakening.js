import * as T from 'three';
import {V,group,add,box,orb,ring,rod,light,glow,black,steel,gold,ivory,paint,batch} from './art.js';
import {s,view,sky,mark,actor,flash,tell,finish,hurt,fx,bolt,beam,line,pillar,boom,gem,assets,clamp,mix,ease,TAU} from './engine.js';
import {sound} from './audio.js';
import {smoke} from './props.js';
const ice=0x60caff,ruby=0xff114b,sun=0xffaa26;
export function lab(g){
 const frame=group(g),blue=light(0x3addff),orange=light(0xff6032);
 for(let i=0;i<24;i++){
  const p=group(frame);p.rotation.y=TAU*i/24;
  box(p,black,0,-.32,-4.25,2.35,.6,8.5);
  if(i>8&&i<16)continue;
  box(p,i%2?black:steel,0,4,-8.34,2.28,9,.54,.14);
  box(p,blue,.93,4,-7.91,.054,7,.11);box(p,steel,0,8.24,-5,2.21,.33,7);
  if(i%3===1){
   box(p,black,0,2.12,-6.89,2.05,4.24,1.27,.16);
   for(let j=0;j<13;j++){
    box(p,steel,0,.26+.28*j,-6.2,1.88,.21,.17);
    box(p,j%4?blue:orange,-.56,.26+.28*j,-6.088,.55,.06,.058)
   }
  }
  box(p,steel,0,.009,-4.05,.094,.014,7.29);
  box(p,blue,0,.026,-5.19,.043,.018,1.94)
 }
 for(let j=0;j<4;j++){
  ring(frame,j%2?steel:blue,0,j>1?6.97:.014,0,2.6+j,.041).rotation.x=1.571;
  ring(frame,orange,0,3.29+j*.36,-6.9,2.4+j*.081,.031)
 }
 batch(frame)
}
export const awakening={title:'Ultron Awakens',assets:['hulk','ultron','iron'],setup(g){
 lab(g);
 const halo=group(g),shards=[];
 for(let i=0;i<34;i++){
  const a=group(halo);a.rotation.z=i*TAU/34;
  const p=box(a,i%5?steel:light(ruby),0,1.83,0,.21,.39,.31,.027);shards.push(p)
 }
 const red=add(g,new T.PointLight(ruby,14,6),1.55,2,.4),golden=add(g,new T.PointLight(0xffbe64,8,7),-1.52,2.4,2.62);
 const root=group(g);
 for(const d of [-1,1]){
  box(root,steel,d*1.36,.48,1.48,.91,.96,.77,.071);
  const panel=box(root,black,d*1.36,1.05,1.48,1.22,.34,1.02,.045);panel.rotation.x=.36;
  for(let j=0;j<5;j++)box(root,light(j%2?ice:0x387991),d*1.36,1.36-.047*j,1.23+.119*j,.79,.031,.043)
 }
 batch(root);
 const orbiter=gem(g,sun,.28);
 return ()=>{
  sky(0x1d203d,.042,.64);
  const h=actor('hulk'),u=actor('ultron',0,1,-3.48),iron=actor('iron',-1.51,.14,-1.47,1.13);
  let boot=-1,rupture=-1,beat=0;
  return {input(k,q,d){
   if(boot<0&&k==='start'){boot=0;sound('catch');return}
   if(boot>=0&&rupture<0&&['up','down','left','right'].includes(k)){rupture=0;sound('roar');flash('Wanda has entered Banner’s mind',1.44)}
  },tick(dt){
   const t=s.time;
   if(boot>=0)boot+=dt;
   if(rupture>=0)rupture+=dt;
   const b=ease(boot/1.7),a=ease((rupture-1.51)/3.76),f=ease((rupture-4.75)/1.35),grip=Math.sin(a*3.14);
   view([-.02-.78*b+1.23*f,1.52+.29*b+grip*.9-.57*f,2.58+1.03*b+1.67*a],[0,1.29+.16*b+.2*a,-.21-.48*b],.449);
   h.change=a;h.p.set(-.17+.22*b,-.02,0);h.yaw=.087-.39*b+f*.43;h.lean=.057+.052*Math.sin(t*2)+.24*grip;
   h.guard=grip*.69;h.crouch=grip*.64+.32*Math.sin(f*Math.PI);h.cast=.04+grip*.29;h.lift=grip*.39;
   const face=V(0,1.61+.91*a-grip*.52,.19);
   orbiter.position.set(.47+.094*Math.sin(t),1.43+.13*Math.cos(t*2),.29-.29*b);
   orbiter.visible=boot<1;orbiter.rotation.set(t,t*1.62,t*.39);
   u.p.set(1.49-.93*a,1.17+.19*Math.cos(t*1.7)+b*.16,-3.37+b*.91);
   u.cast=b*.76;u.lift=.13;u.yaw=-.21;iron.p.x=-1.19-1.26*b;iron.p.y=.32+Math.sin(t*2)*.21;iron.cast=b;
   halo.position.copy(u.p).y+=1.07;halo.rotation.z=t*.43;halo.scale.setScalar(.83+b*.23);
   for(let i=0;i<shards.length;i++)shards[i].position.y=1.91+.11*Math.sin(t*3+i*7);
   red.intensity=4+b*15+grip*13;golden.intensity=7+(1-b)*5;
   if(boot>=0&&boot<1.7)bolt(orbiter.position,u.p.clone().add(V(0,1,0)),sun,.041);
   if(boot>=1&&beat===0){beat++;sound('alarm');fx.hit(halo.position,.96,ruby,true)}
   if(rupture>=0&&rupture<5.6){
    for(let i=0;i<3;i++){
     const v=t*3+i*TAU/3;
     const p=face.clone().add(V(Math.cos(v)*1.3,.51*Math.sin(v*2),-.48+Math.sin(v)));
     bolt(p,face,ruby,.029,1);
    }
    if(rupture>2.09&&beat===1){beat++;sound('roar');flash('Gamma surge')}
   }
   if(f>.5&&beat===2){beat++;boom(V(.51,.16,.24),1.44);boom(V(-1,.11,0),.9);sound('punch')}
   if(boot<0)tell('Stark and Banner activate global defense','Swipe to awaken Ultron');
   else if(rupture<0)tell('Ultron sees humanity as the threat','Swipe to break Wanda’s spell');
   else if(rupture<2)tell('Ultron recruits Wanda and Pietro','Wanda unleashes Banner’s fear');
   else if(a<.93)tell('Bruce Banner · Gamma '+Math.floor(a*100)+'%','Hulk is breaking loose');
   else tell('Johannesburg · Distress call','Tony, deploy the Hulkbuster!');
   s.info={boot,rupture,a};if(rupture>6.43)finish(.2)
  }}
 }
}};
function street(g){
 const floor=group(g);box(floor,0x30313a,0,-.18,0,21,.36,73);
 for(let i=-12;i<6;i++)for(const d of [-1,1]){
  box(floor,ivory,d*2.2,.013,i*2.6,.084,.023,1.4);
  if(i%4===0){
   box(floor,steel,d*5.3,2.6,i*2.6,.13,5.23,.13);
   box(floor,light(0xffd66b),d*4.83,5.2,i*2.6,1.04,.125,.186)
  }
 }
 batch(floor);
 for(let i=0;i<5;i++)for(const d of [-1,1])assets['italian-apartment-building'](g,d*10,-.28,2-i*11,12+(i%2)*3,-d*1.57);
 for(let i=0;i<6;i++)assets['yellow-taxi-cab'](g,(i%2?1:-1)*4.48,0,-3.4-i*5,1.49,.31-.17*i);
 for(const d of [-1,1])assets['ruined-skyscraper'](g,d*5.4,-4,-37,34+d*5,d*1.13);
 const tex=assets.asphalt;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,11);
 const road=add(g,new T.Mesh(new T.PlaneGeometry(21,72),new T.MeshStandardMaterial({map:tex,roughness:.72})),0,.003,0);road.rotation.x=-Math.PI/2;
}
export const rampage={title:'Hulk Unleashed',assets:['hulk','buster','italian-apartment-building','yellow-taxi-cab','ruined-skyscraper','asphalt'],setup(g){
 street(g);
 const smokeA=smoke(g,-4,0,-8),smokeB=smoke(g,4,0,-15);
 const cracks=group(g);
 for(let i=0;i<16;i++){const r=group(cracks);r.rotation.y=i*2.4;box(r,black,.1,.031,1.6,.048,.024,2.9).rotation.y=.12*Math.sin(i);box(r,light(0xff5c15),.18,.043,.69,.023,.021,1.62)}
 batch(cracks);
 const shadow=ring(g,light(ruby),0,.045,0,1,.058);shadow.rotation.x=-Math.PI/2;
 const signs=['Charge','Ground slam','Sweep','Leap'];
 const fissures=[-1,1].map(d=>{
  const p=group(g,d*4.88,.1,0);
  for(let j=0;j<8;j++){
   const block=box(p,j%2?steel:0x565460,Math.sin(j)*.42,.18+j*.07,1.3*Math.cos(j),.4,.36,.71);
   block.rotation.set(j,j*.8,j*.5)
  }
  return p
 });
 return ()=>{
  sky(0x705461,.037,.76);
  const h=actor('hulk'),b=actor('buster',0,0,3.4,Math.PI);
  let round=0,age=0,x=0,air=4,guard=4,lock=0,safe=false,last=-1,kind='',follow='',strike=0,connected=false,fin=false,perfect=false,opened=false;
  const origin=V(),victim=V(),look=V(0,1.44,0),eye=V(1.87,2.43,9.38);
  const move={up:'lift',left:'west',right:'east',down:'drop',tap:'drive'};
  let score=0,miss=0,side=1;
  const intro=()=>round===0&&!score&&!miss;
  const duration=()=>[3.14,2.77,2.72,2.52][round];
  const hitAt=.385;
  function engage(next){
   strike=0;kind=next;origin.copy(b.p);victim.copy(h.p);connected=fin=false;
   side=next==='west'?-1:next==='east'?1:(origin.x<victim.x?-1:1);
   sound('drive',side*22+50)
  }
  function reset(){
   x=0;age=0;guard=air=4;kind=follow='';opened=safe=perfect=false;last=-1;strike=0;
   origin.copy(b.p);victim.copy(h.p)
  }
  function connect(){
   const wall=kind==='east'||kind==='west',launch=kind==='lift',down=kind==='drop';
   connected=true;score++;s.hits++;
   const impact=h.p.clone().add(V(.23*side,down?1.68:2.02,.62));
   fx.hit(impact,.61,launch?ice:sun);fx.accent(.176);
   sound('break',50+side*23);sound('clang',50+side*36,.48);
   flash((perfect?'Perfect block · ':'')+(wall?'Shoulder bash':launch?'Uppercut':down?'Hammer fist':'Jet punch'),.62);
  }
  return {chain:true,input(k){
   if(!move[k]||s.mode!=='play')return;
   if(kind){
    if(strike>.06&&strike<1.10&&!follow&&move[k]!==kind){
     follow=move[k];sound('lock',50,.53)
    }
    return
   }
   if(safe){engage(move[k]);return}
   if(k==='left'||k==='right'){x=k==='left'?-2.13:2.13;sound('burst',x<0?19:81,.61)}
   if(k==='up'&&air>1.05){air=0;sound('burst')}
   if(k==='down'||k==='tap'){guard=0;sound('clang',50,.55)}
  },tick(dt,frame){
   const t=s.time;smokeA(t);smokeB(t);age+=dt;air+=dt;guard+=dt;
   const diff=age-duration(),jump=Math.sin(clamp(air/1.4)*Math.PI),wave=round===1||round===2;
   const yaw=(a,z)=>Math.atan2(z.p.x-a.p.x,z.p.z-a.p.z);
   for(const p of [b,h])p.run=p.lift=p.guard=p.cast=p.tilt=p.crouch=p.punch=p.recoil=p.windup=p.lean=0;
   if(diff< -1.19)lock=b.p.x;
   if(diff>=-1.19&&last!==round){last=round;sound('alarm',50,.6)}
   if(diff>=0&&!opened){
    opened=true;cracks.position.set(lock,.018,.52);
    const dodge=wave?jump>.34:Math.abs(lock-b.p.x)>1.39;
    perfect=guard<.42;
    safe=perfect||dodge;
    if(!safe){hurt(wave?'Shock wave! Fly up or block it':'Dodge after Hulk locks on');sound('crash')}
    else flash(perfect?'Rebound':'Opening',.54);
    const p=V(lock,.24,.56);fx.hit(p,1.05,sun);sound('punch');
    if(perfect){fx.hit(b.hand,.56,ice);fx.accent(.21)}
   }
   const rush=ease((diff+1.13)/1.13),slam=Math.sin(rush*Math.PI),start=ease(age/.91);
   if(!kind){
    const retreat=opened&&!safe?ease(diff/.71):0;
    b.p.set(mix(b.p.x,x,11,dt),jump*2.72,3.37+retreat*1.65);
    b.tilt=(b.p.x-x)*.22;b.guard=guard<.66?.92:.19;b.lift=jump*.73;b.lean=-.48*retreat;
    h.p.set(lock*rush,slam*(round===3?3.41:wave?1.68:.2),-5.41+6.27*rush);
    if(!intro()){
     h.p.lerp(victim,1-start);b.p.lerp(origin,1-start);
     h.run=Math.sin(start*Math.PI)*.8
    }
    h.crouch=opened?.53:.35*(1-rush);h.cast=.69*rush;h.run+=slam;
    h.lift=slam*(wave?.9:.37);h.lean=.3*slam;h.tilt=round===2?slam*.48:0;
    h.yaw=yaw(h,b);b.yaw=yaw(b,h);
    const near=ease((diff+1.14)/1.26);
    const aim=V(lock*.53,1.53+jump*.74,-.33+near*1.79);
    const cam=V(1.42+.56*b.p.x+near*2.57,2.27+jump+1.26*(1-rush),9.18-near*1.61);
    look.lerp(aim,1-Math.exp(-frame*8));eye.lerp(cam,1-Math.exp(-frame*7));
    if(diff>(safe?2.2:.88)&&s.mode==='play'){miss++;reset()}
   }else{
    strike+=dt;const f=ease(strike/hitAt),post=strike-hitAt;
    const fly=kind==='lift',wall=kind==='east'||kind==='west',smash=kind==='drop';
    const dest=victim.clone().add(V(0,0,1.76));
    const k=ease((post-.06)/.74),up=Math.sin(k*Math.PI);
    const first=V(wall?side*3.62:0,0,wall?-1.76:fly?-2.58:smash?-.84:-4.81);
    const kick=follow==='west'?-1:follow==='east'?1:0;
    const second=V(kick?4.32*kick:first.x*.72,0,follow==='drop'?first.z:first.z-3.52);
    const chase=ease((post-.44)/.42),knock=ease((post-.88)/.53);
    h.p.copy(victim).lerp(first,k);
    h.p.y+=(fly?4.65:smash?.3:1.36)*up;
    if(follow&&post>.73){
     h.p.lerp(second,knock);h.p.y+=Math.sin(knock*Math.PI)*(follow==='lift'?3.68:follow==='drop'?.35:1.8)
    }
    b.p.copy(origin).lerp(dest,f);b.p.y+=Math.sin(f*Math.PI)*(smash?1.54:.52);
    b.p.y+=up*(fly?1.27:.1);
    if(follow)b.p.lerp(h.p.clone().add(V(0,.11,1.7+knock*1.2)),chase*(1-knock*.68));
    b.side=side;b.windup=Math.sin(f*Math.PI);b.punch=ease((f-.29)/.71)*(1-k);b.lean=.14*f;
    if(follow&&post>.46){b.side=-side;b.punch=chase*(1-knock);b.windup=Math.sin(chase*Math.PI)}
    b.yaw=yaw(b,h);h.yaw=yaw(h,b);
    h.crouch=(1-f)*.51+ease((post-.65)/.33)*.54*(follow?knock:1);
    h.recoil=clamp(1.28-k)*f;h.lean=-.55*h.recoil;h.tilt=-side*.32*up;h.lift=up*.54;
    if(post>=0&&!connected)connect();
    if(!fin&&post>=(follow?.88:.76)){
     fin=true;
     const point=h.p.clone().add(V(0,follow?1.9:.16,.47));
     fx.hit(point,follow?.83:.59,follow?ice:sun,true);sound(follow?'break':'crash',projectX(point));
     if(follow){s.hits++;flash(({lift:'Sky hook',east:'Bash right',west:'Bash left',drop:'Air slam',drive:'Jet rush'})[follow],.78)}
     if(wall||kick){
      fissures[(kick||side)>0?1:0].position.z=h.p.z;
      boom(V((kick||side)*4.66,1.05,h.p.z-.83),.92)
     }
    }
    const center=h.p.clone().lerp(b.p,.46);center.y+=1.71;
    const sweep=ease(strike/.38)*(1-ease((post-.29)/.85));
    const cam=center.clone().add(V((side>0?-1:1)*(3.78+sweep*.42),.43-sweep*.65,4.37-sweep*3.28));
    cam.y+=sweep*(smash?2.01:fly?-.58:wall?.44:0);
    if(wall)cam.z+=.97*sweep;
    const pull=ease((post-.03)/.62);
    cam.lerp(center.clone().add(V(2.34,2.46,7.39)),pull);
    look.lerp(center,1-Math.exp(-frame*15));eye.lerp(cam,1-Math.exp(-frame*11));
    if(strike>(follow?2.12:1.69)){
     if(round===3){h.crouch=.92;finish(.75)}
     else{round++;reset()}
    }
   }
   function projectX(p){return clamp(50+p.x*12,0,100)}
   for(const d of [-1,1])if(jump>.1||kind&&strike<.68){
    const p=b.p.clone().add(V(.37*d,.42,-.11));beam(p,p.clone().add(V(0,-jump*2.12-.62,kind?1.45:.21)),ice,.076)
   }
   view(eye.toArray(),look.toArray(),.465);
   shadow.visible=!opened&&diff>=-1.26;shadow.position.set(lock,.041,3.33);shadow.scale.setScalar(1.23+slam*.32);
   cracks.visible=opened;
   if(opened&&diff<.82)for(let j=0;j<20;j++){
    const a=j*TAU/20,at=q=>V(lock+diff*8*Math.cos(q),.23,diff*8*Math.sin(q));beam(at(a),at(a+TAU/20),0xff8613,.049)
   }
   if(!opened&&diff> -1.54)mark('rage',h.p.clone().add(V(0,3.08,0)),signs[round],'#ff9976');
   tell('Johannesburg · Illusions × '+(4-round)+' ',kind?(follow?'Follow-up landed':'Change direction to chain attacks'):safe?'Counter while he staggers':wave?'Shock wave at ground level':'Hulk is tracking you',...(safe||kind?['↔ Bash','↑ Launch','↓ Slam']:['↔ Dodge','↑ Fly','↓ Block']));
   s.info={round,diff:age-duration(),lock,safe:!!safe,strike,kind,follow,perfect,score,miss};
  }}
 }
}};
