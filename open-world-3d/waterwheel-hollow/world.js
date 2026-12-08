import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from './lighting.js';
import { bridgeZ, crossings, elevation, halfRiver, liftBoard, liftExit, liftTop, pathCurves, relics, riverX, sites, waterLevel } from './terrain.js';
import { createCollision } from './collision.js';
import { bellIds, ids, siltIds, tasks } from './journal.js';

const tau=Math.PI*2;
const lerp=T.MathUtils.lerp;
const mat=(color,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const stone=mat(0x7a8573), lightStone=mat(0xd2c7a3), darkStone=mat(0x54665e);
const plaster=mat(0xffdaa5,.92), pale=mat(0xffedc5,.88), timber=mat(0x724339,.66);
const decking=mat(0xb48257,.82), coral=mat(0xd35b41,.74), ridge=mat(0x934037,.58);
const bronze=mat(0xc69a55,.34,.62), iron=mat(0x3c605c,.4,.55), glass=mat(0x5ea59c,.27,.4);
const amber=new T.MeshStandardMaterial({color:0xffdc88,emissive:0xe99728,emissiveIntensity:.8,roughness:.31});
const blue=new T.MeshStandardMaterial({color:0x9ce8ff,emissive:0x37a8dc,emissiveIntensity:.85,roughness:.32});
const jade=new T.MeshStandardMaterial({color:0xd9ffb5,emissive:0x7fc752,emissiveIntensity:1.25,roughness:.37});
const cube=new T.BoxGeometry(1,1,1), sphere=new T.SphereGeometry(1,14,9);
const cylinders=new Map();

function mesh(parent,geometry,material,x=0,y=0,z=0,shadows=true){
 const item=new T.Mesh(geometry,material);
 item.position.set(x,y,z);
 item.castShadow=shadows;
 item.receiveShadow=true;
 parent.add(item);
 return item;
}
function box(parent,w,h,d,x,y,z,material,shadows=true){
 const item=mesh(parent,cube,material,x,y,z,shadows);
 item.scale.set(w,h,d);
 return item;
}
function ball(parent,x,y,z,r,material){
 const item=mesh(parent,sphere,material,x,y,z);
 item.scale.setScalar(r);
 return item;
}
function cylinder(parent,r,h,x,y,z,material,sides=16){
 if(!cylinders.has(sides))cylinders.set(sides,new T.CylinderGeometry(1,1,1,sides));
 const item=mesh(parent,cylinders.get(sides),material,x,y,z);
 item.scale.set(r,h,r);
 return item;
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();
 g.position.set(x,y,z);
 parent.add(g);
 return g;
}
function beam(parent,a,b,r,material){
 const start=new T.Vector3(...a),end=new T.Vector3(...b);
 const delta=end.clone().sub(start);
 const center=start.addScaledVector(delta,.5);
 const item=cylinder(parent,r,delta.length(),center.x,center.y,center.z,material,8);
 item.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 return item;
}
function torus(parent,r,t,x,y,z,material){
 return mesh(parent,new T.TorusGeometry(r,t,10,36),material,x,y,z);
}
function groundGroup(scene,x,z,y=elevation(x,z)){return group(scene,x,y,z);}

function terrain(scene){
 const geometry=new T.PlaneGeometry(69,74,144,148).rotateX(-Math.PI/2);
 const p=geometry.attributes.position;
 const channels=new Float32Array(p.count*3);
 const dark=new T.Color(0x4d874b), grass=new T.Color(0x9ac86d), meadow=new T.Color(0xb3cc76);
 const gravel=new T.Color(0xd9b78a), silt=new T.Color(0x72815b), shade=new T.Color(0x638965);
 const tint=new T.Color();
 const samples=pathCurves.flatMap(curve=>curve.getSpacedPoints(42));
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)-1.5;
  const rise=elevation(x,z);
  const ripples=.5+.24*Math.sin(x*.22-z*.37)+.18*Math.cos(x*.53+z*.46);
  tint.copy(dark).lerp(grass,ripples);
  tint.lerp(meadow,Math.max(0,Math.sin((z-x)*.13))*.26);
  const near=Math.abs(x-riverX(z));
  tint.lerp(silt,1-T.MathUtils.smoothstep(near,halfRiver(z)+.08,halfRiver(z)+1.0));
  let closest=10;
  for(const q of samples)closest=Math.min(closest,(x-q.x)**2+(z-q.z)**2);
  tint.lerp(gravel,(1-T.MathUtils.smoothstep(closest,.17,1.16))*.96);
  if(Math.abs(x)>23||z<-24||z>21)tint.lerp(shade,.48);
  tint.multiplyScalar(.95+.075*Math.sin(x*9.7+Math.cos(z*13.3)));
  p.setXYZ(i,x,rise,z);
  tint.toArray(channels,i*3);
 }
 geometry.setAttribute('color',new T.BufferAttribute(channels,3));
 geometry.computeVertexNormals();
 return mesh(scene,geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.99}),0,0,0,false);
}

