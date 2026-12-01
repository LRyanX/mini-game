"use strict";
const GAME={
  title:"Nutcracker Workshop",description:"Turn and fit the parts of a Christmas nutcracker.",
  accent:"#ffd08d",form:"vault",grade:0xc1855c,palette:{sky:0x284e43,haze:0xc8a976},
  saturation:1.25,exposure:1.07,light:[-.40,.74,.45],ambient:[.51,.43,.45],key:[1.14,.89,.71],
  camera:{eye:[3.1,5.5,12.2],at:[0,2.70,.19],fov:.80}
};
const PARTS=[
  {name:"Left boot",base:[-.34,.95,.24],kind:0,color:0x40515c,key:0},
  {name:"Right boot",base:[.34,.95,.24],kind:0,color:0x40515c,key:1},
  {name:"Left arm",base:[-.76,2.27,.08],kind:1,color:0xc14e60,key:0},
  {name:"Right arm",base:[.76,2.27,.08],kind:1,color:0xc14e60,key:1},
  {name:"Hat",base:[0,3.89,.28],kind:2,color:0x4d6588,key:0},
  {name:"Belt buckle",base:[0,1.78,.52],kind:2,color:0xe4a268,key:1},
  {name:"Clockwork spring",base:[0,2.40,-.55],kind:3,color:0xd4a858,key:1,back:true},
  {name:"Cape clasp",base:[0,2.93,-.53],kind:2,color:0x73aa9f,key:0,back:true},
];
function makeGame(ctx){
  let yaw,turn,selected,key,done,warning,group,filled,drag,run=0,rack,flip,finale,ready,wrap;
  const active=()=>PARTS.map((_,i)=>i).filter(i=>Math.floor(i/3)===group&&!filled.has(i));
  const canTurn=()=>group<3&&!done;
  const world=([x,y,z])=>[x*Math.cos(yaw)+z*Math.sin(yaw),y,z*Math.cos(yaw)-x*Math.sin(yaw)];
  const angle=(goal)=>goal+TAU*Math.round((yaw-goal)/TAU);
  const facing=()=>Math.cos(yaw-.23)>.45;
  const reversed=()=>Math.cos(yaw-.23)<-.45;
  function reset(){
    flip=run++%2;yaw=.21;turn=yaw;group=0;selected=-1;key=0;done=false;warning=null;drag=null;filled=new Set();finale=0;ready=false;wrap=0;
    rack=flip?[2,0,1,4,3,5,7,6]:[0,1,2,3,4,5,6,7];
    ctx.stage(1,3,"Build the standing figure");ctx.ui("Pick a wooden part, then tap its matching recess.",0);
  }
  function gesture(phase,p,project){
    if(done||ready)return;
    if(phase==="end"){drag=null;return;}
    if(phase==="down"){
      const h=project([0,2.35,0]);
      if(Math.hypot(p[0]-h[0],(p[1]-h[1])*.59)<108)drag=p;
    }else if(drag){turn+=(p[0]-drag[0])*.013;drag=p;}
  }
  function pick(i){
    selected=i;key=0;ctx.cue(305+i*27,.25,"wood",.53);
    ctx.ui("Fit this part into the matching recess.",filled.size/8);
  }
  function fit(i){
    if(done)return;
    const part=PARTS[i],matched=selected===i&&key===(part.key^flip);
    if(!matched||part.back&&!reversed()||!part.back&&!facing()){
      warning={i,time:1.4};
      ctx.cue(142,.28,"wood",.55);
      ctx.ui(selected===i?"Turn the part or the figure until the peg lines up.":"Pick the matching wooden piece.",filled.size/8);
      return;
    }
    filled.add(i);selected=-1;ctx.cue(390+i*35,.34,"bell",.58);ctx.sparkle(world(part.base),part.color,10);
    if(filled.size===8){
      ready=true;turn=angle(.22);
      ctx.stage(3,3,"Wrap the finished Christmas toy");
      ctx.ui("Turn the ribbon spindle to wrap the Christmas gift.",.94);return;
    }
    if(active().length===0){group++;ctx.stage(group+1,3,group===2?"Fit the back clockwork":"Finish the uniform");}
    ctx.ui(group===2?"Turn the figure to reach the back plate.":"Fit the next piece to its shaped recess.",filled.size/8);
  }
  function model(m,p,kind,color,stamp=0,material=9){
    if(kind===0){
      m.box(p[0],p[1]-.043,p[2]+.084,.31,.20,.45,color,yaw,material);
      m.sphere(add(p,[0,-.048,.19]),[.157,.105,.17],color,material,14,8);
    }else if(kind===1){
      m.tube(add(p,[0,-.43,0]),add(p,[0,.19,0]),.126,.163,color,13,material);
      m.sphere(add(p,[0,-.44,0]),[.118,.093,.10],0xe8b28a,material,12,7);
    }else if(kind===2){
      m.gem(...p,.24,.25,.14,color,4,stamp?.77:0,material);
    }else{
      ring(m,p,.18,color,"xy",.038,material,25);
      for(let j=0;j<5;j++){
        const a=j*TAU/5; m.tube(p,add(p,[Math.sin(a)*.19,Math.cos(a)*.19,0]),.021,.016,color,7,material);
      }
    }
  }
  function gift(m,p,w,h,d,tint){
    m.box(...p,w,h,d,tint,0,9);
    m.box(p[0],p[1]+.018,p[2],w*.19,h+.037,d+.015,0xffd289,0,4);
    m.box(p[0],p[1]+h*.51,p[2],w+.012,.013,d*.20,0xffd289,0,4);
    m.oval(p[0]-.11,p[1]+h*.63,p[2],.18,.085,.056,0xefb96d,-.55,4,12);
    m.oval(p[0]+.11,p[1]+h*.63,p[2],.18,.085,.056,0xefb96d,.55,4,12);
  }
  function setup(m){
    plankTop(m,0xa57860,-.05,10,8);
    m.box(0,2.69,-3.35,9.6,5.55,.27,0x245755,0,5);
    for(let i=0;i<16;i++)m.box((i-7.5)*.66,2.72,-3.19,.047,5.48,.035,0x428774,0,5);
    m.box(0,3.52,-3.09,4.61,2.94,.045,0x284759,0,9);
    for(const x of [-2.31,-.77,.77,2.31])m.box(x,3.52,-3.00,.092,2.99,.066,0xe7be84,0,4);
    for(const y of [2.06,3.57,5.01])m.box(0,y,-3.00,4.62,.086,.061,0xe7be84,0,4);
    for(let i=0;i<25;i++){
      const a=i*TAU/25,x=.81*Math.cos(a),y=4.56+.72*Math.sin(a);
      m.oval(x,y,-2.87,.148,.13,.094,i%2?0x227359:0x398960,a,8,10);
      if(i%3===0)m.sphere([x,y,-2.78],[.055,.055,.039],0xd44b59,9,11,7);
    }
    m.oval(-.14,3.89,-2.72,.23,.12,.095,0xdf555b,-.48,9,12);
    m.oval(.14,3.89,-2.72,.23,.12,.095,0xdf555b,.48,9,12);
    for(let i=0;i<21;i++){
      const x=-2.53+i*.251,y=5.17-.23*Math.sin(i*Math.PI/20);
      m.sphere([x,y,-2.85],[.047,.052,.038],i%3===0?0xe99277:i%3===1?0xffd578:0x92efb8,1,11,7);
    }
    for(const s of [-1,1]){
      for(let j=0;j<8;j++){
        const x=s*(1.93+j*.105);
        m.tube([x+s*.10,2.01,-2.78],[x,5.03,-2.84],.071,.075,j%2?0xa73553:0xbe4d62,9,10);
      }
      m.tube([s*1.95,3.15,-2.73],[s*2.76,3.16,-2.73],.034,.033,0xe4ae66,10,4);
    }
    for(const x of [-3.22,3.22]){
      m.box(x,1.93,-2.48,.93,.20,1.02,0xb67d65,0,5);
      m.box(x,3.32,-2.78,1.06,1.52,.14,0xba7f66,0,5);
      for(let j=0;j<5;j++)m.tube([x-.37+j*.18,2.83,-2.62],[x-.37+j*.18,3.77,-2.62],.018,.016,0xf5c385,7,4);
    }
    gift(m,[-1.84,.49,.14],.73,.94,.80,0xa93649);
    gift(m,[-2.16,.27,-.57],.85,.52,.68,0x2c7760);
    gift(m,[1.79,.27,.18],.73,.50,.62,0xae434e);
    gift(m,[2.30,.49,-.82],.78,.96,.87,0x44866a);
    m.tube([0,.005,0],[0,.34,0],1.64,1.51,0x684452,36,5);
    ring(m,[0,.37,0],1.46,0xbf8963,"xz",.036,4,48);
    for(let i=0;i<11;i++){
      const a=i*TAU/11;
      m.gem(1.25*Math.cos(a),.363,1.25*Math.sin(a),.058,.040,.053,0xd8a273,4,a,4);
    }
  }
  function draw(m,t,dt){
    yaw=lerp(yaw,turn,Math.min(1,dt*7));if(done)finale+=dt;
    if(wrap>0&&!done){
      wrap+=dt;
      if(wrap>=.94){
        done=true;ctx.finish("Nutcracker ready!","The finished toy is wrapped under the Christmas wreath.",[0,3.2,.12]);
      }
    }
    if(wrap>.49){
      const h=2.90*Math.min(1,wrap/.87);
      gift(m,[0,.39+h*.5,.03],1.57,h,1.31,0xaa3c50);
      ctx.light([0,3.1,.60],0xffbf7f,.8);return;
    }
    if(warning&&(warning.time-=dt)<=0)warning=null;
    const box=(p,w,h,d,c,material=5)=>m.box(...world(p),w,h,d,c,yaw,material);
    box([0,2.31,0],1.24,1.19,.77,0xaa4b5d);
    box([0,1.69,.01],1.26,.19,.80,0x4d3c59,4);
    for(const s of [-1,1]){
      box([s*.33,1.27,.01],.25,.69,.31,0x4b7187);
      for(let i=0;i<3;i++){
        const p=world([s*.19,2.68-i*.21,.41]);
        m.sphere(p,[.055,.051,.034],0xf8ce84,4,10,7);
      }
    }
    const face=world([0,3.30,.03]);
    m.tube(add(face,[0,-.39,0]),add(face,[0,.42,0]),.40,.35,0xe1ac86,18,5);
    for(const s of [-1,1]){
      m.tube(world([s*.31,2.96,.20]),world([s*.34,3.52,.14]),.082,.056,0xede1ca,12,5);
      m.sphere(world([s*.144,3.42,.361]),[.048,.063,.035],0x323340,9,10,6);
      m.sphere(world([s*.128,3.23,.352]),[.123,.053,.042],0x654655,9,13,7);
    }
    box([0,3.08,.375],.26,.118,.073,0x6c4553,4);
    for(let i=0;i<4;i++)box([-.09+i*.06,3.085,.417],.039,.054,.026,0xffd8a3,4);
    for(const i of filled){
      const part=PARTS[i];model(m,world(part.base),part.kind,part.color,part.key^flip);
    }
    if(done){
      const chest=world([0,2.44,.39]);
      ctx.light(chest,0xffbe82,.86+.35*Math.sin(finale*2)**2);
      for(let j=0;j<12;j++){
        const a=j*TAU/12+finale*.41;
        m.gem(1.36*Math.cos(a),.70+(j%3)*.14,1.36*Math.sin(a),.038,.067,.031,0xffdc85,5,a,1);
      }
      return;
    }
    if(ready){
      const spool=[.85,1.14,.77];
      m.tube(add(spool,[0,-.16,0]),add(spool,[0,.10,0]),.18,.15,0xe4b16a,18,4);
      ring(m,spool,.231+.031*Math.sin(t*6),0xffd68f,"xy",.020,1,24);
      if(!wrap)ctx.mark("wrap","Wrap the nutcracker",spool,()=>{wrap=.001;ctx.cue(489,.44,"paper",.54);},{kind:"dot",symbol:"✦"});
      return;
    }
    const available=active();
    available.forEach((i)=>{
      const part=PARTS[i],p=world(part.base);
      if((part.back&&reversed())||(!part.back&&facing())){
        const color=warning?.i===i?0xff8b7b:part.color;
        ring(m,p,.205+.019*Math.sin(t*6),color,"xy",.018,1,24);
        m.gem(...p,.059,.098,.035,0xffd595,4,(part.key^flip)*.79,1);
        ctx.mark("socket"+i,"Fit "+part.name,add(p,[0,.012,.08]),()=>fit(i),{kind:"dot",symbol:(part.key^flip)?"◇":"□"});
      }
    });
    const tray=available.slice().sort((i,j)=>rack.indexOf(i)-rack.indexOf(j));
    tray.forEach((i,n)=>{
      const p=[(n-(tray.length-1)*.5)*.93,.66,2.50],part=PARTS[i];
      m.tube(add(p,[0,-.58,0]),add(p,[0,-.15,0]),.278,.25,0xb88168,22,5);
      model(m,add(p,[0,selected===i?.17:0,.01]),part.kind,part.color,selected===i?key:part.key^flip);
      if(selected===i)ring(m,add(p,[0,-.116,0]),.26,0xffcf86,"xz",.016,1,24);
      ctx.mark("part"+i,"Pick "+part.name,add(p,[0,.17,.24]),()=>pick(i),{kind:"touch"});
      if(selected===i)ctx.mark("rotate","Turn the peg",add(p,[.28,.18,.28]),()=>{
        key=1-key;ctx.cue(321,.23,"wood",.48);
      },{kind:"dot",symbol:key?"◇":"□"});
      if(group===0&&selected===i&&facing()&&i===0)gestureCue(m,add(p,[0,.23,.02]),world(part.base),t,0xe7b988);
    });
    const spin=[.90,1.18,.62];
    if(canTurn()){
      ctx.mark("face",reversed()?"Turn to front":"Turn to back",spin,()=>{turn=angle(reversed()?.22:Math.PI+.22);},{kind:"dot",symbol:"↻"});
      if(group===2&&!reversed())gestureCue(m,[.18,.53,.21],add(spin,[.08,.07,.09]),t,0xfdd591);
    }
  }
  return {reset,setup,draw,gesture};
}
