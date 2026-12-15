import * as T from 'three';
import {V,group,add,orb,light,glow} from './art.js';
import {captain,geometry,texture} from './captain.js';
import {rig} from './armor.js';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {shadow} from './props.js';
const S=T.MathUtils.smoothstep;
export const names={cap:'Captain America',iron:'Iron Man',widow:'Widow',hawkeye:'Hawk',hulk:'Hulk',thor:'Thor',loki:'Loki'};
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
async function prince(scene){
 const root=group(scene),body=group(root);
 const [raw,meta]=await Promise.all(['bin','json'].map(async e=>{const r=await fetch('./assets/squad/loki.'+e);return e==='bin'?r.arrayBuffer():r.json()}));
 const tex=await Promise.all(meta.map(([name])=>texture('squad/'+name)));
 let seek=0;
 meta.forEach(([name,n,f],i)=>{
  const a=new T.InterleavedBuffer(new Float32Array(raw,seek,n*5),5);seek+=n*20;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0));geo.setAttribute('uv',new T.InterleavedBufferAttribute(a,2,3));
  geo.setIndex(new T.BufferAttribute(new Uint32Array(raw,seek,f),1));seek+=f*4;geo.computeVertexNormals();
  const m=new T.MeshStandardMaterial({map:tex[i],metalness:.22,roughness:.57,side:T.DoubleSide,alphaTest:i?0:.37});
  const mesh=new T.Mesh(geo,m);mesh.name=name;body.add(mesh)
 });
 body.scale.setScalar(.000128);
 return {root,scepter:body.getObjectByName("Scepter_D.png"),pose({t,run}){body.rotation.z=.031*Math.sin(t*2);body.rotation.x=run*.2;body.position.y=.04+.06*Math.sin(t*3);return root.localToWorld(V(.63,1.95,0))}}
}
// Rest pose measurements from the four supplied OBJ files, in their native units.
const pivots={
 hulk:[2.57,2.01,.47,.77,1.62,.37],thor:[2.05,1.61,.245,.45,1.34,.21],
 hawkeye:[1.91,1.55,.23,.416,1.27,.195],widow:[1.77,1.41,.187,.327,1.137,.148]
};
async function ally(scene,id){
 const giant=id==='hulk',hammer=id==='thor',archer=id==='hawkeye';
 const [src,map,gear]=await Promise.all([fetch('./assets/squad/'+id+'.obj').then(r=>r.text()),texture('squad/'+id+'-Body.png'),giant?null:texture('squad/'+id+'-Weapon.png')]);
 const [geo,accessory]=geometry(src),[h,shoulder,width,elbow,ey,seam]=pivots[id];
 const root=group(scene),bones=[],arms=[],legs=[];
 const bone=(p,...pos)=>{const b=add(p,new T.Bone(),...pos);bones.push(b);return b};
 const hip=bone(root,0,h*.49,0),back=bone(hip,0,h*.1,0),head=bone(back,0,h*.262,0);
 for(const d of [1,-1]){
  const arm=bone(back,d*width,shoulder-h*.59,-.04),fore=bone(arm,d*(elbow-width),ey-shoulder,-.018);
  arms.push([arm,fore]);const leg=bone(hip,d*h*.066,0,0),knee=bone(leg,0,-h*.229,0);legs.push([leg,knee])
 }
 const skeleton=new T.Skeleton(bones);root.updateMatrixWorld(true);skeleton.calculateInverses();
 function bind(g,m,equipment){
  const a=g.attributes.position,ids=[],ws=[];
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),u=Math.abs(x),y=a.getY(i),z=a.getZ(i),base=x>0?3:7;
   let j=0,k=1,w=S(y/h,.49,.65);
   const cloak=hammer&&z<-.152&&y<1.58;
   if(giant&&u>.81){j=k=base+1}
   else if(equipment){j=k=hammer?8:archer?(y>1.46&&Math.abs(z)<.3?1:8):base+1}
   else if(cloak){j=k=1}
   else if(y>h*.84&&u<width){j=1;k=2;w=S(y/h,.84,.9)}
   else if(u>seam&&(y>h*.453||u>width*1.35)&&y<shoulder+h*.087){
    j=1;k=base;w=S(u,seam,width*1.25);
    if(u>width*1.25){j=base;k=base+1;w=S((u-elbow)*.65+(ey-y)*.75,-.05*h,.05*h)}
   }else if(y<h*.516){j=base+2;k=j+1;w=S(-y/h,-.32,-.22);if(y>h*.4){j=0;k=base+2;w=S(-y/h,-.516,-.41)}}
   ids.push(j,k,0,0);ws.push(1-w,w,0,0)
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(ws,4));
  const mesh=new T.SkinnedMesh(g,new T.MeshPhongMaterial({map:m,shininess:15,specular:0x333333,side:T.DoubleSide}));mesh.frustumCulled=false;root.add(mesh);mesh.bind(skeleton,new T.Matrix4())
 }
 bind(geo,map,false);if(gear)bind(accessory,gear,true);
 if(giant)root.scale.setScalar(1.13);
 return {root,pose({t,run,cast,guard,lift=0}){
   const gait=Math.sin(t*12)*run;
   hip.position.y=h*(.49-.044*guard+.024*Math.abs(gait))+.017*Math.sin(t*3);
   back.rotation.set(.21*run+cast*.17-.18*lift,cast*(giant?.29:.43)+gait*.12,0);
   head.rotation.set(-run*.14-.16*lift,-.29*cast+.14*Math.sin(t*1.48),0);
   arms.forEach(([a,b],i)=>{
    const d=i?-1:1,reach=(i||giant?1:.64)*cast;
    a.rotation.set(.68*gait*d-1.51*reach-lift*(i||giant?2.32:1.03),d*(reach*.17-.11),d*(-.43+guard*.3+lift*.23),'YXZ');
    b.rotation.x=-.48-.46*run+.28*reach;
    legs[i][0].rotation.set(-.12+d*gait*.79-.48*guard+.19*lift*d,0,d*(.09+.12*cast));
    legs[i][1].rotation.x=.16+.8*guard+Math.max(0,d*gait)*.83
   });
   return arms[1][1].localToWorld(V(-.16,-.19,.12))
 }}
}
export async function loadHero(scene,id){
 const obj=await (id==='cap'?captain(scene):id==='iron'?stark(scene):id==='loki'?prince(scene):ally(scene,id));
 const {root,shield}=obj;
 const shade=shadow(scene,0,0,id==='hulk'?2.6:1.9,1.35);
 root.visible=shade.visible=false;if(shield)shield.visible=false;
 return {...obj,shade,draw(a,t){
  root.visible=shade.visible=!!a;if(shield)shield.visible=!!a;
  if(!a)return;
  root.position.copy(a.p);root.rotation.y=a.yaw;root.rotation.z=a.tilt||0;
  shade.position.set(a.p.x,a.floor+.028,a.p.z);shade.visible=a.p.y-a.floor<3.3;
  const hand=obj.pose({t,run:a.run,cast:a.cast,guard:a.guard,lift:a.lift,draw:0,yaw:0,pitch:0,hit:0});
  if(shield){
   shield.position.copy(hand);shield.position.z+=.16;shield.position.x-=.062;
   shield.rotation.set(-.31+a.guard*.2,-.43+.34*Math.sin(a.yaw),a.guard*.18);shield.scale.setScalar(1.28)
  }
  return hand
 }}
}
