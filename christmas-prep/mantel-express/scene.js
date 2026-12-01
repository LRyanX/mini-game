"use strict";

const RED=0xb52d50, GOLD=0xebbd71;
const groundHeight=(x,z)=>{
  const middle=.09*Math.cos(z*.32)+.065*Math.sin(z*.24+x*.85);
  const shoulder=Math.max(0,Math.abs(x)-2.7);
  return middle+Math.min(2.0,shoulder*.20)*(.42+.36*Math.sin(z*.18+x));
};

function snowPine(m,x,y,z,height,seed){
  const colors=[0x244b57,0x2c576a,0x3e6882], pile=[0xa0b9db,0xb9ccec,0x859fc8];
  const rand=seeded(seed);
  m.tube([x,y,z],[x,y+height*.57,z],height*.071,height*.027,0x654451,8,5);
  for(let i=0;i<3;i++){
    const y0=y+height*(.13+i*.23), y1=y+height*(.68+i*.20), r=height*(.29-i*.055);
    const base=[x,y0,z],top=[x+height*.062*Math.sin(seed+i),y1,z+.03*i];
    m.tube(base,top,r,.012,colors[i],9,0);
    for(let j=0;j<9;j++){
      const a=(j/9)*TAU+.24, b=((j+1)/9)*TAU+.24,n=rand()*.12;
      const cap=(angle,dist,rise)=>[x+Math.cos(angle)*dist,y0+rise,z+Math.sin(angle)*dist];
      m.tri(cap(a,r*(.68+n),height*.134),cap(b,r*(.79+n),height*.116),add(top,[0,.011,0]),pile[(j+i)%3],6);
    }
  }
}

function lodge(m,x,y,z,width,depth,bodyHeight,tint){
  const w=width*.5,d=depth*.5,h=y+bodyHeight,r=h+width*.34;
  m.box(x,y+.14,z,width+.16,.28,depth+.17,0x57617a,0,8);
  m.box(x,y+bodyHeight*.53,z,width,bodyHeight,depth,tint,0,5);
  const a=[x-w-.16,h,z-d-.16], b=[x+w+.16,h,z-d-.16], c=[x,r,z-d-.16];
  const k=[x-w-.16,h,z+d+.17],e=[x+w+.16,h,z+d+.17],f=[x,r,z+d+.17];
  m.quad(a,c,f,k,0x9eb2d2,6);m.quad(c,b,e,f,0x849dc9,6);
  m.tri(k,f,e,0x6b4557,5);
  for(const [u,v] of [[a,k],[b,e],[c,f],[k,f],[f,e]]){
    m.tube(u,v,.035,.03,0xb3bedc,6,6);
  }
  for(const side of [-1,1]){
    const vx=x+side*w*.53,front=z+d+.011;
    m.box(vx,y+bodyHeight*.63,front,.27,.35,.039,0x583e51,0,5);
    m.box(vx,y+bodyHeight*.63,front+.022,.202,.277,.024,0xf9c37a,0,1);
    m.box(vx,y+bodyHeight*.63,front+.037,.023,.286,.019,0x5d444e,0,4);
    m.box(vx,y+bodyHeight*.62,front+.038,.210,.023,.019,0x5d444e,0,4);
    m.box(x+side*(w+.003),y+bodyHeight*.60,z-.03,.030,.263,.213,0xd59d7e,0,1);
  }
  for(let j=1;j<=9;j++){
    const wy=y+bodyHeight*j/10;
    m.box(x,wy,z+d+.001,width,.013,.018,0x563950,0,5);
  }
  m.box(x,y+bodyHeight*.30,z+d+.017,.27,bodyHeight*.53,.046,0x654755,0,5);
  m.box(x,y+bodyHeight*.476,z+d+.052,.18,.19,.021,0xaf795f,0,9);
  m.sphere([x+.076,y+bodyHeight*.24,z+d+.049],[.022,.023,.012],0xc79164,4,9,6);
  m.box(x+w*.53,r-.055,z-d*.24,.19,.49,.19,0x794b57,0,8);
  m.box(x+w*.53,r+.194,z-d*.24,.27,.070,.25,0xbbc9e0,0,6);
  for(let j=0;j<11;j++){
    const f=j/10,q=[x+(f-.5)*width,.989*h-.071-.05*Math.sin(f*Math.PI),z+d+.12];
    m.sphere(q,[.024,.031,.024],j%3===0?0xa4ded1:0xf9b86d,1,8,5);
  }
  return [x+w*.53,r+.24,z-d*.24];
}

