import {War} from '../src/war.js';
import {strict as assert} from 'node:assert';
function run(u,y){
 const w=new War(()=>{},1);w.mode='play';
 const p={u:.5,w:.6},q={u,w:y};
 w.press(p);w.move(q);w.release(q);
 for(let i=0;i<9*90;i++)w.tick(1/90);
 return w
}
for(const [i,u] of [.16,.5,.84].entries()){
 const w=run(u,.62),l=w.line;
 assert.equal(l.foes[i].kind,l.locked);
 assert.ok(l.foes[i].assisted);
 assert.equal(l.orders,1);
 assert.ok(l.foes[i].life<l.foes[i].max);
 assert.ok(l.thrusts>0);
 for(const y of [.1,.95]){
  const other=run(u,y);
  assert.deepEqual(other.line,l);
 }
}
const idle=run(.5,.55);
for(let i=0;i<120*90&&idle.mode==='play';i++)idle.tick(1/90);
assert.equal(idle.mode,'lost');
assert.equal(idle.line.broken,1);
console.log('OK · any height, automatic team attack, no stationary clear');
