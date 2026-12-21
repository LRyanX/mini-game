import * as T from 'three'
import {BELL_WAVE_RADIUS,BELL_WAVE_SPEED,cap,level,SIZE,TREE} from './battle.js'

const TAU=Math.PI*2
const phase=(x,a,b)=>cap((x-a)/(b-a),0,1)
const smooth=t=>t*t*(3-2*t)
const random=n=>T.MathUtils.euclideanModulo(Math.sin(n*726.48+71.67)*35835.27,1)
const cube=new T.BoxGeometry()
const slope=Math.atan2(1.46,2.60)
const basic=(color,opacity)=>new T.MeshBasicMaterial({
  color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false
})
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const o=new T.Mesh(geometry,material)
  o.position.set(x,y,z);parent.add(o)
  return o
}
function block(parent,material,x,y,z,w,h,d){
  const o=mesh(parent,cube,material,x,y,z)
  o.scale.set(w,h,d);return o
}
function ring(parent,r,t,material){
  return mesh(parent,new T.TorusGeometry(r,t,8,72),material)
}
function rotor(scene,m){
  const upper=new T.Group()
  upper.position.set(0,4.62,-8.81);scene.add(upper)
  const frame=ring(upper,2.96,.058,m.brass)
  frame.scale.y=1.07
  const outer=new T.Group(),inner=new T.Group()
  upper.add(outer,inner)
  ring(outer,2.76,.094,m.ornGold)
  ring(outer,2.91,.036,m.ornIce)
  ring(inner,2.34,.049,m.ornIce)
  ring(inner,2.21,.021,m.ornGold)
  const teeth=new T.InstancedMesh(cube,m.brass,24)
  const die=new T.Object3D()
  for(let i=0;i<24;i++){
    const a=i*TAU/24
    die.position.set(Math.sin(a)*2.83,Math.cos(a)*2.83,0)
    die.rotation.z=-a
    die.scale.set(.144,.32,.125)
    die.updateMatrix();teeth.setMatrixAt(i,die.matrix)
  }
  outer.add(teeth)
  const petalShape=new T.Shape()
  petalShape.moveTo(0,0);petalShape.lineTo(-.38,.65);petalShape.lineTo(-.19,.98)
  petalShape.lineTo(-.32,1.29);petalShape.lineTo(0,1.85);petalShape.lineTo(.32,1.29)
  petalShape.lineTo(.19,.98);petalShape.lineTo(.38,.65);petalShape.closePath()
  const petalGeo=new T.ExtrudeGeometry(petalShape,{depth:.075,bevelSize:.04,bevelThickness:.035,bevelSegments:1})
  const petals=Array.from({length:6},(_,i)=>{
    const mount=new T.Group(),hinge=new T.Group()
    mount.position.set(TREE.x,TREE.y+.13,TREE.z-.46);mount.rotation.y=i*TAU/6
    hinge.position.z=.87;mount.add(hinge);scene.add(mount)
    mesh(hinge,petalGeo,m.iceCloth)
    const spine=block(hinge,m.ornGold,0,.69,.092,.072,1.25,.045)
    spine.rotation.z=.005
    return hinge
  })
  return {outer,inner,petals}
}
function conveyors(scene,m){
  const die=new T.Object3D()
  return [-5.48,5.48].map(x=>{
    const root=new T.Group()
    root.position.x=x;scene.add(root)
    const slats=new T.InstancedMesh(cube,m.ornIce,8)
    const accents=new T.InstancedMesh(cube,m.ornGold,8)
    slats.frustumCulled=accents.frustumCulled=false
    root.add(slats,accents)
    const lids=[-1,1].map(sign=>{
      const pivot=new T.Group()
      pivot.position.set(sign*1.09,.75,-4.42);pivot.rotation.x=slope
      const cover=new T.Group()
      pivot.add(cover);root.add(pivot)
      block(cover,m.iceCloth,-sign*.42,0,0,.82,.115,2.97)
      block(cover,m.ornGold,-sign*.04,.09,0,.072,.07,2.73)
      return {cover,sign}
    })
    return {x,slats,accents,lids,die,open:0}
  })
}

