"use strict";
const GAME={
  title:"Fold Current",accent:"#ffc5b5",grade:0xca8bae,
  palette:{sky:0x473b69,haze:0xdf8f9d},saturation:1.23,exposure:1.13,
  light:[-.50,.82,.39],ambient:[.54,.44,.58],key:[1.17,.90,.96],
  camera:{eye:[3.19,8.14,6.19],at:[.61,5.34,-3.32],fov:.85},
  foley:{paper:{gain:.71,lowpass:5500,takes:2},crease:{gain:.75,lowpass:4250,takes:2},wind:{gain:.68,lowpass:3500}},
  finishStyle:"quiet",finishDelay:1450
};
function makeGame(ctx){
  const end=30, check=[0,10,20];
  const banks=new Set([4,8,12,15,18,22,25,28]), rises=new Set([9,19,24,29]);
  const wings=["Folded ridge","Wind slots","Rose dunes"];
  const hues=[0xf1adbb,0xc7a7dd,0xf2c19e];
  let mode,u,index,checkpoint,speed,folded,fold,point,view,glints,failure,run=0,side,drag;
  const zone=i=>Math.min(2,Math.floor(i/10));
  const line=q=>[side*(2.04*Math.sin(q*.43)+.44*Math.sin(q*.87)),5.22-.151*q+.81*Math.sin(q*.36),-q*2.59];
  const offset=(q,x)=>{
    const a=line(q),b=line(q+.05),v=unit(sub(b,a));
    return add(a,[v[2]*x,0,-v[0]*x]);
  };
  const label=()=>ctx.stage(zone(index)+1,3,wings[zone(index)]+" · "+index+" of "+end);
  function reset(){
    mode="ready";u=0;index=0;checkpoint=0;speed=.84;folded=false;fold=0;side=run++%2?-1:1;
    point=line(0);view=[...point];glints=[];failure=0;drag=false;
    ctx.pause(false);label();ctx.ui("Hold to fold at pink turns. Release for gold lifts.",0);
  }
  function start(){
    if(mode!=="ready"&&mode!=="retry"&&mode!=="paused")return;
    mode="glide";ctx.pause(true);
  }
  function stopWind(){ctx.stopTexture("wind");ctx.stopTexture("paper");}
  function pause(){
    if(mode!=="glide")return;
    mode="paused";ctx.pause(false);stopWind();
  }
  function brake(value){
    if(mode!=="glide"||folded===value)return;
    folded=value;
    ctx.foley(value?"crease":"paper",{pan:ctx.pan(point),amount:.64,rate:value?.96:1.13});
  }
  function keys(k){if(k===" "||k==="ArrowUp"){if(mode==="glide")brake(!folded);else start();}}
  function gesture(phase){
    if(phase==="down"&&mode==="glide"){drag=true;brake(true);}
    if(phase==="end"){
      if(drag){drag=false;brake(false);}
      else if(mode==="ready"||mode==="retry"||mode==="paused")start();
    }
  }
  function fail(text){
    mode="return";failure=.85;ctx.pause(false);stopWind();
    ctx.hint(text);ctx.foley("paper",{amount:.64,pan:ctx.pan(point),rate:.58});
  }
  function rewind(){
    mode="retry";u=index=checkpoint;speed=.78;folded=false;fold=0;drag=false;
    point=line(u);view=[...point];glints=[];
    label();ctx.ui("Resume at the last paper gate.",index/end);
  }
  function cross(i){
    if(banks.has(i)&&(!folded||speed>.76)){
      fail("Fold earlier at the pink turn.");return;
    }
    if(rises.has(i)&&(folded||speed<.80)){
      fail("Open wings before the gold lift.");return;
    }
    index=i;label();ctx.ui("Pink turn: fold. Gold lift: open.",index/end);
    if(check.includes(index)){checkpoint=index;ctx.hint(wings[zone(index)]);}
    const p=line(i),tone=i%3;
    glints.push({p,age:0,tint:hues[tone]});
    ctx.foley(tone===0?"crease":tone===1?"paper":"wind",{amount:.65,pan:ctx.pan(p),rate:.86+(i%6)*.072});
    ctx.foley("crease",{amount:.35,pan:ctx.pan(add(p,[(i%2?1:-1)*.52,0,.04])),rate:.85,delay:.11});
    if(index===end){
      mode="won";ctx.pause(false);stopWind();
      ctx.foley("paper",{pan:-.48,amount:.58,rate:.87,delay:.12});
      ctx.foley("crease",{pan:.47,amount:.45,rate:1.22,delay:.36});
      ctx.finish("Paper horizon!",end+" folds flown through the canyon.",point);
    }
  }
  function tick(dt){
    glints.forEach(g=>g.age+=dt);glints=glints.filter(g=>g.age<1.25);
    if(mode==="return"){
      failure-=dt;point=add(point,[.74*dt,-1.24*dt,-.38*dt]);
      if(failure<=0)rewind();
    }
    if(mode==="glide"){
      const goal=folded?.56:1.02+zone(index)*.075;
      speed=lerp(speed,goal,Math.min(1,dt*4.8));
      fold=lerp(fold,Number(folded),Math.min(1,dt*7.5));
      u=Math.min(end,u+speed*dt);point=line(u);
      if(Math.floor(u)>index)cross(index+1);
      if(mode==="glide")ctx.texture("wind",{pan:ctx.pan(point),amount:.19+speed*.12,rate:.73+speed*.21,offset:.33});
    }
    view=lerpPoint(view,point,Math.min(1,dt*6.8));
  }
  function camera(){
    const [x,y,z]=view,a=line(u+1.25);
    const yaw=clamp((a[0]-x)*.6,-1.38,1.38);
    return {eye:[x*.85+1.16-yaw*.53,y+3.61,z+5.98],at:[a[0]*.20+x*.76,y+.05,z-2.76],fov:.85};
  }
  function arches(m,i){
    const a=line(i),c=check.includes(i)?0xffd8b3:banks.has(i)?0xf391b1:rises.has(i)?0xffd39c:0xcaa0ca;
    let prev=offset(i,-1.20);
    for(let k=0;k<=9;k++){
      const f=k/9,p=offset(i,(f-.5)*2.42);
      p[1]=a[1]+.23+1.44*Math.sin(f*Math.PI)**.7;
      if(k)m.tube(prev,p,k===1||k===9?.047:.035,.038,c,7,9);
      if(k%3===0)m.sphere(p,[.052,.053,.052],c,1,10,6);
      prev=p;
    }
  }
  function drawWing(m,p,w,bank,color){
    const [x,y,z]=p;
    const nose=[x,y+.14,z-.51],tail=[x,y+.05,z+.37],crease=[x,y+.24,z-.03];
    for(const s of [-1,1]){
      const edge=[x+s*w,y+.07+s*bank,z+.22],heel=[x+s*w*.54,y+.014,z+.38];
      m.tri(nose,edge,crease,color,9);m.tri(nose,crease,edge,color,9);
      m.tri(crease,edge,heel,0xd592ac,9);m.tri(crease,heel,edge,0xd592ac,9);
      m.tri(heel,tail,crease,0xffd5b1,8);
      m.tube(crease,edge,.013,.010,0xffe0c5,7,4);
    }
    m.tube(tail,nose,.018,.012,0xe4a7b6,7,4);
  }
  function setup(m){
    m.box(0,-1.06,-38,30,.55,103,0xae7195,0,8);
    const rand=seeded(281);
    for(let i=0;i<69;i++){
      const z=3-i*1.38,x=(i%2?-1:1)*(3.86+rand()*2.28),h=2.38+3.02*rand();
      const a=[x-.97,-.79,z+1.1],b=[x+.96,-.79,z+.96],c=[x+.66,-.79,z-.90],d=[x-.96,-.79,z-1.06];
      const tip=[x+(rand()-.5)*.84,h,z+rand()*.46];
      m.tri(a,b,tip,[0xa96994,0xde9aaa,0xc48cbb][i%3],8);
      m.tri(b,c,tip,0x9a719a,9);m.tri(c,d,tip,0xcc8ea5,8);m.tri(d,a,tip,0xe1a7b4,9);
      m.tube(b,tip,.023,.013,0xe7acbe,6,4);
    }
  }
  function draw(m,t){
    for(let k=Math.max(0,index-3);k<=Math.min(end,index+7);k++){
      if(k===end||check.includes(k)||banks.has(k)||rises.has(k))arches(m,k);
      else{
        const p=line(k);
        m.gem(...add(p,[0,.054,0]),.112,.112,.083,hues[k%3],5,t*.34+k,9);
        ring(m,add(p,[0,-.08,0]),.28,hues[k%3],"xz",.013,4,22);
      }
      const left=offset(k,-1.34),right=offset(k,1.34);
      for(const a of [left,right]){
        m.tube(add(a,[0,-.45,0]),add(a,[0,.06,0]),.042,.021,0xe2a7b6,8,9);
        m.sphere(add(a,[0,.096,0]),[.057,.055,.056],check.includes(k)?0xffdfaa:0xf1a8be,1,10,7);
      }
    }
    const bank=clamp((line(u+.16)[0]-point[0])*.35,-.17,.17),spread=.47-.26*fold;
    drawWing(m,add(point,[0,.16,0]),spread,bank,folded?0xf4b6c5:0xffedcf);
    for(const {p,age,tint} of glints){
      const f=age/.92;
      if(f<1)ring(m,add(p,[0,.17,0]),.27+f*.46,tint,"xz",.023*(1-f)+.006,1,25);
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        m.gem(...add(p,[.62*f*Math.cos(a),.15+.38*Math.sin(f*Math.PI),.62*f*Math.sin(a)]),.036,.050,.031,tint,4,i*f,9);
      }
    }
    if(mode==="ready"||mode==="retry"||mode==="paused"){
      ctx.control("start",mode==="ready"?"Start flight":mode==="retry"?"Retry flight":"Continue flight",start);
      if(mode==="ready")gestureCue(m,point,line(1),t,0xffd8b9);
    }
    if(mode==="glide"){
      const upcoming=index+1, change=(banks.has(upcoming)||rises.has(upcoming));
      const p=add(point,[.56,.31,.38]);
      if(change){
        const q=line(upcoming),color=banks.has(upcoming)?0xff9fc3:0xffd39d;
        ring(m,add(q,[0,.26,0]),.28+.053*Math.sin(t*6),color,"xz",.021,1,23);
      }
      ctx.mark("brake",folded?"Open wings":"Fold wings",p,()=>brake(!folded),{kind:"dot",symbol:folded?"↔":"↧"});
    }
    if(mode==="won"){
      for(let i=0;i<7;i++)drawWing(m,add(point,[(i-3)*.36,.66+.26*Math.sin(t*2+i),-1.28-(i%3)*.56]),.25,.09*Math.sin(t+i),hues[i%3]);
      ctx.light(add(point,[0,.7,0]),0xffc8bb,1.28);
    }
  }
  return {reset,setup,draw,tick,camera,pause,gesture,keys};
}
