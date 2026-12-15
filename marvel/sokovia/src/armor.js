import * as T from 'three';
import {plates} from './plates.js';
import {V,orb,paint} from './art.js';
// Preserve rigid plates at shoulder and elbow joints. The thigh and shin share
// a surface, so blend the weights across a narrow band behind each knee.
export function rig(root,armor){
 const joints=[];
 function bone(parent,x,y,z){
  const b=new T.Bone();b.position.set(x,y,z);parent.add(b);joints.push(b);return b
 }
 const base=bone(root,0,0,0);
 for(const sign of [1,-1]){
  const arm=bone(base,.239*sign,.604,-.023);
  bone(arm,.073*sign,-.253,-.014);
  const hip=bone(base,.114*sign,.014,0);
  bone(hip,.034*sign,-.45,0);
  orb(arm,paint(0x49151a,.8,.4),0,0,0,.088);
 }
 const head=bone(base,0,.762,.043);
 root.updateMatrixWorld(true);armor.updateMatrixWorld(true);
 const skeleton=new T.Skeleton(joints);
 let i=0,remaining=plates[0][0];
 armor.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;g.applyMatrix4(o.matrixWorld);
  const n=g.attributes.position.count,indices=new Uint16Array(n*4),weights=new Float32Array(n*4);
  for(let k=0;k<n;k++){
   const j=plates[i][1];indices[4*k]=j;weights[4*k]=1;
   if(j===3||j===7){
    const bend=T.MathUtils.smoothstep(-g.attributes.position.getY(k),.37,.506);
    indices[4*k+1]=j+1;weights[4*k]=1-bend;weights[4*k+1]=bend
   }
   if(--remaining===0)remaining=plates[++i]?.[0]
  }
  g.setAttribute('skinIndex',new T.BufferAttribute(indices,4));g.setAttribute('skinWeight',new T.BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(g,o.material);mesh.frustumCulled=false;root.add(mesh);mesh.bind(skeleton,new T.Matrix4());
 });
 const wrist=(sign)=>joints[sign>0?2:6];
 const hand=sign=>wrist(sign).localToWorld(V(.098*sign,-.438,.067));
 function animate({push=0,lift=0,flight=0,brake=0,turn=0}){
  for(const [k,sign] of [[1,1],[5,-1]]){
   const strike=push*(sign===1?1:.58);
   const high=lift>0;
   joints[k].rotation.set(high?-2.56*lift:-1.41*strike+.14*flight-.31*brake,0,sign*(.18*flight+.44*brake-.18*strike-.21*lift),'ZXY');
   joints[k+1].rotation.x=high?-.55*lift:-.31*strike-.22*flight-.7*brake;
   joints[k+2].rotation.x=-(.15+.12*sign)*flight-(.52+.27*sign)*brake-.21*lift;
   joints[k+3].rotation.x=.29*flight+.85*brake+.32*lift;
  }
  head.rotation.set(-.47*flight-.28*lift,turn*.27,0);
 }
 return {hand,animate,jet(sign,foot){
  const parent=foot?joints[sign>0?4:8]:wrist(sign);
  return [parent,sign*(foot?.021:.096),foot?-.55:-.433,foot?-.043:.075]
 }}
}
