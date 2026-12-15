import * as T from 'three';
import {V,group,add,box,orb,rod,light,glow,black,steel,paint,batch,canvasMap} from './art.js';
import {assets,beam,bolt,fx,clamp,ease,TAU} from './engine.js';
import {sound} from './audio.js';
const red=0xff240b,ice=0x16deff,hot=0xff941e;
export function stormfront(g){
 const noise=canvasMap(256,256,c=>{
  const im=c.createImageData(256,256);
  for(let i=0;i<im.data.length;i+=4){im.data[i]=im.data[i+1]=im.data[i+2]=Math.random()*255;im.data[i+3]=255}
  c.putImageData(im,0,0)
 });
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.colorSpace=T.NoColorSpace;
 const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tex:{value:noise},time:{value:0},flash:{value:0}},
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir; uniform sampler2D tex;uniform float time,flash;
 float f(vec2 p){return texture2D(tex,p/256.).r;}
 void main(){
  vec3 v=normalize(dir);vec2 p=v.xy*vec2(5.,12.)+v.z*vec2(3.,1.)+vec2(time*.12,0.);
  float n=f(p)*.44+f(p*2.1)*.25+f(p*4.16)*.17+f(p*8.)*.09+f(p*21.)*.05;
  float h=v.y+n*.38-.22;
  vec3 sky=mix(vec3(.023,.049,.109),vec3(.147,.053,.092),(1.-smoothstep(0.,.48,abs(h))));
  sky+=vec3(1.,.199,.059)*exp(-abs(h+.065)*9.)*(.42+.69*n);
  sky=mix(sky,vec3(.019,.021,.061),smoothstep(.44,.68,n)*.8);
  sky+=vec3(.33,.65,1.)*flash*n*n;
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
 }`});
 const dome=add(g,new T.Mesh(new T.SphereGeometry(168,40,24),sky));dome.renderOrder=-9;
 const city=group(g),deck=group(g),edges=group(deck),tiles=[];
 const granite=new T.MeshStandardMaterial({map:assets.rock,color:0x685964,metalness:.44,roughness:.47});
 for(let i=0;i<16;i++){
  const side=i%2?1:-1,z=-16-(i*7%27),r=group(city,side*(13+(i*13%21)),-18+(i*31%10),z);
  const b=add(r,new T.Mesh(new T.DodecahedronGeometry(4.6),granite),0,-3.1,0);b.scale.y=1.8;
  assets['ruined-skyscraper'](r,0,0,0,10+i%7,i*.468);
  r.rotation.z=side*(.14+i*.024);
 }
 const ruins=group(city);assets['roman-aqueduct'](ruins,-12.3,-7.9,-18,8.1,.24);
 assets['baroque-church'](ruins,9,-5.6,-25,14,-.38);
 const fire=group(city);
 for(let i=0;i<19;i++){
  const x=(i%2?1:-1)*(2+i*13%24),y=-11+Math.cos(i*11)*7,z=-16-i*2%29;
  const p=group(fire,x,y,z);p.rotation.z=Math.sin(i)*.43;
  box(p,black,0,0,0,2.6,14,2.66);
  for(let j=0;j<17;j++)for(const d of [-1,1]){
   if((j+i)%4===1)continue;
   box(p,light((j+i)%3===1?0x5c6e9e:0xff5c19),d*.73,6-j*.72,1.36,1.05,.18,.05)
  }
 }
 
 for(let i=0;i<37;i++){
  const x=(i%2?1:-1)*(3+i*23%26),y=-6+Math.sin(i)*8,z=-10-i*7%19;
  const p=group(fire,x,y,z);p.rotation.z=i*.137;
  box(p,black,0,0,0,.28+(i%4)*.7,4+i%7,1);
  for(let j=0;j<6;j++)box(p,light(j===2?0xffcc6a:0xbc3216),0,j*.58-1,.52,.27+(i%4)*.45,.084,.03)
 }
 batch(fire);
 for(let j=-4;j<3;j++)for(let i=-1;i<=1;i++){
  const x=i*3.03,z=j*2.33,p=group(deck,x,0,z);
  box(p,granite,0,-.32,0,3,.626,2.3,.07);
  for(const d of [-1,1]){
   box(p,steel,1.39*d,-.018,0,.086,.058,2.26);
   if(i)box(p,light(red),.77*d,.004,0,.026,.015,2.1)
  }
  if(!i)for(let k=0;k<8;k++)box(p,black,-1.04+k*.29,.001,1,.17,.018,.13);
  box(p,black,0,-.93,0,2.78,.78,2.07);
  batch(p);tiles.push({p,x,z,j,i})
 }
 for(const d of [-1,1]){
  box(edges,black,d*4.42,-.38,-1.8,.23,1,15.96);
  for(let i=0;i<8;i++){
   box(edges,steel,d*4.41,.52,4.9-i*2,.17,1.17,.22);
   box(edges,light(hot),d*4.41,1.18,4.9-i*2,.16,.17,.2)
  }
  rod(edges,steel,[d*4.41,.98,4.9],[d*4.41,.98,-9.2],.056)
 }
 batch(edges);
 const towers=[-1,1].map(d=>{
  const p=group(deck,d*2.18,0,2.26),blocks=[];
  for(let i=0;i<7;i++){
   const part=group(p,0,i*.492,0);
   box(part,granite,0,.238,0,.69,.48,.74,.065);
   box(part,steel,0,.051,0,.76,.1,.81);
   for(let side of [-1,1])box(part,light(i%3?red:hot),.16*side,.232,.38,.041,.35,.032);
   batch(part);blocks.push(part)
  }
  return {p,d,blocks,age:-1}
 });
 const rocks=Array.from({length:57},(_,i)=>{
  const p=add(city,new T.Mesh(new T.DodecahedronGeometry(.13+i%7*.094),granite));
  p.position.set((i%2?-1:1)*(3+i*11%21),i*13%28-15,-6-i*17%35);return p
 });
 const trails=Array.from({length:20},(_,i)=>({x:Math.sin(i*13)*26,z:-8-i*13%36,s:.6+i%5*.29}));
 const key=add(g,new T.PointLight(0xff400b,42,8),1,2.9,0);
 const fill=add(g,new T.PointLight(0x32caff,39,9),-2,3,2);
 const sun=add(city,new T.DirectionalLight(0xff5121,4),2,3,-6);
 const lens=glow(g,red,0,0,0,2.3);
 const lanes=Array.from({length:58},(_,i)=>({x:(i%2?-1:1)*(1.5+(i*31%88)*.068),z:-14+i*23%17,h:i*9%23}));
 // Mesh fragments, thin incandescent edges and curling trails share a single pool.
 const shrapnel=add(g,new T.InstancedMesh(new T.OctahedronGeometry(1),granite,240));shrapnel.frustumCulled=false;
 const pieces=[],dummy=new T.Object3D();
 let pulse=0;
 function shatter(pos,color=hot,scale=1,amount=70){
  pulse=.83;
  for(let i=0;i<amount;i++){
   const a=Math.random()*TAU,k=(1.5+Math.random()*10)*scale;
   pieces.push({p:pos.clone(),v:V(Math.cos(a)*k,Math.random()*k,Math.sin(a)*k*.66),age:0,d:.4+Math.random()*.99,size:(.024+Math.random()*.204)*scale,color,i})
  }
 }
 function breakPier(side){
  const o=towers.find(t=>t.d===side);if(o.age!==-1)return false;
  o.age=0;shatter(o.p.position.clone().add(V(0,1.68,0)),hot,1.14,88);
  sound('crash',side<0?16:84);return true
 }
 function restart(){
  for(const o of towers)o.age=-1;
  pieces.length=0;pulse=0;deck.visible=true;city.position.y=0
 }
 function paintWorld(time,dt,fall,enemy,charge){
  pulse*=Math.exp(-dt*5);
  sky.uniforms.time.value=time;sky.uniforms.flash.value=pulse;
  for(let i=0;i<trails.length;i++){
   const o=trails[i],h=16-(i*14.71+time*o.s*2.6)%28;
   const end=V(o.x+h*.29,h,o.z);
   fx.line(end,end.clone().add(V(.94,3.4,0)),.06,hot,.89,.015);
   fx.line(end,end.clone().add(V(.3,1.08,0)),.028,0xfff5dc,1,.012)
  }
  if(Math.sin(time*1.74+1.3)>.98){
   bolt(V(-5,26,-23),V(-13,-3,-27),0x779dff,.13,4);sky.uniforms.flash.value+=.49
  }
  const altitude=ease(fall/1.33);
  city.position.y=altitude*7+Math.sin(time*.42)*.67;
  city.rotation.z=Math.sin(time*.15)*.057+altitude*.22;
  for(let i=0;i<rocks.length;i++){
   const p=rocks[i];p.rotation.set(i+time*.44,i,time*.29);
   p.position.y=((i*13+time*.7+fall*(i%3+3))%32)-21
  }
  deck.visible=fall<2.4;edges.position.y=-Math.pow(fall,2)*10;
  if(deck.visible){
   for(const o of tiles){
    const t=Math.max(0,fall-.058*Math.abs(o.j)-.105*Math.abs(o.i));
    o.p.position.set(o.x*(1+.46*t),-t*t*(5+2*Math.abs(o.i))+(o.j%3)*t,o.z);
    o.p.rotation.set(t*Math.sin(o.z)*2,t*.54,t*(o.i+.4))
   }
   for(const o of towers){
    if(o.age>=0)o.age+=dt;
    for(let i=0;i<o.blocks.length;i++){
     const p=o.blocks[i],u=Math.max(0,o.age-i*.015)+fall;
     p.position.set(o.d*(1+i*.36)*u,.492*i+u*i*1.17-u*u*7,u*(i-2)*.42);
     p.rotation.set(u*(i+1),u*2.84,-o.d*u*2.67)
    }
   }
  }
  if(fall)for(const l of lanes){
   const y=(l.h+fall*15)%23-9.5;fx.line(V(l.x,y,l.z),V(l.x+.24,y+1.77,l.z),.014,ice,.33,.01)
  }
  key.position.copy(enemy).add(V(.93,1.49,.52));key.intensity=11+19*charge+38*pulse;
  fill.intensity=24+24*pulse;
  lens.position.copy(enemy).add(V(0,2.37,.29));lens.scale.set(1.1+charge*2,.072+charge*.12,1);
  lens.material.opacity=.44+.48*charge;
  let count=0;
  for(let i=pieces.length-1;i>=0;i--){
   const o=pieces[i];o.age+=dt;
   const a=o.age/o.d;if(a>=1){pieces.splice(i,1);continue}
   const behind=o.p.clone();o.v.y-=dt*14;o.p.addScaledVector(o.v,dt);
   if(o.i%3===0&&count<240){
    dummy.position.copy(o.p);dummy.scale.setScalar(o.size*(1-a));dummy.scale.z*=.36;
    dummy.rotation.set(o.i+o.age*7,o.age*3,o.age*5);dummy.updateMatrix();shrapnel.setMatrixAt(count++,dummy.matrix)
   }else{
    behind.addScaledVector(o.v,-.078*(1-a));fx.line(o.p,behind,.021*(1-a),o.color,1,.04);
    fx.line(o.p,behind,.008*(1-a),0xfff8e1,1,.05)
   }
  }
  shrapnel.count=count;shrapnel.instanceMatrix.needsUpdate=true
 }
 return {restart,paintWorld,breakPier,shatter,towers}
}
