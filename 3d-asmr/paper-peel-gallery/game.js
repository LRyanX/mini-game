"use strict";
const GAME={
  title:"Paper Peel Gallery",description:"Lift soft curls of paper and reveal a layered mural.",
  accent:"#e5a778",form:"vault",grade:0xe4b5a0,palette:{sky:0x605169,haze:0xedc9b4},
  saturation:1.06,exposure:1.13,light:[-.40,.68,.58],ambient:[.59,.51,.50],key:[1.13,.91,.77],
  camera:{eye:[.3,4.25,10.6],at:[0,2.36,.10],fov:.72},finishStyle:"quiet",
  foley:{paper:{gain:.49,lowpass:3700},peel:{gain:.62,lowpass:4900},settle:{gain:.41,lowpass:2730}}
};
function makeGame(ctx){
  const turns=[0,.72,-.78];
  const colors=[0xd7b494,0xc27261,0x65928b,0xe6b17e,0x5f7784,0xceb1ad];
  let run=0,index,yaw,goal,start,delta,pull,warning,done,crumb,flip;
  const panel=()=>Math.floor(index/2);
  const world=([x,y,z])=>[x*Math.cos(yaw)+z*Math.sin(yaw),y,z*Math.cos(yaw)-x*Math.sin(yaw)];
  const edge=()=>index%2===0?(flip?1:-1):(flip?-1:1);
  function reset(){
    index=0;yaw=goal=0;start=null;delta=0;pull=0;warning=0;done=false;crumb=0;flip=run++%2;
    ctx.stage(1,3,"Lift a paper corner");ctx.ui("Pull slowly from the lifted corner.",0);
  }
  const score=()=>index/6;
  function working(){return Math.abs(yaw-turns[panel()])<.18;}
  function turn(){
    goal=turns[panel()];ctx.foley("settle",{amount:.20,pan:.34,rate:.72});
    ctx.ui("Lift a corner on the newly visible face.",score());
  }
  function track(){
    const s=edge(),y=2.38+(index%2)*.43;
    return [world([.91*s,y,.47]),world([-.81*s,y+.12,.64])];
  }
  function gesture(phase,p,project){
    if(done||!working())return;
    const [first,last]=track(),a=project(first),b=project(last);
    const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
    if(phase==="end"){
      if(start){start=null;ctx.stopTexture("paper");ctx.stopTexture("peel");}
      return;
    }
    const along=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length,0,1);
    const off=Math.hypot(p[0]-a[0]-dx*along,p[1]-a[1]-dy*along);
    if(phase==="down"){
      if(off<47&&Math.abs(along-pull)<.21){start=p;delta=along;warning=0;}
      return;
    }
    if(!start)return;
    if(off>[48,38,31][panel()]||along<delta-.21){
      warning=1.17;start=null;ctx.stopTexture("paper");ctx.stopTexture("peel");
      ctx.foley("settle",{amount:.28,pan:first[0]*.44,rate:.56});ctx.ui("Follow the exposed edge. Resume from the fold.",score());return;
    }
    if(along<delta+.012)return;
    const advance=along-delta;delta=along;pull=Math.max(pull,along);
    const pan=lerpPoint(first,last,pull)[0]*.48;
    ctx.texture("paper",{amount:Math.min(.59,.21+advance*2.4),pan,rate:.80+advance,offset:pull*.43});
    ctx.texture("peel",{amount:.21+advance*.41,pan:pan*.8,rate:.74+pull*.21,offset:pull*.35});
    if(pull>.915){
      const complete=track()[1];
      index++;pull=0;start=null;crumb=.78;
      ctx.stopTexture("paper");ctx.stopTexture("peel");
      ctx.foley("settle",{amount:.60,pan:complete[0]*.35,rate:.92});
      if(index===6){done=true;goal=.18;ctx.finish("Mural revealed!","Six soft paper strips lifted from the gallery mural.",[0,2.64,.15]);return;}
      if(index%2===0)ctx.stage(panel()+1,3,"Turn to the next paper face");
      ctx.ui(index%2===0?"Rotate the frame to reveal the next corner.":"Peel the other edge.",score());
    }
  }
  function box(m,p,w,h,d,color,mat=5){m.box(...world(p),w,h,d,color,yaw,mat);}
  function setup(m){
    plankTop(m,0x93796b,-.06,10.4,9.2);
    m.box(0,2.66,-3.72,10.9,5.38,.24,0xc1a399,0,5);
    for(const x of [-3.58,3.58]){
      m.box(x,2.57,-3.49,.10,4.79,.34,0x8f797a,0,8);
      for(let i=0;i<5;i++)m.box(x,1.07+i*.74,-3.39,.84,.026,.05,0xd4b8a4,0,5);
      m.oval(x,.32,-2.24,.34,.42,.30,0x8b7c85,0,9,18);
      for(let i=0;i<7;i++){
        const stem=[x+.18*Math.sin(i*2),.75+i*.16,-2.24+.12*Math.cos(i*2)];
        m.tube([x,.5,-2.24],stem,.013,.010,0x688b76,6,5);
        m.oval(...stem,.10,.046,.07,0x9aa787,i*.46,5,12);
      }
    }
    m.tube([0,0,0],[0,.30,0],1.55,1.48,0x8d726e,32,5);
    ring(m,[0,.31,0],1.43,0xc29879,"xz",.023,4,34);
  }
  function ribbon(m,band,amount,t){
    const s=band%2===0?(flip?1:-1):(flip?-1:1),y=2.38+(band%2)*.43;
    const tint=colors[band],width=.20;
    const bend=(u,v)=>{
      const roll=Math.max(0,amount-u);
      const x=s*(.95-1.82*u+Math.sin(roll*8)*.16);
      const h=y+.14*u+roll*.32;
      const z=.412+roll*.42+(roll>0?Math.sin(roll*8)*.132:0);
      return world([x,h+v*width,z]);
    };
    for(let j=0;j<18;j++){
      const u=j/18,v=(j+1)/18;
      m.quad(bend(u,-1),bend(v,-1),bend(v,1),bend(u,1),tint,10);
      m.tube(bend(u,-1),bend(v,-1),.008,.007,0xe8b4a2,6,5);
    }
    if(!amount){
      const p=bend(.019,1);
      m.sphere(p,[.047,.036,.041],0xfbe0b2,1,9,7);
    }
  }
  function draw(m,t,dt){
    yaw=lerp(yaw,goal,Math.min(1,dt*6.4));warning=Math.max(0,warning-dt);crumb=Math.max(0,crumb-dt);
    box(m,[0,2.67,.18],2.36,2.70,.40,0x946f62,5);
    box(m,[0,2.67,.412],2.09,2.33,.045,0xe1c0a3,8);
    for(const x of [-1.19,1.19])box(m,[x,2.62,.37],.12,2.89,.21,0xba9579,5);
    for(const y of [1.29,4.01])box(m,[0,y,.37],2.55,.105,.21,0xb19078,5);
    for(let j=0;j<8;j++){
      const a=j*TAU/8+.29;
      const p=world([.69*Math.cos(a),2.79+.68*Math.sin(a),.449]);
      m.gem(...p,.193,.103,.035,[0xb07664,0x5e8b7e,0xdc9b69][j%3],5,a,9);
      m.tube(world([0,2.79,.449]),p,.010,.010,0xae9269,5,4);
    }
    if(done){
      ctx.light(world([0,2.85,.93]),0xffc19d,.76);return;
    }
    const band=index%2;
    if(band===0)ribbon(m,index+1,0,t);
    ribbon(m,index,pull,t);
    if(!working()){
      const p=world([1.06,1.59,.58]);
      gestureCue(m,world([.40,1.56,.53]),p,t,0xffce90);
      ctx.mark("turn","Turn the paper frame",p,turn,{kind:"dot",symbol:"↻"});return;
    }
    const [a,b]=track(),p=lerpPoint(a,b,pull);
    if(!start)gestureCue(m,p,lerpPoint(a,b,Math.min(1,pull+.37)),t,0xffd497);
    ring(m,p,.145+.026*Math.sin(t*5),warning>0?0xe98c83:0xffd79a,"xy",.017,1,22);
    if(crumb>.01)ctx.light(p,0xcfab92,crumb*.6);
    ctx.mark("start","Lifted paper corner",p,()=>{},{kind:"trace"});
    ctx.mark("end","End of paper strip",b,()=>{},{kind:"trace"});
  }
  return {reset,setup,draw,gesture};
}
