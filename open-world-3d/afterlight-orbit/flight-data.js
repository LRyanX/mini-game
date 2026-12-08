export const cargo=[
 {id:'power',name:'供电舱',color:'#ffbf79',code:'E',from:[0,.4,24],dock:[0,0,11.5],size:1.8,safeSpeed:5.2,mass:1,description:'救援泊架展开，两处搜寻灯亮了'},
 {id:'signal',name:'通信舱',color:'#84f5ff',code:'S',from:[-18,8,-13],dock:[-8,7,7],size:1.62,safeSpeed:4.6,mass:1.24,description:'救生艇收到信号，正在转向主站'},
 {id:'seed',name:'种子舱',color:'#efa1fa',code:'C',from:[20,-6,-17],dock:[10,-5,3.5],size:1.55,safeSpeed:3.65,mass:1.49,description:'备用温室展开，氧气开始流入管线'}
];
export const start=[0,.15,29.1];
export const service=[14.9,2.8,24.9];
export const refuge={
 ship:[-4.55,2.4,19.8],hold:[-7.9,4.8,12.7],berth:[-5.8,4.85,7.1],
 airlock:[0,6.1,11.55],oxygen:[0,6.1,6.45]
};
export const archive=[13.5,6,18];
export const stowaway=[-20,-8,-2.0];
export const hoops=[[-11,-2.9,17],[-18,1.1,11],[-23,5.3,5.5]];
export const flightBounds={horizontal:106,vertical:44};
export const sectors=[
 {id:'relayOut',code:'R',name:'晨侧中继站',color:'#ffc889',center:[-60,13,-51],p:[-60,15,-44],radius:4.2,
  title:'展开中继阵列',result:'中继站上线',detail:'三面反射板已展开，远处航标灯连成了线'},
 {id:'iceOut',code:'I',name:'冰环采样场',color:'#91f0ff',center:[60,-15,-59],p:[57,-12,-53],radius:3.5,
  title:'提取冰晶样本',result:'冰晶已入库',detail:'采集臂收回，样本仓点亮'},
 {id:'lookout',code:'O',name:'远日观景台',color:'#f2b9ff',center:[59,23,45],p:[54,24,42],radius:4.1,
  title:'对准行星镜头',result:'观景镜已对准',detail:'转动镜头可以看到远处的行星环'}
];
export const hazards=[
 {p:[0,0,0],radius:4.2,type:'station'},
 {p:[-10.8,3.9,-4.2],radius:3.5,type:'rock',stretch:[1.11,.92,1],model:'meteor-detailed'},
 {p:[-16.4,6.3,-5.5],radius:2.45,type:'rock',stretch:[.95,1.04,.91],model:'meteor'},
 {p:[-18.1,1.0,-11.1],radius:3.55,type:'rock',stretch:[.81,.92,1.07],model:'meteor-detailed'},
 {p:[12.8,-3.4,-7.7],radius:4.11,type:'ice',stretch:[1.01,.92,.88],model:'rock-crystalslargea'},
 {p:[17.5,-.8,-11.6],radius:3.05,type:'rock',stretch:[1.0,1.1,.94],model:'meteor'},
 {p:[21.8,-3.2,-5],radius:2.34,type:'rock',stretch:[.94,.96,.94],model:'meteor-detailed'},
 {p:[25.5,-10,-15],radius:2.95,type:'ice',stretch:[.98,1.05,1.02],model:'rock-crystalslargea'},
 {p:[10.3,2.8,16.6],radius:2.55,type:'rock',stretch:[.89,.82,1.05],model:'meteor-detailed'},
 {p:[-12.4,-8.1,9.3],radius:2.95,type:'rock',stretch:[.89,.85,1.10],model:'meteor'},
 {p:[7.9,9,-4.5],radius:2.61,type:'ice',stretch:[1.04,.87,.97],model:'rock-crystalslargea'},
 {p:[-24.4,4.8,-10.8],radius:2.32,type:'rock',stretch:[.91,1.09,.91],model:'meteor-detailed'},
 {p:[-48,7,-55],radius:5.1,type:'rock',stretch:[.94,.81,1.11],model:'meteor-detailed'},
 {p:[-71.5,18,-61],radius:6.2,type:'rock',stretch:[1.15,.87,.98],model:'meteor-detailed'},
 {p:[-77,7,-47],radius:3.6,type:'rock',stretch:[.83,1,.95],model:'meteor'},
 {p:[-54,25,-77],radius:4.8,type:'ice',stretch:[1,.97,1.06],model:'rock-crystalslargea'},
 {p:[40,-19,-63],radius:5.9,type:'ice',stretch:[.95,1.08,.92],model:'rock-crystalslargea'},
 {p:[55,-16,-77],radius:7.1,type:'ice',stretch:[.98,.89,1.15],model:'rock-crystalslargea'},
 {p:[69,-13,-72],radius:6.2,type:'rock',stretch:[1.02,.91,1.1],model:'meteor-detailed'},
 {p:[77,-6,-45],radius:4.8,type:'ice',stretch:[.89,1.1,1.01],model:'rock-crystalslargea'},
 {p:[66,-24,-44],radius:4.0,type:'rock',stretch:[.97,.88,1.16],model:'meteor'},
 {p:[76,18,38],radius:6.1,type:'rock',stretch:[1.08,.91,.93],model:'meteor-detailed'},
 {p:[79,30,62],radius:4.2,type:'ice',stretch:[1.04,.92,.91],model:'rock-crystalslargea'},
 {p:[47,11,63],radius:3.35,type:'rock',stretch:[.89,1.03,1.2],model:'meteor'},
 {p:[-44,-23,44],radius:7.2,type:'rock',stretch:[1.01,.88,1.13],model:'meteor-detailed'},
 {p:[-63,-12,72],radius:6.4,type:'ice',stretch:[.89,1.06,.97],model:'rock-crystalslargea'}
];
