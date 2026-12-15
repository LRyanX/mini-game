import {state,profile} from '../src/tactics.js?en01';
import assert from 'node:assert/strict';
import {Battle,P,S,R,T,M,O,V} from '../src/battle.js';
const game=(i=0)=>new Battle(i);
function advance(s,sec){for(let i=0;i<Math.ceil(sec*100);i++)s.tick(.01)}
function release(s,m){
 const d=s.melee,n=d.casts;assert(d.use(m),'gem '+m);
 for(let j=0;j<220&&d.casts===n;j++)s.tick(.01);
 assert.equal(d.casts,n+1);assert.equal(d.lastMask,m);
}
{
 const s=game(),d=s.melee;
 d.begin();advance(s,10);
 assert(d.hits>=5);assert.equal(s.used,0);assert.equal(d.casts,0);
 assert(s.energy>0);assert.equal(s.combos.size,0);
 console.log('Automatic melee with no gem use',d.hits)
}
{
 const s=game(),d=s.melee,from=s.me.p.clone();
 d.focus(s.heroes[0]);advance(s,1);assert.equal(d.lock,s.heroes[0]);
 assert(s.me.p.distanceTo(from)>5);d.focus(s.heroes[0]);assert.equal(d.pin,null);
 d.focus(s.heroes[2]);advance(s,2);assert.equal(d.lock,s.heroes[2]);
 assert.equal(s.used,0);
 console.log('Target lock, release and automatic pursuit to a new elevation')
}
{
 const s=game(),d=s.melee;
 d.sample=a=>a.aim.clone().add(V(2,0,0));d.begin();advance(s,.9);
 assert(d.misses>0);assert.equal(d.hits,0);
 console.log('Glove outside the hit volume deals no damage')
}

// Test the same opponent with independent starting choices, no forced setup.
for(const m of [P,S,R,T,M,O]){
 const s=game(),iron=s.heroes[0],d=s.melee;
 d.focus(iron);release(s,m);
 assert.equal(s.used,m);assert.equal(d.casts,1);assert(iron.hp<iron.max);
 if(m===P)assert(s.land.blocks.some(b=>b.speed>0));
 if(m===S)assert(iron.grounded>s.t);
 if(m===R)assert(iron.frozen);
 if(m===T)assert(iron.suspend>s.t);
 if(m===M)assert(iron.confuse);
 if(m===O)assert(iron.bond);
 console.log('Iron Man opening',m,state(s,iron),Math.round(iron.max-iron.hp),'damage')
}
for(const m of [P,S,T,M,O]){
 const s=game(),iron=s.heroes[0];s.melee.focus(iron);
 release(s,R);assert(iron.frozen);release(s,m);
 assert(!iron.frozen);assert(iron.broken>s.t);
 console.log('Crystal shattered with',m)
}
{
 const s=game(),d=s.melee,b=s.land.blocks[3];
 assert(d.demolish(b));assert(!d.demolish(b));assert.equal(s.energy,80);
 release(s,S);advance(s,1.72);assert.equal(b.fraction,1);
 assert(b.hits.size>=2);console.log('Pulled into collapsing tower',b.hits.size);
 release(s,T);advance(s,1.5);assert.equal(b.fraction,0);
 assert.equal(b.hits.size,0);assert(d.demolish(b));
 console.log('Rebuilt without a reverse hit, demolished again')
}
{
 const s=game(),d=s.melee,iron=s.heroes[0],events=[];
 s.emit=e=>events.push(e.type);
 d.focus(iron);release(s,T);release(s,O);assert(iron.echo>0);
 advance(s,3);assert(events.includes('echo'));
 console.log('Echo released damage after time stop')
}
{
 const s=game(),d=s.melee,iron=s.heroes[0],events=[];
 s.emit=e=>events.push(e.type);
 d.focus(iron);
 for(let i=0;i<500&&!iron.warning;i++)s.tick(.01);
 assert(iron.warning);release(s,M);assert(events.includes('betray'));
 assert(iron.confuse);console.log('Intercepted an active salvo and hit a teammate')
}
for(let stage=0;stage<4;stage++){
 for(const bit of [P,S,R,T,M,O])for(const next of [P,S,R,T,M,O]){
  if(bit===next)continue;
  const s=game(stage);
  release(s,bit);release(s,next);
  assert.equal(s.used,bit|next);assert(s.combos.has(bit|next));
  assert(s.bodies.every(o=>Number.isFinite(o.hp+o.p.x+o.p.y+o.p.z)))
 }
}
console.log('120 ordered openings accepted across four stages')
