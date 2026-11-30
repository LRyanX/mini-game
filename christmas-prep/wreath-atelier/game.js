const GAME={title:"Wreath Atelier",description:"Build a balanced Christmas wreath with opposite pairs and tie a velvet bow.",accent:"#ffcd93",form:"vault",grade:0xe8b279,palette:{sky:0x161526,haze:0x593039},light:[-.45,.64,.60],key:[1.08,.78,.57],ambient:[.39,.34,.45],lampColor:[1.34,.60,.28],lamps:[[-2.8,4.0,1.9],[2.5,3.9,1.7]],camera:{eye:[.60,3.91,11.20],at:[0,2.77,.28],fov:.81}};
function makeGame(ctx){
  const colors=[0xc22042,0xe6a334,0x2da991,0xa965d2], shapes=["Bauble","Star","Drop","Bell"], letters=["●","★","◆","▲"];
  const trays=shapes.map((_,i)=>[(i-1.5)*.91,.99,1.70]);
  const center=[0,3.27,.27];
  const positions=Array.from({length:8},(_,i)=>{
    const a=Math.PI/2-i*TAU/8;
    return [Math.cos(a)*1.54,3.27+Math.sin(a)*1.54,.76];
  });
  const wreathSlots=["top","upper right","right","lower right","bottom","lower left","left","upper left"];
  let selected, filled, clues, bow, count, mistakes, last, phase, finale;
  function reset(){
    const recipe=[0,1,2,3];
    for(let i=recipe.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[recipe[i],recipe[j]]=[recipe[j],recipe[i]];
    }
    clues=new Map([[0,recipe[0]],[2,recipe[2]],[7,recipe[3]]]);
    filled=Array(8).fill(-1);selected=-1;count=0;bow=false;mistakes=0;last=-1;phase=0;finale=0;
    ctx.ui("Match a brass outline. Mirror it across the wreath.",0);
  }
  const inventory=i=>2-filled.filter(value=>value===i).length;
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
    m.box(0,3,-.76,13,11,.39,0x43242d,0,5);
    for(let x=-5;x<5;x+=.62){
      m.box(x,2.88,-.54,.015,10,.031,0x211c29,0,5);
      m.box(x,.77,.93,.592,.22,2.26,0x804638,0,5);
    }
    m.box(0,.68,1.91,4.90,.18,.085,0x63383a,0,4);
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
      m.oval(x,y,z,d,d*.40,d*.66,[0x12382c,0x174d34,0x366b44,0x4b7f57][i%4],-a-.16,0,6);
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
    if(bow)return;
    const p=positions[i],opposite=(i+4)%8,known=clues.get(i),partner=clues.get(opposite);
    if(filled[i]>=0){
      selected=filled[i];filled[i]=-1;count--;last=i;
      ctx.cue(270,.25,"felt",.55);ctx.ui("Ornament lifted. Tap its new hook.",count/9);return;
    }
    if(selected<0){ctx.ui("Pick an ornament from the trays.",count/9);return;}
    if(!inventory(selected)||known!==undefined&&known!==selected||partner!==undefined&&partner!==selected||filled[opposite]>=0&&filled[opposite]!==selected){
      last=i;phase=.55;mistakes++;
      ctx.cue(162,.29,"felt",.75);
      ctx.ui(!inventory(selected)?"That tray is empty. Pick another.":"Mirror the outline across the wreath.",count/9);return;
    }
    filled[i]=selected;count++;last=i;phase=0;selected=-1;
    ctx.cue(390+i*34,.5);
    ctx.sparkle(p,colors[filled[i]],12);
    ctx.ui(count===8?"All pairs balanced. Tie the bow.":"Pair the same ornaments straight across.",count/9);
  }
  function draw(m,t,dt){
    phase=Math.max(0,phase-dt);
    if(bow)finale+=dt;
    trays.forEach((p,i)=>{
      const n=inventory(i);
      if(n>0)ornament(m,i,add(p,[0,selected===i?.16+.027*Math.sin(t*5):.05,.02]),1.05);
      if(n===2)ornament(m,i,add(p,[-.20,-.075,-.15]),.68);
      if(!bow&&n)ctx.mark("tray"+i,shapes[i]+" · "+n,[p[0],p[1]-.16,p[2]+.28],()=>{
        selected=i;ctx.ui("Pick a hook for the "+shapes[i].toLowerCase()+".",count/9);ctx.cue(488+i*93,.31);
      },{kind:selected===i?"active":"label"});
    });
    positions.forEach((p,i)=>{
      const mate=(i+4)%8,f=filled[i],known=clues.get(i),aligned=f>=0&&filled[mate]===f;
      if(f>=0){
        ornament(m,f,add(p,[0,0,.10]),1.12+(last===i?.028*Math.sin(t*8):0));
        if(aligned)ring(m,p,.277,0xf6b864,"xy",.012,1,19);
      }else{
        const hot=phase>0&&last===i;
        ring(m,p,.26,hot?0xe7636d:0x9e8a5d,"xy",.016,hot?1:4,20);
        if(known!==undefined){
          if(known===0)ring(m,p,.101,0xd5a86f,"xy",.015,1,16);
          if(known===1)star(m,p,.145,0xd5a86f,"xy",1);
          if(known===2)m.gem(...p,.094,.162,.035,0xd5a86f,4,.40,1);
          if(known===3)m.tube(add(p,[0,-.090,0]),add(p,[0,.12,0]),.102,.025,0xd5a86f,6,1);
        }else if(filled[mate]>=0){
          m.gem(...add(p,[0,0,.02]),.035+.02*Math.sin(t*6),.075,.03,colors[filled[mate]],4,.3,1);
        }
      }
      if(!bow)ctx.mark("hook"+i,(f>=0?"Lift "+shapes[f]+" at ":"Place at ")+wreathSlots[i]+(known===undefined?"":" · "+letters[known]),p,()=>markSlot(i),{kind:"touch"});
    });
    if(count===8){
      const y=1.74,z=.91,f=bow?Math.min(1,finale*3+.56):.56;
      for(const s of [-1,1]){
        m.oval(s*.32*f,y,z,.35*f,.105,.21,0xa52a53,s*.37,9,12);
        m.tube([0,y,z],[s*.39,y-.54*f,z+.07],.108,.145,0x7c193b,9,10);
      }
      m.sphere([0,y,z+.09],[.147,.13,.11],0xd33d6b,9,14,10);
      if(!bow)ctx.mark("bow","Tie velvet bow",[0,y-.15,z+.12],()=>{
        bow=true;ctx.finish("Wreath ready!",mistakes?"Eight ornaments in balanced pairs.":"Eight ornaments, perfectly paired on the first try.",center);
      });
    }
    if(bow){
      for(let i=0;i<48;i++){
        const a=i/48*TAU+t*.32,r=1.56+.11*Math.sin(t*1.1+i*2.1);
        m.gem(Math.cos(a)*r,3.27+Math.sin(a)*r,.93+.17*Math.cos(t+i),.028,.047,.028,i%4?0xffd996:0xf8f3bf,5,a,1);
      }
    }
  }
  return {reset,setup,draw};
}
