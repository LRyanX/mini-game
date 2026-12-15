import * as T from 'three';
import {group,ring,box,add,light,paint,glow,batch} from './art.js';
import {paths} from './timewheel.js';

const pi=Math.PI,half=pi/2,cyan=light(0x80fcff),metal=paint(0x638aaa,.76,.24),edge=paint(0xe5b568,.7,.25);
const pos=i=>[(i%2)*2-1,2-Math.floor(i/2)*2];
const map=[0x249aff,0xffdc20,0x1bff87,0xff2346,0xbc53ff,0xff7820];
export function dial(scene,cam){
 const root=group(scene),frame=group(root),circles=[],slots=[],gems=[];
 root.visible=false;
 const faceted=new T.OctahedronGeometry(.309,0);
 const scale=()=>8.36*cam.aspect;
 const height=()=>scale()/cam.aspect;
 for(const d of [1,-1]){
  const radius=Math.SQRT2;
  const plate=add(frame,new T.Mesh(new T.CircleGeometry(radius+.126,88),paint(0x081428,.32,.29)),0,d,-.17);
  ring(frame,metal,0,d,-.108,radius+.08,.079);
  ring(frame,light(0x307ab0),0,d,-.035,radius-.158,.014);
  const rotor=group(root,0,d,.01);
  ring(rotor,cyan,0,0,0,radius,.022);
  for(let j=0;j<64;j++){
   const a=pi*j/32,thick=j%4===0;
   box(rotor,thick?edge:metal,1.49*Math.sin(a),1.49*Math.cos(a),0,thick?.048:.019,thick?.112:.061,.04).rotation.z=-a
  }
  for(const sign of [d]){
   const m=group(rotor,0,sign*.93,.038);
   for(const k of [-1,1])box(m,cyan,k*.238,k*.063,0,.182,.048,.03).rotation.z=.7;
   for(const k of [-1,1])box(m,cyan,k*.238,-k*.063,0,.182,.048,.03).rotation.z=-.7;
  }
  ring(rotor,metal,0,0,0,.37,.055);
  ring(rotor,cyan,0,0,.04,.29,.019);
  for(let n=0;n<6;n++){
   const a=pi*n/3;
   box(rotor,metal,Math.cos(a)*.195,Math.sin(a)*.195,.04,.092,.205,.03).rotation.z=a+.42
  }
  glow(rotor,0x37dcff,0,0,.11,.67,.6);batch(rotor);circles.push(rotor)
 }
 for(let i=0;i<6;i++){
  const [x,y]=pos(i),c=map[i];
  const socket=group(frame,x,y,.071);
  add(socket,new T.Mesh(new T.CircleGeometry(.486,48),light(0x050b18)),0,0,.013);
  ring(socket,edge,0,0,.024,.5,.031);
  ring(socket,light(c),0,0,.047,.426,.045);
  // The number of marks repeats on the stone for colour-independent matching.
  for(let j=0;j<=i;j++){
   const a=(j-i*.5)*.205;
   box(socket,light(c),.559*Math.sin(a),.559*Math.cos(a),.05,.044,.055,.017).rotation.z=-a;
  }
  const good=group(root,x,y,.18);
  ring(good,light(0xcffff4),0,0,.04,.373,.018);
  glow(good,c,0,0,.04,1.15,.91);
  slots.push(good);
  const gem=group(root);
  const crystal=add(gem,new T.Mesh(faceted,new T.MeshStandardMaterial({color:c,metalness:.34,roughness:.19,flatShading:true,emissive:c,emissiveIntensity:.44})));
  const halo=glow(gem,c,0,0,0,.96,.65);
  const bars=group(gem,0,-.24,.23);
  for(let j=0;j<=i;j++)box(bars,light(0xfffaff),(j-i*.5)*.062,0,0,.037,.041,.02);
  gems.push({gem,crystal,halo})
 }
 batch(frame);
 return {
  reset(){root.visible=false},
  pick(x,y){return {rx:(x-.5)*scale(),ry:(y-.532)*height(),back:y>.858&&x>.69}},
  show(s,t){
   root.visible=true;const w=s.wheel,a=w.rot||s.aim;
   const f=Math.min(1,w.win/.45);
   root.position.set(0,-.032*8.36,-.31-8.36/(2*Math.tan(cam.fov*pi/360))).applyQuaternion(cam.quaternion).add(cam.position);
   root.quaternion.copy(cam.quaternion);
   root.position.lerp(cam.position,.58);root.scale.setScalar(.42*(1-.91*f*f));
   for(const [i,o] of circles.entries()){
    const active=a?.i===i;
    o.rotation.z=active?-a.angle*half:0;
    o.position.z=active?.039:.004
   }
   w.slots.forEach((id,i)=>{
    const {gem,crystal,halo}=gems[id],turn=a&&paths[a.i].includes(i);
    const [x,y]=pos(i),cy=a?.i?-1:1,angle=turn?-a.angle*half:0;
    slots[i].visible=i===id&&!turn;
    gem.position.set(x*Math.cos(angle)-(y-cy)*Math.sin(angle),cy+x*Math.sin(angle)+(y-cy)*Math.cos(angle),.31+.41*Math.sin(Math.abs(angle)*2));
    crystal.rotation.set(.17+.09*Math.sin(t*2+id),t*.95+id,.05);
    crystal.scale.y=1.06;
    halo.material.opacity=i===id?.98:.55;
    gem.scale.setScalar((turn?1.14:1)+.15*w.flash)
   })
  }
 }
}
