import * as T from 'three';
import {V} from './art.js';

const smooth=T.MathUtils.smoothstep;
const wave=x=>Math.sin(Math.PI*Math.min(1,Math.max(0,x)));
const mix=T.MathUtils.lerp;
function turn(o,x,y,z,weight=1){
 o.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),weight);
}
export function action(s,heroes,camera,fov){
 const {spider,iron}=heroes,{t,d,step:k}=s;
 const at=(x,y,depth)=>V(x,y,-d-depth);
 const pose={side:s.flank,swing:0,kick:0,web:0,tuck:0,push:0,flight:0,brake:0,lift:0,turn:0,jet:0};
 const frame=(eye,look,roll,extra,w=1)=>{
  const q=camera.quaternion.clone();camera.position.lerp(eye,w);
  camera.lookAt(look);camera.rotateZ(roll);camera.quaternion.copy(q.slerp(camera.quaternion,w));
  camera.fov+=extra*w;camera.updateProjectionMatrix()
 };
 if(s.mode==='ready'||s.mode==='won')return pose;
 if(s.kind==='A'){
  const f=s.field,e=f.events.at(-1),g=f.grip;
  const u=e?e.age/.64:1,q=1-smooth(u,.27,.92),p=smooth(u,0,.29)*q;
  const a=e?.end||g||s.point,dx=e?.dx||0,dy=e?.dy||0;
  const web=e?.side==='web',swing=web?p:p*.58,drive=web?p*.73:p;
  const grab=g?s.press:0,bank=s.held?Math.tanh(s.vx*.056):0;
  const side=a.x<0?-1:1,scale=(a.z+8.1)/24.1;
  const tx=a.x*scale,ty=1.46+(a.y-1.46)*scale;
  const forward=Math.min(19,a.z||16);
  const reach=at(s.x*.3*s.press-1.18,-.4+(s.y-.4)*.37*grab,1.3+3.6*grab);
  spider.position.copy(reach).lerp(at(tx-1.04,ty+.41,forward-1.64),swing);
  spider.position.y+=Math.sin(u*Math.PI)*1.65;
  iron.position.copy(at(1.11+.22*s.x*s.press,-.58+.21*s.y*s.press,.46+s.press*1.4))
   .lerp(at(tx+.54-dx*(.3-u)*3,ty-.3,forward-1.26),drive);
  turn(spider,.35-.54*grab+.64*swing,Math.PI-.51-.23*bank,-.22-.74*bank+swing*side*1.73);
  turn(iron,.43+drive*.9-.43*dy*p,Math.PI+.3-.65*dx*drive,.47*bank+.82*drive*dx);
  pose.web=Math.max(grab,swing);pose.kick=swing;pose.tuck=.68+grab*.26;pose.side=side;
  pose.push=Math.max(drive,.3*s.press);pose.swing=grab*.78;pose.flight=drive;
  pose.brake=grab;pose.jet=drive*2.3;pose.turn=bank;
  if(e?.kind==='sever'){
   iron.position.x+=p*dx*1.64;iron.rotateZ(p*dx*1.43);
   spider.position.y+=p*1.86;pose.kick=1;pose.jet=2*p
  }else if(e?.kind==='bind'||e?.kind==='peel'){
   spider.position.z+=5*p;spider.position.x+=dx*p*2.25;
   pose.web=1;pose.brake=p;pose.tuck=p;pose.push=1
  }else if(e?.kind==='reflect'||e?.kind==='redirect'){
   iron.position.z+=p*6;spider.position.z+=p*4;iron.rotateX(-p*.76);
   pose.brake=p;pose.push=1;pose.swing=p
  }else if(e?.kind==='lift'){
   iron.position.y+=p*2.1;iron.rotateX(-p);pose.lift=p
  }
  const close=e?.duo?.84:.59;
  frame(at(tx*.48+side*.4,1.1+ty*.29,-3.8+close*3.7),at(tx,ty,forward),side*p*.092,5,p*close);
  camera.position.x+=f.shake*Math.cos(82*t);camera.position.y+=f.shake*Math.sin(t*71);
  return pose
 }
 if(k==='sling'){
  const f=s.field,u=Math.min(1,f.shot/.86),v=smooth(f.shot,.86,1.23);
  const distance=f.range*u,x=f.dx*distance,y=-2.58+f.dy*distance;
  const rest=at(.34*f.dx*f.draw,-.36-.76*f.draw,3.42-f.draw*2.26);
  iron.position.copy(rest);
  if(f.shot){
   // Ease out of the actual draw pose, then follow the formation in perspective.
   const r=Math.max(distance,3.9),z=9+(r-3.9)*7/2.28,k=(z+8.1)/24.1;
   iron.position.lerp(at(f.dx*r*k,1.46+(f.dy*r-4.04)*k,z),Math.min(1,distance/3.9))
    .lerp(at(0,-.36,3.42),v);
  }
  const arc=wave(f.shot/1.23);
  spider.position.copy(at(-1.54+.24*f.dx,-.63-.48*f.draw+2.22*arc,1.46+9*arc));
  // With the model facing away (yaw PI), positive roll tips the helmet right.
  const lean=f.dx*(1-v);
  turn(iron,.5+arc*.76+.25*f.draw*(1-v),Math.PI-lean*.43,lean*(.39-.33*arc));
  pose.turn=-lean;
  turn(spider,.36+.48*f.draw-.77*arc,Math.PI-.62,-.45-f.dx*.54+arc*1.56);
  pose.web=1;pose.tuck=.8;pose.swing=f.draw;pose.kick=arc;pose.jet=2*arc;
  pose.flight=arc;pose.brake=f.draw*(1-arc);pose.push=arc;
  const bank=smooth(f.shot,.12,.79)*(1-v);
  frame(at(x*.69,1.3+y*.41,11),at(x,1+y*.83,25),-.14*f.dx,5,bank);
  return pose
 }
 const flank=s.flank,flight=s.move?s.attack:0;
 const aim=at(...(s.move?[s.move.center.x,s.move.center.y,s.move.center.z]:[s.tx,s.ty,16]));
 // Keep the action plane stable while the finger moves. Only the heroes bank.
 const reach=s.press,lean=Math.tanh(s.vx*.063),riseY=Math.tanh(s.vy*.067);
 const lateral=s.x*.29,up=(s.y-1)*.36;
 const depth=3+Math.min(1,s.focus)*2.44;
 const side=s.x>0?1:-1;
 spider.position.lerp(at(lateral-1.12,up-.27+.5*lean,depth+1.13),reach);
 iron.position.lerp(at(lateral*.83+1.13,up-.84-.33*riseY,depth*.8),reach);
 for(const [o,sign] of [[iron,1],[spider,-1]]){
  const delta=aim.clone().sub(o.position);
  turn(o,.31+Math.atan2(delta.y,-delta.z)+.21*riseY,Math.PI-Math.atan2(delta.x,-delta.z)+sign*.18,
    -.55*lean+.14*sign-.18*side,reach);
 }
 pose.swing=reach*(.34+.6*Math.abs(lean));pose.web=reach;pose.tuck=reach*(.6+.26*riseY);
 pose.push=reach;pose.flight=.48*reach;pose.turn=-s.x/5;pose.jet=reach*(.36+.65*Math.abs(lean));pose.side=side;
 if(s.move&&s.gain+s.move.captured.length<s.need){
  const u=flight/.65,bank=wave(u),p=wave(u**1.28);
  const cut=s.move.cut;
  spider.position.lerp(at(aim.x*.7+flank*1.32,aim.y+.86,11.6),bank);
  iron.position.lerp(at(aim.x*.62-flank*.9,aim.y-.87,8.7),p);
  spider.position.y+=bank*1.07;spider.rotateZ(flank*bank*.94);
  if(cut){
   spider.position.lerp(at(aim.x+cut.x*(u-.53)*7,aim.y+cut.y*(u-.53)*7,14),bank);
   spider.rotateZ(Math.atan2(cut.y,cut.x)*bank);
   iron.position.x-=cut.x*bank*.66;iron.position.y-=cut.y*bank*.52;
   pose.swing=0;pose.tuck=.13;pose.side=s.flank;
  }
  pose.kick=bank;pose.jet+=p;pose.push=1;
  frame(at(.56*flank,1,-6.76),at(.25*aim.x,1.24,14),bank*.047*flank,4.2,bank);
 }else if(s.move){
  const rise=smooth(flight,0,.52),inward=wave(flight/.59),hit=s.done?Math.exp(-s.after*6):0;
  const burst=s.done?smooth(s.after,0,.73):0;
  const orbit=smooth(flight,.1,1.19),theta=-flank*(.14+orbit*.49);
  const axis=V(Math.sin(theta),0,Math.cos(theta)),across=V(Math.cos(theta),0,-Math.sin(theta));
  const place=(lateral,up,back)=>aim.clone().addScaledVector(axis,back).addScaledVector(across,lateral).add(V(0,up,0));
  const run=smooth(flight,0,.59);
  const kick=wave((flight-.07)/.77);
  const exit=smooth(flight,.52,1.32);
  const fin=k==='finish',pincer=s.volley;
  const a=place(-flank*(.93+.19*burst),-1.08+.38*hit+.73*burst,3.25+1.17*hit+burst*1.08);
  const b=place(flank*(1.24+.73*exit),.18+2.1*exit,.69+3.11*exit);
  // Split the formation on a salvo, then fly back through the gaps.
  if(pincer){
   a.copy(place(-flank*1.67,.55+burst*1.45,4.18+hit*1.27));
   b.copy(place(flank*1.97,-1.07+3.4*exit,3.36+exit));
  }
  if(fin){
   a.copy(place(-flank*.88,-.24+1.76*burst,1.98+2.4*burst));
   b.copy(place(flank*1.05,.43+.77*burst,2.47));
  }
  iron.position.lerp(a,run);
  spider.position.lerp(b,smooth(flight,0,.49));
  spider.position.y+=(pincer?-1.22:fin?2:1.4)*inward;iron.position.y+=(pincer?1.73:-.63)*inward;
  if(s.move.cut){
   spider.position.x+=s.move.cut.x*inward*1.54;
   spider.position.y+=s.move.cut.y*inward*1.33;
  }
  if(fin)spider.position.x+=inward*1.14;
  if(pincer)spider.position.x+=flank*inward*.75;
  turn(iron,.25+.99*inward-.48*hit+.54*burst,Math.PI+theta-flank*.34,flank*(.27*inward-.28*hit),smooth(flight,0,.18));
  turn(spider,.38-.97*kick+exit*.98,Math.PI+theta+flank*.72,-flank*(.71*kick+.44*exit+(fin?6.283*smooth(flight,0,.81):pincer?1.44*inward:0)),smooth(flight,0,.24));
  pose.kick=kick;pose.tuck=1-kick;pose.web=1-kick;pose.push=smooth(flight,.18,.47)*(1-burst);
  pose.flight=inward+.62*burst;pose.brake=hit;pose.jet=1.6*inward+burst;
  const eye=place(0,.46+1.9*burst,9.35+2.78*burst+1.22*hit);
  if(pincer)eye.addScaledVector(axis,3.94+1.58*inward);
  if(fin){
   eye.addScaledVector(axis,2.32);
   eye.y-=2.25*inward
  }
  eye.x+=hit*.14*Math.sin(74*t);eye.y+=hit*.13*Math.cos(51*t);
  frame(eye,place(0,-.29+.42*burst,1.48),flank*(.116*inward-.066*hit-.06*burst),7*inward-4+hit*9+burst*6,rise);
 }
 return pose
}