function stoneArch(m,x,z,w,crown){
  const base=groundHeight(x,z)+.16,floor=.48;
  const rootY=base+floor, ry=crown-rootY;
  const tip=(a,d,zoff)=>[x+Math.cos(a)*(w+d),rootY+Math.pow(Math.max(0,Math.sin(a)),.73)*(ry+d),z+zoff];
  for(let i=0;i<17;i++){
    const a=i*Math.PI/17,b=(i+1)*Math.PI/17, tint=i%2?0x657185:0x566681;
    m.quad(tip(a,0,.28),tip(b,0,.28),tip(b,.30,.28),tip(a,.30,.28),tint,8);
    m.quad(tip(a,0,.28),tip(b,0,.28),tip(b,0,-.24),tip(a,0,-.24),0x3d4f71,8);
    m.quad(tip(a,.30,.28),tip(b,.30,.28),tip(b,.31,-.24),tip(a,.31,-.24),0xb3c1df,6);
    const u=tip(a,.05,.292),v=tip(a,.29,.294);
    m.tube(u,v,.012,.014,0x465a81,5,4);
  }
  for(const side of [-1,1]){
    const xx=x+side*(w+.15);
    m.box(xx,base+.26,z,.30,.52,.52,0x606981,0,8);
    m.box(xx,base+.076,z,.37,.15,.63,0x8798bc,0,6);
    m.tube([xx,base+.40,z+.34],[xx,base+.59,z+.34],.065,.039,0x755765,9,4);
    m.sphere([xx,base+.69,z+.345],[.043,.086,.043],0xffc383,1,10,7);
  }
}

function winterValley(m,outposts,arches){
  const r=seeded(93);
  const step=1.65;
  function snowVertex(x,z){
    const h=groundHeight(x,z);
    const normal=unit([groundHeight(x-.15,z)-groundHeight(x+.15,z),.30,groundHeight(x,z-.15)-groundHeight(x,z+.15)]);
    const roll=.058*Math.sin(x*.74+z*.31)*Math.cos(z*.38)+.052*Math.sin(x*.28-z*.21);
    const color=[.586+roll,.664+roll,.823+roll*.86];
    m.data.push(x,h,z,...normal,...color,6);
  }
  for(let z=-77;z<18;z+=step)for(let x=-17;x<18;x+=1.50){
    snowVertex(x,z);snowVertex(x,z+step);snowVertex(x+1.5,z+step);
    snowVertex(x,z);snowVertex(x+1.5,z+step);snowVertex(x+1.5,z);
  }
  for(let z=-73;z<12;z+=2.98){
    for(const side of [-1,1]){
      const x=side*(3.7+r()*4.1),y=groundHeight(x,z);
      snowPine(m,x,y,z+r()*1.54,.63+r()*2.0,Math.floor(r()*5000+1));
      if(r()>.55)snowPine(m,x+side*.78,y-.01,z+.53,1.0+r()*1.7,Math.floor(r()*8800+32));
      const u=x+side*(1.59+r()*4.1);
      m.oval(u,groundHeight(u,z)+.05,z,.64+r()*.60,.12+r()*.13,.35+r()*.43,0x808fb4,r()*6,8,9);
    }
  }
  for(const side of [-1,1]){
    for(let ridge=0;ridge<2;ridge++){
      const x=side*(11+ridge*5.2);
      let lastEdge;
      for(let i=0;i<=19;i++){
        const z=17-i*5.9, crest=2.1+ridge*1.14+(.51+.48*Math.sin(i*.66+ridge))*2.48;
        const edge=[[x-side*(2.75+ridge*.96),.16,z+.92],[x-side*.99,crest*.58,z-.40],[x+side*(.74+.23*Math.cos(i*.56)),crest,z-.79]];
        if(lastEdge){
          for(let j=0;j<2;j++){
            const color=(ridge===0?[0x5e759a,0x8499bc]:[0x4e6088,0x637ca5])[j];
            m.quad(lastEdge[j],edge[j],edge[j+1],lastEdge[j+1],color,j?6:8);
          }
        }
        lastEdge=edge;
      }
    }
  }
  for(const g of outposts){
    const x=g.chimney[0]-.29,z=g.chimney[2]+.28,w=1.09+g.level*.10;
    g.chimney=lodge(m,x,groundHeight(x,z)+.03,z,w,1.18,.85+g.level*.25,g.color);
    lodge(m,-x*.73,groundHeight(-x*.73,z-1.42),z-1.42,.91,1.25,.75,0x69475d);
    g.yard=[x,groundHeight(x,z+1.53),z+1.53];
    const [gx,gy,gz]=g.yard;
    for(const side of [-1,1]){
      const post=gx+side*.55;
      m.tube([post,gy,gz],[post,gy+.58,gz],.041,.030,0x7c5c52,8,5);
      m.sphere([post,gy+.60,gz],[.049,.031,.046],0xbec9df,6,11,6);
    }
    for(let i=0;i<7;i++){
      const x=gx+(i-3)*.16,y=gy+.60-.08*Math.sin(i*.61);
      m.sphere([x,y,gz],[.027,.039,.027],0x786573,9,8,7);
      if(i){
        const q=gx+(i-4)*.16,r=gy+.60-.08*Math.sin((i-1)*.61);
        m.tube([q,r,gz],[x,y,gz],.012,.012,0x604b5e,5,4);
      }
    }
    for(let i=0;i<5;i++){
      const zz=z+.68+i*.34,yy=groundHeight(x,zz)+.017;
      m.oval(x,yy,zz,.22,.033,.12,0x9ba8c4,0,6,9);
    }
    const xx=x+Math.sign(x)*.88;
    m.tube([xx,groundHeight(xx,z),z+.56],[xx,.97,z+.56],.030,.023,0x554b67,8,4);
    m.sphere([xx,.98,z+.58],[.071,.108,.063],0xffc77e,1,11,8);
  }
  // A frozen creek and its stone crossings run alongside the uphill flight.
  for(let i=0;i<52;i++){
    const z=-64+i*1.24,a=z+1.25;
    const cx=q=>-4.82+.81*Math.sin(q*.21)+.23*Math.cos(q*.63);
    const bank=q=>.70+.14*Math.cos(q*.37);
    m.quad([cx(z)-bank(z),.23,z],[cx(a)-bank(a),.23,a],[cx(a)+bank(a),.23,a],[cx(z)+bank(z),.23,z],i%5?0x6688ab:0x89a9c5,6);
    if(i%4===0)m.tube([cx(z)-.62,.25,z],[cx(z)+.34,.245,z+.44],.011,.006,0xaac1df,5,6);
  }
  for(const z of [-18,-41,-57]){
    const x=-4.82+.81*Math.sin(z*.21)+.23*Math.cos(z*.63);
    for(let i=0;i<9;i++){
      const dx=(i-4)*.197,h=.39+.25*Math.cos(dx*1.55);
      m.box(x+dx,h,z,.21,.16,.78,i%2?0x66789c:0x798aa8,0,8);
      m.box(x+dx,h+.093,z,.206,.053,.79,0xb6c4dd,0,6);
    }
    for(const side of [-1,1]){
      for(let i=0;i<5;i++){
        const x1=x+(i-2)*.41,h=.74+.20*Math.cos((i-2)*.55);
        m.tube([x1,h-.26,z+side*.36],[x1,h,z+side*.36],.035,.027,0x6e4653,7,5);
        if(i)m.tube([x1-.41,.74+.20*Math.cos((i-3)*.55),z+side*.36],[x1,h,z+side*.36],.026,.027,0x8d635d,7,5);
      }
    }
  }
  for(const arch of arches)stoneArch(m,arch.x,arch.z,arch.rx+.43,arch.y+arch.ry+.98);
  for(let j=0;j<12;j++){
    const z=-43+j*.42,x=-2.24-.24*Math.cos(j*.84),y=groundHeight(x,z);
    m.oval(x,y+.13,z,.38,.176,.347,0xa1b0d2,j*.9,6,10);
  }
  for(let i=0;i<4;i++){
    const z=-26.2-i*1.07;
    m.box(-2.2,.35+.075*Math.sin(i),z,2.21,.65,1.04,0x63759c,.11,8);
    m.oval(-2.23,.75+.075*Math.sin(i),z,1.23,.23,.48,0xa4b5d7,.11,6,9);
  }
}

