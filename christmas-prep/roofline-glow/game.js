const GAME={
  title:"Roofline Glow",description:"Wire the snowy chalet from the front eave, over the ridge and down to the far star.",
  accent:"#ffcb8d",form:"ice",grade:0x93a5e7,palette:{sky:0x171c3c,haze:0x795f7e},
  lampColor:[1.43,.62,.32],lamps:[[-2,3.4,3.5],[2.2,4.7,-2.5]],light:[-.54,.65,.54],ambient:[.43,.53,.65],key:[.83,.91,1]
};
function makeGame(ctx){
  const width=3, rowCount=9;
  const location=(row,col)=>row*width+col;
  const row=index=>Math.floor(index/width), col=index=>index%width;
  const roofY=z=>3.72-.84*Math.abs(z);
  const point=(r,c)=>[(c-1)*1.45,roofY((4-r)*.79)+.16,(4-r)*.79];
  const points=Array.from({length:rowCount*width},(_,i)=>point(row(i),col(i)));
  const adjacent=points.map((_,a)=>points.map((_,b)=>b).filter(b=>Math.abs(row(a)-row(b))+Math.abs(col(a)-col(b))===1));
  const frontLanding=location(4,1),farLanding=location(5,1);
  const cost=(a,b)=>col(a)===col(b)?1:2;
  const size=18, lanternColors=[0xffc475,0xa1efd9,0xeab2fa];
  let path, start, end, lamps, blocked, used, collar, side, angle, alert, finale, pulse;

  function reset(){
    const flip=Math.random()<.5, orient=(r,c)=>location(r,flip?2-c:c);
    start=orient(0,0);end=orient(8,0);
    lamps=[orient(2,1),orient(6,2),orient(7,1)];
    const guaranteed=[
      [0,0],[1,0],[2,0],[2,1],[3,1],[4,1],[5,1],[5,2],[6,2],[7,2],[7,1],[8,1],[8,0]
    ].map(([r,c])=>orient(r,c));
    const spare=points.map((_,i)=>i).filter(i=>!guaranteed.includes(i)&&Math.abs(row(i)-4)>0);
    const seed=seeded(Math.floor(Math.random()*0x10000000));
    blocked=new Set();
    while(blocked.size<5&&spare.length){
      const index=Math.floor(seed()*spare.length);
      blocked.add(spare.splice(index,1)[0]);
    }
    path=[start];used=0;collar=false;side=0;angle=.04;alert=0;finale=0;pulse=0;
    ctx.ui("Link the chalet lanterns.",0);
  }
  const current=()=>path.at(-1);
  const lampCount=()=>lamps.filter(i=>path.includes(i)).length;
  const cross=(a,b)=>Math.min(row(a),row(b))===4&&Math.max(row(a),row(b))===5;
  function reachable(a,b){
    return !blocked.has(b)&&!path.includes(b)&&(!cross(a,b)||(a===frontLanding&&b===farLanding)||(b===frontLanding&&a===farLanding));
  }
  function tell(message){
    const progress=Math.min(.95,(path.length-1)/17+lampCount()*.077);
    ctx.ui(message,progress);
  }
  function connect(i){
    const here=current();
    if(!adjacent[here].includes(i)||!reachable(here,i))return;
    if(cross(here,i)&&!collar){tell("Open the brass collar before crossing.");return;}
    if(used+cost(here,i)>size){
      alert=.9;tell("Cable ran short. Undo the last hook.");ctx.cue(146,.27,"wood",.54);return;
    }
    if(i===end&&lampCount()!==lamps.length){
      alert=.9;tell("Connect all three lanterns before the star.");ctx.cue(146,.27,"wood",.54);return;
    }
    used+=cost(here,i);path.push(i);pulse=1;
    const light=lamps.indexOf(i);
    ctx.cue(320+used*17,.34);
    if(light>=0){
      ctx.cue(610+light*75,.78,"bell",.68,.085);
      ctx.sparkle(points[i],lanternColors[light],19);
    }
    if(cross(here,i))side=1;
    if(i===end){
      ctx.finish("Chalet glowing!",lampCount()+" lanterns lit across both eaves · "+(size-used)+" spare cable.",points[i]);return;
    }
    tell(i===frontLanding&&!collar?"Unclip the collar to cross the ridge.":size-used+" cable left · "+lampCount()+"/3 lanterns");
  }
  function undo(){
    if(path.length===1||current()===end)return;
    const old=path.pop();
    used-=cost(current(),old);
    if(cross(current(),old))side=0;
    ctx.cue(232,.23,"wood",.58);tell(size-used+" cable left · "+lampCount()+"/3 lanterns");
  }
  function openCollar(){
    collar=true;side=1;
    ctx.cue(327,.28,"wood",.64);ctx.sparkle(points[frontLanding],lanternColors[0],12);
    tell("Collar open. Take the cable over the ridge.");
  }
  function camera(){
    return {eye:[Math.sin(angle)*12,6.47,Math.cos(angle)*12],at:[0,2.44,0],fov:.85};
  }
  function window(m,x,y,z){
    m.box(x,y,z,.92,.75,.097,0x462d3b,0,5);
    m.box(x,y,z,.77,.61,.105,0xd79a58,0,9);
    for(const dx of [-.19,.19])for(const dy of [-.15,.15])m.box(x+dx,y+dy,z+(z>0?.058:-.058),.325,.248,.037,0xffc67e,0,1);
    m.box(x,y-.415,z,1.04,.11,.22,0x9daecc,0,6);
  }
  function setup(m){
    // Snow banks, stone posts and a fence enclose the chalet's approach.
    for(const side of [-1,1]){
      for(let i=0;i<7;i++){
        const x=side*(2.2+i*.67),z=4.53+.18*Math.sin(i*.69);
        m.tube([x,-.55,z],[x,.16,z],.066,.053,0x634a4b,8,5);
        m.sphere([x,.18,z],[.091,.044,.095],0xc1cbe0,6,12,7);
        if(i){const a=side*(2.2+(i-1)*.67);for(const y of [-.23,.023])m.tube([a,y,z],[x,y,z],.032,.027,0x725658,6,5);}
      }
      for(let i=0;i<6;i++){
        const x=side*(3.77+.24*i),z=3.55+Math.sin(i*1.3)*.51;
        m.oval(x,-.57,z,.54+i*.039,.14+i*.017,.62,0x9daec8,i*.13,6,10);
      }
    }

    // The cabin rests above a cut path. Porch posts and the steps establish scale.
    const snowY=-.55;
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const y=snowY+i*.087,z=side*(4.78-i*.28);
        m.box(0,y,z,1.34,.16,.61,i%2?0xa2b1c6:0x8199b4,0,6);
      }
      for(const x of [-1.24,1.24]){
        m.box(x,.12,side*3.86,.105,1.40,.105,0x6b4a49,0,5);
        m.tube([x,.58,side*3.38],[x,.58,side*4.31],.044,.046,0x8a5b50,8,5);
        m.sphere([x,.82,side*4.30],[.088,.07,.088],0xb7c9e2,6,14,8);
      }
      m.box(0,-.25,side*3.57,2.62,.32,1.11,0x6d4f4b,0,5);
    }
    // Irregular snow ridges sit behind both sides of the cabin.
    const relief=seeded(398);
    for(const sign of [-1,1]){
      for(let layer=0;layer<2;layer++){
        const z=sign*(17+layer*9);
        const contour=Array.from({length:31},(_,i)=>{
          const x=(i-15)*1.52,y=3.05+Math.sin(i*.37+layer)*1.1+Math.sin(i*.83)*.48+relief()*.65+layer*1.64;
          return [x,y,z+sign*.30*Math.sin(i*.45)];
        });
        const foot=contour.map(([x])=>[x,-.84,z-sign*2.3]);
        const snow=contour.map((p,i)=>lerpPoint(p,foot[i],.27+relief()*.12));
        for(let i=1;i<contour.length;i++){
          const stone=[snow[i-1],snow[i],foot[i],foot[i-1]];
          const cap=[contour[i-1],contour[i],snow[i],snow[i-1]];
          if(sign>0){stone.reverse();cap.reverse();}
          m.quad(...stone,layer?0x627292:0x4f6487,8);
          m.quad(...cap,layer?0x9e9fbe:0x8597b2,8);
        }
      }
    }
    m.box(0,-.85,0,19,.53,20,0x7488aa,0,6);
    m.box(0,.22,0,5.37,1.72,5.98,0x573b45,0,5);
    for(let i=0;i<13;i++)m.box(0,-.57+i*.132,0,5.40,.020,6.02,0x382c3c,0,5);
    for(const sign of [-1,1]){
      for(const x of [-1.57,1.57])window(m,x,.14,sign*3.04);
      m.box(0,-.04,sign*3.055,.70,1.18,.096,0x604355,0,5);
      const p=(x,z)=>[x,roofY(z),sign*z];
      for(let n=0;n<10;n++){
        const za=.005+n*.344,zb=za+.346;
        for(let x=-2.89,j=0;x<2.889;x+=.58,j++){
          const a=p(x,za),b=p(Math.min(2.89,x+.58),za),c=p(Math.min(2.89,x+.58),zb),d=p(x,zb);
          m.quad(...(sign>0?[b,a,d,c]:[a,b,c,d]),[0x7d98c0,0xb0b9d2,0x7490bb][(j+n*2)%3],6);
        }
        m.tube(p(-2.9,zb),p(2.9,zb),.022,.023,0xb3c3dd,6,6);
      }
      for(const x of [-2.92,2.92])m.tube(p(x,0),p(x,3.48),.095,.115,0xaebfdc,10,6);
    }
    m.tube([-2.98,3.75,0],[2.98,3.75,0],.092,.095,0xd0d9e8,12,6);
    m.box(-2.14,3.97,-.73,.46,1.08,.54,0x89535d,0,8);
    m.box(-2.14,4.55,-.73,.57,.135,.66,0xb7c5db,0,6);
    const rng=seeded(150);
    for(let i=0;i<26;i++){
      const sign=i%2?1:-1,x=sign*(3.67+rng()*4.9),z=(rng()-.5)*17,h=.85+rng()*2.45;
      for(let k=0;k<3;k++){
        const bottom=[x,-.56+h*(.12+k*.22),z],top=[x,-.57+h*(.66+k*.23),z];
        m.tube(bottom,top,h*(.30-k*.058),.014,[0x2a5267,0x466882,0x7b9abb][k],9,6);
        m.tube(lerpPoint(bottom,top,.44),add(top,[0,.013,0]),h*(.18-k*.036),.014,0xa6b8cf,9,6);
      }
    }
  }
  function drawHardware(m,t,i){
    const p=points[i],live=path.includes(i),light=lamps.indexOf(i);
    if(blocked.has(i)){
      m.oval(p[0],p[1]-.07,p[2],.24,.11,.187,0xb4c6dc,.4,6,10);return;
    }
    const brass=live?0xd7a75e:0x4b5974;
    m.tube(add(p,[0,-.20,0]),p,.039,.036,brass,8,4);
    if(i===end)star(m,add(p,[0,.20,0]),.24,live?0xffdaa7:0xb9bfc3,"xy",live?1:4);
    else if(i===start){
      m.box(p[0],p[1]+.087,p[2],.20,.24,.15,0x80586b,0,9);
      m.sphere(add(p,[0,.117,.084]),[.037,.048,.028],0xffbd79,1,9,6);
    }else if(light>=0){
      m.tube(add(p,[0,.008,0]),add(p,[0,.19,0]),.111,.091,brass,11,4);
      m.sphere(add(p,[0,.117,0]),[.094,.112,.089],live?lanternColors[light]:0x615970,live?1:9,13,8);
      m.tube(add(p,[0,.211,0]),add(p,[0,.292,0]),.115,.014,brass,9,4);
    }else{
      const hot=adjacent[current()].includes(i)&&reachable(current(),i);
      m.sphere(p,[.076,.082,.076],live?0xffc788:hot?0x92d1e9:0x546582,live||hot?1:4,11,7);
    }
    if(i===current())ring(m,add(p,[0,.025,0]),.166+.019*Math.sin(t*4),alert?0xf4908b:0xffcb7e,"xz",.014,1,17);
  }
  function drawCable(m,t){
    const travel=1-pulse;
    if(path.length>1&&pulse>0){
      const origin=points[path.at(-2)],target=points[current()];
      const p=lerpPoint(origin,target,Math.min(1,travel*1.65));
      m.sphere(p,[.090,.076,.089],0xffce83,1,12,8);
      ctx.light(add(p,[0,.18,.12]),0xffb969,2.15*pulse);
    }
    for(let k=1;k<path.length;k++){
      const a=points[path[k-1]],b=points[path[k]];
      let last=a;
      for(let i=1;i<=6;i++){
        const q=lerpPoint(a,b,i/6);q[1]-=.082*Math.sin(Math.PI*i/6);
        m.tube(last,q,.020,.020,0x384e55,6,4);
        if(i<6){
          const color=[0xfbc889,0xa4e4d4,0xe1a6ca][(k+i)%3];
          const glint=k===path.length-1?Math.max(0,1-Math.abs(i/6-(1-pulse)*1.65)*4)*pulse:0;
          m.sphere(add(q,[0,-.044,0]),[.039+glint*.038,.055+glint*.043,.039+glint*.038],color,1,8,5);
        }
        last=q;
      }
    }
  }
  function draw(m,t,dt){
    angle=lerp(angle,side?Math.PI-.04:.04,Math.min(1,dt*5.4));
    alert=Math.max(0,alert-dt);pulse=Math.max(0,pulse-dt*2.10);
    const here=current(), finished=here===end, ridge=points[frontLanding];
    for(let i=0;i<points.length;i++)drawHardware(m,t,i);
    drawCable(m,t);
    for(let j=0;j<lamps.length;j++){
      const lamp=lamps[j];
      if(path.includes(lamp))ctx.light(add(points[lamp],[0,.16,.21]),lanternColors[j],.64+(finished?.48:0));
    }
    for(const side of [-1,1]){
      let last;
      for(let i=0;i<=44;i++){
        const x=-2.82+i*.128, y=.79-.17*Math.sin((i%11)/11*Math.PI), p=[x,y,side*3.11];
        if(last)m.tube(last,p,.017,.017,0x55535e,5,4);
        last=p;
        if(i%2)continue;
        const on=finished&&finale>(i%22)*.042+(side<0?.03:.14);
        const glow=[0xffc875,0xb1ecd5,0xf9adac][(i/2)%3];
        m.sphere(add(p,[0,-.05,side*.03]),[.037,.063,.039],on?glow:0x49546a,on?1:9,9,7);
      }
      if(finished)ctx.light([.78,.83,side*3.22],0xffc27f,.76+Math.min(1,finale)*.8);
    }
    const rnd=seeded(182);
    for(let i=0;i<34;i++){
      const x=(rnd()-.5)*12,z=(rnd()-.5)*12,y=(rnd()*8-t*(.50+rnd()*.36))%8;
      m.gem(x+.21*Math.sin(t+i),y<0?y+8:y,z,.016,.033,.016,0xc3d7f0,4,i,1);
    }
    m.box(ridge[0],ridge[1]+.10,.15,.29,.24,.47,0x8c6855,0,4);
    m.tube(add(ridge,[.012,.16,.15]),add(ridge,[collar?.19:.03,.29,collar?-.17:.33]),.034,.033,0xecc48a,9,4);
    if(!finished){
      const ready=here===frontLanding&&!collar;
      if(ready)ctx.mark("collar","Unclip ridge collar",add(ridge,[0,.34,.47]),openCollar,{kind:"active"});
      for(const i of adjacent[here]){
        if(!reachable(here,i)||cross(here,i)&&!collar)continue;
        if((side===0&&row(i)>4)||(side===1&&row(i)<4))continue;
        const symbol=lamps.includes(i)?"✦":i===end?"★":cost(here,i);
        const desc=i===end?" · Star":lamps.includes(i)?" · Lantern":cross(here,i)?" · Cross ridge":"";
        ctx.mark("hook"+i,"Hook "+(i+1)+desc,points[i],()=>connect(i),{kind:"dot",symbol});
      }
      if(path.length>1)ctx.control("undo","Undo hook",undo);
      if(!ready&&row(here)>=4||side)ctx.control("side",side?"Front roof":"Far roof",()=>{side=1-side;});
    }else{
      finale+=dt;
      for(let r=0;r<3;r++){
        const p=points[lamps[r]],g=Math.min(1,finale*1.4);
        for(let i=0;i<12;i++){
          const a=TAU*i/12+t*.47,v=add(p,[Math.cos(a)*g*.42,.26+(i%6)*.118,Math.sin(a)*g*.36]);
          m.gem(...v,.025,.053,.026,lanternColors[r],4,i,1);
        }
      }
    }
  }
  return {reset,setup,draw,camera};
}
