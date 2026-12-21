import * as T from 'three'
import {mergeGeometries} from '../vendor/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from '../vendor/addons/loaders/GLTFLoader.js'
import { mat, group, mesh, box, ball, tube, glow, haloTexture, star, vec, random, tau } from './geometry.js'
import { worlds, normal, site, position, terrainHeight, up, bellThreat, bellStar } from './course.js'
import { on, fir, lodge, cane, wreath, makeElf, tree, bell, pathLights, withAsset, parcel, snow, red, mint, cream, dark, gold, windowLight, colors } from './models.js'

function makeSky(scene) {
  mesh(scene,new T.SphereGeometry(185,32,20),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    vertexShader:`varying vec3 vDir;
      void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec3 vDir;
      void main(){
        vec3 p=normalize(vDir);
        float light=pow(max(0.,dot(p,normalize(vec3(-3.,1.,-5.)))),2.);
        float wave=p.y+.02+.085*sin(7.*p.x+2.5*p.z);
        float ribbon=exp(-abs(wave)*25.)*(.42+.58*pow(.5+.5*sin(p.x*16.+p.z*7.),2.));
        vec3 base=mix(vec3(.075,.058,.19),vec3(.32,.14,.37),light*.87);
        base=mix(base,vec3(.062,.41,.44),ribbon*.53);
        float folds=sin(p.x*7.+p.z*3.)*.12+cos(p.z*6.+p.y*8.)*.066;
        float veil=exp(-abs(p.y-.73+folds)*13.)*(.65+.35*light);
        float pulse=.54+.46*sin((p.x+p.z)*39.);
        base+=vec3(.075,.27,.25)*veil*(.65+.35*pulse)+vec3(.13,.075,.22)*light;
        gl_FragColor=vec4(base,1.);
      }`,
  })).renderOrder=-10
  const stars=[], shades=[]
  for(let i=0;i<1100;i++){
    const e=random(i+500)*tau, n=Math.asin(random(i+1800)*2-1)
    stars.push(...normal(e,n).multiplyScalar(171).toArray())
    const light=.38+random(i+2200)*.62
    shades.push(light*.92,light*.81,light)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  scene.add(new T.Points(geom,new T.PointsMaterial({size:.29,color:0xf6edff,vertexColors:true,transparent:true,opacity:.84,sizeAttenuation:true})))
}

async function loadAssets() {
  const texture=new T.TextureLoader(), loader=new GLTFLoader()
  const mapNames=['snow','snow-normal'], geometryNames=['fir','tree','gift','wreath-decorated','sled-long','reindeer']
  const load = (name, ext, reader) => reader.loadAsync('./assets/'+name+'.'+ext).catch(e => {
    console.warn('Asset unavailable',name,e)
    return null
  })
  const all=await Promise.all([...mapNames.map(name=>load(name,'jpg',texture)),...geometryNames.map(name=>load(name,'glb',loader))])
  const [diffuse,bump,fir,tree,gift,wreath,sleigh,deer]=all
  if(diffuse)diffuse.colorSpace=T.SRGBColorSpace
  return {diffuse,bump,fir:fir?.scene,tree:tree?.scene,gift:gift?.scene,wreath:wreath?.scene,sleigh:sleigh?.scene,deer:deer?.scene}
}

function makeSurface(scene,world,a) {
  const geometry=new T.SphereGeometry(world.r,72,48)
  const positions=geometry.getAttribute('position'), uv=geometry.getAttribute('uv')
  const n=vec()
  for(let i=0;i<positions.count;i++){
    n.fromBufferAttribute(positions,i).normalize()
    const h=terrainHeight(world,n)
    positions.setXYZ(i,n.x*(world.r+h),n.y*(world.r+h),n.z*(world.r+h))
    uv.setXY(i,uv.getX(i)*11,uv.getY(i)*6)
  }
  geometry.computeVertexNormals()
  const base=mat(world.tint,{map:a.diffuse,normalMap:a.bump,normalScale:new T.Vector2(.38,.38),roughness:.86})
  const surface=mesh(scene,geometry,base,...world.center.toArray())
  surface.receiveShadow=true
  surface.material.side=T.FrontSide
  const rims = new T.TorusGeometry(world.r+.085,.036,5,115)
  const trim=mesh(scene,rims,mat(colors[world.id],{metalness:.22,emissive:colors[world.id],emissiveIntensity:.36}),...world.center.toArray())
  trim.rotation.x=Math.PI*.60;trim.rotation.y=world.id*.49-.46
}

