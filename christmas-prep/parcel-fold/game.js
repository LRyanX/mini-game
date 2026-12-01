const GAME={title:"Parcel Fold",description:"Fit the Christmas toys into their crate, fold the foil paper and tie the ribbon.",accent:"#f6bf81",form:"vault",grade: 0x66bd96,palette: {sky: 0x1d4d48, haze: 0xa85f42}, saturation: 1.31, exposure: 1.12,lampColor:[1.4,.64,.28],lamps:[[-2.9,3.1,-1.2],[2.8,3.8,1.6]],light:[-.63,.67,-.34],ambient:[.56,.47,.45],key:[1,.85,.63],camera:{eye:[1.40,9.40,8.92],at:[0,.67,0],fov:.90}};
function makeGame(ctx){
  const flaps=[
    {id:"back",name:"Fold back",p:[0,.46,-2.60],axis:"z",side:-1,len:1.54,color:0xde5e55},
    {id:"front",name:"Fold front",p:[0,.46,2.59],axis:"z",side:1,len:1.54,color:0xb93c46},
    {id:"left",name:"Tuck left",p:[-1.94,.51,0],axis:"x",side:-1,len:1.29,color:0xb83943},
    {id:"right",name:"Tuck right",p:[1.94,.51,0],axis:"x",side:1,len:1.29,color:0xd24b50}
  ];
  const cols=3, rows=4, cell=.55;
  const items=[
    {label:"Bear",w:2,d:2,height:.375,tint:0xb98362},
    {label:"Train",w:1,d:3,height:.391,tint:0x638a87},
    {label:"Chocolate",w:2,d:1,height:.251,tint:0xb95564},
    {label:"Storybook",w:3,d:1,height:.251,tint:0x647baf}
  ];
  const liner=[.16,.215],lidY=.929;
  let layout=1;
  const orient=(x,z)=>layout?[cols-1-x,rows-1-z]:[x,z];
  const raised=(x,z)=>{
    const [column,row]=orient(x,z);
    return row===3||row===2&&column<2;
  };
  const point=(x,z)=>[(x-(cols-1)/2)*cell,.449,(z-(rows-1)/2)*cell];
  const floorPoint=(x,z)=>add(point(x,z),[0,raised(x,z)?liner[1]:0,0]);
  function footprint(gift,x,z){
    const w=turned?gift.d:gift.w,d=turned?gift.w:gift.d;
    const pads=[];
    for(let r=z;r<z+d;r++)for(let c=x;c<x+w;c++)pads.push(raised(c,r)?liner[1]:0);
    const y=Math.max(...pads);
    const flat=pads.every(p=>p===y);
    const clears=point(x,z)[1]+y+gift.height<lidY;
    return {w,d,y,flat,clears};
  }
  const platforms=[[-1.00,.67,2.27],[1.03,.94,2.25],[-1.15,.89,1.68],[1.02,.55,2.95]];
  let ribbonPaths;
  const shelf=()=>platforms[cargo.length%platforms.length];
  let cargo, queue, turned, packFlash, dragFrom, preview, viewBlend, carried, settled;
  let folded, first, plan, step, ribbon, flash, tension, holding, releaseAt, foldTime, finishTime, seam, threaded, threading;
  function reset(){
    layout=1-layout;
    cargo=[];turned=false;packFlash=null;dragFrom=null;preview=null;viewBlend=0;carried=null;settled=false;
    const shortFirst=Math.random()<.5;
    queue=[items[shortFirst?2:3],items[0],items[1],items[shortFirst?3:2]];
    first=Math.floor(Math.random()*4);
    const side=2+Math.floor(first/2);
    first%=2;plan=[first,1-first,side,5-side];folded=[0,0,0,0];step=0;ribbon=false;flash=0;
    const offset=side===2?-.39:.39;
    const eyelet=[offset,1.73,.25];
    ribbonPaths=[[[-1.08,1.70,.16],[1.08,1.70,.16]],[[.04,1.73,-1.03],eyelet],[eyelet,[.04,1.73,1.10]]];
    tension=0;holding=false;releaseAt=.69+Math.random()*.26;foldTime=0;finishTime=0;
    seam=0;threaded=0;threading=false;
    ctx.stage(1,3,"Pack the crate");
    ctx.ui("Take a toy from its shelf.",0);
  }
  function setup(m){
    // Roll dispensers and a deep packing alcove explain where the paper comes from.
    for(const side of [-1,1]){
      const x=side*2.96,z=-2.71;
      m.box(x,.43,z,1.12,.65,.92,0x644d41,0,5);
      m.box(x,.77,z,1.19,.10,.96,0x9c7658,0,5);
      m.box(x,.45,z+.46,.97,.48,.065,0x537464,0,5);
      m.tube([x-.13,.49,z+.52],[x+.13,.49,z+.52],.034,.033,0xb49b72,8,4);
      m.tube([x-.50,1.01,z],[x+.49,1.01,z],.24,.25,side>0?0xc9636b:0xb98652,19,9);
      m.tube([x+.485,1.01,z],[x+.54,1.01,z],.10,.09,0xdfc298,19,5);
    }

    // Stepped toy shelves feed this packing bench. The crate sits below the toys.
    m.box(0,2.12,-5.08,10.9,5.03,.22,0x45615c,0,5);
    m.box(-4.2,1.3,-.94,.25,3.84,8.15,0x466359,0,5);
    for(const z of [-4.65,-3.75]){
      for(const x of [-4.23,4.24])m.box(x,1.4,z,.14,3.38,.17,0x8d7356,0,5);
    }
    for(const y of [1.25,2.44,3.63]){
      m.box(0,y,-4.16,8.61,.135,.93,0xa06d47,0,5);
      for(let i=0;i<7;i++){
        const x=(i-3)*1.14,w=.52+.14*((i+Math.round(y))%3),h=w*.81, z=-4.14+(i%2)*.19;
        m.box(x,y+.078+h*.5,z,w,h,w,[0xb15464,0x779b7b,0xcea475][i%3],0,9);
        m.box(x,y+.084+h,z,.090,.018,w+.02,0xe3bf86,0,9);
        m.box(x,y+.087+h,z,w+.02,.018,.070,0xe3bf86,0,9);
      }
    }
    platforms.forEach(([x,y,z],i)=>{
      m.box(x,y-.175,z,1.42,.29,1.05,i%2?0x8f624b:0x734f46,0,5);
      m.box(x,y-.016,z,1.39,.051,1.048,0xa37a59,0,5);
      for(const dx of [-.50,.50])m.box(x+dx,(y-.29)*.5,z,.12,y-.25,.76,0x59413a,0,5);
    });
    // Folded paper, wrapped stock and woven trim share the crate's workspace.
    for(const side of [-1,1]){
      const x=side*3.48;
      for(let i=0;i<3;i++){
        const z=1.0+i*.28,y=.12+i*.044;
        m.box(x,y,z,.90,.055,2.42,[0xb75661,0xd7aa81,0x38685c][i],side*.18,10);
        m.box(x,y+.03,z+.78,.87,.010,.026,0xc7a472,side*.18,4);
      }
      for(let i=0;i<3;i++){
        const z=-3.74+i*.48,y=.17+i*.05, size=.46-i*.07;
        m.box(x,y,z,size,.31+i*.09,size,[0xbe465d,0x558877,0xc57b4d][i],0,9);
        m.box(x,y+.16+i*.045,z,.079,.014,size+.01,0xe7bd82,0,4);
        m.box(x,y+.163+i*.045,z,size+.01,.015,.061,0xe7bd82,0,4);
      }
    }
    for(const z of [-3.02,3.17])m.box(0,.318,z,5.24,.008,.016,0xc9a374,0,4);
    for(const x of [-2.57,2.57])m.box(x,.318,.07,.015,.009,6.23,0xc9a374,0,4);
    plankTop(m,0x925837,.05,8.8,10);
    m.box(0,.19,.04,5.42,.16,6.40,0x283f38,0,10);
    m.box(0,.295,.04,5.33,.035,6.31,0x537267,0,10);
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

  }
  const packed=()=>cargo.length===items.length;
  function camera(){
    const far=GAME.camera, near={eye:[.75,7.24,7.65],at:[0,.50,.50],fov:.86};
    return {eye:lerpPoint(near.eye,far.eye,viewBlend),at:lerpPoint(near.at,far.at,viewBlend),fov:lerp(near.fov,far.fov,viewBlend)};
  }
  function cursorCell(s,project){
    let found=null,nearest=36;
    for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
      const q=project(floorPoint(x,z)),d=Math.hypot(s[0]-q[0],s[1]-q[1]);
      if(d<nearest){found={x,z};nearest=d;}
    }
    return found;
  }
  function gesture(phase,s,project){
    if(packed()){
      if(step!==4||seam===ribbonPaths.length||ribbon)return;
      const [start,end]=ribbonPaths[seam].map(project),x=end[0]-start[0],y=end[1]-start[1];
      const f=clamp(((s[0]-start[0])*x+(s[1]-start[1])*y)/(x*x+y*y),0,1);
      const close=Math.hypot(s[0]-start[0]-x*f,s[1]-start[1]-y*f)<(seam===0?31:22);
      if(phase==="down")threading=close&&f<.25;
      if(phase==="end")threading=false;
      if(phase!=="move"||!threading)return;
      if(!close||f<threaded-.23){threading=false;threaded=0;ctx.ui("Follow the lit ribbon seam.",progress());return;}
      threaded=Math.max(threaded,f);
      if(threaded>.87){
        seam++;threaded=0;threading=false;ctx.cue(422+seam*105,.26,"paper",.60);
        ctx.ui(seam===ribbonPaths.length?"Hold the ribbon. Release at the gold mark.":"Follow the ribbon through the brass eyelet.",progress());
      }
      return;
    }
    if(phase==="down"){
      const toy=project(add(shelf(),[0,.19,0]));
      dragFrom=Math.hypot(s[0]-toy[0],s[1]-toy[1])<67?s:null;
      return;
    }
    if(!dragFrom)return;
    if(phase==="move"){
      preview=cursorCell(s,project);
      const h=preview ? .74 : shelf()[1]+.24;
      carried=carryPoint(s,h);
      return;
    }
    const cell=cursorCell(s,project);
    if(cell&&Math.hypot(s[0]-dragFrom[0],s[1]-dragFrom[1])>19)fit(cell.x,cell.z);
    dragFrom=null;preview=null;carried=null;
  }
  function carryPoint(screen,height){
    const {eye,at,fov}=camera();
    const across=unit(cross([0,1,0],sub(eye,at)));
    const forward=unit(sub(at,eye)),up=cross(across,forward);
    const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h;
    const lens=Math.tan(fov/2)*Math.max(1,.47/aspect);
    const ray=add(add(forward,scale(across,(2*screen[0]/w-1)*lens*aspect)),scale(up,(1-2*screen[1]/h)*lens));
    if(Math.abs(ray[1])<.05)return shelf();
    const p=add(eye,scale(ray,(height-eye[1])/ray[1]));
    return [clamp(p[0],-2.2,2.2),height,clamp(p[2],-1.5,3.9)];
  }
  const progress=()=>.45+.32*step/4+.18*seam/ribbonPaths.length;
  function fit(x,z){
    const gift=queue[cargo.length];
    if(!gift)return;
    const {w,d,y,flat,clears}=footprint(gift,x,z);
    if(x+w>cols||z+d>rows||cargo.some(v=>x<v.x+v.w&&v.x<x+w&&z<v.z+v.d&&v.z<z+d)){
      packFlash={x,z,w,d,left:.96};ctx.cue(135,.25,"wood",.62);ctx.ui("That won't fit. Rotate or lift the last toy.",cargo.length/10);return;
    }
    if(!flat||!clears){
      packFlash={x,z,w,d,left:.94,height:true,tooTall:flat,top:point(x,z)[1]+y+gift.height};
      ctx.cue(158,.29,"wood",.62);ctx.ui(flat?"Too tall for the lid here. Find the deep pocket.":"The toy rocks across the step. Find a level pocket.",cargo.length/10);return;
    }
    const p=add(point(x+(w-1)*.5,z+(d-1)*.5),[0,y,0]);
    cargo.push({gift,p,x,z,w,d,turned,from:carried||shelf(),age:0});
    if(packed())ctx.stage(2,3,"Fold the foil");
    turned=false;packFlash=null;settled=false;
    ctx.cue(198+cargo.length*42,.22,"wood",.74);
    ctx.cue(392+cargo.length*48,.34,"bell",.40,.10);
    ctx.ui(packed()?"Toys snug. Fold the gold-edged flap first.":"Fit the next shelf toy.",cargo.length/10);
  }
  function toy(m,gift,p,w,d,turn=false){
    const [x,y,z]=p,t=gift.tint;
    m.box(x,y+.083,z,w*cell-.066,.18,d*cell-.066,t,0,9);
    if(gift.label==="Bear"){
      const f=[x,y+.23,z+.08];
      m.sphere(f,[.302,.142,.236],t,10,24,12);
      m.sphere(add(f,[0,.031,-.23]),[.158,.112,.135],t,10,20,12);
      for(const dx of [-.13,.13])m.sphere(add(f,[dx,.001,-.35]),[.068,.057,.065],0xdaab7a,10,11,7);
      m.sphere(add(f,[0,.129,-.228]),[.093,.02,.049],0xe3bd92,9,12,7);
      for(const dx of [-.060,.060])m.sphere(add(f,[dx,.129,-.267]),[.018,.016,.018],0x241e25,9,12,7);
      m.sphere(add(f,[0,.147,-.214]),[.026,.016,.020],0x463029,9,12,7);
    }else if(gift.label==="Train"){
      const offset=turn?[.30,0,0]:[0,0,.30];
      const a=sub(p,offset),b=add(p,offset);
      m.tube(add(a,[0,.20,0]),add(b,[0,.20,0]),.146,.146,0x567879,13,9);
      m.tube(add(a,[0,.23,0]),add(a,[0,.39,0]),.058,.075,0xc5a16f,10,4);
      m.sphere(add(a,[0,.20,0]),[.14,.13,.14],0x35a086,9,18,10);
      for(const side of [-1,1])for(const u of [.23,.69]){
        const c=add(lerpPoint(a,b,u),turn?[0,.078,side*.146]:[side*.146,.078,0]);
        const q=add(c,turn?[0,0,side*.030]:[side*.030,0,0]);
        m.tube(c,q,.067,.072,0xa63640,16,9);
      }
    }else{
      for(const direction of [-1,1])m.box(x,y+.198,z+direction*(d*cell*.21),w*cell-.075,.047,.026,0xe4bd81,0,9);
      star(m,[x,y+.221,z],gift.label==="Storybook"?.15:.12,0xf0d1a1,"xz",4);
    }
  }
  function crate(m){
    m.box(0,.296,0,1.92,.20,2.51,0x704a55,0,5);
    for(const x of [-.904,.904])m.box(x,.525,0,.105,.35,2.44,0x8e665a,0,5);
    for(const z of [-1.173,1.173])m.box(0,.525,z,1.76,.35,.10,0x986b59,0,5);
  }
  function pack(m,t,dt){
    crate(m);
    const corners=[[-.875,lidY,-1.15],[.875,lidY,-1.15],[.875,lidY,1.15],[-.875,lidY,1.15]];
    for(let i=0;i<4;i++)m.tube(corners[i],corners[(i+1)%4],.012,.012,packFlash?.height?0xf4a295:0xe6bc6d,8,packFlash?.height?1:4);
    for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
      const p=floorPoint(x,z),bad=packFlash?.x===x&&packFlash?.z===z;
      const active=preview?.x===x&&preview?.z===z;
      if(raised(x,z))m.box(p[0],p[1]-liner[0]/2,p[2],.52,liner[0],.52,0xa37454,0,5);
      m.box(p[0],p[1]-.013,p[2],.507,.034,.501,bad?0x9c394c:active?0xe6bb92:raised(x,z)?0xcca15b:0x4b8074,0,10);
      m.sphere(add(p,[0,.014,0]),[.030,.010,.030],0xddb789,4,8,5);
      ctx.mark("crate"+x+" "+z,"Box cell "+(String.fromCharCode(65+x))+(z+1),add(p,[0,.081,0]),()=>fit(x,z),{kind:"touch"});
    }
    const [deepX,deepZ]=orient(2,1);
    ctx.mark("deep-pocket","Long recessed pocket",floorPoint(deepX,deepZ),()=>{},{kind:"trace"});
    drawCargo(m,dt);
    if(packFlash){packFlash.left-=dt;if(packFlash.left<=0)packFlash=null;}
    const g=queue[cargo.length],w=turned?g.d:g.w,d=turned?g.w:g.d;
    const pad=shelf(), spare=add(pad,[0,.035*Math.sin(t*5),0]);
    toy(m,g,carried||spare,w,d,turned);
    if(cargo.length===0&&!carried){
      const landing=g.d===1&&g.w===3?[1,3]:[.5,2];
      const dst=add(point(...orient(...landing)),[0,liner[1]+.16,0]);
      gestureCue(m,add(pad,[0,.26,0]),dst,t);
      ring(m,dst,.16+.04*Math.sin(t*6),0xf8d78d,"xz",.016,1,22);
    }
    if(packFlash?.height){
      const f=packFlash,foot=point(f.x+(f.w-1)/2,f.z+(f.d-1)/2);
      if(f.tooTall){
        const edge=add(foot,[0,lidY-foot[1],0]);
        ring(m,edge,.24+.06*Math.sin(t*8),0xff967c,"xz",.023,1,24);
        m.tube(edge,add(edge,[0,f.top-lidY+.08,0]),.023,.012,0xffbd8c,7,1);
        m.sphere(edge,[.049,.025,.049],0xff746f,1,10,6);
      }else{
        for(let z=f.z;z<f.z+f.d;z++)for(let x=f.x;x<f.x+f.w;x++){
          const p=floorPoint(x,z);
          if(raised(x,z))ring(m,add(p,[0,.051,0]),.16,0xff9b83,"xz",.015,1,18);
          else gestureCue(m,add(p,[0,.24,0]),add(p,[0,.02,0]),t,0xffd091);
        }
      }
    }
    if(packFlash&&!packFlash.height){
      const f=packFlash, a=point(f.x-.47,f.z-.47),b=point(f.x+f.w-.53,f.z+f.d-.53),y=.73;
      const corners=[[a[0],y,a[2]],[b[0],y,a[2]],[b[0],y,b[2]],[a[0],y,b[2]]];
      for(let i=0;i<corners.length;i++)m.tube(corners[i],corners[(i+1)%4],.013,.013,0xff8c83,7,1);
    }
    if(packFlash)ring(m,add(pad,[0,.14,.04]),.27+.035*Math.sin(t*6),0xeeca93,"xz",.016,1,24);
    ctx.mark("current","Rotate "+g.label,add(pad,[0,.31,.31]),()=>{turned=!turned;ctx.cue(241,.23,"paper",.61);},{kind:"active",caption:"↻ "+g.label});
    if(cargo.length)ctx.control("unpack","Lift last toy",()=>{
      cargo.pop();turned=false;packFlash=null;ctx.cue(214,.21,"paper",.61);ctx.ui("Try the fit in a different space.",cargo.length/10);
    });
  }
  function drawCargo(m,dt){
    cargo.forEach(v=>{
      const last=v.age;
      v.age=Math.min(1,v.age+dt*3.8);
      const blend=reduced?1:1-Math.pow(1-v.age,3);
      const p=lerpPoint(v.from,v.p,blend);
      p[1]+=(reduced?0:Math.sin(Math.PI*v.age)*.24);
      toy(m,v.gift,p,v.w,v.d,v.turned);
      if(last<.92&&v.age>=.92)ctx.sparkle(v.p,v.gift.tint,7);
    });
  }
  function fold(i){
    if(i!==plan[step]){
      flash=.38;ctx.ui("Fold from the fewest brass stamps to the most.",progress());
      ctx.cue(170,.28,"paper",.65);return;
    }
    folded[i]=.012;foldTime=.42;
    step++;
    if(step===4)ctx.stage(3,3,"Cross and tie the ribbon");
    ctx.cue(260+step*48,.31,"paper",.78);
    ctx.ui(step===4?"Draw the ribbon from the gold bead.":"Fold the flaps in stamp order.",progress());
  }
  function giftBody(m){
    const points=[];
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2;
      const cx=Math.cos(a+Math.PI/4)>0?1.24:-1.24;
      const cz=Math.sin(a+Math.PI/4)>0?1.21:-1.21;
      for(let i=0;i<=7;i++){
        const angle=a+i*Math.PI/14;
        points.push([cx,cz,Math.cos(angle),Math.sin(angle)]);
      }
    }
    const levels=[[.32,.033],[.39,.092],[1.54,.093],[1.63,.030]];
    const at=([x,z,u,v],i)=>[x+u*levels[i][1],levels[i][0],z+v*levels[i][1]];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      const shade=step>=4?0xba2d4e:0xa57255;
      for(let j=1;j<levels.length;j++)m.quad(at(a,j-1),at(a,j),at(b,j),at(b,j-1),shade,step>=4?9:5);
      m.tri([0,1.63,0],at(b,3),at(a,3),shade,step>=4?9:5);
    }
  }
  function draw(m,t,dt){
    if(!packed()){pack(m,t,dt);return;}
    if(!settled){
      drawCargo(m,dt);
      if(!cargo.every(v=>v.age>=1)){crate(m);return;}
      settled=true;
    }
    viewBlend=lerp(viewBlend,1,Math.min(1,dt*5.5));
    giftBody(m);
    flash=Math.max(0,flash-dt);
    foldTime=Math.max(0,foldTime-dt);
    if(holding)tension=Math.min(1.36,tension+dt);
    if(ribbon)finishTime+=dt;
    flaps.forEach(({p,axis,side,len,color,name},i)=>{
      if(folded[i]>.0)folded[i]=Math.min(1,folded[i]+dt*2.9);
      const f=folded[i], base=1.34, width=axis==="z"?1.30:1.16;
      const origin=f<.5?.34+f*2*1.31:1.65;
      const a1=[-width,origin,side*base],a2=[width,origin,side*base];
      const delta=Math.cos(f*Math.PI)*len, elevation=Math.sin(f*Math.PI)*len;
      const b1=[-width,origin+elevation,side*(base+delta)],b2=[width,origin+elevation,side*(base+delta)];
      const map=q=>axis==="x"?[q[2],q[1]+.02,q[0]]:q;
      m.quad(...[a1,b1,b2,a2].map(map),color,9);
      m.quad(...[a2,b2,b1,a1].map(q=>map(add(q,[0,.015,0]))),color,9);
      const rank=plan.indexOf(i)+1;
      m.tube(map(b1),map(b2),.016,.016,step===0&&rank===1?0xffd185:0x9e594b,6,step===0&&rank===1?1:4);
      for(let j=1;j<=5;j++)for(let k=1;k<=2;k++){
        const point=lerpPoint(lerpPoint(a1,a2,j/6),lerpPoint(b1,b2,j/6),k/3);
        point[1]+=.019;
        star(m,map(point),.065,0xf5c494,"xz",4);
      }
      if(!f&&step<4){
        const stamp=add(p,[0,.09,0]);
        for(let j=0;j<rank;j++)m.sphere(add(stamp,[(j-(rank-1)/2)*.13,0,0]),[.040,.025,.040],0xffd276,1,10,7);
        ctx.mark("fold"+i,name+" · "+rank+" stamps",p,()=>fold(i),{kind:step===0&&rank===1&&!flash?"active":"label",caption:"•".repeat(rank),disabled:foldTime>0});
      }
    });
    function release(){
      holding=false;
      if(Math.abs(tension-releaseAt)>.19){
        ctx.cue(138,.31,"paper",.65);
      ctx.ui(tension<releaseAt?"Hold a little longer.":"A little less tension.",progress());
        tension=0;return;
      }
      ribbon=true;ctx.cue(524,.45,"paper");ctx.finish("Gift wrapped!","Four toys packed flat under a hand-tied gold ribbon.",[0,1.90,0]);
    }
    if(step===4&&!ribbon)ribbonPaths.forEach(([a,b],i)=>{
      if(i>seam)return;
      if(i<seam){m.tube(a,b,.041,.039,0xe6a938,12,9);return;}
      const tip=lerpPoint(a,b,threaded);
      if(i>0)ring(m,ribbonPaths[1][1],.103,0xe5ab50,"xz",.018,4,24);
      if(!threading)gestureCue(m,a,b,t,0xe8c15e);
      m.tube(a,b,.014,.014,0x956132,8,4);
      for(let k=1;k<8;k++)m.sphere(lerpPoint(a,b,k/8),[.023,.018,.023],0xe3b456,1,9,6);
      if(threaded>0)m.tube(a,tip,.033,.030,0xf3b938,11,9);
      m.sphere(tip,[.065,.046,.065],0xffd479,1,12,8);
      ctx.mark("seam-start","Ribbon start",a,()=>{},{kind:"trace"});
      ctx.mark("seam-end","Ribbon end",b,()=>{},{kind:"trace"});
    });
    if(step===4&&seam===ribbonPaths.length&&!ribbon){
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
      m.box(0,1.70,0,2.69,.054,.26,0xf2b749,0,9);
      for(let i=0;i<24;i++){
        const a=i/24*TAU+t*.5,r=1.41+.12*Math.cos(i*5.1+t*3);
        const y=1.72+(i%6)*.11+.45*Math.min(1,finishTime)*Math.sin(t*1.6+i);
        m.gem(Math.cos(a)*r,y,Math.sin(a)*r,.026,.059,.026,0xffd696,4,a,1);
      }
      m.box(0,1.73,0,.25,.054,2.72,0xf2b749,0,9);
      for(const s of [-1,1]){
        m.oval(s*.26,1.89,0,.28,.19,.12,0xe9af53,s*.34,9,20);
        m.tube([0,1.84,0],[s*.36,1.743,.42],.05,.11,0xc88a3f,10,9);
      }
    }
  }
  return {reset,setup,draw,camera,gesture};
}
