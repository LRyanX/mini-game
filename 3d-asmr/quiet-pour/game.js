const GAME={title:"Quiet Pour",description:"Pour clear water into three glass vessels, stopping precisely at their gold marks.",accent:"#d0edff",form:"basins",grade:0x77c8dd,palette:{sky:0x122a48,haze:0x4a758d},lampColor:[.64,.91,1.21],lamps:[[-2.1,4.7,-.25],[2.7,3.28,1.9]],light:[-.39,.71,.59],ambient:[.54,.65,.73],key:[.87,.98,1],camera:{eye:[2.11,6.65,9.7],at:[0,1.48,0],fov:.78}};
function makeGame(ctx){
  const cups=[[-1.23,0,.78],[0,0,-.84],[1.24,0,.78]];
  const widths=[.53,.65,.48], tall=[1.31,1.02,1.60];
  let ideal, level, filled, current, held, flow, drip, settling, spill, stirring, finale;
  function reset(){
    ideal=[.51,.69,.57].map(x=>x+(Math.random()-.5)*.15);
    level=[0,0,0];filled=[false,false,false];current=0;held=false;flow=0;drip=0;settling=0;spill=-1;stirring=[0,0,0];finale=0;
    ctx.ui("Hold to pour. Release just below gold.",0);
  }
  function setup(m){
    m.box(0,-.63,0,20,.83,20,0x39506d,0,8);
    m.box(0,.065,-3.82,8.3,.09,2.0,0x45566e,0,8);
    for(let i=-4;i<=4;i++){
      const x=i*1.04;
      m.box(x,2.11,-5.45,.075,5.4,.25,0x83adba,0,4);
      m.box(x+.48,2.11,-5.57,.87,5.4,.039,0x556a8f,0,9);
    }
    for(let i=0;i<3;i++)m.box(0,.48+i*1.62,-5.32,9.8,.067,.13,0xb0cbcb,0,4);
    m.box(0,-.1,0,5.70,.28,5.1,0x788796,0,4);
    m.box(0,.054,0,5.55,.041,4.94,0x839ba7,0,8);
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
  function checkLevel(){
    const tolerance=[.070,.056,.044][current];
    if(level[current]<ideal[current]-tolerance){ctx.ui("A little more water.",progress());return;}
    if(level[current]>ideal[current]+tolerance){
      spill=current;level[current]=0;stirring[current]=1;ctx.cue(125,.48,"water",.56);
      ctx.ui("Past the line. The cup drained. Try again.",progress());return;
    }
    filled[current]=true;stirring[current]=1;
    ctx.cue(588+current*72,.62);ctx.sparkle(add(cups[current],[0,level[current]*tall[current]+.15,0]),0xacedff,11);
    if(filled.every(Boolean)){ctx.finish("Perfect pours!","Three vessels settled at their gold lines.",[0,1.06,0]);return;}
    current=filled.findIndex(v=>!v);
    ctx.ui("Pour to the next gold line.",progress());
  }
  function release(){
    if(!held)return;
    held=false;settling=.46;
    ctx.ui("Let the water settle…",progress());
  }
  function tick(dt,t){
    for(let i=0;i<3;i++)stirring[i]=Math.max(0,stirring[i]-dt*.83);
    if(filled.every(Boolean)){finale+=dt;return;}
    flow=lerp(flow,held?1:0,Math.min(1,dt*(held?4.0:8.2)));
    if(held||settling>0){
      const speed=.33+(.65-widths[current])*.78;
      level[current]=Math.min(1,level[current]+dt*speed*flow*(held?1:.54));
      stirring[current]=Math.max(stirring[current],flow*.7);
      if(t>drip&&flow>.14){
        ctx.cue(183+410*level[current],.19,"water",.38+.32*flow);
        if(held&&Math.floor(t*8)%3===0)ctx.cue(615+level[current]*176,.255,"bell",.16,.018);
        drip=t+.12;
      }
    }
    if(settling>0){
      settling=Math.max(0,settling-dt);
      if(settling===0)checkLevel();
    }
  }
  function draw(m,t){
    const colors=[0x69cbde,0x78b9eb,0x72d8c2];
    cups.forEach((p,i)=>{
      const [x,,z]=p,y=.12,r=widths[i],h=tall[i],fraction=level[i];
      m.tube([x,y,z],[x,y+.052,z],r*.77,r*.81,0xb0c9d5,28,9);
      if(fraction>0){
        m.tube([x,y+.051,z],[x,y+fraction*h,z],r*.75,r*(.77+.18*fraction),colors[i],29,7);
        m.sphere([x,y+fraction*h,z],[r*(.77+.18*fraction),.028+stirring[i]*.020,r*(.77+.18*fraction)],colors[i],9,28,7);
        if(stirring[i]>.06){
          const ringAt=.1+(t*(i+2)*.49)%(.55*r);
          ring(m,[x,y+fraction*h+.029,z],ringAt,0xade7ee,"xz",.009,9,19);
        }
      }
      for(let j=0;j<18;j++){
        const a=j/18*TAU,b=a+TAU/18;
        const point=(angle,height,scale)=>[x+r*Math.cos(angle)*scale,height,z+r*Math.sin(angle)*scale];
        m.quad(point(a,y,.81),point(b,y,.81),point(b,y+h,1),point(a,y+h,1),0xa9d1dc,11);
      }
      ring(m,[x,y+h,z],r,0xb1e2e8,"xz",.026,9,30);
      ring(m,[x,y+ideal[i]*h,z],r*(.81+.19*ideal[i])+.022,filled[i]?0xc7eeb0:0xf2d398,"xz",.024,filled[i]||i===current?1:4,25);
      if(spill===i&&stirring[i]>.06){
        const v=(1-stirring[i])*.48;
        ring(m,[x,.091,z],r+.06+v,0x77c2d7,"xz",.016*stirring[i],7,21);
      }
      if(filled[i]&&finale>0){
        for(let j=0;j<8;j++){
          const a=j*TAU/8+t*.52;
          m.gem(x+.75*r*Math.cos(a),.23+(j*.61+t*.65)%h,z+.75*r*Math.sin(a),.025,.047,.023,colors[i],4,a,1);
        }
      }
      if(!held&&!settling&&!filled[i]&&i!==current)
        ctx.mark("cup"+i,"Choose "+["left glass","wide rear glass","right glass"][i],[x,y+h+.15,z],()=>{current=i;spill=-1;ctx.ui("Hold to pour into this glass.",progress());},{kind:"dot",symbol:"◇"});
    });
    if(filled.every(Boolean))return;
    const [x,,z]=cups[current],top=tall[current]+1.32,side=x+.79-.33*flow;
    m.sphere([side,top,z],[.49,.53,.50],0x69b5c9,9,21,13);
    m.tube([side,top+.35,z],[side,top+.48,z],.37,.41,0x99d5dd,26,4);
    let last;
    for(let j=0;j<=13;j++){
      const a=-1.36+j/13*2.65,p=[side+.39+.30*Math.cos(a),top+.37*Math.sin(a),z];
      if(last)m.tube(last,p,.049,.049,0x7cb9ce,7,9);
      last=p;
    }
    m.tube([side-.32,top+.05,z],[x+.18,top-.50,z],.19,.091,0x8bc3cf,11,9);
    if(flow>.08){
      const start=[x+.18,top-.48,z],end=[x,.13+level[current]*tall[current],z];
      m.tube(start,end,.042*flow,.067*flow,0x9cdfed,10,9);
      for(let i=0;i<8;i++){
        const f=(t*1.7+i*.13)%1,p=lerpPoint(start,end,f);
        m.sphere(add(p,[.05*Math.sin(i*8+t*10),0,.03*Math.cos(i*9)]),[.025,.054,.026],0xb8e5ed,7,7,5);
      }
    }
    ctx.control("pour",held?"Pouring…":settling?"Settling…":"Hold to pour",()=>{},{
      disabled:settling>0,
      hold(duration,phase){
        if(phase==="start"&&!settling){held=true;spill=-1;}
        if(phase==="end"||phase==="cancel")release();
      }
    });
  }
  return {reset,setup,tick,draw};
}
