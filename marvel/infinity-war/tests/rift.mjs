import {events,send,value,viewport,tap,finish,sleep,screenshot,logs} from './client.mjs';
import {captureHook,archiveAudio} from './capture.mjs';
import fs from 'node:fs/promises';
const url='http://127.0.0.1:8776/infinity-war/',w=+process.argv[2]||390,h=w===320?640:844,dir=process.argv[3];
await fs.mkdir(dir,{recursive:true});await viewport(w,h);
const code=await (await fetch(url+'src/game.js')).text();
events.set('Fetch.requestPaused',({requestId})=>void send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(code+';window.snap=()=>s&&({cut:[s.me,...s.opponents()].some(b=>{const q=project(s.center(b));return q.x<0||q.x>w||q.y<h*.105||q.y>h*.78}),target:(b=>b&&({...profile(b),kind:b.kind,phase:state(s,b),charging:b.warning>0,near:s.opponents().filter(o=>b.p.distanceTo(o.p)<4.7).length,sky:!!s.sky}))(s.melee.target()),me:s.me.p,used:s.used,lock:s.melee.lock?.kind,hits:s.melee.hits,misses:s.melee.misses,action:!!s.melee.action,kind:s.melee.action?.kind,contact:!!s.melee.action?.hit,gap:s.melee.maxGap,stage:s.stage,mode:s.mode,t:s.t,casts:s.melee.casts,cd:gems.map(([bit])=>s.melee.cooldown(bit)),wait:s.melee.pending||(!s.melee.action?.hit&&s.melee.action?.mask),energy:s.energy,hp:s.me.hp,impacts:s.impacts,breaks:s.breaks,combo:[...s.combos],teleports:s.teleports,returns:s.returns,free:s.free,fall:s.land.blocks.map(b=>b.fraction),objects:s.bodies.filter(b=>b.live).map(b=>({warning:b.warning,turned:b.confuse,k:b.kind,hp:b.hp,e:b.person&&b!==s.me,team:b.team,frozen:b.frozen,...(actors.get(b)?.tagPoint||focus(b))}))})').toString('base64')}));
await send('Fetch.enable',{patterns:[{urlPattern:url+'src/game.js*',requestStage:'Request'}]});
await send('Page.addScriptToEvaluateOnNewDocument',{source:captureHook+`
const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>cb(t*${Number(process.env.SPEED||1)}));
const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...args){let res=orig.apply(this,args);if(this instanceof DynamicsCompressorNode&&args[0] instanceof AudioDestinationNode) audioQA.connect(this.context,this);return res}`});
const get=()=>value('window.snap?.()');
const shot=async n=>{await screenshot(dir+'/'+n+'.png');const s=await get();console.log(n,s?.stage,s?.t.toFixed(1),s?.mode,s?.hp,s?.combo,s?.impacts,s?.breaks,s?.teleports,s?.returns,s?.fall,logs.slice(0,1))};
const touch=(type,p)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:p?[{x:p.x,y:p.y}]:[]});
const point=async(a,b)=>{await touch('Start',a);if(b){await touch('Move',b);await sleep(95)}await touch('End');await sleep(48)};
async function until(f,max=30000){
 const timeout=Date.now()+max;
 while(Date.now()<timeout){if(logs.length)throw Error(logs[0]);const s=await get();if(s&&f(s))return s;await sleep(60)}
 throw Error('timeout')
}
await send('Page.navigate',{url:url+'?v=en01'+(process.env.EXTRA||'')});
try{
 await until(a=>a.mode==='ready');await sleep(650);await shot('first');
 await tap('#menu');await sleep(200);await shot('menu');await tap('#primary');
 const press=async bit=>{await tap('#g'+bit);await sleep(80)};
 if(process.env.LOSS){
  await point((await get()).objects.find(o=>o.k==='web'));
  await until(a=>a.mode==='lost',120000);await sleep(1600);await shot('loss');
  await tap('#primary');await sleep(820);await shot('retry')
 }else if(process.env.FULL||process.env.BLIND){
  for(let j=0;j<4;j++){
   let next=0,n=0,tried=-1,frames=0,cut=0;
   for(let k=0;k<1900;k++){
    const a=await get();if(['won','lost'].includes(a.mode))break;
    if(logs.length)throw Error(logs[0]);
    frames++;if(a.cut)cut++;
    if(a.t>=next&&a.energy>=(process.env.BLIND?20:40)&&!a.wait&&a.target){
     const can=m=>a.cd[Math.log2(m)]<=0;
     const t=a.target;
     const threat=a.objects.filter(o=>o.e&&o.warning>0&&!o.turned).sort((x,y)=>x.warning-y.warning)[0];
     const fragile=t.phase==='crystal'||t.phase==='stopped';
     let bit;
     if(process.env.BLIND)bit=[1,2,4,8,16,32].find(can);
     else if(threat&&can(16)&&!fragile){
      if(t.kind!==threat.k)await point(threat);
      bit=16
     }else if(fragile)bit=[1,32,2,16].find(can);
     else if(t.sky&&can(2))bit=2;
     else if(a.hp<177&&can(32))bit=32;
     else if(t.near>1&&can(4))bit=4;
     else if(t.near>1&&can(1))bit=1;
     else if(threat&&can(8))bit=8;
     else bit=[2,4,1,8,32].find(can);
     if(bit&&can(bit)){
      await press(bit);n++;next=a.t+(process.env.BLIND?.22:2.48);
     }
    }
    if(n>0&&n%5===1&&tried!==n){tried=n;await sleep(115);await shot('arena'+j+'-'+n)}
    await sleep(62)
   }
   const a=await get();
   console.log('STAGE',j,a.mode,a.t,a.hp,a.hits,a.casts,a.used,'frames',frames,'cut',cut);
   for(let z=0;z<100&&await value('document.querySelector("#sheet").hidden');z++)await sleep(100);
   await shot('result'+j);await tap('#primary');await sleep(800);
   if(a.mode==='lost'){await shot('retry');break}
   if(j===3){await sleep(3600);await shot('snap');await tap('#primary');await sleep(990);await shot('replay')}
  }
 }else{
  await tap('.fault:not([hidden])');await sleep(190);await shot('fracture');
  await press(2);await sleep(660);await shot('pull');
  await sleep(515);await shot('crash');await sleep(700);await shot('rubble');
  await press(8);await sleep(840);await shot('clock');await sleep(1050);await shot('restored');
  await press(4);await sleep(760);await shot('crystal');await sleep(730);
  await press(1);await sleep(560);await shot('blast');await sleep(860);await shot('after');
  await archiveAudio(dir+'/review.wav',[[0,6]])
 }
} catch(e){console.log(e.message,logs.slice(0,2));await screenshot(dir+'/error.png');process.exitCode=1}
console.log('end',logs);finish()
