import * as T from 'three';
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js';
import {V,group,add,box,rod,light,paint,glow,batch,canvasMap} from './art.js?g02';
import {texture} from './ensemble.js?g02';
import {span} from './land.js?en01';

const TAU=Math.PI*2;
const loader=new GLTFLoader();
async function model(file){
 const {scene:g}=await loader.loadAsync('./assets/'+file+'.glb');
 const box=new T.Box3().setFromObject(g),d=box.getSize(V()),c=box.getCenter(V());
 const root=new T.Group();g.position.sub(c);g.position.y+=d.y*.5;root.add(g);
 root.scale.set(1/d.x,1/d.y,1/d.z);return root
}
function plant(parent,model,x,y,z,w,h,d,angle=0){
 const obj=model.clone();obj.scale.multiply(V(w,h,d));obj.position.set(x,y,z);obj.rotation.y=angle;parent.add(obj);return obj
}
function floor(b,i){
 const root=new T.Group(),w=b.width,h=b.step;
 const frame=paint(i?0xcf9e4f:0x554b53,.65,.36),glass=paint(i?0x24677a:0x41678b,.69,.21),rib=paint(i?0xffcf70:0xbbb8ab,.43,.39);
 if(i===1){
  add(root,new T.Mesh(new T.CylinderGeometry(.43*w,.49*w,h,9),glass));
  for(let j=0;j<9;j++){
   const a=j*TAU/9;
   box(root,frame,.447*w*Math.sin(a),0,.447*w*Math.cos(a),.123,h,.15).rotateY(a)
  }
  add(root,new T.Mesh(new T.CylinderGeometry(.52*w,.52*w,.12,9),frame),0,-.46*h,0);
  add(root,new T.Mesh(new T.CylinderGeometry(.51*w,.51*w,.045,9),light(0x8cfff3)),0,-.36*h,0);
  batch(root);return root
 }
 if(!glass.map){
  glass.map=canvasMap(512,128,c=>{
   for(let j=0;j<5;j++){
    const g=c.createLinearGradient(j*102,0,(j+1)*102,117);
    g.addColorStop(0,'#91b2c8');g.addColorStop(.45,'#e8f6ff');g.addColorStop(.48,'#749db5');g.addColorStop(1,'#344a76');
    c.fillStyle=g;c.fillRect(j*102,0,104,128);c.fillStyle='#09183e66';c.fillRect(j*102,63,104,4);
    for(let k=0;k<6;k++)c.fillRect(j*102,4+k*4,103,1)
   }
  });glass.color.setHex(i?0x45aa99:0x8594bc)
 }
 box(root,frame,0,-.43*h,0,w,.14*h,w);
 box(root,glass,0,.04*h,0,w*.962,.86*h,w*.962);
 for(const s of [-1,1]){
  for(let j=0;j<6;j++){
   const a=(j-2.5)*w/5.18;
   box(root,rib,a,0,s*w*.484,.054,h,.08);
   box(root,rib,s*w*.484,0,a,.08,h,.054)
  }
  box(root,i?light(0x78ecff):rib,0,.37*h,s*w*.49,w,.064,.045);
  box(root,i?light(0x78ecff):rib,s*w*.49,.37*h,0,.045,.064,w)
 }
 batch(root);root.children.forEach(m=>m.castShadow=m.receiveShadow=true);return root
}
function ground(s,root,material){
 const i=s.stage,geo=new T.BufferGeometry(),pos=[],uv=[],faces=[],cols=[],nx=90,nz=140;
 for(let j=0;j<=nz;j++){
  const z=-35+j*.36,[mid,r]=span(i,z);
  for(let k=0;k<=nx;k++){
   const u=(k/nx-.5)*2;
   const x=i<2?u*18:mid+u*(r+(i===2?.34:.67));
   pos.push(x,0,z);uv.push(i===2?k/nx:x/5,z/5);cols.push(1,1,1);
   if(j&&k){const a=j*(nx+1)+k;faces.push(a-nx-2,a-1,a,a-nx-2,a,a-nx-1)}
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(faces);
 material.vertexColors=true;material.side=T.DoubleSide;
 const mesh=add(root,new T.Mesh(geo,material));mesh.receiveShadow=true;
 const markings=[];
 function strip(u,start,end,mat,r){
  const g=new T.BufferGeometry(),xyz=[],indices=[];
  for(let z=start;z<=end+.0001;z+=.15){
   const [mid,w]=span(i,z),x=i===2?mid+w*u:u,n=xyz.length/3;
   xyz.push(x-r,0,z,x+r,0,z);
   if(n)indices.push(n-2,n,n+1,n-2,n+1,n-1)
  }
  g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));add(root,new T.Mesh(g,mat));markings.push(g)
 }
 if(i===0){
  for(const d of [-1,1]){
   strip(.066*d,-30,14,light(0xffc45a),.027);strip(3.26*d,-30,14,light(0xe8d9c0),.044);
   for(let j=0;j<12;j++)strip(1.71*d,-25+j*3.5,-23.65+j*3.5,light(0xeae0ce),.036)
  }
  for(let j=0;j<13;j++)strip(-3+j*.5,-3.2,-1.55,light(0xd9d3bd),.156)
 }
 if(i===2){
  const rainbow=[0xf64980,0xff9d41,0xffda45,0x30ffbc,0x59e8ff,0xa290ff,0xf683ff];
  rainbow.forEach((c,j)=>strip((j-3)*.235,-35,15,light(c),.038));
  for(const d of [-1,1]){strip(d,-35,15,light(0xffda7a),.115);strip(.88*d,-35,15,light(0x5bffff),.022)}
 }
 let last=-1;
 return state=>{
  if(state.land===last?.land&&last.rev===state.land.revision)return;
  last={land:state.land,rev:state.land.revision};
  for(const g of [geo,...markings]){
   const p=g.attributes.position,c=g.attributes.color;
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),z=p.getZ(j),y=state.land.surface(x,z);p.setY(j,y+(c?-.004:.025));
    if(c){const diff=y-state.land.base(x,z);c.setXYZ(j,...(diff>.17?[1.75,.29,.46]:diff<-.09?[.58,.38,.81]:[1,1,1]))}
   }
   p.needsUpdate=true;if(c){c.needsUpdate=true;geo.computeVertexNormals()}
  }
 }
}
export async function district(scene,s,ctx){
 const {root,base,sky,slate,rubble,stone,disc,trim,neon,shade}=ctx,i=s.stage;
 const fog=new T.FogExp2([0xffceb4,0x92e5d7,0x6857b1,0x963878][i],[.022,.019,.017,.019][i]);scene.fog=fog;
 const structures=s.land.blocks.map(b=>{
  const template=floor(b,i);
  const parts=b.pieces.map(()=>{const o=template.clone();root.add(o);return o});
  return {parts}
 });
 const platforms=[];
 const surface=slate.clone();
 if(!i){
  const [asphalt,building,mid,taxi]=await Promise.all([texture('asphalt.jpg'),model('art-deco-skyscraper'),model('new-york-city-building'),model('yellow-taxi-cab')]);
  surface.map=asphalt;surface.normalMap=null;surface.color.setHex(0xa4abc0);
  for(const d of [-1,1]){
   for(let j=0;j<7;j++){
    const z=6-j*7.7;
    plant(root,j%2?building:mid,d*(j<3?11.4:8.3),-.16,z,7.35,j%2?21+j:11+j,7.4,d*1.57);
    const x=d*3.58;
    rod(base,shade,[x,0,z],[x,3.65,z],.048);rod(base,shade,[x,3.62,z],[x-d*.81,3.85,z],.045);
    box(base,light(0xffeea7),x-d*.82,3.83,z,.53,.07,.18);
    if(j%2)glow(root,0xffc365,x-d*.82,3.81,z,.96,.62)
   }
   for(let j=0;j<3;j++){
    const x=d*(4.9+j*5.2),y=7+Math.sin(j*5.19+d)*6;
    plant(root,building,x,-1,-39-j%3*4,5.2,y*2+5,6);
    
   }
  }
  plant(root,taxi,-2.81,.05,-2.91,1.83,1.36,4.27,-.42);
  plant(root,taxi,2.28,.03,-19.42,1.73,1.3,4.6,.33);
  for(let j=0;j<110;j++){
   const x=2.7+Math.random()*1.05,z=Math.random()*22-16,d=.04+Math.random()*.16;
   stone(base,j%2?x:-x,.075,z,d,d*.64,d)
  }
  for(const x of [-3.32,3.32]){
   box(base,shade,x,2.85,-4.57,.33,.97,.3,.034);
   for(let j=0;j<3;j++)box(base,j?0x4f5145:light(0xff361a),x,3.15-j*.3,-4.395,.19,.19,.07,.023)
   glow(root,0xff2812,x,3.15,-4.37,.7,.77)
  }
  rod(base,shade,[-3.57,3.52,-4.57],[3.57,3.52,-4.57],.037)
 }
 const moving=[];
 if(i===1){
  const leaf=[0x19693a,0x519338,0x286c49,0x8fad31].map(c=>paint(c,.02,.87));
  const bark=paint(0x613b28,.12,.86);
  function acacia(x,z,h){
   const y=s.land.base(x,z)-.31;
   rod(base,bark,[x,y,z],[x+.4,y+h*.59,z],h*.049);
   for(let n=0;n<6;n++){
    const a=n*2.39+x,dx=Math.cos(a)*h*.41,dz=Math.sin(a)*h*.41;
    const p=V(x+dx,y+h*(.77+.19*Math.sin(n*1.97)),z+dz);
    rod(base,bark,[x+.4,y+h*.55,z],p.toArray(),.097);
    for(let k=0;k<4;k++){
     const o=stone(base,p.x+Math.sin(k*2)*h*.18,p.y+.19*k,p.z+Math.cos(k*2)*h*.16,h*.31,h*.108,h*.26,leaf[(n+k)%4]);
     o.rotation.set(.05,k+x,.097)
    }
   }
  }
  for(const d of [-1,1]){
   for(let j=0;j<8;j++){
    const x=d*(7+Math.sin(j*.9)+Math.random()*1.6),z=6-j*3.95;
    acacia(x,z,3+Math.random()*3.56);
    stone(base,d*10,-.5,z,4.1,4.56,4.7)
   }
   for(let j=0;j<15;j++){
    const x=(Math.random()*14+.23)*d,z=-18-j*.87,h=6+Math.random()*12,w=.8+Math.random();
    disc(base,shade,x,h*.48,z,w,h,8);
    for(let l=0;l<10;l++){
     const a=l*TAU/10;
     box(base,l%3?trim:neon,x+Math.cos(a)*w,.51*h,z+Math.sin(a)*w,.087,.96*h,.092)
    }
    disc(base,trim,x,h,z,w*1.17,.48,10);disc(base,neon,x,h-.55,z,w*1.07,.092);
    add(base,new T.Mesh(new T.ConeGeometry(w*1.1,1.91,9),trim),x,h+1,z);
    rod(base,neon,[x,h,z],[x+.01,h+2.7,z],.044)
   }
   for(let n=0;n<240;n++){
    const z=Math.random()*20-16,x=d*(Math.random()*3+3.57);
    const y=s.land.surface(x,z),h=.09+Math.random()*.55;
    const grass=add(base,new T.Mesh(new T.ConeGeometry(.07,h,4),leaf[n%4]),x,y+h*.45,z);
    grass.rotation.z=.8*Math.sin(n)
   }
  }
  const river=new T.MeshPhysicalMaterial({color:0x17999e,metalness:.34,roughness:.19,transparent:true,opacity:.74});
  const water=box(root,river,0,.175,-2,13,.06,23);moving.push(t=>water.position.y=.19+.036*Math.sin(t*2.65));
  for(let j=0;j<45;j++){
   const z=-10+j*.34;
   box(base,light(0x88f2da),1.8*Math.sin(j*3.7),.22,z,.11+Math.random()*.44,.011,.026)
  }
 }
 if(i===2){
  const metal=paint(0x7368c3,.79,.19),gold=paint(0xf5b343,.6,.29);
  for(let j=0;j<18;j++){
   const z=4-j*2.1,[x,r]=span(i,z),y=s.land.base(x,z);
   for(const d of [-1,1]){
    const u=x+d*(r+.33);
    box(base,trim,u,y-.72,z,.33,1.55,.62,.055);
    box(base,neon,u,y+.062,z,.29,.09,.52);
    if(j%4===3){
     const h=5.53+j*.36;
     rod(base,gold,[u,y-3,z],[u+d*1.82,y+h*.76,z],.26);
     for(let l=0;l<6;l++){
      box(base,gold,u+d*1.83,y+h*.76+.25*l,z,.87-.091*l,.43,.72-.066*l,.054)
     }
     add(base,new T.Mesh(new T.ConeGeometry(.29,2.05,7),gold),u+d*1.83,y+h*.76+2.34,z);
     glow(root,0xffc263,u+d*1.83,y+h*.76,z,1.25,.82);
     for(let a=0;a<12;a++){
      const pt=k=>[x+(u+d*1.82-x)*Math.cos(k*Math.PI/24),y+h*.76+(h*.24+1)*Math.sin(k*Math.PI/24),z];
      rod(base,gold,pt(a),pt(a+1),.18);
      const below=k=>pt(k).map((v,j)=>j===1?v-.25:v);
      rod(base,neon,below(a),below(a+1),.04)
     }
     
    }
   }
  }
  for(let j=0;j<44;j++){
   const x=Math.sin(j*1.39)*18,y=5+Math.sin(j)*4,z=-33-Math.cos(j)*5;
   box(sky,trim,x,y*.5,z,.67,y+9,.74);
   add(sky,new T.Mesh(new T.ConeGeometry(.54,3.8,5),trim),x,y+5.72,z)
  }
  for(let j=0;j<5;j++){
   const o=add(root,new T.Mesh(new T.TorusGeometry(6.61+j*.63,.067,8,64),j%2?trim:neon),0,3,-23);
   moving.push(t=>{o.rotation.y=Math.sin(t*.51+j)*.65;o.rotation.x=Math.cos(j+t*.38)*.31})
  }
  for(let j=0;j<265;j++){
   const u=Math.random()*74-37,z=Math.random()*48-38;
   stone(sky,u,-13+Math.random()*7,z,1.67,2.13,1.33,metal)
  }
 }
 if(i===3){
  const glass=paint(0x6746aa,.65,.28),gem=light(0xf349d2);
  for(let j=0;j<146;j++){
   const z=Math.random()*38-30,x=(j%2?1:-1)*(7+Math.random()*13),y=Math.random()*20-8,r=.21+Math.random()**3*2.1;
   const o=stone(j<26?root:sky,x,y,z,r,r*1.5,r,j%3?glass:rubble);
   if(j<26)moving.push(t=>{o.position.y=y+.63*Math.sin(t+j);o.rotation.y=j+t*.29})
  }
  for(let j=0;j<8;j++){
   const o=add(root,new T.Mesh(new T.TorusGeometry(5.1+j*.78,j%2?.06:.21,6,64,5.22),j%2?gem:trim),.41,3.36,-16-j*1.13);
   moving.push(t=>{o.rotation.z=t*(j%2?.18:-.24)+j*4;o.rotation.y=.38*Math.sin(t*.4+j)})
  }
  for(let j=0;j<8;j++){
   const a=j*TAU/8;
   const o=group(root,Math.cos(a)*10,Math.sin(a)*8+2,-21);
   for(let n=0;n<6;n++){
    const y=1.41+Math.sin(n*2.43)*1.1;
    box(o,glass,n-3,y,-1,.87,8+y,1.12);
    box(o,gem,n-3,y,.01,.061,7+y,.087)
   }
   batch(o);o.rotation.z=a+Math.PI/2
  }
 }
 const sync=ground(s,root,surface);
 for(const [x,z,r,y] of s.map.pads){
  const g=group(root,x,s.land.surface(x,z),z);platforms.push(g);
  for(let j=0;j<10;j++){
   const a=TAU*j/10;
   stone(g,r*.69*Math.sin(a),y*.24,r*.69*Math.cos(a),r*.57,y*.61,r*.53)
  }
  disc(g,slate,0,y-.11,0,r,.22,14);batch(g)
 }
 batch(base);batch(sky);base.children.forEach(m=>m.receiveShadow=true);
 // Clip scenery only. A moving camera near plane would slice through the
 // playable surface, especially when a slam leaves a deep crater.
 const cutaway=new T.Plane();
 base.traverse(o=>{
  if(!o.isMesh)return;
  o.material=o.material.clone();
  o.material.clippingPlanes=[cutaway]
 });
 function update(state,cam,t){
  const forward=cam.getWorldDirection(V());
  cutaway.setFromNormalAndCoplanarPoint(forward,cam.position.clone().addScaledVector(forward,cam.userData.cutaway||.12));
  moving.forEach(f=>f(t));
  sync(state);
  // During close combat the camera can move across the street. Check both
  // silhouettes against falling floors, including the rotating outer corners.
  const sight=[state.me,...state.opponents()].map(b=>state.center(b).sub(cam.position));
  structures.forEach(({parts},j)=>{
   const b=state.land.blocks[j];
   b.pieces.forEach((f,k)=>{
    const o=parts[k];o.position.copy(f.p);o.rotation.set(.04*f.twist,f.twist,f.turn);o.scale.y=f.squash;
    const t=state.me.p.clone().sub(cam.position);const v=f.p.clone().sub(cam.position);
    const l=v.dot(t)/t.lengthSq();
    if(sight.length){
     o.visible=!sight.some(ray=>{
      const p=v.dot(ray)/ray.lengthSq();
      return p>-.25&&p<1.015&&v.clone().addScaledVector(ray,-p).length()<b.width*.58+.34
     })
    }else o.visible=f.p.z<state.me.p.z+1.52&&!(l>-.2&&l<.98&&v.addScaledVector(t,-l).length()<b.width*.85)
   })
  });
  platforms.forEach((o,j)=>{const p=state.map.pads[j];o.position.y=state.land.surface(p[0],p[1])})
 }
 return {update,platforms,fog,structures}
}
