import {events,send,value,viewport,tap,finish,sleep,screenshot,logs} from './client.mjs';
import {captureHook,archiveAudio} from './capture.mjs';
import fs from 'node:fs/promises';
const url=process.env.URL_GAME||'http://127.0.0.1:8776/sokovia/',w=+process.argv[2]||390,h=w===320?640:844,dir=process.argv[3]||'/tmp/skyqa/sok/f';
await fs.mkdir(dir,{recursive:true});await viewport(w,h);
const cut=Number(process.env.CUT||0);
const code=(await (await fetch(url+'src/game.js')).text()).replace('start(story)','start(story.slice('+cut+'))');
const hook=";window.snap=()=>({...s,pawns:Object.fromEntries(Object.entries(s.pawns).map(([id,a])=>[id,a.p])),drag:!!s.drag})";
events.set('Fetch.requestPaused',({requestId})=>void send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(code+hook).toString('base64')}));
await send('Fetch.enable',{patterns:[{urlPattern:url+'src/game.js*',requestStage:'Request'}]});
await send('Page.addScriptToEvaluateOnNewDocument',{source:captureHook+`
const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>cb(t*${Number(process.env.SPEED||1)}));
const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...args){let res=orig.apply(this,args);if(this instanceof DynamicsCompressorNode&&args[0] instanceof AudioDestinationNode) audioQA.connect(this.context,this);return res}`});
const get=()=>value('window.snap?.()');
const shot=async(name)=>{await screenshot(dir+'/'+name+'.png');const a=await get();console.log(name,a?.mode,a?.i,a?.hp,a?.saved,a?.elapsed?.toFixed(1),a?.hint)};
async function until(f,limit=30000){
 const end=Date.now()+limit;let a;
 do{if(logs.length)throw Error(logs[0]);a=await get();if(a&&f(a))return a;if(a?.mode==='lost')throw Error('Lost '+JSON.stringify(a.info));await sleep(36)}while(Date.now()<end);
 throw Error('Timeout '+JSON.stringify(a?.info)+' '+a?.i)
}
const touch=(type,x,y)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x==null?[]:[{x:w*x,y:h*y}]});
const begin=(x,y)=>touch('Start',x,y),move=(x,y)=>touch('Move',x,y),end=()=>touch('End');
async function swipe(k,x=.5,y=.58){await begin(x,y);if(k!=='tap')await move(x+({left:-.2,right:.2}[k]||0),y+({up:-.12,down:.12}[k]||0));await end();await sleep(64)}
const at=async(id)=>{const a=await until(a=>a.targets.some(t=>t.id===id));const q=a.targets.find(t=>t.id===id);await swipe('tap',q.x,q.y)};
async function chapter(i){
 if(i>cut&&process.env.SHOTS){await until(a=>a.i===i-cut&&a.ready);await sleep(70);await shot('cut'+i)}
 return until(a=>a.i===i-cut&&a.ready&&(a.t>.45||a.mode==='ready'))
}
async function start(){
 if(!cut){await chapter(0);await sleep(510);await shot('a0');await swipe('up');await until(a=>a.t>1);await shot('a1');await until(a=>a.t>3.2);await shot('a2');await until(a=>a.t>5.6);await shot('a3')}
 await chapter(1);if(cut===1)await swipe('tap');await shot('duel');
 if(process.env.DUELFAIL){
  await until(a=>a.mode==='lost');await shot('miss');await tap('#again');await chapter(1);await swipe('tap');await shot('reset')
 }
 for(let j=0;j<4;j++){
  let a=await until(a=>a.info.round===j&&a.info.diff>(j===2?-.29:-.79));
  await swipe(j===2?'down':[0,3].includes(j)?a.info.lock>0?'left':'right':'up');if(j===0)await shot('dash');
  await until(a=>a.info.safe);await swipe(['up','left','tap','down'][j]);
  await until(a=>a.info.strike>.38);await shot('impact'+j);
  await swipe(['down','right','up','left'][j]);
  await until(a=>a.info.strike>.84);await shot('follow'+j);
 }
}
async function seoul(){
 await chapter(2);await shot('train');
 for(let i=0;i<7;i++){
  const a=await until(a=>a.info.n===i&&a.info.until<(a.info.side?1.4:.68));
  await swipe(a.info.side?a.info.side>0?'left':'right':'up');
  if(i===1||i===2)await shot('rail'+i)
 }
 await until(a=>a.info.n===7);await swipe('down');await sleep(360);await shot('grab');
 let brakes=await until(a=>a.info.attack>2.95),side=0,cycles=0;
 await begin(.19,.61);
 while(brakes.info.velocity>0){
  if(brakes.info.heat[side]>.66){
   side=1-side;await move(side?.81:.19,.61);if(++cycles===1)await shot('brake')
  }
  await sleep(83);brakes=await get()
 }
 await end();
}
async function birth(){
 await chapter(3);await shot('tank');
 for(let i=0;i<3;i++){
  const a=await until(a=>a.info.flow>.6);
  await at('cell'+a.info.levels.indexOf(Math.max(...a.info.levels)));
 }
 for(const [t,n] of [[.97,'block'],[2.48,'spark'],[4,'vision'],[6.49,'worthy'],[7.94,'thor']]){
  await until(a=>a.info.awaken>t);await shot(n)
 }
}
async function rescue(){
 await chapter(4);await sleep(400);await shot('city');
 let a=await get(),i=0;const pick=(v)=>v.sites.filter(o=>o[0]!==v.route).sort((a,b)=>a[1]-b[1])[0]?.[0];
 await at('site'+pick(a.info));a=await get();
 while(a.i===4-cut&&a.mode==='play'){
  const v=a.info;
  if(v.alive&&v.cool<.06)await swipe('down');
  else if(v.lock<0&&pick(v)!=null)await at('site'+pick(v));
  if(a.t>3+i*6){await shot('air'+i);i++}
  if(a.t>41)throw Error('evac stalled');
  await sleep(90);a=await get()
 }
}
async function defense(){
 let a=await chapter(5);await shot('defense');a=await get();
 let was=-1;
 while(a.mode==='ready'||a.mode==='play'&&a.i===5-cut){
  const v=a.info;
  if(v.wave!==was){was=v.wave;await shot('line'+was)}
  const et=v.foes.sort((a,b)=>(a.k==='shield'?-1:a.ttl)-(b.k==='shield'?-1:b.ttl))[0];
  if(et){
   const p=a.targets.find(o=>o.id===et.id);
   const available=['cap','thor','hulk'].find(id=>v.cd[id]<.01);
   if(available&&p)await swipe(available==='cap'?'tap':available==='thor'?'down':p.x>.5?'left':'right',p.x,p.y+.056)
  }
  await sleep(155);a=await get();
  if(a.t>60)throw Error('defense too long')
 }
}
async function bridge(){
 await chapter(6);if(cut===6)await swipe('tap');await shot('bridge');
 for(let i=0;i<5;i++){
  const a=await until(a=>a.info.current===i&&a.info.jump<0&&a.info.ready);
  await swipe(a.info.side>0?'right':'left');if(i===2){await sleep(330);await shot('swing')}
 }
 await until(a=>a.info.current===5);await shot('boy');await swipe('up');await until(a=>a.info.got>3.32);await shot('silver')
}
async function boss(){
 await chapter(7);await shot('enemy');
 if(cut===7)await swipe('tap');
 let a=await get(),shown=new Set(),dodged=-1,used=-1,fired=0;
 const once=async(name)=>{if(!shown.has(name)){shown.add(name);await shot(name)}};
 while(a.i===7-cut&&a.mode==='play'){
  const v=a.info;
  if(v.phase==='end'){await once('down');break}
  if(v.phase==='drop')await once('fall');
  if(v.phase==='attack'||v.phase==='transfer'){
   if(v.phase==='transfer'){
    await once('network');
    if(process.env.DELAY&&v.links===2&&a.hp===3){
     if(v.remaining<=0)await once('counter')
    }else if(!v.cd.vision)await swipe('up')
   }
   else if(v.locked&&v.remaining>.15&&v.remaining<(v.move==='cut'?.49:.8)&&v.serial!==dodged){
    dodged=v.serial;
    if(v.move==='field'&&!v.cd.thor)await swipe('down');
    else await swipe(v.x<0?'right':'left');
   }else if(v.serial>0&&v.shift>=3.1&&(v.remaining>1||v.move==='field'||v.air)){
    await swipe('up')
   }else if(v.launch>.3&&v.throwT>3.63){await swipe('down')}
   else if(v.rep>.64&&v.remaining>.92&&v.move!=='field'){await swipe('tap');fired++}
   else if(v.rep>.53&&v.remaining<-.3&&v.phase!=='transfer'){await swipe('tap');fired++}
   if(v.locked&&v.remaining>.91)await once('warn'+v.move);
   if(v.fractured)await once('crush');
   if(v.air)await once('sky');
   if(v.shift<.72)await once('phase');
   if(v.throwT<.74)await once('hammer')
  }
  if(a.t>85)throw Error('Boss stalled '+JSON.stringify(v));
  if(a.t>used+1.4){used=a.t;console.log('fight',used.toFixed(1),v.hp,v.phase,v.move,v.links,a.hp)}
  await sleep(62);a=await get();if(a.mode==='lost')throw Error(JSON.stringify(a.info))
 }
 await until(a=>a.info.finishT>1);
 await shot('strike')
}
async function escape(){
 await chapter(8);if(cut===8)await swipe('tap');await shot('flight');
 let a=await get(),held=false,n=0;
 while(a.i===8-cut&&a.mode==='play'){
  const v=a.info;
  if(v.crack>=0){if(held)await end();break}
  const d=v.rocks?.[0];
  if(d){
   if(d.heavy){if(held)await end();held=false;await swipe('up')}
   else if(!held){await begin(d.x,d.y);held=true}
   else await move(d.x,d.y);
   if(d.i>=n){await shot('flight'+d.i);n=d.i+2}
  }else if(held){await end();held=false}
  await sleep(85);a=await get()
 }
 await until(a=>a.info.crack>1.38);await shot('core');await swipe('down');await until(a=>a.info.kick>1.83);await shot('split')
}
try{
 await send('Page.navigate',{url:url+'?v=en07'});if(process.env.FAIL){
   await chapter(cut);await swipe('tap');await until(a=>a.mode==='lost');await shot('lost');
   await tap('#again');await until(a=>a.mode==='ready'&&a.retries===1&&a.hp===3);await shot('retry')
 }
 if(cut<=1)await start();if(process.env.DUELONLY){await chapter(2);await shot('seoul')}else{
 if(cut<=2)await seoul();if(cut<=3)await birth();if(process.env.BIRTH){await chapter(4);await shot('afterBirth')}else{if(cut<=4)await rescue();if(cut===5)await swipe('tap');if(cut<=5)await defense();if(cut<=6)await bridge();if(cut<=7)await boss();if(process.env.BOSS){await chapter(8);await shot('after')}else{await escape();
 await until(a=>a.mode==='win',12000);await shot('win');console.log('won',await value('audioQA.status()'))
 if(!cut)await archiveAudio(dir+'/sound.wav',[[1,4],[7,10],[16,19]]);
 await tap('#again');await until(a=>a.mode==='ready'&&a.i===0);await shot('again')}}}
}finally{console.log('logs',logs.slice(0,3));await shot('last');finish()}
