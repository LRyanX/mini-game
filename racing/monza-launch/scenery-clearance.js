const gridKey = (x,z) => x+':'+z

export function circuitClearance(at, from, to) {
  const size = 20
  const bins = new Map()
  for(let s=from;s<to;s+=4){
    const a=at(s), b=at(Math.min(to,s+4))
    const cell=gridKey(Math.floor(a.x/size),Math.floor(a.z/size))
    const segments=bins.get(cell)??[]
    segments.push({a,b})
    bins.set(cell,segments)
  }
  return function nearestGround(x,z,radius=25){
    const gx=Math.floor(x/size), gz=Math.floor(z/size)
    const rings=Math.ceil((radius+4)/size)
    let nearest=radius*radius, height=0, low=Infinity
    for(let ix=gx-rings;ix<=gx+rings;ix++){
      for(let iz=gz-rings;iz<=gz+rings;iz++){
        const segments=bins.get(gridKey(ix,iz))
        if(!segments)continue
        for(const {a,b} of segments){
          const dx=b.x-a.x, dz=b.z-a.z
          const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)))
          const dist=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2
          if(dist>=nearest&&dist>14**2)continue
          const y=a.y+(b.y-a.y)*t
          if(dist<14**2)low=Math.min(low,y)
          if(dist<nearest){
            nearest=dist
            height=y
          }
        }
      }
    }
    return {distance:Math.sqrt(nearest),height,low}
  }
}

export function roadsideTerrain(at, from, to, sample) {
  const size=6, reach=108
  const cells=new Map()
  // Fill a horizontal grid rather than extruding the infield around every turn.
  for(let s=from;s<=to;s+=12){
    const point=at(s)
    const cx=Math.round(point.x/size), cz=Math.round(point.z/size)
    for(let z=cz-18;z<=cz+18;z++){
      for(let x=cx-18;x<=cx+18;x++){
        if((x-cx)**2+(z-cz)**2>18**2)continue
        const key=gridKey(x,z)
        if(!cells.has(key))cells.set(key,[x,z])
      }
    }
  }
  const vertices=[], uv=[], faces=[], indices=new Map()
  for(const [ix,iz] of cells.values()){
    const x=ix*size,z=iz*size
    const {distance,height,low}=sample(x,z,reach+15)
    const hillside=Math.max(0,(distance-21)/(reach-21))
    const roll=(8+8*Math.sin(x*.024)*Math.cos(z*.019))*hillside
    // Keep every tile beside the pavement below the lowest nearby track segment.
    const y=distance<14 ? Math.min(height,low)-1.28 : height-1.28+roll
    indices.set(gridKey(ix,iz),vertices.length/3)
    vertices.push(x,y,z)
    uv.push(x/16,z/16)
  }
  for(const [x,z] of cells.values()){
    const a=indices.get(gridKey(x,z)), b=indices.get(gridKey(x+1,z))
    const c=indices.get(gridKey(x,z+1)), d=indices.get(gridKey(x+1,z+1))
    if(b!==undefined&&c!==undefined)faces.push(a,c,b)
    if(b!==undefined&&c!==undefined&&d!==undefined)faces.push(b,c,d)
  }
  return {vertices,uv,faces}
}
