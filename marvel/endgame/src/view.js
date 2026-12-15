import {corridor} from './ruins.js';
import {legions} from './legions.js?en02';
import {center,contact,fighters,titles,dodgeWidth} from './line.js?en02';
const phase=x=>x-Math.floor(x);
import {sets} from './epochs.js';
import * as T from 'three';
import {V,group,add,light,box,ring,orb,glow,paint,batch} from './art.js';
import {captain,geometry,texture} from './captain.js?melee02';
import {ensemble} from './ensemble.js?melee02';
import {ally} from './ally.js?melee02';
import {landscape,portal,armies,disc} from './field.js?melee02';
import {weather,shock} from './storm.js';
import {fireball} from './blast.js';
import {clamp,colors,mix,names} from './war.js?en02';
const pi=Math.PI,tau=2*pi,up=V(0,1,0),ice=0x63cfff,fire=0xff8833;
const plus=(p,x,y,z)=>p.clone().add(V(x,y,z));
const v=o=>V(o.x||0,o.y||.6,o.z||0);
const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
export async function createView(canvas){
 const ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}),scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.11,145);
 const fx=weather(scene,cam),runway=corridor(scene);
 const scenes=sets(scene);
 const [world,cap,{cast:crew,storm:axe},hammerMap,hammerOBJ,...old]=await Promise.all([landscape(scene,cam),captain(scene),ensemble(scene),texture('squad/thor-Weapon.png'),fetch('assets/squad/thor.obj').then(x=>x.text()),...['widow','hawkeye','hulk','thor'].map(k=>ally(scene,k))]);
 const dissolve={value:-1};
 for(const m of crew.tit.mats){
  m.onBeforeCompile=sh=>{
   sh.uniforms.uAsh=dissolve;
   sh.vertexShader='varying vec3 original;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noriginal=position;');
   sh.fragmentShader='varying vec3 original;uniform float uAsh;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(uAsh>0.){
    vec3 p=floor(original*41.);
    float grain=fract(sin(dot(p,vec3(4.19,7.32,2.17)))*4742.);
    float level=clamp(original.y*.34+.24*grain,0.0,1.);
    if(level<uAsh)discard;
    if(level<uAsh+.035)diffuseColor.rgb=vec3(.54,.16,.034);
   }`);
  }
 }

 const heroes={cap,...crew,widow:old[0],hawkeye:old[1],hulk:old[2],thor:old[3]};
 for(const m of crew.siege.mats){
  m.onBeforeCompile=shader=>shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=dot(diffuseColor.rgb, vec3(.4,.45,.15))*vec3(.93,.82,1.29);');
 }
 const epoch=await scenes;
 const hammerGeo=geometry(hammerOBJ)[1];hammerGeo.center();hammerGeo.computeBoundingBox();
 const hammer=add(scene,new T.Mesh(hammerGeo,new T.MeshPhongMaterial({map:hammerMap,side:T.DoubleSide,shininess:54,specular:0x99ccff})));
 hammer.scale.setScalar(1.13/Math.max(...hammerGeo.boundingBox.getSize(V()).toArray()));
 const march=legions(scene,crew),army=armies(scene,crew),sparks=[],lights=[],where={},winds=[];
 const beam=add(scene,new T.PointLight(ice,0,8));
 const extra=add(scene,new T.PointLight(0xffc070,0,8));
 const portals=Array.from({length:10},(_,i)=>portal(scene,1,i));
 const blast=Array.from({length:9},()=>({root:fireball(scene),age:5}));
 const markers=Array.from({length:32},()=>shock(scene,0xff3300));
 markers.forEach(o=>o.visible=false);
 const target=shock(scene,0xb9faff);
 let tags=[],t=0,last=0,zoom=0;
 const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;ren.setPixelRatio(Math.min(1.8,devicePixelRatio));ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=Math.max(51,2*Math.atan(.249/cam.aspect)*180/pi);cam.updateProjectionMatrix()};
 resize();window.addEventListener('resize',resize);
 const proj=p=>{const q=p.clone().project(cam);return {x:(q.x+1)/2,y:(1-q.y)/2}};
 function aim(s,x,y){
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x*2-1,1-2*y),cam);
  const g=ray.ray.intersectPlane(new T.Plane(up,-.68),V())||V(0,0,-16);
  const o={x:clamp(g.x,-8,8),z:clamp(g.z,-19,1),u:x,w:y};
  let best=.109;
  for(const b of s.foes)if(!b.dead){
   const q=proj(V(b.x,b.y+1,b.z)),d=Math.hypot(x-q.x,(y-q.y)/cam.aspect);
   if(d<best){best=d;o.x=b.x;o.z=b.z}
  }
  if(s.stage===6){
   const b=s.shells.at(-1);
   if(b&&!b.done){
    const k=proj(V(b.x,.76,b.z));
    if(Math.hypot(k.x-x,(k.y-y)*1.63)<.086){o.x=b.x;o.z=b.z}
   }
  }
  if(s.stage===5){
   if(!s.trip){
    const closest=routes.map((route,i)=>{
     const q=proj(place(route,i));
     return {i,d:Math.hypot(x-q.x,(y-q.y)*1.6)}
    }).sort((a,b)=>a.d-b.d)[0];
    o.route=closest.d<.255?closest.i:Math.min(2,Math.floor(clamp(x)*3))
   }else{
    const p=ray.ray.intersectPlane(new T.Plane(V(0,0,1),-1),V());
    o.hx=clamp(p.x,-2.2,2.2);o.hy=clamp(p.y,.25,4.71)
   }
  }
  if(s.boss){
   const q=proj(V(s.boss.x,1.92,s.boss.z));
   if(Math.hypot(q.x-x,(q.y-y)*1.3)<.29){o.x=s.boss.x;o.z=s.boss.z}
  }

  return o
 }
 function pose(id,p,scale,yaw=0,run=0,cast=0,guard=0,lift=0){
  const h=heroes[id];
  h.root.visible=true;h.root.scale.setScalar(scale);h.root.position.copy(p);h.root.rotation.set(0,yaw,0,'YXZ');
  h.shade&&(h.shade.visible=false);
  const hand=crew[id]?h.pose(t,cast,run,guard,0,lift).hand():h.pose({t,guard,run,cast,lift});
  if(h.shade)h.shade.visible=false;
  where[id]={p,hand,head:plus(p,0,2.05*scale,0)};
  world.shadow(p.x,p.z,scale);return hand
 }
 function burst(p,c,k=1,big=false){
  fx.hit(p,k,c,big);
  if(c===fire||big){
   const a=blast.find(o=>o.age>1)||blast[0];
   a.root.position.copy(p);a.age=0;a.k=k*1.35
  }
 }
 function hit(ev,a){
  if(prevFilm&&(ev==='breach'||ev==='hurt'||ev==='clear'))return;
  if(ev==='intercept')burst(V(a.x,a.y,a.z),fire,1.48,true);
  if(ev==='returnFire')fx.hit(V(a.x,.76,a.z),.74,0xffc156);
  if(['front','breach','rush','counter'].includes(ev)){
   burst(V(a.x,.84,a.z),ev==='counter'||ev==='rush'?ice:fire,a.size*.86,true);
   if(ev!=='front')for(const dx of [-1,1])burst(V(a.x+dx*1.49,.41,a.z-1),fire,a.size*.61)
  }
  if(ev==='warp')fx.hit(V(a.x,2,-3),1.21,0x6ceeff,true);
  if(ev==='undo')fx.hit(glove.position,1.28,0x61ffae,true);
  if(ev==='reflect'){
   burst(V(0,12,-39),fire,3.2,true)
  }
  if(ev==='take'&&suit.visible)burst(suit.position,colors[a.id],.41);
  if(ev==='evade')burst(v(a),ice,.36);
  if(ev==='catch')burst(plus(v(a),0,a.id?1.24:.56,0),0xffb339,.44);
  if(ev==='blast'){
   burst(v(a),ice,1.18+a.charge*.41,true);
   for(let j=0;j<3;j++)burst(plus(v(a),Math.sin(j*2)*a.r*.71,.06,Math.cos(j*2)*a.r*.71),fire,.67);
   zoom=1
  }
  if(ev==='hurt')burst(v(a),fire,.88);
  if(ev==='clear')burst(V(0,3,-6),0xffcd5a,1.45,true);
  if(ev==='snap')lastSnap=null;
  if(ev==='swing')fx.accent(.08)
 }
 const aCam=V(),bCam=V();
 function camera(s,dt){
  const a=s.attacks.at(-1),k=s.stage===0&&a?a.age:2;
  const wind=s.stage!==1&&s.aim?ease(s.aim.charge*1.5):0;
  const close=s.stage===0&&s.mode==='ready'?1:0;
  const eye=V(0,5.55,11.7),at=V(0,1.64,-5.88);
  if(close){
   eye.set(-.24,2.15,9.23);at.set(-.16,1.66,-3)
  }else if(k<1.12){
   const f=Math.sin(k/1.12*pi);
   eye.x-=1.17*f;eye.y-=1.26*f;eye.z-=3.7*f;
   at.x=a.x*f*.74;at.z=mix(-5.88,a.z,f);at.y=1.4
  }
  if(s.stage===0&&s.t>0&&s.t<1.34&&s.mode!=='ready'&&!s.attacks.length){
   const f=ease(s.t/.35)*(1-ease((s.t-.64)/.6));eye.lerp(V(-.65,1.78,8.1),f);at.lerp(V(-.65,2.12,3.1),f)
  }
  if(s.stage===1){
   const l=s.line,u=s.t,h=l.burst?u-l.burst.at:10;
   const q=ease((u-1.26)/1.48);
   if(u<3.52){
    eye.set(mix(l.x-.29,1.4,q),mix(1.69,3.56,q),l.z-mix(5.35,25.36,q));
    at.set(l.x*(1-q),mix(1.76,2.74,q),l.z+1.13)
   }else if(u<5.94){
    const f=ease((u-3.52)/2.42);
    eye.set(mix(13,3,f),mix(22,16,f),mix(31,26,f));at.set(0,.27,2.22)
   }else{
    const cut=u-l.cut;
    const close=1-ease((u-6.2)/.72),attack=h<1.16?Math.sin(pi*h/1.16):0;
    const zoom=Math.max(close,attack*.34);
    eye.set(l.x*(.18+zoom*.68)+Math.sin(u*.8)*.23+.96*zoom,15.32-zoom*12.19,26.38-zoom*16.5);
    at.set(l.x*(.14+zoom*.68),1.14+zoom*.63,center(l,l.x)*.72-.84);
    if(s.finish){const f=ease((2.42-s.finish)/1.7);eye.lerp(V(7,18,24),f);at.lerp(V(0,1,-6),f)}
   }
  }
  if(s.stage===6){
   const a=s.finish?ease((3.76-s.finish)/1.85):0;
   eye.set(.45*Math.sin(t),7.6-a*4,15.9-a*5);
   at.set(0,2.34+a*2.11,-7)
  }
  if(s.stage===2){
   const r=s.swing;
   eye.set(r.x*.84,3.29+r.y*.8,11.22+r.boost*.66);
   at.set(r.x*.52,2.41+r.y*.76,-9.4);
  }
  if(s.stage===3){
   const f=s.finish?4.44-s.finish:0,k=ease((s.t-.87)/.77)*(1-ease((f-.26)/1.1));
   eye.set(.12,2.44,9.27);at.set(0,1.87,.15);
   eye.lerp(V(-.64,2.1,5.26),k);at.lerp(V(-.07,2.04,1.61),k);
   eye.y+=ease(f/3)*1.48;
   if(f>0)at.lerp(V(-.56,1.31,1.3),ease(f/2))
  }
  if(s.stage===5){
   eye.set(.58*Math.sin(t*.57),2.92,13.16);at.set(0,2.31,-.7);
   const a=s.trip;
   if(a){
    const j=a.i,f=ease(a.age/1.46),sac=a.cliff?ease((a.age-a.cliff)/1.43):0;
    eye.set((j===0?-1:1)*Math.cos(a.age*.88)*1.16,2.47-.52*f,11.27-1.22*f-2.37*sac);
    at.set(sac*.5,2.12-1.12*sac,.22)
   }
   if(s.revive){eye.set(1.63,2.38,8.8);at.set(-.15,1.83,.84)}
  }
  if(s.stage===4){eye.set(.24*Math.cos(t*.41),1.61,7.3);at.set(0,1.38,.41)}
  if(s.stage===0&&s.boss){
   const z=clamp((s.boss.z+6)/5);
   eye.set(.7*Math.sin(t*1.43),3.38-z,9.78-z);
   at.set(s.boss.x*.36,1.72,-2);
  }
  const star=s.line?.film;
  if(star){
   const {x,z,age:a}=star,k=ease(a/.75),pull=ease((a-.8)/.52);
   const tilt=star.hero==='hulk'?-.61:star.hero==='web'?1.49:star.hero==='tit'?-.29:0;
   eye.set(x+.86-1.39*k,1.44+.61*k+tilt*(1-.47*k),z+9.4-1.73*k+2*pull);
   at.set(x+.53*pull-.16,1.66+.13*k,z)
  }
  const take=star?'hero':s.stage===1?s.t<3.52?'front':s.t<5.94?'vista':'combat':'normal';
  const speed=take!==camera.prev||s.mode==='ready'||!last?1:1-Math.exp(-dt*6);
  camera.prev=take;aCam.lerp(eye,speed);bCam.lerp(at,speed);
  cam.position.copy(aCam);cam.lookAt(bCam);cam.rotateZ(s.swing?-.009*s.swing.vx:-.019*wind);fx.lens(dt);cam.updateMatrixWorld();
 }
 function thunder(s){
  const a=s.attacks.at(-1),u=a?clamp(a.age/a.life):0;
  const go=a?ease(u/.37)*(1-ease((u-.58)/.42)):0;
  const charge=s.aim?clamp(s.aim.charge):0,ready=s.mode==='ready';
  const home=V(ready?-.38:-.81,.018,3.34),p=home.clone();
  if(a){p.lerp(V(a.x,0,a.z),go);p.y+=u<.37?Math.sin(pi*u/.37)*2.58:u>.58?Math.sin(pi*(u-.58)/.42)*1.25:0}
  const raised=ready?.92:clamp(.48+charge*.51-go*.79);
  pose('cap',p,1.31,ready?.22:a?pi-Math.atan2(a.x+.81,3.34-a.z):2.61,0,go*.74,.39*go);
  const [arm,fore]=cap.arms[1];arm.rotation.x=-.51-raised*2.39-go*.71;arm.rotation.z=.33;fore.rotation.x=-.48;
  cap.spine.rotation.x+=go*.42;
  if(a){cap.spine.rotation.x+=Math.sin(pi*u)*.32;cap.hips.rotation.y=.27*Math.sin(2*pi*u)}else cap.hips.rotation.y=0;cap.shield.visible=true;cap.shield.position.copy(cap.hand(0));cap.shield.rotation.set(-.14,cap.root.rotation.y+.72,.04);cap.shield.scale.setScalar(1.52);
  hammer.visible=true;hammer.position.copy(cap.hand(1));hammer.position.y+=.32;hammer.rotation.set(.27+t*.16%1,ready?-.48:1.34,-.24+go*1.14);
  const node=plus(hammer.position,0,.34,0);
  beam.position.copy(node);beam.intensity=6+charge*17+4*Math.sin(t*24);
  if(ready||charge||u<.36&&a){
   if(t%1.77<.36||charge>.27||a)fx.bolt(plus(node,-1.6,9,-1.8),node,ice,.071+.06*charge,3);
   for(let j=0;j<3;j++)fx.bolt(node,plus(node,Math.cos(t*3+j*2)*.83,.38*Math.sin(t*8+j),Math.sin(t*3+j*2)*.57),ice,.024,0)
  }
  if(a&&u>.23&&u<.78){
   const q=V(a.x,.2,a.z);
   fx.bolt(plus(q,1,22,-4),q,ice,.142,5);
   for(let j=0;j<6;j++){const f=j*1.047+t*.26;fx.bolt(q,plus(q,a.r*Math.sin(f),.18,a.r*Math.cos(f)),ice,.045,1)}
  }
  if(s.boss){
   const o=s.boss,p=V(o.x,.12+o.stun*.56,o.z);
   const h=pose('tit',p,1.74,-o.x*.24,o.rush?.88:.17,o.rush?.98:.1,.51*o.stun);
   crew.tit.root.rotation.x=-o.stun*.61;
   if(o.rush){
    for(let j=0;j<4;j++)fx.bolt(h,plus(h,Math.cos(j+t*5),Math.sin(j+t*5),.21),0xce45ff,.052,2)
   }
   tag('tit','Thanos '+o.hp+'%',plus(p,0,4.28,0),o.rush?'#fe633c':'#d895ff')
  }else pose('tit',V(.51,.01,-13.5+Math.sin(t*.44)),2.08,-.25,.05,.38+.27*Math.sin(t*2));
  if(ready)pose('thor',V(2.41,0,-4.45),1.06,-2.6,0,0,.85);
 }
 const sigil=shock(scene,0xff9336);
 const glove=group(scene),stones=[],suit=group(scene);
 const alloy=paint(0x8c111c,.73,.28),trim=paint(0xecae53,.74,.29),black=paint(0x121723,.73,.46);
 function jewel(parent,i){
  const g=group(parent);
  const socket=ring(g,trim,0,0,0,.118,.026);
  const gem=add(g,new T.Mesh(new T.IcosahedronGeometry(.106),new T.MeshStandardMaterial({color:colors[i],emissive:colors[i],emissiveIntensity:.82,roughness:.24})));
  glow(g,colors[i],0,0,.06,.65,.87);return g
 }
 const fingers=[];
 for(const p of [glove,suit]){
  const m=p===glove?alloy:paint(0xb63423,.75,.22);
  box(p,black,0,0,0,.84,.86,.41,.17);
  box(p,m,0,0,.114,.87,.77,.31,.14);
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.212;
   if(p===glove){
    box(p,black,x,.49,.03,.195,.38,.39,.07);
    box(p,m,x,.52,.13,.18,.26,.34,.065);
    box(p,trim,x,.56,.31,.16,.035,.04)
   }
  }
  if(p===glove)box(p,m,.46,.05,.06,.28,.54,.36,.079).rotation.z=.4;
  for(let j=0;j<4;j++)disc(p,j%2?trim:m,0,-.4-j*.114,0,.44+j*.019,.115);
  box(p,trim,0,-.05,.26,.44,.44,.09,.07).rotation.z=.785;
  batch(p)
 }
 for(let i=0;i<5;i++){
  const thumb=i===4;
  const joint=group(suit,thumb?.396:(i-1.5)*.212,thumb?.015:.37,.04);
  const tip=group(joint,0,thumb?.39:.298,0);
  for(const piece of [joint,tip]){
   const h=piece===joint?(thumb?.41:.32):i===0?.195:.265;
   box(piece,black,0,h*.5,0,.185,h,.226,.067);
   box(piece,alloy,0,h*.53,.07,.18,h*.82,.18,.047);
   box(piece,trim,0,h*.22,.151,.149,.032,.025)
  }
  fingers.push([joint,tip])
 }
 function snapPose(f){
  const pinch=ease((f-.33)/1.35),release=ease((f-2.04)/.119);
  for(const [i,[a,b]] of fingers.entries()){
   const bend=i<2?.82:i===2?1.66*release:.17;
   a.rotation.set(mix(-.26,-bend,pinch),0,(i===2?-.55:i===3?-.23:.06)*pinch,'ZXY');
   b.rotation.x=mix(-.24,i<2?-.93:i===2?-1.11-.57*release:-.19,pinch)
  }
  const [thumb,end]=fingers[4];
  thumb.rotation.set(-.36,0,-.53+.49*pinch-.82*release);
  end.rotation.set(-.64*pinch,0,pinch*.17)
 }
 for(let j=0;j<6;j++)stones.push(jewel(scene,j));
 function placeStones(s){
  for(let i=0;i<6;i++){
   const o=stones[i],local=V(i<4?(i-1.5)*.211:i===4?0:.29,i<4?.315:i===4?-.06:-.28,.332);
   const on=s.stage===3&&i<s.sucked;
   o.visible=glove.visible||on;
   if(!o.visible)continue;
   const a=glove.localToWorld(local.clone()),b=suit.localToWorld(local.clone());
   const k=on?clamp((s.t-s.taken[i])/.53):0;
   o.position.copy(a).lerp(b,k);o.position.y+=Math.sin(pi*k)*.62;
   o.scale.setScalar((i===4?1.53:.79)*mix(glove.scale.x,suit.scale.x,k));
   o.quaternion.copy(cam.quaternion);
   if(k>0&&k<1)fx.beam(a,o.position,colors[i],.064)
  }
 }
 function tag(id,text,p,c='#fbcc73'){
  const q=proj(p);tags.push({id,text,x:clamp(q.x,String(id).startsWith('elite')?.15:.099,String(id).startsWith('elite')?.85:.901),y:clamp(q.y,.19,.837),c})
 }
 function gate(i,x,y,z,r,k=1){
  const g=portals[i];g.p.visible=k>0;g.p.position.set(x,y,z);g.p.scale.setScalar(Math.max(.001,r*k));g.p.quaternion.copy(cam.quaternion);g.update(t);return g
 }
 function putRing(i,p,r,c){
  const g=markers[i];g.visible=true;g.position.copy(p);g.rotation.set(-pi/2,0,t*2);g.scale.setScalar(r);g.material.color.setHex(c)
 }
 const vanguard=[
  ['cap',0,0,1.46,0],['cat',-1.86,1.21,1.28,0],['thor',1.88,1.32,1.33,0],
  ['iron',-1.16,3,1.22,3.04],['web',1.53,3.05,1.22,3.16],
  ['doc',-3.7,3.41,1.23,.79],['hulk',3.69,2.84,1.46,0],['hawkeye',-2.54,4.28,1.12,0],
  ['wing',-4.97,5.77,1.08,4.21],['rhodes',4.55,5,1.11,3.72],
  ['quill',-.3,5.34,1.13,5.18],['tree',5.71,4.13,1.18,0],['drax',-5.83,4.16,1.28,0],
  ['wong',-7.23,4.97,1.16,0],['buck',7.48,4.86,1.23,0],['fox',1,4.62,.98,0]
 ];
 // Solve from the actual shoulder and elbow hinges, then meet the surface
 // of the victim at full extension. Do not advance the battle clock here.
 function drive(id,end,k){
  const actor=heroes[id],[arm,fore]=actor.arms[1];
  const wrist=actor.fist?actor.fist.position.clone():V(.39,-.17,.04);
  wrist.x*=-1;
  const dir=arm.parent.worldToLocal(end.clone()).sub(arm.position).normalize();
  const q=new T.Quaternion().setFromUnitVectors(fore.position.clone().normalize(),dir);
  arm.quaternion.slerp(q,k);
  const d=dir.applyQuaternion(q.invert());
  fore.quaternion.slerp(q.setFromUnitVectors(wrist.clone().normalize(),d),k);
  return fore.localToWorld(wrist)
 }
 function sparksAt(p,k,color,n=23){
  if(k<=0||k>=1)return;
  for(let i=0;i<n;i++){
   const r=i*2.4,a=(.21+.65*((i*17)%11)/11)*(1+2*k);
   const point=u=>plus(p,Math.cos(r)*u,Math.sin(r)*u-k*k*.94,.13+.18*Math.cos(i));
   fx.line(point(a*k),point(a*(k+.18)),.034*(1-k),i%4?color:0xfff4c2,1.88)
  }
 }
 let prevFilm;
 function showDuel(s,f){
  if(f!==prevFilm){fx.reset();prevFilm=f}
  for(const {f:flame} of world.fires)if(flame.parent.position.z>f.z-4)flame.parent.visible=false;
  for(const b of blast)b.age=5;
  world.rubble.visible=false;
  const a=f.age,c=f.x,z=f.z,bad=f.mode==='revenge',id=f.hero,heavy=id==='hulk',victim=bad?'cap':fighters[f.kind];
  const h=heroes[id],v=heroes[victim],big=victim==='siege',r=heavy?1.22:id==='tit'?1.43:1.57;
  const vr=bad?1.44:big?1.28:1.49;
  const draw=ease(a/.44),hit=ease((a-.4)/.31),follow=ease((a-.81)/.48);
  const push=ease((a-.827)/.36),shake=Math.sin(pi*push);
  const x=c+.83+(bad?.81:1.44)*push;
  const tap=bad?0:Math.sin(Math.PI*clamp((a-.19)/.35));
  const point=V(c+.83-(big?.56:.35),bad?1.95:big?2.14:2.19,z+.19);
  const sink=V(x+.1*tap,shake*(heavy?1.06:bad?.15:.44),z-.69*push);
  pose(victim,sink,vr,-1.16+.63*push,0,.16,.25);
  const body=v.chest||v.spine;
  body.rotation.x-=.29*tap+.67*push;
  body.rotation.y-=.31*tap+.77*shake;
  v.head.rotation.x-=.28*tap+.46*shake;
  v.arms[0][0].rotation.x-=bad?-.55:.36+push;
  v.arms[1][0].rotation.x-=.29+shake;
  v.legs[0][0].rotation.x-=.52*shake;
  const leap=id==='web'?1.67*Math.sin(Math.PI*clamp(a/.719)):id==='iron'?.89:0;
  const pos=V(c-2.32+.77*draw+.84*hit-.49*follow,leap*(1-hit),z);
  pose(id,pos,r,1.13,.32*(1-draw),0,.34*draw);
  h.chest.rotation.y+=.76*draw-(heavy?.69:1.15)*hit+.41*follow;
  h.chest.rotation.x+=.3*hit;
  h.head.rotation.y=-h.chest.rotation.y;
  h.legs[0][0].rotation.x+=.71*draw;
  h.legs[1][0].rotation.x-=.84*draw;
  h.legs[1][1].rotation.x+=.45*draw;
  h.arms[0][0].rotation.x=-1.36+.9*hit;
  if(id==='iron'){
   h.chest.rotation.x+=.91*(1-hit)+.18;
   for(const [leg] of h.legs)leg.rotation.x+=.75*(1-hit);
   for(const d of [-1,1])fx.beam(plus(pos,-.56,.49,d*.23),plus(pos,-1.98,.31,d*.23),ice,.058*(1-follow))
  }
  if(id==='web'){
   h.legs[1][0].rotation.x-=1.3*(1-hit);
   h.legs[1][1].rotation.x+=1.45*(1-hit);
   h.chest.rotation.x+=.3+.34*draw;
   h.arms[0][0].rotation.x-=1.26*(1-hit)
  }
  if(heavy){
   h.chest.rotation.x+=.55*draw-.72*hit;
   h.legs[1][0].rotation.x+=.38;
   h.legs[0][0].rotation.x-=.32;
   h.arms[0][0].rotation.x+=.45
  }
  h.arms[1][0].rotation.x=.61*draw;
  h.arms[1][1].rotation.x=-1.84*draw;
  const fist=drive(id,point,hit*(1-.77*follow));
  h.root.position.addScaledVector(point.clone().sub(fist),hit*(1-follow));
  if(heavy)h.root.position.y=Math.min(.02,h.root.position.y);
  if(bad||id==='cat')h.root.position.y-=.236*draw;
  if(id==='web'&&follow>0){
   const anchor=h.hip.getWorldPosition(V());
   h.root.rotation.x-=tau*follow;
   h.root.position.add(anchor.sub(h.hip.getWorldPosition(V())));
   h.root.position.y+=1.05*Math.sin(pi*follow);
   h.root.position.x-=.51*follow
  }
  if(a>.47&&a<.72){
   const end=plus(fist,0,.08,.2);
   fx.line(end,plus(end,-hit*.79,.23,0),.036,heavy?0xffc260:ice,1.3)
  }
  if(!bad){
   pose('cap',V(c-.48-1.19*a,0,z-2.32),1.39, .63,.34,1);
   const k=Math.sin(pi*clamp(a/.62));
   cap.shield.position.copy(cap.hand(0)).lerp(plus(point,0,-.03,-.12),k);
   cap.shield.rotation.set(1.06,a*12,.34);sparksAt(point,(a-.31)/.24,ice,13);
   if(id==='web'&&a<.64)for(let j=-1;j<=1;j++)fx.line(h.hand(),plus(point,0,j*.39,0),.023,0xc8efff);
  }else{
   cap.shield.position.copy(cap.hand(0));cap.shield.rotation.set(.42,-.92,.32)
  }
  cap.shield.visible=true;cap.shield.scale.setScalar(1.37);
  const color=bad?0xae58ff:id==='iron'?0x39caff:heavy?0xffab37:0x9fe9ff;
  beam.position.copy(plus(point,0,0,1.56));beam.intensity=3.2+17*Math.sin(pi*clamp((a-.692)/.24));beam.color.setHex(color);
  extra.position.set(c,3.8,z-1.8);extra.intensity=9;
  sparksAt(point,(a-.715)/.53,color,47);
  if(id==='cat'&&a>.57&&a<.97)for(let i=-1;i<=1;i++){
   const p=plus(point,0,i*.12,.14);
   fx.line(p,plus(p,-.72,.31+follow,.17),.031,0xde85ff)
  }
  if(a>.812&&a<1.14){
   const w=markers[9];w.visible=true;w.position.copy(point);w.rotation.set(.23,.9,a*4);
   w.material.color.setHex(color);w.scale.setScalar((a-.74)*8.8)
  }
 }
 function gather(s){
  if(s.line.film)return showDuel(s,s.line.film);
  const l=s.line,u=s.t,a=l.burst,h=a?u-a.at:10;
  const inBattle=u>6.25,run=ease((u-2.1)/.64),arrival=ease((u-4.78)/2.1);
  const smash=h<1.12?ease(h/.36)*(1-ease((h-.51)/.61)):0;
  const shield=u<l.guard,win=s.finish?2.42-s.finish:0;
  // Gate mouths lie behind the ranks, with smaller gates receding up the hill.
  for(let i=0;i<10;i++){
   const row=i<5?0:1,x=(i%5-2)*5.28+row*1.68;
   const k=ease((u-Math.abs(x)*.044-row*.48+.29)/1.05)*(1-ease((u-4.72-row*.4)/1.8));
   gate(i,x,3.16+row*4.57,24.8+row*7.36,row?3.29:2.95,k)
  }
  const startZ=l.z,active=l.foes.filter(o=>o.life>0);
  const nearest=x=>active.slice().sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
  vanes.forEach((o,i)=>{o.visible=true;o.rotation.y=(i?1:-1)*(.34+Math.sin(t*4)*.21);o.rotation.z=(i?1:-1)*(.25*Math.sin(t*2.55)-.14)});
  for(const [j,[id,side,depth,scale,alt]] of vanguard.entries()){
   const isCap=!j,fly=alt>0;
   const emerge=isCap?1:ease((u-.06-Math.abs(side)*.085)/1.64);
   if(!emerge)continue;
   const home=side+(isCap?l.x:l.x*(j<5?.46:.14));
   const b=nearest(home);
   let x=home,z=startZ+depth+6*(1-emerge),y=alt;
   const follow=isCap?1:j<5?.78:.34;
   let punch=0;
   if(inBattle&&!isCap){
    const stride=fly?.81:1.21;
    const beat=phase(u*stride+j*.731);
    punch=Math.pow(Math.sin(pi*beat),5);
    x+=Math.sin(t*1.82+j)*.67;
    if(b)x=mix(x,b.x+Math.sign(side)*1.48,punch*.43);
    z=mix(z,center(l,x)+(fly?-1:1.24)+depth*.29-punch*(fly?2.8:2.36),arrival)
   }
   if(fly)y+=.43*Math.sin(t*2.8+j)+.64*run;
   if(id==='web'&&inBattle)y+=1.41*Math.sin(t*3);
   if(inBattle&&id==='hulk')y+=2.62*Math.sin(pi*punch);
   if(a){
    z-=smash*follow*4.18;
    if(isCap){x=mix(mix(a.from,a.x,ease(h/.32)),l.x,ease((h-.51)/.59));y+=h<.38?Math.sin(pi*h/.38)*1.48:0}
   }
   z-=win*4.72;
   if(inBattle&&!isCap){
    // Clear the captain's silhouette when he crosses a heavy ally's column.
    const span=id==='hulk'?1.92:fly?1.22:1.31;
    const delta=x-l.x;
    const slide=ease(1-Math.abs(delta)/(span*1.49));
    if(Math.abs(delta)<span*1.49&&z>l.z-4.1){
     x+=slide*span*(side<0?-1:1);
     if(!fly&&Math.abs(x-l.x)<span)z=Math.min(z,l.z-2.34);
     if(fly)y+=slide*1.61
    }
   }
   const flank=l.flank?.hero===id&&u-l.flank.at<1.08;
   const order=l.order?.hero===id?l.order:flank?l.flank:null;
   const foe=order&&l.foes.find(o=>o.kind===order.kind);
   const melee=inBattle&&!fly&&!isCap&&!win&&['hulk','thor','cat','tree','drax','buck'].includes(id);
   if(foe){
    const age=u-order.at,k=ease(age/.47)*(1-ease((age-.59)/.56));
    x=mix(x,foe.x+(side<0?-1:1)*.67,k);
    z=mix(z,foe.z+(id==='iron'?4.51:1.38),k);
    y=mix(y,foe.kind==='sky'&&foe.web<u?3.15:fly?1.46:0,k)+Math.sin(k*pi)*(fly?1:2.6);
    punch=k
   }else if(melee){
    const beat=phase((u-6.25)*(.43+j*.006)+j*.315);
    const k=ease(beat/.45)*(1-ease((beat-.59)/.41)),kick=ease((beat-.47)/.38);
    x=mix(x,side*1.4,k);
    z=mix(z,center(l,x)+.9,k);
    const dest=V(x,1.45,center(l,x)-.65);
    y=Math.sin(k*pi)*(id==='hulk'?2.28:.61);
    punch=ease((beat-.23)/.23)*(1-ease((beat-.57)/.2));
    if(beat<.85)army.unit(x+.92*kick,Math.sin(kick*pi)*1.76,dest.z-3*kick,t*6,1.07*(1-kick),false,kick>0,kick>.1);
    sparksAt(dest,(beat-.46)/.2,fire,9)
   }
   const p=V(x,y,z),yaw=pi-(isCap?l.vx*.036:side*.036+.13*Math.sin(j+t*2));
   const gait=(fly?.14:run)*(isCap?shield?.09:1:1-punch*.83);
   const cast=isCap?.21+.73*smash:fly?.68:punch;
   let hand=pose(id,p,scale*(.36+.64*emerge),yaw,gait,cast,isCap?(shield?1:.35):0,id==='thor'?.48*(1-run):0);
   if(foe&&punch>.51){
    const dest=V(foe.x,foe.kind==='sky'&&foe.web<u?4.5:1.9,foe.z);
    if(id==='web')for(let m=-1;m<=1;m++)fx.line(hand,plus(dest,m*.56,m*.45,0),.056,0xacecff);
    if(id==='iron'){
     fx.beam(hand,cap.shield.position,ice,.094);
     fx.beam(cap.shield.position,dest,ice,.167)
    }
    if(id==='hulk'||id==='cat')drive(id,dest,punch);
    if(id==='thor')fx.bolt(plus(hand,0,10,1),dest,ice,.089,4);
    sparksAt(dest,(u-order.at-.48)/.38,ice)
   }else if(melee&&punch>.03&&id!=='thor')drive(id,V(x,1.52,center(l,x)-.65),punch);
   if(id==='thor'){
    axe.visible=true;axe.position.copy(hand);axe.rotation.set(.26,yaw,1.09-.39*punch)
   }
   if(isCap){
    cap.spine.rotation.x+=.24*run+.4*smash;
    const [upper,elbow]=cap.arms[1];
    upper.rotation.x=-.5-(1-run)*2.4-Math.sin(t*15)*.33*run-smash*1.31;
    elbow.rotation.x=-.73;
    cap.shield.visible=true;cap.shield.position.copy(cap.hand(0));
    cap.shield.rotation.set(-.12,yaw+(shield?0:1.03-run*.41),-.14);cap.shield.scale.setScalar(1.54);
    hammer.visible=true;hammer.position.copy(cap.hand(1));hammer.position.y+=.18;hammer.rotation.set(.23,.39,smash*1.38-.7);
    beam.position.copy(hammer.position);beam.intensity=5+9*l.charge;
    if((u<2.23||l.charge>.72||smash>.3))fx.bolt(plus(hammer.position,1.62,9,-2),hammer.position,ice,.066,3);
    if(l.sweep&&u-l.sweep.at<.82&&!shield){
     const f=(u-l.sweep.at)/.82,k=Math.sin(f*pi);
     const to=V(l.sweep.to,1.66,center(l,l.sweep.to)-1.64);
     cap.shield.position.lerp(to,k);cap.shield.position.y+=k*.85;
     cap.shield.rotation.set(1.12,f*21,.16);
     fx.beam(plus(cap.shield.position,-.81*l.sweep.dir,.02,.41),cap.shield.position,0xfad576,.051)
    }
    if(shield){
     for(let i=0;i<2;i++){
      const w=markers[10+i];w.visible=true;w.position.copy(plus(p,0,1.41,-.91));w.rotation.set(-.39,0,t*(i?3:-3));
      w.material.color.setHex(i?0x80ffff:0x256dff);w.scale.setScalar(2.21+i*.36)
     }
    }
    if(smash>.16)fx.beam(plus(p,0,1.03,.22),V(a.from,1.46,startZ),ice,.146);
    if(inBattle&&!win){
     const r=1.34+l.charge*.51;
     fx.line(plus(p,-.61,.09,.74),plus(p,0,.16,1.13),.096,0xffca3e,1,1);
     fx.line(plus(p,.61,.09,.74),plus(p,0,.16,1.13),.096,0xffca3e,1,1);
     putRing(15,plus(p,0,.2,0),r,shield?0x3ebdff:0xffce48)
    }
   }else if(id==='web'){
    fx.line(hand,plus(p,3*Math.cos(t*2.2),9,-5),.05,0xdbf2ff);
    crew.web.root.rotation.z=.65*Math.cos(t*2.2)
   }
   if(id==='doc'||id==='wong'){
    const w=markers[id==='doc'?12:13];w.visible=true;w.position.copy(hand);w.quaternion.copy(cam.quaternion);
    w.rotation.z=t*3;w.scale.setScalar(1.1+.58*punch);w.material.color.setHex(0xffa31c)
   }
   if(!isCap&&inBattle&&b){
    const dest=V(b.x,b.kind==='sky'?4:1.54,b.z);
    if(id==='web'&&b.kind==='sky')fx.line(hand,dest,.049,0xe2f1ff);
    if((fly||id==='fox'||id==='hawkeye')&&phase(u*1.13+j*.361)<.18){
     fx.beam(hand,dest,id==='web'?0xeaeafa:id==='iron'?ice:0xff9633,.046)
    }
    if(smash>.39&&id==='thor')fx.bolt(hand,V(a.x,.75,center(l,a.x)),ice,.116,4);
    if(id==='hulk'&&punch>.83)putRing(14,plus(p,0,.12,0),2.7,0xb1ff4f)
   }
  }
  if(u>3.7){
   if(!l.final){
    const p=V(1.8*Math.cos(t*.49),0,-11.2);
    pose('tit',p,2.19,0,.18,.1);
   }
   for(const [i,b] of l.foes.entries()){
    if(!b.life)continue;
    const danger=b.lock!=null,air=b.kind==='sky',king=b.kind==='king',web=b.web>u;
    const recoil=Math.sin(pi*clamp((u-b.hit)/.46)),strike=Math.sin(pi*clamp((u-b.attack)/.67));
    const z=b.z-Math.max(0,contact-u)*5.16-recoil*.71,y=(air&&!web?3.03+Math.sin(t*3)*.54:0);
    const x=mix(b.x,l.x,strike*.8),r=king?1.95:b.kind==='tower'?1.59:1.51;
    const id=fighters[b.kind],actor=heroes[id],head=V(x,y+r*actor.h*.74,z);
    pose(id,V(x,y,z),r,Math.atan2(l.x-x,Math.max(3,l.z-z))*.71,web?0:.38,strike||danger*.41,web?.74:.07);
    actor.chest.rotation.x-=.48*recoil;
    if(danger)actor.arms[0][0].rotation.x-=1.67*ease(1-(b.next-u)/2.06);
    if(b.kind==='tower'&&u>b.stagger){
     const q=markers[8];q.visible=true;q.position.copy(plus(head,0,-.31,.95));q.rotation.set(-.41,0,t);q.scale.setScalar(2.11);q.material.color.setHex(0xfb5533)
    }
    if(web)for(let m=0;m<9;m++){
     const a=m*.69;
     fx.line(plus(head,Math.cos(a),Math.sin(a)-.63,.33),plus(head,-.85*Math.cos(a),-.62*Math.sin(a)-.59,.54),.042,0xd2faff)
    }
    if(u<6.6||s.finish)continue;
    const purple=king;
    if(danger){
     const rem=b.next-u,d=V(b.lock,.15,center(l,b.lock)+1.8);
     putRing(i,d,king?dodgeWidth:2.38,purple?0xae19ff:0xff1b07);
     putRing(i+4,d,.22+rem*1.21,purple?0xe877ff:0xff8326);
     fx.beam(actor.hand(),d,purple?0xb342ff:0xff3816,.05);
     if(rem<.61)fx.bolt(head,d,purple?0xd55fff:0xff250c,.073,2)
    }
    const chosen=l.locked===b.kind;
    if(chosen)putRing(22,V(b.x,.23,b.z),2.2,0x53ffff);
    const state=king?(danger?(b.move==='grab'?'Grab':'Slam'):b.stagger>u?'Stunned':'Thanos'):chosen?'Team up':titles[b.kind];
    tag('elite'+i,state+' '+Math.ceil(100*b.life/b.max)+'%',plus(head,0,r*.76,0),chosen?'#70ffff':danger?purple?'#ec9aff':'#ff805a':'#ffcf80')
   }
  }
  if(u>6.36){
   for(let j=0;j<29;j++){
    const x=(j-14)*1.14,age=phase(u*1.86+j*4.531),z=center(l,x),src=V(x,.78,z);
    for(let d=0;d<4;d++){
     const p=plus(src,Math.sin(d*4+j)*age*1.64,(2.9+d*.64)*age-3.2*age*age,Math.cos(j+2*d)*age*1.3);
     fx.line(p,plus(p,.04,.13,.08),.047*(1-age),d?0xff8123:ice,1.7)
    }
   }
  }
  for(const w of l.waves)if(u-w.at<.31&&w.kind!=='front')fx.bolt(V(w.x-1,15,w.z-3),V(w.x,.38,w.z),ice,.152,4);
 }
  function rain(s){
  const q=s.shield,age=s.finish?3.76-s.finish:0,fall=ease((age-.42)/3.24);
  const ship=world.ship;
  ship.position.set(0,10.82+Math.sin(t*.92)*.32-fall*12,-26+5*fall);
  ship.rotation.z=.03*Math.sin(t)+s.reflected*.023+.67*fall;
  ship.scale.setScalar(.59);
  const p=V(q.x,.74,q.z);
  const h=pose('doc',V(.04,0,3.97),1.36,pi-Math.atan2(q.x,4-q.z),0,.67+.21*Math.sin(t*4));
  fx.beam(h,p,0xffad26,.061);
  for(let j=0;j<3;j++){
   putRing(2+j,p,2.39-j*.46,j===1?0xff9031:0xffcd52);
   markers[2+j].rotation.z=t*(j%2?-2:2)
  }
  for(let j=0;j<28;j++){
   const a=j*2.4+t,dx=Math.cos(a),dz=Math.sin(a);
   fx.line(plus(p,dx*2,0,dz*2),plus(p,dx*1.97,.24+.21*Math.sin(t*5+j),dz*1.97),.048,0xffae2f)
  }
  for(const a of s.shells){
   const d=a.at-s.t,src=V(5.46*a.side,9.72,-23.8),dest=V(a.x,.76,a.z);
   if(d>0){
    const inside=Math.hypot(a.x-q.x,(a.z-q.z)*.85)<2.12;
    putRing(0,dest,1.25,inside?0x7cfff4:0xff2916);
    fx.line(src,dest,.128,inside?ice:0xff2815,1,1);
    const f=clamp(1-d/2.7),l=src.clone().lerp(dest,f);
    fx.beam(l,src.clone().lerp(dest,Math.max(0,f-.25)),0xff340d,.196);
    for(let j=0;j<4;j++){
     const x=Math.cos(t*8+j*pi/2),z=Math.sin(t*8+j*pi/2);
     fx.line(plus(l,x*.32,0,z*.32),plus(l,x*.21,1,z*.21-3),.144,0xff5024);
    }
   }else if(a.reflected&&d>-.95){
    const out=V(-a.side*4.6,4,-10);
    const gateOut=gate(0,out.x,out.y,out.z,1.84*Math.sin(-d*pi/.95)**.5);
    fx.beam(dest,out,0xffca48,.126);fx.bolt(out,src,0xff9a19,.171,3);
    if(d<-.18&&!a.impact){a.impact=true;burst(src,fire,2.78,true)}
   }
  }
  if(age>.47){
   const n=Math.floor(age*7);
   if(s.rip!==n){
    s.rip=n;burst(plus(ship.position,Math.sin(n*4.5)*7,-.9,2),fire,1.24+n%3*.4,true)
   }
   for(let j=0;j<82;j++){
    const u=(age*.68+j*.193)%1;
    army.part(Math.sin(j*5.29)*(6+u*9),10-11*u*u,-20+u*14,.2,.4,.52,t*j,u,j,j%3?0x382937:0xff7331)
   }
  }
 }

 const vanes=[-1,1].map(d=>{
  const o=group(crew.wing.root,d*.16,1.37,-.14);
  for(let j=0;j<10;j++){
   const a=.64-.095*j,l=1.81-.095*j;
   const m=group(o,d*j*.046,-.033*j,0);
   m.rotation.z=a*d;
   box(m,paint(j%3?0x435565:0x91a0ac,.81,.28),d*l*.5,0,0,l,.135,.084,.026);
   box(m,paint(0xad1825,.71,.31),d*l*.72,.042,-.051,l*.37,.055,.022);
   box(m,light(0x89d5ed),d*l*.92,.056,-.066,.112,.026,.031)
  }
  batch(o);return o
 });
 function relay(s){
  const r=s.swing,x=r.x,y=r.y,z=0;
  runway.draw(s,t,fx);
  const a=r.rope,low=y<1.22&&!a,fly=crew.web,spin=r.roll/.63;
  beam.position.set(x+1,y+1,2);beam.intensity=7;
  const p=V(x,y-.87,0);
  pose('web',p,1.14,pi-.045*r.vx,low?1:.08,0,low?0:.12);
  const hip=fly.hip.getWorldPosition(V());
  if(!low){
   fly.root.rotation.z=-.061*r.vx;
   fly.root.rotation.x=.36-.051*r.vy+spin*tau;
   fly.legs[0][0].rotation.x=-1.07;fly.legs[0][1].rotation.x=1.39;
   fly.legs[1][0].rotation.x=.31;fly.legs[1][1].rotation.x=.61;
   fly.root.position.add(hip.sub(fly.hip.getWorldPosition(V())));
   fly.arms[1][0].rotation.x=-1.21;fly.arms[0][0].rotation.x=-1.12;
  }
  const reach=a?.side===1?1:0;
  if(a){
   const wrist=fly.arms[reach];
   wrist[0].rotation.set(-2.56,.04,a.side*.62);
   wrist[1].rotation.set(-.16,0,0);
   const end=V(a.x,a.y,s.dist-a.at);
   const strand=wrist[1].localToWorld(V(reach?-.17:.17,-.21,.014));
   for(const d of [-1,0,1])fx.line(strand,plus(end,.075*d,.16*d,.03),.024,0xcceeff,1.72);
   for(let j=0;j<6;j++)fx.line(end,plus(end,0,Math.cos(j*1.047)*.64,Math.sin(j*1.047)*.73),.045,0xedffff)
  }
  const carry=fly.arms[1-reach][1].localToWorld(V(reach?.17:-.17,-.28,.04));
  glove.visible=true;glove.position.copy(carry);glove.rotation.set(.27,0,reach?.48:-.48);glove.scale.setScalar(.53);
  extra.position.copy(plus(carry,0,.16,.41));extra.intensity=2;
  if(spin)for(const d of [-1,1])fx.beam(V(x+d*.51,y,z+.34),V(x+d*.9,y-.31,z+spin*4.06),ice,.036);
  if(s.t-r.hit<.44)sparksAt(V(x,y,1),(s.t-r.hit)/.44,0xff5500,46);
  const dest=s.dist-468;
  if(dest>-53){
   gate(0,0,4.5,dest-2.4,5);pose('tit',V(0,0,dest-1),2.08,0,.5,1);
   if(s.finish)fx.bolt(V(0,3,dest),carry,0xbb44ff,.14,4)
  }
  const air=V(4.6*Math.sin(t*.51),6+.84*Math.cos(t*2),-14-2*Math.cos(t));
  vanes.forEach((o,i)=>{o.visible=true;o.rotation.y=i?.27:-.27;o.rotation.z=.28*Math.sin(t*2)});
  const hand=pose('wing',air,.91,pi-.43*Math.cos(t*.51),.11,.68);
  crew.wing.root.rotation.x=.83;
  const ground=V(-3.69*Math.sin(t*.7),.04,-8.3+Math.sin(t));
  const next=r.obstacles.find(o=>!o.done);
  if(next){
   const near=ease(1-Math.abs(next.at-s.dist-8)/7);
   if(next.type==='low')ground.y+=near*4.25;
   if(next.type==='left'||next.type==='right')ground.x=mix(ground.x,next.type==='left'?3:-3,near)
  }
  pose('cat',ground,1.1,pi,1);
  if(s.t-r.assist<.29)fx.beam(hand,V(0,4,s.dist-r.obstacles.findLast(o=>o.destroyed).at),ice,.24);
  if(s.dist>305){
   for(let i=0;i<9;i++){
    const v=(s.dist+i*5.113)%42;
    const x=(i%2?1:-1)*(4.9+.61*Math.sin(i+t*2));
    army.unit(x,2+i%4,-41+v,t*15+i,1.17,false,false,true);
    fx.beam(V(x,2+i%4,-41+v),V(x,2+i%4,-45+v),0xff4218,.076)
   }
  }
  for(const [j,q] of r.obstacles.entries()){
   const distance=q.at-s.dist;
   if(distance<3||distance>29||q.type!=='jet'||q.done)continue;
   fx.beam(hand,V(0,4.25,-distance),ice,.068)
  }
 }
 function finale(s){
  const k=ease((s.t-.87)/.77),f=s.finish?2.02+4.44-s.finish:1.03*k;
  const drift=Math.sin(t*1.5),pull=s.aim?.charge||0;
  const th=V(.89,.08,-.72),tony=V(-.86,.08,1.34);
  const fist=pose('tit',th,1.48,-.77,0,.59+.22*drift,.06);
  const palm=pose('iron',tony,1.16,f?mix(2.27,.41,k):2.25,0,f?.91:.69+.23*Math.sin(t*2),ease((f-2)/1.2)*.88);
  glove.visible=s.t<1.45;glove.position.copy(fist);glove.rotation.set(-.31,-.36,-.66+.17*drift);
  glove.scale.setScalar(.53);
  suit.visible=true;suit.position.copy(palm);suit.rotation.set(-.16+.42*s.pinch,.23-.39*s.pinch,.26-.44*ease((f-2.05)/.22));suit.scale.setScalar(.327+.14*k);snapPose(s.finish?f:.36+1.38*s.pinch);
  if(f>0){
   const h=crew.iron;
   h.jets.forEach(p=>p.visible=false);
   h.arms[0][0].rotation.x=-1.12-.43*k+.85*ease((f-2.31)/1.88);
   h.hip.position.y-=.195*ease((f-2.31)/1.88);
   h.arms[0][1].rotation.x=-.79;
   h.head.rotation.x=.36*ease((f-2.52)/2);
   suit.position.copy(h.hand());suit.position.y+=.06;
   if(f<2.18&&s.pinch>.08)for(let j=0;j<6;j++){
    const q=plus(tony,Math.cos(j*1.047)*.44,1.59+Math.sin(j*1.047)*.31,.17);
    fx.bolt(q,suit.position,colors[j],.021,0)
   }
  }else crew.iron.jets.forEach(p=>p.visible=false)
  beam.position.copy(fist);beam.color.setHex(0xbf56ff);beam.intensity=5+11*clamp(s.surge-3);
  extra.position.copy(palm);extra.intensity=2+s.sucked*.63;
  if(!s.finish){
   if(s.t<1.4)fx.bolt(fist,palm,colors[s.sucked%6],.052,3);
   if(s.t>1.28){
    const p=suit.position;
    extra.position.copy(plus(p,0,.4,.5));extra.intensity=1.6+7*s.pinch;
    if(s.pinch>.84)for(let j=0;j<6;j++)fx.bolt(plus(p,Math.cos(t*2+j)*.59,Math.sin(t*2+j)*.68,.13),p,colors[j],.026,2)
   }
  }else{
   if(f>2.19&&lastSnap!==s){lastSnap=s;fx.hit(palm,.92,0xffe5bc,true)}
   if(f>2.1){
    const part=clamp((f-2.1)/3.75);
    dissolve.value=part*1.01;
    for(let j=0;j<3;j++)putRing(2+j,V(-.3,.2,-1),.4+part*(31+9*j),j===1?0xff8542:0xffdd8e);
    for(let j=0;j<580;j++){
     const a=j*4.15,spread=part*(1+j%13);
     army.part(.77+Math.sin(a)*(.42+spread*.44)+spread*.42,3.38*(j%31)/31+spread*.5,Math.cos(a)*(.51+spread)-1,.043,.067,.048,a,t,a,j%7?0x352337:0xffab62)
    }
   }
  }
 }
 let lastSnap;
 const flight=Array.from({length:6},(_,i)=>jewel(scene,i));
 const ether=Array.from({length:3},()=>jewel(scene,3));
 const routes=[['New York',-2.69,4.08],['Asgard',0,5.87],['Vormir',2.69,4.08]];
 const place=(q,i)=>V(q[1],q[2],-3.31);
 function prologue(s){
  const a=s.trip,rev=s.revive;
  if(!a&&!rev){
   for(const [i,q] of routes.entries()){
    const p=place(q,i),done=!!(s.found&[7,8,48][i]);
    const size=done?.54:1.28+.058*Math.sin(t*3+i*2);
    gate(i,p.x,p.y,p.z,size);
    tag(i,done?'Secured':q[0],plus(p,0,-size-.26,.25),done?'#93ffd3':'#ffe095')
   }
   const pos=V(-1.46,.13,1.74);
   const wrist=pose('cap',pos,1.39,.39,0,.02,.59);
   cap.shield.visible=true;cap.shield.position.copy(wrist);cap.shield.rotation.set(.04,.47,-.34);cap.shield.scale.setScalar(1.45);
   pose('iron',V(.98,.47+.13*Math.sin(t*3),1.13),1.36,-.32,.14,.14);
   pose('thor',V(-.06,.11,-.25),1.18,.23,0,.12);
   for(let j=0;j<6;j++)if(s.found&(1<<j)){
    const g=stones[j];g.visible=true;g.position.set(Math.sin(j*1.047+t)*1.05,1.04,.33+Math.cos(j*1.047+t)*1.15);
    g.scale.setScalar(1.36);g.quaternion.copy(cam.quaternion)
   }
   beam.position.set(-2,2,2);beam.intensity=10;
   extra.position.set(1,3,2);extra.intensity=8;
   return
  }
  if(rev){
   const k=ease(rev/1.06);
   const hand=pose('hulk',V(0,.15,.35),1.35,-.19,0,k*.92,.24,k*.24);
   glove.visible=true;glove.position.copy(hand);glove.scale.setScalar(.68);glove.rotation.set(-.33,.32,.35);placeStones(s);
   for(let j=0;j<6;j++){
    const p=V(Math.sin(j*1.047+t)*3.4,2.38+Math.cos(j*1.047+t)*1.76,.66);
    if(rev<1.16)fx.bolt(p,hand,colors[j],.039,1)
   }
   if(rev>1.16)for(let i=0;i<6;i++)putRing(i,V(0,.39+i*.18,0),(rev-1.16)*(7+i*2),colors[i]);
   return
  }
  const j=a.i,u=a.age,k=ease(u/.88);
  const flyPoint=b=>V(b.x,b.y,1);
  let hand,shield,f=0;
  if(j===0){
   const shot=a.throw,age=shot?u-shot.at:9;
   const p=V(-1.13,.07,-3.3+k*4.42);
   const wrist=pose('cap',p,1.34,.61,1-k,.18+.58*Math.sin(pi*clamp(age/.79)),.24);
   cap.shield.visible=true;
   cap.shield.position.copy(wrist);cap.shield.rotation.set(0,.64,0);cap.shield.scale.setScalar(1.34);
   hand=pose('iron',V(1.01,.59+(1-k)*2.71,.4),1.31,-.42,.16,.81);
   if(shot){
    const contacts=shot.chain.map(n=>flyPoint(a.items[n]));
    if(!contacts.length)contacts.push(flyPoint(shot.target));
    const out=.23,home=out+.168*(contacts.length-1);
    const at=time=>{
     if(time<out)return wrist.clone().lerp(contacts[0],clamp(time/out));
     if(time>=home)return contacts.at(-1).clone().lerp(wrist,ease((time-home)/.29));
     const n=(time-out)/.168,i=Math.floor(n);
     return contacts[i].clone().lerp(contacts[i+1],n-i)
    };
    shield=at(age);cap.shield.position.copy(shield);
    cap.shield.rotation.set(.38+.32*Math.sin(age*9),.22*Math.cos(age*7),age*21);
    cap.shield.scale.setScalar(1.21);
    for(let n=0;n<7;n++)fx.line(at(age-.023*n),at(age-.023*n-.024),.083-.009*n,n%2?0x51caff:0xffc05d,1.52)
   }else if(s.aim){
    cap.spine.rotation.y+=s.aim.pos.x*.19;
    cap.shield.position.copy(cap.hand(0));beam.position.copy(cap.shield.position);beam.intensity=5
   }
  }else if(j===1){
   hand=pose('thor',V(0,.04,.2),1.65,-.32,.05,.17,.1,k*.81);
   for(let i=0;i<3;i++)fx.bolt(plus(hand,Math.sin(i*3+t),8,-3),hand,ice,.042,2);
   if(s.aim&&!a.done)fx.bolt(hand,flyPoint(s.aim.pos),ice,.084,4);
   if(a.done!=null){
    const p=stones[3];p.visible=true;p.quaternion.copy(cam.quaternion);
    p.scale.setScalar(1.92*ease((u-a.done)/.26));
    p.position.set(.78+Math.cos(t)*.18,2.48+.21*Math.sin(t*2),.59);
    fx.beam(hand,p.position,colors[3],.042)
   }
  }else{
   const age=a.cliff?u-a.cliff:-1;
   f=ease((age-.22)/1.12);
   const q=V(-.96-f*1.14,.07-f*7,-.19-2.29*f);
   const bow=pose('hawkeye',V(.91,.08,.51),1.47,-1.16+.73*f,0,.75*(1-f),f*.86);
   if(age<0){
    hand=pose('rhodes',V(-1+.17*Math.sin(t*1.96),.91+Math.sin(u*1.38)*.31,-.48),1.27,.21,.17,.58);
    const b=a.items[0];
    crew.rhodes.chest.rotation.y+=.23*b.x;
    hand=crew.rhodes.hand();
    if(b.hit==null){
     for(let d=-1;d<=1;d+=2){
      const end=flyPoint(b);
      fx.beam(hand,hand.clone().lerp(plus(end,.15*d,0,0),s.aim?.98:.34),0xc094fc,.048)
     }
    }
   }else{
    pose('widow',q,1.43,1.04-f*2,.12,.56*(1-f),0,.12);heroes.widow.root.rotation.z=.6*f;
    hand=bow;
    if(f>.55){
     const p=stones[5];p.visible=true;p.quaternion.copy(cam.quaternion);
     const v=ease((f-.55)/.45);p.scale.setScalar(v*1.79);
     p.position.copy(V(-1,-1,-2)).lerp(plus(bow,0,.58,.31),v);
     fx.beam(bow,p.position,colors[5],.044)
    }
   }
  }
  extra.position.copy(plus(hand,0,.39,1.1));extra.intensity=7;
  for(const b of a.items){
   const p=j===1?ether[b.k]:stones[b.id],elapsed=b.hit==null?-1:u-b.hit;
   if(elapsed>.46)continue;
   const pos=flyPoint(b),v=ease(elapsed/.44);
   p.visible=true;p.position.copy(pos);p.quaternion.copy(cam.quaternion);
   if(elapsed>=0){
    const dest=j===1?V(.78+Math.cos(t)*.18,2.48+.21*Math.sin(t*2),.59):hand;
    p.position.lerp(dest,v);p.position.y+=Math.sin(v*pi)*.71;
    if(j===1)fx.bolt(hand,pos,ice,.083,3);
    else fx.beam(hand,p.position,colors[b.id],.039);
    sparksAt(pos,elapsed/.44,colors[b.id],21)
   }
   p.scale.setScalar((j===1?1.53:j===2?2.26:1.92)*(1-.88*v)*(1+.06*Math.sin(t*5+b.k)));
   p.rotation.z=t*1.39;
   if(j===1&&elapsed<0){
    for(let m=1;m<=11;m++){
     const w=t*3.8+m*.31+b.k*1.9;
     fx.line(plus(pos,-m*.036,.16*Math.sin(w),0),plus(pos,-(m+1)*.036,.16*Math.sin(w+.31),0),.094-.007*m,0xff2044,1.5)
    }
   }
  }
  // Carry each stone from the hero's catch point into its own coloured slot.
  for(let id=0;id<6;id++){
   const dt=s.t-s.pickups[id];
   if(!(dt>=.33&&dt<.705))continue;
   const g=flight[id],k=ease((dt-.33)/.375),start=hand.clone();
   if(id===3||id===5){
    start.copy(stones[id].position);stones[id].visible=false
   }
   const end=V((id-2.5)*.22,-.63,.966).unproject(cam);
   g.visible=true;g.position.copy(start).lerp(end,k);g.position.y+=Math.sin(pi*k)*.45;
   g.quaternion.copy(cam.quaternion);g.scale.setScalar(1.26-k*.69);
   fx.beam(start,g.position,colors[id],.031*(1-k))
  }
 }
 function farewell(s){
  const k=ease(s.handOver/1.42);
  const q=pose('cap',V(-.95,.15,.41),1.14,.99,0,.44+.56*k,.1);
  const p=pose('wing',V(.91,.12,.32),1.09,-1.03,0,.32+.52*k);
  const frac=s.aim?clamp((s.aim.u-.22)*1.78):s.handOver?mix(.82,1,k):0;
  cap.shield.visible=true;cap.shield.scale.setScalar(1.68);
  cap.shield.position.copy(q).lerp(p,frac);cap.shield.position.x=mix(-.76,.79,frac);cap.shield.position.y=1.23+Math.sin(pi*frac)*.22;cap.shield.position.z=1.03;
  cap.shield.rotation.set(.12,-.32+.67*frac,-.12);
  for(let i=0;i<6;i++)if(s.t<2.7){
   const o=stones[i],u=ease((s.t-i*.15)/1.73);
   o.visible=u<1;o.scale.setScalar(1.34);
   o.position.set(Math.sin(i*1.047)*(1+u*3.42),1.69+u*4.76+Math.cos(i*1.047),1-u*9);
   fx.line(o.position,plus(o.position,0,-.84,.7),.085,colors[i],1,0)
  }
 }
 function frame(s,now,dt){
  runway.root.visible=false;t=now;tags=[];dissolve.value=-1;beam.color.setHex(ice);world.update(t,s.dist);camera(s,dt);last=t;
  crew.iron.jets.forEach(p=>p.visible=true);
  for(const h of Object.values(heroes)){h.root.visible=false;if(h.shade)h.shade.visible=false}
  axe.visible=hammer.visible=cap.shield.visible=false;heroes.thor.root.children.at(-1).visible=s.stage!==1;beam.intensity=extra.intensity=0;
  for(const g of portals)g.p.visible=false;
  glove.visible=suit.visible=sigil.visible=false;
  markers.forEach(o=>o.visible=false);
  vanes.forEach(o=>o.visible=false);
  const main=s.stage<4||s.stage===6;
  world.ship.scale.setScalar(1);world.ship.position.z=-43;world.ship.position.x=1;
  epoch(s.stage===5?(s.trip?s.trip.i+1:0):s.stage===4?4:-1,t);world.visible(main);
  if(s.stage===2){
   world.ship.visible=s.dist>119&&s.dist<360;
   world.ship.position.z=-74+(s.dist-119)*.36;
   world.ship.position.y=20+Math.cos(t);
  }else if(s.stage===3)world.ship.visible=false;
  world.rubble.scale.x=s.stage===1?1.96:s.stage===2?1.37:1;
  world.city.scale.x=s.stage===1?1.51:1;
  if(s.stage===1)world.land.position.z=-11;
  stones.forEach(o=>o.visible=false);ether.forEach(o=>o.visible=false);flight.forEach(o=>o.visible=false);
  army.begin();march(s);if(main&&s.stage!==1&&s.stage!==2)army.draw(t,s.dist,s.stage===3&&s.finish?clamp((4.35-s.finish)/2.8):0);
  for(const o of s.foes){
   const k=o.dead?(s.t-o.dead):0,r=o.kind==='giant'?1.7:o.kind==='guard'?1.35:1;
   const x=o.x+(o.dx||0)*k,y=o.y+(o.dead?7*k-9*k*k:0),z=o.z-k*5;
   army.unit(x,y,z,t*9+o.id,r*(1-clamp(k)),false,o.hurt>0,o.kind==='air');
   if(!o.dead){
    const q=V(x,y+1.17*r,z);
    fx.line(plus(q,-.16,0,.22),plus(q,.16,0,.22),.115,0xff360e,1.32);
    if(z> -5)fx.line(plus(q,0,-1,.07),plus(q,0,-1,1.47),.24,0xff4c23,.78,0)
   }
  }
  target.visible=!!s.aim&&s.stage===0;
  if(s.aim){const a=s.aim;target.position.set(a.x,.11,a.z);target.rotation.set(-pi/2,0,t*3);target.scale.setScalar(1.85+3*clamp(a.charge))}
  if(s.stage===0)thunder(s);
  if(!s.line?.film)prevFilm=null;
  if(s.stage===1)gather(s);
  if(s.stage===6)rain(s);
  if(s.stage===2){
   for(const {f} of world.fires)f.parent.visible=false;
   relay(s)
  }
  if(s.stage===3)finale(s);
  if(main)placeStones(s);
  if(s.stage===5)prologue(s);
  if(s.stage===4)farewell(s);
  for(const o of blast){
   if(!(o.root.visible=o.age<1))continue;
   o.age+=dt*1.27;o.root.material.uniforms.age.value=o.age;o.root.scale.setScalar(o.k*(.3+Math.sin(o.age*2.36)))
  }
  army.end();fx.end(dt,main||s.stage===5);ren.render(scene,cam);return tags
 }
 return {frame,hit,aim,gem:b=>proj(V(b.x,b.y,1)),project:b=>proj(V(b.x,.78,b.z))}
}
