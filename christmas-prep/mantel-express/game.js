"use strict";

const GAME={
  title:"Santa's Sleigh Run",
  description:"Stock and light five village rooftops before Christmas Eve by steering through snowy valleys and timing supply drops.",
  presentation:"rail",finishDelay:1200,accent:"#ffd394",form:"ice",grade: 0x8eafff,
  palette: {sky: 0x252861, haze: 0x7a7ec4}, saturation: 1.26, exposure: 1.04,light:[-.48,.68,.64],
  ambient:[.43,.45,.57],key:[1.10,.91,.97],
  lampColor:[1.58,.75,.42],lamps:[[-3.4,4.2,2.2],[4,5.2,-2.5]]
};

function makeGame(ctx){
  const gifts=[
    {kind:"gift",color:0xe74d65,level:0,chimney:[.40,0,-5.72],tolerance:.65},
    {kind:"gift",color:0xa069cb,level:1,chimney:[.94,0,-21.82],tolerance:.48},
    {kind:"gift",color:0x4c70c2,level:2,chimney:[-.96,0,-36.52],tolerance:.39},
    {kind:"gift",color:0x39a783,level:3,chimney:[1.16,0,-51.74],tolerance:.41},
    {kind:"gift",color:0xe94665,level:4,chimney:[-1.25,0,-62.34],tolerance:.37}
  ];
  const low={x:-.66,y:1.22,z:-12.50,rx:.86,ry:.45};
  const high={x:.92,y:2.84,z:-12.50,rx:.83,ry:.58};
  const fork={kind:"fork",z:low.z,low,high};
  const hollow={x:-.74,y:1.49,z:-43.95,rx:.74,ry:.54};
  const crest={x:.87,y:3.19,z:-43.95,rx:.91,ry:.64};
  const farFork={kind:"fork",z:hollow.z,low:hollow,high:crest};
  const ridge={kind:"ridge",x:-.43,y:3.08,z:-28.65,rx:.87,ry:.62};
  const window={kind:"gust",x:.17,y:2.53,z:-57.13,rx:.74,ry:.64};
  const course=[gifts[0],fork,gifts[1],ridge,gifts[2],farFork,gifts[3],window,gifts[4]];
  const labels={
    gift:"Line up over the chimney. Tap to drop.",
    fork:"Choose the low arch or the windy high pass.",
    ridge:"Climb over the snowy ridge.",
    gust:"Read the swinging beacon. Fly through its opening."
  };
  let pos,goal,stage,delivered,misses,mode,route,previous,orbiting,viewAngle,orbitAngle,orbitHeight,viewHeight;
  let routeLedger;
  let elapsed,speed,bank,lateral,failAt,finale,parcel,deliveredAt,gustPhase,lastHint,routeCueUntil;
  const startZ=2.55;
  const active=()=>course[stage];
  const ratio=()=>delivered/gifts.length;
  const wind=(g,t)=>{
    if(!g.level)return 0;
    const stronger=g.level>=3?1.35:1;
    return stronger*(route==="high"?.34:.11)*Math.sin(t*(1.45+g.level*.10)+gustPhase+g.level*.61);
  };
  function tell(message){if(message===lastHint)return;lastHint=message;ctx.ui(message,ratio());}
  function reset(){
    pos=[0,1.12,startZ];goal=[0,1.12];stage=0;delivered=0;misses=0;mode="ready";route="";routeLedger=[];previous=null;orbiting=false;
    viewAngle=.22;orbitAngle=.22;viewHeight=2.58;orbitHeight=2.58;
    elapsed=0;speed=0;bank=0;lateral=0;failAt=0;finale=0;parcel=null;deliveredAt=new Map();gustPhase=Math.random()*TAU;lastHint="";routeCueUntil=0;
    ctx.stage(1,3,"Stock the first village");
    tell("Drag to fly. Stock five snowy roofs.");
  }
  function setup(m){
    // The moon and its wide halo stay above the valley, even in orbit view.
    const moon=[-6.9,13.7,-77.4];
    m.sphere(moon,[1.4,1.4,1.4],0xf2dbbd,1,26,15);
    m.oval(moon[0]+.25,moon[1]-.28,moon[2]+1.25,.29,.16,.19,0xbda8a6,.2,0,12);
    m.oval(moon[0]-.39,moon[1]+.26,moon[2]+1.23,.38,.13,.12,0xd1b9a8,.3,0,12);
    winterValley(m,gifts,[low,hollow]);
  }
  function begin(){
    if(mode==="ready"||mode==="retry"){
      mode="flight";tell(labels[active().kind]);ctx.cue(392,.26,"bell",.51);
    }
  }
  function orbit(){
    orbiting=!orbiting;previous=null;
    if(orbiting){
      orbitAngle=viewAngle;orbitHeight=viewHeight;tell("Drag to rotate the 3D view.");
    }else tell(mode==="ready"?"Drag to fly. Tap to stock a roof.":labels[active().kind]);
  }
  function gesture(phase,p){
    if(phase==="down"){previous={point:p,travel:0};return;}
    if(phase==="end"){
      const tap=previous&&previous.travel<4;
      previous=null;
      if(tap&&!orbiting&&mode==="flight")drop();
      return;
    }
    if(!previous||mode==="done")return;
    const dx=p[0]-previous.point[0],dy=p[1]-previous.point[1],d=Math.hypot(dx,dy);
    previous.point=p;previous.travel+=d;
    if(orbiting){orbitAngle-=dx*.0105;orbitHeight=clamp(orbitHeight+dy*.014,1.03,5.4);return;}
    if(d<.05||mode==="drop")return;
    if(previous.travel>=4)begin();
    goal[0]=clamp(goal[0]+dx*.016,-2.17,2.17);
    goal[1]=clamp(goal[1]-dy*.014,.43,3.22);
  }
  function camera(){
    const [x,y,z]=pos,theta=viewAngle,next=active();
    const nextX=next?.kind==="gift"?next.chimney[0]:next?.x||0;
    const lead=clamp((nextX-x)*.13,-.46,.46);
    const range=orbiting?5.68+Math.abs(Math.sin(theta))*3.85:5.87;
    if(mode==="done"){
      const spread=Math.min(1,finale*.40);
      return {eye:lerpPoint([x+range*Math.sin(theta),y+viewHeight,z+range*Math.cos(theta)],[x-6.2,y+7.8,z-3.8],spread),
        at:lerpPoint([x,y+.34,z-1.38],[x,1.45,z+.68],spread),fov:lerp(.84,.90,spread)};
    }
    const focus=orbiting?[x,y+.58,z-.62]:[x+lead,y+.34,z-1.38];
    return {
      eye:[x+range*Math.sin(theta),y+viewHeight,z+range*Math.cos(theta)],
      at:focus,
      fov:orbiting?.79:.84
    };
  }
  function fail(message){
    misses++;previous=null;failAt=.77;mode="retry";speed=0;parcel=null;
    const target=active();
    const z=target.kind==="gift"?target.chimney[2]:target.z;
    const previousGate=stage===0?startZ:course[stage-1].kind==="gift"?course[stage-1].chimney[2]-.9:course[stage-1].z-.79;
    pos[2]=Math.min(previousGate,z+5.50);
    ctx.cue(139,.33,"wood",.59);
    tell(message);
  }
  function advance(g){
    stage++;
    const point=g.kind==="gift"?g.chimney:[pos[0],pos[1]+.7,pos[2]];
    if(g.kind==="gift"){
      delivered++;deliveredAt.set(g,elapsed);
      if(delivered===2)ctx.stage(2,3,"Cross the snowy ridge");
      if(delivered===3)ctx.stage(3,3,"Fly the windy valley");
      ctx.cue(151+delivered*18,.26,"paper",.77);
      ctx.cue(490+delivered*55,.61,"bell",.68,.072);
      ctx.cue(735+delivered*82,.45,"bell",.38,.20);
      ctx.sparkle(point,0xffd098,24);
    }else{
      ctx.cue(g.kind==="fork"?414:472,.45);
      ctx.sparkle(point,0xa9e6e2,15);
    }
    if(stage===course.length){
      mode="done";previous=null;
      const path=routeLedger.map(side=>side==="high"?"High pass":"Sheltered arch").join(" / ");
      const score=path+" · five rooftops stocked"+(misses?" · "+misses+(misses===1?" retry.":" retries."):" in one flight.");
      ctx.finish("Ready for Christmas Eve!",score,add(pos,[0,1.08,0]));return;
    }
    mode="flight";
    if(g.kind==="fork")routeCueUntil=elapsed+1.55;
    tell(g.kind==="fork"?(route==="high"?"High pass. Compensate for the crosswind.":"Sheltered arch. The next roof is uphill."):labels[active().kind]);
  }
  function trajectory(g){
    const start=[pos[0],pos[1]+.63,pos[2]-.22];
    const height=start[1]-g.chimney[1],fall=Math.sqrt(Math.max(.011,height)/2.26);
    const vx=clamp(lateral*.22,-.73,.73),vz=-Math.max(.44,speed)*.87;
    const drift=wind(g,elapsed);
    const p=f=>[start[0]+vx*f+drift*f*f,start[1]-2.26*f*f,start[2]+vz*f];
    const end=p(fall),close=pos[2]-g.chimney[2]<3.65;
    const accurate=height>.022&&Math.hypot((end[0]-g.chimney[0])*.94,(end[2]-g.chimney[2])*.89)<g.tolerance;
    return {start,fall,end,p,accurate,close,height,drift};
  }
  function drop(){
    const g=active();
    if(!g||g.kind!=="gift"||mode!=="flight")return;
    const arc=trajectory(g);
    if(!arc.close){tell("Get nearer the chimney before dropping.");return;}
    if(arc.height<.015){tell("Climb above the chimney mouth.");return;}
    parcel={...arc,g,age:0};mode="drop";
    ctx.cue(454,.42,"paper",.58);
    tell("Gift away…");
  }
  function gateFit(g){
    return ((pos[0]-g.x)/g.rx)**2+((pos[1]+.66-g.y)/g.ry)**2<=1;
  }
  function opening(g){
    return g.kind==="gust"?{...g,x:g.x+.43*Math.sin(elapsed*.95+gustPhase),y:g.y+.25*Math.cos(elapsed*1.19+gustPhase)}:g;
  }
  function routeGate(g){
    if(g.kind==="fork"){
      if(gateFit(g.low)){route="low";routeLedger.push(route);advance(g);}
      else if(gateFit(g.high)){route="high";routeLedger.push(route);advance(g);}
      else fail("Missed the fork. Fly under the arch or climb to the side beacon.");
    }else if(gateFit(opening(g)))advance(g);
    else if(g.kind==="gust")fail("Missed the swinging opening. Steer through the gold ring.");
    else fail(pos[1]+.66<g.y?"The ridge is high. Drag up to clear it.":"Aim through the ridge beacon.");
  }
  function tick(dt){
    elapsed+=dt;
    const intended=orbiting?orbitAngle:mode==="done"?.95+Math.sin(finale*.42)*.45:.22;
    viewAngle=lerp(viewAngle,intended,Math.min(1,dt*5.1));
    viewHeight=lerp(viewHeight,orbiting?orbitHeight:2.58,Math.min(1,dt*5.3));
    failAt=Math.max(0,failAt-dt);
    if(mode==="done"){finale+=dt;return;}
    if(orbiting)return;
    const old=pos[0];
    const tilt=clamp((goal[0]-old)*.27,-.24,.24);
    bank=lerp(bank,-tilt,Math.min(1,dt*5.9));
    pos[0]=lerp(old,goal[0],Math.min(1,dt*5.57));
    lateral=lerp(lateral,(pos[0]-old)/Math.max(.005,dt),Math.min(1,dt*7));
    pos[1]=lerp(pos[1],goal[1],Math.min(1,dt*5.77));
    if(mode==="drop"){
      parcel.age+=dt;
      if(parcel.age>=parcel.fall){
        const {g,accurate,end}=parcel;
        ctx.sparkle(end,accurate?0xffc281:0xbad9ea,accurate?19:9);
        if(accurate){parcel=null;advance(g);}
        else fail("Missed the chimney. Drag to retry, then drop on gold.");
      }
      return;
    }
    if(mode!=="flight")return;
    const target=active();
    const distance=target.kind==="gift"?pos[2]-target.chimney[2]:Infinity;
    const desired=distance<3.28?(stage===0?.76:target.level>=3?.90:1.05):route==="high"?2.82:2.22;
    speed=lerp(speed,desired,Math.min(1,dt*3));
    pos[2]-=speed*dt;
    if(target.kind==="gift"){
      if(distance<-.85){fail("Passed the roof. Drag to retry.");return;}
      const aim=trajectory(target);
      const message=aim.close?(aim.height<.025?"Climb above the chimney mouth.":aim.accurate?"Gold aim ring. Drop now.":route==="high"?"Watch the wind shift the aim ring.":"Steer the aim ring onto the chimney."):labels.gift;
      if(elapsed>=routeCueUntil)tell(message);
    }else if(pos[2]<=target.z)routeGate(target);
  }
  function halo(m,g,t,color,activeRing=true){
    let previous;
    for(let i=0;i<=32;i++){
      const a=i*TAU/32;
      const p=[g.x+g.rx*Math.cos(a),g.y+g.ry*Math.sin(a),g.z];
      if(previous)m.tube(previous,p,activeRing?.021:.011,activeRing?.022:.010,color,6,activeRing?1:4);
      previous=p;
      if(activeRing&&i<32&&i%4===0){
        const r=.020+.010*Math.sin(t*6+i);
        m.gem(...p,r,r*1.35,r,color,4,a,1);
      }
    }
  }
  function drawSky(m,t){
    const rand=seeded(194);
    for(let i=0;i<55;i++){
      const x=(rand()-.5)*16+pos[0],z=pos[2]+8-rand()*34,h=(rand()*7.4-t*(.28+rand()*.43))%7.4;
      const y=(h<0?h+7.4:h)+.18,k=.008+rand()*.021;
      m.gem(x+.22*Math.sin(t*.85+i),y,z,k,k*1.37,k,0xb2cde7,4,i,1);
    }
    for(let i=0;i<42;i++){
      const x=(rand()-.5)*28,z=-85+rand()*23,y=4.3+rand()*15,k=.014+rand()*.025;
      if(Math.sin(t*.68+i)>.94)continue;
      m.gem(x,y,z,k,k*1.5,k,0xd5dff5,4,i,1);
    }
    for(let i=0;i<19;i++){
      const x=-10+i*1.05,b=x+1.05;
      const curve=a=>[a,8.8+Math.sin(a*.33+t*.24)*1.72,-69+Math.sin(a*.29)*3.2];
      const a=curve(x),q=curve(b);
      m.quad(a,q,add(q,[0,.64+.65*Math.sin(i*.45+t*.15),-.1]),add(a,[0,.64+.65*Math.sin((i-1)*.45+t*.15),-.1]),i%3?0x245e73:0x327781,9);
    }
  }
  function draw(m,t){
    drawSky(m,t);
    if(!orbiting&&(mode==="ready"||mode==="retry")){
      const a=add(pos,[-.62,1.86,.59]),b=add(pos,[.62,1.86,.59]);
      gestureCue(m,a,b,t,0xffd889);
      for(const side of [-1,1]){
        const p=side<0?a:b;
        for(const d of [-1,1])m.tube(p,add(p,[-side*.19,d*.12,0]),.027,.023,0xffdf96,8,1);
      }
    }
    const target=active();
    if(target?.kind==="fork"){
      const {low,high}=target;
      halo(m,low,t,failAt?0xf28c9b:0x93dbd5,true);
      halo(m,high,t,0xffc180,true);
      star(m,[high.x,high.y+high.ry+.23,high.z],.115,0xf7c58b,"xy",1);
    }
    if(target?.kind==="ridge")halo(m,target,t,failAt?0xf28c9b:0x9ad9e3,true);
    if(target?.kind==="gust"){
      const gap=opening(target);
      halo(m,gap,t,failAt?0xf17f90:0xf9bf61,true);
      for(const side of [-1,1]){
        const end=[gap.x+side*gap.rx,gap.y,gap.z];
        m.tube([side*2.57,gap.y+.66,gap.z],end,.036,.033,0x546b95,10,4);
      }
      ctx.mark("flight-window","Swinging opening",[gap.x,gap.y,gap.z],()=>{},{kind:"trace"});
    }
    if(target?.kind==="gift"){
      const p=target.chimney;
      ring(m,add(p,[0,.025,0]),target.tolerance*.66,0xffcb88,"xz",.015,1,20);
      star(m,add(p,[0,.43,0]),.137,0xffd08d,"xy",1);
      if(mode==="flight"){
        const aim=trajectory(target);
        if(aim.close&&aim.height>.022){
          const tint=aim.accurate?0xffd191:0xa2cee8;
          if(target.level>0&&Math.abs(aim.drift)>.075){
            const direction=Math.sign(aim.drift),spread=Math.abs(aim.drift);
            for(let i=0;i<5;i++){
              const phase=(elapsed*(.66+spread)+i*.229)%1;
              const x=p[0]+direction*(phase-.5)*1.78,y=p[1]+.21+i*.13,z=p[2]-.18+i*.09;
              m.tube([x,y,z],[x+direction*(.08+spread*.21),y,z],.010,.002,0xaacbe1,5,1);
            }
          }
          const z=clamp(aim.end[2],p[2]-1.32,p[2]+1.42);
          ring(m,[aim.end[0],p[1]+.023,z],.25,tint,"xz",.016,1,22);
          for(let i=1;i<=4;i++)m.gem(...aim.p(aim.fall*i/5),.019,.033,.019,tint,4,0,1);
          ctx.mark("drop","Drop gift",add(p,[.25,.42,.33]),drop,{kind:aim.accurate?"active":"label"});
        }
      }
    }
    gifts.forEach((g,i)=>{
      const p=g.chimney;
      // The roof has a staging basket, then a visibly lit store of presents.
      m.tube(add(p,[0,-.13,0]),add(p,[0,.008,0]),.31,.40,0x9b7154,18,5);
      ring(m,add(p,[0,.018,0]),.397,0xb79a73,"xz",.018,4,23);
      if(!deliveredAt.has(g))return;
      const age=elapsed-deliveredAt.get(g), cover=Math.min(1,age*3);
      const pop=Math.max(0,1-age*1.8);
      if(!reduced&&pop){
        const rim=.36+(1-pop)*.83;
        ring(m,add(p,[0,.066,.01]),rim,0xffd08e,"xz",.019*pop,1,24);
        for(let spark=0;spark<11;spark++){
          const a=spark*TAU/11+t*.28;
          const q=add(p,[rim*Math.cos(a),.10+.8*Math.sin((1-pop)*Math.PI)*(spark%3+1)/3,rim*Math.sin(a)]);
          const size=.027*pop+.014;
          m.gem(...q,size,size*1.49,size,spark%4?0xf8d8a0:0xaedcd6,5,a,1);
        }
      }
      ctx.light(add(p,[0,.25,.18]),0xffb572,.60+1.85*pop);
      for(let k=0;k<3;k++){
        const a=k*TAU/3;
        wrappedGift(m,add(p,[Math.cos(a)*.21,.083,Math.sin(a)*.20]),(.16+.018*k)*Math.max(.3,cover+.31*Math.sin(cover*Math.PI)),
          [g.color,0xe6a161,0x72bd9e][k],a);
      }
      const [x,y,z]=p;
      for(let k=0;k<7;k++){
        if(age<.32+k*.085)continue;
        const gx=g.yard[0]+(k-3)*.16,gy=g.yard[1]+.60-.08*Math.sin(k*.61),gz=g.yard[2];
        m.sphere([gx,gy,gz],[.034,.043,.033],k%3?0xffcf8d:0x92e9d3,1,8,7);
      }
      for(let k=0;k<9;k++){
        if(age<k*.070)continue;
        const dx=(k-4)*.17;
        m.sphere([x+dx,y-.18+.08*Math.sin(k*.7),z+.22],[.021,.025,.021],k%3===0?0x88eada:0xffcb78,1,8,5);
      }
      m.sphere(add(p,[0,.067,0]),[.078,.119,.078],0xffbf86,1,12,8);
      for(let k=0;k<8;k++){
        const a=k*TAU/8+t*.82;
        const v=add(p,[.26*Math.sin(a),.22+(k*.201+t*.34)%1.17,.24*Math.cos(a)]);
        m.gem(...v,.022,.057,.022,i%2?0xffc28c:0xffd89b,4,a,1);
      }
    });
    if(parcel){
      const here=parcel.p(parcel.age);
      for(let j=1;j<=5;j++){
        const ago=parcel.age-j*.031;
        if(ago<0)continue;
        const q=parcel.p(ago),r=.017+(6-j)*.0034;
        m.gem(...q,r,r*1.43,r,0xffc77e,4,j*.28,1);
      }
      wrappedGift(m,here,.29,parcel.g.color,t*3);
    }
    if(mode==="flight"&&!reduced){
      for(let i=0;i<16;i++){
        const a=(t*(.92+.15*speed)+i*.0625)%1;
        const side=i%2?1:-1,x=pos[0]+side*(.38+a*.91+.13*Math.sin(i*4))+.25*bank*a;
        const y=pos[1]-.17+.18*Math.sin(a*Math.PI),z=pos[2]+.79+speed*a*1.4;
        const r=(1-a)*.027+.008;
        m.gem(x,y,z,r,r*.64,r*1.30,0xb7ccec,4,i*1.28,1);
      }
    }
    sleighModel(m,[pos[0],pos[1]+.046*Math.sin(t*3.8),pos[2]],t,bank);
    if(mode!=="done")ctx.control("orbit",orbiting?"Back to flight":"Orbit view",orbit,{kind:orbiting?"active":"label"});
    else for(let i=0;i<23;i++){
      const a=i*TAU/23+t*.57,r=.94+(i%6)*.18;
      m.gem(pos[0]+r*Math.cos(a),pos[1]+.51+(i*.21+t*.44)%1.69,pos[2]+r*Math.sin(a),.024,.060,.026,i%3?0xffc894:0xa0ebd3,4,a,1);
    }
  }
  return {reset,setup,draw,tick,gesture,camera};
}
