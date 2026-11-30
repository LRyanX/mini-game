const GAME={title:"Parcel Fold",description:"Fold a foil-paper parcel in the right order and seal it with a Christmas ribbon.",accent:"#f6bf81",form:"vault",grade:0xf1ab82,palette:{sky:0x211b33,haze:0x613844},lampColor:[1.4,.64,.28],lamps:[[-2.9,3.1,-1.2],[2.8,3.8,1.6]],light:[-.63,.67,-.34],ambient:[.56,.47,.45],key:[1,.85,.63],camera:{eye:[1.40,9.40,8.92],at:[0,.67,0],fov:.90}};
function makeGame(ctx){
  const flaps=[
    {id:"back",name:"Fold back",p:[0,.46,-2.60],axis:"z",side:-1,len:1.54,color:0xde5e55},
    {id:"front",name:"Fold front",p:[0,.46,2.59],axis:"z",side:1,len:1.54,color:0xb93c46},
    {id:"left",name:"Tuck left",p:[-1.94,.51,0],axis:"x",side:-1,len:1.29,color:0xb83943},
    {id:"right",name:"Tuck right",p:[1.94,.51,0],axis:"x",side:1,len:1.29,color:0xd24b50}
  ];
  let folded, first, plan, step, ribbon, flash, tension, holding, releaseAt, foldTime, finishTime;
  function reset(){
    first=Math.floor(Math.random()*4);
    const side=2+Math.floor(first/2);
    first%=2;plan=[first,1-first,side,5-side];folded=[0,0,0,0];step=0;ribbon=false;flash=0;
    tension=0;holding=false;releaseAt=.69+Math.random()*.26;foldTime=0;finishTime=0;
    ctx.ui(first?"Fold the gold-lined front flap.":"Fold the gold-lined back flap.",0);
  }
  function setup(m){
    plankTop(m,0xbc8460,.05,7.8,10);
    m.box(0,.19,.04,5.42,.16,6.40,0x444844,0,10);
    m.box(0,.295,.04,5.33,.035,6.31,0x746556,0,10);
    for(let i=0;i<22;i++){
      const x=-2.5+i*.236;
      m.box(x,.318,-3.06,.052,.008,.092,0xe1b888,0,5);
    }
    m.box(-3.8,.34,-2.3,.38,.55,2.64,0x765141,-.25,5);
    m.box(0,.42,-4.55,8.8,.75,.43,0x673745,0,5);
    m.box(0,.87,-4.55,8.8,.13,.65,0xa16b5d,0,5);
    const lights=seeded(111);
    for(let i=0;i<28;i++){
      const x=(i/27-.50)*8.56,z=-4.29,y=.86+.16*Math.sin(i*.5);
      m.sphere([x,y,z],[.032,.038,.032],[0xeea966,0xf6c585,0xa8d7db][i%3],1,8,5);
      if(i%4===0)m.box(x,1.04+lights()*.16,-4.58,.25,.31,.27,i%3?0xab3c60:0xdd926d,i*.23,9);
    }
    m.tube([2.90,.46,-.40],[3.90,.46,-1.28],.21,.21,0xbda054,24,9);
    m.tube([2.87,.46,-.38],[2.85,.46,-.36],.135,.135,0x674d39,18,5);
    m.box(0,.93,0,2.64,1.25,2.58,0x9c6b40,0,5);
    m.box(0,1.565,0,2.72,.13,2.66,0xba8956,0,5);
  }
  function fold(i){
    if(i!==plan[step]){
      flash=.38;ctx.ui(step<2?"Start with the lit long flap.":"Tuck the gold-lined end first.",step/5);
      ctx.cue(170,.28,"paper",.65);return;
    }
    folded[i]=.012;foldTime=.42;
    step++;
    ctx.cue(260+step*48,.31,"paper",.78);
    ctx.ui(step===4?"Hold the ribbon. Release at the gold mark.":step===1?"Fold the other long flap.":"Tuck the gold-lined end first.",step/5);
  }
  function draw(m,t,dt){
    flash=Math.max(0,flash-dt);
    foldTime=Math.max(0,foldTime-dt);
    if(holding)tension=Math.min(1.36,tension+dt);
    if(ribbon)finishTime+=dt;
    flaps.forEach(({p,axis,side,len,color,name},i)=>{
      if(folded[i]>.0)folded[i]=Math.min(1,folded[i]+dt*2.9);
      const f=folded[i], base=1.34, width=axis==="z"?1.30:1.16;
      const origin=f<.5?.34+f*2*1.24:1.58;
      const a1=[-width,origin,side*base],a2=[width,origin,side*base];
      const delta=Math.cos(f*Math.PI)*len, elevation=Math.sin(f*Math.PI)*len;
      const b1=[-width,origin+elevation,side*(base+delta)],b2=[width,origin+elevation,side*(base+delta)];
      const map=q=>axis==="x"?[q[2],q[1]+.02,q[0]]:q;
      m.quad(...[a1,b1,b2,a2].map(map),color,9);
      m.quad(...[a2,b2,b1,a1].map(q=>map(add(q,[0,.015,0]))),color,9);
      m.tube(map(b1),map(b2),.016,.016,i===plan[step]?0xffd185:0x752f37,6,i===plan[step]?1:4);
      for(let j=1;j<=5;j++)for(let k=1;k<=2;k++){
        const point=lerpPoint(lerpPoint(a1,a2,j/6),lerpPoint(b1,b2,j/6),k/3);
        point[1]+=.019;
        star(m,map(point),.065,0xf5c494,"xz",4);
      }
      if(!f&&step<4)ctx.mark("fold"+i,name,p,()=>fold(i),{kind:i===plan[step]&&!flash?"active":"label",disabled:foldTime>0});
    });
    function release(){
      holding=false;
      if(Math.abs(tension-releaseAt)>.19){
        ctx.cue(138,.31,"paper",.65);
        ctx.ui(tension<releaseAt?"Hold a little longer.":"A little less tension.",.8);
        tension=0;return;
      }
      ribbon=true;ctx.cue(524,.45,"paper");ctx.finish("Gift wrapped!","The folds lie flat beneath a tight golden ribbon.",[0,1.90,0]);
    }
    if(step===4&&!ribbon){
      ctx.mark("seal","Hold ribbon",[0,1.85,0],()=>{},{
        hold(duration,phase){
          if(phase==="start"){holding=true;tension=0;ctx.cue(178,.22,"paper",.52);}
          if(phase==="end")release();
          if(phase==="cancel"){holding=false;tension=0;}
        }
      });
      const x=-.81+clamp(tension/1.36,0,1)*1.62,target=-.81+releaseAt/1.36*1.62;
      m.box(0,1.81,.70,1.64,.052,.11,0x4f3040,0,4);
      m.box((-.81+x)*.50,1.849,.70,Math.max(.009,x+.81),.033,.054,0xf7a971,0,1);
      m.box(target,1.865,.70,.038,.071,.13,0xffdc9c,0,1);
    }
    if(ribbon){
      m.box(0,1.62,0,2.69,.054,.26,0xeaba63,0,9);
      for(let i=0;i<24;i++){
        const a=i/24*TAU+t*.5,r=1.41+.12*Math.cos(i*5.1+t*3);
        const y=1.72+(i%6)*.11+.45*Math.min(1,finishTime)*Math.sin(t*1.6+i);
        m.gem(Math.cos(a)*r,y,Math.sin(a)*r,.026,.059,.026,0xffd696,4,a,1);
      }
      m.box(0,1.65,0,.25,.054,2.72,0xf9ca6b,0,9);
      for(const s of [-1,1]){
        m.oval(s*.26,1.78,0,.28,.19,.12,0xe9af53,s*.34,9,12);
        m.tube([0,1.77,0],[s*.36,1.682,.42],.05,.11,0xc88a3f,6,9);
      }
    }
  }
  return {reset,setup,draw};
}
