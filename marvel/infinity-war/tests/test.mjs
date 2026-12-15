import assert from 'node:assert/strict';
import {Battle,P,S,R,T,M,O,V,cost,maps} from '../src/battle.js';
const advance=(s,t)=>{for(let j=0;j<Math.round(t*80);j++)s.tick(1/80)};
const start=(stage=0,free=false)=>{const s=new Battle(stage,free);s.start();return s};
for(let stage=0;stage<4;stage++)for(let mask=1;mask<=63;mask++){
 const events=[],s=new Battle(stage,false,e=>events.push(e));s.start();advance(s,.48);
 const h=s.heroes[0],p=s.center(h),q=s.center(s.heroes[1]);
 assert(s.cast(mask,p,mask&S?q:p,h));
 assert.equal(s.energy,100-cost(mask));
 assert.equal(s.used,mask);
 assert.equal(events.filter(e=>e.type==='pulse').length,(mask&S)?2:1);
 if(mask&T)assert(h.rewind);
 if(mask&S)assert(s.gates);
 if(mask&O)assert(h.bond>0);
 advance(s,.28);
 if(mask&M)assert(h.confuse>0);
 if(mask&P)assert(h.hp<h.max);
 if(mask&R&&!(mask&P))assert(h.frozen>0||events.some(e=>e.type==='break'&&e.c===0xff2747),[stage,mask,h.hp]);
 advance(s,3.4);
 for(const b of s.bodies)assert([b.hp,...b.p.toArray(),...b.v.toArray()].every(Number.isFinite),stage+' '+mask+' '+b.kind)
}
console.log('4 × 63 casts: energy, active effects, collisions and finite coordinates OK');
{
 const s=start(),b=s.bodies.find(o=>o.kind==='bridge'),p=b.p.clone(),h=s.heroes[2];
 advance(s,.4);b.p.y+=1.19;b.fixed=false;s.throwBody(b,s.center(h));advance(s,1.23);
 assert(s.impacts>0);assert(!b.live);const q=b.p.clone();
 s.cast(T,q,q);advance(s,1.32);assert(b.live&&b.fixed);assert(b.p.distanceTo(p)<.001);assert.equal(b.hp,b.max);
 assert(!s.bodies.some(c=>c.parent===b.id&&c.live));
 console.log('Bridge thrown, collision, broken, restored at',b.p.toArray())
}
{
 const s=start();advance(s,.41);
 const rock=s.bodies.find(o=>o.kind==='rock'),a=rock.p.clone(),b=V(3,1,3);
 s.cast(S,a,b,rock);assert(rock.p.distanceTo(b)<1);assert(s.teleports>0);
 const shot=s.add('shot',a.x,a.z);shot.p.copy(a);shot.team=1;shot.ttl=3;shot.v.x=3;advance(s,.025);
 assert.equal(shot.team,0);assert(shot.p.distanceTo(b)<1);
 console.log('Two gates transferred a rock and redirected a projectile')
}
{
 const s=start(1),a=V(0,1,-5.34);
 advance(s,.5);s.cast(P,a,a);advance(s,.55);assert(s.map.pads[0][3]<.1);
 s.cast(R,a,a);advance(s,.6);assert(s.map.pads[0][3]>2.6);
 s.cast(T,a,a);advance(s,.7);assert.equal(s.map.pads[0][3],maps[1].pads[0][3]);
 console.log('Lowered, raised, restored physical platform')
}
{
 const s=start(),p=V(.5,1,1.26);s.cast(R,p,p);
 const b=s.bodies.find(b=>b.kind==='crystal');assert(b);
 const shot=s.add('shot',p.x,p.z-1.6);shot.team=1;shot.ttl=3;shot.p.y=1;shot.v.z=7;advance(s,.4);assert(!shot.live&&b.hp<b.max);
 const [h,u]=s.heroes;h.bond=u.bond=4;s.me.hp=90;s.damage(h,20,'Collision');assert(u.hp<u.max&&s.me.hp>90);
 console.log('Crystal intercepted shot, soul damage and healing OK')
}
{
 const s=start(2,true);advance(s,38);assert.equal(s.me.hp,s.me.max);
 const p=s.center(s.heroes[0]);s.cast(63,p,p);assert.equal(s.energy,100);
 const normal=start(2);advance(normal,180);assert.equal(normal.mode,'lost');
 console.log('Practice immunity, infinite energy, idle loss OK')
}
{
 const s=start(3,true),well=s.well;
 const a=V(-2,1,-3),q=V(2,1,3);s.cast(S|T,a,q);
 assert.equal(well.p.x,q.x);assert.equal(well.p.z,q.z);assert.equal(well.turn,-1);
 const shot=s.add('shot',-.55,3);shot.v.set(0,0,3);shot.p.y=1.8;shot.ttl=4;shot.team=1;
 advance(s,.09);assert(shot.v.x<0);
 console.log('Gravity center moved, direction inverted, projectile deflected')
}
{
 const s=start(0,true),a=s.heroes[0],h=s.heroes[1],p=s.center(a);
 s.cast(M,p,p,a);assert.equal(s.side(a),0);assert(s.aim(a)!==s.me);
 advance(s,2);assert(s.bodies.some(b=>b.owner===a.kind&&b.team===0)||h.hp<h.max);
 console.log('Mind-controlled opponent acquired a hostile target')
}
{
 const s=start(0,true),b=s.land.blocks[0],point=b.p.clone().add(V(0,6,0));
 const location=b.pieces[5].p.clone();
 assert(s.land.wall(location));
 s.cast(P,point,point,null,null,b);advance(s,.81);
 assert(b.fraction>.42&&b.fraction<.7);
 assert(b.pieces[5].p.distanceTo(location)>1.4);
 advance(s,1.02);assert.equal(b.fraction,1);
 const rubble=b.pieces[5].p.clone();
 assert(!s.land.wall(location));assert(s.terrain(rubble.x,rubble.z)>.24);
 const shot=s.add('shot',rubble.x,rubble.z);shot.p.y=.15;shot.ttl=3;shot.team=1;advance(s,.02);
 assert(!shot.live);
 s.cast(T,rubble,rubble,null,null,b);advance(s,1.32);assert.equal(b.fraction,0);
 assert(s.land.wall(location));assert(b.pieces[5].p.distanceTo(location)<.01);
 console.log('Full tower collapse, rubble blocked shot, time restored all floors')
}
{
 const s=start(0,true),a=V(.4,0,-.9);
 const height=()=>s.land.surface(a.x,a.z);
 s.cast(P,a,a);advance(s,.63);assert(height()<-1);
 s.cast(R,a,a);advance(s,.91);assert(height()>2.5);
 s.cast(T,a,a);advance(s,.6);assert(Math.abs(height())<.02);
 console.log('Asphalt crater, ridge and time restoration')
}
