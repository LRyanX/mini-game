"use strict";
const GAME={
  title:"Snowplow Eve",description:"Clear the village paths and reach the Christmas tree.",
  accent:"#ffbb76",form:"ice",grade:0x95dce3,palette:{sky:0x4c7299,haze:0xecb592},
  saturation:1.17,exposure:1.14,light:[-.47,.78,.37],ambient:[.52,.62,.70],key:[1.11,.88,.70],
  camera:{eye:[3.4,11.3,12.1],at:[0,.35,0],fov:.76}
};
function makeGame(ctx){
  const stops=[
    {name:"Depot",p:[-.7,.28,3.45],drop:true},{name:"Bridge",p:[-.22,.68,2.02]},
    {name:"Bakery",p:[-1.94,1,1.53],house:true},{name:"Post Office",p:[1.80,.83,1.33],house:true},
    {name:"Turnout",p:[.28,1.18,.30],drop:true},{name:"Chapel",p:[-1.75,1.64,-.82],house:true},
    {name:"Toy Shop",p:[1.77,1.62,-1.15],house:true},{name:"Tree Square",p:[.12,1.88,-2.86],tree:true},
    {name:"High Turnout",p:[-.06,1.62,-1.46],drop:true}
  ];
  const paths=[[0,1,1],[1,2,1],[1,3,2],[1,4,2],[2,4,1],[3,4,1],[4,5,2],[4,6,3],[4,8,1],[5,8,1],[6,8,1],[8,7,2],[5,7,3],[6,7,3]];
  const limit=5;
  let run=0,at,load,lane,roads,clear,vehicle,heading,snow,over,reject,pulse;
  const homeCount=()=>[2,3,5,6].filter(i=>clear.has(i)).length;
  const edge=(a,b)=>paths.findIndex(([x,y])=>x===a&&y===b||y===a&&x===b);
  const homeScore=()=>homeCount()*.21;
  function reset(){
    at=0;load=0;lane=null;roads=new Set();clear=new Set();vehicle=[...stops[at].p];heading=-Math.PI/2;over=false;reject=null;pulse=0;snow=run++%2;
    ctx.stage(1,3,"Open the village road");
    ctx.ui("Tap the next road marker. Empty the blade at striped turnouts.",0);
  }
  const cost=(i)=>roads.has(i)?0:paths[i][2]+(snow&&i===7?1:0);
  function move(j){
    const i=edge(at,j);if(i<0||lane||over)return;
    const a=stops[at],b=stops[j];
    if(load+cost(i)>limit){
      reject={i,age:1.5};ctx.cue(139,.26,"wood",.58);
      ctx.ui("Blade full. Return to a blue turnout.",homeScore());return;
    }
    lane={from:at,to:j,i,spent:cost(i),time:0,duration:.62+Math.hypot(...sub(a.p,b.p))*.18};
    heading=Math.atan2(b.p[0]-a.p[0],b.p[2]-a.p[2]);ctx.cue(137,.29,"felt",.34);
  }
  function arrive(){
    at=lane.to;roads.add(lane.i);load+=lane.spent;lane=null;
    const stop=stops[at];
    if(stop.drop){load=0;pulse=1;ctx.cue(240,.26,"wood",.53);}
    if(stop.house&&!clear.has(at)){
      clear.add(at);ctx.cue(378+homeCount()*69,.47,"bell",.61);ctx.sparkle(add(stop.p,[0,.47,0]),0xffd589,10);
    }
    if(stop.tree&&homeCount()===4){
      over=true;ctx.finish("Village ready!","Four doors cleared before Christmas Eve. The square is open.",stop.p);return;
    }
    ctx.stage(homeCount()>=4?3:homeCount()>=2?2:1,3,homeCount()>=4?"Reach the tree square":"Clear all four doors");
    ctx.ui(stop.tree?"Clear each dark doorway before lighting the tree.":"Choose the next road; blue stripes empty the blade.",homeScore());
  }
  function strip(m,a,b,half,tint,yOffset=0){
    const normal=unit([b[2]-a[2],0,a[0]-b[0]]);
    const side=scale(normal,half);
    const aa=add(a,[0,yOffset,0]),bb=add(b,[0,yOffset,0]);
    m.quad(add(aa,side),sub(aa,side),sub(bb,side),add(bb,side),tint,8);
  }
  function house(m,p,k,lit){
    const x=p[0]+(k%2===0?.49:-.45),y=p[1],z=p[2]-.63;
    m.box(x,y+.51,z,.94,1.03,.78,[0x7e3339,0xb2754f,0x3f7470,0x844e60][k],0,5);
    for(const s of [-1,1])m.box(x+s*.285,y+1.09,z,.63,.13,1.05,0xc7ced7,s*.0,8,s*.59);
    m.box(x,y+.28,z+.407,.26,.55,.036,0x463444,0,4);
    m.box(x+.32,y+.56,z+.415,.21,.22,.038,lit?0xffcd83:0x516478,0,lit?1:4);
    m.box(x-.30,y+.56,z+.415,.18,.22,.034,lit?0xffcf84:0x516478,0,lit?1:4);
  }
  function setup(m){
    const rnd=seeded(171);
    m.box(0,-.54,0,10.2,1.03,10.7,0x81aec2,0,8);
    for(let i=0;i<32;i++){
      const x=(rnd()-.5)*11,z=(rnd()-.5)*12;
      if(Math.abs(x)<2.72&&z<4.1&&z>-3.8)continue;
      m.oval(x,.02,z,.49,.38,.59,0xa8c3d3,rnd()*4,8,12);
      if(i%3===0){
        m.tube([x,.17,z],[x,1.05,z],.08,.05,0x82615c,9,5);
        for(let j=0;j<3;j++)m.tube([x,.52+j*.36,z],[x,1.43+j*.39,z],.40-j*.08,.018,0x416d7b,9,8);
      }
    }
    for(const {p} of stops){
      m.tube([p[0],.01,p[2]],p,.57,.48,0x708a9d,12,8);
      m.tube(add(p,[0,-.027,0]),add(p,[0,.027,0]),.51,.50,0xb4cad4,18,8);
    }
    for(const [i,j] of paths)strip(m,stops[i].p,stops[j].p,.26,0x9faebe,-.04);
  }
  function draw(m,t,dt){
    if(lane){
      const l=lane;l.time+=dt;const u=clamp(l.time/l.duration,0,1);
      vehicle=lerpPoint(stops[l.from].p,stops[l.to].p,u);
      if(l.spent>0)for(let i=0;i<6;i++){
        const side=i<3?-1:1,w=(t*2+i*.157)%1;
        const q=add(vehicle,[side*(.18+w*.37),.06+.28*Math.sin(w*Math.PI),-.05+(i%3)*.12]);
        m.sphere(q,[.051,.042,.050],0xd8e6ea,9,8,5);
      }
      if(u===1)arrive();
    }
    if(reject&&(reject.age-=dt)<=0)reject=null;
    pulse=Math.max(0,pulse-dt);
    paths.forEach(([i,j],index)=>{
      const a=stops[i].p,b=stops[j].p;
      strip(m,a,b,.235,roads.has(index)?0x6c879c:reject?.i===index?0xe38e79:0xcbddea,.012);
      if(!roads.has(index)){
        for(let j=1;j<=cost(index);j++){
          const q=lerpPoint(a,b,j/(cost(index)+1));
          m.oval(q[0],q[1]+.046,q[2],.143,.053,.12,0xecf4f7,0,8,9);
        }
      }
    });
    [2,3,5,6].forEach((i,k)=>house(m,stops[i].p,k,clear.has(i)));
    const tree=stops[7].p;
    for(let i=0;i<4;i++){
      m.tube(add(tree,[0,.12+i*.22,0]),add(tree,[0,1.32+i*.17,0]),.57-i*.09,.018,0x28667a,10,5);
    }
    star(m,add(tree,[0,2,0]),.23,over?0xffdb87:0x879c98,"xy",over?1:4);
    if(over)ctx.light(add(tree,[0,1.20,.08]),0xffd18d,2.25);
    const [x,y,z]=vehicle;
    m.box(x,y+.16,z,.31,.17,.53,0xd97943,heading,4);
    m.box(x,y+.29,z,.23,.17,.24,0xf4b569,heading,4);
    const front=add(vehicle,[Math.sin(heading)*.31,.115,Math.cos(heading)*.31]);
    m.box(...front,.44,.115,.12,0xbe8062,heading,4);
    for(let i=0;i<load;i++)m.sphere(add(vehicle,[(i-2)*.071,.41,.028]),[.026,.026,.026],0xc7e1ef,1,8,5);
    if(!lane&&!over)stops.forEach((stop,i)=>{
      const id=edge(at,i);if(id<0)return;
      const tint=stop.drop?0x82dce6:stop.house&&!clear.has(i)?0xfee2a0:0xa9bbc5;
      const p=add(stop.p,[0,.105,.07]);
      ring(m,p,.24+(i===1&&at===0?.033*Math.sin(t*6):0),tint,"xz",.014,1,23);
      ctx.mark("stop"+i,stop.name,p,()=>move(i),{kind:"dot",symbol:stop.drop?"◇":stop.tree?"✦":stop.house&&!clear.has(i)?"⌂":"·"});
    });
    if(at===0&&!lane)gestureCue(m,add(vehicle,[0,.35,0]),add(stops[1].p,[0,.22,0]),t,0xffd79e);
  }
  return {reset,setup,draw};
}
