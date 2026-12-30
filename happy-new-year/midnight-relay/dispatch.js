import {party,title,calendar,ribbon} from './celebration.js'
import {Relay,clamp,goal,end} from './route.mjs'
import * as W from './world.js'
const $=s=>document.getElementById(s),canvas=$('game'),c=canvas.getContext('2d',{alpha:false})
const pi=Math.PI, TAU=pi*2, gold='#ffd174',blue='#7beaff',mint='#67ffcd',pink='#ff7c91',white='#fff9eb',gray='#bdd4f4',night='#09132e',C=[gold,blue]
let touch,celebration='',bonus=0;let g=new Relay(),w,h,u,r,sky,t=0,ready=false,paused=false,mute=false,prev=0,atlas=[],btns=[],hover=-1,music,msg='',until=0,accent=gold,last=0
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
function events(){
 let group=g.events.filter(e=>e.type==='midnight')
 for(let e of g.events){
 let {type,jet:p,city:a}=e,x=a?(W.project(a).x/w-.5)*1.4:0
 W.spectacle(type,a,t)
 switch(type){
 case 'start':music=sound('flight',.56);break
 case 'launch':sound('wind',.54,x,1.17);sound('tok',.44,x,1.53);navigator.vibrate?.(10);break
 case 'land':sound('bell',.46,x,1.4);break
 case 'wind':sound('tick',.38,p.id?.4:-.4,1.4);break
 case 'rush':sound('wind',.85,x,1.73);sound('bell',.57,x,2.15);note('Tailwind  +100',C[p.id],.91);break
 case 'early':sound('tok',.37);note(p.f<.31?'Wait for the glow':'Tailwind missed',pink,1);break
 case 'rocket':sound('wind',.87,x,1.75);note('Rocket to '+a.name,mint);break
 case 'twin':sound('crowd',.4);bonus=t+1.65;note('Twin launch  +500  ·  Rocket ready',mint,2.1);break
 case 'busy':note('Tap a glowing flight to boost',blue);break
 case 'miss':sound('oops',.37,x);note(a.name+' missed midnight',pink,1.5);break
 case 'midnight':celebration=group.map(y=>y.city.name).join(' · ');bonus=t+1.65;sound('bang',.49,x);sound('bell',.34,x,.91);note(group.map(y=>y.city.name).join(', ')+'  Happy 2027!',gold,1.85);break
 case 'final':if(g.won){sound('barrage',.69);sound('crowd',.5)}break
 case 'end':sound(g.won?'finale':'oops',.73);break
 }}
 g.events.length=0
}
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
function header(){
 if(!g.run){
 title(c,t,yy())
 button(164,36,'mute');return
 }
 txt('Cities lit',-174,32,12,gray,'left');if(g.won)txt('✓',-85,58,17,mint);num(g.wins+' / '+(g.won?24:goal),-174,60,30,gold,'left')
 txt(g.rocket&&!g.finale?'Rocket ×1':'Score',0,29,13,g.rocket&&!g.finale?mint:gold)
 num(String(g.points).padStart(6,'0'),0,60,30)
 button(119,45,'mute');button(163,45,'pause')
 let y=94;for(let k=0;k<24;k++){
 let a=g.towns[k]
 rect(-174+14.6*k,y,12,4,2,a.state==='lit'?gold:a.state==='miss'?'#ac4864':a.state==='armed'?mint:a.state==='air'?C[a.pilot]:'#343b5b')
 }
 if(g.finale){
 ribbon(c,137,124,39)
 txt('HAPPY  NEW  YEAR',0,136,17,'#fff4c6')
 return
 }
 const next=g.towns.find(a=>!a.closed)
 if(!next)return
 const city=g.towns.filter(a=>a.at===next.at).map(a=>a.name).join(' · ')
 const remain=Math.ceil(next.at-g.t),show=t<bonus
 let progress=clamp((t-(bonus-1.65))/.36)
 y=134
 c.save();c.translate(0,y)
 const phase=show?progress:0
 rect(-134,-25,268,50,14,show?'#620e2fee':'#160e26f0',show?'#ffeb92':'#ecaf6faf',1.3)
 c.save();c.translate(-82,0);c.scale(1,Math.max(.02,Math.abs(1-phase*2)))
 calendar(c,phase>.5?2027:2026,-2);c.restore()
 line(-34,-16,-34,16,'#fcca7c99')
 if(show){
  txt(celebration+'  00:00',48,-10,12,'#fff2a0')
  txt('Happy 2027!',48,9,18,white)
 }else{
  txt(city+' · NYE',48,-10,12.5,'#ffe5bd')
  num('00 : '+String(remain).padStart(2,'0'),48,9,23,remain<=3?'#ff8080':white)
  if(remain<=3){
   let pulse=1-(next.at-g.t)%1
   line(-20,22,116,22,'#f7ce8244',2);line(-20,22,-20+136*pulse,22,gold,2)
  }
 }
 c.restore()
}

