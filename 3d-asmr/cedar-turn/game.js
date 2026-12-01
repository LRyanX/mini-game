const GAME={finishStyle:"quiet",foley:{blade:{gain:0.58,lowpass:5030},sand:{gain:0.57,lowpass:4330},oil:{gain:0.55,lowpass:3590},grit:{gain:0.24,lowpass:4100}},title:"Cedar Turn",description:"Shape cedar against brass guides, sand with the grain and finish it with oil.",accent:"#f7c38a",form:"vault",grade: 0x71ae9e,palette: {sky: 0x2b4646, haze: 0x9a634b}, saturation: 1.27, exposure: 1.10,lampColor:[1.38,.59,.29],lamps:[[-2.3,4.0,.3],[2.8,3.4,-2.2]],light:[-.52,.66,.51],ambient:[.52,.51,.50],key:[1.08,.83,.63],camera:{eye:[-3.8,8.0,11.2],at:[0,1.0,0],fov:.81}};
function makeGame(ctx){
  const sections=[-1.49,0,1.49];
  const left=[-2.05,1.34,.62],right=[2.05,1.34,.62];
  let gauge,size,selected,cut,cueAt,tool,profile,blade,accepted,complete,finale,dust;
  let finishPhase, passes, stroke, polish, oilSide, turnAngle, targetAngle, shavings, rubGain, rubPan, frontReady,fault;
  let staggered=true;
  function reset(){
    staggered=!staggered;
    const options=[[.38,.61,.43],[.62,.41,.56],[.43,.53,.33]];
    gauge=options[Math.floor(Math.random()*options.length)];size=[.83,.83,.83];selected=1;cut=false;cueAt=0;tool=0;complete=false;
    finishPhase=0;passes=0;stroke=null;polish=0;oilSide=0;turnAngle=0;targetAngle=0;shavings=[];rubGain=0;rubPan=0;
    frontReady=false;fault=null;
    profile=Math.random()<.5?[0,1,1]:[1,0,0];blade=0;accepted=[false,false,false];finale=0;dust=0;
    ctx.stage(1,3,"Shape the spindle");
    ctx.ui("Match blade and guide.",0);
  }
  function setup(m){
    // Low storage and a catch trough connect the back wall to the working lathe.
    m.box(0,.19,-3.23,6.5,.40,.76,0x544742,0,5);
    for(let i=0;i<18;i++){
      const x=(i-8.5)*.31,z=-3.12+(i%2)*.13,r=.103+(i%3)*.028;
      m.tube([x,.43,z-.44],[x,.45,z+.40],r,r,0xa87651,11,5);
      m.tube([x,.45,z+.399],[x,.45,z+.414],r*.92,r*.92,0xc89769,11,5);
    }
    for(const x of [-3.38,3.38]){
      m.box(x,.48,.79,.38,.64,.90,0x57494a,0,5);
      m.tube([x,.76,.44],[x,.76,1.12],.034,.037,0xb39978,8,4);
    }

    // A stepped workshop recess holds real cabinet faces and tool rails.
    for(const x of [-4.64,4.64]){
      m.box(x,1.42,-.14,.22,4.11,7.88,0x38554e,0,5);
      m.box(x*.91,.72,-2.17,.61,1.51,2.01,0x5c4941,0,5);
      m.box(x*.91,1.52,-2.17,.73,.15,2.13,0xa17857,0,5);
      for(let i=0;i<5;i++){
        const y=1.9+(i%3)*.35,z=-3.1+i*.41;
        m.tube([x*.86,y-.21,z],[x*.86,y+.15,z],.036,.022,0xc19761,7,5);
        m.tube([x*.86,y+.15,z],[x*.86,y+.22,z],.021,.019,0x9da7a0,7,4);
      }
    }
    // Green workshop glazing and recessed panels give the lit lathe a place.
    m.box(0,2.30,-4.08,11.18,5.22,.35,0x314b46,0,5);
    m.box(.25,2.67,-3.86,6.85,3.01,.115,0x1c3435,0,8);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.78+.25;
      m.box(x,2.68,-3.79,.71,2.88,.02,[0x527c7d,0x6a8f87,0x466f71][i%3],0,9);
      m.box(x+.37,2.68,-3.73,.047,3,.081,0x9b8065,0,4);
    }
    m.box(.25,2.58,-3.74,6.88,.06,.08,0xa38b6f,0,4);
    m.box(.25,1.15,-3.74,7.16,.116,.40,0x775340,0,5);
    for(const x of [-3.73,3.94]){
      m.box(x,2.65,-3.73,.092,3.03,.12,0x99745c,0,5);
      m.tube([x,1.55,-3.2],[x,1.74,-3.2],.16,.15,0xb88d60,18,4);
      m.sphere([x,1.82,-3.22],[.091,.095,.083],0xfab971,1,12,8);
    }
    plankTop(m,0x523931,-.07,10,9);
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
  const progress=()=>(accepted.filter(Boolean).length+passes+polish)/8;
  const backTurn=()=>Math.PI*(staggered?.82:1);
  const secondTurn=()=>Math.PI*(staggered?1.47:1.65);
  const needsTurn=()=>oilSide===1&&finishPhase===1&&passes===3&&targetAngle<secondTurn()-.1;
  const needsFirstTurn=()=>finishPhase===1&&passes===0&&!frontReady;
  const needsBackTurn=()=>finishPhase===2&&oilSide===0&&polish>=.5;
  const crank=[-1.52,.66,1.37];
  function rotateSpindle(){
    if(needsFirstTurn()){
      frontReady=true;targetAngle=Math.PI*.42;
    }else if(needsBackTurn()){
      oilSide=1;targetAngle=backTurn();finishPhase=1;
      ctx.stage(3,3,"Finish the back grain");
    }else if(needsTurn())targetAngle=secondTurn();
    else return;
    stroke=null;ctx.foley("grit",{amount:.35,pan:-.40,rate:.74});
    ctx.ui("Follow the newly exposed grain.",progress());
  }
  function grainFace(index){
    const a=turnAngle-[backTurn(),secondTurn()][index]+(staggered?.73:.53);
    const track=x=>{
      const i=clamp(Math.round(x/1.49)+1,0,2),local=Math.abs(x-sections[i]);
      const r=size[i]+(profile[i]?(Math.min(1,local/.41))*(.025+(1-size[i]/.83)*.14):0)+.029;
      const angle=a+x*(index===0?.077:-.093)*(staggered?-1:1);
      return [x,1.33+Math.sin(angle)*r,Math.cos(angle)*r];
    };
    return index===Number(staggered)?[track(-2.00),track(2.01)]:[track(2.01),track(-2.00)];
  }
  function grainLine(){
    if(oilSide===1&&finishPhase===1){
      return grainFace(passes-2);
    }
    return passes%2===Number(staggered)?[left,right]:[right,left];
  }
  function stop(){
    if(!cut)return;
    cut=false;
    const i=selected;
    if(size[i]<gauge[i]-(profile[i]===0?.069:.053)){
      fault={i,kind:"thin",radius:size[i],clock:1.7};
      size[i]=.83;accepted[i]=false;ctx.foley("grit",{amount:.35,pan:sections[i]*.26,rate:.62});
      ctx.ui("Too thin. That section was replaced.",progress());return;
    }
    if(valid(i)){
      accepted[i]=true;ctx.foley("grit",{amount:.40,pan:sections[i]*.29,rate:.98});
      ctx.sparkle([sections[i],1.75,.39],0xf0bc89,19);
      if(accepted.every(Boolean)){
        finishPhase=1;ctx.stage(2,3,"Sand and oil the front");ctx.ui("Sand with the grain. Follow the arrow along the spindle.",progress());return;
      }
      ctx.ui("Good fit. Pick another section.",progress());
    }else ctx.ui("Keep shaving to the brass guide.",progress());
  }
  function pass(){
    stroke=null;passes++;
    ctx.foley("sand",{amount:.29,pan:rubPan,rate:.84+passes*.05});
    if(passes===(oilSide===0?2:4)){
      finishPhase=2;ctx.ui("Rub on the finishing oil to reveal the wood grain.",progress());
    }else ctx.ui(needsTurn()?"Turn to expose the second grain strip.":"Reverse direction for a finishing pass.",progress());
  }
  function oil(){
    if(oilSide===0&&polish>=.5)return;
    polish=Math.min(oilSide===0?.5:1,polish+.22);
    ctx.foley("oil",{amount:.35,pan:rubPan,rate:.72+polish*.19});
    if(oilSide===0&&polish===.5){ctx.ui("Turn the spindle for the far side.",progress());return;}
    if(polish===1){
      complete=true;ctx.finish("Spindle finished!","Three cuts, four sanding passes and both faces oiled.",[0,1.4,0]);
    }else ctx.ui("Spread the oil until the grain shines.",progress());
  }
  function gesture(phase,p,project){
    if(!finishPhase||complete||needsTurn()||needsFirstTurn()||needsBackTurn()||Math.abs(turnAngle-targetAngle)>.15)return;
    const [a,b]=grainLine().map(project);
    const axis=[b[0]-a[0],b[1]-a[1]],length=axis[0]*axis[0]+axis[1]*axis[1];
    const f=clamp(((p[0]-a[0])*axis[0]+(p[1]-a[1])*axis[1])/length,0,1);
    const point=[a[0]+axis[0]*f,a[1]+axis[1]*f];
    const close=Math.hypot(p[0]-point[0],p[1]-point[1])<(oilSide===1&&finishPhase===1?20:41);
    if(phase==="end"){stroke=null;rubGain=0;return;}
    if(phase==="down"){
      stroke=close&&f<.26?f:null;
      if(close&&stroke===null&&f>.43)fault={i:selected,kind:"grain",clock:1.4};
      return;
    }
    if(stroke===null||!close)return;
    if(f<stroke-.13){ctx.ui("Follow the arrows along the grain.",progress());fault={i:selected,kind:"grain",clock:1.4};stroke=null;return;}
    if(f-stroke>.055){
      rubGain=Math.min(.80,.34+(f-stroke)*4.4);
      rubPan=(p[0]/canvas.clientWidth-.5)*1.27;
      stroke=f;
    }
    if(f>.83){
      if(finishPhase===1)pass();
      else{oil();stroke=null;}
    }
  }
  function select(i){
    selected=i;ctx.foley("grit",{amount:.23,pan:sections[i]*.31,rate:.78+i*.09});
    ctx.ui((profile[i]===0?"Flat guide · use the flat blade.":"V guide · use the V blade."),progress());
  }
  function choose(i){
    blade=i;ctx.foley("grit",{amount:.38,pan:i===0?-.38:.38,rate:.88+i*.12});
    ctx.ui(i===0?"Flat blade selected.":"V blade selected.",progress());
  }
  function tick(dt,t){
    if(fault&&(fault.clock-=dt)<=0)fault=null;
    tool=lerp(tool,sections[selected],Math.min(1,dt*10));
    turnAngle=lerp(turnAngle,targetAngle,Math.min(1,dt*5.6));
    for(const chip of shavings)chip.age=Math.min(1.01,chip.age+dt);
    rubGain=Math.max(0,rubGain-dt*3.4);
    if(finishPhase===1&&rubGain>.05)ctx.texture("sand",{amount:rubGain,pan:rubPan,rate:.81+rubGain*.16,offset:.18});
    else ctx.stopTexture("sand");
    if(finishPhase===2&&rubGain>.05&&!complete)ctx.texture("oil",{amount:rubGain,pan:rubPan,rate:.80+rubGain*.11,offset:.41});
    else ctx.stopTexture("oil");
    if(cut)ctx.texture("blade",{amount:.69+size[selected]*.21,pan:sections[selected]*.34,rate:blade?.90:1.02,offset:blade?.34:.08});
    else ctx.stopTexture("blade",.22);
    if(complete){finale+=dt;return;}
    if(!cut)return;
    dust+=dt;
    size[selected]=Math.max(.19,size[selected]-dt*(blade?.205:.247));
    cueAt-=dt;
    if(cueAt<=0){
      if(shavings.length%4===0)ctx.foley("grit",{amount:.15,pan:sections[selected]*.34,rate:.79+size[selected]*.23});
      if(!reduced)shavings.push({x:tool,age:0,spin:dust*9});
      if(shavings.length>17)shavings.shift();
      cueAt=.125;
    }
  }
  function draw(m,t){
    sections.forEach((x,i)=>{
      const r=size[i],target=gauge[i],good=accepted[i];
      const color=polish>.73?[0xc98040,0xb35b29,0xca733a][i]:[0xc08653,0xad6c41,0xc68c55][i],shoulder=.025+(1-r/.83)*.14;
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
      if(fault?.i===i&&fault.kind==="thin"){
        const height=1.33+fault.radius;
        m.box(x,height,guideZ+.076,.28,.042,.055,0xf48372,0,1);
        m.tube([x,height,guideZ+.081],[x,guideHeight,guideZ+.081],.017,.016,0xffb380,6,1);
      }
      let previous;
      for(let j=0;j<=18;j++){
        const a=-Math.PI*.08+j/18*Math.PI*1.13;
        const p=[x,1.33+Math.sin(a)*target,Math.cos(a)*target+.016];
        if(previous)m.tube(previous,p,.027,.027,good?0xd3ecc7:0xe6b570,6,good||i===selected?1:4);
        previous=p;
      }
      for(let k=0;k<4;k++){
        const a=(finishPhase?turnAngle:t*(i%2?9:13))+k*TAU/4;
        const y=1.33+Math.sin(a)*r,z=Math.cos(a)*r;
        const oiled=finishPhase===2&&(k===0?polish>=.22:k===1?polish>=.44:polish>=.73);
        m.tube([x-.455,y,z],[x+.475,y,z],.010,.008,oiled?0xf0c992:[0xc68e58,0xe7ae73,0xa66542,0xc88955][k],5,oiled?9:5);
      }
      if(finishPhase){
        // The knot stays on the same face as the spindle turns.
        const around=turnAngle+.34+i*.25;
        for(let k=0;k<8;k++){
          const a=k*TAU/8,b=a+TAU/8;
          const knotPoint=angle=>[x+.22*Math.cos(angle),1.33+(r+.006)*Math.sin(around+.13*Math.sin(angle)),(r+.006)*Math.cos(around+.13*Math.sin(angle))];
          m.tube(knotPoint(a),knotPoint(b),.012,.011,0x8a5336,6,5);
        }
      }
      if(!cut&&!complete&&!finishPhase)ctx.mark("section"+i,["Left","Center","Right"][i]+" · "+(profile[i]?"V guide":"flat guide"),[x,.47,1.00],()=>select(i),{kind:"dot",symbol:good?"✓":profile[i]?"∨":"―"});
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
      if(fault?.kind==="blade"&&profile[fault.i]===i){
        ring(m,[x,.21,z],.36+.034*Math.sin(t*7),0xffd18c,"xz",.024,1,23);
        const g=[sections[fault.i],1.51,.99];
        ring(m,g,.18,0xff8975,"xy",.021,1,22);
      }
      if(!complete&&!cut&&!finishPhase)ctx.mark("blade"+i,i===0?"Flat blade":"V blade",[x,.21,z+.31],()=>choose(i),{kind:blade===i?"active":"label"});
    }
    for(const chip of shavings){
      const a=chip.age, x=chip.x+Math.cos(chip.spin)*a*.48, z=.55+a*.78;
      const y=Math.max(.079,1.34+.67*a-3.45*a*a);
      let last;
      for(let j=0;j<8;j++){
        const s=j*.82+chip.spin+(1-a)*4.4,r=.086-j*.006;
        const q=[x+.025*j+r*Math.cos(s),y+.063*Math.sin(s),z+r*Math.sin(s)];
        if(last)m.tube(last,q,.017,.015,j%2?0xd5a06b:0xcb9160,5,5);
        last=q;
      }
    }
    if(finale>0){
      for(let j=0;j<33;j++){
        const a=j*TAU/33+t*.29;
        m.gem((j%3-1)*1.45+.40*Math.cos(a),1.55+(j%11)*.096,.63+.27*Math.sin(a),.023,.056,.023,0xf3c49b,4,a,1);
      }
    }
    if(needsFirstTurn()||needsBackTurn()||needsTurn()){
      const tip=add(crank,[-.08,.26*Math.cos(turnAngle+.62),.26*Math.sin(turnAngle+.62)]);
      m.tube([-2.55,.66,1.37],crank,.061,.040,0x7f8882,10,4);
      m.tube(crank,tip,.063,.048,0xcea56c,12,4);
      m.sphere(tip,[.105,.097,.104],0xffcf8d,1,15,9);
      const trace=[];
      for(let i=0;i<=8;i++){
        const a=.36+i*.21;
        trace.push(add(crank,[.07,.39*Math.cos(a),.40*Math.sin(a)]));
        if(i)m.tube(trace[i-1],trace[i],.016,.014,0xe4b778,6,1);
      }
      if(needsFirstTurn())gestureCue(m,trace[1],trace[7],t,0xffdc8f);
      ctx.mark("crank",needsTurn()?"Turn to next face":"Turn spindle",tip,rotateSpindle,{kind:"dot",symbol:"↻"});
    }
    if(oilSide===1&&finishPhase===1){
      for(let i=0;i<2;i++){
        const [a,b]=grainFace(i);
        m.tube(a,b,.016,.014,passes>i+2?0x9a642f:0xe4b36e,8,5);
      }
    }
    if(finishPhase&&!complete&&!needsFirstTurn()&&!needsTurn()&&!needsBackTurn()&&Math.abs(turnAngle-targetAngle)<.15){
      const p=grainLine(),space=lerpPoint(p[0],p[1],stroke||.04);
      m.box(space[0],space[1],space[2]+.139,.40,.14,.25,finishPhase===1?0xae6c64:0xe0ba86,0,10);
      m.tube(p[0],p[1],.013,.013,0xf1d2a0,6,1);
      if(stroke===null)gestureCue(m,p[0],p[1],t,0xf1ca89);
      if(fault?.kind==="grain"){
        ring(m,add(p[1],[0,.05,.08]),.135,0xff8c78,"xy",.018,1,21);
        ring(m,add(p[0],[0,.05,.08]),.151+.037*Math.sin(t*8),0xffd489,"xy",.020,1,22);
      }
      ctx.mark("grain-start","Spindle stroke start",p[0],()=>{},{kind:"trace"});
      ctx.mark("grain-end","Spindle stroke end",p[1],()=>{},{kind:"trace"});
      const arrow=Math.sign(p[0][0]-p[1][0]);
      for(const side of [-1,1]){
        m.tube(p[1],add(p[1],[arrow*.26,0,side*.13]),.016,.010,0xffd5a3,6,1);
      }
      if(finishPhase===2)ctx.mark("oil","Rub oil into the cedar",add(space,[0,.32,.09]),oil,{kind:"trace"});
      else ctx.mark("sand","Sand along the grain",add(space,[0,.32,.09]),pass,{kind:"trace"});
    }
    if(!complete&&!finishPhase)ctx.control("shave",cut?"Shaving…":"Hold to shave",()=>{},{
      hold(duration,phase){
        if(phase==="start"){
          if(accepted[selected]){ctx.ui("This section already fits.",progress());return;}
          if(blade!==profile[selected]){
            fault={i:selected,kind:"blade",clock:1.55};
            ctx.foley("grit",{amount:.33,pan:sections[selected]*.31,rate:.72});
            ctx.ui(profile[selected]?"Match the V blade to the guide.":"Match the flat blade to the guide.",progress());return;
          }
          cut=true;fault=null;
        }
        if(phase==="end")stop();
        if(phase==="cancel")cut=false;
      }
    });
  }
  return {reset,setup,tick,draw,gesture};
}
