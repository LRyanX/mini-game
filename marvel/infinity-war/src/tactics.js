// Traits respond to positions, motion and enemy intent. No gem is a key.
const armor={name:'Armor',color:0xff9874,resist:.48};
const agile={name:'Agile',color:0x52cfff,resist:.64};
const mage={name:'Ward',color:0xffad47,resist:.6};
const brute={name:'Heavy',color:0xffe764,resist:.56};
const gunner={name:'Ranged',color:0x5ff3c3,resist:.72};
const storm={name:'Thunder',color:0x8beedf,resist:.56};
const roster={iron:armor,rhodes:armor,buck:armor,web:agile,cat:agile,wing:agile,
 doc:mage,vision:mage,wong:mage,drax:brute,hulk:brute,tree:brute,fox:gunner,quill:gunner,thor:storm};
export const attack={iron:'Salvo',rhodes:'Burst',buck:'Snipe',web:'Web',cat:'Pounce',wing:'Dive',
 doc:'Heal',wong:'Heal',vision:'Beam',hulk:'Quake',drax:'Charge',tree:'Roots',fox:'Burst',quill:'Burst',thor:'Bolt'};
export const profile=b=>roster[b.kind];
export const charging=b=>!!(b.warning>0||b.lunge>0);
export const state=(s,b)=>b.frozen?'crystal':b.suspend>s.t?'stopped':b.confuse?'turned':
 b.broken>s.t?'broken':b.bond?'linked':b.fly&&b.grounded>s.t?'down':'guard';
export function mitigate(s,b,n,source){
 const type=profile(b),t=s.t;
 const crush=['Collapse','Wall','Storm','Backlash','Echo','Fall'].includes(source);
 const flying=b.fly&&!(b.grounded>t)&&b.p.y-s.terrain(b.p.x,b.p.z)>.9;
 const rush=charging(b);
 const moving=type===agile&&b.run&&!b.stun;
 const stunned=b.frozen||b.confuse||b.suspend>t;
 const hard=source==='Collision'||source==='Shockwave'||source==='Smash';
 const melee=source==='Punch';
 const interrupt=rush&&!melee&&(hard||crush||stunned);
 const shatter=b.frozen&&!melee;
 if(shatter){
  b.frozen=0;n+=24;s.event('shatter',s.center(b),0xff234d,1)
 }
 if(b.broken>t)return n*(melee?1.52:1.14);
 const pressure=crush||interrupt||shatter?100:melee?3:hard?n*1.45:n;
 b.strain=Math.min(100,(b.strain||0)+pressure*(type===brute&&!rush?.8:1));
 if(b.strain>=100||crush||shatter||interrupt){
  b.broken=t+3.8;b.strain=0;b.warning=b.lunge=0;
  b.cool=Math.max(b.cool,1.52);
  s.event('breach',s.center(b),type.color,1,interrupt?'Interrupted':'Stagger');
  if(interrupt)s.energy=Math.min(100,s.energy+7);
  return n+(interrupt?19:8)
 }
 if(stunned)return n;
 if(melee&&flying||moving&&!hard)return n*.27;
 if(rush&&[mage,gunner,storm].includes(type))return n*1.35;
 if(type===gunner&&s.me.p.distanceTo(b.p)<2.4)return n;
 return n*type.resist
}
export function release(s,b,a){
 if(!s.melee.active||a!==s.me)return;
 const type=profile(b);
 if(b.kind==='doc'||b.kind==='wong'){
  for(const o of s.opponents()){
   const n=Math.min(o.max-o.hp,16);
   if(n>0){o.hp+=n;s.event('num',s.center(o),0x7bffd7,1,'+'+Math.ceil(n))}
   s.event('terrain',o.p,0x70ffe5,.78)
  }
 }else if(type===brute||b.kind==='cat'){
  s.event('terrain',a.p,0xff682a,2.1);
  if(a.p.distanceTo(b.p)<5.8)s.damage(a,18,b.kind);
  if(type===brute)b.v.y=3
 }else if(type===storm){
  s.event('strike',s.center(a),0x8ceaff,1);s.damage(a,12,b.kind)
 }else if(type===agile){
  s.snared=2.4;s.energy=Math.max(0,s.energy-8);
  s.event('num',s.center(a),0xacdbff,1,'Energy −8')
 }else if(type===armor||type===gunner||b.kind==='vision'){
  s.event('fire',s.center(b),0xff8a46,.64);
  s.damage(a,type===gunner?16:12,b.kind)
 }
}
