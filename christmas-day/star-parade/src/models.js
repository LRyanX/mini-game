import * as T from 'three'
import { mat, group, mesh, box, ball, tube, star, vec, tau } from './geometry.js'
import { position, up } from './course.js'

export const snow = mat(0xe4f5ff)
export const red = mat(0xab1543, {roughness:.36})
export const mint = mat(0x076b58, {roughness:.42})
export const cream = mat(0xffebcc, {roughness:.54})
export const gold = mat(0xffba57, {metalness:.53, roughness:.24})
export const dark = mat(0x372447)
export const pink = mat(0xf75188, {roughness:.37})
export const windowLight = mat(0xffcc65, {emissive:0xff8a3c, emissiveIntensity:1.1})
export const colors = [0xff5179,0xffc975,0x75f5c9,0x9b8bff]

export function on(world, parent, at) {
  const g = group(parent, ...position(world, at).toArray())
  g.quaternion.setFromUnitVectors(up, at.n)
  return g
}

const candyStripe=mat(0xffffff,{vertexColors:true})
const cone = new T.ConeGeometry(1,1,14)
const cylinder = new T.CylinderGeometry(1,1,1,20)

export function fir(g, scale, festive) {
  g.scale.setScalar(scale)
  mesh(g,cylinder, dark,0,.58).scale.set(.17,1.16,.17)
  for (let i=0;i<4;i++) {
    const w = 1.07 - .19*i
    mesh(g,cone,mint,0,1.05+.45*i).scale.set(w,1.33,w)
    mesh(g,cone,snow,0,1.25+.46*i).scale.set(w*.89,1.1,w*.89)
  }
  if (festive) {
    for (let i=0;i<10;i++) {
      const a=i*2.4, y=.64+(i%5)*.32, r=1.11-y*.30
      ball(g, i%2?red:gold, Math.sin(a)*r,y,Math.cos(a)*r,.088)
    }
  }
}

export function parcel(g, hue=red, ribbon=gold, s=1) {
  box(g,hue,0,.34*s,0,s*.88,s*.67,s*.77)
  box(g,hue,0,.68*s,0,s*.95,s*.14,s*.84)
  box(g,ribbon,0,.68*s,0,s*.13,s*.15,s*.86)
  box(g,ribbon,0,.36*s,s*.39,s*.13,s*.70,s*.02)
  box(g,ribbon,0,.69*s,0,s*.97,s*.14,s*.13)
  for (const dir of [-1,1]) {
    ball(g,ribbon,dir*.15*s,.81*s,0,.18*s,.08*s,.07*s).rotation.z=dir*.42
  }
}

export function lodge(g, bakery=false) {
  const wall = mat(bakery?0xcb784c:0x92344b, {roughness:.82})
  box(g,wall,0,.78,0,1.93,1.55,1.55)
  for (const sign of [-1,1]) {
    box(g,cream,sign*.9,.77,.79,.12,1.56,.1)
    const roof=box(g,dark,sign*.55,1.73,0,1.36,.18,1.88)
    roof.rotation.z=-sign*.56
    const cap=box(g,snow,sign*.56,1.82,0,1.43,.17,1.94)
    cap.rotation.z=-sign*.56
    box(g,dark,sign*.59,1.02,.783,.44,.52,.07)
    box(g,windowLight,sign*.59,1.02,.831,.32,.39,.03)
    box(g,cream,sign*.59,1.02,.85,.025,.40,.024)
    box(g,cream,sign*.59,1.02,.85,.34,.025,.023)
  }
  box(g,dark,0,.44,.8,.45,.88,.09)
  box(g,red,0,.43,.86,.34,.78,.03)
  ball(g,gold,.103,.44,.896,.036)
  box(g,wall,.56,1.97,-.43,.28,.7,.32)
  box(g,snow,.56,2.33,-.43,.33,.1,.38)
  const cable = [[-.99,1.52,.85],[-.45,1.34,.86],[0,1.29,.86],[.45,1.34,.86],[.99,1.52,.85]]
  tube(g,dark,cable,.024)
  for(let i=0;i<9;i++){
    const x=(i-4)*.22
    ball(g,i%2===0?windowLight:mint,x,1.30+.19*x*x,.88,.043,.058,.043)
  }
}

