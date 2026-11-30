const GAME={title:"Velvet Press",description:"Stamp a velvet tile with three pressures to emboss a soft relief.",accent:"#ffcaee",form:"vault",palette:{sky:0x3a273b,haze:0x84596e},light:[-.60,.73,.42],ambient:[.55,.46,.56],key:[1,.80,.88],camera:{eye:[.7,10.4,6.65],at:[0,.1,0],fov:.72}};
function makeGame(ctx){
  const samples=Array.from({length:9},(_,i)=>[(i%3-1)*1.21,.59,(Math.floor(i/3)-1)*1.27]);
  let patterns, values, held, elapsed, selected, shock, reached;
  const levels=[.34,.68,1.04], shades=[0xde9dbb,0xf9c6de,0xffe5eb];
  function reset(){
    const formations=[[0,-1,0,-1,2,-1,0,-1,0],[1,0,1,0,2,0,1,0,1],[0,1,0,1,2,1,0,1,0]];
    patterns=formations[Math.floor(Math.random()*formations.length)];
    values=patterns.map(()=>-1);held=-1;elapsed=0;selected=-1;shock=0;reached=0;
    ctx.ui("Hold each stamp. Release at its mark.",0);
  }
  const all=()=>patterns.filter(v=>v>=0).length;
  function stamp(i,d){
    held=-1;
    const ideal=levels[patterns[i]], ok=Math.abs(d-ideal)<.23;
    if(!ok){
      selected=i;shock=.40;ctx.cue(118,.28,"felt",.42);
      ctx.ui(d<ideal?"Release a little later.":"Release a little sooner.",reached/all());return;
    }
    values[i]=patterns[i];reached++;
    ctx.cue(191+values[i]*52,.22,"felt",.85);
    ctx.sparkle(samples[i],shades[values[i]],6);
    if(reached===all()){ctx.finish("Relief finished!","The embossed velvet catches the light from every angle.",[0,.85,0]);return;}
    ctx.ui("Hold and release on the gold mark.",reached/all());
  }
  function setup(m){
    m.box(0,-.29,0,20,.49,20,0x513d53,0,10);
    m.box(0,.04,0,5.5,.30,5.75,0x634657,0,5);
    m.box(0,.21,0,5.28,.055,5.50,0xd49c83,0,4);
    m.box(0,.29,0,5.07,.12,5.28,0x633454,0,10);
    const rand=seeded(66);
    for(let i=0;i<710;i++){
      const x=(rand()-.5)*4.97,z=(rand()-.5)*5.15;
      m.tube([x,.356,z],[x+.018,.37+rand()*.015,z+.013],.005,.003,i%3?0x5e334f:0x9c5f83,4,10);
    }
  }
  function draw(m,t,dt){
    if(held>=0)elapsed+=dt;
    shock=Math.max(0,shock-dt);
    samples.forEach((p,i)=>{
      const grade=patterns[i],filled=values[i]>=0,[x,,z]=p;
      let y=.47;
      if(i===held)y-=Math.min(.096,elapsed*.127);
      const color=filled?shades[grade]:grade<0?0x643956:0x9d537c;
      m.sphere([x,y,z],[.54,filled?.103+.039*grade:.133,.53],color,10,16,8);
      if(grade>=0){
        for(let j=0;j<=grade;j++) m.gem(x+(j-grade/2)*.12,y+.151,z,.04,.026,.056,filled?0xc779a1:0xeec5bc,5,0,4);
      }
      if(filled||grade<0)return;
      const ringColor=i===selected&&shock>0?0xff9187:0xc68d9b;
      ring(m,[x,y+.041,z],.52,ringColor,"xz",.022,4,20);
      ctx.mark("stamp"+i,"Press tile "+(i+1)+" · "+["light","medium","deep"][grade],p,()=>stamp(i,levels[grade]),{
        kind:"touch",
        hold(duration,phase){
          if(phase==="start"){held=i;elapsed=0;ctx.cue(120,.18,"felt",.63);}
          if(phase==="end")stamp(i,duration);
          if(phase==="cancel")held=-1;
        }
      });
    });
    if(held>=0){
      const [x,,z]=samples[held],start=x-.43, stop=start+clamp(elapsed/1.33,0,1)*.86,ideal=start+levels[patterns[held]]/1.33*.86;
      m.box(x,.76,z,.89,.049,.087,0x3a2e43,0,4);
      m.box((start+stop)/2,.792,z,Math.max(.013,stop-start),.031,.058,0xffbdd6,0,1);
      m.box(ideal,.809,z,.042,.057,.113,0xffd697,0,1);
    }
  }
  return {reset,setup,draw};
}
