"use strict";
const GAME={
  title:"Jingle Spire",accent:"#ffe4a4",grade:0xf2a487,palette:{sky:0x152d3b,haze:0x654455},
  light:[-.51,.74,.45],ambient:[.61,.52,.55],key:[1.17,1.04,.88],saturation:1.29,exposure:1.11,
  camera:{eye:[.60,5.35,9.72],at:[.35,2.52,1.58],fov:.81},
  foley:{snow:{gain:.68,lowpass:5700,takes:2},wrap:{gain:.73,lowpass:6300,takes:2},bell:{gain:.74,lowpass:7300},wood:{gain:.63,lowpass:4500}},
  finishStyle:"quiet",finishDelay:1720
};
function makeGame(ctx){
  const end=27,bellStops=[7,15,23],forks=[4,12,20],lifts=[9,13,17,21,25];
  const names=["Wrapping stairs","Sleigh lifts","Starlight loft"];
  const kinds=["snow","wrap","wood"];
  const paint=[0xc0283e,0x087658,0xd28239,0xab2147];
  let index,lookAt,body,hop,done,time,collect,chosen,marks,flash,round=0,side,finale;
  const stage=i=>Math.min(2,Math.floor(i/9));
  function step(i,wide=false,t=0){
    const lift=lifts.includes(i),wave=lift?Math.sin(t*3.12+i*.62):0;
    const lane=Math.sin(i*.76)*1.27;
    const offset=wide?(lane>0?-1:1)*1.48:0;
    const p=[side*(lane+offset+.24*wave),.68+i*.43+(wide?.23:0)+.22*wave,-i*1.57];
    return {i,wide,material:i%3,p,twist:side*(.12*Math.sin(i*1.83)+(wide?.15:0))};
  }
  const glows=i=>!lifts.includes(i)||Math.cos(time*3.12+i*.62)>.01;
  const now=()=>step(index,chosen.has(index),0);
  const bellPart=()=>bellStops.indexOf(index);
  const waiting=()=>bellPart()>=0&&!collect.has(index);
  function refresh(){
    ctx.stage(stage(index)+1,3,names[stage(index)]+" · "+index+" of "+end);
    ctx.ui(waiting()?"Tap the bow to collect its bell.":"Cross the gift shelves. Ride on gold.",index/end);
  }
  function reset(){
    index=0;side=round++%2?-1:1;time=0;hop=null;done=false;collect=new Set();chosen=new Set();
    marks=[];flash=0;finale=0;body=step(0).p;lookAt=[...body];
    ctx.pause(false);refresh();
  }
  function jump(wide){
    if(hop||done||waiting())return;
    const next=index+1;
    if(!glows(next)){flash=.75;ctx.hint("Hop when the sleigh lamp glows.");ctx.foley("wood",{pan:ctx.pan(body),amount:.24,rate:.71});return;}
    const to=step(next,wide,time);
    hop={from:[...body],to,age:0,span:wide?.94:.87};
    if(wide)chosen.add(next);
  }
  function giftBell(){
    if(!waiting())return;
    collect.add(index);refresh();
    ctx.foley("wrap",{pan:ctx.pan(body),amount:.66,rate:.92+(collect.size-1)*.08});
    ctx.foley("bell",{pan:ctx.pan(add(body,[.28,.4,0])),amount:.80,rate:.91+(collect.size-1)*.12,delay:.103});
    ctx.sparkle(add(body,[0,.55,0]),0xffd68f,9);
  }
  function land(to){
    index++;hop=null;body=to.p;refresh();
    marks.push({p:to.p,material:to.material,age:0});
    const pan=ctx.pan(to.p);
    ctx.foley(kinds[to.material],{pan,amount:.84,rate:.86+(index%5)*.055});
    if(lifts.includes(index))ctx.foley("bell",{pan,amount:.45,rate:.84,delay:.09});
    if(index===end){
      done=true;
      ctx.foley("bell",{pan:-.55,amount:.58,rate:.82,delay:.14});
      ctx.foley("bell",{pan:.47,amount:.67,rate:1.12,delay:.50});
      ctx.finish("The spire is lit!",collect.size+" bells hung · "+end+" platforms climbed.",to.p);
    }
  }
  function tick(dt){
    time+=dt;flash=Math.max(0,flash-dt);
    marks.forEach(m=>m.age+=dt);marks=marks.filter(m=>m.age<.90);
    if(hop){
      const h=hop;h.age+=dt;
      const f=Math.min(1,h.age/h.span);
      body=lerpPoint(h.from,h.to.p,f);
      body[1]+=(.48+(h.to.wide?.29:0))*Math.sin(f*Math.PI);
      if(f>=1)land(h.to);
    }
    if(done)finale+=dt;
    lookAt=lerpPoint(lookAt,body,Math.min(1,dt*6.5));
  }
  function camera(){
    const next=step(Math.min(end,index+1),false,time).p;
    if(forks.includes(index+1)){
      const other=step(index+1,true,time).p,center=(next[0]+other[0])*.5;
      return {eye:[lerp(lookAt[0],center,.65),lookAt[1]+3.31,lookAt[2]+5.02],
        at:[center,lookAt[1]+.64,lookAt[2]-.99],fov:.97};
    }
    const focus=lerpPoint(lookAt,next,.49);
    return {eye:[lookAt[0]+side*.33,lookAt[1]+3.16,lookAt[2]+4.76+Math.min(.7,finale*.55)],
      at:[focus[0],lookAt[1]+.60,focus[2]-.22],fov:.95};
  }
  function boxGift(m,p,size,tint,ribbon,angle=0){
    const [x,y,z]=p;
    m.box(x,y-size*.24,z,size,size*.52,size*.84,tint,angle,9);
    m.box(x,y+.021,z,size*1.055,size*.065,size*.887,tint,angle,9);
    m.box(x,y+.049,z,size*.18,.022,size*.901,ribbon,angle,4);
    m.box(x,y+.053,z,size*1.057,.023,size*.172,ribbon,angle,4);
    m.box(x,y-size*.21,z+size*.431,size*.175,size*.50,.029,ribbon,angle,4);
  }
  function bow(m,p,tint,r=.19){
    m.oval(p[0]-r*.61,p[1],p[2],r,.065,r*.56,tint,-.5,9,14);
    m.oval(p[0]+r*.61,p[1],p[2],r,.065,r*.56,tint,.5,9,14);
    m.sphere(p,[r*.42,.072,r*.37],tint,4,10,7);
  }
  function loftTree(m,p){
    const [x,y,z]=p;
    m.tube([x,y,z],[x,y+2.41,z],.112,.032,0x794852,12,8);
    for(let j=0;j<7;j++){
      const h=y+.20+j*.33,r=1.06-j*.127;
      m.tube([x,h,z],[x,h+.79,z],r,.028,j%2?0x0f654c:0x1a7855,18,9);
      for(let k=0;k<6;k++){
        const a=k*TAU/6+j*1.64;
        m.sphere([x+r*.81*Math.cos(a),h+.14,z+r*.81*Math.sin(a)],[.067,.075,.068],
          [0xffc862,0xe53961,0xffeee2][(k+j)%3],(k+j)%3===0?1:9,10,7);
      }
    }
  }
  const treePoint=()=>[side*1.26,step(end).p[1]-.51,step(end).p[2]-1.95];
  function setup(m){
    m.box(0,-1.04,-20,12,.45,55,0x426676,0,8);
    for(let j=0;j<8;j++){
      const z=2-j*6.60,h=2.93+j*1.8;
      for(const d of [-1,1]){
        const x=d*3.61;
        m.box(x,h-3,z,.26,10.9,6.58,d<0?0x254e59:0x1e454f,0,8);
        m.box(x-d*.17,h+1.57,z,.081,.061,6.49,0xefac51,0,1);
        for(let k=0;k<4;k++){
          const zp=z-2.49+k*1.65;
          m.box(x-d*.14,h-1.05,zp,.091,4.65,.048,0x172f42,0,9);
          m.sphere([x-d*.29,h+1.47,zp],[.054,.075,.056],k%2?0xf383a1:0xffd27e,1,9,7);
        }
        for(let k=0;k<3;k++){
          const yp=h-1.75-k*2.21;
          m.box(x-d*.69,yp,z,1.35,.172,6.31,0x4f283c,0,8);
          for(let n=0;n<3;n++){
            const q=[x-d*(.64+.21*(n%2)),yp+.42,z-2.3+n*1.81+k*.41];
            boxGift(m,q,.62+(n%2)*.28,paint[(j+k+n)%4],0xe9b35b,d*.13);
            bow(m,add(q,[0,.075,0]),0xe9b35b,.094);
          }
        }
      }
    }
  }
  function showStep(m,s){
    const [x,y,z]=s.p,r=s.wide?1.39:1.58,mat=s.material;
    const tint=paint[(s.i+(s.wide?2:0))%4],ribbon=[0xffd48a,0xf4c474,0xf5dcac][mat];
    const contact=marks.find(mark=>mark.p===s.p);
    const impact=contact?Math.max(0,1-contact.age*4):0;
    boxGift(m,s.p,r,tint,ribbon,s.twist);
    if(mat===0){
      m.oval(x,y+.046-impact*.036,z,.63+impact*.08,.078-impact*.034,.39+impact*.045,0xf9e7e5,s.twist,8,18);
      for(let k=0;k<7;k++)m.sphere([x+.54*Math.sin(k*TAU/7),y+.07,z+.35*Math.cos(k*TAU/7)],
        [.045,.026,.037],0xffede8,8,8,5);
    }else if(mat===1){
      for(const dx of [-.52,.52])for(const dz of [-.32,.29])
        star(m,[x+dx,y+.076,z+dz],.113,ribbon,"xz",9);
      if(contact)for(const d of [-1,1]){
        const q=[x+d*.42,y+.074,z+d*.22];
        m.tri(q,add(q,[d*.22,0,-d*.15]),add(q,[-d*.13,.054+impact*.042,-d*.12]),0xf6b697,9);
      }
    }else{
      for(const dz of [-.43,.43])m.box(x,y+.077,z+dz,1.33,.058,.10,0xb2724f,s.twist,9);
    }
    if(lifts.includes(s.i)){
      for(const k of [-1,1])m.tube([x+k*.52,y-.52,z-.46],[x+k*.52,y-.48,z+.59],.048,.043,0xeeba74,10,4);
      m.sphere([x,y+.095,z-.39],[.065,.066,.052],glows(s.i)?0xffda8e:0xbd858f,glows(s.i)?1:9,10,7);
    }
    if(bellStops.includes(s.i))bow(m,[x,y+.169,z-.15],collect.has(s.i)?0xaacbc1:0xffbc68,.16);
  }
  function elf(m,t){
    const [x,y,z]=body,tilt=.12*Math.sin(t*3);
    m.oval(x,y+.244,z,.203,.242,.181,0x4f9574,tilt,9,18);
    m.oval(x,y+.407,z+.04,.170,.125,.148,0xf2ba93,0,9,16);
    m.tube([x,y+.487,z+.037],[x-.092,y+.737,z+.003],.167,.034,0xb6324b,17,9);
    ring(m,[x,y+.483,z+.041],.148,0xffedd4,"xz",.032,8,22);
    m.sphere([x-.096,y+.741,z+.003],[.051,.049,.051],0xefe4d8,8,11,7);
    for(const s of [-1,1]){
      m.sphere([x+s*.072,y+.419,z+.178],[.019,.025,.016],0x4b344d,4,9,6);
      m.oval(x+s*.089,y+.065,z+.073,.067,.063,.092,0xa82d51,tilt,9,10);
    }
    let j=0;
    for(const i of collect){
      const q=[x+(j-1)*.106,y+.28,z+.17+.047*Math.sin(t*6+j++)];
      m.tube(add(q,[0,-.034,0]),add(q,[0,.043,0]),.043,.028,0xf1bc70,12,4);
    }
  }
  function draw(m,t){
    for(let i=Math.max(0,index-4);i<=Math.min(end,index+7);i++){
      const s=i===index?{...now(),p:hop?hop.from:body}:i===hop?.to.i?hop.to:step(i,false,time);
      showStep(m,s);
      if(forks.includes(i))showStep(m,step(i,!s.wide,time));
    }
    if(index>=21)loftTree(m,treePoint());
    elf(m,t);
    for(let i=0;i<25;i++){
      const a=i*2.4,r=2.84+(i%6)*.16,y=body[1]+3.1-(t*.49+i*.67)%5.9;
      m.sphere([r*Math.cos(a),y,body[2]+r*Math.sin(a)],[.024,.025,.024],0xf8e9e6,1,7,5);
    }
    for(const f of marks){
      const s=f.age/.76;
      if(s<1)ring(m,add(f.p,[0,.092,0]),.22+s*.44,[0xc5e5f0,0xffd087,0x9bf1ce][f.material],"xz",.013,9,24);
      for(let j=0;j<(f.material===0?10:f.material===1?4:0);j++){
        const a=j*2.4,p=add(f.p,[s*.59*Math.sin(a),.08+.33*Math.sin(s*Math.PI),s*.53*Math.cos(a)]);
        if(f.material===0)m.sphere(p,[.035,.027,.032],0xf6edec,8,7,5);
        else m.gem(...p,.045,.019,.052,0xffc984,4,s*3+a,9);
      }
    }
    if(done){
      const p=add(treePoint(),[0,2.69,0]);star(m,p,.42,0xffd378,"xy",1);star(m,add(p,[0,0,.095]),.38,0xffedb7,"xy",1);
      ctx.light(p,0xffc591,1.9);return;
    }
    if(hop)return;
    if(waiting()){
      const p=add(body,[0,.31,-.20]);
      ring(m,p,.21+.018*Math.sin(t*7),0xffd78c,"xy",.019,1,23);
      ctx.mark("bell","Collect gift bell",p,giftBell,{kind:"dot",symbol:"✦"});return;
    }
    const s=step(index+1,false,time),p=add(s.p,[0,.24,0]),ready=glows(s.i);
    ring(m,p,.249+.024*Math.sin(t*7),flash?0xfa918a:ready?0xffda8d:0xa7aeca,"xz",.023,1,27);
    if(index<2)gestureCue(m,add(body,[0,.11,0]),p,t,0xffd897);
    ctx.mark("hop",lifts.includes(s.i)?ready?"Ride the gold lift":"Wait for the lift":"Hop to the gift",p,()=>jump(false),{kind:"dot",symbol:ready?"↑":"◌"});
    if(forks.includes(s.i)){
      const q=add(step(s.i,true,time).p,[0,.30,0]);
      ctx.mark("high","Hop to the outer gift",q,()=>jump(true),{kind:"dot",symbol:"↗"});
    }
  }
  return {reset,setup,draw,tick,camera};
}
