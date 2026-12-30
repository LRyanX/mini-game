import {run} from './core.js'
run(async E=>{
const {T,V,group,mesh,attach,glow,lights,canvasTex,scene,camera,model,person,crowd,beam,eq,rally,shout,paint,ring,box,disc,flat,std,panel,sky,shadow,sound,burst,shake,msg,finish,axis,clamp,lerp,slide,ease,tau,file,look,project,txt,tag,rect,dot,pointer,line,banner,lower,c,accent,mint,red,yellow,ink,white}=E

sky(0xffdfa0,0x87cfff,.006,1.17)
const wood=await new T.TextureLoader().loadAsync(file('wood.jpg'));wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(2,9);wood.colorSpace=T.SRGBColorSpace
let mat=new T.MeshStandardMaterial({map:wood,roughness:.32,emissive:0xa26629,emissiveIntensity:.39})
box(scene,mat,0,-.36,-14,8,.72,45)
const lane=group(scene,9.15,0,0)
box(lane,mat,0,-.36,-14,8,.72,45)
const stands=[];for(const [j,parent] of [scene,lane].entries()){
 for(let s of [-1,1]){
 if(s===(j?-1:1))continue
 box(parent,0x347baf,s*4.31,-.15,-14,.61,.87,45)
 box(parent,flat(j?0xff3456:0x34edff),s*4.18,.36,-14,.135,.056,45)
 }
 const dx=j?17.15:-8
 box(scene,0xf5904d,dx,0,-15,7,.84,46)
 for(let k=0;k<7;k++){
 model(scene,'speaker-stack',4.2,dx,.15,1-k*6,j?-1.4:1.4)
 beam(scene,dx,.42,-k*6,j?0xff2062:0x18dbff,14,2,k)
 }
 stands[j]=crowd(scene,dx+(j?-2.33:2.33),.41,-23,23,13,j?-1.55:1.55)
 eq(parent,0,1,-35.5,8.68,2.8,j?0xff2854:0x2cceff)
 panel(parent,j?'02    /    NOX':'01    /    YOU',8.25,2.37,0,5.6,-36,'#080d23',j?'#ff3269':'#4af6ff')
}
const mid=4.575
box(scene,mat,mid,-.36,-14,1.17,.72,45)
// Both balls use the same x origin and the same cushions for the entire throw.
for(const side of [-1,1]){
 const tint=side<0?0x04efff:0xff2552
 box(scene,0x273574,mid+side*4.25,.17,-14,.5,.47,43)
 box(scene,flat(tint),mid+side*4.14,.42,-14,.13,.043,43)
 for(let i=0;i<30;i++){
  box(scene,flat(tint),mid+side*3.83,.018,-i,.094,.02,.71)
  if(i<24&&i%4===1)for(let k of [-1,1])box(scene,flat(0xfffcbb),mid+side*(3.51+k*.14),.019,-i,.094,.03,.49).rotation.y=k*side*.74
 }
}
for(let i=0;i<7;i++)box(scene,flat(0xffffff),mid,.012,2-i*.74,.043,.018,.37)
const sections=[]
for(let j of [0,1]){
 let p=group(scene,j*9.15,1,-33.7)
 box(p,0x180d38,0,-.31,0,7.3,.63,1.44)
 box(p,flat(j?0xff2367:0x31ffdc),0,-.03,.73,7.3,.074,.09)
 crowd(p,0,.01,.22,7.1,7,0)
 sections.push(p)
}
const cup=model(scene,'trophy',5.3,4.57,1,-35)
box(scene,0x2468bf,4.5,4.64,-37,61,27,1)
for(let i=0;i<14;i++){
 box(scene,0x0e1021,4.5,30,-i*3.5+5,38,.6,.81)
 box(scene,flat(i%2?0x5deaff:0xf02e78),4.5,29.64,-i*3.5+5,26,.05,.14)
}
let ramp=group(scene,mid,0,-10)
for(let i=0;i<5;i++){
 let a=box(ramp,flat(i%2?0x14fbdb:0x2438e5),0,.04+i*.132,1.6-i*.8,7.91,.12,.84);a.rotation.x=.16
}
let neon=[]
for(let i=0;i<92;i++)for(let s of [-1,1])neon.push([mid+s*4.36,.39,8-i*.48,i%2?0xff3d88:0xfff9c3])
lights(scene,neon,.086)
let blocked=false,ball=group(scene),b=model(ball,'bowling-ball',1.56,0,0,0,0,true),dark=shadow(scene,0,0,1,2.8),r=ring(scene,0x6effed,0,.018,0,1)
paint(b,0x0062e5,.87)
let pinGroup=group(scene),pins=[],cones=[],guide=[],targets=[],round=0,points=0,state=0,clock=0,u=0,x=0,d=0,h=0,zspeed=5.8,hit=0,base,hand,spin=0,zoom=0
for(let i=0;i<14;i++)guide.push(mesh(scene,new T.SphereGeometry(.093,8,6),flat(0x26fff7)))
for(let i=0;i<3;i++){
 let p=group(scene)
 disc(p,0xd22948,0,.89,0,.76,1.78)
 for(let y of [.18,.75,1.42])ring(p,0xff2757,0,y,0,.765,.063)
 disc(p,flat(0xffc93c),0,1.78,0,.73,.07)
 glow(p,0xff386a,3,0,1.81,0)
 cones.push(p)
}
const layouts=[
 [0,0,[]],[1.45,0,[[0,13,0]]],[-1.25,0,[[.82,11,0],[-.2,18,0]]],
 [0,1,[[0,10,2.6]]],[0,0,[[0,13,0],[0,19,0]]],
 [1,2,[[-.7,13,1.9]]],[-1,0,[[.6,8,1.25],[-.4,20,1.12]]],
 [0,1,[[0,9,2.5],[0,18,-2.4]]],[0,0,[[-2,13,0],[2,13,0],[0,20,0]]],
 [0,2,[[0,8,1.7],[0,19,2.1]]]]
const other=group(scene),ruby=model(other,'bowling-ball',1.56,0,0,0,0,true)
paint(ruby,0xff0730,.82)
const darkR=shadow(scene,0,0,1,2.8),ringR=ring(scene,0xff2056,0,.018,0,1)
let ai=0,bx=0,bu=0,bd=0,bh=0,flight=0
pinGroup.position.x=mid
let gold=-1,prize=0,won=0,duels=[0,0],boost=0
const coin=group(scene)
disc(coin,0xffbd14,0,.12,0,.74,.23)
ring(coin,0xffed78,0,.22,0,.81,.09)
glow(coin,0xffab17,3,0,.24,0)
let marks=[0].map(()=>{let p=group(scene);for(let y of [.14,1.03,2.4])ring(p,0xffcb23,0,y,0,y>2?.39:.68,.08);glow(p,0xffb021,3,0,1.6,0);return p})
const bowlers=[person(scene,0,2.38,mid-2.6,.02,.8,'Idle',2.52),person(scene,1,2.52,mid+2.6,.02,.8,'Idle',-2.52)]
const pad=group(scene),bat=group(scene)
disc(pad,0x8729b9,0,.036,0,1,.055)
ring(pad,0xff91fb,0,.08,0,1,.081)
for(let k of [-1,1])box(pad,flat(0xffffff),k*.22,.12,0,.63,.04,.16).rotation.y=k*.7
box(bat,0xd534aa,0,.49,0,3.48,.94,.5)
for(let y of [.11,.84])box(bat,flat(0xfff197),0,y,.274,3.46,.09,.044)
let trip=-1,trippedAt=-1,pushed=false,switchX=0,switchOn=false,prior=0,coinX=0,coinZ=0,taken=false
function first(cx,cz){
 const a=blocked?99:Math.hypot(x-cx,d-cz,h),b=Math.hypot(bx-cx,bd-cz,bh)
 if(Math.min(a,b)>1.28)return -1
 return a===b?(round%2):+(a>b)
}
function trigger(){
 if(!taken&&Math.min(blocked?bd:d,bd)<coinZ+1.35){
  const n=first(coinX,coinZ)
  if(n>=0){
   taken=true;boost=n+1;stats.discs[n]++
   if(n)ai++;else points++
   E.cheer(coin,1.2);burst(coin,22,6,2);sound('bell',.52,1.5)
   msg((n?'Red':'Blue')+' +1 · Power hit ready',n?red:yellow,.85)
  }
 }
 if(!switchOn)return
 if(trip<0){
  trip=first(switchX,6)
  if(trip<0)return
  batX=(trip?x:bx)<0?-2.21:2.21;trippedAt=E.t;stats.press[trip]++
  sound('bell',.46,1.5,trip?.62:-.62);burst(pad,18,5,2)
  E.exchange(trip,'Block!',1)
  bowlers[trip].react('Win');bowlers[1-trip].react('Shock')
  msg(trip?'Dodge the pink barrier!':'Barrier up! Block red!',trip?red:mint,.86)
 }
 if(pushed)return
 const q=trip?d:bd
 if(q<10.15||q>11.8||(trip?h:bh)>1.24)return
 pushed=true
 const k=trip?x:bx
 if(Math.abs(k-batX)>2.3)return
 stats.sweeps[trip]++
 if(trip){u=-6*Math.sign(batX);dragA=2.4}else{bu=-6*Math.sign(batX);dragB=2.4}
 msg(trip?'Knocked aside! Steer back':'Red blocked!',trip?red:mint,.77)
 burst(trip?ball:other,27,5);sound('hit',.45,1.24);shake(.064)
}
function showRivals(){
 const q=state?ease(flight/.65):0
 bowlers.forEach((a,i)=>{
  const k=i?1:-1,approach=state?1:hand?ease(clock/1.22):0
  a.position.set(mid+k*(2.72-.69*q),.018,3.35-1.49*approach-1.56*q)
  a.rotation.y=-k*(2.31+.39*q)
  a.glance=hand&&!state?clamp(-aim()*.17,-.57,.57):0
  a.act(!state?hand&&approach<1?'Run':'Idle':flight<.54?'Punch':'Idle')
 })
 coin.visible=!taken;coin.position.set(mid+coinX,.07+.055*Math.sin(E.time*6),-coinZ)
 pad.visible=switchOn&&trip<0;pad.position.set(mid+switchX,.052,-6)
 bat.visible=switchOn&&trip>=0&&!pushed
 if(bat.visible)bat.position.set(mid+batX,-1+ease((E.t-trippedAt)/.32)*1.07,-11)
}

function contest(a,n){
 if(gold<0||won||a!==pins[gold])return
 E.exchange(n,"Gold pin!",1,2);won=n+1;duels[n]++;if(n)ai+=prize;else points+=prize
 let v=a.p.getWorldPosition(new V()),col=n?0xff214d:0x12feff
 E.flashAt(v,col);E.cheer(v,1.53,col);sound('crowd',.54);E.pyro(v,4,'crown',0xffc927)
 msg((n?'NOX':'You')+' got gold +'+prize,n?red:yellow,1.5)
}
let contact=-10,dragA=0,dragB=0
let startGap=0,bankUntil=0,bank=0,readAt=0,goal=0,batX=0,attackGold=false,locked=[-1,-1],armed=true
let flank=1
const stats={crossings:0,clash:[0,0],byStage:[0,0,0],traces:[],shared:[],press:[0,0],sweeps:[0,0],discs:[0,0]}
function rack(){
 switchOn=[2,3,5,6,7,9].includes(round)
 switchX=round%2?.86:-.86
 trip=-1;pushed=false;dragA=dragB=0;contact=-10;armed=true
 flank=1;stats.traces.push([])
 attackGold=round>=8||duels[0]>duels[1]||Math.random()<.52
 won=boost=0;taken=false
 coinX=[0,-1.3,1.75,-1.7,.63,-1,1.1,-1.6,1.42,-.62][round]
 coinZ=switchOn||rampRound()?16.3:6.6
 gold=[1,2,4,0,3,5][Math.floor(Math.random()*6)]
 prize=round>=8?5:3
 bx=1.74;x=-1.74;bu=bd=bh=flight=0;locked=[-1,-1]
 blocked=false;state=clock=d=h=u=hit=spin=0;ramp.visible=rampRound();hand=base=null
 const [offset,form,ob]=layouts[round]
 for(let i=0,k=0;i<4;i++)for(let j=0;j<=i;j++,k++){
 let a=pins[k]
 if(!a){
 let p=group(pinGroup);model(p,'bowling-pin',2.31);a=pins[k]={p,sh:shadow(pinGroup,0,0,0,1.5)}
 }
 let cx=form===1?(k%2?1:-1)*(1.32+k%3*.73):offset+(j-i*.5)*1.22
 Object.assign(a,{x:clamp(cx,-3.32,3.32),home:clamp(cx,-3.32,3.32),z:-26-i*1.21-(form===1?k%2*.42:0),y:0,v:0,u:0,w:0,down:false,rot:0})
 }
 
 targets=ob;cones.forEach((o,i)=>o.visible=i<targets.length)
}
rack()
function roll(v){
 if(state!==0||clock<.3&&round>0)return
 launch(v);clock=0;hand=base=null;sound('wind',.54,.85);sound('tok',.55)
}
function knock(a,vx,vz){
 contest(a,0);a.owner=0;a.down=true;a.u=vx;a.v=vz;a.w=4+Math.random()*3;a.rot=(vx<0?1:-1)*(.74+Math.random())
 sound('tok',.4,1+hit*.07,a.x*.22);burst(a.p,9,4)
 if(++hit===10){E.cheer(a.p,1.6);E.pyro(a.p.position,5,'willow');sound('crowd',.6);burst(a.p,45,8);msg(won===1?'Strike! Gold +'+prize:'Strike!',yellow,1.47)}
 points++
}
function topple(a,vx,vz){
 contest(a,1);a.owner=1;a.u=vx;a.v=vz;a.w=4+Math.random()*3;a.down=true;a.rot=Math.sign(vx)*1.17;ai++
 sound('tok',.22,.81,.8);burst(a.p,4,2,1)
}
function rampRound(){return round===4||round===8}
function launch(v){
 state=1;u=v*1.48;bankUntil=0
 const windup=round>0&&Math.random()<.36
 bu=windup?2.9:-2.6-Math.random()*2.45;readAt=windup?.23:.29;goal=windup?3.16:-.4
}
function think(){
 // Sample the lines intermittently. Once committed, NOX cannot follow an instant cut.
 const left=26-bd,lead=x+u*.145,dir=Math.sign(bx-x)||1
 let g=attackGold?pins[gold].home*.83:layouts[round][0]*.67
 if(left>5){
  if(!blocked&&Math.abs(bx-x)<1.87&&flight>bankUntil+1.16&&E.t-contact>.51&&Math.abs(bx+dir*1.24)<3.52){
   bank=dir*3.21;bankUntil=flight+.37
  }
  const pickup=switchOn&&trip<0?6:!taken?coinZ:-10,dist=pickup-bd
  const post=targets.findIndex((q,i)=>q[1]>bd+.28&&q[1]<bd+4.4&&i!==locked[1])
  if(dist>0&&dist<4.5)g=pickup===6?switchX:coinX
  else if(!blocked&&Math.abs(bd-d)<1.47)g=lead-dir*1.41
  if(post>=0&&(!ramp.visible||targets[post][1]>15)){
   const [cx,z,a]=targets[post],pole=cx+a*Math.sin((E.t+(z-bd)/zspeed)*1.83+post*.35)
   const free=[-2.96,-1.5,0,1.5,2.96].filter(k=>Math.abs(k-pole)>1.54&&!targets.some(([,pz],i)=>i!==post&&pz===z&&Math.abs(k-target(i))<1.5))
   const cost=k=>Math.abs(k-g)+.76*Math.abs(k-bx)
   g=free.sort((a,b)=>cost(a)-cost(b))[0]??g
  }
  if(!blocked&&flight<bankUntil)g=bank
  if(trip===0&&!pushed&&bd<11)g=-Math.sign(batX)*1.4
 }else if(left>1.44&&!blocked&&Math.abs(bx-x)<3.1&&bd<d+.49){
  g=lead-dir*2.34
 }
 goal=clamp(g+(Math.random()-.5)*.48,-3.21,3.21)
 readAt=flight+.12+Math.random()*.091
}
function height(z){
 if(!ramp.visible||z<8||z>16)return 0
 return z<12?(z-8)*.16:1.71*Math.sin((z-12)*Math.PI/4)+.64*(16-z)/4
}
function rollSide(n,px,pz,v,steer,brake,dt){
 const obj=n?other:ball
 if(E.t-contact<.16)steer*=.26
 v=clamp(v+(steer*24-v*2.87)*dt,-6.7,6.7)
 px+=v*dt
 const gap=n?startGap:-startGap
 // A hard check opens a brief crossing window. The trailing ball can cut behind, then catch the slipstream.
 const speed=zspeed-brake+(blocked||brake>.76||pz>23.5?0:clamp(gap-.06,0,1.65)*3.45)
 pz+=speed*dt
 const y=height(pz)
 if(ramp.visible&&pz>=12&&pz-speed*dt<12){burst(obj,17,6,2);sound('wind',.39,1.45)}
 brake=Math.max(0,brake-dt*7)
 targets.forEach(([,pos],i)=>{
  const dx=px-target(i),dz=pz-pos
  if(i===locked[n]||Math.hypot(dx,dz)>=1.46||y>1.5||dz>.21)return
  locked[n]=i
  v=(dx<0?-1:1)*6.4;px+=Math.sign(v)*.26;brake=Math.max(brake,3.18)
  burst(obj,21,5,1);sound('hit',.42,1,px*.2);shake(.068)
  if(!n)msg('Slowed! Steer around the posts',red,.63)
 })
 if(Math.abs(px)>3.22){
  px=Math.sign(px)*3.22;v*=-.89
  if(Math.abs(v)>1.65){burst(obj,8,3,2);sound('tick',.36,1,px*.25)}
 }
 return [px,pz,v,y,brake]
}
function battle(){
 if(blocked||(d+bd)*.5>26.5)return
 let dx=bx-x,dz=bd-d
 const dist=Math.hypot(dx,dz,bh-h)
 if(flank*dx<-.8){flank=-flank;stats.crossings++}
 if(dist>1.77)armed=true
 if(dist>1.56)return
 const dir=dx>=0?1:-1
 // Resolve overlap even during cooldown. A second hit requires separation and a fresh approach.
 const half=(Math.sqrt(Math.max(0,1.56**2-dz*dz-(bh-h)**2))-Math.abs(dx))*.5
 x=clamp(x-dir*half,-3.22,3.22);bx=clamp(bx+dir*half,-3.22,3.22)
 if(Math.abs(bx-x)<2*half+Math.abs(dx)-.0001){
  if(Math.abs(x)>3.21)bx=x+dir*(Math.abs(dx)+2*half)
  else x=bx-dir*(Math.abs(dx)+2*half)
 }
 if(!armed||E.t-contact<.55||dir*(u-bu)<.86){
  if(dir*(u-bu)>0){const mean=(u+bu)*.43;u=mean-dir*1.16;bu=mean+dir*1.16}
  return
 }
 const leverage=dir*(u+bu)-dz*.81
 const win=boost?boost===1:leverage>0
 const impulse=boost?9:clamp(5.6+Math.abs(u-bu)*.24,5.6,8.4)
 contact=E.t;armed=false
 stats.clash[win?0:1]++
 const meter=(d+bd)*.5
 stats.byStage[meter<9?0:meter<18?1:2]++
 stats.traces[round].push(+meter.toFixed(1))
 u=win?-dir*1.74:-dir*impulse
 bu=win?dir*impulse:dir*1.74
 if(win)dragB=meter>21?3.16:boost?5.54:5.21;else dragA=meter>21?3.16:boost?5.54:5.21
 burst(other,boost?22:11,5,1);burst(ball,boost?23:11,4,2);sound('hit',boost?.63:.4,boost?1.32:win?1.05:.87,clamp(x*.24,-1,1));shake(.061)
 E.flashAt(ball.position,win?0x30faff:0xff1544)
 if(meter>21||boost)E.exchange(win?0:1,boost?'Smash!':'Move!',1)
 if(boost||meter<4||meter>19)msg(win?(boost?'Power hit! Red bounced off':'Red knocked aside!'):(boost?'Power hit! Cut back':'Pushed out! Drag to ram back'),win?mint:red,.61)
 boost=0
}
function strike(){
 for(let a of pins){
  if(a.down)continue
  let da=blocked||d<22?99:Math.hypot(x-a.x,d+a.z)
  let db=bd<22?99:Math.hypot(bx-a.x,bd+a.z)
  if(Math.min(da,db)>1.29)continue
  if(da<db||da===db&&u>bu){knock(a,(a.x-x)*5+u*.55,-8);shake(.059);u+=(x-a.x)*.7}
  else{topple(a,(a.x-bx)*5+bu*.55,-8);bu+=(bx-a.x)*.7}
 }
}
function aim(){return hand?clamp((hand.x-base.x)/32,-3.4,3.4):spin}
function target(i){let [cx,pos,v]=targets[i];return cx+v*Math.sin(E.t*1.83+i*.35)}
return {
 down(q){base=hand=q},move(q){hand=q},
 up(q){if(state===0&&base){hand=q;roll(aim())}hand=base=null},cancel(){hand=base=null},
 key(k,on){if(on&&k==='Space')roll(aim())},
 tick(dt){
 clock+=dt
 if(round>=8){E.clutch(points-ai,10-round,'NOX');E.finalRush('Last two rolls · Gold +5')}
 if(!state){
  spin=clamp(spin+axis().x*dt*3,-3.4,3.4)
  if(clock>=9){msg('Time up! Red rolls alone',red);blocked=true;launch(0);clock=0}
  return
 }
 if(state===1){
  flight+=dt;startGap=d-bd
  if(flight>=readAt)think()
  const bend=hand&&base?clamp((hand.x-base.x)/54,-1,1):axis().x
  const steer=clamp((goal-bx)*1.32-bu*.14,-1,1)
  if(!blocked)[x,d,u,h,dragA]=rollSide(0,x,d,u,bend,dragA,dt)
  ;[bx,bd,bu,bh,dragB]=rollSide(1,bx,bd,bu,steer,dragB,dt)
  trigger();battle();strike()
  if(Math.min(blocked?bd:d,bd)>32.5){state=2;clock=0;msg('Blue '+hit+' pins · Red '+pins.filter(a=>a.down&&a.owner).length+' pins',yellow,1)}
 }
 {
 for(let a of pins)if(a.down){
 a.x+=a.u*dt;a.z+=a.v*dt;a.y+=a.w*dt;a.w-=dt*17
 if(a.y<0){a.y=0;a.w*=-.27;a.u*=.955;a.v*=.95}
 for(let b of pins)if(!b.down&&Math.hypot(b.x-a.x,b.z-a.z)<.97&&a.y<1.85)
 (a.owner?topple:knock)(b,a.u*.45+(b.x-a.x)*3.6,a.v*.61+(b.z-a.z)*1.53)
 }
 }
 if(state===2&&clock>1.18){
 let edge=Math.sign(points-ai)
 if(prior&&edge&&prior!==edge)E.exchange(edge<0?1:0,'New lead!',1,2)
 if(edge)prior=edge
 stats.shared.push([points,ai]);if(++round===layouts.length){round--;finish(points>ai,points>ai?'Lane champion!':points===ai?'A tie!':'NOX wins','You '+points+'   /   NOX '+ai+' · Gold pins '+duels[0])}
 else rack()
 }
 },
 view(dt){
 showRivals()
 const follow=blocked?bd:(d+bd)*.5
 if(state===2&&round!==9)zoom=24*(1-ease((clock-.37)/.76))
 else zoom=lerp(zoom,Math.min(follow,24),clamp(dt*8))
 const spread=ease((zoom-20)/4),startPair=state===2&&round!==9?ease((clock-.52)/.61):1-ease(flight/.78)
 look(mid,10.75+spread*1.2+startPair*.86,10.84-zoom+startPair*2,mid,.27,-4.7-zoom,60)
 let party=E.phase===2?ease(E.after/1.59):0
 sections.forEach((o,j)=>{o.position.y=1+E.final*.39+.12*Math.sin(E.time*4);o.position.z=-33.7+party*1.46})
 cup.position.z=-35+party*4.7
 E.podium(new V(4.57,3.58,-30.3),0,15.4)
 if(party>0&&E.after<3&&Math.floor(E.after*4)!==Math.floor((E.after-dt)*4))E.pyro(new V(4.57+(Math.floor(E.after*4)%2?-3.1:3.1),1,-30.8),4,'fan',0xffc535)
 
 marks[0].visible=gold>=0&&!won
 if(!won)marks[0].position.set(mid+pins[gold].x,0,pins[gold].z)
 other.position.set(mid+bx,bh+.79,-bd);ruby.rotation.x=-bd/.77;other.rotation.z=-bx/.78
 darkR.position.set(mid+bx,.023,-bd);ringR.position.set(mid+bx,.037,-bd)
 ball.position.set(mid+x,h+.79,-d);b.rotation.x=-d/.78;ball.rotation.z=-x/.78
 dark.position.set(mid+x,.02,-d);r.position.set(mid+x,.03,-d)
 r.scale.setScalar(boost===1?1.29:1);ringR.scale.setScalar(boost===2?1.29:1)
 r.material.color.setHex(boost===1?0xffdb15:0x6effed)
 ringR.material.color.setHex(boost===2?0xffdb15:0xff2056)
 guide.forEach((o,i)=>{o.visible=!state;let t=(i+1)*.071;o.position.set(mid+x+aim()*1.48*(1-Math.exp(-2.87*t))/2.87,.13,-t*zspeed-.78)})
 pins.forEach(a=>{a.p.position.set(a.x,a.y,a.z);a.sh.position.set(a.x,.02,a.z);a.p.rotation.set(a.down?-1.32:0,0,a.rot);a.sh.visible=a.p.visible=a.z>-36&&Math.abs(a.x)<4.35})
 targets.forEach(([,pos],i)=>cones[i].position.set(mid+target(i),0,-pos))
 },
 hud(){
 banner('Hit red and take the pins',(round+1)+'/10',round/10)
 rally('You / Blue',-89,points);rally('NOX / Red',89,ai,red)
 if(!state&&E.phase){tag('Roll in '+Math.ceil(9-clock)+'s',0,167,clock>6?red:accent,108)}
 if(!state)tag((switchOn?'Pink pad raises a block':'Gold disc +1 & power')+' · Gold pin +'+prize,0,253,yellow,230,27,14)
 if(!blocked&&state===1&&boost&&d<21)tag((boost===1?'Blue':'Red')+' power hit ready',0,176,boost===1?mint:red,148)
 lower(!state?'Drag to aim · Release to roll blue':state===1?blocked?'Release before time runs out':d<6.5?(switchOn?'Take pink to block · Ram red':'Drag to ram red and take gold'):d<20?(taken||d>coinZ+1?'Bank off a wall and ram again':'Get gold to win the next hit'):'Bump red away · Gold pin +'+prize:'You '+points+'    /    NOX '+ai)
 },read(){return {points,ai,duels,stats,coinX,coinZ,taken,boost,switchOn,switchX,trip,batX,bx,bd,bu,gx:pins[gold].home,gold,attackGold,state,round,clock,x,d,u}}
}

})
