import * as T from 'three';
import {V,box,orb,group,ring,batch,light,paint,glow,steel,black,warm,mint,red,gold} from './art.js';
import {world,clamp} from './mission.js';
const purple=light(0xbe64ff),white=light(0xf8ffff),blue=light(0x49cbff),fire=light(0xff4c1a);
const ink=paint(0x252138,.74,.37),alloy=paint(0x987653,.86,.31),plate=paint(0x6d7090,.76,.29);
export function titan(scene){
 const root=group(scene),body=group(root);
 orb(body,ink,0,-.16,0,2.46,2.38,1.45);
 for(const side of [-1,1]){
  for(let j=0;j<4;j++){
   box(body,plate,side*(1.32-j*.1),.28-j*.61,1,1.92,.52,.93,.14).rotation.z=side*(.51-j*.15);
   box(body,purple,side*(1.58-j*.09),.28-j*.61,1.51,1,.066,.07).rotation.z=side*(.51-j*.15)
  }
  orb(body,alloy,side*2.43,.69,0,1.09);
  box(body,ink,side*2.43,.98,.51,1.93,1.49,1.27,.29).rotation.z=side*.29;
  box(body,alloy,side*.75,2.45,0,.4,2.35,.51,.13).rotation.z=-side*.34
 }
 box(body,steel,0,1.79,.78,1.94,1.92,1.41,.38);
 box(body,black,0,1.89,1.45,1.8,.51,.45,.16);
 for(const side of [-1,1]){
  box(body,red,side*.47,1.9,1.706,.81,.123,.15).rotation.z=side*.23;
  box(body,alloy,side*.46,1.23,1.52,.76,.56,.33,.13).rotation.z=side*.13
 }
 for(let j=0;j<3;j++)ring(body,j===1?purple:alloy,0,-.19,1.7,1.06-j*.16,.079);
 orb(body,red,0,-.19,1.68,.64);batch(body);
 const fists=[-1,1].map(side=>{
  const g=group(root);
  orb(g,black,0,0,-.57,1.17,1.06,1.27);
  for(let j=0;j<4;j++){
   box(g,alloy,j*.55-.82,.15,.35,.54,1.52,.98,.18);
   box(g,steel,j*.55-.82,.61,.68,.49,.53,.43,.13)
  }
  box(g,plate,-side*.8,-.42,.86,.86,1.3,.66,.19).rotation.z=side*.66;
  ring(g,red,0,0,-.41,1.15,.12);batch(g);return g
 });
 const eyes=[-1,1].map(side=>glow(root,0xff3800,side*.46,1.9,1.87,1.32,1));
 return {root,fists,eyes}
}
export function shell(scene){
 const base=group(scene);
 box(base,ink,0,0,0,2.38,2.42,.63,.26);
 for(const sign of [-1,1]){
  box(base,plate,.02,sign*.58,.35,2.09,.94,.36,.16);
  box(base,alloy,.07,sign*.67,.58,1.53,.17,.112);
  box(base,purple,.03,sign*1.07,.46,1.66,.08,.091)
 }
 box(base,black,.48,0,.64,1.03,.77,.19,.085);
 box(base,warm,.55,0,.83,.54,.28,.14,.05);
 batch(base);return base
}
