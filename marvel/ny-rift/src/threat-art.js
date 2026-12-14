import {V,box,orb,ring,batch,light,group,glow,mint,steel,red,black,warm,gold} from './art.js';
import {world} from './mission.js';
const cyan=light(0x42dfff),violet=light(0xce67ff),lime=light(0x50ff9c),white=light(0xffffff);
const tone={phantom:violet,siphon:cyan,frost:cyan,healer:lime,prism:violet,cannon:warm};
function makeRig(scene,type){
 const g=group(scene),lit=tone[type];
 if(type==='phantom'){
  for(const sign of [-1,1]){
   box(g,violet,sign*.88,.12,.18,1.56,.074,.23).rotation.z=.51*sign;
   box(g,cyan,sign*.53,-.19,0,.82,.067,.17).rotation.z=-.36*sign;
  }
  ring(g,violet,0,0,.12,.46,.042);orb(g,white,0,0,.15,.15)
 }else if(type==='siphon'){
  orb(g,black,0,0,.15,1.26);
  for(let j=0;j<3;j++)ring(g,j===1?violet:cyan,0,0,1.06,1.28-.33*j,.057);
  for(let i=0;i<6;i++){
   const a=i*1.047;
   box(g,steel,1.41*Math.sin(a),1.41*Math.cos(a),1,.63,.68,.62,.12).rotation.z=-a-.48
  }
 }else if(type==='cannon'){
  orb(g,black,0,0,-.2,1.36,1.32,.95);
  for(let i=0;i<8;i++){
   const a=i*.785;
   box(g,steel,1.21*Math.cos(a),1.21*Math.sin(a),0,.79,.8,1.25,.15).rotation.z=a;
   box(g,red,1.24*Math.cos(a),1.24*Math.sin(a),.67,.43,.14,.08).rotation.z=a
  }
  ring(g,gold,0,0,.73,.84,.133);ring(g,lit,0,0,.88,.61,.053);
  orb(g,red,0,0,.85,.43);glow(g,0xff6b00,0,0,1.28,2.16,1.1)
 }else if(type==='prism'){
  for(const side of [-1,1]){
   box(g,black,.57*side,0,0,1.51,1.79,.65,.17).rotation.z=side*.59;
   box(g,lit,.57*side,0,.37,1.27,1.54,.06).rotation.z=side*.59;
   box(g,steel,.57*side,0,.44,1.11,1.34,.06).rotation.z=side*.59
  }
  ring(g,white,0,0,.65,.52,.063);orb(g,violet,0,0,.64,.43)
 }else if(type==='frost'){
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=(.56+i*.36)*side;
   box(g,cyan,x,.13+i*.19,.43,.34,1.57-i*.24,.28).rotation.z=-side*.47;
   box(g,white,x,.15+i*.19,.59,.077,1.43-i*.24,.08).rotation.z=-side*.47
  }
  ring(g,cyan,0,0,.92,.47,.12)
 }else{
  for(const side of [-1,1])ring(g,lime,1.2*side,.18,.48,.52,.1);
  orb(g,black,0,0,.81,.67,.67,.34);
  box(g,lime,0,0,1.16,1,.32,.12);box(g,lime,0,0,1.16,.32,1,.12)
 }
 const lamps=g.children.filter(c=>c.isSprite);lamps.forEach(c=>g.remove(c));batch(g);lamps.forEach(c=>g.add(c));
 return g
}
export function threats(scene){
 const rigs={},pool=[];
 for(const k in tone){
  rigs[k]=Array.from({length:2},()=>makeRig(scene,k));
  pool.push(...rigs[k])
 }
 const balls=Array.from({length:6},()=>{
  const g=group(scene);orb(g,red,0,0,0,.79);orb(g,warm,0,0,.51,.57);
  ring(g,white,0,0,0,1,.062);ring(g,warm,0,0,.23,.99,.046).rotation.x=.88;
  batch(g);glow(g,0xff4400,0,0,.63,3.8,1.3);pool.push(g);return g
 });
 const pulses=Array.from({length:8},()=>{const r=ring(scene,red,0,0,0,1,.043);pool.push(r);return r});
 return (s,h,{line,beam,bolt})=>{
  for(const g of pool)g.visible=false;
  if(s.kind!=='A'||s.mode==='won')return;
  const {field:f,t,d}=s;
  const pos=o=>{const a=world(o.x,o.y,o.z);return V(a.x,a.y,-d-a.z)};
  const show=(g,v,n)=>{g.visible=true;g.position.copy(v);g.scale.setScalar(n);return g};
  const used={};let ball=0;
  for(const b of f.bolts){
   if(b.done)continue;
   const a=pos(b),n=(b.z+8.1)/24.1;
   const g=show(balls[ball++],a,(b.heavy?1:.7)*n);g.rotation.z=t*4;
   const origin=pos(b.origin);line(a,a.clone().lerp(origin,.38),.114,red);
   if(f.parry===b){line(h.hand('Left'),a,.044,white);beam(h.palm(1),a,.053)}
  }
  for(const e of f.events){
   if(e.bolt&&e.age<.21){
    const a=pos(e.bolt).lerp(pos(e.end),e.age/.21);
    show(balls[ball++],a,.91);beam(h.palm(1),a,.13);bolt(h.hand('Right'),a,t*41,.19)
   }
   if(e.kind==='sever'&&e.age<.37)for(const o of e.cut)bolt(h.palm(1),pos(o),t*33,.46);
   if(e.kind==='redirect'&&e.age<.48){beam(pos(e.grip),pos(e.end),.17);bolt(pos(e.grip),pos(e.end),t*24,.27)}
   if(e.kind==='bind'&&e.age<.38)for(let j=0;j<6;j++){
    const a=pos(e.end),v=V(Math.cos(j*2.4),Math.sin(j*2.4),0);
    line(a.clone().addScaledVector(v,1.56),a.clone().addScaledVector(v,-1.56),.054,white)
   }
  }
  for(const o of s.foes){
   if(o.dead)continue;
   const v=pos(o),n=(o.z+8.1)/24.1,u=o.danger,lit=o.heat>0;
   const type=o.type==='warden'&&o.ice?'frost':o.type;
   if(type==='phantom'&&(o.open||o.exposed))continue;
   if(type==='siphon'&&!o.open){
    for(let j=0;j<11;j++){
     const a=t*3+j*2.4,r=1.1+3.8*(1-(t*.79+j*.152)%1);
     const at=(k,dr)=>v.clone().add(V((r+dr)*Math.sin(a+k),(r+dr)*Math.cos(a+k),1.15));
     line(at(0,0),at(.23,-.24),.044,u>.64?red:cyan)
    }
    if(f.grip===o)line(v,pos({x:s.tx,y:s.ty,z:12}),.053,white)
   }
   if(rigs[type]){
    used[type]=(used[type]||0)+1;
    const g=show(rigs[type][used[type]-1],v,Math.sqrt(n)*.92);
    g.rotation.z=type==='cannon'?t*(1+u):Math.sin(t*2+o.angle)*.17;
    g.rotation.y=type==='prism'&&f.grip===o?f.dx*.76:0
   }
   if(type==='healer'){
    const patient=s.foes.find(p=>p!==o&&!p.dead&&p.max>p.hp)||s.foes[o.patient];
    if(patient&&!patient.dead){const b=pos(patient);line(v,b,.041,lime);line(v.clone().lerp(b,(t*2)%1),v.clone().lerp(b,(t*2)%1+.067),.14,lime)}
   }
   if(type==='brood'&&!o.spawned)for(const sign of [-1,1]){
    const b=v.clone().add(V(sign*1.36,-.65,1));
    line(b,b.clone().add(V(0,-1.11*(.24+u),0)),.16,u>.5?red:violet)
   }
   if(type==='prism'){
    const b=f.grip===o&&f.target?pos(f.target):V(2.31*Math.sin(t*1.64),-1.2,-d-2);
    line(v,b,f.grip===o?.072:.018+u*.043,f.grip===o?mint:lit?white:red);
    if(lit)bolt(v,b,t*21,.33)
   }
   if(o.block||u>.05||lit&&['wave','blast'].includes(o.attack)){
    const wave=lit&&['wave','blast'].includes(o.attack);
    const a=show(pulses[o.j],v.clone().add(V(0,0,1)),wave?(1+(1-o.heat*2)*7)*n:(o.r+.29+.15*Math.cos(t*16))*n);
    a.material=o.block?cyan:u>.5?red:warm;
    if(u>.1&&['dive','punch','ram'].includes(o.attack)){
     for(const side of [-1,1])line(v.clone().add(V(side*.58,0,0)),v.clone().add(V(side*.75,2.7*u,-8*u)),.13,red)
    }
   }
   if(o.type==='hull'){
    const b=v.clone().add(V(-Math.sign(o.hx)*1.1,0,-.45));
    line(b,V(0,1,-d-18),.082,f.grip===o?white:violet)
   }
  }
 }
}