function pad(world,scene,where,i) {
  const p=on(world,scene,where), body=group(p)
  const tone=i?mint:red
  const cap=group(body,0,.03,0)
  parcel(cap,tone,gold,1.78)
  const arrows=group(body,0,.1,0)
  const edge=mesh(arrows,new T.TorusGeometry(1.63,.034,8,40),windowLight)
  edge.rotation.x=Math.PI/2
  for(let k=0;k<6;k++){
    const t=k*tau/6
    box(arrows,windowLight,Math.sin(t)*1.63,.028,Math.cos(t)*1.63,.1,.04,.1)
  }
  cap.scale.y=.33
  const springs=[]
  for(let k=0;k<3;k++){
    const ring=mesh(body,new T.TorusGeometry(.70-k*.108,.040,8,30),gold,0,.18+k*.19,0)
    ring.rotation.x=Math.PI/2
    springs.push(ring)
  }
  return {p,cap,springs,kick:0}
}

function ramps(world,scene) {
  for(const [i,ramp] of world.ramps.entries()){
    const p=on(world,scene,{n:ramp.n,h:.92})
    p.rotation.y+=i*1.72
    for(const s of [-1,1]){
      const q=group(p,s*1.60,-.4,0)
      cane(q,1.05)
    }
  }
  const deck=on(world,scene,{n:world.star.n,h:3.75})
  const cookie=mat(0x985041,{roughness:.84})
  mesh(deck,new T.CylinderGeometry(1.78,1.64,.46,36),cookie)
  mesh(deck,new T.CylinderGeometry(1.78,1.77,.15,36),cream,0,.26)
  const icing=Array.from({length:25},(_,i)=>{
    const a=i*tau/24
    return [1.76*Math.sin(a),.14+.06*Math.sin(a*9),1.76*Math.cos(a)]
  })
  tube(deck,cream,icing,.07)
  for(let i=0;i<15;i++){
    const a=i*tau/15
    ball(deck,i%2?mint:red,Math.sin(a)*1.45,.36,Math.cos(a)*1.45,.092)
  }
  for(const i of [-1,1]){
    const leg=group(deck,i*.92,-3.55,0)
    cane(leg,2.18)
    leg.rotation.y=i*Math.PI/2
  }
}

function bellTower(world,scene) {
  const g=on(world,scene,site(1.0,.84)), alcove=group(g,0,2.6,0)
  box(g,dark,0,.30,0,2.36,.64,2.36)
  box(g,red,0,.62,0,2.0,.14,2)
  for(const x of [-1,1])for(const z of [-1,1]){
    box(g,mint,x*.845,2,z*.845,.22,2.86,.22)
    box(g,gold,x*.845,2.94,z*.845,.30,.14,.3)
  }
  mesh(g,new T.ConeGeometry(1.54,1.65,4),red,0,4.12).rotation.y=Math.PI/4
  mesh(g,new T.ConeGeometry(1.41,1.46,4),snow,0,4.32).rotation.y=Math.PI/4
  box(g,gold,0,3.25,0,2.12,.13,2.10)
  const bellG=group(alcove,0,-.33)
  bell(bellG,.78)
  return {alcove,bellG}
}

function batchProps(anchor,dynamic) {
  anchor.updateMatrixWorld(true)
  const bins=new Map()
  anchor.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return
    for(let p=o;p!==anchor;p=p.parent)if(dynamic.has(p))return
    const key=o.material.uuid+':'+Object.keys(o.geometry.attributes).sort().join(',')
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(o)
  })
  for(const bin of bins.values()){
    if(bin.length<2)continue
    const shapes=bin.map(o=>(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld))
    const merged=mergeGeometries(shapes)
    if(merged){
      mesh(anchor,merged,bin[0].material)
      for(const o of bin)o.removeFromParent()
    }
    for(const shape of shapes)shape.dispose()
  }
}

