import {send,viewport,ready,tap,logs,finish,value,sleep,screenshot} from './client.mjs';
import assert from 'node:assert/strict';
const url=process.env.URL_GAME||'http://127.0.0.1:8776/sokovia/';
try{
 await viewport(320,640);
 for(const [name,no,title] of [['duel','02','Hulk Unleashed'],['birth','04','Vision Is Born'],['church','06','Hold the Core'],['ultron','08','Ultron Strikes']]){
  await send('Page.navigate',{url:url+'?v=en07&fight='+name});
  await ready('h1',title);await ready('#no',no+' / 09');await sleep(340);
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:105,y:340}]});
  await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:215,y:340}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await sleep(480);
  console.log(name,await value("document.querySelector('#tip').innerText"));
  assert.deepEqual(logs,[])
 }
}finally{finish()}
