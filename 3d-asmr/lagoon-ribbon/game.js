"use strict";
const GAME = {
  title:"Lagoon Ribbon", accent:"#bdfae4", grade:0x72d3cf,
  palette:{sky:0x214b68,haze:0x6dbec4}, saturation:1.08, exposure:1.05,
  light:[-.51,.74,.43], ambient:[.49,.64,.69], key:[.93,1.08,1.07],
  camera:{eye:[1.94,5.35,6.13],at:[.12,1.35,-3.28],fov:.84},
  foley:{glass:{gain:.71,lowpass:5800},gel:{gain:.83,lowpass:3080,takes:2},shell:{gain:.65,lowpass:4400,takes:2}},
  finishStyle:"quiet",finishDelay:1180
};
function makeGame(ctx) {
  const end=34, gates=[4,9,15,20,26,32];
  const sections=["Glass reef","Silicone beds","Pearl weir"];
  const colors=[0x75d5cc,0x92a4ec,0xffc4ae];
  const clips=["glass","gel","shell"];
  let mode,travel,point,next,drift,goal,touch,glows,heard,passes,run=0,flip,wait;
  const region=i=>Math.min(2,Math.floor(i/12));
  const track=u=>[1.60*Math.sin(u*.41)+.60*Math.sin(u*.18),1.53+.62*Math.sin(u*.27)+.048*u,-u*2.60];
  const lane=i=>gates.includes(i)?((gates.indexOf(i)+flip)%2?-1:1)*.69:Math.sin(i*2.16+flip*.92)*.76;
  function position(u,offset=0){
    const pt=track(u),ahead=track(u+.07),n=unit([pt[2]-ahead[2],0,ahead[0]-pt[0]]);
    return add(pt,scale(n,offset));
  }
  const label=i=>ctx.stage(region(i)+1,3,sections[region(i)]+" · "+i+" of "+end);
  function reset(){
    mode="ready";travel=0;next=1;drift=0;goal=0;glows=[];heard=new Set();passes=0;flip=run++%2;
    wait=false;touch=null;point=position(0);label(0);ctx.pause(false);
    ctx.ui("Drag the bow toward glowing pads.",0);
  }
  function start(){
    if(mode!=="ready"&&mode!=="paused")return;
    mode="glide";ctx.pause(true);
    ctx.ui("Glide over the glowing lane.",travel/end);
  }
  function pause(){
    if(mode!=="glide")return;
    mode="paused";ctx.pause(false);
  }
  function steer(side){goal=side*.77;}
  function keys(k){
    if(k==="ArrowLeft"||k==="ArrowRight")steer(k==="ArrowLeft"?-1:1);
    else if(mode!=="glide")start();
  }
  function gesture(phase,p){
    if(phase==="down")touch={x:p[0],lane:goal};
    if(phase==="move"&&touch)goal=clamp(touch.lane+(p[0]-touch.x)*.012,-.98,.98);
    if(phase==="end"){
      if(mode==="ready"||mode==="paused")start();
      touch=null;
    }
  }
  function tone(i,matched){
    if(!matched)return;
    const p=position(i,lane(i)),material=i%3;
    glows.push({i,p,material,age:0});
    ctx.foley(clips[material],{pan:ctx.pan(position(i,drift)),amount:.81,rate:.78+(i%5)*.092});
    heard.add(material);passes++;
  }
  function tick(dt){
    glows.forEach(g=>g.age+=dt);
    glows=glows.filter(g=>g.age<1.4);
    if(mode!=="glide")return;
    drift=lerp(drift,goal,Math.min(1,dt*6.9));
    const good=Math.abs(lane(next)-drift)<.43;
    const choke=gates.includes(next)&&!good;
    const speed=region(next)===2?.83:.78;
    const proposed=travel+dt*speed;
    wait=choke&&proposed>next-.24;
    travel=wait?next-.24:proposed;
    point=position(travel,drift);
    if(travel>=next){
      tone(next,good);label(next);
      ctx.ui("Drag to stay with the ribbon.",next/end);
      if(next===end){
        mode="won";ctx.pause(false);
        ctx.foley("glass",{pan:-.52,amount:.62,rate:1.33,delay:.09});
        ctx.foley("shell",{pan:.46,amount:.65,rate:.94,delay:.37});
        ctx.finish("Ribbon complete!",passes+" resonant pads · "+heard.size+" textures",point);
      }else next++;
    }
  }
  function camera(){
    const aim=position(Math.min(end+.8,travel+1.6));
    const [x,y,z]=point;
    return {eye:[x*.78+1.24,y+4.47,z+5.58],at:[lerp(x,aim[0],.7),y-.06,z-2.85],fov:.84};
  }
  function band(m,a,b,left,right,color,raise=0,material=9){
    const p=add(position(a,left),[0,raise,0]),q=add(position(b,left),[0,raise,0]);
    const r=add(position(b,right),[0,raise,0]),s=add(position(a,right),[0,raise,0]);
    m.quad(p,s,r,q,color,material);
  }
  function arch(m,i){
    const p=position(i),baseY=p[1];
    for(const s of [-1,1]){
      const at=position(i,s*1.35),tip=add(at,[0,1.83,0]);
      m.tube(add(at,[0,-.42,0]),tip,.088,.070,0x4e8f9d,13,9);
      m.sphere(tip,[.086,.15,.086],0xffdab6,1,12,8);
    }
    let prior;
    for(let k=0;k<=20;k++){
      const a=Math.PI*k/20,q=add(position(i,1.34*Math.cos(a)),[0,1.82+.68*Math.sin(a),0]);
      if(prior)m.tube(prior,q,.049,.049,0x9deddb,8,9);
      prior=q;
    }
    m.sphere([p[0],baseY+2.53,p[2]],[.085,.103,.083],0xf6d7b1,1,11,7);
  }
  function setup(m){
    m.box(0,-.79,-43,33,.76,111,0x2a788a,0,9);
    for(let k=0;k<213;k++){
      const a=k*.17-1.1,b=a+.17,c=[0x4ea6ad,0x679eae,0x74b6b2][region(Math.max(0,a))];
      band(m,a,b,-1.23,1.23,c,0,9);
      for(const sign of [-1,1]){
        band(m,a,b,sign*1.173,sign*1.23,0xa0e1d2,.034,4);
        if(k%2===0)m.tube(add(position(a,sign*1.23),[0,-.13,0]),add(position(b,sign*1.23),[0,-.13,0]),.045,.045,0x346d81,7,9);
      }
    }
    const rng=seeded(201);
    for(let i=0;i<end+1;i++){
      const p=position(i);
      if(i%3===0)m.tube([p[0],-.43,p[2]],add(p,[0,-.10,0]),.22,.137,0x457d89,13,9);

      for(const s of [-1,1]){
        if(i%2===0){
          const p=position(i,s*(2.2+rng()*.57));
          m.oval(p[0],-.47,p[2],.49+rng()*.39,.23+rng()*.19,.59,0x50968f,i*.17,9,15);
          for(let j=0;j<4;j++){
            const tip=add(p,[(j-1.5)*.18,.25+rng()*.92,.21*Math.sin(j)]);
            m.tube([p[0],-.23,p[2]],tip,.036,.016,j%2?0x7bb5ad:0x8aacbd,7,9);
            m.sphere(tip,[.052,.066,.050],j===2?0xffd3bb:0x9eddcd,j===2?1:9,9,6);
          }
        }
      }
    }
    [0,12,24,end].forEach(i=>arch(m,i));
  }
  function draw(m,t){
    const [x,y,z]=point;
    for(let i=Math.max(1,Math.floor(travel)-4);i<=Math.min(end,Math.floor(travel)+9);i++){
      const [a,b,c]=position(i,lane(i)),mat=i%3,tint=colors[mat],hit=glows.find(g=>g.i===i);
      const u=hit?clamp(hit.age/.53,0,1):1;
      const press=mat===1?Math.sin(u*Math.PI)*.044:0;
      m.oval(a,b+.017-press*.17,c,.31+press*.85,.056-press,.46+press,tint,0,9,20);
      if(mat===0)ring(m,[a,b+.059,c],.21,i===next?0xffe1ac:0xafd5cb,"xz",.016,i===next?1:4,19);
      if(mat===2){
        for(let j=-2;j<=2;j++){
          const x=a+j*.091,y=b+.068+Math.sin(u*8)*.010*(1-u);
          m.tube([x,y,c-.27],[x+j*.014,y-.004,c+.29],.015,.012,0xffddc2,7,9);
        }
      }
    }
    m.oval(x,y+.16,z,.276,.178,.476,0xc0efde,drift*.16,9,20);
    m.oval(x,y+.294,z-.052,.169,.141,.238,0x71b4c7,0,9,18);
    m.oval(x,y+.337,z+.081,.107,.044,.049,0xf6c6a0,0,1,12);
    for(const side of [-1,1]){
      const p=[x+side*.27,y+.109,z+.16],r=[x+side*.36,y+.08,z-.15];
      m.tube(p,r,.081,.031,0x82b8c0,10,9);
    }
    if(mode==="glide")for(let k=0;k<7;k++){
      const f=(t*.96+k*.158)%1;
      m.sphere([x+(k%2-.5)*(.37+f*.27),y+.045,z+.38+f*.90],[.039*(1-f*.55),.013,.045],0xa5e6dc,1,8,5);
    }
    for(const {p,material,age} of glows){
      const v=age/.86;
      if(v<1)ring(m,add(p,[0,.063,0]),.21+.68*v,colors[material],"xz",.021*(1-v)+.006,1,27);
    }
    if(mode==="ready"){ctx.control("start","Start glide",start);gestureCue(m,position(0),position(1,lane(1)),t,0xe0f7d7);}
    if(mode==="paused")ctx.control("continue","Continue glide",start);
    if(mode==="glide"&&gates.includes(next)&&next-travel<.80){
      const p=add(position(next,lane(next)),[0,.32,0]),side=lane(next)<0?-1:1;
      ring(m,p,.275+.036*Math.sin(t*6),wait?0xffe1ab:0xbdf9d7,"xz",.022,1,26);
      ctx.mark("lane",side<0?"Glide left":"Glide right",add(p,[0,.18,.02]),()=>steer(side),{kind:"dot",symbol:side<0?"↖":"↗"});
    }
    if(mode==="won"){ctx.light(add(point,[0,.55,0]),0xa5f8df,1.39);ring(m,add(point,[0,.17,0]),.65+.13*Math.sin(t*2),0xb7f5dd,"xz",.029,1,34);}
  }
  return {reset,setup,draw,tick,camera,pause,gesture,keys};
}