function water(scene){
 const geometry=new T.PlaneGeometry(1,1,13,124);
 const p=geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const across=p.getX(i)*2;
  const z=3-p.getY(i)*72;
  p.setXYZ(i,riverX(z)+across*(halfRiver(z)+.84),waterLevel(z),z);
 }
 geometry.computeVertexNormals();
 const uniforms={time:{value:0},strength:{value:.23},light:{value:new T.Color(0x65ead0)}};
 const material=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`varying vec2 vUv;varying vec3 pos;
   void main(){vUv=uv;pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;varying vec3 pos;
   uniform float time;uniform float strength;uniform vec3 light;
   void main(){
    float flow=pos.z-time*(.85+2.6*strength);
    float wave=sin(flow*2.8+sin(pos.x*3.8)*1.5)+sin(flow*5.9-pos.x*4.4)*.38;
    float shiver=sin(flow*6.2+sin(pos.x*9.0)*1.3)*sin(pos.x*8.0+flow*2.9);
    float rim=smoothstep(.7,.98,abs(vUv.x-.5)*2.);
    float foam=smoothstep(1.16,1.37,wave)*(.10+strength*.26);
    float caustic=smoothstep(.78,.99,shiver)*(.04+strength*.12);
    vec3 teal=mix(vec3(.012,.18,.19),vec3(.018,.25,.32),strength);
    teal=mix(teal,light,.135+wave*.052+rim*.26);
    vec3 color=teal+(foam+caustic+rim*foam*.6)*vec3(.55,.9,.8);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 mesh(scene,geometry,material,0,.012,0,false);
 return uniforms;
}

function roof(parent,w,d,y,angle){
 const rise=w*.35;
 const shape=new T.Shape();
 shape.moveTo(-w/2,0);shape.lineTo(0,rise);shape.lineTo(w/2,0);shape.closePath();
 const roof=mesh(parent,new T.ExtrudeGeometry(shape,{depth:d-.12,bevelEnabled:true,bevelSegments:1,bevelSize:.06,bevelThickness:.06,steps:1}),coral,0,y,-d/2+.06);
 for(let side of [-1,1])for(let step=1;step<6;step++){
  const ratio=step/6;
  const x=side*w*.5*ratio;
  box(parent,.043,.045,d+.1,x,y+rise*(1-ratio)+.045,0,step%2?ridge:coral);
 }
 box(parent,.17,.16,d+.2,0,y+rise,0,ridge);
 roof.rotation.y=angle;
}
function windowFrame(parent,x,y,z){
 box(parent,.64,.77,.09,x,y,z,timber);
 box(parent,.49,.58,.065,x,y,z+.062,glass);
 box(parent,.53,.057,.088,x,y,z+.105,timber);
 box(parent,.055,.62,.088,x,y,z+.10,timber);
 box(parent,.75,.13,.18,x,y-.36,z+.045,lightStone);
}
function cottage(scene,x,z,scale=1,angle=0,tall=false){
 const home=groundGroup(scene,x,z);
 home.rotation.y=angle;
 home.scale.setScalar(scale);
 const w=tall?3.0:3.4,d=tall?2.85:2.7,h=tall?3.75:2.4;
 box(home,w+.22,.41,d+.25,0,.16,0,stone);
 box(home,w,h,d,0,h/2+.28,0,plaster);
 box(home,w+.12,.15,d+.12,0,h*.52+.34,0,timber);
 for(const sx of [-1,1]){
  box(home,.12,h+.10,.15,sx*(w*.5-.07),h/2+.29,d/2+.03,timber);
  windowFrame(home,sx*w*.25,h*.66+.37,d/2+.04);
  if(tall)windowFrame(home,sx*w*.25,h*.32+.29,d/2+.04);
 }
 box(home,.75,.275,.43,0,.19,d/2+.32,lightStone);
 box(home,.74,1.21,.12,0,.93,d*.5+.035,timber);
 box(home,.58,1.05,.084,0,.92,d*.5+.11,decking);
 ball(home,.19,.91,d*.5+.18,.045,bronze);
 roof(home,w+.56,d+.57,h+.25,0);
 box(home,.35,.95,.43,w*.31,h+.66,-d*.23,stone);
 box(home,.43,.13,.52,w*.31,h+1.14,-d*.23,darkStone);
 return home;
}
function rails(parent,x1,x2,y,z){
 for(let x=x1;x<=x2+.07;x+=.82)box(parent,.10,.66,.13,x,y+.27,z,timber);
 box(parent,x2-x1+.12,.095,.12,(x1+x2)/2,y+.62,z,decking);
 box(parent,x2-x1+.12,.07,.09,(x1+x2)/2,y+.34,z,decking);
}

function bridge(scene){
 let returnHinges;
 for(const [z,permanent] of [[6,false],[-20,true]]){
  const cx=riverX(z);
  const y=waterLevel(z)+(permanent?1.45:1.10);
  const start=groundGroup(scene,cx,z,y);
  for(const s of [-1,1]){
   box(start,.85,.64,2.58,s*3.12,-.30,0,stone);
   for(let i=0;i<5;i++)box(start,.73,.16,.46,s*3.12,-.035,i*.47-.94,lightStone);
  }
  if(permanent){
   box(start,6.18,.21,2.37,0,-.16,0,lightStone);
   for(let k=-3;k<=3;k++)box(start,.76,.065,2.27,k*.84,-.04,0,k%2?stone:lightStone);
   for(const side of [-1,1]){
    box(start,6.44,.49,.24,0,.15,side*1.17,stone);
    box(start,6.5,.12,.32,0,.43,side*1.17,lightStone);
   }
   continue;
  }
  const hinges=[group(start,-2.9,0,0),group(start,2.9,0,0)];
  for(let i=0;i<2;i++){
   const target=hinges[i],s=i?-1:1;
   beam(target,[s*.05,-.14,-1.22],[s*2.83,-.14,-1.22],.067,bronze);
   for(const x of [.28,1.39,2.69]){
    const valve=ball(target,s*x,-.14,-1.22,.082,iron);
    valve.name='waterPipe';
   }
   for(let b=0;b<13;b++)box(target,.205,.102,2.23,s*(b*.222+.11),-.056,0,b%5===1?timber:decking);
   for(const edge of [-1,1]){
    rails(target,Math.min(s*.16,s*2.80),Math.max(s*.16,s*2.80),-.05,edge*1.08);
    box(start,.2,1.72,.22,-s*2.99,.82,edge*1.23,iron);
    ball(start,-s*2.99,1.72,edge*1.23,.095,bronze);
   }
  }
  returnHinges=hinges;
 }
 return returnHinges;
}
function bridgeRamps(scene){
 return crossings.map((layout,index)=>[-1,1].map(side=>{
  const {z,span,deck,height,ramp}=layout;
  const center=riverX(z),a=center+side*span,b=center+side*(span+ramp);
  const y=waterLevel(z)+height,lo=z-deck,hi=z+deck;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
   a,y,lo,b,elevation(b,lo)+.012,lo,a,y,hi,b,elevation(b,hi)+.012,hi
  ],3));
  geometry.setIndex(side<0?[0,1,2,2,1,3]:[0,2,1,2,3,1]);
  geometry.computeVertexNormals();
  return mesh(scene,geometry,index===1?decking:lightStone);
 }));
}

function consolePiece(scene,site,kind){
 const p=groundGroup(scene,site.x,site.z);
 cylinder(p,.56,.19,0,.09,0,lightStone,10);
 cylinder(p,.28,.8,0,.54,0,iron,10);
 cylinder(p,.38,.12,0,.88,0,bronze,10);
 const light=ball(p,0,1.18,.18,.102,kind==='gate'?blue:amber);
 const rotor=group(p,0,1.08,-.05);
 rotor.rotation.x=-.27;
 torus(rotor,.27,.036,0,0,0,bronze);
 for(let i=0;i<4;i++){
  const a=i*tau/4;
  beam(rotor,[0,0,0],[Math.cos(a)*.27,Math.sin(a)*.27,0],.025,iron);
 }
 ball(rotor,0,0,.025,.074,bronze);
 const pointer=group(rotor,0,0,.065);
 box(pointer,.045,.19,.048,0,.15,0,kind==='gate'?blue:amber);
 const notch=group(p,0,1.08,.03);
 notch.rotation.x=-.27;
 const notchSymbol=ball(notch,0,.34,.012,.058,kind==='gate'?blue:amber);
 const ring=torus(p,.59,.029,0,.04,0,kind==='gate'?blue:amber);
 ring.rotation.x=-Math.PI/2;
 return {p,rotor,pointer,notch,notchSymbol,ring,light};
}

function millWheel(scene){
 const z=-7.05,x=riverX(z)-2.9;
 const y=waterLevel(z)+1.59;
 const wheel=group(scene,x,y,z);
 wheel.rotation.y=Math.PI/2;
 torus(wheel,1.67,.118,0,0,-.27,timber);
 torus(wheel,1.67,.118,0,0,.27,timber);
 torus(wheel,1.60,.050,0,0,-.34,bronze);
 for(let i=0;i<12;i++){
  const row=group(wheel);
  row.rotation.z=i*tau/12;
  box(row,.13,1.57,.126,0,.81,-.24,timber);
  box(row,.13,1.57,.126,0,.81,.24,timber);
  box(row,.33,.1,.71,0,1.73,0,decking);
  box(row,.071,.067,.72,.15,1.73,0,bronze);
 }
 const axle=cylinder(wheel,.16,1.2,0,0,0,iron);
 axle.rotation.x=Math.PI/2;
 return wheel;
}
function tower(scene){
 const s=sites[3];
 const g=groundGroup(scene,s.x-1.65,s.z-.43);
 for(const x of [-.93,.93])for(const z of [-.93,.93]){
  beam(g,[x,0,z],[x*.85,3.36,z*.85],.105,timber);
  beam(g,[x,1.3,z],[x*-1,2.65,z],.055,decking);
 }
 cylinder(g,1.28,.19,0,3.28,0,timber);
 cylinder(g,1.15,1.40,0,4.03,0,decking,24);
 for(const y of [3.4,4.18,4.63])cylinder(g,1.178,.105,0,y,0,iron,24);
 const top=mesh(g,new T.ConeGeometry(1.35,.82,24),coral,0,5.03,0);
 top.rotation.y=.13;
 const glow=ball(g,0,5.51,0,.19,jade);
 const lamp=new T.PointLight(0xf5ff91,0,11,2);
 lamp.position.set(0,5.65,0);g.add(lamp);
 const x=g.position.x+1.89,z=g.position.z+.32;
 const base=elevation(x,z),drop=g.position.y+2.82-base;
 const stream=mesh(scene,new T.CylinderGeometry(.037,.087,drop,10),blue,x,base+drop*.5,z,false);
 const pool=cylinder(scene,.42,.065,x,base+.06,z,blue,21);
 beam(g,[.96,3.3,.21],[1.89,2.84,.32],.097,bronze);
 const honors=relics.map((_,i)=>{
  const badge=group(g,(i-.5)*.58,3.95,1.14);
  const fill=mesh(badge,new T.OctahedronGeometry(.23,0),i===0?amber:blue,0,0,.04);
  fill.scale.z=.37;
  torus(badge,.235,.031,0,0,.048,bronze);
  return badge;
 });
 return {g,glow,lamp,stream,pool,honors};
}

function hillsideLift(scene,collision){
 const entry=sites[4];
 const begin=[entry.x,elevation(entry.x,entry.z)+.18,entry.z];
 const end=[liftTop.x,elevation(liftTop.x,liftTop.z)+.25,liftTop.z];
 const a=new T.Vector3(...begin),b=new T.Vector3(...end);
 const span=b.clone().sub(a);
 const right=new T.Vector3(span.z,0,-span.x).normalize();
 function pose(t,out){
  out.lerpVectors(a,b,t);
  const {x,z}=out;
  const ground=Math.max(elevation(x,z+.48),elevation(x,z-.48),
   elevation(x+right.x*.51,z+right.z*.51),elevation(x-right.x*.51,z-right.z*.51));
  out.y=Math.max(out.y,ground+.24)+.07*Math.sin(t*Math.PI);
  return out;
 }
 const start=pose(0,new T.Vector3()),destination=pose(1,new T.Vector3());
 const lift=group(scene,start.x,start.y,start.z);
 lift.rotation.y=Math.atan2(span.x,span.z);
 box(lift,1.35,.20,1.43,0,0,0,iron);
 for(let i=0;i<6;i++)box(lift,1.26,.048,.191,0,.117,(i-2.5)*.225,decking);
 for(const side of [-1,1]){
  box(lift,.092,.56,.11,side*.64,.35,.62,iron);
  box(lift,.092,.56,.11,side*.64,.35,-.62,iron);
  box(lift,.11,.085,1.34,side*.64,.63,0,bronze);
  let p=start.clone().addScaledVector(right,.52*side);
  for(let i=1;i<=10;i++){
   const q=pose(i/10,new T.Vector3()).addScaledVector(right,.52*side);
   beam(scene,[p.x,p.y-.13,p.z],[q.x,q.y-.13,q.z],.055,iron);
   if(i%2===0)beam(scene,[q.x,elevation(q.x,q.z)-.06,q.z],[q.x,q.y-.14,q.z],.061,timber);
   p=q;
  }
 }
 const landing=groundGroup(scene,liftExit.x,liftExit.z);landing.rotation.y=lift.rotation.y;
 box(landing,1.58,.13,.96,0,-.05,0,lightStone);
 const boarding=groundGroup(scene,liftBoard.x,liftBoard.z);boarding.rotation.y=lift.rotation.y;
 box(boarding,1.58,.11,.78,0,-.05,0,lightStone);
 const boundary=collision.bodies.length;
 collision.add(start.x,start.z,.70,.75,start.y-.2,start.y+.66,lift.rotation.y);
 return {lift,a:start,b:destination,boundary,pose};
}

function valleyDetails(scene){
 const valve=consolePiece(scene,sites[5],'gate');
 const blossomMaterial=mat(0xef6288,.41);
 const blossoms=[],ditch=[],leaves=[];
 for(let i=0;i<15;i++){
  const x=8.02+i*.40,z=-3.44+Math.sin(i*.36)*.31;
  const y=elevation(x,z);
  box(scene,.48,.09,.68,x,y+.01,z,darkStone);
  for(const side of [-1,1])box(scene,.42,.10,.11,x,y+.088,z+side*.30,lightStone);
  ditch.push(box(scene,.44,.034,.48,x,y+.07,z,blue,false));
 }
 const plugs=siltIds.map((id,i)=>{
  const {x,z}=tasks[id],root=groundGroup(scene,x,z);
  const plug=group(root,0,.13,0);
  if(i===0){
   beam(plug,[-.51,.14,-.31],[.49,-.06,.36],.083,timber);
   beam(plug,[-.32,-.08,.40],[.36,.22,-.35],.067,decking);
   beam(plug,[0,.08,0],[.37,.36,-.06],.041,decking);
  }else{
   box(plug,.36,.20,.81,0,.04,0,timber);
   for(let bar=-2;bar<=2;bar++)box(plug,.43,.115,.046,0,.145,bar*.145,iron);
  }
  return plug;
 });
 for(let i=0;i<6;i++){
  const x=10.1+(i%3)*1.64,z=-4.55-Math.floor(i/3)*1.09;
  const crop=groundGroup(scene,x,z);
  cylinder(crop,.075,.86,0,.41,0,timber,8);
  leaves.push(mesh(crop,new T.DodecahedronGeometry(.48,0),mat(0x9c854f),0,.90,0));
  const branch=group(crop);
  for(let j=0;j<7;j++){
   const a=j*2.39+i;
   ball(branch,Math.cos(a)*.371,.85+.18*Math.sin(j*3.17),Math.sin(a)*.38,.11,blossomMaterial);
  }
  blossoms.push(branch);
 }
 const bankFlowers=Array.from({length:8},(_,i)=>{
  const x=6.72+(i%4)*.46,z=-4.76-Math.floor(i/4)*.50;
  const plant=groundGroup(scene,x,z);
  beam(plant,[0,0,0],[.035,.32,0],.023,mat(0x668a49));
  const petal=group(plant,.035,.32,0);
  for(let j=0;j<5;j++){
   const a=j*tau/5;
   ball(petal,Math.cos(a)*.104,.01,Math.sin(a)*.104,.075,blossomMaterial);
  }
  ball(petal,0,.028,0,.065,amber);
  return petal;
 });
 const chime=groundGroup(scene,sites[6].x,sites[6].z);
 for(const s of [-1,1])beam(chime,[s*.59,0,0],[s*.59,1.88,0],.078,timber);
 beam(chime,[-.77,1.87,0],[.77,1.87,0],.09,decking);
 const bells=Array.from({length:5},(_,i)=>{
  const pipe=group(chime,(i-2)*.216,1.81,0);
  beam(pipe,[0,0,0],[0,-.24,0],.013,timber);
  cylinder(pipe,.060,.29+i*.048,0,-.38-i*.024,0,bronze,9);
  return pipe;
 });
 const blueBell=mat(0x80b7ff,.28,.40),violetBell=mat(0xda82f1,.30,.42);
 const bellColors=[blueBell,violetBell];
 const callLights=bellColors.map((color,i)=>{
  const lamp=new T.MeshBasicMaterial({color:color.color,transparent:true,opacity:.83,toneMapped:false});
  return mesh(chime,new T.OctahedronGeometry(.17,0),lamp,i===0?-.38:.38,2.06,0,false);
 });
 const echoBells=bellIds.map((id,i)=>{
  const {x,z}=tasks[id],root=groundGroup(scene,x,z);
  for(const side of [-1,1])beam(root,[side*.38,0,0],[side*.38,1.41,0],.060,timber);
  beam(root,[-.48,1.41,0],[.48,1.41,0],.056,timber);
  const swing=group(root,0,1.40,0);
  beam(swing,[0,0,0],[0,-.29,0],.018,bronze);
  const cup=mesh(swing,new T.CylinderGeometry(.11,.24,.33,14,1,true),bellColors[i],0,-.43,0);
  cup.material.side=T.DoubleSide;
  torus(swing,.225,.028,0,-.582,0,bronze).rotation.x=Math.PI/2;
  ball(swing,0,-.61,0,.056,bronze);
  return swing;
 });
 const memory=relics.map((_,i)=>{
  const stand=group(scene);
  cylinder(stand,.27,.21,0,.105,0,darkStone,10);
  const key=group(stand,0,.57,0);
  const metal=i===0?blossomMaterial:mat(0xb57fff,.30,.36);
  torus(key,.21,.041,0,0,0,bronze);
  mesh(key,new T.OctahedronGeometry(.15,0),metal);
  const halo=torus(stand,.41,.022,0,.063,0,i===0?amber:jade);
  halo.rotation.x=-Math.PI/2;
  return {stand,key};
 });
 const z=bridgeZ.floats,cx=riverX(z),surface=waterLevel(z)+.85;
 const stones=Array.from({length:8},(_,i)=>{
  const deck=group(scene,cx+(i-3.5)*.784,surface-.115,z);
  box(deck,.78,.23,2.07,0,0,0,i%2?lightStone:darkStone);
  for(const side of [-1,1])box(deck,.81,.27,.105,0,.23,side*.98,bronze);
  return deck;
 });
 return {valve,ditch,plugs,blossoms,leaves,bankFlowers,bells,echoBells,callLights,memory,stones,surface};
}
function journalProps(scene,collision){
 const at=(id,hx,hz,h)=>{
  const {x,z}=tasks[id],root=groundGroup(scene,x,z);
  collision.add(x,z,hx,hz,root.position.y-.07,root.position.y+h);
  return root;
 };
 const letter=at(ids.letter,.44,.33,1.42);
 cylinder(letter,.10,.92,0,.44,0,timber,8);
 box(letter,.82,.49,.65,0,1.03,0,decking);
 box(letter,.59,.057,.04,0,1.13,.34,darkStone);
 const flag=group(letter,.46,1.01,0);
 box(flag,.048,.36,.04,0,.18,0,iron);box(flag,.039,.15,.23,0,.34,.075,coral);

 const lock=at(ids.latch,.46,.40,1.24);
 cylinder(lock,.47,.20,0,.10,0,stone,10);
 box(lock,.60,.72,.59,0,.45,0,darkStone);
 const pawl=group(lock,0,.82,0);
 box(pawl,.15,.51,.13,0,.23,0,bronze);ball(pawl,0,.51,0,.105,amber);
 torus(lock,.16,.034,0,.57,.32,bronze);
 const lockLamp=ball(lock,.26,.84,.23,.085,coral);

 const gauge=at(ids.survey,.36,.32,1.61);
 box(gauge,.18,1.51,.15,0,.74,0,timber);
 box(gauge,.61,.93,.15,0,1.09,.075,iron);
 const scaleLights=[0,1,2,3].map(i=>box(gauge,.39,.057,.04,0,.80+i*.195,.173,darkStone));
 const dial=ball(gauge,.22,1.53,.12,.08,blue);

 const crate=at(ids.gear,.58,.44,.63);
 box(crate,1.1,.46,.78,0,.22,0,decking);
 const lid=group(crate,0,.44,-.36);
 box(lid,1.17,.092,.83,0,0,.41,timber);
 const gear=torus(crate,.18,.062,0,.33,0,bronze);
 gear.rotation.x=-Math.PI/2;

 const birdHouse=at(ids.bird,.52,.45,1.35);
 box(birdHouse,.98,.22,.85,0,.14,0,stone);
 box(birdHouse,.73,.44,.61,0,.45,0,timber);
 const bird=group(birdHouse,0,.83,.04);
 ball(bird,0,0,0,.20,bronze);ball(bird,0,.20,.15,.135,amber);
 const bill=mesh(bird,new T.ConeGeometry(.057,.16,6),coral,0,.18,.29);bill.rotation.x=Math.PI/2;
 const wings=[-1,1].map(side=>box(bird,.18,.054,.21,side*.17,.04,-.02,decking));

 const observatory=at(ids.scope,.45,.44,1.75);
 cylinder(observatory,.40,.20,0,.09,0,stone,8);
 cylinder(observatory,.11,.94,0,.56,0,iron,8);
 const telescope=group(observatory,0,1.25,0);telescope.rotation.z=.39;
 const barrel=cylinder(telescope,.15,.88,0,0,0,bronze);barrel.rotation.z=Math.PI/2;
 const lens=ball(telescope,.44,0,0,.148,blue);
 const star=mesh(observatory,new T.OctahedronGeometry(.22,0),amber,.7,1.75,.02,false);
 return {flag,pawl,lockLamp,scaleLights,dial,lid,gear,bird,birdHouse,wings,telescope,lens,star};
}

function background(scene){
 const sky=mesh(scene,new T.SphereGeometry(96,36,21),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;void main(){
   vec3 d=normalize(dir);float s=smoothstep(-.12,.67,d.y);
   vec3 c=mix(vec3(.94,.85,.62),vec3(.23,.62,.82),s);
   float cloud=sin(d.x*15.+sin(d.z*21.))*sin(d.z*8.+d.y*29.);
   c=mix(c,vec3(.98,.93,.8),smoothstep(.48,.84,cloud)*smoothstep(.02,.21,d.y)*.42);
   float sun=pow(max(dot(d,normalize(vec3(-.65,.48,-.37))),0.),43.);
   gl_FragColor=vec4(c+vec3(.27,.17,.05)*sun,1.);
   #include <colorspace_fragment>
  }`
 }),0,0,0,false);
 sky.renderOrder=-20;
 const hills=[mat(0x6da191),mat(0x8fa9a0),mat(0x598b82),mat(0xb0bf9a)];
 const stones=new T.IcosahedronGeometry(1,2);
 for(let i=0;i<23;i++){
  const a=i*tau/23;
  const radius=40+(i%4)*3.2;
  const rock=mesh(scene,stones,hills[i%4],Math.cos(a)*radius,-3+Math.sin(i*1.3),Math.sin(a)*radius,false);
  rock.scale.set(9+i%5,8+4*Math.pow(Math.sin(i*2.7),2),10+i%6);
  rock.rotation.y=i*1.71;
 }
}