function makeGlobe(scene,world,a,halo) {
  const anchor=group(scene)
  makeSurface(anchor,world,a)
  const props = []
  const keySites=[world.spawn,world.star,world.tree,world.gate,...(world.pads??[])].filter(Boolean)
  const routes=world.id===0?[[world.spawn,world.star],[world.star,world.gate],[world.landing,world.tree]]
    : world.id===1?[[world.spawn,world.pads[0]],[world.pads[0],world.star],[world.star,world.gate],[world.pads[1],world.star]]
    : [[world.spawn,world.pads[0]],[world.pads[1],world.gate]]
  const clear=routes.flatMap(([a,b])=>Array.from({length:9},(_,i)=>a.n.clone().lerp(b.n,i/8).normalize()))
  const isQuiet = n => keySites.every(k=>n.dot(k.n)<.967) && clear.every(k=>n.dot(k)<.982)
  for(let i=0;i<19;i++){
    const fromFront = i<8
    const east=fromFront?-.85+(i%4)*.60:(i-8)*tau/11
    const north=fromFront?(i<4?-.16:1.35): -.3+random(i+world.id)*.3
    const at=site(east,north)
    if(!isQuiet(at.n))continue
    const p=on(world,anchor,at);p.rotateY(random(i+world.id*51)*tau)
    const size=.65+random(i+5)*.66
    if(world.id===1&&i%3!==0){
      cane(p,size*1.85)
    }else if(i%5===1){
      lodge(p,world.id===1);p.scale.setScalar(size*.76)
    } else if (a.fir && i%4===1){
      withAsset(p,a.fir,size*2.47)
    }else{
      fir(p,size,i<13)
    }
    props.push({n:at.n,r:i%5===1?.82:.38})
  }
  if(world.id===0){
    for(const [e,n,scale] of [[-.83,.97,1.12],[.66,1.09,.97],[-.90,.35,.94],[.42,.23,1.05],[.63,.35,.89]]){
      const p=on(world,anchor,site(e,n));p.rotateY(.42);p.scale.setScalar(scale)
      lodge(p);props.push({n:normal(e,n),r:1.0})
    }
    for(const [e,n,s] of [[-.56,.50,1.05],[.60,.91,.95],[-.85,.51,.96],[.27,.38,.87]]){
      const p=on(world,anchor,site(e,n));if(a.fir)withAsset(p,a.fir,s*2.6);else fir(p,s,true);props.push({n:normal(e,n),r:.40})
    }
    pathLights(world,anchor,world.spawn,world.star,0xffa97b,13)
    for(const [e,n,scale] of [[-.42,.36,1.43],[.02,.34,1.23],[-.34,.49,1.49],[.27,.56,1.16]]){
      const p=on(world,anchor,site(e,n))
      cane(p,scale)
    }
    for(const [e,n] of [[-.47,.31],[-.55,.45],[.09,.41],[.24,.49],[-.09,.93]]){
      const p=on(world,anchor,site(e,n))
      parcel(p,random(n*10)>.45?red:mint,gold,.55)
    }
  }
  if(world.id===1){
    for(const [e,n,s] of [[-.92,.61,.92],[.97,.38,.94],[.36,.93,1.03],[-.56,1.04,.78]]){
      const p=on(world,anchor,site(e,n));lodge(p,true);p.scale.setScalar(s)
      props.push({n:normal(e,n),r:.88})
    }
    ramps(world,anchor)
    pathLights(world,anchor,world.spawn,world.pads[0],0xffa87e,10)
  }
  const tower=world.id===2?bellTower(world,anchor):null
  if(tower)props.push({n:normal(1.0,.84),r:1.08})
  for(let i=0;i<9;i++){
    const e=random(i+55)*3.2-1.6,n=random(i+74)*1.1-.24
    const at=site(e,n)
    if(!isQuiet(at.n))continue
    const p=on(world,anchor,at);p.rotateY(random(i+777)*tau)
    if(a.gift && i%2)withAsset(p,a.gift,.46)
    else parcel(p,[red,mint,gold][i%3],i%3===2?red:cream,.55)
  }
  if(world.id===0){
    for(const [e,n] of [[-1.11,.67],[-.74,.86],[-.62,.78],[-.99,1.02],[-.91,.57]]){
      const p=on(world,anchor,site(e,n))
      if(a.gift)withAsset(p,a.gift,.56)
      else parcel(p)
    }
  }
  if(world.id===0&&a.tree)withAsset(on(world,anchor,site(-1.43,.73)),a.tree,3.7)
  const p=on(world,anchor,world.gate)
  const gate=wreath(p,a.wreath)
  const portal=glow(gate,halo,0x78ffcf,0,0,0,5.0,.42)
  const padModels=(world.pads??[]).map((where,i)=>pad(world,anchor,where,i))
  batchProps(anchor,new Set([p,tower?.alcove,...padModels.map(model=>model.p)]))
  return {anchor,gate,portal,props,tower,pads:padModels}
}

