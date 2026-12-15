import * as T from 'three';
import {V,add,glow} from './art.js?g02';
import {P,S,R,T as TIME,M,O,sat,gems,count} from './battle.js?en01';
const PI=Math.PI,tau=2*PI;
const polar=(a,r,y=0)=>V(r*Math.cos(a),y,r*Math.sin(a));
export function spectacle(scene,cam,fx){
 const tmp=new T.Object3D(),color=new T.Color(),parts=[];
 function pool(geometry,material,n){
  const mesh=add(scene,new T.InstancedMesh(geometry,material,n));mesh.frustumCulled=false;mesh.count=0;parts.push(mesh);
  return (p,x,y,z,rx,ry,rz,c)=>{
   if(mesh.count>=n)return;
   tmp.position.copy(p);tmp.scale.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
   mesh.setColorAt(mesh.count,color.setHex(c));mesh.setMatrixAt(mesh.count++,tmp.matrix)
  }
 }
 const shard=pool(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.2,metalness:.44,flatShading:true,emissive:0x500014}),100);
 const flare=pool(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),450);
 const debris=pool(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({flatShading:true,roughness:.9}),120);
 const halo=glow(scene,0xff54cb,0,0,0,1.5,.8),handLight=add(scene,new T.PointLight(0xffb831,0,5));
 const dust=Array.from({length:36},()=>glow(scene,0xf9b974,0,0,0,1,.5));
 let casts=[],smoke=[],current=1,age=5;
 function cast(p,mask,contact=false){
  const group=gems.filter(([b])=>b&mask);
  age=contact?.18:0;current=mask;
  for(const [bit,,c] of group)casts.push({p:p.clone(),bit,c,t:-.085*group.findIndex(row=>row[0]===bit),life:bit===TIME?1.58:bit===S?1.26:bit===R?1.36:1.1,contact,k:(contact?.96:1)/Math.sqrt(count(mask))});
  casts=casts.slice(-18)
 }
 let bursts=[];
 function splinter(p,c=0xff284a){
  bursts.push({p:p.clone(),c,t:0});bursts=bursts.slice(-5)
 }
 function collapse(p){
  splinter(p,0xffa04a);
  for(let j=0;j<10;j++)smoke.push({p:p.clone(),v:polar(j*2.39,1.8+Math.random()*3,Math.random()*3),t:0});
  smoke=smoke.slice(-36)
 }
 function arc(p,r,a,b,c,width,alpha,plane=0,n=32){
  let prev;
  for(let j=0;j<=n;j++){
   const angle=a+(b-a)*j/n,sn=Math.sin(angle)*r;
   const q=p.clone().add(V(r*Math.cos(angle),Math.sin(plane)*sn,Math.cos(plane)*sn));
   if(prev)fx.line(prev,q,width,c,alpha,1);prev=q
  }
 }
 function draw(dt,s,hand,clock,mask){
  for(const mesh of parts)mesh.count=0;
  const active=gems.filter(([b])=>b&(age<.8?current:mask));
  const col=active[Math.floor(clock*8)%active.length]?.[2]||0xffbd51;
  age+=dt;const heat=sat(1-age*1.31);
  halo.position.copy(hand);halo.scale.setScalar(.72+.12*Math.sin(clock*4)+heat*1.55);
  halo.material.color.setHex(col);halo.material.opacity=.52+.42*heat;
  handLight.position.copy(hand).add(V(0,.12,.22));handLight.color.setHex(col);handLight.intensity=1.17+heat*7;
  for(let i=0;i<active.length;i++){
   const a=clock*2+i*tau/active.length;
   const p=hand.clone().add(polar(a,.24+.22*heat,.16*Math.sin(a*2)));
   flare(p,.048,.088,.048,0,a,a,active[i][2])
  }
  smoke=smoke.filter(o=>(o.t+=dt)<1.25);
  dust.forEach((o,j)=>{
   const b=smoke[j];o.visible=!!b;if(!b)return;
   o.position.copy(b.p).addScaledVector(b.v,b.t);o.scale.setScalar(1.8+4*b.t);o.material.opacity=.32*sat(1-b.t*.8)
  });
  bursts=bursts.filter(o=>(o.t+=dt)<1);
  for(const {p,c,t} of bursts){
   const red=c===0xff284a;
   for(let j=0;j<24;j++){
    const a=j*2.4,r=t*(2.1+j%7);
    const pos=p.clone().add(polar(a,r,t*(2.4+j%6-8.9*t)));
    const l=(.07+(j%5)*.044)*(1-t);
    if(red)shard(pos,l*.55,l*2.7,l*.68,t*9,j+t*8,a,j%3?c:0xff8892);
    else debris(pos,l,l*.71,l*1.56,t*7,j+t*4,a,j%3?0x56474e:0x9994a0);
    fx.line(pos,pos.clone().lerp(p,.19),.067*(1-t),c,1.1,0)
   }
  }
  casts=casts.filter(o=>(o.t+=dt*(o.contact?1.19:1))<o.life);
  for(const {p,bit,c,t,life,k,contact} of casts){
   if(t<0)continue;
   const f=t/life,u=1-f,e=Math.sin(f*PI)**.57,d=1-u*u*u;
   const ground=V(p.x,s.land.surface(p.x,p.z)+.17,p.z);
   if(contact&&t<.32){
    const heat=1-t/.32;
    for(let i=0;i<12;i++){
     const v=polar(i*2.4,.8+i%3,.9*Math.sin(i*4));
     const q=p.clone().addScaledVector(v,.24+d*1.4);
     fx.line(p,q,.16*heat,c,1.8,0);
     fx.line(p,q,.046*heat,0xfff8d8,1.5,0)
    }
   }
   if(!contact&&t<.38){
    if(bit===P)fx.bolt(hand,p,c,.096*(1-t/.41)*k,5);
    else{
     const tip=hand.clone().lerp(p,sat(.17+t*9));
     fx.beam(hand,tip,c,.058*k*sat((.38-t)*5));
     for(let j=0;j<15;j++){
      const r=t*6.4+j/15,a=j*.8+t*9;
      const q=hand.clone().lerp(tip,r%1).add(polar(a,.22,.24*Math.sin(a)));
      flare(q,.045,.067,.045,a,0,0,c)
     }
    }
   }
   if(bit===P){
    if(t<.34)for(let j=0;j<3;j++){
     const v=p.clone().add(polar(j*2.094+t*2,.78+4*d,4.8-j));
     fx.bolt(v,ground,0x9734ff,.077*(1-t/.35),2)
    }
    const radius=.34+(contact?5.26:5.89)*d;
    for(let j=0;j<2;j++)arc(ground,radius*(1-j*.16),0,tau,j?0xffb0ff:0x9d3bff,(.13-j*.066)*u,k*u*1.9,.12*j,46);
    for(let j=0;j<22;j++){
     const a=j*2.4,r=(2.47+2.6*Math.sin(j*45)**2)*d;
     let last=ground;
     for(let l=1;l<=4;l++){
      const q=ground.clone().add(polar(a+.13*Math.sin(j+l*2.34),r*l/4));
      q.y=s.land.surface(q.x,q.z)+.08;
      fx.line(last,q,.085*u,0xb646ff,k*1.8);fx.line(last,q,.023*u,0xffdcff,k*1.8);last=q
     }
     const q=p.clone().add(polar(a,r,(3.71+Math.cos(j)*2)*Math.sin(PI*f)-f*1.91));
     const scale=(.105+.19*Math.sin(j)**2)*u*(contact?.86:1);
     debris(q,scale,scale*1.41,scale,f*9,j+f*8,a,0x503963);
     fx.line(q,q.clone().lerp(p,.31),.088*u,c,k,0)
    }
    if(f<.47)for(let j=0;j<5;j++){
     const q=p.clone().add(polar(j*2.4,2,.58));
     fx.line(q,q.clone().add(V(.8*Math.sin(j),5.7*u,.41)),.135*u,c,k,.01)
    }
   }
   if(bit===S){
    for(let j=0;j<4;j++){
     let prev;
     for(let i=0;i<=23;i++){
      const v=i/23,r=.43+v*v*(1+4*u),a=1.57*j+v*3.47-f*7;
      const q=p.clone().add(polar(a,r,.5-r*.43));
      if(prev)fx.line(prev,q,(1-v*.82)*.125,c,k*1.75,.7);
      prev=q
     }
    }
    for(let j=0;j<5;j++){
     const a=j*1.256+f*6;
     arc(p,1.27+u*.46,a,a+.98,c,.08*e,1.25*k,PI/2,12)
    }
    for(let j=0;j<43;j++){
     const a=j*2.39+f*1.89,r=1.34+(j%7)*.46*u;
     const q=p.clone().add(V(Math.cos(a)*r,Math.sin(a)*r,(j%5-2)*u));
     flare(q,.061*e,.18*e,.077*e,0,a,a,j%4?c:0xcfffff)
    }
   }
   if(bit===R){
    for(let j=0;j<17;j++){
     const a=j*2.39,r=.94+j%4*.57,l=(.86+Math.sin(j*3.84)**2*1.7)*(.38+.62*k)*sat(t*6-j%5*.15)*sat(u*2.2);
     const q=ground.clone().add(polar(a,r,l*.52));
     const lean=.53+.21*Math.sin(j*2.39);
     shard(q,l*.21,l,l*.27,Math.sin(a)*lean,0,-Math.cos(a)*lean,j%3?0xf51c41:0xff6e6b);
     fx.line(q,q.clone().add(polar(a,l*.47,l*.84)),.041*e,0xffc6cb,k,.12);
     const spark=q.clone().add(polar(a,d*1.46,4*f));
     flare(spark,.11*e,.18*e,.08*e,a,a+f*9,f*9,0xff314e)
    }
   }
   if(bit===TIME){
    const r=(1.87+.5*u)*sat(f*9);
    for(const m of [1,.81,.64])arc(p,r*m,0,tau,0x22ff90,.036*e,k,1.45,42);
    for(let j=0;j<48;j++){
     const a=tau*j/48-f*1.96;
     const q=l=>p.clone().add(V(l*Math.cos(a),l*Math.sin(a),.14*l*Math.sin(a)));
     fx.line(q(r*.97),q(r*(j%4?.9:.75)),.032*e,j%4?c:0xf4ffcf,k*1.6,1)
    }
    for(const a of [f*16,f*3.2]){
     fx.line(p,p.clone().add(V(Math.cos(a)*r*.74,Math.sin(a)*r*.74,0)),.056*e,c,k*2)
    }
    const history=s.bodies.filter(b=>b.rewind).slice(0,10);
    for(const b of history)for(let j=2;j<17;j+=3){
     const h=b.trail[Math.floor(b.rewind.left)+j];if(h)flare(h.p,.2*u,.52*u,.23*u,0,j,0,c)
    }
   }
   if(bit===M){
    for(let j=0;j<13;j++){
     const a=j*tau/13+t*1.3;
     const start=p.clone().add(V(.71*Math.cos(a),.71*Math.sin(a),0));
     const tip=p.clone().add(V(2.35*Math.cos(a),2.35*Math.sin(a),0));
     fx.line(start,tip,.081*e,0xffc510,k*1.42,0);
     flare(tip,.073*e,.26*e,.073*e,0,0,a-1.57,0xffe645)
    }
    for(let j=0;j<3;j++){
     const r=2.71*sat(f*1.78-j*.28);
     arc(p,r,0,tau,0xffd432,.053*u,k,1.51,38)
    }
    for(const hero of s.heroes)if(hero.live&&hero.confuse){
     const head=hero.p.clone().add(V(0,2.49,0));
     for(let j=0;j<7;j++){
      const a=tau*j/7+t*4.51,x=head.clone().add(polar(a,.67,.08));
      flare(x,.078*e,(j%2?.33:.23)*e,.08*e,0,a,0,0xffda23)
     }
     arc(head,.74,0,tau,c,.041*e,1.6,.26);
     fx.line(p,head,.067*e,c,k)
    }
   }
   if(bit===O){
    for(let j=0;j<27;j++){
     const a=j*2.39+f*4.72,r=.87+Math.sin(3*j)*.42;
     const q=p.clone().lerp(hand,(f*1.32+j/27)%1).add(V(Math.sin(a)*r,Math.cos(a)*r+.71,0));
     flare(q,.088*e,.168*e,.062*e,0,0,a,0xff6526)
    }
    for(let j=0;j<5;j++){
     let last=null;
     for(let l=0;l<22;l++){
      const z=(f*1.34+j*.21-l*.012+1)%1,a=z*6.28+j*2.4,amp=Math.sin(PI*z);
      const q=p.clone().lerp(hand,z).add(V(amp*1.53*Math.cos(a),amp*(1.5+Math.sin(a)*1.32),amp*Math.sin(a)*1.43));
      if(!l)flare(q,.11*e,.21*e,.11*e,0,a,a,0xffb225);
      if(last&&q.distanceTo(last)<1.8)fx.line(last,q,.142*e*(1-l/23),l<5?0xffc14d:0xff5e0c,1.41*k,.9);
      last=q
     }
    }
   }
  }
  for(const mesh of parts){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
 }
 return {cast,draw,collapse,splinter,reset(){age=5;bursts=[];casts=[];smoke=[]}}
}