function scenery(scene,collision){
 const houses=[
  [-7.4,-7.65,1.15,.18,true],[-15.6,-17.4,1,.42,false],[10.9,-11.9,.9,-.38,false],
  [14.4,-8.9,.77,-.65,false],[11.85,8.0,.85,-.48,false],[17.1,3.4,.87,-.64,false],[-14.7,5.8,.78,.28,false]
 ];
 houses.forEach(spec=>{
  const [x,z,scale,,tall]=spec;
  const home=cottage(scene,...spec);
  const angle=spec[3],base=home.position.y;
  const w=(tall?1.60:1.80)*scale,d=(tall?1.55:1.47)*scale;
  collision.add(x,z,w,d,base-.15,base+(tall?3.99:2.66)*scale,angle);
  collision.add(x,z,w+.22*scale,d+.19*scale,base+(tall?3.54:2.22)*scale,base+(tall?5.16:3.92)*scale,angle,false);
  collision.add(x+Math.sin(angle)*(d+.21),z+Math.cos(angle)*(d+.21),.42*scale,.32*scale,base-.05,base+.31*scale,angle);
 });
 for(const [x,z,angle] of [[9.9,4.3,.35],[9.3,-3,-.22],[-8.9,2.3,.45],[-9,-14,-.48],[11.5,-16,.15]]){
  const g=groundGroup(scene,x,z);g.rotation.y=angle;
  for(let i=0;i<9;i++)box(g,.45,.22,.38,i*.42-1.6,.09+(i%2)*.02,0,i%3?stone:lightStone);
  for(let i=0;i<4;i++)box(g,.46,.17,.35,i*.88-1.4,.27,0,stone);
  collision.add(x,z,1.90,.20,g.position.y-.25,g.position.y+.49,angle);
 }
 for(const [x,z] of [[5,10],[7,-1],[5,-10],[-5,6],[-7,-4],[-9,-14],[5,-21]]){
  const g=groundGroup(scene,x,z);
  cylinder(g,.09,1.36,0,.68,0,timber,8);
  box(g,.39,.07,.27,0,1.35,0,iron);
  box(g,.23,.22,.19,0,1.21,0,amber);
  box(g,.32,.055,.24,0,1.06,0,bronze);
  collision.add(x,z,.12,.12,g.position.y,g.position.y+1.12);
  collision.add(x,z,.20,.16,g.position.y+1.03,g.position.y+1.42);
 }
 for(const [x,z] of [[-7.2,-8.8],[12,7],[14,-10.4],[-12.3,-18.6]]){
  const g=groundGroup(scene,x,z);g.rotation.y=z*.7;
  const body=cylinder(g,.27,.56,0,.28,0,decking,11);body.scale.x*=1.1;
  for(const y of [.095,.44])cylinder(g,.288,.055,0,y,0,iron,11);
  box(g,.44,.44,.41,.52,.20,.2,decking);
  box(g,.46,.048,.43,.52,.42,.2,timber);
  collision.add(x,z,.30,.30,g.position.y-.06,g.position.y+.6);
  collision.add(x+.52*Math.cos(g.rotation.y)+.2*Math.sin(g.rotation.y),z-.52*Math.sin(g.rotation.y)+.2*Math.cos(g.rotation.y),
   .23,.22,g.position.y-.06,g.position.y+.45,g.rotation.y);
 }
}

