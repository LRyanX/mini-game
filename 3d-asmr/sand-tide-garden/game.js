"use strict";
const GAME={
  title:"Sand Tide Garden",description:"Rake a spiral through a sandbar and cross shallow water as the tide drops.",
  accent:"#ffe0a0",grade:0xd0b08d,palette:{sky:0x678b8e,haze:0xd4c5a4},
  saturation:1.18,exposure:1.04,light:[-.40,.83,.36],ambient:[.64,.61,.47],key:[1.05,.98,.81],
  camera:{eye:[.27,12.95,1.91],at:[0,.36,0],fov:.71},finishStyle:"quiet",
  foley:{dry:{gain:.49,lowpass:3950},grain:{gain:.61,lowpass:3470},ridge:{gain:.34,lowpass:2030}}
};
function makeGame(ctx){
  const rock=[-.18,0,-.26],radius=[.68,.86,1.05,1.25,1.45,1.60];
  const grooves=[0xc89b70,0xe3b881,0xf4d6a1],count=8;
  let lines,pass,segment,grip,water,warning,done,runs=0,direction,breath,contact;
  const score=()=>Math.min(1,(pass+segment/count)/radius.length);
  const border=(angle)=>2.20+.12*Math.sin(angle*3)+.18*Math.sin(angle*2+.7);
  const damp=(angle,r)=>Math.cos(angle-.55)*.105 + Math.sin(2*angle+.32)*.069 - r*.13;
  const terrain=(angle,r)=>.17+(.245+damp(angle,r))*Math.sin(Math.PI*clamp(1-r/2.52,0,1));
  const pos=(a,r)=>[rock[0]+r*Math.cos(a),terrain(a,r),rock[2]+r*Math.sin(a)];
  const active=()=>lines[pass][segment];
  const next=()=>lines[pass][segment+1];
  const wet=(a,b)=>Math.min(a[1],b[1])-.028<water&&Math.max(Math.hypot(a[0]-rock[0],a[2]-rock[2]),Math.hypot(b[0]-rock[0],b[2]-rock[2]))>1.22;
  function reset(){
    direction=runs++%2?-1:1;pass=0;segment=0;grip=null;warning=null;contact=null;done=false;breath=-.54;water=.11;
    lines=radius.map((r,i)=>Array.from({length:count+1},(_,j)=>{
      const f=j/count,angle=direction*(-1.85+i*.62 + f*(i<2?2.4:i<4?3.1:3.7)),p=pos(angle,r+f*.105);
      return add(p,[0,.035,0]);
    }));
    ctx.stage(1,3,"Sweep the inner curve");ctx.ui("Sweep the rake around the stone.",0);
  }
  function release(){
    grip=null;contact=null;ctx.stopTexture("grain");ctx.stopTexture("dry");
  }
  function reject(p,reason){
    warning={p,reason,age:1.19};release();
    ctx.foley("ridge",{amount:.33,pan:p[0]*.31,rate:reason==="water"?.57:.72});
    ctx.ui(reason==="water"?"Wait for the water to leave the pale sand.":"Pick up at the bright grain and swing around the stone.",score());
  }
  function advance(){
    const p=next();
    segment++;contact=p;
    if(segment===count){
      ctx.foley("ridge",{amount:.55,pan:p[0]*.38,rate:.81+pass*.07});
      pass++;segment=0;release();
      if(pass===radius.length){done=true;ctx.finish("Garden in waves","Six curved furrows surround the stone island.",rock);return;}
      if(pass===2||pass===4)ctx.stage(pass/2+1,3,pass===2?"Rake around the outer stones":"Wait for the tide to recede");
    }
    ctx.ui(pass<4?"Follow the rake around the island.":"Cross the tidal edge when the sand returns.",score());
  }
  function gesture(phase,p,project){
    if(done)return;
    const from=active(),to=next(),a=project(from),b=project(to);
    if(phase==="end"){release();return;}
    if(phase==="down"){
      if(Math.hypot(p[0]-a[0],p[1]-a[1])<36){grip=p;contact=from;warning=null;}
      return;
    }
    if(!grip)return;
    const dx=b[0]-a[0],dy=b[1]-a[1],f=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1);
    const distance=Math.hypot(p[0]-a[0]-dx*f,p[1]-a[1]-dy*f),speed=Math.hypot(p[0]-grip[0],p[1]-grip[1]);
    if(distance>[35,28,24][Math.floor(pass/2)]){reject(from,"sand");return;}
    if(pass>=4&&wet(from,to)&&f>.38){reject(to,"water");return;}
    grip=p;contact=lerpPoint(from,to,f);
    ctx.texture("grain",{amount:Math.min(.60,.2+speed*.032),pan:contact[0]*.43,rate:.73+Math.min(.29,speed*.013),offset:.48});
    ctx.texture("dry",{amount:.29,pan:contact[0]*.29,rate:.84,offset:.34});
    if(f>.87&&Math.hypot(p[0]-b[0],p[1]-b[1])<18)advance();
  }
  function setup(m){
    m.box(0,-.16,0,10.2,.33,12,0x387a77,0,9);
    const rng=seeded(74);
    for(let k=0;k<60;k++){
      const a=k*TAU/60,b=(k+1)*TAU/60;
      for(let j=0;j<14;j++){
        const i=j/14,l=(j+1)/14,p=pos(a,border(a)*i),q=pos(b,border(b)*i),r=pos(b,border(b)*l),s=pos(a,border(a)*l);
        m.quad(p,q,r,s,[0xf0c890,0xe7ba85,0xecc18d,0xedc796][(k+j*7)%4],8);
      }
    }
    m.oval(rock[0],.48,rock[2],.53,.49,.41,0x536a70,.73,8,20);
    m.oval(rock[0]-.41,.38,rock[2]+.05,.30,.31,.29,0xa4a38b,.53,8,14);
    m.oval(rock[0]+.24,.36,rock[2]-.31,.29,.27,.22,0x677b73,.3,8,15);
    for(let i=0;i<180;i++){
      const a=rng()*TAU,r=.44+(border(a)-.48)*Math.sqrt(rng()),p=pos(a,r),s=.007+rng()*.01;
      m.sphere(add(p,[0,.004,0]),[s,.007,s],i%2?0xcd9f72:0xf6d7a4,8,6,4);
    }
    for(let i=0;i<43;i++){
      const a=i*TAU/43,r=2.6+(i%7)*.15,p=pos(a,r);
      if(i%3===0)m.oval(p[0],.12,p[2],.17+(i%4)*.046,.14,.2,0x708b7e,a,9,12);
    }
  }
  function furrow(m,a,b,finishing){
    const tangent=unit([b[2]-a[2],0,a[0]-b[0]]);
    for(let i=-1;i<=1;i++){
      const offset=scale(tangent,i*.028);
      m.tube(add(a,offset),add(b,offset),.014,.013,finishing?0xffdb9a:grooves[i+1],6,finishing?1:8);
    }
  }
  function draw(m,t,dt){
    breath+=dt;water=.205+.102*Math.sin(breath*1.9);
    if(warning&&(warning.age-=dt)<=0)warning=null;
    for(let i=0;i<60;i++){
      const a=i*TAU/60,b=(i+1)*TAU/60;
      const edge=(n)=>border(n)-(.15+.22*Math.sin(breath*1.9))-.015*Math.cos(n*17+breath);
      const under=(angle,r)=>[rock[0]+r*Math.cos(angle),water,rock[2]+r*Math.sin(angle)];
      m.quad(under(a,1.22),under(b,1.22),under(b,5.2),under(a,5.2),0x498f86,9);
      const p=pos(a,edge(a)),q=pos(b,edge(b));
      const w=pos(a,edge(a)+.27),v=pos(b,edge(b)+.27);
      p[1]=Math.max(water,p[1])+.009;q[1]=Math.max(water,q[1])+.009;
      w[1]=water-.031;v[1]=water-.031;
      m.quad(p,q,v,w,i%3===0?0x65a99d:0x5ca398,9);
      if(i%3!==0)m.tube(p,q,.015,.011,0xbde4c8,6,1);
    }
    lines.forEach((line,i)=>{
      if(i>pass)return;
      const n=i<pass?count:segment;
      for(let j=0;j<n;j++)furrow(m,line[j],line[j+1],done);
    });
    if(done)return;
    const from=active(),to=next(),p=contact||from,blocked=pass>=4&&wet(from,to);
    const tint=blocked?0xa3d6c5:0xffe2a1;
    for(let j=segment;j<=count;j++){
      const point=lines[pass][j];
      m.sphere(point,[j===segment?.046:.022,.02,.031],j===segment?tint:0xd9a574,j===segment?1:8,8,6);
    }
    m.box(p[0],p[1]+.058,p[2],.21,.066,.055,0xab7653,Math.atan2(to[2]-from[2],to[0]-from[0]),5);
    m.tube(add(p,[0,.065,0]),add(p,[.18,.28,.25]),.026,.026,0xa67e5a,8,4);
    if(!grip){
      ring(m,add(from,[0,.027,0]),.092+.017*Math.sin(t*5),tint,"xz",.014,1,22);
      gestureCue(m,from,to,t,tint);
    }
    if(warning)ring(m,add(warning.p,[0,.06,0]),.115,warning.reason==="water"?0xc3edcb:0xf0a278,"xz",.023,1,24);
    ctx.mark("rake","Rake stroke start",from,()=>{},{kind:"trace"});
    ctx.mark("end",blocked?"Wait for the tide":"Next grain marker",to,()=>{},{kind:"trace"});
  }
  return {reset,setup,draw,gesture};
}
