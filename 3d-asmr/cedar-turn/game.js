const GAME={title:"Cedar Turn",description:"Position a lathe tool and shave a cedar blank until it fits the three brass gauges.",accent:"#f7c38a",form:"vault",grade:0x659b9b,palette:{sky:0x21262c,haze:0x57434a},lampColor:[1.38,.59,.29],lamps:[[-2.3,4.0,.3],[2.8,3.4,-2.2]],light:[-.52,.66,.51],ambient:[.57,.47,.43],key:[1,.83,.65],camera:{eye:[-3.8,8.0,11.2],at:[0,1.0,0],fov:.81}};
function makeGame(ctx){
  const sections=[-1.49,0,1.49];
  let gauge,size,selected,cut,cueAt,tool,profile,blade,accepted,complete,finale,dust;
  function reset(){
    const options=[[.38,.61,.43],[.62,.41,.56],[.43,.53,.33]];
    gauge=options[Math.floor(Math.random()*options.length)];size=[.83,.83,.83];selected=1;cut=false;cueAt=0;tool=0;complete=false;
    profile=Math.random()<.5?[0,1,1]:[1,0,0];blade=0;accepted=[false,false,false];finale=0;dust=0;
    ctx.ui("Match the blade to the guide shape.",0);
  }
  function setup(m){
    plankTop(m,0x774b3e,-.07,10,9);
    m.box(0,.38,-2.51,7.40,.45,.21,0x47495c,0,5);
    for(let i=0;i<26;i++){
      const x=(i-12.5)*.28;
      m.box(x,.58,-2.35,.11,.073,.031,i%4?0x677379:0xc39263,0,i%4?4:1);
    }
    for(const x of [-3.20,3.20]){
      m.tube([x,.55,-1.87],[x,2.17,-1.87],.047,.049,0x6d6564,11,4);
      m.sphere([x,2.19,-1.87],[.102,.142,.103],0xffbf82,1,13,8);
    }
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
  const valid=i=>Math.abs(size[i]-gauge[i])<(profile[i]===0?.069:.053);
  const progress=()=>accepted.filter(Boolean).length/3;
  function stop(){
    if(!cut)return;
    cut=false;
    const i=selected;
    if(size[i]<gauge[i]-(profile[i]===0?.069:.053)){
      size[i]=.83;accepted[i]=false;ctx.cue(115,.28,"wood",.65);
      ctx.ui("Too thin. That section was replaced.",progress());return;
    }
    if(valid(i)){
      accepted[i]=true;ctx.cue(513+i*70,.50);
      ctx.sparkle([sections[i],1.75,.39],0xf0bc89,19);
      if(accepted.every(Boolean)){
        complete=true;ctx.finish("Spindle finished!","Smooth lands and V-grooves fit the three brass guides.",[0,1.4,0]);return;
      }
      ctx.ui("Good fit. Pick another section.",progress());
    }else ctx.ui("Keep shaving to the brass guide.",progress());
  }
  function select(i){
    selected=i;ctx.cue(192+i*46,.25,"wood",.51);
    ctx.ui((profile[i]===0?"Flat guide · use the flat blade.":"V guide · use the V blade."),progress());
  }
  function choose(i){
    blade=i;ctx.cue(i===0?239:332,.28,"wood",.51);
    ctx.ui(i===0?"Flat blade selected.":"V blade selected.",progress());
  }
  function tick(dt,t){
    tool=lerp(tool,sections[selected],Math.min(1,dt*10));
    if(complete){finale+=dt;return;}
    if(!cut)return;
    dust+=dt;
    size[selected]=Math.max(.19,size[selected]-dt*(blade?.205:.247));
    cueAt-=dt;
    if(cueAt<=0){
      ctx.cue(143+size[selected]*117,.15,"wood",.82);
      ctx.sparkle([tool,1.37,.48],0xd9a171,2);cueAt=.14;
    }
  }
  function draw(m,t){
    sections.forEach((x,i)=>{
      const r=size[i],target=gauge[i],good=accepted[i];
      const color=[0xbd8454,0xad6c41,0xc68c55][i],shoulder=.025+(1-r/.83)*.14;
      if(profile[i]===1&&r<.80){
        m.tube([x-.74,1.33,0],[x-.41,1.33,0],r+shoulder,r+shoulder,color,26,5);
        m.tube([x-.41,1.33,0],[x,1.33,0],r+shoulder,r,color,26,5);
        m.tube([x,1.33,0],[x+.41,1.33,0],r,r+shoulder,color,26,5);
        m.tube([x+.41,1.33,0],[x+.74,1.33,0],r+shoulder,r+shoulder,color,26,5);
      }else m.tube([x-.74,1.33,0],[x+.74,1.33,0],r,r,color,28,5);
      m.tube([x-.734,1.33,0],[x-.698,1.33,0],r*1.002,r*1.003,0x925837,28,5);
      const guideZ=.96, guideHeight=1.33+target;
      m.tube([x,1.33,guideZ],[x,2.21,guideZ],.028,.028,0x526563,8,4);
      if(!profile[i])m.box(x,guideHeight,guideZ,.42,.033,.075,0xecc188,0,1);
      else{
        m.tube([x-.22,guideHeight+.11,guideZ],[x,guideHeight,guideZ],.020,.020,0xecc188,6,1);
        m.tube([x,guideHeight,guideZ],[x+.22,guideHeight+.11,guideZ],.020,.020,0xecc188,6,1);
      }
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
      if(!cut&&!complete)ctx.mark("section"+i,["Left","Center","Right"][i]+" · "+(profile[i]?"V guide":"flat guide"),[x,.47,1.00],()=>select(i),{kind:"dot",symbol:good?"✓":profile[i]?"∨":"―"});
    });
    m.box(tool,.57,1.26,.57,.20,.64,0x435e60,0,4);
    const tip=[tool,1.33,cut?size[selected]:1.04];
    if(blade){
      m.tube([tool,.74,1.51],tip,.076,.018,0xceb088,5,4);
      m.gem(...tip,.061,.093,.060,0xe7d8b1,4,.785,4);
    }else m.tube([tool,.74,1.50],tip,.076,.055,0xb7c3be,8,4);
    for(let i=0;i<2;i++){
      const x=i===0?-1.02:1.02,z=2.40;
      m.tube([x,.13,z-.32],[x,.13,z+.25],.086,.063,0x8f6552,9,5);
      if(i===0)m.box(x,.15,z+.26,.14,.036,.20,0xc1d3c9,0,4);
      else m.gem(x,.15,z+.27,.077,.109,.12,0xd5bb8b,4,.785,4);
      if(blade===i)ring(m,[x,.08,z],.42,0xcaa778,"xz",.015,1,20);
      if(!complete&&!cut)ctx.mark("blade"+i,i===0?"Flat blade":"V blade",[x,.21,z+.31],()=>choose(i),{kind:blade===i?"active":"label"});
    }
    if(dust>0&&cut){
      for(let i=0;i<9;i++){
        const f=(dust*2.63+i*.117)%1,a=i*2.7,g=.031+.024*Math.sin(i);
        m.gem(tool+f*.56*Math.cos(a),1.33+f*.67-.35*f*f,.51+f*.75,g,g*.64,g*.86,0xe2b582,4,a+t*6,5);
      }
    }
    if(finale>0){
      for(let j=0;j<33;j++){
        const a=j*TAU/33+t*.29;
        m.gem((j%3-1)*1.45+.40*Math.cos(a),1.55+(j%11)*.096,.63+.27*Math.sin(a),.023,.056,.023,0xf3c49b,4,a,1);
      }
    }
    if(!complete)ctx.control("shave",cut?"Shaving…":"Hold to shave",()=>{},{
      hold(duration,phase){
        if(phase==="start"){
          if(accepted[selected]){ctx.ui("This section already fits.",progress());return;}
          if(blade!==profile[selected]){
            ctx.cue(133,.28,"wood",.57);
            ctx.ui(profile[selected]?"Match the V blade to the guide.":"Match the flat blade to the guide.",progress());return;
          }
          cut=true;
        }
        if(phase==="end")stop();
        if(phase==="cancel")cut=false;
      }
    });
  }
  return {reset,setup,tick,draw};
}
