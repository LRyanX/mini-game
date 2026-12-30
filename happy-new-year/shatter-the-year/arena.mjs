import * as C from './vendor/cannon.mjs'
const V=C.Vec3
export const tau=Math.PI*2
export const local=(a,x,y,z)=>new V(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a))
export function cut(w,h,d,n){
 // Intersect a rectangle with the perpendicular bisectors of random seeds.
 let seeds=Array.from({length:n},()=>[(Math.random()-.5)*w,(Math.random()-.5)*h])
 return seeds.map(([x,y],i)=>{
 let poly=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]
 seeds.forEach(([u,v],j)=>{
 if(i===j)return
 const dist=([a,b])=>(a-(u+x)/2)*(u-x)+(b-(v+y)/2)*(v-y)
 let result=[]
 poly.forEach((p,k)=>{
 let q=poly[(k+1)%poly.length],a=dist(p),b=dist(q)
 if(a<=0)result.push(p)
 if(a*b<0)result.push([p[0]+(q[0]-p[0])*a/(a-b),p[1]+(q[1]-p[1])*a/(a-b)])
 });poly=result})
 let m=poly.length,cx=0,cy=0;for(let p of poly){cx+=p[0]/m;cy+=p[1]/m}
 let vertices=[],faces=[[],[]],volume=0
 for(let s of [-1,1])poly.forEach(([a,b])=>vertices.push(new V(a-cx,b-cy,d*s*.5)))
 for(let k=0;k<m;k++){let j=(k+1)%m;faces[0].unshift(k);faces[1].push(k+m);faces.push([k,j,j+m,k+m]);volume+=Math.abs((vertices[k].x*vertices[j].y-vertices[k].y*vertices[j].x)*.5*d)}
 return {vertices,faces,cx,cy,volume}
 }).filter(s=>s.volume>.002)
}

