import * as T from 'three'
import {deliveries,clamp,lerp,sectionAt,bridgeState,ferry,ferryShift,pad,landing,gust,gustRange} from './course.js'

const TAU=Math.PI*2
const ease=t=>t*t*(3-2*t)
const progress=(t,a,b)=>ease(clamp((t-a)/(b-a),0,1))
function group(parent,x,y,z){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function tone(value){
  return new T.MeshStandardMaterial({color:value,roughness:.47,metalness:.18,emissive:value,emissiveIntensity:.09})
}

export function addRouteMechanisms(world,m,helpers){
  const {box,ball,rod,star}=helpers
  const hingeAt=44.78,tip=47.19
  const top=sectionAt('bridge',hingeAt)
  const hinge=group(world,top.x,top.y,-hingeAt)
  const deck=group(hinge,0,0,0)
  for(let i=0;i<7;i++){
    const p=(i+.50)/7
    const at=sectionAt('bridge',lerp(hingeAt,tip,p))
    box(deck,m.wood,at.x-top.x,at.y-top.y-.09,-p*(tip-hingeAt),at.width*2,.19,.34)
    for(const sign of [-1,1])box(deck,m.brass,at.x-top.x+sign*(at.width-.15),at.y-top.y+.052,-p*(tip-hingeAt),.082,.081,.33)
  }
  const front=sectionAt('bridge',44.63)
  const lamps=[]
  for(const sign of [-1,1]){
    box(world,m.rose,front.x+front.width*sign,front.y+.60,-44.63,.16,1.32,.21)
    lamps.push(ball(world,tone(0xf95058),front.x+front.width*sign,front.y+1.29,-44.63,.138))
  }

  const floe=group(world,0,0,0)
  const iceLip=tone(0x45c3ec)
  const floeMid=(ferry.start+ferry.end)*.5
  const iceMid=sectionAt('river',floeMid)
  for(let i=0;i<8;i++){
    const length=(ferry.end-ferry.start)/8
    const s=ferry.start+(i+.5)*length
    const row=sectionAt('river',s)
    box(floe,m.ice,row.x,row.y-.12,-s,ferry.width*2,.24,length)
    box(floe,iceLip,row.x,row.y-.29,-s,ferry.width*2-.21,.16,length)
    for(const sign of [-1,1])box(floe,m.cream,row.x+sign*(ferry.width-.13),row.y+.012,-s,.15,.058,length*.79)
  }
  for(const sign of [-1,1]){
    box(floe,m.brass,iceMid.x+sign*1.15,iceMid.y+.22,-floeMid,.088,.42,.11)
    ball(floe,m.bright,iceMid.x+sign*1.15,iceMid.y+.49,-floeMid,.112)
  }
  star(floe,m.brass,iceMid.x,iceMid.y+.026,-floeMid,.24).rotation.x=-Math.PI/2

  const p=sectionAt(pad.key,pad.s)
  const plate=group(world,p.x,p.y,-pad.s)
  box(plate,m.brass,0,.028,0,1.92,.075,1.42)
  const inset=box(plate,tone(0xf19b49),0,.096,0,1.61,.10,1.16)
  star(plate,m.bright,0,.173,.014,.34).rotation.x=-Math.PI/2
  const at=sectionAt(pad.key,pad.gate)
  const gate=group(world,at.x,at.y,-pad.gate)
  for(const sign of [-1,1])box(gate,m.rose,sign*(at.width+.13),.86,0,.20,1.76,.22)
  const bar=group(gate,-at.width-.08,1.14,0)
  box(bar,m.cream,at.width+.10,0,0,at.width*2+.18,.22,.19)
  for(let i=0;i<6;i++){
    const stripe=box(bar,m.rose,(at.width*2+.18)*(i+.47)/6,0,.014,.18,.235,.21)
    stripe.rotation.z=.28
  }

  const dock=deliveries[2]
  const dockLight=tone(0xffac45)
  for(let i=0;i<6;i++){
    const s=dock.s-.76+i*.33
    const y=sectionAt('main3',s).y
    box(world,i%2?m.brass:dockLight,dock.x,y+.013,-s,2.76,.033,.20)
    for(const sign of [-1,1])ball(world,dockLight,dock.x+sign*1.42,y+.052,-s,.067)
  }

  const railLight=tone(0xffc662)
  for(let i=0;i<7;i++){
    const s=landing.end+.13+i*.37
    const row=sectionAt('drop',s)
    for(const sign of [-1,1])box(world,railLight,row.x+sign*(row.width-.13),row.y+.056,-s,.102,.12,.34)
  }
  for(let i=0;i<3;i++){
    const s=landing.end+.28+i*.53
    const row=sectionAt('drop',s)
    star(world,m.bright,row.x,row.y+.023,-s,.22).rotation.x=-Math.PI/2
  }

  const flags=[]
  for(let s=gustRange.start;s<=gustRange.end;s+=2.13){
    const row=sectionAt(gustRange.key,s),side=flags.length%2?1:-1
    const x=row.x+side*(row.width-.02)
    rod(world,m.brass,[x,row.y,-s],[x,row.y+1.05,-s],.055)
    const flap=group(world,x,row.y+.95,-s)
    box(flap,tone(side>0?0x54cae9:0xf17c8e),.32,0,0,.66,.28,.038)
    flags.push(flap)
  }
  return {
    draw(r){
      const state=bridgeState(r.time),flat=r.bridgeCrossing?1:state.flat
      deck.rotation.x=-(1-flat)*1.37
      for(const lamp of lamps){
        const color=r.bridgeCrossing||state.open?0x80ffbf:0xff6474
        lamp.material.color.setHex(color);lamp.material.emissive.setHex(color)
      }
      floe.position.x=ferryShift(r.time)
      inset.scale.y=lerp(.10,.046,clamp(r.padCharge/.44,0,1))
      inset.material.color.setHex(r.padOpen?0x64dba6:0xf19b49)
      bar.rotation.z=lerp(bar.rotation.z,r.padOpen?1.47:0,.18)
      const stamped=r.posted>2
      dockLight.color.setHex(stamped||r.dockCharge>.15?0x82ffc2:0xffac45)
      dockLight.emissive.copy(dockLight.color)
      dockLight.emissiveIntensity=stamped?.28:.15+r.dockCharge*2.2
      const wind=gust(r.time)
      for(const [i,flap] of flags.entries()){
        flap.rotation.y=(wind<0?Math.PI:0)+Math.sin(r.time*8+i)*(.24+Math.abs(wind)*.33)
        flap.rotation.z=.16+wind*.18
      }
    }
  }
}

export function addStationShows(parent,materials,models,helpers){
  const {m,glow}=materials,{box,ball,star,mesh,put,lanternGlow}=helpers
  const [post,bridge,market,tower,square]=deliveries
  const shows=[]
  const stamp=group(parent,post.x-2.40,post.y,-post.s-.40)
  const postSlot=box(stamp,m.rose,0,.53,-.02,.92,1.11,.76)
  box(stamp,m.brass,0,1.16,-.02,1.01,.112,.82)
  ball(stamp,m.rose,0,1.17,-.02,.39).scale.y=.39
  const drawer=group(stamp,0,.88,.40)
  box(drawer,m.cream,0,0,.045,.70,.39,.09)
  box(drawer,m.brass,0,-.018,.103,.26,.083,.055)
  const stampGifts=[]
  for(let i=0;i<5;i++)stampGifts.push(put(stamp,models.gift,0,.82,.01,.70+i*.08,i*.7))
  const seal=star(stamp,m.brass,0,1.61,.028,.29)
  shows.push(t=>{
    drawer.rotation.x=-progress(t,0,.32)*1.16
    postSlot.scale.y=1.11+Math.sin(clamp(t,0,.42)/.42*Math.PI)*.12
    seal.rotation.y=t<0?0:progress(t,.0,1.1)*TAU
    for(let i=0;i<stampGifts.length;i++){
      const a=stampGifts[i],local=t-.14-i*.065
      const p=clamp(local,0,1.30)
      a.visible=local>=0
      a.position.set((i-2)*.26*p,.87+Math.max(0,p*(3.35+i*.28)-2.65*p*p),.34+p*(.41+i*.054))
      a.rotation.y=p*3.6+i
    }
  })

  const next=bridge.s+2.15
  const crossing=sectionAt('main2',next)
  const wingRoot=group(parent,crossing.x,crossing.y-.103,-next)
  const halves=[]
  for(const sign of [-1,1]){
    const hinge=group(wingRoot,0,0,sign*.85)
    for(let i=0;i<5;i++)box(hinge,m.ice,0,.015,-sign*(i+.5)*.17,5.48,.17,.163)
    for(const side of [-1,1])box(hinge,m.brass,side*2.59,.105,-sign*.425,.086,.11,.86)
    halves.push({hinge,sign})
  }
  const flakes=[]
  for(const side of [-1,1]){
    const support=group(parent,bridge.x+side*2.86,bridge.y+.08,-bridge.s-.55)
    box(support,m.ice,0,.72,0,.46,1.50,.47)
    const crest=group(support,0,1.85,.01)
    for(let i=0;i<6;i++){
      const spoke=group(crest,0,0,0);spoke.rotation.z=i*TAU/6
      box(spoke,m.cream,0,.28,0,.07,.57,.09)
      for(const sign of [-1,1]){
        const off=box(spoke,m.cream,sign*.11,.32,0,.236,.054,.071)
        off.rotation.z=sign*.54
      }
    }
    ball(crest,m.brass,0,0,.06,.083)
    flakes.push({crest,side})
  }
  shows.push(t=>{
    const a=progress(t,.04,.82)
    for(const h of halves)h.hinge.rotation.x=h.sign*(1-a)*1.32
    for(const {crest,side} of flakes){
      crest.scale.setScalar(.58+a*.39)
      crest.rotation.z=side*a*1.32
      crest.position.y=1.43+a*.75
    }
  })

  const awnings=[]
  for(let i=0;i<4;i++){
    const side=i%2===0?-1:1
    const pair=Math.floor(i/2)
    const stand=group(parent,market.x+side*(3.15+pair*.65),market.y-.36,-market.s-1.03-pair*1.22)
    stand.rotation.y=side*-.25
    box(stand,m.rose,0,.34,0,1.48,.66,.74)
    box(stand,m.brass,0,.69,.09,1.48,.084,.79)
    for(const s of [-1,1])box(stand,m.brass,s*.70,1.01,-.14,.092,1.31,.10)
    const awning=group(stand,0,1.69,-.19)
    for(let b=0;b<7;b++)box(awning,b%2?m.cream:m.rose,(b-3)*.232,0,.46,.229,.08,1.04)
    const piles=[]
    for(let j=0;j<3;j++)piles.push(put(stand,models.gift,(j-1)*.34,.35,.02,.68,j*.42))
    const starlet=star(stand,m.brass,0,1.88,.24,.22)
    awnings.push({awning,piles,starlet})
  }
  shows.push(t=>{
    for(let i=0;i<awnings.length;i++){
      const {awning,piles,starlet}=awnings[i],p=progress(t,.10+i*.11,1.12+i*.12)
      awning.rotation.x=-1.49+p*1.40
      for(let n=0;n<piles.length;n++)piles[n].position.y=.19+p*(.62+Math.sin(t*9+i+n)*.07)
      starlet.rotation.y=p*Math.PI
    }
  })

  const spire=group(parent,tower.x-3.46,tower.y-.43,-tower.s-1.10)
  box(spire,m.base,0,.72,0,1.61,1.44,1.14)
  for(const q of [-1,1])box(spire,m.cream,q*.72,2.06,0,.15,1.45,.19)
  box(spire,m.rose,0,2.84,0,1.88,.30,.54)
  for(const q of [-1,1]){
    const roof=box(spire,m.rose,q*.465,3.16,0,1.14,.17,.78)
    roof.rotation.z=-q*.51
    const snow=box(spire,m.snow,q*.49,3.29,0,1.07,.13,.82)
    snow.rotation.z=-q*.51
  }
  const towerGeo=new T.LatheGeometry([
    new T.Vector2(.035,0),new T.Vector2(.31,0),new T.Vector2(.29,.095),new T.Vector2(.18,.30),new T.Vector2(.046,.41)
  ],26)
  const chimes=[]
  for(let i=0;i<3;i++){
    const a=group(spire,(i-1)*.55,2.53,.07)
    mesh(a,towerGeo,m.brass,0,-.48,0)
    ball(a,m.bright,0,-.50,-.006,.068)
    chimes.push(a)
  }
  const clock=star(spire,m.brass,0,3.88,.12,.35)
  const rings=[]
  for(let i=0;i<3;i++){
    const material=new T.MeshBasicMaterial({color:i%2?0xffd274:0xe7bdff,transparent:true,opacity:0,depthWrite:false,toneMapped:false})
    const ring=mesh(spire,new T.TorusGeometry(.80,.034,7,56),material,0,2.24,.12)
    rings.push(ring)
  }
  shows.push(t=>{
    for(let i=0;i<3;i++){
      const a=t-i*.114
      chimes[i].rotation.z=a<0?0:Math.sin(a*15.5)*Math.exp(-a*.96)*.88
      rings[i].visible=a>0&&a<1.48
      rings[i].scale.setScalar(1+Math.max(0,a)*1.48)
      rings[i].material.opacity=Math.max(0,.81-a*.58)
    }
    clock.rotation.z=progress(t,.02,1.8)*TAU*1.5
  })

  const big=group(parent,square.x,square.y-.10,-square.s-2.88)
  const panels=[]
  for(let i=0;i<4;i++){
    const arm=group(big,0,0,0);arm.rotation.y=i*TAU/4
    const h=group(arm,0,.06,.85)
    box(h,m.rose,0,.82,0,1.70,1.66,.115)
    box(h,m.brass,0,.82,.065,.22,1.67,.076)
    panels.push(h)
  }
  const lid=group(big,0,1.8,0)
  box(lid,m.rose,0,0,0,1.92,.243,1.92)
  box(lid,m.brass,0,.13,0,.24,.082,1.84)
  box(lid,m.brass,0,.13,0,1.84,.082,.24)
  const crown=star(big,m.brass,0,.76,.26,.59)
  const aura=lanternGlow(big,glow,0,.72,.40,3.45,0xffce6b)
  const orbit=[]
  for(let i=0;i<10;i++)orbit.push(put(big,models.gift,0,.2,0,.79+i%3*.18,i*.75))
  shows.push(t=>{
    const p=progress(t,.14,1.43)
    for(const a of panels)a.rotation.x=(1.38+.33*Math.sin(clamp(t,0,1.8)*Math.PI))*p
    lid.position.y=1.8+3.44*p;lid.rotation.z=p*.57
    lid.scale.setScalar(1-progress(t,1.45,2.20)*.87)
    crown.position.y=.76+p*4.02;crown.rotation.y=p*(1+t*2.25)
    aura.position.y=crown.position.y;aura.material.opacity=progress(t,.50,1.20)*.71
    for(let i=0;i<orbit.length;i++){
      const z=clamp(t-.23-i*.058,0,1.89),a=i*TAU/orbit.length+z*.90
      const g=orbit[i];g.visible=t>.23+i*.058
      g.position.set(Math.cos(a)*z*2.48,.24+Math.max(0,z*(5.4+i%4*.57)-2.64*z*z),Math.sin(a)*z*2.48)
      g.rotation.set(z*2.1,i*.4+z*3,z*1.6)
    }
  })

  return {
    draw(r,doors){
      for(let i=0;i<shows.length;i++)shows[i](r.posted>i?r.time-doors[i].hit:-1)
    }
  }
}