function makeParticles(scene,count,halo){
  const sprites=[], initial=[]
  const cloud=group(scene)
  const positions=new Float32Array(count*6), shades=new Float32Array(count*6)
  const trails=new T.BufferGeometry()
  trails.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
  trails.setAttribute('color',new T.BufferAttribute(shades,3).setUsage(T.DynamicDrawUsage))
  const streaks=new T.LineSegments(trails,new T.LineBasicMaterial({
    vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending,
  }))
  streaks.frustumCulled=false;scene.add(streaks)
  const tip=vec(), hue=new T.Color()
  for(let i=0;i<count;i++){
    const color=colors[i%colors.length]
    const o=glow(cloud,halo,color,0,0,0,.32,.8)
    o.visible=false;sprites.push(o);initial.push({v:vec(),time:0,max:1})
  }
  let next=0
  function burst(at,dir,amount=16,force=3){
    for(let j=0;j<amount;j++){
      const i=next++%count, v=initial[i].v
      v.set(random(next+85)*2-1,random(next+63)*2-1,random(next+242)*2-1)
      v.addScaledVector(dir,.72).normalize().multiplyScalar(force*(.31+random(next+131)*.69))
      initial[i].time=initial[i].max=.55+random(next+153)*.87
      sprites[i].position.copy(at);sprites[i].visible=true
    }
  }
  function update(dt){
    for(let i=0;i<count;i++){
      const el=sprites[i], p=initial[i]
      if(!el.visible){
        shades.fill(0,i*6,i*6+6)
        continue
      }
      p.time-=dt;el.visible=p.time>0
      const life=Math.max(0,p.time/p.max)
      el.position.addScaledVector(p.v,dt)
      el.material.opacity=Math.min(.80,life)
      el.scale.setScalar((.13+.43*life)*(i%5===0?1.45:1))
      tip.copy(el.position).addScaledVector(p.v,-(.045+.10*life))
      el.position.toArray(positions,i*6);tip.toArray(positions,i*6+3)
      hue.copy(el.material.color).multiplyScalar(life*1.84).toArray(shades,i*6)
      hue.multiplyScalar(.12).toArray(shades,i*6+3)
    }
    trails.attributes.position.needsUpdate=true
    trails.attributes.color.needsUpdate=true
  }
  return {burst,update}
}

