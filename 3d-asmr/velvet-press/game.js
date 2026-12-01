const GAME={finishStyle:"quiet",foley:{nap:{gain:0.67,lowpass:4220},press:{gain:0.53,lowpass:3440},glass:{gain:0.24,lowpass:4350}},title:"Velvet Press",description:"Match brass dies to the velvet pattern, press to depth and brush the nap.",accent:"#ffcaee",form:"vault",grade: 0xda8dbc,palette: {sky: 0x4e2152, haze: 0xa36079}, saturation: 1.33, exposure: 1.10,lampColor:[1.36,.57,.52],lamps:[[-2.02,3.3,1.9],[2.5,3.26,-1.71]],light:[-.60,.73,.42],ambient:[.55,.46,.56],key:[1,.80,.88],camera:{eye:[.88,8.35,7.25],at:[0,.42,0],fov:.77}};
function makeGame(ctx){
  const elevations=[.91,.56,.34];
  const samples=Array.from({length:9},(_,i)=>[(i%3-1)*1.21,elevations[Math.floor(i/3)],(Math.floor(i/3)-1)*1.42]);
  const stampNames=["Round die","Diamond die"];
  const stripeCenter=i=>samples[i*3+1];
  let heads, die, nap, trail, brushing, impression, brushGain, brushPan;
  let patterns, values, held, elapsed, selected, shock, reached, crest, wave, finished, failed,dieTilt,tiltDrag,miss;
  let alternate=true;
  const levels=[.34,.68,1.04], shades=[0xcf4e8f,0xe65fa3,0xed87ba];
  function reset(){
    alternate=!alternate;
    const formations=[[0,1,0,1,2,1,0,1,0],[1,0,1,0,2,0,1,0,1],[2,1,2,1,0,1,2,1,2]];
    patterns=formations[Math.floor(Math.random()*formations.length)];
    values=patterns.map(()=>-1);held=-1;elapsed=0;selected=-1;shock=0;reached=0;
    crest=0;wave=0;finished=false;failed=0;miss=null;
    const seed=Math.floor(Math.random()*2);
    heads=patterns.map((v,i)=>i===4?0:(v+i+seed)%2);
    die=0;dieTilt=0;tiltDrag=null;nap=[0,0,0];trail=null;brushing=false;impression=Array(9).fill(0);brushGain=0;brushPan=0;
    ctx.stage(1,3,"Stamp the center");
    ctx.ui("Hold the lit stamp. Release at gold.",0);
  }
  const all=()=>patterns.length;
  const band=i=>i===4?0:i%2===1?1:2;
  const available=i=>band(i)===crest;
  const practicePad=()=>alternate?7:1;
  const padTilt=i=>i===practicePad()?(alternate?.59:-.59):band(i)===2?(i%3===0?-1:1)*(alternate?-1:1):0;
  const tiltNormal=i=>unit([-i*.39,1,0]);
  const tiltPoint=[0,.42,2.65];
  function tilt(next){
    dieTilt=next;
    ctx.foley("glass",{amount:.23,pan:dieTilt*.31,rate:.82});
  }
  const progress=()=>(reached+nap.reduce((a,b)=>a+b,0))/12;
  const brushed=()=>nap.every(v=>v===1);
  const brushDirection=row=>row===1||row===2&&nap[row]>=.5?-1:1;
  function brush(row,delta){
    const turning=row===2&&nap[row]<.5;
    nap[row]=clamp(nap[row]+delta,0,turning?.5:1);
    brushGain=.40+Math.min(.44,delta*7);
    if(nap[row]===1)ctx.foley("press",{amount:.21,pan:brushPan,rate:.76});
    if(brushed()){
      finished=true;
      ctx.finish("Relief finished!",failed?"Nine impressions and three brushed velvet bands.":"A clean relief with nine impressions and a brushed nap.",[0,.85,0]);return;
    }
    ctx.ui(turning&&nap[row]===.5?"Reverse the last band to lift the nap.":"Brush with the grain along the lit bands.",progress());
  }
  function gesture(phase,p,project){
    if(!brushing&&crest>=1&&held<0){
      if(phase==="end")tiltDrag=null;
      if(phase==="down"){
        const at=project(tiltPoint);
        if(Math.hypot(p[0]-at[0],p[1]-at[1])<48)tiltDrag=p;
      }
      if(phase==="move"&&tiltDrag&&Math.abs(p[0]-tiltDrag[0])>19){
        tilt(Math.sign(p[0]-tiltDrag[0]));tiltDrag=null;
      }
    }
    if(!brushing||finished)return;
    if(phase==="end"){trail=null;brushGain=0;return;}
    if(phase==="down"){
      const row=nap.findIndex(v=>v<1),dir=brushDirection(row);
      const center=project(stripeCenter(row));
      trail=row<2||((center[0]-p[0])*dir>27&&Math.abs(p[1]-center[1])<49)?p:null;
      return;
    }
    if(!trail)return;
    const dx=p[0]-trail[0],dy=p[1]-trail[1];
    brushPan=(p[0]/canvas.clientWidth-.5)*1.29;
    trail=p;
    const row=nap.findIndex(v=>v<1);
    const center=project(stripeCenter(row));
    const dir=brushDirection(row);
    if(Math.abs(p[1]-center[1])<37&&Math.abs(dx)>Math.abs(dy)*1.2){
      if(dx*dir>.1)brush(row,dx*dir*.0083);
      else ctx.ui(dir>0?"Brush this band to the right.":"Brush this band to the left.",progress());
    }
  }
  function stamp(i,d){
    held=-1;
    if(!available(i))return;
    if(die!==heads[i]){
      miss={i,kind:"shape",age:1.65};
      shock=.66;selected=i;failed++;
      ctx.foley("press",{amount:.33,pan:samples[i][0]*.32,rate:.66});ctx.ui("The impression needs a "+stampNames[heads[i]].toLowerCase()+".",progress());return;
    }
    if(dot(tiltNormal(dieTilt),tiltNormal(padTilt(i)))<.978){
      miss={i,kind:"angle",age:1.65};
      selected=i;shock=.61;failed++;ctx.foley("press",{amount:.29,pan:samples[i][0]*.34,rate:.67});
      ctx.ui("The die touched just one edge. Match the slope.",progress());return;
    }
    const ideal=levels[patterns[i]], ok=Math.abs(d-ideal)<[.192,.159,.124][crest];
    if(!ok){
      miss={i,kind:"depth",depth:d,age:1.75};
      selected=i;shock=.40;failed++;ctx.foley("press",{amount:.27,pan:samples[i][0]*.32,rate:.66});
      ctx.ui(d<ideal?"Release a little later.":"Release a little sooner.",progress());return;
    }
    values[i]=patterns[i];reached++;impression[i]=1;miss=null;
    if(!patterns.some((_,index)=>band(index)===crest&&values[index]<0)){
      crest++;wave=1;
      if(crest===1)ctx.stage(2,3,"Match the dies and depth");
    }

    const pan=samples[i][0]*.39;
    ctx.foley("press",{amount:.58,pan,rate:.73+values[i]*.14});
    ctx.foley("glass",{amount:.19,pan,rate:.68+values[i]*.07,delay:.067});
    ctx.sparkle(samples[i],shades[values[i]],6);
    if(reached===all()){
      brushing=true;ctx.stage(3,3,"Lift the directional nap");ctx.ui("Brush the velvet in the arrow's direction.",progress());return;
    }
    ctx.ui("Match the die, hold, and release at the gold mark.",progress());
  }
  function setup(m){
    // Brass tooling and bolts make the press a machine rather than a tray of buttons.
    for(const side of [-1,1]){
      const x=side*2.59;
      m.tube([x,.15,-1.91],[x,1.79,-1.91],.082,.069,0x98747d,12,4);
      m.tube([x,1.79,-1.91],[x,1.79,-2.82],.070,.071,0xab827c,10,4);
      m.tube([x-.15,.17,-1.91],[x+.15,.17,-1.91],.093,.079,0xca9f83,10,4);
    }
    m.tube([-2.61,1.79,-1.94],[2.61,1.79,-1.94],.081,.081,0x9d746e,12,4);

    // A recessed press cabinet displays the cloth on three cascading levels.
    m.box(0,1.83,-4.67,11.1,4.5,.23,0x543851,0,5);
    for(const x of [-3.56,3.56]){
      m.box(x,1.1,-2.65,.28,2.48,2.49,0x604159,0,5);
      m.box(x,2.39,-2.65,.33,.070,2.54,0xaa826f,0,4);
      for(let i=0;i<4;i++){
        const y=.15+i*.61;
        m.box(x,y,-2.62,.31,.072,2.22,0x8c6174,0,5);
      }
    }
    m.box(0,1.24,-3.65,6.8,.23,1.20,0x7f526a,0,5);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.86,z=-3.69;
      m.tube([x,1.38,z],[x,1.76+(i%3)*.22,z],.24,.21,[0xcc8ba1,0xe69591,0xa46d88][i%3],16,10);
      m.tube([x,1.77+(i%3)*.22,z],[x,1.81+(i%3)*.22,z],.25,.25,0xaf8a66,17,4);
    }
    // A deep silk border and tarnished stencils read separately from the active swatches.
    m.box(0,-.063,0,8.76,.044,8.4,0x3e2944,0,10);
    for(const sign of [-1,1]){
      m.box(sign*2.88,-.038,0,.31,.022,8.31,0x88566d,0,9);
      for(const x of [2.75,3.01])m.box(sign*x,-.018,0,.025,.01,8.31,0xbb8a76,0,4);
      for(let i=0;i<16;i++){
        const z=-3.9+i*.51;
        const p=[sign*2.88,-.017,z];
        m.gem(...p,.058,.008,.12,0xdaac90,4,.2,4);
      }
    }
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.57,z=-3.12, y=.28;
      m.tube([x,.09,z],[x,y,z],.19,.19,0x59405b,16,4);
      m.tube([x,y,z],[x,y+.055,z],.23,.20,0xc0936d,18,4);
      for(let j=0;j<6;j++)ring(m,[x,.103+j*.027,z],.195,[0xb6818f,0xcc927e,0xc37ea6,0x8e769b][i],"xz",.008,10,14);
    }
    m.box(0,-.29,0,20,.49,20,0x513d53,0,10);
    m.box(0,-.021,0,5.28,.16,4.61,0x634657,0,5);
    m.box(0,.08,0,5.22,.044,4.39,0xb58a76,0,4);
    for(let row=0;row<3;row++){
      const z=(row-1)*1.42, y=elevations[row]-.234;
      m.box(0,y,z,5.07,.14,1.41,0x663153,0,10);
      m.box(0,y-.10,z,5.06,.17,1.39,0x755168,0,5);
      for(const x of [-2.43,2.43])m.box(x,y+.08,z,.019,.012,1.33,0xc8989f,0,10);
    }

    for(const x of [-2.49,2.49])for(const z of [-2.58,2.58]){
      m.tube([x,.358,z],[x,.432,z],.13,.11,0xb8806d,14,4);
      m.sphere([x,.437,z],[.045,.018,.046],0x624151,9,10,5);
    }
    const rand=seeded(66);
    for(let i=0;i<710;i++){
      const row=i%3,x=(rand()-.5)*4.97,z=(row-1)*1.42+(rand()-.5)*1.34,y=elevations[row]-.16;
      m.tube([x,y,z],[x+.018,y+.013+rand()*.015,z+.013],.005,.003,i%3?0x5e334f:0x9c5f83,4,10);
    }
  }
  function draw(m,t,dt){
    if(held>=0)elapsed+=dt;
    if(miss&&(miss.age-=dt)<=0)miss=null;
    brushGain=Math.max(0,brushGain-dt*3.5);
    if(brushing&&brushGain>.04&&!finished)ctx.texture("nap",{amount:brushGain,pan:brushPan,rate:.84+brushGain*.13,offset:.16});
    else if(held>=0)ctx.texture("nap",{amount:.24+Math.min(.29,elapsed*.23),pan:samples[held][0]*.36,rate:.66,offset:.28});
    else ctx.stopTexture("nap",.22);
    shock=Math.max(0,shock-dt);wave=Math.max(0,wave-dt*.67);
    impression=impression.map(v=>Math.max(0,v-dt*2.9));
    samples.forEach((p,i)=>{
      const grade=patterns[i],filled=values[i]>=0,[x,elevation,z]=p;
      let y=elevation-.12+(filled?wave*.036*Math.sin(t*9+i):0);
      if(i===held)y-=Math.min(.096,elapsed*.127);
      const color=filled?shades[grade]:available(i)?0xbe4d88:0x663362;
      const amount=i===held ? Math.min(.84,elapsed*.88) : 0;
      const slope=padTilt(i);
      if(slope){
        const a=[x-.46,y-.11-slope*.147,z],b=[x+.46,y-.11+slope*.147,z];
        m.tube(a,b,.073,.073,0xa47c7f,12,4);
        const surface=[x,y+.012,z],normal=tiltNormal(slope);
        m.tube(add(surface,scale(normal,-.11)),add(surface,scale(normal,.082-amount*.045)),.49,.48,filled?0x984475:color,38,10);
        m.tube(add(surface,[-.42,-slope*.134,.25]),add(surface,[.42,slope*.134,.25]),.017,.017,0xeab888,9,4);
      }else m.sphere([x,y,z],[.54+amount*.027,.128-amount*.051,.53+amount*.027],filled?0x984475:color,10,26,13);
      if(filled){
        const depth=.037+.033*grade+.083*Math.sin(impression[i]*Math.PI);
        m.tube([x,y+.091,z],[x,y+.091+depth,z],.307,.285,shades[grade],heads[i]?4:22,10);
        if(heads[i]){
          const shape=[[x-.29,y+.104+depth,z],[x,y+.104+depth,z-.29],[x+.29,y+.104+depth,z],[x,y+.104+depth,z+.29]];
          for(let j=0;j<4;j++)m.tube(shape[j],shape[(j+1)%4],.012,.011,0xc986a7,5,10);
        }else ring(m,[x,y+.108+depth,z],.282,0xd391b3,"xz",.012,10,21);
      }
      if(grade>=0){
        for(let j=0;j<=grade;j++) m.gem(x+(j-grade/2)*.12,y+.151,z,.04,.026,.056,filled?0xc779a1:0xeec5bc,5,0,4);
      }
      if(filled&&nap[Math.floor(i/3)]>0){
        const light=nap[Math.floor(i/3)];
        const direction=Math.floor(i/3)===1?-1:1;
        const xx=x-.24*direction+light*.36*direction;
        for(let j=0;j<5;j++){
          const q=[xx+.026*j,y+.142+grade*.026,z-.13+.047*j];
          m.tube(q,add(q,[.14*direction,.007,.017]),.009,.006,light===1?0xf2bbd4:0xdca4c0,5,9);
        }
      }
      if(filled||!available(i)||brushing)return;
      if(miss?.i===i&&held<0){
        if(miss.kind==="angle"){
          const front=[x,elevation+.24,z+.25],width=.35;
          const line=(angle,tint,h)=>m.tube(add(front,[-width,h-width*angle,0]),add(front,[width,h+width*angle,0]),.021,.016,tint,8,1);
          line(slope*.32,0xffd78c,0);line(dieTilt*.32,0xff8a83,.15);
          const contact=slope>dieTilt?1:-1;
          m.sphere(add(front,[contact*width,.054+contact*width*slope*.32,.036]),[.061,.061,.036],0xff9b84,1,12,7);
        }else if(miss.kind==="shape"){
          const front=[x,elevation+.26,z+.15];
          if(heads[i])m.gem(...front,.12,.16,.12,0xffdb9e,4,.78,1);
          else ring(m,front,.12,0xffdb9e,"xy",.019,1,24);
        }
      }
      const ringColor=i===selected&&shock>0?0xff9187:0xe7acac;
      if(crest===0&&held<0){
        const tip=[x,y+.18,z];
        gestureCue(m,add(tip,[0,.34,0]),tip,t,0xffd28d);
      }
      if(heads[i]===0)ring(m,[x,y+.041,z],.52,ringColor,"xz",.020,1,22);
      else{
        const v=[[x,y+.061,z-.49],[x+.48,y+.061,z],[x,y+.061,z+.49],[x-.48,y+.061,z]];
        for(let j=0;j<4;j++)m.tube(v[j],v[(j+1)%4],.019,.019,ringColor,6,1);
      }
      ctx.mark("stamp"+i,"Press tile "+(i+1)+" · "+["light","medium","deep"][grade]+" · "+stampNames[heads[i]]+(slope?" · "+(slope<0?"Left slope":"Right slope"):""),p,()=>stamp(i,levels[grade]),{
        kind:"touch",
        hold(duration,phase){
          if(phase==="start"){held=i;elapsed=0;miss=null;ctx.foley("press",{amount:.39,pan:p[0]*.36,rate:.81});}
          if(phase==="end")stamp(i,duration);
          if(phase==="cancel")held=-1;
        }
      });
    });
    if(!brushing&&crest>=1&&held<0){
      for(let i=0;i<2;i++)ctx.control("die"+i,stampNames[i],()=>{
        die=i;ctx.foley("glass",{amount:.32,pan:i===0?-.38:.38,rate:.78+i*.12});
      },{kind:i===die?"active":"label"});
      if(crest<=2){
        const tiltName=dieTilt===0?"flat":dieTilt<0?"left":"right";
        const n=tiltNormal(dieTilt),tip=add(tiltPoint,scale(n,.17));
        m.tube(add(tiltPoint,[0,-.12,0]),tiltPoint,.27,.24,0x8f536e,16,4);
        m.tube(tiltPoint,tip,.31,.27,0xdeaf84,20,4);
        m.sphere(tip,[.094,.064,.091],0xefd5a0,4,16,9);
        const practice=practicePad(),angle=padTilt(practice);
        if(crest===1&&values[practice]<0&&dieTilt===0){
          const [x,y,z]=samples[practice];
          const a=[x-.32,y+.03-angle*.21,z+.06],b=[x+.32,y+.03+angle*.21,z+.06];
          m.tube(a,b,.019,.019,0xffd890,8,1);
          const side=Math.sign(angle);
          gestureCue(m,add(tip,[-side*.26,.09,0]),add(tip,[side*.32,.09,0]),t,0xffd891);
        }
        ctx.mark("die-tilt","Tilt die · "+tiltName,add(tip,[.32,.085,.06]),()=>tilt(dieTilt===0?-1:dieTilt===-1?1:0),
          {kind:"dot",symbol:dieTilt===0?"↔":dieTilt<0?"↘":"↗"});
      }
    }
    if(brushing&&!finished){
      const row=nap.findIndex(v=>v<1),p=stripeCenter(row),dir=brushDirection(row);
      const a=[-dir*1.37,p[1]+.13,p[2]],b=[dir*1.37,p[1]+.13,p[2]];
      const end=lerpPoint(a,b,nap[row]*.92+.08);
      if(!trail)gestureCue(m,a,b,t,0xfbd2a5);
      m.tube(a,end,.015,.015,0xfdd4a7,6,1);
      for(const q of [-1,1])m.tube(b,add(b,[-dir*.25,0,q*.16]),.018,.012,0xffd5a7,6,1);
      ctx.mark("brush","Brush band "+(row+1),[p[0],p[1]+.05,p[2]],()=>brush(row,.27),{kind:"trace"});
      ctx.mark("nap-start","Nap arrow tail",a,()=>{},{kind:"trace"});
      ctx.mark("nap-end","Nap arrow head",b,()=>{},{kind:"trace"});
    }
    if(finished&&!reduced){
      for(let i=0;i<11;i++){
        const a=i/24*TAU+t*.41,r=2.22+Math.sin(i*1.6+t*2)*.15;
        m.gem(r*Math.cos(a),.65+(i%5)*.11,r*Math.sin(a),.018,.041,.024,0xffdfda,4,a,1);
      }
    }
    if(held>=0||miss?.kind==="depth"){
      const tile=held>=0?held:miss.i,d=held>=0?elapsed:miss.depth;
      const [x,y,z]=samples[tile],start=x-.43, stop=start+clamp(d/1.33,0,1)*.86,ideal=start+levels[patterns[tile]]/1.33*.86;
      m.box(x,y+.17,z,.89,.049,.087,0x3a2e43,0,4);
      m.box((start+stop)/2,y+.202,z,Math.max(.013,stop-start),.031,.058,0xffbdd6,0,1);
      m.box(ideal,y+.219,z,.042,.057,.113,0xffd697,0,1);
      if(held<0){
        m.box(stop,y+.228,z,.036,.072,.099,0xff8c7c,0,1);
        gestureCue(m,[stop,y+.261,z+.068],[ideal,y+.261,z+.068],t,0xffd797);
        return;
      }
      const plunger=y+.67-Math.min(.53,elapsed*.58);
      const down=[x,plunger,z],normal=tiltNormal(dieTilt),up=add(down,scale(normal,.13));
      m.tube(down,up,.293,.23,0xc69581,die?4:24,4);
      m.tube(up,[x,y+1.31,z],.052,.052,0xb99d92,12,4);
      m.sphere([x,y+1.31,z],[.136,.101,.136],0xb77c94,9,15,8);
      const side=x+.37, pivot=[side,y+.89,z+.16];
      m.tube(pivot,[x,y+1.11-Math.min(.25,elapsed*.29),z],.035,.035,0xd2af8f,10,4);
      m.tube(pivot,add(pivot,[.14,.052,.22]),.042,.056,0x96718f,8,9);
    }
  }
  return {reset,setup,draw,gesture};
}
