"use strict";
const GAME={
  title:"Soap Slice Studio",description:"Draw a blade through pastel soap and release soft layered slices.",
  accent:"#f6aac4",form:"basins",grade:0xe5a8c7,palette:{sky:0x596081,haze:0xffb89e},
  saturation:1.22,exposure:1.16,light:[-.56,.81,.35],ambient:[.58,.52,.60],key:[1.12,.96,.91],
  camera:{eye:[3.2,8.1,10.8],at:[0,.76,.1],fov:.66},finishStyle:"quiet",
  foley:{wax:{gain:.57,lowpass:3300},slice:{gain:.47,lowpass:4750},crumb:{gain:.38,lowpass:6300}}
};
function makeGame(ctx){
  const slabs=[{p:[-.89,.34,1.15],height:.77,color:0xf1a2bf},{p:[.69,.55,-.21],height:.93,color:0x91d6c9},{p:[-.30,.94,-1.85],height:1.04,color:0xc6a9e4}];
  const total=9;
  let index,bias,stroke,startT,cut,resetFlash,passed,slices,drift,done,run=0;
  const level=()=>Math.floor(index/3);
  const slab=()=>slabs[level()];
  const score=()=>index/total;
  function reset(){
    index=0;stroke=null;startT=0;cut=0;resetFlash=null;passed=[];slices=[];drift=0;done=false;bias=run++%2?-1:1;
    ctx.stage(1,3,"Slice the soft rose bar");
    ctx.ui("Draw the blade across the lit score line.",0);
  }
  function track(){
    const s=slab(),i=index%3,j=level();
    const x=s.p[0], y=s.p[1]+s.height-.082-i*.163,z=s.p[2]+(i-1)*.21;
    const twist=j===0?0:bias*(j===1?.31:.51)*(i%2?-1:1);
    return [[x-.71,y,z-twist],[x+.71,y,z+twist]];
  }
  function cutAgain(p){
    resetFlash={p,age:1.07};stroke=null;cut=0;ctx.stopTexture("wax");
    ctx.foley("crumb",{pan:p[0]*.22,amount:.28,rate:.69});
    ctx.ui("Return to a bright end of the score line.",score());
  }
  function finishSlice(){
    const [from,to]=track(),i=level();
    const location=lerpPoint(from,to,.5);
    passed.push({i,y:location[1]-.08,z:location[2]});
    slices.push({p:location,side:index%2?1:-1,color:slab().color,age:0});
    ctx.foley("slice",{amount:.64,pan:location[0]*.38,rate:.72+i*.14});
    ctx.foley("crumb",{amount:.36,pan:location[0]*.21,rate:.9,delay:.09});
    ctx.stopTexture("wax");
    index++;cut=0;stroke=null;drift=.8;
    if(index===total){done=true;ctx.finish("Soap sliced!","Nine satin slices settle into the tray.",location);return;}
    if(index%3===0)ctx.stage(i+2,3,i===0?"Follow the slanted mint cuts":"Slice the upper bar on the diagonal");
    ctx.ui(index%3===0?"Move to the next soap bar.":"Cut along the next bright line.",score());
  }
  function gesture(phase,p,project){
    if(done)return;
    const line=track(),[a,b]=line.map(project);
    const dx=b[0]-a[0],dy=b[1]-a[1],ls=dx*dx+dy*dy;
    const u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/ls,0,1);
    const side=Math.hypot(p[0]-a[0]-dx*u,p[1]-a[1]-dy*u);
    if(phase==="end"){
      if(stroke!==null&&cut<.95)cutAgain(lerpPoint(...line,cut));
      stroke=null;ctx.stopTexture("wax");return;
    }
    if(phase==="down"){
      if(side>36+5*(2-level())||Math.min(u,1-u)>.22)return;
      startT=u>.5?1:0;stroke=0;cut=0;resetFlash=null;return;
    }
    if(stroke===null)return;
    if(side>[39,32,26][level()]){cutAgain(lerpPoint(...line,u));return;}
    const work=startT?1-u:u;
    if(work+.20<cut){cutAgain(lerpPoint(...line,u));return;}
    const delta=Math.max(0,work-cut);
    cut=Math.max(cut,work);
    if(delta>.015)ctx.texture("wax",{amount:Math.min(.66,.23+delta*2.1),pan:lerpPoint(...line,u)[0]*.42,rate:.83+delta,offset:cut*.55});
    if(cut>.925)finishSlice();
  }
  function setup(m){
    m.box(0,-.28,0,10.9,.40,10.1,0xaf7d87,0,8);
    for(let row=-6;row<7;row++)for(let col=-6;col<7;col++){
      m.box(col*.76,-.045,row*.76,.737,.042,.737,[0xd0a7ad,0xe0b5b5,0xc99fa8][(Math.abs(row*4+col))%3],0,8);
    }
    m.box(0,1.78,-4.62,11,3.68,.31,0xa27593,0,5);
    for(const x of [-3.34,3.37]){
      m.tube([x,.09,-3.40],[x,1.22,-3.40],.25,.18,0xc4a1ab,24,9);
      m.sphere([x,1.24,-3.40],[.19,.08,.19],0xfbc7b3,9,18,10);
    }
    for(const s of slabs){
      const [x,y,z]=s.p;
      m.tube([x,0,z],[x,y-.04,z],.91,.86,0x95687e,28,8);
      m.oval(x,y-.017,z,.92,.057,.65,0xf5d0bc,0,9,21);
    }
    for(let i=0;i<12;i++){
      const p=[-2.86+(.18*(i%3)),.09,2.48+(i*.093)];
      m.oval(...p,.08,.05,.069,[0xe5a9c6,0xffc3b0,0xbde2d7][i%3],i,9,10);
    }
  }
  function draw(m,t,dt){
    if(resetFlash&&(resetFlash.age-=dt)<=0)resetFlash=null;
    drift=Math.max(0,drift-dt);
    slabs.forEach((s,i)=>{
      const [x,y,z]=s.p;
      const remaining=passed.filter(v=>v.i===i).length;
      const h=s.height-remaining*.163;
      m.box(x,y+h*.5,z,1.36,h,.92,s.color,0,10);
      for(let j=0;j<4;j++){
        m.box(x,y+(j+1)*h*.21,z+.466,1.325,.036,.018,[0xf7bdc8,0xffe0d9,0xc4dcca,0xd8b2db][(i+j)%4],0,9);
      }
      m.oval(x,y+h,z,.683,.040,.456,s.color,0,9,25);
    });
    for(const shard of slices){
      shard.age+=dt;
      const f=Math.min(1,shard.age*1.3),p=add(shard.p,[shard.side*(.47+f*.45),-f*(shard.p[1]-.12)+.09*Math.sin(f*Math.PI),.22+f*.52]);
      m.box(...p,.56,.080,.33,shard.color,shard.side*f*.22,9,shard.side*(.3-f*.22));
    }
    if(done)return;
    const [a,b]=track(),u=stroke===null?.13:startT?1-cut:cut,blade=lerpPoint(a,b,u);
    for(let i=0;i<10;i++){
      const p=lerpPoint(a,b,i/9);
      m.sphere(p,[.032,.023,.032],i<cut*9?0xa9ddce:0xffe1ae,1,8,6);
    }
    const pv=add(blade,[0,.13,.04]);
    m.box(...pv,.082,.27,.50,0xc6cfdb,0,4,.18);
    m.box(pv[0],pv[1]+.20,pv[2],.13,.16,.55,0xa46b96,0,9,.20);
    if(index<1&&stroke===null)gestureCue(m,a,b,t,0xffdb9f);
    if(resetFlash){
      ring(m,add(resetFlash.p,[0,.059,0]),.13,0xf0899e,"xz",.017,1,21);
      ring(m,a,.15+.03*Math.sin(t*6),0xffdc9d,"xz",.013,1,23);
    }
    if(drift>.01)ctx.light(blade,0xffd19f,drift*.45);
    ctx.mark("blade-start","Blade stroke start",a,()=>{},{kind:"trace"});
    ctx.mark("blade-end","Blade stroke end",b,()=>{},{kind:"trace"});
  }
  return {reset,setup,draw,gesture};
}
