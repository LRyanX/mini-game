import {strict as check} from 'node:assert';
import {War} from '../src/war.js';
function begin(stage){
 const w=new War(()=>{},stage);w.mode='play';
 w.advance=t=>{for(let j=0;j<Math.round(90*t);j++)w.tick(1/90)};
 return w
}
const pointer=(hx,hy)=>({hx,hy,u:.5+hx*.21,w:.58-hy*.086});
const flick=(w,a,b=a)=>{w.press(a);w.move(b);w.release(b)};
for(const route of [0,1,2]){
 const w=begin(5);
 flick(w,{route});
 check.equal(w.trip.i,route);
 const seen=[];
 for(let i=0;i<3;i++){
  const a=w.trip;
  seen.push(a.i);
  w.advance(.61);
  if(a.i===0){
   const before=w.found;
   flick(w,pointer(1,.21));w.advance(.61);check.equal(w.found,before);
   flick(w,pointer(-.8,1),pointer(.09,3.93));
   w.advance(.18);check.equal(w.found,before);
   w.advance(.5);check.equal(w.found&7,7)
  }else if(a.i===1){
   flick(w,pointer(-1.89,3.78),pointer(1.89,3.78));
   check.equal(w.found&8,8)
  }else{
   const b=a.items[0];
   flick(w,pointer(b.x,b.y),pointer(-.31,1.82));check.equal(w.found&48,16);
   w.advance(1.91);check.equal(w.found&48,48)
  }
  for(let j=0;j<50&&w.trip===a;j++)w.advance(.07);
  check.notEqual(w.trip,a)
 }
 check.equal(new Set(seen).size,3);check.equal(w.found,63);
 w.advance(2.09);check.equal(w.stage,0);
 console.log('order',seen.join(' → '),'complete in',w.total.toFixed(2))
}
const outside=begin(5);outside.press({route:0});outside.advance(.45);
const edge=outside.trip.items[0];
flick(outside,pointer(edge.x,edge.y));outside.advance(.72);
check.equal(outside.found,3);outside.advance(.88);check.equal(outside.found,7);
const deflect=begin(6),miss=begin(6);
deflect.advance(.1);deflect.press(deflect.shells[0]);deflect.release(deflect.shells[0]);
deflect.advance(3.55);miss.advance(3.65);
check.equal(deflect.reflected,1);check.equal(deflect.hp,100);check.equal(miss.hp,74);
miss.advance(12);check.equal(miss.mode,'lost');
const side=dx=>{
 const w=begin(2);
 w.advance(2.25);w.press({u:dx});w.advance(.83);w.release({});w.advance(1.3);
 check.equal(w.hp,100);w.advance(3.1);return w
};
const left=side(.22),right=side(.86);
check.equal(left.hp,79);check.equal(right.hp,100);
check.ok(left.swing.x<-3&&right.swing.x>3);
const unattended=begin(2);unattended.press({u:.5});unattended.advance(50);check.equal(unattended.mode,'lost');
const steal=begin(3);
steal.press({u:.43,w:.76});steal.advance(4);check.equal(steal.sucked,6);check.ok(!steal.finish);
steal.release({u:.43,w:.76});check.ok(!steal.finish);
steal.press({u:.32,w:.62});steal.release({u:.65,w:.45});check.ok(steal.finish);
steal.advance(4.55);check.equal(steal.stage,4);
const end=begin(4);end.advance(3);end.press({u:.8});end.release({u:.8});check.ok(!end.handOver);
end.press({u:.27});end.release({u:.72});end.advance(3);check.equal(end.mode,'won');
console.log('OK · all portals, miss and ricochet, lightning sweep, soul stone, shell interception, opposite swings, missed jump, manual snap, shield transfer')
