import * as T from 'three'
import {Arena,shot,cast,local,tau,pairBehind} from './arena.mjs'
import {V,scene,cam,load,stage,structure,bow,chip,remove,state as S,render,mesh,flat,glow,mix,clamp,group} from './view.js'
import * as sound from './sound.js'
import * as FX from './fx.js'
const $=id=>document.getElementById(id)
const pane=$('world'),guide=$('guide'),turn=$('turn'),reticle=$('aim'),feedback=$('feedback')
try{await load();stage()}catch(e){$('load').innerHTML='<small>Could not load the tower. Please reload.</small>';throw e}
const sling=bow(),particles=group(scene),toV=p=>new V().copy(p)
const missile=mesh(scene,new T.SphereGeometry(.17,16,12),flat(0xfffce8))
glow(missile,0xff8723,2)
const supply=5
const titles=['Pierce','Bell','Sync'],buttons=[...$('variants').children],models=[]
let level=0,planted,chargedAt,aligned,secondHit,linkFailed,records=[],echoAt=0,echoTime=0
try{const data=JSON.parse(localStorage.getItem('shatter-v3'));if(Array.isArray(data))records=data}catch{}
function badges(){
 buttons.forEach((button,n)=>{
  button.setAttribute('aria-pressed',String(level===n))
  button.classList.toggle('clear',!!records[n])
  button.title=records[n]?'Best · '+records[n].shots+' shots · Chain '+records[n].chain:'Try '+titles[n]
 })
}
const fuse=group(scene),core=mesh(fuse,new T.OctahedronGeometry(.24),flat(0xffe6a4))
glow(fuse,0xff2397,2.4)
for(let k of [-1,1]){
 let ring=mesh(fuse,new T.TorusGeometry(.37,.03,6,32),flat(0xff97ed));ring.rotation.y=k*.8
}
const ray=mesh(scene,new T.CylinderGeometry(.052,.052,1,10),flat(0x65fbff))
ray.material.transparent=true;ray.material.depthTest=false;ray.material.depthWrite=false;ray.renderOrder=40
const halo=mesh(scene,new T.TorusGeometry(.27,.046,6,36),flat(0x7cffff))
halo.material.transparent=true;halo.material.depthTest=false;halo.renderOrder=41
function connector(a,b,pink=false){
 let direction=toV(b).sub(toV(a))
 ray.visible=true;ray.position.copy(a).lerp(toV(b),.5);ray.scale.y=direction.length()
 ray.quaternion.setFromUnitVectors(new V(0,1,0),direction.normalize())
 ray.material.color.set(pink?0xff8ce3:0x65fbff);ray.material.opacity=.72+.18*Math.sin(now*11)
 if(!pink){
  halo.visible=true;halo.position.copy(b);halo.quaternion.copy(cam.quaternion);halo.scale.setScalar(1+.25*Math.sin(now*9))
 }
}
function ringTarget(o){return arena.canRing&&(o===arena.clock||o===arena.bell)}
function vulnerable(o){return !!o&&!o.armor&&(o.type==='digit'||o.type==='pier')}
let arena,model,now=0,mode,yaw,ammo,pointer,aim,flight,combo,best,windup,wait,notice,shake,light,
 focusX,focusY,focusT,simTime,winTime,sequence,impactSlow,releaseAt,shotTime,clockDrop,prev,firstSide
