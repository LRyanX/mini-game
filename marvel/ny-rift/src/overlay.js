import {advice,combatTip} from './threats.js';
import {clamp} from './mission.js';
export function overlay(el){
 const c=el.getContext('2d');
 let last='';
 return (s,f)=>{
  const {w,h,blast,points,reticle}=f,t=s.t,z=w/390;
  if(last!==w+'x'+h){el.width=w*2;el.height=h*2;c.scale(2,2);last=w+'x'+h}
  c.clearRect(0,0,w,h);
  function stroke(col,width=2){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
  function line(a,b,color,width){
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);stroke(color,width)
  }
  const intro=s.mode==='won';
  const mid={x:w/2,y:h*.46};
  const impulse=Math.max(blast,s.pulse);
  const flare=s.kind==='P'&&s.done&&s.boss&&!intro;
  if(impulse>.02||flare){
   const col=s.pulse?'85,217,255':'255,134,39';
   const g=c.createRadialGradient(mid.x,mid.y,0,mid.x,mid.y,h*.65);
   g.addColorStop(0,'rgba('+col+',0)');g.addColorStop(1,'rgba('+col+','+(.51*impulse+(flare?.28:0))+')');c.fillStyle=g;c.fillRect(0,0,w,h);
   c.save();c.globalAlpha=.74*impulse+(flare?.22:0);c.translate(mid.x,mid.y);
   for(let i=0;i<82;i++){
    const r=(.28+.33*Math.abs(Math.sin(i*74+t*3)))*w;
    c.rotate(2.4);c.beginPath();c.moveTo(r,0);c.lineTo(r+w,4+i%7);c.lineTo(r+w,-2);c.closePath();c.fillStyle=i%3?'#ffffcd':'#ff9f34';c.fill()
   }
   c.restore();
  }
  if(f.cross>0){
   const k=f.cross;
   c.save();c.globalAlpha=k*k*(3-2*k);
   const scale=1+.13*(1-k);
   c.drawImage(f.frozen,w*(1-scale)/2,h*(1-scale)/2,w*scale,h*scale);c.restore();
  }
  if(f.warp>.01){
   c.save();c.globalAlpha=.32*f.warp;
   for(let i=0;i<36;i++){
    const a=i*2.4,dx=Math.cos(a)*w,dy=Math.sin(a)*h;
    const k=.23+Math.abs(Math.sin(i*3.43+t*8))*.21;
    line({x:mid.x+dx*k,y:mid.y+dy*k},{x:mid.x+dx*.86,y:mid.y+dy*.86},i%2?'#80ddff':'white',2*z);
   }
   c.restore()
  }
   if(s.mode!=='flight'||s.done)return;
  if(s.kind!=='A')return;
  const arena=s.field;
  c.save();
  function flag(a,label,color,dy){
   c.font='bold '+(13*z)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
   const width=c.measureText(label).width+18*z;
   const x=clamp(a.x,width/2+6,w-width/2-6),y=clamp(a.y+dy*z,h*.222,h*.82);
   c.fillStyle='#06162cdd';c.beginPath();c.roundRect(x-width/2,y-12*z,width,24*z,7*z);c.fill();
   c.fillStyle=color;c.fillText(label,x,y)
  }
  for(const o of s.foes){
   if(o.dead)continue;
   const a=points[o.j];
   if(o.max>1){
    const width=13*o.max*z,y=a.y-(o.fixed?53:37)*z;
    c.fillStyle='#0b1323dc';c.fillRect(a.x-width/2-2,y-2,width+4,8*z);
    c.fillStyle=o.shield?'#ad96ff':o.open?'#58fcff':'#ffb849';
    for(let n=0;n<o.hp;n++)c.fillRect(a.x-width/2+n*13*z,y,11*z,4*z)
   }
  }
  const live=s.foes.filter(o=>!o.dead),g=arena.grip,b=arena.bolts[0];
  const next=live.find(o=>o.block)||live.find(o=>o.danger>.38&&!o.shield)||
   live.find(o=>o.type==='relay'||o.type==='healer'||o.type==='brood')||
   live.find(o=>!o.shield&&o.type!=='scout')||live[0];
  if(arena.parry||b&&!s.held){
   const shot=arena.parry||b;
   const a={x:w/2+shot.x/12.82*w,y:h/2-(shot.y-.63)/12.82*w};
   flag(a,arena.parry?'Release to return':'Swipe to return','#ffef83',-42)
  }else if(arena.cuts.length){
   flag(points[arena.cuts[0].from.j],'Disconnected','#68fff0',45)
  }else if(s.held&&arena.target&&(!g||!g.fixed||['claw','prism'].includes(g.type))){
   const label=g?combatTip(s).replace('Release · ',''):'Punch';
   const contact=g&&!['Collision','Counterpunch','Ricochet'].includes(label)?g:arena.target;
   flag(points[contact.j],label,'#68fff0',46)
  }else if(g)flag(points[g.j],combatTip(s).replace('Release · ',''),'#a0fff2',48);
  else if(!s.held&&next&&arena.clock>.23){
   const o=s.index===2&&s.gain===0?live[0]:next;
   if(arena.links.length&&!o.block&&o.danger<.4){
    const w=arena.links[0],a=points[w.from.j],b=points[w.to.j];
    flag({x:(a.x+b.x)*.5,y:(a.y+b.y)*.5},w.type==='fence'?'Cut gold link':'Cut violet link','#ffec95',-22)
   }else flag(points[o.j],advice(o),o.danger>.38?'#ff9665':'#bcfffb',o.y<.5?-59:52)
  }
  c.restore()
 };
}
