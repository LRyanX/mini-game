const GAME={title:"Cookie Icing",description:"Pipe three holiday cookies by tracing their raised patterns.",accent:"#ffe8a8",form:"vault",palette:{sky:0x4c2c2b,haze:0xa56751},light:[-.50,.83,.33],ambient:[.61,.52,.49],key:[1.03,.89,.77],camera:{eye:[1.23,10.55,6.05],at:[0,.16,0],fov:.75}};
function makeGame(ctx){
  const centers=[[0,.37,2.27],[-.12,.40,-.09],[.05,.42,-2.54]];
  const patterns=[
    [[0,-.77],[.70,-.16],[.52,.70],[-.52,.70],[-.70,-.16]],
    [[-.08,-.81],[.72,.23],[.38,.29],[.38,.76],[-.39,.76],[-.39,.28],[-.72,.25]],
    [[0,-.83],[.24,-.24],[.82,-.22],[.38,.15],[.51,.77],[0,.43],[-.52,.76],[-.38,.15],[-.82,-.22],[-.24,-.24]]
  ];
  const shade=[0xead7a7,0xbeecd7,0xf5c0bb];
  const base=[0xc48551,0x98603d,0xb77845];
  let cookie, dot, points, all, dragging, dir, trace;
  function reset(){
    cookie=0;dot=0;dragging=false;dir=Math.random()<.5?-1:1;trace=null;
    all=patterns.map((p,i)=>{
      const q=dir<0?[p[0],...p.slice(1).reverse()]:p;
      return [...q,q[0]].map(([x,z])=>add(centers[i],[x,.20,z]));
    });
    points=all[0];ctx.ui("Trace the glowing dots.",0);
  }
  function setup(m){
    plankTop(m,0x784938,-.07,8.5,9);
    m.box(0,.042,0,4.78,.24,7.42,0x4c5456,0,4);
    m.box(0,.172,0,4.50,.036,7.13,0xb2a099,0,4);
    m.box(0,.204,0,4.24,.019,6.82,0xe6cba5,0,10);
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
      dot=0;cookie++;
      points=all[cookie];trace=null;
      if(cookie===3){ctx.finish("Three iced cookies!","A bell, a tree and a star for the holiday tray.",centers[1]);return;}
    }
    ctx.ui(cookie?"Follow the next glowing dot.":"Draw the icing line.",(cookie+(dot/(points?.length||1)))/3);
  }
  function gesture(phase,s,project){
    if(phase==="end"){dragging=false;trace=null;return;}
    if(phase==="down")dragging=true;
    if(!dragging||cookie===3)return;
    const previous=trace||s;
    trace=s;
    while(points&&dot<points.length){
      const target=project(points[dot]),v=[s[0]-previous[0],s[1]-previous[1]];
      const f=clamp(((target[0]-previous[0])*v[0]+(target[1]-previous[1])*v[1])/(v[0]*v[0]+v[1]*v[1]||1),0,1);
      if(Math.hypot(target[0]-previous[0]-f*v[0],target[1]-previous[1]-f*v[1])>23)break;
      pipe();
    }
  }
  function draw(m,t,dt){
    all.forEach((p,i)=>{
      const count=i<cookie?p.length:i===cookie?dot:0;
      for(let j=1;j<count;j++)m.tube(p[j-1],p[j],.063,.063,shade[i],9,9);
      for(let j=0;j<count;j++)m.sphere(p[j],[.065,.068,.065],shade[i],9,9,6);
      if(i>cookie)return;
      if(i===cookie){
        for(let j=dot;j<p.length-1;j++){
          m.sphere(p[j],[.039,.034,.039],0xe8ba82,4,7,5);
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
