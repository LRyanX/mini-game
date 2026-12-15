import * as T from 'three';
import {V,group,add,orb,light,glow} from './art.js';
import {captain,geometry,texture} from './captain.js?melee02';
const S=T.MathUtils.smoothstep;
const pivots={
 hulk:[2.57,2.01,.47,.77,1.62,.37],thor:[2.05,1.61,.245,.45,1.34,.21],
 hawkeye:[1.91,1.55,.23,.416,1.27,.195],widow:[1.77,1.41,.187,.327,1.137,.148]
};
export async function ally(scene,id){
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
 return {root,arms,legs,chest:back,hip,head,pose({t,run,cast,guard,lift=0}){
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
