"use strict";
const GAME={
  title:"Star Window",description:"Focus colored light through a Christmas shop window.",
  accent:"#ffd787",form:"vault",grade:0x7f87d7,palette:{sky:0x281d49,haze:0x684572},
  saturation:1.24,exposure:1.12,light:[-.61,.61,.52],ambient:[.44,.43,.60],key:[1.09,.92,.82],
  camera:{eye:[1.04,4.52,14.1],at:[0,3.10,-.19],fov:.77},finishDelay:1350
};
function makeGame(ctx){
  const hues=[0xffb76d,0x81d2d1,0xee77aa], labels=["Amber prism","Mint prism","Rose prism"];
  const lenses=[[-1.50,1.17,1.65],[0,1.05,2.11],[1.50,1.23,1.65]];
  const regions=[[.01,4.72,-2.55],[-.22,3.54,-2.55],[1.02,2.57,-2.55]];
  let steps,slot,door,phase,parked,pulse,error,locked,round=0,recipe;
  const expected=(i)=>recipe[phase][i];
  const at=(i,index)=>{
    const angle=index*TAU/6+i*.21;
    return add(regions[i],[.53*Math.cos(angle),.44*Math.sin(angle),0]);
  };
  function reset(){
    const twist=round++%3;
    recipe=[[1+twist,0,0],[2,3+twist,0],[4+twist%2,2,1+twist]];
    slot=[(recipe[0][0]+3)%6,1,4];door=0;phase=0;parked=[0,0,0];pulse=0;error=0;locked=false;steps=0;
    ctx.stage(1,3,"Light the amber star");ctx.ui("Turn the amber prism until the beam reaches the star.",0);
  }
  function beam(i){
    const source=add(lenses[i],[0,.37,-.12]),end=at(i,slot[i]);
    const shutter=phase===2&&i===2&&door!==2;
    return {source,end:shutter?lerpPoint(source,end,.52):end,shutter};
  }
  function shape(m,p,i,r,color,mat){
    if(i===0)star(m,p,r,color,"xy",mat);
    if(i===1){
      m.tube(add(p,[0,-r*.75,0]),add(p,[0,r*.57,0]),r*.63,.018,color,3,mat);
      m.box(p[0],p[1]-r*.73,p[2],r*.34,r*.41,.045,color,0,mat);
    }
    if(i===2){
      m.box(...p,r*1.38,r*1.15,.057,color,0,mat);
      m.box(p[0],p[1],p[2]+.033,r*.218,r*1.18,.026,0xffd7a0,0,mat);
      m.box(p[0],p[1],p[2]+.033,r*1.39,r*.16,.024,0xffd7a0,0,mat);
      for(const s of [-1,1])m.oval(p[0]+s*r*.25,p[1]+r*.69,p[2]+.035,r*.30,r*.18,.026,color,s*.42,mat,10);
    }
  }
  const move=(i)=>{if(!locked){slot[i]=(slot[i]+1)%6;ctx.cue(296+i*75,.22,"glass",.43);sync();}};
  function sync(){
    const count=phase+1;
    const on=slot.slice(0,count).reduce((sum,x,i)=>sum+Number(x===expected(i)&&(i!==2||door===2)),0);
    ctx.ui(phase===2?"Aim all three beams. Lift the shade for the rose light.":"Match each colored beam to its outline.",Math.min(.96,(steps+on)/6));
    if(on!==count)return;
    pulse=1.22;
    for(let i=0;i<count;i++)ctx.sparkle(at(i,slot[i]),hues[i],8);
    ctx.cue(442+phase*104,.69,"bell",.63);
    steps+=count;
    if(phase===2){
      parked=slot.map((v,i)=>at(i,v));locked=true;
      ctx.finish("Window aglow!","A star, a fir tree and a gift light the Christmas shop window.",[0,3.42,-1.7]);return;
    }
    phase++;ctx.stage(phase+1,3,phase===2?"Open the rose shutter":"Combine two beams");
  }
  function setup(m){
    m.box(0,2.85,-2.86,9.5,6.05,.23,0x3e3359,0,5);
    m.box(0,3.6,-2.66,4.79,3.57,.13,0x2f405e,0,9);
    for(const x of [-2.48,2.48])m.box(x,3.60,-2.59,.14,3.78,.19,0xb38472,0,4);
    for(const y of [1.76,5.43])m.box(0,y,-2.58,5.07,.16,.18,0xbd9073,0,4);
    const paneTints=[0x435681,0x614c82,0x29606d,0x774b70,0x6b5379];
    for(let row=0;row<5;row++)for(let col=0;col<7;col++){
      const p=[-2.30+col*.66,1.88+row*.68,-2.57];
      m.box(p[0]+.32,p[1]+.33,p[2],.63,.65,.028,paneTints[(row+col*2)%5],0,9);
      m.tube(p,add(p,[.65,.66,0]),.017,.017,0x9c807a,6,4);
    }
    for(let i=0;i<3;i++){
      const y=2.52+i*.59,r=1.57-i*.40;
      const a=[-r,y,-2.545],b=[r,y,-2.545],c=[0,y+1.68,-2.545];
      m.tri(a,b,c,[0x347760,0x3a8a72,0x4a997a][i],9);m.tri(a,c,b,[0x347760,0x3a8a72,0x4a997a][i],9);
      m.tube(a,c,.022,.02,0xc5af78,7,4);m.tube(b,c,.022,.020,0xc5af78,7,4);
      m.tube(a,b,.025,.025,0xc5af78,7,4);
    }
    m.box(0,2.41,-2.515,.31,.46,.043,0xa27264,0,4);
    for(let i=0;i<16;i++){
      const x=-2.20+i*.29,y=5.37-.28*Math.sin(i*Math.PI/15);
      m.oval(x,y,-2.48,.16,.095,.047,0x367959,0,8,11);
      if(i%2===0)m.sphere([x,y-.065,-2.409],[.047,.050,.031],i%3?0xffb770:0xde4c6d,1,11,7);
    }
    for(const x of [-3.46,3.42]){
      m.box(x,2.52,-2.53,.20,4.27,.15,0x836568,0,5);
      m.sphere([x,3.44,-2.25],[.12,.18,.10],0xffc88a,1,12,8);
      for(let i=0;i<7;i++)m.box(x,.54+i*.21,-2.41,.49,.068,.34,0x865966,0,5);
    }
    plankTop(m,0x553a60,-.06,10.2,8.4);
    m.box(0,.39,1.75,4.64,.72,1.14,0x60394e,0,5);
    m.box(0,.76,1.75,4.77,.10,1.24,0x8c5d70,0,9);
    for(const x of [-1.80,1.77]){
      m.box(x,1.98,-2.02,.52,.43,.43,x<0?0xae4054:0x39796b,x*.18,9);
      m.box(x,2.21,-2.02,.54,.050,.46,0xf4ba78,x*.18,4);
      m.box(x,1.98,-1.8,.099,.46,.03,0xf4ba78,0,4);
    }
    for(let i=0;i<16;i++){
      const a=i*2.78,r=.85+(i%4)*.22;
      m.sphere([r*Math.cos(a),3.69+r*Math.sin(a),-2.46],[.038,.036,.028],0xe1aa90,i%4===0?1:4,9,6);
    }
  }
  function draw(m,t,dt){
    pulse=Math.max(0,pulse-dt);error=Math.max(0,error-dt);
    if(locked){
      parked.forEach((p,i)=>{
        shape(m,p,i,.39,hues[i],1);
        ctx.light(add(p,[0,0,.35]),hues[i],1.23+.20*Math.sin(t*3+i));
        for(let j=0;j<8;j++){
          const a=j*TAU/8+t*.3;
          m.sphere(add(p,[.52*Math.cos(a),.55*Math.sin(a),.052]),[.033,.034,.022],hues[i],1,9,6);
        }
      });
      return;
    }
    for(let i=0;i<=phase;i++){
      const p=lenses[i],aim=at(i,expected(i)),b=beam(i);
      const aligned=slot[i]===expected(i)&&!b.shutter;
      shape(m,aim,i,.26,aligned?0xffe5a1:hues[i],aligned?1:4);
      ring(m,aim,.35,aligned?0xe7f1c0:hues[i],"xy",.012,aligned?1:4,27);
      m.tube(add(p,[0,-.28,0]),p,.29,.27,0xa6756d,18,4);
      m.gem(...b.source,.26,.31,.18,hues[i],5,slot[i]*TAU/6,9);
      m.tube(b.source,b.end,.012,.033,hues[i],7,1);
      m.sphere(b.end,[.068,.074,.039],b.shutter?0xfe8c80:hues[i],1,11,7);
      ctx.light(add(b.end,[0,0,.20]),hues[i],aligned?.89:.28);
      if(i===0&&phase===0&&!aligned)gestureCue(m,add(p,[-.23,.47,.01]),add(p,[.29,.46,.01]),t,0xffd69a);
      ctx.mark("prism"+i,labels[i],add(p,[0,.01,.40]),()=>move(i),{kind:"dot",symbol:"↻"});
      if(phase>0)ctx.mark("hit"+i,(aligned?"Aligned ":"Seeking ")+labels[i],b.end,()=>{},{kind:"trace"});
    }
    if(phase===2){
      const p=[1.16,2.68,-.45];
      const shutter=add(p,[0,door*.28,0]);
      m.box(...shutter,.63,.68,.12,door===2?0xaa8e73:0x735566,0,5);
      for(let i=0;i<5;i++)m.box(shutter[0],shutter[1]-.26+i*.13,shutter[2]+.079,.62,.045,.055,0xd19b7a,0,4);
      if(door!==2&&error>0)ring(m,shutter,.21,0xfb977d,"xy",.019,1,20);
      ctx.mark("shutter","Raise the shutter",add(shutter,[0,0,.22]),()=>{
        door=(door+1)%3;error=1;ctx.cue(247+door*85,.22,"wood",.48);sync();
      },{kind:"dot",symbol:door===2?"✓":"↑"});
    }
  }
  return {reset,setup,draw};
}
