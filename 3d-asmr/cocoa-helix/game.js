"use strict";
const GAME={
  title:"Cocoa Helix",accent:"#ffd684",grade:0xb98984,
  palette:{sky:0x382b4b,haze:0xd39580},saturation:1.22,exposure:1.16,
  light:[-.5,.72,.48],ambient:[.54,.45,.50],key:[1.21,.96,.75],
  camera:{eye:[-1.7,4.38,7.6],at:[0,2.6,.96],fov:.82},
  foley:{snap:{gain:.84,lowpass:6400,takes:2},flake:{gain:.60,lowpass:5100,takes:2},cream:{gain:.76,lowpass:3200}},
  finishStyle:"quiet",finishDelay:1400
};
function makeGame(ctx){
  const end=30, required=new Set([12,17,23,28]);
  const floors=["Cocoa shell","Praline ribs","Crown"];
  const tints=[0x6f4143,0x9e624a,0xd49a65];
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
    ctx.foley("cream",{pan:ctx.pan(body),amount:.27,rate:.82});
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
    ctx.foley("flake",{pan:ctx.pan(targetHigh().p),amount:.33,rate:.62});
    ctx.hint(duration<low?"Hold until the outer ring glows.":"Release before the ring dims.");
  }
  function keys(key){if(key===" "||key==="ArrowUp")jump(false);}
  function land(tile){
    index++;journey=null;body=[...tile.p];sync();
    const pan=ctx.pan(tile.p),h=tile.high;
    flakes.push({tile,age:0});
    ctx.foley(h?"flake":"snap",{pan,amount:.91,rate:.83+(index%5)*.081});
    ctx.foley(h?"snap":"cream",{pan:ctx.pan(add(tile.p,[h?.37:-.28,0,.15])),amount:.48,rate:h?1.22:.93,delay:.085});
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
  function plate(m,tile){
    const [x,y,z]=tile.p,mat=tile.high?0xc18162:tints[tile.i%3],w=tile.high?1.31:1.19,d=tile.high?.78:.96;
    m.box(x,y-.087,z,w,.13,d,0x59354a,side*tile.a,9);
    m.box(x,y-.020,z,w+.055,.082,d+.045,mat,side*tile.a,9);
    for(let k=0;k<4;k++){
      const d=(k-1.5)*.22;
      m.tube([x+d*Math.cos(tile.a),y+.025,z+d*Math.sin(tile.a)*side-.29],
             [x+d*Math.cos(tile.a),y+.025,z+d*Math.sin(tile.a)*side+.28],.008,.008,0xddad83,6,9);
    }
  }
  function tower(m){
    m.tube([0,-1.00,0],[0,end*.52+.52,0],.86,.65,0x674452,32,9);
    m.tube([0,-.91,0],[0,-.26,0],2.73,2.21,0x714a5a,29,9);
    for(let i=0;i<10;i++){
      const y=.72+i*1.62;
      ring(m,[0,y,0],.86-i*.020,0xc59378,"xz",.039,4,36);
      for(let k=0;k<8;k++){
        const a=k*TAU/8+i*.33,r=.83-i*.018;
        m.oval(r*Math.sin(a),y+.24,r*Math.cos(a),.072,.25,.070,i%2?0xa96d68:0xd29479,a,9,12);
      }
    }
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      m.tube([Math.sin(a)*.56,end*.52+.23,Math.cos(a)*.56],[Math.sin(a)*.81,end*.52+1.27,Math.cos(a)*.81],.071,.031,0xd39c72,9,4);
      m.sphere([Math.sin(a)*.81,end*.52+1.28,Math.cos(a)*.81],[.061,.094,.063],0xffd482,1,11,7);
    }
  }
  function setup(m){
    tower(m);
    m.box(0,-1.19,0,29,.42,29,0x885b70,0,8);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,x=Math.sin(a)*13.5,z=Math.cos(a)*13.5;
      m.tube([x,-1,z],[x,17.0,z],.085,.084,0x9c6f81,12,9);
      for(let j=0;j<5;j++)m.sphere([x+.11,j*3.1+.83,z+.09],[.061,.081,.064],0xe0a78a,1,9,6);
    }
  }
  function draw(m,t){
    for(let i=Math.max(0,index-4);i<=Math.min(end,index+7);i++){
      plate(m,climb(i));
      if(i>0&&i<end)plate(m,climb(i,true));
      const p=climb(i).p,u=unit([p[0],0,p[2]]);
      m.tube([u[0]*.71,p[1]-.37,u[2]*.71],add(p,[0,-.10,0]),.075,.045,0x89606e,8,9);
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
        const p=add(tile.p,[Math.cos(a)*r,.10+.54*Math.sin(f*Math.PI)-(f>.62?(f-.62)*1.75:0),Math.sin(a)*r]);
        m.gem(...p,.085*(1-f*.65),.039,.068,0xe0a370,4,age*13+j,9);
        if(j%3===0)m.tube(tile.p,add(p,[0,-.09,0]),.012,.010,0x583446,5,8);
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
