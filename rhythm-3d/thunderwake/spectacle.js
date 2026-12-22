import * as T from 'three'
import { beat, fade, clamp, storm, flight, height, jumps, strikes, boltTail } from './voyage.js'
const { sin, cos, PI } = Math
const vec = (...v) => new T.Vector3(...v)
// A wrinkled, flowing surface with fine streaks suspended in the falling sheet.
function curtain(norm) {
  const g = new T.PlaneGeometry(1, 1, 32, 30)
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { n: { value: norm }, t: { value: 0 } },
    vertexShader: `varying vec2 p;uniform float t;
 void main(){
 p=uv;vec3 v=position;v.z=.8*sin(uv.x*24.+t*2.)+.33*cos(uv.x*105.-uv.y*7.+t*5.)+2.3*sqrt(1.-uv.y);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
    fragmentShader: `varying vec2 p;uniform sampler2D n;uniform float t;
 void main(){
 vec2 st=p*vec2(1.7,.58)+vec2(.0,t*.55);
 float a=texture2D(n,st).x+.55*texture2D(n,st*vec2(3.1,2.)).y;
 float v=smoothstep(.46,1.04,a);
 float m=1.-smoothstep(.0,.48,p.y);
 vec3 c=mix(vec3(.045,.35,.54),vec3(.84,1.,1.),v+m*.75);
 gl_FragColor=vec4(c,(.27+.66*v+.25*m)*smoothstep(.0,.13,min(p.x,1.-p.x)));
 #include <colorspace_fragment>
 }`,
  })
  return new T.Mesh(g, m)
}
// Lightning ribbons share geometry between the white channel and its blue corona.
function lightning() {
  const root = new T.Group(),
    paths = []
  function branch(x, y, z, h, drift, num, rad) {
    let prev = vec(x, y, z)
    for (let i = 1; i <= num; i++) {
      const u = i / num,
        next = vec(
          x + drift * u + (Math.random() - 0.5) * h * 0.108,
          y + h * u,
          z + (Math.random() - 0.5) * h * 0.062,
        )
      paths.push([prev, next, rad * (1 - u * 0.4)])
      if (num > 10 && i % 4 === 0)
        branch(next.x, next.y, next.z, -5 - Math.random() * 8, i % 8 ? -6 : 6, 8, 0.041)
      prev = next
    }
  }
  branch(0, 0, 0, 46, 4, 31, 0.16)
  const geo = new T.BufferGeometry(),
    pts = [],
    offset = [],
    weights = []
  for (const [a, b, w] of paths)
    for (const [p, s] of [
      [a, -1],
      [b, -1],
      [b, 1],
      [b, 1],
      [a, 1],
      [a, -1],
    ]) {
      pts.push(...p.toArray())
      offset.push(w * s)
      weights.push(s)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('offsetX', new T.Float32BufferAttribute(offset, 1))
  geo.setAttribute('weight', new T.Float32BufferAttribute(weights, 1))
  for (const w of [16, 4, 1]) {
    const mesh = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        uniforms: { wide: { value: w }, alpha: { value: 1 } },
        vertexShader: `uniform float wide;attribute float offsetX,weight;varying float v;void main(){v=weight;vec3 p=position;p.x+=offsetX*wide;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform float wide,alpha;varying float v;void main(){vec3 col=wide<2.?vec3(1.):vec3(.2,.46,1.);gl_FragColor=vec4(col,alpha*(wide<2.?1.:pow(1.-abs(v),2.)*1.8/sqrt(wide)));}`,
      }),
    )
    root.add(mesh)
  }
  return root
}
function streams(scene, n, swift) {
  const g = new T.BufferGeometry(),
    a = []
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * 47,
      y = Math.random() * 35,
      z = Math.random() * 76 - 50
    if (swift && Math.abs(x) < 6) continue
    a.push(x, y, z, x, y, z)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  const line = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { t: { value: 0 }, power: { value: 0 } },
      vertexShader:
        `uniform float t;void main(){
 vec3 p=position;
 ` +
        (swift ? 'p.z=mod(p.z+50.+t*68.,76.)-50.;' : 'p.y=mod(p.y-t*31.,35.);') +
        `
 if(gl_VertexID%2==1)p+=` +
        (swift ? 'vec3(0.,0.,6.);' : 'vec3(.22,1.3,-.28);') +
        `
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:
        `uniform float power;void main(){gl_FragColor=vec4(` +
        (swift ? '1.,.78,.32' : '.59,.81,1.') +
        `,power);}`,
    }),
  )
  line.frustumCulled = false
  scene.add(line)
  return (r, y, strength) => {
    line.position.set(r.x, y - 1, -r.d)
    line.visible = strength > 0.005
    line.material.uniforms.power.value = strength
    line.material.uniforms.t.value = r.t
  }
}
function fountain(scene, count) {
  const data = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) data.set([Math.random() * PI * 2, Math.random(), Math.random()], i * 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  const p = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { age: { value: 0 }, gold: { value: 0 } },
      vertexShader: `uniform float age,gold;varying float a;
 void main(){
 float u=age+position.z*.18;
 float r=(.21+.79*position.y)*u;
 vec3 v=vec3((2.+r*17.)*cos(position.x),(12.+position.z*17.)*u-23.*u*u,(6.+r*10.)*sin(position.x));
 if(gold>.5)v=vec3(cos(position.x)*r*27.,sin(position.x)*r*27.-9.*u*u,position.z*r*12.);
 a=1.-smoothstep(.26,1.18,u);
 vec4 eye=modelViewMatrix*vec4(v,1.);gl_Position=projectionMatrix*eye;gl_PointSize=clamp(280.*(1.8-position.y)/max(1.,-eye.z),2.,42.);}`,
      fragmentShader: `uniform float gold;varying float a;
 void main(){float k=1.-smoothstep(.02,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(vec3(.48,.83,1.),vec3(1.,.58,.12),gold),k*a*.68);}`,
    }),
  )
  p.frustumCulled = false
  scene.add(p)
  return (x, y, z, age, gold = 0) => {
    p.visible = age >= 0 && age < 1.2
    p.position.set(x, y, z)
    p.material.uniforms.age.value = age
    p.material.uniforms.gold.value = gold
  }
}
export function spectacle(scene, norm, rock, keep, arch, beacon) {
  const falls = [],
    bolts = [],
    flames = [],
    banks = [],
    castles = new T.Group()
  const rain = streams(scene, 1600, false),
    speed = streams(scene, 280, true)
  const splash = fountain(scene, 1800),
    sparks = fountain(scene, 730),
    show = [fountain(scene, 900), fountain(scene, 900)]
  const base = curtain(norm)
  for (const s of [-1, 1]) {
    const flash = lightning()
    bolts.push(flash)
    scene.add(flash)
    for (let i = 0; i < 2; i++) {
      const water = base.clone()
      water.rotation.y = -s * 1.32
      water.scale.set(i ? 66 : 49, jumps[i].drop + 21, 1)
      scene.add(water)
      falls.push({ water, i, s })
    }
    for (let i = 0; i < 34; i++) {
      const m = rock.clone(),
        d = 399 + i * 36
      m.rotation.y = (-s * PI) / 2 + 0.04 * cos(i)
      m.scale.set(1.4, 1.7 + 0.84 * sin(i * 14), 1.82)
      m.position.set(s * (28 + 4 * sin(i * 7)), -3, -d)
      scene.add(m)
      banks.push({ m, d, s })
    }
    const box = new T.Box3().setFromObject(keep),
      center = box.getCenter(vec()),
      size = box.getSize(vec())
    for (let i = 0; i < 4; i++) {
      const tower = keep.clone(),
        k = (26 + 7 * i) / size.y
      tower.scale.multiplyScalar(k)
      tower.position.set(s * (32 + i * 7) - center.x * k, -box.min.y * k - 2, 18 - i * 39 - center.z * k)
      castles.add(tower)
    }
    for (let j = 0; j < 5; j++) {
      const flame = beacon(castles)
      flame.position.set(s * 13.6, 2, 11 * j - 4)
      flames.push(flame)
    }
  }
  const rims = []
  for (const { water, i, s } of falls) {
    const wall = rock.clone()
    wall.rotation.y = (-s * PI) / 2
    wall.scale.set(2.2, 4.6, 2.75)
    scene.add(wall)
    rims.push({ wall, water, s })
  }
  const gate = arch.clone()
  gate.scale.set(24, 19, 15)
  gate.position.set(0, -1, 0)
  castles.add(gate)
  scene.add(castles)
  const obstacle = rock.clone()
  obstacle.rotation.y = 1.15
  obstacle.scale.set(0.41, 0.55, 0.38)
  scene.add(obstacle)
  const impact = [fountain(scene, 520), fountain(scene, 520)]
  const light = new T.PointLight(0x749fff, 0, 70)
  scene.add(light)
  let lastSplash = -10,
    lastPass = -10,
    splatZ = 0,
    passZ = 0,
    passX = 0
  return (r, t, h) => {
    const b = r.t / beat,
      rainy = storm(b),
      air = flight(r)
    const dash = 1 - fade(0.87, 1.96, r.t - r.burst),
      overtake = 1 - fade(0.28, 1.38, r.t - r.pass)
    const wind = r.wind ? fade(0, 0.55, r.t - r.wind) : 0
    const finish = fade(111, 123, b)
    const landing = r.t - r.splash
    if (lastSplash !== r.splash) {
      lastSplash = r.splash
      splatZ = -r.d
    }
    if (lastPass !== r.pass) {
      lastPass = r.pass
      passZ = -r.d
      passX = r.x
    }
    splash(r.x, h, splatZ, landing)
    sparks(passX + r.passSide * 5.4, h + 1.8, passZ, r.t - r.pass, 1)
    rain(r, h, 0.23 * rainy)
    speed(
      r,
      h,
      0.26 *
        Math.max(
          0.68 * (1 - fade(0, 0.45, r.t - r.accent)),
          overtake,
          dash,
          wind * 0.76,
          air?.lifted ? sin(PI * air.u) : 0,
        ),
    )
    for (const { water, i, s } of falls) {
      const lip = r.drops[i],
        rise = jumps[i].drop
      water.visible = Math.abs(lip - r.d + 22) < 138
      water.position.set(s * 20.5, -(i ? 24 : 0) - rise / 2 + 6, -lip - 22)
    }
    for (const { wall, water, s } of rims) {
      wall.visible = water.visible
      wall.position.set(s * 27, water.position.y - 16, water.position.z)
    }
    base.material.uniforms.t.value = t
    for (const { m, d, s } of banks) {
      const open =
        rainy * 24 + finish * 6 + 15 * Math.max(...r.drops.map((l) => 1 - fade(35, 85, Math.abs(l - d))))
      m.visible = d - r.d > -50 && d - r.d < 180
      if (m.visible) {
        m.position.x = s * (26 + open + 4 * sin(d * 0.13))
        m.position.y = height(r, d) - 3
      }
    }
    if (b >= 55 && b <= 65) {
      obstacle.visible = true
      obstacle.position.set(-5, -25, -r.d - 12 - (60 - b) * beat * 15)
    } else obstacle.visible = false
    castles.visible = b > 112
    castles.position.set(0, -63, -r.d - 8 - (90 - r.t) * 23)
    for (const f of flames) {
      f.material.uniforms.t.value = t + f.position.z
      f.scale.setScalar(15 + sin(t * 16) * 1.8)
    }
    show.forEach((fire, i) => fire(i ? 8 : -8, h + 15, -r.d - 22, (b - 123.95 - i * 2.1) * beat, 1))
    let flash = 0
    const strike = strikes.find(([at]) => b >= at - 2.35 && b < at + boltTail)
    bolts.forEach((m, i) => {
      const s = i ? 1 : -1
      impact[i](0, 0, 0, -1)
      m.visible = !!strike && (!strike[1] || strike[1] === s)
      if (!m.visible) return
      const age = (b - strike[0]) * beat
      const power =
        age < 0 ? 0.12 + 0.18 * fade(-1.54, 0, age) : Math.exp(-age * 5) * (0.84 + 0.37 * cos(age * 59))
      m.position.set(s * 5.4, h, -r.d - 15 + age * 14)
      m.scale.set(s * (1 + 0.12 * sin(t * 44)), age < 0 ? 0.34 : 1, 1)
      for (const child of m.children) child.material.uniforms.alpha.value = power
      if (age >= 0) {
        flash = power * 0.58
        impact[i](m.position.x, h, m.position.z, age * 1.7)
      }
      light.position.copy(m.position)
      light.position.y += 6
    })
    light.intensity = flash * 2400
    return { flash, dash, overtake, wind, rainy }
  }
}
