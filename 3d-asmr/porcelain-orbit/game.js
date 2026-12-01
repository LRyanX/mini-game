"use strict";
const GAME={
  title:"Porcelain Orbit",description:"Tilt nested ceramic bowls and let the marble settle in each recess.",
  accent:"#a9e6f1",form:"basins",grade:0x70a4e8,palette:{sky:0x26366c,haze:0x996b9e},
  saturation:1.25,exposure:1.12,light:[-.55,.74,.42],ambient:[.43,.49,.64],key:[.97,1.04,1.19],
  camera:{eye:[3.95,9.4,12.1],at:[-.31,.73,.32],fov:.72},finishStyle:"quiet",
  foley:{marble:{gain:.58,lowpass:5300},roll:{gain:.55,lowpass:2600},rim:{gain:.46,lowpass:4550}}
};
function makeGame(ctx){
  const basins=[[-.32,.45,2.17],[.34,.85,-.12],[-.34,1.19,-2.39]];
  const pair=[[-.48,-.46],[.54,.40],[.50,-.46],[-.48,.46],[-.57,-.31],[.51,.46]];
  const tints=[0x70b8cb,0x9d8bd0,0xc5a0c4];
  const controls=[{name:"Tilt left",d:[-1,0],sign:"←"},{name:"Tilt right",d:[1,0],sign:"→"},
    {name:"Tilt up",d:[0,-1],sign:"↑"},{name:"Tilt down",d:[0,1],sign:"↓"}];
  let index,ball,speed,tilt,drive,pointer,warning,done,shift,run=0,captures,parked,hitClock;
  const chamber=()=>Math.min(2,Math.floor(index/2));
  const basin=()=>basins[chamber()];
  const target=()=>[pair[index][0]*shift,pair[index][1]];
  const progress=()=>index/pair.length;
  const surface=(p)=>.14+.15*(p[0]*p[0]+p[1]*p[1]);
  function reset(){
    index=0;shift=run++%2?-1:1;ball=[0,0];speed=[0,0];tilt=[0,0];drive=0;pointer=null;warning=0;done=false;captures=[];parked=0;hitClock=0;
    ctx.stage(1,3,"Roll into the first recess");
    ctx.ui("Tilt the bowl. Let the marble rest on the ring.",0);
  }
  function toWorld(p,height=.12){const c=basin();return [c[0]+p[0],c[1]+surface(p)+height,c[2]+p[1]];}
  function impulse(d){if(!done){tilt=d;drive=.36;}}
  function gesture(phase,p,project){
    if(done)return;
    if(phase==="end"){if(pointer&&drive>0)drive=Math.max(drive,.19);pointer=null;return;}
    if(phase==="down"){
      const center=project(toWorld([0,0]));
      if(Math.hypot(p[0]-center[0],p[1]-center[1])<141)pointer=p;
      return;
    }
    if(!pointer)return;
    const a=project(toWorld([0,0])),b=project(toWorld([1,0])),c=project(toWorld([0,1]));
    const rx=b[0]-a[0],ry=b[1]-a[1],sx=c[0]-a[0],sy=c[1]-a[1],det=rx*sy-ry*sx;
    if(Math.abs(det)<.1)return;
    const dx=p[0]-pointer[0],dy=p[1]-pointer[1];
    tilt=[clamp((dx*sy-dy*sx)/det,-1,1),clamp((dy*rx-dx*ry)/det,-1,1)];
    drive=.27;
  }
  function reach(){
    const p=toWorld(ball);captures.push(p);
    index++;parked=.60;ctx.foley("rim",{amount:.62,pan:p[0]*.35,rate:.84+index*.048});
    ctx.foley("marble",{amount:.35,pan:p[0]*.35,rate:.85,delay:.075});
    ctx.stopTexture("roll");speed=[0,0];drive=0;
    if(index===pair.length){done=true;ctx.finish("Orbit complete!","The marble settled in six porcelain recesses.",p);return;}
    ball=index%2?[...ball]:[0,0];
    if(index%2===0)ctx.stage(chamber()+1,3,"Work around the higher bowl");
    ctx.ui("Settle the marble in the next glowing recess.",progress());
  }
  const post=()=>chamber()===1?[.06,-.13]:[-.07,.17];
  function tick(dt){
    if(done)return;
    drive=Math.max(0,drive-dt);warning=Math.max(0,warning-dt);parked=Math.max(0,parked-dt);hitClock=Math.max(0,hitClock-dt);
    if(parked>0)return;
    for(let i=0;i<2;i++){
      const current=drive>0?tilt[i]:0;
      speed[i]=(speed[i]+(current*4.60-ball[i]*.37)*dt)*Math.exp(-3.6*dt);
      ball[i]+=speed[i]*dt;
    }
    const r=Math.hypot(...ball);
    if(r>1.14){
      for(let i=0;i<2;i++){ball[i]*=1.14/r;speed[i]*=-.39;}
      warning=.77;
      if(!hitClock){ctx.foley("marble",{amount:.49,pan:ball[0]*.48,rate:.75});hitClock=.16;}
    }
    if(chamber()>0){
      const b=post(),d=ball.map((v,i)=>v-b[i]),n=Math.hypot(...d);
      if(n<.225&&n>.001){
        const normal=d.map(v=>v/n);
        ball=normal.map((v,i)=>b[i]+v*.225);
        const incoming=speed[0]*normal[0]+speed[1]*normal[1];
        if(incoming<0)speed=speed.map((v,i)=>v-1.32*incoming*normal[i]);
        if(!hitClock){ctx.foley("marble",{amount:.40,pan:ball[0]*.46,rate:.77});hitClock=.14;}
      }
    }
    const v=Math.hypot(...speed);
    if(v>.041)ctx.texture("roll",{amount:Math.min(.52,v*.29),pan:ball[0]*.52,rate:.65+v*.29,offset:.28});
    else ctx.stopTexture("roll");
    const p=target();
    if(Math.hypot(ball[0]-p[0],ball[1]-p[1])<(chamber()===0?.235:.197)&&v<.94)reach();
  }
  function setup(m){
    m.box(0,-.27,0,11.4,.56,12.2,0x273963,0,8);
    for(let x=-7;x<=7;x++)for(let z=-8;z<=8;z++){
      m.box(x*.64,.027,z*.64,.618,.05,.618,[0x4b6383,0x415678,0x435d82][Math.abs(x+2*z)%3],0,9);
    }
    for(let j=0;j<17;j++){
      const x=-4.25+(j%3)*.42,z=-5.6+(j*.72)%11;
      m.oval(x,.31,z,.52,.33,.39,0x41588e,j*.63,9,14);
      m.gem(-x-.48,.39,z,.2,.36,.15,0x758ab6,5,j*.72,9);
    }
    for(let i=0;i<3;i++){
      const [x,y,z]=basins[i];
      m.tube([x,.05,z],[x,y-.047,z],.88,.72,0x69769d,29,9);
      m.tube([x,y-.015,z],[x,y+.20,z],1.13,1.21,tints[i],44,9);
      ring(m,[x,y+.29,z],1.19,0xaacbde,"xz",.034,4,45);
      for(let j=0;j<6;j++){
        const r1=j*.19,r2=(j+1)*.19;
        for(let k=0;k<36;k++){
          const a=k*TAU/36,b=(k+1)*TAU/36,p=(r,t)=>[x+r*Math.cos(t),y+surface([r*Math.cos(t),r*Math.sin(t)]),z+r*Math.sin(t)];
          m.quad(p(r1,a),p(r1,b),p(r2,b),p(r2,a),tints[i],9);
        }
      }
      ring(m,[x,y+.18,z],.49,0x9ec9d8,"xz",.009,4,38);
    }
    for(let i=0;i<2;i++)m.tube(add(basins[i],[0,.13,-.73]),add(basins[i+1],[0,.20,.73]),.075,.065,0xa89bb5,8,4);
  }
  function draw(m,t){
    for(const p of captures)ring(m,add(p,[0,-.10,0]),.102,0xdce3fc,"xz",.015,1,22);
    if(done)return;
    const c=basin(),p=toWorld(ball,.14),goal=toWorld(target(),.032);
    m.sphere(p,[.145,.145,.145],0xe3e1ed,9,22,13);
    m.sphere(add(p,[-.052,.066,.088]),[.030,.025,.026],0xffffff,1,9,6);
    ring(m,goal,.17+.031*Math.sin(t*5),0xb5edf2,"xz",.019,1,27);
    if(index===0&&!drive&&Math.hypot(...ball)<.06)gestureCue(m,add(p,[0,.05,.05]),add(goal,[0,.04,.02]),t,0xbceff3);
    if(chamber()>0){
      const q=toWorld(post(),.017);
      m.tube(q,add(q,[0,.22,0]),.106,.096,0x526898,16,9);
      ring(m,add(q,[0,.19,0]),.083,hitClock>0?0xffb9a7:0xd8e1f2,"xz",.012,4,20);
    }
    if(warning)ring(m,add(c,[0,.35,0]),1.19,0xed9fa8,"xz",.021,1,33);
    for(const x of controls){
      const q=toWorld(scale2(x.d,1.09),.03);
      ctx.mark(x.name,x.name,q,()=>impulse(x.d),{kind:"dot",symbol:x.sign,disabled:parked>0});
    }
    ctx.mark("marble","Marble center",p,()=>{},{kind:"trace"});
    ctx.mark("socket","Porcelain recess",goal,()=>{},{kind:"trace"});
  }
  const scale2=(v,n)=>v.map(x=>x*n);
  return {reset,setup,draw,tick,gesture};
}
