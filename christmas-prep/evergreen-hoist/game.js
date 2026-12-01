"use strict";
const GAME={
  title:"Evergreen Hoist",description:"Build the square's Christmas tree by steering its crane.",
  accent:"#f3ce89",form:"ice",grade:0x92a5d7,palette:{sky:0x293357,haze:0xd98586},
  saturation:1.18,exposure:1.12,light:[-.62,.72,.35],ambient:[.44,.49,.63],key:[1.1,.93,.80],
  camera:{eye:[4.2,7.4,14.3],at:[0,3.05,0],fov:.78},finishDelay:1350
};
function makeGame(ctx){
  const sites=[[.48,1.34,0],[.48,2.50,0],[.48,3.55,0],[.48,4.70,0]];
  const branches=[1.10,.83,.60];
  let run=0,part,hook,goal,grab,warning,impact,placed,over,flip;
  const start=()=>[(part===2?-1:1)*flip*-2.12,1.15,-.06];
  const gate=()=> (start()[0]<0?-.85:1.48);
  const clearance=()=>[2.55,3.05,3.6,4.05][part];
  const progress=()=>part/sites.length;
  function reset(){
    flip=run++%2?-1:1;part=0;hook=start();goal=[...hook];grab=null;warning=0;impact=null;placed=0;over=false;
    ctx.stage(1,3,"Hoist the lower branches");ctx.ui("Drag the hook up, then across the gantry.",0);
  }
  function steer(dx,dy){
    goal[0]=clamp(goal[0]+dx,-2.45,2.45);goal[1]=clamp(goal[1]+dy,1.04,5.90);
  }
  function gesture(phase,p,project){
    if(over)return;
    if(phase==="end"){grab=null;return;}
    if(phase==="down"){
      const at=project(hook);
      if(Math.hypot(p[0]-at[0],p[1]-at[1])<75)grab=p;
      return;
    }
    if(grab){steer((p[0]-grab[0])*.017,(grab[1]-p[1])*.019);grab=p;}
  }
  function seat(){
    if(over)return;
    const socket=sites[part];
    if(Math.abs(hook[0]-socket[0])>.28||Math.abs(hook[1]-socket[1])>.29||Math.hypot(...sub(goal,hook))>.16){
      warning=1.20;impact=socket;ctx.cue(153,.23,"wood",.57);
      ctx.ui("Bring the tier down to the gold collar and let it settle.",progress());return;
    }
    ctx.sparkle(socket,0xf3cf8c,15);
    ctx.cue(432+part*85,.53,"bell",.66);
    part++;placed=.45;
    if(part===sites.length){
      over=true;ctx.finish("Tree lit!","Four lifts complete. The square is ready for Christmas Eve.",sites.at(-1));return;
    }
    hook=start();goal=[...hook];grab=null;
    ctx.stage(Math.min(part+1,3),3,"Clear the taller gantry");
    ctx.ui("Raise the next tier above its clearance bar.",progress());
  }
  function tier(m,p,i,decorated,t){
    if(i===3){
      star(m,p,.39,0xf7c75b,"xy",decorated?1:4);
      star(m,add(p,[0,0,.075]),.23,0xffe79a,"xy",1);
      return;
    }
    const r=branches[i];
    for(let j=0;j<3;j++){
      const y=j*.21;
      m.tube(add(p,[0,y-.24,0]),add(p,[0,y+.87,0]),r*(1-j*.18),.032,[0x154f43,0x20634f,0x307a5f][j],12,10);
    }
    for(let k=0;k<11;k++){
      const a=k*TAU/11+i*.25,u=r*(.86-(k%2)*.13);
      const b=add(p,[Math.cos(a)*u,(k%3)*.15-.04,Math.sin(a)*u]);
      m.sphere(b,[.084,.09,.084],[0xffd07e,0xbb3757,0x8bd6c9][k%3],decorated&&k%3===0?1:9,12,7);
      if(decorated&&k%4===0)ctx.light(b,0xffb978,.12+.08*Math.sin(t*3+k)**2);
    }
  }
  function setup(m){
    m.box(0,-.22,0,10.8,.40,9.9,0xb4bfdb,0,8);
    for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++){
      const x=i*.89,z=j*.89; m.box(x,-.006,z,.855,.047,.855,(i+j)%2?0x8199a6:0x97a9bf,0,8);
    }
    for(const x of [-3.4,-2.0,-.55,1.07,2.71,4.24]){
      m.box(x,1.52,-3.93,1.27,3.06,.93,0x455875,0,5);
      m.box(x,3.15,-3.92,1.34,.19,1.04,0xb8a9ba,0,8);
      for(const y of [.77,1.72,2.53])m.box(x,y,-3.435,.47,.49,.032,y===2.53?0xd79a66:0xffbf80,0,1);
    }
    for(const x of [-2.85,2.85]){
      m.box(x,3.19,-.58,.22,6.42,.34,0x9a5146,0,4);
      m.tube([x,.13,1.13],[x,3.5,-.58],.038,.036,0x8c6870,7,4);
    }
    m.box(0,6.37,-.58,5.96,.29,.36,0xb87555,0,4);
    for(let i=0;i<8;i++){
      const x=-2.7+.77*i;
      m.tube([x,6.21,-.34],[x+.45,6.51,-.34],.022,.021,0xfaab68,7,4);
    }
    m.tube([.48,.04,0],[.48,.30,0],1.09,1.02,0x3f4a5f,36,4);
    m.tube([.48,.30,0],[.48,.84,0],.20,.18,0x9d6444,12,5);
  }
  function draw(m,t,dt){
    warning=Math.max(0,warning-dt);placed=Math.max(0,placed-dt);
    for(let i=0;i<part;i++)tier(m,sites[i],i,true,t);
    if(over){
      const starPoint=sites.at(-1);
      ctx.light(add(starPoint,[0,.09,.20]),0xffcf85,2.15);
      for(let i=0;i<20;i++){
        const a=i*TAU/20+t*.21;
        m.sphere(add(starPoint,[Math.cos(a)*.57,Math.sin(a)*.63,.16]),[.025,.033,.025],0xffdaa1,1,9,6);
      }
      return;
    }
    const target=sites[part],bar=gate(),limit=clearance();
    const blend=Math.min(1,dt*5.9),next=lerpPoint(hook,goal,blend);
    if(Math.sign(hook[0]-bar)!==Math.sign(next[0]-bar)&&next[1]<limit){
      next[0]=hook[0];warning=.40;impact=[bar,hook[1],.21];
    }
    hook=next;
    m.box(bar,limit*.5-.22,-.52,.13,limit-.44,.12,0x875759,0,4);
    m.box(bar,limit-.14,-.49,.43,.18,.22,0xf9b65f,0,4);
    m.tube([bar,.38,-.22],[bar,limit-.11,-.22],.034,.034,0x9e5861,8,4);
    m.tube([hook[0],6.23,-.50],add(hook,[0,.48,0]),.022,.020,0xc3b1a4,8,4);
    m.box(hook[0],6.18,-.50,.29,.14,.29,0xd98162,0,4);
    tier(m,hook,part,false,t);
    const grip=add(hook,[0,.67,.20]);
    drawTarget(m,target,warning&&impact===target?0xff977e:0xffd896,t);
    if(warning&&impact)ring(m,impact,.20+.07*(1-Math.min(1,warning)),0xff9978,"xy",.018,1,20);
    if(part===0&&!grab&&hook[1]<1.3)gestureCue(m,grip,add(grip,[0,.68,0]),t,0xfcd795);
    ctx.mark("grip","Crane hook",grip,()=>{},{kind:"trace"});
    ctx.mark("seat","Seat the tier",add(target,[0,.10,.40]),seat,{kind:"dot",symbol:"↓"});
    ctx.mark("clearance","Gantry bar",[bar,limit,.15],()=>{},{kind:"trace"});
    if(placed>0)ctx.light(sites[part-1],0xffcf81,placed);
  }
  function drawTarget(m,p,tint,t){
    ring(m,add(p,[0,.02,.14]),.21+.034*Math.sin(t*5),tint,"xy",.017,1,28);
    m.tube(add(p,[-.29,0,.12]),add(p,[.29,0,.12]),.013,.013,tint,7,1);
  }
  return {reset,setup,draw,gesture};
}
