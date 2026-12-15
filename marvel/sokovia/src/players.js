import {panels} from './rigid.js';
import * as T from 'three';
import {V,group,add,orb,light,glow,box,ring,black,steel} from './art.js';
import {captain,geometry,texture} from './captain.js';
import {rig} from './armor.js';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {shadow} from './props.js';
const S=T.MathUtils.smoothstep;
export const names={cap:'Captain America',iron:'Iron Man',widow:'Black Widow',hawkeye:'Hawkeye',hulk:'Hulk',thor:'Thor',buster:'Hulkbuster',vision:'Vision',ultron:'Ultron'};
async function stark(scene){
 const armor=(await new GLTFLoader().loadAsync('./assets/ironman.glb')).scene;
 armor.rotation.x=-Math.PI/2;armor.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(armor,true),scale=2.08/b.getSize(V()).y;
 armor.scale.multiplyScalar(scale);armor.position.copy(b.getCenter(V()).multiplyScalar(-scale));
 armor.traverse(o=>{if(o.isMesh){o.material.metalness=.51;o.material.roughness=.42;o.material.envMapIntensity=1.4}});
 const root=group(scene),body=group(root),suit=rig(body,armor),jets=[];
 for(const d of [-1,1]){
  const jet=group(...suit.jet(d,true));orb(jet,light(0x28caff),0,-.38,0,.068,.48,.068);orb(jet,light(0xffffff),0,-.19,0,.085,.34,.085);glow(jet,0x2eb9ff,0,-.2,0,1.54);jets.push(jet)
 }
 return {root,pose({t,run,cast,guard}){
  suit.animate({flight:.59+run*.38,push:cast,turn:Math.sin(t),brake:guard*.5});
  body.rotation.x=run*.92;body.position.y=1.04+.085*Math.sin(3*t);
  for(const j of jets)j.scale.y=1+run*.86+Math.sin(t*33)*.12
  return suit.hand(1)
 }}
}
const pivots={
 buster:[2.47,1.97,.585,.769,1.407,.455],vision:[1.93,1.56,.208,.4,1.25,.194],ultron:[2.11,1.7,.25,.46,1.34,.22],
 hulk:[2.57,2.01,.47,.77,1.62,.37],thor:[2.05,1.61,.245,.45,1.34,.21],
 hawkeye:[1.91,1.55,.23,.416,1.27,.195],widow:[1.77,1.41,.187,.327,1.137,.148]
};
async function ally(scene,id){
 const giant=id==='hulk',hammer=id==='thor',archer=id==='hawkeye';
 const [src,map,gear]=await Promise.all([fetch('./assets/squad/'+id+'.obj').then(r=>r.text()),texture('squad/'+id+'-Body.png'),['hulk','ultron','vision'].includes(id)?null:id==='buster'?texture('squad/buster-Glow.png'):texture('squad/'+id+'-Weapon.png')]);
 const [geo,accessory]=geometry(src),[h,shoulder,width,elbow,ey,seam]=pivots[id];
 // Each atlas occupies one tile. Move the source UV tile back into [0,1].
 const tile=({widow:1,thor:1,ultron:-1})[id]||0;
 if(tile)for(const part of [geo,accessory]){const uv=part.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)-tile)}
 const root=group(scene),bones=[],arms=[],legs=[];
 const bone=(p,...pos)=>{const b=add(p,new T.Bone(),...pos);bones.push(b);return b};
 const hip=bone(root,0,h*.49,0),back=bone(hip,0,h*.1,0),head=bone(back,0,h*.262,0);
 for(const d of [1,-1]){
  const arm=bone(back,d*width,shoulder-h*.59,-.04),fore=bone(arm,d*(elbow-width),ey-shoulder,-.018);
  arms.push([arm,fore]);const leg=bone(hip,d*h*.066,0,0),knee=bone(leg,0,-h*.229,0);legs.push([leg,knee])
 }
 const metal=id==='ultron'||id==='buster';
 const skeleton=new T.Skeleton(bones);root.updateMatrixWorld(true);skeleton.calculateInverses();
 const awaitShine=metal?await texture("squad/"+id+"-Shine.png"):null;
 const rigid=id==='buster'?panels(src):null;
 function bind(g,m,equipment){
  const a=g.attributes.position,ids=[],ws=[];
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),u=Math.abs(x),y=a.getY(i),z=a.getZ(i),base=x>0?3:7;
   let j=0,k=1,w=S(y/h,.49,.65);
   const cloak=(hammer||id==='vision')&&z<-.152&&y<1.58;
   if(rigid){j=k=rigid[+equipment][i]}
   else if(giant&&u>.81){j=k=base+1}
   else if(equipment&&id!=='buster'){j=k=hammer?8:archer?(y>1.46&&Math.abs(z)<.3?1:8):base+1}
   else if(cloak){j=k=1}
   else if(y>h*.84&&u<width){j=1;k=2;w=S(y/h,.84,.9)}
   else if(u>seam&&(y>h*.453||u>width*1.35)&&y<shoulder+h*.087){
    j=1;k=base;w=S(u,seam,width*1.25);
    if(u>width*1.25){j=base;k=base+1;w=S((u-elbow)*.65+(ey-y)*.75,-.05*h,.05*h)}
   }else if(y<h*.516){j=base+2;k=j+1;w=S(-y/h,-.32,-.22);if(y>h*.4){j=0;k=base+2;w=S(-y/h,-.516,-.41)}}
   ids.push(j,k,0,0);ws.push(1-w,w,0,0)
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(ws,4));
  const mat=new T.MeshPhongMaterial({map:m,shininess:metal?47:15,specular:metal?0x787379:0x292928,side:T.DoubleSide});
  if(metal){mat.specularMap=awaitShine;mat.envMap=scene.environment;mat.reflectivity=.11;mat.combine=T.MixOperation}
  if(id==='buster'&&equipment){mat.emissive.setHex(0x9feeff);mat.emissiveMap=m}
  const mesh=new T.SkinnedMesh(g,mat);mesh.frustumCulled=false;mesh.userData.gear=equipment;root.add(mesh);mesh.bind(skeleton,new T.Matrix4())
 }
 bind(geo,map,false);if(gear)bind(accessory,gear,true);
 const gamma={value:1},specs=group(head,0,.223,.313);
 if(giant){
  const mesh=root.children.find(m=>m.isSkinnedMesh);
  // Fade in gamma pigmentation along the limbs, leaving the original UVs and hair intact.
  mesh.material.onBeforeCompile=p=>{
   p.uniforms.gamma=gamma;
   p.vertexShader='varying vec3 rest;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rest=position;');
   p.fragmentShader='varying vec3 rest;uniform float gamma;\n'+p.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float x=abs(rest.x),y=rest.y;
   vec3 base=diffuseColor.rgb;
   float lum=dot(base,vec3(.23,.68,.09));
   vec3 skin=min(vec3(1.),vec3(2.8,1.53,1.03)*lum+vec3(.036,.011,.004));
   if(y>2.43&&lum<.04||y>2.36&&rest.z<.16)skin=base*.49;
   vec3 cloth=vec3(.071,.171,.278)*(.51+lum*1.65);
   if(y<1.32)cloth=vec3(.051,.054,.075)*(.57+lum*1.75);
   if(y<.14)cloth*=.27;
   if(y>1.3&&abs(rest.x)<.012)cloth*=.45;
   if(y>1.36&&abs(rest.x)<.013&&fract(y*9.)<.17)cloth=vec3(.35);
   float human=step(2.16,y)*(1.-step(.21,x))+step(.95,x);
   if(y>2.02&&x<(y-2.02)*.73)human=1.;
   float spread=smoothstep(.15,.68,gamma+.18*x+.15*(2.3-y)*step(1.25,y));
   float tear=smoothstep(.28,.64,gamma+.17*x+.04*sin(y*47.+x*16.));
   diffuseColor.rgb=mix(cloth,mix(skin,base,spread),max(tear,min(1.,human))); `);
  };
  for(const d of [-1,1]){
   const rim=ring(specs,black,d*.074,0,0,.065,.007);rim.scale.y=.66;
   box(specs,black,d*.13,0,-.092,.009,.011,.19)
  }
  box(specs,black,0,0,0,.037,.012,.012);
 }
 if(id==='vision')glow(head,0xffc43a,0,.167,.18,.36,.95);
 if(id==='ultron')for(const d of [-1,1])glow(head,0xff1900,.058*d,.201,.205,.36,.78);
 return {root,pose({t,run,cast,guard,lift=0,change=1,crouch=0,lean=0,punch=0,windup=0,recoil=0,side=1}){
   if(giant){
    gamma.value=change;specs.visible=change<.42;
    const grow=S(change,0,1);
    root.scale.set(.421+.772*grow,.714+.469*grow,.456+.719*grow);
    back.scale.set(1,1,1);
    head.scale.set(1.54-.54*grow,1.01,.98+(.41*(1-grow)));
    specs.rotation.z=-.18*change;specs.position.set(0,.148-.121*change,.354);
    for(const [arm,fore] of arms){
     arm.scale.set(.73+.27*grow,.94+.06*grow,.7+.3*grow);
     fore.scale.set(.91+.09*grow,.96+.04*grow,1);
    }
   }else if(id==='buster')root.scale.setScalar(1.19);
   const gait=Math.sin(t*12)*run;
   hip.position.y=h*(.49-.044*guard-.124*crouch+.024*Math.abs(gait))+.017*Math.sin(t*3);
   back.rotation.set(.21*run+cast*.17-.18*lift+.66*crouch+lean,cast*(giant?.29:.43)+gait*.12,0);
   head.rotation.set(-run*.14-.16*lift,-.29*cast+.14*Math.sin(t*1.48),0);
   arms.forEach(([a,b],i)=>{
    const d=i?-1:1,reach=(i||giant?1:.64)*cast;
    a.rotation.set(.68*gait*d-1.51*reach-lift*(i||giant?2.32:1.03),d*(reach*.17-.11),d*(-.43+guard*.3+lift*.23+(giant?.22*(1-change):0)),'YXZ');
    b.rotation.x=-.48-.46*run+.28*reach;
    if(punch||windup||recoil){
     const arm=d===side;
     a.rotation.x+=arm?windup*.88-punch*1.56:.34*punch-.68*windup;
     a.rotation.y+=d*(windup*.39-(arm?.24:.16)*punch);
     a.rotation.z+=d*(.11*windup-.27*punch+.59*recoil);
     b.rotation.x+=arm?-.72*windup+.48*punch:-.34*punch;
     back.rotation.y+=side*(punch*.26-windup*.34);
     head.rotation.x-=recoil*.32
    }
    legs[i][0].rotation.set(-.12-crouch*.89+d*gait*.79-.48*guard+.19*lift*d,0,d*(.09+.12*cast));
    legs[i][1].rotation.x=.16+1.44*crouch+.8*guard+Math.max(0,d*gait)*.83
   });
   return arms[1][1].localToWorld(V(-.16,-.19,.12))
 }}
}
export async function loadHero(scene,id){
 const obj=await (id==='cap'?captain(scene):id==='iron'?stark(scene):ally(scene,id));
 const {root,shield}=obj;
 // Free the carried mesh only during a throw. The grip model stays on the skeleton.
 const gear=root.children.find(o=>o.userData.gear);
 let loose=null;
 if(id==='thor'&&gear){
  const shape=gear.geometry.clone();shape.center();
  loose=add(scene,new T.Mesh(shape,gear.material));loose.castShadow=true;loose.visible=false;
 }
 const phasing=id==='vision'?root.children.find(o=>o.isSkinnedMesh).material:null;
 if(phasing)phasing.transparent=true;
 const shade=shadow(scene,0,0,id==='hulk'?2.6:1.9,1.35);
 root.visible=shade.visible=false;if(shield)shield.visible=false;
 return {...obj,shade,draw(a,t){
  root.visible=shade.visible=!!a;if(shield)shield.visible=!!a;
  if(loose){
   loose.visible=!!a?.weapon;gear.visible=!loose.visible;
   if(loose.visible){loose.position.copy(a.weapon);loose.rotation.set(a.spin??0,a.weaponYaw||0,a.roll??.17)}
  }
  if(!a)return;
  if(phasing){
   phasing.opacity=1-.73*(a.phase||0);
   phasing.emissive.setRGB(.52,.21,.028).multiplyScalar(a.phase||0);
   phasing.depthWrite=!a.phase
  }
  if(id==='ultron')root.scale.setScalar(a.size||1);
  root.position.copy(a.p);root.rotation.set(a.pitch||0,a.yaw,a.tilt||0);
  shade.position.set(a.p.x,a.floor+.028,a.p.z);shade.visible=a.p.y-a.floor<3.3;
  const hand=obj.pose({t,run:a.run,cast:a.cast,guard:a.guard,lift:a.lift,draw:0,yaw:0,pitch:0,hit:0,change:a.change,crouch:a.crouch,lean:a.lean,punch:a.punch,windup:a.windup,recoil:a.recoil,side:a.side});
  if(shield){
   shield.position.copy(hand);shield.position.z+=.16;shield.position.x-=.062;
   shield.rotation.set(-.31+a.guard*.2,-.43+.34*Math.sin(a.yaw),a.guard*.18);shield.scale.setScalar(1.28);
   if(a.weapon){shield.position.copy(a.weapon);shield.rotation.set(1.19,.28,a.spin||0)}
  }
  return hand
 }}
}
