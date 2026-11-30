const GAME={title:"Roofline Glow",description:"Route a limited string of lights across a snowy chalet roof to light the star.",accent:"#a7e8fd",form:"ice",palette:{sky:0x153251,haze:0x687a9a},light:[-.46,.67,.58],ambient:[.47,.6,.72],key:[.80,.90,1.05],camera:{eye:[2.05,6.4,11.9],at:[0,2.23,0],fov:.84}};
function makeGame(ctx){
  const heights=[.78,1.68,2.55,3.47], depths=[2.6,1.15,-.27,-1.82];
  const points=Array.from({length:12},(_,i)=>[(i%3-1)*1.48,heights[Math.floor(i/3)],depths[Math.floor(i/3)]]);
  const links=[[1,3],[0,2,4],[1,5],[0,4,6],[1,3,5,7],[2,4,8],[3,7,9],[4,6,8,10],[5,7,11],[6,10],[7,9,11],[8,10]];
  let path, start, end, budget, spent;
  const cost=(a,b)=>a%3===b%3?1:2;
  function reset(){
    start=Math.random()<.5?0:2;end=start===0?11:9;path=[start];budget=7;spent=0;
    ctx.ui("Tap a glowing hook. Reach the star.",0);
  }
  function setup(m){
    m.box(0,-.48,0,19,.68,20,0xb7cddd,0,6);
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
    if(spent+price>budget){ctx.cue(170,.35,"wood",.5);ctx.ui("Short of cable. Undo a hook.",spent/budget);return;}
    spent+=price;path.push(index);
    ctx.cue(392+spent*38,.38);ctx.sparkle(points[index],0xa8ecff,7);
    if(index===end){ctx.finish("Chalet glowing!","The Christmas lights reached the rooftop star.",points[end]);return;}
    ctx.ui(spent===budget?"Out of cable. Undo a hook.":(budget-spent)+" cable left. Keep climbing.",spent/budget);
  }
  function draw(m,t){
    const current=path.at(-1);
    const edges=links[current];
    points.forEach((p,i)=>{
      const lit=path.includes(i), active=edges.includes(i)&&!lit;
      m.tube(add(p,[0,-.18,0]),p,.042,.035,lit?0x5d4b47:0x394d65,7,4);
      if(i===end)star(m,add(p,[0,.16,0]),.28,lit?0xfade9c:0xc5c2a4,"xy",lit?1:4);
      else m.sphere(p,[.102,.102,.102],lit?0xffcb86:active?0x9ce8f3:0x4d6171,lit||active?1:4,10,6);
      if(active&&current!==end)ctx.mark("hook"+i,"Connect hook "+(i+1)+(i===end?" · Star":""),p,()=>connect(i),{kind:"dot",symbol:i===end?"★":cost(i,current)});
      if(current===i)ring(m,add(p,[0,.018,0]),.18+.02*Math.sin(t*4),0xffd898,"xz",.011,1,15);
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
    if(path.length>1&&current!==end)ctx.control("undo","Undo hook",()=>{
      const last=path.pop();spent-=cost(last,path.at(-1));ctx.cue(260,.24,"wood",.6);
      ctx.ui((budget-spent)+" cable left.",spent/budget);
    });
  }
  return {reset,setup,draw};
}
