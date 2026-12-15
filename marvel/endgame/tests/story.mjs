import {events,send,value,viewport,tap,finish,sleep,screenshot,logs} from './client.mjs';
import {captureHook,archiveAudio} from './capture.mjs';
import fs from 'node:fs/promises';
const url='http://127.0.0.1:8776/endgame/',w=+process.argv[2],dir=process.argv[3],h=w===320?640:844;
await fs.mkdir(dir,{recursive:true});await viewport(w,h);
const code=await (await fetch(url+'src/game.js')).text();
events.set('Fetch.requestPaused',({requestId})=>void send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(code+';window.snap=()=>s&&({...s,jewels:(s.trip?.items||[]).map(b=>view.gem(b)),shells:s.shells.map(b=>({...b,screen:view.project(b)})),foes:s.foes.map(b=>({...b,screen:view.project(b)})),threats:s.threats.map(b=>({...b,screen:view.project(b)})),points:[...document.querySelectorAll(".tag")].map(el=>{const r=el.getBoundingClientRect();return {x:(r.x+r.width/2)/innerWidth,y:(r.y+r.height/2)/innerHeight}})})').toString('base64')}));
await send('Fetch.enable',{patterns:[{urlPattern:url+'src/game.js*',requestStage:'Request'}]});
await send('Page.addScriptToEvaluateOnNewDocument',{source:captureHook+`
const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>cb(t*${Number(process.env.SPEED||1)}));
const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...args){let res=orig.apply(this,args);if(this instanceof GainNode&&args[0] instanceof AudioDestinationNode) audioQA.connect(this.context,this);return res}`});
const get=()=>value('window.snap?.()');
const shot=async n=>{await screenshot(dir+'/'+n+'.png');const a=await get();console.log(n,a?.stage,a?.t.toFixed(2),a?.mode,a?.hp,a?.kills,a?.wave,logs.slice(0,1))};
const touch=(type,x=.24)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type=='End'?[]:[{x:w*x,y:h*.93}]});
async function until(f,max=30000){
 const timeout=Date.now()+max;
 while(Date.now()<timeout){if(logs.length)throw Error(logs[0]);const s=await get();if(s&&f(s))return s;await sleep(36)}
 throw Error('timeout')
}
await send('Page.navigate',{url:url+'?v=4&act='+(process.env.ACT||'past')});
try{
 await until(a=>a.mode==='ready'||a.mode==='play');await sleep(560);await shot('first');
 const point=async(type,p)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:p?[{x:Math.max(4,Math.min(w-4,p.x*w)),y:Math.max(25,Math.min(h-3,p.y*h))}]:[]});
 const finger=async(p,q=p,ms=62)=>{await point('Start',p);if(q!==p)await point('Move',q);await sleep(ms);await point('End')};
 const hold=async (p,cond)=>{await point('Start',p);await until(cond,8000);await point('End')};
 let latchAt=null,later=0,snaps=new Set(),prev=-1,loss=0;
 for(let i=0;i<5600;i++){
  const a=await get();if(logs.length)throw Error(logs[0]);
  if(a.mode==='lost'){latchAt=null;
   console.log("stats",a.line?.broken,a.line?.thrusts,a.line?.counters);
   await shot('loss'+a.stage);if(loss++>=1)break;await tap('#ok');await sleep(410);prev=-1;continue
  }
  if(a.mode==='won'){await sleep(180);await shot('won');await tap('#ok');await sleep(700);await shot('replay');break}
  if(process.env.PAST&&a.stage!==5){await shot('arrived');break}
  if(process.env.ONLY&&a.stage!==1){await shot('breakthrough');break}
  if(a.line?.film){
   const f=a.line.film,mark='impact-'+f.hero+'-'+f.kind;
   if(f.age>.712&&!snaps.has(mark)){
    await shot(mark);snaps.add(mark);
    console.log('contact',f.hero,f.kind,a.line.orders,a.line.chain,a.line.retaliations)
   }
   await sleep(41);continue
  }
  if(a.stage===1&&process.env.ONLY){
   if(process.env.TAPS&&loss===0){await finger({x:.58,y:.55});continue}
   for(const [j,t] of [1.4,2.88,4.16,5.7,6.25,6.91,8.35,10.16,13,21].entries())if(a.t>=t&&!snaps.has('take'+j)){await shot('take'+j);snaps.add('take'+j);break}
  }
  if(a.stage!==prev){console.log('ACT',a.stage,a.total);prev=a.stage;later=0}
  const mark=a.stage+'-'+Math.floor(a.t/7);
  if(!snaps.has(mark)&&a.t>1.72){await shot(mark);snaps.add(mark)}
  if(a.finish){
    if(a.stage===3&&a.finish<4.24&&!snaps.has('snap')){await shot('snap');snaps.add('snap')}
    if(a.stage===3&&a.finish<1.84&&!snaps.has('ash')){await shot('ash');snaps.add('ash')}
    await sleep(100);continue}
  if(a.stage===6){
   const shell=a.shells.at(-1);
   if(shell&&!shell.done&&later!==shell.at){
    await finger(shell.screen);later=shell.at
   }else if(!shell)await finger({x:.51,y:.6})
  }else if(a.stage===5){
   const trip=a.trip;
   if(a.revive){
    if(a.revive>.93&&!snaps.has('undo')){await shot('undo');snaps.add('undo')}
   }else if(!trip){
    const door=a.points[+(process.env.DOOR||0)];
    if(door)await finger({x:door.x,y:door.y-.079});
   }else if(trip.age>.38){
    const i=trip.i;
    if(!snaps.has('scene'+i)){
     snaps.add('scene'+i);await shot('scene'+i)
    }
    if(trip.cliff&&trip.age-trip.cliff>.22&&!snaps.has('cliff')){
     await shot('cliff');snaps.add('cliff')
    }
    if(trip.throw||trip.cliff||trip.done!=null){await sleep(48);continue}
    if(!i&&!trip.tries&&process.env.MISS){
     await finger({x:.78,y:.78});await sleep(250);await shot('miss');continue
    }
    if(i===0){
     await finger({x:.27,y:.61},{x:.58,y:.26},122);
     await sleep(249);await shot('shield')
    }else if(i===1){
     await point('Start',{x:.19,y:.31});
     for(let j=1;j<=12;j++){await point('Move',{x:.19+j*.052,y:.31+.031*Math.sin(j/3)});await sleep(23)}
     await point('End');await shot('storm')
    }else{
     const b=(await get()).jewels[0];
     if(b){
      await point('Start',b);
      for(let j=1;j<=7;j++){await point('Move',{x:b.x+(.4-b.x)*j/7,y:b.y+(.55-b.y)*j/7});await sleep(31)}
      await point('End')
     }
    }
   }
  }else if(a.stage===4){
   if(a.t>3&&!a.handOver)await finger({x:.26,y:.55},{x:.74,y:.45},180)
  }else if(a.stage===0){
   if(a.boss&&!a.cd&&a.points[0]){await hold({x:a.points[0].x,y:a.points[0].y+.143},k=>k.aim?.charge>.86||k.mode==='lost'||!!k.finish);continue}

   const foes=a.foes.filter(b=>!b.dead).sort((x,y)=>y.z-x.z);
   if(!a.cd&&foes.length){
    const b=foes[0],group=foes.filter(o=>Math.abs(b.x-o.x)<3.7&&Math.abs(b.z-o.z)<4.2);
    const q=group.reduce((v,b)=>({x:v.x+b.screen.x/group.length,y:v.y+b.screen.y/group.length}),{x:0,y:.032});
    await hold(q,k=>k.aim?.charge>.81||k.mode==='lost'||!!k.finish)
   }
  }else if(a.stage===1){
   if(a.t>6.7&&a.t>=later){
    const l=a.line;
    const boss=l.final&&l.foes.at(-1);
    let dst;
    if(boss&&boss.lock!=null&&Math.abs(boss.lock-l.x)<2.7){
     if(process.env.ONLY)await shot('purple'+l.dodges);
     dst=boss.lock>0?.12:.88
    }else if(!boss&&!l.locked){
     dst=l.foes[0].life?.18:l.foes[2].life?.82:.5
    }
    if(dst!=null){
     const x=.5+l.x/18;
     await point('Start',{x,y:.8});
     for(let j=1;j<=7;j++){await point('Move',{x:x+(dst-x)*j/7,y:.8});await sleep(28)}
     await point('End');later=a.t+.82;
     if(process.env.ONLY&&boss)await shot('escape'+l.dodges);
    }
   }
  }else if(a.stage===2){
   const r=a.swing,q=r.obstacles.find(o=>!o.done);
   if(latchAt!==null&&a.t-latchAt>.83){await point('End');latchAt=null}
   const d=q?q.at-a.dist:0;
   if(process.env.STILL&&!loss){await sleep(70);continue}
   if(q&&q.at!==later&&latchAt===null&&q.type!=='high'&&d<r.v*(q.type==='low'?1.38:1.61)){
    const side=q.type==='left'?1:q.type==='right'?-1:q.type==='jet'?q.side:Math.sign(-r.x)||1;
    await point('Start',{x:.5+side*.27,y:.71});latchAt=a.t;later=q.at
   }
   if(process.env.RUN&&q&&d>0&&d<6&&q.at<165&&!snaps.has('bar'+q.at)){
    await shot('bar'+q.at);snaps.add('bar'+q.at)
   }
  }else if(a.stage===3&&a.t>1.95){
   await shot('readySnap');
   await point('Start',{x:.36,y:.69});
   for(let j=0;j<=8;j++){await point('Move',{x:.36+.03*j,y:.69-.027*j});await sleep(43)}
   await shot('pinch');await point('End')
  }
  await sleep(55)
 }
}catch(e){console.log(e.message,logs.slice(0,1));await screenshot(dir+'/error.png');process.exitCode=1}
console.log('end',logs);finish()
