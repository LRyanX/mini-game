import {run} from './core.js'
run(async E=>{
const {T,V,group,mesh,attach,glow,lights,canvasTex,scene,camera,model,person,crowd,beam,eq,rally,shout,paint,ring,box,disc,flat,std,panel,sky,shadow,sound,burst,shake,msg,finish,axis,clamp,lerp,slide,ease,tau,file,look,project,txt,tag,rect,dot,pointer,line,banner,lower,c,accent,mint,red,yellow,ink,white}=E

sky(0xffb5a6,0x288af8,.009,1.13)
const ground=canvasTex(1024,1536,g=>{
 let ice=g.createLinearGradient(0,0,800,1536)
 ice.addColorStop(0,'#3061c1');ice.addColorStop(.52,'#3087cb');ice.addColorStop(1,'#7558bf')
 g.fillStyle=ice;g.fillRect(0,0,1024,1536)
 g.lineWidth=2
 for(let i=0;i<8;i++)for(let j=0;j<12;j++){g.strokeStyle='#ffffff32';g.strokeRect(i*128,j*128,128,128)}
 for(let i=0;i<65000;i++){g.fillStyle='#ffeedd0f';g.fillRect(Math.random()*1024,Math.random()*1536,1,2)}
 for(let s of [-1,1]){
 g.save();g.translate(512,768);g.scale(s,s);g.lineWidth=6;g.strokeStyle=s<0?'#31dacd':'#e44959';g.beginPath();g.arc(0,765,338,Math.PI,2*Math.PI);g.stroke()
 for(let i=-9;i<10;i++){g.fillStyle=g.strokeStyle;g.fillRect(i*54,748,42,8)}
 g.restore()}
 g.textAlign='center';g.fillStyle='#90caf4';g.font='italic 126px Ticket';g.fillText('RUSH',512,810)
 g.strokeStyle='#d8ecff';g.lineWidth=6;g.beginPath();g.arc(512,768,237,0,tau);g.stroke()
})
box(scene,new T.MeshStandardMaterial({map:ground,roughness:.37,metalness:.16}),0,-.15,0,16,.3,24)
ring(scene,0x5285fb,0,.02,0,3.45,.034)
box(scene,0x6b56ae,0,-.34,-15,26,.68,6)
const bench=crowd(scene,0,.1,-13.35,14,11)
for(let i=-3;i<=3;i++)beam(scene,i*2.45,1,-15,i%2?0x46ffff:0xfd2054,15,1.43,i*.57)
eq(scene,0,1.3,-15,17,3,0x468aff)
let bulbs=[]
for(let s of [-1,1]){
 for(let i=-4;i<=4;i++)model(scene,i%2?'speaker-stack':'arcade-machine',4,s*10.1,-.3,i*3,-s*1.45)
 for(let j of [0,1]){
 let p=group(scene,j?0:8.16*s,0,j?12.16*s:0);if(j)p.rotation.y=1.571
 let len=j?16.65:24
 box(p,0x4a4d96,0,.45,0,.55,.9,len)
 for(let k of [.14,.81])box(p,flat(s===1?0xff3692:0x16eaff),0,k,0,.6,.095,len)
 for(let i=0;i<len;i++)glow(p,s===1?0xff187d:0x25bfff,2.2,0,1,i-len/2,.38)
 }
 model(scene,'speaker-stack',5,s*7.95,.1,-14.4)
 for(let i=0;i<6;i++){
 const p=group(scene,s*(1.3+i*1.6),0,-18);p.rotation.z=-s*.25
 box(p,flat(i%2?0x905cff:0xff4488),0,2,0,.08,26,.08)}
}
panel(scene,'K I N G   /   R U S H',12,2.3,0,5.5,-16,'#09102c','#64fff6')
const mirror=model(scene,'disco-ball',3.6,0,7.1,-18)
const zone=group(scene)
ring(zone,0xffd45c,0,.057,0,3.12,.077)
let light=disc(zone,flat(0xf6a319),0,.029,0,3.09,.03);light.material.transparent=true;light.material.opacity=.19
let cars=[],pads=[],king=-1,lock=0,cd=0,base,stick,flash=0,last=-1,limit=68
let crown=model(scene,'crown',1.46,0,.6,0),halo=glow(crown,0xffbf23,5,0,.65,0)
const wave=ring(scene,0xffdc6e,0,.25,0,1,.039)
for(let i=0;i<4;i++){
 const col=[0x23fcec,0xff377e,0xffa51f,0x9c68ff][i],x=[0,-5,5,1][i],z=[5,-4,-3,-8][i]
 let p=group(scene,x,0,z),r=group(p)
 const a=model(r,'bumper-car',3.38);paint(a,col,.52)
 const pilot=person(r,i,1.87,0,.63,-.15,'Drive')
  ring(p,col,0,.08,0,1.29,i?.046:.09);shadow(p,0,0,0,3.9)
 glow(p,col,3.5,0,.15,0,.43)
 cars.push({pilot,p,r,x,z,u:0,v:0,ang:i?0:Math.PI,score:0,boost:0,daze:0})
 const b=group(scene,i%2?4.2:-4.2,0,i>1?5:-5)
 disc(b,0x22263b,0,.4,0,.87,.8)
 for(let y of [.1,.62,.82])ring(b,0xff4c98,0,y,0,.8,.06)
 disc(b,flat(0xffca3a),0,.82,0,.49,.05)
 pads.push(b)
}
const trails=cars.map((a,i)=>Array.from({length:11},(_,j)=>{
 let m=flat([0x44ffec,0xff3061,0xffa80b,0xa475ff][i]);m.transparent=true;m.opacity=.47*(1-j/11);m.depthWrite=false
 let b=box(scene,m,a.x,.04,a.z,.39,.047,.56);return b
}))
let me=cars[0],d=(x,z)=>Math.hypot(x,z)
const orb=group(scene)
orb.visible=false
mesh(orb,new T.OctahedronGeometry(.84),std(0x27d6d0,.16,.29))
for(let i=0;i<2;i++)ring(orb,0xaaffff,0,0,0,1,.053).rotation.x=i*1.6
glow(orb,0x38ffff,4,0,0,0,.88)
const blocks=[]
for(let k of [-1,1]){
 let w=group(scene,0,0,k*12)
 box(w,0x180d37,0,.26,0,16,.52,.4)
 box(w,flat(0xff6251),0,.58,0,16,.12,.47)
 for(let j=-7;j<8;j+=2)box(w,flat(0xffab21),j,.36,.21,.75,.28,.1).rotation.z=.48
 blocks.push(w)
}
let pickups=0,spawn=5.5,ready=false,charged=-1,deadline=0,champ,limitZ=10.87,lead=-1
function throwOrb(){
 const behind=[...cars].sort((a,b)=>a.score-b.score)[0]
 let x=clamp(behind.x*.64+(Math.random()-.5)*6,-5.62,5.62),z=clamp(behind.z*.5+(Math.random()-.5)*9,-6,6)
 const side=x>0?8:2
 E.toss(orb,bench.children[side],new V(x,.68,z),1.12,()=>{
  ready=true;E.flashAt(orb.position,0x47faff);burst(orb,13,3,2)
 },5)
 msg('Grab the blue power cell!',mint,1.32)
 spawn=E.t+9.7;ready=false
}
const stats={ambush:0,banking:0,flank:0,crystals:0,rams:0,dodges:0,steals:0}
const names=['You','AX','JD','KAI']
let call=-1,orbit=0,pressure=0
for(let i=1;i<4;i++){
 let a=cars[i]
 Object.assign(a,{tx:0,tz:0,decide:0,nextDash:1.4+i*.47,wind:null,role:''})
}
function drive(a,i,t){
 const holder=cars[king],rush=t>51
 // AX lunges at the carrier. JD cuts off the gold zone. KAI hunts batteries.
 if(a.wind){
  let w=a.wind
  if(t<w.go)return
  a.wind=null;if(call===i)call=-1
  if(a.daze<=0&&w.king===king){
   let length=d(w.x,w.z)||1
   a.u=w.x/length*24;a.v=w.z/length*24;a.boost=.32
   stats.rams++;burst(a.p,13,3,2);sound('wind',.36,1.26)
  }
 }
 if(t<a.decide)return
 a.decide=t+(rush?.135:.21)+Math.random()*.053
 const range=(p,q)=>d(p.x-q.x,p.z-q.z)
 let target={x:0,z:0},role='Charge',threat=null
 let orbDist=ready?range(a,orb.position):Infinity
 let rivals=cars.filter(o=>o!==a)
 if(i===king){
  threat=rivals.sort((b,c)=>range(a,b)-(b===cars[charged]?3:0)-range(a,c)+(c===cars[charged]?3:0))[0]
  let best=-1e4
  // While protected, bank time by cutting across the moving hot spot rather than fleeing it.
  let safe=lock>.48&&charged<0
  for(let k=0;k<18;k++){
   let u=k*tau/14,pt={x:clamp(a.x+4.8*Math.cos(u),-6.15,6.15),z:clamp(a.z+4.8*Math.sin(u),1-limitZ,limitZ-1)}
   if(k>=14){
    const then=t+.39+(k-14)*.19
    pt.x=3.2*Math.sin(then*.55);pt.z=6.38*Math.cos(then*.6)
   }
   let clearance=Math.min(...rivals.map(b=>d(pt.x-b.x-b.u*.33,pt.z-b.z-b.v*.33)-(b===cars[charged]?1.8:0)))
   let gold=t>12?Math.max(0,7-d(pt.x-3.2*Math.sin((t+.53)*.55),pt.z-6.38*Math.cos((t+.53)*.6))):0
   let score=clearance*(safe?.76:1)+gold*(rush||i===2?1.22:.88)
   if(k>=14){
    if(t<12||range(pt,a)>5.5)continue
    score+=safe?.35:-1.1
   }else score+=.22*(a.u*Math.cos(u)+a.v*Math.sin(u))
   if(pads.some(o=>range(pt,o.position)<2.1))score-=6
   if(score>best){best=score;target=pt;role=gold>4?'Go gold':'Escape'}
  }
 }else if(ready&&charged!==i&&orbDist<(i===3?13:6.8)&&(!holder||range(a,holder)>3.8||lock>.2)){
  role='Power up';target=orb.position
 }else if(holder){
  let dist=range(a,holder),lead=clamp(dist/18,.13,i===1?.29:.53)
  let yaw=king===0?orbit*lead*.55:0
  let ux=holder.u*Math.cos(yaw)-holder.v*Math.sin(yaw),vz=holder.v*Math.cos(yaw)+holder.u*Math.sin(yaw)
  target={x:holder.x+ux*lead,z:holder.z+vz*lead}
  role=i===1?'Chase':'Block'
  if(i===2&&t>12&&dist>5&&charged!==i&&
   (pressure>.32||range(holder,zone.position)<5)&&range(a,zone.position)<dist){
   target={x:lerp(zone.position.x,holder.x,.37),z:lerp(zone.position.z,holder.z,.37)}
   role='Block gold'
  }
  // Only the closest pursuer commits to the current line. Others protect an exit.
  let hunter=i===2&&rivals.some(q=>q!==holder&&q.daze<=0&&range(q,holder)+.55<dist)
  if(hunter&&dist>5.75&&charged!==i&&role!=='Block gold'&&i!==1){
   const l=Math.max(2,d(ux,vz)),side=i===2?1:-1
   target.x=holder.x+ux*.58+side*vz/l*1.85
   target.z=holder.z+vz*.58-side*ux/l*1.85
   role='Pincer';stats.flank++
  }
  if(lock>.58&&dist<4.6&&charged!==i){
   let len=Math.max(1,d(ux,vz))
   target.x=holder.x+ux/len*3.2;target.z=holder.z+vz/len*3.2
   role='Ambush';stats.ambush++
  }
  if(charged===king&&dist<5&&lock>.05){
   target={x:a.x-vz*.4,z:a.z+ux*.4};role='Dodge'
  }
 }
 a.role=role;a.tx=clamp(target.x,-6.83,6.83);a.tz=clamp(target.z,-limitZ,limitZ)
 // Choose a tangent around a bumper instead of driving into it.
 for(let p of pads){
  let dx=a.tx-a.x,dz=a.tz-a.z,len=d(dx,dz)||1,px=p.position.x-a.x,pz=p.position.z-a.z
  let side=(px*dz-pz*dx)/len,along=(px*dx+pz*dz)/len
  if(along>0&&along<Math.min(len,3.3)&&Math.abs(side)<1.91){
   let off=(side>0?-1:1)*(2.36-Math.abs(side))
   a.tx=a.x+(dx*along+dz*off)/len;a.tz=a.z+(dz*along-dx*off)/len
  }
 }
 let gap=holder?range(a,holder):0
 let escape=i===king&&charged!==king&&range(a,threat)<3.55&&lock<.41&&t>6
 if(a.daze<=0&&(call<0||escape&&!a.wind)&&t>a.nextDash&&(escape||gap>3.5&&gap<7.8&&lock<.5&&role!=='Power up'&&role!=='Dodge')){
  call=i;let delay=escape?.23:.39
  let aimX=a.tx,aimZ=a.tz
  if(!escape&&role==='Chase'&&holder&&gap>5){
   aimX=clamp(holder.x+holder.u*.51,-6.85,6.85)
   aimZ=clamp(holder.z+holder.v*.51,-limitZ,limitZ)
  }
  a.wind={x:aimX-a.x,z:aimZ-a.z,go:t+delay,king};a.nextDash=t+(rush?1.88:2.45)+Math.random()*.64
  if(escape)stats.dodges++
  sound('tick',.29,1.16)
 }
}
function take(i){
 const prev=king
 if(prev!==i){
  cars[i].pilot.react('Win',.97)
  if(prev>=0)cars[prev].pilot.react('Shock',.94,Math.sign(cars[i].x-cars[prev].x)||1)
  if(prev===0||i===0&&prev>0)E.exchange(i,'Mine!',i||prev)
 }
 if(i>0&&king===0)stats.steals++
 
 if(king!==-1)sound('crowd',.26,1.06);king=i;E.cheer(cars[i].p,1.34);lock=E.t>51?.87:1.48;let a=cars[i];burst(a.p,32,5);sound(i?'pop':'bell',.6);msg(i?'Crown stolen!':'Stay clear to keep the crown',i?yellow:mint)
}
function crash(a,b,s){
 for(const o of [a,b])if(o!==cars[king]&&o.daze<=0)o.pilot.react('Shock',.61)
 flash=.32;wave.position.set((a.x+b.x)*.5,.21,(a.z+b.z)*.5)
 burst(wave,24,5);if(s)shake(.13);sound('hit',s?.58:.19,1.05,a.x/12)
}
function dash(){
 if(cd>0||me.daze>0||!E.phase)return
 let x=stick?stick.x-base.x:me.u,z=stick?stick.y-base.y:me.v,n=d(x,z)
 if(n<1)return
 me.u=x/n*24;me.v=z/n*24;cd=1.55;me.boost=.32;burst(me.p,13,3,2);sound('wind',.46,1.55)
}

const wings=group(scene)

const strips=[]
box(wings,0x181237,0,-2,-50,170,2,209)
for(let side of [-1,1]){
 for(let j=0;j<26;j+=4){
 let z=12-j,h=0
 for(let a=0;a<3;a++){
 const x=side*(13+a*3.1)
 box(wings,a%2?0x441c68:0x1f2246,x,h+a-1.3,z,3,2.45,4)
 box(wings,flat(a%2?0xff4579:0x8c6dff),x,h+a,z+2,3,.084,.09)
 for(let i=0;i<14;i++)strips.push([x+Math.sin(i*21+j)*1.11,h+a+.21+Math.cos(i*5+j)*.18,z+(i%5)*.76-1.56,[0x5933c6,0xf75686,0x6dfaff,0xe9bb47][(i+j)%4]])
 }
 }
}
lights(wings,strips,.114)
return {
 down(q){base=stick=q},move(q){stick=q},up(q){stick=q;dash();stick=base=null},cancel(){base=stick=null},key(k,v){if(v&&k==='Space')dash()},
 tick(dt){
 let t=E.t
 let head=Math.atan2(me.v,me.u),da=head-(me.previous??head);me.previous=head
 if(d(me.u,me.v)>4)orbit=lerp(orbit,clamp(Math.atan2(Math.sin(da),Math.cos(da))/dt,-3,3),dt*2.5)
 if(king===0&&t>12)pressure=lerp(pressure,d(me.x-zone.position.x,me.z-zone.position.z)<3.13?1:0,dt*.88)
 lock-=dt;cd-=dt;flash-=dt
 if(t>=spawn&&t<65)throwOrb()
 if(t>51){
 E.finalRush('Arena shrinking · Grab the crown!',0xffab27)
 limitZ=10.87-ease((t-51)/7)*3.9
 }
 if(t>=deadline)charged=-1
 if(t>12&&t-dt<=12)shout("Carry the crown into gold for 3×!",yellow)
 if(t>23&&t-dt<=23||t>47&&t-dt<=47){msg(t>47?'Double points · Grab the crown!':'Bumpers on the move!',yellow,2);sound('crowd')}
 pads.forEach((p,i)=>{p.position.x=(i%2?1:-1)*(4.2+ease((t-23)/3)*Math.sin(t*1.47+i)*2.4)})
 cars.forEach((a,i)=>{
 let b=cars[king],x=(b?.x||0)-a.x,z=(b?.z||0)-a.z,speed=6.3+t*.026
 if(!i){
 if(stick){x=(stick.x-base.x)/49;z=(stick.y-base.y)/49}else({x,z}=axis())
 speed=10.4
 }else{
 drive(a,i,t)
 x=a.tx-a.x;z=a.tz-a.z
 speed=10.4
 if(t<.18)speed=0
 }
  if(ready){
 let dist=d(orb.position.x-a.x,orb.position.z-a.z)
 
 if(dist<1.97){
  ready=false;orb.visible=false;charged=i;deadline=t+5.5;pickups++;E.cheer(a.p,1.23,0x47fff2)
  if(!i)cd=0;else{a.nextDash=t+.22;stats.crystals++}
  sound('bell',.55,1.43);burst(a.p,24,4,2);msg(i?'Charged rival! Avoid contact':'Charged! Ram to unleash a shockwave',mint,1.24)
 }
 }
 let n=Math.max(1,d(x,z));a.daze-=dt;a.boost-=dt
 let k=dt*(a.daze>0?.8:a.boost>0?1.55:8)
 a.u=lerp(a.u,x/n*speed,k);a.v=lerp(a.v,z/n*speed,k)
 a.x+=a.u*dt;a.z+=a.v*dt
 if(d(a.u,a.v)>1){let dif=Math.atan2(a.u,a.v)-a.ang;a.ang+=Math.atan2(Math.sin(dif),Math.cos(dif))*dt*10}
 if(king<0&&d(a.x,a.z)<1.92)take(i)
 for(let p of pads){
 let u=a.x-p.position.x,v=a.z-p.position.z,h=d(u,v)||.01;if(h>1.91)continue
 a.x+=u/h*(1.94-h);a.z+=v/h*(1.94-h);a.u=u/h*13;a.v=v/h*13;a.daze=.15;burst(p,10,3,0);sound('tok',.34,1.22)
 }
 for(let j=0;j<i;j++){
 let b=cars[j],u=b.x-a.x,v=b.z-a.z,h=d(u,v)||.01;if(h>=2.24)continue
 u/=h;v/=h
 let m=(2.26-h)*.5;a.x-=u*m;a.z-=v*m;b.x+=u*m;b.z+=v*m
 let rate=(a.u-b.u)*u+(a.v-b.v)*v
 if(rate<=.2)continue
 let f=Math.max(5,rate*.94)
 let zap=charged===i||charged===j
 if(zap){
 let owner=cars[charged],other=owner===a?b:a
 f=12;other.daze=.65;E.flashAt(owner.p.position,0x27fcff);E.pyro(owner.p.position,4.2,'ring',0x56ffff)
 sound('hit',.54,.71);shake(.18)
 if(king===i||king===j)take(charged)
 for(let q of cars)if(q!==owner){
 let dx=q.x-owner.x,dz=q.z-owner.z,h=d(dx,dz)
 if(h>0&&h<6){q.u+=dx/h*14;q.v+=dz/h*14;q.daze=.34}
 }
 charged=-1
 }
 if(!zap&&lock<=0&&(king===i||king===j)){
 let g=king===i?b:a
 if(g.boost>0||Math.hypot(g.u,g.v)>2.6){cars[king].daze=.36;take(king===i?j:i)}
 }
 a.u-=f*u;a.v-=f*v;b.u+=f*u;b.v+=f*v
 if(rate>3)crash(a,b,j===0)
 }
 for(let [p,v,w] of [['x','u',6.87],['z','v',limitZ]])if(Math.abs(a[p])>w){
 a[p]=Math.sign(a[p])*w;a[v]*=-.73;if(!i&&Math.abs(a[v])>4){sound('tok',.34);burst(a.p,12,3)}}
 })
 if(king>=0){
 const a=cars[king],hot=t>12&&d(a.x-zone.position.x,a.z-zone.position.z)<3.12
 if(hot&&king)stats.banking+=dt
 a.score+=dt*(hot?3:t>47?2:1)
 if(hot&&Math.floor(t*2)!==Math.floor((t-dt)*2)){burst(a.p,7,3,0);sound('tick',.32,1.22)}
 }
 let best=cars.reduce((a,b)=>a.score>=b.score?a:b)
 if(best!==lead&&lead!==-1&&t>4){
 if(best===me||lead===me)E.exchange(best===me?0:1,'New lead!',cars.indexOf(best===me?lead:best),2)
 best.pilot.react('Win');lead.pilot.react('Shock');E.cheer(best.p,1.37);msg(best===me?'In front! Hold the lead':'New leader!',yellow,.64)}
 lead=best
 if(t>=51)E.clutch(me.score-Math.max(...cars.slice(1).map(q=>q.score)),limit-t,'',' pts')
 if(t>=limit){champ=best;E.pairEnd(cars.indexOf(best===me?cars.slice(1).sort((a,b)=>b.score-a.score)[0]:best));let place=1+cars.filter(q=>q.score>me.score).length
 finish(place===1,place===1?'Crown champion!':'Dethroned!','Rank '+place+' · Crown points '+me.score.toFixed(1))}
 },
 view(dt){
 wings.visible=E.W/E.H>.77
 blocks.forEach((b,i)=>{b.visible=E.t>51;b.position.z=(i?1:-1)*(limitZ+1.04)})
 for(let a of cars){
 a.pilot.bank=clamp(-.037*(Math.cos(a.ang)*a.u-Math.sin(a.ang)*a.v),-.29,.29)
 a.pilot.glance=a.wind?.32:0
 if(champ)a.pilot.act(champ===a?'Win':'Clapping')
 }
 if(ready)orb.rotation.y+=dt*3
 cars.forEach((a,i)=>{a.p.children[1].scale.setScalar(i===charged?1.27+.15*Math.sin(E.time*13):1)})
 if(charged>=0&&E.phase===1&&Math.floor(E.time*7)!==Math.floor((E.time-dt)*7))burst(cars[charged].p,3,2,2)
 cars.forEach(({p,r,x,z,ang,daze,boost})=>{p.position.set(x,Math.max(0,daze*.9),z);r.rotation.set(boost>0?-.12:0,ang,daze>0?.2:0)})
 zone.visible=E.t>12;zone.position.set(3.2*Math.sin(E.t*.55),0,6.38*Math.cos(E.t*.6));trails.forEach((row,i)=>{let a=cars[i];for(let j=row.length-1;j>=0;j--){let b=row[j];b.position.lerp(j?row[j-1].position:new V(a.x,.05,a.z),clamp(dt*30));b.rotation.y=a.ang;b.visible=d(a.u,a.v)>3;b.scale.x=a.boost>0?2:1}})
 let b=cars[king];crown.position.set(b?.x||0,(b?2.68:.46)+Math.sin(E.time*4)*.19,b?.z||0);crown.rotation.y=E.time*2;mirror.rotation.y=E.time
 wave.visible=flash>0;wave.scale.setScalar(1+(.32-flash)*9)
 let z=me.z*.31-1.75;look(me.x*.21,25.8,22.4+z,me.x*.21,0,z,54)
 if(E.t>51)bench.position.z=-13.35+4.2*ease((E.t-51)/7)
 if(champ){
 let k=ease(E.after/1.26),p=champ.p.position
 p.lerp(new V(0,.54,-2.9),k);champ.r.rotation.y=E.after*1.7
 bench.position.z=lerp(-9.15,-5.7,k)
 for(let a of cars)if(a!==champ)a.p.position.x=lerp(a.x,Math.sign(a.x||1)*6.84,k)
 for(let pad of pads)pad.scale.y=1-k*.98
 blocks.forEach(w=>w.visible=false)
 orb.visible=zone.visible=false
 crown.position.set(p.x,2.67,p.z)
 E.podium(new V(p.x,1,p.z),0,10.65)
 }
 },
 hud(){
 banner(E.t>47?'Final rush · Double points':'Hold the crown to score',Math.ceil(limit-E.t)+'s',1-E.t/limit)
 cars.forEach((a,i)=>{
 let x=-130+i*87,col=[accent,red,yellow,'#ceadff'][i]
 tag(['You','AX','JD','KAI'][i]+' '+a.score.toFixed(1),x,128,col,81)
 if(king===i)pointer(x,145,yellow)
 })
 for(let call=1;call<4;call++){
 let a=cars[call];if(!a.wind)continue;let p=project(a.p),w=a.wind,len=d(w.x,w.z)||1
 let q=project(new V(a.x+w.x*4.6/len,.4,a.z+w.z*4.6/len))
 c.save();c.strokeStyle=call===king?yellow:red;c.lineWidth=3;c.setLineDash([6,7]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();c.restore()
 tag(names[call]+(call===king?' runs':' rams'),clamp(p.x,-150,150),clamp(p.y-38,178,E.H-116),call===king?yellow:red,77,21,12)
 }
 if(ready){let v=project(orb);tag('Zap',v.x,v.y-31,mint,44,21,12)}
 if(zone.visible){let v=project(zone);tag('×3',v.x,clamp(v.y+43,160,E.H-96),yellow,42,22)}
 let u=project(me.p);if(king!==0)pointer(u.x,u.y-45,accent)
 if(!E.phase){tag('You',u.x,u.y-61,accent,36);let b=project(crown);tag('Crown',b.x,b.y-50,yellow,74)}
 if(base){dot(base.x,base.y,46,'#031b354d');let dx=stick.x-base.x,dy=stick.y-base.y,q=Math.max(1,d(dx,dy)/46);dot(base.x+dx/q,base.y+dy/q,17,accent+'b3')}
 lower(!E.phase?'Drag to drive · Release to ram':cd>0?'Ram in '+cd.toFixed(1)+'s':king===0?'Shake them off · Release to dash':'Hit the leader · Release to ram')
 },read(){return {stats,zone:{x:zone.position.x,z:zone.position.z},cars:cars.map(({x,z,u,v,score,wind})=>({x,z,u,v,score,wind})),king,cd,pickups,charged,ready,orb:orb.position}}
}

})
