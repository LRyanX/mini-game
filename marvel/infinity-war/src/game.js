import {profile,state,attack} from './tactics.js?en01';
import {price} from './melee.js?en01';
import {spectacle} from './spectacle.js?en01';

import * as T from 'three';
import {V,limit,sat,Battle,P,S,R,T as TIME,M,O,gems,names,maps} from './battle.js?en01';
import {group,add,orb,glow,light} from './art.js?g02';
import {ensemble} from './ensemble.js?brawl01';
import {weather,shock} from './storm.js';
import {world} from './world.js?en01';
import {fireball} from './blast.js';
import {wake,sound,music,mute} from './audio.js?brawl01';

const $=q=>document.querySelector(q),el=q=>document.createElement(q),canvas=$('#screen'),overlay=$('#overlay'),sheet=$('#sheet');
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.12,90),fx=weather(scene,cam);
const magic=spectacle(scene,cam,fx);
const query=new URLSearchParams(location.search),initial=limit(parseInt(query.get('arena'))||0,0,3);
let renderer,H,stage,s,free=query.get('free')==='1',w=1,h=1,input=null,clock=0,elapsed=0,last=0,pending=true,endTime=0,finale=0,allCombos=new Set(),slow=0,notice=0;
const controls=['Slam','Pull','Freeze','Rewind','Turn','Drain'];
const portals=[0,1].map(()=>{const root=group(scene);const rings=[0,1,2].map(()=>shock(root,0x2caeff));glow(root,0x0077ff,0,0,0,3.3,.67);return {root,rings}});
const vortex=group(scene),vortexRings=Array.from({length:5},()=>shock(vortex,0xff83dc));
orb(vortex,light(0x150326),0,0,0,.54);
const warning=shock(scene,0xff3720),mark=shock(scene,0xffda8a),halo=shock(scene,0xffd173),flares=[],flames=[];
for(let j=0;j<22;j++)flares.push({mesh:shock(scene,0xffffff),age:3});
for(let j=0;j<4;j++)flames.push({mesh:fireball(scene),age:3});
const actors=new Map();
const sun=add(scene,new T.DirectionalLight(0xffe8cd,2.45),-5,11,5);
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.4,far:35});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.032;
add(scene,new T.HemisphereLight(0xffecff,0xc09dd5,1.37));add(scene,new T.DirectionalLight(0x89baff,2.64),3,5,-7);
function resize(){
 const r=canvas.getBoundingClientRect();w=r.width;h=r.height;cam.aspect=w/h;
 cam.fov=2*Math.atan(Math.max(.328/cam.aspect,.605))*180/Math.PI;cam.updateProjectionMatrix();renderer.setSize(w,h,false)
}
let kick=0,range=0,trail=[];
const anchor=V();
function camera(dt){
 // Frame the whole formation in a stable street view. The combatants' feet and
 // heads, rather than the current punch, determine how far to pull back.
 const v=s.me.p,crew=[s.me,...s.opponents()];
 const pitch=.47+(s.stage===1?.065:0),yaw=.22;
 const back=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 const right=V(Math.cos(yaw),0,-Math.sin(yaw)),up=back.clone().cross(right);
 const points=[];
 for(const b of crew){
  points.push(b.p.clone(),b.p.clone().add(V(0,b===s.me?3.65:b.kind==='hulk'||b.kind==='tree'?2.85:b.kind==='fox'?1.65:2.28,0)))
 }
 const center=new T.Box3().setFromPoints(points).getCenter(V());
 const mid=axis=>{
  const u=points.map(p=>p.dot(axis));
  return (Math.max(...u)+Math.min(...u))*.5
 };
 for(const axis of [right,up])center.addScaledVector(axis,mid(axis)-center.dot(axis));
 center.addScaledVector(up,-.48);
 if(!dt){anchor.copy(center);range=0;kick=0}
 anchor.lerp(center,1-Math.exp(-dt*6.2));
 const vf=Math.tan(cam.fov*Math.PI/360),hf=vf*cam.aspect;
 let required=0;
 for(const pt of points){
  const p=pt.clone().sub(anchor),y=p.dot(up);
  const fitX=(Math.abs(p.dot(right))+.52)/(hf*.84);
  const fitY=Math.abs(y)/(vf*(y>0?.56:.43));
  required=Math.max(required,p.dot(back)+Math.max(fitX,fitY))
 }
 const collapsing=s.land.blocks.some(o=>o.speed);
 const desired=Math.max(collapsing?17:11.1,required+(collapsing?2:.62));
 range=dt?Math.max(required,range+(desired-range)*(1-Math.exp(-dt*(range<desired?7:2.4)))):desired;
 cam.position.copy(anchor).addScaledVector(back,range-.23*kick);
 cam.lookAt(anchor);cam.rotateZ(.012*kick);kick*=Math.exp(-dt*11);
 if(finale>0){
  const k=sat(finale/1.08);
  cam.position.lerp(v.clone().add(V(-1.17,2.18,6.1)),k);
  cam.lookAt(anchor.clone().lerp(v.clone().add(V(0,1.66,0)),k))
 }
 fx.lens(dt);cam.updateMatrixWorld();
 const near=Math.min(...crew.map(b=>-s.center(b).applyMatrix4(cam.matrixWorldInverse).z));
 cam.userData.cutaway=Math.max(.12,near-1.12)
}
function project(p){const v=p.clone().project(cam);return {x:(1+v.x)*w*.5,y:(1-v.y)*h*.5}}
function focus(b){return b.person&&b!==s.me&&actors.get(b)?.aim||project(s.center(b))}
function pick(x,y){
 let best=null,r=1;
 for(const b of s.opponents()){
  const q=focus(b),tag=actors.get(b)?.tagPoint;
  if(tag&&Math.abs(tag.x-x)<w*.09&&Math.abs(tag.y-y)<22)return b;
  const dist=Math.hypot(q.x-x,(q.y-y)*.65)/(.123*w);
  if(dist<r){r=dist;best=b}
 }
 return best
}
function label(t,p,c){
 const q=project(p),n=Number(t.replace('−','-'));
 // Combine clustered damage on the same spot during the contact frame.
 if(n<0){
  const last=[...overlay.querySelectorAll('.popup')].find(o=>o.damage<0&&clock-o.born<.15&&o.colorCode===c&&Math.hypot(o.q.x-q.x,o.q.y-q.y)<w*.06);
  if(last){last.damage+=n;last.textContent='−'+Math.abs(last.damage);return}
 }
 const a=el('span');Object.assign(a,{damage:n,born:clock,colorCode:c,q});a.className='popup';a.textContent=t;a.style.color=hex(c);
 a.style.left=limit(q.x,w*.15,w*.85)+'px';a.style.top=limit(q.y,h*.22,h*.75)+'px';
 overlay.append(a);setTimeout(()=>a.remove(),880)
}
function blink(c,amt=.51,d=460){
 const e=$('#flash');e.style.background=c;e.animate([{opacity:amt},{opacity:0}],{duration:d,easing:'ease-out',fill:'both'})
}
function pulse(p,c,size,orient=0){
 const f=flares.find(f=>f.age>=1)||flares.reduce((a,b)=>a.age>b.age?a:b);
 f.mesh.position.copy(p);f.mesh.material.color.setHex(c);f.mesh.rotation.set(-Math.PI/2+.49*orient,.16*orient,.76*orient);
 Object.assign(f,{age:0,size})
}
function effect({type,p,c,k,msg}){
 const screen=project(p),x=limit(screen.x*100/w,2,98);
 if(type==='rush'){sound('rush',x,k);trail=[];return}
 if(type==='pull'){beams.push({origin:p,p:gravityPoint,c:S,life:.24});return}
 if(type==='crush'){pulse(p,0xae58ff,3.85*k);magic.collapse(p);sound('cast1',x,.49);return}
 if(type==='punch'){
  kick=k;
  const colors=gems.filter(([bit])=>bit&c),tint=colors.at(-1)?.[2]||0xffc168;
  fx.hit(p,(c?.81:.58)*k,tint);pulse(p,tint,k*1.7,2);
  sound('fist',x,k);
  for(const [bit] of colors)sound('cast'+bit,x,.5/Math.sqrt(colors.length));
  if(c)magic.cast(p,c,true);
  blink('radial-gradient(transparent 38%,'+hex(tint)+')',.21*k,165);
  return
 }
 if(type==='collapse'||type==='crash'){
  const start=type==='collapse';kick=start?1.28:1.82;
  if(start){beams.push({p,c:P,life:.34});sound('crash',x,.76)}
  magic.collapse(p);sound(start?'thunder':'boom',x,start?.98:.88);
  fx.hit(p,k*.95,0xff9138,true);pulse(p,0xff9755,k*3.2);
  blink('radial-gradient(transparent 40%,#ff8f47)',.33,280);
  const ball=flames.find(f=>f.age>=1);
  if(ball){ball.age=0;ball.mesh.position.copy(p);ball.size=k*1.94}
  return
 }
 if(type==='vortex'){gravityPoint=p.clone().add(V(0,1,0));pulse(p,c,4.6);return}
 if(type==='breach'||type==='echo'||type==='betray'||type==='shatter'){
  if(type==='betray')beams.push({p,c:M,life:.33,origin:s.center(s.melee.action.target)});
  if(type==='shatter')magic.splinter(p);
  const strong=type!=='breach';
  pulse(p,c,strong?3.19:2.12,2);fx.hit(p,strong?.94:.54,c);
  sound(({echo:'rebound',shatter:'break',betray:'phase'})[type]||'clang',x,strong?.62:.34);
  if(strong)label(({shatter:'Shatter',echo:'Echo',betray:'Turned'})[type],p.clone().add(V(0,1.18,0)),c);
  return
 }
 if(type==='text'){
  if(!msg.includes('·')&&!msg.includes('out')&&notice<clock){notice=clock+.75;label(msg,p,c)}
  return
 }
 if(type==='break')magic.collapse(p);
 if(type==='terrain'){pulse(p,c,k*1.44);return}
 if(type==='num'){if(msg!=='−0')label(msg,p,c);return}
 if(type==='pulse'){
  magic.cast(p,c);
  const active=gems.filter(([b])=>b&c);
  for(const [bit] of active)sound('cast'+bit,x,.95/Math.sqrt(k));
  if(c&P){fx.hit(p,1.04-.064*k,0x9838ff,true);blink('radial-gradient(transparent 40%,#be5dff)',.46,290)}
  else if(c&R)fx.hit(p,.48,0xff2843);
  else if(c&S)fx.hit(p,.33,0x2299ff);
  slow=.14;
  if(c===63)blink('#fff0ce',.23,250);
  return
 }
 const key={throw:'drive',gate:'phase',warp:'pass',block:'clang',fire:'shot',hurt:'punch',break:'boom',hit:'hit',down:'thunder',reverse:'rebound',warn:'lock',strike:'thunder'}[type];
 if(key)sound(key,x,type==='down'||type==='strike'?.95:type==='warn'?.26:.53);
 if(type==='hurt')blink('radial-gradient(transparent 33%,#f20a33)',.84);
 if(type==='strike')beams.push({p,c:0x70bcff,life:.49,sky:true});
 if(type==='break'||type==='down'||type==='strike'){
  const o=flames.find(f=>f.age>=1);
  if(o){o.age=0;o.mesh.position.copy(p);o.size=k*1.48}
 }
 if(type!=='warn')fx.hit(p,k*.83,c,type==='down'||type==='strike')
}
let beams=[],gravityPoint;
function removeActor(obj){
 if(obj.label)obj.label.remove();
 if(obj.obj)scene.remove(obj.obj);
 if(obj.ice)scene.remove(obj.ice);
 if(obj.aura){scene.remove(obj.aura);obj.aura.material.dispose()}
 if(obj.spark)obj.spark.material.dispose()
}
function body(b){
 let item=actors.get(b);
 if(item&&item.kind!==b.kind){removeActor(item);item=null}
 if(!item){
  item={kind:b.kind};actors.set(b,item);
  if(b.person){
   if(b!==s.me){
    item.label=el('div');item.label.className='label';item.label.innerHTML='<span></span><small></small><u></u><i><b></b></i>';overlay.append(item.label)
   }
  }else{
   item.obj=stage.templates[b.kind].clone();scene.add(item.obj);
   if(b.shot)item.spark=glow(item.obj,b.color,0,0,0,1.39,1)
  }
 }
 return item
}
function swingPose(m,t){
 if(m&P)return [t*1.14,t*.56,(1-t)*.21];
 if(m&S)return [t*.69,t*.07,t*.63];
 if(m&R)return [t*1.26,t*.21,-t*.34];
 if(m&TIME)return [t*.84,t*.16,t*.55];
 if(m&M)return [t*.79,t*.12,-t*.25];
 return [t*.92,t*.22,t*.31]
}
function attackPose(a){
 const run=Math.sin(Math.min(1,a.age/a.wind)*Math.PI);
 return H.tit.show(s.me.p,s.me.yaw,1.62).pose(a.age*1.34,0,run,.38,.18,0).strike(a)
}
function drawBody(b){
 const obj=body(b),c=s.center(b);
 if(b.person){
  const hero=H[b.kind],me=b===s.me,yaw=finale&&me?-.2:me&&s.mode==='ready'?2.62:b.yaw;
  const casting=finale&&me?1:me&&s.mode==='ready'?.68:Math.sin(Math.PI*sat(b.cast/.61));
  const sz=me?1.62:b.kind==='fox'?1.62:b.kind==='hulk'?1.05:1.14;
  const step=me&&b.cast?Math.sin(Math.PI*sat(b.cast/.6)):0;
  const stance=me?b.p.clone().add(V(Math.sin(yaw)*.52*step,0,Math.cos(yaw)*.52*step)):b.p;
  const gesture=me&&b.cast?swingPose(s.melee.lastMask,step):[casting,0,0];
  hero.show(stance,yaw,sz).pose(b.frozen?0:clock,gesture[0],me?step*.88:b.stun||b.frozen?0:b.run,me&&s.dash?.46:b.hit*1.6+gesture[1],me?gesture[2]:b.warning>0?.7:0,b.lunge||me&&s.dash?.39:0);
  if(me&&s.melee.action&&!finale&&endTime<.44)attackPose(s.melee.action);
  if(!me&&b.recoil)hero.recoil(b,s.t);
  hero.shade.visible=true;hero.shade.position.y=s.terrain(b.p.x,b.p.z,b)+.029;hero.shade.material.opacity=.85;
  hero.root.rotation.z=b.stun?.46*Math.sin(clock*14):0;
  for(const m of hero.mats){m.color.setScalar(me?2.03:1.69);m.emissive.setHex(b.hit>.17?0xb43119:b.confuse?0x664300:0x020104)}
  if(hero.axe){hero.axe.visible=true;hero.axe.position.copy(hero.hand());hero.axe.rotation.set(.26,b.yaw,1.09)}
  if(me){
   const a=s.melee.action;
   if(a&&!finale){
    const hand=hero.hand(),color=gems.find(([b])=>a.element&b)?.[2]||0xffcf71;
    if(!a.hit||s.melee.stop>0){
     if(!trail.length||hand.distanceTo(trail.at(-1))>.03)trail.push(hand);
     if(trail.length>6)trail.shift()
    }else trail.shift();
    for(let j=1;j<trail.length;j++)fx.line(trail[j-1],trail[j],.024+.013*j,color,.15+j*.13,1);
    if(a.dist>3&&!a.hit){
     for(const sign of [-1,1]){
      const front=c.clone().add(V(a.dir.z*sign*.52,.2,-a.dir.x*sign*.52));
      fx.line(front,front.clone().addScaledVector(a.dir,-2.2),.034,color,.7,0)
     }
    }
   }
   halo.position.copy(b.p);halo.position.y=s.terrain(b.p.x,b.p.z)+.055;halo.rotation.x=-Math.PI/2;
   halo.scale.setScalar(1.42+Math.sin(clock*4)*.065);halo.material.opacity=.83;
   if(!free&&s.energy<price){
    halo.material.color.setHex(0xff4f35);halo.material.opacity=.45+.35*Math.cos(clock*9)
   }else halo.material.color.setHex(0xffd173);
   if(s.snared)for(let j=0;j<7;j++){
    const a=j*2.4;fx.line(c,b.p.clone().add(V(1.15*Math.sin(a),0,1.15*Math.cos(a))),.023,0xeeffff)
   }
  }else{
   const q=project(b.p.clone().add(V(0,hero.h*sz+.13,0))),tag=obj.label;
   const center=project(c);
   const type=profile(b),phase=state(s,b),focus=s.melee.target()===b;
   const warning=b.warning>0&&!b.confuse;
   const states={crystal:['Freeze',b.frozen,3.2,'#ff6880'],stopped:['Stasis',b.suspend-s.t,2.32,'#63ffbb'],turned:['Turned',b.confuse,4.25,'#ffdc50'],broken:['Stagger',b.broken-s.t,3.8,'#8ff1bd'],linked:['Linked',b.bond,4.65,'#ffa245'],down:['Grounded',b.grounded-s.t,4.2,'#7edcff']};
   const entry=states[phase];
   const status=warning?attack[b.kind]+' '+b.warning.toFixed(1):entry?entry[0]:type.name;
   const color=warning?'#ff9162':entry?.[3]||hex(type.color);
   const tx=limit(q.x,w*.1,w*.9),ty=limit(q.y,h*.226,h*.685);
   const candidates=[];
   for(const dy of [0,-1,1,-2,2,-3])for(const dx of [0,-1,1]){
    const x=limit(tx+dx*w*.193,.1*w,.9*w),y=limit(ty+dy*w*.122,.21*h,.698*h);
    const cover=tags.some(o=>Math.abs(x-o.x)<w*.19&&Math.abs(y-o.y)<w*.119);
    const hides=bodyPoints.some(p=>Math.abs(p.x-x)<w*.128&&Math.abs(p.y-y+w*.054)<w*.112);
    candidates.push({x,y,cost:(cover?500:0)+(hides?105:0)+Math.abs(x-tx)*.94+Math.abs(y-ty)+(dy>0?30:0)})
   }
   const best=candidates.sort((a,b)=>a.cost-b.cost)[0];
   const prior=candidates.find(o=>obj.tagPoint&&Math.abs(o.x-obj.tagPoint.x)<w*.043&&Math.abs(o.y-obj.tagPoint.y-w*.055)<w*.044);
   const {x,y}=prior&&prior.cost<best.cost+28?prior:best;
   const toX=q.x-x,toY=q.y-y;
   const line=tag.children[2],gap=Math.hypot(toX,toY);
   line.hidden=gap<w*.072;
   line.style.width=gap+'px';line.style.transform='rotate('+Math.atan2(toY,toX)+'rad)';
   tags.push({x,y});obj.tagPoint={x,y:y-w*.055};obj.aim=center;
   tag.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
   if(tag.firstChild.textContent!==names[b.kind])tag.firstChild.textContent=names[b.kind];
   const info=tag.children[1];
   info.style.color=color;if(info.textContent!==status)info.textContent=status;
   tag.classList.toggle('pinned',focus);
   tag.classList.toggle('danger',!!warning);
   tag.lastChild.firstChild.style.transform='scaleX('+b.hp/b.max+')';
   const time=warning?b.warning/b.wind:entry?entry[1]/entry[2]:(b.strain||0)/100;
   tag.style.setProperty('--timer',sat(time));tag.style.setProperty('--edge',color);
   if(warning||focus){
    const pos=b.p.clone().add(V(0,.085,0)),r=warning?1.1:.88;
    for(let j=0;j<28;j++){
     const point=n=>pos.clone().add(V(Math.sin(n*.2244)*r,0,Math.cos(n*.2244)*r));
     fx.line(point(j),point(j+1),.029,warning?0xff522a:0xffcd55,.92,1)
    }
   }
   if(b.warning>0){
    const p=hero.hand(),a=clock*5;
    for(let j=0;j<7;j++)fx.line(p,p.clone().add(V(.57*Math.sin(j+a),Math.sin(2*j+a)*.5,.57*Math.cos(j+a))),.031,0xff7727,1,0);
    if(b.target)fx.line(p,b.target,.01,0xff5948,.35,.43)
   }
   if(b.kind==='vision')for(const m of s.bodies)if(m.kind==='tower'&&m.live&&m.fixed&&!m.frozen)fx.beam(m.p.clone().add(V(0,1.63,0)),c,0x4aeaff,.021)
  }
 }else{
  const o=obj.obj;o.visible=!finale&&(b.p.clone().applyMatrix4(cam.matrixWorldInverse).z< -cam.userData.cutaway-b.r*.42);o.position.copy(b.p);o.rotation.set(...b.rot.toArray());
  if(b.shot)fx.beam(b.p,b.p.clone().addScaledVector(b.v,-.18),b.team?b.color:0xffed6e,.068);
  else if(b.hot&&b.v.length()>3)fx.line(b.p,b.p.clone().addScaledVector(b.v,-.16),.16,0xffb145,.7,.03)
 }
 if(!finale&&b.frozen&&b.kind!=='crystal'){
  if(!obj.ice){obj.ice=stage.templates.crystal.clone();scene.add(obj.ice)}
  obj.ice.visible=true;obj.ice.position.copy(c);obj.ice.scale.setScalar(b.person?.92:b.r*1.18)
 }else if(obj.ice)obj.ice.visible=false;
 const col=b.rewind?0x27ffae:b.confuse?0xffe132:b.bond?0xff782c:b.held?0xffffff:b.seek?0xffdd31:b.guard>s.t?0x66cbff:0;
 if(col&&!finale){
  if(!obj.aura)obj.aura=shock(scene,col);
  const a=obj.aura;a.visible=true;a.position.copy(c);a.scale.setScalar(b.r*1.94);a.material.color.setHex(col);a.rotation.set(-1.28,0,clock*3);
  if(b.rewind)fx.line(c,b.rewind.from,.027,col,.68,.04)
 }else if(obj.aura)obj.aura.visible=false
}
const tags=[],bodyPoints=[];
// Project one accessible fracture per visible street side. A second tower
// becomes available when the front one falls or the group moves down the street.
function architecture(){
 const taken=new Set(s.land.blocks.filter(b=>b.speed).map(b=>b.dir));
 const towers=s.land.blocks.map((b,i)=>({b,i})).sort((a,b)=>Math.abs(a.b.p.z-anchor.z)-Math.abs(b.b.p.z-anchor.z));
 for(const {b,i} of towers){
  if(!b.button){
   const btn=b.button=el('button');btn.className='fault';btn.setAttribute('aria-label','Break'+(b.dir>0?' left':' right')+' tower');
   btn.innerHTML='<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 30V9l11-4v5m4-4 9 3v21M8 15h5m-5 5h4m11-5h3m-4 5h4m-4 5h4M3 30h10m6 0h13"/><path d="m22 1-11 18h6l-4 15 11-19h-6Z" fill="#ff9d44" stroke="#ffca73" stroke-width="1"/></svg><span>Break</span>';
   btn.onclick=()=>{if(pending||!sheet.hidden||finale)return;wake();if(!s.melee.demolish(b)&&s.energy<price)s.text('Low energy')};
   overlay.append(btn)
  }
  const btn=b.button;btn.hidden=true;
  if(b.speed){
   const rev=b.speed<0,col=rev?0x37ffb4:0xff8a32;
   for(const side of [-1,1]){
    let last;
    for(let j=0;j<16;j++){
     const x=b.p.x+b.dir*j*b.height*.049,z=b.p.z+side*b.width*.58;
     const pt=V(x,s.terrain(x,z)+.14,z);
     if(last)fx.line(last,pt,.056,col,.78,1);
     last=pt
    }
   }
   for(let j=1;j<b.n;j+=2){
    const f=b.pieces[j];if(f.settled)continue;
    const q=f.p.clone().add(V(0,.18,b.width*.52));
    fx.line(q.clone().add(V(-1.6,.14,0)),q.clone().add(V(1.6,-.14,0)),.09,col,1.4);
    if(rev)fx.line(q,q.clone().add(V(0,-2,0)),.12,col,.83,0)
   }
   continue
  }
  if(b.fraction||taken.has(b.dir)||!['play','ready'].includes(s.mode))continue;
  for(const j of [5,4,6,3,7,2,1]){
   const f=b.pieces[j];if(!f||!stage.structures[i].parts[j].visible)continue;
   const pos=f.p.clone().add(V(b.dir*b.width*.44,0,b.width*.35)),q=project(pos);
   if(q.x<-.075*w||q.x>w*1.075||q.y<.163*h||q.y>.68*h)continue;
   q.x=limit(q.x,w*.077,w*.923);
   if(tags.some(o=>Math.abs(o.x-q.x)<.157*w&&Math.abs(o.y-.05*w-q.y)<.13*w))continue;
   if(bodyPoints.some(o=>Math.abs(o.x-q.x)<.12*w&&Math.abs(o.y-q.y)<.132*w))continue;
   btn.hidden=false;btn.classList.toggle('low',s.energy<price&&!free);
   btn.style.transform='translate('+q.x+'px,'+q.y+'px) translate(-50%,-50%)';
   taken.add(b.dir);break
  }
 }
}
function frame(dt){
 tags.length=0;
 camera(dt);
 stage.update(s,cam,clock);
 stage.platforms.forEach((mesh,i)=>mesh.scale.y=s.map.pads[i][3]/s.plates[i].original);
 stage.sky.rotation.y=.026*Math.sin(clock*.29);
 for(const a of Object.values(H)){a.root.visible=a.shade.visible=false;if(a.axe)a.axe.visible=false}
 for(const [b,o] of actors)if(!b.live){removeActor(o);actors.delete(b)}
 // Keep a defeated opponent visible through contact and the fall.
 for(const b of s.heroes){
  const age=s.t-b.deadAt+endTime;
  if(b.live||finale||age>.42||!b.recoil||Math.abs(b.deadAt-b.recoil.t)>.06)continue;
  const hero=H[b.kind],r=age/.42;
  const p=b.p.clone().addScaledVector(b.recoil.dir,2.6*r);
  p.y+=Math.sin(Math.PI*r)*.8;
  hero.show(p,b.yaw,(b.kind==='fox'?1.62:b.kind==='hulk'?1.05:1.14)*(1-r**4)).pose(clock,0,0,.16);
  hero.recoil(b,b.deadAt+age);hero.root.rotation.x-=r*1.45;hero.shade.visible=false
 }
 bodyPoints.length=0;
 for(const fighter of [s.me,...s.opponents()]){
  bodyPoints.push(project(s.center(fighter)),project(fighter.p.clone().add(V(0,fighter===s.me?3.13:1.78,0))))
 }
 let lastBond=null;
 for(const b of s.bodies)if(b.live){
  drawBody(b);
  if(b.bond&&b.kind!=='shard'){
   if(lastBond&&!finale)fx.beam(lastBond,s.center(b),0xff8827,.026);
   lastBond=s.center(b)
  }
 }

 for(const [i,{root,rings}] of portals.entries()){
  if(!(root.visible=!!s.gates&&!finale))continue;
  root.position.copy(i?s.gates.z:s.gates.a);
  root.quaternion.copy(cam.quaternion);
  rings.forEach((o,j)=>{o.scale.set(1.17+j*.14,1.54+j*.15,1);o.rotation.z=clock*(j%2?2:-1.69);o.material.opacity=.9*sat(s.gates.life*2)})
 }
 for(const f of flares){
  if(!(f.mesh.visible=f.age<1))continue;
  f.age+=dt*1.52;f.mesh.scale.setScalar(f.size*(1-(1-f.age)**3));f.mesh.material.opacity=sat(1-f.age)
 }
 for(const f of flames){
  if(!(f.mesh.visible=f.age<1))continue;
  f.age+=dt*1.18;f.mesh.scale.setScalar(f.size*(.17+Math.sin(f.age*2.21)));f.mesh.material.uniforms.age.value=f.age
 }
 for(const b of beams){
  if(b.sky){fx.bolt(b.p.clone().add(V(-2,10,-3)),b.p,b.c,.14,5)}
  else for(const [bit,,c] of gems)if(bit&b.c)fx.bolt(b.origin||H.tit.hand(),b.p,c,.016+b.life*.123,2);
  b.life-=dt
 }
 beams=beams.filter(b=>b.life>0);
 if(vortex.visible=!!s.well&&!finale){
  const g=s.well;vortex.position.copy(g.p);
  vortexRings.forEach((o,j)=>{
   const f=((clock*.63+j/5)%1),q=g.turn>0?1-f:f;
   o.scale.setScalar(.65+q*2.28);o.rotation.set(-1.28,.19*Math.sin(j+clock),clock*2*g.turn+j);
   o.material.color.setHex(g.turn>0?0xff69e6:0x30ffd8);o.material.opacity=.92*(1-q)
  });
  for(let j=0;j<42;j++){
   const a=j*2.39+clock*2*g.turn,r=1+.36*(j%9);
   const point=t=>g.p.clone().add(V(r*Math.cos(t),.22*Math.sin(t*3),r*Math.sin(t)));
   fx.line(point(a),point(a+.17*g.turn),.026,g.turn>0?0xff7df9:0x31ffda,.78,.01)
  }
 }
 warning.visible=!!s.sky&&!finale;
 if(s.sky){warning.position.copy(s.sky.p);warning.rotation.set(-1.57,0,clock*2);warning.scale.setScalar(2.31);warning.material.opacity=.68+.31*Math.sin(clock*15)}
 const pin=s.melee.target();
 mark.visible=!!pin?.live&&!finale;
 if(mark.visible){mark.position.copy(s.center(pin));mark.quaternion.copy(cam.quaternion);mark.scale.setScalar(1.06)}
 architecture();
 magic.draw(dt,s,H.tit.hand(),clock,finale?63:s.melee.action?.element||0);
 fx.end(dt,false);renderer.render(scene,cam)
}
function jewel(i,color){
 const corners=[[[16,18],[35,10],[50,21],[45,42],[28,53],[13,40]],[[21,12],[43,14],[51,32],[37,51],[18,46],[12,28]],[[31,9],[49,21],[46,39],[27,53],[12,39],[16,21]],[[22,11],[42,11],[51,25],[43,49],[23,52],[12,30]],[[33,9],[47,17],[50,37],[31,54],[14,38],[16,20]],[[25,10],[43,14],[51,33],[39,49],[19,47],[12,27]]][i];
 const inner=corners.map(([x,y])=>[26+(x-26)*.52,25+(y-25)*.52]);
 return '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="rim'+i+'" x2=".15" y2="1"><stop stop-color="#ffe8af"/><stop offset=".36" stop-color="#a6642b"/><stop offset=".65" stop-color="#4e322d"/><stop offset="1" stop-color="#f7c580"/></linearGradient><radialGradient id="j'+i+'" cx=".38" cy=".25" r=".77"><stop stop-color="#fff"/><stop offset=".43" stop-color="'+color+'"/><stop offset="1" stop-color="#210c3c"/></radialGradient></defs><path d="M32 1 56 14 61 39 46 58 18 58 3 39 8 14Z" fill="#190f24" stroke="url(#rim'+i+')" stroke-width="4"/><circle cx="32" cy="31" r="24" stroke="#93653f" fill="'+color+'" fill-opacity=".18"/><polygon points="'+corners.join(' ')+'" fill="url(#j'+i+')" stroke="'+color+'" stroke-width="1.2"/>'+corners.map((p,j)=>{
 const n=(j+1)%6;
 return '<polygon points="'+[p,corners[n],inner[n],inner[j]].join(' ')+'" fill="'+['#fff','#140649',color,'#fff','#100833','#fff'][j]+'" opacity="'+[.52,.41,.83,.29,.48,.35][j]+'"/><path d="M'+p+'L'+inner[j]+'L'+inner[n]+'" fill="none" stroke="#fff" opacity=".46" stroke-width=".65"/>'
 }).join('')+'<path d="M19 14 23 21 31 22 23 24 21 31 19 24 12 22 19 20Z" fill="white" opacity=".89"/></svg>'
}
function activate(bit,i){
 if(pending||!sheet.hidden||finale||!['ready','play'].includes(s.mode))return;
 wake();
 const d=s.melee;
 if(!d.use(bit)){
  const cool=d.cooldown(bit);
  s.text(cool?gems[i][1]+' recharging '+Math.ceil(cool)+' s':!free&&s.energy<price?'Low energy':'Casting');
  return
 }
 notice=0;
 sound('gem'+i,14+14*i,.69);
 buttons[i].animate([{transform:'scale(.88)'},{transform:'scale(1)'}],{duration:210})
}
const buttons=gems.map(([bit,name,c],i)=>{
 const btn=el('button');btn.id='g'+bit;btn.className='gem';btn.style.setProperty('--c',hex(c));
 btn.innerHTML=jewel(i,hex(c))+'<span>'+name+'</span><strong>'+controls[i]+'</strong><em></em>';
 btn.onclick=()=>activate(bit,i);
 $('#stones').append(btn);return btn
});
function hud(){
 $('#life').textContent=Math.ceil(s.me.hp);$('#mana').textContent=free?'∞':Math.floor(s.energy);
 $('#hp').style.transform='scaleX('+s.me.hp/s.me.max+')';$('#mp').style.transform='scaleX('+s.energy/100+')';
 $('#goal').textContent=(free?'Practice':'Defeat')+'  '+(s.heroes.length-s.opponents().length)+' / '+(s.map.crew.length+s.map.reserve.length);
 const d=s.melee,waiting=d.pending||(!d.action?.hit&&d.action?.mask);
 const low=!free&&s.energy<price;
 $('#meters').classList.toggle('low',low);$('#reserve').textContent=low?'Exposed':'Energy';
 buttons.forEach((btn,i)=>{
  const bit=1<<i,rem=d.cooldown(bit);
  const lit=waiting===bit||d.lastMask===bit&&s.t-d.lastStone<.48;
  btn.classList.toggle('lit',lit);
  btn.classList.toggle('on',!!lit);
  btn.classList.toggle('cool',!lit&&rem>0);
  btn.classList.toggle('empty',!lit&&!free&&s.energy<price);
  const n=rem>0&&!lit?String(Math.ceil(rem)):'';
  if(btn.lastChild.textContent!==n)btn.lastChild.textContent=n;
 });
}
function cancel(){input=null}
function xy(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
// The battlefield only changes focus. It never issues an attack or spends energy.
canvas.onpointerdown=e=>{
 if(!e.isPrimary||input||pending||!sheet.hidden||finale||!['play','ready'].includes(s.mode))return;
 const [x,y]=xy(e);
 input={x,y,id:e.pointerId,target:pick(x,y)};
 canvas.setPointerCapture(e.pointerId)
};
canvas.onpointermove=e=>{
 if(input?.id!==e.pointerId)return;
 const [x,y]=xy(e);
 if(Math.hypot(input.x-x,input.y-y)>18)cancel()
};
canvas.onpointerup=e=>{
 if(input?.id!==e.pointerId)return;
 const [x,y]=xy(e),a=input;cancel();
 if(Math.hypot(a.x-x,a.y-y)>18||!a.target?.live)return;
 wake();notice=0;s.melee.focus(a.target)
};
canvas.onpointercancel=cancel;canvas.onlostpointercapture=cancel;
function dialog(title,desc,cta,fn,menu=false){
 cancel();sheet.hidden=false;
 $('#eyebrow').textContent=s.map.title+' ✦ '+s.map.place;$('#title').textContent=title;$('#description').innerHTML=desc;
 $('#actions').hidden=!menu;$('#sandbox').textContent=free?'Campaign':'Practice';
 $('#primary').textContent=cta;$('#primary').onclick=()=>{wake();sheet.hidden=true;last=performance.now();fn()}
}
function help(){
 if(pending||!sheet.hidden||finale||!['play','ready'].includes(s.mode))return;
 dialog('Field Guide','Thanos fights automatically. Tap to lock, tap again to release. Stones and tower hits cost 20 energy. Below 20 energy your shield drops. <p>Red means charging. Impacts, shattered crystals and heavy hits stagger enemies. Staggered foes take extra damage. </p>'+gems.map(([,name,c,desc])=>'<p><b style="color:'+hex(c)+'">'+name+'</b>'+desc+'</p>').join(''),'Resume',()=>{},true)
}
$('#menu').onclick=help;
$('#sound').onclick=()=>{$('#sound').textContent=mute()?'Sound off':'Sound on'};
$('#sandbox').onclick=()=>{free=!free;elapsed=0;allCombos.clear();load(s.stage)};
$('#again').onclick=()=>load(s.stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s?.mode==='play')help()});
async function load(i){
 pending=true;cancel();sheet.hidden=true;$('#loading').hidden=false;
 if(stage)scene.remove(stage.root);
 for(const o of actors.values())removeActor(o);
 actors.clear();overlay.replaceChildren();beams=[];fx.reset();magic.reset();
 for(const x of [...flares,...flames])x.age=3;
 s=new Battle(i,free,effect);s.melee.sample=a=>attackPose(a).hand();trail=[];stage=await world(scene,s);
 endTime=finale=slow=0;notice=0;
 $('h1').textContent=s.map.title;$('#level').innerHTML='<b>'+['I','II','III','IV'][i]+'</b>';
 $('#game').classList.remove('ending');hud();frame(0);last=performance.now();pending=false;$('#loading').hidden=true;
}
function restart(){elapsed=0;allCombos.clear();load(initial)}
function result(){
 if(s.mode==='lost'){
  const killer=names[s.reason]||s.reason;
  const tip=s.energy<20?'Below 20 energy, your shield drops. ':'Red frames signal an attack. Nameplates show effects. ';
  dialog('Overwhelmed','Defeated by '+killer+'. <br>'+tip,'Retry',()=>load(s.stage));return
 }
 elapsed+=s.t;for(const m of s.combos)allCombos.add(m);
 if(s.stage<maps.length-1){
  sound('safe');dialog('Cleared · '+s.map.title,' '+s.melee.hits+' hits ·  '+s.melee.casts+' casts<br>Next '+maps[s.stage+1].place+'<br>'+(s.stage===0?'The high ground and twin towers can collapse. ':s.stage===1?'Lure foes into storms, watch out for Thor. ':'Echoes of past heroes return. Space moves the vortex. Time reverses gravity. '),'Go to '+maps[s.stage+1].title,()=>load(s.stage+1))
 }else dialog('Six Stones United','The last defense has fallen. <br>The fate of the universe is in your hands. ','Snap your fingers',()=>{finale=.001;$('#game').classList.add('ending');sound('phase')})
}
function loop(now){
 requestAnimationFrame(loop);
 const raw=limit((now-last)*.001,0,.092);last=now;
 if(pending||!sheet.hidden)return;
 let dt=fx.step(raw)*(slow>0?.58:1);slow-=raw;clock+=dt;
 if(s.mode==='play'){
  let left=dt;
  while(left>.00001){const sub=Math.min(left,.016);const paused=s.melee.stop>0;s.tick(sub);left-=sub;if(!paused&&s.melee.stop>0)break}
  music(raw,[0,4,7,8][s.stage],!!s.melee.action?.mask)
 }else if(finale){
  const prev=finale;finale+=raw;
  if(prev<1.09&&finale>=1.09){
   sound('snap');sound('ash');blink('#fff5d6',1,1280);
   const p=H.tit.hand();fx.hit(p,1.7,0xffc686,true);
   gems.forEach(([,,c],i)=>pulse(p,c,3+i*.68,i))
  }
  if(finale>3.27){
   sound('end');dialog('A Silent Universe','Half of all life turns to dust. <br>Time '+Math.round(elapsed)+' s ·   '+allCombos.size+' combos','Play again',restart)
  }
 }else if(s.mode!=='ready'&&(endTime+=raw)>1.09)result();
 hud();frame(dt)
}
async function boot(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.localClippingEnabled=true;
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 resize();window.addEventListener('resize',resize);
 H=await ensemble(scene);
 gems.forEach(([,,c],i)=>orb(H.tit.fist,light(c),.072*Math.cos(i*1.047),.09+.072*Math.sin(i*1.047),.115,.035));
 await load(initial);requestAnimationFrame(loop)
}
boot().catch(e=>{console.error(e);$('#loading').innerHTML='Could not load the arena <button onclick="location.reload()">Reload</button>'});
