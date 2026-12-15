import * as T from 'three';
import {V,group,add,glow,light,orb,canvasMap} from './art.js?g02';
const dimensions={
 siege:[2.48,.59,.87,.87,.45],scout:[2.11,.257,.58,.99,.23],
 tit:[2.25,.34,.61,1.04,.326],web:[1.77,.19,.56,.95,.153],iron:[2.02,.235,.59,.94,.18],
 cat:[1.92,.205,.79,.92,.18],doc:[2,.21,.59,.92,.19],quill:[1.9,.21,.59,.93,.17],
 hulk:[2.57,.47,1.2,1.45,.45],tree:[2.54,.34,.64,1.01,.31],fox:[1.02,.14,.32,.44,.12],
 thor:[2.05,.245,.57,1.08,.19],vision:[1.93,.208,.54,1,.19],corvus:[2.04,.26,.67,1,.22],
 buck:[2.13,.24,.64,1,.19],rhodes:[2.03,.264,.65,.96,.23],drax:[2.02,.24,.59,.94,.21],
 wing:[1.92,.224,.4,.95,.19],wong:[1.76,.186,.45,.86,.16],loki:[2,.25,.6,1,.22]
};
const texLoader=new T.TextureLoader();
export async function texture(n,color=true){
 const t=await texLoader.loadAsync('./assets/'+n);
 if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
const dark=canvasMap(64,64,c=>{const a=c.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#130e17bd');a.addColorStop(1,'#130e1700');c.fillStyle=a;c.fillRect(0,0,64,64)});
const smooth=T.MathUtils.smoothstep;
export async function ensemble(scene){
 const [meta,data]=await Promise.all(['json','bin'].map(async n=>{const r=await fetch('assets/cast.'+n+'?melee02');if(!r.ok)throw Error(n);return n==='json'?r.json():r.arrayBuffer()}));
 const tex={},cast={};
 await Promise.all([...new Set(Object.values(meta).flat().map(m=>m[0]))].map(async n=>{tex[n]=await texture(n)}));
 function read([name,offset,count]){
  const a=new T.InterleavedBuffer(new Float32Array(data,offset,count*5),5),g=new T.BufferGeometry();
  g.setAttribute('position',new T.InterleavedBufferAttribute(a,3,0));g.setAttribute('uv',new T.InterleavedBufferAttribute(a,2,3));g.computeVertexNormals();
  return [g,new T.MeshPhongMaterial({map:tex[name],side:T.DoubleSide,shininess:24,specular:0x353239,alphaTest:.28})]
 }
 for(const id of Object.keys(dimensions).filter(k=>meta[k])){
  const [h,w,hx,hy,seam]=dimensions[id],root=group(scene),base=group(root),bones=[],arms=[],legs=[];
  const bone=(p,...xyz)=>{const b=add(p,new T.Bone(),...xyz);bones.push(b);return b};
  const sy=h*.797,hip=bone(base,0,h*.49,0),chest=bone(hip,0,h*.1,0),head=bone(chest,0,h*.26,0);
  for(const sign of [1,-1]){
   const shoulder=bone(chest,w*sign,sy-h*.59,0);
   const elbow=bone(shoulder,(hx-w)*.54*sign,(hy-sy)*.54,0);arms.push([shoulder,elbow]);
   const thigh=bone(hip,sign*h*.068,0,0);legs.push([thigh,bone(thigh,0,-h*.24,0)])
  }
  base.updateMatrixWorld(true);const rig=new T.Skeleton(bones);rig.calculateInverses();
  const mats=[];
  for(const item of meta[id]){
   const [g,m]=read(item);mats.push(m);
   if(id==='loki'){add(base,new T.Mesh(g,m));continue}
   if(['iron','cat','tit','rhodes'].includes(id)){m.shininess=42;m.specular.setHex(0x746b61)}
   const a=g.attributes.position,I=[],W=[];
   for(let i=0;i<a.count;i++){
    const u=a.getX(i),x=Math.abs(u),y=a.getY(i),z=a.getZ(i),b=u>0?3:7;
    let j=0,k=1,f=smooth(y/h,.48,.63);
    if(item[0]==='web2.png'||(['thor','vision','doc','corvus'].includes(id)&&z<-.145&&y<h*.82&&x<.67)){j=k=1}
    else if(y>h*.83&&x<w){j=1;k=2;f=smooth(y/h,.82,.91)}
    else if((id==='doc'||id==='wong'||id==='thor'||id==='corvus'||id==='tree')&&y<h*.43){j=k=0}
    else if(x>seam&&(y>h*.454||x>Math.max(w*1.32,.201*h))&&y<h*.87){
     if(y<sy-.12&&x<seam+.093&&y<h*.56){j=k=0}else{
     const along=((x-w)*(hx-w)+(sy-y)*(sy-hy))/((hx-w)**2+(sy-hy)**2);
     j=1;k=b;f=smooth(x,seam,w*1.23);
     if(x>w*1.2||along>.4){j=b;k=b+1;f=smooth(along,.41,.62)}}
    }else if(y<h*.512){j=b+2;k=j+1;f=smooth(-y/h,-.32,-.2);if(y>.38*h){j=0;k=b+2;f=smooth(-y/h,-.512,-.39)}}
    I.push(j,k,0,0);W.push(1-f,f,0,0)
   }
   // Weld UV seams, then diffuse weights over adjacent triangles.
   if(id==='tit'){
    // Curl the fingertips into the palms in bind space.
    for(let j=0;j<a.count;j++){
     const x=a.getX(j),y=a.getY(j);
     if(Math.abs(x)<.49||y>1.06)continue;
     const theta=Math.min(2.52,(1.06-y)*16);
     const r=.061+(Math.abs(x)-.59)*.62;
     a.setX(j,Math.sign(x)*(.54+r*Math.cos(theta)));
     a.setY(j,1.06-r*Math.sin(theta))
    }
    g.computeVertexNormals()
   }
   const nodes=new Map(),refs=[];
   for(let i=0;i<a.count;i++){
    const key=[a.getX(i),a.getY(i),a.getZ(i)].map(x=>Math.round(x*500)).join();
    if(!nodes.has(key)){
     const weights=new Float32Array(bones.length);
     for(let j=0;j<2;j++)weights[I[i*4+j]]+=W[i*4+j];
     nodes.set(key,{weights,neighbors:new Set()})
    }
    refs.push(nodes.get(key))
   }
   for(let i=0;i<a.count;i+=3)for(let j=i;j<i+3;j++)for(let k=i;k<i+3;k++)if(j!==k)refs[j].neighbors.add(refs[k]);
   for(let pass=0;pass<4;pass++){
    for(const node of nodes.values()){
     const e=node.next=new Float32Array(node.weights.length);
     for(const other of node.neighbors)for(let k=0;k<e.length;k++)e[k]+=other.weights[k];
     for(let k=0;k<e.length;k++)e[k]=e[k]*.58/Math.max(1,node.neighbors.size)+.42*node.weights[k]
    }
    for(const n of nodes.values())n.weights=n.next
   }
   for(let i=0;i<refs.length;i++){
    const weights=refs[i].weights,sorted=Array.from(weights.keys()).sort((a,b)=>weights[b]-weights[a]);let sum=0;
    for(let j=0;j<4;j++){I[4*i+j]=sorted[j];sum+=weights[sorted[j]]}
    for(let j=0;j<4;j++)W[4*i+j]=weights[sorted[j]]/sum
   }
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));
   const obj=add(base,new T.SkinnedMesh(g,m));obj.castShadow=true;obj.frustumCulled=false;obj.bind(rig,new T.Matrix4());
  }
  const shade=add(scene,new T.Mesh(new T.PlaneGeometry(2.36,1.39),new T.MeshBasicMaterial({map:dark,transparent:true,depthWrite:false})));shade.rotation.x=-Math.PI*.5;
  const fist=add(arms[0][1],new T.Group(),(hx-w)*.46,(hy-sy)*.46,.03);
  if(id==='vision')glow(head,0xffdc49,0,.16,.175,.34);
  if(id==='tit')glow(fist,0xc274ff,0,.07,.095,.59,.72);
  const jets=[];
  if(id==='iron'||id==='rhodes'){
   for(const [a,b] of legs){const j=group(b,0,-.236*h,0);
    orb(j,light(0x61efff),0,-.32,0,.06,.41,.06);orb(j,light(0xffffff),0,-.23,0,.045,.33,.045);glow(j,0x23aaff,0,-.14,0,.88);jets.push(j)}
  }
  const hero=cast[id]={root,id,h,fist,shade,mats,arms,legs,head,chest,hip,jets,x:root.position,hand:()=>fist.getWorldPosition(V()),body:()=>base.localToWorld(V(0,h*.64,0)),
   show(p,yaw=0,sz=1){
    root.visible=true;root.position.copy(p);root.rotation.set(0,yaw,0,'YXZ');root.scale.setScalar(sz);
    return hero
   },
   strike(a){
    const u=Math.min(1,a.age/a.wind),post=Math.max(0,a.age-a.wind);
    const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
    const drive=smooth((u-.5)*2)*(1-smooth((post-.065)/.24));
    const coil=Math.sin(u*Math.PI),sweep=a.kind==='hook'?-1:a.kind==='split'?1:0;
    const lift=a.kind==='lift',slam=a.kind==='slam';
    const up=lift?-1:slam?1:0;
    const follow=Math.sin(Math.PI*Math.min(1,post/.31));
    hip.position.y-=(lift?.27:slam?.035:.14)*drive+(lift?.3:.17)*coil+(slam?.17:lift?-.08:0)*follow;
    chest.rotation.set(.27+(lift?.06:slam?.54:.28)*drive+.32*coil+(slam?.31:lift?-.32:0)*follow,
     .59*coil-(.71+.22*sweep)*drive+.58*sweep*coil-.29*follow,.25*sweep*drive);
    head.rotation.set(-chest.rotation.x*.58,-chest.rotation.y*.66,.08*coil);
    arms[1][0].rotation.set(-1.12+(.6+.57*sweep)*drive,-.28,.35);
    arms[1][1].rotation.set(-1.63+.31*drive,0,0);
    legs[0][0].rotation.x-=(lift?.82:.46)*drive;legs[1][0].rotation.x+=.45*drive;
    legs[0][1].rotation.x+=(lift?.86:.48)*drive;
    // Solve shoulder and elbow in chest space. Never stretch the gauntlet to a remote target.
    const [shoulder,elbow]=arms[0];
    const to=chest.worldToLocal(a.aim.clone()).sub(shoulder.position);
    to.x+=sweep*follow*.48;to.y-=up*follow*.52;
    const guard=V(.12-sweep*.46*coil,-.19+up*.64*coil,.4-.55*coil);
    const axis=guard.lerp(to,drive),length=axis.length();
    axis.normalize();
    const first=elbow.position.length(),second=fist.position.length();
    const len=Math.max(.14,Math.min(first+second-.0001,length));
    const along=(first*first-second*second+len*len)/(2*len);
    const normal=V(.68,-1,-.55);
    normal.addScaledVector(axis,-normal.dot(axis)).normalize();
    const bend=normal.multiplyScalar(Math.sqrt(Math.max(0,first*first-along*along))).addScaledVector(axis,along);
    shoulder.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),bend.clone().normalize());
    const fore=axis.multiplyScalar(len).sub(bend).applyQuaternion(shoulder.quaternion.clone().invert());
    elbow.quaternion.setFromUnitVectors(fist.position.clone().normalize(),fore.normalize());
    return hero
   },
   recoil(b,time){
    const r=b.recoil,t=(time-r.t)/.48;
    if(t<0||t>=1)return;
    const weight=Math.sin(Math.PI*Math.sqrt(t))*(1-t*.55);
    const angle=Math.atan2(r.dir.x,r.dir.z);
    root.rotation.y=angle+Math.PI;
    chest.rotation.x-=weight*(r.kind==='slam'?-.85:.68);
    chest.rotation.z+=weight*(r.kind==='hook'?-.54:.34);
    head.rotation.x-=.36*weight;
    for(const [i,[a]] of arms.entries()){
     a.rotation.z+=(i?-1:1)*weight*.71;
     legs[i][0].rotation.x-=weight*(i?.66:.24)
    }
   },
   pose(t,cast=0,run=0,duck=0,wind=0,lift=0){
    const gait=Math.sin(15*t)*run;
    hip.position.y=h*(.49-duck*.127+.022*Math.abs(gait))+.019*Math.sin(3*t);
    chest.rotation.set(.31*run+.53*duck-.16*lift-.29*wind,cast*.39+.15*gait-wind*.5,.08*wind);
    head.rotation.set(-.17*run-.26*duck,-chest.rotation.y*.64,0);
    for(let i=0;i<2;i++){
     const d=i?-1:1,[a,b]=arms[i],k=cast*(i?.41:1),[l,r]=legs[i];
     a.rotation.set(-1.58*k+.72*gait*d+wind*(i?-.7:.93)-lift*(i?1.13:2.48),.1*d,-d*(Math.atan2(hx-w,sy-hy)-.27-.29*duck-.28*wind),'YXZ');
     b.rotation.set(-.44-.48*run+.33*k-.56*wind,0,0);
     l.rotation.set(-.84*duck+.73*gait*d-.16+.24*lift*d,.03*d,d*(.077+.16*cast+.21*duck));
     r.rotation.x=.16+1.49*duck+Math.max(0,-gait*d)*.75+.28*lift
    }
    for(const j of jets)j.scale.y=.63+.67*run+Math.sin(52*t)*.12;
    shade.visible=root.position.y<2;shade.position.set(root.position.x,.028,root.position.z);
    shade.material.opacity=Math.max(.1,1-root.position.y*.42);return hero
   }};
  if(id==='thor'){
   const axe=add(scene,new T.Mesh(...read(meta.axe[0])));axe.scale.setScalar(2.4);hero.axe=axe
  }
 }
 const storm=add(scene,new T.Mesh(...read(meta.axe[0])));storm.visible=false;storm.scale.setScalar(2.4);
 return {cast,storm}
}
