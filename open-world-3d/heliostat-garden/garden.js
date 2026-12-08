export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v);};
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const bounds={x:28.5,zMin:-28.6,zMax:30.2};
export const loft=4.8;
export const levels={
 east:{x0:10,x1:27,z0:-24,z1:-5},
 gallery:{x0:-9,x1:4,z0:-26,z1:-13},
 eastRamp:{x0:17,x1:23,z0:-5,z1:10},
 westRamp:{x0:-8.5,x1:-2.9,z0:-13,z1:0},
 bridge:{x0:4,x1:10,z0:-21.5,z1:-17.5}
};
export const places={
 start:{x:0,z:25.5},
 tree:{x:0,z:-5.7,r:3.6}, panel:{x:0,z:.2,id:'bloom',name:'中央树池',icon:'✺'},
 nursery:{x:-15,z:18.5,id:'nursery',name:'育苗台',icon:'❧'},
 egg:{x:24,z:-20.5,y:loft,id:'egg',name:'',icon:'✧'}
};
export const seeds=[
 {x:-23.5,z:1.2,y:0,id:'seed',name:'金种',icon:'◆',tint:'#ffce79',i:0},
 {x:24,z:17,y:0,id:'seed',name:'珊瑚种',icon:'◆',tint:'#ff9ab3',i:1}
];
export const seedTrails=[
 [[-17.1,8.6],[-20.0,6.6],[-21.9,4.6]],
 [[17.4,15.8],[20.0,16.5],[22.0,16.7]]
];
export const prismTrail=[[21.1,-14.4],[22.6,-16.9],[23.6,-18.7]];
export const potBench={x:-16.15,z:16.0,r:1.55};
export const mirrors=[
 {x:-8,y:2.45,z:8.5,floor:0,id:'west',name:'西花圃镜',icon:'◉',tint:'#ffdb88',offset:[-.50,0],to:{x:-19.6,y:2.45,z:-2.5}},
 {x:10.2,y:2.62,z:13,floor:0,id:'rise',name:'折光台',icon:'◈',tint:'#9affe1',offset:[.37,-.27],to:{x:18,y:7.50,z:-14}},
 {x:18,y:7.50,z:-14,floor:loft,id:'crown',name:'上层冠镜',icon:'✧',tint:'#b9e8ff',offset:[-.34,.20],to:{x:-2,y:7.8,z:-19.8}}
];
export const prism={x:13.87,y:4.92,z:.31};
export const gardenBeds=[
 {x:-22.5,z:-7,r:3.5}, {x:-23.2,z:9.1,r:3.15},{x:-10.8,z:19.5,r:2.3},
 {x:9.2,z:22,r:3.1},{x:20.8,z:23.0,r:3.4},
 {x:23.8,z:2.6,r:1.6},{x:25.0,z:-10.3,r:1.50,y:loft},
 {x:-6.6,z:-23.7,r:1.72,y:loft},{x:20.6,z:-22.1,r:1.5,y:loft},
 {x:-17.3,z:-15.8,r:2.7},{x:9.2,z:-8.8,r:2.1},{x:19.0,z:-26.2,r:2.45},
 {x:-5.1,z:22.8,r:1.45},{x:4.3,z:23.4,r:1.46},{x:-9.7,z:27.3,r:1.64},{x:11.7,z:18.3,r:1.15}
];
function inRect(x,z,b){return x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1;}
export function floorAt(x,z,bridge=false){
 if(inRect(x,z,levels.east)||inRect(x,z,levels.gallery)||(bridge&&inRect(x,z,levels.bridge)))return loft;
 if(inRect(x,z,levels.eastRamp))return loft*(levels.eastRamp.z1-z)/15;
 if(inRect(x,z,levels.westRamp))return loft*(-z)/13;
 return 0;
}
const solids=[
 ...gardenBeds,places.tree,
 ...mirrors.map(m=>({x:m.x,z:m.z,y:m.floor,r:1.02})),
 potBench,{x:-19.6,z:-2.5,r:1.15}, {x:13.87,z:.31,r:.68},{x:-2,z:-19.8,y:loft,r:1.1}
];
export function clearAt(x,z,oldY,bridge){
 if(Math.abs(x)>bounds.x||z<bounds.zMin||z>bounds.zMax)return false;
 const y=floorAt(x,z,bridge);
 if(Math.abs(y-oldY)>.38)return false;
 if(y>4.54){
  for(const [dx,dz] of [[.50,0],[-.50,0],[0,.50],[0,-.50]]){
   if(floorAt(x+dx,z+dz,bridge)<3.9)return false;
  }
 }
 return !solids.some(q=>Math.abs((q.y??0)-y)<.85&&Math.hypot(x-q.x,z-q.z)<q.r+.47);
}
export const lightOrigin={x:-3.2,y:16.5,z:22.5};
export function angleTo(a,b){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
 return [Math.atan2(x,-z),Math.atan2(y,Math.hypot(x,z))];
}
export function direction(yaw,pitch){
 const k=Math.cos(pitch);
 return {x:Math.sin(yaw)*k,y:Math.sin(pitch),z:-Math.cos(yaw)*k};
}
export function crownAt(t){
 const q=mirrors[2].to;
 const a=t*1.78;
 return {...q,y:q.y+Math.sin(a)*1.24,z:q.z+Math.cos(a)*1.59};
}
export function crownWindow(t){
 const phase=(t+1.8)%5.35,start=1.53,end=4.30,open=phase>=start&&phase<end;
 return {open,remaining:open?(end-phase)/(end-start):0};
}
export function shutter(t){return crownWindow(t).open;}
function crossing(from,dir,xz,reach){
 const d=(xz.x-from.x)*dir.x+(xz.y-from.y)*dir.y+(xz.z-from.z)*dir.z;
 return d>0&&d<reach?d:null;
}
export function aimRay(i,angles,time,holdOpen=false){
 const from=mirrors[i],dir=direction(...angles);
 const target=i===2?crownAt(time):from.to;
 const length=i===0?25:i===1?38:32;
 const at=d=>({x:from.x+dir.x*d,y:from.y+dir.y*d,z:from.z+dir.z*d});
 const miss=(q,d)=>{const p=at(d);return Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);};
 const through=crossing(from,dir,prism,length);
 const windowGood=i!==1||through!==null&&miss(prism,through)<1.04;
 const d=crossing(from,dir,target,length);
 const error=d===null?Infinity:miss(target,d);
 const aligned=windowGood&&error<(i===0?1.12:i===1?1.04:.78);
 const closed=i===2&&!holdOpen&&!shutter(time)&&aligned;
 const stop=aligned?d:dir.y<-.095?Math.min(length,(from.y-.19)/-dir.y):length;
 return {from,to:at(stop),dir,aligned,closed,error,windowGood,hit:aligned&&!closed};
}