const propNames=['tree_oak','tree_oak_fall','tree_pineDefaultA','tree_pineRoundA','rock_largeA','rock_largeD','flower_yellowA','flower_purpleA','grass_large','grass_leafs'];
const lot=[
 [-18,13,0,3.7],[-15,10,2,3.3],[-18,-1,0,3.3],[-20,-9,2,3.9],[-17,-13,1,3.5],[-21,-20,3,4.3],
 [-9,16,0,3.9],[-6,11,1,2.8],[-9.7,8.7,0,3.6],[-10,1,1,3.1],[-9,-11,0,3.4],[-6.7,-18,2,3.35],
 [5.1,17,1,3.4],[15.9,13,0,4],[18.5,9,2,3.7],[21,3,0,4.2],[17.7,-1.6,2,3.4],[18,-13,1,4.2],
 [16.5,-19,3,4.1],[19.3,-22,2,4.26],[10,-18.5,1,2.9],[11,-22,2,3.8],[5.1,-23,3,3.55],
 [9.85,3.7,1,3.8],[3.84,1.65,0,3.30],[8.66,-7.52,0,3.9],[-4.55,-10.4,1,3.2],[-5.4,3.2,3,3.45]
];
function scatter(scene,library,collision){
 const batches=library.map(()=>[]);
 const transform=new T.Object3D();
 function put(i,x,z,height,turn){
  const sample=library[i];if(!sample)return;
  const {bounds}=sample;
  const scale=height/Math.max(.05,bounds.max.y-bounds.min.y);
  transform.scale.setScalar(scale);
  transform.rotation.y=turn;
  transform.position.set(x,elevation(x,z)-bounds.min.y*scale,z);
  transform.updateMatrix();
  batches[i].push(transform.matrix.clone());
  const y=elevation(x,z);
  if(i<4){
   const trunkR=height*(i===2?.081:.112),crownStart=y+height*(i>=2?.44:.51);
   collision.add(x,z,trunkR,trunkR,y-.12,crownStart+.04);
   collision.add(x,z,(bounds.max.x-bounds.min.x)*scale*.50,(bounds.max.z-bounds.min.z)*scale*.50,
    crownStart,y+height,turn,crownStart-y<1.56);
  }else if(i<6){
   const halfX=(bounds.max.x-bounds.min.x)*scale*.50;
   const halfZ=(bounds.max.z-bounds.min.z)*scale*.50;
   const cx=(bounds.max.x+bounds.min.x)*scale*.5,cz=(bounds.max.z+bounds.min.z)*scale*.5;
   collision.add(x+cx*Math.cos(turn)+cz*Math.sin(turn),z-cx*Math.sin(turn)+cz*Math.cos(turn),halfX,halfZ,y-.13,y+height,turn);
  }
 }
 lot.forEach(([x,z,i,h],j)=>{put(i,x,z,h,j*1.7);put(4+j%2,x+.85,z-1.12,.58+j%3*.19,j*.52);});
 for(let i=0;i<38;i++){
  const z=-25+i*1.23+.22*Math.sin(i*6.37);
  if(Math.abs(z-6)<1.8||Math.abs(z+20)<1.8)continue;
  for(const side of [-1,1]){
   const x=riverX(z)+side*(halfRiver(z)+.43+.31*Math.sin(i*2.46+side));
   put(4+i%2,x,z,.25+.18*(.5+.5*Math.sin(i*1.6+side)),i*1.72);
  }
 }
 pathCurves.forEach((curve,i)=>{
  curve.getSpacedPoints(23).forEach((p,j)=>{
   const ahead=curve.getTangent(j/23);
   for(const s of [-1,1]){
    const gap=1.03+.35*Math.sin(j*12.8+i);
    const x=p.x+s*ahead.z*gap,z=p.z-s*ahead.x*gap;
    if(Math.abs(x-riverX(z))<halfRiver(z)+.48)continue;
    const kind=6+(j+i+s+4)%4;
    put(kind,x,z,.17+.15*(.5+.5*Math.sin(j*4.69+i)),j*1.51);
   }
  });
 });
 const matrix=new T.Matrix4();
 for(let i=0;i<library.length;i++){
  const sample=library[i],copies=batches[i];
  if(!sample||!copies.length)continue;
  sample.model.updateMatrixWorld(true);
  sample.model.traverse(node=>{
   if(!node.isMesh)return;
   const batch=new T.InstancedMesh(node.geometry,node.material,copies.length);
   for(let j=0;j<copies.length;j++){
    matrix.multiplyMatrices(copies[j],node.matrixWorld);
    batch.setMatrixAt(j,matrix);
   }
   batch.castShadow=i<6;
   batch.receiveShadow=true;
   batch.computeBoundingSphere();
   scene.add(batch);
  });
 }
}

