const GAME={title:"Chime Bench",description:"Tap hanging bronze chimes and tune their resonators to three reference notes.",accent:"#f3d98a",form:"vault",grade:0x5fb4bc,palette:{sky:0x111b31,haze:0x284358},lampColor:[1.26,.78,.38],lamps:[[-2.2,4.7,2.45],[2.6,3.8,.88]],light:[-.53,.64,.56],ambient:[.47,.56,.53],key:[1,.91,.72],camera:{eye:[1.70,4.62,10.1],at:[0,2.72,.03],fov:.83}};
function makeGame(ctx){
  const pitches=[392,440,493.88,523.25,587.33,659.25,698.46];
  const names=["G","A","B","C","D","E","F"];
  const xs=[-1.49,0,1.49], colors=[0xb98a4c,0xc5ac63,0xc99062];
  let pegs, notes, verified, ringing, active, brief, phase, phrase, cursor, playback, interval, next, finale;
  function reset(){
    const n=Math.floor(Math.random()*3);
    notes=xs.map((_,i)=>i*2+1+(n+i)%3-1);
    pegs=notes.map((v,i)=>v>=5?v-2:i%2===0?v+2:Math.max(0,v-2));
    verified=[false,false,false];ringing=[0,0,0];active=0;brief=0;
    phase="tune";cursor=0;playback=false;interval=0;next=0;finale=0;
    const first=Math.random()<.5?0:2,other=first===0?2:0;
    phrase=Math.random()<.5?[first,1,other,first,1]:[first,other,1,other,first];
    ctx.ui("Tap your chime. Tune it to the reference.",0);
  }
  function setup(m){
    m.box(0,1,-1.7,14,13,.35,0x263a4e,0,8);
    m.box(0,3.32,-1.07,4.84,4.69,.07,0x25364b,0,8);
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
    m.box(0,.23,1.27,2.63,.17,.77,0x624d59,0,10);
  }
  function ringTone(i){
    ringing[i]=1.1;
    const f=pitches[pegs[i]];
    ctx.cue(f,1.25);ctx.cue(f*2,.56,"bell",.30,.025);ctx.cue(f*3,.28,"bell",.17,.045);
  }
  function play(i,verify){
    if(phase==="done"||playback)return;
    if(phase==="phrase"){
      ringTone(i);
      if(phrase[cursor]!==i){
        cursor=0;
        ctx.cue(138,.31,"wood",.45);ctx.ui("Try the phrase again.",.64);return;
      }
      cursor++;ctx.sparkle([xs[i],2.18,0],0xccedd0,10);
      if(cursor===phrase.length){
        phase="done";
        ctx.finish("Chimes in tune!","Three tuned chimes and a five-note phrase.",[0,2.4,.06]);return;
      }
      ctx.ui(cursor+"/"+phrase.length+" notes · play the phrase",.64+.36*cursor/phrase.length);
      return;
    }
    active=i;ringTone(i);
    if(!verify)return;
    if(pegs[i]===notes[i]&&!verified[i]){
      verified[i]=true;
      ctx.sparkle([xs[i],2,0],0xe9cf95,17);
      if(verified.every(Boolean)){
        phase="phrase";ctx.ui("Listen to the phrase, then play it back.",.64);return;
      }
      active=verified.findIndex(v=>!v);
    }
    update();
  }
  function demo(){
    if(playback||phase!=="phrase")return;
    playback=true;next=0;interval=0;cursor=0;
    ctx.ui("Watch which chimes ring.",.64);
  }
  function tick(dt){
    if(phase==="done")finale+=dt;
    if(!playback)return;
    interval-=dt;
    if(interval>0)return;
    if(next===phrase.length){playback=false;ctx.ui("Play the phrase back.",.64);return;}
    ringTone(phrase[next++]);interval=.57;
  }
  function update(){
    ctx.ui("Reference "+names[notes[active]]+" → Chime "+names[pegs[active]],verified.filter(Boolean).length*.64/3);
  }
  function adjust(direction){
    pegs[active]=clamp(pegs[active]+direction,0,6);
    if(verified[active])verified[active]=false;
    play(active,true);
  }
  function draw(m,t,dt){
    brief=Math.max(0,brief-dt);
    xs.forEach((x,i)=>{
      const r=Math.max(0,ringing[i]-dt);ringing[i]=r;
      const sway=.084*Math.sin(t*30)*r;
      const y=2.92-i*.27,len=1.44-pegs[i]*.092;
      m.tube([x,4.82,0],[x+sway,y+.45,0],.012,.014,0xd6bf81,6,4);
      m.tube([x+sway,y+.48,0],[x+sway,y-len,0],.253,.216,colors[i],25,4);
      m.tube([x+sway,y-len-.017,0],[x+sway,y-len+.009,0],.220,.220,0x694c46,26,4);
      m.tube([x+sway,y-len-.033,0],[x+sway,y-len-.25,0],.026,.019,0xdba86e,8,4);
      m.gem(x+sway,y-len-.28,0,.115,.132,.11,verified[i]?0xa3e7bd:0xd8af74,7,t*.5,verified[i]?1:4);
      if(r){
        for(let k=0;k<3;k++){
          const stretch=(1.1-r)*(.18+k*.14);
          ring(m,[x+sway,y-.22,.15+k*.037],.25+stretch+k*.068,0xe7cb97,"xy",.010,1,21);
        }
      }
      ctx.mark("play"+i,"Tap chime "+(i+1),[x,y-.35,.32],()=>play(i,true),{kind:phase==="tune"&&i===active||r>.76?"active":"label",disabled:playback});
    });
    m.tube([0,.34,1.28],[0,.52,1.28],.37,.33,brief?0xdaca8b:0xb68e6c,28,4);
    m.gem(0,.50,1.27,.17,.21,.18,0xe2b378,6,t*.35,brief?1:4);
    if(phase==="tune"){
      ctx.mark("ref","Play reference "+names[notes[active]],[0,.42,1.84],()=>{
        brief=.6;ctx.cue(pitches[notes[active]],1.2);ctx.cue(pitches[notes[active]]*2,.5,"bell",.26);update();
      });
      ctx.control("low","− Lower",()=>adjust(-1),{disabled:pegs[active]===0||verified[active]});
      ctx.control("high","+ Raise",()=>adjust(1),{disabled:pegs[active]===6||verified[active]});
    }else{
      const start=-.88;
      for(let i=0;i<phrase.length;i++){
        const x=start+i*.44, h=.26+.055*Math.sin(t*4+i);
        const tone=[0xdfb680,0xf3d48d,0xa4ddcf][phrase[i]];
        m.gem(x,h,1.31,.082,.127,.068,i<cursor||playback&&i===next-1?tone:0x72717b,i<cursor?7:5,t*.36,i<cursor||playback&&i===next-1?1:4);
      }
      if(phase==="phrase")ctx.mark("ref",playback?"Listening":"Play phrase",[0,.36,1.84],demo,{disabled:playback});
    }
    if(finale>0){
      for(let i=0;i<36;i++){
        const a=i/36*TAU+t*.44,j=i%3,x=xs[j]+.30*Math.cos(a);
        const y=1.00+(i%13)*.29+.144*Math.sin(t*3+i);
        m.gem(x,y,.34+.25*Math.sin(a),.025,.052,.029,[0xf3cda4,0xd2eaad,0xa8dfdb][j],4,a,1);
      }
    }
  }
  return {reset,setup,draw,tick};
}