export function cane(g, scale=1) {
  g.scale.setScalar(scale)
  const points=[[-.22,0,0],[-.22,.52,0],[-.22,1.07,0],[-.16,1.36,0],[.05,1.46,0],[.27,1.33,0],[.32,1.11,0]]
  const c=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
  const curved = new T.TubeGeometry(c,32,.085,9,false)
  const geo = curved.toNonIndexed()
  curved.dispose()
  const shades = new Float32Array(geo.attributes.position.count * 3)
  for(let i=0;i<geo.attributes.position.count;i++){
    const segment=Math.floor(i/(9*6))
    const c=Math.floor(segment/3)%2?red.color:cream.color
    c.toArray(shades,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(shades,3))
  mesh(g,geo,candyStripe)
}

export function wreath(g, asset) {
  const ring = group(g,0,1.85,0)
  if (asset) {
    const a=asset.clone(true), bounds=new T.Box3().setFromObject(a), size=bounds.getSize(vec()), center=bounds.getCenter(vec())
    a.position.sub(center)
    const pivot=group(ring);pivot.add(a);pivot.scale.setScalar(3.4/Math.max(size.x,size.y,size.z))
    if(size.y<size.z*.75) pivot.rotation.x=Math.PI/2
  }
  const torus=new T.TorusGeometry(1.36,.115,10,48)
  mesh(ring,torus,mint)
  for (let i=0;i<16;i++) {
    const a=i/16*tau
    ball(ring,i%4===0?red:mint,Math.sin(a)*1.46,Math.cos(a)*1.46,0,.19,.20,.14)
    ball(ring,i%2===0?windowLight:gold,Math.sin(a)*1.30,Math.cos(a)*1.30,.12,.065)
  }
  const bow=group(ring,0,-1.43,.17)
  for (const sign of [-1,1]) ball(bow,red,sign*.18,0,0,.23,.115,.095).rotation.z=sign*.27
  ball(bow,gold,0,0,.04,.11)
  return ring
}

export function makeElf(parent) {
  const root=group(parent), figure=group(root)
  figure.scale.setScalar(.91)
  const shirt=mat(0xc31c49,{roughness:.72}), boot=mat(0x322338), skin=mat(0xffbc9c), hair=mat(0x593039)
  const teal=mat(0x087e75,{roughness:.7})
  ball(figure,shirt,0,.92,0,.32,.44,.24)
  ball(figure,teal,0,.89,.19,.234,.30,.079)
  box(figure,boot,0,.73,.125,.50,.092,.244)
  box(figure,gold,0,.74,.253,.145,.13,.056)
  box(figure,boot,0,.74,.289,.076,.063,.022)
  ball(figure,cream,0,1.19,.035,.31,.112,.26)
  ball(figure,skin,0,1.45,.055,.257,.275,.241)
  ball(figure,hair,0,1.50,-.07,.25,.235,.163)
  for(const sign of [-1,1]){
    ball(figure,skin,sign*.247,1.47,0,.105,.063,.057).rotation.z=sign*.51
    ball(figure,boot,sign*.084,1.49,.269,.025,.035,.014)
    ball(figure,pink,sign*.141,1.41,.235,.037,.020,.012)
  }
  ball(figure,skin,0,1.43,.294,.047,.039,.055)
  ball(figure,cream,0,1.65,.015,.285,.091,.259)
  tube(figure,shirt,[[0,1.65,0],[.04,1.85,-.035],[.18,2.00,-.05],[.33,1.92,-.081]],.118)
  ball(figure,shirt,.016,1.74,-.027,.24,.13,.23)
  ball(figure,cream,.35,1.92,-.084,.103)
  const scarf=group(figure,-.15,1.18,-.1)
  box(scarf,teal,-.06,-.08,-.19,.15,.082,.45).rotation.y=.19
  box(scarf,gold,-.062,-.08,-.39,.15,.085,.045)
  const pack=group(figure,0,.80,-.24); parcel(pack,teal,gold,.48);pack.rotation.y=.11
  const legs=[],arms=[]
  for(const sign of [-1,1]){
    const leg=group(figure,sign*.146,.65,0);legs.push(leg)
    ball(leg,teal,0,-.19,0,.107,.245,.107)
    ball(leg,boot,0,-.535,.076,.137,.125,.23)
    ball(leg,cream,0,-.47,-.018,.121,.074,.111)
    const arm=group(figure,sign*.255,1.11,0);arms.push(arm)
    arm.rotation.z=sign*.27
    ball(arm,shirt,sign*.023,-.157,0,.091,.218,.096)
    ball(arm,cream,sign*.026,-.285,.006,.094,.069,.091)
    ball(arm,skin,sign*.027,-.34,.017,.075,.083,.08)
  }
  return {root,figure,legs,arms,scarf}
}

export function tree(g) {
  mesh(g,cylinder,dark,0,.65,0).scale.set(.36,1.3,.36)
  const firMats=[mat(0x065a4f,{roughness:.69}),mat(0x0c7260,{roughness:.68}),mat(0x1c806f,{roughness:.63})]
  for(let i=0;i<7;i++){
    const h=.53+i*.72,r=2.34-i*.305
    const points=[[0,1.7],[.24,1.47],[.40,1.01],[.61,.62],[.79,.26],[1,.0],[.91,-.13],[.47,-.12],[0,-.1]]
    const geo=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x*r,y*Math.max(.83,1-i*.02))),48)
    const verts=geo.attributes.position
    for(let k=0;k<verts.count;k++){
      const x=verts.getX(k),y=verts.getY(k),z=verts.getZ(k)
      const a=Math.atan2(x,z), wave=1+.046*Math.cos(a*10+i)
      verts.setXYZ(k,x*wave,y+Math.cos(a*10+i)*.068*(1-Math.max(0,y)),z*wave)
    }
    geo.computeVertexNormals()
    mesh(g,geo,firMats[i%3],0,h,0)
    const cover=points.slice(0,5).concat([[.84,.235],[.74,.31],[.0,.30]])
    mesh(g,new T.LatheGeometry(cover.map(([x,y])=>new T.Vector2(x*r,y*Math.max(.83,1-i*.02)+.047)),48),snow,0,h,0)
    const rope=Array.from({length:31},(_,k)=>{
      const a=k/30*tau
      return [Math.sin(a)*r*.86,.09+Math.sin(a*5+i)*.12,Math.cos(a)*r*.86]
    })
    tube(g,i%2===0?gold:red,rope,.044).position.y=h+.15
  }
  const bulbs=[]
  for(let i=0;i<51;i++){
    const y=.75+i*.101, a=i*.72, r=2.08*(1-y/6.5)+.08
    const m=mat(colors[i%4],{emissive:colors[i%4],emissiveIntensity:.22,metalness:.38,roughness:.26})
    bulbs.push(ball(g,m,Math.cos(a)*r,y,Math.sin(a)*r,.092))
  }
  const topper=star(g,gold,0,6.03,0,.50)
  return {bulbs,topper}
}

