import {continuity} from './cuts.js';
import * as T from 'three';
import {V,group,add,box,orb,light,glow,ring,black,steel,gold,paint,batch} from './art.js';
import {loadHero,names} from './players.js';
import {texture} from './captain.js';
import {model} from './props.js';
import {weather} from './storm.js';
import {fireball} from './blast.js';
import {wake,mute,music,sound} from './audio.js';
export const $=id=>document.querySelector(id),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),TAU=2*Math.PI;
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.055,470),cast={},assets={},fx=weather(scene,cam);
export const {bolt,beam,line}=fx;
const canvas=$('canvas'),r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}),sun=add(scene,new T.DirectionalLight(0xffedd3,2.43),4,9,6),rim=add(scene,new T.DirectionalLight(0x73cfff,2.39),-3,4,-7);
const ambient=add(scene,new T.HemisphereLight(0xebf6ff,0x997696,1.49));
scene.fog=new T.FogExp2(0x988185,.024);
// Restrict the shadow frustum to the foreground contact area.
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:29});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.026;
let lens=.416;
function resize(){r.setPixelRatio(Math.min(devicePixelRatio,1.55));r.setSize(canvas.clientWidth,canvas.clientHeight,false);cam.aspect=canvas.clientWidth/canvas.clientHeight;cam.fov=Math.atan(lens/cam.aspect)*360/Math.PI;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(canvas);resize();
export const s={i:0,t:0,time:0,elapsed:0,mode:'load',hp:3,saved:0,retries:0,pawns:{},targets:[],info:{},hint:'',story:'',skills:[],hits:0};
export function view(from,to,w=.416){
 if(Math.abs(lens-w)>.0001){lens=w;cam.fov=Math.atan(w/cam.aspect)*360/Math.PI;cam.updateProjectionMatrix()}
 cam.position.set(...from);cam.lookAt(...to);cam.updateMatrixWorld(true)
}
export function sky(c,d=.019,l=.87){scene.fog.color.setHex(c);scene.fog.density=d;scene.backgroundIntensity=l;scene.environmentIntensity=.67;sun.intensity=2.4*l+.52;ambient.intensity=1.08+l*.5;rim.intensity=2.47}
export function project(p){const a=p.clone().project(cam);return {x:.5+.5*a.x,y:.5-.5*a.y}}
export function mark(id,p,text,c='#ffdf8d',pct=null,dy=-.05){
 const q=project(p);s.targets.push({id,x:clamp(q.x,.112,.888),y:clamp(q.y+dy,.19,.755),text,c,pct})
}
export function actor(id,x=0,y=0,z=0,yaw=0){
 return s.pawns[id]={id,p:V(x,y,z),floor:y,yaw,cast:0,guard:0,tilt:0,lift:0,run:0,lean:0,crouch:0,change:1,hand:V(x,y+1.3,z)}
}
export function tell(story,hint,...skills){s.story=story;s.hint=hint;s.skills=skills}
const bridge=continuity(cam);
let alert=0,inv=0,nextIn=0;
export function flash(text,d=1.22){$('#title').textContent=text;alert=d}
export function hurt(msg){
 if(inv>0||s.mode!=='play')return;
 s.hp--;inv=1.17;flash(msg,1.07);sound('hit');fx.hit(cam.localToWorld(V(0,-1,-3)),.26,0xff4f19);
 if(s.hp<=0)result(false,msg)
}
export function finish(d=.45){
 if(s.mode!=='play')return;
 s.mode='out';s.drag=null;
 const slot=levels[s.i].slot;
 nextIn=slot===8?d:Math.max(.78,d);
 if(slot<8){bridge.set('out',slot,nextIn);sound('pass',slot%2?29:71,.81)}
}
const pop=Array.from({length:7},()=>{const g=group(scene),fire=fireball(g);g.visible=false;return {g,fire,t:9}});
export function boom(p,k=1,c=0xff681c){
 const a=pop.find(a=>!a.g.visible)||pop.reduce((a,b)=>a.t>b.t?a:b);
 a.g.visible=true;a.t=0;a.g.position.copy(p);a.g.scale.setScalar(k);
 fx.hit(p,k,c,k>=1.2);sound('boom',project(p).x*100)
}
export function pillar(p,h=12,c=0x55bcff){
 for(let i=0;i<3;i++)bolt(p.clone().add(V((i-1)*3,h,Math.sin(i*5)*4)),p,c,.061+.042*i,3)
}
export function gem(parent,c,n=1){
 const p=group(parent);
 add(p,new T.Mesh(new T.OctahedronGeometry(.57),light(c)));
 for(let i=0;i<2;i++){const disc=ring(p,i?light(c):gold,0,0,0,.77+i*.11,.052);disc.rotation.x=i*1.3}
 glow(p,c,0,0,0,3.7);p.scale.setScalar(n);return p
}
export function pedestrian(p,i,child=false){
 const g=group(p),skin=paint([0xd59d7c,0xab6c4a,0xe1af89][i%3]),shirt=paint([0x174047,0x897366,0xc49737,0x803c37,0x384b75][i%5]);
 const a=group(g);
 orb(a,skin,0,1.53,0,.16,.205,.168);orb(a,black,0,1.624,-.026,.173,.131,.17);
 box(a,shirt,0,1.06,0,.48,.61,.32,.121);batch(a);
 const legs=[-1,1].map(d=>{const leg=group(g,d*.125,.815,0),arm=group(g,d*.257,1.27,0);box(leg,black,0,-.393,0,.19,.767,.232,.076);box(arm,shirt,0,-.237,0,.144,.587,.16,.057);orb(arm,skin,0,-.54,0,.078,.104,.086);return {leg,arm,d}});
 g.scale.setScalar(child?.59:.97);
 return {g,run(t,v=1){for(const {leg,arm,d} of legs){leg.rotation.x=d*v*Math.sin(t*12+i)*.77;arm.rotation.x=-leg.rotation.x-.24}}}
}
const cache={};
export function asset(id){
 return cache[id]??=(['rock','asphalt'].includes(id)?texture(id+'.jpg'):model(id)).then(a=>assets[id]=a)
}
export function hero(id){return cache[id]??=loadHero(scene,id).then(a=>{a.root.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=true});return cast[id]=a})}
const levels=[],labels=[],checkpoints=[];
let live,chapter,loading=false,oldBar='',oldSkills='';
const put=(id,t)=>{const o=$(id);if(o.textContent!==t)o.textContent=t};
function ui(){
 const end=['win','lost'].includes(s.mode);
 $('#life').hidden=$('footer').hidden=end;
 if(!s.ready)return;
 const key=s.hp+'-'+s.i;
 if(key!==oldBar){
  oldBar=key;put('h1',levels[s.i].title);put('#no',String(levels[s.i].slot+1).padStart(2,'0')+' / 09');
  $('#bars').innerHTML=levels.map((a,i)=>'<i class="'+(i<s.i?'past':i===s.i?'here':'')+'"></i>').join('');
  $('#life').innerHTML=[0,1,2].map(i=>'<i class="'+(i>=s.hp?'lost':'')+'"></i>').join('')
 }
 put('#story',s.story);put('#tip',s.hint);
 const sk=s.skills.join('|');
 if(oldSkills!==sk){
  $('aside').innerHTML=s.skills.map(m=>'<span class="'+(m[0]==='-'?'dim':m[0]==='+'?'gold':'')+'">'+m.replace(/^[-+]/,'')+'</span>').join('');oldSkills=sk
 }
 const items=end?[]:s.targets;
 items.forEach((q,i)=>{
  const el=labels[i]??=$('#labels').appendChild(document.createElement('div'));
  el.hidden=false;el.style.left=q.x*100+'%';el.style.top=q.y*100+'%';el.style.setProperty('--c',q.c);
  if(el.dataset.text!==q.text||!!el.firstElementChild!==(q.pct!==null)){
   el.dataset.text=q.text;el.textContent=q.text;
   if(q.pct!==null)el.appendChild(document.createElement('i')).appendChild(document.createElement('b'))
  }
  if(q.pct!==null)el.firstElementChild.firstElementChild.style.width=clamp(q.pct)*100+'%'
 });
 labels.slice(items.length).forEach(o=>o.hidden=true);
 $('#title').style.opacity=end?0:clamp(alert*4);
 $('#shade').style.boxShadow=inv>.82?'inset 0 0 68px #fc2a18c0':'inset 0 0 45px #10091855'
}
function result(win,msg){
 s.mode=win?'win':'lost';s.drag=null;$('article').hidden=false;
 put('small',win?'Sokovia  /  Evacuation complete':levels[s.i].title);
 put('h2',win?'Last Flight Out':'Mission Failed');
 put('p',win?(levels[0].slot?'Run complete · ':'Rescued '+s.saved+' · ')+Math.floor(s.elapsed/60)+'m '+Math.floor(s.elapsed%60)+'s\nA new team assembles. Far away, Thanos puts on the Infinity Gauntlet.':msg);
 put('#again',win?'Play again':'Retry chapter');sound(win?'end':'alarm')
}
function build(i){
 const a=levels[i];if(!a)return;
 if(!a.g){a.g=group(scene);a.g.visible=false;a.build=Promise.all(a.assets.map(id=>names[id]?hero(id):asset(id))).then(()=>a.setup(a.g))}
 return a.build
}
async function enter(i,retry=false){
 loading=true;s.ready=false;
 if(live)live.visible=false;
 const reset=await build(i);
 if(retry){s.saved=checkpoints[i];s.retries++}else checkpoints[i]=s.saved;
 Object.assign(s,{i,t:0,hp:3,drag:null,pawns:{},targets:[],info:{},mode:i&&!retry?'play':'ready',ready:true});
 alert=inv=0;fx.reset();pop.forEach(a=>a.g.visible=false);
 live=levels[i].g;live.visible=true;
 live.traverse(m=>{if(m.isMesh&&m.material.isMeshStandardMaterial&&!m.material.transparent)m.receiveShadow=true});chapter=reset();loading=false;
 if(i&&!retry)bridge.set('in',levels[i].slot-1,.86);
 else bridge.set('',0,0);
 $('article').hidden=true;
 if(i+1<levels.length)setTimeout(()=>build(i+1)?.catch(fail),180)
}
function fail(e){console.error(e);loading=true;bridge.set('',0,0);put('#tip','Disconnected · Tap to reload');canvas.onclick=()=>location.reload()}
function input(k,e){
 if(!s.ready||loading||bridge.incoming||!['ready','play'].includes(s.mode))return;
 const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
 if(k==='start'){
  if(s.drag)return;canvas.setPointerCapture(e.pointerId);wake();s.mode='play';s.drag={pointer:e.pointerId,x,y,dx:0,dy:0,px:x,py:y,t:s.t,used:false}
 }
 const d=s.drag;if(!d||e.pointerId!==d.pointer)return;
 const q={x,y,dx:x-d.x,dy:(y-d.y)/cam.aspect,mx:x-d.px,my:(y-d.py)/cam.aspect};d.px=x;d.py=y;
 const target=s.targets.find(o=>Math.abs(x-o.x)<.126&&Math.abs(y-o.y)<.049)?.id;
 chapter.input(k,q,d,target);
 // In group fights a change of direction starts another move without lifting.
 const dx=x-(d.anchorX??d.x),dy=(y-(d.anchorY??d.y))/cam.aspect;
 if((!d.used||chapter.chain)&&k!=='cancel'&&Math.hypot(dx,dy)>.092){
  const facing=Math.abs(dx)>Math.abs(dy)*.88?dx>0?'right':'left':dy>0?'down':'up';
  d.anchorX=x;d.anchorY=y;
  if(d.facing!==facing){
   d.used=true;d.facing=facing;chapter.input(facing,q,d,target)
  }
 }
 if(k==='end'||k==='cancel'){if(!d.used&&s.t-d.t<.65&&k==='end')chapter.input('tap',q,d,target);s.drag=null}
}
for(const [ev,k] of Object.entries({down:'start',move:'move',up:'end',cancel:'cancel'}))canvas['onpointer'+ev]=e=>input(k,e);
$('#volume').onclick=()=>{wake();const off=mute();$('#volume').classList.toggle('muted',off);$('#volume').setAttribute('aria-label',off?'Unmute':'Mute')};
$('#again').onclick=()=>{if(s.mode==='win'){s.saved=s.elapsed=s.retries=s.hits=0;enter(0).catch(fail)}else enter(s.i,true).catch(fail)};
export async function start(list){
 levels.push(...list);
 const sky=await texture('sky.jpg');sky.mapping=T.EquirectangularReflectionMapping;scene.environment=scene.background=sky;
 await enter(0);
 let prior=0;
 function draw(now){
  const delta=clamp((now-prior)/1000,0,.064);prior=now;
  if(!loading&&!document.hidden){
   const dt=fx.step(delta),step=s.mode==='play'&&!bridge.incoming?dt:0;
   s.time+=dt;s.t+=step;s.elapsed+=step;inv=Math.max(0,inv-dt);alert-=dt;s.targets=[];
   music(dt,levels[s.i].slot,!!s.drag);
   chapter.tick(step,dt);bridge.step(s,dt);
   for(const [id,obj] of Object.entries(cast)){const a=s.pawns[id],hand=obj.draw(a,s.time);if(a)a.hand=hand}
   pop.forEach(a=>{if(!a.g.visible)return;a.t+=dt/1.1;a.fire.material.uniforms.age.value=a.t;if(a.t>=1.1)a.g.visible=false});
   fx.lens(dt);fx.end(dt,s.mode!=='win');ui();r.render(scene,cam);
   if(s.mode==='out'&&(nextIn-=dt)<=0){if(s.i===levels.length-1)result(true);else enter(s.i+1).catch(fail)}
  }
  requestAnimationFrame(draw)
 }
 requestAnimationFrame(draw)
}
