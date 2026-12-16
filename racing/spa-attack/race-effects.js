import * as T from 'three'
import { clamp } from './track.js'
import { launchWindow } from './drive.js?v=canyon-air'
import { roadTraces, tyreContact } from './tyre-trails.js?v=canyon-air'

const {random,sin,cos,PI,abs}=Math
const sides=[-1,1]
const speedColor=new T.Color(0x52eaff)
const sparkColor=new T.Color(0xffa453)
const smokeColor=new T.Color(0xc1c7d0)
const waterColor=new T.Color(0x83c6f6)

function particleField(scene, capacity, luminous) {
  const positions=new Float32Array(capacity*3), colors=new Float32Array(capacity*3)
  const attributes=new Float32Array(capacity*3)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('tint',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('particle',new T.BufferAttribute(attributes,3).setUsage(T.DynamicDrawUsage))
  const material=new T.ShaderMaterial({
    uniforms:{resolution:{value:750}, bright:{value:luminous?1:0}},
    vertexShader:`
      uniform float resolution;
      attribute vec3 particle;
      attribute vec3 tint;
      varying vec3 vTint;
      varying vec3 vParticle;
      void main(){
        vTint=tint;
        vParticle=particle;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(resolution*particle.x/max(1.,-p.z),1.,128.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float bright;
      varying vec3 vTint;
      varying vec3 vParticle;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float angle=vParticle.z;
        uv=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*uv;
        float radial=1.-length(uv)*2.;
        float swirls=sin(15.*uv.x+9.*uv.y)*sin(17.*uv.y-9.*uv.x)*.16;
        float plume=pow(clamp(radial+swirls,0.,1.),1.8);
        float streak=exp(-abs(uv.x)*17.-abs(uv.y)*4.)*smoothstep(0.,.2,.5-abs(uv.y));
        float core=pow(max(0.,1.-length(uv*vec2(2.9,1.4))*2.),3.);
        float opacity=mix(plume,streak+core,bright)*vParticle.y;
        if(opacity<.012) discard;
        gl_FragColor=vec4(vTint*(1.+bright*core*.8),opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent:true, depthWrite:false,
    blending:luminous?T.AdditiveBlending:T.NormalBlending,
  })
  const cloud=new T.Points(geometry,material)
  cloud.frustumCulled=false
  scene.add(cloud)
  const entries=Array.from({length:capacity},()=>({life:0,p:new T.Vector3(),v:new T.Vector3(),color:new T.Color()}))
  let cursor=0
  function emit(point, velocity, lifetime, size, growth, opacity, color, gravity=0, angle=0) {
    const p=entries[cursor]
    cursor=(cursor+1)%capacity
    p.p.copy(point);p.v.copy(velocity);p.color.copy(color)
    Object.assign(p,{life:lifetime,lifetime,size,growth,opacity,gravity,angle})
  }
  function update(dt, height) {
    material.uniforms.resolution.value=height*.74
    let active=0
    for(const entry of entries) {
      if(entry.life<=0)continue
      entry.life-=dt
      if(entry.life<=0)continue
      entry.v.y-=entry.gravity*dt
      entry.p.addScaledVector(entry.v,dt)
      const age=1-entry.life/entry.lifetime
      entry.p.toArray(positions,active*3)
      entry.color.toArray(colors,active*3)
      attributes[active*3]=entry.size+age*entry.growth
      attributes[active*3+1]=entry.opacity*(1-age)**1.25
      attributes[active*3+2]=entry.angle
      active++
    }
    geometry.setDrawRange(0,active)
    geometry.attributes.position.needsUpdate=true
    geometry.attributes.tint.needsUpdate=true
    geometry.attributes.particle.needsUpdate=true
  }
  return {emit,update,clear(){for(const entry of entries)entry.life=0}}
}

export function raceEffects(config, at, scene, renderer) {
  const mode=config.mode
  const smoke=particleField(scene, mode===2||mode===3?116:72,false)
  const sparks=particleField(scene,144,true)
  const traces=roadTraces(at,scene)
  const velocity=new T.Vector3()
  let lastDistance=0, lastGear=0,lastS=-10,elapsed=0,tick=0,boostTick=0
  let lastHits=0,lastSector=0,lastChanges=0,lastPoints=0,lastDone=false,lastBoost=false,lastRunning=false
  const litColor=new T.Color(config.color)
  const ringMaterial=new T.MeshBasicMaterial({
    color:litColor,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  })
  const ring=new T.Mesh(new T.RingGeometry(.84,1,48),ringMaterial)
  ring.rotation.x=-PI/2;ring.visible=false;scene.add(ring)
  let pulse=0, lastRace

  const launchLights=[]
  if(mode===4){
    const block=at(15,0,4.7)
    const gantry=new T.Group()
    gantry.position.set(block.x,block.y,block.z)
    gantry.rotation.y=-block.t
    const base=new T.Mesh(new T.BoxGeometry(4.1,.86,.28),new T.MeshStandardMaterial({color:0x151720,metalness:.52,roughness:.38}))
    gantry.add(base);scene.add(gantry)
    for(let i=0;i<5;i++){
      const light=new T.Mesh(new T.SphereGeometry(.255,18,10),new T.MeshBasicMaterial({color:0x402329}))
      light.position.set((i-2)*.74,0,.19)
      gantry.add(light);launchLights.push(light)
    }
  }

  function localVel(t,forward,side,up) {
    return velocity.set(sin(t)*forward+cos(t)*side,up,-cos(t)*forward+sin(t)*side)
  }

  function emitBurst(field, p, count, color, options={}) {
    const {kick=7,side=0,life=.6,size=.22,opacity=.77,gravity=9.8}=options
    for(let i=0;i<count;i++){
      const direction=(random()-.5)*kick + side
      field.emit(p,localVel(p.t,(random()-.58)*kick,direction,1+random()*kick*.73),
        life*(.40+random()*.67),size*(.50+random()*.83),0,opacity, color,gravity,direction*.19)
    }
  }

  function tyrePosition(r,side,height){
    return tyreContact(at,r,side,height)
  }

  function setRing(p,color) {
    ring.position.set(p.x,p.y,p.z)
    ringMaterial.color.copy(color)
    pulse=.67
  }

  function update(r,dt,puddles,puddleLevel) {
    if(r!==lastRace || r.s<lastS || (!r.run&&lastRunning)){
      smoke.clear();sparks.clear();traces.clear()
      lastDistance=0;lastHits=0;lastSector=0;lastChanges=0;lastPoints=0;pulse=0
      lastDone=false;lastBoost=false;lastRunning=false;tick=0;boostTick=0
    }
    elapsed+=dt
    traces.update(r)
    tick=Math.max(0,tick-dt)
    boostTick=Math.max(0,boostTick-dt)
    const boost=r.boost>0 || r.driftBoost>0
    const tyresSliding=r.drifting||r.slip>.43||r.warming||r.brake>.85&&r.v>18
    const water=r.wet>.18
    if((tyresSliding||water||r.off)&&tick===0){
      tick=mode===3?.039:.055
      for(const side of sides){
        const p=tyrePosition(r,side*.83,water?.12:.21)
        const v=localVel(p.t,-1.2-r.v*.075,side*(water?2.9:1.15),water?1.17:.69)
        smoke.emit(p,v,water?.53:1.2,water?.43:.56,water?.76:1.67,water?.58:.54,water?waterColor:smokeColor,water?2.2:0,random()*PI)
        if(r.drifting&&!water){
          const extra=tyrePosition(r,side*.95,.31)
          smoke.emit(extra,localVel(extra.t,-2.1-r.v*.06,side*1.55,.77),
            1.58,.76,2.28,.72,smokeColor,0,random()*PI)
        }
        if(water)emitBurst(sparks,p,4,waterColor,{kick:4,life:.44,size:.23,opacity:.51,side:side*2,gravity:6})
      }
      if(mode===2&&water&&pulse<=0)setRing(at(r.s,r.x,.032),waterColor)
    }

    if(mode===2&&r.s-lastDistance>2.7){
      lastDistance=r.s
      for(const rival of r.traffic){
        if(r.rain<.28||rival.s-r.s<2||rival.s-r.s>55||puddleLevel(rival.s,rival.x,puddles)<.35)continue
        const p=at(rival.s-2.1,rival.x,.24)
        smoke.emit(p,localVel(p.t,-2,0,1.3),.74,.8,1.45,.30,waterColor,1,random()*PI)
        emitBurst(sparks,p,4,waterColor,{kick:4,life:.44,opacity:.49})
      }
    }

    if((boost||mode===0&&r.wake&&r.draft>.22)&&boostTick===0){
      boostTick=boost?.031:.095
      const draftCar=r.traffic[r.wakeCar]
      for(const side of sides){
        const p=!boost&&draftCar
          ? at(draftCar.s-4.1,draftCar.x+side*1.07,.42)
          : tyrePosition(r,side*.57,.38)
        sparks.emit(p,localVel(p.t,-7-side*.30,side*.23,.11),boost?.49:.31,boost?.45:.19,
          boost?.17:.12,boost?.83:.42,speedColor,0,side*.12)
      }
    }
    if(boost&&!lastBoost){
      const p=at(r.s,r.x,.055)
      setRing(p,speedColor)
      emitBurst(sparks,p,24,speedColor,{kick:12,size:.32,side:0,life:.61})
    }
    if(r.hits>lastHits){
      const side=r.damageCorner%2===0?-1:1
      const nose=r.damageCorner<2?1.85:-1.7
      const origin=at(r.s+nose,r.x+side*.86,.48)
      emitBurst(sparks,origin,Math.round(26+r.impact*18),sparkColor,
        {kick:13,side:-side*4,life:.82,size:.42})
      smoke.emit(origin,localVel(origin.t,-2,-side*.55,.65),.84,.59,1.26,.50,smokeColor)
    }
    if(r.run&&r.damageLoad>.48&&tick<=0){
      const engine=at(r.s+1.72,r.x,.74)
      smoke.emit(engine,localVel(engine.t,-r.v*.36,.2,1.1),.83,.56,1.40,.49,smokeColor)
      tick=.19
    }
    if(r.splits.length>lastSector || r.changes>lastChanges){
      const p=at(r.s,r.x,.058)
      setRing(p,litColor)
      for(const side of sides)emitBurst(sparks,at(r.s,r.x+side*1.64,.16),12,litColor,
        {kick:5.5,side:side*2.1,size:.32,gravity:7,life:.62})
    }
    if(Math.floor(r.points)>lastPoints&&mode===3){
      const p=at(r.s,r.x,.057)
      setRing(p,litColor)
      emitBurst(sparks,p,r.chain>1?24:13,litColor,{kick:8,size:.29,life:.62})
    }
    if(mode===4){
      const window=launchWindow(r.heat)
      const ready=r.held&&r.rpm>=window.low&&r.rpm<=window.high
      for(const [i,light] of launchLights.entries()){
        const warmBand=clamp((r.heat-.27)*10,0,5)
        const brightness=ready||r.run || i<warmBand
        light.material.color.set(r.run||ready?0x4bff8d:r.heat>.78?0xff6424:brightness?0xffaf4b:0x65332d)
        light.scale.setScalar((ready||r.run)?1.19:1)
      }
      if((r.run&&!lastRunning || r.gear>lastGear && r.kick>0) && r.run) {
        for(const side of sides){
          const p=tyrePosition(r,side*.57,.37)
          emitBurst(sparks,p,12,r.kick>0?sparkColor:smokeColor,{kick:8,life:.51,size:.36})
        }
        if(!lastRunning){
          smoke.emit(at(r.s-2,r.x,.30),velocity.set(0,.44,0),1.1,.8,2,.67,smokeColor)
          setRing(at(r.s,r.x,.06),r.kick>0?speedColor:sparkColor)
        }
      }
    }
    if(r.done&&!lastDone&&!r.timedOut){
      for(const side of sides) {
        const p=at(r.s+3,side*5.3,.46)
        emitBurst(sparks,p,20,r.win?litColor:sparkColor,{kick:12,side:-side*3,life:1.05,size:.48})
      }
    }
    pulse=Math.max(0,pulse-dt)
    ring.visible=pulse>0
    if(pulse>0){
      ring.scale.setScalar(1.0+(1-pulse/.67)*4.4)
      ringMaterial.opacity=pulse*.95
    }
    const height=renderer.domElement.height
    smoke.update(dt,height);sparks.update(dt,height)
    lastRace=r;lastS=r.s;lastGear=r.gear;lastHits=r.hits;lastSector=r.splits.length;lastChanges=r.changes;lastPoints=Math.floor(r.points)
    lastDone=r.done;lastBoost=boost;lastRunning=r.run
  }
  return update
}
