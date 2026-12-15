import {events,send,value,viewport,tap,finish,sleep,screenshot,logs} from './client.mjs';
import {captureHook,archiveAudio} from './capture.mjs';
import fs from 'node:fs/promises';
const url='http://127.0.0.1:8776/endgame/',w=+process.argv[2],dir=process.argv[3],h=w===320?640:844;
await fs.mkdir(dir,{recursive:true});await viewport(w,h);
const code=await (await fetch(url+'src/game.js')).text();
events.set('Fetch.requestPaused',({requestId})=>void send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(code+';window.snap=()=>s&&({...s,shells:s.shells.map(b=>({...b,screen:view.project(b)})),foes:s.foes.map(b=>({...b,screen:view.project(b)})),threats:s.threats.map(b=>({...b,screen:view.project(b)})),points:[...document.querySelectorAll(".tag")].map(el=>{const r=el.getBoundingClientRect();return {x:(r.x+r.width/2)/innerWidth,y:(r.y+r.height/2)/innerHeight}})})').toString('base64')}));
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
 await until(a=>a.mode==='ready');await sleep(560);await shot('first');
 const point=async(type,p)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:p?[{x:Math.max(4,Math.min(w-4,p.x*w)),y:Math.max(25,Math.min(h-3,p.y*h))}]:[]});
 const finger=async(p,q=p,ms=62)=>{await point('Start',p);if(q!==p)await point('Move',q);await sleep(ms);await point('End')};
 const hold=async (p,cond)=>{await point('Start',p);await until(cond,8000);await point('End')};

 await tap('#pause');await sleep(180);await tap('#mute');await tap('#mute');await tap('#ok');
 await finger({x:.18,y:.38});
 await until(a=>a.trip?.i===0);
 await finger({x:.23,y:.76});await sleep(630);
 if((await get()).found!==0)throw Error('unexpected ricochet');
 await shot('miss');
 await finger({x:.27,y:.6},{x:.5,y:.31},145);
 await until(a=>a.found===7);await shot('return');
 await archiveAudio(dir+'/sample.wav',[[0,1.3]]);
}finally{console.log('end',logs);finish()}
