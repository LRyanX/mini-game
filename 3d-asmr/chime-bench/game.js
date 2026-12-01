const GAME={finishStyle:"quiet",foley:{tap:{gain:0.47,lowpass:5600},chime:{gain:0.5,lowpass:5850},grit:{gain:0.27,lowpass:3760}},title:"Chime Bench",description:"Tune three bronze chimes, play two phrases, and catch the closing chords.",accent:"#f3d98a",form:"vault",grade: 0x7cc69b,palette: {sky: 0x1c414d, haze: 0x5d8068}, saturation: 1.29, exposure: 1.12,lampColor:[1.26,.78,.38],lamps:[[-2.2,4.7,2.45],[2.6,3.8,.88]],light:[-.53,.64,.56],ambient:[.47,.56,.53],key:[1,.91,.72],camera:{eye:[1.70,4.62,10.1],at:[0,2.72,.03],fov:.83}};
function makeGame(ctx){
  const pitches=[392,440,493.88,523.25,587.33,659.25,698.46];
  const names=["G","A","B","C","D","E","F"];
  const xs=[-1.49,0,1.49], colors=[0xbc773d,0xc8a640,0xc77d53];
  const players=[1,2,4], depth=[-.22,1.06,.40];
  const floorStops=[[-1.53,.27,1.49],[0,.15,2.50],[1.53,.27,1.49],[0,.15,2.24]];
  const stopNames=["Left listening mat","Middle listening mat","Right listening mat","Ensemble mat"];
  const notesInPlace=()=>phase==="phrase"&&movement===0;
  let station,listener,rejection;
  let firstStation=2, tuningSet=Math.floor(Math.random()*3);
  let pegs, notes, verified, ringing, active, brief, phase, phrases, phrase, movement, cursor, playback, interval, next, finale, chord, waitForChord, beat;
  const timed=()=>phase==="phrase"&&movement===2&&cursor>=3;
  const beatOpen=()=>beat%1.70<.75;
  function reset(){
    const n=tuningSet;
    tuningSet=(tuningSet+1+Math.floor(Math.random()*2))%3;
    notes=xs.map((_,i)=>i*2+1+(n+i)%3-1);
    pegs=notes.map((v,i)=>v>=5?v-2:i%2===0?v+2:Math.max(0,v-2));
    verified=[false,false,false];ringing=[0,0,0];active=0;brief=0;
    phase="tune";cursor=0;playback=false;interval=0;next=0;finale=0;
    const first=firstStation=2-firstStation,other=2-first;
    const cells=Math.random()<.5?[first,1,other,first,1]:[first,other,1,other,first];
    const chords=first===0?[3,6,5,3,7]:[6,5,3,6,7];
    phrases=[cells.map(i=>players[i]),[other,1,first,other,first,1,other].map(i=>players[i]),chords];
    movement=0;phrase=phrases[movement];chord=0;waitForChord=0;beat=0;
    station=1;listener=[...floorStops[station]];rejection=null;
    ctx.stage(1,3,"Tune the chimes");ctx.ui("Listen. Match the chime to the reference.",0);
  }
  function stepTo(i){
    station=i;
    if(rejection?.reason==="reach")rejection=null;
    ctx.foley("grit",{amount:.20,pan:floorStops[i][0]*.25,rate:.70});
    if(phase==="tune")update();
    else ctx.ui("Reach all three chimes from the large mat.",progress());
  }
  function canReach(i){
    const reach=notesInPlace()?(i===1?1.52:1.88):phase==="tune"?1.92:2.94;
    return Math.hypot(xs[i]-listener[0],depth[i]-listener[2])<reach;
  }
  function camera(){
    const side=listener[0]*.39,forward=(2.85-listener[2])*.38;
    return {eye:[.67+side,4.85,11.36-forward],at:[side*.38,2.48,.23],fov:GAME.camera.fov};
  }
  function outOfReach(i){
    rejection={i,reason:"reach",age:1.55};
    const at=xs[i]<-.1?"left":xs[i]>.1?"right":"middle";
    ctx.ui(phase==="tune"||notesInPlace()?"Step onto the "+at+" mat to reach this chime.":"Use the large ensemble mat to reach all the chimes.",phase==="tune"?verified.filter(Boolean).length*.4/3:progress());
    ctx.foley("grit",{amount:.24,pan:xs[i]*.26,rate:.66});
  }
  function setup(m){
    // Side bays, brass suspension wires and wooden beams frame the resonant space.
    for(const x of [-3.28,3.27]){
      for(const z of [-.71,.91,2.60]){
        m.box(x,2.57,z,.14,5.22,.11,0x6c5147,0,5);
        m.tube([x,4.31,z],[x,4.99,z+.50],.054,.043,0xa28665,8,5);
      }
      for(const y of [.54,4.57])m.box(x,y,.95,.17,.14,3.68,0x806a56,0,5);
    }

    // Different arms suspend the bells from near, middle and far locations.
    m.box(-3.69,2.74,1.11,.17,5.66,4.97,0x293f45,0,8);
    m.box(3.92,2.74,1.22,.17,5.65,5.49,0x263e41,0,8);
    m.box(0,-.16,1.05,10.21,.23,6.09,0x475b56,0,5);
    for(let i=0;i<3;i++){
      const x=xs[i],z=depth[i];
      m.tube([x,4.89,-.31],[x,4.89,z+.22],.087,.044,0x9d734e,11,4);
      m.sphere([x,4.87,z],[.129,.074,.09],0xc79d6b,4,12,8);
    }
    for(const x of [-3.58,3.78]){
      m.box(x,1.82,1.34,.123,4.45,.16,0xa58059,0,5);
      for(const y of [.16,3.97])m.box(x,y,1.15,.135,.095,4.44,0x795f4e,0,5);
    }
    // A curved gilded screen behind the hanging chimes catches their warm reflections.
    for(let arc=0;arc<3;arc++){
      let previous;
      const r=2.27+arc*.34;
      for(let i=0;i<=48;i++){
        const a=i/48*TAU,p=[Math.cos(a)*r,2.97+Math.sin(a)*r,-.90-arc*.023];
        if(previous)m.tube(previous,p,.014+arc*.004,.014+arc*.004,[0xb38b5d,0x648e80,0xbc9463][arc],6,4);
        previous=p;
        if(i%4===0)m.gem(...p,.037,.058,.017,arc%2?0x98b19b:0xe4c58d,4,a,4);
      }
    }
    for(const side of [-1,1]){
      m.box(side*3.18,2.06,-1.15,.35,4.12,.15,0x24433d,0,8);
      m.box(side*3.01,2.06,-1.01,.018,4.18,.06,0xb3956e,0,4);
    }
    m.box(0,1,-1.7,14,13,.35,0x263a4e,0,8);
    m.box(0,3.32,-1.07,4.84,4.69,.07,0x2c4951,0,8);
    for(let i=-4;i<=4;i++){
      const x=i*.52;
      m.tube([x,1.11,-.99],[x,5.43,-.99],.012,.012,0x506b6b,6,4);
      for(let j=0;j<5;j++)m.gem(x+.24,1.48+j*.81,-.95,.035,.075,.019,0xac885e,4,.60,4);
    }
    for(const x of [-2.19,2.19]){
      m.tube([x,.30,-.64],[x,1.05,-.64],.12,.069,0xbe8f64,16,4);
      m.sphere([x,1.19,-.62],[.081,.145,.076],0xffb765,1,14,8);
    }
    m.box(0,.13,0,6.57,.25,3.67,0x634f42,0,5);
    m.box(0,4.93,0,5.71,.27,.49,0x937052,0,5);
    for(const x of [-2.72,2.72]){
      m.box(x,2.48,-.05,.26,5,.45,0x775744,0,5);
      m.tube([x,.28,.16],[x,1.32,.16],.052,.052,0x9f7749,9,4);
    }
    for(let i=0;i<34;i++){
      const x=-4.9+i*.294;
      m.box(x,2.58,-1.43,.045,7.2,.025,0x52685d,0,8);
    }
    m.box(0,.23,1.27,3.24,.17,.77,0x624d59,0,10);
    for(let i=0;i<24;i++){
      const x=(i-11.5)*.132;
      m.tube([x,.30,1.553],[x,.335,1.551],.008,.008,i%3===0?0xe2b487:0x978477,6,4);
    }
  }
  function ringTone(i){
    ringing[i]=1.1;
    const f=pitches[pegs[i]];
    const pan=clamp((xs[i]-listener[0])*.34,-.75,.75);
    ctx.foley("tap",{amount:.46,pan,rate:.81+i*.068});
    ctx.foley("chime",{amount:.33,pan:pan*.79,delay:.034,rate:.78+i*.085,softness:2400});
    ctx.cue(f,1.34,"bell",.58,.023,pan);
    ctx.cue(f*2,.68,"bell",.19,.049,pan*.93);
    ctx.cue(f*2.76,.34,"bell",.10,.075,pan*.71);
  }
  function play(i,verify){
    if(phase==="done"||playback)return;
    if(!canReach(i)||(phase==="phrase"&&!notesInPlace()&&station!==3)){outOfReach(i);return;}
    if(phase==="phrase"){
      ringTone(i);
      if(timed()&&chord===0&&!beatOpen()){
        rejection={i,reason:"beat",age:1.35};
        ctx.ui("Strike when the gold pulse reaches the ring.",progress());return;
      }
      const bit=players[i], target=phrase[cursor];
      if(!(target&bit)){
        chord=0;waitForChord=0;
        rejection={i,reason:"note",age:1.45};
        ctx.foley("grit",{amount:.31,pan:xs[i]*.31,rate:.70});ctx.ui("That note is outside the phrase. Try it again.",progress());return;
      }
      if(chord===0)waitForChord=cursor===phrase.length-1?1.6:1.4;
      chord|=bit;
      if(chord!==target){
        ctx.ui("Match the other lit chimes before the tone fades.",progress());return;
      }
      chord=0;waitForChord=0;cursor++;
      rejection=null;
      ctx.sparkle([xs[i],2.18,depth[i]],0xccedd0,10);
      if(cursor===phrase.length){
        if(movement===phrases.length-1){
          phase="done";
          for(let i=0;i<3;i++)ringTone(i);
          ctx.finish("Chimes in tune!","Two phrases and five timed chords ring in the finished set.",[0,2.4,.06]);return;
        }
        movement++;phrase=phrases[movement];cursor=0;
        if(movement===2)ctx.stage(3,3,"Layer the closing chords");
        ctx.ui(movement===2?"Now play the notes of each chord together.":"A longer phrase. Listen, then play it back.",progress());return;
      }
      ctx.ui(cursor+"/"+phrase.length+(movement===2?" chords":" notes")+" · keep going",progress());
      return;
    }
    active=i;ringTone(i);
    if(!verify)return;
    if(pegs[i]===notes[i]&&!verified[i]){
      verified[i]=true;
      ctx.sparkle([xs[i],2,0],0xe9cf95,17);
      if(verified.every(Boolean)){
        phase="phrase";ctx.stage(2,3,"Play both phrases");ctx.ui("Listen to the phrase, then play it back.",progress());return;
      }
      active=verified.findIndex(v=>!v);
    }
    update();
  }
  const progress=()=>.4+.6*(movement+cursor/phrase.length)/phrases.length;
  function demo(){
    if(playback||phase!=="phrase")return;
    playback=true;next=0;interval=0;cursor=0;chord=0;waitForChord=0;rejection=null;
    ctx.ui(movement===2?"Watch which chimes ring together.":"Watch which chimes ring.",progress());
  }
  function tick(dt){
    listener=lerpPoint(listener,floorStops[station],reduced?1:Math.min(1,dt*8.2));
    if(phase==="done"){finale+=dt;return;}
    beat+=dt;
    if(rejection&&(rejection.age-=dt)<=0)rejection=null;
    if(waitForChord>0){
      waitForChord=Math.max(0,waitForChord-dt);
      if(waitForChord===0){
        chord=0;rejection={i:-1,reason:"faded",age:1.45};ctx.foley("grit",{amount:.26,rate:.66});
        ctx.ui("The chord faded. Try its notes closer together.",progress());
      }
    }
    if(!playback)return;
    interval-=dt;
    if(interval>0)return;
    if(next===phrase.length){
      playback=false;ctx.ui(movement===2?"Play the chords back.":"Play the phrase back.",progress());return;
    }
    const group=phrase[next++];
    for(let i=0;i<3;i++)if(group&players[i])ringTone(i);
    interval=movement===2?.77:.58;
  }
  function update(){
    ctx.ui("Reference "+names[notes[active]]+" → Chime "+names[pegs[active]],verified.filter(Boolean).length*.4/3);
  }
  function adjust(direction){
    if(!canReach(active)){outOfReach(active);return;}
    pegs[active]=clamp(pegs[active]+direction,0,6);
    if(verified[active])verified[active]=false;
    play(active,true);
  }
  function draw(m,t,dt){
    brief=Math.max(0,brief-dt);
    if(phase!=="done"){
      const walk=notesInPlace(),stops=phase==="tune"||walk?[0,1,2]:[3];
      const destination=rejection?.reason==="reach"&&(walk||phase==="tune")?rejection.i:walk?players.indexOf(phrase[cursor]):phase==="tune"?active:3;
      const ahead=destination>=0&&(destination===3?station!==3:!canReach(destination));
      stops.forEach(i=>{
        const p=floorStops[i],radius=i===3?.39:.28;
        const at=station===i,glow=ahead&&i===destination&&!playback;
        m.tube(add(p,[0,-.07,0]),p,radius,radius,at?0x6ea98d:0x436a60,24,8);
        ring(m,add(p,[0,.025,0]),radius*.90+(glow?.025*Math.sin(t*5):0),at?0xbfe7a5:glow?0xffdc91:0xdab578,"xz",glow?.027:.019,at||glow?1:4,29);
        if(!at)ctx.mark("stop"+i,stopNames[i],add(p,[0,.081,.08]),()=>stepTo(i),{kind:"dot",symbol:glow?"✦":"⇥"});
      });
      if(ahead&&!playback&&(phase==="tune"||walk&&cursor===0||rejection?.reason==="reach"))gestureCue(m,add(listener,[0,.10,0]),add(floorStops[destination],[0,.10,0]),t,0xf4cc82);
    }
    xs.forEach((x,i)=>{
      const r=Math.max(0,ringing[i]-dt);ringing[i]=r;
      const sway=(reduced?.01:.26)*Math.sin(t*(12+i*2)+i)*r*r;
      const y=3.12-i*.23,len=1.44-pegs[i]*.092,z=depth[i];
      const anchor=4.82, tilt=p=>[p[0]+sway*(anchor-p[1])/2.3,p[1],p[2]+sway*(anchor-p[1])*.24];
      const at=(h,offset=0)=>tilt([x,h,z+offset]);
      m.tube([x,anchor,z],at(y+.45),.012,.014,0xd6bf81,6,4);
      m.tube(at(y+.48),at(y-len),.253,.216,colors[i],36,4);
      m.tube(at(y+.48),at(y+.539),.253,.167,colors[i],36,4);
      m.tube(at(y-len-.017),at(y-len+.009),.221,.223,0x996133,36,4);
      const lip=at(y-len-.021);
      ring(m,lip,.205,0x995a31,"xz",.013,4,36);
      for(const level of [y+.38,y+.43,y-len+.14])ring(m,at(level),.226+(level-y+len)*.024,0xd2a45c,"xz",.007,4,38);
      m.tube(at(y-len-.033),at(y-len-.25),.026,.019,0xdba86e,8,4);
      m.gem(...at(y-len-.28),.115,.132,.11,verified[i]?0xa3e7bd:0xd8af74,7,t*.5,verified[i]?1:4);
      if(r){
        for(let k=0;k<3;k++){
          const stretch=(1.1-r)*(.32+k*.17);
          const origin=at(y-.22,.12+k*.045);
          ring(m,origin,.259+stretch+k*.067,0xe7cb97,"xy",.006+.009*r,1,24);
        }
      }
      if(r>.28)ctx.light(at(y-.39,.31),[0xffce89,0xf6d99e,0xffb980][i],r*.85);
      const activeTone=(phase==="tune"&&i===active&&canReach(i))||r>.76;
      if(rejection?.i===i&&rejection.reason!=="beat"){
        const p=at(y-.48,.18);
        ring(m,p,.32+.08*(1-rejection.age/1.55),0xf38e7b,"xy",.022,1,25);
        for(const side of [-1,1])m.tube(add(p,[-.10,side*.096,.055]),add(p,[.10,-side*.096,.055]),.013,.012,0xffab93,6,1);
      }
      if(phase==="phrase"&&!playback&&["note","faded"].includes(rejection?.reason)&&(phrase[cursor]&players[i])){
        ring(m,at(y-.61,.16),.285+.023*Math.sin(t*7),0xffd88d,"xy",.014,1,24);
      }
      if(notesInPlace()&&players[i]===phrase[cursor]&&!playback){
        const ready=canReach(i),p=at(y-.62,.07);
        ring(m,p,.30,ready?0xa8e1bc:0xe8b978,"xy",.009,1,24);
      }
      ctx.mark("play"+i,"Tap chime "+(i+1),[x,y-.35,z+.32],()=>play(i,true),{kind:activeTone?"active":"label",disabled:playback,caption:"♪ "+(i+1)});
    });
    m.tube([0,.34,1.28],[0,.52,1.28],.37,.33,brief?0xdaca8b:0xb68e6c,28,4);
    m.gem(0,.50,1.27,.17,.21,.18,0xe2b378,6,t*.35,brief?1:4);
    if(phase==="tune"){
      const x=xs[active],z=depth[active]+.71;
      const y=n=>1.07+n*.145;
      const targetPeg=[x+.41,y(notes[active]),z+.055],actualPeg=[x+.41,y(pegs[active]),z+.055];
      m.tube([x+.41,1.06,z],[x+.41,1.99,z],.021,.021,0x88714d,10,4);
      for(let i=0;i<7;i++)m.sphere([x+.41,y(i),z+.012],[.020,.016,.019],0xc7a66a,4,8,6);
      star(m,[x+.41,y(notes[active]),z+.029],.055,0xffd680,"xy",1);
      m.sphere([x+.41,y(pegs[active]),z+.065],[.039,.039,.018],0x8ce1c6,1,13,7);
      ctx.mark("pitch-reference","Gold pitch on the gauge",targetPeg,()=>{},{kind:"trace"});
      ctx.mark("pitch-current","Teal pitch on the gauge",actualPeg,()=>{},{kind:"trace"});
      if(!verified.some(Boolean)&&!brief)gestureCue(m,[0,.50,1.27],[x,2.03,depth[active]+.36],t,0xe7c879);
      ctx.mark("ref","Play reference "+names[notes[active]],[0,.42,1.84],()=>{
        brief=.6;
        ctx.foley("tap",{amount:.28,pan:0,rate:.76});
        ctx.cue(pitches[notes[active]],1.25,"bell",.61,.020);
        ctx.cue(pitches[notes[active]]*2,.59,"bell",.20,.043);update();
      },{kind:"dot",symbol:"♪"});
      ctx.control("low","− Lower",()=>adjust(-1),{disabled:pegs[active]===0||verified[active]});
      ctx.control("high","+ Raise",()=>adjust(1),{disabled:pegs[active]===6||verified[active]});
    }else{
      if(timed()&&!playback){
        const pulse=[0,.60,1.39],isOpen=beatOpen();
        ring(m,pulse,.29,isOpen?0xffcc72:0x748b80,"xz",.019,isOpen?1:4,34);
        const radius=.31+(isOpen?0:.30*(1-(beat%1.70-.75)/.95));
        ring(m,add(pulse,[0,.012,0]),radius,0xf2c873,"xz",.010,1,33);
        if(rejection?.reason==="beat"&&!isOpen)ring(m,add(pulse,[0,.021,0]),.286,0xff8c78,"xz",.024,1,28);
        ctx.mark("beat-window",isOpen?"Chime pulse open":"Chime pulse waiting",pulse,()=>{},{kind:"trace"});
      }
      const start=-(phrase.length-1)*.213;
      for(let i=0;i<phrase.length;i++){
        const x=start+i*.44, h=.26+.055*Math.sin(t*4+i);
        const tone=phrase[i]===1?0xdfb680:phrase[i]===2?0xf3d48d:phrase[i]===4?0xa4ddcf:0xc6afe7;
        if(movement===2&&(playback||i<cursor||i===cursor)){
          for(let j=0;j<3;j++)if(phrase[i]&players[j])m.sphere([x+(j-1)*.089,h+.125,1.31],[.024,.030,.024],0xd7bdea,1,8,5);
        }
        m.gem(x,h,1.31,.082,.127,.068,i<cursor||playback&&i===next-1?tone:0x72717b,i<cursor?7:5,t*.36,i<cursor||playback&&i===next-1?1:4);
      }
      if(phase==="phrase")ctx.mark("ref",playback?"Listening":movement===2?"Play chords":"Play phrase",[0,.36,1.84],demo,{disabled:playback});
    }
    if(finale>0){
      for(let i=0;i<36;i++){
        const a=i/36*TAU+t*.44,j=i%3,x=xs[j]+.30*Math.cos(a);
        const y=1.00+(i%13)*.29+.144*Math.sin(t*3+i);
        m.gem(x,y,.34+.25*Math.sin(a),.025,.052,.029,[0xf3cda4,0xd2eaad,0xa8dfdb][j],4,a,1);
      }
    }
  }
  return {reset,setup,draw,tick,camera};
}
