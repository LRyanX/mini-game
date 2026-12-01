"use strict";
const GAME={
  title:"Rain Observatory",description:"Move through a rain pavilion and find its three layered listening mixes.",
  accent:"#90e2c2",form:"dive",grade:0x60b7a1,palette:{sky:0x27505b,haze:0x699e87},
  saturation:1.22,exposure:1.08,light:[-.47,.70,.41],ambient:[.45,.58,.57],key:[.87,1.08,.99],
  camera:{eye:[2.15,7.3,12.2],at:[0,1.40,-.45],fov:.75},finishStyle:"quiet",
  foley:{drops:{gain:.37,lowpass:5100},roof:{gain:.50,lowpass:4300},leaves:{gain:.57,lowpass:2850},pool:{gain:.54,lowpass:1850}}
};
function makeGame(ctx){
  const sources=[[-1.48,2.94,-.81],[1.57,2.37,-.66],[0,.48,-2.55]];
  const sites=[[-1.54,.43,1.42],[.04,.76,2.19],[1.43,1.07,1.07]];
  const shadePos=[[-1.58,1.64,-.24],[1.61,1.42,.22],[0,1.24,-1.31]];
  const keys=["roof","leaves","pool"], names=["Copper shutter","Leaf shutter","Pool shutter"];
  const shades=[0xd5b67e,0x85c7a5,0x83bce5];
  let seat,listener,masks,phase,want,ready,warning,over,listen,round=0,recipes;
  const eye=GAME.camera.eye;
  function gain(p,i,open){
    const d=Math.hypot(...sub(p,sources[i]));
    return clamp((1.30-d*.213)*(open?1:.37)+.06,.09,1);
  }
  const mix=()=>sources.map((_,i)=>gain(listener,i,masks[i]));
  function targetMix(){
    const [pick,recipe]=recipes[phase];
    return sources.map((_,i)=>gain(sites[pick],i,recipe[i]));
  }
  function reset(){
    const side=round++%2;
    seat=1;listener=[...sites[seat]];masks=[true,true,true];phase=0;ready=0;warning=0;over=false;listen=0;
    recipes=side?[[2,[true,true,true]],[0,[true,false,true]],[1,[false,true,false]]]:
      [[0,[true,true,true]],[2,[false,true,true]],[1,[true,false,false]]];
    want=targetMix();
    ctx.stage(1,3,"Find the roof seat");ctx.ui("Sit where the rain bars match the gold markers.",0);
  }
  function settle(i){
    if(over)return;
    seat=i;ready=0;warning=.90;
    ctx.foley("drops",{amount:.31,pan:sites[i][0]*.40,rate:.81});
  }
  function switchShade(i){
    if(over)return;
    masks[i]=!masks[i];ready=0;warning=1.10;
    ctx.foley("drops",{amount:.36,pan:shadePos[i][0]*.36,rate:masks[i]===true?1.04:.71});
  }
  function camera(){
    return {eye:add(eye,[listener[0]*.45,listener[1]*.28,0]),at:add(GAME.camera.at,[listener[0]*.08,0,0]),fov:GAME.camera.fov};
  }
  function tick(dt){
    listener=lerpPoint(listener,sites[seat],Math.min(1,dt*6.9));
    warning=Math.max(0,warning-dt);listen+=dt;
    const actual=mix();
    keys.forEach((name,i)=>ctx.texture(name,{amount:over?.12:actual[i]*.41,pan:clamp((sources[i][0]-listener[0])*.32,-.72,.72),rate:1,softness:masks[i]?GAME.foley[name].lowpass:1200,offset:i*.21}));
    if(over)return;
    const [site,recipe]=recipes[phase];
    if(seat!==site||recipe.some((x,i)=>x!==masks[i])||actual.some((v,i)=>Math.abs(v-want[i])>.032)){
      ready=0;return;
    }
    ready+=dt;
    if(ready<1.22)return;
    ctx.foley("drops",{amount:.55,pan:listener[0]*.42,rate:.89+phase*.10});
    phase++;ready=0;
    if(phase===recipes.length){
      over=true;ctx.finish("Rain in balance","Three layers of roof rain, leaves and pool are balanced.",[0,1.28,-1.50]);return;
    }
    want=targetMix();
    ctx.stage(phase+1,3,"Find the next rain balance");
    ctx.ui("Move seats, then adjust the shutters to line up the bars.",phase/3);
  }
  function setup(m){
    m.box(0,-.37,0,12.5,.52,12,0x3e655f,0,8);
    for(let i=0;i<17;i++){
      const x=(i-8)*.45;
      m.box(x,.022,.96,.431,.065,6.94,[0x60857a,0x6d9080,0x608276][i%3],0,5);
    }
    m.tube([0,.060,-2.54],[0,.27,-2.54],1.20,1.10,0x566f75,33,5);
    m.tube([0,.268,-2.54],[0,.286,-2.54],.992,.951,0x74acaf,40,9);
    for(const x of [-3.0,3.0]){
      for(const z of [.78,-3.83])m.box(x,2.08,z,.15,4.19,.18,0x7f7868,0,5);
      m.tube([x,4.09,.91],[x,4.40,-3.83],.043,.047,0xa99679,10,4);
      for(let j=0;j<12;j++){
        const z=-3.89+j*.54,dx=Math.sin(j*1.5)*.47;
        m.tube([x,.03,z],[x+dx,.90+(j%3)*.42,z-.13],.030,.015,0x566958,8,5);
        m.oval(x+dx,1.14+(j%3)*.35,z-.13,.36,.085,.24,0x769a80,j*.78,9,14);
      }
    }
    for(let j=0;j<10;j++){
      const x=-3.20+j*.70;
      m.tube([x,4.07,1.04],[x,4.40,-3.92],.029,.029,0xb1ad93,9,4);
      m.tube([x,0,-3.87],[x,4.39,-3.87],.027,.027,0x928d77,9,4);
    }
    for(const [x,y,z] of sites){
      m.box(x,y-.12,z,.85,.20,.70,0xa29178,0,5);
      for(const d of [-1,1])m.tube([x+d*.32,.052,z],[x+d*.32,y-.16,z],.043,.042,0x656e69,8,4);
    }
    for(let i=0;i<8;i++){
      const z=-4.6-i*.31, x=-2.8+i*.83;
      m.oval(x,.36,z,.56,.49,.52,0x526e62,.32*i,8,17);
    }
  }
  function draw(m,t){
    for(let i=0;i<3;i++){
      const p=sources[i],color=shades[i];
      const n=i===2?12:16;
      for(let j=0;j<n;j++){
        const f=(t*(.75+i*.17)+j*.314)%1;
        const a=j*2.39,r=.11+.063*(j%7),q=[p[0]+r*Math.cos(a),p[1]-(p[1]-.27)*f,p[2]+r*Math.sin(a)];
        m.tube(q,add(q,[0,.060+i*.021,0]),.010,.008,color,6,9);
      }
      if(i===0)m.tube(add(p,[0,.97,0]),p,.089,.08,0xb29772,11,4);
      if(i===1)for(let j=0;j<5;j++)m.oval(p[0]+j*.085,p[1]+.19+j*.035,p[2],.36,.065,.19,0x83bb96,j*.30,9,16);
      if(i===2)for(let j=0;j<3;j++)ring(m,[0,.293,-2.54],.14+(t*.24+j*.29)%(.71),0xb2dce0,"xz",.008,9,28);
    }
    const panel=[0,2.56,-.59],actual=mix();
    m.box(...panel,1.39,.91,.11,0x4a7067,0,8);
    for(let i=0;i<3;i++){
      const x=panel[0]+(i-1)*.34,base=[x,panel[1]-.32,panel[2]+.093],h=actual[i]*.65;
      m.tube(base,add(base,[0,.64,0]),.038,.038,0x4d5a64,9,4);
      m.tube(base,add(base,[0,h,0]),.036,.036,shades[i],9,1);
      const desired=base[1]+(want[i]||0)*.65;
      m.box(x,desired,base[2]+.060,.19,.025,.046,0xf8d49a,0,1);
    }
    if(over){
      ctx.light([0,1.26,-1.7],0x9bdaca,.92);return;
    }
    const [goalSeat,recipe]=recipes[phase];
    sites.forEach((p,i)=>{
      const q=add(p,[0,.049,.11]),lit=i===seat,sign=lit?"●":"○";
      ring(m,q,.26+(phase===0&&i===goalSeat?.036*Math.sin(t*5):0),lit?0x8dddd2:0xb9b083,"xz",lit?.024:.012,lit||phase===0&&i===goalSeat?1:4,27);
      if(!lit)ctx.mark("seat"+i,"Listen from seat "+(i+1),q,()=>settle(i),{kind:"dot",symbol:sign});
    });
    if(phase===0&&seat!==goalSeat)gestureCue(m,add(listener,[0,.13,.05]),add(sites[goalSeat],[0,.13,.06]),t,0xfae09e);
    if(phase>0)shadePos.forEach((p,i)=>{
      const open=masks[i];
      m.box(...p,.32,.39,.16,open?0x91a49a:0x706461,0,4,open?0:.52);
      if(warning&&open!==recipe[i]&&phase===1)ring(m,add(p,[0,.03,.09]),.19,shades[i],"xy",.013,1,21);
      ctx.mark("shade"+i,(open?"Close ":"Open ")+names[i],add(p,[0,.07,.12]),()=>switchShade(i),{kind:"dot",symbol:open?"▤":"▥"});
    });
    if(ready>0)ring(m,add(sites[seat],[0,.093,0]),.31+ready*.045,0xb9f1d8,"xz",.025,1,33);
  }
  return {reset,setup,draw,tick,camera};
}