function wrappedGift(m,v,edge,tint,spin=0){
  const [x,y,z]=v;
  m.box(x,y,z,edge,edge*.87,edge,tint,spin,9);
  m.box(x,y+edge*.438,z,edge*1.016,.016,edge*.20,GOLD,spin,4);
  m.box(x,y+edge*.443,z,edge*.20,.017,edge*1.016,GOLD,spin,4);
  m.sphere([x,y+edge*.48,z],[edge*.145,.026,edge*.12],GOLD,9,9,6);
}

function sleighModel(m,position,t,lean=0){
  const [px,py,pz]=position;
  const c=Math.cos(lean),s=Math.sin(lean);
  const q=(x,y,z)=>[px+x*c-y*s,py+x*s+y*c,pz+z];
  const bounce=.038*Math.sin(t*5.7);
  m.actors.push({name:"sleigh",p:q(0,0,.21),roll:lean,t});
  m.actors.push({name:"santa",p:q(0,.51,.06),roll:lean,t});
  m.actors.push({name:"reindeer",p:q(0,.11+bounce,-1.82),roll:lean*.87,t});
  for(const side of [-1,1]){
    const a=q(side*.355,.76,-.21),b=q(side*.271,.68,-.93),c=q(side*.194,.86+bounce,-1.81);
    m.tube(a,b,.013,.012,0x9a624e,8,5);
    m.tube(b,c,.012,.013,0xa97859,8,5);
  }
  for(const [x,y,z,color,rotation] of [[-.24,.69,.58,0x839bd4,.22],[.21,.68,.61,0x697d54,-.19],[.11,.83,.62,0xc0798c,.44]])
    wrappedGift(m,q(x,y,z),.26,color,rotation);
}
