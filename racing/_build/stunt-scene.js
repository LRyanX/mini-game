import * as T from 'three'
import { deck, jumps } from './stunt-course.js'

const groundY=-10
const TAU=Math.PI*2
function surface(colour, properties={}) {
  return new T.MeshStandardMaterial({color:colour,side:T.DoubleSide,...properties})
}
function signTexture(label, sub, accent) {
  const canvas=document.createElement('canvas')
  canvas.width=640;canvas.height=160
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#102129';ctx.fillRect(0,0,640,160)
  ctx.fillStyle=accent;ctx.fillRect(0,0,21,160);ctx.fillRect(619,0,21,160)
  ctx.font='800 72px Arial';ctx.fillStyle='#f5f7f0';ctx.textAlign='center';ctx.fillText(label,320,83)
  ctx.font='700 28px Arial';ctx.fillStyle=accent;ctx.fillText(sub,320,127)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function buildStuntScene(config,at,scene,texture,[cliff,normal,sand],english) {
  for(const map of [cliff,normal,sand]){
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=6
  }
  cliff.colorSpace=sand.colorSpace=T.SRGBColorSpace
  sand.repeat.set(310,283)
  const floorShape=new T.PlaneGeometry(2300,2100,110,104).rotateX(-Math.PI/2)
  const floorPos=floorShape.attributes.position
  const floorTint=[]
  for(let i=0;i<floorPos.count;i++){
    const x=floorPos.getX(i),z=floorPos.getZ(i)
    const variation=Math.sin(x*.021+Math.cos(z*.019)*1.9)*Math.sin(z*.052+x*.008)
    floorPos.setY(i,variation*3.2+Math.cos(z*.03-x*.017)*2.73)
    const light=.80+variation*.17
    floorTint.push(light,light,light)
  }
  floorShape.setAttribute('color',new T.Float32BufferAttribute(floorTint,3));floorShape.computeVertexNormals()
  const floor=new T.Mesh(floorShape,surface(0xdab497,{map:sand,roughness:.94,vertexColors:true}))
  floor.position.set(100,groundY,-280);scene.add(floor)
  const asphalt=surface(0x455862,{map:texture,roughness:.77})
  const concrete=surface(0x718489,{roughness:.9})
  const supports=surface(0x3a5359,{roughness:.49,metalness:.42})
  const amber=surface(0xe3a65f,{emissive:0xb66c1d,emissiveIntensity:.35,roughness:.42})
  const mint=surface(0x7df3de,{emissive:0x23b896,emissiveIntensity:.68,roughness:.39})
  const white=surface(0xe1eae6,{roughness:.75})
  const cube=new T.BoxGeometry()
  const boxes=new Map()
  const dummy=new T.Object3D()
  const position=new T.Vector3()
  const along=new T.Vector3()
  function block(s,x,y,w,h,d,material,grade=true){
    const p=at(s,x,y)
    dummy.position.copy(p);dummy.rotation.set(grade?p.g:0,-p.t,0,'YXZ');dummy.scale.set(w,h,d)
    dummy.updateMatrix()
    if(!boxes.has(material))boxes.set(material,[])
    boxes.get(material).push(dummy.matrix.clone())
  }
  function beam(a,b,w,material){
    position.set(a.x,a.y,a.z)
    along.set(b.x-a.x,b.y-a.y,b.z-a.z)
    dummy.position.copy(position).addScaledVector(along,.5)
    dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),along.clone().normalize())
    dummy.scale.set(w,along.length(),w);dummy.updateMatrix()
    if(!boxes.has(material))boxes.set(material,[])
    boxes.get(material).push(dummy.matrix.clone())
  }
  function ribbon(from,to,left,right,material,lift=0,otherLift=lift) {
    const spans=Math.ceil((to-from)/2.5)
    const positions=[],uv=[],indices=[]
    for(let i=0;i<=spans;i++){
      const s=from+(to-from)*i/spans
      const lane=deck(s)
      for(const [index,x,y] of [[0,left(lane),lift],[1,right(lane),otherLift]]){
        const p=at(s,x,y)
        positions.push(p.x,p.y,p.z);uv.push(index,s/7)
      }
      if(i>0){const v=2*i;indices.push(v-2,v-1,v,v,v-1,v+1)}
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,material);scene.add(mesh);return mesh
  }
  const edges=[-1,1].map(side=>lane=>lane.x+side*lane.half)
  const pieces=[[-75,jumps[0].from],...jumps.map((j,i)=>[j.to,jumps[i+1]?.from??config.length+43])]
  const landPads=[]
  for(const [index,[from,to]] of pieces.entries()){
    ribbon(from,to,edges[0],edges[1],asphalt)
    ribbon(from,to,edges[0],edges[1],concrete,-1.04)
    for(const side of [-1,1]){
      const edge=edges[side===-1?0:1]
      ribbon(from,to,edge,edge,concrete,-1.06,0)
      ribbon(from,to,edge,lane=>edge(lane)-side*.37,index%2?mint:amber,.029)
      ribbon(from,to,edge,edge,supports,.24,.91)
      ribbon(from,to,lane=>edge(lane)+side*.02,lane=>edge(lane)-side*.16,amber,.91)
      for(let s=from+3;s<to-4;s+=7.4){
        block(s,edge(deck(s))-.06*side,.51,.12,1.01,.26,supports)
        if(s%4<2)block(s,edge(deck(s))-.09*side,.58,.12,.17,.72,amber)
      }
    }
    for(let s=from+8;s<to-7;s+=13){
      const lane=deck(s)
      block(s,lane.x,.031,.14,.013,5.2,white)
    }
    for(let s=from+22;s<to-11;s+=46){
      const lane=deck(s)
      const a=at(s,lane.x,-1.05)
      block(s,lane.x,-1.14,lane.half*2+.52,.79,1.85,supports,false)
      const base={...a,y:groundY}
      beam(a,base,s>1600?2.0:2.7,concrete)
      for(const side of [-1,1]){
        beam(at(s,lane.x+side*(lane.half-.35),-1.04),{...base,y:a.y-7.9},.69,supports)
        block(s,lane.x+side*(lane.half+.59),1.68,.24,3.3,.3,supports,false)
        block(s,lane.x+side*(lane.half+.38),3.28,.49,.15,.47,mint,false)
      }
    }
  }
  function board(s,x,alt,w,label,sub,accent){
    const p=at(s,x,alt)
    const mesh=new T.Mesh(new T.PlaneGeometry(w,w*.25),new T.MeshBasicMaterial({
      map:signTexture(label,sub,accent),side:T.DoubleSide,
    }))
    mesh.position.copy(p);mesh.rotation.y=-p.t;scene.add(mesh)
    return mesh
  }
  function gantry(s,label,sub,accent,half=6.15,mid=0) {
    for(const side of [-1,1]){
      block(s,mid+side*(half+.28),2.25,.49,4.5,.48,supports,false)
      block(s,mid+side*(half+.28),3.75,.55,.24,.64,accent==='#8eede3'?mint:amber,false)
    }
    block(s,mid,4.68,half*2+.9,.88,.37,supports,false)
    return board(s-.23,mid,4.68,7.7,label,sub,accent)
  }
  gantry(22,english?'CANYON AIR':'空轨特技',english?'STUNT COURSE':'峡谷特技赛','#8eede3')
  const rampNames=english?['FIRST JUMP','LEFT LANDING','AIR RING','RIGHT DROP']:['首次起跳','左偏落台','半空穿环','右侧俯冲']
  for(const [index,j] of jumps.entries()){
    const amberRamp=index%2===1
    const colour=amberRamp?'#ffc584':'#8eede3'
    gantry(j.from-36,rampNames[index],english?'JUMP '+(index+1):'跳台 '+(index+1),colour)
    const marker=j.side===0?0:j.side
    for(let n=0;n<5;n++){
      const s=j.from-27+n*5.3
      for(const side of [-1,1]){
        const x=marker+side*.52
        block(s,x,.052,1.38,.028,.15,amberRamp?amber:mint)
        // Bolted plates run up either side of the intended takeoff line.
        block(s,marker+side*1.23,.053,.16,.034,2.41,amberRamp?amber:mint)
      }
    }
    for(const [s,x,half] of [[j.from,0,6.15],[j.to,j.side,j.half]]){
      block(s,x,-.17,half*2,.38,.46,amberRamp?amber:mint,false)
      for(const side of [-1,1]){
        block(s,x+side*(half-.16),.71,.32,1.40,.39,supports,false)
        block(s,x+side*(half-.16),1.34,.38,.22,.47,amberRamp?amber:mint,false)
      }
    }
    const material=surface(j.colour,{emissive:j.colour,emissiveIntensity:.24,transparent:true,opacity:.25,depthWrite:false})
    landPads.push(material)
    ribbon(j.to,j.to+26,l=>l.x-l.half+.34,l=>l.x+l.half-.34,material,.034)
    for(let s=j.to+2;s<j.to+30;s+=5.5){
      block(s,j.side,.046,j.half*1.65,.029,.20,amberRamp?amber:mint)
    }
  }
  const hoopJump=jumps.find(j=>j.hoop)
  const hoopSpec=hoopJump.hoop
  const hoopPoint=at(hoopSpec.s,hoopSpec.x)
  const hoop=new T.Group()
  hoop.position.set(hoopPoint.x,at(hoopJump.from).y+hoopSpec.height,hoopPoint.z)
  hoop.rotation.y=-hoopPoint.t
  hoop.add(new T.Mesh(new T.TorusGeometry(hoopSpec.radius,.20,12,68),mint))
  hoop.add(new T.Mesh(new T.TorusGeometry(hoopSpec.radius+.48,.13,10,68),supports))
  const halo=new T.Mesh(new T.TorusGeometry(hoopSpec.radius,.44,10,64),
    new T.MeshBasicMaterial({color:0x46e6cc,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending}))
  hoop.add(halo);scene.add(hoop)
  for(const side of [-1,1]){
    const base=at(hoopSpec.s,side*9.5)
    const high={...base,y:hoop.position.y+5}
    const low={...base,y:groundY}
    beam(high,low,1.38,supports)
    beam(high,{x:hoop.position.x,y:hoop.position.y+hoopSpec.radius,z:hoop.position.z},.32,supports)
  }
  gantry(config.length,english?'FINISH':'终点',english?'STUNT RUN':'空轨验收','#8eede3')
  for(let col=0;col<18;col++)
    for(let row=0;row<3;row++)
      block(config.length+(row-1)*.62,(col-8.5)*.60,.025,.61,.019,.64,(col+row)%2?white:supports)
  for(const [material,matrices] of boxes){
    const batch=new T.InstancedMesh(cube,material,matrices.length)
    matrices.forEach((matrix,i)=>batch.setMatrixAt(i,matrix))
    batch.computeBoundingSphere();scene.add(batch)
  }

  // Layered rock from the canyon rim down to the sand, kept well clear of the bridges.
  const bands=[0x9b7465,0xb18b74,0xcba48c,0xd7b39a,0xc19886]
  const rock=surface(0xffffff,{map:cliff,normalMap:normal,normalScale:new T.Vector2(.68,.68),roughness:1,vertexColors:true})
  let seed=7643
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const course=[]
  for(let s=-60;s<config.length+120;s+=12)course.push(at(s))
  function mesa(x,z,width,height,phase){
    const positions=[],colours=[],uv=[]
    const sides=20
    const relief=Array.from({length:sides},()=>.89+random()*.24)
    const layers=[0,.10,.23,.32,.44,.51,.63,.72,.78,.87,.96,1]
    const shape=layers.map((fraction,i)=>Array.from({length:sides},(_,j)=>{
      const angle=j*TAU/sides+phase
      const shelves=.98+.072*Math.sin(i*.96+phase)+.028*Math.sin(j*1.6+i*.68)
      const radius=width*(1.17-fraction*.60)*relief[j]*shelves
      return [x+Math.cos(angle)*radius+fraction*width*.12,groundY+height*fraction+(i===0?0:(random()-.5)*height*.020),
        z+Math.sin(angle)*radius*.81]
    }))
    function face(vertices, coords, colour){
      const tint=new T.Color(colour).multiplyScalar(.95+random()*.12)
      vertices.forEach((point,i)=>{
        positions.push(...point);colours.push(tint.r,tint.g,tint.b);uv.push(...coords[i])
      })
    }
    const density=width*TAU/(sides*3.6)
    for(let i=1;i<layers.length;i++)for(let j=0;j<sides;j++){
      const k=(j+1)%sides
      const a=shape[i-1][j],b=shape[i-1][k],c=shape[i][k],d=shape[i][j]
      const u=j*density,v=(j+1)*density
      const hue=bands[Math.min(bands.length-1,Math.floor(layers[i]*bands.length))]
      face([a,b,c],[[u,a[1]/3.8],[v,b[1]/3.8],[v,c[1]/3.8]],hue)
      face([a,c,d],[[u,a[1]/3.8],[v,c[1]/3.8],[u,d[1]/3.8]],hue)
    }
    const cap=shape.at(-1)
    for(let j=1;j<sides-1;j++){
      const vertices=[cap[0],cap[j+1],cap[j]]
      face(vertices,vertices.map(p=>[p[0]/3.2,p[2]/3.2]),bands[3])
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeVertexNormals();scene.add(new T.Mesh(geo,rock))
  }
  for(let i=0;i<144;i++){
    const s=random()*config.length
    const side=i%2?1:-1
    const offset=21+random()*184
    const p=at(s,side*offset)
    const radius=7+random()*26
    if(course.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<radius*1.32+14))continue
    mesa(p.x,p.z,radius,12+random()*75,random()*TAU)
  }
  for(const [s,x,w,h] of [[58,-44,18,57],[165,37,15,55],[260,-50,27,68],[374,75,31,48],[1498,46,17,96]]){
    const p=at(s,x)
    if(!course.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<w*1.32+14))mesa(p.x,p.z,w,h,.36)
  }
  return (r,elapsed)=>{
    for(const [i,pad] of landPads.entries()){
      pad.emissiveIntensity=r.marks[i]===2?.48:.21+Math.sin(elapsed*4+i)*.08
      pad.opacity=r.jump===i?.33:.18
    }
    halo.material.opacity=r.rings>.5?.28:.17+.07*Math.sin(elapsed*6)
  }
}
