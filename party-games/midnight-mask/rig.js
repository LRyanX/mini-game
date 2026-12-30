import * as T from 'three'
// All pivots in model heights. The seven source meshes have different proportions.
const profiles={
 // neck,neckZ,eyeX,eyeY,eyeZ,mouthY,mouthZ,shoulderX,Y,Z,hipX,Y,Z,earY
 cat:[.55,.09,.087,.785,.265,.649,.329,.096,.45,.13,.184,.245,-.11,.88],
 raccoon:[.54,.10,.102,.79,.289,.64,.351,.106,.445,.141,.19,.26,-.11,.88],
 rabbit:[.35,.124,.082,.575,.278,.46,.312,.077,.314,.15,.167,.19,-.079,.65],
 hamster:[.52,.10,.131,.781,.319,.64,.391,.124,.435,.279,.159,.146,.16,.88],
 penguin:[.582,.035,.10,.84,.257,.697,.39,.262,.563,.01,.133,.107,.092,1],
 fox:[.451,.369,.076,.69,.565,.533,.716,.089,.324,.232,.085,.31,-.06,.754],
 dog:[.452,.29,.085,.846,.528,.659,.691,.139,.388,.067,.14,.339,-.41,.89]
}
const cache=new Map(),cl=x=>Math.max(0,Math.min(1,x)),mix=(a,b,x)=>a+(b-a)*x
function S(a,b,x){x=cl((x-a)/(b-a));return x*x*(3-2*x)}
const orb=new T.SphereGeometry(1,16,10),dark=new T.MeshBasicMaterial({color:0x261426}),pink=new T.MeshBasicMaterial({color:0xff6075})
export function fit(animal,src,actor,size,cap,detail){
 const [ny,nz,ex,ey,ez,my,mz,ax,ay,az,hx,hy,hz,ear]=profiles[animal]
 const long=animal==='fox'||animal==='dog',seed=animal==='hamster',fin=animal==='penguin',bun=animal==='rabbit'
 const root=new T.Group();root.scale.setScalar(size);actor.add(root)
 const bones=[]
 function pivot(parent,x=0,y=0,z=0){
  const o=new T.Bone();parent.add(o);bones.push(o);o.position.set(x,y,z);return o
 }
 const base=pivot(root),head=pivot(base,0,ny,nz),tail=pivot(base,0,.29,long?hz:-.19)
 const legs=[-1,1].map(k=>{
  const fore=pivot(base,k*ax,ay,az),paw=pivot(fore,0,fin?-.29:seed?-.024:-ay*.72,seed?.08:0)
  const leg=pivot(base,k*hx,hy,hz),foot=pivot(leg,0,-hy*.7,0)
  const eye=pivot(head,k*ex,ey-ny,ez-nz),earTip=pivot(head,k*.13,ear-ny,(bun?.10:nz)-nz)
  return {fore,paw,leg,foot,eye,earTip,k}
 })
 let data=cache.get(animal)
 if(!data){
  const obj=src.obj;obj.updateMatrixWorld(true)
  let parts=[];obj.traverse(o=>{if(o.isMesh)parts.push(o)})
  data=parts.map(body=>{
  let geo=body.geometry.clone().applyMatrix4(body.matrixWorld).translate(-src.mid.x,-src.min,-src.mid.z)
  const unit=1/src.size.y;geo.scale(unit,unit,unit);geo.translate(animal==='raccoon'?.074:animal==='cat'?.0204:0,0,0)
  let a=geo.attributes.position,ids=[],w=[]
  for(let i=0;i<a.count;i++){
   const x=Math.abs(a.getX(i)),y=a.getY(i),z=a.getZ(i),j=a.getX(i)<0?3:9
   let top=S(ny-.084,ny+.075,y)*(long?S(nz-.21,nz-.01,z):1)
   let tip=S(ear-.025,ear+.065,y)*(fin?0:S(.025,.087,x))
   let blink=body.name.endsWith('_eyes')?1:S(.092,.048,Math.hypot(x-ex,y-ey))*S(ez-.095,ez-.026,z)
   tip*=1-blink
   let sw=long?S(hz-.082,hz-.226,z)*S(.18,.34,y):bun?S(-.197,-.294,z):0
   let arm=S(ay+.027,ay*.52,y)*S(az-.115,az-.014,z)*S(.004,.056,x)
   if(fin)arm=S(.245,.332,x)*S(.65,.46,y)
   if(seed)arm=S(.30,.384,z)*S(.542,.46,y)*S(.235,.37,y)*S(.003,.053,x)
   if(!long&&!fin&&!seed)arm*=S(.211,.112,x)*S(.37,.212,z)
   let back=S(hy+.02,hy*.42,y)*(long?S(-.045,-.20,z-az):S(.093,.167,x))
   if(fin||seed)back=S(.139,.056,y)*S(-.08,.05,z)
   // The striped tail curls around the toes. Keep the forward loop anchored to the body.
   if(animal==='cat'||animal==='raccoon'){
    let curl=S(.14,.065,y)*S(.148,.237,z)*S(.005,.086,a.getX(i))
    arm*=1-curl;back*=1-Math.max(curl,S(.04,.18,z))
   }
   let front=arm>back,amount=Math.max(arm,back)*(1-top)*(1-sw)
   let ankle=front?S(ay*.4,ay*.19,y):S(hy*.38,hy*.16,y)
   if(seed||fin)ankle=0
   if(top>.001){
    ids.push(0,1,j+4,j+5);w.push(1-top,top*(1-blink-tip),top*blink,top*tip)
   }else{
    let b=front?j:j+2
    ids.push(0,b,b+1,2);w.push(1-amount-sw,amount*(1-ankle),amount*ankle,sw)
   }
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4))
  return {geo,mat:body.material}});cache.set(animal,data)
 }
 // Bind in model space, independently of where the grandstand / vehicle is placed.
 base.updateMatrixWorld(true);const rig=new T.Skeleton(bones)
 for(const part of data){
 const mesh=new T.SkinnedMesh(part.geo,part.mat);root.add(mesh)
 mesh.bind(rig,new T.Matrix4())
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.53,0),1.55)}
 head.add(cap);cap.position.set(0,(bun?.716:long?.85:.931)-ny,(long?nz+.084:bun?.119:.043)-nz)
 cap.rotation.x=.085
 function ball(parent,x,y,z,w,h,d,m=dark){
  let b=new T.Mesh(orb,m);parent.add(b);b.position.set(x,y,z);b.scale.set(w,h,d);return b
 }
 let lips,tongue,smile
 if(detail){
  lips=ball(head,0,my-ny,mz-nz,.045,.04,.014)
  // A broad upturned grin, with each corner rising as the eyes crinkle.
  const shape=new T.Shape()
  shape.moveTo(-.059,.021);shape.quadraticCurveTo(0,.001,.059,.021)
  shape.bezierCurveTo(.047,-.056,-.047,-.056,-.059,.021)
  smile=new T.Mesh(new T.ShapeGeometry(shape,10),dark)
  head.add(smile);smile.position.set(0,my-ny,mz-nz+.022)
  ball(smile,0,-.021,.004,.028,.011,.003,pink)
  for(const a of legs){
   let bend=new T.QuadraticBezierCurve3(new T.Vector3(-.041,0,0),new T.Vector3(0,.067,.009),new T.Vector3(.041,0,0))
   let lid=new T.Mesh(new T.TubeGeometry(bend,12,.011,6),dark)
   lid.position.set(a.k*ex,ey-ny-.012,ez-nz+.044)
   lid.rotation.y=a.k*.27;head.add(lid);a.lid=lid
  }
  tongue=ball(lips,0,-.47,.72,.65,.38,.36,pink)
  for(let a of legs)a.brow=ball(head,a.k*ex,ey-ny+.08,ez-nz-.015,.048,.012,.022)
 }
 function pose(t,p,gait,cheer,ouch,reaching,clap,lean,blink,look,driving,wind){
  const wave=Math.sin(gait),nod=Math.sin(p),joy=cheer,alert=Math.max(ouch,joy),run=t
  head.rotation.set(-.064-.03*joy+.22*ouch+.044*nod+.056*run*Math.cos(gait*2)+lean*.22,look+.095*Math.sin(p*.62),.066*Math.sin(p*.8)+.16*ouch*Math.sin(14*p*.22)-.061*joy,'YXZ')
  tail.rotation.y=.32*Math.sin(p*1.45)+.19*wave*run;tail.rotation.x=.12*nod+.33*joy
  cap.rotation.z=-.15+.082*Math.sin(p*1.76)+.22*joy
  if(detail){
   smile.visible=joy>.23;smile.scale.setScalar(.7+.3*joy);lips.visible=ouch>.16
   lips.scale.set(.018+joy*.044+ouch*.017,.009+alert*.037,.021)
   tongue.visible=joy>.22
  }
  for(const a of legs){
   const {k,fore,paw,leg,foot,eye,earTip,brow}=a
   let stride=k*wave*run,up=Math.max(0,stride),lift=cl(joy+reaching*(k<0?1:.51))
   // Diagonal pairs trot together. Bend the ankle only on the recovery stroke.
   let swing=k*Math.cos(gait)*run,frontLift=Math.max(0,swing),backLift=Math.max(0,-swing)
   let raise=(lift+clap*.46+ouch*.64)*(long?.81:fin?1.25:seed?.74:.37)
   fore.rotation.set((seed?-.39:-1)*(raise*.98+driving*.32+stride*(long?.77:.45)+clap*.29),-k*clap*.28,k*(.075+raise*(fin?.9:seed?.55:.88)+.19*nod*joy+.18*up-.142*clap*(1+Math.cos(p*3.5))))
   paw.rotation.x=-.54*frontLift-.34*lift;fore.position.y=ay+.044*frontLift
   leg.rotation.x=stride*(long?.72:.36)+joy*.15;foot.rotation.x=.68*backLift
   leg.rotation.z=k*(joy*.122+ouch*.118);leg.position.y=hy+backLift*.044
   earTip.rotation.x=-.28*wind+.082*Math.sin(p*2.2+k)+ouch*.28
   earTip.rotation.z=-k*(.27*ouch+.112*joy+.068*wave*run)
   eye.scale.z=detail&&joy>.55?.38:1;eye.scale.y=detail&&joy>.55?.058:Math.max(.075,(1-.94*blink)*(1+.23*ouch-.53*joy))
   eye.scale.x=1+.14*ouch;eye.rotation.z=k*(.29*ouch-.171*joy)
   if(brow){a.lid.visible=joy>.55;brow.visible=ouch>.18;brow.rotation.z=k*(.4*ouch-.22*joy);brow.position.y=ey-ny+.074+.014*alert}
  }
 }
 return {pose,hand:legs[0].paw,head}
}
