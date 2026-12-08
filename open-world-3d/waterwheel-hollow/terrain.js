import * as THREE from 'three';

export const riverX=z=>.92*Math.sin(z*.16)+.27*Math.cos(z*.29);
export const halfRiver=z=>1.91+.25*Math.cos(z*.22);
export const waterLevel=z=>1.08-z*.053;
export const outer={left:-22,right:23,back:-24,front:21};
export const bridgeZ={stone:-20,draw:6,floats:-3};
export const personRadius=.60;
const smooth=THREE.MathUtils.smoothstep;
const hill=(x,z,cx,cz,sx,sz)=>Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2));
export function elevation(x,z){
 const bank=smooth(Math.abs(x-riverX(z)),halfRiver(z)-.48,halfRiver(z)+1.45);
 const ridge=2.75*hill(x,z,-14,-13,10,10)+1.13*hill(x,z,12,-15,9,8);
 const small=.19*Math.sin(x*.39-z*.33)+.13*Math.cos(z*.61+x*.28);
 const terraces=.63*smooth(Math.abs(x),11,21);
 return waterLevel(z)-.46+bank*(1.16+ridge+small+terraces);
}
export const crossings=[
 {z:bridgeZ.stone,span:3.50,deck:1.07,height:1.45,ramp:.64},
 {z:bridgeZ.draw,span:3.51,deck:1.03,height:1.10,ramp:.62},
 {z:bridgeZ.floats,span:3.12,deck:1.01,height:.85,ramp:.85}
];
function crossing(x,z,bridge,floats,clearance=0){
 return crossings.find((c,i)=>(i===0||(i===1?bridge:floats))&&
  Math.abs(z-c.z)<c.deck-clearance&&Math.abs(x-riverX(c.z))<c.span+c.ramp);
}
export function footHeight(x,z,bridge,floats=false){
 const c=crossing(x,z,bridge,floats);
 if(c){
  const edge=THREE.MathUtils.clamp((Math.abs(x-riverX(c.z))-c.span)/c.ramp,0,1);
  const a=riverX(c.z),end=a+Math.sign(x-a)*(c.span+c.ramp);
  const deck=THREE.MathUtils.lerp(waterLevel(c.z)+c.height,elevation(end,z)+.012,edge);
  return Math.max(deck,elevation(x,z));
 }
 return elevation(x,z);
}
export function canStand(x,z,bridge,floats=false){
 if(x<outer.left+personRadius||x>outer.right-personRadius||z<outer.back+personRadius||z>outer.front-personRadius)return false;
 return Math.abs(x-riverX(z))>=halfRiver(z)+.68||!!crossing(x,z,bridge,floats,personRadius*.63);
}
export const sites=[
 {key:'bridge',x:4.64,z:7.47,icon:'↔',color:'#ffcb73',label:'石岸吊桥',ready:'放下吊桥',short:'长按摇柄'},
 {key:'gate',x:4.3,z:-14.4,icon:'≈',color:'#83e4ff',label:'上游闸门',ready:'转动分水阀',short:'对准蓝色缺口'},
 {key:'mill',x:-6.05,z:-4.98,icon:'✺',color:'#ffb6a5',label:'旧水磨坊',ready:'接合水轮',short:'绿灯亮时按下'},
 {key:'finish',x:-11.8,z:-17.09,icon:'✦',color:'#e9ffb0',label:'山谷蓄水塔',ready:'启动水塔',short:'按住压杆蓄水'},
 {key:'lift',x:-10.75,z:-9.3,icon:'↑',color:'#f9d38c',label:'坡地升降台',ready:'搭乘升降台',short:'上到水塔步道'},
 {key:'orchard',x:7.3,z:-3.4,icon:'❀',color:'#ffb4ba',label:'河畔果园',ready:'检查果园水渠',short:'疏通水渠，升起渡石'},
 {key:'chimes',x:-13.8,z:1.7,icon:'♫',color:'#e1b9ff',label:'山坡风铃',ready:'听风铃的回声',short:'找回声的来源'},
];
export const letterPost={key:'letter',x:8.7,z:10.6,icon:'✉',color:'#e9d9a6',label:'守水人的信箱',ready:'读阿禾的信',short:'山谷发生了什么'};
export const liftTop={x:-11.2,z:-14.8};
export const liftBoard={x:-10.66,z:-8.18};
export const liftExit={x:-11.3,z:-16.02};

export const relics=[
 {key:'petal',label:'花瓣徽记',icon:'❀',color:'#ffb4ba',source:5,places:[[15.12,-7.23],[16.52,-5.82],[12.72,-8.1]]},
 {key:'echo',label:'回声徽记',icon:'♫',color:'#e1b9ff',source:6,places:[[-17.15,2.25],[-15.9,-4.6],[-12.4,6.6]]}
];

export const routes=[
 [[8,16],[5,12],[5,6],[6.7,1],[7.6,-6],[4.3,-14.4],[4.5,-20],[8.5,-23]],
 [[-3.5,8],[-5.6,3],[-7.1,-2],[-6.15,-6.5],[-6.8,-10.8],[-8.6,-15],[-11.8,-16.6],[-9.5,-20],[-3.25,-20]],
 [[6.5,9],[12,6],[15.5,1],[14.2,-7],[12,-12],[9.8,-16],[4.4,-19.4]],
 [[-5,4],[-12,4],[-16,-1],[-16.7,-6],[-15,-12],[-13.1,-15.3]],
];
export const pathCurves=routes.map(route=>new THREE.CatmullRomCurve3(route.map(([x,z])=>new THREE.Vector3(x,0,z))));
