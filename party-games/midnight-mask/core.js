import * as T from 'three'
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js'
import {HDRLoader} from './vendor/addons/loaders/HDRLoader.js'
import {sparks,V,glow,lights,canvasTex,group,attach,mesh,tau} from './lights.js'
import {id,names,title} from './manifest.js'
const cv=document.querySelector('canvas'),c=cv.getContext('2d',{alpha:false}),scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.05,400)
const ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
ren.toneMapping=T.NeutralToneMapping
ren.toneMappingExposure=[.94,.84,.87,.92,.95][id]
const ac=new AudioContext(),bus=ac.createGain(),compress=ac.createDynamicsCompressor()
bus.connect(compress);compress.connect(ac.destination);bus.gain.value=.79
let W,H,u,ratio,mute=false,pause=false,loaded=false,game,held=null,last=0,now=0,clock=0,phase=0,after=0,end,notice='',to=0,hue,track,kick=0,btns=[],things=[],keys=new Set(),clips={},assets={},sprites=[]
const file=n=>globalThis.iceFiles?.[n]||'assets/'+n
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,slide=(a,b,k)=>lerp(a,b,clamp(k)),ease=v=>clamp(v)**2*(3-2*clamp(v))
const colors=['#59ffeb','#ffb46b','#99edff','#c6ff51','#f5d35c'],accent=colors[id],ink='#0c1028',white='#fffdf9',mint='#6effb9',red='#ff648b',yellow='#ffe36e'
function sound(n,v=.45,rate=1,x=0){
 let b=ac.createBufferSource(),p=ac.createStereoPanner(),g=ac.createGain()
 b.buffer=clips[n];b.playbackRate.value=rate;g.gain.value=v;p.pan.value=clamp(x,-1,1);b.connect(p);p.connect(g);g.connect(bus);b.start();return b
}
function msg(s,color=white,len=1.03){notice=s;to=now+len;hue=color}
const std=(color,roughness=.38,metalness=.25)=>new T.MeshStandardMaterial({color,roughness,metalness})
const flat=(color)=>new T.MeshBasicMaterial({color})
const mat=m=>m.isMaterial?m:std(m)
const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),mat(m),x,y,z)
const disc=(p,m,x,y,z,r,h)=>mesh(p,new T.CylinderGeometry(r,r,h,56),mat(m),x,y,z)
function ring(p,col,x,y,z,r,s=.04){let b=mesh(p,new T.TorusGeometry(r,s,8,64),flat(col),x,y,z);b.rotation.x=-Math.PI/2;return b}
function model(p,key,h,x=0,y=0,z=0,yaw=0,center=false){
 const a=assets[key],o=group(p,x,y,z),b=a.obj.clone(),s=h/a.size.y
 b.scale.multiplyScalar(s);b.position.set(-a.mid.x*s,-(center?a.mid.y:a.min)*s,-a.mid.z*s)
 o.add(b);o.rotation.y=yaw;return o
}
function paint(o,col,amount=.5){o.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();m.material.color.lerp(new T.Color(col),amount);m.material.emissive.setHex(col);m.material.emissiveIntensity=.14})}
const ensemble=[],moving=[],pulses=[],pal=[0x63fcea,0xf55332,0xb983ff,0xffcf48,0x34a3ff,0xfc4599]
const species=['dog', 'fox', 'raccoon', 'cat']
import {fit} from './rig.js'
function person(parent,index,h,x,y,z,act='Clapping',yaw=0,tint=pal[index%6]){
 const animal=species[index%4],g=group(parent,x,y,z),actor=group(g)
 const detail=['Idle','Sitting','Drive','Star','Guest'].includes(act)
 const size=h*(detail?.88:.78)*(animal==='rabbit'?1.08:1)
 const rig=fit(animal,assets['cute-'+animal],actor,size,model(actor,'party-hat',.30),detail)
 g.rotation.y=yaw;g.actor=actor;g.size=size;g.kind=animal;g.hand=rig.hand;g.head=rig.head
 let state=act,start=now,offset=index*1.047+yaw,action='',since=-9,dur=1,dir=1,gait=offset,run=0
 g.act=name=>{if(name!==state){start=now;state=name}}
 g.react=(name,d=1,side=1)=>{action=name;since=now;dur=d;dir=side}
 const mixer={update(dt){
  const t=now-start,p=now*3.7+offset,v=clamp((now-since)/dur),env=ease(v*6)*ease((1-v)*4)
  run=lerp(run,state==='Run'?1:0,clamp(dt*16))
  gait+=g.travel==null?dt*(run*8.8+3.6):g.travel*3.43
  if(g.travel!=null)g.travel=0
  let sat=state==='Sitting'||state==='Drive',win=state==='Win',jump=state==='Jump'||win
  let ouch=['Shock','Lose'].includes(action)?env:0,joy=action==='Win'?env:win?.93:0
  let grab=action==='Grab'?env:state==='Punch'?Math.sin(clamp(t/.56)*Math.PI):0
  let clap=state==='Clapping'?.83:.0,stun=action==='Shock'?env:0
  let beat=jump?((t*(win?1.19:1.46))%1):joy?v:ouch?v*1.45:0
  let u=clamp((beat-.14)/.63),air=4*u*(1-u)
  let squash=(Math.sin(Math.PI*clamp(beat/.18))+.85*Math.sin(Math.PI*clamp((beat-.76)/.24)))*.105
  let rise=air*(jump?.228:joy?.17:.083)*(sat?.29:1)
  let stride=Math.sin(gait),gasp=stun*Math.sin(v*12)
  let tilt=g.bank||0
  actor.position.set(size*(.029*run*stride+dir*.038*gasp),size*(rise+run*.019*stride*stride+.008*(1+Math.sin(p))),size*(grab*.156-ouch*.086))
  actor.scale.set(1+squash*.53,1-squash+.034*air,1+squash*.52)
  actor.rotation.set(.045*run+grab*.27-.22*stun+.22*ouch*v+.037*Math.sin(p*1.27)-.09*air+(sat?.06:0),
   run*stride*.108+grab*.25*dir+gasp*.2,
   .065*stride*run+tilt+.029*Math.sin(p)-.125*joy*dir+gasp*.137)
  let blink=Math.max(0,1-Math.abs((now+offset+8)%3.13-1.75)*11)
  let turn=(g.glance||0)+dir*env*(action==='Look'?.88:stun?.38:grab?.23:0)
  rig.pose(run,p,gait,Math.max(joy,jump?.66:0),ouch,grab,clap,squash,blink,turn,sat?.87:0,run+air)
 }}
 ensemble.push({g,mixer})
 return g
}
// Live reaction closeups. Use a second depth pass so the playfield camera never cuts.
const booth=new T.Scene(),lens=new T.OrthographicCamera(-195,195,844,0,.1,800)

