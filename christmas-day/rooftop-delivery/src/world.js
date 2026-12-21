import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {clamp,mix,seals,soft,FINALE_TIME} from './route.js'
import {mesh,group,material,prop,texGlow,pack,buildTown,V,rand} from './art.js'
import {mechanisms} from './rigs.js'
import {makeElf} from './hero.js'
import {craftEffects,sleighTakeoff} from './effects.js'
import {snowGarden} from './garden.js'
import {addRoofDangers} from './perils.js'

const file=name=>new URL('../assets/'+name,import.meta.url).href
function sky(scene){
  const shade=new T.ShaderMaterial({
    vertexShader:'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;
    void main(){
      vec3 v=normalize(d);
      float f=smoothstep(-.20,.59,v.y);
      vec3 c=mix(vec3(.34,.24,.39),vec3(.022,.062,.195),f);
      float l=dot(v,normalize(vec3(-.34,.164,-1.)));
      c+=vec3(.43,.177,.088)*pow(max(0.,l),7.5);
      c+=vec3(.035,.020,.041)*sin(v.y*10.+v.x*3.)*exp(-abs(v.y)*5.);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    side:T.BackSide,depthWrite:false,
  })
  const dome=mesh(scene,new T.SphereGeometry(109,30,22),shade)
  dome.renderOrder=-2
  const moon=new T.Mesh(new T.SphereGeometry(2.0,22,16),new T.MeshBasicMaterial({color:0xffd7a8,toneMapped:false,fog:false}))
  moon.position.set(-24,15,-96)
  dome.add(moon)
  return dome
}
function weather(scene,map){
  const n=365,pos=new Float32Array(n*3),geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
  const snow=new T.Points(geometry,new T.PointsMaterial({map,size:.13,color:0xeef3ff,transparent:true,depthWrite:false,opacity:.72,toneMapped:false}))
  snow.frustumCulled=false;scene.add(snow)
  return (time,along,y)=>{
    for(let i=0;i<n;i++){
      const j=i*3
      pos[j]=(rand(i+94)-.5)*27+Math.sin(i+time*.81)*.83
      pos[j+1]=y-3+T.MathUtils.euclideanModulo(rand(i+294)*15-time*(.58+rand(i+347)*.58),15)
      pos[j+2]=along+rand(i+465)*51-36
    }
    geometry.attributes.position.needsUpdate=true
  }
}
function sparklers(scene,map){
  const max=905,xyz=new Float32Array(max*3),colors=new Float32Array(max*3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage))
  const cloud=new T.Points(geo,new T.PointsMaterial({map,vertexColors:true,size:.21,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false}))
  cloud.frustumCulled=false;scene.add(cloud)
  const events=[],tint=new T.Color()
  return {
    reset(){events.length=0},
    add(e){if(['wake','settle','jump','land','gust','fork','fork-docked','pickup','bell','stocking','trolley-hold','checkpoint','deliver','snow-hit','snow-key','snow-clear','roof-hit','roof-break'].includes(e.kind))events.push(e)},
    draw(t){
      let n=0
      for(let j=events.length-1;j>=0;j--){
        const e=events[j],age=t-e.time,final=e.kind==='deliver'||e.kind==='finish'
        const maxAge=final?3.7:e.kind==='land'||e.kind==='jump'?.56:1.50
        if(age<0||age>maxAge){events.splice(j,1);continue}
        const count=final?460:e.kind==='land'||e.kind==='jump'?39:134
        const x=e.tag?seals[e.tag].point[0]:e.x,z=e.tag?seals[e.tag].point[2]:e.z
        const color=final||['gust','bell','trolley-hold','snow-key'].includes(e.kind)?0xffd582:['stocking','snow-clear'].includes(e.kind)?0x85ffb6:e.tag?seals[e.tag].color:0xb8e9fb
        const alpha=(1-age/maxAge)**1.55
        for(let i=0;i<count&&n<max;i++){
          const k=n++*3,a=rand(i+49)*Math.PI*2,r=age*(.21+rand(i+189)*(final?4.1:1.9))
          xyz[k]=x+Math.sin(a)*r;xyz[k+1]=e.y+.14+Math.max(0,age*(1.55+rand(i+152)*(final?5.7:2.85))-age*age*2.58)
          xyz[k+2]=z+Math.cos(a)*r
          tint.setHex(i%5===1?0xffdc9c:color)
          colors[k]=tint.r*alpha;colors[k+1]=tint.g*alpha;colors[k+2]=tint.b*alpha
        }
      }
      geo.setDrawRange(0,n);geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true
    },
  }
}
export async function createView(canvas){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.12,123)
  scene.fog=new T.FogExp2(0x797f9e,.013)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.55))
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10
  const horizon=sky(scene)
  scene.add(new T.HemisphereLight(0xbad8ff,0x5e456e,1.46))
  const gold=new T.DirectionalLight(0xffc598,2.44);gold.position.set(-15,15,7);scene.add(gold)
  const rim=new T.DirectionalLight(0x95b8ff,1.94);rim.position.set(7,10,-15);scene.add(rim)
  const loader=new GLTFLoader(),textures=new T.TextureLoader()
  const [assets,texture,env]=await Promise.all([
    Promise.all(Object.entries({fir:'fir',tree:'tree',lamp:'lamp',gift:'gift',sled:'sled-long',reindeer:'reindeer',
      wreath:'wreath-decorated',nutcracker:'nutcracker',santa:'santa'}).map(async([key,n])=>[key,pack((await loader.loadAsync(file(n+'.glb'))).scene)])).then(Object.fromEntries),
    Promise.all(Object.entries({snow:'snow',snowNormal:'snow-norm',wood:'wood',woodNormal:'wood-normal',stone:'stone',stoneNormal:'stone-normal',
      roof:'roof',roofNormal:'roof-normal',roofRough:'roof-rough'})
      .map(async([key,n])=>[key,await textures.loadAsync(file(n+'.jpg'))])).then(Object.fromEntries),
    new HDRLoader().loadAsync(file('dawn.hdr')),
  ])
  for(const [key,t] of Object.entries(texture)){
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.setScalar(key.startsWith('snow')?1.15:key.startsWith('roof')?2.61:1.9)
    t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),6)
    if(!key.endsWith('Normal')&&!key.endsWith('Rough'))t.colorSpace=T.SRGBColorSpace
  }
  env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;scene.environmentIntensity=.72
  const map=texGlow(),town=buildTown(scene,assets,texture,map),hero=makeElf(scene,town,map)
  const terrain=mechanisms(scene,town,map),snow=weather(scene,map),sparks=sparklers(scene,map)
  const snowCourse=snowGarden(scene,town,map)
  const roofCourse=addRoofDangers(scene,town,map)
  const craft=craftEffects(scene,map),takeoff=sleighTakeoff(scene,town,map)
  const next=V(),focus=V(),look=V(),projection=V()
  const gift=prop(scene,assets.gift,0,0,0,.49,.25)
  const glimmer=mesh(scene,new T.SphereGeometry(.13,16,12),material(0xffe4a0,{emissive:0xffb761,emissiveIntensity:1.69}),0,0,0)
  const glowPos=group(scene)
  glowPos.add(glimmer)
  const sledBase=town.sleigh.position.clone(),flightPos=V()
  const magicLight=new T.PointLight(0xffbe8a,0,7.6,1.7);scene.add(magicLight)
  let w=0,h=0,wall=0,deliver=null,lastZ=.45,sway=0,split=0,pulse=null
  function react(e){
    sparks.add(e)
    craft.react(e)
    if(e.kind==='deliver')deliver=e
    if(['wake','gust','stocking','deliver','snow-key'].includes(e.kind))pulse=e
    if(['land','settle','gust','fork-docked','snow-hit','roof-hit','roof-break'].includes(e.kind)){
      sway=e.kind.endsWith('-hit')?.68:e.kind==='gust'?.38:e.kind==='land'?.14:.24
    }
  }
  function fit(){
    w=canvas.clientWidth;h=canvas.clientHeight
    renderer.setSize(w,h,false);camera.aspect=w/h
    camera.fov=mix(59,46,clamp((camera.aspect-.49)/.92))
    camera.updateProjectionMatrix()
  }
  function draw(r,dt,snap=false,after=0){
    if(canvas.clientWidth!==w||canvas.clientHeight!==h)fit()
    wall+=dt;sway*=Math.exp(-dt*10.5)
    const p=r.player,wide=clamp((camera.aspect-.62)/.93),final=deliver?clamp((r.time-deliver.time+after)/FINALE_TIME):0
    const routes=r.checkpoint===3?soft((-p.z-34.6)/3.1):0
    split=mix(split,routes,snap?1:1-Math.exp(-dt*4.2))
    const gardenActive=r.checkpoint===6&&!r.garden.cleared
    const distance=6.25+wide*1.79+split*2.66
    const follow=gardenActive?Math.min(distance,Math.max(1.96,-56.85-p.z)):distance
    const close=distance-follow
    const y=p.y< -2?Math.max(-1,p.y):p.y
    const stationLook=r.checkpoint===7?clamp((1.1-p.x)*.29,0,1.38):0
    const gardenLook=gardenActive?clamp((-2.35-p.x)*.34,-1.40,1.08)*(1-.73*clamp(close/3.22)):0
    const bellLook=r.checkpoint===2?-clamp(p.x*.34,0,.82):0
    const sideways=wide*.88+clamp(p.vx*.30,-1,1)+gardenLook*.55+bellLook*.36
    const sweep=soft((final-.27)/.63)
    next.set(p.x+sideways+split*1.36-sweep*.81,y+4.18+wide*.45+Math.sin(wall*23)*sway+split*2.0+sweep*2.56+close*.17,p.z+follow+sweep*1.85)
    focus.set(p.x+p.vx*.26+sweep*2.35+stationLook+split*2.40+gardenLook+bellLook,y+.85+sweep*2.75-split*.14,p.z-3.62-sweep*5.12+close*.48)
    const factor=snap||Math.abs(p.z-lastZ)>4.7?1:1-Math.exp(-dt*6.1)
    camera.position.lerp(next,factor);look.lerp(focus,factor)
    if(gardenActive&&p.z> -62)camera.position.z=Math.min(camera.position.z,next.z+.10)
    camera.lookAt(look);camera.updateMatrixWorld();horizon.position.copy(camera.position);lastZ=p.z
    terrain.draw(r,wall);snowCourse.draw(r,wall);roofCourse.draw(r);hero.draw(r,dt,wall,snap);craft.draw(r);takeoff.draw(r,final)
    town.padStar.rotation.y=wall*.78;town.padGlow.material.opacity=.55+.23*Math.sin(wall*4)
    gift.visible=Boolean(deliver&&final<.32);glowPos.visible=gift.visible
    takeoff.track(final,flightPos);town.sleigh.position.copy(flightPos)
    town.sleigh.rotation.y=.64-sweep*.92
    town.sleigh.rotation.x=sweep*.20
    town.sleigh.rotation.z=Math.sin(sweep*Math.PI)*-.16
    if(gift.visible){
      const f=clamp(final/.32)
      gift.position.set(mix(deliver.x,sledBase.x,f),mix(deliver.y+1.21,sledBase.y+.94,f)+Math.sin(f*Math.PI)*1.13,mix(deliver.z,sledBase.z+.24,f))
      gift.rotation.y=f*5.1;glowPos.position.copy(gift.position)
    }
    if(pulse){
      const age=r.time+after-pulse.time
      const pos=pulse.kind==='deliver'?town.sleigh.position:null
      magicLight.position.set(pos?.x??pulse.x,(pos?.y??pulse.y)+1.35,pos?.z??pulse.z)
      magicLight.intensity=Math.max(0,1-age/(pulse.kind==='deliver'?3.2:1.2))**2*18
    }
    snow(wall,p.z,p.y)
    sparks.draw(r.time+after)
    renderer.render(scene,camera)
  }
  function screen(pos){
    projection.fromArray(pos).project(camera)
    return {x:(projection.x*.5+.5)*w,y:(.5-projection.y*.5)*h,z:projection.z}
  }
  return {draw,react,screen,reset(){deliver=pulse=null;lastZ=.45;sway=split=0;magicLight.intensity=0;sparks.reset();craft.reset()}}
}
