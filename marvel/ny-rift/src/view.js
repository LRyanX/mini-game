import * as T from 'three';
import {V,rod,orient,light} from './art.js';
import {action} from './action.js';
import {cast} from './cast.js';
import {buildCity} from './city.js';
import {invasion} from './invasion.js';
import {clamp,mix} from './mission.js';
export async function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.075,540);
 scene.fog=new T.FogExp2(0xe8b698,.0076);
 const key=new T.DirectionalLight(0xffdfbe,2.64);key.position.set(-9,12,7);scene.add(key);
 const back=new T.DirectionalLight(0x9edbff,2.15);back.position.set(6,8,-9);scene.add(back);
 scene.add(new T.HemisphereLight(0xfff5ef,0x9494b5,1.72));
 const [heroes,city]=await Promise.all([cast(scene),buildCity(scene)]);
 const {iron,spider,animate,hand}=heroes,drawFoes=invasion(scene);
 const thread=rod(scene,light(0xffffff),[0,0,0],[1,1,1],.012);
 let w,h,fov,previous=-1,cross=0;
 const frozen=document.createElement('canvas'),copy=frozen.getContext('2d');
 let snapped=false;
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.55));renderer.setSize(w,h,false);
  camera.aspect=w/h;fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.556,.266/camera.aspect)));
 }
 resize();new ResizeObserver(resize).observe(canvas);
 const toScreen=p=>{const v=p.clone().project(camera);return {x:(v.x+1)*w/2,y:(1-v.y)*h/2}};
 function draw(s,dt){
  const {mode,t,x,y,d,kind}=s,ready=mode==='ready',won=mode==='won',intro=ready||won;
  const web=!won&&!s.flying,bob=Math.sin(t*3.1)*.056;
  const attack=won?-1:s.attack,catching=kind==='S';
  const blast=!intro&&s.done&&s.move&&!catching?Math.max(0,1-s.after*2.45):0;
  const pull=s.move?T.MathUtils.smoothstep(attack,0,.42)*(1-T.MathUtils.smoothstep(attack,.49,.82)):0;
  const shake=mode==='hurt'?.21*Math.exp(-s.hurt*4):blast*.134;
  const final=s.final&&!won;
  const shot=s.index*10+s.part;
  if(previous!==shot){
   cross=snapped?.39:0;previous=shot;snapped=false;
  }
  cross=Math.max(0,cross-dt);
  const exit=s.done&&!s.final?T.MathUtils.smoothstep(s.after/s.delay,.55,1):0;
  const warp=Math.max(exit,cross/.39);
  camera.fov=fov+blast*6+s.pulse*3+warp*7;camera.updateProjectionMatrix();
  iron.visible=spider.visible=true;
  if(won){
    camera.position.set(0,.24,-d+4.85);camera.lookAt(0,.39,-d);
    iron.position.set(-.47,.038+bob,-d+.26);iron.rotation.set(-.062,.34,-.11,'YXZ');
    spider.position.set(.59,-.06-bob,-d+.08);spider.rotation.set(-.11,-.39,.14,'YXZ');
    iron.scale.setScalar(1.08);spider.scale.setScalar(1.16);
  }else{
    const fly=s.flying,ax=fly?.79*x:0,ay=fly?.76*y-1.16:0;
    camera.position.set(ax+shake*Math.sin(79*t),ay+1.46+shake*Math.sin(62*t),-d+8.1-.34*pull+(final?Math.sin(s.after*1.65)*.95:0));
    camera.lookAt(ax,ay+.63,-d-16);
    const lean=clamp(s.vx*.023,-.62,.62),rise=clamp(s.vy*.012,-.37,.37);
    if(fly){
     iron.position.set(x+.45,y-.47+bob,-d+.12);
     iron.rotation.set(.96+rise,Math.PI-lean*.68,-lean,'YXZ');iron.scale.setScalar(1.03);
     spider.position.set(x-.66,y-.82+.18*Math.sin(5*t),-d-.94);
     spider.rotation.set(.69+rise,Math.PI-.42,-.52-lean*.48,'YXZ');spider.scale.setScalar(1.09);
    }else{
     const turn=s.index===0?T.MathUtils.smoothstep(s.elapsed,0,.34):1;
     const steer=0;
     const recoil=attack>0?Math.sin(Math.PI*clamp((attack-.48)/.54,0,1)):0;
     spider.position.set(-1.07+.089*Math.cos(t*3)+.18*pull+.15*(1-turn),-.52+.11*Math.sin(t*3)-pull*.25,-d+.54+.32*pull);
     spider.rotation.set(-.12+.4*pull,mix(.43,Math.PI-.32,turn),-.12-.26*pull+.09*Math.cos(t*4),'YXZ');
     spider.scale.setScalar(mix(1.28,1.1,turn));
     const dx=s.carrying?.179:.108;
     iron.position.set((s.carrying?.55:.91)+steer*dx*x+.05*Math.sin(t*2)+.11*recoil,-.56+bob+.17*pull-.24*recoil+steer*(y-1.3)*(s.carrying?.21:.076),-d+.17+.32*recoil-(s.carrying?3.1:0));
     const aim=s.move?.center??(steer?{x,y,z:16}:null);
     const yaw=aim?Math.atan2(iron.position.x-aim.x,aim.z)+.12:.24;
     const pitch=aim?Math.atan2(aim.y-iron.position.y,aim.z):.25;
     iron.rotation.set(pitch*turn+.1*pull-.28*recoil,mix(-.39,-Math.PI+yaw,turn),-.09+.22*recoil-.62*steer*lean,'YXZ');
     iron.scale.setScalar(mix(1.26,1.08,turn));
    }
  }
  const pose=heroes.pose=action(s,heroes,camera,fov);
  camera.updateMatrixWorld();
  animate(t,pull+(s.powered&&web?.36:0),web?.82:.38,intro?.13:.67+blast*.57+pose.jet,pose);
  thread.visible=!won&&((s.flying&&s.held&&pose.swing>.42)||pose.swing>.55&&s.web&&kind!=='S');
  if(thread.visible)orient(thread,hand(pose.side===1?'Left':'Right'),V(pose.side*14,18,-d-17),.019);
  city.update(s,camera,web||won);
  if(intro)city.target.visible=false;
  city.rift.root.visible=!won;
  if(web){city.rift.root.position.set(0,20,-d-61);city.rift.root.scale.setScalar(17)}
  const points=drawFoes(s,heroes,city,toScreen);
  const project=o=>toScreen(V(o.x,o.y,-d-o.z));
  renderer.render(scene,camera);
  if(s.done&&!s.final&&!snapped&&s.after/s.delay>.73){
   frozen.width=canvas.width;frozen.height=canvas.height;copy.drawImage(canvas,0,0);snapped=true;
  }
  return {w,h,points,blast,cross:cross/.39,frozen,warp,
    finger:project({x:s.tx,y:s.ty,z:16}),pilot:toScreen(iron.position),spider:toScreen(spider.position)};
 }
 return {draw,bones:Object.keys(heroes.bones)};
}
