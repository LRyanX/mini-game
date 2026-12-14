// Decide from moving objects and previous capture, never modify the simulation.
function pointAt(o,d){return {x:o.x+d,y:o.y}}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function choose(s){
 if(s.locked||!['flight','ready'].includes(s.mode))return null;
 const f=s.field,k=s.step;
 if(s.web){
  if(k==='squad'&&!s.foes[2].dead){
   const o=s.foes[2];
   if(!s.held)return pointAt(o,1.4);
   if(s.travel>1.5)return null;
   return pointAt(o,-1.13)
  }
  const a=s.foes.filter(o=>!o.dead&&!o.shield);
  if(!a.length)return null;
  const pts=[...a];
  for(const l of a)for(const r of a)if(l!==r)pts.push({x:(l.x+r.x)/2,y:(l.y+r.y)/2});
  const count=p=>a.filter(o=>distance(o,p)<2.25&&(k!=='swarm'||distance(s.foes[o.j^1],p)<2.28));
  const value=p=>count(p).reduce((v,o)=>v+1+o.danger*3,0);
  const best=pts.sort((p,q)=>value(q)-value(p))[0];
  const locked=a.filter(o=>o.lock&&(k!=='swarm'||s.foes[o.j^1].lock));
  if(s.held&&locked.length&&s.focus>.86)return null;
  return best
 }
 const point=(x,y)=>({x,y});
 if(f.mode==='sling'){
  if(!s.held)return point(0,-6);
  if(s.focus>.54)return null;
  return s.gain?point(.44,-7.12):point(-.52,-5.26)
 }
 if(s.kind==='A'){
  if(f.next>0||f.events.some(e=>e.age<.5))return null;
  const all=aLive(s);
  if(!all.length)return null;
  const weight=o=>({relay:14,phantom:10,siphon:8,warden:4,brood:12,healer:9,claw:8,prism:7,mine:6,hull:6,twin:5,frost:3,guard:2,cannon:-2}[o.type]||0)+o.danger*6+(o.open?3:0)-(o.shield?30:0);
  const ranked=all.sort((a,b)=>weight(b)-weight(a));
  const best=ranked[0],bolt=f.bolts.find(b=>b.heavy&&b.age>.26)||f.bolts.find(b=>b.age>1.32);
  const wire=f.links.find(w=>w.type==='fence');
  if(!s.held){
   if(bolt)return bolt;
   if(wire){
    const a=wire.from,b=wire.to;
    const middle=point((a.x+b.x)/2,(a.y+b.y)/2);
    return Math.abs(a.x-b.x)>Math.abs(a.y-b.y)?point(middle.x,middle.y-1.75):point(middle.x-1.8,middle.y)
   }
   if(best.type==='cannon'&&!best.open&&!f.bolts.length&&best.age<1.55)return null;
   if(best.type==='frost'||best.type==='warden'&&best.ice||best.open||best.type==='dart'||best.type==='core'&&f.lastSide==='web')return point(best.x*.77,-4.6);
   if(best.type==='guard'&&!best.cracked){
    const other=all.find(o=>o.type==='scout');if(other)return other
   }
   return best
  }
  if(s.focus>.43&&s.travel>.62||s.focus>.87)return null;
  const g=f.grip;
  if(f.parry)return point(f.parry.x>0?-2:2,3);
  if(!g){
   if(f.cuts.length)return s.last;
   if(wire){
    const a=wire.from,b=wire.to;
    const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    return Math.abs(a.x-b.x)>Math.abs(a.y-b.y)?point(x,y+1.8):point(x+1.8,y)
   }
   return best
  }
  if(g.type==='phantom'&&!g.open&&!g.exposed)return s.focus>.47?null:s.start;
  if(g.type==='siphon')return point(g.hx>0?-4.5:4.5,-3.5);
  if(g.type==='brood')return point(g.x,g.hy-2.4);
  if(g.type==='hull')return point(Math.sign(g.hx)*5.93,g.hy-1);
  if(g.type==='cannon')return s.focus>.52?null:s.start;
  if(g.type==='frost')return point(0,-4);
  if(g.type==='guard'&&!g.cracked)return point(g.hx,g.hy+2.3);
  const dest=ranked.filter(o=>o.j!==g.j).sort((a,b)=>(b.type==='titan'?9:b.hp)-(a.type==='titan'?9:a.hp))[0];
  if(!dest||g.fixed&&!['claw','prism'].includes(g.type))return point(s.start.x>0?-2:2,-2.4);
  return point((s.start.x+dest.x)*.5,(s.start.y+dest.y)*.5)
 }
}
function aLive(s){return s.foes.filter(o=>!o.dead)}
