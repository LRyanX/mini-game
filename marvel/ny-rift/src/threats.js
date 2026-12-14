// Combat positions are in the same perspective plane as touch input.
import {clamp,mix,pt} from './mission.js';
const sat=n=>clamp(n,0,1);
export const enemy={
 // shell points, touch radius, seconds to first attack, attack type
 phantom:[3,1.12,3.7,'cloak'],siphon:[3,1.3,5.32,'pull'],warden:[4,1.28,4.36,'flip'],
 scout: [1,1.04,6,'bolt'], dart:[1,1,3.8,'dive'], guard:[3,1.35,5.1,'ram'],
 cannon:[3,1.28,1.2,'plasma'], relay:[2,1.18,5.5,'pulse'], mine:[1,1,6,'blast'],
 twin:[2,1.04,4.8,'fence'], brood:[2,1.35,5,'hatch'], claw:[3,1.35,3.8,'punch'],
 titan:[4,1.85,6,'wave'],hull:[2,1.34,5,'bolt'],core:[5,1.9,3.8,'plasma'],
 prism:[2,1.18,4.8,'laser'], frost:[2,1.17,4.1,'frost'], healer:[2,1.1,3.45,'repair']
};
export function configure(o){
 const [hp,r,period,attack]=enemy[o.type];
 Object.assign(o,{hp,max:hp,r,attack,period,limit:period+(o.j%3)*.75,cracked:false,
  jam:0,warning:false,dead:false,age:0,open:0,air:0,danger:0,heat:0,stress:0,lock:false,
  fixed:['titan','claw','hull','core','cannon','prism'].includes(o.type)})
}
export function links(s){
 const all=s.foes.filter(o=>!o.dead);
 const relay=all.find(o=>o.type==='relay'&&!o.jam&&!o.open);
 const pair=all.filter(o=>o.type==='twin');
 const lines=[];
 for(const o of all){
  const protectedBy=relay&&relay!==o&&!['mine','relay','titan','core'].includes(o.type)&&!o.severed;
  if(protectedBy)lines.push({from:relay,to:o,type:'supply'});
  o.shield=!!protectedBy||o.type==='core'&&all.some(v=>v.type==='hull')||
    o.type==='titan'&&all.some(v=>v.type==='claw');
  o.paired=o.type==='twin'&&pair.length===2&&!o.severed
 }
 if(pair.length===2&&pair[0].paired)lines.push({from:pair[0],to:pair[1],type:'fence'});
 s.field.links=lines
}
export function damagePlayer(s,at,text){
 const f=s.field;
 if(f.safe>0||s.done||s.mode!=='flight')return;
 f.safe=1.2;f.shake=.21;s.lives--;s.combo=0;f.chain=0;
 f.effects.push({at:pt(Math.sign(at.x)*1.56,-1.84,6),age:0,scale:.65});
 s.emit('hit',at.x/6);s.miss(text+' · Armor −1');
 if(!s.lives){s.cancel();s.faults++;s.text=text+' · Line breached';s.mode='lost';s.emit('lost')}
}
function fire(s,o){
 const heavy=o.attack==='plasma';
 const target=o.x<0?1:-1;
 s.field.bolts.push({x:o.x,y:o.y,z:o.z,origin:pt(o.x,o.y,o.z),owner:o.j,side:target,
  age:0,life:heavy?3.05:2.38,heavy,r:heavy?1.26:1.08});
 s.emit('shove',o.x/6)
}
export function tickBolts(s,dt){
 const f=s.field;
 f.safe=Math.max(0,f.safe-dt);
 for(const b of f.bolts){
  if(b===f.parry||b.done)continue;
  b.age+=dt;
  const q=sat(b.age/b.life);
  b.x=mix(b.origin.x,b.side*1.63,q)+b.side*Math.sin(Math.PI*q)*1.74;
  b.y=mix(b.origin.y,-2.02,q);b.z=mix(b.origin.z,4,q);
  if(q===1){b.done=true;damagePlayer(s,b,b.heavy?'Shell hit':'Pulse hit')}
 }
 f.bolts=f.bolts.filter(b=>!b.done)
}
export function windup(s,o,dt,attached){
 const f=s.field;
 o.exposed=Math.max(0,(o.exposed||0)-dt);
 o.jam=Math.max(0,o.jam-dt);o.heat=Math.max(0,o.heat-dt);
 if(!o.air&&!o.open&&!o.jam&&(!attached||s.focus>1.35)&&!f.next){
  o.age+=dt*(s.held&&s.focus<.72?.6:1)
 }
 const k=o.attack;
 o.danger=sat(1-(o.limit-o.age)/(k==='plasma'?1.1:k==='punch'?2.35:2));
 if(o.danger>.22&&!o.warning){
  o.warning=true;s.emit('warning',o.x/5);
  if(k==='laser'||k==='frost')o.aim=pt(o.x<0?1.6:-1.6,-1.85,6)
 }
 if(o.age<o.limit)return;
 o.warning=false;o.age=0;o.danger=0;o.heat=.48;
 o.limit=k==='plasma'?4.33:o.period;
 if(k==='cloak'){o.exposed=1.48;fire(s,o)}
 else if(k==='pull'){damagePlayer(s,o,'Gravity collapse')}
 else if(k==='flip'){o.ice=!o.ice;fire(s,o)}
 else if(k==='bolt'||k==='plasma')fire(s,o);
 else if(k==='repair'){
  const ally=s.foes.filter(p=>!p.dead&&p!==o&&p.hp<p.max).sort((a,b)=>a.hp-b.hp)[0];
  if(ally){ally.hp++;o.patient=ally.j;s.emit('power',o.x/5)}
  else{delete o.patient;fire(s,o)}
 }else if(k==='hatch'){
  if(!o.spawned)split(s,o);
  else fire(s,o)
 }else if(k==='pulse'){
  for(const a of s.foes)if(a.severed&&a.type!=='twin')a.severed=false;
  fire(s,o)
 }else if(k==='frost'){
  f.charge=0;f.chain=0;s.miss('Ice broke the link');s.emit('hit',o.x/5);
  fire(s,o)
 }else if(k==='fence'&&(!o.paired||o.j> s.foes.find(v=>v.type==='twin').j)){
  if(!o.paired)fire(s,o)
 }else if(k==='wave'&&o.shield){
  fire(s,o)
 }else{
  damagePlayer(s,o,({punch:'Fist slam',ram:'Armor charge',fence:'Grid shock',wave:'Shockwave',laser:'Laser sweep',blast:'Orb burst',dive:'Dive strike'})[k]||'Ambushed')
 }
}
export function split(s,o){
 if(o.spawned)return;
 o.spawned=true;s.need+=2;
 for(const sign of [-1,1]){
  const hx=sign*3.2,hy=o.y>2?.4:3.9;
  const child={...o,angle:o.angle+sign,j:s.foes.length,type:'dart',fixed:false,
   hx,hy,hz:13,style:'dive',vx:sign,vy:0,shield:false};
  configure(child);s.foes.push(child)
 }
 s.emit('cable',o.x/6)
}
// A hit on a shield never opens it. Resolve against the state at contact,
// so severing a wire can expose a second target in the same swipe.
export function weakness(o,e,amount,explosive){
 const k=e.kind,grabbed=o===e.grip,direct=e.target===o;
 const clash=['throw','counter','reflect','redirect'].includes(k)&&direct;
 if(k==='sever'&&e.cut.includes(o))return [amount,'Disconnected'];
 if(o.shield)return [0,o.type==='core'?'Strip both wings first':o.type==='titan'?'Counterpunch':'Violet link powers shield'];
 if(o.paired&&k!=='sever'&&!(clash&&e.grip?.type==='twin')&&!explosive)return [0,'Cut the gold link'];
 if(o.type==='phantom'&&!o.open&&!o.exposed){
  if(k==='web'||explosive||k==='redirect')return [1,'Cloak down'];
  return [0,'Cast a web to reveal']
 }
 if(o.type==='siphon'&&!o.open){
  if(k==='escape'||clash||explosive)return [2,'Gravity backlash'];
  return [0,'Pull out of the field']
 }
 if(o.type==='warden'){
  if(k==='reflect'||explosive||k==='redirect')return [4,'Overload'];
  if(o.ice&&k!=='dash'&&!clash)return [0,'Punch through ice'];
  if(!o.ice&&k==='dash')return [0,'Web the gold armor'];
  return [2,'Armor shifted']
 }
 if(o.type==='hull'){
  if(k==='peel'||explosive||clash)return [o.max,'Hull stripped'];
  return [0,'Pull the plate away']
 }
 if(o.type==='guard'&&!o.cracked){
  if(explosive||k==='reflect'||k==='counter')return [o.max,'Gold pierced'];
  if(clash||grabbed&&['lift','slam','web','throw'].includes(k))return [2,'Gold shattered'];
  if(k==='dash'&&o.danger>.35)return [o.max,'Charge stopped'];
  return [0,'Lift to crack gold']
 }
 if(o.type==='frost'&&!o.cracked){
  if(k==='dash'||clash||explosive)return [o.max,'Ice shattered'];
  return [0,'Punch to shatter ice']
 }
 if(o.type==='cannon'&&!o.open){
  if(k==='reflect'||explosive||k==='redirect')return [o.max,'Shell reversed'];
  if(!clash&&k!=='web'&&!o.heat)return [0,'Swipe through the shell'];
  return [2,'Turret jammed']
 }
 if(o.type==='brood'&&k==='bind')return [o.max,'Nest sealed'];
 if(o.type==='prism'){
  if(k==='redirect'||clash||explosive)return [o.max,'Beam returned'];
  if(!o.danger&&!o.open&&k!=='web')return [0,'Drag the mirror']
 }
 if(o.type==='claw'){
  if(k==='counter'||k==='reflect'||explosive||k==='dash'&&o.danger>.2)return [o.max,'Fist staggered'];
  if(!clash&&k!=='rip')return [0,'Counter when red']
 }
 if(o.type==='dart'&&o.danger>.15)return [o.hp,'Intercept'];
 if(k==='reflect'||k==='redirect')return [Math.max(3,amount),'Deflected'];
 if(k==='dash'&&(o.air||o.open))return [Math.max(3,amount),'Follow up'];
 return [amount,'']
}

