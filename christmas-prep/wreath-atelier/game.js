const GAME={title:"Wreath Atelier",description:"Fill a holiday wreath with balanced ornament pairs, align its brass lantern ring and finish the velvet bow.",accent:"#ffcd93",form:"vault",grade: 0x60b792,palette: {sky: 0x193f3d, haze: 0x6c8068}, saturation: 1.30, exposure: 1.13,light:[-.45,.64,.60],key:[1.08,.78,.57],ambient:[.43,.48,.48],lampColor:[1.34,.60,.28],lamps:[[-2.8,4.0,1.9],[2.5,3.9,1.7]],camera:{eye:[2.30,4.23,11.39],at:[0,2.94,.25],fov:.84}};
function makeGame(ctx){
  const colors=[0xc22042,0xe6a334,0x2da991,0xa965d2], shapes=["Bauble","Star","Drop","Bell"], letters=["●","★","◆","▲"];
  const trays=shapes.map((_,i)=>[(i-1.5)*.91,.99,1.70]);
  const center=[0,3.27,.27];
  const positions=Array.from({length:12},(_,i)=>{
    const a=Math.PI/2-i*TAU/12;
    return [Math.cos(a)*1.54,3.27+Math.sin(a)*1.54,.76+.20*Math.cos(a*2+.41)];
  });
  const wreathSlots=["12","1","2","3","4","5","6","7","8","9","10","11"];
  const countSlots=positions.length, half=countSlots/2;
  const innerCenter=[0,3.26,1.03];
  const opposite=i=>(i+half)%countSlots;
  const neighbors=i=>[(i+countSlots-1)%countSlots,(i+1)%countSlots];
  let eyelet,lensStar,practiceStar,viewX,viewGoal,lensLit,firstSight,sightAge;
  let nextSide=1;
  let selected, filled, clues, stock, bow, count, mistakes, last, phase, finale, shift, turnFrom, ringAngle, glassShift, glassAngle, flight;
  function reset(){
    const hues=[0,1,2,3];
    for(let i=hues.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[hues[i],hues[j]]=[hues[j],hues[i]];
    }
    const pattern=[0,1,2,0,1,3].map(i=>hues[i]);
    const rotation=Math.floor(Math.random()*half);
    const side=nextSide;
    nextSide=-side;
    eyelet=[side===1?0:-.11,3.27,1.90];
    lensStar=[side===1?.56:-.70,3.12,side===1?.62:.46];
    practiceStar=[side===1?-.60:.43,3.12,.62];
    viewX=viewGoal=GAME.camera.eye[0];lensLit=false;firstSight=false;sightAge=0;
    const recipe=Array.from({length:half},(_,i)=>pattern[(i+rotation)%half]);
    stock=shapes.map((_,i)=>recipe.filter(v=>v===i).length*2);
    clues=new Map([[0,recipe[0]],[2,recipe[2]],[7,recipe[1]],[10,recipe[4]]]);
    filled=Array(countSlots).fill(-1);selected=-1;count=0;bow=false;mistakes=0;last=-1;phase=0;finale=0;flight=Array(countSlots).fill(0);
    shift=1+Math.floor(Math.random()*(half-1));turnFrom=null;ringAngle=shift*TAU/half;
    glassShift=Math.floor(Math.random()*half);glassAngle=glassShift*TAU/half;
    ctx.stage(1,3,"Balance the ornaments");
    ctx.ui("Match the brass shapes in pairs.",0);
  }
  const inventory=i=>stock[i]-filled.filter(value=>value===i).length;
  const score=()=>count/(countSlots+3);
  function brassAligned(){
    return count===countSlots&&Array.from({length:half},(_,i)=>i).every(i=>filled[i]===filled[(i+shift)%half]);
  }
  const glassAligned=()=>glassShift===0;
  const alignment=()=>brassAligned()&&glassAligned();
  const learningSight=()=>count===4&&!firstSight;
  function turn(step, glassOnly=false){
    shift=(shift+step+half)%half;
    glassShift=(glassShift+(glassOnly?2*step:step)+half)%half;
    const destination=shift*TAU/half;
    ringAngle+=(destination-ringAngle+Math.PI*5)%(TAU)-Math.PI;
    const glassDestination=glassShift*TAU/half;
    glassAngle+=(glassDestination-glassAngle+Math.PI*5)%TAU-Math.PI;
    ctx.cue(315+shift*32,.23,"wood",.58);
    ctx.stage(alignment()?3:2,3,alignment()?"Sight the star through the front eyelet":"Align both lantern rings");
    ctx.ui(alignment()?"Slide sideways to line up the star and eyelet.":brassAligned()?"Align the glass stars. Brass is set.":"Match the brass lanterns to the outer ornaments.",(count+Number(brassAligned())+Number(glassAligned()))/(countSlots+3));
  }
  function gesture(phase,point){
    if(count!==countSlots&&!learningSight()||bow)return;
    if(phase==="down")turnFrom=point;
    else if(phase==="end")turnFrom=null;
    else if(turnFrom&&Math.abs(point[0]-turnFrom[0])>32){
      if(learningSight()||alignment())slideView((point[0]-turnFrom[0])*.035);
      else turn(Math.sign(point[0]-turnFrom[0]));
      turnFrom=point;
    }
  }
  function slideView(dx){
    if(lensLit)return;
    viewGoal=clamp(viewGoal+dx,-5.65,5.65);
  }
  function sightError(){
    const {eye}=camera();
    const star=learningSight()?practiceStar:lensStar;
    const intersection=lerpPoint(eye,star,(eyelet[2]-eye[2])/(star[2]-eye[2]));
    return sub(intersection,eyelet);
  }
  function drawSight(m,t,dt){
    const practice=learningSight(),rear=practice?practiceStar:lensStar;
    const [errorX,errorY]=sightError(),remaining=Math.hypot(errorX,errorY);
    sightAge+=dt;
    if(remaining<(practice?.142:.101)&&!lensLit){
      viewGoal=viewX;ctx.sparkle(eyelet,0xb4efc4,19);ctx.cue(643,.65,"bell",.62);
      if(practice){firstSight=true;sightAge=0;ctx.ui("The first sight is aligned. Finish the wreath.",score());}
      else{lensLit=true;ctx.ui("The sight is aligned. Tie the bow.",.965);}
    }
    const tint=remaining<.20?0xa7eabe:0xe9c88a;
    ring(m,eyelet,practice?.22:.142,tint,"xy",.022,1,36);
    for(const side of [-1,1])m.tube(add(innerCenter,[side*.34,0,0]),add(eyelet,[side*.19,0,-.025]),.019,.019,0x987452,10,4);
    star(m,rear,.12,lensLit?0xffeeb9:0x80e8ba,"xy",1);
    if(lensLit||practice&&firstSight)return;
    const crossing=add(eyelet,[clamp(errorX,-.65,.65),errorY,.032]);
    const miss=remaining>(practice?.142:.101);
    const edge=add(eyelet,scale(unit([errorX,errorY,0]),practice?.22:.142));
    m.gem(...crossing,.042,.052,.027,miss?0xff997c:0xa1ebbd,4,.79,1);
    if(miss&&remaining>(practice?.22:.142))m.tube(edge,crossing,.010,.007,0xffbd8e,6,1);
    const side=-Math.sign(errorX),track=add(eyelet,[0,-.62,.06]);
    if(practice||sightAge>5)gestureCue(m,track,add(track,[side*.72,0,0]),t,0xffd794);
    for(const d of [-1,1]){
      const p=add(track,[d*.62,.07,0]);
      m.tube(add(p,[-d*.14,.065,0]),p,.017,.016,tint,6,1);
      m.tube(add(p,[-d*.14,-.065,0]),p,.017,.016,tint,6,1);
      ctx.mark("view"+d,d<0?"Slide left":"Slide right",p,()=>slideView(d*1.10),{kind:"dot",symbol:d<0?"‹":"›"});
    }
    ctx.mark("eyelet","Front eyelet",eyelet,()=>{},{kind:"trace"});
    ctx.mark("lens-star","Rear star",rear,()=>{},{kind:"trace"});
  }
  function ornament(m,type,p,amount=1,material=9){
    const [x,y,z]=p,r=.205*amount;
    if(type===0) m.sphere(p,[r,r,r],colors[type],material,18,12);
    if(type===1) star(m,p,r*1.33,colors[type],"xy",material);
    if(type===2) m.gem(x,y,z,r,r*1.5,r*.71,colors[type],6,.31,material);
    if(type===3){
      m.tube(add(p,[0,-.15*amount,0]),add(p,[0,.119*amount,0]),r*.96,r*.57,colors[type],16,material);
      m.sphere(add(p,[0,-.171*amount,.057]),[r*.32,r*.26,r*.25],0xdac166,4,9,6);
    }
    m.box(x,y+r*1.05,z,.064*amount,.085*amount,.060*amount,0xd9a24f,0,4);
  }
  function setup(m){
    // A bevel, trim panel and entry lights carry the wreath's light into the house.
    m.box(0,.793,-.08,4.81,.249,.54,0x887057,0,5);
    for(const side of [-1,1]){
      const x=side*2.53;
      m.box(x,4.22,.41,.20,.64,.16,0x594851,0,4);
      m.tube([x,4.04,.51],[x,4.45,.51],.14,.113,0xbd9466,12,4);
      m.sphere([x,4.26,.55],[.088,.152,.093],0xffc582,1,13,8);
      m.tube([x,4.47,.54],[x,4.69,.46],.158,.018,0x977050,11,4);
    }
    for(let i=0;i<42;i++){
      const a=i*TAU/42,x=1.56*Math.cos(a),y=3.27+1.56*Math.sin(a),z=.33+.19*Math.cos(i*2.1);
      for(let j=0;j<3;j++){
        const b=a+.52*j, tip=[x+.27*Math.cos(b),y+.26*Math.sin(b),z+.04*j];
        m.tube([x,y,z],tip,.024,.003,[0x2b5c49,0x467953,0x74a272][j],5,6);
      }
    }

    // Doorjamb, windows, and porch floor give the wreath a real entryway.
    m.box(0,.33,1.35,11.5,.58,7.8,0x694e47,0,5);
    for(let i=0;i<22;i++)m.box((i-10.5)*.51,.625,1.41,.023,.015,7.7,0x493b3a,0,5);
    for(const side of [-1,1]){
      const x=side*3.34;
      m.box(x,3.08,-.10,1.03,4.81,.15,0x324f57,0,9);
      m.box(x,3.08,.12,.10,4.95,.16,0xa27d5a,0,5);
      for(const y of [1.0,2.02,3.08,4.12,5.47])m.box(x,y,.13,1.12,.069,.17,0xb89671,0,5);
      m.box(side*2.63,3.16,.09,.21,5.74,.38,0x976f50,0,5);
      m.box(side*3.68,.92,.79,.94,.56,.75,0x4d382f,0,5);
      for(let i=0;i<7;i++){
        const p=[side*3.68+.16*Math.cos(i*2),1.25+i*.15,.80+.13*Math.sin(i*1.8)];
        m.tube(add(p,[0,-.28,0]),p,.16-.013*i,.008,0x426759,7,0);
      }
    }
    // Raised paneling makes the wreath read as a finished piece hung on a door.
    m.box(0,3.35,-.43,4.93,5.62,.105,0x557468,0,5);
    m.box(0,3.35,-.352,4.64,5.35,.06,0x3d6053,0,5);
    for(const x of [-2.38,2.38])m.box(x,3.35,-.301,.043,5.51,.042,0xb99a64,0,4);
    for(const y of [.595,6.11])m.box(0,y,-.301,4.79,.043,.042,0xb99a64,0,4);
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const y=5.63+i*.17,x=side*(2.01-i*.10);
        m.oval(x,y,-.232,.185,.039,.028,0x8aa88c,0,10,8);
        m.tube([x,y,-.172],[x+side*.11,y+.22,-.167],.012,.006,0xc9a677,5,4);
      }
    }
    m.box(0,3,-.76,13,11,.39,0x324e46,0,5);
    for(let x=-5;x<5;x+=.62){
      m.box(x,2.88,-.54,.015,10,.031,0x203b38,0,5);
      m.box(x,.77,.93,.592,.22,2.26,0x804638,0,5);
    }
    m.box(0,.68,1.91,4.90,.18,.085,0x63383a,0,4);
    ring(m,[0,3.26,.018],.79,0x785845,"xy",.026,4,42);
    for(let i=0;i<36;i++){
      const a=i*TAU/36,t=[Math.cos(a),Math.sin(a)];
      m.tube([t[0]*.72,3.26+t[1]*.72,.05],[t[0]*.77,3.26+t[1]*.77,.086],.015,.012,0xad8460,5,4);
    }
    for(const x of [-1.95,1.95]){
      m.tube([x,1.09,1.26],[x,1.29,1.24],.096,.095,0x8a684d,10,4);
      m.sphere([x,1.38,1.24],[.062,.154,.063],0xfbb874,1,14,9);
    }
    for(const x of [-2.62,2.62]){
      m.box(x,3.30,-.31,.084,5.47,.19,0xb18460,0,4);
      for(let i=0;i<6;i++){
        const h=1.25+i*.83;
        m.tube([x,h-.2,-.19],[x,h-.066,-.19],.107,.092,0xc59463,12,4);
        m.sphere([x,h,-.047],[.071,.136,.040],0xf0ae65,1,13,9);
      }
    }
    const rand=seeded(478);
    for(let i=0;i<210;i++){
      const a=i/210*TAU,r=1.51+(rand()-.5)*.49,x=Math.cos(a)*r,y=3.27+Math.sin(a)*r,z=.02+rand()*.47,d=.13+rand()*.17;
      m.oval(x,y,z,d,d*.40,d*.66,[0x164437,0x205e40,0x427b51,0x68966b][i%4],-a-.16,0,6);
      if(i%4===0){
        const endpoint=[x+.16*Math.cos(a+.35),y+.20*Math.sin(a+.35),z+.023];
        m.tube([x,y,z],endpoint,.027,.004,0x45674a,5,0);
      }
      if(i%11===0)m.sphere([x+.07,y,z+.12],[.054,.053,.053],0xb03955,9,9,6);
    }
    for(let i=0;i<4;i++){
      const [x,,z]=trays[i];
      m.sphere([x,.89,z],[.437,.074,.391],0x8d594b,5,20,7);
    }
  }
  function markSlot(i){
    if(bow||count===countSlots)return;
    const p=positions[i],mate=opposite(i),known=clues.get(i),partner=clues.get(mate);
    if(filled[i]>=0){
      selected=filled[i];filled[i]=-1;count--;last=i;
      ctx.cue(270,.25,"felt",.55);ctx.ui("Ornament lifted. Tap its new hook.",score());return;
    }
    if(selected<0){ctx.ui("Pick an ornament from the trays.",score());return;}
    const conflicts=[...neighbors(i),...neighbors(mate)].some(index=>filled[index]===selected||clues.get(index)===selected||clues.get(opposite(index))===selected);
    if(!inventory(selected)||known!==undefined&&known!==selected||partner!==undefined&&partner!==selected||filled[mate]>=0&&filled[mate]!==selected||conflicts){
      last=i;phase=.95;mistakes++;
      ctx.cue(162,.29,"felt",.75);
      ctx.ui(!inventory(selected)?"That tray is empty. Pick another.":conflicts?"Matching pairs need different neighbors.":"Mirror the outline across the wreath.",score());return;
    }
    filled[i]=selected;flight[i]=reduced?0:1;count++;last=i;phase=0;selected=-1;
    ctx.cue(390+i*34,.5);
    ctx.sparkle(p,colors[filled[i]],12);
    if(count===countSlots)ctx.stage(2,3,"Align both lantern rings");
    ctx.ui(count===countSlots?"Turn the two rings to line up the colors and stars.":"Pair across the wreath. Keep neighbors different.",score());
  }
  function draw(m,t,dt){
    viewX=lerp(viewX,viewGoal,reduced?1:Math.min(1,dt*10));
    phase=Math.max(0,phase-dt);
    flight=flight.map(v=>Math.max(0,v-dt*2.5));
    if(bow)finale+=dt;
    trays.forEach((p,i)=>{
      const n=inventory(i);
      if(n>0)ornament(m,i,add(p,[0,selected===i?.16+.027*Math.sin(t*5):.05,.02]),1.05);
      if(n>1)ornament(m,i,add(p,[-.20,-.075,-.15]),.68);
      if(!bow&&count<countSlots&&!learningSight()&&n)ctx.mark("tray"+i,shapes[i]+" · "+n,[p[0],p[1]-.16,p[2]+.28],()=>{
        selected=i;ctx.ui("Pick a hook for the "+shapes[i].toLowerCase()+".",score());ctx.cue(488+i*93,.31);
      },{kind:i===selected?"active":"label",caption:letters[i]+" ×"+n});
    });
    positions.forEach((p,i)=>{
      const mate=opposite(i),f=filled[i],known=clues.get(i),aligned=f>=0&&filled[mate]===f;
      if(f>=0){
        const lift=flight[i],u=lift*lift;
        const end=add(p,[0,0,.10]),from=add(trays[f],[0,.14,.08]);
        const body=lerpPoint(end,from,u);
        body[2]+=.62*Math.sin(u*Math.PI);
        body[0]+=.057*Math.sin((1-lift)*Math.PI*4)*lift;
        const n=.94+.08*Math.sin(lift*11)*lift;
        ornament(m,f,body,n);
        if(lift>0)ctx.light(add(body,[0,.06,.18]),colors[f],.84*lift);
        if(aligned){
          ring(m,p,.230+(flight[mate]+lift)*.042,0xf6b864,"xy",.013,1,19);
          ctx.light(add(end,[0,0,.12]),0xfcc37d,.25);
        }
      }else{
        const hot=phase>0&&last===i;
        ring(m,p,.215,hot?0xe7636d:0x9e8a5d,"xy",.016,hot?1:4,20);
        if(hot){
          const front=add(p,[0,0,.07]);
          ring(m,front,.237+.08*(1-phase/.95),0xf18a7d,"xy",.013,1,22);
          const match=known??clues.get(mate)??filled[mate];
          if(match>=0)ring(m,add(trays[match],[0,0,.04]),.27,0xffd08f,"xz",.014,1,22);
        }
        if(known!==undefined){
          if(known===0)ring(m,p,.101,0xd5a86f,"xy",.015,1,16);
          if(known===1)star(m,p,.145,0xd5a86f,"xy",1);
          if(known===2)m.gem(...p,.094,.162,.035,0xd5a86f,4,.40,1);
          if(known===3)m.tube(add(p,[0,-.090,0]),add(p,[0,.12,0]),.102,.025,0xd5a86f,6,1);
        }else if(filled[mate]>=0){
          m.gem(...add(p,[0,0,.02]),.035+.02*Math.sin(t*6),.075,.03,colors[filled[mate]],4,.3,1);
        }
      }
      if(!bow&&count<countSlots&&!learningSight())ctx.mark("hook"+i,(f>=0?"Lift "+shapes[f]+" at ":"Place at ")+wreathSlots[i]+(known===undefined?"":" · "+letters[known]),p,()=>markSlot(i),{kind:"touch"});
    });
    if(learningSight()){drawSight(m,t,dt);return;}
    if(count===0&&selected<0){
      const p=trays[clues.get(0)];
      ring(m,add(p,[0,-.005,.06]),.27+.034*Math.sin(t*5),0xffd78f,"xz",.016,1,24);
    }
    if(count<2&&selected>=0){
      const preview=last>=0&&filled[last]===selected?opposite(last):positions.findIndex((_,i)=>filled[i]<0&&clues.get(i)===selected);
      if(preview>=0)gestureCue(m,add(trays[selected],[0,.19,.05]),add(positions[preview],[0,0,.18]),t,colors[selected]);
    }
    if(count===countSlots){
      ring(m,innerCenter,.70,brassAligned()?0xffca80:0xb4863d,"xy",.022,brassAligned()?1:4,52);
      ring(m,add(innerCenter,[0,0,.04]),.385,glassAligned()?0xa3efdb:0x398e92,"xy",.022,glassAligned()?1:9,48);
      star(m,add(innerCenter,[0,.45,.065]),.061,0xeaaf58,"xy",4);
      star(m,add(innerCenter,[.305*Math.sin(glassAngle),.305*Math.cos(glassAngle),.086]),.093,glassAligned()?0x8cf1c7:0x3aacb4,"xy",glassAligned()?1:9);
      const brassIndex=shift,glassIndex=glassShift;
      ctx.mark("brass-gear-measure","Brass ring offset "+brassIndex,add(innerCenter,[-.30,0,.1]),()=>{},{kind:"trace"});
      ctx.mark("glass-gear-measure","Glass star offset "+glassIndex,add(innerCenter,[.30,0,.1]),()=>{},{kind:"trace"});
      for(let i=0;i<half;i++){
        const a=Math.PI/2-i*TAU/half-ringAngle;
        const q=add(innerCenter,[.57*Math.cos(a),.57*Math.sin(a),.056]);
        const type=filled[i];
        ornament(m,type,q,.53,brassAligned()?1:9);
      }
      if(!alignment()){
        const gold=add(innerCenter,[-.64,-.61,.18]),green=add(innerCenter,[.60,-.61,.18]);
        m.sphere(gold,[.105,.093,.066],0xe0b363,4,16,9);
        m.sphere(green,[.105,.093,.066],0x83d2b9,9,16,9);
        ctx.mark("turn","Turn brass ring",gold,()=>turn(1),{kind:"dot",symbol:"↻"});
        ctx.mark("glass","Turn glass ring",green,()=>turn(1,true),{kind:"dot",symbol:"↻"});
        return;
      }
      drawSight(m,t,dt);
      if(!lensLit)return;
      const y=1.74,z=.91,f=bow?Math.min(1,finale*3+.56):.56;
      for(const s of [-1,1]){
        m.oval(s*.32*f,y,z,.35*f,.105,.21,0xb31b4d,s*.37,9,22);
        m.tube([0,y,z],[s*.39,y-.54*f,z+.07],.108,.145,0x911337,14,10);
      }
      m.sphere([0,y,z+.09],[.147,.13,.11],0xd33d6b,9,14,10);
      if(!bow)ctx.mark("bow","Tie velvet bow",[0,y-.15,z+.12],()=>{
        bow=true;ctx.finish("Wreath ready!",mistakes?"Twelve balanced ornaments and an aligned ring of light.":"Twelve ornaments and six lights, balanced on the first try.",center);
      });
    }
    if(bow){
      for(let i=0;i<30;i++){
        const a=Math.PI*2*i/30;
        const lit=finale>i*.049;
        if(!lit)continue;
        const p=[1.58*Math.cos(a),3.27+1.58*Math.sin(a),.64+.16*Math.cos(i*1.1)];
        const c=[0xf5bf79,0xffdc95,0xffeab6][i%3];
        m.sphere(p,[.055,.075,.052],c,1,10,6);
      }
      ctx.light([-.72,3.8,1.01],0xffbd81,1.12);
      ctx.light([.82,2.62,1.13],0xffca86,1.08);
      for(let i=0;i<28;i++){
        const a=i/28*TAU+t*.32,r=1.56+.11*Math.sin(t*1.1+i*2.1);
        m.gem(Math.cos(a)*r,3.27+Math.sin(a)*r,.93+.17*Math.cos(t+i),.028,.047,.028,i%4?0xffd996:0xf8f3bf,5,a,1);
      }
    }
  }

  function camera(){
    const still=GAME.camera;
    const angle=bow?Math.min(1,finale*.48):0;
    const opening=lerpPoint([viewX,still.eye[1],still.eye[2]],[2.9,4.55,11.9],angle);
    return {eye:opening,at:lerpPoint(still.at,[0,2.92,.33],angle),fov:still.fov};
  }
  return {reset,setup,draw,gesture,camera};
}
