// Drive a new tab in an isolated Chrome test profile. No game state is assigned.
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const output=await mkdtemp(join(tmpdir(),'ny-defense-'));
console.log('Captures',output);
import {captureHook,archiveAudio} from './capture.mjs'
import {events,send,value,viewport,tap,finish,sleep,screenshot,logs} from './client.mjs'
const w=Number(process.argv[2]||390),h=w===320?640:844,url=process.env.GAME_URL??'http://127.0.0.1:8776/';
await viewport(w,h)
const code=await (await fetch(url+'src/game.js')).text();
const extra=";window.check=()=>({...s,drag:!!s.drag,pawns:Object.fromEntries(Object.entries(s.pawns).map(([n,a])=>[n,{m:!!a.moving,p:a.p}])),hits:s.hits.map(({id,x,y,label})=>({id,x,y,label})),tip:document.querySelector('#tip').textContent})"
events.set('Fetch.requestPaused',({requestId})=>void send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(code+extra).toString('base64')}));
await send('Fetch.enable',{patterns:[{urlPattern:url+'src/game.js*',requestStage:'Request'}]});
await send('Page.addScriptToEvaluateOnNewDocument',{source:captureHook+`
if(!${!!process.env.REALTIME}){const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>cb(t*2))}const orig=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(...args){let res=orig.apply(this,args);if(this instanceof DynamicsCompressorNode&&args[0] instanceof AudioDestinationNode) audioQA.connect(this.context,this);return res}`});
const read=()=>value('window.check?.()')
const shot=async name=>{await screenshot(output+'/'+w+name+'.png');let a=await read();console.log(name,a.mode,a.scene,a.phase,a.life,Math.round(a.elapsed),a.tip)};
async function until(pred,ms=30000){
 const end=Date.now()+ms;let a;
 do{a=await read();if(logs.length)throw Error(logs[0]);if(a&&pred(a))return a;await sleep(50)}while(Date.now()<end)
 throw Error(JSON.stringify(a).slice(0,300)+' '+JSON.stringify(logs))
}
let firstTouch=0;
const touch=(type,x,y)=>(firstTouch||=Date.now(),send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x==null?[]:[{x:w*x,y:h*y}]}));
const up=()=>touch('End'),start=(x,y)=>touch('Start',x,y),move=(x,y)=>touch('Move',x,y)
const go=async(x,y,X,Y,n=5)=>{await start(x,y);for(let i=1;i<=n;i++)await move(x+(X-x)*i/n,y+(Y-y)*i/n);await up();await sleep(74)}
const hit=(a,id)=>{const p=a.hits.find(x=>x.id===id);if(!p)throw Error('No '+id+' '+JSON.stringify(a.hits));return [p.x,p.y]}
const drag=(a,id,dest,n)=>go(...hit(a,id),...hit(a,dest),n);
const swipe=(a,id)=>go(.5,.72,...hit(a,id));
async function square(miss=false){
 let a=await stage(0);await shot('gate');await start(.45,.61);a=await until(a=>a.tip.includes('Release now'));await shot('shield');await up();await sleep(114);await shot('reflect');
 a=await until(a=>a.phase===1&&a.age>1.48);await shot('illusion');let real=a.pawns.loki.p.x>1?2:a.pawns.loki.p.x< -1?0:1;
 if(miss){for(let i=0;i<3;i++){await swipe(a,'suspect'+((real+1)%3));await sleep(840)}
 await until(a=>a.mode==='lost',4000);await shot('false');await tap('#again');return square()}
 await swipe(a,'suspect'+real);await until(a=>a.phase===3);await shot('capture');
}
const get=read;
const stage=(i,p=0)=>until(a=>a.scene===i&&a.phase===p&&a.clock>.77&&a.ready);
async function ship(){
 let a=await stage(1);await shot('engine');
 let [x,y]=hit(a,'fan');await start(x+.15,y);
 for(let i=1;i<33;i++){let z=hit(await get(),'fan');await move(z[0]+Math.cos(i*.32)*.14,z[1]+Math.sin(i*.32)*.069)}
 await shot('spin');await up();
 a=await until(a=>a.phase===2&&a.hits.some(h=>h.id==='port'));await shot('crosswind');
 await start(.24,.68);let before=0,now=0,pic=0;
 while(a.scene===1&&a.phase===2&&a.mode==='play'){
   const l=hit(a,'port'),r=hit(a,'starboard'),err=l[1]-r[1];
   const speed=(err-before)/Math.max(.04,a.age-now);
   await move(Math.min(.89,Math.max(.11,.5-err*2.9-speed*.85)),.68);
   before=err;now=a.age;
   if(a.age>3+pic*4&&pic<3)await shot('balance'+pic++);
   if(a.age>32)throw Error('landing stalled '+a.event);
   await sleep(55);a=await read()
 }
 await up();
 a=await stage(2);await shot("sneak");await start(...hit(a,'cap'));await up();
 let down=false;
 while(a.scene===2&&a.phase===0&&a.mode!=='lost'){
   if(!down&&!a.event.includes('Spotted')){await start(.76,.72);down=true}
   else if(down&&a.event.includes('Spotted')){await up();down=false}
   await sleep(34);a=await get()
 }
 if(down)await up();await shot('hide')
}
async function town(){
 let a=await stage(3);await shot('town');const first=a.hits.filter(x=>['bus','door'].includes(x.id)).sort((x,y)=>parseInt(x.label.match(/[0-9]+/)[0])-parseInt(y.label.match(/[0-9]+/)[0]))[0].id;await drag(a,'cap',first);a=await get();await drag(a,'cap',first==='door'?'bus':'door');await sleep(380);await shot('leap');
 a=await until(a=>a.phase===1);await shot('march');await drag(a,'cap','people');
}
async function fight(from=4){
 let a=await stage(from),prev=-1,last=-1,shots=0,recent=a.battle;await shot('street');
 const results=Array.from({length:6},()=>0);let recentMove="",board=-1;
 while(a.battle&&a.mode!=='won'&&a.mode!=='lost'&&a.scene<from+2){
  const b=recent=a.battle;
  if(b.zone!==prev){prev=b.zone;console.log('Z',prev,Math.round(a.elapsed),a.life,b.wounds,shots);await shot('area'+prev);a=await read();continue}
  if(a.mode!=='play'&&a.mode!=='ready'){await sleep(42);a=await read();continue}
  if(b.siege){
   const v=b.siege;
   if(v.stage===1&&board!==v.row){board=v.row;await shot('back'+board)}
   if(a.time-last<Number(process.argv[3]||.72)){await sleep(32);a=await read();continue}
   let dir=v.towers[0]||1;
   let list=['cap','hulk','thor','hawkeye'];
   if(v.stage===0){
    if(v.bank*dir>2.5)list=['thor','hawkeye','cap','hulk'];
    else if(recentMove==='cap'||recentMove==='hawkeye')list=['hulk','thor','cap','hawkeye']
   }else if(v.stage===1){
    dir=!v.nodes.includes(v.lane)||v.wind<1.36&&v.side===v.lane?-v.lane:v.lane;
    list=dir!==v.lane?['hulk','thor','cap','hawkeye']:['cap','thor','hawkeye','hulk'];
   }else if(!v.open)list=recentMove==='cap'?['thor','hawkeye','hulk','cap']:recentMove==='hawkeye'?['hulk','cap','thor','hawkeye']:['cap','hawkeye','thor','hulk'];
   if(v.stage===2&&!v.open&&recentMove!=='hawkeye')list=['hawkeye',...list];
   const id=list.find(k=>b.cool[k]<.038&&k!==recentMove);
   if(!id){await sleep(34);a=await read();continue}
   const x=id==='hawkeye'&&v.stage===1?.5-v.lane*.2:.5;
   await start(x,.51);if(id!=='hawkeye')await move(x+(id==='hulk'?.25*dir:0),.51+(id==='cap'?-.14:id==='thor'?.14:0));await up();
   last=a.time;shots++;recentMove=id;results[b.zone]++;
   if([3,7,12].includes(results[b.zone]))await shot('boss'+b.zone+'a'+results[b.zone]);
   if(shots>130)throw Error('Too many '+JSON.stringify(v));
   await sleep(50);a=await read();continue
  }
  const candidates=b.targets.map(x=>({...x,p:a.hits.find(o=>o.id===x.id)})).filter(o=>o.p);
  const e=candidates.sort((x,y)=>p(x)-p(y))[0];
  function p(e){return e.kind==='fuel'?-2:e.kind==='relay'||e.kind==='medic'?-1:e.timer-(e.air>0?3:0)-(e.tag>0?2:0)}
  if(!e||a.time-last<Number(process.argv[3]||.72)){await sleep(35);a=await read();continue}
  let order=!shots?['hawkeye']:e.air>0?['thor','hulk','hawkeye','cap']:e.tag?['hulk','thor','cap','hawkeye']:e.kind==='relay'?['hawkeye','cap','hulk','thor']:['cap','hulk','thor','hawkeye'];
  let hero=order.find(k=>b.cool[k]<.09);if(!hero){await sleep(40);a=await read();continue}
  let {x,y}=e.p; x=Math.min(.92,Math.max(.08,x));y=Math.max(.19,Math.min(.77,y));
  const dx=hero==='hulk'?(x>.5?-.21:.21):0,dy=hero==='cap'?-.119:hero==='thor'?.11:0;
  await start(x,y);if(hero!=='hawkeye')await move(x+dx,y+dy);await up();last=a.time;shots++;results[b.zone]++;
  if(shots===3||shots===11||shots===23||shots===92)await shot('hit'+shots);
  if(shots>410)throw Error('Too many');
  await sleep(65);a=await read()
 }
 console.log('heroes',recent.stats, recent.combinations);
 if(Object.values(recent.stats).some(n=>n===0)||recent.combinations<1)throw Error('Missing team actions');await shot('fightEnd');console.log('FIGHT',a.mode,a.elapsed,a.life,a.errors,shots,results,recent.stats,recent.best,recent.combinations);if(a.mode==='lost'){throw Error('lost '+a.reason)}
}
async function spire(){
 let a=await stage(6);await shot('jump');a=await until(a=>a.hits.some(x=>x.label==='Jump now'));
 await drag(a,'widow','cap',3);a=await until(a=>a.phase===2);
 await start(.15,.7);let en=0;while(a.phase===2&&a.mode!=='lost'){
 let x=a.age<3.41?.15:a.age<5.78?.85:a.age<8.33?.15:a.age<10.88?.85:.15;
 await move(x,.67);if(a.age>4&&en===0){en++;await shot('skiff')}await sleep(40);a=await read()
 }
 await up();a=await stage(7);await shot('prince');
 for(let i=0;i<3;i++){
  a=await until(a=>a.hits.some(o=>o.id==='spell'&&o.label==='Return'));
  if(!i)await shot('returnSpell');
  await drag(a,'spell',['rune1','rune0','rune2'][i]);
  await until(a=>!a.hits.some(o=>o.id==='spell'&&o.label==='Return'));
 }
 a=await until(a=>a.hits.some(x=>x.label==='Exposed'));await drag(a,'hulk','loki',2);
 a=await until(a=>a.phase===1&&a.age>.32);await start(.38,.65);await until(a=>a.age>.88);await shot("staff");await up();
 a=await until(a=>a.phase===3&&a.hits.some(x=>x.label==='Strike'));await swipe(a,'gap')
}
async function last(){
 let a=await stage(8);await shot('rocket');await drag(a,'iron','incoming',3);a=await until(a=>a.phase===1);
 let press=false,seen=0;
 while(a.phase===1&&a.mode==='play'&&a.scene===8){
  let wall=a.hits.find(o=>o.id==='barrier');
  if(!press&&wall?.label==='Low grid'){await start(.5,.71);press=true}
  if(press&&wall?.label==='High grid'){await up();press=false}
  if(a.age>2+seen*4){await shot('soar'+seen);seen++}
  await sleep(40);a=await read()
 }
 if(press)await up();await until(a=>a.phase===2&&a.age>1.05);await shot('carrier');
 a=await stage(9);await shot('close');await start(.3,.58);
 while(a.phase===0&&a.mode==='play'||a.mode==='ready'){
  a=await read();const sh=a.hits.find(x=>x.id==='shard');if(sh)await move(sh.x,sh.y);await sleep(36)
 }
 await up();a=await until(a=>a.phase===1);await shot('return');
 await start(...hit(a,'core'));await up();a=await until(a=>a.phase===2&&a.age>1.54);await shot('catching');await drag(a,'hulk','iron');
 a=await until(a=>a.mode==='won',12500);console.log('wall seconds',(Date.now()-firstTouch)/1000);await sleep(1280);await shot('group');
 console.log('RESULT',a.mode,a.elapsed,a.errors,a.orders,a.saved,await value('[audioQA.status(),audioQA.rms(.15,1.98)]'))
 await archiveAudio(output+'/squad'+w+'.wav',[[.1,2.1],[6,8]])
 if(a.saved!==36||a.scene!==9)throw Error('Unexpected ending')
 await tap('#again');const reset=await until(a=>a.mode==='ready'&&a.clock>.8);await shot('again')
 if(reset.scene||reset.saved||reset.errors||logs.length)throw Error('Replay or console failed')
}
async function bossCheck(){
 await send('Page.navigate',{url:url+'?preview=titan'});let a=await stage(0);
 const readBoss=()=>until(a=>a.battle?.siege);
 const flick=(x,y)=>go(.5,.5,x,y,2);
 if(!a.bossOnly||a.battle.zone!==3)throw Error('Boss entry');
 await shot('titan');
 await flick(.21,.5);a=await until(a=>a.battle.siege.bank<-.82);
 console.log('left',a.battle.siege.bank);await shot('left');
 await until(a=>a.mode==='lost',65000);await shot('lost');
 await tap('#again');a=await stage(0);
 if(a.life!==3||a.battle.zone!==3||a.battle.siege.towers.length!==2)throw Error('Boss retry');
 await shot('retry');
 await flick(.79,.5);a=await until(a=>a.battle.siege.bank>.82);
 console.log('right',a.battle.siege.bank);await shot('right');
 for(const d of [1,-1]){
  a=await readBoss();
  for(let i=0;i<4&&a.battle.siege.towers.includes(d);i++){
   await until(a=>a.battle.cool.cap<.03);
   await flick(.5,.31);await until(a=>a.battle.cool.hulk<.03);
   await flick(.5+d*.26,.5);await until(a=>a.battle.cool.thor<.03);await flick(.5,.7);
   const startAt=(await readBoss()).elapsed;
   a=await until(a=>a.elapsed>startAt+1.1);
  }
 }
 a=await until(a=>a.battle.siege.stage===1&&a.battle.siege.wind<1.65);
 await shot('sparks');const prior=a.battle.wounds;
 await flick(.5-a.battle.siege.side*.27,.5);
 a=await until(a=>a.battle.siege.wind>3);
 console.log('avoid',a.battle.wounds,prior,a.txt);
 if(a.battle.wounds!==prior)throw Error('Failed to switch');
 await shot('dodge');
 a=await until(a=>a.battle.wounds!==prior||a.life<3);
 console.log('stay',a.battle.wounds,a.life);await shot('stay');
}
try{if(process.env.EXCERPT==='check')await bossCheck();else if(process.env.EXCERPT){
 await send('Page.navigate',{url:url+'?preview=battle'});await fight(0);await until(a=>a.mode==='won');await shot('victory');
 await archiveAudio(output+'/battle.wav',[[1,3],[6,9],[11,14]]);
 await tap('#again');await stage(0);await shot('again')
}else{await send('Page.navigate',{url});await square(w===320);await ship();await town();await fight();await spire();await last()}}finally{console.log(logs);finish()}