function say(msg,good=true,duration=1.42){
 feedback.textContent=msg;notice=now+duration
 feedback.style.color=good?'#fff0b4':'#ffbaa2'
 feedback.animate([{opacity:0,filter:'blur(4px)'},{opacity:1,filter:'blur(0)'}],{duration:110})
}
function reset(n=level){
 level=n;badges()
 if(model)model.root.visible=false
 planted=aligned=secondHit=null;echoTime=echoAt=0;ray.scale.x=ray.scale.z=1;linkFailed=false;fuse.visible=ray.visible=halo.visible=false
 S.sky.material.uniforms.mood.value=level
 missile.material.color.set(0xfffce8)
 FX.reset();sound.stop()
 if(!models[level])models[level]=structure(new Arena(()=>{},level))
 model=models[level];model.root.visible=true
 for(let m of [...particles.children])remove(m)
 arena=new Arena(onEvent,level)
 // Reuse the carved meshes, HDR materials and imported brass bell on retry.
 arena.blocks.forEach((o,i)=>{
  let g=o.view=model.root.children[i]
  g.visible=true;g.position.copy(o.p);g.quaternion.identity()
  o.warning=model.warnings?.[i]
  if(o.warning)o.warning.visible=false
 })
 mode='play';ammo=supply;firstSide=0;pointer=aim=flight=null
 yaw=[.236,.06,-.16][level];combo=best=focusX=focusT=simTime=windup=light=shake=impactSlow=0
 wait=notice=releaseAt=clockDrop=shotTime=0;focusY=7.1
 S.light.intensity=0;S.lamps.material.opacity=.54;S.year.visible=false
 S.sky.material.uniforms.light.value=0
 $('hud').className='';$('end').hidden=true;$('digits').textContent='23:59';$('time').firstElementChild.textContent='Dec 31'
 $('ammo').textContent=ammo;missile.visible=false;reticle.style.display='none'
 sling.ui.visible=sling.orb.visible=true
}
function jolt(size,p){
 shake=Math.max(shake,size);light=Math.max(light,size*.65)
 S.light.position.copy(p);S.light.position.z+=1.52
 S.light.intensity=Math.max(S.light.intensity,1000*size)
}
function onEvent(kind,o,why){
 if(kind==='chip'){o.view=chip(o,particles);return}
 if(kind==='remove'){remove(o.view);return}
 if(kind==='ring'){
  let p=toV(arena.bell.b.position)
  FX.pulse(p,5.6,0xffaa34);FX.burst(p,0xff9224,84,6,.87)
  sound.play('gong',.87,0,1.23);say(o.strong?'Power swing!':'Bell swing');return
 }
 if(kind==='miss'){sound.play('wind',.29,0,.75);say('Miss! Adjust your aim',false);return}
 if(kind==='metal'){
  let p=toV(why);FX.burst(p,0xff9224,76,8,.8);jolt(.06,p)
  sound.play(o.type==='bell'?'gong':'tok',.68,0,.89)
  say(o.armor?'Armor! Try the back':o.type==='clock'?'Hit the ice under the clock':'Ricochet! Aim at ice',false);return
 }
 if(kind==='tip'){
  firstSide ||= o.s
  let p=toV(o.span.b.position);focusX=p.x*.36;focusY=5.84;focusT=now+.88
  sound.play('collapse',.91,o.s*.28,.85);jolt(.18,p);impactSlow=.47
  FX.pulse(p,8,0xb5fcff);FX.avalanche(p,true)
  say(arena.fallen===2?'Tower down!':(o.s<0?'Left wing':'Right wing')+' is tipping!',true,1.65)
  releaseAt=now+1.6;return
 }
 if(kind==='fall'){
  if(o.type==='clock'){
   clockDrop=now;impactSlow=.41;sound.play('gong',.48,0,.7)
   FX.burst(o.b.position,0xffcd76,80,7,1.22)
  }
  return
 }
 if(kind!=='break')return
 o.view.visible=false
 let p=toV(o.b.position),pan=clamp(p.clone().project(cam).x,-1,1)
 let big=['span','clock','spire'].includes(o.type),metal=o.type==='bell'||o.type==='clock'
 combo++;best=Math.max(best,combo)
 if(why==='shot'){
  impactSlow=.25;focusX=p.x*.34;focusY=clamp(p.y,4.5,9);focusT=now+.48
  sound.play('ice',.87,pan);FX.pulse(p,4.9,0x9afaff)
  if(o.type==='digit')say(level===2?'Clock tilting':o.index===0||o.index===3?(level===1?'Gear falling':'Spire falling'):'Clock tipping')
  else say('Pillar shattered')
 }
 if(why==='hammer'){
  FX.burst(p,0xffa62e,75,10,1.3,'sphere');sound.play('ice',.8,pan,.77)
  say('Armor smashed  × '+combo)
 }
 if(why==='load')say('Crushed  × '+combo)
 if(why==='impact'&&combo>1&&!arena.complete&&now>releaseAt)say('Chain  × '+combo)
 if(why==='impact'&&big)sound.play('collapse',.48,pan,.81+Math.random()*.23)
 if(metal)sound.play('gong',.51,pan,.86)
 sound.play('rain',.3,pan,.96+Math.random()*.32)
 jolt(big?.134:.075,p)
 FX.avalanche(p,big)
 FX.burst(p,metal?0xff9a24:0x39caff,big?136:66,big?14:8,1.12,'ice')
 if(big||metal){
  FX.burst(p,0xffba3d,56,7.4,1.12,'sphere')
  FX.pulse(new V(p.x,.12,p.z),8.5,0x80ecff,true)
 }
}
function ready(){return mode==='play'&&!flight&&ammo>0&&now>=wait&&now>=releaseAt&&arena.fallen<2&&!arena.power&&!(level===2&&arena.fallen)}
function preview(){
 let {x,y}=aim,fn=shot(yaw,x,y),hit=cast(arena,fn),o=hit.obj
 aim.hit=hit;aim.fn=fn
 const p=toV(o?hit.point:fn(.565+y*.008)).project(cam)
 reticle.style.left=(clamp(p.x,-.94,.94)+1)*50+'%';reticle.style.top=(1-clamp(p.y,-.92,.91))*50+'%'
 reticle.style.display=aim.ok?'block':'none'
 reticle.className=vulnerable(o)||ringTarget(o)?'hit':''
 ray.visible=halo.visible=false
 let pair=aim.ok?pairBehind(arena,fn,hit):null
 if(!pair||aligned!==pair.obj||aim.first!==o){chargedAt=now;secondHit=null}
 aligned=pair?.obj;aim.first=o
 if(pair){
  connector(hit.point,pair.point);secondHit=now-chargedAt>=.45?pair:null
  if(secondHit){reticle.className='pierce';if(!aim.chimed){sound.play('bell',.26,0,1.55);aim.chimed=true}}
 }else if(planted&&o!==planted.obj&&vulnerable(o)&&aim.ok){
  connector(planted.point,hit.point,true);reticle.className='link'
 }
 let label='Aim at the tower'
 if(!aim.ok)label='Pull lower to aim higher'
 else if(pair)label=secondHit?'Release to pierce both':'Lined up! Hold to charge'
 else if(o?.armor)label='Armor · Try the back'
 else if(ringTarget(o))label='Swing '+(arena.direction>0?'Right':'Left')+(arena.fullSwing?' · 2 pillars':' · 1 pillar')
 else if(planted&&o===planted.obj)label='Already armed · Aim elsewhere'
 else if(level===2&&vulnerable(o))label=planted?'Release to fire both':ammo===1?'Last shot · Release to fire':'Release to plant a charge'
 else if(o?.type==='digit')label='Ice '+('2026'[o.index])+'  ·  Supports the '+((level!==2&&[0,3].includes(o.index))?(level===1?'gear':'spire'):'clock')
 else if(o?.type==='pier')label=(o.s<0?'Left wing':'Right wing')+'  ·  '+(o.p.z>0?'Front':'Rear')+' support'
 else if(o)label='Metal deflects shots'
 guide.textContent=label
}
function onMove(e){
 if(!pointer||pointer.id!==e.pointerId)return
 let dx=e.clientX-pointer.x,dy=e.clientY-pointer.y,w=Math.min(innerWidth,innerHeight*.58)
 if(pointer.orbit){yaw=pointer.yaw-dx/w*2.85;return}
 let y=clamp(dy/innerHeight,0,.18)
 aim={...aim,x:clamp(-dx/w*21,-7.4,7.4),y:clamp(y*85,.32,14.6),px:clamp(dx/w,-.25,.25),py:-y*1.08,ok:y>.014}
 preview()
}
pane.onpointerdown=e=>{
 if(pointer||e.button>0||mode!=='play'||flight||arena.fallen===2)return
 let orbit=e.clientY<innerHeight*.724
 if(!orbit&&!ready())return
 sound.start();pane.setPointerCapture(e.pointerId)
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,orbit,yaw}
 if(!orbit){sound.play('draw',.38,0,1.85);onMove(e)}
}
pane.onpointermove=onMove
function release(e){
 if(e.pointerId!==pointer?.id)return
 if(e.type==='pointerup'&&!pointer.orbit&&ready()){
  onMove(e)
  if(aim.ok&&planted&&aim.hit.obj===planted.obj){
   say('Armed! Pick another spot',false)
  }else if(aim.ok){
   arena.frozen=ringTarget(aim.hit.obj)
   flight={...aim,t:0,prev:0,through:secondHit};shotTime=now
   $('ammo').textContent=--ammo;combo=0;notice=0
   missile.visible=true;missile.position.copy(aim.fn(0))
   if(secondHit||level===2){
    missile.material.color.set(level===2?0xff93d6:0x71ffff)
    FX.pulse(missile.position,1.42,level===2?0xff96ef:0x8fffff)
   }
   sound.play('wind',.71,0,1.33);sound.play('tok',.59);sound.duck(.12)
   navigator.vibrate?.(14)
  }else say('Pull the sling down',false)
 }
 pointer=aim=aligned=secondHit=null;ray.visible=halo.visible=false;reticle.style.display='none'
}
pane.onpointerup=release;pane.onpointercancel=release;pane.onlostpointercapture=release
function fly(dt){
 let f=flight;f.t=Math.min(f.t+dt,f.hit.t)
 missile.position.copy(f.fn(f.t))
 if(f.t-f.prev>.018){FX.burst(missile.position,f.through||f.pierced?0x52ffff:level===2?0xff69ce:0xffb634,9,1.5,.41,'dust');f.prev=f.t}
 if(f.t>=f.hit.t){
  let h=f.hit
  if(f.through){
   FX.burst(h.point,0x42edff,86,6,.87,'ring')
   sound.play('bell',.49,0,1.26)
   arena.hit(h.obj,h.dir,h.point)
   f.original=h.point;f.hit=f.through;f.through=null;f.pierced=true
   missile.material.color.set(0x91ffff);return
  }
  flight=null;missile.visible=false;missile.material.color.set(0xfffce8)
  arena.frozen=false
  if(h.obj?.dead||h.obj?.fall)h=cast(arena,f.fn)
  if(level===2&&vulnerable(h.obj)&&!planted&&ammo>0){
   planted=h;fuse.visible=true;fuse.position.copy(h.point)
   FX.pulse(h.point,1.48,0xff85e5);sound.play('bell',.65,0,1.28);say('Armed! Fire again to detonate')
   wait=now+.22;return
  }
  if(level===2&&planted&&(vulnerable(h.obj)||!ammo)){
   let old=planted;planted=null;fuse.visible=false
   FX.pulse(old.point,5,0xff80dc);FX.pulse(h.point,5,0x80d6ff)
   connector(old.point,h.point,true);echoAt=now;echoTime=.52
   FX.burst(old.point,0xff4bac,90,9,1.2,'sphere')
   FX.burst(h.point,0x42eaff,90,9,1.2,'sphere')
   arena.volley([old,h]);sound.play('bang',.64,0,.88)
  }else arena.hit(h.obj,h.dir,h.point)
  if(f.pierced){
   connector(f.original,h.point);echoAt=now;echoTime=.42;halo.visible=false
   say('Two pillars, one shot!');FX.burst(h.point,0x50faff,97,11,1.4,'sphere')}
  if(h.obj)navigator.vibrate?.(29)
  wait=now+(h.obj?.type==='digit'?1.52:.7)
 }
}
function finish(win){
 let shots=supply-ammo
 if(win){
  records[level]={shots:Math.min(shots,records[level]?.shots??supply),chain:Math.max(best,records[level]?.chain??0)}
  try{localStorage.setItem('shatter-v3',JSON.stringify(records))}catch{}
  badges()
 }
 mode=win?'won':'lost';$('end').hidden=false;pointer=aim=null;reticle.style.display='none'
 $('stamp').textContent=titles[level]+' · '+(win?'Midnight 2027':'New Year’s Eve')
 $('result').textContent=win?'Happy New Year!':linkFailed?'One side fell too soon':'Still standing'
 $('desc').textContent=win?'Shots '+shots+'   ·   Top chain '+best+'\nBest shots  '+records[level].shots+'   ·   Best chain '+records[level].chain:
 linkFailed?'Weaken each side first, then bring them down together.':level===1?'Hit the dial or aim at the rear pillars.':level===2?'Plant one charge on each side.':'Swipe to line up two pillars.'
 $('retry').textContent=win?'Play again':'Retry'
 $('next').textContent='Try '+titles[(level+1)%3]
 if(!win){sound.duck(.08);sound.play('gong',.7,0,.58)}
}
$('retry').onclick=()=>{reset();sound.start()}
$('next').onclick=()=>{reset((level+1)%3);sound.start()}
buttons.forEach((b,i)=>b.onclick=()=>{if(level!==i&&!pointer){reset(i);sound.start()}})
function zero(){
 mode='show';winTime=now;sequence=-1;aim=pointer=null;reticle.style.display='none'
 $('hud').className='show';$('digits').textContent='00:00';$('time').firstElementChild.textContent='Jan 1'
 S.year.visible=true
 sound.duck(.04);sound.play('gong',.94,0,.79)
 jolt(.34,new V(0,4,0))
 FX.pulse(new V(0,.05,0),29,0xffe181,true)
 FX.burst(new V(0,3,0),0xffac27,176,16,2.3,'sphere')
}
function show(){
 let t=now-winTime
 yaw+=.22*Math.exp(-.35*t)*stepTime
 S.year.position.set(0,1.1+6.8*(1-Math.exp(-3.25*t))+.16*Math.sin(t*2),0)
 S.year.rotation.y=yaw
 S.year.scale.setScalar(.1+1.13*Math.min(1,t*1.7)+.11*Math.sin(Math.min(1,t*1.7)*Math.PI))
 S.year.children[3].rotation.y=-Math.PI*.5*(1-Math.min(t*1.49,1))
 S.lamps.material.opacity=1.8
 let k=Math.floor(t/.29)
 if(k<=sequence)return
 sequence=k
 let colors=[[0xff4663,0xffcf58],[0x34deff,0xef89ff],[0xffbb45,0xffffc6]]
 let pair=colors[(Math.floor(k/6)+(firstSide>0?1:0))%3]
 let launch=(x,y,z,shape,speed,c=pair)=>{let v=local(yaw,x,y,z);FX.launch(v.x,v.y,v.z,c[0],c[1],shape,speed)}
 if(k===0){sound.play('crowd',.68);sound.play('barrage',.6);sound.duck(.3)}
 if(k<20&&k%5===0){
  for(let j=0;j<10;j++)FX.burst(local(tau*j/10,0,0,7.17),0xffb925,44,13,1.52,'fan')
  FX.pulse(new V(0,0,0),18,0xffdc83,true)
 }
 if(k<17){
  launch((k%2?-1:1)*(4+Math.random()*5),14+Math.random()*7,-7,k%4===2?'ring':'sphere',10+Math.random()*6)
  if(k%6===0)launch(0,17,-3,'heart',9.8)
  if(k<ammo*3&&k%3===0)launch(0,20,-5,'willow',15,colors[2])
 }
 if(k===13){sound.play('finale',.75);sound.play('barrage',.55)}
 if(k>=13&&k<=17)for(let s of [-1,1])launch(s*(k-13)*2.6,21-(k-13)*1.84,-6,'willow',13,colors[2])
 if(k===21)finish(true)
 if(k>21&&k%4===0)launch(7*Math.sin(k),17,-7,'sphere',10)
}

