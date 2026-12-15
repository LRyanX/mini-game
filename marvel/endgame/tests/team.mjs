import {War} from '../src/war.js';
import {strict as assert} from 'node:assert';
const columns=[.18,.5,.82];
function trial(order,miss=false){
 const w=new War(()=>{},1);w.mode='play';
 const l=w.line;
 function until(test){
  for(let i=0;i<24*90;i++){
   if(test())return;
   assert.equal(w.mode,'play');
   w.tick(1/90)
  }
  assert.fail('timeout '+JSON.stringify([order,l.broken,l.dodges,w.t]))
 }
 // One continuous finger, including the cuts. New positions must survive the camera change.
 w.press({u:columns[order[0]],w:.74});
 for(const i of order){
  w.move({u:columns[i],w:.74});
  const b=l.foes[i];
  until(()=>b.assisted);
  assert.equal(l.order.hero,['iron','hulk','web'][i]);
  until(()=>l.film?.kind===b.kind);
  assert.ok(b.life>0);
  until(()=>b.life===0);
  assert.ok(l.film.impact)
 }
 until(()=>l.final);
 const boss=l.foes.at(-1);
 for(const dodge of miss?[true,false,true]:[true,true]){
  until(()=>boss.lock!=null);
  const n=l.dodges,turn=boss.turn;
  if(dodge)w.move({u:boss.lock<0?.84:.16,w:.74});
  until(()=>boss.turn>turn);
  assert.equal(l.dodges,n+Number(dodge));
  if(!dodge)assert.equal(l.film.mode,'revenge')
 }
 until(()=>w.stage===6);
 assert.equal(l.broken,4);assert.equal(l.dodges,2);
 assert.equal(l.retaliations,Number(miss));
 assert.ok(l.chain>0);
 assert.equal(w.aim,null);
 console.log('clear',order.join(''),w.total.toFixed(1),'s, missed',l.retaliations)
}
for(const order of [[1,0,2],[1,2,0],[2,1,0],[0,1,2],[0,2,1],[2,0,1]])trial(order);
trial([1,0,2],true);
