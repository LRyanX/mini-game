import {Parade,ramps,clamp,distance,sectors} from './parade.mjs'
import {V,scene,cam,renderer,load,world,bird,station,star,hazard,ramp,ambience,paint,skid,mix} from './view.js'
import * as FX from './fx.js'
import * as sound from './sound.js'
const $=id=>document.getElementById(id)
try{await load();world()}catch(e){$('load').textContent='Could not load the rink. Please refresh.';throw e}
const $time=$('time'),$goal=$('goal'),$tip=$('tip'),$info=$('info')
let round,clock=0,st=0,notice='',ttl=0,keys=new Set(),drag,dx=0,dz=0,attempt=0,elapsed=0,done=false,lastSec=75,wind,seq=0
function msg(text){notice=text;ttl=1.25}
function eyeRight(x,z){
 return (x-round.p.x)*Math.cos((-cam.rotation.y))+(z-round.p.z)*Math.sin((-cam.rotation.y))
}
function event(type,o,n){
 const p=new V(o.x,1+ (o.y||0),o.z),pan=clamp(eyeRight(o.x,o.z)*.13,-1,1)
 switch(type){
 case 'join':sound.play('pop',.42,pan,.92+Math.min(round.chain.length,8)*.05);FX.burst(p,0xb3fffe,21,3,.56);break
 case 'fade':sound.play('oops',.3,pan);msg('Relight the pink gaps!');break
 case 'fault':
 $('flash').getAnimations().forEach(a=>a.cancel())
 $('flash').animate([{opacity:.95},{opacity:0}],{duration:670})
 msg(round.reason+' · −1 spark');navigator.vibrate?.(50);break
 case 'hit':sound.play('oops',.55,pan);FX.burst(p,0xff334d,81,6,.76);if(n)msg(n+' fell behind!');navigator.vibrate?.(50);break
 case 'jump':sound.play('wind',.52);FX.burst(p,0x8cfdfc,35,4,.65);if(!round.flight.gate)msg('Over the sled lane!');break
 case 'land':sound.play('hit',.28);FX.pulse(p.setY(.13),2,0x72ffff,true);break
 case 'star':sound.play('yay',.44,pan);msg(n?'+1 spark · Shield on':'Magnet + shield!');FX.burst(p,0xffcc21,69,7,1,'ring');break
 case 'link':
 for(let side of [-1,1]){
 FX.burst(new V(2.7*side,.29,-16.5),0xffcc62,42,3.5,.95,'fan')
 sound.play(side<0?'tok':'bell',.42,side*.62)
 }
 break
 case 'spark':
 sound.play('tok',.38,pan,1.17);FX.burst(p.setY(.22),0xff4194,36,4,.61)
 break
 case 'miss':msg('Missed! Jump back through.');sound.play('oops',.38);break
 case 'block':msg('Wait for the sled');sound.play('hit',.45);break
 case 'give':msg('Delivered '+o.n+' / '+o.need);sound.play('tok',.5);FX.pulse(p,2,o.col);break
 case 'light':
 sound.play('bell',.55,pan);sound.play('crowd',.21);FX.burst(p,o.col,64,7,1.08,'fan')
 FX.launch(o.x+8*Math.sin((-cam.rotation.y)),6.5,o.z-8*Math.cos((-cam.rotation.y)),o.col,0xffc462,['heart','sphere','ring','willow'][o.id],7)
 msg(['Gold fireworks!','Fuse complete!','Through the hoop!','All four lit!'][o.id]);navigator.vibrate?.(24);break
 case 'win':case 'lose':
 release();elapsed=0;seq=0;sound.duck(.1);if(wind)wind.g.gain.value=0
 if(type==='win'){
 for(let k of [-3.2,3.2]){
 FX.burst(new V(k,.35,-17.6),0xff9e2e,78,9,1.8,'fan')
 FX.launch(k,9,-22,0xff6ab6,0x8fffff,'willow',6.7)
 }
 sound.play('barrage',.39);sound.play('finale',.46);sound.play('crowd',.33)}
 else sound.play('oops',.5)
 break
 }
}
let panX=0,back=0,fanTime=0,festival=0,fireCount=0,fly=0,wide=0,exitYaw=0,formation=0
function init(){
 festival=1.2;fireCount=0;panX=back=fly=wide=exitYaw=formation=0
 fanTime=clock;round=new Parade(event,attempt++*1.22);FX.reset();done=false;st=ttl=elapsed=0
 keys.clear();lastSec=75;$('finish').hidden=true;$('screen').hidden=false;$('sound').style.visibility=''
}
init()
ramps.forEach(a=>ramp(...a))
const hero=bird(true),flock=round.birds.map(b=>bird(false,b.id)),sleds=round.sleds.map(hazard),stars=round.stars.map(star),pads=round.stations.map(station)
const map=$('map'),ctx=map.getContext('2d')
function radar(){
 const c=ctx
 c.clearRect(0,0,176,176)
 c.save();c.translate(88,88);c.scale(3.25,3.25);c.strokeStyle="#bcd8ff70";c.lineWidth=.37;c.strokeRect(-15,-21,30,42)
 function dot(b,r,color){c.fillStyle=color;c.beginPath();c.arc(b.x,b.z,r,0,Math.PI*2);c.fill()}
 for(let b of round.birds)if(b.state==='free')dot(b,.44,'#dcfbff')
 for(let b of round.chain)dot(b,.47,'#ffbb37')
 for(let sled of round.sleds){c.fillStyle='#ff4562';c.fillRect(sled.x-1.5,sled.z-.4,3,.8)}
 for(let s of round.stations){
 c.fillStyle=s.lit?'#d1ddea':s.id===3&&!round.ready?'#908ba4':'#'+s.col.toString(16)
 c.beginPath();c.arc(s.x,s.z,s.id===1?3.75:2.17,0,Math.PI*2);c.lineWidth=.65;c.strokeStyle=c.fillStyle;c.stroke()
 if(s.id===1&&!s.lit)for(let i=0;i<sectors;i++)if(round.fuse[i]){
 c.strokeStyle='#ffe67c';c.lineWidth=1.24;c.beginPath();c.arc(s.x,s.z,3.75,i*Math.PI/6,(i+1)*Math.PI/6);c.stroke()
 }
 c.save();c.translate(s.x,s.z);c.font='bold 3.45px sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText(s.lit?'✓':'2027'[s.id],0,.14);c.restore()
 }
 c.translate(round.p.x,round.p.z);c.rotate(-round.p.a)
 c.beginPath();c.moveTo(0,1.95);c.lineTo(-1.42,-1.24);c.lineTo(0,-.76);c.lineTo(1.42,-1.24);c.closePath();c.fillStyle='#fff';c.lineWidth=.39;c.strokeStyle='#061c40';c.fill();c.stroke()
 c.restore()
}
function start(){if(round.state!=='idle')return;sound.start();round.start()}
let stick=$('stick')
function release(){drag=null;dx=dz=0;stick.style.display='none'}
window.addEventListener('pointerdown',e=>{
 if(e.target.closest('button')||drag||!['idle','race'].includes(round.state))return
 start();round.rearm=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 stick.style.cssText='display:block;left:'+drag.x+'px;top:'+drag.y+'px';stick.firstChild.style.transform='none'
})
window.addEventListener('pointermove',e=>{
 if(e.pointerId!==drag?.id)return
 const x=e.clientX-drag.x,z=e.clientY-drag.y,len=Math.hypot(x,z)
 // A short floating stick lets the thumb reverse without returning to the touch origin.
 const scale=Math.max(24,len)
 dx=x/scale;dz=z/scale;stick.firstChild.style.transform='translate('+dx*29+'px,'+dz*29+'px)'
 if(len>24){drag.x+=x-24*dx;drag.y+=z-24*dz;stick.style.left=drag.x+'px';stick.style.top=drag.y+'px'}
})
for(let ev of ['pointerup','pointercancel'])window.addEventListener(ev,e=>{if(e.pointerId===drag?.id)release()})
window.onblur=()=>{release();keys.clear()}
window.onkeydown=e=>{
 if(done&&e.key==='Enter')return $('retry').click()
 if(!/^(Arrow(Up|Left|Right|Down)|[wasd])$/i.test(e.key))return
 start();keys.add(e.key.toLowerCase());e.preventDefault()
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
$('retry').onclick=()=>{sound.stop();wind=null;init()}
function input(){
 if(!keys.size)return [dx,dz]
 const k=(a,b)=>+(keys.has(a)||keys.has('arrow'+b))
 return [k('d','right')-k('a','left'),k('s','down')-k('w','up')]
}
function hud(){
 let {p,lit,chain,left,state,boost}=round,idle=state==='idle',sec=Math.ceil(left)
 if(sec<lastSec&&sec<=10)sound.play('tick',.52);lastSec=sec
 $time.textContent='0'+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 $time.style.color=sec<=10?'#ff9999':''
 const [gold,pink,green,purple]=round.stations
 // At the fork prefer the station in view. Keep the current route once close.
 const fork=p.x+panX*2
 const here=round.ready?purple:!gold.lit?gold:!pink.lit&&!green.lit?(fork<0?pink:green):pink.lit?green:pink
 const split=gold.lit&&!pink.lit&&!green.lit&&Math.abs(p.x)<3.5&&p.z>2.5
 let name='',tip=''
 if(idle){name='Midnight Parade';tip='Drag up or press ↑ to pick up 3 chicks'}
 else if(split){name='Pink loop or green jump?';tip='Drag to skate. Release to stop.'}
 else if(here===gold){
 name=chain.length+gold.n>=3?'Skate into gold':'Pick up chicks  '+Math.min(3,chain.length+gold.n)+' / 3'
 tip=chain.length+gold.n>=3?'Bring your team to the gold 2':'Skate near chicks in woolly hats'
 }else if(here===pink){
 name='Light the fuse  '+Math.round(100*pink.n/sectors)+'%'
 tip=distance(p,pink)>5.3?'Skate around the pink ring':'Follow the sparks around the ring'
 if(pink.n>0&&round.fuseTime<2.8)tip='Fill the pink gaps in '+Math.ceil(round.fuseTime)+'s'
 }else if(here===green){
 name=round.flight?.gate?'Steer in the air':'Jump through the hoop'
 tip=round.flight?.gate?'Aim for the center of the green hoop':round.miss>0?'Jump back from this side':'Follow the arrows up the blue ramp'
 }else{
 name=chain.length<4?'Gather chicks  '+chain.length+' / 4':!round.atCenter?'Head to purple':round.spread>.05?'Lighting both sides  '+Math.floor(round.hold/1.25*100)+'%':'Release to spread out'
 tip=chain.length<4?'Bring 4 chicks to the purple ring':round.atCenter?'Stay in the ring. Watch the sled!':'Release inside the purple ring'
 }
 if(here===purple&&round.atCenter&&chain.length>=4){
 if(round.rearm){name='Tap to regroup';tip='Once clear, tap or press an arrow key'}
 else if(round.spread<=.05){tip='Release when the sled passes'}
 }
 $info.textContent=ttl>0&&!idle?notice:name
 $('lives').hidden=idle
 $('lives').className='l'+round.lives
 $('lives').setAttribute('aria-label',round.lives+' sparks left')
 
 const danger=round.sleds.find((s,i)=>i<2&&Math.abs(s.z-p.z)<1.95&&Math.abs(s.x-p.x)<7.5&&(s.x-p.x)*s.dir<0)
 const warn=danger&&p.y<.65&&round.safe<=0&&boost<=0
 if(warn){
 const side=eyeRight(danger.x,danger.z)
 tip=Math.abs(side)>1.45?(side<0?'Sled from the left!':'Sled from the right!'):'Watch out for the sled!'
 }
 $tip.style.color=warn?'#ff9b93':''
 $tip.textContent=tip
 $goal.textContent=idle?'Light all 4 fireworks before midnight':'Lit '+lit+'/4 · Team '+chain.length+(boost>0?' · Shield '+boost.toFixed(1)+'s':'')
 map.hidden=idle||st<.4||formation>.5
 if(!map.hidden)radar()
 for(let s of round.stations)$('year').children[s.id].classList.toggle('lit',s.lit)
 const side=$('labels')
 side.textContent=''
 if(idle||split&&Math.abs(fork)<.7||here===purple&&round.atCenter&&chain.length>=4||here===pink&&distance(p,pink)<5.3||round.flight?.gate)return
 let tx=here.x,tz=here.z
 if(here===green){tz+=p.z>=green.z?3.3:-3.3;tx=green.x}
 if(here===purple&&chain.length<4||here===gold&&chain.length+gold.n<3){
 const next=round.birds.filter(b=>b.state==='free').sort((a,b)=>distance(p,a)-distance(p,b))[0]
 if(next){tx=next.x;tz=next.z}
 }
 const lateral=eyeRight(tx,tz),ahead=p.z-tz
 const a=Math.atan2(-ahead,lateral),v=new V(tx,1,tz).project(cam)
 if(Math.abs(v.x)>.87||v.z>1||v.y<-.52||ahead<0){
 const dir='→↘↓↙←↖↑↗'[(Math.round(a*4/Math.PI)+8)%8]
 side.textContent=dir;side.style.left=(Math.abs(lateral)<1.3?50:lateral<0?8:92)+'%'
 side.style.top=ahead<0?'78%':'47%'
 side.style.color='#'+here.col.toString(16)
 }
}
function follow(dt){
 const {p,speed,stations,atCenter}=round
 let q=st*st*(3-2*st),vx=Math.sin(p.a)*Math.min(1,speed/4),vz=Math.cos(p.a)*Math.min(1,speed/4)
 const nearRing=clamp((6.2-distance(p,stations[1]))/1.8,0,1)*(stations[1].lit?0:1)
 const final=atCenter&&!round.input&&round.chain.length>=4?1:0
 const smooth=(a,b,r)=>mix(a,b,1-Math.exp(-dt*r))
 panX=smooth(panX,vx*(1-final),5)
 back=smooth(back,Math.max(vz,0),5.8)
 wide=smooth(wide,nearRing,4);formation=smooth(formation,final,4)
 fly=smooth(fly,p.y,8.6)
 // When approaching from the far side, frame both the leader and the near hoop.
 const returning=stations[2].lit?0:clamp((3.95-Math.abs(p.x-8))/1.6,0,1)*clamp((p.z+11)/3,0,1)*clamp((-2-p.z)/2.6,0,1)
 const height=3.65+.74*back+.51*wide+.68*fly-.08*formation
 const dist=5.8+.85*back+.58*wide+2.6*formation+returning*clamp(-p.z-2,0,4.9)
 const angle=.208+.265*back+.08*wide-.042*fly-.065*formation-returning*(.08+.17*back)
 cam.position.set(p.x-panX*1.45*q,mix(2.87,height,q),p.z+mix(5.65,dist,q))
 cam.rotation.set(-mix(.16,angle,q),-q*panX*.372,0,'YXZ')
 cam.updateMatrixWorld()
 exitYaw=cam.rotation.y
}
function endFrame(dt){
 for(let b of round.birds)if(b.state==='sent'){
 const q=Math.min(1,b.travel+=dt*1.65)
 b.x=mix(b.src.x,b.goal.x,q);b.z=mix(b.src.z,b.goal.z,q);b.y=Math.sin(q*Math.PI)*.72
 if(q===1)b.state='party'
 }
 let won=round.state==='win';elapsed+=dt
 if(won){
 let u=Math.min(elapsed/1.8,1);u=u*u*(3-2*u)
 cam.position.lerpVectors(endFrom,new V(0,3.4,-5),u)
 cam.rotation.set(mix(endAngle,.245,u),exitYaw*(1-u),0,'YXZ')
 if(elapsed>.88+seq*.39&&seq<18){
 let j=seq++;FX.launch((j%3-1)*4.4,8+Math.random()*6,-24,round.stations[j%4].col,0xffdb51,['willow','sphere','heart','ring'][j%4],8+Math.random()*4)
 }
 }
 if(!done&&elapsed>(won?4.2:.4)){
 done=true;$('finish').hidden=false
 $('tag').textContent=won?'2027 · Midnight Show':!round.lives?'Out of sparks':'Time’s up'
 $('result').textContent=won?'Happy New Year!':!round.lives?'Parade over':round.lit===3?'So close!':'Midnight struck!'
 $('stats').textContent=won?'Time '+round.t.toFixed(1)+'s · Biggest team '+round.best:(!round.lives?round.reason+'. Star balloons restore a spark and give you a shield.':!round.stations[0].lit?'Bring 3 chicks to the gold ring.':!round.stations[1].lit?'Skate over the gaps in the pink fuse.':!round.stations[2].lit?'Take the ramp and steer through the hoop.':'Bring 4 chicks to purple and release.')+'\nFireworks lit '+round.lit+' / 4'
 }
}
let prev=performance.now(),endFrom=new V(),endAngle
function loop(now){
 let dt=clamp((now-prev)*.001,0,.08);prev=now;clock+=dt;ttl-=dt
 let {p}=round
 if(round.state==='race'){
 let inputDir=input()
 for(let t=dt;t>0;t-=1/90)round.step(Math.min(1/90,t),...inputDir)
 if(!wind&&round.state==='race')wind=sound.play('wind',.05,0,.8,true)
 if(wind&&round.state==='race')wind.g.gain.value=.02+round.speed*.009
 for(let sled of round.sleds){
 let r=distance(p,sled),approaching=(p.x-sled.x)*sled.dir>0
 if(!sled.warn&&r<6.8&&approaching){sound.play('tok',.58,eyeRight(sled.x,sled.z)/7,.68);sled.warn=true}
 if(r>8)sled.warn=false
 }
 st=Math.min(1,st+dt*.93)
 }
 if(round.state==='idle'||round.state==='race'){
 follow(dt)
 endFrom.copy(cam.position);endAngle=cam.rotation.x
 hud()
 }else{$('screen').hidden=true;endFrame(dt)}
 hero(round.state==='idle'?{...p,a:.78+Math.cos(clock*1.4)*.21}:round.state==='win'?{...p,a:Math.PI}:p,clock,round.state==='race'?round.speed:0);flock.forEach((fn,i)=>fn(round.birds[i],clock,round.speed))
 pads.forEach((fn,i)=>fn(round.stations[i],clock,round));stars.forEach((fn,i)=>fn(round.stars[i],clock));sleds.forEach((fn,i)=>fn(round.sleds[i]))
 if(round.state==='idle'&&clock>=fanTime){
 let j=Math.round(fanTime/1.42)
 FX.burst(new V(j%2?-6.5:6.5,11+j%3*2.8,-13),[0xffc44b,0xff3f83,0x22fbff][j%3],166,10.3,2.45,j%2?'willow':'sphere')
 fanTime+=1.42
}
 if(round.state==='race'&&round.t>festival&&!round.flight){
 const yaw=(-cam.rotation.y),off=fireCount%2?4:-4
 const color=round.stations[fireCount%4].col
 const spot=new V(p.x+16*Math.sin(yaw)+off*Math.cos(yaw),9.6,p.z-16*Math.cos(yaw)+off*Math.sin(yaw))
 FX.burst(spot,color,105,7.4,2.13,fireCount%2?'willow':'sphere')
 FX.burst(spot,0xffcf52,39,4,1.62,'ring')
 sound.play('bang',.1,off/9)
 festival=round.t+3.6-round.lit*.64;fireCount++
 }
 if(round.state==='race'&&round.speed>2&&Math.random()<.7){
 FX.burst(new V(p.x,.14+p.y,p.z),round.boost>0?0xffae28:0x9cffff,4,2.4,.32,'dust')
 }
 skid(p,dt,round.speed,round.state==='idle')
 ambience(clock,p,st*(round.state==='win'?Math.max(0,1-elapsed/1.68):1),round,elapsed);FX.update(dt);paint()
 requestAnimationFrame(loop)
}
$('load').hidden=true;loop(performance.now())
