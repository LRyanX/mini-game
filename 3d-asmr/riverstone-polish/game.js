const GAME={title:"Riverstone Polish",description:"Rub away a rough mineral crust and polish all sides of a wet riverstone.",accent:"#a4f5e3",form:"dive",palette:{sky:0x15383b,haze:0x397079},light:[-.54,.72,.31],ambient:[.42,.62,.64],key:[.80,1,.94],camera:{eye:[2.03,9.7,9.3],at:[0,.12,0],fov:.71}};
function makeGame(ctx){
  const center=[0,1.16,0], size=[1.92,1.04,1.28];
  const patches=[[-1.00,1.91,-.44],[.07,2.16,-.21],[1.10,1.93,-.36],[-1.1,1.66,.50],[.05,2.04,.65],[1.06,1.82,.59]];
  let face, angle, shades, last, timer, nextCue, complete, showBack;
  function reset(){
    face=0;angle=0;shades=patches.map(()=>0);last=null;timer=0;nextCue=0;complete=false;showBack=false;
    ctx.ui("Rub the pale spots.",0);
  }
  function turn(p){
    const q=sub(p,center), c=Math.cos(angle),s=Math.sin(angle);
    return add(center,[c*q[0]+s*q[2],q[1],-s*q[0]+c*q[2]]);
  }
  function setup(m){
    m.box(0,-.7,0,18,1.05,18,0x23525b,0,8);
    m.tube([0,-.12,0],[0,.09,0],3.45,3.62,0x294f5b,44,9);
    m.tube([0,.068,0],[0,.101,0],3.27,3.31,0x4e8288,44,7);
    ring(m,[0,.14,0],3.45,0x759aa0,"xz",.057,4,50);
    const rng=seeded(912);
    for(let i=0;i<24;i++){
      const a=rng()*TAU,r=2.24+rng()*.96,d=.10+rng()*.17;
      m.sphere([Math.cos(a)*r,.15,Math.sin(a)*r],[d,d*.53,d*.83],[0x53636a,0x718e89,0x657d79][i%3],9,11,6);
    }
  }
  function rub(i,amount){
    if(complete||shades[i]>=1)return;
    shades[i]=clamp(shades[i]+amount,0,1);
    if(timer>nextCue){ctx.cue(152+shades[i]*230,.16,"stone",.75);nextCue=timer+.095;}
    if(shades[i]===1){ctx.sparkle(turn(patches[i]),0xb6f1de,9);ctx.cue(649,.33);}
    const progress=shades.reduce((s,v)=>s+v,0)/6;
    if(progress>.999){complete=true;ctx.finish("Stone polished!","Jade veins shine beneath a glass-smooth finish.",center);return;}
    showBack=shades.slice(face*3,face*3+3).every(v=>v>=1);
    ctx.ui(showBack?"Rotate to reveal the other side.":"Rub the pale spots.",progress);
  }
  function rotate(){
    face=1-face;showBack=shades.slice(face*3,face*3+3).every(v=>v>=1);
    ctx.cue(220,.38,"water",.7);
    ctx.ui(showBack?"Rotate to the rough side.":"Rub the pale spots.",shades.reduce((s,v)=>s+v,0)/6);
  }
  function gesture(phase,pos,project){
    if(phase==="end"){last=null;return;}
    if(!last){last=pos;return;}
    const movement=Math.hypot(pos[0]-last[0],pos[1]-last[1]);last=pos;
    if(Math.abs(angle-face*Math.PI)>.15)return;
    let best=-1,distance=62;
    for(let i=face*3;i<face*3+3;i++){
      const [x,y]=project(turn(patches[i])),d=Math.hypot(x-pos[0],y-pos[1]);
      if(d<distance&&shades[i]<1){best=i;distance=d;}
    }
    if(best>=0&&movement>1)rub(best,Math.min(.27,movement*.014));
  }
  function draw(m,t,dt){
    timer+=dt;
    angle=lerp(angle,face*Math.PI,Math.min(1,dt*8));
    m.sphere(center,size,0x307f73,9,35,20);
    const seed=seeded(874);
    for(let i=0;i<36;i++){
      const theta=i/36*TAU;
      const x=Math.cos(theta)*1.88,y=1.16+.132*Math.sin(theta*3),z=Math.sin(theta)*1.27;
      m.sphere(turn([x,y,z]),[.105,.025,.079],i%3===0?0xcbd6a5:0x92b6a0,9,7,4);
    }
    patches.forEach((p,i)=>{
      const f=shades[i],point=turn(p);
      if(f>=1||i<face*3||i>=face*3+3)return;
      for(let j=0;j<19;j++){
        const a=seed()*TAU,r=Math.sqrt(seed())*(.36-.16*f),k=(1-f)*.12+.03;
        const q=turn(add(p,[Math.cos(a)*r,-.10*r,Math.sin(a)*r]));
        m.sphere(q,[k,.062,k],j%3===0?0xc7c8ab:0xa1aa9d,8,8,5);
      }
      if(i>=face*3&&i<face*3+3&&Math.abs(angle-face*Math.PI)<.4)
        ctx.mark("polish"+i,"Polish spot "+(i%3+1),point,()=>rub(i,.34),{kind:"trace"});
    });
    if(!complete)ctx.mark("rotate","Rotate stone",[0,.13,2.77],rotate,{kind:showBack?"active":"label"});
  }
  return {reset,setup,draw,gesture};
}
