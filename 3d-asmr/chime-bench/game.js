const GAME={title:"Chime Bench",description:"Tap hanging bronze chimes and tune their resonators to three reference notes.",accent:"#f3d98a",form:"vault",palette:{sky:0x213637,haze:0x597267},light:[-.53,.64,.56],ambient:[.47,.56,.53],key:[1,.91,.72],camera:{eye:[1.70,4.62,10.1],at:[0,2.72,.03],fov:.83}};
function makeGame(ctx){
  const pitches=[392,440,493.88,523.25,587.33,659.25,698.46];
  const names=["G","A","B","C","D","E","F"];
  const xs=[-1.49,0,1.49], colors=[0xb98a4c,0xc5ac63,0xc99062];
  let pegs, notes, verified, ringing, active, brief;
  function reset(){
    const n=Math.floor(Math.random()*3);
    notes=xs.map((_,i)=>i*2+1+(n+i)%3-1);
    pegs=notes.map((v,i)=>v>=5?v-2:i%2===0?v+2:Math.max(0,v-2));
    verified=[false,false,false];ringing=[0,0,0];active=0;brief=0;
    ctx.ui("Tap your chime. Tune it to the reference.",0);
  }
  function setup(m){
    m.box(0,1,-1.7,14,13,.35,0x344647,0,8);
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
  function play(i,verify){
    active=i;ringing[i]=1.1;
    const f=pitches[pegs[i]];
    ctx.cue(f,1.3);ctx.cue(f*2,.56,"bell",.32,.022);ctx.cue(f*3,.28,"bell",.18,.03);
    if(!verify)return;
    if(pegs[i]===notes[i]&&!verified[i]){
      verified[i]=true;
      ctx.sparkle([xs[i],2,0],0xe9cf95,15);
      if(verified.every(Boolean)){
        ctx.finish("Chimes in tune!","Three matched notes ring together.",[0,2.5,0]);return;
      }
      active=verified.findIndex(v=>!v);
    }
    update();
  }
  function update(){
    ctx.ui("Reference "+names[notes[active]]+" → Chime "+names[pegs[active]],verified.filter(Boolean).length/3);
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
      if(r)ring(m,[x+sway,y-.22,.08],.26+(1.1-r)*.15,0xffe2a7,"xy",.012,1,17);
      ctx.mark("play"+i,"Tap chime "+(i+1),[x,y-.35,.32],()=>play(i,true),{kind:i===active?"active":"label"});
    });
    m.tube([0,.34,1.28],[0,.52,1.28],.37,.33,brief?0xdaca8b:0xb68e6c,28,4);
    m.gem(0,.50,1.27,.17,.21,.18,0xe2b378,6,t*.35,brief?1:4);
    ctx.mark("ref","Play reference "+names[notes[active]],[0,.42,1.84],()=>{
      brief=.6;ctx.cue(pitches[notes[active]],1.2);ctx.cue(pitches[notes[active]]*2,.5,"bell",.26);update();
    });
    ctx.control("low","− Lower",()=>adjust(-1),{disabled:pegs[active]===0});
    ctx.control("high","+ Raise",()=>adjust(1),{disabled:pegs[active]===6});
  }
  return {reset,setup,draw};
}
