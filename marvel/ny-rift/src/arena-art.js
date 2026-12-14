import {threats} from './threat-art.js';
import {V,box,orb,ring,batch,light,group,glow,mint,steel,warm,red,black,gold} from './art.js';
import {world} from './mission.js';
import {titan,shell} from './battle.js';
const cyan=light(0x56ddff),white=light(0xffffff),violet=light(0xc978ff);
export function arenaArt(scene){
 const drawThreats=threats(scene);
 const mech=titan(scene),plates=[shell(scene),shell(scene),shell(scene)];
 const solo=titan(scene);
 solo.root.children.forEach(c=>c.visible=solo.fists.includes(c));
 const parts=[mech.root,solo.root,...plates];
 const cocoons=Array.from({length:2},()=>{
  const g=group(scene);parts.push(g);
  orb(g,steel,0,0,-.46,1.35,.94,1.38);
  for(const sign of [-1,1]){
   box(g,black,1.25*sign,-.32,.19,1.24,.8,.91,.26).rotation.z=sign*.33;
   for(let i=0;i<3;i++)orb(g,violet,(.84+i*.32)*sign,-.45,.7,.12)
  }
  ring(g,violet,0,0,-.45,1.32,.12);batch(g);return g
 });
 const mines=Array.from({length:4},()=>{
  const p=group(scene);parts.push(p);
  orb(p,black,0,0,0,.79);orb(p,warm,0,0,.7,.37);
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
   box(p,steel,c*.79,s*.79,0,.53,.31,.44,.08).rotation.z=a;
   box(p,red,c*.94,s*.94,.22,.24,.15,.08).rotation.z=a
  }
  ring(p,red,0,0,.55,.65,.084);batch(p);glow(p,0xff6a00,0,0,.94,2.41,.86);return p
 });
 const armor=Array.from({length:8},()=>{
  const p=group(scene);parts.push(p);
  for(const sign of [-1,1]){
   box(p,gold,sign*.83,.01,.32,1.18,.52,.81,.13).rotation.z=sign*.41;
   box(p,steel,sign*1.04,.21,.31,1.15,.31,.68,.1).rotation.z=sign*.41;
   box(p,warm,sign*.94,-.14,.76,.62,.07,.08).rotation.z=sign*.41
  }
  ring(p,gold,0,0,.91,.48,.113);batch(p);return p
 });
 return (s,h,{line,beam,bolt,hits,mob,bubbles,mark})=>{
  drawThreats(s,h,{line,beam,bolt});
  for(const g of parts)g.visible=false;
  if(s.kind!=='A'||s.mode==='won')return;
  const {field:f,d,t}=s;
  const pos=o=>{const a=world(o.x,o.y,o.z);return V(a.x,a.y,-d-a.z)};
  const show=(g,p)=>{g.visible=true;g.position.copy(p);return g};
  const palm=h.palm(1),hand=h.hand('Right'),relay=s.foes.find(o=>o.type==='relay'&&!o.dead);
  let mine=0,plate=0,cocoon=0;
  const twins=s.foes.filter(o=>!o.dead&&o.type==='twin');
  if(twins.length===2&&twins[0].paired){
   const [a,b]=twins.map(pos);line(a,b,.09+twins[0].danger*.082,warm);bolt(a,b,t*22,.18)
  }
  const hasTitan=s.foes.some(o=>o.type==='titan'&&!o.dead);
  if(!hasTitan){
   solo.root.visible=true;
   solo.fists.forEach((arm,i)=>{
    const claw=s.foes.find(o=>o.type==='claw'&&Math.sign(o.hx)===(i?1:-1));
    arm.visible=!!claw&&!claw.dead;
    if(!arm.visible)return;
    const at=pos(claw);arm.position.copy(at);arm.rotation.z=(i?1:-1)*(.36+claw.danger*.47);
    const b=V(i?9:-9,5,-d-24);
    line(b,at,.52,steel);bolt(b,at,t*14,.44)
   })
  }
  for(const o of s.foes){
   if(o.dead)continue;
   const v=pos(o),scale=(o.z+8.1)/24.1;
   const spin=t*2.2+o.j;
   const evt=f.events.find(e=>!e.hit&&e.grip===o);
   if(evt?.kind==='throw'||evt?.kind==='counter')v.lerp(pos(evt.end),evt.age/.18);
   if(o.type==='titan'){
    const g=show(mech.root,v);g.rotation.z=Math.sin(t*2)*.06+o.stress*.23;
    mech.fists.forEach((arm,i)=>{
     const claw=s.foes.find(a=>a.type==='claw'&&Math.sign(a.hx)===(i?1:-1));
     arm.visible=!!claw&&!claw.dead;
     if(arm.visible){
      arm.position.copy(g.worldToLocal(pos(claw)));
      arm.rotation.z=(i?1:-1)*(.34+.29*Math.sin(t*2));
      line(v.clone().add(V(i?2:-2,.4,0)),pos(claw),.46,steel)
     }
    })
   }else if(o.type==='mine'){
    show(mines[mine++],v).rotation.z=t*1.44
   }else if(o.type==='hull'){
    show(plates[plate++],v).rotation.z=.31*Math.sin(spin)
   }else if(!o.fixed){
    const ship=show(mob[o.j],v);
    ship.rotation.set(-.15+.16*Math.cos(spin),.23*Math.sin(spin),
     .21*Math.sin(spin)+.51*o.stress+(f.grip===o?.43:0)+(evt?evt.age*24:0));
    const size=Math.sqrt(scale)*(.82+(o.r-1)*.76);
    ship.scale.setScalar(size);
    if(o.type==='phantom'&&!o.open&&!o.exposed)ship.visible=false;
    if(o.type==='brood'){
     const brood=show(cocoons[cocoon++],v);brood.rotation.copy(ship.rotation);brood.scale.setScalar(size)
    }
    if(o.type==='guard'&&!o.cracked||o.type==='warden'&&!o.ice){
     const a=show(armor[o.j],v);a.rotation.copy(ship.rotation);a.scale.setScalar(size)
    }
    if(o.type==='relay'){
     for(const a of s.foes)if(a.shield&&!a.dead&&!a.severed&&a.type!=='core'&&a.type!=='titan'){line(v,pos(a),.053,violet);bolt(v,pos(a),t*18,.21)}
     for(const sign of [-1,1])line(v,v.clone().add(V(sign*.61,1.27,.42)),.085,violet)
    }
    if(o.type==='dart')for(const sign of [-1,1])line(v.clone().add(V(sign*.41,0,0)),v.clone().add(V(sign*.49,.56, -3.1)),.082,red)
   }
   if(o.shield)show(bubbles[o.j],v);
   if(o.lock||o.air||o.open){
    const r=o.r*scale;
    if(f.grip===o||o.air){
     for(const sign of [-1,1])line(h.hand(sign>0?'Left':'Right'),v.clone().add(V(sign*.48,0,.52)),.027,white)
    }
    if(o.open||o.air)for(const a of [-.44,.39])line(v.clone().add(V(-r,-a,.98)),v.clone().add(V(r,a,.98)),.029,cyan);
    if(f.target===o)mark(v,o.r*1.26*scale)
   }

  }
  if(s.held&&!f.grip&&f.target)beam(palm,pos(f.target),.036);
  for(const e of f.events){
   const q=e.age/.64,a=pos(e.end);
   if(e.side==='web'&&q<.47)line(hand,a,.039,white);
   if(e.kind==='dash'||e.duo||e.follow){
    if(q<.55)beam(palm,a,(e.duo?.18:.079)*(1-q));
    if(q<.67)beam(h.iron.position,h.iron.position.clone().add(V(-e.dx*1.27,-e.dy*1.27,4.05)),.095*(1-q));
   }
   if(e.kind==='web'||e.duo){
    if(q<.6)for(const [o] of e.victims){
     bolt(hand,pos(o),t*33,.38);beam(palm,pos(o),.077)
    }
   }
  }
  f.effects.slice(-7).forEach((e,i)=>hits[i].show(pos(e.at),e.age/.68,e.scale))
 }
}
