import * as T from 'three';
import {V,group,add,box,ring,rod,glow,orb,light,orient,ivory,steel,warm,black,gold,batch,paint} from './art.js';
import {loadHero,names} from './players.js';
import {texture} from './captain.js';
import {model,shadow} from './props.js';
import {weather} from './storm.js';
import {fireball} from './blast.js';
import {wake,sound,music,mute} from './audio.js';
export const $=q=>document.querySelector(q),clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)),ease=x=>x*x*(3-2*x);
const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(56,1,.07,370),look=V(0,1,0),eye=V(0,6,10),assets={},cast={};
export const skyLight=add(scene,new T.HemisphereLight(0xfff4ef,0x9eaddb,1.47));
export const sun=add(scene,new T.DirectionalLight(0xffcf97,2.55),6,7,4);
add(scene,new T.DirectionalLight(0x97ccff,2.08),-4,6,-6);
scene.fog=new T.FogExp2(0x8592aa,.021);
export const fx=weather(scene,cam);
const groupCache=new Map(),active=new Map();
export const s={scene:-1,mode:'load',time:0,age:0,clock:0,elapsed:0,progress:0,life:3,errors:0,saved:0,orders:0,txt:'',alert:0,shake:0,focus:null,drag:null,events:[],arrivals:[],pawns:{},hits:[],effects:[],ready:false};
let timer=0,hf=.343;
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(w,h,false);cam.aspect=w/h;
 cam.fov=T.MathUtils.radToDeg(2*Math.atan(hf/cam.aspect));cam.updateProjectionMatrix()
}
resize();new ResizeObserver(resize).observe(canvas);
export async function prepare(){
 let count=0;
 const loaded=()=>{$('#tip').textContent='Assembling '+ ++count+' / 7'};
 await Promise.all([texture('sky.jpg').then(sky=>{sky.mapping=T.EquirectangularReflectionMapping;scene.background=scene.environment=sky;scene.environmentIntensity=.52;scene.backgroundRotation.y=2.2}),...Object.keys(names).map(async id=>{cast[id]=await loadHero(scene,id);loaded()})]);
}
export async function load(...ids){
 for(const id of ids)if(!groupCache.has(id))groupCache.set(id,model(id).then(make=>assets[id]=make));
 await Promise.all(ids.map(id=>groupCache.get(id)))
}
export function project(p){const a=p.clone().project(cam);return {x:(1+a.x)*.5,y:(1-a.y)*.5}}
export const distance=(p,q)=>Math.hypot(p.x-q.x,(p.y-q.y)/cam.aspect);
export function plane(p,y=0){const q=V(p.x*2-1,1-2*p.y,.4).unproject(cam).sub(cam.position);return cam.position.clone().addScaledVector(q,(y-cam.position.y)/Math.min(-.01,q.y))}
export function camera(from,to,f=.343){
 eye.set(...from);look.set(...to);
 if(hf!==f){hf=f;resize()}
}
export function spawn(id,x,y,z,yaw=Math.PI){
 const a={id,p:V(x,y,z),floor:y,yaw,tilt:0,run:0,cast:0,guard:0,lift:0,moving:null};
 s.pawns[id]=a;return a
}
export function fly(a,end,duration=1,arc=0,then=null,side=0){
 const dest=Array.isArray(end)?V(...end):end.clone();
 a.moving={start:a.p.clone(),dest,duration,arc,then,side,age:0};
 const v=dest.clone().sub(a.p);if(Math.hypot(v.x,v.z)>.1)a.yaw=Math.atan2(v.x,v.z);
}
export function path(a,legs,finish){
 const next=()=>{if(!legs.length){finish?.();return}const [p,d,arc,side]=legs.shift();fly(a,p,d,arc,next,side)};
 next()
}
export function speak(text,seconds=1.6){s.txt=text;s.alert=seconds}
export function hurt(msg){
 if(s.immune>0||s.mode!=='play')return;
 s.immune=1.2;s.life--;s.errors++;s.shake=.28;sound('hit');speak(msg,2.1);
 if(!s.life){s.mode='lost';s.reason=msg;s.drag=null}
}
export function phase(n){s.phase=n;s.age=0;s.drag=null;s.focus=null}
export function finish(text,duration=.24){
 if(s.mode!=='play')return;
 s.mode='cut';s.left=s.cut=Math.min(duration,.24);s.drag=null;s.alert=0;s.progress=1;s.caption=text;sound('safe')
}
export function spot(id,pos,label='',color='#aaf7ff',r=.174,offset=-.068){
 const pt=project(pos);s.hits.push({...pt,id,pos,label,r,color,offset})
}
export function unit(a,label='',color,r=.185){spot(a.id,a.p.clone().add(V(0,1.14,0)),label,color,r,-.115)}
export function nearest(q){
 const tag=s.hits.find(o=>o.tag&&Math.abs(o.tag.x-q.x)<o.tag.w/2+.009&&Math.abs(o.tag.y-q.y)<.018);
 if(tag)return tag.id;
 return s.hits.map(o=>({...o,d:distance(o,q)})).filter(o=>o.d<o.r).sort((a,b)=>a.d-b.d)[0]?.id
}
export function near(q,pos,r=.223){return distance(q,project(pos))<r}
export function burst(p,k=1,kind='boom'){
 const slot=bursts.find(m=>!m.g.visible)||bursts[0];slot.age=0;slot.g.visible=true;slot.g.position.copy(p);slot.g.scale.setScalar(k);
 slot.ball.visible=kind==="boom";slot.pulse.visible=false;fx.hit(p,k*1.28,kind==="boom"?0xff560a:0x139dff,k>=1.25);
 s.shake=.16;sound(kind,project(p).x*100);
}
const bursts=Array.from({length:4},()=>{
 const g=group(scene),ball=fireball(g);g.visible=false;
 const halo=glow(g,0xff8d23,0,0,.7,6),pulse=ring(g,light(0xffdb98),0,0,0,1,.018);
 const bits=Array.from({length:18},(_,i)=>{const v=V(Math.sin(i*23),Math.cos(i*23),Math.sin(i*48)).normalize();
 const m=box(g,light(i%2?0xff7624:0xffefc3),0,0,0,.021,.021,.34);m.quaternion.setFromUnitVectors(V(0,0,1),v);return {m,v}});
 return {g,ball,halo,pulse,bits,age:1}
});

