const GAME={title:"Cookie Icing",description:"Pipe a Christmas cookie set with two icing layers and fit matching sugar shapes.",accent:"#ffe8a8",form:"vault",grade: 0xef974f,palette: {sky: 0x46223e, haze: 0xb77657}, saturation: 1.30, exposure: 1.11,lampColor:[1.35,.66,.27],lamps:[[-2.1,3.0,.8],[2.6,4.1,-1.8]],light:[-.50,.83,.33],ambient:[.56,.48,.47],key:[1.16,.88,.71],camera:{eye:[1.45,8.5,7.72],at:[0,.45,0],fov:.78}};
function makeGame(ctx){
  const centers=[[0,.37,2.22],[-.12,.73,-.09],[.05,1.08,-2.51]];
  const patterns=[
    [[0,-.77],[.70,-.16],[.52,.70],[-.52,.70],[-.70,-.16]],
    [[-.08,-.81],[.72,.23],[.38,.29],[.38,.76],[-.39,.76],[-.39,.28],[-.72,.25]],
    [[0,-.83],[.24,-.24],[.82,-.22],[.38,.15],[.51,.77],[0,.43],[-.52,.76],[-.38,.15],[-.82,-.22],[-.24,-.24]]
  ];
  const shade=[0xffd284,0x46ce9e,0xf56873];
  const trims=[
    [[-.40,.31],[-.28,.02],[0,-.18],[.28,.02],[.40,.31]],
    [[-.38,.07],[.39,.07],[.17,-.22],[-.20,-.22]],
    [[-.20,.16],[0,-.20],[.21,.16],[0,.25],[-.20,.16]]
  ];
  const colors=[0xffd47e,0x29b46b,0xe54a6a];
  const shapes=["Pearl","Holly","Candy heart"];
  let order, decor, selected, casing, trimOrder, turn, sockets;
  let aboveRack,viewLift,viewDrag,correction,rackReject;
  let sideLayout=true,nextDirection=Math.random()<.5?-1:1;
  const rackGuard={x:0,y:2.21,z:-1.11,width:1.72,height:1.22,depth:.14};
  const lowGuard={...rackGuard,y:1.83,height:1.02};
  const sideGuard={...rackGuard,x:.06,y:3.12,width:1.56,height:3.02};
  const sideView=()=>sideLayout&&cookie===5;
  const activeGuard=()=>cookie===2?lowGuard:cookie===5?(sideView()?sideGuard:rackGuard):null;
  const base=[0xc48551,0x98603d,0xb77845];
  let cookie, dot, points, all, dragging, dir, trace, slips, breaks, edge, glazed, showcase, tipAt, tipCookie, stroke, icingAge, candyAge;
  function reset(){
    cookie=0;dot=0;dragging=false;
    aboveRack=false;viewLift=0;viewDrag=null;correction=null;rackReject=0;
    sideLayout=!sideLayout;
    selected=-1;decor=[0,0,0];casing=-1;turn=false;
    sockets=[0,1,2].map(()=>Math.random()<.5);
    order=[0,1,2];const flip=Math.floor(Math.random()*3);
    [order[0],order[flip]]=[order[flip],order[0]];
    const offset=Math.random()<.5?1:2;trimOrder=order.map((_,i)=>order[(i+offset)%3]);
    sockets[trimOrder.findIndex(i=>i!==0)]=true;
    slips=0;breaks=0;edge=false;glazed=false;showcase=0;tipAt=null;tipCookie=-1;stroke=0;icingAge=0;candyAge=[0,0,0];dir=nextDirection;nextDirection=-dir;trace=null;
    all=[...patterns,...trims].map((p,i)=>{
      const joined=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1];
      const closed=i<3||joined, path=joined?p.slice(0,-1):p;
      const reverse=dir*(i>=3&&i%2?-1:1)<0;
      const q=reverse?(closed?[path[0],...path.slice(1).reverse()]:[...path].reverse()):path;
      const stroke=closed?[...q,q[0]]:q;
      return stroke.map(([x,z])=>add(centers[i%3],[x,.20+(i>=3?.023:0),z]));
    });
    points=all[0];ctx.stage(1,3,"Pipe the cookie outlines");ctx.ui("Drag along the icing guide.",0);
  }
  function hiddenByRack(p){
    const guard=activeGuard();
    if(!guard)return false;
    const {eye}=camera();
    const z=guard.z+guard.depth/2;
    if(p[2]>=z)return false;
    const q=lerpPoint(eye,p,(z-eye[2])/(p[2]-eye[2]));
    return Math.abs(q[0]-guard.x)<guard.width/2&&Math.abs(q[1]-guard.y)<guard.height/2;
  }
  function setRackView(above){
    aboveRack=above;
    rackReject=0;
    ctx.cue(above?375:283,.22,"wood",.50);
  }
  function setup(m){
    // A cast oven recess and tile surround finish the far end of the bakery.
    m.box(-2.38,.85,-4.89,2.68,1.75,.52,0x51404d,0,8);
    m.box(-2.38,1.00,-4.57,2.26,1.35,.18,0x9e6958,0,8);
    const oven=[-2.38,.92,-4.44];
    m.box(...oven,1.93,1.04,.06,0x392732,0,8);
    m.box(oven[0],oven[1]-.33,oven[2]+.035,1.80,.29,.028,0x944048,0,9);
    for(let i=0;i<11;i++){
      const x=-3.20+i*.163;
      m.sphere([x,.66+.06*Math.sin(i*3.2),-4.38],[.09,.09,.04],i%3?0xea7652:0xffaa6d,1,10,6);
      m.box(x,.93,-4.38,.020,1.016,.022,0xa47c60,0,4);
    }
    m.tube([-3.21,1.44,-4.36],[-1.55,1.44,-4.36],.054,.051,0xc4916f,10,4);

    // A small bakery nook wraps around the three tiers of the cooling rack.
    m.box(0,1.5,-5.43,11.4,4.85,.28,0x854753,0,5);
    m.box(-4.53,1.43,-.89,.29,4.68,8.64,0x643746,0,5);
    m.box(1.15,2.68,-5.23,4.59,2.08,.11,0x6e91aa,0,9);
    for(const x of [-1.20,1.16,3.49])m.box(x,2.68,-5.10,.077,2.22,.13,0xf4c79c,0,5);
    for(const y of [1.62,2.68,3.74])m.box(1.15,y,-5.10,4.78,.071,.13,0xf4c79c,0,5);
    m.box(.15,1.49,-5.00,9.62,.14,.83,0xac684e,0,5);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.77;
      m.tube([x,1.58,-4.94],[x,1.87+(i%3)*.13,-4.94],.17,.17,i%2?0xdcac92:0x709d8f,17,9);
      m.tube([x,1.88+(i%3)*.13,-4.94],[x,1.93+(i%3)*.13,-4.94],.18,.13,0xa87655,14,4);
    }
    // A linen runner and the baker's piping bag frame the working tray.
    m.box(-2.99,-.047,0,1.25,.05,10.12,0xa95254,0,10);
    m.box(2.99,-.047,0,1.25,.05,10.12,0x903c46,0,10);
    for(const side of [-1,1]){
      for(const x of [2.51,2.69,3.29,3.47])m.box(side*x,-.015,0,.021,.009,10.06,0xefc999,0,10);
      for(let i=0;i<7;i++){
        const z=-4.53+i*1.37;
        star(m,[side*2.99,-.01,z],.114,0xe0a98e,"xz",10);
      }
    }
    m.tube([-1.85,.24,-4.37],[.56,.29,-4.03],.35,.074,0xe4a095,20,10);
    m.tube([.54,.29,-4.03],[1.0,.24,-3.95],.080,.027,0xd9b08a,13,4);
    m.tube([-1.94,.24,-4.39],[-1.84,.24,-4.37],.34,.32,0xbb5266,19,9);
    for(let i=0;i<7;i++){
      const x=-1.77+i*.25,z=-4.35+i*.035;
      m.tube([x,.536-i*.026,z-.06],[x+.15,.519-i*.026,z+.036],.009,.006,0xf2c8ac,5,10);
    }
    plankTop(m,0x6c332c,-.07,8.5,11);
    for(const [i,[x,y,z]] of centers.entries()){
      m.box(x,y-.284,z,4.43,.225,2.34,0x813146,0,9);
      m.box(x,y-.161,z,4.32,.046,2.25,0xdba47d,0,4);
      m.box(x,y-.132,z,4.19,.028,2.16,0xe1c194,0,5);
      if(i)for(const side of [-1,1])m.box(x+side*1.92,(y-.33)*.5,z,.12,y-.24,2.04,0x76504c,0,4);
    }
    for(const x of [-3.03,3.03]){
      m.tube([x,.09,-3.4],[x,.135,-3.4],.69,.63,0xb38379,24,9);
      m.tube([x,.134,-3.4],[x,.149,-3.4],.53,.53,0xe2b6a4,24,0);
      for(let j=0;j<7;j++){
        const a=j*TAU/7;
        const p=[x+Math.cos(a)*.34,.199,-3.4+Math.sin(a)*.34];
        m.gem(...p,.058,.076,.060,[0xffcba0,0x6ac1b5,0xd7829e][j%3],5,a,9);
      }
    }
    const rand=seeded(67);
    for(let i=0;i<235;i++){
      const [x,y,z]=centers[i%3];
      m.gem(x+(rand()-.5)*4.03,y-.113,z+(rand()-.5)*2.06,.012+rand()*.014,.006,.011,0xc0a684,4,rand()*4,0);
    }
    for(const [i,c] of centers.entries()){
      const outline=patterns[i].map(([x,z])=>[x*1.30,z*1.27]);
      for(let j=0;j<outline.length;j++){
        const a=outline[j],b=outline[(j+1)%outline.length];
        const edge=(q,y)=>add(c,[q[0],y,q[1]]);
        m.quad(edge(a,-.144),edge(b,-.144),edge(b,.115),edge(a,.115),base[i],0);
        m.tube(edge(a,.116),edge(b,.116),.038,.038,0xc18a59,8,0);
        m.tri(add(c,[0,.129,0]),edge(b,.129),edge(a,.129),0xc09465,0);
      }
      for(let j=0;j<21;j++){
        const a=rand()*TAU, d=Math.sqrt(rand())*.87;
        m.gem(c[0]+d*Math.cos(a),c[1]+.155,c[2]+d*Math.sin(a),.014,.013,.014,0x926444,4,0,0);
      }
    }
  }
  function pipe(){
    if(cookie===6||hiddenByRack(points[dot]))return;
    correction=null;
    const p=points[dot];
    ctx.cue(294+dot*28,.145,"water",.43);
    dot++;icingAge=.22;
    if(dot===points.length){
      ctx.sparkle(p,shade[cookie%3],11);
      dot=0;cookie++;slips=0;edge=false;
      if(cookie===3)aboveRack=false;
      points=all[cookie];trace=null;dragging=false;
      if(cookie===3)ctx.stage(2,3,"Pipe the fine accents");
      if(cookie===5)ctx.ui(sideView()?"The tall guard blocks the top. Look around its left edge.":"The rack guard is in the way. Look above it.",.65);
      if(cookie===6){
        aboveRack=false;
        ctx.stage(3,3,"Fill both sugar sockets");ctx.ui("Match the shapes to the two sockets on each cookie.",.78);
        ctx.cue(662,.44,"bell",.58);return;
      }
    }
    ctx.ui(cookie>=3?"Pipe the fine accent in the second color.":"Follow the bright icing tip.",(cookie+(dot/(points?.length||1)))*.13);
  }
  function distance(p,a,b){
    const v=[b[0]-a[0],b[1]-a[1]],denom=v[0]*v[0]+v[1]*v[1]||1;
    const f=clamp(((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/denom,0,1);
    return Math.hypot(p[0]-a[0]-v[0]*f,p[1]-a[1]-v[1]*f);
  }
  function gesture(phase,s,project){
    if(phase==="end"){dragging=false;trace=null;edge=false;tipAt=null;viewDrag=null;return;}
    if(cookie===6)return;
    if(phase==="down"){
      const a=project(points[Math.max(0,dot-1)]),b=project(points[dot]);
      if(activeGuard()&&(hiddenByRack(points[dot])||hiddenByRack(points[Math.max(0,dot-1)])||distance(s,a,b)>35)){
        viewDrag=s;return;
      }
      if(cookie>=3&&dot>0){
        const vx=b[0]-a[0],vy=b[1]-a[1];
        const along=((s[0]-a[0])*vx+(s[1]-a[1])*vy)/(vx*vx+vy*vy||1);
        dragging=Math.hypot(s[0]-a[0],s[1]-a[1])<23&&along<.29;
      }else dragging=distance(s,a,b)<33;
      if(!dragging){
        if(cookie>=3&&dot>0&&distance(s,a,b)<28)correction={from:points[dot],back:points[dot-1],age:1.45};
        return;
      }
      trace=s;return;
    }
    if(viewDrag){
      const dx=s[0]-viewDrag[0];
      const dy=s[1]-viewDrag[1];
      if(sideView()){
        if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)*1.3){setRackView(dx<0);viewDrag=null;}
        else if(Math.abs(dy)>36){rackReject=1.25;ctx.cue(145,.18,"wood",.42);viewDrag=null;}
      }else if(Math.abs(dy)>30){setRackView(dy<0);viewDrag=null;}
      return;
    }
    if(hiddenByRack(points[dot])){dragging=false;return;}
    if(!dragging)return;
    const previous=trace||s,target=project(points[dot]);
    const from=project(points[Math.max(0,dot-1)]);
    trace=s;
    const aw=points[Math.max(0,dot-1)], bw=points[dot];
    const dx=target[0]-from[0],dy=target[1]-from[1];
    stroke=clamp(((s[0]-from[0])*dx+(s[1]-from[1])*dy)/(dx*dx+dy*dy||1),0,1);
    tipCookie=cookie;tipAt=lerpPoint(aw,bw,stroke);
    const tolerance=[33,31,28,27,24,23][cookie];
    if(distance(s,from,target)>tolerance&&distance(target,previous,s)>tolerance*.71){
      if(!edge){slips++;edge=true;ctx.cue(125,.19,"felt",.55);}
      const back=slips>=3?points[0]:aw;
      correction={from:add(tipAt,[0,.043,0]),back,age:1.6};
      if(slips>=3){
        breaks++;slips=0;dot=0;dragging=false;trace=null;
        ctx.ui("New icing bag. Follow the dotted guide.",cookie*.13);
      }else ctx.ui("Back to the guide · "+(3-slips)+" slips left",(cookie+dot/points.length)*.13);
      return;
    }
    edge=false;
    if((cookie<3||dot===0||stroke>.86)&&distance(target,previous,s)<=tolerance*.64)pipe();
  }
  function candy(m,i,p,r,material=9,rotated=false){
    const offset=(u,h,v)=>add(p,rotated?[-v,h,u]:[u,h,v]);
    if(i===0)m.sphere(p,[r,r*.72,r],colors[i],material,20,12);
    if(i===1){
      for(const u of [-1,1])m.gem(...offset(u*r*.40,0,0),rotated?r*.64:r*.77,r*.37,rotated?r*.77:r*.64,colors[i],5,u*.42+(rotated?Math.PI/2:0),material);
      m.sphere(add(p,[0,.031,0]),[r*.29,r*.32,r*.27],0xd3576a,material,9,6);
    }
    if(i===2){
      for(const u of [-1,1])m.sphere(offset(u*r*.39,0,-r*.14),[r*.53,r*.29,r*.48],colors[i],material,12,8);
      m.gem(...offset(0,.012,r*.28),r*.57,r*.53,r*.57,colors[i],4,.785,material);
    }
  }
  const topping=(i,slot)=>slot===0?order[i]:trimOrder[i];
  const rotatedSocket=(i,slot)=>slot===1&&topping(i,slot)!==0&&sockets[i];
  const garnishPoint=(i,slot)=>add(centers[i],[slot===0?-.32:.32,.225,.25]);
  const sweetsProgress=()=>.78+decor.reduce((sum,v)=>sum+v,0)*.035;
  function crystal(i){
    if(decor[i]>=2)return;
    if(selected!==topping(i,decor[i])){
      casing=i;ctx.cue(145,.21,"wood",.58);ctx.ui("Pick the sugar shape that fits this outline.",sweetsProgress());return;
    }
    if(selected!==0&&turn!==rotatedSocket(i,decor[i])){
      casing=i;ctx.cue(186,.21,"wood",.52);ctx.ui("Turn the sugar shape to match the outline.",sweetsProgress());return;
    }
    decor[i]++;candyAge[i]=.52;selected=-1;casing=-1;
    ctx.sparkle(centers[i],shade[i],23);ctx.cue(432+i*117,.43,"bell",.65);
    if(decor.every(n=>n===2)){
      glazed=true;
      ctx.finish("Three iced cookies!",breaks?"Both icing layers and six fitted sugar decorations.":"Clean piping, fine accents and six fitted sugar decorations.",centers[1]);
    }else ctx.ui("Match the next copper outline.",sweetsProgress());
  }
  function draw(m,t,dt){
    rackReject=Math.max(0,rackReject-dt);
    viewLift=lerp(viewLift,aboveRack?1:0,reduced?1:Math.min(1,dt*7.4));
    if(glazed)showcase=Math.min(1,showcase+dt*.62);
    icingAge=Math.max(0,icingAge-dt);
    candyAge=candyAge.map(v=>Math.max(0,v-dt));
    if(correction){
      correction.age-=dt;
      if(correction.age<=0)correction=null;
      else{
        const from=add(correction.from,[0,.047,0]),back=add(correction.back,[0,.080,0]);
        ring(m,from,.115+.084*(1-correction.age/1.6),0xff9089,"xz",.016,1,23);
        ring(m,back,.16+.024*Math.sin(t*7),0xffd28c,"xz",.015,1,23);
        if(Math.hypot(...sub(from,back))>.22)gestureCue(m,from,back,t,0xfdb998);
      }
    }
    const oven=[-2.16,1.02,-4.68];
    ctx.light(oven,0xffa267,.72+.13*Math.sin(t*5.2));
    const g=activeGuard();
    if(g){
      m.box(g.x,g.y,g.z,g.width,g.height,g.depth,0x905950,0,5);
      m.box(g.x,g.y+g.height/2,g.z,g.width+.10,.067,g.depth+.047,0xdaaa69,0,4);
      for(const side of [-1,1]){
        const x=g.x+side*(g.width*.5+.029);
        m.tube([x,1.06,g.z],[x,g.y+g.height/2,g.z],.034,.034,0xa57b5a,10,4);
      }
      const lateral=sideView();
      const at=lateral?[g.x-g.width*.5,2.20,g.z+.18]:[1.00,g.y+g.height*.30,g.z+.15];
      const axis=lateral?[-1,0,0]:[0,1,0],cap=add(at,scale(axis,.45));
      m.tube(add(at,scale(axis,-.32)),cap,.034,.034,0xbf8b56,10,4);
      const knob=add(add(at,scale(axis,aboveRack?.32:-.10)),[0,0,.045]);
      m.sphere(knob,[.096,.10,.075],0xf5c781,4,16,10);
      const blocked=hiddenByRack(points[dot])||hiddenByRack(points[Math.max(0,dot-1)]);
      if(!aboveRack&&blocked){
        gestureCue(m,add(add(at,scale(axis,-.13)),[0,0,.09]),add(add(cap,scale(axis,.19)),[0,0,.09]),t,0xffd28b);
        ctx.light(knob,0xffd590,.54+.35*Math.sin(t*4)**2);
      }
      if(rackReject>0){
        const corner=[g.x,g.y+.42,g.z+.092];
        ring(m,corner,.16+.09*(1-rackReject/1.25),0xfe927a,"xy",.021,1,22);
        m.tube(add(corner,[0,-.21,0]),add(corner,[0,.21,0]),.020,.014,0xffab87,8,1);
      }
      ctx.mark("rack-view",lateral?(aboveRack?"Return from side":"Look around rack"):(aboveRack?"Lower view":"Look above rack"),knob,()=>setRackView(!aboveRack),{kind:"dot",symbol:lateral?(aboveRack?"›":"‹"):(aboveRack?"↓":"↑")});
    }
    for(let i=0;i<9;i++){
      const q=(t*.79+i*.128)%1;
      m.gem(oven[0]+.48*Math.sin(i*5.6),oven[1]-.25+q*.81,oven[2]+.10+q*.18,
        .014*(1-q),.030*(1-q),.012,i%2?0xff9e5c:0xffd4a2,4,i,1);
    }
    all.forEach((p,i)=>{
      const count=i<cookie?p.length:i===cookie?dot:0;
      const frosting=i<3?shade[i]:colors[i%3],thick=i<3?.054:.032;
      for(let j=1;j<count;j++)m.tube(p[j-1],p[j],thick,thick,frosting,9,9);
      for(let j=0;j<count;j++)m.sphere(p[j],[thick,thick,thick],frosting,9,9,6);
      if(i!==cookie)return;
      if(hiddenByRack(p[dot])||hiddenByRack(p[Math.max(0,dot-1)]))return;
      for(let j=dot;j<p.length;j++)m.sphere(p[j],[.032,.029,.032],0xe8ba82,4,7,5);
      if(dot>0){
        for(let j=1;j<6;j++){
          const q=lerpPoint(p[dot-1],p[dot],j/6);m.sphere(q,[.020,.017,.020],0xe9ba8f,1,7,5);
        }
      }
      const target=p[dot];
      if(!dragging&&(dot===0||cookie>=3)){
        const start=dot===0?add(target,[-.12,0,.19]):p[dot-1];
        gestureCue(m,add(start,[0,.035,0]),add(target,[0,.035,0]),t,0xffd893);
      }
      ring(m,target,.119+.021*Math.sin(t*6),0xffe6ad,"xz",.012,1,16);
      const tracking=dragging&&tipAt&&tipCookie===cookie&&!edge;
      const bead=tracking?tipAt:target;
      const nib=add(bead,[.039,.083,.015]), neck=add(bead,[.13,.31,.063]), upper=add(bead,[.35,.75,.25]);
      m.tube(nib,neck,.045,.099,0xd3ac8f,12,4);
      m.tube(neck,upper,.098,.208,colors[cookie%3],16,10);
      m.tube(upper,add(upper,[.038,.079,.032]),.206,.116,0xdca994,15,9);
      if(tracking&&dot>0&&stroke>.02)m.tube(p[dot-1],bead,thick*.89,thick,frosting,9,9);
      const drop=.040+icingAge*.025;
      m.sphere(bead,[drop,drop*.91,drop],0xffecc2,1,10,7);
      if(icingAge)ctx.light(add(bead,[0,.20,0]),0xffd2a0,icingAge*2.1);
      ctx.mark("ice","Pipe dot "+(dot+1)+" of "+p.length,target,pipe,{kind:"trace"});
      if(dot>0)ctx.mark("ice-start","Icing stroke start",p[dot-1],()=>{},{kind:"trace"});
    });
    if(cookie!==6)return;
    centers.forEach((p,i)=>{
      for(let slot=0;slot<decor[i];slot++){
        const q=garnishPoint(i,slot),shape=topping(i,slot);
        const age=candyAge[i]/.52,height=age*.61;
        candy(m,shape,add(q,[0,slot===decor[i]-1?height:0,0]),.152*(1+.21*Math.sin(age*Math.PI)),9,rotatedSocket(i,slot));
        if(age&&slot===decor[i]-1)ctx.light(add(q,[0,.16+height,.05]),colors[shape],.55*age);
      }
      if(decor[i]===2){
        for(let j=0;j<11;j++){
          const a=j*TAU/11,r=.29+(j%4)*.082;
          m.gem(...add(p,[r*Math.cos(a),.182,r*Math.sin(a)]),.023,.045,.022,colors[(i+j)%3],4,t+j,1);
        }
      }else{
        const q=garnishPoint(i,decor[i]),shape=topping(i,decor[i]);
        ring(m,q,.170,i===casing?0xf08895:0xf1c995,"xz",.014,4,20);
        candy(m,shape,add(q,[0,-.03,0]),.112,4,rotatedSocket(i,decor[i]));
        ctx.mark("sugar"+i,"Decorate cookie "+(i+1)+" · "+shapes[shape]+(rotatedSocket(i,decor[i])?" · Turned":""),q,()=>crystal(i),{kind:"touch"});
      }
    });
    if(!glazed)colors.forEach((_,i)=>{
      const q=[(i-1)*.77,.43,3.03];
      m.sphere(add(q,[0,-.115,0]),[.335,.048,.275],0xa28981,4,16,6);
      candy(m,i,q,.155,selected===i?1:9,selected===i&&turn);
      ctx.mark("choice"+i,"Pick "+shapes[i],add(q,[0,-.05,.381]),()=>{
        if(selected!==i)turn=false;
        selected=i;ctx.cue(419+i*81,.18);
        ctx.ui("Place the "+shapes[i].toLowerCase()+" on its outline.",sweetsProgress());
      },{kind:selected===i?"active":"label"});
    });
    if(!glazed&&selected>0)ctx.control("turn-candy","Turn sugar shape",()=>{turn=!turn;ctx.cue(282,.16,"wood",.45);},{kind:turn?"active":"label"});
  }

  function camera(){
    const still=GAME.camera;
    const blend=showcase*showcase*(3-2*showcase);
    return {
      eye:lerpPoint(lerpPoint(still.eye,sideView()?[-6.55,9.85,4.45]:[1.15,cookie===2?11.85:13.2,cookie===2?4.30:3.80],viewLift),[4.3,6.8,9.6],blend),
      at:lerpPoint(lerpPoint(still.at,[0,.81,-.82],viewLift),[0,.80,-.40],blend),
      fov:lerp(still.fov,.72,viewLift*(1-blend))
    };
  }
  return {reset,setup,draw,gesture,camera};
}
