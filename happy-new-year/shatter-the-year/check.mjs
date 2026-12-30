import {strict as assert} from 'node:assert'
import {Arena,cut,cast,shot,support,pairBehind} from './arena.mjs'

const advance=(a,seconds)=>{for(let i=0;i<seconds*90;i++)a.step(1/90)}
function fire(a,x,y,view=.236){
 const {obj,dir,point}=cast(a,shot(view,x,y))
 a.hit(obj,dir,point);advance(a,3.6)
 return obj
}
const corners=[{x:-1,z:-1},{x:1,z:-1},{x:1,z:1},{x:-1,z:1}]
assert(support(corners,0,0).margin>0)
assert(support(corners.slice(0,2),0,0).margin<0)
assert(support([corners[0],corners[2]],0,0).margin>0)
assert(support([corners[0],corners[2]],.85,-.85).margin<0)
for(let i=0;i<12;i++){
 const parts=cut(2,2,2,10)
 assert(Math.abs(parts.reduce((s,c)=>s+c.volume,0)-8)<.03)
}
{
 const a=new Arena()
 advance(a,1)
 assert.equal(a.blocks.length,18)
 assert.equal(fire(a,0,3).type,'bell')
 assert.equal(fire(a,0,12).type,'clock')
 assert.equal(a.blocks.filter(o=>o.dead).length,0)
 assert.equal(cast(a,shot(0,-4.6,2)).obj.p.z,1.48)
 assert.equal(cast(a,shot(Math.PI,4.6,2)).obj.p.z,-1.48)
}
{
 const a=new Arena()
 assert.equal(fire(a,-4.65,2).type,'pier')
 assert.equal(a.fallen,0)
 fire(a,-1.85,2)
 assert.equal(a.fallen,1)
 assert(a.clock.dead)
 fire(a,4.12,2)
 assert(a.complete)
 advance(a,2)
 assert.equal(a.pieces.length,0)
 assert.equal(a.world.bodies.length,1)
}
{
 const a=new Arena()
 assert.equal(fire(a,-4,8).index,0)
 assert(a.wings[0].peak.dead&&!a.clock.dead)
 assert.equal(a.balance(a.wings[0]).n,3)
 assert.equal(fire(a,-1.34,8).index,1)
 assert(a.clock.dead&&a.wings[0].down)
 fire(a,1.34,8);fire(a,4,8)
 assert(a.blocks.filter(o=>o.type==='digit').every(o=>o.dead))
 assert(!a.complete)
 fire(a,1.14,2)
 assert(a.complete)
}
{
 const a=new Arena()
 fire(a,-1.34,8);fire(a,-4,8)
 assert(!a.wings[0].down,'Removing the loaded center first must change the outcome')
}
console.log('OK: bearing polygon, mass shift, fracture volume, metal deflection, orbit, 3-shot collapse, crown order and cleanup')
{
 const a=new Arena()
 for(const x of [4.1,-3.6]){
  const f=shot(.236,x,2),h=cast(a,f),through=pairBehind(a,f,h)
  assert(through && through.obj!==h.obj)
  a.hit(h.obj,h.dir,h.point)
  a.hit(through.obj,through.dir,through.point)
  advance(a,4)
  assert(a.fallen>0)
 }
 assert(a.complete)
}
{
 const a=new Arena(()=>{},1)
 a.ring();advance(a,4)
 assert.equal(a.swept,2)
 assert.equal(a.fallen,1)
 const b=new Arena(()=>{},1)
 advance(b,.66);b.ring();advance(b,3)
 assert.equal(b.swept,1)
 assert.equal(b.fallen,0)
}
{
 const pair=(a,xs)=>a.volley(xs.map(x=>cast(a,shot(-.16,x,2))))
 const a=new Arena(()=>{},2)
 pair(a,[-4.4,4.2]);advance(a,2)
 assert.equal(a.fallen,0)
 pair(a,[-1,1.9]);advance(a,4)
 assert(a.complete)
 const b=new Arena(()=>{},2)
 pair(b,[-4.4,-1]);advance(b,4)
 assert.equal(b.fallen,1)
 assert(!b.complete)
}
console.log('OK: penetration, pendulum timing, paired collapse and split failure')
