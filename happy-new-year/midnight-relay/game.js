import {Pilot,cities,quota,fade,fuses,stops,gate,zero} from './flight.mjs'
import * as city from './city.js'
import {party,title,calendar,ribbon} from './celebration.js'
import {Relay,clamp,} from './route.mjs'
import * as W from './world.js'
const $=s=>document.getElementById(s),canvas=$('game'),c=canvas.getContext('2d',{alpha:false})
const pi=Math.PI, TAU=pi*2, gold='#ffd174',blue='#7beaff',mint='#67ffcd',pink='#ff7c91',white='#fff9eb',gray='#bdd4f4',night='#09132e',C=[gold,blue]
let drag,g=new Pilot(),w,h,u,r,sky,t=0,ready=false,paused=false,mute=false,prev=0,btns=[],music,msg='',until=0,accent=gold,last=0
const ac=new AudioContext(),gain=ac.createGain(),compressor=ac.createDynamicsCompressor(),clips={}
gain.connect(compressor);compressor.connect(ac.destination);gain.gain.value=.78
function sound(name,level,x=0,rate=1){
 let b=ac.createBufferSource(),vol=ac.createGain(),pan=ac.createStereoPanner()
 b.buffer=clips[name];b.playbackRate.value=rate;vol.gain.value=level;pan.pan.value=clamp(x,-1,1)
 b.connect(vol);vol.connect(pan);pan.connect(gain);b.start();return b
}
async function audio(){
 await Promise.all(['flight','bang','bell','wind','oops','barrage','tok','tick','crowd','finale'].map(async n=>{clips[n]=await ac.decodeAudioData(await (await fetch(W.file(n+'.wav'))).arrayBuffer())}))
}
function note(m,col=white,d=1.45){msg=m;until=t+d;accent=col}
function rect(x,y,a,b,rad,col,edge,l=1){
 c.beginPath();c.roundRect(x,y,a,b,rad);if(col){c.fillStyle=col;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=l;c.stroke()}
}
function line(ax,ay,bx,by,color,d=1){c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineWidth=d;c.strokeStyle=color;c.stroke()}
function dot(x,y,s,fill,stroke,d=1){c.beginPath();c.arc(x,y,s,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=d;c.strokeStyle=stroke;c.stroke()}}
function txt(s,x,y,size,color=white,align='center',face='sans-serif',weight=700){
 c.fillStyle=color;c.font=(face==='Ticket'?'':weight+' ')+size+'px '+face;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,align==="center"?(Math.abs(x)<4?326:Math.abs(x)<43?155:119):180)
}
function num(s,x,y,size,col=white,align='center'){txt(s,x,y,size,col,align,'Ticket')}
function hot(x,y,a,b,action){btns.push({x,y,a,b,action})}
function glint(x,y,size,col){
 c.fillStyle=col;c.beginPath()
 for(let j=0;j<8;j++){let k=size*(j%2?.23:1);c.lineTo(x+Math.cos(j*pi/4)*k,y+Math.sin(j*pi/4)*k)}
 c.fill()
}
function resize(){
 let ratio=Math.min(2,Math.max(1,2100/innerHeight),1700/innerWidth)
 w=innerWidth;h=innerHeight;r=ratio;u=Math.min(w/390,h/727)
 canvas.width=w*r;canvas.height=h*r;c.setTransform(r,0,0,r,0,0)
 W.resize(w,h,r)
 sky=document.createElement('canvas');sky.width=canvas.width;sky.height=canvas.height
 let s=sky.getContext('2d');s.scale(r,r)
 let grad=s.createLinearGradient(0,0,w*.4,h);[[0,'#0c0b27'],[.27,'#181538'],[.6,'#090f26'],[.95,'#050a1e']].forEach(([a,b])=>grad.addColorStop(a,b));s.fillStyle=grad;s.fillRect(0,0,w,h)
 for(let [x,y,sz,rgb]of [[.2,.38,.4,'59,65,158'],[.84,.34,.34,'136,48,128'],[.52,.67,.43,'16,80,146']]){
 let a=s.createRadialGradient(x*w,y*h,0,x*w,y*h,h*sz)
 a.addColorStop(0,'rgba('+rgb+',.54)');a.addColorStop(1,'rgba('+rgb+',0)');s.fillStyle=a;s.fillRect(0,0,w,h)
 }
 let seed=17,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<1400;i++){s.fillStyle=i%5?'#d8e6ff':'#ffe6ac';s.globalAlpha=rand()*.78;s.beginPath();s.arc(rand()*w,rand()*h,u*(rand()**4*1.05+.19),0,TAU);s.fill()}
}
function planeIcon(x,y,k,col){
 c.save();c.translate(x,y);c.scale(k,k);c.rotate(.72);c.fillStyle=col;c.beginPath()
 for(let [i,p] of [[0,-11],[2,-8],[2,-3],[10,3],[10,5],[2,2],[1,7],[4,10],[4,11],[0,10],[-4,11],[-4,10],[-1,7],[-2,2],[-10,5],[-10,3],[-2,-3],[-2,-8]])c.lineTo(i,p)
 c.fill();c.restore()
}
function button(x,y,type){
 dot(x,y,17,'#070d23ab','#dfefff55')
 if(type==='pause'){for(let i of [-1,1])rect(x+i*3.25-1.5,y-6,3,12,1.2,white)}
 else{c.beginPath();c.moveTo(x-9,y-3);c.lineTo(x-5,y-3);c.lineTo(x,y-7);c.lineTo(x,y+7);c.lineTo(x-5,y+3);c.lineTo(x-9,y+3);c.fillStyle=white;c.fill()
 if(mute){line(x+3,y-3,x+9,y+3,pink,2);line(x+9,y-3,x+3,y+3,pink,2)}
 else for(let r of [5,9]){c.beginPath();c.arc(x-1,y,r,-.74,.74);c.strokeStyle=white;c.lineWidth=1.6;c.stroke()}}
 hot(x-20,y-20,40,40,()=>type==='pause'?pause(true):toggle())
}
let globe=new Relay(),lastShow=0,lastCount=-1,keys=new Set(),motor,filter
function engine(){
 let b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),a=b.getChannelData(0),y=0
 for(let i=0;i<a.length;i++)a[i]=y=.85*y+.15*(Math.random()*2-1)
 let n=ac.createBufferSource();n.buffer=b;n.loop=true;filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=750
 motor=ac.createGain();motor.gain.value=.15;n.connect(filter);filter.connect(motor);motor.connect(gain);n.start()
}
function start(){
 ac.resume();g.play=true;music=sound('flight',.51);sound('tok',.5)
 if(!motor)engine()
 prev=performance.now()
}
function events(){
 if(g.play&&g.leg===1&&g.t<zero&&g.count===6&&g.note!==g.near){
  sound('bell',.31,0,.87+g.near*.14);g.note=g.near
 }
 if(g.play&&g.leg===2&&g.t<zero){
  let j=stops.findIndex(d=>d>g.depth),ok=j>=0&&gate(j,g.t)>=.67
  if(ok&&!g.green&&stops[j]-g.depth<1.48)sound('tick',.52,.23,1.54)
  g.green=ok
 }
 if(g.play && g.t>zero-3 && g.t<zero){
  const count=Math.ceil(zero-g.t)
  if(count!==lastCount){lastCount=count;sound('tick',.48,0,1.26-count*.11)}
 }
 for(let [kind,k,x] of g.events){
  switch(kind){
   case 'fuse':case 'star':case 'pass':
    city.pulse(g,t,kind,k)
    sound('bell',.45,kind==='fuse'?fuses[k]*.7:0,1.02+g.count*.081)
    sound(kind==='star'?'bang':'wind',.34,0,1.54)
    navigator.vibrate?.(12);note(kind==='fuse'?'Cable lit  +300':kind==='star'?'Star online  +400':'Gate clear  +600',mint,.79);break
   case 'lift':sound('wind',.68,0,1.07);break
   case 'city':drag=null;keys.clear();lastShow=0;until=0;sound('wind',.72,-.23,1.34);break
   case 'bump':city.pulse(g,t,kind,k);sound('oops',.54,0,.87);sound('bang',.49,0,.75);navigator.vibrate?.(65);note('Gate collision',pink,.9);break
   case 'miss':sound('tok',.32,0,.75);note('Cable missed',pink,.55);break
   case 'dock':sound('bell',.61,0,.76);break
   case 'zero':if(k){sound('barrage',.64);sound('crowd',.55);sound('bell',.56)}else sound('oops',.63);break
   case 'final':if(g.lit===3){sound('barrage',.68);W.salute(t)}break
   case 'end':sound(g.lit===3?'finale':'oops',.67);break
  }
 }
 g.events=[]
 if(motor){
  motor.gain.setTargetAtTime(g.done||!g.play||g.leg===2&&g.t>27?0:.23+.16*Math.abs(g.vy/22),ac.currentTime,.11)
  filter.frequency.setTargetAtTime(620+g.y*34+g.vy*13,ac.currentTime,.12)
 }
}
const H=()=>h/u
function toggle(){mute=!mute;gain.gain.value=mute?0:.78}
function pause(on){
 if(!g.play||g.done)return
 paused=on;drag=null;keys.clear();g.braking=g.dragging=false;on?ac.suspend():ac.resume();prev=performance.now();draw()
}
function retry(){
 music?.stop();if(motor)motor.gain.value=0
 g=new Pilot();paused=false;ac.resume();lastShow=until=0;prev=performance.now();drag=null;keys.clear();draw()
}
function action(x,y,s,a,col=gold){
 rect(x-a/2,y-25,a,50,25,col,'#fff4ba',1.3)
 txt(s,x,y,18,night)
}
function intro(){
 let Y=H()
 party(c,t,Y,w/u,'intro');title(c,t,Y);button(165,35,'mute')
 c.shadowColor='#01031b';c.shadowBlur=7;txt('SYDNEY   ✦   LONDON   ✦   NEW YORK',0,Y-182,16,gold)
 txt('Steer to light the bridge cables',0,Y-148,19)
 c.shadowBlur=0;action(0,Y-92,'Fly to Sydney  ✈',226)
 if(!window.iceFiles){
  txt('Switch to dispatch mode  ›',0,Y-33,14,gray)
  hot(-100,Y-56,200,46,()=>location.href='dispatch.html')
 }
}
function fadeEdge(y,d,strength){
 let f=c.createLinearGradient(0,y,0,y+d)
 f.addColorStop(0,'rgba(3,6,25,'+strength+')');f.addColorStop(1,'rgba(4,6,28,0)')
 c.fillStyle=f;c.fillRect(-w/u/2,y,w/u,d)
}
function flightHUD({top,ball,fog}){
 const i=g.leg,a=g.t,y=H(),success=g.won,remain=Math.ceil(zero-a)
 if(fog>0){c.fillStyle='rgba(192,216,255,'+fog+')';c.fillRect(-w/u/2,0,w/u,y)}
 fadeEdge(0,178,.93);fadeEdge(y,-160,.94)
 txt(cities[i]+'  /  NYE',-171,35,16,gold,'left')
 num('00 : '+String(Math.max(0,remain)).padStart(2,'0'),-171,69,33,remain<=4&&remain>0?pink:white,'left')
 txt(['Cables','Stars','Gates'][i],0,34,15,gray)
 num(g.count+' / '+quota[i],0,69,32,success?mint:gold)
 button(119,46,'mute');button(163,46,'pause')
 const n=[8,6,4][i]
 for(let j=0;j<n;j++)rect(-171+344*j/n,99,344/n-4,6,3,g.marks[j]?mint:g.marks[j]===false?pink:'#655582')
 if(a>=zero){
  c.save();c.globalAlpha=fade((a-zero)/.35)
  ribbon(c,y-118,128,39)
  txt(cities[i]+(success?'  ·  Happy 2027!':'  ·  '+['Too few cables','Too few stars',g.arrived?'Too many hits':'Too late'][i]),0,y-118,18)
  c.restore()
 }else{
  let info,color=white
  if(i===0){
   info='Brush gold cables with your wings'
   let j=g.marks.length
   if(j<n&&3.55+j*2.14-a<2.7){
    let side=fuses[j],x=side*132
    let on=g.x*side>4.2
    rect(x-39,y*.34-16,78,32,16,'#09122acb',on?mint:gold)
    txt(on?'On track':side<0?'◀ Left':'Right ▶',x,y*.34,15,on?mint:gold)
   }
   if(j===8)info=success?'Ready for the show':'Not enough cables lit'
  }
  if(i===1){
   info=g.count===6?'Spin for chimes!':'Turn a gold star to the top and wait'
   let x=top.x*w/u,ty=top.y*y-53
   const on=g.aligned&&!g.marks[g.near]
   ty=Math.max(147,ty)
   rect(x-55,ty-16,110,32,16,'#05132bef',on?mint:blue)
   txt(on?'Charging':g.count===6?'Ready':'Igniter ▼',x,ty,15,on?mint:blue)
   if(on)rect(x-42,ty+18,84*clamp(g.lock/.48),4,2,mint)
   if(g.count!==6)txt('↶     Drag left or right     ↷',0,y-161,15,gold)
  }
  if(i===2){
   const j=stops.findIndex(d=>d>g.depth)
   let clear=j<0||gate(j,a)>=.67
   const far=j>=0&&stops[j]-g.depth>1.02
   info=g.arrived?(success?'Ready for midnight!':'Too many hits'):a<2?'Hold to brake, release to drop':j<0?'Release to land':far?'Brake near each gate':clear?'Green! Let go':g.braking?'Wait for green':'Red! Hold to brake'
   color=far?white:clear?mint:'#ffadb2'
   if(!g.arrived){
    const x=ball.x*w/u
    rect(x-56,ball.y*y-78,112,30,14,'#090b20d9',g.braking?gold:blue)
    txt(g.braking?'Braking  ‖':a<2?'Get ready':'Dropping ▼',x,ball.y*y-63,14,g.braking?gold:blue)
   }
   if(a-g.impact<.42){c.globalAlpha=.5*(1-(a-g.impact)/.42);c.strokeStyle='#ff1248';c.lineWidth=31;c.strokeRect(-w/u/2,0,w/u,y);c.globalAlpha=1}
  }
  if(t<until){info=msg;color=accent}
  const size=Math.min(353,info.length*9+44)
  rect(-size/2,y-139,size,43,21,'#050d25ed',color+'67')
  txt(info,0,y-117,16,color)
 }
 txt('Lit  '+g.lit+' / 3',-169,y-48,15,mint,'left')
 num(String(g.score).padStart(5,'0'),169,y-49,26,gold,'right')
 txt(['Harbour Bridge','London Eye','Times Square'][i],0,y-48,15,gray)
}
function endHUD(){
 let success=g.lit===3
 party(c,t,H(),w/u,'final')
 ribbon(c,112,134,42);txt('HAPPY  NEW  YEAR',0,112,18)
 num('2027',0,H()*.4,92,gold)
 txt(success?'All three cities lit!':'Lit '+g.lit+' cities',0,H()*.4+74,24)
 button(164,36,'mute')
}
function overlay(){
 let y=H()*.5,success=g.lit===3
 c.fillStyle='#04091d9a';c.fillRect(-w/u/2,0,w/u,H())
 rect(-167,y-157,334,314,25,'#0a142ef7',gold)
 txt('✦    H A P P Y   N E W   Y E A R    ✦',0,y-120,13,gold)
 txt(paused?'Paused':success?'World Tour Clear':'Try Again',0,y-75,28,white)
 txt(paused?['Brush gold cables with your wings','Stop gold stars at the top','Hold to brake, release on green'][g.leg]:success?'3 cities   ·   '+g.score+' pts':'Lit '+g.lit+' / 3 cities',0,y-26,17,gold)
 txt(paused?['Light 5 cables','Light 4 stars','Clear 3 gates and land'][g.leg]:cities.map((v,i)=>v+(g.results[i]?' ✓':' ×')).join('    '),0,y+9,14,gray)
 action(0,y+75,paused?'Resume':'Fly again',210)
 hot(-105,y+47,210,55,()=>paused?pause(false):retry())
 if(paused){txt('Restart',0,y+128,14,gray);hot(-76,y+104,152,44,retry)}
}
function draw(){
 btns=[]
 const end=g.leg===2&&g.t>=28
 let view
 if(end){
  globe.t=83+g.t-28;globe.run=true;globe.finale=true;globe.wins=g.lit===3?24:0
  W.render(globe,t)
 }else{
  if(g.play&&g.t>=zero&&g.won&&g.t<27.08&&Math.floor((g.t-zero)/.54)>=lastShow){
   city.shoot(g,t,lastShow)
   sound(lastShow%4?'bang':'barrage',lastShow%4?.29:.39,lastShow%2?.58:-.58,.86+.08*(lastShow%4));lastShow++
  }
  view=city.render(g,t)
 }
 c.drawImage(sky,0,0,w,h);c.drawImage(W.view,0,0,w,h)
 c.save();c.translate(w/2,0);c.scale(u,u)
 if(!g.play){fadeEdge(0,240,.83);fadeEdge(H(),-321,1);intro()}
 else if(end){endHUD();c.fillStyle='rgba(192,216,255,'+(1-fade((g.t-28)/.82))+')';c.fillRect(-w/u/2,0,w/u,H())}
 else flightHUD(view)
 if(g.done||paused){btns=[];overlay()}
 c.restore()
}
function press(e){
 if(!ready)return
 const x=(e.clientX-w/2)/u,y=e.clientY/u
 const b=btns.find(b=>x>=b.x&&x<=b.x+b.a&&y>=b.y&&y<=b.y+b.b)
 if(b){b.action();return}
 if(paused||g.done)return
 if(!g.play)start()
 if(drag)return
 if(g.leg===1)g.dragging=true
 if(g.leg===2){g.braking=true;sound('tok',.42,0,.7)}
 drag={x,y,px:x,py:y,id:e.pointerId};canvas.setPointerCapture(e.pointerId)
}
canvas.onpointerdown=press
canvas.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 let x=(e.clientX-w/2)/u,y=e.clientY/u
 if(g.leg===0)g.move(g.tx+(x-drag.px)/8)
 if(g.leg===1){
  const cy=H()*.5,dy=cy-drag.py
  if(Math.abs(drag.y-cy)>179||Math.hypot(drag.px,dy)<48)g.turn((x-drag.px)/93)
  else {
   let a=Math.atan2(cy-y,x)-Math.atan2(dy,drag.px)
   g.turn(Math.atan2(Math.sin(a),Math.cos(a)))
  }
 }
 drag.px=x;drag.py=y
}
canvas.onpointercancel=canvas.onpointerup=e=>{if(drag?.id===e.pointerId){drag=null;g.braking=g.dragging=false}}
canvas.oncontextmenu=e=>e.preventDefault()
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.repeat)pause(!paused)
 else if(!paused&&ready){if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyS','KeyW','KeyD'].includes(e.code)){if(!g.play)start();keys.add(e.code)}}
})
addEventListener('keyup',e=>keys.delete(e.code))
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.play)pause(true)})
let prevEnd=0
function frame(now){
 requestAnimationFrame(frame)
 let dt=clamp((now-prev)/1000,0,.35);prev=now
 if(paused||g.done){if(g.done&&now-prevEnd<3600)draw();return}
 t+=dt
 let dir=(a,b)=>Number(keys.has('Arrow'+a)||keys.has('Key'+b))
 const dx=dir('Right','D')-dir('Left','A')
 if(dx&&g.leg===0)g.move(g.tx+dt*20*dx)
 if(g.leg===1&&dx)g.turn(dt*2.45*dx)
 if(g.leg===2)g.braking=!!drag||keys.has('Space')
 while(dt>0){let step=Math.min(1/120,dt);g.tick(step);dt-=step}
 if(g.done)prevEnd=now
 events();draw()
}
Promise.all([audio(),W.init().then(city.build),document.fonts.load('18px Ticket')]).then(()=>{
 addEventListener('resize',()=>{resize();draw()});resize();draw();ready=true;$('load').hidden=true
 requestAnimationFrame(frame)
}).catch(e=>{console.error(e);$('load').textContent='Could not load. Reload to retry.'})
