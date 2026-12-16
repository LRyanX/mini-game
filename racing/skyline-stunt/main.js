import C from './config.js?v=en-release'
import {road,clamp} from './track.js'
import {jumps, stuntGoal, stuntRoad} from './stunt-course.js'
import {stuntRace} from './stunt-race.js'
import {arena, arenaPoint, arenaScale, dashCost, derbyRace, knockoutGoal, obstacles, repairBays} from './derby-race.js?v=en-release'
import {ringShortcuts, shortcutGateSpeed} from './ring-shortcuts.js'
import {launchWindow, monzaBrakePoint, race, shiftBand} from './drive.js?v=en-release'
import {driftClipGoal, driftZones, rainDamageLimit, serviceLanes, serviceSpeed, shiftGoal} from './race-formats.js'
import {world} from './view.js?v=en-release'
import {motor} from './audio.js?v=en-release'
import {english, choose, eventText, copy} from './locale.js?v=en-release'
import {lessonCaptions, lessonDuration, lessonInput, stageLesson} from './mobile-lesson.js?v=drift-control'
import {raceVibration} from './haptics.js?v=en-release'
const $=s=>document.querySelector(s),m=C.mode,L=C.length,stunt=Boolean(C.stunt),derby=Boolean(C.derby),
 at=derby?arenaPoint:stunt?stuntRoad(L):road(C),audio=motor(C),round=Math.round
const ring=Boolean(C.shortcuts),forks=ring?ringShortcuts(at):[]
const words=copy[m]
const controlHint=choose(C.hint,words.controls)
document.documentElement.lang=choose('zh-CN','en')
document.title=choose(C.title,C.en)
const surface=$('main'),ctx=$('#overlay').getContext('2d')
surface.style.setProperty('--c',C.color)
surface.classList.toggle('derby',derby)
const derbyTrail=derby?document.createElement('span'):null
if(derbyTrail){
 derbyTrail.id='derbyDamageTrail';$('#tach').prepend(derbyTrail)
}
$('#model').textContent=C.model;$('#name').textContent=choose(C.title,C.en);$('#hint').textContent=controlHint
$('#brand').textContent=C.en;$('#subtitle').textContent=C.model
$('#goal').textContent=derby?choose('在场赛车','Cars alive'):choose(C.mission,words.goal)
$('#stage').textContent=derby?choose('剩余时间','Time left'):(L/1000).toFixed(2)+' KM'
const soundIcon=on=>$('#sound').innerHTML='<svg width="20" height="20" fill="none" stroke="white" viewBox="0 0 24 24" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(on?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6l-6 6')+'"/></svg>'
soundIcon(true)
let viewChoice=false;let show,sim,r,paused=false,msg='',until=0,best=0,stamp=0,ended=0
const pointers = new Map()
const keys = new Set()
let keyboardWheel=0
const steering = $('#steering')
const brakeButton = $('#brake')
const driftButton = $('#handbrake')
const shiftButton = $('#shift')
const boostButton = $('#boost')
const pedals=[...$('#pedal-row').children]
const fanRadius=2.24
const fanOffsets=[[],[45],[21,69],[13,45,77]].map(angles=>angles.map(angle=>{
 const radians=angle*Math.PI/180
 return [Math.cos(radians)*fanRadius-.5,Math.sin(radians)*fanRadius-.5]
}))
let lastFan=''
const formatProgress=$('#formatProgress')
const deltaText=delta=>(delta<0?'−':'+')+Math.abs(delta).toFixed(2)+'s'
const bestKey=C.slug+(derby?'-impact-arena':stunt||ring||m===4?'-canyon-air':'-race-formats')
const vibration=raceVibration(navigator,document,window)
const vibrationButton=$('#vibration')
const damageReadout=$('#damageReadout')
// Scale the displayed steering lock independently of the smaller front-wheel angle.
const wheelLock=105*Math.PI/180
const inLesson = m===0 && new URLSearchParams(location.search).get('demo')==='mobile'
const keyboardGuide=$('#desktopKeys')
const desktopPointer=matchMedia('(hover: hover) and (pointer: fine)')
function showDesktopKeys(visible){
 if(inLesson)return
 keyboardGuide.hidden=!visible
 if(visible)$('#pause').dataset.key='Esc'
 else delete $('#pause').dataset.key
}
if(!inLesson){
 const shortcuts=[['← / →',choose('转向','Steer')]]
 if(m===4)shortcuts.push(['Enter',choose('起步 / 升挡','Launch / Shift')])
 else if(stunt)shortcuts.push(['↓',choose('刹车 / 稳姿','Brake / Level')],['E',choose('助推 / 空翻','Boost / Flip')])
 else if(derby)shortcuts.push(['↓',choose('刹车','Brake')],['E',choose('冲撞','Ram')])
 else shortcuts.push(['↓',choose('刹车','Brake')],['Space',choose('漂移','Drift')])
 if(m===4)shortcuts.push(['↓',choose('刹车','Brake')],['Shift',choose('漂移','Drift')])
 if(m===0)shortcuts.push(['E',choose('超车','Boost')])
 shortcuts.push(['R',choose('重开','Restart')])
 for(const [key,action] of shortcuts){
  const item=document.createElement('span')
  const label=document.createElement('kbd')
  label.textContent=key
  item.append(label,document.createTextNode(action))
  keyboardGuide.append(item)
 }
 showDesktopKeys(desktopPointer.matches)
 desktopPointer.addEventListener('change',()=>showDesktopKeys(desktopPointer.matches))
}
const lessonPanel=$('#lesson')
const lessonActions=$('#lessonActions')
const lessonCaption=$('#lessonCaption')
const lessonWatch=$('#lessonWatch')
let lessonActive=false, lessonFinished=false, lessonStage=-1
if(inLesson){
 surface.classList.add('mobile-preview')
 $('#lessonDrive').href=english?'./':'?lang=zh'
 $('#lessonDrive').textContent=choose('自己驾驶','Drive it myself')
 lessonWatch.textContent=choose('播放手机演示','Play phone demonstration')
 lessonCaption.textContent=choose('手机双指演示 · 铃鹿一号弯','Two-thumb phone demo · Suzuka Turn 1')
}
let displayAngle=0
const moment=$('#raceMoment')
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
let momentUntil=0, momentAnimation, wasOnTrack=false, shiftWasReady=false, addedMonzaBend=false
brakeButton.hidden = m===4
driftButton.hidden = m===4||stunt||derby
boostButton.hidden = m!==0&&!stunt&&!derby
shiftButton.hidden = m!==4
brakeButton.textContent=choose('刹车','Brake')
if(m===4)brakeButton.setAttribute('aria-label',choose('刹车，按住向上推切换手刹','Brake. Hold and slide up for the handbrake.'))
driftButton.textContent=choose('手刹','Drift')
function showVibrationEnabled(){
 vibrationButton.textContent=choose('振动','Vibration')+(vibration.enabled?choose(' 开',' on'):choose(' 关',' off'))
}
vibrationButton.hidden=!vibration.supported
showVibrationEnabled()
vibrationButton.onclick=()=>{vibration.toggle();showVibrationEnabled()}
$('#resume').textContent=choose('继续驾驶','Resume')
$('#retry').textContent=choose('重新挑战','Retry')
$('#camera').ariaLabel=choose('切换追车和车头视角','Switch camera')
$('#pause').ariaLabel=choose('暂停','Pause')
$('#sound').ariaLabel=choose('声音','Mute or unmute audio')
steering.ariaLabel=choose('沿方向盘轮缘旋转','Rotate the steering wheel by its rim')
$('#controls').ariaLabel=choose('驾驶操控','Driving controls')
$('#credits').textContent=choose('素材署名 ↗','Asset credits ↗')
$('#loadingText').textContent=derby?choose('正在准备竞技场','Loading arena'):choose('正在准备赛道','Loading track')
const changeLanguage=$('#language')
changeLanguage.hidden=english
$('#desktopKeys').ariaLabel=choose('键盘操作','Keyboard controls')

