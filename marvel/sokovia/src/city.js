import * as T from 'three';
import {V,group,add,box,orb,ring,rod,light,glow,black,steel,gold,ivory,paint,batch,canvasMap} from './art.js';
import {s,view,sky,mark,actor,flash,tell,finish,hurt,fx,bolt,beam,line,pillar,boom,gem,assets,clamp,mix,ease,TAU,project,pedestrian} from './engine.js';
import {sound} from './audio.js';
const ice=0x42ddff,fire=0xff4614,sun=0xffac21;
export const skyline=['rock','baroque-church','italian-apartment-building','european-town-square','roman-aqueduct'];
export function slab(parent,r,deep,seed=0){
 const p=group(parent);
 const granite=new T.MeshStandardMaterial({map:assets.rock,color:0xab948a,roughness:.9,flatShading:true});
 const geo=new T.CylinderGeometry(r,r*.28,deep,15,3,false),a=geo.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),z=a.getZ(i),y=a.getY(i)-deep/2,k=1+.113*Math.cos(x*1.26+z*3.41+seed);
  a.setXYZ(i,x*k,y*(1+Math.sin(x*4+z*3+seed)*.17),z*k)
 }
 geo.computeVertexNormals();add(p,new T.Mesh(geo,granite));
 add(p,new T.Mesh(new T.CylinderGeometry(.96*r,r,.18,20),paint(0x7e7372,.14,.83)),0,-.061,0);
 const detail=group(p);
 for(let i=0;i<19;i++){
  const q=group(detail);q.rotation.y=i*TAU/19;
  const w=.36+.23*Math.sin(i*43+seed);
  const m=box(q,i%3===0?black:0x564144,0,-w*r*.51,.82*r,.24*r,w*r,.31*r);
  m.rotation.x=.38;
  if(i%3===0)box(q,light(fire),0,-.21*r,.94*r,.036*r,.43*r,.098*r).rotation.x=.4;
  if(i%2)box(q,0xb3a393,0,.034,.73*r,.27*r,.021,.048*r)
 }
 batch(detail);return p
}
export function air(g){
 const far=group(g),isles=[],bits=group(far);
 const terrain=new T.MeshStandardMaterial({map:assets.rock,color:0x735e61,roughness:.88,flatShading:true});
 for(let i=0;i<56;i++){
  const angle=i*2.4,dist=15+(i*31%51),size=(i%6===0?3.13:.27)+i%4*.32;
  const p=add(bits,new T.Mesh(new T.DodecahedronGeometry(size),terrain),dist*Math.cos(angle),((i*23)%39)-27,dist*Math.sin(angle));
  p.rotation.set(i,i*.2,i*3.4);
  if(i%6===0){p.scale.y=1.8;isles.push(p)}
 }
 for(let i=0;i<12;i++){
  const x=Math.sin(i*2.4)*35,z=Math.cos(i*2.4)*35;
  const island=group(far,x,-16+i%5*4,z);island.rotation.z=.31*Math.sin(i);
  const top=add(island,new T.Mesh(new T.DodecahedronGeometry(4),terrain),0,-2.89,0);
  top.scale.set(1.17,1.29,1.29);
  assets['italian-apartment-building'](island,0,.37,0,5+i%3,1.23*i)
 }
 const clouds=group(g);
 const haze=canvasMap(128,128,c=>{
  const grad=c.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#fff');grad.addColorStop(.45,'#ffffffaa');grad.addColorStop(1,'#ffffff00');c.fillStyle=grad;c.fillRect(0,0,128,128)
 });
 const mat=new T.SpriteMaterial({map:haze,color:0xaecbdb,transparent:true,depthWrite:false,opacity:.8});
 for(let i=0;i<44;i++){
  const p=add(clouds,new T.Sprite(mat),Math.sin(i*2.4)*(i%9)*6,-21+Math.cos(i)*4,Math.cos(i*2.4)*31);
  p.scale.set(26,15,1)
 }
 return (t,fall=0)=>{
  far.rotation.y=t*.027;far.position.y=Math.sin(t*.57)*1.03+fall;
  isles.forEach((p,i)=>p.rotation.y=t*.31+i);clouds.rotation.y=-t*.018
 }
}
export function drone(g){
 const p=group(g),shell=group(p);
 orb(shell,black,0,0,0,.63,.47,.59);
 for(const d of [-1,1]){
  box(shell,steel,d*.66,.14,.05,.51,.3,.84,.11).rotation.z=d*.56;
  box(shell,light(0xff341c),d*.64,.25,.48,.39,.094,.084);
  box(shell,black,d*.96,-.02,-.2,.091,.53,1.49,.044).rotation.y=d*.4;
 }
 ring(shell,gold,0,0,.489,.352,.068);
 orb(shell,light(0xff3717),0,0,.55,.31,.21,.121);batch(shell);
 glow(p,0xff3017,0,0,.59,1.83,.97);return p
}
export function heli(parent){
 const p=group(parent);
 assets['coast-guard-rescue-helicopter'](p,0,0,0,1.72,-1.24);
 const rot=group(p,0,1.51,0);
 for(const d of [-1,1])box(rot,black,d*1.33,0,0,2.68,.043,.14);
 return {p,rot}
}
export const evacuation={title:'City Rising',assets:[...skyline,'coast-guard-rescue-helicopter','iron','thor','ultron'],setup(g){
 const airspace=air(g),mount=slab(g,4.33,8);
 mount.position.set(0,1.71,-6.6);
 assets['baroque-church'](mount,0,0,-.69,6.6,.11);
 const sites=[[-4.86,.25,-.39],[4.8,-.66,-.44],[0,-1.07,5.88]].map(([x,y,z],i)=>{
  const root=slab(g,i===2?3.57:3.44,5.5,i+1);
  const pos=V(x,y,z);root.position.copy(pos);
  if(i===0)assets['italian-apartment-building'](root,-.65,-.16,-1.42,3.31,.44);
  if(i===1)assets['roman-aqueduct'](root,.11,-.57,-1.09,2.44,-.43);
  if(i===2)assets['european-town-square'](root,0,-.49,-1.29,2.29,.21);
  const people=Array.from({length:6},(_,j)=>{const o=pedestrian(root,i*6+j,j===4);o.g.scale.multiplyScalar(.54);return o});
  const pad=ring(root,light(0x86ffcf),0,.083,1.04,1.68,.051);pad.rotation.x=Math.PI/2;
  return {root,pos,i,pad,people}
 });
 const shuttle=heli(g),threats=Array.from({length:6},()=>drone(g));
 const labels=['Old Town','Viaduct','Market'];
 return ()=>{
  sky(0x969bc2,.017,1.14);let route=-1,picked=0,timer=0,urgent=0,swing=0,clock=0,freeze=0,cool=0,lock=-1,escort=0;
  const dest=V(0,3.31,-3.73),start=dest.clone(),iron=actor('iron',-2.39,2.92,1),r=actor('thor',2.31,3.16,1),u=actor('ultron',0,3.44,-5.27);
  const order=Math.random()<.5?[0,2,1]:[1,0,2];
  sites.forEach((p,i)=>{p.hp=1;p.safe=false;p.deadline=15+order.indexOf(i)*10;p.root.position.copy(p.pos);p.root.rotation.set(0,0,0);p.people.forEach(o=>o.g.visible=true)});
  const jets=threats.map((p,i)=>({p,at:[3,6.5,12,16,20,24][i],dead:false,site:-1}));
  shuttle.p.position.copy(start);shuttle.p.visible=true;
  function send(i){
   if(route!==-1||sites[i].safe)return;
   route=i;timer=0;start.copy(shuttle.p.position);flash('En route to '+labels[i],.81);sound('catch',i===0?20:75,.6)
  }
  function closest(q){
   const score=p=>{const pt=project(p);return Math.hypot(q.x-pt.x,(q.y-pt.y)*1.75)};
   return sites.filter(o=>!o.safe).sort((a,b)=>score(a.root.position)-score(b.root.position))[0]?.i
  }
  return {input(k,q,d,id){
   const i=id?.startsWith('site')?Number(id[4]):closest(d);
   if(k==='tap'){
    if(i==null)return;
    if(route<0)send(i);
    else if(i!==route&&!sites[i].safe){lock=i;flash('Next stop · '+labels[i],.81);sound('lock')}
   }
   if((k==='left'||k==='right')&&route>=0&&timer>3.14&&timer<6.48&&escort<=0){
    escort=1.14;timer=Math.min(6.48,timer+1.41);flash('Pietro speeds up boarding',.78);sound('burst')
   }
   if(k==='down'&&cool<=0){
    const active=jets.filter(o=>o.site>=0&&!o.dead);
    if(!active.length){flash('Skies clear',.42);return}
    cool=3.75;freeze=.57;sound('thunder');flash('Thor cleared the route',.64);
    for(const j of active){j.dead=true;boom(j.p.position,.89);s.hits++}
   }
   if(k==='up'&&i!=null&&swing<=0){
    urgent=i;swing=5.7;sites[i].deadline+=5.4;sound('burst');flash('Stark supports '+labels[i],.86)
   }
  },tick(dt,frame){
   escort=Math.max(0,escort-dt);
   if(escort>.61)for(let d=-2;d<3;d++){
    const q=shuttle.p.position.clone().add(V(0,1+d*.19,0));
    beam(q.clone().add(V(6,0,-2)),q,0xccffff,.053)
   }
   const t=clock+=dt;airspace(t,-Math.min(11,t*.52));
   const pitch=ease(t/3.5);cool=Math.max(0,cool-dt);swing=Math.max(0,swing-dt);freeze-=dt;
   const zoom=route<0?0:Math.sin(Math.PI*clamp(timer/9.4));
   const target=route<0?V():sites[route].pos.clone().multiplyScalar(zoom);
   view([Math.sin(t*.42)*1.39+target.x*.71,13.96+pitch*3.83-zoom*3.6,19.63-zoom*3.1+target.z*.31],[target.x*.74,1.07,target.z*.71],.431);
   
   if(picked===3&&s.mode==='out'){tell('Everyone is aboard','Defend the core at the church');return}
   if(route>=0){
    timer+=dt;const site=sites[route],p=site.root.position.clone().add(V(0,.28,1.05));
    const f=ease(timer/3.2),home=ease((timer-6.52)/2.88);
    shuttle.p.position.copy(start).lerp(p,f).lerp(dest,home);
    shuttle.p.position.y+=Math.sin(Math.PI*f)*2.1+Math.sin(Math.PI*home)*3.19;
    shuttle.p.rotation.z=Math.sin(TAU*f)*.31;
    for(let j=0;j<6;j++){
     const o=site.people[j];
     if(o.g.visible&&timer>=3.4+.5*j){o.g.visible=false;s.saved++;sound('safe',50,.25)}
    }
    if(timer>=6.52&&!site.safe){site.safe=true;picked++;flash(labels[route]+' evacuated');sound('safe')}
    if(timer>=9.4){
     route=-1;
     if(picked===3){finish(.62);return}
     if(lock>=0&&!sites[lock].safe)send(lock);lock=-1
    }
   }else shuttle.p.position.y=dest.y+.41*Math.sin(t*1.65);
   shuttle.rot.rotation.y+=frame*25;
   const helper=swing>0?sites[urgent].root.position.clone().add(V(0,-2.22,1.81)):V(-2.39,3.35+Math.sin(t)*.31,-.4);
   iron.p.lerp(helper,clamp(frame*5));iron.lift=swing>0?1:0;iron.run=.18;iron.floor=-32;
   if(swing>0)for(const d of [-1,1]){
    const jet=iron.p.clone().add(V(.21*d,.16,0));
    beam(jet,jet.clone().add(V(0,-1.81-.29*Math.cos(46*t),0)),ice,.084)
   }
   r.p.set(2.57+Math.sin(t*.69),3.78+.57*Math.cos(t*1.44),-1.72);r.lift=freeze>0?1:.44;r.floor=-28;
   u.p.y=4+.31*Math.sin(t*2);u.cast=.85;
   let alive=0;
   for(const a of sites){
    const {i,root}=a,rem=a.deadline-t;
    a.hp=clamp(rem/20);
    if(!a.safe&&rem<0){
     if(route!==i){hurt(labels[i]+' falling! Reach the red district first');a.deadline+=7}
     else a.deadline+=2
    }
    root.position.y=a.pos.y+Math.sin(t*1.43+i*3)*.33-Math.max(0,1-a.hp)*1.52+(swing>0&&urgent===i?.9:0);
    root.rotation.z=.064*Math.sin(t+i*2)-.115*(1-a.hp);
    a.pad.visible=!a.safe;
    a.people.forEach(({g,run},j)=>{
     const f=route===i?ease((timer-2.17-.5*j)/1.18):0;
     g.position.set((j%3-1)*.73*(1-f),.08,.32+Math.floor(j/3)*.79+f*.32);run(t,f)
    });
    if(!a.safe){
     const label=route===i?(timer>3.1?'Boarding':'Inbound'):(lock===i?'Next · ':'')+labels[i]+' '+Math.max(0,Math.ceil(rem))+'s';
     mark('site'+i,root.position,label,route===i?'#76ffe3':rem<10?'#ff856b':'#ffe6af',a.hp,-.068)
    }
   }
   for(const j of jets){
    const age=t-j.at;
    if(age>=0&&j.site<0)j.site=route>=0?route:sites.find(o=>!o.safe)?.i??0;
    j.p.visible=age>=0&&!j.dead;
    if(j.p.visible){
     const end=shuttle.p.position.clone().add(V(0,1,0));
     j.p.position.copy(u.p).lerp(end,clamp(age/5.43));j.p.position.x+=Math.sin(age*1.17)*4;
     j.p.position.y+=Math.sin(age*.58)*3.57;alive++;
     beam(j.p.position,end,fire,.022);j.p.rotation.z=Math.sin(t*5)*.31;
     if(age>=5.37){j.dead=true;boom(end,1.06);hurt('Transport hit! Call Thor to clear the sky')}
    }else if(j.dead&&freeze>0)bolt(r.hand,j.p.position,ice,.071,1)
   }
   tell('Sokovia rises · Aboard '+s.saved+'/18',alive?'Drones targeting the transport':route<0?'Tap a district. Rescue red zones first':timer>3.14&&timer<6.48?'Swipe sideways for Pietro’s help':'Queue a stop or swipe up for lift',swing>0?'-Stark '+Math.ceil(swing):'↑ Lift',cool>0?'-Thor '+Math.ceil(cool):'↓ Bolt',alive?'+Drones '+alive:'Skies clear');
   s.info={route,lock,picked,timer,alive,cool,swing,sites:sites.filter(o=>!o.safe).map(o=>[o.i,o.deadline-t])}
  }}
 }
}};