export const ray=fx.beam,lightning=fx.bolt;
export function charge(a,progress){
 const p=project(a);const ring=$('#meter');ring.hidden=false;ring.style.left=p.x*100+'%';ring.style.top=p.y*100+'%';ring.style.setProperty('--f',clamp(progress)*360+'deg')
}
const tags=[];
const put=(q,t)=>{const n=$(q);if(n.textContent!==t)n.textContent=t};
let header='';
const moves=[
 {cap:'Lift',hulk:'Ram',thor:'Bolt',hawkeye:'Tag'},
 {cap:'Lift',hulk:'Ram',thor:'Push',hawkeye:'Pin'},
 {cap:'Block',hulk:'Leap',thor:'Charged',hawkeye:'Mark'},
 {cap:'Parry',hulk:'Tear',thor:'Arc',hawkeye:'Lock'}
];
function ui(){
 const end=s.mode==='won'||s.mode==='lost';
 if(header!==[s.scene,s.life,s.mode].join()){
  header=[s.scene,s.life,s.mode].join();$('article').hidden=!end;$('footer').hidden=end;$('#health').hidden=end;
  put('h1',s.title);put('#phase',s.place);put('#brand b',(s.excerpt?'Clip ':'Act ')+String(s.scene+(s.bossOnly?6:s.excerpt?5:1)).padStart(2,'0'));
  $('#health b').innerHTML='<i></i>'.repeat(s.life)+'<i class="lost"></i>'.repeat(3-s.life);
  $('#steps').innerHTML=missions.map((_,i)=>'<i class="'+(i<s.scene?'done':i===s.scene?'now':'')+'"></i>').join('');
  if(end){const win=s.mode==='won';put('small',win?'Avengers · Assemble':s.title);put('h2',win?'New York Stands':'Mission Failed');put('article p',win?'Team reunited ·  '+s.saved+'  saved · '+Math.floor(s.elapsed/60)+' m '+Math.floor(s.elapsed%60)+' s':s.reason);put('#again',win?'Play Again':'Retry Act')
   if(s.excerpt&&win){
    put('small',s.bossOnly?'New York / Act 6':'New York / Acts 5–6');put('h2','Leviathan Down');put('article p',(s.bossOnly?'':'Rescued  '+s.saved+'  saved · ')+'Best  '+(s.bestChain||0)+'  hits');
    put('#again','Play Again')
   }
  }
 }
 const cut=s.mode==='cut';
 put('#event',s.event);put('#tip',s.tip);
 const fight=s.battle&&!end;
 $('#moves').hidden=!fight;
 $('main').classList.toggle('fight',!!fight);
 if(fight){
  const b=s.battle;
  put('#streak',b.combo>1?b.combo+'  hits':b.area);
  put('#battleGoal',b.goal);
  $('#road').style.width=b.progress+'%';
  $('#armor').style.width=(s.life*3-b.wounds)/9*100+'%';
  for(const btn of $('#moves').children){
   const label=moves[b.siege?1+b.siege.stage:0][btn.dataset.hero];
   const sub=btn.querySelector('span');if(sub.textContent!==label)sub.textContent=label;
   const wait=b.cool[btn.dataset.hero]||0;
   btn.style.setProperty('--cd',Math.round(wait*100)+'%');btn.classList.toggle('charging',wait>.035)
  }
 }
 put('#link',s.bridge>0&&!end&&!fight?s.caption:'');
 $('#link').style.opacity=Math.min(1,(s.bridge||0)*3);
 put('#combo',!cut&&!end&&s.alert>0?s.txt:'');
 $('#edge').style.boxShadow=s.immune>0?'inset 0 0 64px rgba(255,55,25,'+clamp(s.immune*.69)+')':'';

 let n=0;const placed=[];
 if(!end&&!cut)for(const h of s.hits){
  if(!h.label)continue;
  const tag=tags[n]??=document.querySelector('main').appendChild(document.createElement('b'));tag.className='tag';
  tag.hidden=false;
  if(h.foe){
   tag.className='tag foe';tag.style.setProperty('--hp',h.hp+'%');tag.classList.toggle('danger',h.danger);
  }
  tag.textContent=h.label;tag.style.setProperty('--ink',h.color);
  const w=tag.offsetWidth/canvas.clientWidth;
  let y=clamp(h.y+h.offset,.194,.814),x=clamp(h.x,.02+w/2,.98-w/2);
  if(placed.some(p=>Math.abs(y-p.y)<.045&&Math.abs(x-p.x)<(w+p.w)/2+.01))y+=.051;
  placed.push(h.tag={x,y,w});tag.style.left=x*100+'%';tag.style.top=y*100+'%';n++
 }
 if(tags.length>n)for(let j=n;j<tags.length;j++)tags[j].hidden=true;
}
let current,missions,sceneGroup,queued=false;
const visited=[];
async function build(spec){
 if(!spec.g){spec.g=group(scene);spec.g.visible=false;spec.building=spec.setup(spec.g)}
 return spec.building
}
function prime(i){
 const spec=missions[i];if(!spec||spec.shared)return;
 spec.warm?.().catch(()=>{});
 const cache=()=>build(spec).catch(e=>console.error(e));
 if(window.requestIdleCallback)requestIdleCallback(cache,{timeout:1100});else setTimeout(cache,88)
}
// Chapter 6 lives in the same moving world. Its checkpoint also owns the
// backing scene so a retry can start on the giant, with no street replay.
export function crossOver(){
 const index=++s.scene,prev=missions[index-1],next=missions[index];
 next.g=prev.g;next.building=prev.building;
 visited[index]={count:s.saved,orders:s.orders};
 s.title=next.title;s.place=next.place;s.life=3;s.immune=1.2;s.age=s.clock=0;
 prime(index+1)
}
async function enter(index,restart=false){
 const flow=index>0&&!restart;
 if(flow){
  const ghost=$('#shade');ghost.width=canvas.width;ghost.height=canvas.height;
  ghost.getContext('2d').drawImage(canvas,0,0);
  ghost.getAnimations().forEach(x=>x.cancel());ghost.style.opacity=1;
 }
 fx.reset();queued=true;s.ready=false;s.drag=null;s.battle=null;
 if(!restart)visited[index]={count:s.saved,orders:s.orders};
 else{s.saved=visited[index].count;s.orders=visited[index].orders}
 if(sceneGroup)sceneGroup.visible=false;
 Object.assign(s,{scene:index,age:0,clock:0,phase:0,life:3,mode:flow?'play':'ready',bridge:flow?1.48:0,immune:0,event:'',tip:'',alert:0,shake:0,progress:0,pawns:{},hits:[]});
 const spec=missions[index];s.title=spec.title;s.place=spec.place;
 for(const b of bursts)b.g.visible=false;
 const init=await build(spec);sceneGroup=spec.g;
 current=init();sceneGroup.visible=true;s.ready=true;queued=false;
 if(flow){
  const ghost=$('#shade');ghost.style.opacity=0;
  ghost.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.13) translateY(1.6%)'}],{duration:370,easing:'ease-out'});
 }
 prime(index+1)
}
function input(kind,e){
 if(queued||!s.ready||!['ready','play'].includes(s.mode))return;
 const b=canvas.getBoundingClientRect(),q={x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height};
 if(kind==='start'){
  if(s.drag)return;
  wake();s.mode='play';canvas.setPointerCapture(e.pointerId);
  s.drag={id:nearest(q),pointer:e.pointerId,start:q,prev:q,q,age:0,len:0}
 }
 const d=s.drag;if(!d||e.pointerId!==d.pointer)return;
 d.prev=d.q;d.q=q;d.len+=distance(d.prev,q);
 current.input?.(kind,d,q,nearest(q));if(kind==='end'||kind==='cancel')s.drag=null;
}
for(const [a,b] of Object.entries({down:'start',move:'move',up:'end',cancel:'cancel'}))canvas['onpointer'+a]=e=>input(b,e);
$('#audio').onclick=()=>{const off=mute();$('#audio').classList.toggle('mute',off);$('#audio').setAttribute('aria-label',off?'Unmute':'Mute')};
$('#again').onclick=async()=>{if(s.mode==='won'){s.saved=s.errors=s.orders=s.elapsed=s.bestChain=0;await enter(0)}else await enter(s.scene,true)};
export async function begin(list){
 missions=list;await enter(0);
 let prior=0;
 function frame(now){
  const dt=clamp((now-prior)/1000,0,.06);prior=now;
  if(!document.hidden&&!queued)draw(dt);
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function draw(delta){
 const dt=fx.step(delta);
 const active=s.mode==='play',step=active?dt:0;
 if(active){s.age+=dt;s.elapsed+=dt;if(s.drag)s.drag.age+=dt}
 s.time+=dt;s.clock+=dt;s.bridge-=dt;s.alert-=dt;s.immune=Math.max(0,s.immune-dt);s.shake=Math.max(0,s.shake-dt);
 if(s.mode==='cut'){
  s.left-=dt;
  if(s.left<=0){
   if(s.scene+1<missions.length){
    renderer.render(scene,cam);enter(s.scene+1).catch(e=>{
     console.error(e);$('#shade').style.opacity=0;
     $('#tip').textContent='Load failed · Tap to retry';$('main').onclick=()=>location.reload()
    });return
   }
   s.mode='won';sound('end')
  }
 }
 music(dt,s.scene,!!s.drag);
 for(const a of Object.values(s.pawns)){
  const m=a.moving;
  if(!m){a.run=0;continue}
  const u=clamp((m.age+=dt)/m.duration);
  a.run=Math.min(1,Math.sin(Math.PI*u)*2);a.p.lerpVectors(m.start,m.dest,u);
  a.p.y+=Math.sin(u*Math.PI)*m.arc;a.p.x+=Math.sin(u*Math.PI)*m.side;
  a.floor=Math.min(m.start.y,m.dest.y);
  if(u>=1){a.moving=null;a.run=0;a.floor=m.dest.y;m.then?.()}
 }
 s.hits=[];$('#meter').hidden=true;
 current.view?.(step,dt);
 cam.position.copy(eye);cam.position.x+=s.shake*Math.sin(s.time*103)*.17;
 cam.lookAt(look);fx.lens(delta);cam.updateMatrixWorld(true);
 for(const [id,h] of Object.entries(cast)){
  const a=s.pawns[id];const hand=h.draw(a,s.time);if(a)a.hand=hand
 }
 current.tick(step,dt);

 for(const b of bursts){
  if(!b.g.visible)continue;
  const u=(b.age+=dt/.85);if(u>=1){b.g.visible=false;continue}
  b.ball.material.uniforms.age.value=u;b.ball.scale.setScalar(.15+u**.5*1.25);b.halo.material.opacity=.83*(1-u);
  b.pulse.visible=u<.38;b.pulse.scale.setScalar(.3+u*5);b.pulse.rotation.x=.71;
  for(const {m,v} of b.bits){m.position.copy(v).multiplyScalar(.15+3*u**.65);m.position.y-=u*u*1.52}
 }
 fx.end(dt,s.scene!==2&&s.mode!=="won");ui();renderer.render(scene,cam)
}
