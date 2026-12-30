import {run} from './core.js'
run(async E=>{
const {T,V,group,mesh,attach,glow,lights,canvasTex,scene,camera,model,person,crowd,beam,eq,rally,shout,paint,ring,box,disc,flat,std,panel,sky,shadow,sound,burst,shake,msg,finish,axis,clamp,lerp,slide,ease,tau,file,look,project,txt,tag,rect,dot,pointer,line,banner,lower,c,accent,mint,red,yellow,ink,white}=E

sky(0xffdda5,0x58c3ff,.012,1.16)
const foods=['burger','soda-cup','donut','pizza-slice','french-fries'],labels=['Burger','Soda','Donut','Pizza','Fries'],shades=[0xffa858,0x80ffe6,0xff81a8,0xffea81,0x84d6ff]
const turn=group(scene,0,0,-1.8),tray=[],guests=[]
box(scene,0xfcb567,0,-1,0,24,.58,24)
for(let i=-4;i<=4;i++){
 let t=group(scene,i*3.4,0,-14)
 model(t,'art-deco-skyscraper',23+i%4,0,-18,0)
 beam(t,0,.65,1.4,i%2?0xff2787:0xff7641,16,1.72,i)
}
for(let k of [-1,1]){
 box(scene,0xef8470,k*7,-.4,0,3,.6,22)
 crowd(scene,k*6.95,-.05,-1,17,11,-k*1.571)
 for(let h of [.22,1.11])box(scene,flat(0xff6e36),k*5.95,h,0,.11,.087,21)
 model(scene,'speaker-stack',4.7,k*4.5,-.47,-9)
}
box(scene,0x437bbe,0,.27,-10,13,2,3.9)
const fans=crowd(scene,0,1.27,-10.8,11,9)
eq(scene,0,.55,-8.06,8,.77,0xff5026)
 disc(scene,0x14588c,0,.78,-8.9,1.37,.99)
 ring(scene,0xffe66e,0,1.28,-8.9,1.36,.055)
let rival=person(scene,3,2.8,0,1.3,-8.9,'Idle',0,0xff154d)
for(let [r,y,h,col] of [[5.66,-.2,1,0xb04c6a],[5.6,.39,.34,0xff6a18],[5.44,.59,.18,0xffedcc],[5.2,.7,.1,0xf55b60],[2.63,.78,.1,0xffdeb0],[1.65,1,.68,0x3a4575]])disc(turn,col,0,y,0,r,h)
for(let r of [5.24,2.58,1.73])ring(turn,0xff8953,0,.83,0,r,.027)
for(let r=.91;r<1.6;r+=.088)ring(turn,0x73768b,0,1.35,0,r,.008)
disc(turn,0xdb3511,0,1.365,0,.77,.04)
for(let i=0;i<24;i++){let a=i*tau/24;box(turn,flat(0xff7542),4.98*Math.sin(a),.78,4.98*Math.cos(a),.041,.033,.28).rotation.y=a}
let aim=null,deadline=2,ai=0,release=0,drag,focus=-1,a=0,speed=.31,score=0,seq=0,flights=[],limit=70
function order(o){
 let n=(++seq+2*o.i+Math.floor(Math.random()*4))%5
 o.list=[n===o.list?.[0]?(n+1)%5:n]
}
for(let i=0;i<4;i++){
 let p=group(scene),body=person(p,i+1,2.43,0,.22,0,'Guest')
 disc(p,0x75426b,0,.073,0,1.14,.2);disc(p,0xffedb9,0,.195,0,1.06,.083)
 shadow(p,0,.24,0,1.33)
 let o={i,p,body,bounce:0,busy:false};guests.push(o);order(o);Object.assign(o,{owner:i%2?1:0,lock:0,band:ring(p,0xffffff,0,.24,0,1.16,.113),base:p.children[1]})
}
let shelf=group(scene)
for(let i=0;i<5;i++){
 let p=group(shelf,(i-2)*1.38,0,0)
 disc(p,shades[i],0,0,0,1.04,.51);disc(p,0x312a35,0,.26,0,.95,.09)
 p.scale.setScalar(.678);let h=[.92,1.41,.62,.35,1.28][i]
 let b=model(p,foods[i],h,0,.34,0)
 let size=new T.Box3().setFromObject(b).getSize(new V())
 b.scale.multiplyScalar(Math.min(1,1.7/Math.max(size.x,size.z)))
 shadow(p,0,.31,0,1.45);tray.push({p,b})
}
const discGold=group(scene),gold=ring(discGold,0xffd124,0,0,0,.78,.126)
glow(discGold,0xffac1b,3.5,0,.38,0)
discGold.visible=false
let blockedGold=0;let vip=null,beat=5,swipes=0,attacks=0,ready=0,flash=0,last=0,serial=0
const stats={take:[0,0],blocks:0,parries:0},color=[0x02ead6,0xff2452]
function send(o,k,bot){
 let b=tray[k].b.clone(),src=bot?new V(rival.position.x,3,-8):tray[k].b.getWorldPosition(new V())
 scene.add(b);b.position.copy(src)
 let f={o,k,bot,b,src,t:0,dur:bot?.92:.43}
 flights.push(f);o.busy=true
 if(bot){o.steal=f;attacks++;release=E.t+.5}
 sound('wind',.41,bot?1:1.44,o.p.position.x*.19)
}
function attack(){
 let candidates=guests.filter(o=>!o.busy&&!o.lock)
 if(!candidates.length)return
 // Commit to a seat before the throw so a defender can respond.
 
 const value=o=>(o.owner?0:5)+(vip===o?(beat-E.t<2?6:3):0)+Math.random()*.5
 aim=candidates.sort((a,b)=>value(b)-value(a))[0]
 if(vip?.owner&&blockedGold>0&&candidates.includes(vip)&&beat-E.t<2.35){
  aim=vip;blockedGold--
 }
 deadline=E.t+(E.t<10?.94:E.t<54?.73:.54)
 sound('tick',.39,1.32)
}
function pos(o){return project(o.p.position.clone().add(new V(0,1.25,0)))}
function ticket(o){
 let pos0=project(o.p),front=o.p.position.z>-2.35
 let y=front?pos0.y+35:Math.max(168,pos(o).y-82)
 return {x:pos0.x,y,front}
}
function find(q){
 let best=92,b=null
 for(let o of guests)if(!o.wait&&(!o.busy||o.steal)){
 let p=pos(o),v=Math.hypot(q.x-p.x,Math.min(Math.abs(q.y-p.y),Math.abs(q.y-p.y+85)))
 let label=ticket(o);v=Math.min(v,Math.hypot(q.x-label.x,q.y-label.y));if(v<best){best=v;b=o}}
 return b
}

function clear(){focus=-1;drag=null}
function takeover(o,side){
 let changed=side!==o.owner
 if(changed){
  stats.take[side]++;o.owner=side
  if(o===vip&&!side)blockedGold++
 }
 o.busy=false;o.steal=null;o.lock=changed?.75:1.42;o.bounce=.68
 o.body.react('Win',.73);burst(o.body,19,4,side?1:2);sound('pop',.51,side?.87:1.33,o.p.position.x*.2)
 if(changed){
  E.exchange(side,'Stolen!',3)
  E.flashAt(o.p.position,color[side]);shake(.058)
  msg(side?'JAY took a table!':'Red table captured!',side?red:mint,.65)
 }
 order(o)
}
return {
 down(q){
 let min=65
 tray.forEach(({p},i)=>{let pt=project(p),d=Math.hypot(q.x-pt.x,q.y-pt.y);if(d<min){min=d;focus=i}})
 if(focus>=0){drag=q;sound('tok',.4,1.28)}else msg('Drag food from the tray to a guest',accent)
 },
 move(q){if(drag)drag=q},cancel:clear,
 up(q){
 let o=drag&&find(q),k=focus;clear()
 if(!o)return
 if(o.lock||E.t<ready){msg(o.lock?'Table locked':'Tray turning',yellow,.43);return}
 if(k!==o.list[0]){msg('Match the order above the guest',red);sound('oops',.36);return}
 if(!o.owner&&!o.steal&&o!==aim){
  msg('Teal is yours! Take a red table',mint,.78);return
 }
 ready=E.t+1.02
 if(o.steal){
  if(!o.owner){
   // Returning an incoming plate knocks out one of JAY's red seats.
   let redSeat=guests.filter(q=>q.owner&&!q.busy&&!q.lock&&q!==aim).sort((a,b)=>Number(b===vip)-Number(a===vip))[0]
   if(redSeat&&E.t>10){
    let f=o.steal
    f.repel=false;f.bot=false;f.src=f.b.position.clone();f.t=0;f.dur=.47;f.o=redSeat;redSeat.busy=true;o.steal=null;swipes++
    E.exchange(0,'Rebound!',3,2);sound('hit',.55);burst(f.b,22,4);shake(.09)
    msg('Match the food to send it back!',mint,1)
    send(o,k,false);return
   }
  }
  let f=o.steal;f.repel=true;f.t=0;f.src=f.b.position.clone();o.steal=null;swipes++
  E.exchange(0,'Saved!',3);rival.react('Shock',.82);sound('hit',.52);burst(f.b,21,4);shake(.12)
 }else if(aim===o){
  // A telegraphed red defence can be broken by waiting for the plate to fly.
  if(o.owner===1){
   stats.blocks++;o.lock=1.16;aim=null;deadline=E.t+.35
   E.exchange(1,'Blocked!',3);sound('hit',.46);burst(o.body,18);msg('Shield up! Counter after JAY throws',red);return
  }
  stats.parries++;aim=null;deadline=E.t+.25
 }
 send(o,k,false)
 },
 tick(dt){
 let t=E.t
 if(t>54)E.finalRush('Last three scores · Double points',0xff8c21)
 speed=lerp(speed,t<21?.29:t<46?-.39:.5,dt*3);a+=speed*dt*(drag?.58:1)
 for(let o of guests){o.bounce-=dt;o.lock=Math.max(0,o.lock-dt)}
 if(!aim&&t>=deadline)attack()
 if(aim&&t>=deadline){
  if(!aim.busy&&!aim.lock)send(aim,aim.list[0],true)
  aim=null;deadline=t+(t<10?.76:t<54?.43:.44)
  if(t>17&&++serial%4===0){
   let alt=guests.find(o=>!o.busy&&!o.lock&&!o.owner)
   if(alt)send(alt,alt.list[0],true)
  }
 }
 for(let f of flights){
  f.t=clamp(f.t+dt/(f.repel?.38:f.dur))
  let {o,b,t:u}=f
  b.position.copy(f.src).lerp(f.repel?new V(0,3,-8):o.p.position,u)
  b.position.y+=Math.sin(u*3.14)*2.23+(f.repel?0:u*1.52);b.rotation.y=u*tau
  if(u>=1){scene.remove(b);if(!f.repel)takeover(o,f.bot?1:0)}
 }
 flights=flights.filter(f=>f.t<1)
 if(t>=beat){
  let blue=0,pink=0
  for(let o of guests){
   let n=(o===vip?2:1)*(beat>=60?2:1)
   if(o.owner)pink+=n;else blue+=n
   burst(o.p,12,3,o.owner?1:2);o.body.react('Clapping',.6)
  }
  score+=blue;ai+=pink;flash=t+.77
  sound('bell',.53,blue>=pink?1.27:.89);msg('You +'+blue+'     JAY +'+pink,blue>=pink?mint:red,1.12)
  if(last*(score-ai)<0)E.exchange(score>ai?0:1,'New lead!',3)
  if(score!==ai)last=Math.sign(score-ai)
  beat+=5
  if(t>=9&&beat<=70){
   vip=guests[Math.floor(Math.random()*4)];discGold.visible=true;E.cheer(vip.p,1.33)
  }
 }
 if(t>=54)E.clutch(score-ai,limit-t,'JAY')
 if(t>=limit){E.pairEnd(3);finish(score>ai,score===ai?'A tie!':score>ai?'Rooftop champ!':'JAY wins','You '+score+'   /   JAY '+ai+' · Captures '+stats.take[0])}
 },
 view(dt){
 let target=aim||guests.find(o=>o.steal)
 rival.glance=target?target.p.position.x*.133:0
 if(E.phase<2)rival.position.x=lerp(rival.position.x,target?target.p.position.x*.26:0,clamp(dt*6))
 rival.act(release>E.t?"Punch":"Idle")
 look(0,15.1,17.2,0,.96,.32,49)
 shelf.position.set(0,.38,6.97);turn.rotation.y=a
 guests.forEach((o,i)=>{
 let r=a+tau*i/4+.57,h=E.t>45?1.28*ease((E.t-45)/3)*(.5+Math.sin(r*3)*.5):0
 let radius=3.45+E.final*.54*Math.sin(3*E.t+i*1.57)
 o.p.position.set(radius*Math.sin(r),.78+h,radius*Math.cos(r)-1.8)
 o.band.material.color.setHex(color[o.owner]);o.base.material.color.setHex(color[o.owner])
 o.band.scale.setScalar(1+(o.steal?.09*Math.sin(E.t*18):0))
 if(vip===o){discGold.position.copy(o.p.position);discGold.position.y+=.29;discGold.scale.setScalar(1.49+.13*Math.sin(E.time*7))}
 o.body.act(o.bounce>0?'Jump':o.steal?'Punch':o===aim||vip===o?'Clapping':'Idle')
 o.body.glance=o.steal||o===aim?-Math.sin(r)*.46:drag?clamp((drag.x-pos(o).x)/240,-.48,.48):0
 o.p.children[1].scale.y=1+h*10;o.p.children[1].position.y=.073-h
 o.body.position.y=.23+Math.max(0,Math.sin(clamp(o.bounce/.68)*3.14))*.28
 o.body.rotation.z=Math.sin(E.time*3+i)*.066;o.body.rotation.y=-Math.sin(r)*.31
 })
 fans.position.y=1.27+E.final*.49
 if(E.phase===2){
 let k=ease(E.after/1.5)
 rival.position.lerpVectors(new V(0,1.3,-8.9),new V(0,1.4,-1.8),k)
 rival.act(ai>=score?'Jump':'Clapping')
 guests.forEach((o,i)=>{o.body.act('Jump');o.p.position.lerp(new V((i<2?-1:1)*(i%2?3.61:1.91),.88,-1.8+(i%2?-.16:1)),k)})
 discGold.visible=false;E.podium(new V(0,2.57,-1.8),0,12)
 }
 tray.forEach(({b},i)=>{b.position.y=focus===i?.86:.34;b.rotation.y=E.time*.78+i})
 },
 hud(){
 banner('Tables score every 5s',Math.ceil(limit-E.t)+'s',1-E.t/limit)
 rally('You · Teal',-89,score,mint);rally('JAY · Red',89,ai,red)
 let mid=project(new V(0,1.53,-1.8))
 tag(flash>E.t?'Score!':Math.max(0,beat-E.t).toFixed(1)+'s',mid.x,mid.y,beat-E.t<1.5?yellow:white,64,29,16)
 for(let o of guests){
  let {x,y,front}=ticket(o),col=o.owner?red:mint
  let s=(o.steal?o.owner?'Save ':'Send ':o.lock?'Lock ':o===aim?o.owner?'Safe ':'Hold ':o.owner?'Get ':'Own ')+labels[o.list[0]]+(o===vip?' ×2':'')
  let w=Math.min(104,s.length*7.2+14);x=clamp(x,-E.W/2+w/2+3,E.W/2-w/2-3)
  if(o.steal){let pt=project(o.steal.b),to=pos(o);line(pt.x,pt.y,to.x,to.y,'#ff255aaa',4);dot(pt.x,pt.y,6,red)}
  tag(s,x,y,drag&&o===find(drag)?yellow:col,w,30,13)
  if(o.lock||o.steal||o===aim)line(x-w*.44,y+12,x-w*.44+w*.88*clamp(o.steal?o.steal.t:o.lock?o.lock/1.9:1-(deadline-E.t)),y+12,yellow,3)
 }
 tray.forEach(({p},i)=>{let q=project(p);tag(labels[i],q.x,q.y+29,focus===i?mint:white,61,25,13)})
 let y=project(tray[2].p).y+56
 line(-148,y,148,y,'#171b3c',4);line(-148,y,148-296*clamp((ready-E.t)/1.02),y,mint,4)
 if(drag)tag(labels[focus],drag.x,drag.y-26,yellow,70)
 lower(E.t<5?'Match orders to turn red tables teal':guests.some(o=>o.steal)?'Defend teal! Match to send it back':'Take red · Defend teal · Gold pays 2×',E.H-49)
 },read(){return {score,ai,swipes,attacks,stats,ready,tray:tray.map(q=>project(q.p)),orders:guests.map(o=>({...pos(o),guard:aim===o&&o.owner,aim:aim===o,owner:o.owner,vip:o===vip,k:o.lock||o.busy&&!o.steal?-1:o.list[0],left:o.steal?-2:o===vip?-1:2}))}}
}
})
