// Exercise the unmodified entry point without source interception.
import {send,viewport,ready,tap,logs,finish,value,sleep} from './client.mjs';
import assert from 'node:assert/strict';
const url=process.env.URL_GAME||'http://127.0.0.1:8776/sokovia/';
try{
 await viewport(390,844);
 await send('Page.navigate',{url:url+'?v=en07'});
 await ready('#tip','Swipe to awaken Ultron');
 console.log('loaded',await value('document.querySelector("#no").textContent'));
 await tap('#volume');assert.equal(await value('document.querySelector("#volume").ariaLabel'),'Unmute');
 await tap('#volume');assert.equal(await value('document.querySelector("#volume").ariaLabel'),'Mute');
 for(const [type,y] of [['Start',506],['Move',308],['End',0]]){
  await send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:y?[{x:160,y}]:[]})
 }
 await ready('h1','Hulk Unleashed');await sleep(580);
 console.log('chapter 2',await value('document.querySelector("#story").textContent'));
 assert.deepEqual(logs,[]);
 console.log('clean')
}finally{finish()}