let curtain,cast=[],shot=-9,forTime=1,who=0,caption='',priority=0,opponent=1,faceCount=0
function initCast(){
 lens.position.z=400
 curtain=mesh(booth,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x111539,transparent:true,depthWrite:false}),0,0,-240)
 curtain.renderOrder=-1
 // Render behind the solid stage (transparent pass would otherwise tint the podium).
 
 booth.add(new T.HemisphereLight(0xfff6ed,0xffdcfc,1.8))
 attach(booth,new T.DirectionalLight(0xfffaff,2.05),-4,6,8)
 cast=species.map((n,i)=>{
  let g=group(booth),base=disc(g,0x181d4a,0,-.055,0,.52,.11)
  const rim=ring(g,0x6fffee,0,.008,0,.49,.029)
  let a=person(g,i,1.13,0,0,0,'Star');g.visible=false
  return {g,a,rim,base}
 })
}
function exchange(winner,label,other=1,level=1){
 if(!phase||phase===2||(now-shot<(priority>level?1.32:.74)&&level<=priority))return
 opponent=other||1;who=winner?1:0;shot=now;forTime=level===2?1.77:1.43;priority=level;caption=label;faceCount++
 const b=cast[opponent].a,a=cast[0].a
 for(const q of [a,b]){q.act('Star');q.react((q===b)===!!who?'Win':'Shock',forTime*.91,q===b?-1:1)}
}
function pairEnd(index){opponent=index||1}
function closeUp(){
 let award=phase===2
 let a=award?after-.78:now-shot,d=award?1:ease(a/.19)*ease((forTime-a)/.25)
 curtain.visible=award;curtain.position.y=H*.5;curtain.scale.set(W,H,1);curtain.material.opacity=.64*ease(a/.41)
 if(award){who=end.success?0:1;d=ease(a/.42)}
 cast.forEach(o=>o.g.visible=false)
 if(d<.002||pause||!phase)return
 lens.left=-W/2;lens.right=W/2;lens.top=H;lens.updateProjectionMatrix()
 let y=award?H*.447:id===1?H-254:[233,0,254,234,250][id]
 for(let i=0;i<2;i++){
  let {g,rim,a:q}=cast[i?opponent:0],side=i?1:-1,won=i===who
  g.visible=true
  let scale=award?(won?137:103):61
  let x=award?(won?-64:83):side*(W/2-39+(1-d)*91)
  g.position.set(x,H-y+(award&&won?18:0),0)
  g.rotation.x=.128;g.scale.setScalar(scale*d)
  rim.material.color.setHex(i?0xff477b:0x22fdee)
  q.rotation.y=award?(won?.13:-.32):-.29*side
  if(award){
   if(q.actEnd!==true){q.actEnd=true;q.react(won?'Win':'Lose',1.41,won?1:-1)}
   q.act(won?'Win':a<1.5?'Star':'Clapping')
  }
 }
 ren.autoClear=false;ren.clearDepth();ren.render(booth,lens);ren.autoClear=true
}
function dialogue(){
 if(!phase||pause)return
 if(phase===2){
  if(after>1.28){
   let y=H*.447,foe=[['','AX','JD','KAI'][opponent],'JAY','NOX',opponent===1?'Bunny':'Fox','RAY'][id]
   tag((who?foe:'You')+'  ★',-64,y+8,yellow,89,27,15)
   tag(who?'You':foe,83,y+21,white,70,25,14)
  }
  return
 }
 const t=now-shot;if(t>.17&&t<forTime-.15){
  let y=(id===1?H-254:[233,0,254,234,250][id])+15
  let x=W/2-41
  for(let j=0;j<2;j++)tag(j===who?caption:['Ouch!','Just wait!','Give it back!','Oh no!'][faceCount%4],j?x:-x,y,j===who?yellow:white,76,22,12)
 }
}
function animate(dt){
 for(let a of ensemble){
 let p=a.g;while(p.visible&&p.parent)p=p.parent
 if(p.visible)a.mixer.update(dt)
 }
 for(let [p,phase] of moving){p.rotation.z=(.68+fever*.41)*Math.sin(phase+now*(1.46+fever*.98));p.rotation.x=.24*Math.cos(phase+now*.8)}
 for(let [q,i] of pulses)q.scale.y=.25+Math.pow(.5+.5*Math.sin(i*.86+Math.floor(now*8)*.92),2)*.87
}
function beam(parent,x,y,z,color,h=13,r=2,phase=0){
 const p=group(parent,x,y,z)
 const m=new T.MeshBasicMaterial({color,transparent:true,opacity:.105,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
 mesh(p,new T.CylinderGeometry(r,.07,h,10,1,true),m,0,h/2,0)
 glow(p,color,3.4,0,0,0,.8);moving.push([p,phase]);return p
}
function eq(parent,x,y,z,w,h,col){
 for(let i=0;i<28;i++){let g=group(parent,x+(i-13.5)*w/28,y,z)
 box(g,flat(i%5===0?0xffffff:col),0,h/2,0,w/37,h,.05);pulses.push([g,i])}
}
function crowd(parent,x,y,z,width,count=9,rot=0){
 let g=group(parent,x,y,z);g.rotation.y=rot
 for(let i=0;i<count;i++)supporter(person(g,i,1.9+(i%3)*.08,((i+.5)/count-.5)*width,0,-(i%2)*.52,i%3===0?'Jump':'Clapping',.25*Math.sin(i)),i)
 return g
}
// Live reactions are queued in world space, including who threw each prop.
const fire=sparks(scene),stand=[],flightsLive=[],waves=[]
let fever=0,liveTime=-1,liveLabel='',flare=0,hotColor=0xffc63a,heat=0,ovation=-9,focusPoint=null,lastChant=-9,cutTo=null,levels=0
function crowdSound(offset,len,level,pan=0,rate=1){
 if(!clips.fans)return
 let b=ac.createBufferSource(),p=ac.createStereoPanner(),g=ac.createGain(),start=ac.currentTime
 b.buffer=clips.fans;b.playbackRate.value=rate;p.pan.value=pan
 b.connect(p);p.connect(g);g.connect(bus)
 g.gain.setValueAtTime(.001,start);g.gain.linearRampToValueAtTime(level,start+.066)
 g.gain.setValueAtTime(level,start+len*.66/rate);g.gain.linearRampToValueAtTime(.001,start+len/rate)
 b.start(start,offset,len)
}
function supporter(g,j=stand.length){
 let hand=g.hand
 const flag=group(g,0,2,0),rod=box(flag,flat(pal[j%6]),0,.31,0,.087,.76,.087)
 glow(flag,pal[j%6],1.44,0,.52,0,.66)
 stand.push({g,rot:g.rotation.y,j,flag,hand,rod,beat:0})
 return g
}
function cheer(o,power=1,col=0xffd856){
 const v=o?.isVector3?o.clone():o?.getWorldPosition(new V())
 if(v)focusPoint=v
 heat=Math.max(heat,power);hotColor=col
 for(const f of stand)f.beat=now+.047*(f.j%9)
 if(now-lastChant>.78){
  lastChant=now;let pan=v?clamp((v.x-camera.position.x)*.083,-.74,.74):0
  crowdSound(power>1?1.86:5.4+Math.random()*2.8,power>1?2.62:1.23,.35*power,pan,.9+Math.random()*.2)
 }
 if(power>=1.3&&v)fire.burst(now,v,col,2.55,'ring',0xfffbd3,.67)
}
// Source can be an individual audience member, even on a moving platform.
function toss(item,source,dest,seconds=.94,done,height=4){
 let p=source.getWorldPosition(new V());p.y+=1.48
 source.act?.('Punch');source.throwUntil=now+.75
 sound('wind',.35,1.42,clamp(p.x*.08,-.7,.7))
 item.visible=true;item.position.copy(p)
 flightsLive.push({item,p,dest,seconds,start:now,done,height})
}
function pyro(pos,size=4,kind='fan',color=hotColor,delay=0){
 fire.burst(now+delay,pos,color,size,kind,0xfff7cc,.76)
}
function finalRush(label,col=0xffc733){
 if(liveTime>=0)return
 liveTime=now;liveLabel=label;hotColor=col
 sound('wind',.49,.85);crowdSound(.2,5.5,.76)
 shake(.085);heat=1.7
}
function flashAt(point,color=0xffc646){
 flare=1;focusPoint=point.clone();hotColor=color
}
const partyLight=attach(scene,new T.PointLight(0xffaa11,0,17,1.45))
function audience(dt){
 let last=now-dt
 fever=liveTime<0?0:ease((now-liveTime)/1.28)
 heat=Math.max(0,heat-dt*.63)
 flare=Math.max(0,flare-dt*1.75)
 if(focusPoint)partyLight.position.copy(focusPoint).add(new V(0,3,0))
 partyLight.color.setHex(hotColor);partyLight.intensity=flare*63+heat*6
 for(let f of stand){
 let {g,j,hand,flag,rot}=f,p=g
 while(p.visible&&p.parent)p=p.parent
 if(!p.visible)continue
 let world=g.getWorldPosition(new V())
 if(world.distanceToSquared(camera.position)>2300)continue
 let pumped=phase===2||fever>.18||now>f.beat&&now-f.beat<1.18&&heat>.09
 let face=focusPoint||camera.position
 let heading=Math.atan2(face.x-world.x,face.z-world.z)-rot
 g.rotation.y=lerp(g.rotation.y,rot+clamp(Math.atan2(Math.sin(heading),Math.cos(heading)),-.79,.79),clamp(dt*5))
 if(!(now<g.throwUntil))g.act(pumped?(Math.floor((now-j*.071)*1.12)%3?'Jump':'Clapping'):(Math.floor(j+now*.47)%3?'Clapping':'Idle'))
 if(hand){flag.position.copy(g.worldToLocal(hand.getWorldPosition(new V())))}
 flag.rotation.z=.48+(pumped?.81:.25)*Math.sin(now*(pumped?7.4:3.56)+j*.62)
 flag.scale.setScalar(pumped?1.27:.81)
 f.rod.material.color.setHex(pumped&&Math.sin(now*4-j*.5)>.25?hotColor:pal[j%6])
 }
 for(let i=flightsLive.length-1;i>=0;i--){
 let {item,p,dest,start,seconds,height,done}=flightsLive[i],u=clamp((now-start)/seconds)
 let target=typeof dest==='function'?dest():dest
 item.position.copy(p).lerp(target,u);item.position.y+=4*u*(1-u)*height;item.rotation.y=u*tau*2
 if(u>=1){flightsLive.splice(i,1);if(phase===1)done?.(item)}
 }
 if(phase===1&&fever>0&&Math.floor(now*1.45)!==Math.floor(last*1.45)){
 let dir=new V();camera.getWorldDirection(dir)
 let center=camera.position.clone().addScaledVector(dir,id===3?20:id===2?24:28)
 for(let side of [-1,1]){
 let a=center.clone().addScaledVector(new V(1,0,0).applyQuaternion(camera.quaternion),side*(id===3?4.78:id===2?5.82:5.38))
 a.addScaledVector(new V(0,1,0).applyQuaternion(camera.quaternion),id===3?2.9:5.73)
 pyro(a,4.28,'fan',side>0?0xff5156:0x42efff,side>0?.19:0)
 }
 }
 if(phase===2){
 let front=new V();camera.getWorldDirection(front)
 let right=new V(1,0,0).applyQuaternion(camera.quaternion),up=new V(0,1,0).applyQuaternion(camera.quaternion)
 if(after<3.5&&Math.floor(after*3.2)!==Math.floor((after-dt)*3.2)){
 let n=Math.floor(after*3.2),p=camera.position.clone().addScaledVector(front,18).addScaledVector(right,(n%2?1:-1)*3.16).addScaledVector(up,n%3===0?4.7:-3)
 pyro(p,3.35,n%3?'shell':'willow',n%2?hotColor:0x56eeff)
 if(n%3===0)sound('hit',.21,.73)
 }
 }
 fire.update(now,cv.width)
}
// The actual gap is always visible during sudden pressure, with no scripted scoring.
let gapText='',gapColor=white,lastTick=99,edge=0,pulseAt=-10
function clutch(diff,remaining,rival,unit=' pts'){
 const delta=unit===' pts'?Math.round(diff):Math.round(diff*10)/10,sign=Math.sign(delta)
 let tick=Math.ceil(remaining)
 if(tick!==lastTick&&tick<=5&&tick>0&&id!==2){
  sound('tick',.28,1.06+(5-tick)*.12)
  pulseAt=now
 }
 lastTick=tick
 if(sign&&edge&&edge!==sign){
  pulseAt=now
  sound('bell',.32,sign>0?1.24:.83)
 }
 if(sign)edge=sign
 gapColor=sign<0?red:sign>0?mint:yellow
 gapText=sign===0?'Tied':(sign>0?'Up ':'Down ')+Math.abs(delta)+unit
 
}
function eventHud(){
 if(liveTime<0||phase!==1)return
 let t=now-liveTime
 if(gapText){
  let hit=clamp(1-(now-pulseAt)*3)
  tag(gapText,139,78,gapColor,102,24,13+hit*1.5)
 }
 if(t<2.34){
 let v=clamp(t*5)*clamp((2.34-t)*3)
 c.save();c.globalAlpha=v
 tag(liveLabel,0,id===1?H-106:H-132,yellow,Math.min(352,liveLabel.length*17+36),36,16)
 c.restore()
 }
 let m=c.createLinearGradient(-W/2,0,W/2,0)
 m.addColorStop(0,'#ff9c3970');m.addColorStop(.046,'#ff603000');m.addColorStop(.954,'#ff603000');m.addColorStop(1,'#ff9c3970')
 c.save();c.globalAlpha=.59+.22*Math.sin(now*7);c.fillStyle=m;c.fillRect(-W/2,0,W,H);c.restore()
}
function podium(at,angle=0,distance=9){
 if(phase!==2)return
 let p=typeof at==='function'?at():at,k=ease(after/1.54),a=angle+.32*Math.sin(after*1.35)
 let forward=new V();camera.getWorldDirection(forward)
 let origin=camera.position.clone(),old=origin.clone().addScaledVector(forward,origin.distanceTo(p))
 let eye=new V(p.x+distance*Math.sin(a),p.y+distance*.46,p.z+distance*Math.cos(a))
 eye.lerpVectors(origin,eye,k);old.lerp(p,k);look(...eye.toArray(),...old.toArray(),lerp(54,46,k))
}

function rally(team,x,goals,col=accent){
 rect(x,126,163,32,5,ink+'eb')
 rect(x-78,126,3,24,0,col)
 txt(team,x-66,126,14,col,850,'left',102);txt(String(goals),x+67,125,24,white,0,'right',55)
}
function shout(s,col=accent){msg(s,col,1.24);sound('crowd',.41,1.05);shake(.082)}

const shadowMap=canvasTex(128,128,g=>{
 let b=g.createRadialGradient(64,64,6,64,64,63);b.addColorStop(0,'#070223e0');b.addColorStop(.56,'#1008207d');b.addColorStop(1,'#01031200');g.fillStyle=b;g.fillRect(0,0,128,128)
})
function shadow(p,x,y,z,r,d=r){const o=mesh(p,new T.PlaneGeometry(r,d),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),x,y+.014,z);o.rotation.x=-Math.PI/2;return o}
function panel(p,s,w,h,x,y,z,bg,col='#fff6ce',yaw=0){
 const tex=canvasTex(768,200,g=>{
 g.fillStyle=bg;g.fillRect(0,0,768,200);g.strokeStyle=col;g.lineWidth=5;g.strokeRect(11,11,746,178)
 g.fillStyle=col;g.font='italic 110px Ticket';g.textAlign='center';g.textBaseline='middle';g.fillText(s,384,101,684)
 })
 let a=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);a.rotation.y=yaw;return a
}
function sky(low,high,fog=.011,power=1){
 scene.fog=new T.FogExp2(low,fog);scene.background=new T.Color(low)
 const s=mesh(scene,new T.SphereGeometry(260,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:new T.Color(low)},b:{value:new T.Color(high)}},vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(-.08,.56,h)),1.);\n#include <colorspace_fragment>\n}'}))
 sprites.push(s)
 attach(scene,new T.HemisphereLight(0xfff8ef,0xb3cbfa,power*1.24))
 attach(scene,new T.DirectionalLight(0xffefd4,power*1.52),-6,13,7)
 attach(scene,new T.DirectionalLight(0xbbeeff,power*1.07),8,4,-7)
 scene.environmentIntensity=.35*power
}
function look(x,y,z,a,b,d,fov=50,roll=0){
 camera.position.set(x,y,z);camera.lookAt(a,b,d);camera.rotateZ(roll)
 camera.fov=360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,H/W*390/844));camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function project(o){
 const q=(o.isVector3?o.clone():o.getWorldPosition(new V())).project(camera)
 return {x:q.x*W*.5,y:(1-q.y)*H*.5,z:q.z}
}
function txt(s,x,y,size,col=white,bold=850,align='center',width=370){
 c.font=(bold===0?'':bold+' ')+size+'px '+(bold===0?'Ticket':'system-ui,sans-serif');c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y,width)
}
function rect(x,y,w,h,r,color,border,l=1){
 c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fillStyle=color;c.fill()
 if(border){c.strokeStyle=border;c.lineWidth=l;c.stroke()}
}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
function line(ax,ay,bx,by,col,w=2){c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineCap='round';c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function tag(s,x,y,col=accent,w=84,h=28,size=14){rect(x,y,w,h,5,ink+'ee',col,1.4);txt(s,x,y,size,col,850,'center',w-9)}
function pointer(x,y,col){c.fillStyle=col;c.beginPath();c.moveTo(x-8,y);c.lineTo(x+8,y);c.lineTo(x,y+8);c.fill()}
function button(x,y,s,k){
 rect(x,y,37,37,9,'#070a23bd','#ffffff44')
 if(k==='music'){let col=mute?'#9998ab':white;txt('♫',x-1,y,21,col);if(mute)line(x-10,y-10,x+10,y+10,red,2)}
 else{rect(x-4,y,4,14,1,white);rect(x+4,y,4,14,1,white)}
 btns.push([x,y,42,45,s])
}
function shade(y,h,a){let m=c.createLinearGradient(0,y,0,y+h);m.addColorStop(0,'rgba(4,6,25,'+a+')');m.addColorStop(1,'rgba(5,7,25,0)');c.fillStyle=m;c.fillRect(-W/2,y,W,h)}
function banner(label,score,progress,sub){
 shade(0,176,.92);shade(H,-142,.84)
 rect(-173,35,4,35,1,accent)
 txt(['RUSH  /  01','ROOFTOP  /  02','LANES  /  03','WAVE  /  04','BACKSTAGE  /  05'][id],-162,22,15,accent,0,'left',128)
 txt(title,-162,46,22,white,920,'left',190)
 txt(label,-174,79,15,white,790,'left',205)
 txt(score,58,71,32,accent,0,'center',85)
 button(114,42,()=>{bus.gain.value=(mute=!mute)?0:.79},'music')
 button(161,42,()=>freeze(true))
 rect(0,101,348,5,3,'#ffffff39')
 rect(-174+174*clamp(progress),101,348*clamp(progress),5,3,accent)
 if(sub)txt(sub,0,124,14,white)
}
function lower(s,y=H-65){const show=to>now,say=show?notice:s;if(!say)return
 const w=Math.min(370,Math.max(124,say.length*16+47))
 rect(0,y,w,43,8,ink+'ed',show?hue:accent,1.6);txt(say,0,y,16,show?hue:white,820,'center',w-22)
}
const shard=new T.BoxGeometry(.1,.23,.045)
const palette=[0xffd438,0xff3577,0x7effde,0xffffff,0x36baff,0xd470ff].map(flat)
function burst(o,n=20,force=4,col){
 const p=o.isVector3?o:o.getWorldPosition(new V())
 for(let i=0;i<n&&things.length<155;i++){
  const a=Math.random()*tau,k=Math.random()*force,b=mesh(scene,shard,palette[(col??i)%6],p.x,p.y,p.z)
  b.scale.setScalar(.54+Math.random()*1.2)
  things.push({b,life:.54+Math.random()*.64,v:new V(Math.cos(a)*k,k+2,Math.sin(a)*k)})
 }
}
function shake(k=.09){kick=k;navigator.vibrate?.(13)}
function finish(success,name,desc){if(phase!==1)return
 phase=2;after=0;held=null;keys.clear();end={success,name,desc}
 sound(success?'finale':'oops',.62);crowdSound(1.92,6.5,success?.97:.53);heat=1.7;track?.stop(ac.currentTime+3.1)
}
function freeze(v){if(phase>=2)return;pause=v;held=null;keys.clear();if(v){ac.suspend();game.cancel?.()}else ac.resume();last=performance.now();draw(0)}
function reset(){location.reload()}
function draw(dt){
 animate(dt);game.view(dt);audience(dt)
 sprites.forEach(s=>s.position.copy(camera.position))
 if(kick>0){camera.position.x+=Math.sin(now*135)*kick;kick*=Math.exp(-10*dt)}
 for(let j=things.length-1;j>=0;j--){
 const obj=things[j];obj.life-=dt
 if(obj.life<0){scene.remove(obj.b);things.splice(j,1);continue}
 obj.v.y-=dt*12;obj.b.position.addScaledVector(obj.v,dt);obj.b.rotation.x+=dt*12;obj.b.rotation.y+=dt*8
 }
 ren.render(scene,camera);closeUp()
 c.drawImage(ren.domElement,0,0,cv.width/ratio,cv.height/ratio)
 c.save();c.translate(W/2,0);btns=[]
 c.shadowColor='#02031b9c';c.shadowBlur=5
 if(phase<2){game.hud();eventHud()}
 if(phase>=2&&end.success){for(let j=0;j<130;j++){
 let x=((((j*137.4)%W)+Math.sin(j+now*2)*18)-W/2),y=(j*87.72+after*(120+j%160))%(H+140)-60
 c.fillStyle=[yellow,'#ff3a7a',mint,'#c880ff','#f9f1ff'][j%5];c.fillRect(x,y,5,10*Math.sin(now*6+j))}}
 dialogue()
 if(phase>=2&&after>2.98||pause){
 btns=[];rect(0,H/2,W+1,H+1,0,pause?'#05081775':'#00000000')
 const m=H*(pause?.49:.703),col=pause||end.success?accent:red
 rect(0,m,334,278,14,'#0b102af7',col,1.6)
 txt(title,0,m-99,16,col);txt(pause?'Party paused':end.name,0,m-54,29,white,900,'center',310)
 txt(pause?'Jump back in when ready':end.desc,0,m-4,16,white,700,'center',303)
 rect(0,m+68,228,52,9,col);txt(pause?'Resume':'Play again',0,m+68,20,ink)
 btns.push([0,m+68,238,61,pause?()=>freeze(false):reset])
 }
 c.restore()
}
function resize(){
 const scale=Math.min(innerWidth/390,innerHeight/724)
 W=innerWidth/scale;H=innerHeight/scale
 ratio=scale*Math.min(2,Math.max(1,1700/innerHeight),1950/innerWidth)
 cv.width=Math.round(W*ratio);cv.height=Math.round(H*ratio)
 c.setTransform(ratio,0,0,ratio,0,0);ren.setSize(cv.width,cv.height,false);camera.aspect=W/H
}
function play(){if(phase===0){phase=1;clock=0;last=performance.now();track=sound('score',[.61,.57,.58,.36,.66][id]);track.loop=true;track.loopStart=20;track.loopEnd=69}ac.resume()}
const xy=e=>({x:(e.clientX-innerWidth/2)*W/innerWidth,y:e.clientY*H/innerHeight})
cv.onpointerdown=e=>{
 if(!loaded||held)return
 const a=xy(e),b=btns.find(([x,y,w,h])=>Math.abs(a.x-x)<w/2&&Math.abs(a.y-y)<h/2)
 if(b){b[4]();return}if(pause||phase>=2)return
 play();held={...a,id:e.pointerId};cv.setPointerCapture(e.pointerId);game.down?.(a)
}
cv.onpointermove=e=>{if(held?.id===e.pointerId)game.move?.(xy(e))}
cv.onpointerup=e=>{if(held?.id!==e.pointerId)return;held=null;game.up?.(xy(e))}
cv.onpointercancel=()=>{held=null;game.cancel?.()}
addEventListener('keydown',e=>{
 if(!loaded||e.repeat)return
 if(e.code==='Escape')return freeze(!pause)
 if(phase>=2&&after>3&&e.code==='Space')return reset()
 if(pause||phase>=2)return
 if(!['Space','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyW','KeyS'].includes(e.code))return
 play();keys.add(e.code);game.key?.(e.code,true)
})
addEventListener('keyup',e=>{keys.delete(e.code);if(phase===1)game.key?.(e.code,false)})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase===1)freeze(true)})
function frame(t){
 requestAnimationFrame(frame);let dt=clamp((t-last)/1000,0,.18);last=t
 if(pause||after>7.65)return
 now+=dt
 if(phase===1){let left=dt;while(left>0&&phase===1){const d=Math.min(left,1/90);clock+=d;game.tick(d);left-=d}}
 if(phase===2)after+=dt
 draw(dt)
}
function axis(){let k=(a,b)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b));return {x:k('D','Right')-k('A','Left'),z:k('S','Down')-k('W','Up')}}
function state(){return {t:clock,phase,after,H,W,end,paused:pause,faceCount,...game.read?.()}}
export async function run(start){
 try{
 resize();const l=new GLTFLoader()
 await Promise.all([
 ...names.split(' ').map(async k=>{
 let data=await l.loadAsync(file(k+'.glb')),o=data.scene,b=new T.Box3().setFromObject(o)
 assets[k]={clips:data.animations,obj:o,size:b.getSize(new V()),min:b.min.y,mid:b.getCenter(new V())}
 }),
 ...'bell tok pop hit crowd finale oops wind yay tick fans score'.split(' ').map(async n=>clips[n]=await ac.decodeAudioData(await (await fetch(file(n+(n==='score'?'.mp3':'.wav')))).arrayBuffer())),
 new HDRLoader().loadAsync(file('night.hdr')).then(t=>{t.mapping=T.EquirectangularReflectionMapping;scene.environment=t}),
 document.fonts.load('24px Ticket')])
 initCast();game=await start({clutch,exchange,pairEnd,T,V,group,mesh,attach,glow,lights,canvasTex,scene,camera,model,person,crowd,beam,eq,rally,shout,paint,ring,box,disc,flat,std,panel,sky,shadow,sound,burst,shake,msg,finish,axis,clamp,lerp,slide,ease,tau,file,look,project,txt,tag,rect,dot,pointer,line,banner,lower,c,accent,mint,red,yellow,ink,white,cheer,toss,pyro,finalRush,flashAt,supporter,podium,get final(){return fever},get after(){return after},get t(){return clock},get time(){return now},get phase(){return phase},get W(){return W},get H(){return H}})
 window.partyStatus=()=>JSON.parse(JSON.stringify(state()))
 addEventListener('resize',()=>{resize();draw(0)})
 draw(0);loaded=true;document.getElementById('load').hidden=true;requestAnimationFrame(frame)
 }catch(e){console.error(e);document.querySelector('#load small').textContent='Could not load. Refresh to retry.'}
}