function customPlayer(root){
 const body=group(root);
 const enamel=mat(0xffcd80,.30,.25), joints=mat(0x2c635b,.46,.5);
 const bodyPart=mesh(body,new T.SphereGeometry(.43,21,14),enamel,0,.79,0);
 bodyPart.scale.set(1,.83,.88);
 const head=mesh(body,new T.SphereGeometry(.35,20,13),enamel,0,1.25,.075);
 head.scale.set(1,.77,.82);
 const face=box(body,.43,.21,.12,0,1.23,.32,iron);
 face.rotation.x=-.08;
 for(const x of [-.11,.11])ball(body,x,1.25,.394,.041,blue);
 beam(body,[0,1.42,.03],[0,1.60,.04],.04,joints);
 ball(body,0,1.62,.04,.065,amber);
 const backpack=box(body,.47,.47,.19,0,.92,-.39,iron);
 backpack.rotation.x=-.10;
 box(body,.31,.27,.05,0,.91,-.51,bronze);
 const legs=[group(body,-.18,.42,0),group(body,.18,.42,0)];
 const arms=[group(body,-.39,.93,0),group(body,.39,.93,0)];
 for(const leg of legs){
  cylinder(leg,.095,.33,0,-.16,0,joints,11);
  const boot=mesh(leg,sphere,enamel,0,-.33,.067);boot.scale.set(.134,.096,.194);
 }
 for(const arm of arms){
  ball(arm,0,0,0,.11,joints);
  cylinder(arm,.073,.22,0,-.13,0,enamel,10);
  ball(arm,0,-.27,0,.091,enamel);
 }
 return {body,legs,arms};
}

