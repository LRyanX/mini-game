import {events,send,value,viewport,tap,finish,sleep,screenshot,logs} from './client.mjs';
import {captureHook,archiveAudio} from './capture.mjs';
import fs from 'node:fs/promises';
const url='http://127.0.0.1:8776/endgame/',w=+process.argv[2],dir=process.argv[3],h=w===320?640:844;
await fs.mkdir(dir,{recursive:true});await viewport(w,h);
const code=await (await fetch(url+'src/game.js')).text();
events.set('Fetch.requestPaused',({requestId})=>void send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(code+';window.snap=()=>s&&JSON.parse(JSON.stringify(s))').toString('base64')}));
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
await send('Page.navigate',{url:url+'?act=storm'});
try{
 await until(a=>a.mode==='ready');await sleep(500);await shot('first');
 const thunder=async(x,y)=>{await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x*w,y:y*h}]});await sleep(930);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
 await thunder(.5,.55);await sleep(265);await shot('leap');await sleep(300);await shot('impact');await sleep(1350);await shot('field');
 await archiveAudio(dir+'/review.wav',[[0,3]]);
 await until(s=>s.mode==='lost',70000);await shot('lost');await tap('#ok');await sleep(420);await shot('retry');
 await thunder(.07,.83);await sleep(740);await shot('side')
}catch(e){console.log(e.message,logs.slice(0,1));await screenshot(dir+'/error.png');process.exitCode=1}
console.log('end',logs);finish()