const yy=()=>h/u
function pin(a){let v=W.project(a);return {x:(v.x-w/2)/u,y:v.y/u,z:v.z}}
function labels(){
 let H=yy();atlas=[]
 if(g.finale)return
 const avail=g.free,limit=H-200
 const list=g.towns.filter(a=>a.open<=g.t&&!a.closed)
 for(let a of g.towns.filter(a=>a.closed)){
 let v=pin(a);if(v.z<1.23)continue
 if(a.state==='lit'){dot(v.x,v.y,6,'#ffad2f55');glint(v.x,v.y,5,gold)}
 else{line(v.x-3,v.y-3,v.x+3,v.y+3,pink,2);line(v.x+3,v.y-3,v.x-3,v.y+3,pink,2)}
 }
 for(let a of list){
 let v=pin(a),idle=a.state==='idle',armed=a.state==='armed',air=a.state==='air'||a.state==='express',left=a.at-g.t
 let danger=left<3&&!armed
 let color=armed?mint:air?(C[a.pilot]||mint):danger?pink:gold
 let bw=a.name.length>3?110:96,bh=idle&&g.run?50:34
 let px=clamp(v.x,-182,182),py=clamp(v.y,167,limit)
 let best=Infinity,x,y
 for(let dx of [0,-44,44,-82,82,-124,124])for(let dy of [-42,42,-81,81,0,-124,124]){
 let nx=clamp(px+dx,-187+bw/2,187-bw/2),ny=clamp(py+dy,176+bh/2,limit-bh/2)
 let score=Math.hypot(nx-px,ny-py)+Math.abs(dx)*.12+(dy>0?1:0)
 for(let b of atlas)if(Math.abs(b.x-nx)<(bw+b.bw)/2+4&&Math.abs(b.y-ny)<(bh+b.bh)/2+5)score+=2000
 for(let z of list){let q=pin(z);if(Math.abs(q.x-nx)<bw/2+5&&Math.abs(q.y-ny)<bh/2+6)score+=82}
 if(score<best){best=score;x=nx;y=ny}
 }
 if(!g.run){x=px;y=py+45;bw=150;bh=44}
 atlas.push({a,x,y,bw,bh,px,py,idle,armed,air,color,left})
 }
 for(let {x,y,px,py,idle,color} of atlas){
 line(x,y,px,py,color+'d0',1.3)
 if(idle){let k=(t*1.2)%1;c.globalAlpha=1-k;dot(px,py,9+k*15,null,color,2);c.globalAlpha=1}
 dot(px,py,7,night,color,1.4);dot(px,py,3.8,color)
 }
 for(let {a,x,y,bw,bh,px,py,idle,armed,air,color,left} of atlas){
 let leftX=x-bw/2,top=y-bh/2
 c.shadowBlur=11;c.shadowColor='#020515'
 rect(leftX,top,bw,bh,12,!g.run?gold:idle?'#101935f7':'#091527e9',color,idle?1.8:1)
 c.shadowBlur=0
 if(!g.run){planeIcon(x-55,y,.8,night);txt('Fly to Sydney',x+11,y,17,night)}
 else if(idle){
 txt(a.name,x-12,y-8,a.name.length>2?14:15,white)
 num(Math.ceil(left)+'s',x+bw/2-7,y-8,16,color,'right')
 if(g.planes.every(p=>!p.to)){
 for(let p of g.planes){
 let d=g.cost(p,a),mx=x+(p.id?.245:-.245)*bw
 if(p===avail)rect(mx-20,y+3,40,17,6,C[p.id]+'31',C[p.id]+'bb')
 txt((p.id?'B':'G')+d.toFixed(1)+'s',mx,y+11.5,10.9,d>left?pink:C[p.id])
 }
 }else{
 let eta=avail?g.cost(avail,a):0
 txt(avail?avail.name+' '+eta.toFixed(1)+'s':g.rocket&&left>=1?'Rocket 1s':'Busy',x,y+11,11.6,avail?(eta>left?pink:C[avail.id]):g.rocket?mint:gray)
 }
 }else txt(a.name+(armed?' ✓':a.state==='express'?' ↑':' ✈'),x,y,14,color)
 if(idle){hot(leftX-1,top-2,bw+2,bh+4,()=>g.send(a.i));hot(px-14,py-14,28,28,()=>g.send(a.i))}
 }
}
function tickets(){
 let H=yy(),Y=H-137
 if(!g.run){
 txt('Deliver fireworks by midnight',0,Y-3,20,white)
 txt('Light 16 of 24 cities',0,Y+30,14,gold)
 for(let j=0;j<2;j++){
 let x=j?83:-83
 rect(x-77,Y+57,154,40,20,'#121d3fce',C[j]+'64')
 planeIcon(x-55,Y+77,.85,C[j]);txt(g.planes[j].name+'  ·  '+g.planes[j].at.name,x+12,Y+78,14,C[j])
 }
 return
 }
 let free=g.free
 let info=free?g.t<6?'Tap a city before its time runs out':'Pick a plane, then a city':'Tap a glowing flight to boost'
 if(g.planes.some(p=>p.to&&!p.used&&p.f>=.31&&p.f<=.7))info='Tap the glow to boost'
 if(!g.pending().length&&!g.planes.some(p=>p.to))info='Ready for midnight!'
 if(g.t<6&&g.planes[0].to&&!g.planes[0].used&&g.planes[0].f<.31)info='Tap the glowing ticket to boost'
 if(!free&&g.rocket&&g.pending().length)info='Tap a city to launch a rocket'
 if(g.finale)info=g.won?'One sky, one New Year':'Lit '+g.wins+' cities'
 txt(t<until&&!g.finale?msg:info,0,Y-22,16,t<until&&!g.finale?accent:white)
 if(g.finale)return
 for(let p of g.planes){
 let id=p.id,x=id?6:-180,y=Y,k=C[id],a=p.to,b=a&&!p.used&&p.f>=.31&&p.f<=.7,sel=free===p
 let on=b||sel
 if(b){c.shadowColor=k;c.shadowBlur=14}
 rect(x,y,174,103,16,b?k:sel?(id?'#123653':'#34253b'):'#0e1834f5',on?k:'#455478',on?1.8:1)
 c.shadowBlur=0
 planeIcon(x+20,y+21,.86,b?night:k);txt(p.name,x+37,y+21,14,b?night:k,'left')
 let to=a?a.name:p.at.name
 txt(a?'To '+to:to,x+13,y+50,17,b?night:white,'left')
 if(a)num(((1-p.f)*p.cost/p.speed).toFixed(1)+'s',x+159,y+48,18,b?night:white,'right')
 let state=b?'Boost':a?p.used?p.speed>1?'Boosting':'In flight':p.f>.7?'Landing':'In flight':sel?'Active':'Pick'
 txt(state,x+160,y+21,13,b?night:k,'right')
 if(a){
 rect(x+14,y+77,145,7,3.5,b?'#0003':'#374465')
 if(!p.used)rect(x+14+145*.31,y+77,145*.39,7,3.5,b?'#fff9':'#79afc8')
 rect(x+14,y+77,Math.max(2,p.f*145),7,3.5,b?night:k)
 dot(x+14+p.f*145,y+80.5,5,white,night)
 }else{
 line(x+13,y+69,x+161,y+69,k+'50')
 txt(sel?'Tap a city':'Ready',x+13,y+84,13,sel?k:gray,'left')
 }
 hot(x,y,174,103,()=>g.pick(id))
 }
}
function overlay(){
 c.fillStyle='#04081c99';c.fillRect(-w/u/2,0,w/u,yy())
 let y=yy()/2
 rect(-165,y-168,330,338,26,'#0e1934f8','#f5d28d8a')
 txt('H A P P Y   N E W   Y E A R    ✦    2 0 2 7',0,y-129,12,gold)
 txt(paused?'Paused':g.won?g.wins===24?'World Tour Clear':'Happy 2027!':'Too Late',0,y-82,34,white)
 txt(paused?'Pick a plane, then a city':g.won?'Lit '+g.wins+' cities':'Need '+(goal-g.wins)+' more cities',0,y-29,18,gold)
 txt(paused?'Tap a glowing ticket to boost':('Streak '+g.best+'  ·  Boosts '+g.boosts+' '),0,y+5,14,gray)
 txt(paused?'Each city has its own midnight':'Twins '+g.pairs+'  ·  Points '+g.points,0,y+34,15,gray)
 rect(-119,y+66,238,51,25,gold);txt(paused?'Resume':'Fly again',0,y+91,19,night)
 hot(-119,y+66,238,51,()=>paused?pause(false):retry())
 if(paused){txt('Restart',0,y+143,14,gray);hot(-80,y+121,160,44,retry)}
}
function draw(){
 W.render(g,t);btns=[]
 c.drawImage(sky,0,0,w,h);c.drawImage(W.view,0,0,w,h)
 c.save();c.translate(w/2,0);c.scale(u,u)
 party(c,t,yy(),w/u,g.finale?'final':g.run?'flight':'intro');header();labels();tickets()
 if(g.finale){
 c.shadowColor='#170622';c.shadowBlur=16
 let fill=c.createLinearGradient(0,yy()*.44-43,0,yy()*.44+45);fill.addColorStop(0,'#fff8c3');fill.addColorStop(1,'#ffad34')
 num('2027',0,yy()*.44,96,fill)
 txt(g.won?'Happy 2027!':'Midnight',0,yy()*.44+77,27,white)
 c.shadowBlur=0
 }
 if(touch&&t-touch.at<.4&&!paused){
 let k=(t-touch.at)/.4;c.globalAlpha=.88*(1-k)
 dot(touch.x,touch.y,10+23*k,'#ffdf8922',white,1.8);c.globalAlpha=1
 }
 if(g.done||paused){btns=[];overlay()}
 c.restore()
}
function toggle(){mute=!mute;gain.gain.value=mute?0:.78}
function pause(on){if(g.done)return;paused=on;if(on)ac.suspend();else ac.resume();prev=performance.now();draw()}
function retry(){music?.stop();paused=false;ac.resume();g=new Relay();prev=performance.now();touch=null;until=bonus=0;draw()}
function tap(x,y){
 if(!ready)return
 let b=btns.slice().reverse().find(b=>x>=b.x&&x<=b.x+b.a&&y>=b.y&&y<=b.y+b.b)
 if(!b)return
 touch={x,y,at:t}
 if(ac.state!=='running')ac.resume()
 b.action();events();draw()
}
canvas.onpointerdown=e=>{e.preventDefault();tap((e.clientX-w/2)/u,e.clientY/u)}
canvas.oncontextmenu=e=>e.preventDefault()
addEventListener('keydown',e=>{if(!ready||e.repeat)return
 if(e.key==='Escape')pause(!paused)
 else if(!paused&&['1','2'].includes(e.key))g.pick(+e.key-1)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g.run)pause(true)})
let prevEnd=0
function frame(now){
 requestAnimationFrame(frame)
 let dt=clamp((now-prev)/1000,0,.35);prev=now
 if(paused||g.done){if(g.done&&now-prevEnd<3400)draw();return}
 t+=dt
 while(dt>0){let step=Math.min(1/120,dt);g.tick(step);dt-=step}
 if(g.done)prevEnd=now
 events();draw()
}
Promise.all([audio(),W.init(),document.fonts.load('18px Ticket')]).then(()=>{
 addEventListener('resize',()=>{resize();draw()});resize();draw();ready=true;$('load').hidden=true
 requestAnimationFrame(frame)
}).catch(e=>{console.error(e);$('load').textContent='Loading failed. Please refresh.'})
