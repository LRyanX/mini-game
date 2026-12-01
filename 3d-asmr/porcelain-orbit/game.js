"use strict";
const GAME={
  title:"Porcelain Orbit",description:"Send a glass marble through porcelain chutes to the singing catch cups.",
  accent:"#b9edff",grade:0x415a80,palette:{sky:0x152337,haze:0x6c77a3},
  saturation:1.23,exposure:1.16,light:[-.44,.71,.48],ambient:[.52,.57,.69],key:[1.04,1.03,1.21],
  camera:{eye:[1.49,4.22,13.7],at:[-.07,3.37,0],fov:.75},finishStyle:"quiet",
  foley:{marble:{gain:.58,lowpass:5300},roll:{gain:.55,lowpass:2600},rim:{gain:.46,lowpass:4550}}
};
function makeGame(ctx){
  const drop=[0,6.00,.40],fork=[0,4.65,.40];
  const branches=[[-1.18,2.94,.90],[1.18,2.94,-.61]];
  const cups=[[-2.01,1.37,1.23],[-.70,1.13,.88],[.70,1.13,-.30],[2.01,1.37,-.80]];
  const tones=[0x7edcdb,0xffbe8f,0xb0b2f7,0xf3a9d1],sockets=["Aqua","Amber","Lilac","Rose"];
  let solved,plan,gates,ball,section,hits,wrong,done,runs=0,clock,shake,blocked;
  const stage=()=>Math.min(2,Math.floor(solved/2));
  const target=()=>plan[solved];
  const score=()=>solved/plan.length;
  const open=()=>stage()<2||Math.cos(clock*2.55)>.02;
  const apex=(a,b,f)=>[lerp(a[0],b[0],f),lerp(a[1],b[1],Math.pow(f,.77)),lerp(a[2],b[2],f)];
  const direction=(i)=>i===0?"Left":"Right";
  function reset(){
    plan=runs++%2?[2,0,3,1,0,2]:[0,3,1,2,3,0];solved=0;gates=[1,1,0];ball=null;section=null;hits=[0,0,0,0];wrong=null;done=false;clock=0;shake=0;blocked=0;
    ctx.stage(1,3,"Route marble to the lit cup");
    ctx.ui("Turn the ceramic gates, then release the marble.",0);
  }
  function route(a,b,seconds,end){section={a,b,age:0,seconds,end};}
  function clickGate(i){
    if(done)return;
    gates[i]=1-gates[i];
    ctx.foley("marble",{amount:.44,pan:i===0?0:branches[i-1][0]*.36,rate:.88+i*.1});
  }
  function landed(i){
    ctx.stopTexture("roll");
    const p=cups[i],correct=i===target();
    ctx.foley("rim",{amount:correct?.72:.43,pan:p[0]*.37,rate:correct?.80+i*.13:.56});
    ball=null;
    if(!correct){wrong={i,age:1.30};ctx.ui("Wrong cup. Turn the gate above the missed branch.",score());return;}
    hits[i]++;solved++;shake=.78;
    if(solved===plan.length){done=true;ctx.finish("Orbit complete!","Six marbles chimed in their porcelain cups.",p);return;}
    ctx.stage(stage()+1,3,stage()===0?"Route the next cup":stage()===1?"Cross between the deep rails":"Switch the timed gate");
    ctx.ui(stage()===2?"Release when the top gate chimes, or turn it while the marble rolls.":"Read both gates before releasing the next marble.",score());
  }
  function middle(side){
    const destination=side*2+gates[side+1];
    route(branches[side],cups[destination],.74,()=>landed(destination));
    ctx.foley("marble",{amount:.35,pan:branches[side][0]*.4,rate:.90+side*.2});
  }
  function top(){
    const side=gates[0];route(fork,branches[side],.68,()=>middle(side));
    ctx.foley("marble",{amount:.36,pan:side?.35:-.35,rate:1.0});
  }
  function release(){
    if(ball||done)return;
    if(!open()){
      blocked=.51;ctx.foley("marble",{amount:.31,pan:0,rate:.54});
      ctx.ui("The white timing slit is closed. Release on the gold pulse.",score());return;
    }
    ball=[...drop];wrong=null;route(drop,fork,stage()===2?.96:.60,top);
    ctx.foley("marble",{amount:.44,pan:0,rate:.97});
  }
  function track(m,a,b,tint,width=.036,mat=9){
    const q=unit([b[2]-a[2],0,a[0]-b[0]]);
    for(const side of [-1,1]){
      const offset=scale(q,side*.10);
      for(let k=0;k<7;k++){
        const p=add(apex(a,b,k/7),offset),r=add(apex(a,b,(k+1)/7),offset);
        m.tube(p,r,width,width,tint,7,mat);
      }
    }
  }
  function setup(m){
    m.box(0,3.44,-2.65,8.8,7.7,.42,0x2b435e,0,8);
    m.box(0,-.25,.3,9,.49,8.4,0x385475,0,9);
    ring(m,[0,4.34,-2.39],2.62,0x587a94,"xy",.039,9,78);
    ring(m,[0,4.34,-2.35],2.72,0x7998b1,"xy",.017,4,78);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      m.gem(2.43*Math.cos(a),4.34+2.43*Math.sin(a),-2.34,.052,.09,.038,i%3?0x809abe:0x9edfeb,6,a,4);
    }
    track(m,drop,fork,0xc0dbeb,.041);
    for(let i=0;i<2;i++){
      track(m,fork,branches[i],i?0x91a5d5:0xa8d3dc,.048);
      m.tube(add(branches[i],[0,-2.78,-.22]),add(branches[i],[0,.07,-.22]),.091,.071,0x596d96,14,9);
      for(let j=0;j<2;j++)track(m,branches[i],cups[i*2+j],tones[i*2+j],.041);
    }
    for(let i=0;i<4;i++){
      const [x,y,z]=cups[i];
      m.tube([x,.04,z],[x,y-.29,z],.16,.13,0x607ea6,18,9);
      m.tube([x,y-.34,z],[x,y-.05,z],.16,.32,tones[i],28,9);
      ring(m,[x,y-.032,z],.287,0xd5e6f2,"xz",.035,9,32);
    }
    m.tube(add(drop,[0,.14,0]),add(drop,[0,.68,0]),.27,.34,0x8b98b8,22,9);
  }
  function gate(m,p,i,later){
    const p2=later(),q=lerpPoint(p,p2,.22);
    m.gem(...p,.17,.23,.14,0xe5e9f0,8,0,9);
    m.tube(p,q,.084,.047,0xe3c99f,12,4);
    ctx.mark("gate"+i,(i===0?"Top gate":direction(i-1)+" gate")+" points "+direction(gates[i]),add(p,[0,.12,.29]),()=>clickGate(i),{kind:"dot",symbol:gates[i]?"↘":"↙"});
  }
  function tick(dt){
    clock+=dt;blocked=Math.max(0,blocked-dt);
    if(wrong&&(wrong.age-=dt)<=0)wrong=null;
    shake=Math.max(0,shake-dt);
    if(!section)return;
    const seg=section;seg.age+=dt;
    const f=Math.min(1,seg.age/seg.seconds);ball=apex(seg.a,seg.b,f);
    ctx.texture("roll",{amount:.28+f*.22,pan:ball[0]*.33,rate:.69+f*.24,offset:.27+f*.18});
    if(f>=1){section=null;seg.end();}
  }
  function draw(m,t){
    hits.forEach((n,i)=>{
      const p=cups[i],focus=i===target()&&!done,failed=wrong?.i===i;
      if(focus||failed){
        const tint=failed?0xff8d78:tones[i];
        ring(m,add(p,[0,.035,0]),.31+.045*Math.sin(t*4),tint,"xz",.025,1,31);
        ctx.light(p,tint,failed?.42:.67);
      }
      for(let k=0;k<n;k++)m.sphere(add(p,[(k%2-.5)*.14,.045+Math.floor(k/2)*.09,.03]),[.075,.075,.075],tones[i],9,14,9);
      if(focus)ctx.mark("goal","Target cup "+sockets[i],add(p,[0,.06,0]),()=>{},{kind:"trace"});
    });
    if(done){ctx.light(cups[plan.at(-1)],0xffe1b6,shake*.75);return;}
    gate(m,fork,0,()=>branches[gates[0]]);
    for(let i=0;i<2;i++)gate(m,branches[i],i+1,()=>cups[i*2+gates[i+1]]);
    const point=ball||drop;
    m.sphere(add(point,[0,.075,0]),[.123,.122,.123],0xf1d5ee,9,19,12);
    m.sphere(add(point,[-.038,.128,.077]),[.026,.026,.018],0xfff3dd,1,10,6);
    if(!ball){
      if(stage()===2){
        const latch=add(drop,[0,.21,.24]);
        ring(m,latch,.25,blocked?0xff917d:open()?0xffdda3:0xa1abc7,"xy",.022,1,27);
        m.box(latch[0],latch[1]-.065,latch[2],open()?.107:.33,.078,.063,open()?0xefbc74:0x8e97be,0,9);
      }
      ctx.mark("release","Release marble",add(drop,[0,.28,.23]),release,{kind:"dot",symbol:stage()===2?(open()?"✦":"‖"):"↓"});
      if(solved===0)gestureCue(m,drop,fork,t,0xd0e7f9);
    }
  }
  return {reset,setup,draw,tick};
}
