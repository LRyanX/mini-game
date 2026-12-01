"use strict";
const GAME={
  title:"Jingle Spire",accent:"#ffe4a4",grade:0x919bd1,palette:{sky:0x333e68,haze:0xbf686e},
  light:[-.51,.74,.45],ambient:[.55,.60,.74],key:[1.17,1.04,.88],saturation:1.22,exposure:1.10,
  camera:{eye:[.60,5.35,9.72],at:[.35,2.52,1.58],fov:.81},
  foley:{snow:{gain:.68,lowpass:5700,takes:2},wrap:{gain:.73,lowpass:6300,takes:2},bell:{gain:.74,lowpass:7300},wood:{gain:.63,lowpass:4500}},
  finishStyle:"quiet",finishDelay:1720
};
function makeGame(ctx){
  const end=27,bellStops=[7,15,23],forks=[4,12,20],lifts=[9,13,17,21,25];
  const names=["Wrapping stairs","Sleigh lifts","Starlight loft"];
  const kinds=["snow","wrap","wood"];
  const paint=[0xdc594f,0x398363,0xc88461,0xc64856];
  let index,lookAt,angle,body,hop,done,time,collect,chosen,marks,flash,round=0,side,finale;
  const stage=i=>Math.min(2,Math.floor(i/9));
  function step(i,wide=false,t=0){
    const motion=lifts.includes(i)?.13*Math.sin(t*3.12+i*.62):0;
    const a=i*.485+(wide?.165:0)+motion,r=2.24+.17*Math.sin(i*1.17)+(wide?.64:0);
    return {i,a,wide,material:i%3,p:[side*r*Math.sin(a),.65+i*.422+.09*Math.cos(i*.89)+(wide?.19:0)+(lifts.includes(i)?.17*Math.sin(t*3.12+i*.62):0),r*Math.cos(a)]};
  }
  const glows=i=>!lifts.includes(i)||Math.cos(time*3.12+i*.62)>.01;
  const now=()=>step(index,chosen.has(index),0);
  const bellPart=()=>bellStops.indexOf(index);
  const waiting=()=>bellPart()>=0&&!collect.has(index);
  function refresh(){
    ctx.stage(stage(index)+1,3,names[stage(index)]+" · "+index+" of "+end);
    ctx.ui(waiting()?"Tap the bow to collect its bell.":"Hop to the next gift. Ride on gold.",index/end);
  }
  function reset(){
    index=0;side=round++%2?-1:1;time=0;hop=null;done=false;collect=new Set();chosen=new Set();
    angle=0;marks=[];flash=0;finale=0;body=step(0).p;lookAt=[...body];
    ctx.pause(false);refresh();
  }
  function jump(wide){
    if(hop||done||waiting())return;
    const next=index+1;
    if(!glows(next)){flash=.75;ctx.hint("Hop when the sleigh lamp glows.");ctx.foley("wood",{pan:ctx.pan(body),amount:.24,rate:.71});return;}
    const to=step(next,wide,time);
    hop={from:[...body],a:now().a,to,age:0,span:wide?.94:.87};
    if(wide)chosen.add(next);
  }
  function giftBell(){
    if(!waiting())return;
    collect.add(index);refresh();
    ctx.foley("wrap",{pan:ctx.pan(body),amount:.66,rate:.92+(collect.size-1)*.08});
    ctx.foley("bell",{pan:ctx.pan(add(body,[.28,.4,0])),amount:.80,rate:.91+(collect.size-1)*.12,delay:.103});
    ctx.sparkle(add(body,[0,.55,0]),0xffd68f,9);
  }
  function land(to){
    index++;hop=null;body=to.p;refresh();
    marks.push({p:to.p,material:to.material,age:0});
    const pan=ctx.pan(to.p);
    ctx.foley(kinds[to.material],{pan,amount:.84,rate:.86+(index%5)*.055});
    if(lifts.includes(index))ctx.foley("bell",{pan,amount:.45,rate:.84,delay:.09});
    if(index===end){
      done=true;
      ctx.foley("bell",{pan:-.55,amount:.58,rate:.82,delay:.14});
      ctx.foley("bell",{pan:.47,amount:.67,rate:1.12,delay:.50});
      ctx.finish("The spire is lit!",collect.size+" bells hung · "+end+" platforms climbed.",to.p);
    }
  }
  function tick(dt){
    time+=dt;flash=Math.max(0,flash-dt);
    marks.forEach(m=>m.age+=dt);marks=marks.filter(m=>m.age<.90);
    if(hop){
      const h=hop;h.age+=dt;
      const f=Math.min(1,h.age/h.span),a=lerp(h.a,h.to.a,f),r=lerp(Math.hypot(h.from[0],h.from[2]),Math.hypot(h.to.p[0],h.to.p[2]),f);
      body=[side*r*Math.sin(a),lerp(h.from[1],h.to.p[1],f)+(.56+(h.to.wide?.40:0))*Math.sin(f*Math.PI),r*Math.cos(a)];
      angle=lerp(angle,a,Math.min(1,dt*5.4));
      if(f>=1)land(h.to);
    }
    if(done)finale+=dt;
    lookAt=lerpPoint(lookAt,body,Math.min(1,dt*6.5));
  }
  function camera(){
    const next=step(Math.min(end,index+1),forks.includes(index+1),time).p;
    const a=angle+.24,r=9.5+Math.min(1,finale)*.76;
    return {eye:[side*r*Math.sin(a),lookAt[1]+3.86,r*Math.cos(a)],at:[lerp(lookAt[0],next[0],.53)*.86,lookAt[1]+1.53,lerp(lookAt[2],next[2],.53)*.86],fov:.91};
  }
  function boxGift(m,p,size,tint,ribbon,angle=0){
    const [x,y,z]=p;
    m.box(x,y-size*.24,z,size,size*.52,size*.84,tint,angle,9);
    m.box(x,y+.021,z,size*1.055,size*.065,size*.887,tint,angle,9);
    m.box(x,y+.049,z,size*.18,.022,size*.901,ribbon,angle,4);
    m.box(x,y+.053,z,size*1.057,.023,size*.172,ribbon,angle,4);
    m.box(x,y-size*.21,z+size*.431,size*.175,size*.50,.029,ribbon,angle,4);
  }
  function bow(m,p,tint,r=.19){
    m.oval(p[0]-r*.61,p[1],p[2],r,.065,r*.56,tint,-.5,9,14);
    m.oval(p[0]+r*.61,p[1],p[2],r,.065,r*.56,tint,.5,9,14);
    m.sphere(p,[r*.42,.072,r*.37],tint,4,10,7);
  }
  function fir(m){
    const h=12.20;
    m.tube([0,-.74,0],[0,h-.41,0],.20,.04,0x6b4c55,13,8);
    for(let j=0;j<14;j++){
      const y=.52+j*.76,r=1.43-j*.072;
      m.tube([0,y,0],[0,y+1.69,0],r,.024,j%2?0x1f6452:0x31806a,16,9);
      for(let k=0;k<9;k++){
        const a=k*TAU/9+j*1.64,d=r*(.83-(k%2)*.16);
        const p=[d*Math.cos(a),y+.24+(k%2)*.271,d*Math.sin(a)];
        m.sphere(p,[.065,.079,.071],[0xffd184,0xdb5867,0x9eebe1][(k+j)%3],(k+j)%3===0?1:9,10,7);
      }
    }
  }
  function setup(m){
    m.box(0,-1.04,0,28,.45,27,0x8c9bb5,0,8);fir(m);
    const rng=seeded(366);
    for(let i=0;i<31;i++){
      const a=i*2.39997,r=4.32+rng()*7.8,p=[r*Math.sin(a),-.79,r*Math.cos(a)];
      m.oval(p[0],-.87,p[2],.58+rng(),.29+rng()*.5,.58+rng(),0xc4ccd9,a,8,13);
      if(i%3===0){boxGift(m,[p[0],-.16,p[2]],.76+rng()*.31,paint[i%4],0xf5c783,a);bow(m,[p[0],-.081,p[2]],0xffcd83);}
    }
    for(let i=0;i<12;i++){
      const a=i*TAU/12,r=12.5;
      m.tube([r*Math.sin(a),-.81,r*Math.cos(a)],[r*Math.sin(a),13,r*Math.cos(a)],.062,.062,0x917b9d,12,8);
      for(let j=0;j<6;j++)m.sphere([r*Math.sin(a),j*2.24+.13,r*Math.cos(a)],[.057,.079,.059],j%2?0xffa693:0xfcd89e,1,9,6);
    }
  }
  function showStep(m,s){
    const [x,y,z]=s.p,r=s.wide?1.38:1.25,mat=s.material;
    const tint=paint[(s.i+(s.wide?2:0))%4];
    boxGift(m,s.p,r,tint,[0xffd88d,0xecccaf,0xcde8d6][mat],side*s.a);
    if(mat===0){
      m.oval(x,y+.041,z,.55,.075,.40,0xf0e9dc,side*s.a,8,16);
      for(let k=0;k<6;k++)m.sphere([x+.48*Math.sin(k*TAU/6),y+.05,z+.37*Math.cos(k*TAU/6)],[.054,.033,.044],0xf6e7df,8,8,5);
    }
    if(lifts.includes(s.i)){
      for(const k of [-1,1])m.tube([x+k*.52,y-.52,z-.46],[x+k*.52,y-.48,z+.59],.048,.043,0xeeba74,10,4);
      m.sphere([x,y+.095,z-.39],[.065,.066,.052],glows(s.i)?0xffda8e:0xbd858f,glows(s.i)?1:9,10,7);
    }
    if(bellStops.includes(s.i))bow(m,[x,y+.169,z-.15],collect.has(s.i)?0xaacbc1:0xffbc68,.16);
  }
  function elf(m,t){
    const [x,y,z]=body,tilt=.12*Math.sin(t*3);
    m.oval(x,y+.244,z,.203,.242,.181,0x4f9574,tilt,9,18);
    m.oval(x,y+.407,z+.04,.170,.125,.148,0xf2ba93,0,9,16);
    m.tube([x,y+.487,z+.037],[x-.092,y+.737,z+.003],.167,.034,0xb6324b,17,9);
    ring(m,[x,y+.483,z+.041],.148,0xffedd4,"xz",.032,8,22);
    m.sphere([x-.096,y+.741,z+.003],[.051,.049,.051],0xefe4d8,8,11,7);
    for(const s of [-1,1]){
      m.sphere([x+s*.072,y+.419,z+.178],[.019,.025,.016],0x4b344d,4,9,6);
      m.oval(x+s*.089,y+.065,z+.073,.067,.063,.092,0xa82d51,tilt,9,10);
    }
    let j=0;
    for(const i of collect){
      const q=[x+(j-1)*.106,y+.28,z+.17+.047*Math.sin(t*6+j++)];
      m.tube(add(q,[0,-.034,0]),add(q,[0,.043,0]),.043,.028,0xf1bc70,12,4);
    }
  }
  function draw(m,t){
    for(let i=Math.max(0,index-4);i<=Math.min(end,index+7);i++){
      const s=i===index?{...now(),p:hop?hop.from:body}:i===hop?.to.i?hop.to:step(i,false,time);
      showStep(m,s);
      if(forks.includes(i))showStep(m,step(i,!s.wide,time));
    }
    elf(m,t);
    for(let i=0;i<25;i++){
      const a=i*2.4,r=2.84+(i%6)*.44,y=body[1]+3.1-(t*.49+i*.67)%5.9;
      m.sphere([r*Math.cos(a),y,r*Math.sin(a)],[.024,.025,.024],0xf8e9e6,1,7,5);
    }
    for(const f of marks){
      const s=f.age/.76;
      if(s<1)ring(m,add(f.p,[0,.092,0]),.22+s*.44,[0xc5e5f0,0xffd087,0x9bf1ce][f.material],"xz",.013,9,24);
      for(let j=0;j<7;j++){
        const a=j*2.4,p=add(f.p,[s*.59*Math.sin(a),.08+.33*Math.sin(s*Math.PI),s*.53*Math.cos(a)]);
        m.gem(...p,.046,.053,.041,[0xe6f2f3,0xffc984,0xb9e6ce][f.material],4,s,9);
      }
    }
    if(done){
      const p=[0,12.82,0];star(m,p,.59,0xffd378,"xy",1);star(m,add(p,[0,0,.095]),.38,0xffedb7,"xy",1);
      ctx.light(p,0xffc591,1.9);return;
    }
    if(hop)return;
    if(waiting()){
      const p=add(body,[0,.31,-.20]);
      ring(m,p,.21+.018*Math.sin(t*7),0xffd78c,"xy",.019,1,23);
      ctx.mark("bell","Collect gift bell",p,giftBell,{kind:"dot",symbol:"✦"});return;
    }
    const s=step(index+1,false,time),p=add(s.p,[0,.24,0]),ready=glows(s.i);
    ring(m,p,.249+.024*Math.sin(t*7),flash?0xfa918a:ready?0xffda8d:0xa7aeca,"xz",.023,1,27);
    if(index<2)gestureCue(m,add(body,[0,.11,0]),p,t,0xffd897);
    ctx.mark("hop",lifts.includes(s.i)?ready?"Ride the gold lift":"Wait for the lift":"Hop to the gift",p,()=>jump(false),{kind:"dot",symbol:ready?"↑":"◌"});
    if(forks.includes(s.i)){
      const q=add(step(s.i,true,time).p,[0,.30,0]);
      ctx.mark("high","Hop to the outer gift",q,()=>jump(true),{kind:"dot",symbol:"↗"});
    }
  }
  return {reset,setup,draw,tick,camera};
}
