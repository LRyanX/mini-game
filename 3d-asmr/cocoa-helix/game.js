"use strict";
const GAME={
  title:"Cocoa Helix",accent:"#a4f5df",grade:0x9ac8bc,
  palette:{sky:0x23454a,haze:0x709d91},saturation:1.21,exposure:1.13,
  light:[-.5,.72,.48],ambient:[.52,.65,.61],key:[1.17,1.08,.97],
  camera:{eye:[-1.7,4.38,7.6],at:[0,2.6,.96],fov:.82},
  foley:{snap:{gain:.84,lowpass:6400,takes:2},flake:{gain:.60,lowpass:5100,takes:2},cream:{gain:.76,lowpass:3200}},
  finishStyle:"quiet",finishDelay:1400
};
function makeGame(ctx){
  const end=30, required=new Set([12,17,23,28]);
  const floors=["Cocoa shell","Praline ribs","Crown"];
  const tints=[0x503028,0x693c30,0x805039];
  let index,body,view,angle,spin,journey,grip,charge,flash,flakes,counts,mode,round=0,side,finishAge;
  const stage=i=>Math.min(2,Math.floor(i/10));
  const climb=(i,higher=false)=>{
    const a=i*.45+(higher?.19:0),r=higher?2.71:1.92+.16*Math.sin(i*.91),y=.52+i*.52+(higher?.19:0);
    return {a,i,high:higher,p:[side*r*Math.sin(a),y,r*Math.cos(a)]};
  };
  const current=()=>climb(index,counts.has(index));
  const targetHigh=()=>climb(index+1,true);
  const sync=()=>ctx.stage(stage(index)+1,3,floors[stage(index)]+" · "+index+" of "+end);
  function reset(){
    side=round++%2?-1:1;index=0;counts=new Set();body=climb(0).p;angle=spin=0;
    view=[...body];journey=null;grip=false;charge=0;flash=0;flakes=[];mode="climb";finishAge=0;
    sync();ctx.pause(false);ctx.ui("Tap a ledge or hold the outer ledge to charge.",0);
  }
  function jump(high){
    if(journey||mode!=="climb"||(!high&&required.has(index+1)))return;
    const to=climb(index+1,high);
    journey={from:[...body],to,t:0,length:high?1.01:.78};
    if(high)counts.add(index+1);
  }
  const range=()=>stage(index)===0?[.31,1.16]:stage(index)===1?[.42,.99]:[.49,.92];
  function gripLedge(duration,phase){
    if(mode!=="climb"||journey)return;
    if(phase==="start"){grip=true;charge=0;return;}
    grip=false;
    if(phase==="cancel")return;
    const [low,high]=range();
    if(duration>=low&&duration<=high){jump(true);return;}
    flash=.96;
    ctx.hint(duration<low?"Hold until the outer ring glows.":"Release before the ring dims.");
  }
  function keys(key){if(key===" "||key==="ArrowUp")jump(false);}
  function land(tile){
    index++;journey=null;body=[...tile.p];sync();
    const pan=ctx.pan(tile.p),h=tile.high;
    flakes.push({tile,age:0});
    ctx.foley("snap",{pan,amount:h?.98:.87,rate:.91+(index%5)*.040});
    ctx.foley("flake",{pan:ctx.pan(add(tile.p,[h?.37:-.28,0,.15])),amount:h?.57:.38,rate:h?1.12:.98,delay:.077});
    ctx.ui("Look to the next lit ledge.",index/end);
    if(index===end){
      mode="won";
      ctx.foley("cream",{pan:-.38,amount:.67,rate:.76,delay:.14});
      ctx.foley("snap",{pan:.47,amount:.47,rate:1.22,delay:.42});
      ctx.finish("Cocoa crown!",end+" ledges climbed · "+counts.size+" outer breaks",tile.p);
    }
  }
  function tick(dt){
    flash=Math.max(0,flash-dt);
    flakes.forEach(x=>x.age+=dt);flakes=flakes.filter(x=>x.age<1.15);
    if(grip)charge+=dt;
    if(journey){
      const move=journey;move.t+=dt;
      const f=Math.min(1,move.t/move.length);
      const a=lerp(current().a,move.to.a,f),r=lerp(Math.hypot(current().p[0],current().p[2]),Math.hypot(move.to.p[0],move.to.p[2]),f);
      body=[side*r*Math.sin(a),lerp(move.from[1],move.to.p[1],f)+(.61+(move.to.high?.32:0))*Math.sin(f*Math.PI),r*Math.cos(a)];
      angle=a;
      if(f===1)land(move.to);
    }
    if(mode==="won")finishAge+=dt;
    spin=lerp(spin,angle,Math.min(1,dt*7.6));
    view=lerpPoint(view,body,Math.min(1,dt*6.2));
  }
  function camera(){
    const a=spin+.01+.13*Math.min(1,finishAge),r=9.02+.57*Math.min(1,finishAge);
    const target=climb(Math.min(end,index+1),index+1<end).p;
    return {eye:[side*r*Math.sin(a),view[1]+3.52,r*Math.cos(a)],at:[lerp(view[0],target[0],.32)*.72,view[1]+1.45,lerp(view[2],target[2],.32)*.72],fov:.83};
  }
  function plate(m,tile,broken,age){
    const [x,y,z]=tile.p,mat=tints[tile.i%3],w=tile.high?1.31:1.19,d=tile.high?.78:.96;
    const a=side*tile.a;
    const fraction=broken?Math.min(1,.25+age/.17):0;
    for(const s of [-1,1]){
      const u=s*(w*.25+fraction*.101);
      const q=[x+u*Math.cos(a),y-.028-fraction*(s>0?.074:.019),z-u*Math.sin(a)];
      m.box(q[0],q[1]-.063,q[2],w*.50,.075,d,0x3d2729,a,9);
      m.box(q[0],q[1]-.019,q[2],w*.50-.009,.027,d-.018,tile.high?0x98dfc5:0xd49070,a,9);
      m.box(q[0],q[1]+.012,q[2],w*.50,.054,d+.045,mat,a,9);
      for(const k of [-1,1])for(const v of [-d*.234,d*.234]){
        const local=k*w*.105;
        m.box(q[0]+local*Math.cos(a)+v*Math.sin(a),q[1]+.050,q[2]-local*Math.sin(a)+v*Math.cos(a),
          w*.185,.023,d*.427,tile.high?0x6d4a39:mat,a,9);
      }
    }
  }
  function setup(m){
    m.box(0,-1.19,0,23,.42,23,0x47736d,0,8);
    for(let face=0;face<4;face++){
      const a=face*TAU/4,s=Math.sin(a),c=Math.cos(a),x=s*11.2,z=c*11.2;
      m.box(x,9.0,z,22.8,20.1,.34,0x4c8e82,a,8);
      for(let y=0;y<12;y++)for(let u=0;u<14;u++){
        const offset=(u-6.5)*1.59;
        m.box(x+c*offset-s*.19,-.06+y*1.67,z-s*offset-c*.19,1.56,1.638,.085,
          [0x55938c,0x60a196,0x6aa89b][(y*(face+1)+u)%3],a,8);
      }
      for(const y of [.64,5.19,9.86,14.54,19.0])
        m.box(x-s*.27,y,z-c*.27,22.19,.105,.094,0x95f1cc,a,1);
    }
  }
  function draw(m,t){
    for(let i=Math.max(0,index-4);i<=Math.min(end,index+7);i++){
      const hit=i>0&&i<=index,outer=counts.has(i),age=flakes.find(f=>f.tile.i===i)?.age??1;
      plate(m,climb(i),hit&&!outer,age);
      if(i>0&&i<end)plate(m,climb(i,true),hit&&outer,age);
    }
    const [x,y,z]=body;
    m.oval(x,y+.225,z,.233,.231,.226,0xeed6ac,0,9,20);
    m.oval(x,y+.32,z+.10,.150,.091,.12,0xb27268,0,9,18);
    for(const s of [-1,1]){
      m.oval(x+s*.185,y+.109,z-.065,.088,.066,.115,0xd29082,0,9,13);
      m.sphere([x+s*.091,y+.309,z+.206],[.028,.034,.023],0x543c50,4,10,7);
    }
    for(const {tile,age} of flakes){
      const f=Math.min(1,age/.83);
      for(let j=0;j<13;j++){
        const a=j*2.4,r=.15+f*(.42+j%4*.17);
        const p=add(tile.p,[Math.cos(a)*r,.07+.44*Math.sin(f*Math.PI)-f*f*.92,Math.sin(a)*r]);
        m.gem(...p,.091*(1-f*.46),.049,.074,j%4?0x75472f:0xd9aa7b,4,age*13+j,9);
      }
    }
    if(mode==="won"){
      const p=add(body,[0,.62,0]);
      ring(m,p,.54+.17*Math.sin(t*3),0xffd28b,"xz",.021,1,30);ctx.light(p,0xffd09a,1.27);
      return;
    }
    if(journey)return;
    const n=climb(index+1),h=targetHigh();
    if(!required.has(index+1)){
      const p=add(n.p,[0,.17,0]);
      ctx.mark("step","Tap near ledge",p,()=>jump(false),{kind:"dot",symbol:"↑"});
      if(index<2)gestureCue(m,add(body,[0,.07,0]),p,t,0xffdcac);
    }
    const window=range();
    const good=grip&&charge>=window[0]&&charge<=window[1];
    const p=add(h.p,[0,.24,0]);
    if(index+1<end){
      ring(m,p,.23+.18*clamp(charge/window[0],0,1),flash?0xf09c92:good?0xffdf99:0xe8b68d,"xz",.019,1,24);
      ctx.mark("outer","Hold outer ledge",add(p,[0,.13,.02]),()=>{},{kind:"dot",symbol:good?"✦":"◇",hold:gripLedge});
    }
  }
  return {reset,setup,draw,tick,camera,keys};
}
