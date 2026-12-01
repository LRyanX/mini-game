const GAME={
  finishStyle:"quiet",foley:{brush:{gain:0.6,lowpass:4450},grit:{gain:0.49,lowpass:4200},rinse:{gain:0.53,lowpass:5940},polish:{gain:0.48,lowpass:3170},glass:{gain:0.26,lowpass:4650}},title:"Riverstone Polish",description:"Turn a jade stone to uncover mineral seams. Brush, pick, rinse and buff each face.",
  presentation:"stone",backdrop:"river-grotto.jpg",accent:"#9ef4d9",form:"dive",grade: 0x52c99d,
  palette: {sky: 0x112841, haze: 0x257079}, saturation: 1.25, exposure: 1.10,light:[-.50,.70,.49],ambient:[.39,.52,.55],key:[.83,1.05,.99],
  lampColor:[1.21,.75,.44],lamps:[[-2.0,3.52,1.47],[2.5,3.7,-1.84]],
  camera:{eye:[.45,7.68,10.1],at:[0,1.03,0],fov:.66}
};
function makeGame(ctx){
  const diameters=[1.79,.97,1.225], center=[0,1.22,-.17];
  const landmarks=[[0,.49],[-.96,.40],[1.16,.38],[2.79,.26],[-.38,-.92],[2.73,-.88],[.28,.88],[2.62,.74]];
  const alternateLandmarks=[[.29,.48],[-.88,.44],[.87,.42],[-1.54,.23],[.89,-.92],[-2.14,-.88],[-.19,.89],[-1.74,.69]];
  const colors=[0xa9d690,0x9edaff,0xa0f7d9], names=["Brush","Salt pick","Buff pad"];
  const seamFaces=[[0,1,2],[3,6,7],[4,5]];
  let patches, state, yaw, pitch, yawGoal, pitchGoal, previous, contact, warning, time, cueAt, done, proof, finale, touch, orbiting;
  let shifted=true;
  function reset(){
    shifted=!shifted;
    const salt=Math.random()<.5?[1,3,5]:[2,3,4];
    patches=(shifted?alternateLandmarks:landmarks).map(([a,e],i)=>({a,e,type:salt.includes(i)?1:0,clear:0,wash:0,shine:0}));
    state=0;yaw=0;pitch=0;yawGoal=0;pitchGoal=0;previous=null;contact=-1;warning=null;time=0;cueAt=0;done=false;proof=0;finale=0;touch=null;orbiting=false;
    ctx.stage(1,3,"Clean the crown seams");
    ctx.ui("Brush moss. Pick blue crystals.",0);
  }
  const ratio=()=>patches.reduce((r,p)=>r+p.clear+p.wash+p.shine,0)/(patches.length*3);
  const orientationHint=()=>patches.filter(p=>p.e>=0).every(p=>p.shine===1)?"Tilt down to clean the underside.":"Turn the stone to see the hidden faces.";
  const toolFor=p=>p.clear<1?p.type:p.wash<1?4:2;
  const toolLabels=["Moss","Salt","Buff","","Rinse"];
  const nextFace=()=>seamFaces.findIndex(face=>face.some(i=>patches[i].shine<1));
  function grainEnds(patch){
    const {a,e}=patch;
    return [surface(a-.23,e-.044,.044),surface(a+.23,e+.043,.044)];
  }
  function rotate(v){
    const [x,y,z]=v,c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
    const q=z*c-x*s;
    return [x*c+z*s,y*a-q*b,y*b+q*a];
  }
  function surface(a,e,inset=0){
    const curve=.96+.062*Math.sin(a*3+.64)*Math.cos(e*2)+.038*Math.cos(a*5-e*3);
    const raw=[diameters[0]*Math.sin(a)*Math.cos(e),diameters[1]*Math.sin(e),diameters[2]*Math.cos(a)*Math.cos(e)];
    return add(center,rotate(scale(raw,curve+inset)));
  }
  function direction(a,e){
    return unit(rotate([Math.sin(a)*Math.cos(e)/diameters[0],Math.sin(e)/diameters[1],Math.cos(a)*Math.cos(e)/diameters[2]]));
  }
  function exposed(p){
    return dot(direction(p.a,p.e),unit(sub(GAME.camera.eye,surface(p.a,p.e))))>.21;
  }
  function setup(m){
    // A shallow spillway and layered banks extend the painting into the working pool.
    for(let i=0;i<8;i++){
      const x=-2.61+(i-3.5)*.14,z=-3.79+.12*Math.cos(i*.8),h=.91+.17*Math.sin(i*5);
      m.oval(x,h*.49,z,.27,h*.56,.32,0x52645f,.23+i*.34,13,11);
      m.oval(x,h,z-.08,.24,.10,.31,0x718474,.35*i,13,12);
    }
    for(let i=0;i<9;i++){
      const x=2.20+i*.16,z=-4.20-i*.11;
      m.oval(x,.28+i*.10,z,.57,.23+i*.071,.39+i*.019,0x465d61,i*.30,13,14);
    }

    // The painted gorge is distant. Slate ledges and reeds occupy real near and mid-depth.
    const bank=seeded(116);
    for(const side of [-1,1]){
      for(let i=0;i<13;i++){
        const z=-6.7+i*.64, x=side*(3.12+bank()*.94+(i>9?.30:0)),w=.34+bank()*.63;
        const h=.19+bank()*.56;
        m.oval(x,.095+h*.47,z,w,h,.35+bank()*.43,0x405861,bank()*5,13,13);
        m.oval(x,.10+h*.86,z-.08,w*.54,h*.16,.32,0x526e64,bank()*2,13,11);
        if(i%4===0){
          for(let j=0;j<4;j++){
            const t=[x-.11+j*.081,.29+h,z+.12-j*.082];
            m.tube(t,add(t,[-side*.13,.24+bank()*.28,.12]),.018,.003,0x638b71,6,8);
          }
        }
      }
    }
    const water=.118;
    m.quad([-9,water,-12],[-9,water,9],[9,water,9],[9,water,-12],0x416473,12);
    const rockTint=[0x3b4c59,0x495a60,0x314554,0x3a5260];
    m.oval(0,.191,-.20,1.47,.139,1.07,0x445659,.38,13,15);
    m.oval(-.38,.194,.10,1.20,.119,.86,0x536561,.66,13,14);
    m.oval(.45,.185,.19,.97,.105,.76,0x4e5e64,-.53,13,12);
    const trays=[[-1.12,2.09],[0,2.42],[1.12,2.09]];
    trays.forEach(([x,z],i)=>{
      m.oval(x,.153,z,.48,.155,.405,rockTint[i],i*.51,13,14);
      m.oval(x-.27,.124,z+.21,.34,.116,.31,rockTint[i+1],.51+i*.27,13,12);
      m.oval(x+.09,.155,z-.31,.37,.090,.33,0x3b5651,i*.18,13,10);
      m.tube([x-.23,.269,z-.14],[x+.22,.248,z-.20],.009,.006,0x7b9580,6,8);
    });
    m.tube([0,.281,-.17],[0,.327,-.17],.89,.81,0x486060,21,13);
    const rnd=seeded(72);
    for(let i=0;i<36;i++){
      const side=i%2?1:-1,a=rnd()*TAU,r=2.39+rnd()*.72,d=.07+rnd()*.15,x=side*r+.29*Math.sin(a),z=-.78+rnd()*3.84;
      m.oval(x,.168,z,d,d*(.28+rnd()*.7),d*.74,rockTint[i%4],rnd()*4,8,7);
      if(i%4===0)m.oval(x,.199,z,d*.82,d*.18,d*.53,0x657d64,rnd()*4,10,6);
    }
    for(let i=0;i<9;i++){
      const x=-2.54-.25*Math.sin(i),z=2.49+(i*.104),h=.39+.47*Math.sin(i*.61)**2;
      const a=[x,.14,z],b=[x+.07,h*.67,z-.07],c=[x+.16,h+.14,z-.19];
      m.tube(a,b,.012,.008,0x5b8971,5,8);
      m.tube(b,c,.008,.004,0x74a075,5,8);
    }
  }
  function choose(i){
    state=i;contact=-1;previous=null;touch=null;orbiting=false;
    for(const name of ["brush","rinse","polish"])ctx.stopTexture(name);
    const sounds=["brush","grit","polish","grit","glass"];
    ctx.foley(sounds[i],{amount:.30,pan:i===0?-.46:i===2?.45:0,rate:.82+i*.07});
    if(i===3)ctx.ui("Drag sideways to turn. Drag down to tilt.",ratio());
    else ctx.ui(["Brush the green moss.","Lift the blue crystals.","Buff the rinsed jade seams.","","Rinse the grit from the bare jade."][i],ratio());
  }
  function markFailure(i,message,reason){
    if(warning?.i!==i||warning.until<time){
      warning={i,reason,until:time+1.55};
      ctx.foley("grit",{amount:.27,rate:.69,pan:surface(patches[i].a,patches[i].e)[0]*.27});ctx.ui(message,ratio());
    }
  }
  function rub(i,amount){
    if(done||state===3)return;
    const patch=patches[i];
    if(!exposed(patch)||patch.shine===1)return;
    if(patch.e<0&&nextFace()<2){
      markFailure(i,"Restore the upper seams before the underside.","turn");return;
    }
    const need=toolFor(patch);
    if(state!==need){
      markFailure(i,["Moss needs the brush.","Blue salt needs the pick.","Use the pad on rinsed jade.","","Rinse the grit before buffing."][need],need);return;
    }
    const field=need===2?"shine":need===4?"wash":"clear";
    if(warning?.i===i)warning=null;
    patch[field]=clamp(patch[field]+amount*(need===1?.85:1),0,1);
    touch={i,need,at:time,force:Math.min(1,amount*4.9),stride:(touch?.stride||0)+amount};
    if(time>=cueAt){
      const pan=surface(patch.a,patch.e)[0]*.35;
      if(need===1)ctx.foley("grit",{amount:.32+touch.force*.34,pan,rate:.76+patch[field]*.27});
      if(need===4)ctx.foley("glass",{amount:.13+touch.force*.09,pan:pan*.78,rate:.69+patch[field]*.16});
      cueAt=time+.17;
    }
    if(patch[field]===1){
      ctx.sparkle(surface(patch.a,patch.e,.04),(colors[need]??0xabe8f1),need===2?13:8);
      const pan=surface(patch.a,patch.e)[0]*.32;
      ctx.foley(need===1?"grit":"glass",{amount:need===2?.30:.24,pan,rate:.81+need*.055});
      if(need===2){
        proof++;
        const face=nextFace();
        if(face>=0)ctx.stage(face+1,3,["Clean the crown seams","Turn and polish the shoulder","Turn over to finish the underside"][face]);
      }
      if(proof===patches.length){
        done=true;ctx.finish("Stone polished!","Eight jade seams restored, including both hidden beneath the stone.",center);return;
      }
      ctx.ui(patch.shine===1?orientationHint():patch.wash===1?"Clean jade. Switch to the buff pad.":"Grit left. Rinse before buffing.",ratio());
    }else ctx.ui(need===2?"Buff the jade seam.":need===4?"Rinsing away grit…":need===1?"Lifting the salt…":"Brushing the moss…",ratio());
  }
  function gesture(phase,p,project){
    if(phase==="end"){previous=null;contact=-1;orbiting=false;return;}
    if(phase==="down"){
      previous=p;
      if(state===3)return;
      let closest=53;
      for(let i=0;i<patches.length;i++){
        const site=patches[i];
        if(!exposed(site)||site.shine===1)continue;
        const q=project(surface(site.a,site.e,.025)),d=Math.hypot(q[0]-p[0],q[1]-p[1]);
        if(d<closest){contact=i;closest=d;}
      }
      if(contact<0){
        const pivot=project(center);
        const radius=Math.hypot((p[0]-pivot[0])*.69,p[1]-pivot[1]);
        orbiting=radius>62&&radius<131;
        ctx.ui(orientationHint(),ratio());
      }
      return;
    }
    if(!previous)return;
    const dx=p[0]-previous[0],dy=p[1]-previous[1],distance=Math.hypot(dx,dy);
    previous=p;
    if(state===3||orbiting){
      yawGoal+=dx*.014;
      pitchGoal=clamp(pitchGoal-dy*.014,-1.37,1.37);
      if(time>=cueAt&&distance>2){ctx.foley("grit",{amount:Math.min(.41,.16+distance*.006),rate:.63,pan:Math.max(-.46,Math.min(.46,dx*.02))});cueAt=time+.21;}
    }else if(contact>=0&&distance>1){
      const site=patches[contact],q=project(surface(site.a,site.e,.025));
      if(Math.hypot(q[0]-p[0],q[1]-p[1])<83){
        if((site.type===1||site.e<0)&&toolFor(site)===2&&state===2){
          const [endA,endB]=grainEnds(site).map(project),a=endB[0]-endA[0],b=endB[1]-endA[1];
          const direction=(dx*a+dy*b)/(distance*Math.hypot(a,b));
          if((site.e<0?direction:Math.abs(direction))<.58){markFailure(contact,"Buff along the lit mineral vein.","grain");return;}
        }
        rub(contact,Math.min(.21,distance*.013));
      }
    }
  }
  function body(m){
    const rings=23, sides=50;
    for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
      const a=i/sides*TAU,b=(i+1)/sides*TAU,lo=(j/rings-.5)*Math.PI,hi=((j+1)/rings-.5)*Math.PI;
      const x=surface(a,lo),y=surface(a,hi),z=surface(b,hi),w=surface(b,lo);
      const nx=direction(a,lo),ny=direction(a,hi),nz=direction(b,hi),nw=direction(b,lo);
      const tint=Math.sin(i*.18+j*.37)>.25?0x138b69:0x19795c;
      m.smooth(x,y,z,p=>p===x?nx:p===y?ny:nz,tint,9);
      m.smooth(x,z,w,p=>p===x?nx:p===z?nz:nw,tint,9);
    }
    for(const lat of [-.37,.11,.22]){
      for(let i=0;i<44;i++){
        const a=i/44*TAU,b=(i+1)/44*TAU;
        const grain=x=>lat+.065*Math.sin(x*7+lat)+.049*Math.cos(x*3.6);
        if(i%9===7)continue;
        const p=surface(a,grain(a),.004),q=surface(b,grain(b),.004);
        m.tube(p,q,.009+.008*Math.sin(i*.9)**2,.010,i%3?0x5ea992:0x9ac7a1,5,9);
      }
    }
  }
  function crust(m,t){
    patches.forEach((patch,i)=>{
      const {a,e,clear,shine,type}=patch;
      const rand=seeded(912+i*101);
      if(clear<1){
        for(let j=0;j<15;j++){
          const angle=rand()*TAU,u=Math.sqrt(rand())*(1.-clear*.48),r=(.045+rand()*.05)*(1.-clear*.51);
          const point=surface(a+Math.cos(angle)*u*.226,e+Math.sin(angle)*u*.23,.022);
          if(!type)m.sphere(point,[r*1.33,r*.71,r],j%3?0x84ac76:0xb4ca90,8,9,6);
          else m.gem(...point,r*.89,r*1.76,r*.87,j%4?0x789bb7:0x9ed7da,5,angle,9);
        }
      }else{
        if(patch.wash<1){
          for(let j=0;j<8;j++){
            const v=surface(a+(j-4)*.038,e+.041*Math.sin(j*2.2),.019);
            m.gem(...v,.029*(1-patch.wash*.76),.029,.022,0xc0bfad,5,t*.22+j,8);
          }
        }
        for(let j=0;j<12;j++){
          const a1=a+(j-6)*.032,a2=a1+.033,e1=e+.045*Math.sin(j*.54),e2=e+.045*Math.sin((j+1)*.54);
          m.tube(surface(a1,e1,.014),surface(a2,e2,.017),.012+shine*.009,.015,shine===1?0xace5b7:0x4e8f81,6,shine===1?1:4);
        }
      }
      if(!exposed(patch)||done||shine===1)return;
      const p=surface(a,e,.025);
      if(warning?.i===i&&warning.until>time){
        const here=add(p,[0,.051,.035]);
        ring(m,here,.215,0xff977b,"xy",.017,1,20);
        if(warning.reason==="grain"){
          const [start,end]=grainEnds(patch);
          gestureCue(m,add(start,[0,.085,.03]),add(end,[0,.085,.03]),t,0xffd894);
        }else if(warning.reason===4){
          const fall=[0,.17,1.43];
          gestureCue(m,here,fall,t,0xb0e8ee);
          ring(m,fall,.25,0xa0e8ef,"xz",.020,1,24);
        }
      }
      if(state!==3){
        ctx.mark("site"+i,toolLabels[toolFor(patch)]+" seam "+(i+1),p,()=>rub(i,.19),{kind:"trace"});
        const expected=toolFor(patch);
        if(expected===state) m.gem(...surface(a-.15,e+.075,.036),.027,.041+.011*Math.sin(t*5+i),.026,(colors[expected]??0xa6e2ef),5,t*.43,1);
        if(expected===2&&(patch.type===1||patch.e<0)&&state===2){
          const [left,right]=grainEnds(patch);
          for(const u of [0,.23,.46,.69,.92])m.sphere(lerpPoint(left,right,u),[.023,.024,.022],0xbbdfa0,1,10,6);
          ctx.mark("stroke-left"+i,"Grain start "+(i+1),left,()=>{},{kind:"trace"});
          ctx.mark("stroke-right"+i,"Grain end "+(i+1),right,()=>{},{kind:"trace"});
          if(patch.e<0)gestureCue(m,left,right,t,0xc1f4b0);
        }
      }
    });
  }
  function tools(m){
    const positions=[[-1.12,.35,2.09],[0,.36,2.42],[1.12,.35,2.09]];
    positions.forEach((p,i)=>{
      const [x,y,z]=p;

      if(state===i)ring(m,[x,.308,z],.338,colors[i],"xz",.014,1,20);
      if(warning?.reason===i&&warning.until>time){
        const tip=add(p,[0,.10,.04]),patch=patches[warning.i];
        ring(m,tip,.36+.052*Math.sin(time*7),0xffd692,"xz",.018,1,24);
        gestureCue(m,surface(patch.a,patch.e,.11),tip,time,0xf2c895);
      }
      if(i===0){
        m.tube(add(p,[-.15,.012,-.24]),add(p,[.04,.017,.11]),.060,.047,0xa77455,10,5);
        m.box(x+.100,y,z+.15,.282,.097,.23,0x9b785e,.33,5);
        for(let j=0;j<8;j++)m.box(x+.01+j*.029,y-.06,z+.16,.017,.074,.195,0xbfb18b,.31,10);
      }else if(i===1){
        m.tube(add(p,[-.205,-.005,-.16]),add(p,[.094,.014,.076]),.051,.041,0x706678,8,4);
        m.tube(add(p,[.09,.015,.065]),add(p,[.22,.014,.214]),.021,.011,0xb0c9da,7,4);
      }else{m.sphere(p,[.24,.081,.213],0x77b3ad,10,17,9);m.sphere([x,y+.078,z],[.098,.021,.091],0x498884,10,10,6);}
      if(!done)ctx.mark("tool"+i,names[i],add(p,[0,-.092,.231]),()=>choose(i),{kind:state===i?"active":"label"});
    });
  }
  function contactTool(m){
    if(!touch||state!==touch.need)return;
    const age=time-touch.at;
    if(age>.61||reduced&&age>.25)return;
    const {i,need,stride,force}=touch,patch=patches[i];
    const fade=1-age/.61;
    const angle=patch.a+.12*Math.sin(stride*17),elevation=patch.e+.062*Math.cos(stride*15);
    const p=surface(angle,elevation,.027),normal=direction(angle,elevation);
    const up=add(p,scale(normal,.22));
    const side=unit(cross([0,1,0],normal));
    const end=add(up,add(scale(side,.27),[0,.19,.15]));
    if(need===0){
      m.tube(end,up,.051,.042,0xd2a679,10,5);
      m.tube(up,add(p,scale(normal,.10)),.141,.112,0x9d7b62,10,5);
      for(let j=-3;j<=3;j++){
        const off=scale(side,j*.031);
        m.tube(add(add(p,scale(normal,.119)),off),add(p,off),.016,.012,0xd9c5a0,6,10);
      }
    }else if(need===1){
      m.tube(end,up,.050,.031,0x838ca0,10,4);
      m.tube(up,p,.025,.007,0xc2d8de,8,4);
    }else if(need===2){
      m.sphere(up,[.161,.043,.148],0x8bb9aa,10,14,8);
      m.tube(up,end,.055,.042,0x6b8d86,9,5);
      ctx.light(add(p,scale(normal,.30)),0xa8f4d9,.86*fade);
    }else{
      const source=add(end,[0,.26,.17]);
      m.tube(add(source,[.13,.12,0]),source,.077,.041,0x9eaaa7,9,4);
      m.tube(source,p,.022,.037,0x7fbebc,8,7);
      for(let j=0;j<3;j++){
        const u=(age*2.8+j*.32)%1;
        const q=add(lerpPoint(source,p,u),[0,.055*Math.sin(u*Math.PI),0]);
        m.sphere(q,[.028,.041,.027],0xbaf2e2,9,8,6);
      }
      ctx.light(up,0x8bdfd4,.7*fade);
    }
    if(reduced||need===2)return;
    const tint=need===0?0xaac18a:need===1?0x9edaef:0x9adcd6;
    for(let j=0;j<7;j++){
      const a=j*TAU/7+stride,spread=.09+age*(.31+force*.8);
      const q=add(p,[spread*Math.sin(a),.15+age*.42-age*age*1.9,spread*Math.cos(a)]);
      const r=.012+fade*.022;
      m.gem(...q,r,r*(need===1?1.7:1.2),r,tint,5,a+age*11,need===1?9:7);
    }
  }
  function tick(dt){
    time+=dt;
    const recent=touch&&time-touch.at<.21&&state===touch.need&&!done;
    for(const [tool,name] of [[0,"brush"],[2,"polish"],[4,"rinse"]]){
      if(recent&&touch.need===tool){
        const patch=patches[touch.i],pan=surface(patch.a,patch.e)[0]*.32+.08*Math.sin(touch.stride*5);
        ctx.texture(name,{amount:.29+touch.force*.62,pan,rate:.82+touch.force*.23,offset:.14});
      }else ctx.stopTexture(name,.22);
    }
    if(done){finale+=dt;yawGoal+=dt*.31;pitchGoal=lerp(pitchGoal,-.36,dt*.31);}
    yaw=lerp(yaw,yawGoal,Math.min(1,dt*11));
    pitch=lerp(pitch,pitchGoal,Math.min(1,dt*11));
    center[1]=.32+Math.hypot(diameters[1]*Math.cos(pitch),diameters[2]*Math.sin(pitch));
  }
  function draw(m,t){
    body(m);crust(m,t);tools(m);contactTool(m);
    if(ratio()===0&&state===0){
      const moss=patches.find(p=>p.type===0&&exposed(p));
      if(moss){const [a,b]=grainEnds(moss);gestureCue(m,a,b,t,0xdcf2a3);}
    }
    const fall=[-2.61,.21,-3.71];
    for(let i=0;i<10;i++){
      const stage=(t*.9+i*.13)%1, r=.011+stage*.009;
      m.sphere([fall[0]+.12*Math.sin(i*3),1.16-stage*.96,fall[2]+stage*.41],[r,r*2.2,r],0x9cd6cd,9,7,5);
    }
    ctx.light([-2.39,.84,-3.12],0x81c7b4,.37);
    // These ripples live on the 3D water plane and drift around the rock.
    for(let i=0;i<3;i++){
      const phase=(t*.28+i/3)%1,r=1.25+phase*1.28;
      let last;
      for(let j=0;j<=26;j++){
        const a=-.12+j/26*Math.PI*1.16;
        const p=[Math.cos(a)*r,.131,-.17+Math.sin(a)*r*.69];
        if(last)m.tube(last,p,.003+.004*(1-phase),.004,0x588e92,5,7);
        last=p;
      }
    }
    if(!done){
      if(patches.some(p=>p.clear===1))ctx.control("rinse","Rinse",()=>choose(4),{kind:state===4?"active":"label"});
      const handle=[-1.53,.43,.91],stage=nextFace();
      const needsView=warning?.reason==="turn"&&warning.until>time||stage>=1&&!seamFaces[stage].some(i=>patches[i].shine<1&&exposed(patches[i]));
      ring(m,handle,needsView?.22:.15,needsView?0xc4f8d0:0x536f78,"xz",.017,needsView?1:4,24);
      ctx.mark("turn",state===3?"Turning · drag stone":"Turn stone",handle,()=>choose(3),{kind:"dot",symbol:"↻"});
      if(needsView||state===3){
        let last;
        for(let k=0;k<=12;k++){
          const a=(-.62+k*.12)*(stage===1&&!shifted?-1:1);
          const p=stage<2?[Math.sin(a)*1.78,1.05,center[2]+Math.cos(a)*1.34]:[.16,1.22+Math.sin(a)*1.06,center[2]+Math.cos(a)*1.29];
          if(last)m.tube(last,p,.014,.012,0xbcf2ce,5,1);
          if(k%3===0){
            const strength=.018+.035*Math.sin(t*3-k*.29)**6;
            m.sphere(p,[strength,strength,strength],0xd3f6c9,1,9,6);
          }
          last=p;
        }
      }
    }
    for(let i=0;i<11;i++){
      const a=i/11*TAU+t*.13,r=2.35+.19*Math.sin(t*.56+i*2.31),h=.24+((t*.21+i*.44)%1.23);
      m.gem(Math.cos(a)*r,h,Math.sin(a)*r,.011,.036,.012,0xb1e0d7,4,a,1);
    }
    if(finale>0){
      for(let i=0;i<31;i++){
        const a=i/31*TAU+t*.44,r=1.49+.22*Math.sin(i*1.9+t*1.48);
        m.gem(Math.cos(a)*r,.94+(i%10)*.105,Math.sin(a)*r,.023,.059,.024,0xb7efd7,4,a,1);
      }
    }
  }
  return {reset,setup,draw,tick,gesture};
}
