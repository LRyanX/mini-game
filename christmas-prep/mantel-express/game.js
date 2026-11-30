const GAME={
  title:"Mantel Express",description:"Route a Christmas train through a tunnel, over an alpine ramp and aboard a vertical rail lift.",
  presentation:"rail",backdrop:"alpine-night.jpg",accent:"#ffcc8a",form:"ice",grade:0x97b5ef,
  palette:{sky:0x111631,haze:0x263e59},light:[-.52,.68,.46],ambient:[.43,.50,.63],key:[.9,.95,1.07],
  lampColor:[1.45,.68,.33],lamps:[[-2.5,2.7,-1.8],[2.3,4.1,-2.5]],
  camera:{eye:[1.38,8.90,12.25],at:[0,1.02,.04],fov:.71}
};
function makeGame(ctx){
  const colors=[0xf8a866,0x75d8b4,0xd8a8f7],names=["Amber","Mint","Plum"];
  const depot=[.03,.26,3.94],fork=[.03,.35,2.10],upperSwitch=[.65,.46,.85];
  const ends=[[-1.88,.20,-2.54],[-.40,1.93,-3.93],[1.93,1.21,-2.86]];
  const baseRoad=[depot,[.02,.29,3.12],fork];
  const valley=[fork,[-1.06,.25,1.39],[-1.56,.22,.23],[-1.22,.20,-.72],[-.66,.20,-1.72],ends[0]];
  const incline=[fork,[.44,.40,1.57],upperSwitch];
  const ridge=[upperSwitch,[1.04,.54,.08],[1.71,.81,-.67],[1.96,1.08,-1.62],ends[2]];
  const liftNear=[-.39,.40,.02],liftCenter=[-.39,.40,-.47],liftFar=[-.39,.40,-.95];
  const liftRise=1.53;
  const raisedFar=add(liftFar,[0,liftRise,0]);
  const branch=[upperSwitch,[.03,.43,.43],liftNear];
  const highRoad=[raisedFar,[-.41,1.94,-1.70],[-.54,1.94,-2.83],ends[1]];
  const lineA=[-1.00,.10,2.18],lineB=[1.52,.52,1.19],crank=[.31,.71,-.63];
  const signalP=[-1.40,.68,.90];
  const cargoPlan=[[0,2,1,0,1,2],[2,0,1,2,0,1]];
  let order,delivered,settingA,settingB,car,mode,clock,lift,raised,delays,failed,stage,message,flash,finale,reward,lockA,lockB;
  const cycle=6.65;
  const levelUp=()=>lift>=.994,levelLow=()=>lift<=.006;
  const phase=()=>((clock+2.7)%cycle);
  const crossing=()=>delivered>=2&&phase()>.95&&phase()<2.59;
  const current=()=>order[delivered];
  function emit(messageText){message=messageText;ctx.ui(messageText,delivered/order.length);}
  function reset(){
    order=cargoPlan[Math.floor(Math.random()*cargoPlan.length)];delivered=0;settingA=0;settingB=0;car=null;mode="load";clock=0;
    lift=0;raised=false;delays=0;failed=false;stage=0;message="";flash=0;finale=0;reward=[0,0,0];lockA=false;lockB=false;
    emit("Match the gift to its station. Set the switches.");
  }
  function rail(m,path,bedding=true,color=0xb5bbc6){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],d=sub(b,a),flat=Math.hypot(d[0],d[2]),u=[d[2]/flat,0,-d[0]/flat];
      if(bedding)for(let k=0;k<Math.ceil(flat/.21);k++){
        const p=lerpPoint(a,b,(k+.3)/Math.ceil(flat/.21));
        m.box(p[0],p[1]-.072,p[2],.56,.075,.12,0x56414b,Math.atan2(d[0],d[2]),5);
      }
      for(const s of [-1,1]){
        const shift=add(scale(u,s*.151),[0,-.019,0]);
        m.tube(add(a,shift),add(b,shift),.023,.023,color,7,4);
      }
    }
  }
  function pine(m,p,scaleFactor){
    const [x,y,z]=p,h=scaleFactor;
    m.tube(p,[x,y+h*.66,z],h*.062,h*.037,0x534650,7,5);
    for(let i=0;i<3;i++){
      const a=[x,y+h*(.18+i*.21),z],b=[x,y+h*(.73+i*.18),z],r=h*(.31-i*.061);
      m.tube(a,b,r,.018,0x273d59,9,8);
      const c=lerpPoint(a,b,.43);
      m.tube(c,add(b,[0,.008,0]),r*.63,.012,0xadbed8,9,6);
    }
  }
  function cabin(m,i){
    const p=ends[i],x=p[0],y=p[1],z=p[2]-.41,color=colors[i];
    m.box(x,y+.047,z,.98,.11,.91,0x67565c,0,8);
    m.box(x,y+.301,z,.77,.50,.72,0x5b3d4f,0,5);
    for(let j=0;j<6;j++){
      m.box(x,y+.09+j*.082,z+.366,.78,.016,.027,0x352e45,0,5);
      m.box(x-.385,y+.09+j*.082,z,.024,.016,.73,0x4d3a52,0,5);
    }
    m.box(x,y+.580,z-.055,.92,.13,.90,0x3f536c,0,9);
    const a=[x-.54,y+.59,z-.45],b=[x+.54,y+.59,z-.45],c=[x,y+.90,z-.45];
    const d=add(a,[0,0,.90]),e=add(b,[0,0,.90]),f=add(c,[0,0,.90]);
    m.quad(a,c,f,d,0xc0cde2,6);m.quad(c,b,e,f,0xa9bfdb,6);
    m.tri(d,f,e,0x674854,5);
    m.tube(d,f,.022,.028,0x633d48,7,5);m.tube(f,e,.028,.022,0x633d48,7,5);
    m.tube(a,d,.031,.027,0x9ea5c1,7,6);m.tube(b,e,.031,.027,0x9ea5c1,7,6);
    m.tube(c,f,.036,.026,0xb5b9d2,7,6);
    m.box(x+.28,y+.725,z-.18,.128,.25,.142,0x7f5964,0,8);
    m.box(x+.28,y+.849,z-.18,.165,.045,.18,0x9da6c0,0,6);
    m.box(x,y+.31,z+.375,.27,.38,.029,color,0,9);
    m.box(x,y+.362,z+.405,.157,.165,.021,0xffc687,0,1);
    m.box(x,y+.375,z+.421,.018,.172,.021,0x77595e,0,4);
    m.box(x,y+.375,z+.420,.159,.018,.021,0x77595e,0,4);
    m.sphere([x,y+.692,z+.454],[.061,.061,.021],0xf4aa80,9,12,7);
    for(let j=-2;j<=2;j++)m.sphere([x+j*.18,y+.527,z+.425],[.024,.033,.024],j%2?0xfbdca5:color,1,8,5);
    for(const side of [-1,1]){
      const q=x+side*.46;
      m.tube([q,y+.05,z+.46],[q,y+.39,z+.46],.021,.023,0x655466,8,4);
      m.sphere([q,y+.394,z+.46],[.04,.058,.04],0xe3aa76,1,9,6);
    }
  }
  function pillar(m,x,y,z,h){
    m.box(x,y+h*.50,z,.19,h,.22,0x575972,0,4);
    m.box(x,y+h-.07,z,.27,.15,.24,0x807b89,0,4);
  }
  function arch(m,x,y,z,r,length){
    for(let i=0;i<13;i++){
      const a=i*Math.PI/13,b=(i+1)*Math.PI/13,p=i%2?0x63758c:0x536478;
      const point=(angle,radius,t)=>[x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,z+t];
      m.quad(point(a,r,0),point(b,r,0),point(b,r+.18,0),point(a,r+.18,0),p,8);
      m.quad(point(a,r,0),point(b,r,0),point(b,r,length),point(a,r,length),0x384458,8);
      m.quad(point(a,r+.18,0),point(b,r+.18,0),point(b,r+.18,length),point(a,r+.18,length),p,8);
    }
    for(const s of [-1,1])m.box(x+s*(r+.087),y-.34,z+length*.5,.179,.68,length,0x59687d,0,8);
  }
  function setup(m){
    // The snow geometry picks up the same painted snow and receives live shadows
    // from the trains, bridge piers and terrain.
    m.quad([-10,.062,-9.2],[-10,.062,9.2],[10,.062,9.2],[10,.062,-9.2],0x8b93b1,12);
    const rand=seeded(663);
    for(let i=0;i<16;i++){
      const x=(i%2?1:-1)*(2.44+rand()*.59),z=3.64-rand()*6.76;
      pine(m,[x,.093,z],.36+rand()*.95);

    }
    rail(m,baseRoad);rail(m,valley);rail(m,incline);rail(m,ridge);rail(m,branch);rail(m,highRoad);
    rail(m,[[-4.1,.125,.08],[-1.91,.126,.08],[-.64,.127,.08],[3.94,.125,.08]],true,0x8793ad);

    for(let i=0;i<4;i++){
      const z=-1.075-i*.78,a=[-.40,1.846,z];
      m.box(a[0],a[1],a[2],.66,.191,.82,0x5f5060,0,5);
      for(const x of [-.72,-.075])pillar(m,x,.14,z,1.60);
      m.tube([-.73,.35,z],[-.08,1.66,z],.031,.031,0x794d54,7,4);
      m.tube([-.08,.35,z],[-.73,1.66,z],.031,.031,0x794d54,7,4);
    }
    for(let i=1;i<ridge.length;i++){
      const p=ridge[i],q=ridge[i-1],mid=lerpPoint(p,q,.50),d=sub(p,q);
      m.box(mid[0],mid[1]-.123,mid[2],.70,.133,Math.hypot(d[0],d[2])+.07,0x726984,Math.atan2(d[0],d[2]),8,-Math.atan2(d[1],Math.hypot(d[0],d[2])));
      pillar(m,p[0],.085,p[2],p[1]-.16);
    }
    arch(m,-1.26,.64,-.27,.41,-.95);
    arch(m,-1.26,.63,-1.22,.41,.18);
    m.sphere([-1.73,.69,-.225],[.050,.080,.047],0xf3b477,1,9,6);
    for(const dx of [-.50,.50])for(const dz of [-.46,.46]){
      const p=add(liftCenter,[dx,0,dz]);
      m.tube([p[0],.09,p[2]],[p[0],2.18,p[2]],.031,.026,0x8094a5,8,4);
      m.box(p[0],.136,p[2],.134,.09,.133,0x706c86,0,4);
    }
    m.box(liftCenter[0],2.11,liftCenter[2],1.12,.072,1.04,0x5f6c8b,0,4);
    m.box(liftCenter[0],.139,liftCenter[2],1.18,.10,1.10,0x343b54,0,8);
    m.tube([signalP[0],.13,signalP[2]],signalP,.031,.031,0x4a5365,8,4);
    m.box(signalP[0],signalP[1],signalP[2],.176,.24,.14,0x353d51,0,4);
    for(let i=0;i<ends.length;i++)cabin(m,i);
  }
  function stagePath(path,type){
    const segments=path.slice(1).map((p,i)=>Math.hypot(...sub(p,path[i])));
    car={path,segments,distance:0,length:segments.reduce((a,b)=>a+b,0),type};
    mode="moving";
  }
  function carPose(){
    if(mode==="on lift"||mode==="lifting")return {p:add(liftCenter,[0,lift*liftRise,0]),a:0};
    if(!car)return {p:mode==="done"?ends[1]:depot,a:0};
    let distance=car.distance;
    for(let i=0;i<car.segments.length;i++){
      const len=car.segments[i],d=sub(car.path[i+1],car.path[i]);
      if(distance<=len||i===car.segments.length-1)return {p:lerpPoint(car.path[i],car.path[i+1],clamp(distance/len,0,1)),a:Math.atan2(-d[0],-d[2])};
      distance-=len;
    }
  }
  function lever(idx){
    if(idx===0){
      if(lockA)return;
      settingA=1-settingA;
      emit(settingA?"Climb to the upper junction.":"The lower track enters the tunnel.");
    }else{
      if(lockB)return;
      settingB=1-settingB;
      emit(settingB?"Upper junction set to the ridge.":"Upper junction set to the lift.");
    }
    ctx.cue(idx?286:234,.21,"wood",.71);
  }
  function liftLever(){
    if(mode==="lifting")return;
    raised=!raised;
    ctx.cue(190,.36,"wood",.72);
    if(mode==="on lift"&&raised){mode="lifting";emit("The carriage is climbing to the mint track.");}
    else if(mode==="waiting lift")emit("The train is waiting for the lower rail.");
    else emit(raised?"Lift going up.":"Lift coming down.");
  }
  function dispatch(){
    if(mode!=="load")return;
    lockA=false;lockB=false;failed=false;
    ctx.cue(363,.43,"wood",.60);
    stagePath(baseRoad,"fork A");
    emit("Route the train before it reaches the junction.");
  }
  function arrive(station){
    if(station===current()){
      delivered++;reward[station]++;flash=.84;
      const p=ends[station];
      ctx.sparkle(add(p,[0,.47,0]),colors[station],24);
      ctx.cue(460+delivered*46,.50);
      if(delivered===order.length){
        mode="done";car=null;
        ctx.finish("All gifts delivered!",delays?delays+" reroutes and delays. All six gifts made it.":"All six gifts. Every route clear.",p);return;
      }
      emit(delivered===2?"The valley signal now follows a passing express.":"Gift delivered. Match the next station.");
    }else{
      failed=true;delays++;flash=.7;
      ctx.cue(165,.37,"wood",.57);
      emit("Wrong station. The parcel is returning.");
    }
    mode="return";stage=1.02;
  }
  function arrived(){
    switch(car.type){
      case "fork A":
        lockA=true;
        if(settingA)stagePath(incline,"fork B");
        else if(crossing()){mode="waiting signal";failed=true;delays++;emit("Express in the tunnel. Wait for green.");}
        else stagePath(valley,"amber");
        break;
      case "fork B":
        lockB=true;
        stagePath(settingB?ridge:branch,settingB?"plum":"lift queue");
        break;
      case "lift queue":
        if(levelLow()&&!raised)stagePath([liftNear,liftCenter],"board lift");
        else{mode="waiting lift";emit("The bridge is above the train. Lower the lift.");}
        break;
      case "board lift":
        mode="on lift";emit("Train aboard. Raise the lift.");ctx.cue(425,.41);
        break;
      case "amber": arrive(0);break;
      case "mint": arrive(1);break;
      case "plum": arrive(2);break;
    }
  }
  function tick(dt){
    clock+=dt;flash=Math.max(0,flash-dt);
    lift=clamp(lift+dt*(raised?1.0:-1.0),0,1);
    if(mode==="done"){finale+=dt;return;}
    if(mode==="waiting signal"&&!crossing()){stagePath(valley,"amber");emit("Green. The train is through the valley.");}
    if(mode==="waiting lift"&&levelLow()&&!raised)stagePath([liftNear,liftCenter],"board lift");
    if(mode==="lifting"&&levelUp())stagePath([add(liftCenter,[0,liftRise,0]),...highRoad],"mint");
    if(mode==="return"){
      stage-=dt;
      if(stage<=0){mode="load";car=null;lockA=false;lockB=false;}
      return;
    }
    if(mode!=="moving")return;
    car.distance=Math.min(car.length,car.distance+dt*(car.type==="board lift"?1.5:2.29));
    if(car.distance===car.length)arrived();
  }
  function gift(m,p,i,scaleFactor=.25){
    const [x,y,z]=p,s=scaleFactor;
    m.box(x,y,z,s,s*.89,s,colors[i],0,9);
    m.box(x,y+s*.46,z,s*1.01,.023,s*.21,0xffdb93,0,4);
    m.box(x,y+s*.47,z,s*.21,.023,s*1.01,0xffdfa7,0,4);
  }
  function drawLocomotive(m,p,a,color,cargo,scaleFactor=1){
    const q=(x,y,z)=>add(p,[(x*Math.cos(a)+z*Math.sin(a))*scaleFactor,y*scaleFactor,(-x*Math.sin(a)+z*Math.cos(a))*scaleFactor]);
    const box=(x,y,z,w,h,d,tint,mat)=>m.box(...q(x,y,z),w*scaleFactor,h*scaleFactor,d*scaleFactor,tint,a,mat);
    box(0,.12,0,.42,.18,.70,color,9);
    box(0,.32,.11,.33,.36,.30,0x4a7e83,9);
    box(0,.52,.11,.45,.064,.40,0xa37569,4);
    m.tube(q(0,.19,-.40),q(0,.19,.19),.142*scaleFactor,.142*scaleFactor,0xb14157,17,9);
    m.tube(q(0,.26,-.25),q(0,.46,-.25),.052*scaleFactor,.094*scaleFactor,0x4e4d5e,11,4);
    m.sphere(q(0,.21,-.42),[.050*scaleFactor,.047*scaleFactor,.044*scaleFactor],0xffd38f,1,10,6);
    for(const side of [-1,1])for(const zz of [-.22,.22]){
      m.tube(q(side*.24,.045,zz),q(side*.208,.045,zz),.109*scaleFactor,.109*scaleFactor,0x333647,13,4);
      m.sphere(q(side*.244,.045,zz),[.013*scaleFactor,.036*scaleFactor,.036*scaleFactor],0xc8906c,4,7,6);
    }
    if(cargo>=0){box(0,.096,.57,.45,.115,.44,0xa68068,5);gift(m,q(0,.254,.60),cargo,.27*scaleFactor);}
  }
  function selector(m,p,engaged,color,label,act,locked){
    const [x,y,z]=p;
    m.box(x,y,z,.26,.13,.20,0x625367,0,4);
    m.tube(p,[x+(engaged?.126:-.126),y+.24,z],.023,.025,0xcc9f7c,8,4);
    m.sphere([x+(engaged?.126:-.126),y+.24,z],[.048,.049,.047],color,9,12,7);
    if(mode!=="done")ctx.mark(label.split(" · ")[0],label,add(p,[0,.27,.24]),act,{kind:"label",disabled:locked});
  }
  function draw(m,t){
    const rnd=seeded(602);
    for(let i=0;i<24;i++){
      const x=(rnd()-.5)*10,z=(rnd()-.51)*12,y=(rnd()*6-t*(.29+rnd()*.36))%6;
      m.gem(x+.21*Math.sin(t*.71+i),y<0?y+6:y,z,.013+rnd()*.016,.044,.017,0xc6d5f4,4,i,1);
    }
    const height=lift*liftRise,center=add(liftCenter,[0,height,0]);
    m.box(center[0],center[1]-.075,center[2],.99,.14,.97,0x597b89,0,4);
    rail(m,[add(liftNear,[0,height,0]),add(liftFar,[0,height,0])],true,0xd6c7a9);
    for(const s of [-1,1]){
      const p=add(center,[s*.43,0,.41]);
      m.tube(p,add(p,[0,.22,0]),.029,.031,0x9a7b70,7,4);
      m.sphere(add(p,[0,.23,0]),[.044,.044,.044],levelLow()||levelUp()?0xd6e8b4:0xf4a978,1,9,6);
    }
    const tint=crossing()?0xe76575:0x77cfb7;
    m.sphere(add(signalP,[0,.02,.084]),[.051,.052,.025],tint,1,14,8);
    if(delivered>=2&&phase()<3.45){
      const x=(phase()/3.45)*10.4-5.20;
      for(let i=0;i<3;i++){
        const q=[x-i*.35,.102,.09];
        m.box(q[0],q[1],q[2],.31,.243,.29,i?0x685879:0x86565b,0,9);
        m.box(q[0],q[1]+.127,q[2],.34,.048,.32,0x5f6885,0,4);
        m.box(q[0],q[1]+.025,q[2]+.155,.201,.061,.012,0xf1b382,0,1);
      }
    }
    const {p,a}=carPose();
    if(mode!=="return"||stage>.48)drawLocomotive(m,p,a,failed?0x8d425a:0xa5364e,mode==="done"?-1:current());
    if(mode==="load"){
      const name=names[current()];
      ctx.mark("send","Send "+name+" gift",add(depot,[.08,.16,.64]),dispatch,{kind:"active"});
    }
    for(const [start,end,tint] of [[fork,(settingA?incline:valley)[1],settingA?0x9bdbc8:0xffba7e],[upperSwitch,(settingB?ridge:branch)[1],settingB?0xd8b2ee:0x93dfc5]]){
      const a=add(start,[0,.012,0]),b=add(lerpPoint(start,end,.90),[0,.012,0]);
      m.tube(a,b,.022,.013,tint,7,1);
    }
    selector(m,lineA,settingA,0xffb78b,"Main · "+(settingA?"Junction":"Tunnel"),()=>lever(0),lockA);
    selector(m,lineB,settingB,0xccb5ef,"Upper · "+(settingB?"Ridge":"Lift"),()=>lever(1),lockB);
    if(mode!=="done"){
      const name=mode==="lifting"?"Lifting…":raised?"Lower lift":"Raise lift";
      ctx.mark("lift",name,mode==="on lift"?add(crank,[0,.32,.26]):crank,liftLever,{kind:mode==="on lift"||mode==="waiting lift"?"active":"label",disabled:mode==="lifting"});
    }
    ends.forEach((end,i)=>{
      for(let k=0;k<reward[i];k++)gift(m,add(end,[(k-.50)*.25,.138,.27]),i,.21);
      const pos=add(end,[0,.92,-.34]);
      if(i===current()&&mode!=="done")ring(m,add(pos,[0,-.10,.05]),.174+.027*Math.sin(t*6),colors[i],"xy",.012,1,18);
      const lit=mode==="done"||i===current();
      if(i===1)star(m,pos,.117,colors[i],"xy",lit?1:4);
      else if(i===0)m.gem(...pos,.089,.142,.054,colors[i],4,.79,lit?1:9);
      else m.sphere(pos,[.086,.086,.048],colors[i],lit?1:9,14,8);
      if(mode==="done"&&finale>0){
        for(let j=0;j<17;j++){
          const a2=j*TAU/17+t*.49,r=.31+.11*Math.sin(t+j);
          m.gem(end[0]+r*Math.cos(a2),end[1]+.55+(t*.25+j*.19)%1.72,end[2]+r*Math.sin(a2),.023,.059,.025,colors[i],4,a2,1);
        }
      }
    });
  }
  return {reset,setup,draw,tick};
}
