const GAME={title:"Roofline Glow",description:"Route a limited string of lights across a snowy chalet roof to light the star.",accent:"#a7e8fd",form:"ice",grade:0x668fff,palette:{sky:0x0c1235,haze:0x4d557d},lampColor:[1.55,.60,.27],lamps:[[0,1.2,3.1],[2.1,4.4,-2.4]],light:[-.46,.67,.58],ambient:[.47,.6,.72],key:[.80,.90,1.05],camera:{eye:[2.05,6.4,11.9],at:[0,2.23,0],fov:.84}};
function makeGame(ctx){
  const heights=[.69,1.34,2.02,2.68,3.37], depths=[2.68,1.62,.54,-.54,-1.68];
  const points=Array.from({length:15},(_,i)=>[(i%3-1)*1.43,heights[Math.floor(i/3)],depths[Math.floor(i/3)]]);
  const neighbors=points.map((_,i)=>points.map((p,j)=>j).filter(j=>Math.abs(j-i)===3||(Math.floor(i/3)===Math.floor(j/3)&&Math.abs(j-i)===1)));
  let path,start,end,budget,spent,beacons,blocked,hits,complete,shiver;
  const cost=(a,b)=>a%3===b%3?1:2;
  const mirror=i=>Math.floor(i/3)*3+2-i%3;
  function reset(){
    const reversed=Math.random()<.5, orient=i=>reversed?mirror(i):i;
    start=orient(0);end=orient(12);
    beacons=[orient(4),orient(8)];
    blocked=new Set([orient(Math.random()<.5?2:6),orient(Math.random()<.5?9:11)]);
    path=[start];budget=14;spent=0;hits=0;complete=false;shiver=0;
    ctx.ui("Link both lanterns, then the roof star.",0);
  }
  function setup(m){
    m.box(0,-1.22,0,21,.58,22,0x425675,0,6);
    const skyRand=seeded(35);
    for(let i=0;i<70;i++){
      const x=(skyRand()-.5)*21,z=-11-skyRand()*8,y=2.4+skyRand()*9;
      m.gem(x,y,z,.018+skyRand()*.019,.045,.025,i%3?0x86aced:0xffd8af,4,i,1);
    }
    for(let i=0;i<8;i++){
      const x=-10+i*2.8,h=1.28+(i*7%5)*.54,z=-7-Math.sin(i*3.1)*1.4;
      m.tube([x,-.94,z],[x,h,z],1.93,.011,0x536487,6,8);
      m.tube([x,h-.53,z],[x,h+.04,z],.44,.011,0x7897c3,6,6);
    }
    m.box(0,-.19,.08,5.6,2.2,4.92,0x563e45,0,5);
    m.box(0,1.86,-1.5,5.86,.15,4.57,0x83b9ce,0,6);
    const roofPoint=(x,z)=>[x,2.22-.609*z,z];
    for(let i=0;i<10;i++){
      const z=-2.42+i*.56, a=roofPoint(-2.83,z),b=roofPoint(2.83,z),c=roofPoint(2.83,z+.55),d=roofPoint(-2.83,z+.55);
      m.quad(a,b,c,d,i%2?0x658da8:0x537791,6);
      m.tube(a,b,.031,.031,0x9cc6d5,5,6);
    }
    m.box(0,-.15,2.61,.73,1.08,.12,0x68484b,0,5);
    for(const side of [-1,1]){
      m.tube(roofPoint(side*2.88,-2.44),roofPoint(side*2.88,2.82),.12,.09,0xc3e5ef,9,6);
      m.box(side*1.53,.04,2.57,.84,.72,.09,0xffba62,0,1);
      m.box(side*1.53,.055,2.63,.046,.83,.051,0x6d4544,0,5);
    }
    m.box(-2.3,3.88,-1.75,.56,1.18,.58,0x784a50,0,8);
    m.box(-2.3,4.48,-1.75,.70,.18,.69,0xc6e6ef,0,6);
    const rnd=seeded(12);
    for(let i=0;i<29;i++){
      const x=(rnd()>.5?1:-1)*(3+rnd()*6),z=-8+rnd()*10,h=1+rnd()*3.7;
      m.tube([x,-.04,z],[x,h*.33,z],.1,.077,0x644b49,7,5);
      for(let j=0;j<3;j++)m.tube([x,h*(.15+j*.23),z],[x,h*(.63+j*.23),z],h*(.27-j*.055),.03,j===2?0x779fb1:0x396474,8,6);
    }
  }
  function connect(index){
    const price=cost(index,path.at(-1));
    if(spent+price>budget){
      shiver=1;ctx.cue(170,.35,"wood",.5);ctx.ui("Short of cable. Undo a hook.",spent/budget);return;
    }
    if(index===end&&hits<2){
      shiver=1;ctx.cue(147,.26,"wood",.56);ctx.ui("Light both lanterns first.",spent/budget);return;
    }
    spent+=price;path.push(index);
    hits=beacons.filter(i=>path.includes(i)).length;
    ctx.cue(330+spent*26,.38);ctx.sparkle(points[index],beacons.includes(index)?0xffd391:0xa8ecff,beacons.includes(index)?25:7);
    if(index===end){complete=true;ctx.finish("Chalet glowing!",(budget-spent)+" cable left. Both lanterns and the rooftop star are lit.",points[end]);return;}
    ctx.ui(spent===budget?"Out of cable. Undo a hook.":(budget-spent)+" cable left · "+hits+"/2 lanterns",spent/budget);
  }
  function draw(m,t,dt){
    shiver=Math.max(0,shiver-dt*1.5);
    const snow=seeded(244);
    for(let i=0;i<26;i++){
      const x=(snow()-.5)*10,z=(snow()-.47)*10,y=(snow()*6-t*(.26+snow()*.35))%6;
      m.gem(x+.27*Math.sin(t+i),y<0?y+6:y,z,.017,.044,.017,0xb3ccfb,4,i,1);
    }
    const current=path.at(-1);
    const edges=neighbors[current];
    points.forEach((p,i)=>{
      const lit=path.includes(i), active=edges.includes(i)&&!lit&&!blocked.has(i);
      if(blocked.has(i)){
        m.gem(...add(p,[0,.015,0]),.21,.13,.17,0xb0cef3,6,0,6);
        return;
      }
      m.tube(add(p,[0,-.18,0]),p,.042,.035,lit?0x5d4b47:0x394d65,7,4);
      if(i===end)star(m,add(p,[0,.16,0]),.28,lit?0xfade9c:0xc5c2a4,"xy",lit?1:4);
      else if(beacons.includes(i)){
        m.box(p[0],p[1]+.10,p[2],.17,.24,.17,0xb28955,0,4);
        m.sphere(add(p,[0,.13,.09]),[.083,.124,.024],lit?0xffbf61:0x936f52,lit?1:9,14,7);
        m.tube(add(p,[0,.21,0]),add(p,[0,.30,0]),.142,.016,0x61637e,7,4);
      }else m.sphere(p,[.102,.102,.102],lit?0xffcb86:active?0x9ce8f3:0x4d6171,lit||active?1:4,11,7);
      if(active&&current!==end)ctx.mark("hook"+i,"Connect hook "+(i+1)+(i===end?" · Star":""),p,()=>connect(i),{kind:"dot",symbol:i===end?"★":beacons.includes(i)?"✦":cost(i,current)});
      if(current===i)ring(m,add(p,[0,.018,0]),.18+.02*Math.sin(t*4),shiver?0xff775a:0xffd898,"xz",.011,1,15);
    });
    for(let i=1;i<path.length;i++){
      const a=points[path[i-1]],b=points[path[i]];
      let last=a;
      for(let j=1;j<=7;j++){
        const f=j/7,p=lerpPoint(a,b,f);p[1]-=.105*Math.sin(f*Math.PI);
        m.tube(last,p,.024,.024,0x2f5156,6,4);last=p;
        if(j<7)m.sphere(add(p,[0,-.047,0]),[.059,.076,.059],[0xffdc86,0x8ee9f3,0xf299a3][(i+j)%3],1,8,6);
      }
    }
    if(complete){
      for(let i=0;i<24;i++){
        const a=i*TAU/24+t*.6,r=.31+(i%4)*.15;
        const pp=add(points[end],[r*Math.cos(a),.53+(i%7)*.15+.15*Math.sin(t*2+i),r*Math.sin(a)]);
        m.gem(...pp,.034,.087,.035,i%3===0?0x79dfff:0xffc382,4,a,1);
      }
      for(let i=0;i<3;i++)ring(m,add(points[end],[0,.12+i*.24,0]),.28+i*.13,0xe3bd8f,"xz",.009,1,15);
    }
    if(path.length>1&&current!==end)ctx.control("undo","Undo hook",()=>{
      const last=path.pop();spent-=cost(last,path.at(-1));hits=beacons.filter(i=>path.includes(i)).length;ctx.cue(260,.24,"wood",.6);
      ctx.ui((budget-spent)+" cable left.",spent/budget);
    });
  }
  return {reset,setup,draw};
}
