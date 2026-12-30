import {run} from './core.js'
run(async E=>{
const {T,V,group,mesh,attach,glow,lights,canvasTex,scene,camera,model,person,crowd,beam,eq,rally,shout,paint,ring,box,disc,flat,std,panel,sky,shadow,sound,burst,shake,msg,finish,axis,clamp,lerp,slide,ease,tau,file,look,project,txt,tag,rect,dot,pointer,line,banner,lower,c,accent,mint,red,yellow,ink,white}=E

sky(0xffc5ac,0x68beff,.009,1.05)
const zones=['Opening Floor','Bass Tunnel','Disco Terrace','Main Stage'],pal=[0x418efa,0x00bec6,0xb477fc,0xff9962]
let x=0,s=0,dir=0,pace=2.88,life=4,seen=0,stun=0,safe=0,limit=103,base,finger,secured=0,gate=0,hide=false,step=0
const rooms=[],presents=[],guards=[],stairs=[],party=[],needed=12
const yAt=q=>Math.floor(q/30)*2.4+clamp((q%30-22)/6)*2.4
const token=new V()
const art=['OPEN  MIC','BASS  ROOM','MIRROR  BALL','HEADLINER']
for(let i=0;i<4;i++){
 const p=group(scene,0,i*2.4,-30*i),col=pal[i]
 rooms.push(p)
 let tex=canvasTex(768,1152,g=>{
 g.fillStyle='#1d163e';g.fillRect(0,0,768,1152)
 for(let a=0;a<8;a++)for(let b=0;b<12;b++){
 let color=new T.Color(col).lerp(new T.Color(0xffeddd),.16*(1+Math.sin(b*.76+i))).multiplyScalar((a+b)%2?.93:.65)
 g.fillStyle='#'+color.getHexString();g.fillRect(a*96+1,b*96+1,94,94)
 g.lineWidth=2;g.strokeStyle='#ffffff44';g.strokeRect(a*96+4,b*96+4,88,88)
 }
 })
 let mat=new T.MeshStandardMaterial({map:tex,roughness:.33,metalness:.12})
 box(p,mat,0,-.26,-11,14,.52,22)
 box(p,0xac6fee,0,2.15,-29,14,.5,2.03)
 let slope=box(p,0x8a70cf,0,.96,-25,7,.5,6.51);slope.rotation.x=.381
 for(let j=0;j<9;j++){
 let strip=box(p,flat(j%2?0xffdb80:col),0,.04+.288*j,-22.1-.72*j,6.97,.058,.082);strip.rotation.x=.381
 }
 const lightsArr=[]
 for(let k of [-1,1]){
 for(let j=0;j<5;j++){
 let a=person(p,j+i,2.26,k*7.47,.51,-j*4.1-1,j%3?'Clapping':'Jump',-k*1.23)
 party.push(E.supporter(a))
 if(j%2===0)model(p,'speaker-stack',4.6,k*9,.5,-j*4.1-3,-k*.82)
 }
 box(p,0x7255ac,k*8,-.28,-11,2.5,1.47,22)
 for(let h of [.1,.52])box(p,flat(col),k*6.85,h,-11,.2,.092,22)
 for(let j=0;j<44;j++)lightsArr.push([k*6.84,.61,-j*.5,j%2?col:0xfff5a9])
 box(p,0x6957aa,k*5.29,1.14,-25,3.59,2.74,6)
 model(p,'disco-ball',2.18,k*5,2.59,-24)
 beam(p,k*5,2.65,-27,col,13,1.5,i+k)
 model(p,'speaker-stack',4.5,k*5.34,2.13,-29)
 }
 lights(p,lightsArr,.064)
 for(let side of [-1,1]){
 for(let n=0;n<3;n++)beam(p,side*6.91,.76,-1-n*8,col,7,.64,side*(n+3))
 for(let n=0;n<5;n++)E.supporter(person(p,n+2,1.91,side*7.68,.52,-n*4.1-2.94,n%2?'Jump':'Clapping',-side*1.42))
 }

 for(let sign of [-1,1]){
  crowd(p,sign*5.25,2.51,-22.73,3.34,3,-sign*.2)
 }
 let door=group(p,0,0,-22)
 box(door,0x693378,0,.49,0,7.32,.91,.42)
 for(let y of [.09,.94])box(door,flat(col),0,y,0,7.5,.08,.47)
 panel(door,art[i],6.5,1.61,0,1.49,.31,'#351334')
 eq(door,0,2.32,-.42,6.43,1.15,col);stairs.push(door)
 for(let j=0;j<2+(i>0);j++){
 const b=group(p),r=1.82+i*.11
 let base=disc(b,flat(0xfe1043),0,.031,0,r,.026);base.material.transparent=true;base.material.opacity=.55
 ring(b,0xff7682,0,.067,0,r,.062)
 let cone=mesh(b,new T.CylinderGeometry(.13,r,9,32,1,true),new T.MeshBasicMaterial({color:0xff335d,transparent:true,opacity:.115,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),0,4.5,0)
 glow(b,0xff4258,5,0,.21,0,.69)
 guards.push({b,i,j,r,x:0,s:0})
 }
}
const podium=group(scene,0,9.6,-120)
model(podium,'concert-stage',9,0,-1,-8)
const phones=model(podium,'headphones',3.2,0,1.2,-2)
 const frontRow=group(podium,0,.37,-3.4)
 box(frontRow,0x2d165a,0,-.66,0,10,1.28,1.6)
 crowd(frontRow,0,0,0,10.5,10)
 
eq(podium,0,.3,-3,9,3,0xff1377)
for(let k of [-1,1])model(podium,'speaker-stack',6,k*4.7,0,-1)
box(scene,0x4c76b6,0,-.28,4,14,.54,8)
for(let k of [-1,1]){
 for(let j=0;j<4;j++)E.supporter(person(scene,j,2.25,k*5.7,0,2+j*2,'Clapping',-k*1.17))
 box(scene,flat(0xff559d),0,.03,1.4,14,.052,.12)
 box(scene,flat(0xffca25),k*4,.03,5,.11,.052,7)
}
panel(scene,'DANCE  FLOOR',6.9,1.57,0,.06,4.1,'#632684').rotation.x=-Math.PI/2
const flood=box(scene,flat(0xff1144),0,0,0,13.8,.018,22)
flood.material.transparent=true;flood.material.opacity=.38
let warning=false,scan=false
let me=group(scene),player=person(me,0,2.53,0,0,0,'Idle',0,0x2bfffc)
shadow(me,0,0,0,3);let safety=ring(me,0x44ffff,0,.077,0,1,.055)
let enemy=group(scene),dancer=person(enemy,1,2.74,0,0,0,'Idle',0,0xff2862)
ring(enemy,0xff3558,0,.08,0,1,.072)
let ai=0,ex=3.94,es=1.32,rest=1.2,spin=0,goal=null,freeze=false
let burstUntil=0,savedAt=-10
const stage=group(podium,0,0,-.67)
disc(stage,0x190837,0,-1.5,0,3.82,3.04)
for(let k=0;k<6;k++)ring(stage,k%2?0xff37c4:0xffce64,0,-k*.49,0,3.82,.065)
for(let k of [-1,1]){
 crowd(podium,k*4,0,-4,5.38,6,-k*.51)
 crowd(podium,k*5.17,0,2.32,6.84,6,-k*1.47)
 beam(podium,k*3,1,-4,0xff1278,15,2.5,k)
}
let vinyl=group(scene),halo=ring(scene,0xffcf4d,0,0,0,1.49,.075)
disc(vinyl,0x1d1332,0,0,0,.69,.126)
let trim=ring(vinyl,0xffdb59,0,.057,0,.68,.058)
disc(vinyl,flat(0xffbd3c),0,.07,0,.26,.07)
function pool(a,t){
 let u=t*(.89+.075*a.i)+a.j*1.7+a.i
 let px=(a.j===1?Math.cos(u):Math.sin(u))*5.49
 let z=7.1+a.j*6.5+Math.sin(u*1.58)*1.48
 if(a.i===1&&a.j===1){px=Math.sin(u)*3;z=12+5*Math.cos(u)}
 if(a.i===2){px=Math.sin(t*1.2+a.j*2.094)*4.65;z=11+Math.cos(t*1.2+a.j*2.094)*6.74}
 if(a.i===3)z=4+a.j*7+Math.sin(u*.83)*2.25
 return {x:px,s:a.i*30+z}
 }
 function sweep(t){for(let a of guards){
  const loc=pool(a,t);a.x=loc.x;a.s=loc.s;a.b.position.set(a.x,0,-(a.s-a.i*30))
 }}
const wings=group(scene)

const strips=[]
box(wings,0x181237,0,-2,-50,170,2,209)
for(let side of [-1,1]){
 for(let j=0;j<135;j+=4){
 let z=12-j,h=yAt(Math.max(0,-z))
 for(let a=0;a<3;a++){
 const x=side*(13+a*3.1)
 box(wings,a%2?0x441c68:0x1f2246,x,h+a-1.3,z,3,2.45,4)
 box(wings,flat(a%2?0xff4579:0x8c6dff),x,h+a,z+2,3,.084,.09)
 for(let i=0;i<14;i++)strips.push([x+Math.sin(i*21+j)*1.11,h+a+.21+Math.cos(i*5+j)*.18,z+(i%5)*.76-1.56,[0x5933c6,0xf75686,0x6dfaff,0xe9bb47][(i+j)%4]])
 }
 }
}
lights(wings,strips,.114)

const colors=[0x00ffd0,0xff275e],nets=[],stats={steals:[0,0],goals:[0,0],saves:[0,0],checks:0}
let carrier=-1,rx=0,rs=8,shield=0,restart=0,cut=0,dash=0,cd=0,dashX=0,dashZ=0,change=0,until=17,route=0
let vx=0,vz=0,dodge=0,evade=0,decision=0,tx=0,tz=0,from=new V(),caught=-3,banked=-5,launch=0,side=0
let targets=[{x:-4,s:16},{x:4,s:16}]
const ticker=ring(enemy,0xffb437,0,.1,0,1.49,.105)
x=-3.75;s=3;ex=3.75;es=3
vinyl.scale.setScalar(1.5);glow(vinyl,0xffce06,3.26,0,0,0)
for(let k=0;k<2;k++){
 let g=group(scene)
 disc(g,0x1d0835,0,.075,0,1.86,.16)
 for(let j of [.65,1.24,1.7,1.85])ring(g,colors[k],0,.17,0,j,j>1.6?.094:.039)
 disc(g,flat(colors[k]),0,.19,0,.61,.05)
 for(let i=0;i<12;i++)box(g,flat(colors[k]),1.44*Math.sin(i*tau/12),.18,1.44*Math.cos(i*tau/12),.18,.04,.25).rotation.y=i*tau/12
 nets.push(g)
}
function bases(t){
 for(let i=0;i<2;i++){
  let h=targets[i],z=gate*30
  h.x=(i?1:-1)*(gate===1?3.76+Math.sin(t*1.29):4.18)
  h.s=z+15.8+(gate>=2?Math.sin(t*.87+i*Math.PI)*3.6:0)
  if(gate===3){let a=(t-until)*.47;h.x*=Math.cos(a);h.s=z+14.2+(i?1:-1)*4.74*Math.sin(a)}
  nets[i].position.set(h.x,yAt(h.s)+.02,-h.s)
 }
}
function gain(i){
 let steal=carrier>=0
 from.copy(vinyl.position);caught=E.t
 if(steal){
  stats.steals[i]++;shake(.1);E.exchange(i,'Steal!',1,2)
  if(i)stun=.56;else rest=.56
  msg(i?'RAY stole it! Block the red deck':'Got it! Head to the teal deck',i?red:mint,.89)
 }else msg(i?'Bump RAY to steal the record':'Dash to teal! Release to boost',i?red:mint,.91)
 carrier=i;decision=0;evade=0;shield=E.t+(steal?1.39:.76)
 const a=i?dancer:player,b=i?player:dancer
 a.react('Grab',.6);a.hopAt=E.time;b.react('Shock',.6)
 burst(i?enemy:me,19,4,i?1:2);sound('hit',.43,i?.92:1.31)
}
function goalIn(i){
 stats.goals[i]++
 let n=gate===3?2:1
 if(i)ai+=n;else secured+=n
 const net=nets[i]
 E.cheer(net,1.51,colors[i]);E.pyro(net.position.clone(),4,'crown',colors[i]);E.flashAt(net.position,colors[i])
 E.exchange(i,'Scored!',1,2);sound('crowd',.48);sound('bell',.53,i?.88:1.52)
 msg((i?'RAY':'You')+' scored +'+n,i?red:mint)
 banked=E.t;side=i;carrier=-1;restart=E.t+1.15
 rx=(Math.random()-.5)*3.8;rs=gate*30+4.7+Math.random()*3.54
}
function danger(x,z){return guards.some(o=>o.i===gate&&Math.hypot(o.x-x,o.s-z)<o.r+.1)}
function tickRival(dt){
 if(rest>0)return
 if(E.t>=decision){
  decision=E.t+.19+Math.random()*.14
  let near=Math.hypot(x-ex,s-es)
  if(carrier===1){
   tx=targets[1].x;tz=targets[1].s
   let dangerAt=E.t>=shield-.32&&near<3.62
   let finishRun=Math.hypot(tx-ex,tz-es)<4.74
   if((dangerAt||finishRun)&&E.t>dodge){
    burstUntil=E.t+.255;dodge=E.t+2.92;dancer.hopAt=E.time
    sound('wind',.41,1.43)
   }
   if(dangerAt&&!finishRun&&E.t>burstUntil){
    let sign=((tx-ex)*(s-es)-(tz-es)*(x-ex))>0?1:-1
    let a=Math.atan2(tz-es,tx-ex)-sign*.92
    let dx=3.3*Math.cos(a),dz=3.3*Math.sin(a)
    if(Math.abs(ex+dx)<5.94&&!danger(ex+dx,es+dz)){tx=ex+dx;tz=es+dz}
   }
  }else if(carrier===0){
   let f=clamp((near-1.45)/6,0,.55)
   tx=x+vx*f;tz=s+vz*f
   if(near<3.28&&E.t>shield-.16&&E.t>dodge){
    dodge=E.t+3.48;evade=E.t+.5;stats.checks++;sound('tick',.39,1.65)
   }
  }else{
   tx=rx;tz=rs
   let dist=Math.hypot(tx-ex,tz-es)
   if(dist>2.65&&dist<5.6&&E.t>dodge&&E.t>=restart-.25){
    burstUntil=E.t+.255;dodge=E.t+2.92;dancer.hopAt=E.time
   }
  }
  if(near>3&&gate&&danger(ex+(tx-ex)*.25,es+(tz-es)*.25))tx+=ex>0?-1.65:1.65
 }
 if(rest>0)return
 let h=Math.hypot(tx-ex,tz-es)||.01
 let speed=(carrier===1?3.48:carrier===0?4.68:4.68)*(danger(ex,es)?.49:1)
 if(carrier===1&&burstUntil>E.t||carrier<0&&burstUntil>E.t)speed=10.7
 if(evade>E.t)speed=evade-E.t>.22?0:10.7
 let f=Math.min(1,speed*dt/h)
 if(h>.28)spin=Math.atan2(tx-ex,es-tz)
 ex=clamp(ex+(tx-ex)*f,-6,6);es=clamp(es+(tz-es)*f,gate*30+1,gate*30+20)
}
function play(dt){
 const t=E.t
 let ax=axis(),u=base?(finger.x-base.x)/46:ax.x,v=base?(base.y-finger.y)/46:-ax.z,h=Math.max(1,Math.hypot(u,v))
 let speed=(carrier===0?3.58:4.68)*(danger(x,s)?.46:1)
 vx=u/h*speed;vz=v/h*speed
 if(t<dash){vx=dashX*10.7;vz=dashZ*10.7}
 if(stun>0)vx=vz=0
 if(Math.abs(vx)+Math.abs(vz)>.11)dir=Math.atan2(vx,-vz)
 x=clamp(x+vx*dt,-6,6);s=clamp(s+vz*dt,gate*30+1,gate*30+20)
 tickRival(dt)
 if(t<restart)return
 if(carrier<0){
  let a=Math.hypot(x-rx,s-rs),b=Math.hypot(ex-rx,es-rs)
  if(Math.min(a,b)<1.54)gain(a<=b?0:1)
 }else{
  let contact=Math.hypot(x-ex,s-es)
  if(contact<1.94&&t>=shield&&stun<=0&&rest<=0){
   if(carrier===0&&t<dash||carrier===1&&burstUntil>t){
    stats.saves[carrier]++;shield=t+.59;E.exchange(carrier,'Dodged!',1);sound('wind',.48)
   }else gain(1-carrier)
  }
  let pad=targets[carrier]
  if(Math.hypot((carrier?ex:x)-pad.x,(carrier?es:s)-pad.s)<1.95)goalIn(carrier)
 }
}
bases(0);sweep(0)
function sprint(){
 if(!base||cd>E.t||stun>0||change||E.phase!==1)return
 let u=finger.x-base.x,v=base.y-finger.y,n=Math.hypot(u,v)
 if(n<16)return
 dashX=u/n;dashZ=v/n;dash=E.t+.255;cd=E.t+2.92
 player.hopAt=E.time;sound('wind',.52,1.32);burst(me,13,3,2)
}
return {
 down(q){base=finger=q},move(q){finger=q},up(){sprint();base=finger=null},cancel(){finger=base=null},key(k,on){if(on&&k==='Space'&&!base){let a=axis();base={x:0,y:0};finger={x:a.x*50,y:a.z*50};sprint();base=finger=null}},
 tick(dt){
 let t=E.t
 if(change){
  let k=ease((t-change)/2.1)
  x=lerp(route.x,-3.75,k);ex=lerp(route.ex,3.75,k)
  s=lerp(route.s,(gate+1)*30+3,k);es=lerp(route.es,(gate+1)*30+3,k)
  if(k>=1){
   gate++;change=0;until=t+(gate===3?21:17);rx=0;rs=gate*30+8;restart=0;decision=0;cd=0;shield=0;evade=0;dodge=0;burstUntil=0
   bases(t);sound('bell',.54,1.43);msg(zones[gate]+' · Watch the moving decks',yellow)
  }
  return
 }
 sweep(t);bases(t);rest-=dt;stun-=dt
 if(gate===3){E.clutch(secured-ai,until-t,'RAY');E.finalRush('Finale · Decks swap, goals count twice',0xff378c)}
 play(dt)
 if(t>=until){
  if(gate===3){
   E.pairEnd(1);finish(secured>ai,secured>ai?'Headliner!':secured===ai?'A tie!':'RAY takes the stage','You '+secured+'  /  RAY '+ai+' · Steals '+stats.steals[0])
  }else{
   route={x,ex,s,es};change=t;carrier=-1;dir=spin=Math.PI;E.pyro(new V(0,yAt(s),-gate*30-20),4,'fan');sound('crowd',.46);msg('Next floor!',mint)
  }
 }
 },
 view(dt){
 wings.visible=E.W/E.H>.77
 const t=E.t
 me.position.set(x,yAt(s),-s);enemy.position.set(ex,yAt(es),-es)
 for(let [p,a,angle,run,stop] of [[me,player,dir,Math.hypot(vx,vz)>.1,stun],[enemy,dancer,spin,Math.hypot(tx-ex,tz-es)>.2,rest]]){
  let d=angle-a.rotation.y
  a.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*clamp(dt*17)
  a.act(change?'Run':!E.phase?'Clapping':run&&stop<=0?'Run':'Idle')
  a.position.y=Math.sin(clamp((E.time-(a.hopAt??-4))/.48)*Math.PI)*.62
  p.scale.y=stop>0?.74:1
 }
 for(let [i,g] of nets.entries()){g.visible=!change;g.scale.setScalar(t-banked<.5&&side===i?1.19:1)}
 safety.material.color.setHex(t<dash?0xffec38:t>=cd?0x00ffcc:0x637599)
 ticker.visible=t<evade||t<burstUntil;ticker.scale.setScalar(1+.23*Math.sin(t*18))
 let y=gate*2.4
 vinyl.visible=!change&&E.phase!==2;halo.visible=vinyl.visible&&carrier<0
 halo.position.set(rx,y+.07,-rs)
 let dest=carrier<0?new V(rx,y+1.17,-rs):new V(carrier?ex:x,y+2.88,-(carrier?es:s))
 if(t<restart){
  let q=clamp(1-(restart-t)/1.15);dest.lerpVectors(nets[side].position,dest,q);dest.y+=Math.sin(q*Math.PI)*4
 }else if(t-caught<.21)dest.lerpVectors(from,dest,clamp((t-caught)/.21))
 vinyl.position.copy(dest);vinyl.rotation.set(.41,t*3.1,0)
 for(let i=0;i<4;i++){
  rooms[i].visible=i===gate||i===gate+1
  if(i<gate||change&&i===gate)stairs[i].position.y=Math.max(-5,stairs[i].position.y-dt*10)
 }
 let center=gate*30+10.5+(change?30*ease((t-change)/2.1):0)
 let high=yAt(center)
 look(0,high+23.6,16.2-center,0,high,-center,62)
 if(E.phase===2){
  let k=ease(E.after/1.3);let win=secured>ai?player:dancer
  win.act('Jump')
  if(E.after<3&&Math.floor(E.after*4)!==Math.floor((E.after-dt)*4))E.pyro(new V(0,y+1,-gate*30-15),4.6,'fan',0xff1377)
  E.podium(new V(0,y+1.4,-gate*30-12),0,12)
 }
 },
 hud(){
 banner(zones[gate]+'  '+(gate+1)+'/4',change?'↑':Math.ceil(Math.max(0,until-E.t))+'s',clamp(1-(until-E.t)/(gate===3?21:17)))
 rally('You · Teal',-89,secured,mint);rally('RAY · Red',89,ai,red)
 if(change)return
 if(carrier>=0&&shield>E.t){
  let m=project(carrier===0?me:enemy)
  line(m.x-26,m.y+12,m.x+26,m.y+12,'#182039',5)
  line(m.x-26,m.y+12,m.x-26+52*clamp((shield-E.t)/1.39),m.y+12,yellow,4)
 }
 for(let i=0;i<2;i++){
  let q=project(nets[i])
  tag(i?'Red deck':'Score here',q.x,q.y-34,i?red:mint,76,24,13)
 }
 let q=project(vinyl)
 if(carrier!==0&&E.phase<2)tag(carrier===1?shield>E.t?'Safe':'Bump RAY':'Grab it!',clamp(q.x,-142,142),q.y-33,yellow,92)
 if(base){dot(base.x,base.y,38,'#131037a1');let u=finger.x-base.x,v=finger.y-base.y,k=Math.max(1,Math.hypot(u,v)/43);dot(base.x+u/k,base.y+v/k,16,mint)}
 lower(!E.phase?'Drag to grab it, then head to teal':danger(x,s)?'Dodge the red lights or slow down':cd>E.t?'Dash in '+(cd-E.t).toFixed(1)+'s':carrier===0?'Release to dash to teal!':carrier===1?'Bump RAY to steal · Release to dash':'Drag to grab · Release to dash')
 },read(){return {x,s,ex,es,secured,ai,rx,rs,carrier,gate,shield,cd,stats,change,targets,evade}}
}
})
