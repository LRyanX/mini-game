"use strict";
const GAME={
  title:"Pawprint Pantry",accent:"#ffd4a4",grade:0xf493a2,palette:{sky:0x644057,haze:0xa27886},
  light:[-.62,.75,.48],ambient:[.59,.51,.53],key:[1.16,.99,.83],saturation:1.27,exposure:1.08,
  camera:{eye:[2.78,4.03,5.85],at:[.14,1.26,-2.08],fov:.83},
  foley:{biscuit:{gain:.77,lowpass:7150,takes:2},knit:{gain:.79,lowpass:3880,takes:2},
    jam:{gain:.83,lowpass:5270,takes:2},drop:{gain:.63,lowpass:5220},purr:{gain:.54,lowpass:2350}},
  finishStyle:"quiet",finishDelay:1580
};
function makeGame(ctx){
  const end=26, branches=[3,8,14,18,22], long=[6,10,13,16,20,24], names=["Pantry ledge","Jam shelves","Window basket"];
  const tunes=["biscuit","knit","jam"], colors=[0xf2b16d,0x8cd7d3,0xf47799];
  const offsets=[0,.12,.24,.50,.54,.66,1.10,1.11,1.19,1.48,1.88,1.76,1.86,2.24,2.16,2.42,2.86,2.70,2.63,2.48,2.92,2.80,2.69,2.65,3.03,3.09,3.10];
  let index,body,cam,flight,landed,done,purrTime,charge,grip,flash,listen,run=0,mirror;
  const stage=i=>Math.min(2,Math.floor(i/9));
  const track=(i,lane=0)=>{
    const x=mirror*(.81*Math.sin(i*.67)+.39*Math.sin(i*.38))+lane*.83;
    return {i,lane,k:i===end?1:(i+lane+3)%3,p:[x,.73+offsets[i]+i*.195+(lane===1?.14:0),-i*2.05-Math.floor(i*.33)*.12]};
  };
  const marker=(i,lane)=>add(track(i,lane).p,[0,.22,.035]);
  const status=()=>ctx.stage(stage(index)+1,3,names[stage(index)]+" · "+index+" of "+end);
  const range=()=>stage(index)===0?[.32,1.14]:stage(index)===1?[.39,1.0]:[.49,.96];
  function reset(){
    index=0;mirror=run++%2?-1:1;body=track(0).p;cam=[...body];flight=null;
    landed=new Map();done=false;purrTime=0;charge=0;grip=false;flash=0;listen=new Set();
    ctx.pause(false);status();ctx.ui("Tap a pawprint to hop.",0);
  }
  function move(lane=0){
    if(done||flight)return;
    const item=track(index+1,lane);
    flight={from:[...body],to:item,age:0,span:long.includes(index+1)?.96:.69};
  }
  function hold(duration,event){
    if(event==="start"){grip=true;charge=0;flash=0;return;}
    if(!grip)return;
    grip=false;
    if(event==="cancel")return;
    const [min,max]=range();
    if(duration>=min&&duration<=max)move(0);
    else{
      flash=.92;ctx.hint(duration<min?"Let the pawprint fill before releasing.":"Release while the pawprint is gold.");
      ctx.foley("knit",{pan:ctx.pan(body),amount:.30,rate:.88});
    }
  }
  function contact(item){
    const old=index;index=item.i;body=[...item.p];flight=null;status();
    const {k}=item,p=body,clip=tunes[k];listen.add(k);landed.set(item.i,{k,p,lane:item.lane,age:0});
    ctx.foley(clip,{pan:ctx.pan(add(p,[-.14,.04,.10])),amount:.88,rate:.93+(index%4)*.039});
    const right=ctx.pan(add(p,[.16,.05,-.12]));
    if(k===2){
      ctx.foley("drop",{pan:right,amount:.65,rate:1.03,delay:.093});
      ctx.foley("drop",{pan:ctx.pan(add(p,[-.42,.05,.16])),amount:.36,rate:.93,delay:.17});
    }else ctx.foley(clip,{pan:right,amount:k===0?.43:.37,rate:k===0?1.13:1.01,delay:.054});
    if(index===end){
      done=true;
      ctx.foley("purr",{pan:ctx.pan(p),amount:.68,rate:.96,delay:.12});
      ctx.finish("Window nap!",index+" hops · "+listen.size+" textures · one sleepy kitten.",p);
      return;
    }
    ctx.ui(long.includes(index+1)?"Hold the long pawprint for a higher hop.":stage(old)!==stage(index)?names[stage(index)]:"Tap a pawprint or choose a side.",index/end);
  }
  function tick(dt){
    flash=Math.max(0,flash-dt);
    for(const item of landed.values())item.age=Math.min(1.3,item.age+dt);
    if(grip)charge+=dt;
    if(done)purrTime+=dt;
    if(flight){
      const f=flight;f.age+=dt;
      const u=Math.min(1,f.age/f.span),height=f.span>.90?1.06:.68;
      body=lerpPoint(f.from,f.to.p,u);body[1]+=height*Math.sin(u*Math.PI);
      if(u===1)contact(f.to);
    }
    const cameraPin=flight?[body[0],lerp(flight.from[1],flight.to.p[1],flight.age/flight.span),body[2]]:body;
    cam=lerpPoint(cam,cameraPin,Math.min(1,dt*6.80));
  }
  function camera(){
    const [x,y,z]=cam,next=track(Math.min(end,index+1)).p;
    return {eye:[x+.61*Math.cos(z*.28),y+2.84,z+3.72+Math.min(.96,purrTime*.63)],
      at:[lerp(x,next[0],.48),y+.22,z-1.24],fov:.88};
  }
  function jar(m,x,y,z,c){
    m.tube([x,y-.35,z],[x,y+.54,z],.43,.44,c,22,9);
    m.oval(x,y+.57,z,.445,.106,.443,c,0,9,20);
    for(const h of [.47,.59])ring(m,[x,y+h,z],.43,0xffc7a3,"xz",.027,4,30);
    m.box(x,y+.16,z+.421,.49,.31,.051,0xfbe2bd,0,8);
    m.oval(x,y+.16,z+.456,.083,.105,.021,0xb7657b,0,9,14);
  }
  function setup(m){
    m.box(0,-.75,-24,9,.59,64,0xa46479,0,8);
    for(let i=0;i<10;i++){
      const z=3.9-i*6.20,h=i*.92;
      for(const d of [-1,1]){
        const x=d*3.32;
        m.box(x,h+1.4,z,.31,8.20,6.13,d<0?0xbd637a:0xde8c9b,0,8);
        for(let k=0;k<5;k++){
          const y=h-2.16+k*1.42;
          m.box(x-d*.169,y,z,.037,.028,6.17,0xeca3aa,0,8);
          for(let j=0;j<6;j++)m.box(x-d*.174,y+.72,z-(j-2.5)*1.01+(k%2)*.42,.037,1.39,.024,0xeca3aa,0,8);
        }
        m.box(d*2.70,h-.48,z,1.36,.19,4.10,d<0?0xc17283:0xe59a9c,0,9);
        if(i>1)m.box(d*2.45,h-2.72,z-.61,1.68,.18,4.95,d<0?0xa55b78:0xc9798b,0,9);
        for(let j=0;j<2;j++){
          jar(m,d*(2.68+.12*j),h+.20,z-.93+j*1.56,[0xd27784,0xddb088,0x87b7aa][(i+j+(d>0?1:0))%3]);
        }
      }
    }
    const [x,y,z]=track(end).p;
    m.box(x,y+1.34,z-2.24,6.29,5.35,.28,0x996078,0,8);
    m.box(x,y+1.91,z-2.08,4.41,3.10,.08,0xfeb392,0,1);
    for(const d of [-2.26,0,2.26])m.box(x+d,y+1.91,z-2.01,.10,3.25,.069,0xf9c39a,0,4);
    for(const h of [.30,1.89,3.48])m.box(x,y+h,z-2.01,4.51,.083,.065,0xf9c39a,0,4);
  }
  function biscuit(m,x,y,z,hit){
    m.box(x,y-.161,z,1.53,.22,1.36,0x9f5f3e,0,9);
    const seam=hit?Math.min(1,.29+hit.age/.13):0;
    const cross=[[0,0],[-.18,-.32],[-.11,-.68],[.34,-.15],[.78,-.17],
      [.21,.35],[.18,.69],[-.38,.20],[-.78,.31]];
    const pieces=[[0,1,2,[-.78,-.69],8,7],[0,3,4,[.78,-.69],2,1],
      [0,5,6,[.78,.69],4,3],[0,7,8,[-.78,.69],6,5]];
    for(const [i,piece] of pieces.entries()){
      const sx=(i===0||i===3?-1:1)*seam*.071,sz=(i<2?-1:1)*seam*.091;
      const top=piece.map(key=>{const p=Array.isArray(key)?key:cross[key];return [x+p[0]+sx,y+.025-seam*(.01+(i%3)*.013),z+p[1]+sz]});
      const center=top.reduce((out,p)=>add(out,scale(p,1/top.length)),[0,0,0]);
      for(let j=0;j<top.length;j++){
        const a=top[j],b=top[(j+1)%top.length];
        m.tri(center,a,b,i%2?0xefb573:0xf3be7d,9);
        m.quad(a,add(a,[0,-.071,0]),add(b,[0,-.071,0]),b,0xb77950,8);
      }
      m.oval(center[0],center[1]+.007,center[2],.052,.014,.038,0x8f5247,0,9,9);
    }
  }
  function pad(m,item,hit){
    const {i,k,p:[x,y,z]}=item,s=hit?.age<.34?Math.sin(hit.age*Math.PI/.34)*.12:0;
    if(i===end){
      m.tube([x,y-.23,z],[x,y+.021,z],.72,.88,0x9e6675,26,9);
      ring(m,[x,y+.078,z],.77,0xe8a785,"xz",.050,9,36);
      m.oval(x,y+.022,z,.69,.113,.64,0xe9c3b7,0,9,22);
      return;
    }
    if(k===0){
      biscuit(m,x,y,z,hit);
    }else{
      m.oval(x,y-.12,z,.76,.19,.72,k===1?0x7d94aa:0xb4546e,0,9,23);
      m.oval(x,y-.008-s*.44,z,.71+s,.113-s*.26,.68+s,colors[k],0,9,22);
      if(k===1)for(let j=0;j<6;j++){
        m.tube([x-.46,y+.061,z+(j-2.5)*.143],[x+.46,y+.061,z+(j-2.5)*.143],.018,.016,0xe6c9d5,7,8);
      }
      if(k===2){
        const opened=hit?Math.min(1,.2+hit.age/.18):0;
        m.oval(x,y+.097-s*.35,z,.30+opened*.19,.033-s*.14,.325+opened*.15,0xd34771,0,9,20);
        for(let j=0;j<4;j++){
          const a=j*TAU/4+.29;
          m.oval(x+Math.cos(a)*(.15+opened*.25),y+.122-s*.31,z+Math.sin(a)*(.17+opened*.26),.062,.018,.038,0xf3a6a9,a,9,10);
        }
      }
    }
    helpSupport(m,x,y,z,i);
  }
  function helpSupport(m,x,y,z,i){
    if(i%2===0)m.tube([x,y-1.25,z],[x,y-.22,z],.091,.075,0xb98585,11,9);
  }
  function paw(m,p,color,s=1){
    m.oval(p[0],p[1],p[2]+.072*s,.073*s,.016,.071*s,color,0,1,12);
    for(let j=-1;j<=1;j++)m.sphere([p[0]+j*.070*s,p[1],p[2]-.024*s-Math.abs(j)*-.017*s],[.029*s,.016,.028*s],color,1,9,6);
  }
  function cat(m,t){
    const [x,y,z]=body,back=done?.29:.34,jump=flight?Math.sin(Math.PI*clamp(flight.age/flight.span,0,1)):0;
    const landing=landed.get(index);
    const squish=landing?.age<.25?Math.sin(landing.age*Math.PI/.25)*.055:0;
    const fur=0xec984d,cream=0xffdbb3,ear=0xc47180;
    m.oval(x,y+back-squish,z+.07,.240,.217-squish,.351,fur,.05,9,21);
    for(let j=0;j<3;j++){
      const z2=z-.083+j*.134;
      const dy=back-squish+.196-Math.abs(j-1)*.020;
      m.oval(x,y+dy,z2,.135,.028,.028,0xbb5f41,.05,9,12);
    }
    const head=[x,y+.401-squish,z-.242];
    m.sphere(head,[.211,.207,.192],fur,9,21,12);
    for(const s of [-1,1]){
      const a=[x+s*.067,head[1]+.10,head[2]+.035],b=[x+s*.221,head[1]+.107,head[2]+.006],c=[x+s*.148,head[1]+.287,head[2]+.023];
      m.tri(a,b,c,fur,9);m.tri(b,a,c,fur,9);
      m.tri([a[0],a[1]+.030,a[2]+.012],[b[0]-s*.038,b[1]+.036,b[2]+.016],[c[0],c[1]-.056,c[2]+.020],ear,9);
      const ez=head[2]-.152;
      m.oval(x+s*.076,head[1]-.016,ez,.030,.025*(done?.20:1),.020,0x55384c,0,9,11);
      m.oval(x+s*.048,head[1]-.076,ez-.023,.070,.046,.035,cream,0,9,13);
      for(let j=0;j<3;j++)m.tube([x+s*.127,head[1]-.065+j*.021,ez+.018],[x+s*.234,head[1]-.093+j*.039,ez+.039],.0045,.003,0xfbe0c9,5,4);
      for(const fore of [-1,1]){
        const z2=z+fore*(.197+jump*.12);
        m.oval(x+s*.138,y+.099+jump*.10,z2,.075,.079,.107,cream,0,9,12);
      }
    }
    m.sphere([x,head[1]-.057,head[2]-.188],[.037,.024,.023],0xb76977,9,12,7);
    let old=[x,y+.24,z+.33];
    for(let i=1;i<=7;i++){
      const f=i/7,q=[x+Math.sin(t*3.6+f)*.18*f,y+.26+.35*Math.sin(f*1.86),z+.33+f*.415];
      m.tube(old,q,.053-f*.024,.050-f*.024,i%2?fur:0xbc774f,9,9);old=q;
    }
    m.sphere(old,[.032,.034,.037],cream,9,10,7);
  }
  function draw(m,t){
    for(let i=Math.max(0,index-3);i<=Math.min(end,index+7);i++){
      const lanes=branches.includes(i)?[-1,1]:[0];
      for(const lane of lanes){
        const q=track(i,lane);
        const landing=landed.get(i);
        pad(m,q,landing?.lane===lane?landing:null);
        if(i>index&&i<index+4)paw(m,add(q.p,[0,.146,0]),0xffd7a9,.72);
      }
    }
    cat(m,t);
    for(const {k,p,age} of landed.values()){
      if(age>.86)continue;
      const u=Math.min(1,age/.86);
      if(k===1)ring(m,add(p,[0,.10,0]),.18+.42*u,0xf3dbc1,"xz",.015,9,25);
      for(let j=0;j<10;j++){
        const a=j*2.4,r=.17+u*(.39+j%4*.14),v=add(p,[r*Math.cos(a),.10+(k===2?.55:.30)*Math.sin(u*Math.PI)-u*u*.41,r*Math.sin(a)]);
        if(k===0)m.gem(...v,.035+j%3*.016,.042,.041,0xe2a265,4,a+u*4,9);
        if(k===2)m.sphere(v,[.047,.056+.031*Math.sin(u*Math.PI),.049],0xe1577f,9,10,7);
      }
    }
    if(done){
      const r=Math.min(1,purrTime*.55);
      for(let j=0;j<9;j++){
        const a=j*TAU/9+t*.22,q=add(body,[.67*Math.cos(a),.41+.49*r+.09*Math.sin(a*2),.55*Math.sin(a)]);
        m.sphere(q,[.024,.036,.024],0xffe0ae,1,8,5);
      }
      ctx.light(add(body,[0,.39,0]),0xffd6a7,.88);
      return;
    }
    if(flight)return;
    const i=index+1;
    if(long.includes(i)){
      const p=marker(i,0),[min,max]=range(),ok=grip&&charge>=min&&charge<=max;
      ring(m,p,.22+.14*clamp(charge/min,0,1),ok?0xffd48c:flash?0xe28491:0xffd0b7,"xz",.020,1,24);
      ctx.mark("long","Hold pawprint",p,()=>{},{kind:"dot",symbol:ok?"✦":"◌",hold});
      return;
    }
    const lanes=branches.includes(i)?[-1,1]:[0];
    for(const lane of lanes){
      const p=marker(i,lane);
      ring(m,p,.24+.027*Math.sin(t*6),0xffd7a0,"xz",.019,1,23);
      const label=lane<0?"Left pawprint":lane>0?"Right pawprint":"Hop to pawprint";
      ctx.mark("paw"+lane,label,p,()=>move(lane),{kind:"dot",symbol:lane<0?"↖":lane>0?"↗":"↑"});
      if(index<2)gestureCue(m,add(body,[0,.10,0]),p,t,0xffd499);
    }
  }
  return {reset,setup,draw,tick,camera};
}
