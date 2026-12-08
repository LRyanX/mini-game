import {hazards} from './flight-data.js';

export function drawArrow(ctx,x,y,size,angle,color){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.67,size*.63);
 ctx.lineTo(0,size*.32);ctx.lineTo(-size*.67,size*.63);ctx.closePath();
 ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.strokeStyle='#120f26';ctx.stroke();
 ctx.fillStyle=color;ctx.fill();ctx.restore();
}

export function createFlightRadar(canvas){
 const ctx=canvas.getContext('2d');
 const {width,height}=canvas;
 const cx=width/2,cy=height/2,radius=height/2-8;
 let redrawAt=-1;

 function dot(x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle=color;ctx.fill();
 }
 function diamond(x,y,r,color){
  ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);
  ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
  ctx.fillStyle=color;ctx.fill();
 }
 function recoverySymbol(x,y,beacon){
  dot(x,y,10,'#120f26');
  ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.strokeStyle=beacon.color;ctx.lineWidth=1.5;ctx.stroke();
  ctx.font='bold 17px system-ui';ctx.fillStyle=beacon.color;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(beacon.kind==='service'?'✚':'∞',x,y+.7);
 }
 return function draw({player,yaw,tow,target,auxiliary,time,trailClear,sweep}){
  if(time<redrawAt)return;
  redrawAt=time+1/16;
  const p=player.pos,cos=Math.cos(yaw),sin=Math.sin(yaw);
  const zoom=radius/(tow<0?30:24);
  function project(x,z){
   const dx=x-p.x,dz=z-p.z;
   return [(dx*cos-dz*sin)*zoom,(dx*sin+dz*cos)*zoom];
  }
  ctx.clearRect(0,0,width,height);
  ctx.save();
  ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);
  ctx.fillStyle='#100e25';ctx.fill();
  ctx.strokeStyle='#c5b9ff8d';ctx.lineWidth=2.4;ctx.stroke();ctx.clip();
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,radius,-Math.PI*.62,-Math.PI*.38);ctx.closePath();
  ctx.fillStyle='#b4a6fa2e';ctx.fill();
  ctx.strokeStyle='#aaa0e73b';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(cx,cy,radius*.53,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-radius,cy);ctx.lineTo(cx+radius,cy);
  ctx.moveTo(cx,cy-radius);ctx.lineTo(cx,cy+radius);ctx.stroke();
  if(sweep!=null){
   ctx.beginPath();ctx.arc(cx,cy,sweep*radius,0,Math.PI*2);
   ctx.strokeStyle='#a1ebff';ctx.globalAlpha=1-sweep*.58;ctx.lineWidth=2.4;ctx.stroke();ctx.globalAlpha=1;
  }

  for(const {p:position,radius:size,type} of hazards){
   if(Math.abs(position[1]-p.y)>size+(type==='station'?7:3))continue;
   const [x,y]=project(position[0],position[2]);
   if(Math.hypot(x,y)>radius+size*zoom)continue;
   dot(cx+x,cy+y,size*zoom,type==='station'?'#9b91d880':'#a99bd64d');
  }

  let mainMark=null;
  if(target){
   const [x,z]=project(target.p.x,target.p.z);
   const distance=Math.hypot(x,z),edge=radius-15;
   const weak=target.kind==='weak';
   const ratio=(weak?edge:Math.min(edge,Math.max(16,distance)))/Math.max(1,distance);
   const tx=cx+x*ratio,ty=cy+z*ratio;
   mainMark={x:tx,y:ty};
   const urgent=target.kind==='service'||target.kind==='cargo-return';
   if(distance>11){
    const clear=trailClear();
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(tx,ty);
    ctx.setLineDash(clear?[]:[3,4]);ctx.strokeStyle=target.color+(clear?'dd':'85');ctx.lineWidth=clear?2.5:1.6;ctx.stroke();ctx.setLineDash([]);
   }
   if(target.at!=null&&time-target.at<1.35){
    const flash=(time-target.at)/1.35;
    ctx.beginPath();ctx.arc(tx,ty,8+flash*10,0,Math.PI*2);ctx.strokeStyle=target.color;
    ctx.globalAlpha=1-flash;ctx.lineWidth=1.8;ctx.stroke();ctx.globalAlpha=1;
   }
   if(distance<2){
    ctx.beginPath();ctx.arc(cx,cy,13,0,Math.PI*2);ctx.strokeStyle=target.color;ctx.lineWidth=1.8;ctx.stroke();
   }else if(urgent){
    recoverySymbol(tx,ty,target);
    if(distance>edge)drawArrow(ctx,tx+x/distance*8,ty+z/distance*8,6,Math.atan2(x,-z),target.color);
   }else if(weak||distance>edge){
    dot(tx,ty,13,target.color+'36');drawArrow(ctx,tx,ty,12,Math.atan2(x,-z),target.color);
   }
   else if(target.kind==='dock'){
    ctx.strokeStyle=target.color;ctx.lineWidth=2.5;ctx.strokeRect(tx-5.8,ty-5.8,11.6,11.6);
   }else{dot(tx,ty,11,target.color+'40');diamond(tx,ty,7,target.color);}
   const heightDifference=target.p.y-p.y;
   if(!weak&&distance<16&&Math.abs(heightDifference)>1.55){
    drawArrow(ctx,cx+radius*.69,cy,9,heightDifference>0?0:Math.PI,target.color);
   }
  }
  if(auxiliary){
   const [x,z]=project(auxiliary.p.x,auxiliary.p.z),d=Math.hypot(x,z);
   if(d>2){
    const r=Math.min(radius-13,Math.max(17,d));
    let ax=cx+x/d*r,ay=cy+z/d*r;
    if(mainMark&&Math.hypot(ax-mainMark.x,ay-mainMark.y)<22){
     const angle=Math.atan2(z,x)+.52;
     ax=cx+Math.cos(angle)*r;ay=cy+Math.sin(angle)*r;
    }
    recoverySymbol(ax,ay,auxiliary);
   }
  }
  dot(cx,cy,15,'#fff5de21');drawArrow(ctx,cx,cy,12,0,'#fff5de');
  ctx.restore();
 };
}
