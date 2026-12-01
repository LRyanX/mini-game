"use strict";
const GAME={
  title:"Mochi Windline",accent:"#ffe1ab",grade:0xe7b88c,
  palette:{sky:0x6d676d,haze:0xe5a86b},saturation:1.20,exposure:1.12,
  light:[-.48,.73,.52],ambient:[.61,.52,.47],key:[1.20,1.01,.78],
  camera:{eye:[-3.92,4.41,6.12],at:[0,1.80,-2.16],fov:.82},
  foley:{silk:{gain:.49,lowpass:4920},sweep:{gain:.67,lowpass:5640,takes:2},cushion:{gain:.82,lowpass:3150,takes:2},bamboo:{gain:.72,lowpass:5300}},
  finishStyle:"quiet",finishDelay:1250
};
function makeGame(ctx){
  const end=24,names=["Paper lanterns","High silk line","Wind garden"];
  const fabrics=[0xe9b283,0x9cc6a6,0xd88d97];
  let index,body,view,ride,grip,tension,flash,hits,done,run=0,flip,shimmer;
  const stage=i=>Math.min(2,Math.floor(i/8));
  const pad=i=>[flip*(1.16*Math.sin(i*1.41)+.22*Math.sin(i*.51)),.74+.124*i+.42*Math.sin(i*.58),-i*2.74];
  const band=()=>stage(index)===0?[.37,.79]:stage(index)===1?[.48,.82]:[.54,.84];
  const kite=i=>add(lerpPoint(pad(i),pad(i+1),.53),[0,2.35+(i%4)*.13,.08]);
  const meter=()=>ctx.stage(stage(index)+1,3,names[stage(index)]+" · "+index+" of "+end);
  function reset(){
    index=0;flip=run++%2?-1:1;body=pad(0);view=[...body];ride=null;grip=false;tension=0;
    flash=0;hits=[];done=false;shimmer=0;
    ctx.pause(false);meter();ctx.ui("Hold the silk loop. Release when the lantern glows.",0);
  }
  function cast(duration,phase){
    if(done||ride)return;
    if(phase==="start"){grip=true;tension=0;flash=0;return;}
    if(!grip)return;
    grip=false;
    ctx.stopTexture("silk");
    if(phase==="cancel"){body=pad(index);return;}
    const [lo,hi]=band();
    if(duration<lo||duration>hi){
      flash=1.02;body=pad(index);
      ctx.foley("bamboo",{pan:ctx.pan(kite(index)),amount:.34,rate:.67});
      ctx.hint(duration<lo?"Hold for the gold arc.":"Release while the arc is gold.");
      return;
    }
    ride={start:[...body],end:pad(index+1),age:0,duration:.74+stage(index)*.09,loft:1.06+stage(index)*.35};
    ctx.foley("sweep",{pan:ctx.pan(ride.start),amount:.66,rate:1.06});
  }
  function land(){
    index++;body=ride.end;ride=null;meter();
    const kind=index%3;
    hits.push({i:index,p:[...body],kind,age:0});
    ctx.foley("cushion",{pan:ctx.pan(body),amount:.88,rate:.89+kind*.09});
    ctx.foley("sweep",{pan:ctx.pan(add(body,[.40,0,.21])),amount:.33,rate:kind===0?.94:1.04,delay:.095});
    ctx.ui("Grip the next lantern's loop.",index/end);
    if(index===end){
      done=true;ctx.foley("bamboo",{pan:-.48,amount:.63,rate:.91,delay:.29});
      ctx.foley("cushion",{pan:.46,amount:.68,rate:.77,delay:.53});
      ctx.finish("Lanterns drifting!",end+" swings through the silk garden.",body);
    }
  }
  function tick(dt){
    flash=Math.max(0,flash-dt);
    hits.forEach(h=>h.age+=dt);hits=hits.filter(h=>h.age<1.00);
    if(done)shimmer+=dt;
    if(grip){
      tension+=dt;
      const pivot=kite(index),p=pad(index),q=pad(index+1);
      const swing=clamp(tension/(band()[1]+.10),0,1),length=.52*swing;
      body=lerpPoint(p,q,length);
      body[1]+=.76*Math.sin(swing*Math.PI/2)-.09;
      body[0]+=.20*Math.sin(index)*swing;
      ctx.texture("silk",{pan:ctx.pan(body),amount:.21+swing*.35,rate:.69+swing*.42,offset:.21});
      if(tension<.035)ctx.foley("bamboo",{pan:ctx.pan(pivot),amount:.32,rate:.82});
    }else if(ride){
      ride.age+=dt;
      const f=Math.min(1,ride.age/ride.duration);
      body=lerpPoint(ride.start,ride.end,f);
      body[1]+=ride.loft*Math.sin(f*Math.PI);
      if(f>=1)land();
    }
    view=lerpPoint(view,body,Math.min(1,dt*5.85));
  }
  function camera(){
    const [x,y,z]=view;
    const a=lerpPoint(pad(index),pad(Math.min(end,index+1)),.54);
    const lead=flip*(Math.sin(index*.61)*.94-3.04);
    return {eye:[x*.60+lead,y+3.18,z+6.85],at:[x*.26+a[0]*.52,y+.82,z-2.37],fov:.81};
  }
  function lantern(m,p,r,tint){
    m.oval(...p,r,r*1.12,r*.83,tint,0,9,21);
    for(let j=0;j<3;j++){
      const h=(j-1)*r*.53;
      ring(m,add(p,[0,h,0]),r*(j===1?1:.87),0xf3c48f,"xz",.012,4,23);
    }
    m.tube(add(p,[0,-r*1.13,0]),add(p,[0,-r*1.45,0]),.071,.043,0xb66e69,10,9);
  }
  function setup(m){
    m.box(0,-.96,-35,28,.45,89,0xa17c76,0,8);
    const rnd=seeded(571);
    for(let i=0;i<34;i++)for(const s of [-1,1]){
      const x=s*(2.77+rnd()*4.69),z=3.72-i*2.28;
      m.oval(x,-.59,z,.94+rnd()*.80,.36+rnd()*.49,.68+rnd()*.90,[0x98737b,0xc99479,0x88a193][i%3],rnd()*2,9,12);
      if(i%3!==2){
        const top=[x+(rnd()-.5)*.29,.57+1.49*rnd(),z+(rnd()-.5)*.21];
        m.tube([x,-.64,z],top,.041,.023,0x709b80,7,8);
        for(let j=0;j<3;j++)m.oval(top[0]+s*.13,top[1]-.27*j,top[2]-.07*j,.238,.030,.083,0x9abc88,s*j*.47,9,11);
      }
    }
    for(let mnt=0;mnt<8;mnt++){
      const x=(mnt%2?-1:1)*(8+mnt%3*2),z=-7.3*mnt-8;
      m.oval(x,-.98,z,3.09,2.79+(mnt%4)*.77,3.61,0xb8837c,mnt*.28,8,14);
    }
  }
  function draw(m,t){
    for(let i=Math.max(0,index-4);i<=Math.min(end,index+7);i++){
      const p=pad(i),surface=fabrics[i%3],hit=hits.find(x=>x.i===i);
      const squeeze=hit?.age<.32?Math.sin(Math.PI*hit.age/.32)*.12:0;
      m.tube(add(p,[0,-.39,0]),add(p,[0,-.17,0]),.43,.59,0xa76f6e,22,9);
      m.oval(p[0],p[1]-.09-squeeze*.31,p[2],.65+squeeze,.142-squeeze*.31,.58+squeeze,surface,-i*.32,9,21);
      ring(m,add(p,[0,.011,0]),.46,0xf4c988,"xz",.014,4,26);
      if(i<end){
        const a=kite(i),r=[a[0]+(i%2?-1:1)*1.19,a[1]+.68,a[2]-.29];
        m.tube(a,r,.048,.027,0xb98f7e,9,9);
        lantern(m,add(a,[0,.18,0]),.25,fabrics[i%3]);
      }
    }
    const [x,y,z]=body;
    m.oval(x,y+.186,z,.226,.214,.247,0xf6b992,0,9,18);
    m.oval(x,y+.223,z,.189,.112,.206,0xe8a6a8,0,9,17);
    m.tube([x,y+.32,z],[x-.12,y+.54,z-.049],.024,.022,0xa98674,8,4);
    m.oval(x-.16,y+.486,z-.05,.179,.047,.081,0x8cbb9a,.40,9,11);
    for(const s of [-1,1])m.oval(x+s*.20,y+.139,z+.01,.071,.063,.085,0xf1d39e,0,9,10);
    for(const {p,kind,age} of hits){
      const f=Math.min(1,age/.76);
      ring(m,add(p,[0,.037,0]),.29+f*.42,fabrics[(kind+1)%3],"xz",.016,1,21);
      for(let j=0;j<7;j++){
        const a=j*2.4;
        m.oval(p[0]+f*.6*Math.cos(a),p[1]+.09+.37*Math.sin(f*Math.PI),p[2]+f*.62*Math.sin(a),.060,.022,.047,fabrics[kind],a,9,10);
      }
    }
    if(done){
      for(let i=0;i<6;i++)lantern(m,add(body,[(i-2.5)*.51,.85+(i%2)*.33+shimmer*.24,-1.12-i%2*.44]),.175,fabrics[i%3]);
      ctx.light(add(body,[0,.55,0]),0xffce86,1.18);
      return;
    }
    if(ride)return;
    const from=pad(index),dest=pad(index+1),pivot=kite(index),[lo,hi]=band();
    const ok=grip&&tension>=lo&&tension<=hi;
    const anchor=add(from,[0,.49,-.28]),loft=clamp(tension/lo,0,1);
    m.tube(add(grip?body:anchor,[0,.14,0]),pivot,.019,.021,ok?0xffd598:0xf2c8a5,8,ok?1:4);
    ring(m,add(pivot,[0,.08,.20]),.19+loft*.21,ok?0xffdf98:flash?0xf3948b:0xbd857b,"xy",.021,1,23);
    const q=add(dest,[0,.078,0]);
    ring(m,q,.24+.056*Math.sin(t*4),ok?0xffd38b:0xffe4ba,"xz",.018,1,21);
    if(!grip&&(index<3||flash))gestureCue(m,add(from,[0,.17,0]),q,t,0xffd9a0);
    ctx.mark("loop","Hold the silk loop",anchor,()=>{},{kind:"dot",symbol:ok?"✦":"◌",hold:cast});
  }
  return {reset,setup,draw,tick,camera};
}
