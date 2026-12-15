import * as T from 'three';
import {V,add,group,canvasMap,glow} from './art.js?g02';
const sat=x=>Math.max(0,Math.min(1,x)),rand=Math.random,TAU=Math.PI*2;
const circle=canvasMap(512,512,c=>{
 const grad=c.createRadialGradient(256,256,0,256,256,256);
 for(const [r,a] of [[0,0],[.52,0],[.78,.15],[.845,.58],[.85,1],[.86,.13],[.892,.37],[.91,0],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+a+')');
 c.fillStyle=grad;c.fillRect(0,0,512,512);
 for(let i=0;i<160;i++){c.beginPath();const t=rand()*TAU;c.arc(256,256,183+rand()*69,t,t+.01+rand()*.2);c.lineWidth=.5+rand()*1.7;c.strokeStyle='#ffffff7d';c.stroke()}
});
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false};
const card=new T.PlaneGeometry(2,2);
export function shock(parent,col){
 return add(parent,new T.Mesh(card,new T.MeshBasicMaterial({...additive,map:circle,color:col})))
}
// All glowing ribbons share one dynamic buffer, including branched lightning.
export function weather(scene,cam){
 const fx=group(scene),geo=new T.BufferGeometry(),slots=3800;
 const points=new T.BufferAttribute(new Float32Array(slots*18),3).setUsage(T.DynamicDrawUsage);
 const hues=new T.BufferAttribute(new Float32Array(slots*18),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',points);geo.setAttribute('color',hues);
 const uv=new Float32Array(slots*12);
 for(let i=0;i<slots;i++)uv.set([0,0,0,1,1,0,0,1,1,1,1,0],i*12);
 geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 const ribbon=new T.ShaderMaterial({...additive,vertexColors:true,
  vertexShader:'varying vec2 p;varying vec3 hue;void main(){hue=color;p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;varying vec3 hue;void main(){
   float a=1.-abs(p.x*2.-1.);
   gl_FragColor=vec4(hue,a*a*(1.-.22*p.y));
   #include <colorspace_fragment>
  }`});
 const mesh=add(fx,new T.Mesh(geo,ribbon));mesh.frustumCulled=false;mesh.renderOrder=6;
 let count=0,kick=0,hold=0,t=0;
 const along=V(),transverse=V(),sight=V(),color=new T.Color(),white=0xeaffff;
 function line(a,b,r,col,alpha=1,end=.6){
  if(count>=slots*6)return;
  transverse.crossVectors(along.subVectors(b,a),sight.subVectors(cam.position,a)).normalize().multiplyScalar(r);
  color.setHex(col).multiplyScalar(alpha);
  function vertex(v,u,k){points.setXYZ(count,v.x+transverse.x*u,v.y+transverse.y*u,v.z+transverse.z*u);hues.setXYZ(count++,color.r*k,color.g*k,color.b*k)}
  vertex(a,-1,1);vertex(b,-end,.76);vertex(a,1,1);vertex(b,-end,.76);vertex(b,end,.76);vertex(a,1,1)
 }
 function beam(a,b,c=0x138cff,r=.052){
  line(a,b,r*6,c,.13,1);line(a,b,r*2.6,c,.49,1);line(a,b,r*1.45,c,1,1);line(a,b,r*.78,white,1,1)
 }
 function bolt(a,b,c=0x0988ff,r=.069,forks=3){
  let last=a;const l=a.distanceTo(b),n=Math.max(7,Math.min(32,Math.ceil(l*3)));
  for(let i=1;i<=n;i++){
   const u=i/n,q=a.clone().lerp(b,u),j=Math.min(l*.075,.63)*Math.sin(u*Math.PI)**.6;
   q.add(V((rand()-.5)*2*j,(rand()-.5)*1.3*j,(rand()-.5)*1.3*j));
   beam(last,q,c,r*(1-u*.49));
   if(forks&&i%Math.ceil(n/(forks+1))===0){
    let v=q,dir=V(rand()-.5,rand()-.61,rand()-.5).multiplyScalar(l*.079);
    for(let k=0;k<6;k++){const w=v.clone().add(dir).add(V(rand()-.5,rand()-.6,rand()-.5).multiplyScalar(j));line(v,w,r*.42,c,1);line(v,w,r*.14,white);v=w}
   }
   last=q
  }
 }
 const flare=add(fx,new T.PointLight(0xff8035,0,17)),debris=add(fx,new T.InstancedMesh(new T.TetrahedronGeometry(1),new T.MeshStandardMaterial({color:0x555063,metalness:.61,roughness:.37}),144));
 debris.frustumCulled=false;debris.count=0;
 const wave=Array.from({length:6},()=>{
  const g=group(fx),core=glow(g,white,0,0,0,1),lens=glow(g,white,0,0,0,1),front=shock(g,white),ground=shock(g,white);
  ground.rotation.x=-1.36;g.visible=false;
  return {g,core,lens,front,ground,age:10,trails:Array.from({length:68},()=>({v:V(),a:V(),b:V()}))}
 });
 const dummy=new T.Object3D();
 function hit(p,k=1,col=0xff5c0e,big=false){
  const w=wave.find(w=>!w.g.visible)||wave.reduce((a,b)=>a.age>b.age?a:b);
  Object.assign(w,{age:0,k,col,big});w.g.visible=true;w.g.position.copy(p);
  for(const m of [w.core,w.lens,w.front,w.ground])m.material.color.setHex(col);
  for(const o of w.trails){
   const theta=rand()*TAU;
   o.v.set(Math.sin(theta),rand()*1.98-.46,Math.cos(theta)).multiplyScalar((1.4+rand()*5.1)*k);
   o.life=.38+rand()*.98;o.w=.006+rand()*.026;o.sz=.036+rand()*.16
  }
  flare.position.copy(p);flare.position.y+=.83;flare.color.setHex(col);flare.intensity=Math.min(285,68*k*k);
  kick=Math.max(kick,big?1:Math.min(.48,k*.4));if(big)hold=.149
 }
 const embers=Array.from({length:138},()=>({x:rand()*22-11,y:rand()*20-9,z:rand()*18+3,r:rand()}));
 function end(dt,hot){
  t+=dt;flare.intensity*=Math.exp(-dt*6);let n=0;
  for(const w of wave){
   if(!w.g.visible)continue;
   const u=(w.age+=dt/(w.big?1.23:.92)),p=w.g.position;
   if(u>1.38){w.g.visible=false;continue}
   const k=w.k,f=Math.pow(u,.66),size=.27+f*6.4;
   w.front.quaternion.copy(cam.quaternion);w.front.scale.setScalar(k*size);
   w.front.material.opacity=sat(1.13-u*1.88)*.83;w.ground.scale.setScalar(k*size*1.32);
   w.ground.material.opacity=sat(1-u*1.25);w.core.scale.setScalar((2.1+f*5.5)*k);
   w.core.material.opacity=sat(1.07-u*1.52);w.lens.scale.set(18*k,(.13+.7*sat(1-u*5))*k,1);
   w.lens.material.opacity=sat(1-u*2.15);
   w.trails.forEach(({a,b,v,life,w:r,sz},i)=>{
    const l=u/life;if(l>=1)return;
    a.copy(p).addScaledVector(v,f);a.y-=4.2*u*u;
    b.copy(p).addScaledVector(v,f*(1-.16*(1-l)));b.y-=4.2*u*u*.87;
    line(a,b,r*(1-l)*k,w.col,1,.04);line(a,b,r*.4*(1-l)*k,0xfffbea,1,.04);
    if(i<20&&n<144){
     dummy.position.copy(a);dummy.scale.setScalar(sz*k*(1-l));dummy.scale.y*=.47;
     dummy.rotation.set(i+u*8,i*9+u*14,u*4);dummy.updateMatrix();debris.setMatrixAt(n++,dummy.matrix)
    }
   })
  }
  debris.count=n;debris.instanceMatrix.needsUpdate=true;
  if(hot)for(const o of embers){
   const a=cam.position.clone().add(V(o.x+Math.sin(t*1.65+o.y),((o.y+12+t*(.62+o.r))%20)-14,-o.z));
   line(a,a.clone().add(V(.03,.03+o.r*.17,.04)),.009+o.r*.012,o.r>.32?0xff6c0e:0x37caff,.56+.35*Math.sin(t*7+o.y))
  }
  points.needsUpdate=hues.needsUpdate=true;geo.setDrawRange(0,count);count=0
 }
 function lens(dt){
  const v=kick*kick;cam.translateZ(-v*.29);cam.translateY(v*.12*Math.sin(t*77));cam.rotateZ(.033*v*Math.sin(t*49));kick*=Math.exp(-dt*3.9);
 }
 return {accent(seconds){hold=seconds;kick=.67},hit,end,lens,bolt,beam,line,step(dt){hold-=dt;return hold>0?dt*.26:dt},reset(){kick=hold=count=0;flare.intensity=0;wave.forEach(w=>w.g.visible=false)}}
}
