import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {bed,low,high,places,gauges,buoys,land,gateX,tideWays,gateIsOpen,lanternApproach,coveRipples,drumPosition,whalePosition,mix,smooth,distance,moored} from './map.js?v=4';

const color=(c)=>new T.Color(c);
const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const pi=Math.PI, tau=pi*2;
const standard=(c,roughness=.76,metalness=.03)=>new T.MeshStandardMaterial({color:c,roughness,metalness});
const lit=(c,n=.70)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:n,roughness:.38});
const stone=standard(0x899091),plaster=standard(0xd0b394),terracotta=standard(0xbe6854,.71),roofTeal=standard(0x41656d,.54,.2);
const wood=standard(0x876c59),brass=standard(0xb88b4a,.34,.55),iron=standard(0x384553,.5,.39);
const ink=standard(0x292e4a,.28,.13),gold=lit(0xffb66d,.69),blue=lit(0x80ffe3,1.03),pink=lit(0xff8982,.76);
const boxG=new T.BoxGeometry(), smallOrb=new T.IcosahedronGeometry(1,1);

function add(parent,x=0,y=0,z=0) {
 const group=new T.Group();group.position.set(x,y,z);parent.add(group);return group;
}
function mesh(parent,g,mat,x=0,y=0,z=0) {
 const m=new T.Mesh(g,mat);m.position.set(x,y,z);parent.add(m);return m;
}
function box(parent,mat,x,y,z,w,h,d) {
 const m=mesh(parent,boxG,mat,x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;return m;
}
function round(parent,mat,x,y,z,r,h,r2=r,n=16) {
 const m=mesh(parent,new T.CylinderGeometry(r2,r,h,n),mat,x,y,z);m.castShadow=m.receiveShadow=true;return m;
}
function ball(parent,mat,x,y,z,r) {
 const m=mesh(parent,smallOrb,mat,x,y,z);m.scale.setScalar(r);return m;
}
function ring(parent,mat,x,y,z,r,thickness=.08) {
 return mesh(parent,new T.TorusGeometry(r,thickness,7,36),mat,x,y,z);
}
function line(parent,mat,a,b,r=.06) {
 const d=b.clone().sub(a), m=round(parent,mat,0,0,0,r,d.length(),r,7);
 m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(vector(0,1,0),d.normalize());return m;
}
function seed(n){
 return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
}
function softTexture(){
 const c=document.createElement('canvas');c.width=c.height=64;
 const cx=c.getContext('2d'),g=cx.createRadialGradient(32,32,0,32,32,32);
 [[0,1],[.17,.75],[.42,.23],[1,0]].forEach(([pos,alpha])=>g.addColorStop(pos,'rgba(255,255,255,'+alpha+')'));
 cx.fillStyle=g;cx.fillRect(0,0,64,64);return new T.CanvasTexture(c);
}
function wallTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),r=seed(447);
 ctx.fillStyle='#e9dec5';ctx.fillRect(0,0,128,128);
 for(let j=0;j<57;j++){
  const x=r()*128,y=r()*128;
  ctx.fillStyle=j%2?'#fff6db3b':'#9d977522';ctx.fillRect(x,y,5+r()*15,2+r()*8);
 }
 for(let y=17;y<128;y+=24){
  ctx.fillStyle='#aca08461';ctx.fillRect(0,y,128,1);ctx.fillStyle='#fff8e183';ctx.fillRect(0,y+1,128,1);
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;return texture;
}
function halo(parent,tex,tint,r,x,y,z){
 const m=new T.SpriteMaterial({map:tex,color:tint,opacity:.64,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const s=new T.Sprite(m);s.scale.set(r,r,1);s.position.set(x,y,z);parent.add(s);return s;
}
function ground(scene){
 const g=new T.PlaneGeometry(118,114,154,150).rotateX(-pi/2), positions=g.attributes.position, colors=[];
 const sand=color(0xe0bc91),soil=color(0x778a80),cliff=color(0x506a77),grass=color(0x6e937e),tint=new T.Color();
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),z=positions.getZ(i),y=bed(x,z);
  const slope=Math.hypot(bed(x+.48,z)-bed(x-.48,z),bed(x,z+.48)-bed(x,z-.48));
  tint.copy(sand).lerp(soil,smooth(.6,4,y)*.75).lerp(cliff,smooth(.6,1.8,slope)*.86).lerp(grass,smooth(2.5,5.8,y)*.76);
  tint.multiplyScalar(.95+.08*Math.sin(x*.65)*Math.sin(z*.68));colors.push(tint.r,tint.g,tint.b);positions.setY(i,y);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const m=mesh(scene,g,new T.MeshStandardMaterial({vertexColors:true,roughness:.93}));m.receiveShadow=true;m.castShadow=true;
}
function sky(scene){
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{fest:{value:0}},
 vertexShader:`
 varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 uniform float fest;varying vec3 d;
 void main(){
 vec3 v=normalize(d);float y=v.y;float sun=dot(v,normalize(vec3(-.54,.21,-.82)));
 vec3 c=mix(vec3(.185,.37,.54),vec3(.90,.58,.45),smoothstep(-.18,.13,y));
 c=mix(c,vec3(.25,.40,.61),smoothstep(.12,.57,y));
 c+=vec3(.54,.30,.17)*pow(max(sun,0.),27.);
 c=mix(c,vec3(1.0,.80,.54),smoothstep(.9981,.9995,sun));
 float clouds=smoothstep(.17,.57,sin(v.x*29.+y*94.)*.49+cos(v.x*16.-y*125.)*.45);
 c=mix(c,c*1.16+vec3(.14,.025,.015),clouds*smoothstep(.04,.14,y)*(1.-smoothstep(.18,.48,y))*.31);
 c=mix(c,c*.84+vec3(.21,.15,.08),fest*.46);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const dome=mesh(scene,new T.SphereGeometry(370,30,18),material);
 dome.frustumCulled=false;dome.renderOrder=-12;
 return dome;
}
function water(scene){
 const size=256, heights=new Uint8Array(size*size);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=(i+.5)*120/size-60,z=(j+.5)*120/size-60;
  heights[j*size+i]=Math.round((bed(x,z)+4)/14*255);
 }
 const map=new T.DataTexture(heights,size,size,T.RedFormat);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const m=new T.ShaderMaterial({uniforms:{terrain:{value:map},time:{value:0},level:{value:low},player:{value:new T.Vector2()},heading:{value:0},speed:{value:0},fest:{value:0}},
 vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`
 varying vec3 p;
 uniform sampler2D terrain;
 uniform float time,level,heading,speed,fest;
 uniform vec2 player;
 void main(){
 vec2 q=p.xz, uv=q/120.+.5;
 float sampleBed=texture2D(terrain,uv).r*14.-4.;
 float depth=(max(abs(q.x),abs(q.y))>59.)?15.:level-sampleBed;
 vec2 wave=vec2(sin(q.x*.82+q.y*.32+sin(q.y*.43)*1.34-time*1.45),
  cos(q.y*.91-q.x*.23+sin(q.x*.62)*1.25+time*.91));
 float ripple=sin(q.x*.61+q.y*.70+wave.y*.68-time*1.81)+.43*cos(q.y*1.63+q.x*.34+time*1.2)+.22*sin(q.x*2.13+q.y*1.47-time);
 vec3 normal=normalize(vec3(wave.x*.046+ripple*.007,1.,wave.y*.065));
 vec3 eye=normalize(cameraPosition-p);
 float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),2.4);
 vec3 shallow=vec3(.085,.50,.39), deep=vec3(.018,.119,.186);
 vec3 c=mix(shallow,deep,smoothstep(.14,4.85,depth));
 float bottom=pow(abs(sin(q.x*1.95+sin(q.y*.93+time*.62))+sin(q.y*1.6+cos(q.x*1.2-time*.95)))*.50,7.);
 c+=vec3(.20,.37,.31)*bottom*(1.-smoothstep(.1,3.8,depth))*.44;
 vec3 sun=normalize(vec3(-.54,.26,-.82));
 float gloss=pow(max(0.,dot(reflect(-sun,normal),eye)),54.);
 c=mix(c,vec3(.33,.40,.57),fresnel*.40);
 c+=vec3(.37,.20,.12)*gloss*.38;
 float shore=(1.-smoothstep(.08,.56,abs(depth-.18+ripple*.069)))*smoothstep(.02,.26,depth);
 c+=vec3(.48,.49,.39)*shore*(.32+.14*ripple);
 vec2 delta=q-player;
 vec2 forward=vec2(sin(heading),-cos(heading));
 float behind=-dot(delta,forward),side=abs(dot(delta,vec2(forward.y,-forward.x)));
 float spread=side-(.61+behind*.22),crest=sin(behind*4.2-time*7.8+side*4.8);
 float wake=(1.-smoothstep(.12,.53,abs(spread)))*smoothstep(1.1,2.2,behind)*(1.-smoothstep(5.,13.,behind));
 c=mix(c,vec3(.71,.89,.86),wake*speed*(.57+.28*crest));
 c+=vec3(.20,.34,.38)*pow(max(0.,ripple*.55),7.)*.38;
 float lines=pow(.5+.5*sin(q.x*2.11+q.y*1.34+wave.x*.62+time*.78),8.);
 c+=vec3(.04,.065,.075)*lines*smoothstep(.05,.90,wave.y);
 c=mix(c,c*vec3(1.17,1.07,1.02),fest*.6);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const plane=mesh(scene,new T.PlaneGeometry(550,550).rotateX(-pi/2),m);
 return plane;
}
function house(parent,x,y,z,w,h,d,roofMat=terracotta,facade=plaster){
 const g=add(parent,x,y,z);
 box(g,facade,0,h*.50,0,w,h,d);box(g,stone,0,.17,0,w+.18,.34,d+.18);
 const ridge=h+w*.37;
 const roofGeo=new T.BufferGeometry();
 const a=w*.56,b=d*.56;
 roofGeo.setAttribute('position',new T.Float32BufferAttribute([
  -a,h,-b,0,ridge,-b,0,ridge,b,-a,h,-b,0,ridge,b,-a,h,b,
  0,ridge,-b,a,h,-b,a,h,b,0,ridge,-b,a,h,b,0,ridge,b,
  -a,h,b,0,ridge,b,a,h,b,a,h,-b,0,ridge,-b,-a,h,-b],3));roofGeo.computeVertexNormals();
 const roof=mesh(g,roofGeo,roofMat);roof.material.side=T.DoubleSide;roof.castShadow=true;
 const ribs=roofMat===roofTeal?iron:wood;
 for(const direction of [-1,1]){
  line(g,ribs,vector(0,ridge+.04,-b),vector(direction*a,h+.04,-b),.055);
  line(g,ribs,vector(0,ridge+.04,b),vector(direction*a,h+.04,b),.055);
 }
 line(g,ribs,vector(0,ridge+.045,-b),vector(0,ridge+.045,b),.070);
 box(g,facade,0,h*.77,d*.515,w+.08,.10,.18);
 box(g,roofMat,.29*w,h+.61,-.23*d,.47,1.6,.52);
 const windowY=h*.61;
 for(const tx of [-.27,.27]){
  box(g,wood,tx*w,windowY,d*.51,w*.21,h*.39,.11);
  box(g,gold,tx*w,windowY,d*.51+.075,w*.147,h*.28,.048);
  box(g,wood,tx*w,windowY,d*.51+.12,w*.16,.045,.03);
 }
 box(g,wood,0,h*.19,d*.507,w*.20,h*.38,.14);
 return g;
}
function tideGlyph(index){
 const c=document.createElement('canvas');c.width=192;c.height=104;
 const ctx=c.getContext('2d'),up=index===1,tip=up?17:81,shoulders=up?43:55;
 ctx.strokeStyle=tideWays[index].color;ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(59,up?83:20);ctx.lineTo(59,tip);ctx.moveTo(34,shoulders);ctx.lineTo(59,tip);ctx.lineTo(84,shoulders);ctx.stroke();
 ctx.lineWidth=6;
 for(let y=42;y<=67;y+=23){
  ctx.beginPath();ctx.moveTo(112,y);ctx.bezierCurveTo(123,y-10,133,y-10,144,y);ctx.bezierCurveTo(153,y+10,164,y+10,175,y);ctx.stroke();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false});
}
function tideBadge(parent,material,x,y,z,width){
 const sign=add(parent,x,y,z);sign.rotation.y=z<0?pi:0;
 box(sign,iron,0,0,0,width,width*.54,.15);
 box(sign,brass,0,-width*.275,0,width,.064,.17);
 const face=new T.PlaneGeometry(width*.87,width*.47);
 mesh(sign,face,material,0,0,.083);
 mesh(sign,face,material,0,0,-.083).rotation.y=pi;
}
function surfaceArrow(parent,tint,width){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([
  -1,0,.35,0,0,-.70,0,0,-.33,-1,0,.35,0,0,-.33,-1,0,.70,
   1,0,.35,0,0,-.70,0,0,-.33,1,0,.35,0,0,-.33,1,0,.70
 ],3));
 const m=mesh(parent,g,new T.MeshBasicMaterial({color:tint,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
 m.scale.setScalar(width);return m;
}

export async function createScene(renderer) {
 const r=seed(44172),scene=new T.Scene(),tex=softTexture();
 plaster.map=wallTexture();stone.map=plaster.map;
 scene.fog=new T.FogExp2(0xa5b1be,.0078);
 const sun=new T.DirectionalLight(0xffd0a4,3.0),ambient=new T.HemisphereLight(0xffe9d6,0x477895,1.84);
 const rim=new T.DirectionalLight(0xa8e2ff,1.05);rim.position.set(42,17,26);
 sun.position.set(-33,47,-29);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:2,far:130});
 sun.shadow.normalBias=.12;sun.shadow.bias=-.00021;
 scene.add(sun,sun.target,ambient,rim);
 const dome=sky(scene),sea=water(scene);ground(scene);
 const loader=new GLTFLoader(),cache=new Map(),pending=[];
 function asset(parent,pack,name,x,y,z,scale=1,angle=0){
  const root=add(parent,x,y,z);root.scale.setScalar(scale);root.rotation.y=angle;
  const url='./assets/'+pack+'/'+name+'.glb';
  if(!cache.has(url))cache.set(url,loader.loadAsync(url));
  pending.push(cache.get(url).then(({scene:loaded})=>{
   const instance=loaded.clone(true);
   instance.traverse(m=>{
    if(!m.isMesh)return;
    m.castShadow=true;m.receiveShadow=true;
    if(name==='boat-tug-b'){
     m.material=m.material.clone();m.material.roughness=.31;m.material.metalness=.16;
     m.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec3 paint=diffuseColor.rgb;
       float green=smoothstep(.035,.17,paint.g-paint.r)*(1.-smoothstep(.0,.20,paint.b-paint.g));
       float shade=.40+paint.g*.84;
       diffuseColor.rgb=mix(paint,vec3(.78,.187,.040)*shade,green);
      `);
     };
    }
   });
   root.add(instance);
  }));
  return root;
 }
 const pirate=(parent,name,x,y,z,s,a)=>asset(parent,'pirate',name,x,y,z,s,a);
 const craft=(parent,name,x,y,z,s,a)=>asset(parent,'watercraft',name,x,y,z,s,a);
 const groundAsset=(name,x,z,s,a)=>pirate(scene,name,x,bed(x,z)-.15,z,s,a);
 const pilot=add(scene),boat=craft(pilot,'boat-tug-b',0,-.48,0,1.48,pi);
 const boatLamp=halo(pilot,tex,0xffad62,1.9,0,1.56,-.56);
 ball(pilot,gold,0,1.57,-.56,.13);
 const railA=box(pilot,brass,-1.02,.28,.12,.08,.09,1.45);
 const railB=box(pilot,brass,1.02,.28,.12,.08,.09,1.45);
 railA.castShadow=railB.castShadow=false;
 for(const side of [-1,1]){
  for(const z of [-.92,.57,1.29]){
   const fender=round(pilot,iron,side*1.25,.12,z,.115,.34);fender.rotation.z=side*.14;
  }
  line(pilot,brass,vector(side*1.18,.18,.73),vector(side*.70,.19,-1.66),.036);
 }
 const cargo=[round(pilot,gold,-.59,.20,1.38,.28,.40),round(pilot,blue,.55,.20,1.38,.28,.40)];
 const boatShadow=mesh(scene,new T.PlaneGeometry(3.6,5.5).rotateX(-pi/2),new T.MeshBasicMaterial({map:tex,color:0x14313a,opacity:.32,transparent:true,depthWrite:false}));
 const glyphs=tideWays.map((_,i)=>tideGlyph(i));
 const westGeo=add(scene,-gateX,0,-1);
 for(const side of [-1,1]){
  box(westGeo,stone,side*5.14,1.2,0,1.82,5.7,4.3);
  box(westGeo,plaster,side*5.14,3.85,0,2.04,.29,4.51);
  box(westGeo,iron,side*4.26,.0,0,.18,2.7,4.0);
 }
 box(westGeo,stone,0,2.30,0,9.3,1.9,4.16);
 for(let i=0;i<7;i++){
  const piece=box(westGeo,i%2?plaster:stone,(i-3)*1.34,2.72,2.11,1.28,.5,.38);piece.rotation.z=(i-3)*.035;
 }
 const westWindows=[];
 for(const z of [-2.2,2.2]){
  tideBadge(westGeo,glyphs[0],0,2.21,z,2.90);
  westWindows.push(halo(westGeo,tex,0xffae70,3.5,0,2.21,z+Math.sign(z)*.23));
 }
 const eastGeo=add(scene,gateX,0,-1);
 for(const sign of [-1,1]){
  box(eastGeo,stone,sign*5.75,1.77,0,2.66,.96,5.5);
  round(eastGeo,iron,sign*4.86,2.03,0,.34,4.1);
  box(eastGeo,wood,sign*5.1,.12,0,.74,3.85,3.83);
 }
 const eastMat=lit(0x8ef2dd,.88);
 const eastLights=Array.from({length:4},(_,i)=>{
  const z=i%2?-4.6:4.6,x=i<2?-3.75:3.75;const root=add(eastGeo,x,0,z);
  round(root,wood,0,.02,0,.16,3.2);ball(root,eastMat,0,1.62,0,.26);
  for(const y of [-.38,.16,.70,1.23])round(root,y>=1?blue:brass,0,y,0,.21,.11);
  return halo(root,tex,0x89ffeb,2.55,0,1.62,0);
 });
 for(const z of [-2.9,2.90])tideBadge(eastGeo,glyphs[1],z>0?-4.75:4.75,3.0,z,2.9);
 const closedBars=tideWays.map(way=>[-4.48,2.40].map(z=>{
  const strip=mesh(scene,new T.PlaneGeometry(6.65,.31).rotateX(-pi/2),new T.MeshBasicMaterial({color:0xff8872,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false}),way.x,0,z);
  return strip;
 }));
 const walls=[[-39,0,8],[-29,0,8],[-7,0,8],[6,0,8],[29,0,8],[39,0,8]];
 walls.forEach(([x,z,w],i)=>{
  const base=add(scene,x,1.95,z-1);box(base,stone,0,.6,0,w,1.95,3.1);box(base,plaster,0,1.62,0,w+.12,.2,3.22);
  for(let j=0;j<4;j++)box(base,stone,(j-1.5)*w/4,1.96,1.31,1,.54,.65);
 });
 const gaugeViews=gauges.map(site=>{
  const shoreX=site.x+site.bank*3.35;
  pirate(scene,'structure-platform-dock-small',shoreX,-1.15,site.z,1.66);
  const g=add(scene,shoreX,.45,site.z);
  box(g,wood,0,.70,0,1.83,1.46,1.74);box(g,plaster,0,1.48,0,2,.21,1.87);
  box(g,iron,0,2.34,0,1.2,1.52,.66);box(g,iron,0,2.34,.13,1.26,1.52,.46);
  const dial=round(g,brass,0,2.41,.48,.49,.12);dial.rotation.x=pi/2;
  const face=round(g,ink,0,2.41,.56,.39,.07);face.rotation.x=pi/2;
  const needle=add(g,0,2.42,.62);box(needle,blue,0,.12,0,.075,.4,.04);
  ball(g,gold,0,3.24,0,.23);
  const glow=halo(g,tex,0xffb66d,2.5,0,3.24,.1);
  tideBadge(g,glyphs[0],-1.08,2.02,.61,1.08);
  tideBadge(g,glyphs[1],1.08,2.02,.61,1.08);
  const mooring=ring(scene,new T.MeshBasicMaterial({color:0x9affdd,transparent:true,depthWrite:false}),site.x,low+.04,site.z,1.76,.041);
  mooring.rotation.x=-pi/2;
  return {needle,glow,mooring};
 });
 const archRoot=add(scene,0,1.60,4.2);
 const hall=house(archRoot,0,0,0,8.2,5.10,6.3,roofTeal);
 box(hall,stone,0,.22,3.6,6.1,.46,2.5);
 for(let i=0;i<3;i++){
  box(hall,stone,0,.02-i*.16,4.82+i*.31,3.85,.29,.45);
 }
 const archiveOpenings=[-1,1].map(sign=>{
  const hinge=add(hall,sign*.98,1.31,3.24);
  box(hinge,wood,-sign*.49,0,0,.97,2.60,.18);
  box(hinge,brass,-sign*.82,-.13,.10,.11,.13,.09);
  return {hinge,sign};
 });
 const lintel=ring(hall,brass,0,1.99,3.15,.90,.10);
 const bell=round(hall,brass,0,5.27,3.60,.63,.8,.39);
 const archiveShine=halo(hall,tex,0xffa552,7.4,0,3.15,3.4);
 for(const sign of [-1,1]){
  const tower=add(hall,sign*3.78,.10,.93);
  round(tower,stone,0,3.05,0,.85,6.1,.66,10);
  round(tower,roofTeal,0,6.60,0,.88,1.36,.06,10);
  round(tower,brass,0,7.36,0,.07,.51,.059,8);
  ball(tower,gold,0,7.63,0,.09);
 }
 const sockets=[ball(hall,new T.MeshStandardMaterial({color:0xd77957}),-2.38,2.06,3.0,.28),ball(hall,new T.MeshStandardMaterial({color:0x63d5c4}),2.38,2.06,3.0,.28)];
 sockets.forEach(m=>{m.material.emissive.copy(m.material.color);m.material.emissiveIntensity=.08;});
 const wreck=pirate(scene,'ship-wreck',moored.wreck.x,-1.3,moored.wreck.z,1.36,moored.wreck.angle);
 wreck.rotation.z=.18;
 const eastDrum=add(scene);round(eastDrum,iron,0,0,0,.68,.63);
 for(const y of [-.20,.20])round(eastDrum,blue,0,y,0,.73,.09);
 const drumGlow=halo(eastDrum,tex,0x50f8dc,2.8,0,.35,0);
 const winch=add(scene,moored.winch.x,.52,moored.winch.z);
 pirate(winch,'structure-platform-dock',0,-1.55,0,1.95);
 box(winch,wood,0,.10,0,4.1,.26,4.05);
 line(winch,iron,vector(.9,.15,0),vector(.9,3.7,0),.19);
 line(winch,iron,vector(.9,3.55,0),vector(3.65,3.55,0),.14);
 line(winch,iron,vector(1,.37,0),vector(2.96,3.52,0),.095);
 const drum=round(winch,brass,1.14,1.05,.24,.51,.46);drum.rotation.z=pi/2;
 const crate=pirate(winch,'chest',3.6,-.85,0,1.4,.26);
 const rope=line(winch,wood,vector(3.6,-.2,0),vector(3.6,3.5,0),.035);
 const winchHalo=halo(winch,tex,0xffb369,3.1,3.6,1.33,0);
 const westBeacon=ball(winch,gold,1.0,3.75,0,.24);
 pirate(scene,'structure-platform-dock',moored.keeperDock.x,-1.4,moored.keeperDock.z,2.8);
 const neighborBoat=craft(scene,'boat-fishing-small',moored.keeper.x,low-.19,moored.keeper.z,1.2,moored.keeper.angle);
 const keeper=add(scene,-32.45,1.91,22.48),coat=standard(0xd58b43,.68),skin=standard(0xd7ab8b,.75);
 round(keeper,coat,0,.55,0,.33,.94,.23,10);ball(keeper,skin,0,1.25,0,.26);
 round(keeper,coat,0,1.42,0,.34,.11,.29,12);
 round(keeper,ink,-.14,-.07,0,.09,.31);round(keeper,ink,.14,-.07,0,.09,.31);
 const keeperArm=add(keeper,.24,.86,0);
 round(keeperArm,coat,0,.22,0,.095,.46,.07,8);ball(keeperArm,skin,0,.45,0,.095);
 const beaconMat=lit(0xc695ff,1.10),keeperLamp=ball(keeperArm,beaconMat,0,.59,0,.16);
 const keeperGlow=halo(keeperArm,tex,0xe0a1ff,2.1,0,.66,0);
 const callPole=add(scene,-32.68,1.93,22.62);
 line(callPole,wood,vector(0,-.25,0),vector(0,2.53,0),.068);
 const callLamp=ball(callPole,beaconMat,0,2.24,0,.25);
 const callGlow=halo(callPole,tex,0xe0a1ff,3.0,0,2.24,0);
 const keeperLead=lanternApproach.map(([x,z],i)=>{
  const root=add(scene,x,low,z);
  round(root,wood,0,.10,0,.31,.25,.35,10);
  ball(root,beaconMat,0,.33,0,.14+i*.021);
  const glow=halo(root,tex,0xd9abff,1.8+i*.12,0,.33,0);
  return {root,glow};
 });
 const rescueLights=Array.from({length:7},(_,i)=>{
  const x=-38.1+(i%4)*1.76,z=i<4?23.10:27.48,g=add(scene,x,Math.max(1.80,bed(x,z)),z);
  line(g,iron,vector(0,-.31,0),vector(0,1.64,0),.069);
  const lamp=ball(g,gold,0,1.53,0,.19);const glow=halo(g,tex,0xffb46d,3.4,0,1.53,0);
  return {lamp,glow};
 });
 const floatBuoys=buoys.map((p)=>{
  const root=craft(scene,'buoy-flag',p.x,low,p.z,.80,0);
  const spark=ball(root,beaconMat,0,1.12,0,.20),glow=halo(root,tex,0xd9abff,2.8,0,1.14,0);
  return {root,spark,glow};
 });
 const spareFleet=Array.from({length:5},(_,i)=>craft(scene,'boat-fishing-small',0,0,0,.74+i*.035));
 groundAsset('rocks-b',42,32,1.38,.63);
 const pearl=add(scene,places.egg.x,0,places.egg.z);
 ball(pearl,lit(0xd3b4fd,.92),0,.34,0,.26);
 const pearlHalo=halo(pearl,tex,0xaf87ff,3.8,0,.36,0);
 const secretRipples=coveRipples.map(([x,z],i)=>{
  const root=add(scene,x,low,z),stroke=ring(root,new T.MeshBasicMaterial({color:0xd3b8ff,transparent:true,depthWrite:false,toneMapped:false}),0,0,0,.67,.038);
  stroke.rotation.x=-pi/2;
  const droplets=Array.from({length:3},(_,j)=>ball(root,beaconMat,Math.sin(j*2.1)*.44,0,Math.cos(j*2.1)*.38,.085+j*.025));
  const glow=halo(root,tex,0xb294ff,2.5,0,.32,0);
  return {root,stroke,droplets,glow,i};
 });
 const whale=add(scene),whaleBody=lit(0x3c88b8,.32),bellyMat=lit(0x9de1e6,.40);
 const trunk=ball(whale,whaleBody,0,0,0,1);trunk.scale.set(1.22,.72,3.3);
 const head=ball(whale,whaleBody,0,.11,-1.76,1);head.scale.set(1.17,.68,1.94);
 const belly=ball(whale,bellyMat,0,-.18,-1.88,1);belly.scale.set(1.02,.42,1.63);
 const dorsal=ball(whale,whaleBody,0,.66,.64,1);dorsal.scale.set(.14,.48,.68);dorsal.rotation.x=-.57;
 const tail=add(whale,0,0,2.6);
 for(const s of [-1,1]){
  const fluke=ball(tail,whaleBody,s*.80,.04,.45,1);fluke.scale.set(1.12,.14,.62);fluke.rotation.y=s*.49;
  const flipper=ball(whale,whaleBody,s*1.1,-.26,-.18,1);flipper.scale.set(.91,.13,.50);flipper.rotation.y=s*.65;
  ball(whale,bellyMat,s*1.00,.42,-2.40,.119);
  ball(whale,ink,s*1.05,.45,-2.45,.078);
 }
 const houseBoat=craft(scene,'boat-house-a',moored.house.x,low-.09,moored.house.z,1.18,moored.house.angle);
 const cargoShip=craft(scene,'ship-cargo-b',moored.cargo.x,low-.19,moored.cargo.z,1.26,moored.cargo.angle);
 const floating=[[neighborBoat,-.19],[houseBoat,-.09],[cargoShip,-.19]];
 pirate(scene,'structure-platform-dock',34,-1.50,11,2.25,.2);
 for(let i=0;i<6;i++){
  const x=37+Math.cos(i*2.1)*4.6,z=7+i*2.9,y=bed(x,z);
  if(y>1.1)craft(scene,'cargo-pile-a',x,y,z,1+r()*.5,r()*pi);
 }
 const buildings=[
  [-6,5,3.7,3.3,3.9], [6,4,4.7,3.9,4.2], [-5.9,-1.6,3.0,3.9,3.4],
  [5.5,-8,4.5,4.5,4.8], [3,-13,5,4.0,4.9], [0,-20,4.8,4.2,5.0],
  [-38,19,4.7,3.4,4.4], [-39,28,5.7,4.7,5.4],
  [39,14,4.5,4.6,5], [39,21,4.6,4,4.9], [42,4,5.4,4.2,5.2], [36,25,4.1,3.2,3.9],
  [9,-43,4.4,3.5,4.2], [17,-43,4.8,4.4,4.8], [24,-44,4.7,4.1,4.5], [-29,-41,4.8,4.2,4.8]
 ];
 buildings.forEach(([x,z,w,h,d],i)=>house(scene,x,Math.max(.50,bed(x,z)-.17),z,w,h,d,i%3===0?roofTeal:terracotta,i%4===2?stone:plaster));
 for(let i=0;i<land.length;i++){
  const [x,z,sx,sz]=land[i];
  if(i>11&&i%3===0)groundAsset('castle-wall',x,z,.85,.2);
  for(let j=0;j<5;j++){
   const px=x+(r()-.5)*sx*1.2,pz=z+(r()-.5)*sz*1.25,h=bed(px,pz);
   if(h<1.45||(Math.abs(px)<5.4&&pz>-1&&pz<12)||buildings.some(([bx,bz])=>Math.hypot(px-bx,pz-bz)<3.9))continue;
   groundAsset(j%2?'palm-detailed-bend':'rocks-a',px,pz,.64+r()*.68,r()*tau);
  }
 }
 groundAsset('palm-detailed-straight',28,35,1.38,.30);
 groundAsset('palm-detailed-straight',37,16,1.25,.2);
 pirate(scene,'barrel',-28,.66,-22,1.0);pirate(scene,'barrel',-33.2,1.85,25.1,1.04);
 pirate(scene,'mast-ropes',-7,2.48,4,1.02,.36);

 const paths=[{x:-18,z:2,mat:gold},{x:18,z:2,mat:blue}].map(({x,z,mat})=>{
  const pads=Array.from({length:7},(_,j)=>{
   const m=ring(scene,mat,x,0,z+4-j*1.63,.43,.028);m.rotation.x=-pi/2;m.scale.y=.39;return m;
  });return pads;
 });
 const waves=Array.from({length:10},()=>ring(scene,new T.MeshBasicMaterial({color:0xbefff1,transparent:true,opacity:.35,depthWrite:false}),0,0,0,1,.035));
 waves.forEach(w=>w.rotation.x=-pi/2);
 const escape=Array.from({length:3},()=>surfaceArrow(scene,0xbaffea,.71));
 const lanterns=Array.from({length:20},(_,i)=>{
  const g=add(scene);ball(g,i%3?gold:pink,0,0,0,.23+i%5*.03);
  const glow=halo(g,tex,i%3?0xffa866:0xff8499,2.9,0,0,0);
  return {g,glow};
 });
 let splash={x:0,z:0,time:-10};
 await Promise.all(pending);
 function update(state,camera,dt) {
  const {t,level,x,z,heading,speed}=state, finish=state.finishedAt>=0?smooth(0,2.1,t-state.finishedAt):0;
  sea.position.y=level;const uniform=sea.material.uniforms;
  uniform.time.value=t;uniform.level.value=level;uniform.player.value.set(x,z);
  uniform.heading.value=heading;uniform.speed.value=smooth(1,8,speed);uniform.fest.value=finish;
  dome.position.copy(camera.position);dome.material.uniforms.fest.value=finish;
  pilot.position.set(x,level+.12+Math.sin(t*3.8+z*.53)*.08,z);pilot.rotation.y=-heading;
  boat.rotation.z=T.MathUtils.damp(boat.rotation.z,state.bank,5.4,dt);
  boat.rotation.x=.036*Math.cos(t*3.2)-.045*smooth(0,11,speed);
  boatLamp.material.opacity=.48+.10*Math.sin(t*4.3);
  boatShadow.position.set(x,level+.015,z);boatShadow.rotation.y=-heading;
  floating.forEach(([vessel,offset],i)=>{
   vessel.position.y=level+offset+.071*Math.sin(t*2+i);
   vessel.rotation.z=.025*Math.cos(t*1.47+i);
  });
  cargo[0].visible=state.west;cargo[1].visible=state.east;
  if(state.bumpAt>splash.time)splash=state.strike?.time===state.bumpAt?state.strike:{x,z,time:state.bumpAt};
  const hit=state.strike?.time===splash.time;
  waves.forEach((w,i)=>{
   const age=t-splash.time-i*.045;w.visible=age>=0&&age<1.1;if(!w.visible)return;
   w.position.set(splash.x,level+.10,splash.z);w.scale.setScalar(.40+age*3.15);
   w.material.color.set(hit?0xff9c78:0xbefff1);
   w.material.opacity=(hit?.86:.44)*(1-age/1.1);
  });
  escape.forEach((arrow,i)=>{
   const guide=state.retreat;arrow.visible=Boolean(guide);if(!guide)return;
   const d=2.38+i*1.25,angle=guide.angle;
   arrow.position.set(guide.x+Math.sin(angle)*d,level+.09,guide.z-Math.cos(angle)*d);
   arrow.rotation.y=-angle;arrow.material.opacity=.73+.24*Math.sin(t*7-i*.88);
  });
  const westOpen=gateIsOpen(0,level),eastOpen=gateIsOpen(1,level);
  westWindows.forEach(s=>{
   s.material.color.set(westOpen?0xffb66d:0xf37264);s.material.opacity=westOpen?.66:.25;
  });
  closedBars.forEach((strips,i)=>strips.forEach(m=>{
   m.visible=!gateIsOpen(i,level);m.position.y=level+.085;m.material.opacity=.57+.17*Math.sin(t*4);
  }));
  eastMat.emissive.set(eastOpen?0x80ffe3:0xff7958);eastMat.color.copy(eastMat.emissive);
  eastLights.forEach(s=>{s.material.color.copy(eastMat.color);s.material.opacity=eastOpen?.78:.31;});
  paths.forEach((path,i)=>path.forEach((g,j)=>{
   g.visible=i===0?westOpen:eastOpen;if(!g.visible)return;
   g.position.y=level+.042;const v=.70+Math.sin(t*5-j*.92)*.23;g.scale.set(v,.44*v,1);
  }));
  gaugeViews.forEach(({needle,glow,mooring},i)=>{
   needle.rotation.z=mix(.99,-.99,(level-low)/(high-low));
   const active=distance(state,gauges[i])<8;glow.material.opacity=active?.87:.35;
   mooring.visible=distance(state,gauges[i])<21;mooring.position.y=level+.035;
   mooring.material.opacity=(active?.64:.30)+.16*Math.sin(t*4);
  });
  archiveShine.material.opacity=.18+finish*.77;
  archiveOpenings.forEach(({hinge,sign})=>{hinge.rotation.y=sign*finish*1.04;});
  sockets[0].material.emissiveIntensity=state.west?1.5:.09;sockets[1].material.emissiveIntensity=state.east?1.5:.09;
  bell.rotation.z=finish*Math.sin(t*4.2)*.21;lintel.rotation.z=t*.09*(.14+finish);
  const drift=drumPosition(t);
  eastDrum.visible=!state.east;eastDrum.position.set(drift.x,level+.16+Math.sin(t*4.5)*.11,drift.z);eastDrum.rotation.z=.12*Math.sin(t*3);
  drumGlow.material.opacity=.46+.26*Math.sin(t*4.6);
  westBeacon.visible=!state.west;winchHalo.material.opacity=state.west?.16:.57;
  const reel=state.west?1:state.work;
  crate.position.y=mix(-1.95,1.1,reel);crate.visible=!state.west||t-state.westAt<1.3;
  drum.rotation.x=reel*tau;rope.scale.y=mix(1,.30,reel);
  floatBuoys.forEach(({root,spark,glow},i)=>{
   root.visible=!state.buoys[i];root.position.y=level+.09*Math.sin(t*3.4+i);root.rotation.z=.16*Math.sin(t*2.3+i);
   spark.visible=glow.visible=state.sideStarted;glow.material.opacity=.62+.27*Math.sin(t*5-i*.73);
  });
  rescueLights.forEach(({lamp,glow},i)=>{lamp.visible=state.sideDone;glow.material.opacity=state.sideDone?.68+.22*Math.sin(t*2.9+i):0;});
  keeper.rotation.y=distance(state,places.keeper)<27?Math.atan2(x-keeper.position.x,z-keeper.position.z):-.32;
  const calling=!state.sideDone&&(!state.sideStarted||state.buoys.every(Boolean));
  keeperArm.rotation.z=calling?-1.04-.77*Math.sin(t*5.2):-1.87;
  keeperLamp.visible=keeperGlow.visible=calling;
  keeperGlow.material.opacity=.68+.25*Math.sin(t*5);
  callLamp.visible=callGlow.visible=calling;
  callGlow.material.opacity=.69+.20*Math.sin(t*5+.7);
  keeperLead.forEach(({root,glow},i)=>{
   root.visible=calling&&distance(state,root.position)<27;root.position.y=level+.1*Math.sin(t*2+i);
   glow.material.opacity=.48+.43*(.5+.5*Math.sin(t*5-i*1.07));
  });
  const reveal=state.eggAt<0?-1:t-state.eggAt;
  pearl.position.y=level+.08;pearl.visible=reveal<0&&level<.2;pearlHalo.material.opacity=.62+.23*Math.sin(t*3);
  secretRipples.forEach(({root,stroke,droplets,glow,i})=>{
   root.visible=reveal<0&&level<.2&&distance(state,root.position)<(i===0?21:15.5);
   if(!root.visible)return;
   root.position.y=level+.07;const phase=(t*.66-i*.112+8)%1;
   stroke.scale.setScalar(.57+phase*1.44);stroke.material.opacity=.74*(1-phase);
   droplets.forEach((b,j)=>{
    const age=(phase+j*.18)%1;b.position.y=.13+age*.97;b.scale.setScalar((.16+j*.02)*(1-age*.78));
   });
   glow.material.opacity=.20+.52*(1-phase);
  });
  whale.visible=reveal>=0&&reveal<8;
  if(whale.visible){
   const p=whalePosition(reveal,level);
   whale.position.set(p.x,p.y,p.z);
   whale.rotation.y=2.39+Math.sin(reveal*.63)*.14;
   whale.rotation.x=.23*Math.cos(reveal*.7);tail.rotation.x=.40*Math.sin(reveal*6.5);
  }
  spareFleet.forEach((g,i)=>{
   g.visible=finish>0;if(!g.visible)return;
   const u=(t-state.finishedAt)*.33+i*.39;
   g.position.set(Math.sin(u*.5)*10+i*1.8,level-.18+Math.sin(t*3+i)*.08,7+u*3);
   g.rotation.y=Math.sin(u*.50)*.69;
  });
  lanterns.forEach(({g,glow},i)=>{
   const launchAt=state.finishedAt+(i%6)*.16;
   g.visible=state.finishedAt>=0&&t>launchAt;if(!g.visible)return;
   const age=t-launchAt,a=i*2.399,rad=2+i*.36+Math.min(age,9)*.59;
   g.position.set(Math.cos(a+age*.13)*rad,2.1+Math.min(age,12)*(1.02+i%4*.11),4+Math.sin(a+age*.13)*rad);
   glow.material.opacity=.6+.22*Math.sin(t*3.8+i);
  });
 }
 return {scene,update};
}
