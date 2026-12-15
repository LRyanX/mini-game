import {send,viewport,ready,tap,logs,finish,value,sleep,screenshot} from './client.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const w=+process.argv[2]||320,dir=process.argv[3];
await fs.mkdir(dir,{recursive:true});
const snap=n=>screenshot(dir+'/'+n+'.png');

try{
 await viewport(w,640);
 await send('Page.navigate',{url:'http://127.0.0.1:8776/infinity-war/?v=en01&arena=2'});
 await ready('h1','Bifrost');await sleep(500);await snap('open');
 await tap('#menu');await tap('#sound');await ready('#sound','Sound off');await tap('#sound');await tap('#sandbox');await ready('#goal','Practice  0 / 5');
 for(const k of [2,4,1,8,16,32]){await tap('#g'+k);await sleep(1040)}
 await snap('six');
 await sleep(1500);assert.equal(await value("document.querySelector('#mana').textContent"),'∞');
 console.log('free: six activated, life',await value("document.querySelector('#life').innerText"));
 await tap('#menu');await tap('#sandbox');await ready('#goal','Defeat  0 / 5');
 await tap('#g2');
 await ready('#primary','Retry',95000);await snap('lost');console.log('defeat',await value("document.querySelector('#description').innerText"));
 await tap('#primary');await ready('#life','215');await sleep(240);await snap('restart');
 console.log('restart',await value("document.querySelector('header').innerText"));
 assert.deepEqual(logs,[])
}finally{console.log('errors',logs);finish()}
