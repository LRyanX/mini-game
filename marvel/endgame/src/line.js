// Positions share the battlefield's X/Z plane. The camera never determines damage.
const sat=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const fronts=21,contact=6.8;
function foe(kind,x,life,next){
 return {kind,x,home:x,z:-4,life,max:life,next,lock:null,hit:-10,attack:-10,stagger:0,turn:0,web:0,markEnd:0}
}
export function muster(){
 return {x:0,target:0,steering:0,locked:null,vx:0,z:16,broken:0,guard:0,charge:0,until:0,
  burst:null,cut:-20,collision:false,thrusts:0,counters:0,
  flanks:0,strain:0,orders:0,dodges:0,chain:0,retaliations:0,lastPunish:-10,waves:[],routed:0,last:'',lastTime:-20,
  edge:Array(fronts).fill(0),pressure:Array(fronts).fill(0),
  foes:[foe('ram',-5.3,142,11.5),foe('tower',0,159,14.7),foe('sky',5.2,119,16.9)]}
}
export function center(l,x){
 const k=sat(10+x/1.7,0,19.99),i=Math.floor(k);
 return l.edge[i]+(l.edge[i+1]-l.edge[i])*(k-i)
}
function signal(s,name,p){
 s.line.last=name;s.line.lastTime=s.t;s.emit('cheer',p)
}
// The destination persists after release. Use the whole width, including the footer.
export function steer(s,p){
 const l=s.line;
 if(!s.aim||s.finish)return;
 l.steering=sat((p.u-.5)*18,-7.3,7.3);
 s.aim.u=p.u
}
export const dodgeWidth=2.7;
function follow(l,t){
 if(t<5.94)return;
 if(l.final){
  l.locked=null;
  l.target=l.steering;
  return
 }
 // Broad catchment for each moving general. No snapping to the next one after a kill.
 const lane=l.steering< -2.65?0:l.steering>2.65?2:1;
 const b=l.foes[lane].life?l.foes[lane]:null;
 l.locked=b?.kind;
 l.target=b?b.x:l.steering
}
function rush(s,b){
 const l=s.line;
 l.burst={at:s.t,x:b.x,from:l.x,hit:false,bonus:l.charge,near:b.kind};
 l.until=s.t+1.32;l.charge=0;l.thrusts++;s.emit('swing',{x:b.x})
}
function teamAttack(s,live){
 const l=s.line,t=s.t;
 if(l.final){
  const boss=live[0];
  if(boss?.counterAt&&t>=boss.counterAt){
   boss.counterAt=0;
   rush(s,boss)
  }
  return
 }
 const b=live.find(o=>o.kind===l.locked);
 if(!b)return;
 const gap=b.x-l.x;
 if(Math.abs(gap)>3.36&&(!l.sweep||t-l.sweep.at>2.55)){
  const dir=Math.sign(gap);
  l.sweep={dir,from:l.x,to:b.x+dir*.8,at:t};s.emit('brace',{x:l.x})
 }
 if(Math.abs(gap)>1.45)return;
 if(b.lock!=null&&b.next-t<.62)l.guard=t+.53;
 if(!b.assisted&&!l.order){
  b.assisted=true;
  sendAlly(s,b,({ram:'iron',tower:'hulk',sky:'web'})[b.kind]);
  l.until=Math.max(l.until,t+.66)
 }
 if(t>=l.until&&t>=l.guard&&b.assisted)rush(s,b)
}
function scatter(s,x,z,size,kind){
 const l=s.line;
 l.waves.push({x,z,size,at:s.t,kind});
 // Route the first ranks at the actual impact site. A file cannot be routed
 // twice until the replacements run up to it.
 if(!l.reserve)l.reserve=Array(fronts*4).fill(0);
 for(let i=0;i<fronts;i++)for(let j=0;j<4;j++){
  const at=i*4+j,dx=(i-10)*1.7-x,dz=l.edge[i]-.59-j*1.66-z;
  if(Math.abs(dx)>size*3.14||Math.abs(dz)>size*3.36||s.t<l.reserve[at])continue;
  l.reserve[at]=s.t+1.65;l.routed++;s.kills++
 }
 for(let j=0;j<fronts;j++){
  const dx=(j-10)*1.7-x;
  l.pressure[j]-=Math.exp(-dx*dx/10)*size*1.78
 }
 s.emit(kind,{x,z,size});
}
export const fighters={ram:'corvus',tower:'siege',sky:'scout',king:'tit'};
export const titles={ram:'Corvus',tower:'Tank',sky:'Ace',king:'Thanos'};
function sendAlly(s,b,hero){
 const l=s.line,t=s.t;
 l.order={hero,kind:b.kind,at:t,x:b.x,z:b.z};
 l.orders++;s.emit('swing',b)
}
// Time stops for the field during a cut-in. The impact frame releases the
// queued hit, then the defeated actor flies back before the camera widens.
function film(s,b,hero,mode,amount=0){
 const l=s.line;
 if(l.film)return;
 l.film={hero,mode,kind:b.kind,x:b.x,z:b.z,age:0,amount,impact:false};
 l.cut=s.t;l.spot=b.kind;
}
export function runFilm(s,dt){
 const l=s.line,f=l.film;
 s.total+=dt;f.age+=dt;
 if(!f.impact&&f.age>=.72){
  f.impact=true;s.emit(f.mode==='revenge'?'punish':'impact',f);
  if(f.mode==='revenge')s.hurt(f.amount,f);
  else if(f.amount){
   const b=l.foes.find(o=>o.kind===f.kind);
   if(b?.life>0)strike(s,b,f.amount,false,f.hero,true)
  }
 }
 if(f.age>=1.36){
  l.film=null;
  for(const b of l.foes)if(b.life>0&&b.next<s.t+.85)b.next=s.t+.85;
  if(l.broken===4&&!s.finish){s.complete();s.finish=2.42}
 }
}
function assist(s){
 const l=s.line,t=s.t,m=l.order;
 if(!m)return;
 const age=t-m.at;
 if(age>1.16)l.order=null;
 if(m.hit||age<.48)return;
 m.hit=true;
 const b=l.foes.find(o=>o.kind===m.kind&&o.life>0);
 if(!b)return;
 const linked=b.stagger>t||t-b.hit<1.65;
 const cost=linked?1.46:1;
 let damage;
 if(m.hero==='web'){
  b.web=t+3.64;b.stagger=b.web;b.lock=null;b.next=Math.max(b.next,t+4.37);
  damage=41;signal(s,'Spider-Man · Web trap',b)
 }else if(m.hero==='hulk'){
  damage=Math.round(54*cost);
  b.stagger=t+(b.kind==='king'?1.55:3.48);b.lock=null;b.next=Math.max(t+3.74,b.next);
  signal(s,'Hulk · Armor break',b)
 }else{
  damage=Math.round(53*cost);
  for(const o of l.foes)if(o!==b&&o.life&&Math.abs(o.x-b.x)<6.66){
   o.life=Math.max(1,o.life-21);o.hit=t
  }
  signal(s,'Iron Man · Shield ricochet',b)
 }
 // A successful team strike also drives nearby ground units back.
 if(linked){l.chain++;l.charge=1}
 b.mark=m.hero;b.markEnd=t+3.65;
 scatter(s,b.x,b.z,.73,'sweep');
 if(damage>=b.life){
  film(s,b,m.hero,'combo',damage)
 }else{
  strike(s,b,damage,false,m.hero);s.emit('impact',b)
 }
}
function strike(s,o,n,reflect,by,committed=false){
 const l=s.line,t=s.t;
 if(!o.life)return;
 const hero=by||(o.markEnd>t?o.mark:({ram:'cat',tower:'hulk',sky:'web',king:'iron'})[o.kind]);
 if(o.life<=n&&!committed&&!l.film){
  film(s,o,hero,'combo',n);return
 }
 o.hit=t;o.life=Math.max(0,o.life-n);
 if(reflect){
  o.lock=null;o.next=t+5.2;o.stagger=t+2.65;l.counters++;l.charge=1;
  signal(s,'Perfect block',o)
 }
 if(!o.life){
  o.dead=t;o.lock=null;l.broken++;l.focus=o.x;
  for(const other of l.foes)if(other.life>0&&other.next<t+1.85)other.next=t+1.98;
  s.hp=Math.min(100,s.hp+6);s.kills++;
  scatter(s,o.x,o.z,1.23,'breach');signal(s,'Defeated '+titles[o.kind],o)
 }
}
function bossHit(s,b,damage){
 const l=s.line;
 l.retaliations++;l.charge=0;b.attack=s.t;
 if(!l.film&&s.t-l.lastPunish>3.8){
  l.lastPunish=s.t;film(s,b,'tit','revenge',damage)
 }else s.hurt(damage,b)
}
export function clash(s,dt){
 const t=s.t,l=s.line,r=t-contact;
 follow(l,t);
 l.vx=sat((l.target-l.x)*12,-13,13);l.x+=l.vx*dt;
 l.charge=sat(l.charge+Math.abs(l.vx)*dt*.082);
 const a=l.burst,h=a?t-a.at:100;
 if(a&&h>1.13)l.burst=null;
 l.z=16-14*sat((t-2.48)/(contact-2.48))+center(l,l.x);
 if(r<0)return;
 if(!l.collision){
  l.collision=true;
  for(const x of [-8,8,0])scatter(s,x,0,.81,'front');
  l.charge=1;signal(s,'Armies collide',{x:0,z:0})
 }
 l.waves=l.waves.filter(q=>t-q.at<1.65);
 assist(s);
 if(l.film)return;
 if(l.broken===3&&!l.final){
  l.final=t;l.lastTime=-10;l.steering=l.x;l.foes.push(foe('king',0,300,t+3.4));s.emit('duel',{x:0,z:-7})
 }
 const live=l.foes.filter(o=>o.life>0);
 teamAttack(s,live);
 if(l.sweep&&!l.sweep.hit&&t-l.sweep.at>.34){
  const swipe=l.sweep;
  swipe.hit=true;
  for(const b of live){
   if(b.kind==='king')continue;
   if((b.x-swipe.from)*swipe.dir<-.77||(b.x-swipe.to)*swipe.dir>1)continue;
   b.life=Math.max(1,b.life-(b.kind==='sky'?27:14));
   b.hit=t;scatter(s,b.x,b.z,.49,'sweep');
   if(b.kind==='sky')b.stagger=t+1.52
  }
 }
 for(let j=0;j<fronts;j++){
  const x=(j-10)*1.7,near=Math.abs(x-l.x)<2.84;
  const push=live.some(o=>Math.abs(x-o.x)<2.7&&o.stagger<t);
  l.pressure[j]*=Math.exp(-dt*1.62);
  const ideal=(push?2.36:-2.3)+(near?-1.42:0)+.88*Math.sin(j*.98+t*1.3);
  l.edge[j]=sat(l.edge[j]+dt*((ideal-l.edge[j])*.95+l.pressure[j]),-6,4)
 }
 for(const b of live){
  const age=t-(l.final&&b.kind==='king'?l.final:contact);
  if(t>=b.web&&!(b.kind==='king'&&t<b.stagger))b.x=b.kind==='king'?Math.sin(age*.85)*4.68:b.home+Math.sin(age*.81+b.home)*.97;
  b.z=center(l,b.x)-2.39+(b.kind==='king'?-10*(1-sat(age/1.62)):0);
  if(t-b.attack<.7)b.z+=Math.sin((t-b.attack)/.7*Math.PI)*2.68;
  if(t>=b.next-2.18&&b.lock==null){
   b.move=b.kind==='king'?['crush','grab'][b.turn%2]:b.kind==='ram'?'rush':b.kind==='tower'?'crush':'air';
   b.lock=b.kind==='king'||b.kind==='sky'?l.x:b.x;
   s.emit('warn',{x:b.lock,z:b.z})
  }
  if(t>=b.next){
   b.attack=t;
   const d=Math.abs(l.x-b.lock),wide=b.kind==='king'?dodgeWidth:2.38;
   const brace=t<l.guard;
   if(b.kind==='king'){
    if(d<wide)bossHit(s,b,23);
    else{
     l.dodges++;l.charge=1;b.stagger=t+2.4;b.counterAt=t+.67;
     sendAlly(s,b,l.dodges%2?'hulk':'iron');
     signal(s,'Dodge · Counterattack',b)
    }
   }else if(brace&&d<wide+.68){
    strike(s,b,74,true);scatter(s,b.x,b.z,1.33,'counter')
   }else if(d<wide){
    s.hurt(16,{x:l.x,z:l.z});l.last='Direct hit';l.lastTime=t;l.charge=0;
   }else if(b.kind==='tower'||b.kind==='ram'){
    s.hurt(7,{x:b.lock,z:b.z});l.last='Flank breached';l.lastTime=t
   }else{l.last='Dodged';l.lastTime=t;l.charge=sat(l.charge+.5)}
   b.lock=null;b.turn++;b.next=t+(b.kind==='king'?4.28:6.91);
   if(s.mode==='lost'||l.film)return
  }
 }
 if(a&&!a.hit&&h>=.36){
  a.hit=true;
  const x=a.x,z=center(l,x)-1;
  const targets=live.filter(b=>b.life>0&&Math.abs(b.x-x)<2.52);
  scatter(s,x,z,.81+.58*a.bonus,'rush');
  for(const b of targets){
   const shield=b.kind==='tower'&&b.stagger<t&&a.bonus<.41;
   const airborne=b.kind==='sky'&&b.stagger<t;
   const damage=b.kind==='king'?82:airborne?16:shield?12:b.stagger>t?78:Math.round(29+42*a.bonus);
   if(b.markEnd>t)l.chain++;

   if(airborne){l.last='Aerial dodge';l.lastTime=t}
   else if(shield){l.last='Armored block';l.lastTime=t}
   else if(b.stagger>t||a.bonus>.64)signal(s,b.stagger>t?'Follow-up strike':'Thunder strike',b);
   strike(s,b,damage,false);if(l.film)return
  }
 }
 // When Cap displaces a flank, the nearby heroes exploit the opening.
 // Left builds a Black Panther feint. Thor channels on the right.
 if(l.sweep?.hit&&!l.sweep.follow&&t-l.sweep.at>.62){
  const q=l.sweep;q.follow=true;
  const b=live.find(o=>o.life>0&&o.hit>=q.at&&o.kind!=='king'&&Math.abs(q.to-o.x)<3.15);
  if(b){
   const hero=q.dir<0?'cat':'thor';
   l.flank={hero,kind:b.kind,at:t,x:b.x,z:b.z};
   l.flanks++;b.stagger=Math.max(b.stagger,t+1.78);
   b.mark=hero==='cat'?hero:'iron';b.markEnd=t+1.78;
   signal(s,hero==='cat'?'Black Panther · Flank':'Thor · Lightning',b);
   b.life=Math.max(1,b.life-15);b.hit=t;
   scatter(s,b.x,b.z,.51,'sweep')
  }
 }
 if(l.broken===4){s.complete();s.finish=2.42;return}
 l.strain+=dt*(l.final?.87:.86);
 if(l.strain>=1){l.strain--;s.hp=Math.max(0,s.hp-1);if(!s.hp)s.hurt(1,{x:l.x,z:l.z})}
}