export function advice(o){
 if(o.block&&o.shield)return 'Shield held';
 if(o.open)return 'Open · Punch';
 switch(o.type){
  case 'phantom':return o.exposed?'Revealed · Strike':'Web to reveal';
  case 'siphon':return 'Pull harder';
  case 'warden':return o.ice?'Ice · Punch':'Gold · Pull';
  case 'guard':return o.danger>.35?'Counter the charge':'Lift to break';
  case 'frost':return 'Punch the ice';
  case 'relay':return 'Cut violet link';
  case 'twin':return o.paired?'Cut gold link':'Follow up';
  case 'cannon':return 'Jam the turret';
  case 'brood':return o.spawned?'Nest open':'Pull down to seal';
  case 'claw':return o.danger>.2?'Counter the fist':'Counterpunch';
  case 'hull':return 'Pull away';
  case 'mine':return 'Fling into pack';
  case 'prism':return 'Drag to reflect';
  case 'healer':return 'Repair drone';
  case 'core':return o.shield?'Hull intact':'Core open';
  case 'titan':return o.shield?'Fist guarding':'Chest open';
  case 'dart':return 'Stop the dive';
  default:return 'Drag to fling'
 }
}
export function combatTip(s){
 const f=s.field,g=f.grip;
 if(f.parry)return 'Release · Return';
 if(f.cuts.length)return 'Release · Cut link';
 if(g){
  if(g.type==='siphon')return f.pull>1.63?'Release · Overload':'Pull farther';
  if(g.type==='phantom'&&!g.open&&!g.exposed)return f.pull>.58||s.travel>.95?'Web to reveal':s.focus>.32?'Release to reveal':'Hold to cast';
  if(g.type==='warden'&&g.ice)return 'Ice · Punch';
  if(g.type==='claw'&&f.target)return 'Release · Counterpunch';
  if(g.type==='prism'&&f.target)return 'Release · Ricochet';
  if(g.type==='brood'&&(s.focus>.32&&f.pull<.58||f.dy<-.61))return 'Release · Seal nest';
  if(g.type==='hull'&&f.dx*g.hx>.6)return 'Release · Rip hull';
  if(g.type==='cannon'&&s.focus>.32&&f.pull<.58)return 'Release · Jam turret';
  if(g.fixed||g.type==='frost')return advice(g);
  if(f.target)return 'Release · Collision';
  if(f.pull>.58)return f.dy>.54?'Release · Uppercut':'Release · Slam';
  return advice(g)
 }
 if(s.held)return 'Iron Man · Punch';
 if(f.notice>0)return f.advice;
 if(f.bolts.length)return 'Swipe to return';
 if(f.links.length)return 'Slice from a gap';
 if(f.chain&&f.lastSide==='web')return 'Swipe from a gap';
 return s.level.note
}
