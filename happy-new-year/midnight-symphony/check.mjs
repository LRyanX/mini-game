import assert from 'node:assert/strict'
import {Show} from './show.mjs'
const s=new Show()
const first=s.fire(19,39)
assert.equal(first.at,.5)
s.step(.49);assert.equal(s.stars,0)
s.step(.5);assert.equal(s.stars,3)
s.step(18)
assert.equal(s.queue[0].at,18.5)
assert.equal(s.queue[0].x,19)
s.step(18.5);assert(s.events.some(e=>e.q?.echo))
const late=new Show()
late.step(5.98);assert.equal(late.fire(50,24).at,6)
late.step(6.2);assert.equal(late.wave,1)
assert.equal(late.events.filter(e=>e.type==='burst').length,1)
for(let big of [true,false]){
 const b=new Show();b.step(18)
 b.targets=[{x:50,y:33,hp:2,kind:'star',g:0,id:0}]
 b.blast({x:50,y:33,at:18.5,big})
 assert.equal(b.stars,+big)
}
const risk=new Show()
risk.step(36)
const m=risk.targets.find(b=>b.kind==='mine')
risk.blast({x:m.x,y:m.y,echo:true,at:36.5})
assert.equal(m.hp,1)
risk.blast({x:m.x,y:m.y,at:37})
assert.equal(m.hp,0)
const bell=new Show()
bell.step(54)
bell.blast({x:50,y:33,at:54.5})
assert.equal(bell.clocks,0)
bell.targets.filter(b=>b.kind==='star').forEach(b=>b.hp=0)
bell.blast({x:50,y:33,at:55})
assert.equal(bell.clocks,1);assert.equal(bell.stars,4)
const idle=new Show()
idle.step(86);assert(!idle.won);assert.equal(idle.wave,12);assert.equal(idle.fire(10,10),null)
for(const style of ['repeat','aim']){
 let game=new Show()
 for(let i=0;i<72;i++){
  game.step(i)
  const b=game.targets.find(n=>n.hp&&n.kind==='star')
  if(style==='repeat'||!b)game.fire(50,33)
  else game.fire(b.x,b.y)
 }
 game.step(72);assert.equal(game.won,style==='aim')
 console.log(style,game.stars,'stars',game.duets,'assists')
}
console.log('OK: beat sync, wave boundary, replay, ice, hazard, clock, win/loss')
