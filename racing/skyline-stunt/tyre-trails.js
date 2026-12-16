import * as T from 'three'

const capacity=6400

export function tyreContact(at, car, side, height=.045) {
  const base=at(car.s,car.x,height)
  const heading=base.t+car.yaw+car.slide
  const x=base.x-Math.sin(heading)*1.50+Math.cos(heading)*side
  const z=base.z+Math.cos(heading)*1.50+Math.sin(heading)*side
  let y=base.y, nearest=Infinity
  // Locate the rear contact on the road's grade even as the car rotates.
  const guess=car.s-1.5*Math.cos(car.yaw+car.slide)-side*Math.sin(car.yaw+car.slide)
  for(let offset=-1.5;offset<=1.5;offset+=.25){
    const centre=at(guess+offset)
    const tangent=(x-centre.x)*Math.sin(centre.t)-(z-centre.z)*Math.cos(centre.t)
    if(Math.abs(tangent)<nearest){
      nearest=Math.abs(tangent)
      y=centre.y+height
    }
  }
  return {x,y,z,t:heading}
}

export function roadTraces(at, scene) {
  const canvas=document.createElement('canvas')
  canvas.width=48;canvas.height=80
  const ctx=canvas.getContext('2d'), flicker=ctx.createLinearGradient(0,0,canvas.width,0)
  flicker.addColorStop(0,'#10111300')
  flicker.addColorStop(.12,'#10111360')
  flicker.addColorStop(.25,'#101113ed')
  flicker.addColorStop(.75,'#101113f6')
  flicker.addColorStop(.91,'#10111364')
  flicker.addColorStop(1,'#10111300')
  ctx.fillStyle=flicker
  ctx.fillRect(0,0,48,80)
  ctx.globalCompositeOperation='destination-out'
  for(let i=0;i<85;i++){
    ctx.fillStyle='rgba(0,0,0,.2)'
    ctx.fillRect(4+Math.random()*40,Math.random()*80,1+Math.random()*2,Math.random()*17)
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  const geometry=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(capacity*8),2).setUsage(T.DynamicDrawUsage)
  const triangles=new Uint16Array(capacity*6)
  for(let i=0;i<capacity;i++){
    const first=i*4
    uv.setXY(first,0,0);uv.setXY(first+1,1,0)
    uv.setXY(first+2,0,1);uv.setXY(first+3,1,1)
    triangles.set([first,first+2,first+1,first+1,first+2,first+3],i*6)
  }
  geometry.setAttribute('position',position)
  geometry.setAttribute('uv',uv)
  geometry.setIndex(new T.BufferAttribute(triangles,1))
  geometry.setDrawRange(0,0)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    map:texture,color:0x8c929b,transparent:true,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-2,opacity:.93,
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=2
  scene.add(mesh)
  let cursor=0, count=0, previous=null

  function append(a,b,width) {
    const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
    if(length<.065||length>7.3)return
    const perpendicularX=-dz/length*width*.5, perpendicularZ=dx/length*width*.5
    const first=cursor*4
    position.setXYZ(first,a.x+perpendicularX,a.y,a.z+perpendicularZ)
    position.setXYZ(first+1,a.x-perpendicularX,a.y,a.z-perpendicularZ)
    position.setXYZ(first+2,b.x+perpendicularX,b.y,b.z+perpendicularZ)
    position.setXYZ(first+3,b.x-perpendicularX,b.y,b.z-perpendicularZ)
    position.addUpdateRange(first*3,12)
    cursor=(cursor+1)%capacity
    count=Math.min(capacity,count+1)
  }

  return {
    update(car){
      const laying=car.run&&!car.done&&!car.off&&(car.drifting||Math.abs(car.slide)>.070||car.brake>.91&&car.v>22)
      if(!laying){previous=null;return}
      const next=[tyreContact(at,car,-.78,.034),tyreContact(at,car,.78,.034)]
      if(previous){
        const width=car.drifting?.49:.27
        append(previous[0],next[0],width)
        append(previous[1],next[1],width)
        position.needsUpdate=true
        geometry.setDrawRange(0,count*6)
      }
      previous=next
    },
    clear(){cursor=0;count=0;previous=null;geometry.setDrawRange(0,0)},
  }
}
