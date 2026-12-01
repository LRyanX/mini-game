"use strict";
const GAME={
  title:"Nutcracker Workshop",description:"Turn and fit the parts of a Christmas nutcracker.",
  accent:"#ffd08d",form:"vault",grade:0xc1855c,palette:{sky:0x61344e,haze:0xdc976e},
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
  let yaw,turn,selected,key,done,warning,group,filled,drag,run=0,rack,flip,finale;
  const active=()=>PARTS.map((_,i)=>i).filter(i=>Math.floor(i/3)===group&&!filled.has(i));
  const ready=()=>group<3&&!done;
  const world=([x,y,z])=>[x*Math.cos(yaw)+z*Math.sin(yaw),y,z*Math.cos(yaw)-x*Math.sin(yaw)];
  const angle=(goal)=>goal+TAU*Math.round((yaw-goal)/TAU);
  const facing=()=>Math.cos(yaw-.23)>.45;
  const reversed=()=>Math.cos(yaw-.23)<-.45;
  function reset(){
    flip=run++%2;yaw=.21;turn=yaw;group=0;selected=-1;key=0;done=false;warning=null;drag=null;filled=new Set();finale=0;
    rack=flip?[2,0,1,4,3,5,7,6]:[0,1,2,3,4,5,6,7];
    ctx.stage(1,3,"Build the standing figure");ctx.ui("Pick a wooden part, then tap its matching recess.",0);
  }
  function gesture(phase,p,project){
    if(done)return;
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
      done=true;turn=angle(.22);
      ctx.finish("Nutcracker ready!","Eight wooden parts fitted. The Christmas display is ready.",[0,3.64,.12]);return;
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
  function setup(m){
    plankTop(m,0x815455,-.05,10,8);
    m.box(0,2.69,-3.35,9.6,5.55,.27,0x703d55,0,5);
    for(let i=0;i<16;i++)m.box((i-7.5)*.66,2.72,-3.19,.047,5.48,.035,0x9e6467,0,5);
    for(const x of [-3.22,3.22]){
      m.box(x,1.93,-2.48,.93,.20,1.02,0xb67d65,0,5);
      m.box(x,3.32,-2.78,1.06,1.52,.14,0xba7f66,0,5);
      for(let j=0;j<5;j++)m.tube([x-.37+j*.18,2.83,-2.62],[x-.37+j*.18,3.77,-2.62],.018,.016,0xf5c385,7,4);
    }
    m.tube([0,.005,0],[0,.34,0],1.64,1.51,0x684452,36,5);
    ring(m,[0,.37,0],1.46,0xbf8963,"xz",.036,4,48);
    for(let i=0;i<11;i++){
      const a=i*TAU/11;
      m.gem(1.25*Math.cos(a),.363,1.25*Math.sin(a),.058,.040,.053,0xd8a273,4,a,4);
    }
  }
  function draw(m,t,dt){
    yaw=lerp(yaw,turn,Math.min(1,dt*7));if(done)finale+=dt;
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
    if(ready()){
      ctx.mark("face",reversed()?"Turn to front":"Turn to back",spin,()=>{turn=angle(reversed()?.22:Math.PI+.22);},{kind:"dot",symbol:"↻"});
      if(group===2&&!reversed())gestureCue(m,[.18,.53,.21],add(spin,[.08,.07,.09]),t,0xfdd591);
    }
  }
  return {reset,setup,draw,gesture};
}
