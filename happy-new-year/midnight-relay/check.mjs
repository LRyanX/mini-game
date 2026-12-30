import assert from 'node:assert/strict'
import {Relay,targets,goal,distance} from './route.mjs'
let g=new Relay()
const advance=(sec)=>{for(let i=0;i<Math.round(120*sec);i++)g.tick(1/120)}
const city=n=>g.towns.find(c=>c.name===n)
assert.equal(g.towns.length,24)
assert.equal(goal,16)
assert.ok(distance(city('Sydney'),city('Perth')) < distance(city('Tokyo'),city('Perth')))
assert.ok(!g.send(3))
assert.ok(g.send(0))
advance(1.85);g.pick(0);assert.ok(g.planes[0].speed>2)
advance(1.85)
assert.equal(city('Sydney').state,'armed')
assert.equal(g.wins,0)
assert.ok(g.send(1,1))
advance(2.6);assert.ok(g.send(2,0))
advance(2.75);assert.equal(g.wins,1)
assert.ok(g.send(3,1))
advance(10.25)
assert.equal(g.wins,4);assert.equal(g.pairs,1);assert.equal(g.rocket,1)
assert.ok(g.send(4,1));assert.ok(g.send(5,0))
advance(1.85)
assert.ok(g.send(6));assert.equal(g.rocket,0)
advance(1.2)
assert.equal(city('Dubai').state,'armed')
advance(70)
assert.ok(g.done&&!g.won)
assert.equal(city('Vancouver').state,'miss')
console.log('OK: flight times, deadlines, dual-city reward, emergency delivery and missed finale')

import {Pilot,step,gate} from './flight.mjs'
const pilot = () => {const p=new Pilot();p.play=true;return p}
function advanceTo(p,t,hz=120){
 while(p.t+p.leg*28+1e-6<t&&!p.done)p.tick(1/hz)
}
for(let hz of [60,120]){
 let play=pilot(),idle=pilot(),stay=pilot()
 stay.move(-6)
 advanceTo(stay,22,hz)
 assert.equal(stay.count,4)
 assert.equal(stay.lit,0)
 advanceTo(idle,90,hz)
 assert.equal(idle.lit,0)
 assert.equal(idle.hits,2)
 for(let [t,x] of [[2,-6],[5,6],[7,-6],[11.5,6],[15.5,-6],[18,6]]){
  advanceTo(play,t,hz);play.move(x)
 }
 advanceTo(play,22,hz)
 assert.equal(play.count,8);assert.equal(play.lit,1)
 advanceTo(play,30,hz);play.turn(.51)
 advanceTo(play,30.3,hz);assert.equal(play.count,0)
 advanceTo(play,31,hz);assert.equal(play.count,1)
 for(let j=1;j<=5;j++){play.turn(step);advanceTo(play,31+j*2,hz)}
 assert.equal(play.count,6)
 const frozen=pilot();advanceTo(frozen,56.2,hz);frozen.braking=true
 advanceTo(frozen,78,hz);assert.equal(frozen.arrived,false)
 for(let [t,b] of [[59.82,true],[61.41,false],[64.1,true],[65.18,false],[68.02,true],[69.01,false],[71.88,true],[72.95,false]]){
  advanceTo(play,t,hz);play.braking=b
 }
 advanceTo(play,90,hz)
 assert.deepEqual([play.done,play.count,play.lit,play.hits,play.score],[true,4,3,0,10200])
}
assert.ok(gate(0,4.6)<.67&&gate(0,6.25)>.67)
console.log('OK: stationary wing misses, wheel dwell and snap, unmanned and stopped drop fail, perfect three-city run')