// Each half of the belfry sits on a rectangle of four independent piers.
// Evaluate its loaded centroid against the surviving contact patches. Two
// diagonal piers can still support a balanced span, unlike two on one edge.
export function support(points,x,z){
 if(!points.length)return {margin:-10,dx:0,dz:1}
 let margin=Infinity,dx=0,dz=0
 for(let i=0;i<64;i++){
  let u=Math.cos(tau*i/64),v=Math.sin(tau*i/64)
  let gap=Math.max(...points.map(p=>(p.x-x)*u+(p.z-z)*v))+.53
  if(gap<margin){margin=gap;dx=u;dz=v}
 }
 return {margin,dx,dz}
}
export class Arena{
 constructor(event=()=>{},level=0){
 this.level=level
 this.swing=0;this.power=null;this.direction=1;this.swept=0
 this.event=event;this.world=new C.World({gravity:new V(0,-17,0),allowSleep:true})
 let w=this.world;w.solver.iterations=12;w.defaultContactMaterial.friction=.51;w.defaultContactMaterial.restitution=.12
 w.broadphase=new C.SAPBroadphase(w)
 this.blocks=[];this.pieces=[];this.pending=[];this.time=0;this.wings=[]
 this.base=new C.Body({collisionFilterGroup:4,shape:new C.Cylinder(7.25,7.25,.8,48),position:new V(0,-.4,0)})
 w.addBody(this.base)
 for(let s of [-1,1]){
  let x=2.68*s,offset=level===2?s*1.12:0,wing={s,x,offset,piers:[],down:false}
  for(let u of [-1,1])for(let z of [-1.48,1.48]){
   const pier=this.add('pier',s,x+u*1.38,2.48,z+offset,1.13,4.96,1.13,7)
   pier.armor=level===1&&z>0
   wing.piers.push(pier)
  }
  wing.span=this.add('span',s,x,5.41,offset,5.34,.9,4.35,20)
  wing.outer=this.add('digit',s,s*4.01,7.63,offset,2.41,3.54,1.4,6,s<0?0:3)
  wing.inner=this.add('digit',s,s*1.34,7.63,offset,2.41,3.54,1.4,6,s<0?1:2)
  wing.peak=level===2?this.add('clock',s,x,11.56,offset,4.28,4.32,1.58,27):this.add('spire',s,s*4.01,10.94,0,2,3.08,1.85,11)
  this.wings.push(wing)
 }
 this.clock=level===2?null:this.add('clock',0,0,12.14,0,5.42,5.48,1.82,34)
 this.bell=this.add('bell',0,0,level===1?2:3.47,level===1?2.78:0,1.75,2.98,1.72,12)
 }
 add(type,s,x,y,z,w,h,d,mass,index=-1){
 let b=new C.Body({mass:0,position:new V(x,y,z),shape:new C.Box(new V(w/2,h/2,d/2))})
 let o={type,s,b,w,h,d,mass,index,p:b.position.clone(),dead:false,fall:false}
 b.obj=o;this.world.addBody(b);this.blocks.push(o)
 b.addEventListener('collide',e=>{
  if(!o.fall||o.dead||e.body.chip)return
  let speed=Math.abs(e.contact.getImpactVelocityAlongNormal())
  if(speed>3.3)this.pending.push({o,other:e.body.obj,speed})
 })
 return o
 }
 get fallen(){return this.wings.filter(w=>w.down).length}
 get complete(){return this.fallen===2&&this.blocks.every(o=>o.dead)}
 release(o,dx=0,dz=0,spin=.8){
  if(!o||o.fall||o.dead)return
  o.fall=true;o.looseAt=this.time
  let b=o.b;b.type=C.Body.DYNAMIC;b.mass=o.mass;b.updateMassProperties();b.wakeUp()
  b.velocity.set(dx,-.38,dz);b.angularVelocity.set(dz*spin,.08*dx,-dx*spin)
  this.event('fall',o)
 }
 fracture(o,reason='impact',dir=new V()){
  if(!o||o.dead)return
  this.world.removeBody(o.b);o.dead=true
  let p=o.b.position,q=o.b.quaternion
  let count=({pier:9,digit:10,span:12,spire:8,clock:16,bell:8})[o.type]
  // A finite rigid shard budget, with additional splinters drawn by the GPU.
  for(let cell of cut(o.w,o.h,Math.min(1.15,o.d),count)){
   if(this.pieces.length>=96)break
   let off=q.vmult(new V(cell.cx,cell.cy,0))
   let b=new C.Body({mass:Math.min(.4,cell.volume*.22),position:p.vadd(off),quaternion:q,shape:new C.ConvexPolyhedron({vertices:cell.vertices,faces:cell.faces}),collisionFilterGroup:2,collisionFilterMask:4})
   b.chip=true;b.velocity.copy(o.b.velocity.scale(.32).vadd(off.scale(2.15)).vadd(dir.scale(2.5)))
   b.velocity.x+=(Math.random()-.5)*5;b.velocity.z+=(Math.random()-.32)*9
   b.velocity.y+=Math.random()*5+2;b.angularVelocity.set((Math.random()-.5)*12,(Math.random()-.5)*12,(Math.random()-.5)*12)
   this.world.addBody(b)
   let k={b,cell,born:this.time,life:1.15+Math.random()*1.42,source:o}
   this.pieces.push(k);this.event('chip',k)
  }
  this.event('break',o,reason)
 }
 // The face plate and both roofs transfer their weight via the four numerals.
 balance(w){
  const fixed=o=>!o.fall&&!o.dead
  let a=fixed(w.outer)?6+(fixed(w.peak)?11:0):0
  let b=fixed(w.inner)?6+(this.clock&&fixed(this.clock)?17:0):0
  if(this.level===2){
   a=fixed(w.outer)?6:0;b=fixed(w.inner)?6:0
   if(fixed(w.peak)){a+=13.5;b+=13.5}
  }
  let x=w.x+w.s*1.335*(a-b)/(20+a+b)
  let points=w.piers.filter(fixed).map(o=>o.p)
  let test=support(points,x,w.offset)
  return {...test,n:points.length,xc:x}
 }
 fail(w,test){
  if(w.down)return
  w.down=true;w.at=this.time;w.dx=test.dx;w.dz=test.dz
  this.event('tip',w)
  this.release(w.span,w.dx*2,w.dz*2,.94)
  for(let o of [w.outer,w.inner,w.peak])this.release(o,w.dx*2.9,w.dz*2.9,.48)
  if(!this.power)this.release(this.bell,w.dx*1.25,1.5)
 }
 check(){
  for(let w of this.wings){
   if(w.down)continue
   if(this.level===2){
    if(w.outer.dead||w.inner.dead)this.release(w.peak,(w.outer.dead?1:-1)*w.s*1.35,.85,.81)
   }else if(w.outer.dead)this.release(w.peak,.16*w.s,.22,.25)
   let t=this.balance(w)
   if(t.margin<-.01||t.n<2)this.fail(w,t)
  }
  let [l,r]=this.wings
  let a=l.inner.fall||l.inner.dead,b=r.inner.fall||r.inner.dead
  if(a||b)this.release(this.clock,a===b?0:a?-2.15:2.15,1.35,1.05)
 }
 // Ring the dial to transfer the current swing's momentum into the front row.
 get canRing(){return this.level===1&&!this.bell.fall&&!this.bell.dead&&!this.power&&!this.clock.fall&&!this.clock.dead}
 get fullSwing(){return Math.abs(this.swing)<.52}
 ring(){
  this.power={s:this.direction,strong:this.fullSwing,angle:this.swing,t:0}
  this.event('ring',this.power)
 }
 swingStep(dt){
  if(this.level!==1||this.bell.dead||this.bell.fall)return
  let power=this.power
  if(power){
   power.t+=dt
   const u=Math.min(1,power.t/.68)
   this.swing=power.angle+(power.s*(power.strong?1.39:.62)-power.angle)*(1-(1-u)**2)
  }else{
   this.swing=.78*Math.sin(this.time*1.56)
   this.direction=Math.cos(this.time*1.56)>0?1:-1
   if(this.returnAt&&this.time-this.returnAt<.72){
    let t=(this.time-this.returnAt)/.72
    this.swing=this.returnAngle+(this.swing-this.returnAngle)*t*t*(3-2*t)
   }
  }
  const x=3.93*Math.sin(this.swing),y=5.67-3.93*Math.cos(this.swing)
  const b=this.bell.b
  b.position.set(x,y,2.69);b.quaternion.setFromAxisAngle(new V(0,0,1),this.swing);b.aabbNeedsUpdate=true
  if(!power)return
  const w=this.wings[power.s<0?0:1]
  if(!w.down)for(let o of w.piers)if(o.armor&&!o.dead&&Math.abs(o.p.x-x)<(Math.abs(o.p.x)<2?1.54:.88)&&power.s*x>.38){
   this.fracture(o,'hammer',new V(power.s,.25,-.55));this.swept++
   this.check()
  }
  if(power.t>=.69){
   this.power=null
   if(this.fallen)this.release(this.bell,power.s*3,2)
   else{
    this.returnAngle=this.swing;this.returnAt=this.time
   }
  }
 }
 volley(hits){
  // Resolve all contacts before evaluating support. The first fuse cannot
  // move the target out of reach of the second one in the same volley.
  for(let h of hits){
   const o=h.obj
   if(o&&!o.dead&&!o.fall&&!o.armor&&(o.type==='pier'||o.type==='digit'))this.fracture(o,'shot',h.dir.unit())
  }
  this.check()
 }
 hit(obj,dir,point){
  if(!obj){this.event('miss',point);return}
  if(this.canRing&&(obj===this.clock||obj===this.bell)){this.ring();return}
  if(!obj.armor&&(obj.type==='pier'||obj.type==='digit')){
   this.fracture(obj,'shot',dir.unit());this.check()
  }else this.event('metal',obj,point)
 }
 step(dt){
  this.time+=dt;if(!this.frozen)this.swingStep(dt);this.world.step(dt)
  for(let {o,other,speed} of this.pending){
   if(o.dead)continue
   const wing=this.wings.find(w=>w.s===other?.s)
   if(other&&!other.dead&&!other.fall&&wing&&!wing.down){
    if(other.type==='span'&&(o.type==='spire'||o.type==='clock')&&speed>5){
     // A crown landing on an unsupported corner can shear the entire deck.
     let test=this.balance(wing)
     if(test.n<4)this.fail(wing,test)
     else{
      let nearest=[...wing.piers].sort((a,b)=>a.p.distanceSquared(o.b.position)-b.p.distanceSquared(o.b.position))[0]
      this.fracture(nearest,'load')
     }
    }else if(other.type==='pier'&&speed>5)this.fracture(other,'impact')
    else if(other.type==='digit'&&o.type==='clock'&&speed>4)this.fracture(other,'impact')
   }
   if(this.time-o.looseAt>.13&&!(o.type==='clock'&&other?.type==='digit'))this.fracture(o)
  }
  this.pending.length=0
  for(let w of this.wings)if(w.down){
   // The pivot piers splinter as the unbalanced beam twists off them.
   let age=this.time-w.at
   for(let o of w.piers)if(!o.dead&&!o.fall&&age>.17-.09*((o.p.x-w.x)*w.dx+(o.p.z-w.offset)*w.dz))
    this.release(o,w.dx*1.7+(o.p.x-w.x)*1.4,w.dz*1.6+(o.p.z-w.offset)*1.3,1.15)
  }
  for(let o of this.blocks)if(o.fall&&!o.dead){
   let age=this.time-o.looseAt
   if(o.b.position.y<.28||age>1.82||o.type==='pier'&&age>.53||
   (o.type==='spire'||o.type==='clock')&&age>1.46&&!this.fallen)this.fracture(o)
  }
  this.check()
  this.pieces=this.pieces.filter(k=>{
   if(this.time-k.born>k.life||k.b.position.y< -2){
    this.world.removeBody(k.b);this.event('remove',k);return false
   }return true
  })
 }
 trace(a,b,ignore){
  const delta=b.vsub(a);let t=2,obj
  for(let o of this.blocks){
   if(o.dead||o.fall||o===ignore)continue
   let p=a.vsub(o.b.position),lo=0,hi=Math.min(t,1)
   for(let [key,r] of [['x',o.w/2+.12],['y',o.h/2+.12],['z',o.d/2+.12]]){
    let u=(-r-p[key])/(delta[key]||1e-10),v=(r-p[key])/(delta[key]||1e-10)
    lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v))
   }
   if(lo<=hi&&lo<t){t=lo;obj=o}
  }
  if(obj)return {obj,point:a.vadd(delta.scale(t))}
 }
}
export function shot(yaw,x,y){
 const a=local(yaw,0,1.72,14),b=local(yaw,x,y,0),duration=.565+y*.008
 const v=b.vsub(a).scale(1/duration);v.y+=8.5*duration
 return t=>a.vadd(v.scale(t)).vadd(new V(0,-8.5*t*t,0))
}
export function cast(arena,fn,ignore){
 let prev=fn(0)
 for(let i=1;i<=86;i++){
  let p=fn(i/100),hit=arena.trace(prev,p,ignore)
  if(hit)return {...hit,t:i/100,dir:p.vsub(prev)}
  prev=p
 }
 return {point:fn(.77),t:.77}
}


// The projectile may traverse two uprights only on a single unbroken arc.
export function pairBehind(arena,fn,hit){
 if(arena.level!==0||hit.obj?.type!=='pier')return null
 let other=cast(arena,fn,hit.obj)
 return other.obj?.type==='pier'&&other.t>hit.t+.035?other:null
}