function terrainRibbon(scene,color,width=96){
  const geometry=new T.BufferGeometry(),positions=new Float32Array(width*18)
  geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
  geometry.setDrawRange(0,0)
  const o=mesh(scene,geometry,basic(color,0))
  o.frustumCulled=false;o.renderOrder=2
  return {o,geometry,positions,width}
}
function terrainArc(strip,x,z,inner,outer,opacity,angle=TAU,lift=.047){
  const {o,geometry,positions,width}=strip
  o.visible=opacity>.01&&outer>0
  if(!o.visible)return
  let count=0
  for(let i=0;i<width;i++){
    const a=i*angle/width,b=(i+1)*angle/width
    const ax=x+Math.sin(a)*inner,az=z+Math.cos(a)*inner
    const bx=x+Math.sin(a)*outer,bz=z+Math.cos(a)*outer
    const cx=x+Math.sin(b)*outer,cz=z+Math.cos(b)*outer
    const dx=x+Math.sin(b)*inner,dz=z+Math.cos(b)*inner
    if(Math.abs(bx)>SIZE.side+.12||bz<SIZE.back||bz>SIZE.front||Math.abs(cx)>SIZE.side+.12||cz<SIZE.back||cz>SIZE.front)continue
    const ay=level(ax,az)+lift,by=level(bx,bz)+lift,cy=level(cx,cz)+lift,dy=level(dx,dz)+lift
    positions.set([ax,ay,az,bx,by,bz,cx,cy,cz,ax,ay,az,cx,cy,cz,dx,dy,dz],count*3)
    count+=6
  }
  geometry.setDrawRange(0,count);geometry.attributes.position.needsUpdate=true
  o.material.opacity=opacity
}
function risingFront(strip,x,z,radius,height,opacity){
  const {o,geometry,positions,width}=strip
  o.visible=opacity>.015&&radius>0
  if(!o.visible)return
  let count=0
  for(let i=0;i<width;i++){
    const a=i*TAU/width,b=(i+1)*TAU/width
    const ax=x+Math.sin(a)*radius,az=z+Math.cos(a)*radius
    const bx=x+Math.sin(b)*radius,bz=z+Math.cos(b)*radius
    if(Math.abs(ax)>SIZE.side||az<SIZE.back||az>SIZE.front||Math.abs(bx)>SIZE.side||bz<SIZE.back||bz>SIZE.front)continue
    const ay=level(ax,az)+.075,by=level(bx,bz)+.075
    const ah=height*(.46+random(i+76)*.84),bh=height*(.46+random(i+77)*.84)
    positions.set([ax,ay,az,bx,by,bz,bx,by+bh,bz,ax,ay,az,bx,by+bh,bz,ax,ay+ah,az],count*3)
    count+=6
  }
  geometry.setDrawRange(0,count);geometry.attributes.position.needsUpdate=true
  o.material.opacity=opacity
}

