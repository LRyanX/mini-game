export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const tones=[0xffb732,0x35dfff,0xff458f,0xfff0ad]
export const names=['Star Chains','Ice Break','Minefield','Clock Strike']
export const goal=60
export const radius=big=>big?17:8.6
export const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const TAU=2*Math.PI
// One unit spans one percent of the sky width. Each shape is a distinct linked group.
const layouts=[
 [[1,1],[1,0],[0,1]],[[1,0],[0,1],[1,1]],[[0,1],[1,1],[1,0]],
 [[1,1],[1,0],[0,1]],[[1,0],[1,1],[0,1]],[[1,1],[0,1],[1,1]],
 [[0,1],[1,1],[1,0]],[[1,1],[1,0],[1,1]],[[1,0],[1,1],[1,1]]
]
export class Show{
 constructor(seed=0){
  this.seed=seed;this.stars=0;this.duets=0;this.best=0;this.hits=0;this.waste=0;this.clocks=0;this.perfect=0;this.comets=0
  this.energy=3;this.time=0;this.wave=-1;this.events=[];this.memory=[];this.queue=[]
  this.enter(0)
 }
 get won(){return this.stars>=goal}
 get part(){return this.wave/3|0}
 enter(w){
  this.wave=w;this.targets=[];this.bonus=false
  if(w>=12)return
  this.energy=Math.min(3,this.energy+.65)
  this.queue=this.memory.filter(s=>s.wave%3===w%3&&s.wave<w).map(s=>({...s,at:s.at+(w-s.wave)*6,echo:true}))
  this.events.push({type:'wave',w})
  const add=(x,y,g,hp=1,kind='star')=>{
   const u={id:this.targets.length,ox:x,oy:y,x,y,g,hp,kind,z:0};this.targets.push(u);return u
  }
  if(w>=9){
   add(50,33,0,1,'clock')
   for(let j=0;j<6;j++)add(0,0,1+Math.floor(j/2),1+(j===w-9?1:0))
   if(w>9)add(0,0,9,1,'mine')
  }else{
   const flip=w===0?1:Math.sin(this.seed+w)>0?1:-1
   for(let i=0;i<3;i++){
    const x=50+flip*(i-1)*31,y=33+(w===0?[6,-9,6][i]:Math.sin(w*2.75+i*3)*12)
    const [a,b]=layouts[w][i]
    const tilt=(w+i)%2?1:-1
    const center=add(x,y,i,this.part>0&&(w+i)%3===0?2:1)
    if(a)add(x-tilt*8,y-11,i)
    if(b)add(x+tilt*8,y+11,i)
   }
   // A shell is placed in the earlier player's line of fire. Leaving it for that
   // replay or committing a double shot now frees different amounts of ammo.
   if(this.queue.length){
    let candidates=this.queue.filter(q=>q.at-w*6<=4)
    let q=candidates[0]||this.queue[0]
    let nearest=this.targets.reduce((a,b)=>distance(q,a)<distance(q,b)?a:b)
    nearest.hp=2;nearest.anchor={x:q.x,y:q.y}
    if(distance(q,nearest)>12)nearest.anchor=null
   }
   if(w>=6)add(0,0,9,1,'mine')
  }
  this.move(w*6)
 }
 move(t){
  const w=this.wave,age=t-w*6,spin=this.seed+age*(.47+(w-9)*.17)*(w===10?-1:1)
  for(const b of this.targets){
   if(b.kind==='clock')continue
   if(b.kind==='comet'){
    const u=(t-b.spawn)*.71
    b.x=50+37*Math.sin(u-.95);b.y=27+14*Math.cos(u*1.7);b.z=Math.sin(u*3)*2
    continue
   }
   if(w>=9){
    const angle=spin+(b.id-1)*TAU/6+(b.kind==='mine'?.51:0)
    b.x=50+33*Math.cos(angle);b.y=33+23*Math.sin(angle);b.z=2.2*Math.sin(angle)
   }else if(b.kind==='mine'){
    b.x=50+30*Math.sin(age*(.88+(w-6)*.22)+w);b.y=32+11*Math.cos(age*1.24)
   }else if(b.anchor){Object.assign(b,b.anchor)}
   else{
    const m=w===0?.7:w<3?2.5:w<6?3.8:5
    b.x=clamp(b.ox+m*Math.sin(age*1.42+b.g*2+this.seed),7,93)
    b.y=clamp(b.oy+m*Math.cos(age+b.g*3+w),6,60)
    b.z=Math.sin(age*1.12+b.g*1.87)*2.15
   }
  }
 }
 fire(x,y,big=false){
  if(this.wave>=12||this.energy<1-1e-7)return null
  big=!!big&&this.energy>=2
  this.energy=Math.max(0,this.energy-(big?2:1))
  let at=Math.min((this.wave+1)*6,Math.ceil((this.time+.29)*2)/2)
  const note={x:clamp(x,3,97),y:clamp(y,2,64),at,big,perfect:Math.abs(this.time*2-Math.round(this.time*2))<=.16,wave:this.wave,part:this.part}
  this.queue.push(note);this.memory.push(note)
  return note
 }
 blast(q){
  const r=radius(q.big)
  const near=b=>b.hp>0&&distance(q,b)<=r
  let broken=[],cracks=[],combo=false,clock=false
  const mine=this.targets.find(b=>b.kind==='mine'&&near(b))
  // A previous recording can't trigger a new hazard behind the player's back.
  if(mine&&!q.echo){
   mine.hp=0;this.energy=Math.max(0,this.energy-.75);this.waste++
   this.events.push({type:'mine',q,mine:{...mine}});return
  }
  let active=new Set()
  const hit=(b,power)=>{
   b.hp=Math.max(0,b.hp-power)
   if(b.last!==undefined&&b.last!==!!q.echo)combo=true
   b.last=!!q.echo
   if(!b.hp){broken.push({...b});active.add(b.g)}
   else cracks.push({...b})
  }
  const lock=this.targets.find(b=>b.kind==='clock'&&b.hp)
  for(const b of this.targets)if(b.kind==='star'&&near(b))hit(b,q.big?2:1)
  for(const b of this.targets)if(b.hp&&b.kind==='star'&&active.has(b.g)&&!cracks.some(c=>c.id===b.id))hit(b,1)
  if(lock&&!this.targets.some(b=>b.hp&&b.kind==='star')&&near(lock)){
   lock.hp=0;clock=true;this.clocks++
  }
  const comet=this.targets.find(b=>b.kind==='comet'&&near(b))
  if(comet){comet.hp=0;this.comets++;this.energy=Math.min(3,this.energy+1)}
  const count=broken.length+(clock?4:0)+(comet?3:0)
  if(count&&q.perfect&&!q.echo){this.perfect++;this.energy=Math.min(3,this.energy+.35)}
  if(!this.bonus&&count>0&&(this.wave+1)*6-q.at>=1.55&&!this.targets.some(b=>b.hp&&b.kind!=='mine')){
   this.bonus=true
   this.targets.push({kind:'comet',x:20,y:41,hp:1,id:this.targets.length,g:16,spawn:q.at})
  }
  this.stars+=count
  if(count){this.hits++;this.best=Math.max(this.best,count)}
  const assisted=q.echo&&count>0
  if(assisted||combo){this.duets++;this.energy=Math.min(3,this.energy+.42)}
  if(!q.echo&&!count&&!cracks.length)this.waste++
  this.events.push({type:'burst',q,broken,cracks,count,clock,combo,comet:!!comet,assisted,locked:!!lock&&near(lock)})
 }
 step(t){
  if(!Number.isFinite(t)||t<this.time)return
  t=Math.min(t,72)
  while(this.wave<12){
   const boundary=(this.wave+1)*6
   this.queue.sort((a,b)=>a.at-b.at)
   const first=this.queue[0]
   const next=Math.min(boundary,t,first?.at??Infinity)
   this.energy=clamp(this.energy+(next-this.time)/1.5,0,3)
   this.time=next;this.move(next)
   if(first&&first.at<=next){this.queue.shift();this.blast(first);continue}
   if(next===boundary){this.enter(this.wave+1);continue}
   break
  }
 }
}
