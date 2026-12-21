import * as T from 'three'
import {lake,quay,sheets,islands,rocks,inlet} from './game.js'
import {group,mesh,box,ball,tube,mat,glow,star,ground,random,tau} from './geometry.js'

export function palette(t){
  return {
    snow:mat(0xe0ecf3,{map:t.snow,normalMap:t.snowNormal,normalScale:new T.Vector2(.31,.31),roughness:.86}),
    ice:mat(0x5eacca,{map:t.ice,normalMap:t.iceNormal,normalScale:new T.Vector2(.53,.53),roughnessMap:t.iceRough,roughness:.39,metalness:.20}),
    thin:mat(0x6bcaa5,{map:t.ice,normalMap:t.iceNormal,normalScale:new T.Vector2(.28,.28),roughness:.28,metalness:.17,emissive:0x226167,emissiveIntensity:.19}),
    water:mat(0x0b355c,{map:t.ice,normalMap:t.iceNormal,roughness:.15,metalness:.39,emissive:0x071c36,emissiveIntensity:.61}),
    blue:mat(0x456782),rock:mat(0x516c87,{roughness:.85}),fir:mat(0x13504d),fur:mat(0xf7dec3,{roughness:.86}),
    green:mat(0x276b57,{roughness:.54}),red:mat(0xaa2748,{roughness:.40,metalness:.18}),
    gold:mat(0xdfac59,{metalness:.68,roughness:.29}),brass:mat(0xb08b61,{metalness:.68,roughness:.38}),
    wood:mat(0x875945,{map:t.wood,normalMap:t.woodNormal,normalScale:new T.Vector2(.29,.29),roughness:.76}),
    plaster:mat(0x48587b),tan:mat(0xc28a6d),trim:mat(0x563a45),roof:mat(0xa0798b,{map:t.roof,normalMap:t.roofNormal,roughness:.77}),
    lamp:mat(0xffd580,{emissive:0xffa758,emissiveIntensity:1.45,roughness:.43}),
    coat:mat(0x176761,{roughness:.85}),skin:mat(0xf2b694),hair:mat(0x563947),
    eyes:mat(0x2e2636),leather:mat(0x654354),hat:mat(0xcb2e54),rope:mat(0xeac97a),
    furBrown:mat(0xae704f,{roughness:.80}),furLight:mat(0xe7ac81,{roughness:.80}),
    ear:mat(0xcb8685),antler:mat(0xe6be9d,{roughness:.64}),
  }
}
function sky(scene){
  const layer=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{clock:{value:0}},
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 dir;
      uniform float clock;
      float starAt(vec2 uv){
        vec2 cell=floor(uv);
        float a=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
        return (1.-smoothstep(.014,.075,length(fract(uv)-.5)))*step(.986,a);
      }
      void main(){
        vec3 d=normalize(dir);
        float t=smoothstep(-.09,.69,d.y);
        vec3 base=mix(vec3(.25,.19,.33),vec3(.013,.018,.089),t);
        float az=atan(d.x,-d.z);
        float band=d.y-(.215+.066*sin(az*3.4+clock*.24)+.036*sin(az*9.-clock*.17));
        float light=exp(-abs(band)*18.)*smoothstep(1.75,.31,abs(az))*(.56+.44*sin(az*13.+clock*.6));
        float high=exp(-abs(band-.094)*21.)*smoothstep(1.57,.24,abs(az-.21));
        base+=vec3(.018,.16,.15)*light+vec3(.065,.047,.136)*high*.7;
        base+=starAt(vec2(az,d.y)*115.)*.73*max(.28,t);
        gl_FragColor=vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
  const o=mesh(scene,new T.SphereGeometry(113,28,20),layer);o.renderOrder=-5
  return (camera,time)=>{o.position.copy(camera.position);layer.uniforms.clock.value=time}
}

function porch(g,m,map,x,y,z){
  box(g,m.trim,x,y,z,.64,.86,.09)
  box(g,m.lamp,x,y,z+.068,.55,.75,.067)
  box(g,m.trim,x,y,z+.111,.043,.75,.056)
  box(g,m.trim,x,y,z+.111,.55,.044,.056)
  box(g,m.snow,x,y-.407,z+.12,.72,.072,.21)
  glow(g,map,0xffb56b,x,y,z+.14,1.55,.39)
}
function cottage(root,m,map,kit,x,z,s,angle,tint){
  const g=group(root,x,-.17,z);g.scale.setScalar(s);g.rotation.y=angle
  box(g,m.rock,0,.15,0,3.78,.32,3.17)
  box(g,tint,0,1.36,0,3.64,2.53,2.97)
  for(const edge of [-1,1]){
    const slope=group(g,edge*.97,2.94,0);slope.rotation.z=-edge*.52
    box(slope,m.roof,0,0,0,2.31,.21,3.53)
    box(slope,m.snow,0,.17,0,2.35,.13,3.63)
    box(g,m.trim,edge*1.77,1.33,1.51,.14,2.45,.14)
    porch(g,m,map,edge*1.086,1.45,1.54)
  }
  const face=new T.Shape();face.moveTo(-1.80,2.62);face.lineTo(0,3.62);face.lineTo(1.80,2.62);face.closePath()
  mesh(g,new T.ExtrudeGeometry(face,{depth:.14,bevelEnabled:false}),tint,0,0,1.40)
  porch(g,m,map,0,2.77,1.58)
  box(g,m.trim,0,.88,1.58,.82,1.44,.18)
  box(g,m.red,0,.87,1.69,.68,1.31,.052)
  ball(g,m.gold,.20,.85,1.75,.05)
  box(g,m.trim,0,2.53,1.58,3.76,.15,.15)
  group(g,0,1.92,1.71).add(kit.wreath.clone(true))
  box(g,m.trim,-.97,3.46,-.53,.37,.95,.45)
  box(g,m.snow,-.97,3.96,-.53,.43,.11,.53)
  const lamps=[]
  for(let i=0;i<13;i++){
    const x=-1.78+i*.295,y=2.45-.20*Math.sin(i*Math.PI/12)
    lamps.push([x,y,1.75]);ball(g,i%3===0?m.red:m.lamp,x,y,1.77,.047,.061,.047)
    if(i%3===0)glow(g,map,0xff9c53,x,y,1.81,.38,.61)
  }
  tube(g,m.green,lamps,.034)
}

function candy(root,m,x,z,flip=1){
  const g=group(root,x,.16,z)
  const core=[[0,0,0],[0,.77,0],[0,1.20,0],[flip*.13,1.38,0],[flip*.32,1.38,0],[flip*.44,1.23,0]]
  tube(g,m.fur,core,.092)
  for(let i=0;i<7;i++){
    const y=.15+i*.157
    const o=mesh(g,new T.TorusGeometry(.091,.032,7,16),m.red,0,y,0);o.rotation.x=Math.PI*.50;o.rotateZ(.15)
  }
  return g
}
function lamp(root,m,map,x,z,color=0xffbe72){
  const g=group(root,x,.13,z)
  box(g,m.trim,0,.69,0,.123,1.40,.125)
  box(g,m.brass,0,1.33,0,.34,.086,.34)
  box(g,m.lamp,0,1.51,0,.24,.34,.24)
  box(g,m.trim,0,1.70,0,.32,.086,.32)
  glow(g,map,color,0,1.51,0,1.98,.72)
  return g
}
function holidayTree(scene,m,map,x,z,height){
  const g=group(scene,x,.13,z);g.scale.setScalar(height/4)
  const rings=7
  box(g,m.wood,0,.35,0,.37,.72,.35)
  for(let i=0;i<rings;i++){
    const y=.60+i*.43,r=1.34*(1-i*.113)
    const coords=[[0,y-.10],[r*.70,y],[r,y+.095],[r*.95,y+.18],[r*.69,y+.39],[0,y+1.08]]
    mesh(g,new T.LatheGeometry(coords.map(v=>new T.Vector2(...v)),38),i%2?m.fir:m.green)
    const ring=[]
    for(let j=0;j<20;j++){
      const a=j*tau/19,rad=r*(.98+Math.sin(a*5)*.028)
      const x=Math.cos(a)*rad,z=Math.sin(a)*rad,h=y+.18+Math.sin(a*3+i)*.083
      ring.push([x,h,z])
      if(j%2===0){
        ball(g,[m.gold,m.red,m.brass][(j+i)%3],x,h-.13,z,.088)
        if(j%4===i%4)glow(g,map,0xffc674,x,h,z,.47,.81)
      }
    }
    tube(g,m.snow,ring,.057)
  }
  star(g,m.gold,0,4.1,0,.32)
  glow(g,map,0xffbf66,0,4.15,.04,2.25,.87)
}

function batch(scene,root){
  root.updateMatrixWorld(true)
  const list=new Map()
  root.traverse(o=>{
    if(!o.isMesh||Array.isArray(o.material))return
    const k=o.geometry.id+':'+o.material.id
    if(!list.has(k))list.set(k,[])
    list.get(k).push(o)
  })
  for(const a of list.values()){
    if(a.length<4)continue
    const instance=new T.InstancedMesh(a[0].geometry,a[0].material,a.length)
    a.forEach((o,i)=>instance.setMatrixAt(i,o.matrixWorld))
    a.forEach(o=>o.removeFromParent())
    instance.computeBoundingSphere();scene.add(instance)
  }
}
export function sceneDecor(scene,m,map,kit){
  const root=group(scene),paintSky=sky(scene)
  ground(root,m.snow,{x:0,z:-9,rx:93,rz:92},-.16,[lake])
  ground(root,m.water,lake,-.31)
  ground(root,m.ice,lake,.004,[...sheets,inlet])
  const frozenEdge=group(root)
  const rim=[]
  for(let i=0;i<=96;i++){
    const a=i*tau/96
    rim.push([Math.cos(a)*lake.rx*.994,.018,lake.z+Math.sin(a)*lake.rz*.994])
  }
  tube(frozenEdge,m.snow,rim,.35)
  for(const [i,s] of islands.entries()){
    ground(root,m.snow,s,.116)
    if(s.z>0)continue
    const ring=[]
    for(let j=0;j<=42;j++){
      const a=j*tau/42
      ring.push([s.x+s.rx*Math.cos(a),.056,s.z+s.rz*Math.sin(a)])
    }
    tube(root,m.snow,ring,.12)
    lamp(root,m,map,s.x+1.09,s.z-.62,0xffb977)
    candy(root,m,s.x-1.13,s.z+.17,i%2?-1:1)
  }
  for(const [i,b] of rocks.entries()){
    const g=group(root,b.x,0,b.z);g.rotation.y=random(i+105)*tau
    const stone=mesh(g,new T.IcosahedronGeometry(1,1),m.rock,0,.42,0)
    stone.scale.set(b.r,.87*b.r,b.r)
    const snow=mesh(g,new T.IcosahedronGeometry(1,1),m.snow,.05,.67,-.025)
    snow.scale.set(b.r*.90,b.r*.72,b.r*.93)
    ball(g,m.snow,-b.r*.58,.12,-b.r*.18,b.r*.76,.16,b.r*.51)
    if(i%3===0)lamp(root,m,map,b.x-.63,b.z+.46)
  }

  for(let i=0;i<88;i++){
    const a=(i/88)*tau+(random(i+591)-.5)*.33,r=1.04+random(i+91)*.55
    const x=lake.rx*Math.cos(a)*r,z=lake.z+lake.rz*Math.sin(a)*r
    const fir=kit.fir.clone(true);fir.position.set(x,-.20,z);fir.rotation.y=random(i+7)*tau
    fir.scale.multiplyScalar(1.9+random(i+82)*3.16);root.add(fir)
    if(i%5===0)ball(root,m.snow,x+.31,-.18,z,2.25,1.23,2.25)
  }
  for(let i=0;i<27;i++){
    const x=(random(i+986)-.5)*144,z=-42-random(i+761)*36
    const crag=mesh(root,new T.IcosahedronGeometry(1,1),i%2?m.rock:m.blue,x,-.60,z)
    crag.scale.set(7.8+random(i+583)*9.4,7.2+random(i+865)*10.8,11.5+random(i+97)*9.1)
    const cap=mesh(root,new T.IcosahedronGeometry(1,1),m.snow,x,crag.scale.y*.34,z)
    cap.scale.copy(crag.scale).multiplyScalar(.84);cap.scale.y*=.65
  }
  const cabins=[[-8.0,14.3,1.35,.34], [7.73,15.05,1.31,-.32],[-12.8,9.9,1.16,.75],
    [14.2,7.5,1.03,-.59],[-19.9,-6.6,1.22,.53],[19.3,-13.7,1.08,-.59],
    [-15.7,-20.2,1.20,.50],[14.2,-23.9,1.08,-.66],[-9.1,-29.6,1.4,.28],[5.6,-29.8,1.4,-.26]]
  for(const [i,[x,z,s,a]] of cabins.entries())cottage(root,m,map,kit,x,z,s,a,i%3?m.plaster:m.tan)
  holidayTree(root,m,map,-3.8,13.97,4.79)
  holidayTree(root,m,map,-5.61,-2.71,2.91)
  holidayTree(root,m,map,10.4,-22.6,4.04)
  for(const x of [-2.43,2.43]){
    lamp(root,m,map,x,quay.z+1.33)
    candy(root,m,x,quay.z-1.14,x>0?-1:1)
  }
  for(const [i,x] of [-2.28,0,2.28].entries()){
    box(root,m.wood,x,.18,quay.z+2.82,2.02,.13,2.01)
    for(const side of [-1,1]){
      box(root,m.green,x+side*.88,.462,quay.z+2.77,.145,.49,.15)
      ball(root,m.gold,x+side*.88,.74,quay.z+2.77,.092)
    }
  }
  const quayRing=mesh(root,new T.RingGeometry(1.95,2.015,58),new T.MeshBasicMaterial({
    color:0xffcb70,transparent:true,opacity:.84,side:T.DoubleSide,toneMapped:false
  }),quay.x,.14,quay.z)
  quayRing.rotation.x=-Math.PI*.5
  for(let i=0;i<24;i++){
    const a=i*tau/24
    ball(root,m.lamp,quay.x+Math.cos(a)*2.12,.144,quay.z+Math.sin(a)*2.12,.043)
  }

  const brokenTiles=sheets.map((s,i)=>{
    const g=group(scene,s.x,0,s.z),sheet=ground(g,m.thin,{x:0,z:0,rx:s.rx,rz:s.rz},.012)
    const cracks=group(g),fracture=new T.MeshBasicMaterial({color:0xa1e1f2,transparent:true,opacity:.69,depthWrite:false})
    const paths=[]
    for(let k=0;k<8;k++){
      const a=k*tau/8+random(k+i*11)*.24
      const p=[[Math.cos(a)*.30,.075,Math.sin(a)*.25]]
      for(let j=1;j<=4;j++){
        const f=j*.22,t=a+(random(j*17+k*31+i*79)-.5)*.29
        p.push([Math.cos(t)*s.rx*f,.074,Math.sin(t)*s.rz*f])
      }
      const fissure=tube(cracks,fracture,p,.015+(k%3)*.007)
      paths.push(fissure)
      const side=a+((k%2)*2-1)*.52
      paths.push(tube(cracks,fracture,[p[2],[p[2][0]+Math.cos(side)*.48,.079,p[2][2]+Math.sin(side)*.56]],.014))
    }
    const rims=[]
    for(let j=0;j<=52;j++){
      const a=j*tau/52;rims.push([Math.cos(a)*s.rx,.033,Math.sin(a)*s.rz])
    }
    const outline=new T.MeshBasicMaterial({color:0xffcd88,transparent:true,opacity:.85,depthWrite:false,toneMapped:false})
    tube(g,outline,rims,.043)
    for(const side of [-1,1]){
      const x=s.x+side*s.rx*.68,z=s.z+s.rz*.68
      box(root,m.brass,x,.20,z,.055,.36,.06)
      const stripe=box(root,m.red,x,.38,z,.29,.14,.046);stripe.rotation.z=side*.17
      box(root,m.lamp,x,.40,z,.15,.039,.051).rotation.z=side*.17
    }
    const fragments=[]
    for(let j=0;j<12;j++){
      const a=random(j+187)*tau,r=.22+random(j+917)*.64
      const x=Math.cos(a)*s.rx*r,z=Math.sin(a)*s.rz*r
      const o=mesh(g,new T.IcosahedronGeometry(.27+random(j+912)*.37,0),m.thin,x,.15,z)
      o.scale.set(1.26,.25,1.0);fragments.push({o,x,z})
    }
    return {sheet,cracks,paths,fracture,outline,fragments,s}
  })
  const runway=group(scene)
  const ringColors=[0xffcf71,0xff8fa9,0xb1edff]
  const dockLights=ringColors.map((c,i)=>{
    const x=-2.28+i*2.28,z=quay.z+.82
    const g=group(runway,x,.15,z)
    const light=ball(g,mat(c,{emissive:c,emissiveIntensity:1.4}),0,.16,0,.12)
    const halo=glow(g,map,c,0,.18,0,1.52,.79)
    return {light,halo}
  })
  batch(scene,root)
  return {
    sky:paintSky,
    draw(r,t){
      for(const [i,q] of brokenTiles.entries()){
        const tile=r.ice[i],ratio=tile.stress/q.s.strength,age=tile.brokenAt===null?-1:r.time-tile.brokenAt
        q.sheet.visible=age<0||age<.27
        q.sheet.position.y=.012-Math.max(0,age)*1.21
        q.sheet.rotation.z=Math.max(0,age)*.42
        q.cracks.visible=age<0
        q.fracture.color.setHex(ratio>.50?0xffc188:0xa6e2f9)
        q.fracture.opacity=.54+ratio*.32
        q.outline.color.setHex(age>=0?0xff7f8e:ratio>.69?0xffa065:0xffcf95)
        for(const [j,o] of q.paths.entries())o.visible=j<6+ratio*11
        for(const [j,b] of q.fragments.entries()){
          b.o.visible=age>=0&&age<1.15
          b.o.position.set(b.x*(1+age*.37),.12+Math.sin(age*5+j*.13)*.45-age*.38,b.z*(1+age*.31))
          b.o.rotation.set(age*4+j*.6,age*(j%4),age*3)
        }
      }
      for(const [i,light] of dockLights.entries()){
        light.light.visible=light.halo.visible=i<r.saved
        light.halo.material.opacity=.70+Math.sin(t*4+i)*.22
      }
    }
  }
}
