const GAME={title:"Quiet Pour",description:"Pour clear water into three glass vessels, stopping precisely at their gold marks.",accent:"#d0edff",form:"basins",palette:{sky:0x2b5068,haze:0x7292a4},light:[-.39,.71,.59],ambient:[.54,.65,.73],key:[.87,.98,1],camera:{eye:[2.11,6.65,9.7],at:[0,1.48,0],fov:.78}};
function makeGame(ctx){
  const cups=[[-1.23,0,.78],[0,0,-.84],[1.24,0,.78]];
  const widths=[.53,.65,.48], tall=[1.31,1.02,1.60];
  let ideal, level, filled, current, held, flow, drip, reject;
  function reset(){
    ideal=[.51,.69,.57].map(x=>x+(Math.random()-.5)*.15);
    level=[0,0,0];filled=[false,false,false];current=0;held=false;flow=0;drip=0;reject=-1;
    ctx.ui("Hold to pour. Stop at the gold line.",0);
  }
  function setup(m){
    m.box(0,-.52,0,20,.83,20,0x597e91,0,8);
    m.box(0,-.1,0,5.70,.28,5.1,0x788796,0,4);
    m.box(0,.054,0,5.55,.041,4.94,0x9fbbc6,0,8);
    for(let i=-5;i<=5;i++){
      m.box(i*.51,.081,0,.009,.010,4.91,0x7894a7,0,4);
      m.box(0,.082,i*.455,5.53,.010,.009,0x7894a7,0,4);
    }
    const rnd=seeded(28);
    for(let i=0;i<18;i++){
      const x=(rnd()-.5)*4.8,z=(rnd()-.5)*4.5;
      if(cups.some(([cx,,cz])=>Math.hypot(cx-x,cz-z)<.84))continue;
      m.sphere([x,.094,z],[.035+rnd()*.06,.011,.031],0xa2d8df,9,8,5);
    }
  }
  const progress=()=>filled.filter(Boolean).length/3;
  function stop(){
    held=false;
    if(level[current]<ideal[current]-.072){ctx.ui("A little more water.",progress());return;}
    if(level[current]>ideal[current]+.072){
      reject=current;level[current]=0;ctx.cue(125,.48,"water",.56);
      ctx.ui("Past the line. The cup drained. Try again.",progress());return;
    }
    filled[current]=true;
    ctx.cue(588+current*72,.62);ctx.sparkle(add(cups[current],[0,level[current]*tall[current]+.15,0]),0xacedff,11);
    if(filled.every(Boolean)){ctx.finish("Perfect pours!","All three vessels rest at their gold marks.",[0,1.06,0]);return;}
    current=filled.findIndex(v=>!v);
    ctx.ui("Pour to the next gold line.",progress());
  }
  function tick(dt,t){
    flow=lerp(flow,held?1:0,Math.min(1,dt*11));
    if(!held)return;
    level[current]=Math.min(1,level[current]+dt*(.29+(.65-widths[current])*.66));
    if(t>drip){ctx.cue(215+390*level[current],.18,"water",.69);drip=t+.11;}
  }
  function draw(m,t){
    cups.forEach((p,i)=>{
      const [x,,z]=p,y=.12,r=widths[i],h=tall[i],fraction=level[i];
      m.tube([x,y,z],[x,y+.052,z],r*.77,r*.81,0xb0c9d5,28,9);
      if(fraction>0){
        m.tube([x,y+.051,z],[x,y+fraction*h,z],r*.75,r*(.77+.18*fraction),0x53a9c3,29,7);
        m.sphere([x,y+fraction*h,z],[r*(.77+.18*fraction),.045,r*(.77+.18*fraction)],0x78c6dc,9,26,5);
      }
      for(let j=0;j<18;j++){
        const a=j/18*TAU,b=a+TAU/18;
        const point=(angle,height,scale)=>[x+r*Math.cos(angle)*scale,height,z+r*Math.sin(angle)*scale];
        m.quad(point(a,y,.81),point(b,y,.81),point(b,y+h,1),point(a,y+h,1),0xa9d1dc,11);
      }
      ring(m,[x,y+h,z],r,0xb1e2e8,"xz",.026,9,30);
      ring(m,[x,y+ideal[i]*h,z],r*(.81+.19*ideal[i])+.022,filled[i]?0xc7eeb0:0xf2d398,"xz",.024,filled[i]||i===current?1:4,25);
      if(!held&&!filled[i]&&i!==current)
        ctx.mark("cup"+i,"Choose "+["left glass","wide rear glass","right glass"][i],[x,y+h+.15,z],()=>{current=i;reject=-1;ctx.ui("Hold to pour into this glass.",progress());},{kind:"dot",symbol:"◇"});
    });
    if(filled.every(Boolean))return;
    const [x,,z]=cups[current],top=tall[current]+1.32,side=x+.79-.33*flow;
    m.sphere([side,top,z],[.49,.53,.50],0x69b5c9,9,21,13);
    m.tube([side,top+.35,z],[side,top+.53,z],.37,.41,0x99d5dd,24,4);
    m.tube([side-.32,top+.05,z],[x+.18,top-.50,z],.19,.091,0x8bc3cf,11,9);
    if(flow>.08){
      const start=[x+.18,top-.48,z],end=[x,.13+level[current]*tall[current],z];
      m.tube(start,end,.042*flow,.067*flow,0x9cdfed,10,9);
      for(let i=0;i<8;i++){
        const f=(t*1.7+i*.13)%1,p=lerpPoint(start,end,f);
        m.sphere(add(p,[.05*Math.sin(i*8+t*10),0,.03*Math.cos(i*9)]),[.025,.054,.026],0xb8e5ed,7,7,5);
      }
    }
    ctx.control("pour",held?"Pouring…":"Hold to pour",()=>{
      level[current]=ideal[current];ctx.cue(356,.25,"water",.68);stop();
    },{hold(duration,phase){
      if(phase==="start"){held=true;reject=-1;}
      if(phase==="end")stop();
      if(phase==="cancel")held=false;
    }});
  }
  return {reset,setup,tick,draw};
}
