import {strict as assert} from 'node:assert'
import {Parade, distance, sideSpot, sectors, tau, fuseRadius} from './parade.mjs'

function run(a,x,z,time){
 const n=Math.ceil(time*90)
 for(let i=0;i<n;i++)a.step(time/n,x,z)
}
function to(a,x,z){
 let dx=x-a.p.x,dz=z-a.p.z,d=Math.hypot(dx,dz)
 if(d>0)run(a,dx/d,dz/d,d/6.4)
}
function ring(a,dir=1){
 for(let i=1;i<=9;i++){
  const theta=Math.PI/2+dir*i*tau/8
  to(a,-8+Math.cos(theta)*fuseRadius,-2+Math.sin(theta)*fuseRadius)
 }
}
for(let dir of [-1,1]){
 let b=new Parade()
 b.start();to(b,-8,1.65);run(b,0,0,1)
 let n=b.stations[1].n
 assert(n>0&&n<sectors)
 run(b,0,0,5);assert.equal(b.stations[1].n,n)
 ring(b,dir);assert(b.stations[1].lit)
}
function play(lean){
 const log=[],a=new Parade(type=>log.push(type))
 run(a,0,0,1);assert.equal(a.left,75)
 a.start();run(a,0,-1,1.44)
 assert(a.stations[0].lit);assert.equal(a.chain.length,0)
 to(a,-8,1.65);ring(a)
 assert(a.stations[1].lit)
 to(a,-1,2);to(a,8,2.1)
 run(a,lean,-1,.61);run(a,0,-1,.83)
 assert(log.includes('jump')&&log.includes('land'))
 return {a,log}
}
const miss=play(0)
assert(!miss.a.stations[2].lit&&miss.log.includes('miss'))
run(miss.a,0,0,3)
assert(miss.a.chain.every(b=>b.y<.01))
to(miss.a,0,-15);run(miss.a,0,0,6)
assert(!miss.a.stations[3].lit)
const {a,log}=play(.47)
assert(a.stations[2].lit)
to(a,7,-11);to(a,0,-10);to(a,0,-15)
assert(a.atCenter);assert(!a.stations[3].lit)
run(a,0,0,.5);run(a,.65,0,.21)
assert.equal(a.hold,0)
run(a,0,0,5)
assert(a.rearm&&a.state==='race')
while(Math.abs(a.sleds[2].x)<6||a.sleds[2].x*a.sleds[2].dir<0)run(a,0,0,.05)
run(a,.6,0,.06);run(a,0,0,2.35)
assert.equal(a.state,'win')
for(let i=0;i<4;i++)assert(distance(a.chain[i],sideSpot(i))<.3)
assert(log.includes('link'))
const b=new Parade()
b.start();run(b,0,0,76);assert.equal(b.state,'lose')
const c=new Parade()
c.start();to(c,13,14);assert(c.boost>0)
console.log('OK: escort, both fuse directions, stationary, miss vs air steering, locked finale, regrouping, win, timeout, balloon')


const direct=new Parade()
direct.start()
run(direct,1,0,.12)
assert(direct.p.x>.5&&direct.p.z===18)
let x=direct.p.x
run(direct,-1,0,1/90)
assert(direct.p.x<x)
run(direct,0,-1,1/90)
assert(direct.p.z<18)
const z=direct.p.z
run(direct,0,1,1/90)
assert(direct.p.z>z)
const stop=direct.p.z
run(direct,0,0,.4)
assert(direct.p.z-stop<.2)
const drained=new Parade()
drained.start()
run(drained,0,-1,13/6.4)
run(drained,0,0,20)
assert.equal(drained.state,'lose')
assert.equal(drained.reason,'Sled collision')
assert.equal(drained.lives,0)
assert.equal(drained.hits,3)
assert(drained.left>50)
const saved=new Parade()
saved.start();saved.fault('Sled collision',saved.p);saved.fault('Sled collision',saved.p)
assert.equal(saved.lives,2)
to(saved,13,14)
assert.equal(saved.lives,3)
assert(saved.boost>0)
const fuse=new Parade()
fuse.start();to(fuse,-8,1.65);to(fuse,-11.65,-2)
const count=fuse.stations[1].n
to(fuse,-14,-2);run(fuse,0,0,5.3)
assert.equal(fuse.stations[1].n,count-2)
console.log('OK: direct movement, instant reversal, braking, life loss, shield, healing, fuse decay')
