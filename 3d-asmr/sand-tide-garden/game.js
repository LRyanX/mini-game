"use strict";
const GAME={
  title:"Sand Tide Garden",description:"Rake around the stones and let curves join across three terraces.",
  accent:"#fdcb89",form:"desert",grade:0xe2a97a,palette:{sky:0x536f7f,haze:0xe2a482},
  saturation:1.17,exposure:1.11,light:[-.59,.72,.40],ambient:[.56,.51,.46],key:[1.11,.92,.79],
  camera:{eye:[3.05,9.7,10.35],at:[0,.69,.12],fov:.74},finishStyle:"quiet",
  foley:{dry:{gain:.49,lowpass:3950},grain:{gain:.61,lowpass:3470},ridge:{gain:.34,lowpass:2030}}
};
function makeGame(ctx){
  const beds=[[.34,1.87],[.72,-.06],[1.07,-1.96]];
  const stones=[[-.04,.28],[.38,-.10],[-.38,-.08]];
  let lines,cut,segment,stroke,warning,contact,done,age,run=0,side;
  const score=()=>((cut+segment/(lines[cut]?.length-1||1))/lines.length);
  const bed=()=>Math.min(2,Math.floor(cut/2));
  function reset(){
    side=run++%2?-1:1;cut=0;segment=0;stroke=null;warning=null;contact=null;done=false;age=0;
    lines=beds.flatMap(([y,z],i)=>[0,1].map(turn=>{
      const line=[];
      for(let j=0;j<=6;j++){
        const t=j/6,x=(t-.50)*2.73;
        const wave=i===0?Math.sin(t*3.21):i===1?Math.sin(t*4.22+turn*.35):Math.sin(t*5.70+.24+turn*.35);
        line.push([x*(turn===0?side:-side),y+.056,z+(turn===0?.26:-.33)+wave*(i===0?.31:.27)]);
      }
      return line;
    }));
    ctx.stage(1,3,"Rake the first dune");ctx.ui("Start at the rake and follow the grain markers.",0);
  }
  function reject(p){
    warning={p,age:1.37};stroke=null;contact=null;
    ctx.stopTexture("grain");ctx.stopTexture("dry");ctx.foley("ridge",{amount:.47,pan:p[0]*.42,rate:.65});
    ctx.ui("Restart at the gold grain on the current curve.",score());
  }
  function advance(){
    const p=lines[cut][++segment];contact=p;
    if(segment===lines[cut].length-1){
      ctx.foley("ridge",{amount:.53,pan:p[0]*.31,rate:.86+cut*.042});
      cut++;segment=0;stroke=null;age=.73;
      ctx.stopTexture("grain");ctx.stopTexture("dry");
      if(cut===lines.length){done=true;ctx.finish("Garden in waves","Six sand curves connect the three terraces.",[0,.74,-.51]);return;}
      if(cut%2===0)ctx.stage(bed()+1,3,"Follow the higher terrace");
    }
    ctx.ui("Follow the bright curve, keeping the rake on the sand.",score());
  }
  function gesture(phase,p,project){
    if(done)return;
    const line=lines[cut],from=line[segment],end=line[segment+1], a=project(from),b=project(end);
    if(phase==="end"){stroke=null;contact=null;ctx.stopTexture("grain");ctx.stopTexture("dry");return;}
    if(phase==="down"){
      if(Math.hypot(p[0]-a[0],p[1]-a[1])<33){stroke=p;warning=null;contact=from;}
      return;
    }
    if(!stroke)return;
    const [dx,dy]=[b[0]-a[0],b[1]-a[1]],ds=dx*dx+dy*dy;
    const f=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/ds,0,1);
    const distance=Math.hypot(p[0]-a[0]-dx*f,p[1]-a[1]-dy*f),velocity=Math.hypot(p[0]-stroke[0],p[1]-stroke[1]);
    if(distance>[38,32,27][bed()]){reject(lerpPoint(from,end,.42));return;}
    stroke=p;contact=lerpPoint(from,end,f);
    ctx.texture("grain",{amount:Math.min(.64,.22+velocity*.025),pan:contact[0]*.42,rate:.76+Math.min(.26,velocity*.013),offset:.51});
    ctx.texture("dry",{amount:.25,pan:contact[0]*.31,rate:.81,offset:.38});
    if(f>.86&&Math.hypot(p[0]-b[0],p[1]-b[1])<18)advance();
  }
  function setup(m){
    m.box(0,-.26,0,12.2,.45,11.2,0x806a67,0,8);
    for(let j=0;j<3;j++){
      const [y,z]=beds[j];
      m.box(0,y*.5-.05,z,3.70,y+.1,1.79,0xa78975,0,5);
      m.box(0,y-.018,z,3.56,.074,1.67,[0xe1bc96,0xe6c4a1,0xe2b28a][j],0,8);
      for(const d of [-1,1])m.box(d*1.83,y-.024,z,.103,.148,1.82,0xa67f6d,0,5);
      const s=stones[j];
      m.oval(s[0],y+.19,z+s[1]-.55,.42,.27,.28,0x78929a,j*1.02,8,15);
      m.oval(s[0]-.11,y+.09,z+s[1]-.38,.35,.13,.30,0x9ca399,j+1,8,13);
      for(let k=0;k<11;k++){
        const x=(k-5)*.29;
        m.tube([x,y-.08,z+.876],[x+.17,y-.03,z+.887],.012,.012,0xc5a58a,6,4);
      }
    }
    const rnd=seeded(617);
    for(let j=0;j<41;j++){
      const x=(rnd()-.50)*11.8,z=(rnd()-.50)*12;
      if(Math.abs(x)<2.04&&Math.abs(z)<3.16)continue;
      const h=.15+rnd()*.42;
      m.oval(x,h*.62,z,.19+rnd()*.36,h,.23+rnd()*.27,[0xa3a19b,0x8c9d9f,0xb5a196][j%3],rnd()*4,8,15);
      if(j%3===0)for(let k=0;k<4;k++){
        const p=[x+.16*Math.sin(k*1.4),h+.24+k*.09,z+.08*Math.cos(k*2)];
        m.tube([x,h*.74,z],p,.014,.006,0x7b8870,6,5);
      }
    }
    for(let j=0;j<350;j++){
      const n=j%3,[y,z]=beds[n],x=(rnd()-.50)*3.42,w=z+(rnd()-.50)*1.55,t=.009+rnd()*.012;
      m.sphere([x,y+.017,w],[t,.006,t],j%2?0xc69d7b:0xd8b994,8,5,3);
    }
  }
  function furrow(m,a,b,bright){
    const q=unit([b[2]-a[2],0,a[0]-b[0]]);
    for(const side of [-1,0,1]){
      const start=add(a,scale(q,side*.033)),end=add(b,scale(q,side*.033));
      m.tube(start,end,.016,.014,side===0?(bright?0xffcf8d:0xb5856c):0xead2a8,6,side===0&&bright?1:8);
    }
  }
  function draw(m,t,dt){
    if(warning&&(warning.age-=dt)<=0)warning=null;
    age=Math.max(0,age-dt);
    lines.forEach((line,i)=>{
      if(i>cut)return;
      const n=i<cut?line.length-1:segment;
      for(let j=0;j<n;j++)furrow(m,line[j],line[j+1],done);
    });
    if(done)return;
    const a=lines[cut][segment],b=lines[cut][segment+1],p=contact||a;
    for(let j=segment;j<lines[cut].length;j++){
      const q=lines[cut][j];m.sphere(q,[.026,.016,.025],j===segment?0xffdf9e:0xe9bd87,1,8,5);
    }
    m.box(p[0],p[1]+.066,p[2],.18,.075,.069,0x82645f,0,5);
    m.tube(add(p,[0,.06,0]),add(p,[0,.60,.14]),.052,.048,0xb67a6e,12,4);
    if(stroke){
      for(let j=0;j<8;j++){
        const u=(t*1.8+j*.13)%1,q=add(p,[.19*Math.sin(j*1.7)*u,.17*Math.sin(u*Math.PI),.17*u]);
        m.sphere(q,[.014,.014,.014],0xf8d49d,9,7,5);
      }
    }else gestureCue(m,a,b,t,0xffd496);
    if(warning)ring(m,add(warning.p,[0,.018,0]),.11+.04*(1-warning.age/1.37),0xf09683,"xz",.018,1,22);
    if(age>0)ctx.light(a,0xffd79e,age*.45);
    ctx.mark("rake","Rake stroke start",a,()=>{},{kind:"trace"});
    ctx.mark("end","Next grain marker",b,()=>{},{kind:"trace"});
  }
  return {reset,setup,draw,gesture};
}
