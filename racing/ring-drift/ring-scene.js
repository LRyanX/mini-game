import * as T from 'three'
import { shortcutGateSpeed, shortcutWidth } from './ring-shortcuts.js'

export function buildRingBridges(scene,at,routes,asphalt,clearance,english) {
 const steel=new T.MeshStandardMaterial({color:0x425452,metalness:.43,roughness:.57})
 const road=new T.MeshStandardMaterial({color:0x544c40,map:asphalt,roughness:.74,side:T.DoubleSide})
 const gold=new T.MeshStandardMaterial({color:0xeeb951,emissive:0x795315,emissiveIntensity:.38,roughness:.52,side:T.DoubleSide})
 const edge=new T.MeshStandardMaterial({color:0x59655b,side:T.DoubleSide,roughness:.86})
 const boxes=new T.BoxGeometry()
 const span=new T.Vector3()
 const before=new T.Vector3()
 function rect(atPosition,s,x,y,w,h,d,mat) {
  const p=atPosition(s,x,y), mesh=new T.Mesh(boxes,mat)
  mesh.position.copy(p);mesh.rotation.set(p.g,-p.t,0,'YXZ');mesh.scale.set(w,h,d);scene.add(mesh)
 }
 function pole(top,bottom,width) {
  const mesh=new T.Mesh(boxes,steel)
  span.set(bottom.x-top.x,bottom.y-top.y,bottom.z-top.z)
  mesh.position.copy(before.copy(top).addScaledVector(span,.5))
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),span.clone().normalize())
  mesh.scale.set(width,span.length(),width);scene.add(mesh)
 }
 function ribbon(branch,from,to,x1,x2,y1,y2,mat) {
  const count=Math.ceil((to-from)/3),pos=[],uv=[],indices=[]
  for(let i=0;i<=count;i++){
   const s=from+(to-from)*i/count
   for(const [index,x,y] of [[0,x1,y1],[1,x2,y2]]){
    const p=branch(s,x,y)
    pos.push(p.x,p.y,p.z);uv.push(index,s*.12)
   }
   if(i){const n=2*i;indices.push(n-2,n-1,n,n,n-1,n+1)}
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  scene.add(new T.Mesh(geometry,mat))
 }
 function sign(r,i) {
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=196
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#1b2117';ctx.fillRect(0,0,640,196)
  ctx.strokeStyle='#ebb74e';ctx.lineWidth=14;ctx.strokeRect(7,7,626,182)
  ctx.fillStyle='#ffe4a1';ctx.font='800 71px Arial';ctx.textAlign='center'
  ctx.fillText((r.side===1?'':'‹  ')+(english?'CUT '+(i+1):'高架近道 '+(i+1))+(r.side===1?'  ›':''),320,91)
  ctx.fillStyle='#f5f4df';ctx.font='600 38px Arial'
  ctx.fillText('≤ '+Math.round(shortcutGateSpeed*3.6)+' km/h',320,157)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(5.35,1.64),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  const p=at(r.from-43,r.side*7.6,2.55)
  sign.position.copy(p);sign.rotation.y=-p.t;scene.add(sign)
 }
 for(const [i,b] of routes.entries()){
  const w=shortcutWidth+.29
  const paintFrom=b.from-37
  sign(b,i)
  ribbon(at,paintFrom,b.from,b.offset-w+.44,b.offset+w-.44,.027,.027,
   new T.MeshBasicMaterial({color:0xd2ab49,transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false}))
  for(let s=b.from-34;s<b.from-1;s+=6){
   rect(at,s,b.offset,.05,2.9,.018,.15,gold)
  }
  ribbon(b.at,b.from,b.to,-w,w,.055,.055,road)
  ribbon(b.at,b.from,b.to,-w,w,-1.30,-1.30,edge)
  for(const side of [-1,1]){
   ribbon(b.at,b.from,b.to,side*w,side*w,-1.32,.03,edge)
   ribbon(b.at,b.from+10,b.to-10,side*w,side*w,.18,.64,edge)
   ribbon(b.at,b.from+10,b.to-10,side*w,side*(w-.12),.64,.64,gold)
   ribbon(b.at,b.from,b.to,side*w,side*(w-.27),.068,.068,gold)
   for(let s=b.from+14;s<b.to-11;s+=13){
    rect(b.at,s,side*(w-.04),.51,.14,1.0,.19,steel)
    rect(b.at,s,side*(w-.04),.94,.22,.10,.27,gold)
   }
  }
  for(let s=b.from+23;s<b.to-10;s+=25){
   const p=b.at(s,0,-1.29)
   const base=clearance(p.x,p.z,65)
   const bottom={x:p.x,z:p.z,y:Math.min(p.y-1.3,base.height-2.2)}
   rect(b.at,s,0,-1.26,w*2+.25,.60,1.43,steel)
   pole(p,bottom,1.46)
   for(const side of [-1,1])pole(b.at(s,side*(w-.25),-.74),{...bottom,y:p.y-3.45},.40)
  }
 }
}