export function buildSpectacle(scene,m){
  const stage=rotor(scene,m),lanes=conveyors(scene,m)
  const wave=terrainRibbon(scene,0xbefcff),waveBehind=terrainRibbon(scene,0xffd87d)
  wave.o.material.blending=waveBehind.o.material.blending=T.AdditiveBlending
  const snowCrest=terrainRibbon(scene,0x9ef5ff,88),heatCrest=terrainRibbon(scene,0xff8653,72)
  snowCrest.o.material.blending=heatCrest.o.material.blending=T.AdditiveBlending
  const warning=terrainRibbon(scene,0xff4e66,60),rim=terrainRibbon(scene,0xffaf83,60)
  const timer=terrainRibbon(scene,0xfff2ad,60),impactWave=terrainRibbon(scene,0xff9859,84)
  const cracksGeo=new T.BufferGeometry(),cracksPos=new Float32Array(6*48)
  cracksGeo.setAttribute('position',new T.BufferAttribute(cracksPos,3).setUsage(T.DynamicDrawUsage))
  const cracks=new T.LineSegments(cracksGeo,new T.LineBasicMaterial({color:0xffbe73,transparent:true,depthWrite:false,toneMapped:false}))
  cracks.frustumCulled=false;cracks.renderOrder=3;scene.add(cracks)
  const debris=new T.InstancedMesh(new T.IcosahedronGeometry(.17),m.ornGold,86)
  const chip=new T.Object3D(),pale=new T.Color(0xc1f8ff),red=new T.Color(0xe25065),gold=new T.Color(0xffc66e)
  for(let i=0;i<86;i++)debris.setColorAt(i,i%4===1?red:i%3===2?pale:gold)
  debris.frustumCulled=false;scene.add(debris)
  const packages=new T.InstancedMesh(cube,m.velvet,12),ties=new T.InstancedMesh(cube,m.ornGold,24)
  packages.frustumCulled=ties.frustumCulled=false
  scene.add(packages,ties)

  function draw(r,wallTime,dt){
    const age=r.time-r.bellLight
    const lift=smooth(phase(age,0,.58))*(1-smooth(phase(age,1.42,3.0)))
    const celebration=!!r.ending
    stage.outer.rotation.set(.09+lift*.28,Math.sin(wallTime*.55)*.07+lift*.48,wallTime*.13+Math.max(0,r.bells-1+smooth(phase(age,0,2.70)))*1.40)
    stage.inner.rotation.set(-.14-lift*.38,Math.cos(wallTime*.49)*.10-lift*.36,-wallTime*.26-Math.max(0,r.bells-1+smooth(phase(age,0,2.0)))*1.87)
    for(const [i,hinge] of stage.petals.entries()){
      const a=age-i*.069
      const opening=smooth(phase(a,0,.44))*(1-smooth(phase(a,1.14,2.48)))
      hinge.rotation.x=-Math.PI/2+opening*1.29
    }
    for(const lane of lanes){
      const active=r.belt?.x===lane.x
      const since=active?r.time-r.belt.from:0
      lane.open=active?smooth(phase(since,0,.50)):Math.max(0,lane.open-dt*2)
      lane.slats.visible=lane.accents.visible=lane.open>.018
      for(const {cover,sign} of lane.lids)cover.rotation.z=-sign*lane.open*1.29
      if(!lane.slats.visible)continue
      const die=lane.die
      for(let i=0;i<8;i++){
        const along=T.MathUtils.euclideanModulo(i/8+since*.92,1)
        const z=-3.15-along*2.54,y=level(lane.x,z)
        die.position.set(0,y+.060,z);die.rotation.set(slope,0,0);die.scale.set(1.45,.067,.202)
        die.updateMatrix();lane.slats.setMatrixAt(i,die.matrix)
        die.position.y+=.052;die.scale.set(.72,.032,.061)
        die.updateMatrix();lane.accents.setMatrixAt(i,die.matrix)
      }
      lane.slats.instanceMatrix.needsUpdate=lane.accents.instanceMatrix.needsUpdate=true
    }
    const radius=age*BELL_WAVE_SPEED
    const spreading=age>=0&&radius<BELL_WAVE_RADIUS+.65
    terrainArc(wave,TREE.x,TREE.z,Math.max(0,radius-.26),radius+.13,spreading?.87:0,TAU,.095)
    const echo=radius-1.02
    terrainArc(waveBehind,TREE.x,TREE.z,Math.max(0,echo-.21),echo,spreading?.57:0,TAU,.084)
    risingFront(snowCrest,TREE.x,TREE.z,radius,.37+phase(age,0,.7)*.27,spreading?.25:0)

    const slam=r.boss?.slam
    if(slam){
      const fraction=phase(r.time,slam.from,slam.at)
      terrainArc(warning,slam.x,slam.z,0,slam.radius,.10+fraction*.23)
      terrainArc(rim,slam.x,slam.z,slam.radius-.109,slam.radius,.80)
      terrainArc(timer,slam.x,slam.z,slam.radius-.17,slam.radius,fraction>0?.96:0,TAU*fraction,.062)
    }else{
      warning.o.visible=rim.o.visible=timer.o.visible=false
    }
    const smash=r.effects.findLast(f=>f.kind==='slamImpact')
    const burst=r.effects.findLast(f=>f.kind==='bells'||f.kind==='slamImpact'||f.kind==='bossBreak')
    cracks.visible=impactWave.o.visible=!!smash
    if(smash){
      const t=r.time-smash.start,hitRadius=.27+t*9.34
      terrainArc(impactWave,smash.x,smash.z,Math.max(0,hitRadius-.24),hitRadius,Math.max(0,1-t/.64),TAU,.133)
      risingFront(heatCrest,smash.x,smash.z,hitRadius,.78*(1-phase(t,.15,.69)),.66*(1-phase(t,.12,.62)))
      let count=0
      for(let i=0;i<12;i++){
        let px=smash.x,pz=smash.z
        const a=i*TAU/12+random(i+83)*.38
        for(let s=1;s<=4;s++){
          const span=s*.57*phase(t,0,.18)
          const bent=a+(random(i*29+s)-.5)*.54
          const x=smash.x+Math.sin(bent)*span,z=smash.z+Math.cos(bent)*span
          cracksPos.set([px,level(px,pz)+.064,pz,x,level(x,z)+.064,z],count*6)
          count++;px=x;pz=z
        }
      }
      cracksGeo.attributes.position.needsUpdate=true
      cracks.material.opacity=.94*(1-phase(t,.42,1.40))
    }else heatCrest.o.visible=false
    packages.visible=ties.visible=celebration
    if(celebration){
      const victoryAge=r.time-r.ending
      for(let i=0;i<12;i++){
        const t=Math.max(0,victoryAge-i*.071),sign=i%2===0?-1:1
        const pitch=(i%6)*.24
        const rise=Math.max(0,t*(5.1+pitch)-t*t*3.16)
        const x=sign*(1.30+Math.min(t,1.6)*(1.76+pitch)),z=TREE.z+.28+Math.min(t,1.58)*(.68+pitch*.92)
        const size=.32+random(i+66)*.28
        const turn=Math.min(t,1.6)*2.5
        chip.position.set(x,level(x,z)+.39+rise,z);chip.rotation.set(turn*.14,turn,turn*.12)
        chip.scale.set(size,size*.9,size);chip.updateMatrix()
        packages.setMatrixAt(i,chip.matrix)
        chip.scale.set(size*.23,size*.98,size*1.06);chip.updateMatrix();ties.setMatrixAt(i*2,chip.matrix)
        chip.scale.set(size*1.06,size*.98,size*.23);chip.updateMatrix();ties.setMatrixAt(i*2+1,chip.matrix)
      }
      packages.instanceMatrix.needsUpdate=ties.instanceMatrix.needsUpdate=true
    }
    const time=burst?r.time-burst.start:99
    debris.visible=time<1.95
    if(!debris.visible)return
    const bell=burst.kind==='bells',groundHit=burst.kind==='slamImpact'
    debris.count=bell?86:58
    for(let i=0;i<debris.count;i++){
      const a=random(i*7+burst.id)*TAU
      const speed=.58+random(i+51)*(bell?8.9:4.1)
      const x=burst.x+Math.sin(a)*speed*time,z=burst.z+Math.cos(a)*speed*time
      const up=Math.max(0,time*(2.5+random(i*13)*6.4)-time*time*4.8)
      chip.position.set(x,level(x,z)+.09+up,z)
      chip.rotation.set(time*4+i,time*6+i*.24,time*3+i)
      const scale=(groundHit?.69+random(i*5)*.78:.34+random(i*5)*.65)*(1-phase(time,1.1,1.95))
      chip.scale.set(scale*.77,scale,scale*.56)
      chip.updateMatrix();debris.setMatrixAt(i,chip.matrix)
    }
    debris.instanceMatrix.needsUpdate=true
  }
  return {draw}
}
