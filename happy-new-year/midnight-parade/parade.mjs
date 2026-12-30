export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const sites=[[0,9,3,0xffac18],[-8,-2,0,0xff4180],[8,-2,0,0x21eebb],[0,-15,4,0xbe81ff]]
export const ramps=[[8,-2],[-5,-9]]
const groups=[[0,14,3],[-7,11,4],[7,11,4],[-12,6,2],[12,6,2],[0,1,3],[-5,2,2],[8,3,2],[-10,-10,3],[10,-10,3],[0,-10,2],[-7,-17,2],[7,-17,2]]
export const fuseRadius=3.65, sectors=12, tau=2*Math.PI
export const sideSpot=i=>({x:(i%2?1:-1)*(i<2?1.53:2.64),z:i<2?-15.76:-16.5})
export class Parade{
 constructor(emit=()=>{},seed=0){
 this.emit=emit;this.t=0;this.left=75;this.state='idle';this.speed=0;this.best=0;this.hits=0;this.boost=0;this.safe=0
 this.lives=3;this.damage=0;this.reason='';this.fuseTime=0;this.sparkOrder=[]
 this.rearm=false
 this.p={x:0,z:18,y:0,a:Math.PI};this.history=[];this.chain=[];this.birds=[]
 this.stations=sites.map(([x,z,need,col],id)=>({x,z,need,col,id,n:0,lit:false}))
 this.sleds=[{z:5,x:-13,dir:1},{z:-8,x:13,dir:-1},{z:-15.65,x:13,dir:-1}]
 this.fuse=Array(sectors).fill(false);this.hoop=8;this.spread=0;this.hold=0;this.atCenter=false;
 this.miss=0;this.input=false
 this.stars=[{x:-13,z:14},{x:13,z:14},{x:0,z:-4},{x:-10,z:-17},{x:10,z:-17}]
 for(let [x,z,n] of groups)for(let i=0;i<n;i++){
 let a=i*6.283/n+seed*(x?1:0),r=x?1.2:1
 this.birds.push({x:x+Math.sin(a)*r,z:z+Math.cos(a)*r,y:0,a:0,state:'free',cd:0,id:this.birds.length})
 }
 }
 start(){if(this.state==='idle')this.state='race'}
 get ready(){return this.stations.slice(0,3).every(o=>o.lit)}
 light(s){
 if(s.lit)return
 s.lit=true;this.emit('light',s)
 }
 get lit(){return this.stations.filter(s=>s.lit).length}
 fault(why,at){
  if(this.state!=='race'||this.damage>0)return
  this.reason=why;this.damage=1.5;this.lives--
  this.emit('fault',at,this.lives)
  if(!this.lives){this.state='lose';this.emit('lose',this.p)}
 }
 step(dt,dx,dz){
 if(this.state!=='race')return
 const p=this.p, [gold,pink,green,purple]=this.stations;this.t+=dt;this.left=Math.max(0,75-this.t);this.safe-=dt;this.boost-=dt
 this.hoop=green.x+1.58*Math.sin(this.t*1.32)
 this.miss-=dt;this.damage-=dt
 const before=distance(p,pink)
 let power=Math.min(1,Math.hypot(dx,dz)),speed=(this.boost>0?8.9:6.4)*power;this.input=power>.05
 this.speed+=(speed-this.speed)*(1-Math.exp(-dt*(speed>this.speed?27:32)))
 if(power>.01)p.a=Math.atan2(dx,dz)
 if(!this.flight&&Math.abs(Math.cos(p.a))>.59&&this.speed>1&&power>.13){
 for(let [x,z] of ramps)if(Math.abs(p.x-x)<1.6&&Math.abs(p.z-z)<2.55&&Math.abs(p.z-z)>1.48&&(z-p.z)*Math.cos(p.a)>0){
 this.flight={t:0,start:this.t,z,dir:Math.sign(z-p.z),from:p.z,gate:x===8,checked:false};this.emit('jump',p);break
 }}
 if(this.flight){
 let f=this.flight,q=Math.min(1,f.t+=dt/1.07);p.z=f.from+(f.z+f.dir*3.3-f.from)*q;p.y=2.88*Math.sin(Math.PI*q);p.x+=dx*dt*3.9
 p.a=Math.atan2(dx*.5,f.dir)
 if(f.gate&&!f.checked&&(p.z-green.z)*f.dir>=0){
 f.checked=true
 if(!green.lit){
 if(Math.abs(p.x-this.hoop)<1.38&&p.y>1.8)this.light(green)
 else {this.miss=2.3;this.emit('miss',p);this.fault('Missed the hoop',p);if(!this.lives)return}
 }
 }
 if(q===1){this.flight=null;p.y=0;this.emit('land',p)}
 }else{p.x+=this.speed*dt*Math.sin(p.a);p.z+=this.speed*dt*Math.cos(p.a)}
 // The curved groove gently centers a skater moving along the fuse. A radial turn exits.
 const r=distance(p,pink)
 if(!pink.lit&&r>.001&&r<5.05){
 const nx=(p.x-pink.x)/r,nz=(p.z-pink.z)/r
 const tangent=Math.abs(nx*Math.cos(p.a)-nz*Math.sin(p.a))
 const pull=(before>2.26&&tangent>.55)?(fuseRadius-r)*(1-Math.exp(-dt*8)):0
 const step=Math.max(1.63-r,pull)
 p.x+=nx*step;p.z+=nz*step
 }
 p.x=clamp(p.x,-14.5,14.5);p.z=clamp(p.z,-20,20)
 this.atCenter=this.ready&&distance(p,purple)<2.2
 if(this.input||!this.atCenter)this.rearm=false
 const forming=this.atCenter&&!this.input&&this.chain.length>=4&&!this.rearm
 if(forming){
 p.x+=(purple.x-p.x)*(1-Math.exp(-dt*5))
 p.z+=(purple.z-p.z)*(1-Math.exp(-dt*5))
 p.a=Math.PI
 }
 this.spread=clamp(this.spread+dt*(forming?1.18:-2.6),0,1)
 const h=this.history
 if(!h.length||distance(p,h[0])>.09){h.unshift({...p,arc:this.flight});if(h.length>300)h.pop()}
 for(let s of this.stars)if(!s.used&&distance(s,p)<1.65){s.used=true;this.boost=4.6;const heal=this.lives<3;if(heal)this.lives++;this.emit('star',s,heal)}
 for(let b of this.birds){
 b.cd-=dt
 if(b.state==='free'&&b.cd<=0&&distance(p,b)<(this.boost>0?4.5:1.83)){
 b.state='chain';this.chain.push(b);this.best=Math.max(this.chain.length,this.best);this.emit('join',b)
 }else if(b.state==='sent'){
 const q=Math.min(1,b.travel+=dt*1.65)
 b.x=b.src.x+(b.goal.x-b.src.x)*q;b.z=b.src.z+(b.goal.z-b.src.z)*q;b.y=Math.sin(q*Math.PI)*.72
 if(q>=1)b.state='party'
 }}
 let k=0,d=0
 for(let [i,b] of this.chain.entries()){
 while(k<h.length-1&&d<(i+1)*1.02){d+=distance(h[k],h[k+1]);k++}
 const q=h[k],side=i%2?1:-1
 let offset=side*Math.min(1.74,.93+i*.23)
 let x=q.x+offset*Math.cos(q.a),z=q.z-offset*Math.sin(q.a)
 // Run each jump on the clock so a stop on the far bank cannot freeze the line midair.
 let height=q.y
 if(q.arc){
 const f=q.arc,u=clamp((this.t-f.start-(i+1)*.162)/1.07,0,1)
 height=u===1?0:2.88*Math.sin(Math.PI*u)
 z=f.from+(f.z+f.dir*3.3-f.from)*u
 // Fan out on touchdown so the returning leader can see the approach.
 const row=Math.floor(i/2)
 x+=side*(.66*row+.38)*u
 z-=f.dir*.34*row*u
 }
 if(i>=4&&this.spread>0)z+=this.spread*2.6
 if(i<4&&this.spread>0){
 let spot=sideSpot(i),u=this.spread*this.spread*(3-2*this.spread)
 x+=(spot.x-x)*u;z+=(spot.z-z)*u
 }
 let w=1-Math.exp(-dt*14)
 b.x+=(clamp(x,-15,15)-b.x)*w;b.z+=(clamp(z,-20.5,20.5)-b.z)*w;b.y+=(height*(1-this.spread)-b.y)*w
 b.a=i<4&&this.spread>0?0:q.a
 }
 for(let [i,s] of this.sleds.entries()){
 let prev=s.x;s.x=14*Math.sin((i?1:-1)*1.25+this.t*[.47,.63,.74][i]);s.dir=Math.sign(s.x-prev)
 if(i===2){
 // The finale sled disrupts the fuses, without permanently removing the team.
 if(forming&&this.boost<=0&&this.spread>.18&&Math.abs(s.x)<4.82){
 if(!s.blocked){this.rearm=true;this.emit('block',s)}
 s.blocked=true;this.hold=0
 }else s.blocked=false
 continue
 }
 if(this.safe>0||this.boost>0)continue
 let index=[p,...this.chain].findIndex(b=>b.y<.66&&Math.abs(b.z-s.z)<1.03&&Math.abs(b.x-s.x)<1.91)
 if(index<0)continue
 const bodyHit=index===0
 const cut=this.chain.splice(Math.max(0,index-1,this.chain.length-4));this.hits++;this.safe=2.6
 for(let [j,b] of cut.entries()){b.state='free';b.cd=.84;b.x=clamp(b.x+(j%2?1:-1)*1.4,-14,14);b.z=clamp(s.z+(j<2?-2:2),-19,19);b.y=0;b.a=0}
 this.emit('hit',s,cut.length);if(bodyHit){this.fault('Sled collision',p);if(!this.lives)return}
 }
 if(!gold.lit&&distance(p,gold)<=2.36&&this.chain.length){
 let give=Math.min(this.chain.length,gold.need-gold.n)
 for(let b of this.chain.splice(-give)){
 let k=gold.n++
 b.state='sent';b.travel=0;b.src={x:b.x,z:b.z};b.goal={x:gold.x+[-1.86,1.86,0][k],z:gold.z+[-.37,-.37,-2.06][k]};b.a=0
 }
 if(gold.n===gold.need)this.light(gold)
 else this.emit('give',gold,give)
 }
 if(!pink.lit&&Math.abs(distance(p,pink)-fuseRadius)<1.32){
 const angle=Math.atan2(p.z-pink.z,p.x-pink.x)
 const index=(Math.floor(angle/tau*sectors)+sectors)%sectors
 if(!this.fuse[index]){
 this.fuse[index]=true;this.sparkOrder.push(index);this.fuseTime=5;pink.n++;this.emit('spark',p,pink.n)
 if(pink.n===sectors)this.light(pink)
 }
 }
 if(pink.n>0&&!pink.lit){
 this.fuseTime-=dt
 if(this.fuseTime<=0){
 for(let i=0;i<2&&this.sparkOrder.length;i++){this.fuse[this.sparkOrder.pop()]=false;pink.n--}
 this.fuseTime=5;this.emit('fade',pink)
 }
 }
 if(forming&&this.spread===1&&!this.sleds[2].blocked){
 const onPads=this.chain.slice(0,4).every((b,i)=>distance(b,sideSpot(i))<.3)
 if(onPads){
 if(this.hold===0)this.emit('link',purple)
 this.hold+=dt
 }
 if(this.hold>=1.25)this.light(purple)
 }else this.hold=0
 if(this.lit===4||!this.left){this.state=this.lit===4?'win':'lose';this.emit(this.state,p)}
 }
}
