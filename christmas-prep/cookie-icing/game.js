const GAME={title:"Cookie Icing",description:"Pipe three holiday cookies by tracing their raised patterns.",accent:"#ffe8a8",form:"vault",grade:0xf0aca3,palette:{sky:0x281829,haze:0x654443},lampColor:[1.35,.66,.27],lamps:[[-2.1,3.0,.8],[2.6,4.1,-1.8]],light:[-.50,.83,.33],ambient:[.61,.52,.49],key:[1.03,.89,.77],camera:{eye:[1.23,10.55,6.05],at:[0,.16,0],fov:.75}};
function makeGame(ctx){
  const centers=[[0,.37,2.27],[-.12,.40,-.09],[.05,.42,-2.54]];
  const patterns=[
    [[0,-.77],[.70,-.16],[.52,.70],[-.52,.70],[-.70,-.16]],
    [[-.08,-.81],[.72,.23],[.38,.29],[.38,.76],[-.39,.76],[-.39,.28],[-.72,.25]],
    [[0,-.83],[.24,-.24],[.82,-.22],[.38,.15],[.51,.77],[0,.43],[-.52,.76],[-.38,.15],[-.82,-.22],[-.24,-.24]]
  ];
  const shade=[0xead7a7,0xbeecd7,0xf5c0bb];
  const base=[0xc48551,0x98603d,0xb77845];
  let cookie, dot, points, all, dragging, dir, trace, slips, breaks, edge, topping, glazed;
  function reset(){
    cookie=0;dot=0;dragging=false;slips=0;breaks=0;edge=false;topping=0;glazed=false;dir=Math.random()<.5?-1:1;trace=null;
    all=patterns.map((p,i)=>{
      const q=dir<0?[p[0],...p.slice(1).reverse()]:p;
      return [...q,q[0]].map(([x,z])=>add(centers[i],[x,.20,z]));
    });
    points=all[0];ctx.ui("Drag from the glowing dot along the guide.",0);
  }
  function setup(m){
    plankTop(m,0x784938,-.07,8.5,9);
    m.box(0,.042,0,4.78,.24,7.42,0x4c5456,0,4);
    m.box(0,.172,0,4.50,.036,7.13,0xb2a099,0,4);
    m.box(0,.204,0,4.24,.019,6.82,0xe6cba5,0,10);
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
    for(let i=0;i<380;i++){
      const x=(rand()-.5)*4.08,z=(rand()-.5)*6.65;
      m.gem(x,.218,z,.012+rand()*.014,.006,.011,0xc0a684,4,rand()*4,0);
    }
    for(const [i,c] of centers.entries()){
      const r=1.02;
      m.tube(add(c,[0,-.14,0]),add(c,[0,.13,0]),r,r*.94,base[i],30,0);
      m.tube(add(c,[0,.129,0]),add(c,[0,.151,0]),r*.94,r*.91,0xb88151,30,0);
      for(let j=0;j<21;j++){
        const a=rand()*TAU, d=Math.sqrt(rand())*.87;
        m.gem(c[0]+d*Math.cos(a),c[1]+.155,c[2]+d*Math.sin(a),.014,.013,.014,0x926444,4,0,0);
      }
    }
  }
  function pipe(){
    if(cookie===3)return;
    const p=points[dot];
    ctx.cue(294+dot*28,.145,"water",.43);
    dot++;
    if(dot===points.length){
      ctx.sparkle(p,shade[cookie],11);
      dot=0;cookie++;slips=0;edge=false;
      points=all[cookie];trace=null;dragging=false;
      if(cookie===3){
        ctx.ui("Tap each cookie to add sugar crystals.",.87);
        ctx.cue(662,.44,"bell",.58);return;
      }
    }
    ctx.ui(cookie?"Follow the next glowing dot.":"Draw the icing line.",(cookie+(dot/(points?.length||1)))*.29);
  }
  function distance(p,a,b){
    const v=[b[0]-a[0],b[1]-a[1]],denom=v[0]*v[0]+v[1]*v[1]||1;
    const f=clamp(((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/denom,0,1);
    return Math.hypot(p[0]-a[0]-v[0]*f,p[1]-a[1]-v[1]*f);
  }
  function gesture(phase,s,project){
    if(phase==="end"){dragging=false;trace=null;edge=false;return;}
    if(cookie===3)return;
    if(phase==="down"){
      const a=project(points[Math.max(0,dot-1)]),b=project(points[dot]);
      dragging=distance(s,a,b)<33;
      if(!dragging)return;
    }
    if(!dragging)return;
    const previous=trace||s,target=project(points[dot]);
    const from=project(points[Math.max(0,dot-1)]);
    trace=s;
    const tolerance=[32,28,24][cookie];
    if(distance(s,from,target)>tolerance&&distance(target,previous,s)>tolerance*.71){
      if(!edge){slips++;edge=true;ctx.cue(125,.19,"felt",.55);}
      if(slips>=3){
        breaks++;slips=0;dot=0;dragging=false;trace=null;
        ctx.ui("New icing bag. Follow the dotted guide.",cookie*.29);
      }else ctx.ui("Back to the guide · "+(3-slips)+" slips left",(cookie+dot/points.length)*.29);
      return;
    }
    edge=false;
    if(distance(target,previous,s)<=tolerance*.64)pipe();
  }
  function crystal(i){
    if(topping&(1<<i))return;
    topping|=1<<i;
    ctx.sparkle(centers[i],shade[i],23);ctx.cue(432+i*117,.43,"bell",.65);
    if(topping===7){
      glazed=true;
      ctx.finish("Three iced cookies!",breaks?"All three patterns finished and dusted with sugar.":"Three clean outlines with sparkling sugar crystals.",centers[1]);
    }
  }
  function draw(m,t,dt){
    all.forEach((p,i)=>{
      const count=i<cookie?p.length:i===cookie?dot:0;
      for(let j=1;j<count;j++)m.tube(p[j-1],p[j],.063,.063,shade[i],9,9);
      for(let j=0;j<count;j++)m.sphere(p[j],[.065,.068,.065],shade[i],9,9,6);
      if(topping&(1<<i)){
        for(let j=0;j<13;j++){
          const a=j*TAU/13,r=.22+(j%5)*.12,q=add(centers[i],[r*Math.cos(a),.18+.027*Math.sin(t*5+j),r*Math.sin(a)]);
          m.gem(...q,.025,.052,.025,[0xffcf92,0xc2edec,0xffb2af][(i+j)%3],4,a+j,1);
        }
      }else if(cookie===3&&!glazed){
        ctx.mark("sugar"+i,"Sugar cookie "+(i+1),add(centers[i],[0,.26,0]),()=>crystal(i),{kind:"dot",symbol:"✦"});
      }
      if(i>cookie)return;
      if(i===cookie){
        for(let j=dot;j<p.length-1;j++){
          m.sphere(p[j],[.039,.034,.039],0xe8ba82,4,7,5);
        }
        if(dot>0){
          for(let j=1;j<6;j++){
            const q=lerpPoint(p[dot-1],p[dot],j/6);
            m.sphere(q,[.026,.018,.026],0xe9ba8f,1,7,5);
          }
        }
        const target=p[dot];
        ring(m,target,.128+.034*Math.sin(t*6),0xffe6ad,"xz",.017,1,16);
        m.sphere(target,[.055,.055,.055],0xffecc2,1,9,6);
        ctx.mark("ice","Pipe dot "+(dot+1)+" of "+p.length,target,pipe,{kind:"trace"});
      }
    });
  }
  return {reset,setup,draw,gesture};
}