export function bell(g, radius, material=gold){
  const curve=[[0,1],[.28,.95],[.43,.74],[.56,.40],[.60,.17],[.79,.05],[.82,-.06],[.69,-.12],[.60,-.02],[.49,.29],[.36,.67],[0,.81]]
  mesh(g,new T.LatheGeometry(curve.map(([x,y])=>new T.Vector2(x*radius,y*radius)),24),material)
  ball(g,dark,0,0,0,.2*radius,.88*radius,.2*radius)
  ball(g,red,0,-.18*radius,0,.21*radius)
  const lip=mesh(g,new T.TorusGeometry(.75*radius,.046*radius,8,24),gold)
  lip.rotation.x=Math.PI/2
}

export function pathLights(world, parent, a, b, color, count) {
  const m=mat(color,{emissive:color,emissiveIntensity:.75})
  for(let i=1;i<count;i++) {
    const n = a.n.clone().lerp(b.n,i/count).normalize()
    const p = on(world,parent,{n,h:.035})
    box(p,m,0,0,0,.12,.034,.34)
  }
}

export function withAsset(g, asset, height) {
  const a=asset.clone(true), bounds=new T.Box3().setFromObject(a)
  const p=group(g);p.add(a);a.position.y-=bounds.min.y
  p.scale.setScalar(height/bounds.getSize(vec()).y)
}