function hud(){
 let usable=mode==='play'&&arena.fallen<2,available=ready()
 sling.ui.visible=usable&&ammo>0
 sling.orb.visible=available
 guide.classList.toggle('pulling',!!aim)
 guide.style.opacity=available?1:0
 if(!aim)guide.textContent=level===0?'Pull down, hold, then release':level===1?(arena.canRing?'Aim at the dial to swing the bell':'Swipe around to the rear pillars'):(planted?'Aim elsewhere to fire both':ammo===1?'Last shot fires on impact':'Pull down to plant a charge')
 turn.style.opacity=usable&&available&&!pointer&&now>=notice?1:0
 feedback.style.opacity=!aim&&now<notice&&mode==='play'?1:0
 let msg=['Line up pillars to topple the tower','Hit the dial at mid-swing','Bring both sides down together'][level]
 let stress=arena.wings.filter(w=>!w.down&&w.piers.some(p=>p.dead))
 if(arena.fallen===2)msg='Tower down · Top chain '+best
 else if(level===2)msg=planted?'Armed · Swipe to the other side':msg
 else if(level===1&&arena.canRing)msg='Hit the dial as the bell crosses center'
 else if(arena.fallen)msg=(arena.wings[0].down?'Left':'Right')+' side down · One to go'
 else if(stress.length)msg='Red cracks show stress'
 if($('status').textContent!==msg)$('status').textContent=msg
}
let stepTime=0
function frame(dt){
 now+=dt;stepTime=dt
 let speed=impactSlow>0?.43:arena.fallen===2?.8:1
 impactSlow=Math.max(0,impactSlow-dt)
 let step=dt*speed
 if(level===1&&aim&&arena.canRing)step*=.52
 if(mode==='play'||arena.pieces.length){
  simTime+=step
  while(simTime>=1/90){arena.step(1/90);simTime-=1/90}
 }
 if(flight)fly(dt)
 if(mode==='play'){
  if(arena.complete&&now>releaseAt+.12)zero()
  else if(level===2&&arena.fallen===1&&now>=releaseAt+.26&&!arena.blocks.some(o=>o.fall&&!o.dead)){
   linkFailed=true;finish(false)
  }
  else if(!ammo&&!flight&&!arena.power&&now>wait+.36&&now>releaseAt&&arena.fallen<2&&!arena.blocks.some(o=>!o.dead&&o.fall))finish(false)
  else if(!flight&&now>wait&&now>=releaseAt)sound.duck(.29)
 }
 let showTime=mode==='show'||mode==='won'
 if(showTime)show()
 let attack=now<focusT&&!showTime&&!pointer,orbital=pointer?.orbit
 let desired=showTime?0:attack||flight?1:0
 windup=mix(windup,desired,1-Math.exp(-dt*7))
 let t=showTime?now-winTime:0
 let a=yaw+(attack?.105*Math.sin((focusT-now)*4):0)
 let d=showTime?24+Math.sin(t):23.9-windup*3.25
 let height=showTime?5+2.6*Math.cos(t):8.1-windup*1.15
 if(orbital)height+=Math.sin(yaw*2)**2*1.35
 cam.position.copy(local(a,0,height,d))
 let point=local(yaw,focusX*windup,showTime?9.1:mix(6.42,focusY,windup),0)
 cam.lookAt(point.x,point.y,point.z)
 cam.position.x+=shake*Math.sin(now*156);cam.position.y+=shake*Math.sin(now*131)
 cam.updateMatrixWorld()
 shake*=Math.exp(-dt*9);light*=Math.exp(-dt*6.5);$('flare').style.opacity=light
 S.sky.material.uniforms.light.value*=Math.exp(-dt*3)
 S.light.intensity*=Math.exp(-dt*6)
 for(let w of arena.wings){
  const weak=!w.down&&w.piers.some(p=>p.dead)
  w.span.warning.visible=weak
  for(let p of w.piers)p.warning.visible=weak&&!p.armor&&Math.sin(now*6)>-.7
 }
 for(let o of arena.blocks)if(o.fall&&!o.dead){
  o.view.position.copy(o.b.position);o.view.quaternion.copy(o.b.quaternion)
 }
 if(level===1&&!arena.bell.dead&&!arena.bell.fall){
  const g=arena.bell.view
  g.position.copy(arena.bell.b.position);g.quaternion.copy(arena.bell.b.quaternion)
  const {arrow,fire}=g.userData
  arrow.rotation.z=-arena.swing;arrow.scale.x=arena.power?.s??arena.direction;arrow.scale.y=arena.fullSwing?1.3:.78
  fire.material.color.set(arena.fullSwing?0xff7e0a:0x62baff)
  fire.material.opacity=arena.fullSwing?.96:.49
  if(arena.fullSwing&&!arena.power)fire.scale.setScalar(3.9+Math.sin(now*9)*.48)
  else fire.scale.setScalar(2.6)
  if(arena.power)FX.burst(g.position,0xffa721,10,2.6,.46,'dust')
 }
 if(planted){fuse.rotation.y=now*2;core.rotation.x=now*3}
 for(let k of arena.pieces){
  k.view.position.copy(k.b.position);k.view.quaternion.copy(k.b.quaternion)
  k.view.scale.setScalar(.96*clamp((k.life-arena.time+k.born)*2.5,0,1))
 }
 for(let m of model.gears)m.rotation.y=now*.16
 if(model.arch)model.arch.visible=!arena.wings.some(w=>w.peak.dead||w.peak.fall)
 if(echoTime&&!aim){
  let pulse=1-(now-echoAt)/echoTime
  ray.material.opacity=Math.max(0,pulse)
  ray.scale.x=ray.scale.z=1+3*Math.max(pulse,0)
  if(pulse<=0){echoTime=0;ray.visible=false;ray.scale.x=ray.scale.z=1}
 }
 if(aim)preview()
 hud();sling.update(aim?.px||0,aim?.py||0,now)
 FX.debris(step);FX.update(step)
 render(now,sling.ui,sling.camera)
}
reset();frame(0);$('load').hidden=true
prev=performance.now()
function tick(t){
 const dt=Math.min(.085,Math.max(0,(t-prev)/1000));prev=t
 if(!document.hidden)frame(dt)
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
