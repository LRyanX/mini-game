import {V} from './art.js';
// Incoming and outgoing camera poses are expressed relative to the same
// object in each set. No screenshots are used during a cut.
const shots=[
 ['face','Johannesburg','Hulk breaks loose. Tony deploys the Hulkbuster.'],
 ['sky','Seoul','Ultron is moving the Cradle.'],
 ['box','Avengers Tower','The Cradle holds Ultron’s new body.'],
 ['light','Sokovia','The city is rising. Get the civilians out.'],
 ['church','Church Square','Keep Ultron away from the core.'],
 ['archer','East Bridge','Hawkeye spots one last child.'],
 ['enemy','Above Sokovia','Pietro has fallen. Cut off Ultron’s escape.'],
 ['fall','Last Flight','Ultron is offline. The city is still falling.']
];
const pose=(at,x,y,z)=>[at.clone().add(V(x,y,z)),at];
function anchor(type,s,enter){
 const p=id=>s.pawns[id]?.p.clone()||V(2.62,.04,1.51);
 switch(type){
  case 'face':return pose(p('hulk').add(V(0,2.48,.14)),.64,.04,2.12);
  case 'box':return pose(enter?V(0,1.13,0):V(-1.29,1.13,-3.37),.47,2.25,1.87);
  case 'church':return enter?pose(V(.8,7.01,-10),1.18,1.7,14.4):pose(V(0,5.32,-7.29),.6,.86,7.31);
  case 'archer':return pose(p('hawkeye').add(V(0,1.42,0)),1.52,.33,2.35);
  case 'enemy':return pose(p('ultron').add(V(0,1.41,.08)),1.15,-.05,2.97);
  case 'light':return enter?pose(V(0,12,-9),1.14,9.76,15.27):pose(p('vision').add(V(0,1.74,.18)),.2,.11,1.22);
  case 'fall':return enter?pose(V(0,3.7,-26),5.1,10.76,17.4):pose(V(0,-13,-8),4.49,17.6,11);
  default:return enter?pose(V(0,33,-6),1.1,-26,9.7):pose(V(0,26,0),1.12,-21,8.7)
 }
}
const smooth=v=>Math.min(1,Math.max(0,v))**2*(3-2*Math.min(1,Math.max(0,v)));
export function continuity(cam){
 const host=document.querySelector('main');
 const panel=host.querySelector('#pass')||host.appendChild(document.createElement('div'));
 panel.id='pass';
 const caption=panel.querySelector('strong')||panel.appendChild(document.createElement('strong'));
 const line=panel.querySelector('span')||panel.appendChild(document.createElement('span'));
 let source,dir='',left=0,total=0;
 function set(mode,slot,d){
  dir=mode;left=total=d;source=shots[slot];
  host.classList.toggle('changing',!!dir);
  if(!dir){panel.style.opacity=0;return}
  panel.className=source[0];caption.textContent=source[1];line.textContent=source[2]
 }
 function step(s,dt){
  if(!dir)return;
  const entering=dir==='in',k=entering?left/total:1-left/total;
  const progress=smooth(k),[eye,target]=anchor(source[0],s,entering);
  const q=cam.quaternion.clone(),from=cam.position.clone();
  cam.position.copy(eye);cam.lookAt(target);cam.quaternion.slerp(q,1-progress);
  cam.position.lerp(from,1-progress);
  // Arc over shoulders and fly around scenery instead of passing through it.
  const arc=Math.sin(progress*Math.PI);
  if(entering&&source[0]==='face'){
   cam.position.y+=arc*1.69;cam.position.x+=arc*2.3;
   cam.lookAt(V(0,1.44,0).lerp(target,progress))
  }
  if(source[0]==='box')cam.position.y+=arc*.92;
  if(source[0]==='archer')cam.position.y+=arc*1.04;
  cam.rotateZ(arc*(entering?-.028:.028));cam.updateMatrixWorld(true);
  panel.style.opacity=String(smooth(k*1.91));
  panel.style.setProperty('--seam',String(smooth((k-.64)/.36)));
  if((left-=dt)<=0&&entering)set('',0,0)
 }
 return {set,step,get incoming(){return dir==='in'}}
}
