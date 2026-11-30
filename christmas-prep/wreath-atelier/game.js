const GAME={title:"Wreath Atelier",description:"Dress a fir wreath in jewel-toned ornaments and tie its Christmas bow.",accent:"#ffc797",form:"vault",palette:{sky:0x262231,haze:0x6c3b37},light:[-.45,.79,.55],key:[1,.87,.74],ambient:[.46,.46,.48],camera:{eye:[.58,3.92,10.7],at:[0,2.68,.22],fov:.86}};
function makeGame(ctx){
  const colors=[0xc92443,0xf5bf53,0x61c6b5], shapes=["Bauble","Star","Drop"];
  const trays=[[-1.45,1.04,1.43],[0,1.04,1.44],[1.45,1.04,1.43]];
  const center=[0,3.18,0];
  const slots=Array.from({length:6},(_,i)=>{
    const a=Math.PI/2-i*TAU/6;
    return [Math.cos(a)*1.58,3.18+Math.sin(a)*1.58,.78];
  });
  let selected, filled, sequence, bow, pulse;
  function reset(){
    selected=-1;filled=Array(6).fill(false);bow=false;pulse=0;
    const start=Math.floor(Math.random()*3);
    sequence=Array.from({length:6},(_,i)=>(i+Math.floor(i/3)+start)%3);
    ctx.ui("Pick an ornament. Match its shape.",0);
  }
  function jewel(m,type,p,dim=1){
    const [x,y,z]=p,r=.25*dim;
    if(type===0) m.sphere(p,[r,r,r],colors[type],9,16,10);
    if(type===1) star(m,p,r*1.36,colors[type],"xy");
    if(type===2) m.gem(x,y,z,r,r*1.38,r*.75,colors[type],6,.31,9);
    m.box(x,y+r*1.07,z,.10,.10,.09,0xd6a755,0,4);
  }
  function setup(m){
    m.box(0,3,-.56,12,13,.36,0x49282c,0,5);
    for(let x=-5;x<5;x+=.66){
      m.box(x,2.9,-.36,.02,11,.04,0x321f26,0,5);
      m.box(x,.84,.94,.63,.18,2.07,0x763b32,0,5);
    }
    const rand=seeded(121);
    for(let i=0;i<178;i++){
      const a=i/178*TAU, r=1.47+(rand()-.5)*.51, x=Math.cos(a)*r, y=3.18+Math.sin(a)*r;
      const z=.02+rand()*.48, d=.19+rand()*.18;
      m.oval(x,y,z,d,d*.38,d*.71,[0x123e34,0x1c583e,0x316e49,0x407b53][i%4],-a,0,5);
      if(i%7===0)m.sphere([x+.07,y,z+.12],[.06,.06,.06],0x94243f,9,7,5);
    }
    for(let i=0;i<3;i++){
      const [x,,z]=trays[i];
      m.sphere([x,.93,z],[.61,.087,.46],0x7f4a40,5,18,6);
    }
    for(let x of [-3.4,3.4])for(let y of [2.1,3.12,4.14,5.16]){
      m.tube([x,y-.28,-.12],[x,y+.28,-.12],.095,.095,0xf5cc95,12,0);
      m.gem(x,y+.42,-.12,.07,.16,.06,0xffab45,6,0,1);
    }
  }
  function place(i){
    if(selected<0){ctx.ui("Choose an ornament from the ledge.",filled.filter(Boolean).length/7);return;}
    if(selected!==sequence[i]){
      ctx.ui("That opening has a different shape.",filled.filter(Boolean).length/7);
      ctx.cue(180,.24,"felt",.6);return;
    }
    filled[i]=true;selected=-1;pulse=i+1;
    ctx.cue(392+i*47,.46);
    ctx.sparkle(slots[i],colors[sequence[i]],8);
    const n=filled.filter(Boolean).length;
    ctx.ui(n===6?"Tie the bow to finish.":"Pick the next ornament.",n/7);
  }
  function draw(m,t){
    trays.forEach((p,i)=>{
      jewel(m,i,add(p,[0,selected===i?.20+.04*Math.sin(t*5):.07,.05]),1.14);
      if(!bow&&filled.some(v=>!v)) ctx.mark("tray"+i,"Pick "+shapes[i],[(i-1)*1.37,p[1]-.17,p[2]+.25],()=>{
        selected=i;ctx.ui("Match the "+shapes[i].toLowerCase()+" opening.",filled.filter(Boolean).length/7);ctx.cue(490+i*99,.32);
      },{kind:selected===i?"active":"label"});
    });
    slots.forEach((p,i)=>{
      const s=sequence[i];
      if(filled[i]){jewel(m,s,p,1.03+(pulse===i+1?.034*Math.sin(t*8):0));return;}
      ring(m,p,.31,selected===s?0xffd577:0x9ea086,"xy",.017,selected===s?1:4,18);
      const end=[...p];end[2]-=.026;
      if(s===0)ring(m,end,.125,0xe8d6ae,"xy",.019,1,16);
      if(s===1)star(m,end,.19,0xd9bf87,"xy",1);
      if(s===2)m.gem(...end,.106,.18,.05,0xc4e7d3,4,.4,1);
      ctx.mark("slot"+i,"Place "+shapes[s]+" at "+["top","upper right","lower right","bottom","lower left","upper left"][i],p,()=>place(i),{kind:"touch"});
    });
    if(filled.every(Boolean)){
      const y=1.60,z=.82;
      for(const s of [-1,1]){
        const f=bow?1:.58;
        m.oval(s*.27*f,y,z,.31*f,.10,.20,0xba2646,s*.30,9,8);
        m.tube([0,y,z+.03],[s*.30,y-.42*f,z+.12],.093,.12,0x99223d,7,10);
      }
      m.sphere([0,y,z+.08],[.14,.13,.12],0xd93d54,9,13,9);
      if(!bow)ctx.mark("bow","Tie bow",[0,y-.18,z+.10],()=>{
        bow=true;
        ctx.finish("Wreath ready!","Six ornaments and a velvet bow. Christmas is at the door.",center);
      });
    }
  }
  return {reset,setup,draw};
}
