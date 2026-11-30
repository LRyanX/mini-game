const GAME={title:"Cedar Turn",description:"Position a lathe tool and shave a cedar blank until it fits the three brass gauges.",accent:"#f7c38a",form:"vault",palette:{sky:0x332c2b,haze:0x775440},light:[-.52,.66,.51],ambient:[.57,.47,.43],key:[1,.83,.65],camera:{eye:[-3.8,8.0,11.2],at:[0,1.0,0],fov:.81}};
function makeGame(ctx){
  const sections=[-1.49,0,1.49];
  let gauge,size,selected,cut,cueAt,tool,failed,complete;
  function reset(){
    const options=[[.38,.61,.43],[.62,.41,.56],[.43,.53,.33]];
    gauge=options[Math.floor(Math.random()*options.length)];size=[.83,.83,.83];selected=1;cut=false;cueAt=0;tool=0;failed=-1;complete=false;
    ctx.ui("Pick a section. Shave to the brass guide.",0);
  }
  function setup(m){
    plankTop(m,0x774b3e,-.07,10,9);
    m.box(0,.125,0,7.34,.35,3.11,0x4b4d46,0,5);
    m.box(0,.31,-.38,6.94,.091,1.17,0x536465,0,4);
    for(let x of [-2.82,2.80]){
      m.box(x,.81,-.16,.71,1.02,1.44,0x455758,0,4);
      m.box(x,1.37,-.16,.54,.17,1.32,0x738080,0,4);
      m.tube([x-.37,1.33,0],[x+.37,1.33,0],.42,.42,0x3f474b,24,4);
      m.tube([x-.43,1.33,0],[x+.43,1.33,0],.24,.24,0x7d8584,22,4);
    }
    for(let z of [-.95,.91])m.tube([-2.6,.43,z],[2.6,.43,z],.086,.086,0x899594,12,4);
    const rnd=seeded(873);
    for(let i=0;i<30;i++){
      const x=(rnd()-.5)*6.3,z=1.16+rnd()*.97;
      m.gem(x,.04,z,.06+rnd()*.09,.029,.036,0xb18154,5,rnd()*6,5);
    }
  }
  const ok=i=>Math.abs(size[i]-gauge[i])<.075;
  function stop(){
    cut=false;
    if(size[selected]<gauge[selected]-.075){
      size[selected]=.83;failed=selected;ctx.cue(115,.28,"wood",.65);
      ctx.ui("Too thin. That section was replaced.",sections.filter((_,i)=>ok(i)).length/3);return;
    }
    if(ok(selected)){
      ctx.cue(513+selected*70,.49);ctx.sparkle([sections[selected],1.75,.26],0xf0bc89,9);
      if(sections.every((_,i)=>ok(i))){
        complete=true;ctx.finish("Spindle finished!","The cedar profile fits all three brass gauges.",[0,1.4,0]);return;
      }
      ctx.ui("Good fit. Pick another section.",sections.filter((_,i)=>ok(i)).length/3);
    }else ctx.ui("Keep shaving to the brass guide.",sections.filter((_,i)=>ok(i)).length/3);
  }
  function tick(dt,t){
    tool=lerp(tool,sections[selected],Math.min(1,dt*10));
    if(!cut)return;
    size[selected]=Math.max(.19,size[selected]-dt*.26);
    cueAt-=dt;
    if(cueAt<=0){ctx.cue(143+size[selected]*117,.15,"wood",.85);ctx.sparkle([tool,1.37,.4],0xd9a171,2);cueAt=.14;}
  }
  function draw(m,t){
    sections.forEach((x,i)=>{
      const r=size[i],target=gauge[i],good=ok(i);
      m.tube([x-.74,1.33,0],[x+.74,1.33,0],r,r,[0xbd8454,0xad6c41,0xc68c55][i],28,5);
      m.tube([x-.734,1.33,0],[x-.698,1.33,0],r*1.002,r*1.003,0x925837,28,5);
      const guideZ=.96, guideHeight=1.33+target;
      m.tube([x,1.33,guideZ],[x,2.21,guideZ],.028,.028,0x526563,8,4);
      m.box(x,guideHeight,guideZ,.42,.033,.075,0xecc188,0,1);
      m.box(x,1.33+r,guideZ+.041,.20,.039,.064,good?0xc8efd0:0xf0dec3,0,1);
      let previous;
      for(let j=0;j<=18;j++){
        const a=-Math.PI*.08+j/18*Math.PI*1.13;
        const p=[x,1.33+Math.sin(a)*target,Math.cos(a)*target+.016];
        if(previous)m.tube(previous,p,.027,.027,good?0xd3ecc7:0xe6b570,6,good||i===selected?1:4);
        previous=p;
      }
      for(let k=0;k<4;k++){
        const a=t*(i%2?9:13)+k*TAU/4;
        const y=1.33+Math.sin(a)*r,z=Math.cos(a)*r;
        m.tube([x-.455,y,z],[x+.475,y,z],.009,.008,0xe9b179,5,5);
      }
      if(!cut&&!complete)ctx.mark("section"+i,["Left section","Center section","Right section"][i],[x,.47,1.00],()=>{
        selected=i;failed=-1;ctx.cue(186+i*43,.21,"wood",.54);ctx.ui("Hold the cutter. Release at the guide.",sections.filter((_,j)=>ok(j)).length/3);
      },{kind:"dot",symbol:good?"✓":i===selected?"●":"○"});
    });
    m.box(tool,.58,1.27,.57,.20,.64,0x435e60,0,4);
    m.tube([tool,.74,1.49],[tool,1.33,cut?size[selected]:1.03],.076,.056,0xb5bdb0,7,4);
    if(!complete)ctx.control("shave",cut?"Shaving…":"Hold to shave",()=>{
      size[selected]=gauge[selected];ctx.cue(190,.27,"wood");stop();
    },{hold(duration,phase){
      if(phase==="start"){cut=true;failed=-1;}
      if(phase==="end")stop();
      if(phase==="cancel")cut=false;
    }});
  }
  return {reset,setup,tick,draw};
}
