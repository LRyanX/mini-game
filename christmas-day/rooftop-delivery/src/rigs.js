import * as T from 'three'
import {course,seals,soft,mix,stairPose,bridgeLength,liftY,swingAngle,parcelScale,trolleyZ,gust,windPower,candyPose} from './route.js'
import {mesh,group,block,material,ball,star,glow,decoratedBox,tube} from './art.js'

const TAU=Math.PI*2
export function mechanisms(scene,town,map){
  const m=town.m
  const {bridge,stairs,lift,swing,parcel,trolley,forks,stocking}=course
  const dock=group(scene,bridge.x,0,-5.85)
  const shell=decoratedBox(dock,m,1.25,1.12,1.03,m.red)
  const lid=decoratedBox(dock,m,1.35,.19,1.11,m.green)
  const paper=Array.from({length:4},(_,i)=>{
    const fold=group(dock);fold.rotation.y=i*Math.PI*.5
    const sheet=group(fold,0,.075,.515)
    block(sheet,i%2?m.red:m.green,0,.43,0,1.24,.86,.029)
    block(sheet,m.gold,0,.43,.021,.185,.86,.025)
    return sheet
  })
  const bridgeSlats=group(scene,bridge.x,.035,bridge.z)
  const boards=[]
  for(let i=0;i<15;i++){
    const body=block(bridgeSlats,i%4?m.wood:m.green,0,-.097,0,bridge.half*1.99,.195,1)
    const trim=[]
    for(const x of [-bridge.half+.075,bridge.half-.075])trim.push(block(bridgeSlats,m.gold,x,.034,0,.098,.061,1))
    const ribbon=block(bridgeSlats,i%2?m.cream:m.red,0,.006,0,.267,.028,1)
    boards.push({body,trim,ribbon})
  }
  const steps=[]
  for(const b of stairs){
    const o=group(scene,(b.x1+b.x2)*.5,0,(b.z1+b.z2)*.5)
    const w=b.x2-b.x1
    const base=block(o,m.red,0,-.5,0,w,1,1)
    const top=block(o,m.cream,0,-.027,0,w+.038,.10,1)
    const gold=block(o,m.gold,0,.021,0,.36,.037,1)
    const line=block(o,m.gold,0,-.222,0,w+.058,.091,1)
    steps.push({o,base,top,gold,line})
  }
  const lx=(lift.x1+lift.x2)*.50,lz=(lift.z1+lift.z2)*.50
  const crane=group(scene,lx,0,lz)
  for(const side of [-1,1]){
    block(crane,m.wood,side*1.23,3.30,.24,.193,3.26,.224)
    block(crane,m.wood,side*1.23,3.31,-.88,.181,3.26,.208)
    block(crane,m.gold,side*1.25,4.88,-.27,.287,.138,1.36)
    glow(crane,map,0xb0c9ff,side*1.25,4.85,-.38,1.21,.53)
  }
  block(crane,m.wood,0,5.06,-.35,2.86,.197,.276)
  const axle=mesh(crane,new T.TorusGeometry(.27,.052,9,31),m.brass,.80,4.97,-.18)
  const liftDeck=group(scene,lx,lift.lo,lz)
  const liftW=lift.x2-lift.x1,liftD=lift.z2-lift.z1
  block(liftDeck,m.red,0,-.27,0,liftW,.38,liftD)
  block(liftDeck,m.wood,0,-.059,0,liftW,.113,liftD)
  block(liftDeck,m.gold,0,-.116,0,liftW+.075,.099,liftD+.071)
  for(const x of [-.89,.89]){
    block(liftDeck,m.green,x,.29,.72,.10,.57,.12)
    ball(liftDeck,m.mint,x,.60,.72,.059)
  }
  star(liftDeck,m.gold,0,.016,0,.282).rotation.x=-Math.PI/2
  const rope=block(crane,m.brass,-.92,0,-.39,.049,1,.048)
  const weightRope=block(crane,m.brass,1.50,0,-.34,.049,1,.048)
  const weight=decoratedBox(crane,m,.76,.75,.79,m.blue)
  weight.position.set(1.51,3.76,-.34)

  const pivot=group(scene,swing.x,swing.y,swing.z)
  const turn=group(pivot)
  block(turn,m.green,0,-.153,-swing.length*.50,swing.half*2,.247,swing.length)
  block(turn,m.tiles,0,-.027,-swing.length*.50,swing.half*2,.065,swing.length)
  for(const side of [-1,1]){
    block(turn,m.gold,side*swing.half,-.015,-swing.length*.50,.104,.105,swing.length)
    for(let i=0;i<14;i++){
      const z=-.28-i*.38
      ball(turn,i%2?m.pink:m.yellow,side*(swing.half-.024),.077,z,.047)
    }
  }
  mesh(pivot,new T.CylinderGeometry(.31,.38,.32,20),m.brass,0,-.11,0)
  const rotatingStar=star(pivot,m.gold,0,.15,.001,.26)
  rotatingStar.rotation.x=-Math.PI/2
  const bells=Object.fromEntries(Object.entries(forks).map(([id,f])=>{
    const stand=group(scene,f.x,swing.y,f.z)
    const tint=material(f.color,{emissive:f.color,emissiveIntensity:.49,metalness:.20,roughness:.32})
    const ring=mesh(stand,new T.TorusGeometry(.43,.035,9,29),tint,0,.034,0)
    ring.rotation.x=Math.PI*.5
    const mount=group(stand)
    const spread=.35
    for(const side of [-1,1])block(mount,m.wood,side*spread,.68,0,.102,1.32,.125)
    block(mount,m.brass,0,1.29,0,.95,.095,.19)
    const bell=group(mount,0,1.23,.001)
    buildBell(bell,m)
    const light=glow(stand,map,f.color,0,.96,.02,1.44,.58)
    return [id,{bell,tint,light}]
  }))

  const reward=group(scene,stocking.bell[0],stocking.bell[1]+.79,stocking.bell[2])
  buildBell(reward,m,1.24)
  glow(reward,map,0xffc782,0,-.24,0,1.36,.62)
  const pickup=decoratedBox(scene,m,.53,.51,.50,m.green)
  const giftHalo=glow(scene,map,0x98ffd8,stocking.gift[0],stocking.gift[1]+.30,stocking.gift[2],1.36,.64)
  const hearth=group(scene,stocking.hearth[0]-.81,stocking.hearth[1],stocking.hearth[2]-.30)
  block(hearth,m.brick,0,.43,0,.92,.86,.38)
  block(hearth,m.frame,0,.238,.22,.57,.47,.065)
  for(const side of [-1,1])block(hearth,m.brass,side*.34,.38,.18,.087,.70,.12)
  block(hearth,m.wood,0,.85,.09,1.07,.14,.59)
  block(hearth,m.snow,0,.929,.085,1.04,.061,.61)
  const sock=group(hearth,.33,.683,.38)
  sock.rotation.z=.24
  ball(sock,m.red,0,-.13,0,.105,.215,.077)
  ball(sock,m.red,-.092,-.287,.004,.181,.113,.082)
  block(sock,m.cream,0,-.004,0,.238,.083,.151)
  const filling=decoratedBox(sock,m,.18,.18,.16,m.green);filling.position.y=.028
  const hearthLight=glow(hearth,map,0xff904d,0,.37,.31,1.71,.59)
  const candySteps=stocking.steps.map(s=>{
    const o=group(scene,(s.x1+s.x2)*.5,0,(s.z1+s.z2)*.5),w=s.x2-s.x1,d=s.z2-s.z1
    const slab=block(o,m.cream,0,-s.thick*.50,0,w,s.thick,d)
    for(let i=0;i<5;i++){
      const stripe=block(o,m.red,(i-2)*.61,.023,0,.14,.043,d+.035)
      stripe.rotation.y=.19
    }
    if(d>.60)for(const side of [-1,1]){
      const x=side*(w*.5-.12)
      tube(o,m.red,[[x,-.08,.26],[x,.18,.26],[x,.29,.20],[x,.28,.10]],.044)
    }
    return {o,slab}
  })
  const wrapper=decoratedBox(scene,m,parcel.w,parcel.h,parcel.d,m.red)
  wrapper.position.set(parcel.x,parcel.y,parcel.z)

  const trolleyDeck=group(scene,trolley.x,trolley.y,trolley.lower)
  block(trolleyDeck,m.green,0,-.18,0,trolley.width,.322,trolley.depth)
  block(trolleyDeck,m.wood,0,-.014,0,trolley.width,.073,trolley.depth)
  block(trolleyDeck,m.gold,0,-.075,0,trolley.width+.11,.08,trolley.depth+.07)
  for(const side of [-1,1]){
    block(trolleyDeck,m.brass,side*.98,1.06,0,.062,2.06,.092)
    block(trolleyDeck,m.red,side*1.08,.23,0,.13,.55,1.59)
    ball(trolleyDeck,m.mint,side*1.15,.54,0,.064)
  }
  block(trolleyDeck,m.blue,0,2.12,0,2.21,.11,.16)
  star(trolleyDeck,m.gold,0,.046,0,.31).rotation.x=-Math.PI/2
  for(const x of [trolley.x-1.35,trolley.x+1.35]){
    block(scene,m.wood,x,5.43,trolley.lower+.18,.15,2.18,.20)
    block(scene,m.wood,x,5.58,trolley.upper-.21,.15,2.37,.19)
    block(scene,m.brass,x,6.70,(trolley.lower+trolley.upper)*.50,.071,.056,Math.abs(trolley.lower-trolley.upper)+.44)
  }
  const draft=group(scene,gust.x,gust.y,gust.z)
  block(draft,m.red,0,-.31,0,1.52,.62,1.44)
  block(draft,m.brass,0,-.073,0,1.49,.16,1.42)
  for(const x of [-.52,.52])for(const z of [-.52,.52]){
    block(draft,m.wood,x,.085,z,.136,.17,.142)
    ball(draft,m.gold,x,.17,z,.088)
  }
  const draftFloor=mesh(draft,new T.RingGeometry(.51,.70,42),m.brass,0,.031,0)
  draftFloor.rotation.x=-Math.PI*.5
  star(draft,m.gold,0,.045,0,.40).rotation.x=-Math.PI*.5
  const draftGlow=glow(draft,map,0xffbd74,0,.26,0,2.10,.53)
  const rising=Array.from({length:20},()=>glow(draft,map,0xffc889,0,0,0,.30,.60))

  const gimmicks={}
  for(const [id,info] of Object.entries(seals)){
    const [x,y,z]=info.point,g=group(scene,x,y,z)
    const rune=star(g,material(info.color,{emissive:info.color,emissiveIntensity:.43,metalness:.32,roughness:.35}),0,.68,0,.285)
    const back=mesh(g,new T.TorusGeometry(.37,.035,9,36),m.gold,0,.68,0)
    const light=glow(g,map,info.color,0,.68,.04,1.59,.50)
    if(id!=='lift')block(g,m.wood,0,.23,0,.155,.45,.155)
    gimmicks[id]={g,rune,back,light}
  }
  function draw(r,time){
    const span=bridgeLength(r)
    for(const [i,v] of boards.entries()){
      const size=span/boards.length
      for(const o of [v.body,...v.trim,v.ribbon]){
        o.position.z=-size*(i+.5);o.scale.z=size+.005
      }
      v.body.rotation.x=Math.sin(r.bridge*Math.PI)*Math.sin(i*.59)*.071
    }
    const unfold=soft(r.bridge/.62),fade=soft((r.bridge-.41)/.45)
    dock.visible=r.bridge<.88
    shell.scale.setScalar(1-.97*fade)
    lid.position.set(-unfold*.72,1.04+Math.sin(unfold*Math.PI)*.80,-unfold*.42)
    lid.rotation.set(-unfold*.91,unfold*1.28,.25*unfold)
    lid.scale.setScalar(1-.84*fade)
    for(const [i,leaf] of paper.entries()){
      leaf.rotation.x=-unfold*(1.41+i*.09)
      leaf.scale.setScalar(1-.91*fade)
    }
    for(const [i,b] of stairs.entries()){
      const pose=stairPose(b,r),item=steps[i],d=pose.z2-pose.z1
      item.o.position.y=pose.y
      item.base.position.y=-pose.thick*.50
      item.base.scale.y=pose.thick
      for(const o of [item.base,item.top,item.gold,item.line])o.scale.z=d
    }
    const ly=liftY(r),wy=mix(3.76,1.79,soft(r.lift))
    liftDeck.position.y=ly
    rope.position.y=(ly+5.04)/2;rope.scale.y=5.04-ly
    weightRope.position.y=(wy+.73+5.04)*.5;weightRope.scale.y=5.04-wy-.73
    weight.position.y=wy;weight.scale.setScalar(mix(.79,1.23,soft(r.lift)))
    axle.rotation.z=r.lift*TAU*.72
    turn.rotation.y=-swingAngle(r)
    rotatingStar.rotation.z=-swingAngle(r)+time*.21
    wrapper.scale.setScalar(parcelScale(r))
    trolleyDeck.position.z=trolleyZ(r)
    const wind=windPower(r.time)
    draftGlow.material.opacity=wind*.74
    for(const [i,light] of rising.entries()){
      const phase=(time*(.46+i%4*.079)+i*.124)%1,a=i*2.39+phase*5.51
      light.position.set(Math.cos(a)*(.22+phase*.31),.18+phase*2.2,Math.sin(a)*(.22+phase*.31))
      light.material.opacity=(1-phase)*wind*.79
    }
    for(const [id,icon] of Object.entries(gimmicks)){
      if(id==='lift')icon.g.position.y=ly
      icon.g.visible=id==='lift'?r.checkpoint<3:!r.deploy[id]
      icon.rune.rotation.y=time*1.01
      icon.rune.position.y=.66+Math.sin(time*4+seals[id].point[0])*.059
      icon.back.rotation.y=icon.rune.rotation.y*.65
      icon.light.material.opacity=.55+.10*Math.sin(time*4)
    }
    for(const [key,item] of Object.entries(bells)){
      const since=r.time-r.swingAt,active=key===r.choice
      item.bell.rotation.x=active?Math.sin(since*20)*Math.exp(-since*2.65)*.56:Math.sin(time*3)*.035
      item.tint.emissiveIntensity=active?1.56:.54
      item.light.material.opacity=active?.78:.46
    }
    reward.visible=!r.bell;reward.rotation.y=time*.99
    reward.position.y=stocking.bell[1]+.86+Math.sin(time*3.2)*.14
    pickup.visible=giftHalo.visible=!r.carrying&&!r.stocked
    pickup.position.set(stocking.gift[0],stocking.gift[1]+.11+Math.sin(time*3.7)*.10,stocking.gift[2])
    pickup.rotation.y=time*.62
    filling.visible=r.stocked
    hearthLight.material.opacity=(r.stocked?.92:.46)+Math.sin(time*8)*.064
    for(const [i,item] of candySteps.entries()){
      const shape=candyPose(stocking.steps[i],r)
      item.o.visible=r.stocked
      item.o.position.y=shape.y
      item.slab.scale.y=shape.thick
    }
  }
  return {draw}
}

function buildBell(hanger,m,size=1){
  const shell=group(hanger)
  shell.scale.setScalar(size)
  const coords=[[0,-.08],[.085,-.10],[.155,-.16],[.180,-.23],[.191,-.33],[.228,-.40],[.268,-.422],[.265,-.461],[.226,-.453],[.193,-.409],[.15,-.335],[.126,-.239],[.095,-.164],[0,-.133]]
  mesh(shell,new T.LatheGeometry(coords.map(p=>new T.Vector2(...p)),32),m.gold)
  ball(shell,m.gold,0,-.458,0,.067,.095,.065)
  const trim=mesh(shell,new T.TorusGeometry(.246,.017,8,31),m.cream,0,-.435,0)
  trim.rotation.x=Math.PI*.5
  for(const side of [-1,1]){
    const bow=ball(shell,m.red,side*.086,-.047,.014,.105,.063,.042)
    bow.rotation.z=side*.41
  }
  ball(shell,m.green,0,-.045,.034,.040)
}
