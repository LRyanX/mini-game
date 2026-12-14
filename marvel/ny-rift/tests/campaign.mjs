import {choose} from './pilot.mjs';
import {Run} from '../src/mission.js';
import assert from 'node:assert/strict';
function advance(s,seconds){
 for(let i=0;i<Math.round(seconds*90);i++)s.tick(1/90)
}
const player=new Run(()=>{},()=>.37);
let start=0,prev=-1;
for(let i=0;i<3600&&player.mode!=='won';i++){
 if(prev!==player.index){console.log(player.index+1,player.step,player.time.toFixed(1));prev=player.index;start=player.time}
 const p=choose(player);
 if(p){const target={x:p.x,y:p.y};if(player.held)player.drag(target);else player.begin(target)}
 else player.release();
 advance(player,1/9);
 assert.equal(player.faults,0,player.text+' '+JSON.stringify(player.field));
 if(player.time-start>62)throw Error('stall at '+player.step+' '+JSON.stringify(player.foes))
}
console.log(player.mode,player.time,player.bursts,player.saved);
assert.equal(player.mode,'won');
assert(player.time>=180);
import {levels} from '../src/levels.js';
function startAt(name,seed=.37){
 const s=new Run(()=>{},()=>seed);s.index=levels.findIndex(o=>o.step===name);s.prepare();return s
}
for(const level of levels)for(const seed of [.13,.44,.75])for(let x=-4;x<=4;x+=2)for(let y=-3;y<6;y+=2){
 const s=startAt(level.step,seed);s.begin({x,y});
 for(let j=0;j<70*40&&!s.faults&&!s.done;j++)s.tick(.025);
 assert(!s.done,'stationary input cleared '+level.step+' '+x+','+y)
}
console.log('Stationary holds checked',levels.length*75);
// Thumb starts below the combat plane. Changing the sign of vertical
// displacement must never reverse a bank, even after a long hold.
for(const seed of [.07,.37,.89]){
 const swing=startAt('sling',seed);
 const low={x:0,y:-8};
 swing.begin(low);swing.drag({x:.04,y:-8.1});swing.release();advance(swing,1.41);
 assert.equal(swing.gain,0);
 swing.begin(low);
 for(const x of [-.52,.52,-.52])for(const y of [-8.84,-8,-7.4]){
  swing.drag({x,y});advance(swing,.42);
  const locked=swing.foes.filter(o=>o.lock);
  assert.equal(locked.length,3);
  assert.equal(Math.sign(swing.field.dx),Math.sign(x));
  assert(locked.every(o=>o.side===Math.sign(x)));
 }
 swing.cancel();assert(!swing.aligned);
 for(let n=0;n<2;n++){
  swing.begin(low);
  const x=seed===.37?0:n?.65:-.65;
  swing.drag({x,y:-8+(n%2?-.6:.6)});
  advance(swing,.4);
  const marked=swing.foes.filter(o=>o.lock);
  assert.equal(marked.length,3);
  swing.release();advance(swing,1.36);
  assert(marked.every(o=>o.dead));
  assert.equal(swing.gain,n+1);
  if(n===0){
   advance(swing,47);
   assert.equal(swing.faults,0);assert.equal(swing.gain,1);
   swing.begin(low);swing.drag({x:-1,y:-8});
   assert(!swing.aligned);assert(swing.field.dx<0);
   swing.release();assert(!swing.locked);
  }
 }
 advance(swing,.16);assert.equal(swing.step,'break');
}
function swipe(s,from,to){
 s.begin({x:from.x,y:from.y});s.drag({x:to.x,y:to.y});s.release()
}
const b=startAt('break');advance(b,.8);
const [light,heavy]=b.foes;
b.begin({...light});b.release();advance(b,.3);
assert.equal(b.gain,0);
swipe(b,light,heavy);assert.equal(b.field.events[0].kind,'throw');
advance(b,.21);assert(light.dead);assert.equal(heavy.hp,1);
swipe(b,{x:0,y:-4},heavy);
assert.equal(b.field.events.length,2);assert(b.field.events[1].follow);
advance(b,.26);assert.equal(b.gain,2);advance(b,.5);
assert(b.done);
const launch=startAt('break');
swipe(launch,launch.foes[1],{x:3,y:6});
advance(launch,.26);assert(launch.foes[1].air>0);
const counter=startAt('grip');
swipe(counter,counter.foes[0],counter.foes[1]);advance(counter,.28);
assert.equal(counter.gain,2);
assert.equal(counter.field.events[0].kind,'counter');
// Replay the same detonation with one scout moved well behind the front rank.
function blast(z){
 const m=startAt('mine'),v=m.foes[3];
 v.x=v.hx=m.foes[1].x+.7;v.y=v.hy=m.foes[1].y;v.z=v.hz=z;
 swipe(m,m.foes[0],m.foes[1]);advance(m,.21);return v.dead
}
assert(blast(22));assert(!blast(4));
// The same swipe must fail against intact gold armor, hit ice, and
// intercept an armored unit in the exposed part of its ram.
function punch(s,o){swipe(s,{x:o.x,y:-4.55},o);advance(s,.24)}
const block=startAt('break');advance(block,.62);
punch(block,block.foes[1]);assert.equal(block.foes[1].hp,3);assert(block.foes[1].block>0);
assert.equal(block.field.charge,0);assert.equal(block.combo,0);
const ram=startAt('break'),tank=ram.foes[1];advance(ram,tank.limit-.94);punch(ram,tank);assert(tank.dead);
const ice=startAt('ice'),crystal=ice.foes[0];
swipe(ice,crystal,{x:crystal.x,y:crystal.y+1.4});advance(ice,.24);
assert.equal(crystal.hp,2);punch(ice,crystal);assert(crystal.dead);
const gun=startAt('salvo');advance(gun,2.33);
const shell=gun.field.bolts[0];assert(shell.heavy);
swipe(gun,shell,{x:shell.x+1.95,y:shell.y+.1});advance(gun,.22);
assert.equal(gun.field.events[0].kind,'reflect');assert(gun.foes[0].dead);assert.equal(gun.lives,4);
const noBlock=startAt('salvo');advance(noBlock,4.37);assert.equal(noBlock.lives,3);
const pair=startAt('twins');advance(pair,.43);
swipe(pair,{x:0,y:6},{x:0,y:3});advance(pair,.26);assert(pair.foes[0].dead&&pair.foes[1].dead);assert.equal(pair.field.events[0].kind,'sever');
const hive=startAt('hive');const hiveSize=hive.need;
swipe(hive,hive.foes[0],{x:hive.foes[0].x,y:1});advance(hive,.24);
assert(hive.foes[0].dead);assert.equal(hive.need,hiveSize);
const split=startAt('hive');advance(split,5.1);assert.equal(split.need,hiveSize+2);
const veil=startAt('veil'),ghost=veil.foes[0];
punch(veil,ghost);assert.equal(ghost.hp,ghost.max);
veil.begin({...ghost});advance(veil,.5);veil.release();advance(veil,.28);assert(ghost.open>0);
punch(veil,ghost);assert(ghost.dead);
const swap=startAt('switch'),warden=swap.foes[0];
punch(swap,warden);assert.equal(warden.hp,4);
swipe(swap,warden,{x:warden.x,y:warden.y+1.45});advance(swap,.26);assert(warden.ice);
punch(swap,warden);assert(warden.dead);
const retry=startAt('veil');
for(let i=0;i<150&&!retry.field.beat;i++){
 const p=choose(retry);
 if(p)retry.held?retry.drag({...p}):retry.begin({...p});else retry.release();
 advance(retry,1/9)
}
assert.equal(retry.field.beat,1);const keep=retry.gain;
advance(retry,65);assert.equal(retry.mode,'lost');retry.lives=4;retry.retry();
assert.equal(retry.gain,keep);assert.equal(retry.mode,'flight');
console.log('Armor, counters, volley return, links, sealing, cloaking, phase switch, depth and retry passed');
// Mix direct contact, a web lift and an Iron Man chase with no loadout switch.
const duo=startAt('ice');
const [shard,guard,scout]=duo.foes;
punch(duo,shard);
swipe(duo,guard,{x:guard.x,y:guard.y+1.72});advance(duo,.26);
assert.equal(duo.field.charge,1);
swipe(duo,{x:guard.x,y:-4.65},guard);assert(duo.field.events.at(-1).duo);
advance(duo,.22);assert(guard.dead);assert.equal(duo.field.charge,0);
const armor=startAt('shell');
const [panel,core]=armor.foes;
punch(armor,core);assert.equal(core.hp,core.max);
swipe(armor,panel,{x:0,y:panel.y});advance(armor,.24);assert(!panel.dead);
swipe(armor,panel,{x:Math.sign(panel.hx)*5.85,y:panel.y});advance(armor,.24);assert(panel.dead);
console.log('Free combo and directional armor checks passed');