export async function createView(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.30
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(54,1,.08,310)
  makeSky(scene)
  scene.add(new T.HemisphereLight(0xd2e9ff,0x9665bf,2.0))
  const key=new T.DirectionalLight(0xffead0,2.7);key.position.set(35,61,42);scene.add(key)
  const rim=new T.DirectionalLight(0xcab4ff,1.72);rim.position.set(-48,20,-45);scene.add(rim)
  const a=await loadAssets()
  if(a.diffuse){a.diffuse.wrapS=a.diffuse.wrapT=T.RepeatWrapping;a.diffuse.anisotropy=renderer.capabilities.getMaxAnisotropy()}
  if(a.bump)a.bump.wrapS=a.bump.wrapT=T.RepeatWrapping
  const halo=haloTexture(), globes=worlds.map(w=>makeGlobe(scene,w,a,halo))
  const hero=makeElf(scene)
  const hub=worlds[0], treeSite=on(hub,scene,hub.tree)
  treeSite.rotateY(-.42)
  const celebration=tree(treeSite)
  const festiveLight=new T.PointLight(0xffb358,0,22,.98)
  festiveLight.position.copy(position(hub,hub.tree)).addScaledVector(hub.tree.n,5.4)
  scene.add(festiveLight)
  const garland=group(treeSite)
  for(let i=0;i<34;i++)glow(garland,halo,colors[i%4],0,0,0,.68,.50)
  const sled=group(scene)
  if(a.sleigh)withAsset(sled,a.sleigh,1.0)
  else parcel(sled,red,gold,1.1)
  const load=group(sled,.13,.58,-.15);parcel(load,mint,gold,.58)
  for(const offset of [-.45,.45]){
    const runner=group(sled,offset,0,2.46)
    if(a.deer)withAsset(runner,a.deer,1.25)
    else bell(runner,.32)
    tube(sled,gold,[[offset,.59,2.18],[offset,.55,1.32],[.13,.72,.46]],.025)
  }
  const sledHalo=glow(sled,halo,0xffc26c,0,.46,-1.25,3.2,.57)
  const draftRings=[], clouds=[]
  for(let i=0;i<3;i++){
    const ring=group(scene)
    wreath(ring,null).position.y=0
    glow(ring,halo,i===0?0x63ffc8:0xffaa67,0,0,.10,5.2,.69)
    ring.scale.setScalar(1.75)
    draftRings.push(ring)
    const cloud=group(scene)
    const haze=mat(0xb5b5e9,{emissive:0x695d9a,emissiveIntensity:.25,roughness:.91,transparent:true,opacity:.49,depthWrite:false})
    for(let j=0;j<9;j++){
      const a=j*tau/9, r=1+random(j+32)*1.6
      ball(cloud,haze,Math.sin(a)*r,Math.sin(j*2.1)*1.03,Math.cos(a)*r,1.62,1.29,1.74)
    }
    glow(cloud,halo,0xaab5ff,0,0,0,8.9,.41)
    clouds.push(cloud)
  }
  const ornament=group(scene)
  const goldStar=mat(0xffbb50,{emissive:0xff7525,emissiveIntensity:1.33,roughness:.29,metalness:.44})
  star(ornament,goldStar,0,0,0,.60);glow(ornament,halo,0xffb344,0,0,0,3.6,.47)
  const orbitBells=[0,1].map(()=>{
    const g=group(scene);bell(g,.66)
    glow(g,halo,0xff5a5d,0,0,0,2.0,.30)
    return g
  })
  const flakesCount=120, snowGeo=new T.BufferGeometry(), flakes=new Float32Array(flakesCount*3)
  snowGeo.setAttribute('position',new T.BufferAttribute(flakes,3))
  const flurry=new T.Points(snowGeo,new T.PointsMaterial({color:0xf6efff,map:halo,size:.15,opacity:.63,transparent:true,depthWrite:false}))
  flurry.frustumCulled=false;scene.add(flurry)
  const punch=makeParticles(scene,95,halo)
  const shadow=mesh(scene,new T.PlaneGeometry(1.54,1.32),new T.MeshBasicMaterial({
    map:halo,color:0x37324f,transparent:true,opacity:.44,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
  }))
  const shadowUp=vec(0,0,1)
  const goalGlow=glow(scene,halo,0xffc964,0,0,0,3.4,.62)
  const mapping=vec(), at=vec(), look=vec(), f=vec()
  const origin=vec(), smoothUp=vec(0,1,0), desired=vec(), desiredLook=vec(), lookSmooth=vec()
  const view={renderer,scene,camera,globes,punch,hero,w:0,h:0}
  view.resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(view.w===w&&view.h===h)return
    view.w=w;view.h=h
    camera.aspect=w/Math.max(1,h)
    camera.fov=w>h?49:62
    camera.updateProjectionMatrix()
    renderer.setSize(w,h,false)
  }
  addEventListener('resize',view.resize)
  view.draw=(s,dt,input)=>{
    view.resize()
    const world=worlds[s.world], t=s.clock
    origin.copy(s.pos)
    f.copy(s.f)
    const jumpRise=s.flight?0:Math.min(1.9,s.h*.34)
    const distance=(view.w>view.h?8.0:7.5)+(s.flight?(s.flight.home?6.3:2.5):0)
    desired.copy(origin).addScaledVector(s.n,4.4-jumpRise).addScaledVector(f,-distance)
    desiredLook.copy(origin).addScaledVector(f,3.8).addScaledVector(s.n,.76-jumpRise)
    if(s.flight?.direction) {
      const axis=s.flight.direction
      desired.copy(origin).addScaledVector(s.n,s.flight.home?5.75:3.3).addScaledVector(axis,-distance)
      desiredLook.copy(origin).addScaledVector(axis,s.flight.home?12.8:6.1).addScaledVector(s.n,.95)
    }
    if(s.ending>0){
      const p=position(hub,hub.tree)
      const right=vec().crossVectors(f,s.n), orbit=Math.min(1,s.ending*.30)
      desired.copy(p).addScaledVector(hub.tree.n,7.2+orbit*2.8).addScaledVector(f,-12.7)
        .addScaledVector(right,orbit*6.1)
      desiredLook.copy(p).addScaledVector(hub.tree.n,3.4)
    }
    if(s.snap || dt===0){
      camera.position.copy(desired);smoothUp.copy(s.n);lookSmooth.copy(desiredLook)
    } else {
      camera.position.lerp(desired,1-Math.exp(-7.8*dt))
      smoothUp.lerp(s.n,1-Math.exp(-7.4*dt)).normalize()
      lookSmooth.lerp(desiredLook,1-Math.exp(-8.8*dt))
    }
    const rel=camera.position.clone().sub(world.center)
    if(!s.flight&&rel.length()<world.r+.82)
      camera.position.copy(world.center).addScaledVector(rel.normalize(),world.r+.82)
    camera.up.copy(smoothUp);camera.lookAt(lookSmooth);camera.updateMatrixWorld()
    hero.root.position.copy(origin)
    look.copy(origin).add(s.facing)
    hero.root.up.copy(s.n);hero.root.lookAt(look)
    const gait= Math.min(1,s.speed/4)
    const airborne=s.flight || s.h>s.ground+.075
    hero.figure.position.y=airborne?-.04:Math.abs(Math.sin(s.stride))*.082*gait
    hero.figure.rotation.x=airborne?-.30:.13*gait
    hero.figure.rotation.z=airborne?-input.x*.24:0
    for(let i=0;i<2;i++){
      const dir=i?1:-1
      hero.legs[i].rotation.x=airborne?.44-dir*.33:dir*Math.sin(s.stride)*.72*gait
      hero.arms[i].rotation.x=airborne?-1.08+dir*.33:-dir*Math.sin(s.stride)*.66*gait
    }
    hero.scarf.rotation.x=Math.sin(t*11)*.10+gait*.31+(airborne?.50:0)
    shadow.visible=!s.flight
    shadow.position.copy(world.center).addScaledVector(s.n,world.r+s.ground+.07)
    shadow.quaternion.setFromUnitVectors(shadowUp,s.n)
    shadow.material.opacity=.49/(1+s.h*.55)
    const gliding=Boolean(s.flight?.home)
    sled.visible=gliding||s.ending>.14
    if(gliding){
      sled.position.copy(origin).addScaledVector(s.n,-.34)
      sled.up.copy(s.n);sled.lookAt(origin.clone().add(s.flight.direction??f))
      sled.rotateZ(-input.x*.21)
      sledHalo.material.opacity=.42+.32*Math.sin(t*12)**2
      hero.root.position.addScaledVector(s.n,.54).addScaledVector(f,.18)
      hero.figure.rotation.x=-.27
      for(let i=0;i<2;i++)hero.legs[i].rotation.x=-.85
    }else if(sled.visible){
      const phase=s.ending*.85-1.1, center=position(hub,hub.tree), altitude=6+s.ending*.73
      sled.position.copy(center).add(vec(Math.sin(phase)*10.2,altitude+Math.cos(phase)*2,Math.cos(phase)*8))
      const nose=sled.position.clone().add(vec(Math.cos(phase)*7.9,.50,-Math.sin(phase)*6.8))
      sled.lookAt(nose);sled.rotateZ(-.16)
      sledHalo.material.opacity=.43+.25*Math.sin(t*12)**2
    }
    for(let i=0;i<clouds.length;i++){
      const cloud=clouds[i], ring=draftRings[i]
      cloud.visible=ring.visible=gliding
      if(gliding){
        const flight=s.flight, hazard=flight.pathObjects[i*2], gain=flight.pathObjects[i*2+1]
        cloud.position.copy(hazard.pos);cloud.rotateY(dt*.21)
        ring.visible=!gain.hit
        ring.position.copy(gain.pos)
        ring.up.copy(s.n);ring.lookAt(camera.position)
      }
    }
    const targetWorld=worlds[s.world]
    const starAt=s.world===2?bellStar(t):targetWorld.star
    ornament.visible=Boolean(!s.flight && s.stage===s.world&&s.stage<3)
    if(ornament.visible){
      ornament.position.copy(position(targetWorld,starAt));ornament.up.copy(starAt.n)
      ornament.lookAt(camera.position)
      ornament.rotateZ(Math.sin(t*2)*.22)
      ornament.position.addScaledVector(starAt.n,Math.sin(t*3)*.09)
      ornament.scale.setScalar(1+.12*Math.sin(t*2.15))
    }
    for(const [i,g] of globes.entries()){
      const open=s.phase==='wreath'&&s.world===i
      g.portal.material.opacity=open?.60+.13*Math.sin(t*5):.08
      g.gate.rotation.z=open?.06*Math.sin(t*2.3):0
      if(g.tower)g.tower.alcove.rotation.x=Math.sin(t*2.7)*.24
      for(const p of g.pads){
        p.kick*=Math.exp(-3.8*dt)
        p.cap.position.y=.25+p.kick*.79
        for(let j=0;j<p.springs.length;j++)p.springs[j].position.y=.16+j*(.17+p.kick*.12)
      }
    }
    for(let i=0;i<orbitBells.length;i++){
      const g=orbitBells[i], where=bellThreat(t,i)
      g.position.copy(position(worlds[2],where));g.quaternion.setFromUnitVectors(up,where.n)
      g.rotateZ(Math.sin(t*5+i)*.33)
    }
    const hasReturn=s.stage===3
    goalGlow.visible=hasReturn
    goalGlow.position.copy(position(hub,hub.tree)).addScaledVector(hub.tree.n,6.15)
    for(const [i,b] of celebration.bulbs.entries()){
      b.material.emissiveIntensity= s.ending ? 1.20+1.35*Math.sin(i*.76-s.ending*8)**2
        : .22+s.stage*.13+.07*Math.sin(t*4.3+i)
    }
    festiveLight.intensity=s.ending?Math.min(39,s.ending*25):s.stage*2
    garland.visible=s.ending>.04&&s.ending<5.45
    if(garland.visible){
      for(const [i,dot] of garland.children.entries()){
        const y=.48+i*.159, angle=i*.51-s.ending*3.4
        const radius=2.2-y*.29
        dot.position.set(Math.sin(angle)*radius,y,Math.cos(angle)*radius)
        dot.material.opacity=Math.max(.03,.7-Math.abs(y-s.ending*2.2)*.34)
      }
    }
    celebration.topper.rotation.y=t*(s.ending?2.1:.31)
    celebration.topper.scale.setScalar(s.ending?1+Math.min(1.07,s.ending*.8):.85)
    for(let i=0;i<flakesCount;i++){
      const x=(random(i+470)*2-1)*16
      const y=((random(i+342)*21 - t*(.36+random(i+78)*.61))%21+21)%21-7
      const z=(random(i+618)*2-1)*17
      at.copy(origin).addScaledVector(s.n,y).addScaledVector(f,z)
      at.x+=x+Math.sin(t+i)*.22
      flakes[i*3]=at.x;flakes[i*3+1]=at.y;flakes[i*3+2]=at.z
    }
    snowGeo.attributes.position.needsUpdate=true
    punch.update(dt)
    renderer.render(scene,camera)
  }
  view.screen=point=>{
    mapping.copy(point).project(camera)
    return {x:(mapping.x*.5+.5)*view.w,y:(.5-mapping.y*.5)*view.h}
  }
  return view
}
