import {War,chapters,clamp,names} from './war.js?en02';
import {createView} from './view.js?en02';
import {awake,music,toggle,sound} from './sound.js?heist01';
import {dodgeWidth} from './line.js?en02';
const $=q=>document.querySelector(q),sheet=$('section'),canvas=$('canvas');
let view,t=0,last=0,s,input=null;
function notice(msg){
 const e=$('#notice');e.textContent=msg;
 e.animate([{opacity:0,transform:'translateY(0)'},{opacity:1,offset:.16},{opacity:1,offset:.65},{opacity:0,transform:'translateY(-38px)'}],{duration:1050,fill:'forwards'})
}
function dialog(title,desc,cta,fn,menu=false){
 sheet.hidden=false;$('small').textContent='Endgame · '+chapters[s.stage][0];
 $('h2').textContent=title;$('p').textContent=desc;$('#ok').textContent=cta;$('aside').hidden=!menu;
 $('#ok').onclick=()=>{sheet.hidden=true;last=performance.now();fn()}
}
function retry(){sheet.hidden=true;s.kills=s.startKills;s.round(s.stage);if([1,2,3,4,6].includes(s.stage))s.mode='play'}
function pause(){if(!s||!sheet.hidden)return;input=s.aim=null;if(s.swing)s.swing.rope=null;
 dialog('Paused',chapters[s.stage][2]+'. '+(['Charge longer to widen the strike.','Slide out of the purple circle to counter Thanos.','Hold to climb above the flames. Release to slip under beams.','Drag across the screen to bring Tony’s fingers together.','','Bounce the shield between Stones. Sweep the red shards with lightning, then drag the Power Stone to Rhodey.','Leave the portal under an incoming shell to send it back.'][s.stage]),'Resume',()=>{},true)}
