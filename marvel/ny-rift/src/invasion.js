import {arenaArt} from './arena-art.js';
import * as T from 'three';
import {V,group,add,box,orb,rod,orient,ring,batch,glow,light,paint,black,steel,red,mint,warm} from './art.js';
import {clamp,world} from './mission.js';
const violet=light(0xc261ff), plasma=light(0xff421b),silver=paint(0xc2b2b3,.84,.25),dark=paint(0x282133,.82,.28);
const white=light(0xffffff),cyan=light(0x10cbff);
function fin(parent,mat,verts,depth){
 const shape=new T.Shape(verts.map(([x,y])=>new T.Vector2(x,y)));
 const g=new T.ExtrudeGeometry(shape,{depth,bevelThickness:.04,bevelSize:.046,bevelSegments:2});
 g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
 return add(parent,new T.Mesh(g,mat));
}
function manta(parent){
 const root=group(parent),shell=group(root);
 for(const side of [-1,1]){
  const p=group(shell);p.scale.x=side;
  fin(p,dark,[[.08,-.18],[.67,-.35],[1.55,.68],[.94,.35],[.45,.28],[.18,.58]],.46);
  fin(p,silver,[[.34,.21],[.82,.26],[1.46,.59],[.95,.09],[.39,-.06]],.09).position.z=.45;
  fin(p,violet,[[.35,-.18],[.85,-.07],[1.21,.27],[.79,-.13],[.46,-.31]],.07).position.z=.49;
  orb(p,steel,.62,-.1,.13,.25,.22,.79);
  for(let i=0;i<3;i++)box(p,plasma,.56+.12*i,.09,.61,.052,.13,.03).rotation.z=-.36;
 }
 orb(shell,black,0,0,.3,.47,.47,.62);
 ring(shell,silver,0,0,.84,.29,.064);
 orb(shell,plasma,0,0,.917,.24,.22,.14);orb(shell,warm,0,0,1.04,.13,.11,.046);
 batch(shell);
 glow(root,0xff3513,0,0,1.1,2.45,1.45);
 return root;
}
function carrier(scene){
 const hull=group(scene),ribs=[];
 for(const side of [-1,1])for(let j=0;j<3;j++){
  const wing=group(hull);ribs.push({wing,side,j});
  const p=group(wing);p.scale.x=side;
  const y=2-j*2.12;
  const plate=group(p,1.1,y,-j*.85);
  fin(plate,dark,[[0,-1],[4,-.74],[9,3.9],[7.7,3.4],[4.1,1.9],[1,1]],2);
  fin(plate,steel,[[1,.8],[4.1,1.82],[8.7,3.72],[4,.01]],.34).position.z=2;
  fin(plate,silver,[[1,.74],[7.3,3.02],[4,.95]],.22).position.z=2.34;
  for(let n=0;n<8;n++)box(plate,n%3?black:violet,2+n*.31,.14+n*.139,2.53,.16,.92,.18).rotation.z=-.52;
  rod(plate,violet,[.5,-.94,2.1],[4,-.65,2.1],.061);
  rod(plate,violet,[4,-.65,2.1],[8.5,3.41,2.1],.057);
  orb(plate,dark,4.7,.54,.1,1.05,.89,2.54);
  ring(plate,silver,4.7,.54,2.5,.64,.128);ring(plate,violet,4.7,.54,2.55,.47,.072);
  batch(wing);
 }
 const core=group(hull);
 orb(core,dark,0,.2,-2,4.3,4.4,5);
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10,p=group(core);p.rotation.z=a;
  box(p,steel,0,3.2,1.2,.87,2.2,1.3,.18).rotation.x=.49;
  box(p,silver,0,3.21,2,.65,1.07,.25).rotation.x=.4;
  box(p,plasma,0,3.31,2.24,.13,.8,.16);
 }
 batch(core);
 for(let i=0;i<4;i++)ring(hull,i%2?plasma:silver,0,0,3.05,1.3+i*.29,.09);
 orb(hull,plasma,0,0,3,1.32,1.32,.55);glow(hull,0xff2800,0,0,3.7,7,1.35);
 return {hull,ribs,core};
}
// Warped expanding volume with separate incandescent and cooling layers.
function fireball(p){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{age:{value:0}},vertexShader:`
 varying vec3 q;varying vec3 n;
 void main(){q=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 q;varying vec3 n;uniform float age;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 a=vec2(1.,0.);
  return mix(mix(mix(hash(i),hash(i+a.xyy),f.x),mix(hash(i+a.yxy),hash(i+a.xxy),f.x),f.y),
   mix(mix(hash(i+a.yyx),hash(i+a.xyx),f.x),mix(hash(i+a.yxx),hash(i+1.),f.x),f.y),f.z);}
 void main(){
  vec3 v=q*3.2-vec3(0.,age*3.,age);
  float f=noise(v)*.55+noise(v*2.21)*.29+noise(v*5.15)*.16;
  float k=1.37-age*1.19-f+.18*n.z;
  vec3 c=mix(vec3(.025,.014,.024),vec3(.85,.037,.001),smoothstep(.04,.27,k));
  c=mix(c,vec3(1.,.38,.009),smoothstep(.26,.49,k));
  c=mix(c,vec3(1.,.997,.72),smoothstep(.45,.68,k));
  gl_FragColor=vec4(c,smoothstep(.08,.55,n.z+f-.47)*(1.-smoothstep(.62,1.,age)));
  #include <colorspace_fragment>
 }`});
 return add(p,new T.Mesh(new T.SphereGeometry(1,22,16),mat));
}
function detonation(scene){
 const root=group(scene),heat=fireball(root);
 const halo=glow(root,0xff5812,0,0,.42,8,1),flash=glow(root,0xfff38d,0,0,1.2,6,1);
 const shock=ring(root,new T.MeshBasicMaterial({color:0xffde88,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,0,0,1,.021);
 const shards=group(root);
 for(let i=0;i<52;i++){
  const a=2.4*i,r=.3+Math.abs(Math.sin(i*47.53)),z=Math.sin(i*84);
  const v=V(Math.cos(a),Math.sin(a),z).normalize();
  const q=box(shards,[warm,plasma,silver,black][i%4],...v.clone().multiplyScalar(r),.009+i%3*.009,.018,i%4===0?.32:.092);
  q.quaternion.setFromUnitVectors(V(0,0,1),v);
 }
 batch(shards);
 return {root,show(pt,u,scale){
  root.visible=u>=0&&u<1;if(!root.visible)return;
  root.position.copy(pt);root.scale.setScalar(scale);
  heat.material.uniforms.age.value=u;heat.scale.setScalar(.27+1.66*Math.pow(u,.42));heat.position.y=u*u*1.57;
  shock.scale.setScalar(.65+u*5.8);shock.material.opacity=(1-u)**2;shock.rotation.x=1.05-u*.44;
  shards.scale.setScalar(.29+4.75*u);shards.position.y=-2.12*u*u;shards.visible=u<.89;
  halo.material.opacity=.71*(1-u);flash.material.opacity=1.04*Math.max(0,1-u*3);
 }};
}
export function invasion(scene){
 const mob=Array.from({length:12},()=>manta(scene));
 const boss=carrier(scene);
 const hits=Array.from({length:10},()=>detonation(scene));
 const pool=Array.from({length:220},()=>rod(scene,white,[0,0,0],[0,1,0],.03));
 const arcMat=new T.MeshBasicMaterial({color:0x0acbff,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending});
 const aura=new T.MeshBasicMaterial({color:0x00bbff,transparent:true,opacity:.26,depthWrite:false,blending:T.AdditiveBlending});
 const engine=new T.PointLight(0xff5710,0,14);scene.add(engine);
 let used;
 function bolt(a,b,phase,size){
  let prev=a;
  for(let i=1;i<=9;i++){
   const k=i/9;
   const p=a.clone().lerp(b,k);
   if(i<9){p.x+=Math.sin(45*i+phase)*size;p.y+=Math.cos(82*i+phase)*size*.72}
   line(prev,p,.024,white);line(prev,p,.088,aura);prev=p;
  }
 }
 function line(a,b,r,mat){
  const o=pool[used++];if(!o)return;
  o.material=mat;o.visible=true;orient(o,a,b,r);
 }
 function beam(a,b,r){
  line(a,b,r*4.1,aura);line(a,b,r*1.86,arcMat);line(a,b,r,white);
 }
 const orbs=Array.from({length:3},()=>{
  const o=group(scene);orb(o,plasma,0,0,0,.84);ring(o,warm,0,0,.49,1,.12);
  glow(o,0xff4800,0,0,1.04,4,1.64);return o;
 });
 const streaks=group(scene);
 for(let i=0;i<115;i++){
  const a=i*2.4,r=2.4+Math.abs(Math.cos(i*29))*6.4;
  box(streaks,i%2?cyan:white,r*Math.cos(a),r*Math.sin(a),-(i*5.49)%28,.016,.012,1.26+i%4*.29);
 }
 batch(streaks);
 const charge=glow(scene,0x4cdfff,0,0,0,2,1);
 const flare=glow(scene,0xf0ffff,0,0,0,1,1);
 const renderArena=arenaArt(scene);
 const halo=ring(scene,mint,0,0,0,1,.059);
 const field=new T.MeshBasicMaterial({color:0x27cafa,transparent:true,opacity:.28,depthWrite:false,blending:T.AdditiveBlending});
 const bubbles=mob.map(()=>orb(scene,field,0,0,0,1.33,1.1,1.1));
 return function draw(s,heroes,city,toScreen){
  used=0;const {t,d,kind,phase}=s,intro=false,win=s.mode==='won';
  const b=s.boss&&!win;
  hits.forEach(o=>o.root.visible=false);
  const finish=s.final&&!win;
  if(finish)city.rift.root.scale.multiplyScalar(clamp(1-s.after/1.36,0,1));
  if(!win&&(!s.boss||finish)&&kind!=='T'){
   const r=city.rift.root.position;
   for(const side of [-1,1]){
    const u=(t*.69+(side+1)*.26)%1;
    if(finish?s.after<1.2:u<.42||intro){
     const a=r.clone().add(V(8*side,-4,1)),end=V(11*side,5+Math.sin(Math.floor(t*.69)*58+side)*6,-d-29);
     bolt(a,end,Math.floor(t*12)+side*191,1.9);
     if(!intro&&u<.31)hits[side===1?8:9].show(end,u/.31,1.34);
    }
   }
  }
  const pos=o=>V(o.x,o.y,-d-o.z);
  const {iron,hand}=heroes;
  city.taxi.visible=false;
  for(const o of [...mob,...orbs,...bubbles])o.visible=false;
  
  streaks.visible=!intro&&!win;streaks.position.set(iron.position.x,iron.position.y,-d+((t*34)%7));
  boss.hull.visible=b;
  if(b){
   boss.hull.position.set(0,1+.45*Math.sin(t*2),-d-(s.guard?33:21.8));boss.core.rotation.z=t*.31;
   boss.ribs.forEach(({wing,side,j})=>{
    const drop=s.plates===6?2:s.plates===5&&j<2?2:s.plates?1:0;
    const rip=drop===1&&side===1||drop===2&&side===-1;
    const elapsed=rip&&s.done&&'AP'.includes(kind)?s.after:2;
    wing.visible=drop<=0||drop===1&&side===-1||elapsed<1.28;
    const u=elapsed<1.28?elapsed:0;
    wing.position.set(side*u*6,Math.sin(t+j)*.23+3*u-u*u*9,u*6);
    wing.rotation.x=u*4;
    wing.rotation.z=side*(.08*Math.sin(t*1.6+j)+.16*Math.max(0,drop));
   });
  }
  const points=s.foes.map(o=>toScreen(pos(world(o.x,o.y,o.z))));
  engine.intensity=0;
  const muzzle=heroes.pose.push>.5?heroes.palm(1):iron.localToWorld(V(0,.411,.24));
  const m=s.move,u=s.attack,k=kind;
  charge.visible=flare.visible=false;
  halo.visible=false;
  renderArena(s,heroes,{beam,bolt,line,hits,mob,bubbles,mark(a,r){halo.visible=true;halo.position.copy(a);halo.scale.setScalar(r)}});
  if(!win){
   const step=s.step,center=pos(m?.center||s.point);
   const aim=pos({x:s.tx,y:s.ty,z:16});
   const f=s.field;
   if(step==='sling'){
    const back=iron.position.clone();
    for(const sign of [-1,1]){
     const end=V(sign*12,2,-d-4);
     if(!f.shot||f.shot>.94)line(end,back,.038,white);
     line(hand(sign>0?'Right':'Left'),back,.028,white)
    }
    if(f.shot&&f.shot<.94){
     const trail=iron.position.clone().add(V(-f.dx*2,-f.dy*2,6));
     beam(back,trail,.13);
     bolt(back,trail,t*15,.44)
    }
   }
   if(step==='finish'&&m&&u<.65){
    for(const side of [-1,1]){
     const wrist=hand(side===1?'Left':'Right');
     line(wrist,heroes.palm(side),.037,white);bolt(wrist,center,Math.floor(18*t)+side,.61)
    }
   }
   if(s.web&&s.held){
    const r=s.radius;
    const spoke=(a,h)=>aim.clone().add(V(Math.cos(a)*h,Math.sin(a)*h,.36*h));
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6,p=spoke(a,r);
     line(aim,p,.014,white);
     for(const part of [.54,1])line(spoke(a,r*part),spoke(a+Math.PI/6,r*part),part===1?.037:.017,s.aligned?mint:cyan);
     if(i===0||i===6)line(hand(i?'Left':'Right'),p,.025,white)
    }
    charge.visible=true;charge.position.copy(muzzle);charge.scale.setScalar(1.25+r*.32);
   }
   if(s.spark&&s.burst>0)hits[6].show(pos(s.spark),1-s.burst/.57,step==='sling'?.78:1.16);
   const pile=m?.captured||[];
   for(const o of s.foes){
    if(o.dead||s.kind==='A')continue;
    const p=pos(world(o.x,o.y,o.z)),ship=mob[o.j];
    if(m&&o.lock&&!s.volley){
     const angle=6.28*pile.findIndex(v=>v.j===o.j)/pile.length;
     const r=pile.length>1?.84:0;
     p.lerp(center.clone().add(V(r*Math.cos(angle),r*Math.sin(angle),0)),T.MathUtils.smoothstep(u,0,.53));
    }
    ship.visible=true;ship.position.copy(p);
    ship.rotation.set(-.12-.23*o.danger,.29*Math.sin(t+o.j),.23*Math.sin(2*t+o.angle)+(o.lock?.39:0));
    ship.scale.setScalar((step==='rally'?.68:.85)-(o.lock?.13:0));
    if(!m){
     if(o.shield){bubbles[o.j].visible=true;bubbles[o.j].position.copy(p)}
     if(step==='squad'&&o.j===0||step==='jam'&&o.shield){
      const peer=s.foes[step==='jam'?4:o.j+1];
      const q=pos(world(peer.x,peer.y,peer.z));
      bolt(p,q,t*17,.14);line(p,q,.047,violet)
     }
    }
    if(step==='nova'){
     if(o.fuse)bolt(muzzle,p,t*38,.29);
     for(const a of s.foes)if(a.j>o.j&&!a.dead&&Math.hypot(a.x-o.x,a.y-o.y)<3.52)
      bolt(p,pos(world(a.x,a.y,a.z)),t*27,.124);
    }
    if(o.lock){
     if(step==='sling'){bubbles[o.j].visible=true;bubbles[o.j].position.copy(p)}
     if(s.web)for(const sign of [-1,1])line(hand(sign>0?'Right':'Left'),p.clone().add(V(.44*sign,0,.32)),.021,white);
     line(p.clone().add(V(-.74,-.25,.9)),p.clone().add(V(.74,.37,.9)),.047,mint)
    }else if(o.danger>.06){
     for(const sign of [-1,1])line(p.clone().add(V(sign*.55,0,0)),p.clone().add(V(sign*.8,1.33*o.danger,-5*o.danger)),.082,plasma);
    }
   }
   if(m){
    if(m.cut&&u<.59){
     const a=heroes.spider.position;
     const tail=a.clone().add(V(-m.cut.x*3.14,-m.cut.y*3.14,1.42));
     line(a,tail,.052,white);line(a,tail,.155,aura);
     if(u>.24&&u<.42)hits[5].show(center,(u-.24)/.24,.7);
    }
    if(u>.08&&u<.51){
     const f=heroes.pose.jet;
     for(const sign of [-1,1]){
      const foot=iron.localToWorld(V(.15*sign,-.82,0));
      line(foot,foot.clone().add(V(-sign*.32,-f*.68,f*2.34)),.037*f,cyan)
     }
     if(u>.35)bolt(hand('Left'),center,Math.floor(t*29),.42)
    }
    if(u>=.48&&u<.97){
     const power=1-T.MathUtils.smoothstep(u,.69,.97);
     charge.visible=flare.visible=true;charge.position.copy(muzzle);flare.position.copy(muzzle);
     charge.scale.setScalar(3.25*power);flare.scale.setScalar(1.24*power);
     const endpoints=s.volley?pile.map(o=>pos(world(o.x,o.y,o.z))):[center];
     for(const end of endpoints){
      const from=muzzle;
      const head=from.clone().lerp(end,clamp((u-.48)/.17,0,1));
      beam(from,head,(s.volley?.081:.12+.015*m.captured.length)*power);bolt(from,head,Math.floor(t*26),.35);
     }
    }
    if(s.done){
     const age=s.after;
     if(!s.volley)hits[0].show(center,age/.73,1.09+.19*m.captured.length);
     for(let j=0;j<m.captured.length;j++){
      const a=j*2.4;
      const p=s.volley?pos(world(m.captured[j].x,m.captured[j].y,m.captured[j].z)):center.clone().add(V(Math.cos(a),Math.sin(a),.39).multiplyScalar(.73+age*4));
      hits[1+j].show(p,(age-.045*j)/.49,s.volley?1.16:.73);
     }
     engine.position.copy(center).add(V(0,0,3));engine.intensity=196*Math.max(0,1-age*1.6)
    }
   }
   if(finish){
    for(let i=1;i<=6;i++){
     const age=((t*1.48+i*.242)%1);
     if(s.after<1.44)hits[i].show(V(Math.sin(i*7)*6,1+Math.cos(i*4)*3-s.after*s.after*3.2,-d-17),age,1.45);
    }
    boss.hull.rotation.z=Math.sin(t*17)*.063+s.after*.68;boss.hull.position.y-=s.after*s.after*3.8;
   }else boss.hull.rotation.z=0;
  }
  for(let i=used;i<pool.length;i++)pool[i].visible=false;
  return points;
 };
}
