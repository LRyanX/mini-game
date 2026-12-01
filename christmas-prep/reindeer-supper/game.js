"use strict";
const GAME={
  title:"Reindeer Supper",description:"Time the sleigh team's supper along moving stall lanes.",
  accent:"#ffc16e",form:"vault",grade:0xd18e7c,palette:{sky:0x402443,haze:0xb2726a},
  saturation:1.24,exposure:1.06,light:[-.51,.72,.49],ambient:[.50,.46,.44],key:[1.15,.86,.71],
  camera:{eye:[3.4,7.0,11.5],at:[0,1.48,0],fov:.82}
};
function makeGame(ctx){
  const stalls=[[-1.55,.64,.88],[0,.71,-.51],[1.55,.91,-1.95]];
  const tones=[0xf4b976,0x8ed7c0,0xd692bb];
  let feed,round,order,clock,waiting,sent,throwAt,ready,incorrect,complete,served,run=0;
  const steps=()=>order.length;
  const delay=i=>[.34,.55,.76][i];
  const trough=(i,t)=>[stalls[i][0]+Math.sin(t*(1.0+round*.22)+i*1.32)*(.62+round*.11),stalls[i][1],stalls[i][2]];
  const targetLane=()=>order[feed];
  const outlet=i=>[stalls[i][0],2.87+(.12*i),stalls[i][2]+.69];
  const catchAt=i=>[stalls[i][0],stalls[i][1]+.11,stalls[i][2]];
  const progress=()=>feed/steps();
  function reset(){
    order=(run++%2?[2,0,1,0,2,1,2,0,1]:[0,1,2,2,0,1,0,2,1]);
    feed=0;round=0;clock=0;waiting=0;sent=-1;throwAt=0;ready=false;incorrect=null;complete=false;served=[0,0,0];
    ctx.stage(1,3,"Feed the first team");ctx.ui("Tap the chute when the bowl approaches its gold line.",0);
  }
  function drop(i){
    if(waiting||complete)return;
    sent=i;throwAt=clock;waiting=delay(i);ctx.cue(253+i*50,.25,"wood",.55);
  }
  function land(i){
    const p=catchAt(i),t=trough(i,clock);
    if(i!==targetLane()||Math.abs(t[0]-p[0])>[.49,.39,.30][round]){
      incorrect={p,age:1.24};ctx.cue(153,.26,"felt",.56);
      ctx.ui(i!==targetLane()?"Use the glowing team's chute.":"The moving bowl missed. Try the next gold pulse.",progress());return;
    }
    served[i]++;feed++;ctx.sparkle(p,tones[i],14);ctx.cue(386+i*84,.46,"bell",.66);
    if(feed===steps()){complete=true;ctx.finish("Team fed!","Nine portions served. The reindeer are ready for their Christmas flight.",[0,1.46,0]);return;}
    round=Math.floor(feed/3);ctx.stage(round+1,3,"Serve the next team");ctx.ui("Watch the gold catch point and the approaching bowl.",progress());
  }
  function deer(m,p,i,t){
    const x=p[0],y=p[1]+.21,z=p[2]-.34,fur=[0xa87257,0xbf8a61,0x91645c][i];
    m.oval(x,y+.23,z-.39,.35,.30,.57,fur,0,10,18);
    for(const dx of [-.22,.22])for(const dz of [-.68,-.20]){
      m.tube([x+dx,y-.22,z+dz],[x+dx,y+.26,z+dz],.064,.083,fur,9,5);
      m.box(x+dx,y-.23,z+dz,.13,.075,.12,0x483444,0,4);
    }
    m.tube([x,y+.32,z-.14],[x,y+.67,z+.09],.18,.14,fur,12,10);
    m.sphere([x,y+.66,z+.15],[.21,.18,.23],fur,9,16,10);
    m.sphere([x,y+.62,z+.36],[.138,.12,.14],0x9d575e,9,14,8);
    for(const s of [-1,1]){
      m.sphere([x+s*.146,y+.69,z+.28],[.033,.028,.027],0x2d2732,9,10,6);
      const base=[x+s*.13,y+.80,z+.07],tip=[x+s*.25,y+1.13,z-.03];
      m.tube(base,tip,.031,.017,0xe5c58c,7,5);
      m.tube(add(base,[s*.043,.114,0]),[x+s*.32,y+1.02,z+.06],.019,.014,0xe5c58c,7,5);
      m.sphere([x+s*.22,y+.75,z+.04],[.09,.052,.053],fur,9,11,6);
    }
    ring(m,[x,y+.49,z+.13],.166,0xc04f52,"xz",.033,4,24);
    m.sphere([x,y+.45,z+.31],[.056,.064,.058],0xeeae5f,4,12,8);
  }
  function setup(m){
    plankTop(m,0x67433f,-.02,10.7,10.2);
    m.box(0,2.7,-4.52,10,5.47,.28,0x6d3c48,0,5);
    for(let i=0;i<13;i++)m.box((i-6)*.56,2.65,-4.30,.045,5.38,.11,0x985a53,0,5);
    for(const x of [-3.18,3.16]){
      m.box(x,2.35,-4.34,1.63,2.46,.09,0x3e3752,0,4);
      m.box(x,2.35,-4.27,.039,2.38,.04,0xe9ab68,0,4);
      m.box(x,2.36,-4.275,1.61,.047,.066,0xe4a572,0,4);
      m.tube([x,3.65,-4.15],[x,3.26,-3.92],.035,.035,0xa57863,10,4);
      m.sphere([x,3.21,-3.93],[.124,.206,.12],0xffbb7f,1,13,8);
    }
    for(const [x,y,z] of stalls){
      m.box(x,y-.34,z,1.44,.60,1.33,0x82534b,0,5);
      m.box(x,y-.047,z,1.55,.085,1.34,0xbc7b58,0,5);
      for(const side of [-1,1])m.tube([x+side*.69,y+.04,z-.7],[x+side*.69,y+.55,z-.7],.074,.057,0xca8b63,12,4);
    }
    for(let i=0;i<18;i++){
      const x=-3.2+i*.38,z=-3.92;
      m.sphere([x,4.06-.36*Math.sin(i*.17),z],[.046,.058,.04],[0xffcb8a,0x8fd3b8,0xf1a9b7][i%3],1,9,6);
    }
  }
  function draw(m,t,dt){
    clock+=dt;
    if(waiting>0&&(waiting=Math.max(0,waiting-dt))===0){land(sent);sent=-1;}
    if(incorrect&&(incorrect.age-=dt)<=0)incorrect=null;
    stalls.forEach((p,i)=>{
      const body=trough(i,clock),socket=catchAt(i),tip=outlet(i),target=i===targetLane()&&!complete;
      deer(m,body,i,t);
      m.tube(add(body,[0,-.068,0]),add(body,[0,.122,0]),.25,.327,0xcc926a,20,4);
      ring(m,add(body,[0,.103,0]),.275,target?0xf6d388:0x846362,"xz",.017,target?1:4,24);
      const gold=Math.abs(trough(i,clock+delay(i))[0]-socket[0])<[.49,.39,.30][round];
      if(target){
        ring(m,socket,.23,gold?0xffd782:0xb67c65,"xz",gold?.027:.011,gold?1:4,24);
        if(feed===0)gestureCue(m,tip,socket,t,0xffd799);
      }
      m.tube(add(tip,[0,.67,-.17]),tip,.102,.14,i===0?0xac7353:0xc99068,12,4);
      m.sphere(add(tip,[0,.008,.06]),[.10,.105,.078],target?(gold?0xffdc8f:tones[i]):0x966668,target?1:4,13,8);
      if(!complete)ctx.mark("chute"+i,"Feed lane "+(i+1),add(tip,[0,.08,.12]),()=>drop(i),{kind:"dot",symbol:target&&gold?"✦":"↓","disabled":!!waiting});
      for(let j=0;j<served[i];j++){
        const crumb=add(body,[(j-1)*.093,.151,.02]);
        m.gem(...crumb,.054,.044,.046,tones[i],5,t*.35,4);
      }
    });
    if(sent>=0){
      const u=clamp((clock-throwAt)/delay(sent),0,1);
      for(let j=0;j<4;j++){
        const f=clamp(u-j*.047,0,1),p=lerpPoint(outlet(sent),catchAt(sent),f);
        p[1]+=.41*Math.sin(f*Math.PI);p[0]+=(j-1.5)*.050;
        m.sphere(p,[.055,.047,.045],0xe6b481,9,10,7);
      }
    }
    if(incorrect)ring(m,incorrect.p,.26+.13*(1-incorrect.age/1.24),0xf78c76,"xz",.018,1,23);
  }
  return {reset,setup,draw};
}
