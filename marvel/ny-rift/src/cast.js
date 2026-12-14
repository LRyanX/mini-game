import {rig} from './armor.js';
import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {V,group,orb,glow,light,rod,orient} from './art.js';
export async function model(name){
 const url='./assets/'+name+'.glb';
 const data=await fetch(url,{signal:AbortSignal.timeout?.(20000)});
 if(!data.ok)throw new Error('Cannot load '+name+' ('+data.status+')');
 const scene=(await new GLTFLoader().parseAsync(await data.arrayBuffer(),'./assets/')).scene;
 window.boot.asset();return scene
}
function fit(o,h){
  o.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(o,true),scale=h/bounds.getSize(V()).y;
  o.scale.multiplyScalar(scale);o.position.copy(bounds.getCenter(V()).multiplyScalar(-scale));
}
export async function cast(scene){
 const [armor,body]=await Promise.all([model('ironman'),model('spider-man-homecoming-tech-suit')]);
 const iron=group(scene),spider=group(scene);
 armor.rotation.x=-Math.PI/2;fit(armor,2.02);
 armor.traverse(o=>{if(o.isMesh){o.material.metalness=.54;o.material.roughness=.54;o.material.envMapIntensity=1.36}});
 const suit=rig(iron,armor);fit(body,1.95);spider.add(body);
 const flames=[];
 for(const side of [-1,1]){
   for(const foot of [true,false]){
    const p=group(...suit.jet(side,foot));p.userData.foot=foot;
    const r=foot?.075:.047;
    orb(p,light(0xdeffff),0,-.126,0,r,.27,r);orb(p,light(0x36bbff),0,-.36,0,r*.62,.36,r*.62);
    glow(p,0x53dfff,0,-.08,.014,.71,1);flames.push(p);
   }
 }
 const bones={};
 body.traverse(n=>{
   if(n.isBone){const k=n.name.replace(/^mixamorig:?/,'').split('_')[0];bones[k]=n}
   if(n.isMesh){n.frustumCulled=false;if(n.material.name==='eyes'){n.material.emissive.setHex(0xcce7ff);n.material.emissiveIntensity=.7}}
 });
 // Align each joint to a direction in the character's own frame. Keep the original bind pose.
 const init=new Map(),unit=V(),inv=new T.Quaternion(),world=new T.Quaternion(),local=new T.Quaternion();
 for(const b of Object.values(bones))init.set(b,b.quaternion.clone());
 function pose(name,next,dir){
   const b=bones[name],child=bones[next];if(!b||!child)return;
   b.quaternion.copy(init.get(b));b.updateWorldMatrix(true,false);
   b.getWorldQuaternion(world);b.parent.getWorldQuaternion(inv).invert();
   unit.copy(child.position).normalize().applyQuaternion(world);
   const aim=V(...dir).normalize().applyQuaternion(spider.quaternion);
   local.setFromUnitVectors(unit,aim);
   b.quaternion.copy(inv.multiply(local).multiply(world));
 }
 function animate(t,pull,reach,power,poseState={}){
   const {swing=0,kick=0,web=0,tuck=0,side=1}=poseState;
   suit.animate(poseState);
   for(const [i,f] of flames.entries()){
    f.visible=f.userData.foot||!(poseState.lift>.08||poseState.push>.15);
    f.scale.y=.45+power*1.45+.092*Math.sin(t*41+i);
   }
   for(const [side,k] of [['Left',1],['Right',-1]]){
    const high=k===poseState.side?swing:0,thrust=k===poseState.side?kick:0;
    pose(side+'Arm',side+'ForeArm',[k*(.86-.65*web-.46*high),.07+k*.23+reach*.32+high*1.27,.38+web*.65-.9*kick]);
    pose(side+'ForeArm',side+'Hand',[k*(.38-.55*pull),.37+reach*.65+high*.62-.56*web,.93-pull*.44+web*.6]);
    pose(side+'Hand',side+'HandMiddle1',[k*.32,.43,.91]);
    pose(side+'UpLeg',side+'Leg',[k*(.48-.32*thrust),(k===1?-.34:-.68)+.66*tuck+.32*thrust,k===1?.93:.4+thrust]);
    pose(side+'Leg',side+'Foot',[k*.06,-.81+.93*thrust,(k===1?-.65:-.85)+1.95*thrust-.28*tuck]);
    pose(side+'Foot',side+'ToeBase',[k*.27,-.46,.84]);
   }
   const head=bones.Head;if(head)head.quaternion.copy(init.get(head)).multiply(new T.Quaternion().setFromEuler(new T.Euler(.12*pull,.135*Math.sin(t*1.6),-.08)));
 }
 function hand(k){return bones[k+'Hand']?.getWorldPosition(V())??spider.position.clone()}
 return {iron,spider,animate,hand,bones,palm:suit.hand};
}
