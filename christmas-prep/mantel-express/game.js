const GAME={title:"Mantel Express",description:"Throw a track switch and deliver toy-train gifts to three snowy stations.",accent:"#ffd17a",form:"ice",palette:{sky:0x243a52,haze:0x627887},light:[-.44,.75,.49],ambient:[.49,.58,.66],key:[.97,.91,.80],camera:{eye:[-.77,9.69,10.2],at:[0,.2,.12],fov:.83}};
function makeGame(ctx){
  const colors=[0xff9552,0x80d9cf,0xdf96e0];
  const names=["Amber","Mint","Plum"];
  const starts=[0,.18,3.5],junction=[0,.18,1.2], ends=[[-1.91,.18,-2.78],[0,.18,-3.28],[1.91,.18,-2.78]];
  let lane, run, order, deliveries, timer, warning, glow;
  function reset(){
    lane=1;run=null;deliveries=0;timer=0;warning=false;glow=[0,0,0];
    const start=Math.floor(Math.random()*3),dir=Math.random()<.5?1:2;
    order=[start,(start+dir)%3,(start+2*dir)%3,(start+dir)%3,(start+2*dir)%3];
    ctx.ui("Set the rails to match the gift.",0);
  }
  function segment(m,a,b,color=0x75858c){
    for(let i=0;i<2;i++)m.tube(add(a,[(i-.5)*.35,-.07,0]),add(b,[(i-.5)*.35,-.07,0]),.033,.033,color,6,4);
    const count=Math.ceil(Math.hypot(...sub(b,a))/.26);
    for(let k=0;k<count;k++){
      const [x,y,z]=lerpPoint(a,b,k/count);m.box(x,y-.11,z,.61,.066,.113,0x65505b,0,5);
    }
  }
  function setup(m){
    m.box(0,-.35,0,7.4,.57,9,0x423f57,0,5);
    m.box(0,-.052,0,7.13,.12,8.75,0xbcceda,0,6);
    segment(m,starts,junction);
    const rnd=seeded(1137);
    for(let i=0;i<3;i++){
      const p=ends[i];segment(m,junction,p);
      m.box(p[0],.14,p[2]-.56,1.44,.33,.64,0x697899,0,5);
      m.box(p[0],.53,p[2]-.76,.91,.70,.69,colors[i],0,5);
      m.box(p[0],.95,p[2]-.76,1.14,.18,.86,0xdcedf0,0,6);
      m.box(p[0],.62,p[2]-.405,.22,.29,.033,0xffdd92,0,1);
    }
    for(let i=0;i<39;i++){
      const side=i%2?1:-1,x=side*(2.7+rnd()*.65),z=(rnd()-.48)*8,y=.38+rnd()*.64;
      for(let j=0;j<3;j++)m.tube([x,y*j*.25,z],[x,y*(.66+j*.22),z],y*(.42-j*.09),.016,j===2?0xa8c6cf:0x4d7b81,7,6);
    }
  }
  function gift(m,p,color,s=.24){
    const [x,y,z]=p;
    m.box(x,y,z,s,s*.92,s,color,0,9);
    m.box(x,y+s*.46,z,s*1.02,.026,s*.21,0xffe5ab,0,9);
    m.box(x,y+s*.47,z,s*.21,.026,s*1.02,0xffe5ab,0,9);
  }
  function select(i){
    if(run?.locked)return;
    lane=i;ctx.cue(304+i*98,.24,"wood",.62);
    ctx.ui("Rails set to "+names[i]+".",deliveries/order.length);
  }
  function dispatch(){
    if(run||deliveries===order.length)return;
    run={progress:0,locked:false,lane,return:false};
    warning=false;timer=.01;
    ctx.ui("Set the switch before the train reaches it.",deliveries/order.length);
    ctx.cue(420,.34,"wood",.67);
  }
  function tick(dt){
    if(!run)return;
    timer+=dt;
    run.progress=Math.min(1,run.progress+dt*(run.return?.77:.49));
    if(run.progress>=.38&&!run.locked){run.lane=lane;run.locked=true;}
    if(run.progress!==1)return;
    if(run.return){run=null;return;}
    if(run.lane===order[deliveries]){
      const p=ends[run.lane];
      glow[run.lane]++;
      deliveries++;
      ctx.sparkle(add(p,[0,.4,0]),colors[run.lane],13);
      ctx.cue(524+deliveries*42,.44);
      if(deliveries===order.length){run=null;ctx.finish("All gifts delivered!","Five parcels reached their matching stations.",[0,.67,-2]);return;}
      ctx.ui("Gift delivered. Match the next parcel.",deliveries/order.length);
    }else{
      warning=true;
      ctx.cue(165,.32,"wood",.6);
      ctx.ui("Wrong station. The gift is coming back.",deliveries/order.length);
    }
    run.progress=0;run.return=true;
  }
  function draw(m,t){
    ends.forEach((p,i)=>{
      for(let k=0;k<glow[i];k++)gift(m,add(p,[(k%3-1)*.32,.30,.14+Math.floor(k/3)*.30]),colors[i]);
      if(!run?.locked&&deliveries<order.length)
        ctx.mark("station"+i,names[i]+" station",add(p,[0,.70,-.10]),()=>select(i),{kind:"dot",symbol:i===lane?"✓":"↙"});
    });
    const set=run?.locked?run.lane:lane;
    m.tube(add(junction,[0,.13,0]),lerpPoint(add(junction,[0,.13,0]),add(ends[set],[0,.13,0]),.33),.033,.026,colors[set],7,1);
    const fraction=run?(run.return?1-run.progress:run.progress):deliveries===order.length?.86:0;
    const dest=ends[set],p=fraction<.38?lerpPoint(starts,junction,fraction/.38):lerpPoint(junction,dest,(fraction-.38)/.62);
    m.box(p[0],.315,p[2],.47,.25,.85,0x792f4c,0,9);
    m.box(p[0],.57,p[2]+.21,.40,.40,.37,0x427a7e,0,9);
    m.tube(add(p,[0,.36,-.40]),add(p,[0,.36,.18]),.19,.19,0xb24f61,16,9);
    m.tube(add(p,[0,.39,-.28]),add(p,[0,.69,-.28]),.064,.095,0x283744,9,4);
    m.sphere(add(p,[0,.37,-.43]),[.052,.052,.052],0xffdd7b,1,9,7);
    for(let side of [-1,1])for(let offset of [-.23,.24]){
      let center=add(p,[side*.25,.024,offset]);
      m.tube(center,add(center,[side*.043,0,0]),.13,.13,0x2c4655,10,4);
    }
    if(deliveries<order.length){
      const c=add(p,[0,.1,.76]);
      m.box(c[0],.21,c[2],.55,.15,.44,0xae8b76,0,5);
      gift(m,add(c,[0,.30,0]),colors[order[deliveries]],.35);
      if(!run)ctx.mark("send","Send "+names[order[deliveries]]+" gift",add(c,[0,.12,.54]),dispatch);
    }
    if(warning&&run){
      star(m,add(ends[set],[0,.68,.02]),.13,0xffab84,"xy",1);
    }
  }
  return {reset,setup,tick,draw};
}