export function createWorld(renderer){
 const scene=new T.Scene();
 scene.fog=new T.FogExp2(0xb9cfac,.018);
 const pmrem=new T.PMREMGenerator(renderer);
 const room=new RoomEnvironment();
 const environment=pmrem.fromScene(room,.055);
 scene.environment=environment.texture;
 scene.environmentIntensity=.43;
 room.dispose();pmrem.dispose();
 background(scene);
 scene.add(new T.HemisphereLight(0xfff3d4,0x4e8f88,2.12));
 const sun=new T.DirectionalLight(0xffe0a2,2.65);
 sun.position.set(-17,27,11);sun.target.position.set(1,0,-4);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-25,right:25,top:27,bottom:-27,near:2,far:77});
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.028;sun.shadow.bias=-.00026;
 scene.add(sun,sun.target);
 const collision=createCollision();
 const ground=terrain(scene),flow=water(scene);
 scenery(scene,collision);
 const hinges=bridge(scene),wheel=millWheel(scene),landmark=tower(scene);
 const ramps=bridgeRamps(scene);
 const deckTargets=crossings.map(({z,span,deck,height})=>{
  const surface=new T.Mesh(new T.PlaneGeometry(span*2,deck*2).rotateX(-Math.PI/2));
  surface.position.set(riverX(z),waterLevel(z)+height,z);
  surface.updateMatrixWorld(true);
  return surface;
 });
 const ride=hillsideLift(scene,collision);
 const panels=sites.slice(0,4).map(site=>consolePiece(scene,site,site.key));
 const props=journalProps(scene,collision);
 collision.add(wheel.position.x,wheel.position.z,.38,1.72,wheel.position.y-1.74,wheel.position.y+1.75);
 for(const site of [...sites.slice(0,4),sites[5]]){
  const {x,z}=site,y=elevation(x,z);collision.add(x,z,.41,.40,y,y+1.26);
 }
 const towerX=landmark.g.position.x,towerZ=landmark.g.position.z,towerY=landmark.g.position.y;
 for(const dx of [-.93,.93])for(const dz of [-.93,.93])collision.add(towerX+dx,towerZ+dz,.17,.17,towerY-.3,towerY+3.35);
 collision.add(towerX,towerZ,1.28,1.28,towerY+3.24,towerY+5.53,0,false);
 const floatRails=[];
 for(const [z,width,deckY,half] of [[bridgeZ.stone,3.22,1.45,1.18],[bridgeZ.draw,2.94,1.1,1.08],[bridgeZ.floats,3.12,.85,1.00]]){
  const y=waterLevel(z)+deckY;
  for(const side of [-1,1]){
   if(z===bridgeZ.floats)floatRails.push(collision.bodies.length);
   collision.add(riverX(z),z+side*half,width,.087,y-.085,y+.56,0,z!==bridgeZ.floats);
  }
 }
 for(const x of [-2.99,2.99])for(const z of [-1.23,1.23]){
  const y=waterLevel(bridgeZ.draw)+1.1;
  collision.add(riverX(bridgeZ.draw)+x,bridgeZ.draw+z,.12,.13,y-.12,y+1.83);
 }
 const details=valleyDetails(scene);
 const stands=details.memory.map(()=>{
  const id=collision.bodies.length;
  collision.add(0,0,.19,.19,-20,-19,0,false);
  return collision.bodies[id];
 });
 for(let i=0;i<6;i++){
  const x=10.1+(i%3)*1.64,z=-4.55-Math.floor(i/3)*1.09,y=elevation(x,z);
  collision.add(x,z,.12,.12,y,y+1.06);
 }
 for(const side of [-1,1]){
  const x=sites[6].x+side*.59,z=sites[6].z,y=elevation(sites[6].x,z);
  collision.add(x,z,.10,.10,y,y+1.90);
 }
 for(const id of bellIds){
  const {x,z}=tasks[id],y=elevation(x,z);
  for(const side of [-1,1])collision.add(x+side*.38,z,.072,.075,y,y+1.44);
 }
 const gate=group(scene,riverX(-15.95),waterLevel(-15.95),-15.95);
 for(const s of [-1,1]){
  box(gate,.48,2.00,.56,s*1.7,.65,0,lightStone);
  box(gate,.64,.12,.72,s*1.7,1.73,0,stone);
  collision.add(gate.position.x+s*1.7,gate.position.z,.33,.36,gate.position.y-.4,gate.position.y+1.84);
 }
 box(gate,3.60,.16,.26,0,1.62,0,timber);
 const dam=box(gate,2.91,1.18,.18,0,.55,0,decking);
 for(let i=-2;i<=2;i++)box(gate,.046,1.18,.11,i*.48,.55,.13,iron).name='gateSlat';
 const player=group(scene);
 const fallback=customPlayer(player);
 let model=null,mixer=null,idle=null,walk=null,runPhase=0;
 const soleMeshes=[],samplePoint=new T.Vector3();
 const footData=[];
 const gltf=new GLTFLoader();
 const assets=Promise.allSettled(propNames.map(name=>gltf.loadAsync('./assets/'+name+'.glb').then(({scene:prop})=>{
  prop.traverse(item=>{if(item.isMesh){item.castShadow=true;item.receiveShadow=true;}});
  return {model:prop,bounds:new T.Box3().setFromObject(prop)};
 }))).then(results=>scatter(scene,results.map(r=>r.status==='fulfilled'?r.value:null),collision));
 const character=gltf.loadAsync('./assets/robot.glb').then(({scene:obj,animations})=>{
  obj.updateMatrixWorld(true);
  const bbox=new T.Box3().setFromObject(obj);
  if(bbox.isEmpty()||bbox.max.y-bbox.min.y<.01)return;
  const wrapper=group(player);
  const scale=1.58/(bbox.max.y-bbox.min.y);
  obj.scale.setScalar(scale);
  obj.position.set(-(bbox.min.x+bbox.max.x)*scale*.5,-bbox.min.y*scale,-(bbox.min.z+bbox.max.z)*scale*.5);
  wrapper.add(obj);
  obj.traverse(node=>{
   if(!node.isMesh)return;
   node.castShadow=true;node.receiveShadow=true;
   if(!/^Foot[_.]?[LR](?:_|$)/i.test(node.name))return;
   node.geometry.computeBoundingBox();
   const {min,max}=node.geometry.boundingBox;
   soleMeshes.push(node);footData.push([min,max]);
  });
  model=wrapper;fallback.body.visible=false;
  const pick=names=>animations.find(clip=>names.test(clip.name));
  if(animations.length){
   mixer=new T.AnimationMixer(obj);
   if(pick(/idle|stand/i))idle=mixer.clipAction(pick(/idle|stand/i)).play();
   const movementClip=pick(/walking/i)||pick(/walk|run/i);
   if(movementClip)walk=mixer.clipAction(movementClip).play();
   if(walk)walk.setEffectiveWeight(0);
  }
 }).catch(()=>{});
 const particles=new T.BufferGeometry();
 const flecks=new Float32Array(480);
 particles.setAttribute('position',new T.BufferAttribute(flecks,3));
 const dust=new T.Points(particles,new T.PointsMaterial({color:0xffeba7,size:.073,transparent:true,opacity:.67,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(dust);
 const effects=Array.from({length:9},()=>{
  const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false});
  const ring=mesh(scene,new T.TorusGeometry(.46,.023,8,28),material,0,0,0,false);
  ring.rotation.x=-Math.PI/2;ring.visible=false;
  return {ring,age:2,strong:false};
 });
 const arrow=new T.Shape();
 arrow.moveTo(-.28,-.12);arrow.lineTo(0,.24);arrow.lineTo(.28,-.12);
 arrow.lineTo(.15,-.16);arrow.lineTo(0,.012);arrow.lineTo(-.15,-.16);arrow.closePath();
 const arrowFace=new T.ShapeGeometry(arrow).rotateX(-Math.PI/2);
 function makeTrail(color,count){
  const tint=new T.MeshBasicMaterial({color,transparent:true,opacity:.94,depthWrite:false,toneMapped:false});
  const edge=new T.MeshBasicMaterial({color:0x25453e,transparent:true,opacity:.90,depthWrite:false});
  return Array.from({length:count},()=>{
   const root=group(scene);
   mesh(root,arrowFace,edge,0,0,0,false).scale.setScalar(1.22);
   mesh(root,arrowFace,tint,0,.014,0,false).renderOrder=1;
   root.visible=false;
   return root;
  });
 }
 const guideLights=makeTrail(0xffd777,12);
 const sideLights=[makeTrail(0xffa8a1,8),makeTrail(0xda9cff,8)];
 const alternateEcho=makeTrail(0xda9cff,8);
 const glints=[ids.letter,ids.latch,ids.survey,ids.gear,ids.orchard,ids.chimes,...siltIds,...bellIds,ids.bird,ids.scope].map(id=>{
  const {x,z,color}=tasks[id];
  const lamp=mesh(scene,new T.OctahedronGeometry(.12,0),new T.MeshBasicMaterial({color,toneMapped:false}),x,0,z,false);
  lamp.visible=false;
  return {id,lamp};
 });
 const signalMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false});
 const signalLights=Array.from({length:21},()=>mesh(scene,sphere,signalMaterial,0,0,0,false));
 const energy=new T.PointLight(0xffffff,0,9,2);
 scene.add(energy);
 let signal=null;
 let deck=1,opening=0,spin=0,floatRise=0,bloom=0,ditchFill=0,nextEffect=0;
 function ping(x,z,color,strong=false){
  const effect=effects[nextEffect++%effects.length];
  effect.age=0;effect.strong=strong;effect.ring.visible=true;
  effect.ring.position.set(x,elevation(x,z)+.15,z);
  effect.ring.material.color.set(color);
 }
 function reset(){
  deck=1;opening=0;spin=0;floatRise=0;bloom=0;ditchFill=0;
  panels[1].pointer.rotation.z=0;
  effects.forEach(effect=>{effect.age=2;effect.ring.visible=false;});
  signal=null;guideLights.forEach(light=>{light.visible=false;});
 }
 function impulse(from,to,color){
  signal={from:{x:from.x,z:from.z},to:{x:to.x,z:to.z},age:0,landed:false,color};
  signalMaterial.color.set(color);energy.color.set(color);
 }
 function drawTrail(lights,nodes,floorY,state,isMain){
  const moving=(state.time*1.08)%1;
  let index=1,x=nodes[0]?.x,z=nodes[0]?.z;
  for(let i=0;i<lights.length;i++){
   const lamp=lights[i];lamp.visible=false;
   let span=i===0?(isMain?1.43:.32)+moving*.88:.87;
   while(index<nodes.length){
    const goal=nodes[index],dx=goal.x-x,dz=goal.z-z,gap=Math.hypot(dx,dz);
    if(gap>=span){
     x+=dx*span/gap;z+=dz*span/gap;
     lamp.position.set(x,floorY(x,z)+.114,z);
     lamp.rotation.y=Math.atan2(-dx,-dz);
     const distance=Math.hypot(state.x-x,state.z-z);
     lamp.visible=distance>.54&&distance<(isMain?13:7.4);
     lamp.scale.setScalar((isMain?.77:.65)+.065*Math.sin(state.time*4-i*.65));
     break;
    }
    x=goal.x;z=goal.z;span-=gap;index++;
   }
  }
 }
 function routeLights(state,floorY){
  const play=state.mode==='play';
  drawTrail(guideLights,play&&state.pinned!==null?[state,...state.guideRoute]:[],floorY,state,true);
  const note=bellIds.indexOf(state.localTarget[1]);
  sideLights[1][0].children[1].material.color.setHex(note===0?0x90c4ff:0xda9cff);
  alternateEcho[0].children[1].material.color.setHex(note===0?0xda9cff:0x90c4ff);
  sideLights.forEach((lights,i)=>{
   const route=state.localPaths[i];
   drawTrail(lights,play&&state.pinned!==state.localTarget[i]?route:[],floorY,state,false);
  });
  drawTrail(alternateEcho,play&&!bellIds.includes(state.pinned)?state.echoFork:[],floorY,state,false);
 }
 function renderChanges(dt,time,state){
  const {done,stepValue,targetStep,pulse,finish}=state;
  deck=lerp(deck,done[0]?0:1-state.bridgeHold*.60,Math.min(1,dt*2.7));
  if(done[0]&&deck<.032)deck=0;
  hinges[0].rotation.z=deck*1.10;hinges[1].rotation.z=-deck*1.10;
  for(const hinge of hinges)for(const child of hinge.children)if(child.name==='waterPipe')child.material=finish?blue:iron;
  ramps[1].forEach(ramp=>{ramp.visible=deck===0;});
  ramps[2].forEach(ramp=>{ramp.visible=floatRise>.955;});
  opening=lerp(opening,done[1]?1:state.gateHold*.62,Math.min(1,dt*2.6));
  dam.position.y=.55+opening*1.13;
  gate.children.filter(o=>o.name==='gateSlat').forEach(o=>o.position.y=dam.position.y);
  flow.time.value=time;
  flow.strength.value=lerp(flow.strength.value,done[1]?1:.23+opening*.51,dt*1.25);
  spin=lerp(spin,done[2]?1.43:state.millHits*.13+(state.millImpulse>time?.86:0),dt*3.2);
  wheel.rotateZ(spin*dt);
  panels[0].pointer.rotation.z=-state.bridgeHold*4;
  panels[1].pointer.rotation.z=lerp(panels[1].pointer.rotation.z,-stepValue*tau/4,.18);
  panels[1].notch.rotation.z=-targetStep*tau/4;
  panels[1].notch.visible=state.prep[1]&&!done[1];
  panels[3].pointer.rotation.z=-state.towerHold*tau*.72;
  panels[2].pointer.rotation.z=-pulse*tau;
  for(let i=0;i<panels.length;i++){
   const panel=panels[i];
   const on=done[i]||(i===3&&finish);
   const okay=i===2&&(pulse>.36&&pulse<.65)||i===1&&state.prep[1]&&stepValue%4===targetStep;
   panel.light.material=on||okay?jade:(i===1?blue:amber);
   panel.ring.visible=!on;
   panel.ring.scale.setScalar(1+.13*Math.sin(time*3.5+i));
  }
  const t=finish?1:state.towerHold*.72;
  landmark.glow.visible=finish||done.every(Boolean);
  landmark.lamp.intensity=lerp(landmark.lamp.intensity,t*23,dt*2.4);
  landmark.stream.visible=finish;
  landmark.stream.scale.x=landmark.stream.scale.z=.82+.21*Math.sin(time*9);
  landmark.pool.visible=finish;
  landmark.pool.scale.x=landmark.pool.scale.z=.42+.055*Math.sin(time*3.5);
  props.flag.rotation.z=lerp(props.flag.rotation.z,state.readLetter?-1.23:0,dt*8);
  props.pawl.rotation.x=lerp(props.pawl.rotation.x,state.prep[0]?-1.65:.19,dt*7);
  props.lockLamp.material=state.prep[0]?jade:coral;
  props.scaleLights.forEach((light,i)=>{light.material=state.prep[1]&&i===state.targetStep?blue:darkStone;});
  props.dial.material=state.prep[1]?jade:blue;
  props.lid.rotation.x=lerp(props.lid.rotation.x,state.prep[2]?-1.57:0,dt*6.2);
  props.gear.visible=!state.prep[2];
  const birdStir=Math.max(0,1-Math.hypot(state.x-props.birdHouse.position.x,state.z-props.birdHouse.position.z)/6);
  props.bird.position.y=.83+(state.eggs[0]?.39+Math.sin(time*7)*.21:Math.max(0,Math.sin(time*2.7))**13*.26*birdStir);
  props.bird.rotation.y=state.eggs[0]?time*1.7:0;
  props.wings.forEach((wing,i)=>{wing.rotation.z=state.eggs[0]?Math.sin(time*19)*.72*(i===0?-1:1):0;});
  props.telescope.rotation.y=state.eggs[1]?time*.71:0;
  props.star.visible=state.eggs[1];props.star.rotation.y=time*2.6;
  props.star.position.y=1.75+Math.sin(time*3.2)*.19;
  landmark.honors.forEach((badge,i)=>{
   badge.visible=state.finds[i].collected;
   badge.scale.setScalar(1+.05*Math.sin(time*4.2+i));
  });
  ride.pose(state.liftProgress,ride.lift.position);
  const solid=collision.bodies[ride.boundary];
  solid.x=ride.lift.position.x;solid.z=ride.lift.position.z;
  solid.minY=ride.lift.position.y-.18;solid.maxY=ride.lift.position.y+.65;
  floatRise=lerp(floatRise,state.extras[0]?1:0,Math.min(1,dt*4.2));
  for(const id of floatRails){
   const rail=collision.bodies[id];
   rail.solid=floatRise>.955;
   rail.minY=details.surface-.085-(1-floatRise)*1.34;
   rail.maxY=rail.minY+.645;
  }
  bloom=lerp(bloom,state.extras[0]?1:0,Math.min(1,dt*2));
  details.valve.pointer.rotation.z=-bloom*1.6;
  details.valve.light.material=state.extras[0]?jade:blue;
  details.valve.ring.visible=!state.extras[0];
  details.stones.forEach((stone,i)=>{
   const rise=T.MathUtils.smoothstep(floatRise,.075*i,.42+.075*i);
   stone.position.y=details.surface-.115-(1-rise)*1.34;
  });
  const reach=!state.silt[0]?4:state.silt[1]?details.ditch.length:12;
  ditchFill=Math.min(done[1]?reach:0,ditchFill+dt*9);
  details.ditch.forEach((tile,i)=>{
   tile.visible=i<ditchFill;
   tile.scale.y=.038*(.80+.20*Math.sin(time*7-i*.75));
   tile.scale.x=.44*T.MathUtils.clamp(ditchFill-i,.01,1);
  });
  details.plugs.forEach((plug,i)=>{
   plug.rotation.x=lerp(plug.rotation.x,state.silt[i]?-.78:0,dt*6);
   plug.position.z=lerp(plug.position.z,state.silt[i]?(i===0?.77:-.74):0,dt*6);
   plug.position.y=lerp(plug.position.y,state.silt[i]?-.016:.13,dt*6);
  });
  details.blossoms.forEach((branch,i)=>{
   branch.scale.setScalar(Math.max(.001,bloom));
   branch.rotation.y=Math.sin(time*1.15+i)*.11*bloom;
   details.leaves[i].material.color.setHex(state.extras[0]?0x719d46:0x9c854f);
  });
  details.bankFlowers.forEach((flower,i)=>{
   const open=T.MathUtils.smoothstep(bloom, i*.042,.47+i*.042);
   flower.scale.setScalar(Math.max(.001,open));
   flower.rotation.z=Math.sin(time*2.2+i)*open*.15;
  });
  details.bells.forEach((bell,i)=>{
   const age=Math.max(0,time-state.chimedAt-i*.07);
   bell.rotation.x=(state.extras[1]?.10*Math.sin(time*2+i):0)+Math.sin(age*12)*Math.max(0,1-age*.65)*.68;
  });
  details.callLights.forEach((lamp,i)=>{
   const start=state.bellOrder.indexOf(i)*.47;
   const age=time-state.chimedAt-start;
   const glow=age>=0&&age<.44?Math.sin(Math.PI*age/.44):0;
   lamp.visible=state.bellHeard;
   lamp.rotation.y=time*(i===0?.83:-.83);
   lamp.scale.setScalar(.7+glow*.85);
   lamp.material.opacity=state.extras[1]?.91:.31+glow*.67;
  });
  details.echoBells.forEach((bell,i)=>{
   const age=time-state.bellAt;
   const last=state.bellStrike===i?Math.sin(age*14)*Math.max(0,1-age*.75)*.73:0;
   bell.rotation.z=last+Math.sin(time*2.1+i)*.065;
  });
  glints.forEach(({id,lamp})=>{
   const {x,z}=tasks[id],distance=Math.hypot(x-state.x,z-state.z);
   const i=siltIds.indexOf(id),j=bellIds.indexOf(id),egg=id===ids.bird||id===ids.scope;
   let active=id===ids.orchard&&!state.extras[0]||id===ids.chimes&&!state.extras[1]||id===ids.letter&&!state.readLetter;
   if(id===state.pinned||id===state.near)active=true;
   if(i>=0)active=state.orchardStarted&&!state.silt[i];
   if(j>=0)active=state.bellHeard&&!state.extras[1]&&(state.bellProgress===0||state.bellOrder[state.bellProgress]===j);
   if(egg)active=!state.eggs[id-ids.bird];
   const pulse=Math.sin(time*(egg?3:4)+id*.9);
   lamp.visible=state.mode==='play'&&active&&distance<(egg?6.2:9)&&(!egg||pulse>.42);
   lamp.rotation.y=time*1.4;
   lamp.position.y=elevation(x,z)+(i>=0?.49:egg?1.6:2.13)+pulse*.10;
   lamp.scale.setScalar((egg?.84:1.25)+pulse*.21);
  });
  details.memory.forEach(({stand,key},i)=>{
   const location=state.finds[i];
   stand.visible=state.extras[i]&&!location.collected;
   stand.position.set(location.x,elevation(location.x,location.z),location.z);
   const body=stands[i];
   body.x=location.x;body.z=location.z;
   body.minY=stand.visible?stand.position.y:-20;body.maxY=body.minY+.24;body.solid=stand.visible;
   key.rotation.y=time*1.85+i;
   key.position.y=.64+Math.sin(time*3+i)*.16;
  });
  for(const effect of effects){
   effect.age+=dt;
   effect.ring.visible=effect.age<.95;
   if(!effect.ring.visible)continue;
   effect.ring.scale.setScalar(.7+effect.age*(effect.strong?4.4:2.3));
   effect.ring.material.opacity=(1-effect.age/.95)*(effect.strong?.95:.68);
  }
  if(signal){
   signal.age+=dt;
   if(signal.age>.85&&!signal.landed){
    signal.landed=true;
    ping(signal.to.x,signal.to.z,signal.color,true);
   }
   if(signal.age>1.85)signal=null;
  }
  energy.intensity=0;
  signalLights.forEach((light,i)=>{
   light.visible=!!signal;
   if(!signal)return;
   const f=Math.min(1,signal.age*1.28-i*.042);
   if(f<0){light.visible=false;return;}
   const {from,to}=signal;
   const spread=Math.max(0,signal.age-.80)*.9;
   const x=lerp(from.x,to.x,f)+Math.sin(i*2.4)*spread;
   const z=lerp(from.z,to.z,f)+Math.cos(i*2.4)*spread;
   const y=elevation(x,z)+.73+Math.sin(Math.PI*f)*1.1+Math.sin(i*.8)*spread;
   light.position.set(x,y,z);
   light.scale.setScalar(Math.max(.001, (i===0?.18:.073)*(1-signal.age/2.0)));
   if(i===0){energy.position.copy(light.position);energy.intensity=11*(1-signal.age/1.9);}
  });
  dust.material.opacity=finish?.87:.48;
  for(let i=0;i<flecks.length/3;i++){
   const a=i*2.4,tick=(time*.29+i*.143)%1;
   const px=finish?sites[3].x+Math.sin(a)*tick*(4+i%7):Math.sin(a)*12+i%3;
   const pz=finish?sites[3].z+Math.cos(a)*tick*(3+i%5):Math.cos(a)*14;
   particles.attributes.position.setXYZ(i,px,elevation(px,pz)+.23+tick*(finish?8.5:2.7),pz);
  }
  particles.attributes.position.needsUpdate=true;
 }
 function animatePlayer(dt,amount,floor){
  const weight=Math.min(1,amount*1.6);
  mixer?.update(dt);
  idle?.setEffectiveWeight(1-weight);
  walk?.setEffectiveWeight(weight);
  if(model&&!walk){runPhase+=dt*(3+amount*8);model.position.y=Math.abs(Math.sin(runPhase))*.075*weight;model.rotation.z=Math.sin(runPhase*.5)*.065*weight;}
  if(model&&soleMeshes.length&&floor){
   model.position.y=0;
   player.updateMatrixWorld(true);
   let lift=0;
   for(let i=0;i<soleMeshes.length;i++){
    const [min,max]=footData[i],matrix=soleMeshes[i].matrixWorld;
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
     samplePoint.set(x,y,z).applyMatrix4(matrix);
     lift=Math.max(lift,floor(samplePoint.x,samplePoint.z)-samplePoint.y);
    }
   }
   model.position.y=Math.min(.35,lift);
  }
  if(!fallback.body.visible)return;
  runPhase+=dt*(2+amount*8);
  fallback.body.position.y=Math.abs(Math.sin(runPhase))*.089*weight;
  for(let i=0;i<2;i++){
   fallback.legs[i].rotation.x=Math.sin(runPhase+i*Math.PI)*.53*weight;
   fallback.arms[i].rotation.x=-fallback.legs[i].rotation.x*.65;
  }
 }
 return {scene,ground,collision,player,ride,deckTargets,assets:Promise.all([assets,character]),renderChanges,animatePlayer,routeLights,ping,impulse,reset,
  deckReady:()=>deck===0,floatsReady:()=>floatRise>.955};
}