steering.hidden = m===4

try{best=Number(localStorage.getItem(bestKey)||0)}catch{}
function raceMoment(text, tone, duration=950){
 if(inLesson)return
 moment.firstElementChild.textContent=text
 moment.dataset.tone=tone
 moment.hidden=false
 momentUntil=performance.now()+duration
 momentAnimation?.cancel()
 if(!reduceMotion)momentAnimation=moment.animate([
  {opacity:.25,transform:'translateX(-12px)'},
  {opacity:1,transform:'translateX(0)'},
 ],{duration:190,easing:'cubic-bezier(.2,.75,.3,1)'})
 moment.classList.remove('pop')
 requestAnimationFrame(()=>moment.classList.add('pop'))
}
function fx(text,type,strength,pan){
 audio.effect(type,strength,pan)
 if(!inLesson)vibration.emit(type,strength)
 if(type==='boost'){
  raceMoment(derby?eventText(text):choose('切出超车 · 加速释放','DRAFT BOOST'), 'boost')
 }else if(type==='derby-wreck'||type==='derby-repair'||type==='derby-hit'){
  const label=type==='derby-repair'?choose('维修 +','REPAIR +')+round(r.lastRepair?.amount??0)
   :text?eventText(text):choose('冲撞命中','RAM HIT')
  raceMoment(label,type==='derby-repair'?'heat':'finish',type==='derby-wreck'?1510:type==='derby-repair'?1120:670)
 }else if(type==='derby-dry'){
  msg=eventText(text);until=performance.now()+620
 }else if(type==='drift-start'){
  raceMoment(choose('开始漂移','DRIFT'), 'drift',520)
 }else if(type==='drift-exit'){
  if(m!==3)raceMoment(choose('漂移出弯加速','DRIFT EXIT BOOST'), 'boost',630)
 }else if(type==='split'){
  raceMoment(choose('计时段 ','Sector ')+r.splits.length+'　'+deltaText(r.splits.at(-1)), 'apex')
 }else if(type==='service'){
  raceMoment(eventText(text),'heat')
 }else if(type==='route-enter'||type==='route-clear'){
  raceMoment(eventText(text),type==='route-enter'?'drift':'heat',1300)
 }else if(type.startsWith('stunt-')){
  raceMoment(eventText(text),type==='stunt-crash'?'finish':type==='stunt-score'?'heat':'boost',
    type==='stunt-crash'?1480:1050)
 }else if(type==='bank'&&m===0){
  raceMoment(eventText(text),'boost')
 }else if(type==='bank'&&m===3){
  raceMoment(eventText(text),'drift',1150)
 }else if(type==='launch'&&strength===1){
  raceMoment(choose('漂亮起步','CLEAN LAUNCH'),'heat')
 }else if(type==='shift'&&m===4&&strength===1){
  raceMoment(choose('完美升挡','PERFECT SHIFT'),'heat',660)
 }else if(type==='win'||type==='lose'){
  raceMoment(derby?(r.outcome==='score'?choose('击毁领先','KNOCKOUT LEADER'):r.win?choose('最后一辆','LAST CAR STANDING'):choose('对决结束','DERBY OVER'))
   :r.timedOut?choose('时间到','TIME LIMIT'):choose('冲过终点','FINISH LINE'),'finish',1200)
 }else if(text){
  msg=eventText(text);until=performance.now()+1010
 }
}
function clearInput(){
 pointers.clear();keys.clear();keyboardWheel=0
 sim?.controls(0,0)
 sim?.pedal('cancel')
 sim?.warm(false)
}
function reset(){
 sim=derby?derbyRace(fx):stunt?stuntRace(C,at,fx):race(C,at,fx);r=sim.r;r.bonnet=viewChoice;ended=0;displayAngle=0;clearInput();applyInput();audio.reset();paused=false;until=0
 momentUntil=0;moment.hidden=true;wasOnTrack=false;shiftWasReady=false;addedMonzaBend=false
 vibration.stop()
 $('#card').classList.remove('show-result')
 $('#modal').hidden=true;$('#intro').hidden=false
}
function verdict(){
 const pointsMode=m===3&&!ring&&!derby
 let old=best,score=pointsMode?round(r.points):+r.time.toFixed(3)
 if(r.win&&(!old||(pointsMode?score>old:score<old))){
 best=score;try{localStorage.setItem(bestKey,score)}catch{}
 }
 paused=true;clearInput();applyInput();vibration.stop()
 if(derby){
  const title=r.outcome==='score'?choose('击毁领先，夺冠','Won on knockouts'):r.win?choose('最后一辆，夺冠','Last car standing')
   :r.outcome==='wreck'?choose('你的赛车已报废','Your car was wrecked')
   :r.knockouts<knockoutGoal?choose('击毁数未达标','Knockout target missed'):choose('击毁数未领先','Rival leads in knockouts')
  $('#verdict').textContent=title
  $('#stats').textContent=choose('击毁 ','Wrecked ')+r.knockouts+choose(' 辆 · 耐久 ',' · Integrity ')+round(r.hp)+'%\n'
   +choose('用时 ','Time ')+r.time.toFixed(1)+'s'
   +(r.win?'\n'+choose('最佳成绩 ','Personal best ')+best.toFixed(1)+'s':'\n'+words.tip)
  moment.hidden=true;$('#card').classList.add('show-result')
  $('#resume').hidden=true;$('#modal').hidden=false
  return
 }
 const titles=['夺得冠军','击败幽灵车','雨夜挑战完成','漂移大师','率先冲线']
 const losses=[r.boostPasses===0?'缺少加速超车':'第 '+r.rank+' 名',r.splits.filter(d=>d<0).length<2?'计时段未达标':'总时间落后',
  !r.fittedWet?'没有换上雨胎':r.damageLoad>=rainDamageLimit?'车损超限':'超出时限',r.clips<driftClipGoal?'弯外评分区未达标':'漂移积分不足',
  r.cleanShifts<shiftGoal?'绿区升挡未达标':'惜败对手']
 const lossEn=[r.boostPasses===0?'Boost pass missing':words.lose(r.rank),r.splits.filter(d=>d<0).length<2?'Sector target missed':'Ghost won overall',
  !r.fittedWet?'Wet tyres not fitted':r.damageLoad>=rainDamageLimit?'Damage limit exceeded':'Time target missed',r.clips<driftClipGoal?'Outside clips missing':'Drift score missed',
  r.cleanShifts<shiftGoal?'Clean shifts missing':'Rival won']
 $('#verdict').textContent=r.timedOut?choose('比赛用时到上限','Time limit reached')
  :stunt?choose(r.win?'特技挑战完成':'特技落地不足',r.win?'Stunt challenge complete':'More stunt landings needed')
  :ring?choose(r.win?'抢时成功':r.shortcuts===0?'缺少干净的近道通过':'超出时限',
   r.win?'Shortcut run won':r.shortcuts===0?'Clean shortcut missing':'Time target missed')
  :r.win?choose(titles[m],words.win):choose(losses[m],lossEn[m])
 const details=[
  choose('加速超车 '+r.boostPasses+' 次',r.boostPasses+' boost passes'),
  choose('分段差距 ','Sector deltas ')+r.splits.map(deltaText).join(' / '),
  choose('换胎 '+r.changes+' 次 · 限时 '+C.goal+' 秒',r.changes+' tyre changes · '+C.goal+'s limit'),
  round(r.points)+' / '+C.goal+choose(' 分 · 擦线 ',' pts · Outside clips ')+r.clips+' / '+driftClipGoal,
  choose('绿区升挡 ','Clean shifts ')+r.cleanShifts+' / '+shiftGoal,
 ]
 const tips=['先在前车身后蓄力，切到空位再按超车。','在坡顶或急弯前提早刹车，用下一计时段追回差距。','进入右侧蓝灯带，把车速降到 97 km/h 以下再换雨胎。','从弯外起漂，沿金色评分区贴线一小段，松手结分。','按住油门，转速条进入绿区时升挡。入弯前松油门。']
 const personal=best?choose('最佳成绩  ','Personal best  ')+best+(pointsMode?choose(' 分',' pts'):choose(' 秒',' s')):''
 const detail=stunt?choose('特技落地 ','Stunt landings ')+r.stunts+'/'+stuntGoal+' · '+choose('救援复位 ','Recoveries ')+r.crashes
  :ring?choose('干净通过近道 ','Clean shortcuts ')+r.shortcuts+' / '+forks.length:details[m]
 $('#stats').textContent=detail+'  ·  '+r.time.toFixed(3)+choose(' 秒',' s')+'\n'+(r.damageLoad>.08?choose('车损 ','Damage ')+round(r.damageLoad*100)+'%\n':'')+(r.win?'':(stunt||ring||m===4?words.tip:choose(tips[m],words.tip))+'\n')+personal
 moment.hidden=true;$('#card').classList.add('show-result')
 $('#resume').hidden=true;$('#modal').hidden=false
}
function pause(){
 if(inLesson&&lessonActive){ finishLesson(false);return }
 if(!show||r.done||paused)return
 paused=true;clearInput();applyInput();vibration.stop()
 $('#resume').hidden=false;$('#verdict').textContent=choose('已暂停','Paused');$('#stats').textContent=controlHint;$('#modal').hidden=false;audio.update(r,false,true)
}
$('#camera').hidden=m===3||m===4||stunt
$('#camera').onclick=()=>{
 if(!show||paused)return
 viewChoice=!viewChoice;r.bonnet=viewChoice
 $('#camera').style.background=viewChoice?'#087a91':''
 fx(viewChoice?'车头视角':'追车视角',0)
}
$('#pause').onclick=pause
$('#sound').onclick=()=>{audio.start();soundIcon(audio.toggle())}
function resumeRace(){
 audio.start();paused=false;$('#modal').hidden=true
 surface.focus({preventScroll:true})
}
function restartRace(){
 audio.start();reset()
 surface.focus({preventScroll:true})
}
$('#resume').onclick=resumeRace
$('#retry').onclick=restartRace
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function keyboardAxis(){
 return Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'))
}
function updateKeyboardDirection(dt){
 const axis=keyboardAxis()
 const rate=axis===0 ? 10.0 : Math.sign(keyboardWheel)!==axis ? 6.1 : m===4&&r.s<monzaBrakePoint?2.05:3.6
 const next=keyboardWheel+clamp(axis-keyboardWheel,-rate*dt,rate*dt)
 if(next!==keyboardWheel){keyboardWheel=next;applyInput()}
}
function applyInput(){
 let wheel=keyboardWheel
 let brake=Number(keys.has('ArrowDown')||keys.has('KeyS'))
 let drift=(m!==4&&keys.has('Space'))||keys.has('ShiftLeft')||keys.has('ShiftRight')
 let slidingBrake=false
 let auxiliary=(stunt||derby)&&keys.has('KeyE')
 for(const input of pointers.values()){
  if(input.kind==='wheel')wheel=input.angle/wheelLock
  if(input.kind==='brake'){
   if(input.handbrake){slidingBrake=true;drift=true}
   else brake=Math.max(brake,input.pressure??1)
  }
  if(input.kind==='drift')drift=true
  if((stunt||derby)&&input.kind==='boost')auxiliary=true
 }
 sim.controls(wheel,brake,drift,0,auxiliary)
 steering.classList.toggle('active',Math.abs(wheel)>.03||[...pointers.values()].some(input=>input.kind==='wheel'))
 brakeButton.classList.toggle('active',brake>.15||slidingBrake)
 brakeButton.classList.toggle('drift-active',slidingBrake)
 driftButton.classList.toggle('active',drift)
 if(stunt||derby)boostButton.classList.toggle('active',auxiliary)
}
function wheelBearing(e, centerX, centerY, radius){
 const x=e.clientX-centerX,y=e.clientY-centerY
 return Math.hypot(x,y)<radius*.29 ? null : Math.atan2(x,-y)
}
function beginControl(e){
 if(inLesson||!show||paused||r.done||e.button>0||e.target.closest('a,#modal,#load'))return
 const button=e.target.closest('#pedal-row button')
 if(e.target.closest('button')&&!button)return
 let kind=button?.id ?? (e.target.closest('#steering')?'wheel':'scene')
 if(kind==='handbrake')kind='drift'
 if(kind==='wheel' && [...pointers.values()].some(control=>control.kind==='wheel'))return
 const input={kind}
 if(m===4&&kind==='brake')input.startY=e.clientY
 if(kind==='wheel'){
  const b=steering.getBoundingClientRect()
  input.cx=b.left+b.width/2;input.cy=b.top+b.height/2;input.radius=b.width/2
  input.bearing=wheelBearing(e,input.cx,input.cy,input.radius)
  input.angle=clamp(displayAngle,-wheelLock,wheelLock)
 }
 if(e.pointerType==='mouse')surface.focus({preventScroll:true})
 if(kind==='scene'&&m===4)return
 audio.start()
 surface.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,input)
 if(kind==='shift')sim.pedal(r.run?'shift':'press')
 else if(kind==='boost'&&!stunt&&!derby)sim.boost()
 else sim.begin()
 applyInput()
}
function moveControl(e){
 const input=pointers.get(e.pointerId)
 if(input?.kind==='brake'&&input.startY!==undefined){
  const rise=input.startY-e.clientY
  const handbrake=r.s>=monzaBrakePoint-50&&rise>=(input.handbrake?8:19)
  if(handbrake!==Boolean(input.handbrake)){
   input.handbrake=handbrake
   applyInput()
  }
  return
 }
 if(input?.kind!=='wheel')return
 const current=wheelBearing(e,input.cx,input.cy,input.radius)
 if(current!==null&&input.bearing!==null){
  let delta=current-input.bearing
  delta=Math.atan2(Math.sin(delta),Math.cos(delta))
  input.angle=clamp(input.angle+delta,-wheelLock,wheelLock)
 }
 input.bearing=current
 applyInput()
}
function endControl(e){
 const input=pointers.get(e.pointerId)
 if(!input)return
 pointers.delete(e.pointerId)
 if(input.kind==='shift')sim.pedal(e.type==='pointerup'?'release':'cancel')
 applyInput()
}
surface.addEventListener('pointerdown',beginControl)
surface.addEventListener('pointermove',moveControl)
surface.addEventListener('pointerup',endControl)
surface.addEventListener('pointercancel',endControl)
surface.addEventListener('lostpointercapture',endControl)
const playableKeys=new Set(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyD','KeyS','Space','Enter','KeyE','ShiftLeft','ShiftRight'])
const isLaunchKey=code=>code==='Enter'||code==='Space'||code==='ArrowUp'
addEventListener('keydown',e=>{
 if(inLesson||!show||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.code==='Escape'){
  if(!r.done&&!e.repeat){
   e.preventDefault()
   if(paused)resumeRace()
   else pause()
  }
  return
 }
 if(e.code==='KeyR'){
  e.preventDefault()
  if(!e.repeat)restartRace()
  return
 }
 if(paused||r.done||!playableKeys.has(e.code))return
 // Enter can still activate a focused header button or ordinary link.
 const focused=e.target.closest?.('button,a')
 if(focused&&!focused.closest('#pedal-row')&&e.code==='Enter')return
 if(e.code==='KeyE'&&m!==0&&!stunt&&!derby)return
 e.preventDefault()
 if(e.repeat)return
 audio.start();keys.add(e.code);showDesktopKeys(true)
 if(m===4&&isLaunchKey(e.code))sim.pedal(r.run?'shift':'press')
 else if(m===0&&e.code==='KeyE')sim.boost()
 else sim.begin()
 applyInput()
})
addEventListener('keyup',e=>{
 if(!keys.delete(e.code))return
 e.preventDefault()
 if(m===4&&isLaunchKey(e.code)&&![...keys].some(isLaunchKey))sim.pedal('release')
 applyInput()
})
addEventListener('blur',()=>{if (!paused && !r.done) {clearInput();applyInput()}})
for(const [id,label] of [['music',choose('配乐','Music')],['effects',choose('音效','Effects')]]){
 $('#'+id).textContent=label+choose(' 开',' on')
 $('#'+id).onclick=()=>{
  const on=audio.channel(id)
  $('#'+id).textContent=label+(on?choose(' 开',' on'):choose(' 关',' off'))
 }
}
const map=[],xs=[],zs=[]
for(let s=0;s<=L;s+=6){const {x,z}=at(s);map.push({x,z});xs.push(x);zs.push(z)}
const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),scale=86/Math.max(x1-x0,z1-z0)
function overlay(now){
 const cn=ctx.canvas,w=cn.clientWidth,h=cn.clientHeight
 if(cn.width!==w*2||cn.height!==h*2){cn.width=w*2;cn.height=h*2;ctx.scale(2,2)}
 ctx.clearRect(0,0,w,h)
 if(derby){
  derbyMap(w,h)
  return
 }
 if(m===2&&!stunt&&r.rain>.24){
 ctx.strokeStyle='rgba(225,243,255,'+(r.rain*.33)+')';ctx.lineWidth=.8;ctx.beginPath()
 for(let i=1;i<100;i++){
 let x=i*179.45%w,y=(i*901+now*(.5+i%6*.07))%h
 ctx.moveTo(x,y);ctx.lineTo(x-4+(x-w/2)*.064,y+11+(y-h/2)*.025)
 }
 ctx.stroke()
 }
 if(m===4&&r.run&&!r.done){
  const gap=r.s-r.traffic[0].s
  ctx.font='bold italic 17px Arial';ctx.textAlign='center';ctx.fillStyle='white';ctx.shadowColor='#000';ctx.shadowBlur=6
  ctx.fillText((gap>=0?choose('领先 ','Lead '):choose('落后 ','Behind '))+Math.abs(gap).toFixed(1)+' m',w/2,h*.193)
  ctx.shadowBlur=0
 }
 if(m!==4){
 ctx.save();ctx.translate(w-65,Math.max(196,h*.232))
 const xy=p=>[(p.x-(x1+x0)/2)*scale,(p.z-(z1+z0)/2)*scale]
 ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#141e2abb';ctx.beginPath()
 for(let p of map)ctx.lineTo(...xy(p))
 ctx.stroke();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke()
 for(const route of forks){
  ctx.strokeStyle='#ffca70';ctx.lineWidth=1.7;ctx.beginPath()
  for(let s=route.from;s<route.to;s+=4)ctx.lineTo(...xy(route.at(s)))
  ctx.stroke()
 }
 function dot(s,color,radius,path=at){ctx.fillStyle=color;ctx.beginPath();ctx.arc(...xy(path(s)),radius,0,7);ctx.fill();ctx.strokeStyle='#0d1825';ctx.lineWidth=1.5;ctx.stroke()}
 for(let a of r.traffic)if(a.s<L)dot(a.s,'#ff4b42',3)
 if(r.ghost&&r.ghost.s<L)dot(r.ghost.s,'#64e9ff',3.8)
 dot(r.s,C.color,5.2,forks[r.shortcut]?.at??at);ctx.restore()
 }
 if(m===2&&!stunt&&r.spray>.05){
  const haze=ctx.createRadialGradient(w*.5,h*.50,10,w*.5,h*.54,w*.53)
  haze.addColorStop(0,'rgba(178,208,225,'+Math.min(.28,r.spray*.54)+')')
  haze.addColorStop(1,'rgba(126,163,190,0)')
  ctx.fillStyle=haze;ctx.fillRect(0,h*.30,w,h*.48)
 }
 if(!reduceMotion&&(r.surge>.16||r.kick>0||r.boost>0||r.driftBoost>0||r.impact>.22)){
  const boost=r.impact<.24
  const intensity=boost?clamp(Math.max(r.surge,r.boost>0?.95:0,r.driftBoost>.06?.75:0,r.kick>.04?.72:0),0,1):r.impact
  for(let i=0;i<30;i++){
   const side=i%2===0?-1:1
   const phase=(i*.493+now*(boost?.0010+intensity*.0014:.0012))%1
   const spread=.25+(i%7)*.023
   const x=w*(.5+side*(.23+phase*spread))
   const y=h*(.42+phase*.46)
   const alpha=intensity*Math.sin(phase*Math.PI)*.84
   ctx.strokeStyle=boost?'rgba(117,233,255,'+alpha+')':'rgba(255,151,80,'+alpha+')'
   ctx.lineWidth=1+(i%3)*.53
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*w*(.038+phase*.093),y+h*.037);ctx.stroke()
  }
 }
}
function derbyMap(w,h){
 const size=Math.min(91,w*.255)
 const scale=size/(2*arena.s)
 const paint=r.time>arena.shrinkAt?'#ff9b56':'#a9c0c2'
 ctx.save();ctx.translate(w-size*.67,Math.max(161,h*.215))
 ctx.beginPath();ctx.ellipse(0,0,arena.x*scale,arena.s*scale,0,0,Math.PI*2)
 ctx.fillStyle='#09131dd9';ctx.fill()
 ctx.strokeStyle='#9cb0b28a';ctx.lineWidth=1.4;ctx.stroke()
 if(r.time>arena.shrinkAt){
  const ring=arenaScale(r.time)
  ctx.beginPath();ctx.ellipse(0,0,arena.x*scale*ring,arena.s*scale*ring,0,0,Math.PI*2)
  ctx.strokeStyle=paint;ctx.lineWidth=1.6;ctx.stroke()
 }
 for(const o of obstacles){
  ctx.beginPath();ctx.arc(o.x*scale,-o.s*scale,o.radius*scale,0,Math.PI*2)
  ctx.fillStyle='#8c999b';ctx.fill()
 }
 for(const [i,bay] of repairBays.entries()){
  ctx.fillStyle=r.time>=r.pitTimes[i]?'#53f2ad':'#415a5e'
  ctx.fillRect(bay.x*scale-2,-bay.s*scale-2,4,4)
 }
 for(const car of r.traffic){
  if(car.dead){
   const x=car.x*scale,y=-car.s*scale
   ctx.strokeStyle='#718087';ctx.lineWidth=1.15
   ctx.beginPath();ctx.moveTo(x-2.1,y-2.1);ctx.lineTo(x+2.1,y+2.1);ctx.moveTo(x+2.1,y-2.1);ctx.lineTo(x-2.1,y+2.1);ctx.stroke()
   continue
  }
  ctx.fillStyle=car.hp<22?'#fa7560':'#'+car.colour.toString(16).padStart(6,'0')
  ctx.beginPath();ctx.arc(car.x*scale,-car.s*scale,car.id===r.threat?3.4:2.65,0,Math.PI*2);ctx.fill()
  if(car.id===r.threat){ctx.strokeStyle='#ff6436';ctx.lineWidth=1.4;ctx.stroke()}
 }
 ctx.translate(r.x*scale,-r.s*scale);ctx.rotate(r.heading)
 ctx.beginPath();ctx.moveTo(0,-5.1);ctx.lineTo(3.5,3.9);ctx.lineTo(0,2.6);ctx.lineTo(-3.5,3.9);ctx.closePath()
 ctx.fillStyle='#fff3c4';ctx.fill();ctx.strokeStyle='#1b190f';ctx.lineWidth=1;ctx.stroke()
 ctx.restore()
}
function derbyHud(now){
 const ready=r.chargeMeter>=dashCost&&r.dash<=0
 const seconds=Math.ceil(Math.max(0,arena.seconds-r.time))
 const health=round(r.hp)
 const hitAge=r.lastHit?r.time-r.lastHit.time:99
 const repairAge=r.lastRepair?r.time-r.lastRepair.time:99
 const hurt=clamp(1-hitAge/.54,0,1)*(r.lastHit?.power??0)
 const repair=clamp(1-repairAge/1.2,0,1)
 surface.style.setProperty('--hit-glow',hurt*(reduceMotion?.17:.31))
 surface.style.setProperty('--hit-side',r.hazard<0?'0%':'100%')
 surface.style.setProperty('--repair-glow',repair*.22)
 derbyTrail.style.width=clamp(health+(r.lastHit?.amount??0)*clamp(1-hitAge/.60,0,1),0,100)+'%'
 $('#tach').classList.toggle('repairing',repair>.09)
 $('#line i').style.width=100*(seconds/arena.seconds)+'%'
 $('#timer').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 $('#result').textContent=r.remaining+' / '+r.cars.length
 formatProgress.textContent=choose('击毁 ','Wrecked ')+r.knockouts+' / '+knockoutGoal
 formatProgress.classList.toggle('done',r.knockouts>=knockoutGoal)
 $('#speed').textContent=round(r.v*3.6)
 $('#gear').hidden=true
 $('#tach i').style.width=health+'%'
 $('#tach').classList.toggle('low',health<34)
 $('#status').textContent=choose('耐久 ','Integrity ')+health+'%'
 damageReadout.hidden=hitAge>.9&&repairAge>1.04
 damageReadout.classList.toggle('repair',repairAge<hitAge)
 damageReadout.textContent=repairAge<hitAge?choose('维修 +','REPAIR +')+round(r.lastRepair?.amount??0)
  :choose('受损 −','DAMAGE −')+Math.max(1,round(r.lastHit?.amount??0))
 boostButton.textContent=choose('冲撞','Ram')
 boostButton.classList.toggle('ready',ready)
 boostButton.setAttribute('aria-disabled',String(!ready))
 const aux=$('#aux')
 aux.hidden=false;aux.classList.toggle('ready',ready)
 $('#aux-label').textContent=r.dash>0?choose('冲撞中','Ramming'):choose('冲撞能量','Ram charge')
 $('#aux-value').textContent=(ready?100:round(Math.min(1,r.chargeMeter/dashCost)*100))+'%'
 $('#aux-track i').style.width=Math.min(1,r.chargeMeter/dashCost)*100+'%'
 const advice=$('#advice')
 const incoming=r.threat>=0
 let text=choose('撞侧面，留意对手反击','Hit the side and watch for counterattacks')
 if(incoming){
  const angle=r.threatAngle
  const side=angle>0?choose('右','Right'):choose('左','Left')
  text=(Math.abs(angle)<.52?choose('正前方','Front'):Math.abs(angle)>2.54?choose('正后方','Rear')
   :side+(Math.abs(angle)<1.52?choose('前方',' front'):choose('后方',' rear')))+choose('冲撞来袭',' ram incoming')
 }else if(r.zone)text=choose('外围警戒区 · 回到亮圈内','Outer zone · Get inside the ring')
 else if(health<37)text=choose('耐久告急 · 找绿色维修区','Low integrity · Find a green repair bay')
 else if(seconds<=17)text=choose('超时按击毁数决胜','Time limit decided by knockouts')
 else if(r.remaining===2)text=choose('最后一辆对手 · 躲开冲撞再反击','Final rival · Dodge the charge and counter')
 else if(r.time>=arena.shrinkAt)text=choose('决胜圈正在收紧','Final ring is closing')
 advice.hidden=!r.run||r.done
 advice.classList.toggle('warn',incoming||r.zone||health<37)
 advice.textContent=text
 $('#alert').textContent=now<until?msg:''
 overlay(now)
}
function hud(now,dt=0){
 if(r.run&&!wasOnTrack&&m!==4&&!r.done)raceMoment(choose('比赛开始','GO'),'start',680)
 wasOnTrack=r.run
 if(m===4&&r.run&&r.s>=monzaBrakePoint-50&&!addedMonzaBend&&!r.done){
  addedMonzaBend=true
  raceMoment(choose('弯段开始 · 刹车键上推可拉手刹','CORNERS AHEAD · SLIDE BRAKE UP TO DRIFT'),'finish',2050)
 }
 if(m===4)brakeButton.hidden=!r.run
 damageReadout.hidden=r.damageLoad<.035
 damageReadout.textContent=choose('车损 ','DAMAGE ')+round(r.damageLoad*100)+'%'
 damageReadout.classList.toggle('critical',r.damageLoad>.45)
 r.reduceMotion=reduceMotion
 if(now>momentUntil)moment.hidden=true
 const target=r.steer*wheelLock
 displayAngle+= (target-displayAngle)*(dt>0?1-Math.exp(-dt*19):1)
 $('#wheelFace').style.setProperty('--wheel-angle',displayAngle*180/Math.PI+'deg')
 const activePedals=pedals.filter(button=>!button.hidden)
 const fan=activePedals.map(button=>button.id).join('|')
 if(fan!==lastFan){
  lastFan=fan
  activePedals.forEach((button,i)=>{
   const [right,bottom]=fanOffsets[activePedals.length][i]
   button.style.setProperty('--fan-right',right)
   button.style.setProperty('--fan-bottom',bottom)
  })
 }
 $('#controls').classList.toggle('sprint-ready',m===4&&!r.run)

 $('#intro').hidden=r.run||r.held&&m===4
 steering.hidden=m===4&&!r.run
 if(derby){derbyHud(now);return}
 $('#line i').style.width=r.s/L*100+'%'
 $('#stage').textContent=r.run?choose('剩余 ','TO GO ')+Math.max(0,round(L-r.s))+' M':(L/1000).toFixed(2)+' KM'
 $('#timer').textContent=r.time.toFixed(3)
 $('#result').textContent=stunt?r.stunts+' / '+stuntGoal:ring?C.goal+'s':[r.rank+' / 6',r.run?deltaText(r.delta-r.splitAt):C.goal+'s',C.goal+'s',round(r.points)+' / '+C.goal,r.rank+' / 2'][m]
 const sectorsWon=r.splits.filter(delta=>delta<0).length
 formatProgress.textContent=stunt?choose('跳台 ','Jumps ')+r.marks.map(mark=>mark===2?'◆':mark===1?'◇':'·').join('　')
  :ring?choose('干净通过近道 ','Clean shortcuts ')+Math.min(r.shortcuts,1)+'/1':[
  choose('加速超车 ','Boost passes ')+Math.min(1,r.boostPasses)+'/1',
  choose('领先计时段 ','Sectors won ')+Math.min(sectorsWon,2)+'/2'+(r.splits.length?'　'+r.splits.map(deltaText).join(' · '):''),
  choose('雨胎 ','Wet tyres ')+(r.fittedWet?'✓':'0/1')+choose(' · 车损上限 ',' · Damage cap ')+round(rainDamageLimit*100)+'%',
  choose('弯外擦线 ','Outside clips ')+Math.min(r.clips,driftClipGoal)+'/'+driftClipGoal,
  choose('绿区升挡 ','Green-band shifts ')+Math.min(r.cleanShifts,shiftGoal)+'/'+shiftGoal,
 ][m]
 formatProgress.classList.toggle('done',stunt?r.stunts>=stuntGoal:ring?r.shortcuts>0:[r.boostPasses>=1,sectorsWon>=2,r.fittedWet,r.clips>=driftClipGoal,r.cleanShifts>=shiftGoal][m])
 $('#speed').textContent=round(r.v*3.6);$('#gear').textContent=m===4&&!r.run?'N':r.gear
 let bar=$('#tach'),rpm=clamp(r.rpm,0,1)*100
 bar.querySelector('i').style.width=rpm+'%'
 const launch=launchWindow(r.heat)
 if(m===4){
  const {low,high}=r.run?shiftBand:launch
  const range=[low,high].map(value=>value/1.055*100)
  rpm=clamp(r.rpm/1.055,0,1)*100
  bar.style.background='linear-gradient(90deg,#ffffff55 '+range[0]+'%,#46ff99 '+range[0]+'% '+range[1]+'%,#ff3728 '+range[1]+'%)'
  bar.querySelector('em').style.display='block';bar.querySelector('em').style.left=rpm+'%'
  bar.querySelector('i').style.opacity=.4
 }
 const advice=$('#advice')
 const service=serviceLanes[r.service]
 const zone=driftZones[r.zone]
 const jump=stunt?jumps[r.jump]:null
 const toJump=jump?jump.from-r.s:Infinity
 const fork=forks[r.bridgeCursor]
 let next=''
 if(stunt&&r.air)next=r.rotation>=5.95?choose('翻转完成 · 稳姿落地','Rotation complete · Level for landing')
   :jump.hoop&&r.s<jump.hoop.s?choose('穿过圆环再翻转落地','Fly through the ring and land a stunt'):choose('转方向盘横滚 · 或按空翻','Steer to roll · Or hold Flip')
 else if(stunt&&toJump<135)next=(jump.side<0?choose('左侧落台','Landing on the left'):jump.side>0?choose('右侧落台','Landing on the right'):choose('对准中央起跳','Line up the centre'))+'　'+round(toJump)+' m'
 else if(ring&&r.shortcut>=0)next=r.bridgeScuffed?choose('已擦墙 · 还有其他近道','Rail contact · Another route ahead'):choose('高架窄道 · 保持车身居中','Narrow bridge · Keep centred')
 else if(ring&&fork&&fork.from-r.s<145)next=(fork.side>0?choose('右侧近道 ›','Right shortcut ›'):choose('‹ 左侧近道','‹ Left shortcut'))+' ≤ '+round(shortcutGateSpeed*3.6)+' km/h'
 else if(m===0&&r.draft>=.995&&r.boost<=0)next=r.passingClear?choose('空位已就绪 · 按超车','Clear lane · Use Boost'):choose('切到空位再加速','Move out of the draft first')
 else if(m===2&&service&&service.from-r.s<145)next=(service.change==='wet'?choose('雨胎进站','Wet tyre pit'):choose('干胎进站','Slick tyre pit'))+' › ≤ '+round(serviceSpeed*3.6)+' km/h'
 else if(r.wet>.32)next=eventText('积水 · 抓地下降')
 else if(r.spray>.22)next=choose('前车水幕 · 拉开距离或走侧线','Spray ahead · Ease off or move out')
 else if(m===3&&r.pending)next=choose('松手结分 +','Release to bank +')+r.pending
 else if(m===3&&!ring&&zone&&zone.from-r.s<125)next=zone.outside<0?choose('左侧金线 · 弯外评分区','Gold on left · Outside scoring lane'):choose('右侧金线 · 弯外评分区','Gold on right · Outside scoring lane')
 else if(m===4&&r.gear<6&&r.rpm>=shiftBand.low)next=choose('现在升挡','Shift now')
 else if(r.warning)next=(r.nextTurn<0?'‹':'›')+choose(' 弯前降至 ',' Brake to ')+round(r.limit*3.6)+' km/h'
 advice.hidden=!r.run||r.done||!next
 advice.classList.toggle('warn',r.warning||r.wet>.32||r.spray>.22)
 advice.textContent=next
 const rpmReady=r.run ? r.rpm>=shiftBand.low&&r.rpm<=shiftBand.high&&r.gear<6 : r.rpm>=launch.low&&r.rpm<=launch.high&&r.heat>.55
 if(m===4){
  const combined=brakeButton.classList.contains('drift-active')
  brakeButton.textContent=combined?choose('手刹','Drift'):choose('刹车','Brake')
  brakeButton.dataset.alt=combined||r.s<monzaBrakePoint-50?'':choose('↑ 手刹','↑ Drift')
  if(rpmReady&&!shiftWasReady){audio.effect('shift-ready',.81);vibration.emit('shift-ready',.8)}
  shiftWasReady=rpmReady
 }
 shiftButton.classList.toggle('ready',rpmReady)
 shiftButton.textContent=r.run ? r.gear<6?rpmReady?choose('升挡 ↑','Shift ↑'):choose('等转速','Build revs'):choose('最高挡','Top gear')
  :r.held?rpmReady?choose('松手！','Release!'):choose('继续按','Hold'):choose('按住起步','Hold to start')
 if(stunt){
  brakeButton.textContent=r.air?choose('稳姿','Level'):choose('刹车','Brake')
  boostButton.textContent=r.air?choose('空翻','Flip'):choose('助推','Boost')
 }
 else boostButton.textContent=choose('超车','Boost')
 boostButton.classList.toggle('ready',stunt?r.air||toJump<120&&r.fuel>.01:r.draft>=.995&&r.passingClear)
 boostButton.setAttribute('aria-disabled',String(stunt?!r.air&&(toJump>=120||r.fuel<.01):r.draft<.995||!r.passingClear))
 const aux=$('#aux')
 const showDrift=r.run&&!r.done&&(r.handbrakePressure>.035||Math.abs(r.slide)>.045)
 aux.hidden=!(showDrift||m===0||m===4&&!r.run||stunt&&r.run&&r.air)
 aux.classList.toggle('heat',!showDrift&&m===4)
 aux.classList.toggle('hot',!showDrift&&m===4&&r.heat>.78)
 aux.classList.toggle('ready',!showDrift&&(m===4&&rpmReady||m===0&&r.draft>=.995||stunt&&r.rotation>=5.95))
 if(stunt&&r.air){
  const fraction=clamp(r.rotation/(Math.PI*2),0,1)
  $('#aux-track i').style.width=(fraction*100)+'%'
  $('#aux-label').textContent=choose('翻转','Rotation')
  $('#aux-value').textContent=round(r.rotation*180/Math.PI)+'°'
 }else if(showDrift){
  const degrees=round(Math.abs(r.slide)*180/Math.PI)
  const label=degrees<3?choose('漂移角度','Drift angle'):r.slide<0?choose('向左漂','Sliding left'):choose('向右漂','Sliding right')
  $('#aux-label').textContent=label+' '+degrees+'°'
  $('#aux-value').textContent=choose('手刹','Handbrake')+' '+round(r.handbrakePressure*100)+'%'
  $('#aux-track i').style.width=100*r.handbrakePressure+'%'
 }else if(!aux.hidden){
  const charge=m===0 ? (r.boost>0?r.boost/2.65:r.draft):r.heat
  $('#aux-track i').style.width=100*charge+'%'
  $('#aux-label').textContent=m===0 ? (r.boost>0?choose('加速中','Boosting'):choose('跟车蓄尾流','Draft charge')):choose('胎温','Tyre heat')
  $('#aux-value').textContent=m===4&&r.heat>.78?choose('过热','Too hot'):round(charge*100)+'%'
 }
 $('#status').textContent=stunt?(r.air?choose('腾空','Airborne'):toJump<120?choose('跳台接近','Ramp ahead'):choose('峡谷高架','Canyon bridge'))
  :ring?(r.shortcut>=0?choose('高架近道','Upper shortcut'):choose('山环主路','Main road')):[
  r.wake?choose('尾流补能','In the draft'):choose('六车攻防','Pack race'),
  r.delta-r.splitAt<0?choose('本段领先','Ahead this sector'):choose('跟住蓝色幽灵','Chase the blue ghost'),
  (r.tyres==='wet'?choose('雨胎','Wet tyres'):choose('干胎','Slicks'))+' · '+(r.rain>.65?choose('强降雨','Heavy rain'):choose('路面偏干','Drying surface')),
  r.chainUntil>=r.time&&r.driftDirection?choose('反向 ×','Opposite ×')+(1+Math.min(2,r.chain)*.40).toFixed(1)+' · '+Math.ceil(r.chainUntil-r.time)+'s':choose('侧滑计分','Drift points'),
  !r.run?(r.held?choose('变绿时松手','Release on green'):choose('按住起步键','Hold Start')):r.gear<6&&r.rpm>=shiftBand.low?choose('升挡机会','Shift window'):r.s>=monzaBrakePoint?choose('制动进弯','Brake for bends'):choose('自动给油','Auto throttle')
 ][m]
 $('#alert').textContent=now<until?msg:r.off?choose('驶出赛道','Off track'):''
 overlay(now)
}
function lessonTouch(dot, target, angle=0) {
 const frame=surface.getBoundingClientRect(), b=target.getBoundingClientRect()
 const knob=target===steering? b.width*.42:0
 dot.style.left=b.left-frame.left+b.width/2+Math.sin(angle)*knob+'px'
 dot.style.top=b.top-frame.top+b.height/2-Math.cos(angle)*knob+'px'
 dot.hidden=false
}
function playLesson(){
 if(!show)return
 reset()
 stageLesson(r)
 sim.begin()
 audio.start()
 lessonStage=-1
 lessonActive=true;lessonFinished=false
 lessonPanel.hidden=false;lessonPanel.dataset.running='true';lessonActions.hidden=true
}
function finishLesson(completed){
 lessonActive=false;lessonFinished=true
 sim.controls(0,0,false);clearInput();applyInput()
 lessonActions.hidden=false;lessonPanel.dataset.running='false'
 lessonWatch.textContent=choose('重播手机演示','Replay phone demo')
 lessonCaption.textContent=completed ? choose('演示完成。电脑端用方向键转向，下键刹车，按住空格漂移。','Demo complete. Use the arrows to steer and brake, and hold Space to drift.') : choose('演示已暂停','Demonstration paused')
 $('#lessonLeft').hidden=$('#lessonRight').hidden=true
 audio.update(r,false,true)
}
function applyLessonControls(){
 const input=lessonInput(r,at)
 pointers.clear()
 if(input.step!==5)pointers.set(-1,{kind:'wheel',angle:input.steer*wheelLock})
 if(input.handbrake)pointers.set(-2,{kind:'drift'})
 else if(input.brake>.13)pointers.set(-2,{kind:'brake',pressure:input.brake})
 applyInput()
 if(lessonStage!==input.step){
  lessonStage=input.step
  lessonCaption.textContent=(input.step+1)+' / '+lessonCaptions.length+'　'+choose(...lessonCaptions[input.step])
 }
}
function drawLessonTouches(){
 const left=$('#lessonLeft'),right=$('#lessonRight')
 if(pointers.has(-1))lessonTouch(left,steering,displayAngle)
 else left.hidden=true
 const rightInput=pointers.get(-2)
 if(rightInput)lessonTouch(right,rightInput.kind==='drift'?driftButton:brakeButton)
 else right.hidden=true
}
lessonWatch.onclick=playLesson

function frame(now){
 let dt=clamp((now-stamp)/1000,0,.08);stamp=now
 if(!paused && !lessonFinished){
   const steps=Math.ceil(dt*100)||1
   for(let i=0;i<steps;i++){
     if(lessonActive)applyLessonControls()
     else updateKeyboardDirection(dt/steps)
     sim.step(dt/steps)
   }
   show(r,dt);hud(now,dt);audio.update(r,!r.done&&(r.run||r.held||r.warming),false)
   if(lessonActive){
     drawLessonTouches()
     if(r.time>=lessonDuration)finishLesson(true)
   }else if(r.done&&(ended+=dt)>1.03)verdict()
 }
 requestAnimationFrame(frame)
}
reset()
try{
 show=await world(C,at,$('#screen'));show(r,0);$('#load').hidden=true
 if(inLesson)lessonPanel.hidden=false
 requestAnimationFrame(frame)
}catch(e){console.error(e);$('#load').innerHTML='<b>'+choose('赛道加载失败','Track failed to load')+'</b><button onclick="location.reload()">'+choose('重新加载','Reload')+'</button>'}
