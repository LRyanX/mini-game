const GAME={finishStyle:"quiet",foley:{flow:{gain:0.66,lowpass:6100},drop:{gain:0.55,lowpass:5480},glass:{gain:0.4,lowpass:5300}},title:"Quiet Pour",description:"Pour two delicate layers into three glass vessels and settle each meniscus at its etched mark.",accent:"#d0edff",form:"basins",grade:0x77c8dd,palette:{sky:0x274054,haze:0x99b6b4},lampColor:[.64,.91,1.21],lamps:[[-2.1,4.7,-.25],[2.7,3.28,1.9]],light:[-.63,.79,-.31],ambient:[.52,.62,.69],key:[1.07,1.00,.91],camera:{eye:[2.11,6.65,9.7],at:[0,1.48,0],fov:.78}};
function makeGame(ctx){
  const cups=[[-1.23,.06,.89],[0,.72,-1.34],[1.24,.32,.56]];
  const widths=[.53,.65,.48], tall=[1.31,1.02,1.60];
  const blue=0x65b6d7,rose=0xe9a2b7;
  let ideal, cutoff, level, layer, filled, current, fluid, held, flow, drip, settling, spill, stirring, finale, tintFlash, focus;
  function reset(){
    cutoff=[.36,.43,.33].map(x=>x+(Math.random()-.5)*.10);
    ideal=cutoff.map((v,i)=>v+[.31,.32,.38][i]);
    layer=[0,0,0];fluid=0;tintFlash=0;focus=0;
    level=[0,0,0];filled=[false,false,false];current=0;held=false;flow=0;drip=0;settling=0;spill=-1;stirring=[0,0,0];finale=0;
    ctx.ui("Fill to the blue line.",0);
  }
  function setup(m){
    // Plant troughs and vertical glass ribs give the observatory two side layers.
    for(const side of [-1,1]){
      const x=side*3.11;
      for(const z of [-3.40,-2.76]){
        m.tube([x,.11,z],[x,.36,z],.29,.34,0x5d8289,18,9);
        for(let i=0;i<7;i++){
          const a=i*TAU/7,r=.20+(i%3)*.04;
          const p=[x+r*Math.cos(a),.45+(i%3)*.10,z+r*Math.sin(a)];
          m.tube([x,.28,z],p,.024,.012,0x527c6a,6,5);
          m.oval(...p,.148,.047,.095,0x78a68c,a,9,10);
        }
      }
    }

    // Different glass heights are reflected in the stone plinths and pouring arm.
    cups.forEach(([x,h,z],i)=>{
      const r=widths[i]+.15;
      m.tube([x,.078,z],[x,.087+h,z],r*1.04,r,0x567781,26,8);
      m.tube([x,.090+h,z],[x,.113+h,z],r+.02,r-.021,0x9cbac1,26,9);
      ring(m,[x,.103+h,z],r-.012,0xa9bdab,"xz",.013,4,28);
    });
    for(const side of [-1,1]){
      const x=side*4.22;
      m.box(x,2.63,-2.55,.107,5.53,.14,0x739d9c,0,4);
      m.box(x,2.63,1.12,.107,5.53,.14,0x63898d,0,4);
      m.tube([x,3.87,1.12],[x,5.07,-2.55],.055,.055,0x90acad,10,4);
      m.tube([x,.49,1.12],[x,.49,-5.40],.033,.033,0x71999d,8,4);
      m.box(x,.19,-1.51,.62,.39,5.5,0x496a75,0,8);
      for(let i=0;i<7;i++){
        const z=-3.80+i*.43,p=[x-.26*side,.42+(i%3)*.11,z];
        m.oval(...p,.18,.22,.21,0x517b64,.50+i*.3,8,10);
      }
    }
    // Frosted facets form a light well behind the clear glasses.
    for(let i=0;i<11;i++){
      const x=(i-5)*.85;
      for(let j=0;j<5;j++){
        const y=.52+j*.85,z=-5.26;
        const a=[x-.45,y,z],b=[x,y+.44,z],c=[x+.45,y,z],d=[x,y-.44,z];
        m.tri(a,d,b,[0x85a8aa,0xc2cfba,0x769fAD,0xa7beba][(i+j*2)%4],9);
        m.tri(d,c,b,[0x99b4bb,0x7fa2af,0xc1cfca][(i*3+j)%3],9);
        m.tube(a,b,.010,.010,0xabbfc0,5,4);
        m.tube(b,c,.010,.010,0xabbfc0,5,4);
      }
    }
    for(const [x,z] of [[-2.96,.47],[2.67,-1.89],[-2.42,-2.50]]){
      m.oval(x,.10,z,.42,.058,.41,0x728c8e,.4,4,17);
      ring(m,[x,.156,z],.41,0xa5c4c4,"xz",.016,4,26);
    }
    m.box(0,-.63,0,20,.83,20,0x39506d,0,8);
    m.box(0,.065,-3.82,8.3,.09,2.0,0x45566e,0,8);
    for(let i=-4;i<=4;i++){
      const x=i*1.04;
      m.box(x,2.11,-5.45,.075,5.4,.25,0x83adba,0,4);
      m.box(x+.48,2.11,-5.57,.87,5.4,.039,0x556a8f,0,9);
    }
    for(let i=0;i<3;i++)m.box(0,.48+i*1.62,-5.32,9.8,.067,.13,0xb0cbcb,0,4);
    m.box(0,-.1,0,5.70,.28,5.1,0x788796,0,4);
    m.box(0,.054,0,5.55,.041,4.94,0x70939a,0,8);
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
  const progress=()=>layer.reduce((a,b)=>a+b,0)/6;
  const target=i=>layer[i]===0?cutoff[i]:ideal[i];
  const volume=i=>layer[i]?cutoff[i]:0;
  function checkLevel(){
    const tolerance=layer[current]===0?[.057,.054,.048][current]:[.056,.050,.044][current];
    const goal=target(current);
    if(level[current]<goal-tolerance){ctx.ui("Add a little more. Watch the meniscus.",progress());return;}
    if(level[current]>goal+tolerance){
      spill=current;level[current]=volume(current);stirring[current]=1;ctx.foley("drop",{amount:.79,pan:cups[current][0]*.42,rate:.81});
      ctx.ui("Past the mark. This layer drained. Try again.",progress());return;
    }
    if(layer[current]===0)cutoff[current]=level[current];
    layer[current]++;stirring[current]=1;flow=0;
    const pan=cups[current][0]*.41;
    ctx.foley("drop",{amount:.49,pan,rate:.89+level[current]*.29});
    ctx.foley("glass",{amount:.41,pan,rate:.76+current*.1,delay:.13});
    ctx.sparkle(add(cups[current],[0,level[current]*tall[current]+.15,0]),layer[current]===2?0xffced5:0xaceeff,11);
    if(layer[current]===1){ctx.ui("Blue layer set. Switch to the rose flask.",progress());return;}
    filled[current]=true;
    if(filled.every(Boolean)){
      ctx.finish("Perfect pours!","Three glasses, two clear layers each, with both menisci aligned.",[0,1.06,0]);return;
    }
    current=filled.findIndex(v=>!v);
    ctx.ui(layer[current]?"Continue the rose layer here.":"Next glass. Start with blue again.",progress());
  }
  function release(){
    if(!held)return;
    held=false;settling=.46;
    ctx.foley("drop",{amount:.44,pan:cups[current][0]*.43,rate:.91+level[current]*.31,delay:.17});
    ctx.ui("Let the water settle…",progress());
  }
  function tick(dt,t){
    focus=lerp(focus,filled.every(Boolean)?0:cups[current][1],Math.min(1,dt*3.7));
    tintFlash=Math.max(0,tintFlash-dt);
    for(let i=0;i<3;i++)stirring[i]=Math.max(0,stirring[i]-dt*.83);
    if(filled.every(Boolean)){ctx.stopTexture("flow");finale+=dt;return;}
    flow=lerp(flow,held?1:0,Math.min(1,dt*(held?4.0:8.2)));
    if(flow>.045){
      const pan=cups[current][0]*.41+Math.sin(t*.62)*.055;
      ctx.texture("flow",{amount:flow*.77,pan,rate:.87+level[current]*.23,offset:current*.17});
    }else ctx.stopTexture("flow",.28);
    if(held||settling>0){
      const speed=.33+(.65-widths[current])*.78;
      level[current]=Math.min(1,level[current]+dt*speed*flow*(held?1:.54));
      stirring[current]=Math.max(stirring[current],flow*.7);
      if(t>drip&&flow>.14){
        const elevation=cups[current][1], pan=cups[current][0]*.36;
        ctx.foley("drop",{amount:.17+.18*flow,pan:pan+Math.sin(t*14)*.10,rate:.86+elevation*.11+level[current]*.37});
        drip=t+.23+.031*Math.sin(t*8);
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
      const [x,elevation,z]=p,y=.12+elevation,r=widths[i],h=tall[i],fraction=level[i];
      m.tube([x,y,z],[x,y+.052,z],r*.77,r*.81,0xb0c9d5,28,9);
      if(fraction>0){
        const lower=Math.min(cutoff[i],fraction);
        m.tube([x,y+.051,z],[x,y+lower*h,z],r*.75,r*(.77+.18*lower),colors[i],29,7);
        if(fraction>lower)m.tube([x,y+lower*h,z],[x,y+fraction*h,z],r*(.77+.18*lower),r*(.77+.18*fraction),rose,29,7);
        const top=y+fraction*h;
        const tone=layer[i]&&fraction>cutoff[i]+.004?rose:colors[i];
        const reach=r*(.77+.18*fraction);
        for(let j=0;j<28;j++){
          const a=j*TAU/28,b=(j+1)*TAU/28;
          const edge=angle=>[x+reach*Math.cos(angle),top+.014+stirring[i]*.022*Math.sin(angle*2+t*6+i),z+reach*Math.sin(angle)];
          m.tri([x,top+.027+stirring[i]*.009*Math.sin(t*12),z],edge(b),edge(a),tone,7);
        }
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
      const ringColor=i===current&&tintFlash?0xffa586:blue;
      ring(m,[x,y+cutoff[i]*h,z],r*(.81+.19*cutoff[i])+.024,ringColor,"xz",.018,i===current||layer[i]?1:4,25);
      ring(m,[x,y+ideal[i]*h,z],r*(.81+.19*ideal[i])+.023,filled[i]?0xc7eeb0:0xf0b4c6,"xz",.022,filled[i]||i===current?1:4,25);
      if(spill===i&&stirring[i]>.06){
        const v=(1-stirring[i])*.48;
        ring(m,[x,.104+elevation,z],r+.06+v,0x77c2d7,"xz",.016*stirring[i],7,21);
        for(let j=0;j<8;j++){
          const a=j*TAU/8,spread=r+.08+v*(1+j*.041);
          m.sphere([x+spread*Math.cos(a),.113+elevation,z+spread*Math.sin(a)],[.024,.014,.022],0x8ac5cf,7,8,5);
        }
      }
      if(filled[i]&&finale>0){
        for(let j=0;j<8;j++){
          const a=j*TAU/8+t*.52;
          m.gem(x+.75*r*Math.cos(a),y+.11+(j*.61+t*.65)%h,z+.75*r*Math.sin(a),.025,.047,.023,colors[i],4,a,1);
        }
      }
      if(!held&&!settling&&!filled[i]&&i!==current)
        ctx.mark("cup"+i,"Choose "+["left glass","wide rear glass","right glass"][i],[x,y+h+.15,z],()=>{current=i;spill=-1;ctx.ui("Hold to pour into this glass.",progress());},{kind:"dot",symbol:"◇"});
    });
    if(filled.every(Boolean))return;
    const [x,elevation,z]=cups[current],top=tall[current]+elevation+1.32,side=x+.79-.33*flow;
    const pourColor=fluid===0?0x8bc3cf:0xe8a4bb;
    for(let i=0;i<2;i++){
      const v=[(i===0?-1:1)*.91,.32,2.34],c=i===0?blue:rose;
      m.sphere(v,[.283,.242,.261],c,9,18,8);
      m.tube(add(v,[0,.153,0]),add(v,[0,.300,0]),.088,.101,0xe5c5bb,12,4);
      ring(m,add(v,[0,.043,0]),.296,c,"xz",.014,fluid===i?1:4,17);
      if(!held&&!settling)ctx.mark("flask"+i,i===0?"Blue flask":"Rose flask",add(v,[0,-.09,.25]),()=>{
        fluid=i;ctx.foley("glass",{amount:.43,pan:i===0?-.47:.47,rate:i===0?.81:.94});ctx.ui((i===0?"Blue":"Rose")+" flask selected.",progress());
      },{kind:fluid===i?"active":"label"});
    }
    m.sphere([side,top,z],[.49,.53,.50],pourColor,9,21,13);
    m.tube([side,top+.35,z],[side,top+.48,z],.37,.41,0x99d5dd,26,4);
    let last;
    for(let j=0;j<=13;j++){
      const a=-1.36+j/13*2.65,p=[side+.39+.30*Math.cos(a),top+.37*Math.sin(a),z];
      if(last)m.tube(last,p,.049,.049,0x7cb9ce,7,9);
      last=p;
    }
    const mouth=[x+.18-flow*.13,top-.50-flow*.084,z+.026*flow];
    m.tube([side-.32,top+.05,z],mouth,.19,.091,pourColor,11,9);
    if(flow>.08){
      const end=[x,.13+elevation+level[current]*tall[current],z];
      const stream=u=>add(lerpPoint(mouth,end,u),[.045*Math.sin(Math.PI*u),.085*Math.sin(Math.PI*u),Math.sin(u*7+t*10)*u*.019]);
      let last=mouth;
      for(let j=1;j<=11;j++){
        const u=j/11,q=stream(u);
        m.tube(last,q,(.031+.012*u)*flow,(.030+.012*u)*flow,pourColor,8,7);
        last=q;
      }
      for(let i=0;i<7;i++){
        const u=(t*2.1+i/7)%1, a=i*2.31;
        const q=add(end,[Math.cos(a)*u*.24,.032+.136*Math.sin(u*Math.PI),Math.sin(a)*u*.24]);
        const r=(1-u)*.016*flow+.005;
        m.sphere(q,[r,r*1.46,r],fluid?0xf5bacb:0xb0eaf7,7,7,5);
      }
      ctx.light(add(end,[.16,.22,.19]),fluid?0xffaeca:0x93d3ec,.47+flow*.39);
    }
    ctx.control("pour",held?"Pouring…":settling?"Settling…":"Hold to pour",()=>{},{
      disabled:settling>0,
      hold(duration,phase){
        if(phase==="start"&&!settling){
          if(fluid!==layer[current]){
            tintFlash=.85;ctx.foley("glass",{amount:.29,pan:cups[current][0]*.42,rate:.66});
            ctx.ui(layer[current]?"This glass needs rose.":"Start this glass with blue.",progress());return;
          }
          held=true;spill=-1;
        }
        if(phase==="end"||phase==="cancel")release();
      }
    });
  }

  function camera(){
    const still=GAME.camera;
    return {eye:add(still.eye,[0,focus*.55,0]),at:add(still.at,[0,focus*.46,0]),fov:still.fov};
  }
  return {reset,setup,tick,draw,camera};
}
