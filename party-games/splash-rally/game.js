import {run} from './core.js'
run(async E=>{
const {T,V,group,mesh,attach,glow,lights,canvasTex,scene,camera,model,person,crowd,beam,eq,rally,shout,paint,ring,box,disc,flat,std,panel,sky,shadow,sound,burst,shake,msg,finish,axis,clamp,lerp,slide,ease,tau,file,look,project,txt,tag,rect,dot,pointer,line,banner,lower,c,accent,mint,red,yellow,ink,white}=E

sky(0x7ae2ff,0x279be6,.0064,1.08)
const len=1340,jumps=[166,361,524,741,898,1065,1233],river=s=>12*Math.sin(.038*s)-6*Math.sin(.061*s),
floor=s=>34-.021*s+2.65*Math.cos(s*.036)+1.61*Math.sin(s*.078),
slope=s=>.34*Math.sin(s*.038)-.2*Math.sin(s*.061),
gap=s=>jumps.some(k=>s>=k&&s<k+34),
pos=(s,x=0,h=0)=>new V(river(s)+x,floor(s)+x*x*.073+slope(s)*x*.34+h,-s)
const sea=box(scene,0x16b4ce,0,-4,-570,390,3,1700)
sea.material.roughness=.19
let surf=[]
for(let i=0;i<1080;i++)surf.push([Math.sin(i*5.89)*102,-2.43,-i*1.17,0xc8fffb])
lights(scene,surf,.29)
function ribbon(l,r,h,k,color,material){
 let pts=[],ids=[],uv=[]
 for(let s=-20;s<=len+71;s++){
 let j=pts.length/3
 for(let [x,y] of [[l,h],[r,k]]){let q=pos(s,x,y);pts.push(...q.toArray());uv.push((x+5)/10,s/7)}
 if(s<len+71&&!gap(s))ids.push(j,j+1,j+2,j+1,j+3,j+2)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals()
 let m=material||std(color,.22,.13);m.side=T.DoubleSide;mesh(scene,g,m)
}
const foam=canvasTex(512,512,g=>{
 g.fillStyle='#029fc1';g.fillRect(0,0,512,512)
 for(let i=0;i<740;i++){
 let x=Math.random()*512,y=Math.random()*512
 g.strokeStyle='rgba(215,255,255,'+(.08+Math.random()*.42)+')';g.lineWidth=Math.random()*2.3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-2,y+8,x+2,y+8+Math.random()*44);g.stroke()
 }
})
foam.wrapS=foam.wrapT=T.RepeatWrapping
let water=new T.MeshStandardMaterial({map:foam,roughness:.19,metalness:.08})
for(let i=-5;i<5;i++)ribbon(i,i+1,0,0,0,water)
for(let a of [-1,1]){
 ribbon(a*4.55,a*4.87,.06,.08,0xffffff)
 ribbon(a*5,a*5.45,0,1.05,0xf45772)
 ribbon(a*5.45,a*5.95,1.05,1.05,0xe0ff34)
 ribbon(a*5.95,a*6,1.05,-2,0xe95470)
}
const rivals=[],events=[],islands=[]
for(let i=0;i<36;i++){
 let g=group(scene),sign=i%2?1:-1
 disc(g,0xffd980,0,-2,0,12,3.6)
 model(g,'palm-tree',12,-6,0,1);model(g,'palm-tree',8,6,0,-3)
 if(i%5===0)model(g,'water-slide',22,0,0,0,.6)
 else {model(g,'beach-hut',6,0,0,-2,i);model(g,'speaker-stack',6,0,0,4)}
 let s=i*39;g.position.set(river(s)+sign*23,Math.max(-1,floor(s)-9-(i%3)*4),-s)
 if(i%3===0)model(g,'hot-air-balloon',11,0,16,0)
 islands.push({s,g})
}
let towers=[]
for(let k=0;k<22;k++){
 let d=19+k*61
 let p=group(scene,river(d),floor(d)-.8,-d);towers.push({s:d,p})
 for(let sign of [-1,1]){
  let r=group(p,sign*9.5,0,0)
  disc(r,0x282144,0,-22,0,1.1,44);disc(r,0x0b1629,0,.15,0,2.65,.44)
  ring(r,0x71ffff,0,.41,0,2.44,.071)
  r.fans=crowd(r,0,.4,0,4.4,4,-sign*.96)
  model(r,'arena-team-light-tower',7.64,sign*1.7,.35,-1.8,-sign*.5)
  beam(r,0,.58,-1.25,sign<0?0x13efff:0xff2035,18,1.65,k)
  if(k%3===0)panel(r,'WAVE   FEST',5.6,1.66,0,4.25,0,'#180c27','#eaff00',-sign*.67)
  if(k%2)model(r,'palm-tree',8,sign*1.85,.35,-.9)
 }
}
let pools=[]
for(let i=-1;i<=len/18;i++){
 let s=i*18
 if(!gap(s))disc(scene,0x371142,river(s),floor(s)*.5-2,-s,1.2,floor(s)+3.6)
}
function arrow(p,k){
 for(let i=-1;i<=1;i++)for(let a of [-1,1])box(p,flat(k),.55*a,.12,i*1.07,1.37,.08,.33).rotation.y=-a*.55
}
for(let s=23,j=0;s<len-12;s+=25,j++){
 if(jumps.some(k=>s>k-11&&s<k+42))continue
 let x=(j%3-1)*2.89||(j%2?2.17:-2.17)
 for(let l of [0,1]){
 let g=group(scene),u=l?(j%5===3?0:x>0?-2.23:2.23):x
 g.position.copy(pos(s,u));g.rotation.z=u*.146+slope(s)*.34
 if(l)model(g,'beach-ball',2.64,0,.05,0)
 else{box(g,0x0a7296,0,.055,0,2.81,.12,4.4);arrow(g,0xe3ff51)}
 events.push({g,s,x:u,hazard:l,passed:false})
 }
}
let arches=[];for(let s of jumps){
 let g=group(scene);arches.push({s,g});g.position.copy(pos(s-2));arrow(g,0xffee55)
 for(let k of [-1,1]){box(g,0x140627,k*4.84,2,0,.34,6,.34);model(g,'beach-ball',1.4,k*4.84,5,0)}
 panel(g,'FLIP !',6.6,1.56,0,4.95,0,'#17112a')
}
let bridges=[]
for(let j of [0,2,4,6]){
 let f=jumps[j]+48,b=group(scene,river(f),floor(f)+5.65,-f)
 box(b,0x110b3d,0,-.42,0,16,.84,2)
 box(b,flat(0xff19a9),0,-.69,1.04,16,.11,.05)
 for(let side of [-1,1]){
 box(b,0x571580,side*7,-5,0,1,10,1)
 beam(b,side*7,0,0,side>0?0xff3399:0x26f9ff,19,1.2,j+side)
 }
 crowd(b,0,0,.32,14,12)
 bridges.push({b,f})
}
const goal=group(scene);goal.position.copy(pos(len))
for(let a of [-1,1])box(goal,0xffde26,a*5.2,3,0,.55,7,.55)
panel(goal,'FINISH',11.5,2.35,0,6.5,0,'#17112a')
const deck=group(scene,river(len),floor(len)-6,-len+4.3)
box(deck,0x12173e,0,-1.32,0,16,2.64,2.1)
crowd(deck,0,0,0,15,13,Math.PI)
box(deck,flat(0x47ffee),0,-.37,-1.1,16,.15,.05)
function racer(k,i){
 let p=group(scene),mount=group(p)
 let duck=model(mount,'jet-ski',1.41,0,-.92,0)
 paint(duck,i===1?0xff3158:i?0x18bafb:0xbdff21,.39)
 let rider=person(mount,i,2.32,0,-.12,-.33,'Sitting',0,[0xb4ff22,0xff4029,0x00caff][i])
 rider.rotation.x=.1
 shadow(p,0,-.83,0,2.6)
 let froth=[]
 for(let j=0;j<30;j++)froth.push(mesh(p,new T.SphereGeometry(.1,5,4),flat(j%3?0xc6fbff:0xffffff)))
 return {p,mount,rider,froth,s:i*1.25,x:i===1?-2.9:i?2.9:0}
}
const me=racer('penguin',0);rivals.push(racer('rabbit',1),racer('fox',2))
let cooldown=0,drafting=0,drafted=0,space=false,base,finger,vel=0,speed=14,boost=0,slow=0,air=false,flip=0,flips=0,rank=3,hits=0,s=0,deficit=0,locked=false
const horizon=scene.children.find(o=>o.material?.uniforms?.a?.value?.isColor).material.uniforms
const orange=new T.Color(0x7ae2ff),pink=new T.Color(0xffb576),navy=new T.Color(0x9369d7),day=new T.Color(0x279be6)
let throws=0,shoves=0,charge=0,zones=[]
const halo=ring(me.p,0xffd433,0,-.53,0,1.71,.11)
for(let i of [1,4,7,10,13,16,19,21]){
 let tower=towers[i],where=tower.s+1
 if(jumps.some(j=>where>j-7&&where<j+38))continue
 let fl=group(scene),h=ring(fl,0xffd225,0,0,0,1.18,.16)
 h.rotation.x=0;glow(fl,0xffb700,3.76,0,0,0)
 model(fl,'beach-ball',1.35,0,-.66,0)
 fl.visible=false;zones.push({fl,tower,where,ready:false,used:false})
}
for(let k=0;k<3;k++)for(let side of [-1,1]){
 let g=group(goal,side*(9+k*2),k*1.85,-6)
 box(g,0x1c123a,0,-1.2,0,2.3,2.36,22)
 box(g,flat(k%2?0xff17be:0x41ffff),-side,0,0,.12,.2,22)
 crowd(g,0,0,0,20,10,-side*1.57)
 beam(g,0,0,-11,side===1?0xff20ab:0x23ffff,27,2,k)
}
let attack=null,dragBoost=0,bias=0
const stats={duels:[0,0,0],counters:0,drains:0,escapes:0,guards:0,tows:0,sprays:0,snatches:0,rings:0,returns:0,hits:0,slips:0,passes:0,blocks:0}
const reticle=ring(scene,0xff3151,0,0,0,1.63,.11);reticle.visible=false
rivals.forEach((o,i)=>{
 Object.assign(o,{thrust:0,charge:0,think:0,line:o.x,stun:0,pace:15,wake:0,cd:0,pass:0,band:ring(o.p,0xffdc4d,0,-.5,0,1.59,.096)})
 o.band.visible=false
})
// Slingshot: when a rider breaks out of a tow and passes on the flank,
// take a rival's ring or splash that one rider. A wide line avoids the spray.
const exchangeRing=group(scene)
ring(exchangeRing,0xffd638,0,0,0,.83,.12);glow(exchangeRing,0xffcf34,2.78,0,0,0)
exchangeRing.visible=false
// A leader leaves a moving foam trail on the last boost pad. Only a rider
// who actually threads the same pad can cash it in, once per wake.
function takeWake(e,racer){
 if(!e.first){e.first=E.t;e.wake.visible=true;return}
 const delay=E.t-e.first
 if(delay<.24||delay>4.2)return
 // The channel stays open for either follower. Long wakes reward steering onto a used pad.
 const slip=delay>.42?1.36:1.04
 if(delay>.42){
  racer.turbo=E.t+.92
  if(racer===me){sound('wind',.34,1.37);burst(me.p,9,4,3)}
 }
 stats.tows++
 if(racer===me){
  dragBoost=Math.max(dragBoost,slip);slow=0
  if(E.t>nextToast){nextToast=E.t+5;msg('Ride their wake to boost!',mint,.86)}
 }else racer.pass=Math.max(racer.pass,slip)
 burst(racer.p,10,3,3)
}
let nextToast=0
for(let e of events)if(!e.hazard){
 let b=e.wake=group(e.g)
 for(let i of [-1,1])for(let j=0;j<3;j++){
  let stripe=box(b,flat(0xa5fffe),i*1.37,.19,1+j*1.41,.18,.06,.88)
  stripe.rotation.y=i*.41
 }
 b.visible=false
}

function reaction(o,win,label,level=1){
 let a=win?me:o,b=win?o:me
 a.rider.react('Win',.86);b.rider.react('Shock',.91,Math.sign(b.x-a.x)||1)
 E.exchange(win?0:1,label,1+rivals.indexOf(o),level)
}
const pack=[me,...rivals],names=['You','Bunny','Fox'],scores=[0,0,0]
let push=0,zoom=1,focusX=0
const report={time:0,one:0,both:0,reach:[0,0,0],sections:[0,0,0],hits:[0,0,0],blind:0,worst:0}
const screen=()=>pack.map(o=>project(o.p.position.clone().add(new V(0,.63,0))))
// The drag of clear water falls away inside a wake. The same curve is used for all three skis.
function flow(o,v,front){
 const gap=front-o.s
 const aligned=pack.some(a=>a.s>o.s+1.2&&Math.abs(a.x-o.x)<1.85)
 const channel=clamp((gap-1.65)/5.35)
 const tow=channel*channel*(3-2*channel)
 o.surge=tow
 return v+(Math.max(v,aligned?27.8:26.6)-v)*tow
}

for(let o of pack){
 o.immune=0;o.next=0;o.kick=0;o.surge=0
 o.pulse=ring(o.p,0xff3249,0,-.46,0,1.72,.113);o.pulse.visible=false
}
function landHit(a,b){
 if(E.t<b.immune||flight(a.s)||flight(b.s)||a.s>=len||b.s>=len)return
 const i=pack.indexOf(a),j=pack.indexOf(b),dir=Math.sign(b.x-a.x)||1
 b.immune=E.t+1.57;b.strike=null;b.kick=dir*14
 scores[i]+=2;stats.duels[i]++;a.next=E.t+3.12
 if(i===0){boost=2.4;dragBoost=1.13;slow=0;push=0}
 else {a.thrust=2.4;a.pass=1.13}
 if(j===0){vel=dir*12;dragBoost=0;slow=.31;boost=.35}
 else{b.stun=.31;b.pass=0;b.thrust=.35}
 if(i*j===0){
  report.hits[Math.min(2,Math.floor(s*3/len))]++;let o=i===0?b:a
  reaction(o,!i,'Hit +2',2)
  shake(.124);E.flashAt(b.p.position,i?0xff3355:0xfffa13)
  msg(!i?'Ram +2! Boost stolen':'Hit by '+names[i]+'! Rival +2',!i?mint:red,.89)
 }else{a.rider.react('Win',.74);b.rider.react('Shock',.86)}
 sound('hit',i*j?.21:.54,1.22,b.x*.21);burst(b.p,32,5,3)
}
function clash(dt){
 const t=E.t
 for(let o of pack){
  o.kick*=Math.exp(-6*dt)
  o.x=clamp(o.x+o.kick*dt,-4.16,4.16)
 }
 for(let o of rivals){
  if(flight(o.s)||o.s>=len||o.stun>0){o.strike=null;continue}
  // Read a visible lateral run-up. A feint draws the dodge out and opens the inside.
  let dx=o.x-me.x,dir=Math.sign(dx)
  if(!air&&!o.strike&&t>me.next&&t>me.immune&&t>o.immune&&t>(o.dodgeUntil||0)+3.4&&
    Math.abs(o.s-s)<3.2&&Math.abs(dx)>2.55&&Math.abs(dx)<4.65&&dir*vel>3.25&&dir*o.x<2.76){
    o.dodgeUntil=t+.45;o.dodgeX=dir*4.08;o.rider.react('Shock',.5)
  }
  if(t<o.dodgeUntil)continue
  // Boxed in against the rail, brace for an incoming hit instead of steering into the wall.
  if(!air&&!o.strike&&t>me.next&&t>me.immune&&t>o.immune&&t>o.next-.68&&
    Math.abs(o.s-s)<3.25&&dir*vel>3.6&&dir*o.x>=2.56&&Math.abs(dx)>2.51){
    o.strike={target:me,at:t+.63,x:me.x};o.next=t+2.41
    sound('tick',.47,1.38,dir)
  }
  if(o.strike&&o.strike.at-t>.34){
   const r=o.strike.target
   o.strike.x=clamp(r.x+(r===me?vel*.18:(r.line-r.x)*.34),-4,4)
  }
  if(!o.strike&&t>o.next&&t>o.immune){
   const target=pack.filter(r=>r!==o&&!flight(r.s)&&t>r.immune&&Math.abs(o.s-r.s)<4.5&&Math.abs(o.x-r.x)<5.3)
    .sort((a,b)=>scores[pack.indexOf(b)]-scores[pack.indexOf(a)]||Math.abs(a.s-o.s)-Math.abs(b.s-o.s))[0]
   if(target){o.strike={target,at:t+.6,x:target.x};o.next=t+1.87+Math.random()*.52
    if(target===me)sound('tick',.58,1.41,clamp((o.x-me.x)/3,-1,1))
   }
  }
 }
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){
  const a=pack[i],b=pack[j],gap=Math.abs(a.s-b.s)
  if(gap>3.6||flight(a.s)||flight(b.s))continue
  let dx=b.x-a.x,side=Math.sign(dx)||1
  if(!i&&t>me.next&&t>me.immune&&t>b.immune&&gap<2.52&&Math.abs(dx)<2.31&&
     (side*vel>5.25&&side*push>0)){
    if(b.strike){
     if(b.strike.at-t>.34){
      // The guard drops once the rider commits to its line.
      if(!b.strike.blocked){
       b.strike.blocked=true;me.next=t+.74;me.kick=-side*10;vel=-side*5
       sound('hit',.47,.92);burst(b.p,19,4,1)
       msg('Shielded! Wait for red',yellow,.77)
      }
      continue
     }
     stats.counters++
    }
    landHit(a,b)
  }
  if(gap<2.43&&Math.abs(dx)<1.77){
   const k=(1.77-Math.abs(dx))*.5
   a.x=clamp(a.x-side*k,-4.16,4.16);b.x=clamp(b.x+side*k,-4.16,4.16)
  }
 }
 for(let o of rivals)if(o.strike&&t>=o.strike.at){
  const {target:r,x}=o.strike;o.strike=null
  if(Math.abs(o.s-r.s)<4.3&&Math.abs(x-r.x)<2.52&&Math.abs(o.x-r.x)<3.15)landHit(o,r)
  else if(r===me){msg('Dodged! Turn back and ram',mint,.7);stats.drains++}
 }
}
let wakeLock=0
function cutAcross(o,player){
 if(E.t<wakeLock||air||flight(o.s)||Math.abs(o.x-me.x)>3.6)return
 if(player?dragBoost<=0:o.pass<=0)return
 let from=player?o:me,to=player?me:o
 let take=player?o.charge>0:charge>0
 wakeLock=E.t+2.21;stats.sprays++
 if(take){
  stats.snatches++
  if(player){o.charge=0;charge=4}else{charge=0;o.charge=4}
  E.toss(exchangeRing,from.p,()=>to.p.position,.54,()=>exchangeRing.visible=false,2.12)
  sound('bell',.55,1.29)
 }else if(player)o.stun=.51
 else slow=Math.max(slow,.46)
 reaction(o,player,take?'Stolen!':'Splash!',2)
 const dir=Math.sign(from.x-to.x)||1
 for(let k=0;k<4;k++){
  let q=to.p.position.clone().lerp(from.p.position,k/4)
  q.x+=dir*k*.18;burst(q,13,3+k*.5,3)
 }
 sound('hit',.39,1.43,dir*.63);E.cheer(to.p,1.28,0x2ad8ff)
 msg(take?(player?'Wake steal! Shield taken':'Shield stolen!'):(player?'Overtake splash!':'Caught in the spray!'),player?mint:red,1)
}

function volley(o){
 o.rider.react('Grab',.78)
 
 let lane=clamp(me.x+vel*.22+bias*.65,-3.5,3.5),shot=group(scene)
 attack={lane,shot,o};stats.returns++
 model(shot,'beach-ball',1.62,0,-.8,0)
 E.toss(shot,o.p,()=>pos(s,lane,1+Math.sin(flight(s)*Math.PI)*9),1.07,()=>{
  shot.visible=false;attack=null
  if(Math.abs(me.x-lane)>1.72||air){reaction(o,true,'Dodged');msg('Dodged the return!',mint,.8);return}
  if(charge>0){reaction(o,true,'Bounce!',2);charge=0;o.stun=1.26;burst(o.p,21,5);msg('Shield rebound!',mint,.9)}
  else{reaction(o,false,'Hit!',2);slow=.93;boost=0;stats.hits++;shake(.17);msg('Beach ball hit!',red,.91)}
  burst(me.p,28,6,1);sound('hit',.45)
 },3.54)
 sound('tick',.5,1.52)
}
function steer(o,i){
 let delta=s-o.s,partner=rivals[1-i]
 // On a late jump, riders read the flip and commit to an escape side.
 // A landing wave threatens a lane, not everyone at the same distance.
 if(o.s>720&&air&&flip>.42&&Math.abs(delta)<6.8&&flight(o.s)>.31){
  if(!o.evade){
   const line=me.x+vel*.32
   o.evade=(Math.abs(line)<.94?(i?-1:1):Math.sign(-line))*3.08
   stats.escapes++
  }
  return o.evade
 }
 o.evade=0
 let lane=events.find(a=>!a.hazard&&a.s>o.s+.2)
 let orb=zones.find(z=>z.sent&&!z.used&&z.where>o.s&&z.where<o.s+25)
 let ball=events.find(a=>a.hazard&&!a.broken&&a.s>o.s&&a.s<o.s+26)
 // Blue seeks the draft and covers the next launch pad. Red prefers a bank shot.
 if(!air&&!flight(o.s)&&!o.strike&&o.stun<=0&&Math.abs(delta)<6.2&&E.t>o.next-.52&&Math.abs(o.x-me.x)>3.45){
  // The two riders close from different shoulders and leave the middle open to a feint.
  return clamp(me.x+(i?1:-1)*1.82+vel*.2,-3.72,3.72)
 }
 if(o.s>1140&&delta>0&&delta<8&&o.pass>.48&&lane&&lane.s-o.s<12){
   stats.guards++
   return lane.x
 }
 if(orb&&(!o.charge||o.charge<.3)&&(i===0||Math.abs(delta)<10))return orb.x
 if(o.charge>0&&ball&&!attack&&Math.abs(delta)<27&&!air&&(!i||o.s>1140||delta<13||o.charge<3.15))return ball.x
 if(o.s>1140&&o.cd<=0&&partner.s-o.s>1&&partner.s-o.s<9.7&&delta>9.7)return partner.x
 if(delta>1.4&&delta<10&&o.cd<=0&&!air&&(i||o.thrust>.6))return me.x
 if(delta<0&&delta>-7&&drafting>.16&&o.thrust>0&&(!ball||ball.s-o.s>13)){
  stats.blocks++;return me.x>0?-3.1:3.1
 }
 if(lane&&lane.s-o.s<24){
  if(o.s>1140&&o.thrust>.86&&delta>-4&&delta<-.4&&lane.s-o.s>10){
   return clamp(me.x+.3*vel,-3.8,3.8)
  }
  return lane.x
 }
 return i?2.4:-2.4
}
function flight(q){let a=jumps.find(m=>q>=m&&q<m+34);return a?(q-a)/34:0}
function place(o,i){
 let v=flight(o.s),r=v?Math.sin(v*Math.PI)*9:0
 o.p.position.copy(pos(o.s,o.x,.89+r))
 o.rider.bank=clamp((i?(o.line-o.x)*.11:vel*.036),-.29,.29)
 o.rider.rotation.x=.135+.39*Math.sin(v*Math.PI)
 o.rider.glance=i&&o.s>s&&o.s<s+8?clamp((o.x-me.x)*.26,-.74,.74):0
 o.mount.rotation.order='YXZ'
 o.mount.rotation.set(i?-tau*ease(v):-(flip%1)*tau,Math.PI-Math.atan((river(o.s+2)-river(o.s))*.5+(i?0:vel*.04)),o.x*.15+(i?0:vel*.032))
 o.p.children[1].visible=!v
 o.froth.forEach((b,j)=>{
 let u=(j*.077+E.time*1.78)%1
 b.visible=!v;b.position.set((j%2?1:-1)*(.56+u*1.3),-.67+Math.sin(u*3.14)*(.23+j%5*.147),u*4.4)
 b.scale.setScalar((1-u)*1.85)
 })
}
return {
 down(q){base=finger=q},move(q){finger=q},up(){if(air)locked=true;finger=base=null},cancel(){finger=base=null},key(k,on){if(k==='Space'){space=on;if(!on&&air)locked=true}},
 tick(dt){
 charge-=dt;dragBoost-=dt
 bias=lerp(bias,Math.sign(me.x),dt*.9)
 for(let z of zones){
 if(z.used)continue
 if(!z.sent&&Math.max(s,...rivals.map(o=>o.s))>z.where-37){
 z.sent=true
 let side=me.x>0?1:-1
 z.x=side*1.77
 let next=events.find(a=>a.hazard&&Math.abs(a.s-z.where)<9)
 if(next)z.x=-Math.sign(next.x||1)*1.92
 E.toss(z.fl,z.tower.p.children[side>0?1:0].fans.children[2],pos(z.where,z.x,1.26),.86,()=>z.ready=true,3.1)
 }
 if(!z.ready)continue
 z.fl.rotation.y+=dt*5
 let grab=rivals.find(o=>Math.abs(z.where-o.s)<1.92&&Math.abs(z.x-o.x)<2.15&&!flight(o.s))
 if(grab&&(grab.s>s-.01||Math.abs(z.where-s)>=1.92||Math.abs(z.x-me.x)>=2.15)){
  z.fl.visible=false;z.used=true;grab.charge=4;grab.thrust=2.5;stats.rings++;reaction(grab,false,"My ring!")
  burst(grab.p,18,5,2);sound('bell',.32);msg('Rival has a shield! Watch out',yellow,1.05);continue
 }
 if(Math.abs(z.where-s)<1.92&&Math.abs(z.x-me.x)<2.15&&!air){
 z.fl.visible=false;z.used=true;charge=4;boost=2.5;slow=0;throws++;reaction(rivals.reduce((a,b)=>a.s>b.s?a:b),true,"First!")
 E.cheer(me.p,1.22);burst(me.p,24,6,2);sound('yay',.37);msg('Fan assist! Reflect one ball',yellow,1.26)
 }else if(Math.min(s,...rivals.map(o=>o.s))>z.where+3||s>z.where+31){z.used=true;z.fl.visible=false}
 }
 boost-=dt;slow-=dt;let axisX=base?clamp((finger.x-base.x)/64,-1,1):axis().x
 if(Math.abs(axisX)>.57)push=axisX
 else push=0
 vel=lerp(vel,axisX*9-me.x*.23,dt*(air?3:8))
 me.x=clamp(me.x+vel*dt,-4.16,4.16)
 cooldown-=dt;let tail=cooldown<=0&&Math.abs(me.x)>.84&&!air&&rivals.some(a=>a.s>s+.1&&a.s<s+9.7&&Math.abs(a.x-me.x)<1.74)
 drafting=clamp(drafting+(tail?2.6:-1.05)*dt)
 if(drafting===1){drafting=0;drafted++;dragBoost=1.38;cooldown=2.6;boost=3;slow=0;shout('Slipstream boost · Pass now',mint)}
 let front=Math.max(s,...rivals.map(o=>o.s))
 speed=lerp(speed,flow(me,slow>0?9.7:me.turbo>E.t?26.7:dragBoost>0?24.7:boost>0?21.2:15.1,front),dt*4)
 s+=speed*dt;me.s=s
 if(s>=1140){
  E.finalRush('Finish bonus · 1st +4, 2nd +2',0xff1f89)
  E.clutch(scores[0]-Math.max(scores[1],scores[2]),(len-s)/22,'')
 }
 let v=flight(s)
 if(v&&!air){sound('wind',.6);air=true;flip=0;locked=false}
 if(air){
 if(!locked&&(base||axis().z<0||space))flip+=dt*.82
 else flip=lerp(flip,Math.round(flip),dt*10)
 if(!v){
 air=false;let ok=Math.abs(flip-Math.round(flip))<.163&&flip>.7
 if(ok){E.cheer(me.p,1.38,0x45faff);E.flashAt(me.p.position,0x41efff)
 for(let o of rivals)if(Math.abs(o.s-s)<6&&(s<720||Math.abs(o.x-me.x)<3.48)){reaction(o,true,"Big wave!",2);o.stun=.86;burst(o.p,26,7,3)}
 flips++;boost=3.38;msg('Clean landing! Boost!',mint);sound('yay',.37);burst(me.p,34,6)}
 else if(flip>.12){slow=1.7;msg('Overflip! Release before landing',red);shake(.18);sound('oops',.36)}
 else msg('Smooth landing',accent)
 flip=0;burst(me.p,26,5,3);sound('hit',.29,1.45)
 }}
 for(let a of events)if(!a.passed&&!a.broken&&a.s<s){
 a.passed=true
 if(Math.abs(a.x-me.x)<(a.hazard?1.94:1.8)){
 if(a.hazard&&charge>0){
 charge=0;boost=2.6;slow=0;shoves++;a.broken=true
 let o=rivals.reduce((m,n)=>m.s>n.s?m:n)
 let missile=group(scene);model(missile,'beach-ball',2.2,0,-1.1,0)
 E.toss(missile,me.p,()=>o.p.position,.47,()=>{missile.visible=false;reaction(o,true,"Bounce!",2);o.stun=1.6;E.cheer(o.p,1.46);burst(o.p,28,6,3);sound('hit',.44)},1.81)
 msg('Ball reflected! Hit the rival',yellow,1)
 }else if(a.hazard){a.broken=true;slow=1.65;boost=0;shake(.21);sound('hit',.47);burst(a.g,17,4,3);a.g.visible=false;msg('Ball hit! Slowed',red,.81)}
 else{boost=2.21;takeWake(a,me);hits++;sound('wind',.51,1.56);burst(a.g,20,4,2);msg('Boost ×'+hits,mint,.7)}
 }}
 rivals.forEach((o,i)=>{
 let gap=s-o.s,was=o.s,inAir=flight(o.s)
 o.stun-=dt;o.charge=Math.max(0,o.charge-dt);o.thrust-=dt;o.cd-=dt;o.pass-=dt
 if(E.t>o.think){o.line=steer(o,i);o.think=E.t+.13+Math.random()*.085}
 o.x+=clamp(((E.t<o.dodgeUntil?o.dodgeX:o.strike?o.strike.x:o.line)-o.x)*5,-8,8)*dt
 let draftingMe=gap>0&&gap<9.7&&Math.abs(o.x-me.x)<1.74&&o.cd<=0&&!inAir
 let partner=rivals[1-i]
 let tandem=o.s>1140&&partner.s-o.s>.35&&partner.s-o.s<9.7&&Math.abs(o.x-partner.x)<1.74&&o.cd<=0&&!inAir
 o.wake=clamp(o.wake+dt*(draftingMe||tandem?2.6:-1.13))
 if(o.wake>=1){
  o.cd=2.6;o.wake=0;o.pass=1.38;o.thrust=3;stats.slips++;burst(o.p,15,4,3)
  if(o.s>1140)msg(tandem?'Double overtake!':'Rival drafting!',red,.82)
 }
 if(o.s>1140&&o.s<len-29&&o.charge>0&&gap>4&&gap<27&&!attack&&!air&&!inAir){
  let chance=events.find(e=>e.s>=o.s&&e.hazard&&!e.broken&&e.s<len-27)
  if(!chance){o.charge=0;volley(o)}
 }
 let pace=o.stun>0?9.7:o.turbo>E.t?26.7:o.pass>0?24.7:o.thrust>0?21.2:15.1
 o.pace=lerp(o.pace,flow(o,pace,front),dt*4);o.s+=dt*o.pace
 if(inAir&&!flight(o.s)){o.thrust=3.38;burst(o.p,21,5,3)}
 for(let e of events)if(e.s>=was&&e.s<o.s&&!e.broken&&Math.abs(o.x-e.x)<(e.hazard?1.94:1.8)){
  if(!e.hazard){o.thrust=2.21;takeWake(e,o);burst(o.p,8,3,2)}
  else if(o.charge>0&&!attack&&Math.abs(gap)<27&&!air){
   e.broken=true;o.charge=0;o.thrust=2.6;volley(o)
  }else{o.stun=.94;e.broken=true;burst(o.p,14,4,3)}
 }
 // A pass needs daylight between the two boats. Finish order stays exact.
 if(!o.overtaking&&o.s<s-.61){
 o.overtaking=true;cutAcross(o,true)
 if(E.t>wakeLock)reaction(o,true,'See ya!')
 }
 if(o.overtaking&&o.s>s+.61){o.overtaking=false;cutAcross(o,false);if(E.t>wakeLock)reaction(o,false,"New lead!");stats.passes++;E.cheer(o.p,1)}
 if(i===1&&!inAir&&!flight(partner.s)&&Math.abs(o.s-partner.s)<2.18){
  let offset=o.x-partner.x
  if(Math.abs(offset)<1.42){
   let move=Math.sign(offset||1)*(1.42-Math.abs(offset))*.5
   o.x=clamp(o.x+move,-4.15,4.15);partner.x=clamp(partner.x-move,-4.15,4.15)
  }
 }
 })
 clash(dt)
  let was=rank;rank=1+rivals.filter(o=>o.s>=s).length
 if(rank===1&&was>1){E.cheer(me.p,1.42,0x40f6ff);sound('tick',.35);if(s>1140)E.pyro(pos(s+15,0,2),5,'fan')}
 
 if(s>=len){
  let results=pack.slice().sort((a,b)=>b.s-a.s)
  // Stop on the player's finish; positions at this instant settle the remaining bonuses.
  results.forEach((o,i)=>scores[pack.indexOf(o)]+=4-2*i)
  let rival=scores[1]>scores[2]?1:2
  const high=Math.max(...scores),champ=results.find(o=>scores[pack.indexOf(o)]===high)
  E.pairEnd(champ===me?rival:pack.indexOf(champ));me.rider.act(champ===me?"Win":"Clapping");burst(me.p,52,8)
  finish(champ===me,champ===me?'Wave champion!':names[pack.indexOf(champ)]+' wins','You '+scores[0]+' · Bunny '+scores[1]+' · Fox '+scores[2])
 }
 },
 view(dt){
 reticle.visible=!!attack&&E.phase===1
 if(attack)reticle.position.copy(pos(s,attack.lane,.34))
 for(let o of rivals)o.band.visible=o.charge>0
 halo.visible=charge>0;halo.rotation.y=E.time*5
 let sunset=ease((s-768)/415)
 horizon.a.value.lerpColors(orange,pink,sunset);horizon.b.value.lerpColors(day,navy,sunset)
 scene.fog.color.copy(horizon.a.value);goal.visible=s>len-104
 foam.offset.y=E.time*-.98;place(me,0);rivals.forEach((o,i)=>place(o,i+1))
 for(let o of towers){
 o.p.visible=o.s>s-5&&o.s<s+100
 
 }
 for(let o of islands)o.g.visible=o.s>s-10&&o.s<s+154
 for(let a of events){if(a.wake&&E.t-a.first>4.2)a.wake.visible=false;a.g.visible=!a.broken&&a.s>s-1.1&&a.s<s+119}
 for(let a of arches){a.g.visible=a.s>s+1.65;a.g.position.y=floor(a.s-2)+ease((s+10-a.s)/8)*5.5}
 for(let o of pack){
  o.p.visible=true
  for(let k=0;k<o.froth.length;k+=2)o.froth[k].scale.multiplyScalar(1+.69*o.surge)
 }
 for(let o of pack){
  o.pulse.visible=!!o.strike||o===me&&E.t>=me.next&&!air
  if(o.pulse.visible){
   o.pulse.material.color.setHex(o===me?0xc2ff21:o.strike.at-E.t<=.34?0xff1244:0xffaa04)
   o.pulse.scale.setScalar(o===me?1:1+.15*Math.sin(E.t*18))
  }
 }
 let q=me.p.position,v=flight(s),lift=Math.sin(v*Math.PI)
 // Project the whole group on the bend tangent, then frame its lateral and rear extent.
 const slopeX=(river(s+5)-river(s-5))*.1
 const sn=slopeX/Math.hypot(1,slopeX),cs=1/Math.hypot(1,slopeX)
 let xlo=0,xhi=0,back=0
 const coords=pack.map(o=>{
  let dx=o.p.position.x-q.x,df=o.s-s
  let lateral=dx*cs-df*sn,forward=df*cs+dx*sn
  xlo=Math.min(lateral,xlo);xhi=Math.max(lateral,xhi);back=Math.max(back,-forward)
  return {lateral,forward,dy:o.p.position.y-q.y}
 })
 const target=(xlo+xhi)*.48
 focusX=lerp(focusX,target,clamp(dt*8))
 const fov=62+clamp((speed-15)*.65,0,6)
 let dist=15.4+back*.62
 for(let c of coords){
  const width=Math.abs(c.lateral-focusX)+1.17
  dist=Math.max(dist,width*3.58-c.forward*.69+c.dy*.72,14-c.forward*.83+c.dy*.54)
 }
 if(!E.phase)zoom=dist
 zoom=lerp(zoom,clamp(dist,15,24.8),clamp(dt*(dist>zoom?10:4)))
 const cx=q.x+focusX*cs,cz=q.z+focusX*sn
 const liftAim=clamp(lift*1.2)
 let tilt=.58+liftAim*.16+clamp(back*.028,0,.14)
 const baseY=q.y+.4
 let arm=zoom*Math.cos(tilt)
 look(cx-sn*arm,baseY+zoom*Math.sin(tilt),cz+cs*arm,cx+sn*1.9,baseY,cz-cs*1.9,fov,-.022*slope(s)-vel*.0016)
 if(E.phase===1){
  let j=Math.min(2,Math.floor(3*s/len))
  const [self,...seen]=screen()
  let onscreen=seen.filter(pt=>pt.z<1&&pt.z>0&&Math.abs(pt.x)<E.W*.5-12&&pt.y>156&&pt.y<E.H-70&&Math.hypot(pt.x-self.x,pt.y-self.y)>31).length
  report.time+=dt;report.sections[j]+=dt
  if(onscreen){report.one+=dt;report.blind=0}else{report.blind+=dt;report.worst=Math.max(report.worst,report.blind)}
  if(onscreen===2)report.both+=dt
  if(!air&&rivals.some(o=>!flight(o.s)&&Math.abs(o.s-s)<3.6&&Math.abs(o.x-me.x)<4.9))report.reach[j]+=dt
 }
 for(let {b,f} of bridges)b.visible=f>s+7&&f<s+92
 let encore=E.phase===2?ease(E.after/1.58):0
 deck.visible=encore>0
 if(encore>0){
 deck.position.y=q.y-6.5+encore*6.9
 if(E.after<3.28&&Math.floor(E.after*3.8)!==Math.floor((E.after-dt)*3.8))E.pyro(new V(q.x+(Math.floor(E.after*3.8)%2?2.4:-2.4),q.y,q.z+2.53),3.7,'fan',0xff38a9)
 let eye=camera.position.clone().lerp(new V(q.x+Math.sin(E.after*1.42)*1.31,q.y+1.78,q.z-7.9),encore)
 let swing=Math.sin(encore*Math.PI)
 eye.y+=swing*3.9;eye.x+=swing*5.3
 let old=new V();camera.getWorldDirection(old);old.multiplyScalar(15).add(camera.position).lerp(q.clone().add(new V(0,.62,0)),Math.min(1,encore*2.27))
 look(...eye.toArray(),...old.toArray(),lerp(61,46,encore))
 }
 
 },
 hud(){
 banner('Points race · #'+rank+'',Math.floor(speed*3.6)+'',s/len)
 txt('km/h',49,36,12,white)
 for(let i=0;i<3;i++)tag(names[i]+'  '+scores[i],(i-1)*98,128,[accent,red,'#6bdeff'][i],91,29,16)
 if(E.phase<2){
  const pt=project(me.p)
  tag('You',clamp(pt.x,-170,170),clamp(pt.y+73,202,E.H-103),accent,40,21,12)
 }
 let threat=rivals.find(o=>o.strike?.target===me)
 if(threat&&!air){
  let pt=project(threat.p)
  let brace=threat.strike.at-E.t>.34
  tag(brace?'Block':'Ram!',clamp(pt.x,-147,147),clamp(pt.y-86,226,E.H-129),brace?yellow:red,85)
 }
 if(!air&&attack)tag('Ball incoming! Dodge red',0,169,red,192);else if(!air&&charge>0)tag('Shield '+charge.toFixed(1)+'s',0,169,yellow,154);else if(!air&&drafting>.05)tag('Draft '+Math.floor(drafting*100)+'%',0,169,mint,146)
 else if(s>1140&&rank===1&&!air){
 let gap=Math.max(0,Math.min(s,...rivals.map(o=>s-o.s)))
 tag('Up '+gap.toFixed(1)+' m',0,169,gap<5?red:mint,154)
 }else if(rank>1&&!air&&me.surge>.2)tag('Draft · Pull alongside',0,169,accent,190)
 let jump=jumps.find(q=>q>s)
 if(air)tag(flip<.83?'Hold to flip':'Let go now',0,166,flip<.83?yellow:mint,134,36,18)
 else if(jump-s<34&&!attack)tag('Jump ahead · Hold to flip',0,204,yellow,189)
 lower(!air?(E.t<6?'Drag to ram +2 · Finish first +4':threat?'Yellow blocks · Ram on red or dodge':E.t<me.next?'Ram in '+(me.next-E.t).toFixed(1)+'s':'Green ring! Drag sideways to ram'):air&&s>720?'Land near rivals for a splash':air?'Release upright for a boost':drafting>.12||dragBoost>0?'Pass close to steal a shield':'Drag over arrows · Dodge balls')
 },read(){return {scores,report,can:E.t>me.next,rank,rivals:rivals.map(o=>({strike:o.strike?.target===me,guard:o.strike?.at-E.t>.34,x:o.x,gap:o.s-s,evade:o.evade})),stats,lead:s-Math.max(...rivals.map(a=>a.s)),threat:attack?.lane,drafted,throws,shoves,s,speed,x:me.x,vel,hits,air,flip,flips,next:events.filter(a=>!a.passed&&!a.hazard).slice(0,2).map(({s,x})=>({s,x}))}}
}

})
