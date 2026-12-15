// Two intersecting rotors. The two middle sockets belong to both.
export const paths=[[0,1,3,2],[2,3,5,4]];
export function shift(slots,i,d){
 const next=slots.slice(),path=paths[i];
 path.forEach((at,j)=>next[path[(j+d+4)%4]]=slots[at]);
 return next
}
export function initial(variant=0){
 const slots=shift(shift([0,1,2,3,4,5],variant%2,variant<2?1:-1),1-variant%2,variant<2?-1:1);
 return {slots,moves:0,history:[],rot:null,win:0,flash:0}
}
export function matches(slots){
 return slots.reduce((m,id,i)=>id===i?m|1<<i:m,0)
}
export function startTurn(s,p){
 const w=s.wheel;
 if(w.rot||w.win||s.revive||s.trip)return;
 if(p.back&&w.history.length){
  const {i,d}=w.history.pop();
  w.rot={i,d:-d,angle:0,from:0,age:0,undo:true};return
 }
 if(!Number.isFinite(p.rx))return;
 const i=p.ry<0?0:1;
 s.aim={...p,i,origin:p,charge:0,angle:0}
}
export function rotate(s,p){
 const a=s.aim;
 if(!a)return;
 const x=a.origin.rx,y=a.origin.ry-(a.i?1:-1),dx=p.rx-x,dy=p.ry-a.origin.ry;
 const turn=Math.hypot(x,y)>.36?(dy*x-dx*y)/Math.hypot(x,y):dx;
 a.angle=Math.max(-1,Math.min(1,turn*.73))
}
export function drop(s,p){
 if(!s.aim)return;
 rotate(s,p);
 const {angle,i}=s.aim;
 s.wheel.rot={i,angle,from:angle,d:Math.abs(angle)>.19?Math.sign(angle):0,age:0};
 s.aim=null
}
export function advanceWheel(s,dt){
 const w=s.wheel,r=w.rot;
 w.flash=Math.max(0,w.flash-dt);
 if(w.win){
  w.win+=dt;
  if(w.win>.46){s.trip={i:2,age:0,dur:1.64};s.emit('warp',{x:0,z:0})}
  return
 }
 if(!r)return;
 r.age+=dt;const k=Math.min(1,r.age/.16);
 r.angle=r.from+(r.d-r.from)*k*k*(3-2*k);
 if(k<1)return;
 w.rot=null;
 if(!r.d)return;
 if(!r.undo)w.history.push({i:r.i,d:r.d});
 w.slots=shift(w.slots,r.i,r.d);w.moves++;
 s.found=matches(w.slots);w.flash=.36;
 s.emit('click',{x:r.d,z:0});
 if(s.found===63){w.win=.001;s.emit('align',{x:0,z:0})}
}
