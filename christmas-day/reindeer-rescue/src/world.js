import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {clamp,mix,quay,deerSpots} from './game.js'
import {group,mesh,star,glow,mat,vec,random,haloTexture,tube} from './geometry.js'
import {palette,sceneDecor} from './scenery.js'
import {sledModel,deerModel,tether} from './actors.js'
import {createChallenges} from './challenges.js'

const file=name=>new URL('../assets/'+name,import.meta.url).href
function snow(scene,map){
  const n=215,xyz=new Float32Array(n*3),geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
  const snow=new T.Points(geo,new T.PointsMaterial({
    map,color:0xc9e3fa,transparent:true,opacity:.62,size:.17,depthWrite:false
  }))
  snow.frustumCulled=false;scene.add(snow)
  return (t,p)=>{
    for(let i=0;i<n;i++){
      xyz[i*3]=p.x+(random(i+82)-.5)*31+Math.sin(t*1.91+i)*.89
      xyz[i*3+1]=T.MathUtils.euclideanModulo(random(i+94)*11-t*(.57+random(i+881)*.6),11)
      xyz[i*3+2]=p.z+12-random(i+502)*39
    }
    geo.attributes.position.needsUpdate=true
  }
}
function bursts(scene,map){
  const n=990,xyz=new Float32Array(n*3),rgb=new Float32Array(n*3),geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color',new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage))
  const p=new T.Points(geo,new T.PointsMaterial({map,vertexColors:true,size:.26,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  p.frustumCulled=false;scene.add(p)
  const events=[],color=new T.Color()
  return {
    reset(){events.length=0},
    add(e){
      if(['attach','break','fall','rescue','finale','bump','deer-slip','snap'].includes(e.kind))events.push(e)
    },
    draw(t){
      let k=0
      for(let i=events.length-1;i>=0;i--){
        const e=events[i],age=t-e.time,party=e.kind==='finale',win=party||e.kind==='rescue'
        const duration=party?3.80:win?1.85:.94
        if(age<0||age>duration){events.splice(i,1);continue}
        const alpha=(1-age/duration)**.83
        for(let j=0;j<(party?510:win?134:61)&&k<n;j++){
          const a=j*2.39996,rad=age*(.63+random(j+183)*(party?5.95:win?3.72:2.28))
          const y=age*((party?5.9:win?3.1:1.85)+random(j+201)*(party?4.3:2.00))-age*age*(party?1.32:1.63)
          xyz[k*3]=e.x+Math.cos(a)*rad;xyz[k*3+1]=Math.max(.08,y+.19);xyz[k*3+2]=e.z+Math.sin(a)*rad
          color.setHex(win?[0xffcb74,0xffecbb,0xa4f5d6,0xff7398][j%4]:j%3===0?0xffe5ac:0xa2e2ff)
          rgb[k*3]=color.r*alpha;rgb[k*3+1]=color.g*alpha;rgb[k*3+2]=color.b*alpha
          k++
        }
      }
      geo.setDrawRange(0,k);geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true
    },
  }
}
function leader(scene,map){
  const halos=deerSpots.map(spec=>{
    const g=group(scene)
    const tone=new T.MeshBasicMaterial({color:spec.color,transparent:true,opacity:.87,toneMapped:false,side:T.DoubleSide})
    const disk=mesh(g,new T.RingGeometry(.73,.80,36),tone,0,.137,0);disk.rotation.x=-Math.PI*.5
    const pin=star(g,mat(spec.color,{emissive:spec.color,emissiveIntensity:.72,roughness:.41}),0,2.82,0,.193)
    glow(g,map,spec.color,0,2.86,.04,.90,.59)
    return {g,pin}
  })
  return (r,t)=>{
    for(const [i,a] of halos.entries()){
      const d=r.deer[i]
      a.g.visible=!d.home&&r.rope?.id!==i
      a.g.position.set(d.x,0,d.z)
      a.pin.position.y=2.81+Math.sin(t*2.9+i)*.13;a.pin.rotation.y=t*.82+i
    }
  }
}
function flight(scene,m,map){
  const root=group(scene)
  const sleigh=sledModel(root,{...m,coat:m.red},map)
  const team=deerSpots.map(d=>deerModel(root,m,map,d))
  const lantern=glow(root,map,0xffc17a,0,.8,1.45,2.12,.83)
  const drivers=team.map((_,i)=>({x:(i%2?1:-1)*.55,z:-2.68-Math.floor(i/2)*1.65,
    yaw:Math.PI,vx:0,vz:-3.8,id:i}))
  for(const d of drivers)tube(root,m.gold,[[0,.66,.33],[d.x*.59,.86,d.z*.59],[d.x,1.17,d.z+.40]],.021)
  const body={x:0,z:1.26,yaw:Math.PI,vx:0,vz:0}
  return (progress,t,dt)=>{
    root.visible=progress>.025
    if(!root.visible)return
    const a=clamp((progress-.22)/.78)
    root.position.set(1.24+1.38*a,2.65*Math.sin(a*Math.PI*.52)**2+.19,quay.z+2.72-a*(7.9+3.7*a))
    root.rotation.z=-Math.sin(a*Math.PI)*.13
    root.rotation.x=-Math.sin(a*Math.PI)*.11
    sleigh.update(body,t,dt,0)
    for(const [i,d] of team.entries())d.update(drivers[i],body,t,dt)
    lantern.material.opacity=.74+Math.sin(t*9)*.22
  }
}
export async function createWorld(canvas){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.14,126)
  scene.fog=new T.FogExp2(0x546384,.0126)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6))
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
  scene.add(new T.HemisphereLight(0xbbd8ff,0x55517c,1.39))
  const moon=new T.DirectionalLight(0xa6c4ff,2.26);moon.position.set(14,20,-20);scene.add(moon)
  const sun=new T.DirectionalLight(0xffcdb5,1.36);sun.position.set(-11,16,13);scene.add(sun)
  const loader=new T.TextureLoader(),gl=new GLTFLoader()
  const names={ice:'ice',iceNormal:'ice-normal',iceRough:'ice-rough',wood:'wood',woodNormal:'wood-normal',
    roof:'roof',roofNormal:'roof-normal',snow:'snow',snowNormal:'snow-norm'}
  const [tex,env,fir,wreath]=await Promise.all([
    Promise.all(Object.entries(names).map(async ([k,v])=>[k,await loader.loadAsync(file(v+'.jpg'))])).then(Object.fromEntries),
    new HDRLoader().loadAsync(file('dawn.hdr')),
    gl.loadAsync(file('fir.glb')),gl.loadAsync(file('wreath-decorated.glb')),
  ])
  for(const [key,t] of Object.entries(tex)){
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.repeat.setScalar(key.startsWith('ice')?.77:1.2)
    if(!key.endsWith('Normal')&&!key.endsWith('Rough'))t.colorSpace=T.SRGBColorSpace
    t.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy())
  }
  env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.61
  const normalise=(source,scale)=>{
    const b=new T.Box3().setFromObject(source),size=b.getSize(vec()),c=b.getCenter(vec())
    source.position.set(-c.x,-b.min.y,-c.z)
    const asset=new T.Group();asset.scale.setScalar(scale/size.y);asset.add(source)
    return asset
  }
  const m=palette(tex),map=haloTexture(),envDecor=sceneDecor(scene,m,map,{fir:normalise(fir.scene,1.24),wreath:normalise(wreath.scene,.59)})
  const challengeViews=createChallenges(scene,m,map)
  const sled=sledModel(scene,m,map),deer=deerSpots.map(d=>deerModel(scene,m,map,d)),drawRope=tether(scene,m)
  const flakes=snow(scene,map),fx=bursts(scene,map),signals=leader(scene,map)
  const launchSleigh=flight(scene,m,map)
  const headlamp=new T.PointLight(0xffbeda,9.7,7.0,1.55);scene.add(headlamp)
  const look=vec(),next=vec(),focus=vec(),projected=vec()
  let time=0,kick=0,w=0,h=0
  function impact(e){
    fx.add(e)
    if(['break','fall','bump','snap'].includes(e.kind))kick=e.kind==='fall'?.48:.23
  }
  function fit(){
    w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight)
    renderer.setSize(w,h,false);camera.aspect=w/h
    camera.fov=mix(53,46,clamp((camera.aspect-.62)/.92));camera.updateProjectionMatrix()
  }
  function draw(r,dt,snap=false,after=0){
    time+=dt;kick*=Math.exp(-dt*13)
    if(canvas.clientWidth!==w||canvas.clientHeight!==h)fit()
    const p=r.sled,final=r.finishAt?clamp(1-(r.finishAt-r.time)/2.8+after*.31):0
    const near=r.rope?r.deer[r.rope.id]:null
    const v=clamp(camera.aspect-1.0,0,1)
    const scout=!r.active?clamp((r.deer[0].x-p.x)*.18,-.90,.90):0
    const sway=near?clamp((near.x-p.x)*.37,-1.23,1.23):scout
    const towDistance=near?.80:0
    next.set(p.x+.29+v*1.62+sway+final*1.6,8.58+v*1.35+Math.sin(time*42)*kick+final*2.4,p.z+12.25+v*1.65+final*3.9+towDistance)
    focus.set(p.x+clamp(p.vx*(near?.15:.27),-1.2,1.2)+sway,.39+final*.62,
      mix(p.z-5.24+clamp(p.vz*.54,-2.5,3.4),quay.z+.65,final*.87))
    if(final>0){
      const launch=clamp((final-.22)/.78)
      focus.x=mix(focus.x,1.05,final*.60)
      focus.y+=launch*.86
      focus.z=mix(focus.z,quay.z-5.12,launch*.76)
    }
    const f=snap?1:1-Math.exp(-dt*5.65)
    camera.position.lerp(next,f);look.lerp(focus,f);camera.lookAt(look);camera.updateMatrixWorld()
    envDecor.sky(camera,time);envDecor.draw(r,time);challengeViews.draw(r,time)
    sled.update(p,time,dt,r.recoverAt?clamp((.94-r.recoverAt+r.time)*1.71):0,r.floeTime)
    for(const [i,d] of deer.entries())d.update(r.deer[i],p,time,dt,final<.30,r.floeTime)
    drawRope(r,time);signals(r,time);flakes(time,p);fx.draw(r.time+after);launchSleigh(final,time,dt)
    headlamp.position.set(p.x+Math.sin(p.yaw)*1.68,.73,p.z+Math.cos(p.yaw)*1.68)
    renderer.render(scene,camera)
  }
  function screen(x,y,z){
    projected.set(x,y,z).project(camera)
    return {x:(projected.x*.5+.5)*w,y:(.5-projected.y*.5)*h,z:projected.z,w,h}
  }
  return {draw,screen,react:impact,reset(){fx.reset();kick=0}}
}
