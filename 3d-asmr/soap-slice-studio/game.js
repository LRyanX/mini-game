"use strict";
const GAME={
  title:"Soap Slice Studio",description:"Use a wire press to slice a layered soap loaf.",
  accent:"#ffce98",grade:0xd78783,palette:{sky:0x325e63,haze:0xc8baa5},
  saturation:1.28,exposure:1.16,light:[-.59,.68,.46],ambient:[.54,.63,.58],key:[1.15,1.04,.86],
  camera:{eye:[1.67,3.92,9.3],at:[0,2.64,.09],fov:.66},finishStyle:"quiet",
  foley:{wax:{gain:.57,lowpass:3300},slice:{gain:.47,lowpass:4750},crumb:{gain:.38,lowpass:6300}}
};
function makeGame(ctx){
  const colors=[0xf4b98e,0xe98278,0xfad8ad,0xe09b99];
  const total=8;
  let cut,depth,feed,camber,travel,grip,error,slices,done,runs=0,mirror;
  const stage=()=>Math.min(2,Math.floor((cut+1)/3));
  const thick=()=>stage()===2&&(cut%2===1);
  const enoughFeed=()=>stage()!==2||feed===Number(thick());
  const progress=()=>cut/total;
  const billet=()=>[0,2.84,.68+depth+camber*.16];
  function reset(){
    cut=0;depth=0;feed=0;camber=0;travel=0;grip=false;error=0;slices=[];done=false;mirror=runs++%2?-1:1;
    ctx.stage(1,3,"Pull the wire down");ctx.ui("Pull the brass handle down through the soap.",0);
  }
  function track(){
    const [,,z]=billet(),slant=stage()===0?0:mirror*(cut%2?1:-1)*.52;
    return [[-slant,3.76,z+.48],[slant,2.16,z+.37]];
  }
  function retry(){
    error=.94;grip=false;travel=0;ctx.stopTexture("wax");
    ctx.foley("crumb",{amount:.27,pan:camber*.2,rate:.68});
    ctx.ui(enoughFeed()?"Pull from the handle along the guide rails.":"Match the feed lever to the collar marks first.",progress());
  }
  function separate(p){
    slices.push({p,age:0,width:thick()?.25:.13,color:colors[cut%4]});
    ctx.stopTexture("wax");ctx.foley("slice",{amount:.64,pan:p[0]*.4,rate:.77+stage()*.13});
    ctx.foley("crumb",{amount:.37,pan:-.18,rate:.91,delay:.16});
    cut++;grip=false;travel=0;depth=(cut%3)*.085;
    if(cut===total){done=true;ctx.finish("Soap sliced!","Eight slices stacked in the press tray.",[0,.71,1.35]);return;}
    if(cut===2||cut===5)ctx.stage(stage()+1,3,cut===2?"Follow the angled wire":"Match the feed thickness");
    ctx.ui(stage()===2?"Match one or two marks on the feed collar, then pull.":"Follow the wire guide down.",progress());
  }
  function gesture(phase,p,project){
    if(done)return;
    const [from,to]=track(),[a,b]=[project(from),project(to)],dx=b[0]-a[0],dy=b[1]-a[1];
    const f=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1);
    const off=Math.hypot(p[0]-a[0]-f*dx,p[1]-a[1]-f*dy);
    if(phase==="end"){if(grip)retry();return;}
    if(phase==="down"){
      if(f<.2&&off<39){if(enoughFeed()){grip=true;travel=0;error=0;}else retry();}
      return;
    }
    if(!grip)return;
    if(off>[44,35,27][stage()]||f+.18<travel){retry();return;}
    if(f<=travel)return;
    const delta=f-travel;travel=f;
    if(f>.2&&f<.88)ctx.texture("wax",{amount:Math.min(.68,.26+delta*2),pan:(from[0]+dx*.001*f)*.45,rate:.73+f*.19,offset:f*.55});
    if(f>.95)separate([0,2.7,billet()[2]+.30]);
  }
  function setup(m){
    m.box(0,2.81,-1.2,9,7,.4,0x486b66,0,8);
    for(let i=-6;i<=6;i++)m.box(i*.64,2.55,-.965,.019,6.0,.022,0x6b8a7f,0,4);
    m.box(0,-.18,.6,9,.36,8,0x6a7975,0,8);
    for(const x of [-1.32,1.32]){
      m.box(x,2.12,-.04,.25,4.24,.88,0xbb8659,0,4);
      m.tube([x,.58,1.02],[x,4.39,1.02],.047,.047,0xdaba81,12,4);
      m.box(x,1.30,.50,.26,.18,1.52,0x215c57,0,9);
    }
    m.box(0,4.22,.14,2.86,.43,1.02,0x26746b,0,9);
    m.box(0,2.38,.31,2.75,.43,1.65,0x397266,0,9);
    m.box(0,.49,1.48,2.56,.14,1.52,0xe8b489,0,9);
    for(const x of [-1.23,1.23])m.box(x,.60,1.48,.099,.20,1.52,0xcc946d,0,4);
    m.gem(-1.76,3.91,-.57,.25,.29,.18,0xffd890,5,0,1);
    m.gem(1.76,3.91,-.57,.25,.29,.18,0xffd890,5,0,1);
    for(let i=0;i<18;i++){
      const a=i*TAU/18;
      m.sphere([1.02*Math.cos(a),3.27+1.02*Math.sin(a),-.94],[.023,.023,.018],0x90aca0,4,8,5);
    }
  }
  function draw(m,t,dt){
    error=Math.max(0,error-dt);
    if(!done){
      camber=lerp(camber,feed,Math.min(1,dt*7));
      const p=billet(), [from,to]=track(),blade=lerpPoint(from,to,grip?travel:.065+Math.sin(t*2.7)*.012);
      const bar=1.03;
      for(let i=0;i<4;i++)m.box(0,p[1]-.31+i*.205,p[2],1.78,.21,.74,colors[i],0,10);
      m.box(0,p[1]+.414,p[2],1.76,.052,.73,0xffcf99,0,9);
      m.tube(add(blade,[-bar,-.187,-.13]),add(blade,[bar,-.187,-.13]),.026,.026,error?0xef775d:0xffe3ae,10,1);
      m.tube(add(blade,[-.32,0,0]),add(blade,[.32,0,0]),.106,.106,0xc59550,15,4);
      m.tube(add(blade,[0,-.14,-.16]),blade,.075,.085,0x7e5548,11,4);
      m.tube(from,to,.021,.021,enoughFeed()?0xffd29a:0xe7a198,7,1);
      if(!grip&&(cut===0||error>0))gestureCue(m,from,to,t,0xffd9a2);
      if(stage()===2){
        const lever=[.99,3.10+camber*.24,1.18],plate=[1.06,3.71,1.24];
        m.tube([1.32,2.82,.94],lever,.040,.055,0xd4b07a,10,4);
        m.sphere(lever,[.092,.104,.083],enoughFeed()?0x80e3b6:0xffa96f,enoughFeed()?1:9,15,10);
        m.box(...plate,.46,.21,.06,0x384d49,0,9);
        for(let i=0;i<(thick()?2:1);i++)m.box(plate[0]-.084+i*.13,plate[1],plate[2]+.046,.054,.12,.018,0xffdd97,0,1);
        ctx.mark("feed","Feed carriage",lever,()=>{feed=1-feed;ctx.foley("crumb",{amount:.34,pan:-.38,rate:1.19});},{kind:"dot",symbol:feed?"Ⅱ":"Ⅰ"});
        ctx.mark("thickness","Required feed "+(thick()?"thick":"thin"),plate,()=>{},{kind:"trace"});
      }
      ctx.mark("blade-start","Blade stroke start",from,()=>{},{kind:"trace"});
      ctx.mark("blade-end","Blade stroke end",to,()=>{},{kind:"trace"});
    }
    slices.forEach((piece,i)=>{
      piece.age+=dt;
      const f=Math.min(1,piece.age*1.65),landing=[(i%2-.5)*1.09,.64+Math.floor(i/2)*.079,1.53+.14*Math.sin(i*2)];
      const p=lerpPoint(piece.p,landing,f*f);
      m.box(...p,.87,piece.width,.40,piece.color,(i%2-.5)*.23,10,-Math.PI*.39*(1-f));
    });
    if(slices.length&&slices.at(-1).age<.4)ctx.light(slices.at(-1).p,0xffbc92,.33);
  }
  return {reset,setup,draw,gesture};
}