$('#again').onclick=retry;$('#pause').onclick=pause;$('#mute').onclick=()=>$('#mute').textContent=toggle()?'Sound off':'Sound on';
function event(ev,a){
 sound(ev,(a.x||0)*.72,a.z);view.hit(ev,a);
 if(ev==='blast'&&a.count>=3)notice((s.stage===0?'Thunder chain':'Team up')+' × '+a.count);
 if(ev==='fate'||ev==='warp'||ev==='undo'||ev==='change'){
  $('#veil').animate([{opacity:ev==='fate'?.96:.62},{opacity:0}],{duration:ev==='fate'?1120:ev==='warp'?265:490,easing:'ease-out'})
 }
 if(ev==='returnFire')notice('Hits × '+s.reflected);
 if(ev==='duel'&&s.stage!==1)notice('Thanos attacks');
 if(ev==='change'&&s.stage!==0&&s.stage!==1)notice(chapters[s.stage][0]);
 if(ev==='reflect')notice('Shot reflected');
 if(ev==='take'&&s.stage!==5&&s.stage!==3&&a.id!==5)notice(['Space','Mind','Time','Reality','Power','Soul'][a.id]+' Stone');
 if(ev==='lost')dialog('The line fell',['Charge early. Strike the closest groups first.','Slide under a commander to team up. Move clear of the purple circle to counter.','Hold either side to swing higher. Release to drop, then hold the other side to switch.','Release when the purple light appears.','','','Move the gold portal to the base of the red beam.'][s.stage],'Retry chapter',retry);
 if(ev==='won')dialog('A new Captain','Sam takes the shield. In memory of Natasha and Tony. '+Math.round(s.total)+' seconds · '+s.kills+' enemies defeated.','Play again',()=>s=new War(event));
}
function pt(e){
 const r=canvas.getBoundingClientRect();
 return view.aim(s,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
}
canvas.onpointerdown=e=>{
 if(!s||!sheet.hidden||input!==null)return;awake();input=e.pointerId;canvas.setPointerCapture(input);s.press(pt(e))
};
canvas.onpointermove=e=>{if(input===e.pointerId)s.move(pt(e))};
canvas.onpointerup=e=>{if(input===e.pointerId){input=null;s.release(pt(e))}};
canvas.onpointercancel=()=>{input=s.aim=null;if(s.swing)s.swing.rope=null};
document.onvisibilitychange=()=>{if(document.hidden&&s?.mode==='play')pause()};
function frame(now){
 requestAnimationFrame(frame);
 const frameTime=Math.min(.064,Math.max(0,(now-last)/1000));last=now;
 const dt=frameTime;
 if(!sheet.hidden)return;

 t+=dt;for(let left=dt;left>1e-7;left-=1/90)s.tick(Math.min(left,1/90));
 if(s.mode==='play')music(s.stage,s.t);
 const [name,task,hint]=chapters[s.stage];
 $('h1').textContent=name;$('#year').textContent=['01','02','04','05','END','00','03'][s.stage];
 $('#task').textContent=s.boss?'Stop Thanos as he charges':task;
 $('#meter b').style.transform='scaleX('+(s.stage===5?Math.max(.04,s.found.toString(2).replaceAll('0','').length/6):s.hp/100)+')';
 $('#score').textContent=['KOs '+s.kills,'Down '+(s.line?.broken||0)+' / 4',Math.floor(Math.min(468,s.dist))+' / 468 m','Stones '+s.sucked+' / 6','Six Stones','Stones '+s.found.toString(2).replaceAll('0','').length+' / 6','Returns '+s.reflected+' / 5'][s.stage];
 let story=['Thanos arrives from 2014 and levels the compound.','Cap, can you hear me? On your left.','Spider-Man takes the Gauntlet.','Thanos has the Gauntlet. One last chance.'][s.stage];
 
 if(s.t>3.55)story='';
 if(s.boss)story=s.boss.rush?'Thanos is exposed as he charges':'';
 if(s.stage===0&&s.mode==='ready')story='Mjolnir answers Steve’s call.';
 $('#vault').hidden=s.stage!==5||!!s.revive;
 if(s.stage===5){
  for(const [id,o] of Array.from($('#vault').children).entries())o.classList.toggle('taken',s.t-s.pickups[id]>.62)
 }
 let guide='';
 if(s.stage===1){
  const l=s.line;
  const boss=l.final&&l.foes.at(-1);
  const incoming=boss&&boss.lock!=null;
  const safe=incoming&&Math.abs(l.x-boss.lock)>=dodgeWidth;
  story=s.t<2?'Cap, can you hear me? On your left.':s.t<4?'Avengers, assemble!':s.t<6.6?'Steve leads the charge':s.t-l.lastTime<1.16?l.last:'';
  if(s.finish)story='Line broken';
  else if(l.film){
   story=({tit:'Thanos strikes back',web:'Shield × Web strike',cat:'Shield × Panther strike',iron:'Shield × Jet punch',hulk:'Shield × Hulk smash'})[l.film.hero]
  }else if(s.t>5.94){
   if(boss){
    if(incoming)story=safe?'Clear! Stay out to counter':'Slide out of the purple circle!';
    else if(s.t-l.final<1.2)story='Thanos joins the fight';
    guide=incoming?'':'Slide clear of purple to counter'
   }else guide=l.locked?hint:'Slide under the next commander';
  }
  $('#task').textContent=s.finish?'Line broken':s.t<4?'16 heroes assemble':boss?'Dodge Thanos twice':'Defeat all three commanders';
  if(boss)$('#score').textContent='Dodges '+l.dodges+' / 2';
  else $('#score').textContent='Down '+Math.min(3,l.broken)+' / 3'
 }
 if(s.stage===2){
  const r=s.swing;
  const next=r.obstacles.find(o=>!o.done);
  story=s.t-r.assist<1.12?'Falcon intercepts · Armor restored':s.t-r.hit<1.2?({low:'Hit the flames',high:'Hit a beam',jet:'Hit an aircraft',left:'Hit debris on the left',right:'Hit debris on the right'})[r.reason]:next?.type==='jet'&&next.at-s.dist<30?'Release up high for Falcon’s help':r.boost>.28?'Air boost':s.t-r.safe<.72?'Through!':story;
 }
 if(s.stage===3)story=s.t<1.29?'Tony takes all six Stones.':s.pinch>.87?'I am Iron Man.':s.miss>s.t?'Almost there. Drag farther.':'The snap is yours.';
 if(s.finish)story=['Cap stands alone.','Thanos targets the whole battlefield.','The tunnel falls. Thanos takes the Gauntlet.',s.finish>3.4?'I am Iron Man.':s.finish>2?'':'Tony gives his life to save everyone.'][s.stage];
 if(s.stage===6)story=s.finish?'The Gauntlet is in the wreckage!':s.t<3?'Thanos orders a full barrage.':'';
 if(s.stage===4)story=s.t<2.45?'Steve returns the Stones and stays with Peggy.':s.handOver?'Your turn, Sam.':'Years later, he returns with a shield.';
 if(s.stage===5){
  const a=s.trip;
  if(!a)story=s.revive?'Hulk reverses the snap.':'Five years later, Ant-Man brings hope.';
  else{
   $('#task').textContent=['New York · Cap & Iron Man','Asgard · Thor','Morag · War Machine'][a.i];
   if(a.cliff&&a.age>a.cliff)$('#task').textContent='Vormir · Soul Stone';
   story=a.i===0?(a.done!=null?'Three Stones secured':a.throw?.chain.length===3?'Triple ricochet':a.tries&&!a.throw?(a.last>=0?'Iron Man assists':'Shield returned. Try again.'):''):a.i===1?(a.done!=null?'Reality Stone restored':''):a.cliff&&a.age>a.cliff?'Natasha gives her life for the Soul Stone.':a.cliff?'Power Stone secured':s.aim?.hold?'Rhodey has a lock':'';
  }
  if(s.revive)$('#task').textContent='All six Stones secured';
 }
 $('#story').textContent=story||'';
 $('#hint').textContent=s.finish||s.trip||s.revive||s.handOver||s.stage===4&&s.t<2.45?'':s.stage===0&&s.cd?'Hammer returning':s.stage===1?guide:s.t<9||s.stage>=3?hint:'';
 if(s.stage===5&&s.trip){
  const a=s.trip;
  $('#hint').textContent=a.done!=null||a.cliff?'':a.i===0?'Flick the shield toward a Stone to chain hits':a.i===1?'Sweep lightning across the red shards':'Drag the purple Stone to Rhodey';
 }
 if(s.stage===2&&!s.finish&&s.t<12)$('#hint').textContent=hint;
 if(s.stage===3&&!s.finish)$('#hint').textContent=s.pinch>.87?'Release to snap':'Drag until the fingers meet, then release';
 const tags=view.frame(s,t,dt);
 tags.forEach((q,i)=>{
  const root=$('#labels'),el=root.children[i]||root.appendChild(document.createElement('div'));
  el.className='tag';el.textContent=q.text;el.style.left=q.x*100+'%';el.style.top=q.y*100+'%';el.style.setProperty('--c',q.c)
 });
 while($('#labels').children.length>tags.length)$('#labels').lastChild.remove();
}
createView(canvas).then(v=>{view=v;const start=['storm','portals','relay','last','shield','past','rain'].indexOf(new URLSearchParams(location.search).get('act'));s=new War(event,start<0?5:start);if([1,2,3,4,6].includes(start))s.mode='play';$('#boot').hidden=true;requestAnimationFrame(frame)}).catch(e=>{console.error(e);$('#boot').innerHTML='Loading failed <button onclick="location.reload()">Retry</button>'});
