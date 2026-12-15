import * as T from 'three';
import {V,group,add,glow,orb,light} from './art.js';
const clamp=T.MathUtils.clamp, smooth=T.MathUtils.smoothstep;
export const texture=async url=>{
 const tex=await new T.TextureLoader().loadAsync('./assets/'+url);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
};
// The supplied OBJ has two face sets and independent UV indices. Average
// normals across geometric vertices before splitting texture seams.
export function geometry(src){
 const vs=[],uv=[],sets=[[],[]],norm=[];let part=0;
 for(const line of src.split(/\r?\n/)){
  const [k,...a]=line.trim().split(/\s+/);
  if(k==='v'){vs.push(V(...a.map(Number)));norm.push(V())}
  if(k==='vt')uv.push(a.map(Number));
  if(k==='usemtl')part=+!a[0].endsWith('_B');
  if(k!=='f')continue;
  const face=a.map(v=>v.split('/').map(n=>+n-1)),[p,q,r]=face.map(v=>vs[v[0]]);
  const n=q.clone().sub(p).cross(r.clone().sub(p));
  for(const pt of face){norm[pt[0]].add(n);sets[part].push(pt)}
 }
 return sets.map(set=>{
  const geo=new T.BufferGeometry(),pos=[],ns=[],st=[];
  for(const [i,j] of set){pos.push(...vs[i]);ns.push(...norm[i].normalize());st.push(...uv[j].slice(0,2))}
  for(const [name,data,size] of [['position',pos,3],['normal',ns,3],['uv',st,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
  return geo
 })
}
export async function captain(scene){
 const [source,cloth,metal,bump,polish]=await Promise.all([fetch('./assets/cap/cap.obj').then(x=>x.text()),...['Body_D','Weapon_D','Body_S','Weapon_S'].map(n=>texture('cap/_'+n+'.png'))]);
 const [geo,disc]=geometry(source);
 const root=group(scene),bones=[];
 function joint(p,x,y,z){
  const b=add(p,new T.Bone(),x,y,z);bones.push(b);return b
 }
 const hips=joint(root,0,1,0),spine=joint(hips,0,.15,0),head=joint(spine,0,.52,0),arms=[],legs=[];
 for(const d of [1,-1]){
  const arm=joint(spine,d*.243,.417,-.044),elbow=joint(arm,d*.187,-.249,-.037);
  const leg=joint(hips,.119*d,-.044,0),knee=joint(leg,.014*d,-.418,.007);
  arms.push([arm,elbow]);legs.push([leg,knee])
 }
 const ids=[],weights=[],a=geo.attributes.position;
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),u=Math.abs(x),y=a.getY(i),base=x>0?3:7;
   let j=0,k=1,t=smooth(y,1.03,1.26);
   if(y>1.63){j=1;k=2;t=smooth(y,1.63,1.72)}
   else if(y<1.002&&u<.31){j=base+2;k=j+1;t=smooth(-y,-.64,-.46);if(y>.84){j=0;k=base+2;t=smooth(-y,-1.002,-.84)}}
   else if(u>.19&&(u>.33||y>1.01)&&y<=1.68){
    j=1;k=base;t=smooth(u,.19,.31);
    if(u>.33){j=base;k=base+1;t=smooth(u*.67-y*.75,-.81,-.62)}
   }
   ids.push(j,k,0,0);weights.push(1-t,t,0,0)
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const hero=new T.SkinnedMesh(geo,new T.MeshPhongMaterial({map:cloth,specularMap:bump,specular:0x8fa8c0,shininess:24,side:T.DoubleSide}));
 root.add(hero);root.updateMatrixWorld(true);hero.bind(new T.Skeleton(bones));hero.frustumCulled=false;
 disc.center();disc.rotateY(Math.PI);
 const shield=add(scene,new T.Mesh(disc,new T.MeshPhongMaterial({map:metal,specularMap:polish,specular:0xffffff,shininess:39,side:T.DoubleSide})));
 const wrist=V(.166,-.2,.117);
 function pose({t,run=0,yaw=0,guard=0,pitch=0,cast=0,draw=0,hit=0}){
  const breath=Math.sin(t*3)*.014,step=Math.sin(t*15)*run;
  hips.position.y=.965+breath-.055*guard-.065*cast+.048*Math.abs(step);
  spine.rotation.set(.075+.19*cast-.18*hit,.24+yaw*.41+.91*draw-.75*cast,.07*guard-.08*cast,'YXZ');
  head.rotation.set(-.14-pitch*.5,-.21+yaw*.3-.64*draw+.56*cast,-.045);
  arms.forEach(([arm,fore],i)=>{
   const sign=i?-1:1;
   const power=i?.19*guard:guard;
   arm.rotation.set(-.26-power*.85-(i?0:1.13*cast)+.46*sign*step,-.23*sign+(i?.57*cast:-.34*cast+.67*draw),sign*(-.59+.24*power)+(i?-.35*cast:.27*draw),'YXZ');
   fore.rotation.set(-.79-.33*power+.53*cast,-sign*(.21+.69*power),-.12*sign);
   legs[i][0].rotation.set((i?-.39:.19)+sign*(step*.8+.22*cast),sign*.12,sign*.071);
   legs[i][1].rotation.x=(i?.48:.3)+.2*guard+Math.max(0,step*sign)*.65
  });
  return arms[0][1].localToWorld(wrist.clone())
 }
 return {root,pose,shield,arms,legs,head,spine,hips,hand:i=>arms[i][1].localToWorld(V(i?-.155:.155,-.2,.08))}
}
