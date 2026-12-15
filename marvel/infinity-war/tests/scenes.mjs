import {send,viewport,ready,tap,logs,finish,value,sleep,screenshot} from './client.mjs';
import fs from 'node:fs/promises';
const w=+process.argv[2]||390,dir=process.argv[3];
await fs.mkdir(dir,{recursive:true});await viewport(w,w===320?640:844);
try{
 for(let i=1;i<=4;i++){
  await send('Page.navigate',{url:'http://127.0.0.1:8776/infinity-war/?v=en01&arena='+i%4});
  await ready('h1',['New York','Wakanda','Bifrost','Time Rift'][i%4]);await sleep(710);
  await screenshot(dir+'/a'+i+'.png');console.log(i,logs);
 }
}finally{finish()}
