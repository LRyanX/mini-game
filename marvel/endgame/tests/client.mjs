import fs from 'node:fs/promises';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tab=await (await fetch('http://127.0.0.1:'+(process.env.CHROME_TEST_PORT??9331)+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve; ws.onerror=reject;});
const pending=new Map();
let counter=0;
export const events = new Map();
export const logs=[];
ws.onmessage=e=>{
  const v=JSON.parse(e.data);
  if(v.method && events.has(v.method)) events.get(v.method)(v.params);
  if (v.id && pending.has(v.id)) {
    const {resolve,reject}=pending.get(v.id);
    pending.delete(v.id);
    v.error?reject(new Error(v.error.message)):resolve(v.result);
  } else if (v.method==='Runtime.exceptionThrown') logs.push(v.params.exceptionDetails.exception?.description ?? v.params.exceptionDetails.text);
  else if (v.method==='Log.entryAdded' && v.params.entry.level==='error') logs.push(v.params.entry.text);
  else if (v.method==='Runtime.consoleAPICalled' && v.params.type==='error') logs.push(v.params.args.map(a=>a.description ?? a.value).join(' '));
};
export function send(method,params={}) {
  return new Promise((resolve,reject)=>{
    const id=++counter;
    pending.set(id,{resolve,reject});
    ws.send(JSON.stringify({id,method,params}));
  });
}
export async function value(expression) {
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description);
  return r.result.value;
}
export async function viewport(width,height) {
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true,screenOrientation:{type:'portraitPrimary',angle:0}});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
}
export async function ready(selector,valueExpected=null,max=18000) {
  const query=JSON.stringify(selector);
  const until=Date.now()+max;
  do {
    const content=await value(`(() => { const el=document.querySelector(${query}); if(!el||el.disabled||!el.getClientRects().length) return false; return el.textContent.trim(); })()`);
    if (content!==false && (valueExpected===null || content===valueExpected)) return content;
    await sleep(110);
  } while(Date.now()<until);
  throw Error('Missing visible element '+selector+' expected '+valueExpected+' logs '+JSON.stringify(logs));
}
export async function tap(selector) {
  const q=JSON.stringify(selector);
  const coordinates=await value(`(() => {const r=document.querySelector(${q})?.getBoundingClientRect(); if(!r||!r.width||!r.height) return null; return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  if (!coordinates) throw Error('Tap target not visible '+selector);
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[coordinates]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
export async function screenshot(path) {
  const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
  await fs.writeFile(path,Buffer.from(data,'base64'));
}
export {sleep};
export function finish() { ws.close(); }
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Network.setCacheDisabled',{cacheDisabled:true});
