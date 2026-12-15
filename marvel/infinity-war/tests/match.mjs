import {Battle} from '../src/battle.js';
let seed=347;
function run(stage,policy,gap){
 const s=new Battle(stage),d=s.melee;
 let ready=0,n=0,breach=0;
 s.emit=e=>{if(e.type==='breach')breach++};
 d.begin();
 while(s.mode==='play'&&s.t<220){
  const b=d.target();
  if(b&&s.t>=ready&&s.energy>=(policy==="read"?40:20)){
   const can=m=>d.cooldown(m)===0;
   let bit=0;
   const list=[1,2,4,8,16,32].filter(can);
   if(policy==='first')bit=list[0];
   else if(policy==='random')bit=list[(seed=(seed*16807)%2147483647)%list.length];
   else if(policy==='cycle')bit=[2,4,1,32,8,16][n%6];
   else if(policy==='read'){
    const threat=s.opponents().filter(o=>o.warning&&!o.confuse).sort((a,b)=>a.warning-b.warning)[0];
    const group=s.opponents().filter(o=>o.p.distanceTo(b.p)<4.7).length;
    if(threat&&can(16)&&!b.frozen){d.pin=threat;bit=16}
    else if(b.frozen||b.suspend>s.t)bit=[1,32,2,16].find(can);
    else if(s.sky&&can(2))bit=2;
    else if(s.me.hp<177&&can(32))bit=32;
    else if(group>1&&can(4))bit=4;
    else if(group>1&&can(1))bit=1;
    else if(threat&&can(8))bit=8;
    else bit=[2,4,1,8,32].find(can)
   }
   if(bit&&d.use(bit)){ready=s.t+gap;n++;d.pin=null}
  }
  s.tick(.016)
 }
 return [s.mode,Math.round(s.t),Math.round(s.me.hp),n,breach,s.opponents().length].join('/')
}
for(const [policy,gap] of [['idle',1],['first',.17],['random',.19],['random',1.8],['cycle',2.26],['read',1.35],['read',2.1],['read',2.6]]){
 console.log(policy,gap,...[0,1,2,3].map(i=>run(i,policy,gap)))
}
for(const policy of ['random','read']){
 let clears=0;const wins=[0,0,0,0];
 for(let i=0;i<12;i++){
  let ok=true;
  for(let stage=0;stage<4;stage++){
   const gap=policy==='read'?1.35+i*.12:.17+i*.14;
   if(run(stage,policy,gap).startsWith('won/'))wins[stage]++;
   else ok=false
  }
  clears+=Number(ok)
 }
 console.log(policy,'full clears',clears,'/ 12; stage wins',wins)
}
