import { holidayProps, grandEntry, wishGate } from './pageant.js'
import * as T from 'three'
import {
  rows,
  stars,
  laneWidth,
  gates,
  distance,
  place,
  TAU,
  clamp,
  section,
  deck,
  offset,
  width,
  kind,
} from './game.mjs'
import { obj, mesh } from './tower.js'
import { asset, star, towers } from './festival.js'
import { light, billboard } from './city.js'

const { sin, cos, PI } = Math
const raw = (color, extra) => new T.MeshBasicMaterial({ color, toneMapped: false, ...extra })
const blue = raw(0x6bffff),
  gold = raw(0xffdb72),
  white = raw(0xfffbdf),
  red = raw(0xff1c44)
const brass = new T.MeshStandardMaterial({
  color: 0xffb43c,
  emissive: 0x6e2706,
  metalness: 0.7,
  roughness: 0.21,
  envMapIntensity: 3,
})
const box = (p, x, y, z, w, h, d, m) => mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z)
function disc(p, r, m, z = 0, th = 0.045) {
  return mesh(p, new T.TorusGeometry(r, th, 7, 48), m, 0, 0, z)
}
function arch(p, r, m, z = 0) {
  let a = mesh(p, new T.TorusGeometry(r, 0.052, 6, 58, PI), m, 0, 0, z)
  return a
}
const cx = (z) => 2.47 * sin(z * 0.068) + 1.3 * cos(z * 0.102)
const cy = (z) => 1.68 * sin(0.071 * z) + 1.06 * sin(0.117 * z + 0.5) + 1.58 * sin(z * 0.03)
const colorSet = [0x38e9ff, 0xff9a29, 0x3af3d1, 0xff3297, 0xfcc447].map((h) => new T.Color(h))
function highway(p, side) {
  const strip = new T.PlaneGeometry(4.44, 55, 1, 112)
  strip.rotateX(-PI / 2)
  const branch = new T.BufferAttribute(new Float32Array(226), 1)
  strip.setAttribute('branch', branch)
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { dist: { value: 0 }, tint: { value: colorSet[0].clone() } },
    vertexShader: `varying vec2 u;attribute float branch;varying float fork;void main(){fork=branch;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 u;varying float fork;uniform float dist;uniform vec3 tint;
 void main(){
 float a=mix(abs(u.x*.5+${side > 0 ? '0.' : '-.5'})*2.,abs(u.x-.5)*2.,abs(fork));float z=(u.y*55.+dist-6.);float l=fract(z*.43);float b=fract(z*3.);
 float stripe=smoothstep(.957,1.,a);
 float cut=step(.953,a)-step(.986,a);
 float rail=smoothstep(.017,0.,abs(a-.87));
 float grid=smoothstep(.96,.996,l)*.36+.07*smoothstep(.94,.99,b);
 float reflection=pow(.5+.5*cos(a*29.+.7*sin(z*.57)+sin(z*4.)*.09),7.);
 float pin=step(.35,l)*smoothstep(.006,.001,abs(a-.275));
 vec3 paint=mix(tint,fork>0.?vec3(1.,.4,.018):vec3(.01,.66,1.),abs(fork));
 vec3 c=vec3(.012,.021,.08)+paint*(.06+.19*a*a+.16*reflection+1.65*rail+stripe+grid+pin*.48);
 c+=mix(vec3(1.,.48,.09),paint,abs(fork))*cut*1.6;
 if(fork<0.) c+=-fork*vec3(.08,.6,.9)*pow(.5+.5*sin(z*6.+a*3.+dist*.8+sin(15.*a+dist)),9.)*.46;
 if(fork>0.) c+=fork*vec3(.45,.19,.01)*smoothstep(.85,.92,fract(z*.39+a*.45));
 float lx=mix(u.x*.5+${side > 0 ? '.5' : '0.'},u.x,abs(fork));
 float dash=1.-smoothstep(.002,.009,abs(abs(lx-.5)-.151));
 c+=dash*vec3(.48,.75,.91)*(.22+step(.36,fract(z*.38)));
 gl_FragColor=vec4(c,clamp(.82+cut+rail+stripe+grid,0.,1.));
 #include <colorspace_fragment>
 }`,
  })
  const path = mesh(p, strip, m)
  path.frustumCulled = false
  path.renderOrder = -2
  return (z, q, part) => {
    m.uniforms.dist.value = z
    m.uniforms.tint.value.lerp(colorSet[part], 0.07)
    const pos = strip.attributes.position
    for (let j = 0; j < 113; j++) {
      const d = 49 - (j * 55) / 112,
        f = q(d),
        { k, sign } = section(z + d),
        level = sign === side ? 1 : 0
      for (let u = 0; u < 2; u++) {
        const center = side * (1.11 + 1.1 * k)
        pos.setXYZ(j * 2 + u, f.x + center + (u ? 1 : -1) * (1.11 + 0.64 * k), f.y + deck(k, level), f.z)
        branch.setX(j * 2 + u, level ? k : -k)
      }
    }
    branch.needsUpdate = true
    pos.needsUpdate = true
  }
}
function cityRun(root, models) {
  const view = obj(root, 0, -12, -49),
    wall = towers(view, models)
  const sign = ['2027', 'NYE', 'WISH', '2027'].map((s, i) =>
    raw(0xffffff, {
      map: billboard(s, 'HAPPY NEW YEAR', ['#e51272', '#00b0ef', '#9d3cd2', '#e75313'][i], '#281064'),
    }),
  )
  const blocks = []
  for (let i = 0; i < 20; i++) {
    const side = i % 2 ? 1 : -1,
      b = obj(root)
    box(b, 0, -9, 0, 3.6, 18, 4.6, wall)
    box(b, 0, 0, 0, 3.78, 0.12, 4.8, i % 3 ? blue : gold)
    let pane = mesh(b, new T.PlaneGeometry(3.12, 4.68), sign[i % 4], 0, -2.6, 2.65)
    pane.rotation.y = -side * 0.33
    light(b, i % 2 ? 0xff2797 : 0x4ce9ff, 2, 0, 0.16, 2.15, 0.77)
    blocks.push({ side, b, i })
  }
  let office = asset(root, models, 'office-building', 3.1, 0, 0, 0, 'x')
  office.traverse((o) => {
    if (o.isMesh) {
      o.material = o.material.clone()
      o.material.color.multiply(new T.Color(0x553067))
    }
  })
  const spires = []
  for (let i = 0; i < 8; i++)
    spires.push(
      asset(root, models, i % 3 ? 'clock-tower' : 'art-deco-skyscraper', i % 3 ? 13 : 18, 0, 0, 0),
    )
  return (z, q, r) => {
    const v = q(24)
    view.position.x = v.x * 0.8
    for (let { side, b, i } of blocks) {
      let d = (((i >> 1) * 5.5 - z + 550) % 55) - 6.5,
        world = z + d
      const f = q(d)
      let fl = clamp((world - 64) / 29),
        end = clamp((world - 235) / 35)
      b.position.set(
        f.x + side * (4.8 + fl * 1.54 + end * 7),
        f.y + 4.2 + 2.56 * cos(world * 0.321) - fl * 3 - end * 5,
        f.z,
      )
      b.visible = world < 295
      const sweep = clamp((r.time - r.lastBell) * 1.6 - (world - z) / 28)
      b.rotation.z = -side * 0.22 * Math.sin(PI * sweep)
    }
    const o = q(16 - z)
    office.position.set(o.x - 7.6, o.y - 0.1, o.z)
    office.visible = z < 21
    spires.forEach((b, i) => {
      let d = 104 + 20 * i - z,
        f = q(d)
      b.visible = d > -5 && d < 54
      const kick = sin(PI * clamp((r.time - r.lastBell) * 0.67 - d / 37))
      const side = i % 2 ? 1 : -1
      b.position.set(f.x + side * (4.87 + 1.8 * kick), f.y + 0.5 + kick * 2.1, f.z)
      b.rotation.z = -side * kick * 0.37
    })
  }
}
function badge(p, kind, models, sea) {
  const a = obj(p)
  if (kind === 'red') {
    box(
      a,
      0,
      0.06,
      0,
      1.04,
      1.52,
      0.24,
      new T.MeshStandardMaterial({
        color: 0x69011c,
        emissive: 0x6b0014,
        metalness: 0.6,
        roughness: 0.15,
      }),
    )
    for (let s of [-1, 1]) {
      box(a, s * 0.49, 0.06, 0.14, 0.058, 1.5, 0.07, red)
      box(a, 0, 0.08, 0.16, 0.08, 1.14, 0.07, red).rotation.z = s * 0.72
      box(a, 0, 0.72 * s + 0.06, 0.14, 1, 0.048, 0.03, red)
    }
    light(a, 0xff1748, 2.3, 0, 0.1, 0.22, 0.58)
  } else if (kind === 'bell') {
    const bell = models['clock-tower'].getObjectByName('clock-tower_bell').clone()
    const bounds = new T.Box3().setFromObject(bell)
    bell.position.sub(bounds.getCenter(new T.Vector3()))
    bell.traverse((o) => {
      if (o.isMesh) o.material = brass
    })
    const bellPoint = obj(a)
    bellPoint.add(bell)
    bellPoint.scale.setScalar(1.1 / bounds.getSize(new T.Vector3()).x)
    disc(a, 0.626, gold)
    light(a, 0xffbf3b, 2.5, 0, 0, -0.25, 0.87)
    mesh(a, new T.SphereGeometry(0.104, 12, 8), white, 0, -0.368, 0.1)
  } else if (kind === 'rocket') {
    for (let i = -1; i <= 1; i++) {
      let stem = obj(a, i * 0.29, i ? -0.07 : 0.13, 0)
      stem.rotation.z = -i * 0.27
      const design = sea.rocketMaterial.clone()
      design.color.setHex(i ? 0xffb329 : 0xff375e)
      design.emissive.setHex(i ? 0xde5d0b : 0xac122a)
      mesh(stem, sea.single, design)
      for (let y of [-0.23, 0.24])
        (disc(stem, 0.185, white, 0, 0.019).rotation.x = PI / 2), (stem.children.at(-1).position.y = y)
      light(stem, 0xff9f1c, 1.2, 0, -0.47, 0)
    }
    disc(a, 0.66, gold, -0.2)
  } else {
    const rare = kind === 'bonus'
    const g = mesh(
      a,
      new T.CylinderGeometry(0.676, 0.676, 0.141, 8),
      new T.MeshStandardMaterial({
        color: rare ? 0xf47b21 : 0x0682bb,
        metalness: 0.36,
        roughness: 0.19,
        envMapIntensity: 2,
        transparent: true,
        opacity: 0.71,
      }),
    )
    g.rotation.x = PI / 2
    const face = star(a, rare ? 0.42 : 0.456)
    face.position.z = 0.13
    if (rare) {
      face.rotation.z = 0.32
      disc(a, 0.73, white)
      disc(a, 0.66, gold)
      star(a, 0.155).position.set(0.31, 0.34, 0.22)
    } else disc(a, 0.646, blue)
    light(a, rare ? 0xffb317 : 0x00dafa, 2.7, 0, 0.16, -0.15, 0.8)
  }
  return a
}
// Mechanical goals are built on the same deck coordinates used by Run.move.
function machinery(root, models, templates) {
  const dark = new T.MeshStandardMaterial({ color: 0x302348, metalness: 0.68, roughness: 0.24 })
  const obsidian = new T.MeshStandardMaterial({
    color: 0x6f041b,
    emissive: 0x65011a,
    metalness: 0.55,
    roughness: 0.32,
  })
  const shadow = disc(root, 0.43, blue, 0, 0.022)
  shadow.rotation.x = -PI / 2
  const pool = mesh(
    root,
    new T.CircleGeometry(0.43, 32),
    raw(0x040934, { transparent: true, opacity: 0.62, side: T.DoubleSide }),
  )
  pool.rotation.x = -PI / 2
  const props = holidayProps(root, models),
    rail = props.fountain,
    entry = grandEntry(root)
  function hoop(p, x, y, rad, mat = gold) {
    const b = obj(p, x, y, 0)
    disc(b, rad, brass, 0, 0.097)
    disc(b, rad - 0.032, mat, 0.083, 0.035)
    for (let j = 0; j < 12; j++) {
      const a = (TAU * j) / 12
      box(b, rad * sin(a), rad * cos(a), 0.1, 0.048, j % 3 ? 0.124 : 0.24, 0.046, white).rotation.z = -a
    }
    star(b, 0.27).position.z = 0.13
    light(b, mat === blue ? 0x21deff : 0xff9c0d, 2.1, 0, 0, 0, 0.58)
    return b
  }
  function lock(p, x, y, w) {
    const hinge = []
    for (const s of [-1, 1]) {
      let b = obj(p, x + (s * w) / 2, y, 0)
      box(b, 0, -1.36, 0, 0.22, 3.9, 0.58, dark)
      box(b, 0, 0.29, 0.28, 0.16, 1.21, 0.08, gold)
      let a = obj(b, 0, 0.3, 0)
      box(a, (-s * w) / 4, 0, 0, w / 2, 0.53, 0.33, obsidian)
      for (let h of [-1, 1]) box(a, (-s * w) / 4, h * 0.21, 0.2, w / 2, 0.075, 0.03, red)
      for (let j = 1; j <= 3; j++)
        box(a, (-s * w * j) / 8, 0, 0.19, 0.08, 0.4, 0.075, brass).rotation.z = -s * 0.38
      disc(b, 0.23, white, 0.36).position.y = 0.3
      hinge.push([a, s])
    }
    return (v) => hinge.forEach(([a, s]) => (a.rotation.z = -s * v * 1.76))
  }
  const barriers = []
  for (const g of rows) {
    const { k, sign } = section(g.z)
    for (const high of sign ? [0, 1] : [0]) {
      const layout = high ? g.top : g.low
      if (layout === '...' || layout === '^^^') continue
      const group = obj(root)
      for (const [index, hazard] of [...layout].entries()) {
        if (hazard === '.') continue
        const x = (index - 1) * laneWidth * width(k),
          wide = 1.29 * width(k)
        if (hazard === '^') rail(group, x, 0, wide)
        else props.add(group, x, wide, hazard, g)
      }
      barriers.push({ g, group, x: offset(k, sign, high), y: deck(k, high) })
    }
  }
  const sparks = []
  const token = obj(root)
  star(token, 0.198)
  disc(token, 0.227, gold, 0, 0.021)
  token.visible = false
  for (const s of stars) {
    const { k, sign } = section(s.z)
    for (const high of sign ? [0, 1] : [0]) {
      const b = token.clone()
      root.add(b)
      sparks.push({
        s,
        b,
        x: offset(k, sign, high),
        y: deck(k, high) + (high ? s.hi : s.lo),
        dx: s.lane * laneWidth * width(k),
      })
    }
  }
  const things = []
  for (const g of gates) {
    const mode = kind(g.i)
    if (mode === 'star' || mode === 'launch') continue
    let p = obj(root),
      animate = () => {}
    const { sign, k } = section(g.z)
    if (mode === 'jump') {
      rail(p, 0, 0, 4.38)
      const hoopTop = hoop(p, 0, 2.19, 1.07)
      hoopTop.scale.x = 1.62
    } else if (mode === 'sky') {
      const hi = hoop(p, 0, 2.61, 1.04),
        low = hoop(p, 0, 0.72, 0.76, blue)
      const wings = []
      for (let s of [-1, 1]) {
        const m = obj(p, 2.52 * s, 0.01, 0)
        box(m, 0, 1.55, 0, 0.39, 4.76, 0.55, brass)
        box(m, 0, 1.71, 0.3, 0.1, 4.38, 0.1, gold)
        const gear = obj(m, 0, 3.8, 0.21)
        disc(gear, 0.82, brass, 0, 0.15)
        disc(gear, 0.69, gold, 0.07)
        for (let i = 0; i < 12; i++) {
          const j = (i * PI) / 6
          box(gear, 0.95 * cos(j), 0.95 * sin(j), 0, 0.3, 0.19, 0.22, brass).rotation.z = j
          if (!(i % 3)) box(gear, 0.4 * cos(j), 0.4 * sin(j), 0, 0.78, 0.09, 0.09, white).rotation.z = j
        }
        wings.push({ m, gear, s })
      }
      animate = (r, t) => {
        const open = clamp((t - r.lastBell) * 0.93)
        hi.position.x = g.lane * r.mirror * laneWidth
        low.position.x = -hi.position.x
        for (let { m, gear, s } of wings) {
          m.rotation.z = -s * (r.opened.has(g.i) ? open * 0.87 : 0)
          gear.rotation.z = s * (t * 0.83 + open * 4)
        }
      }
    } else {
      const top = obj(p, offset(k, sign, 1), deck(k, 1), 0),
        bottom = obj(p, offset(k, sign, 0), deck(k, 0), 0)
      let hooks = []
      function prize(lane, high) {
        if ((high ? g.top : g.low)[g.lane + 1] !== '.') return
        const b = templates[high ? 'bonus' : 'rocket'].clone()
        lane.add(b)
        b.scale.setScalar(0.86)
        hooks.push((r, t) => b.position.set(place(g, t, r.mirror)[0] * width(k), 0.62, 0))
      }
      if (mode === 'hurdle') {
        rail(top, 0, 0, 3.48)
        hoop(top, 0, 2.13, 0.88)
      } else if (mode === 'pad') {
        rail(top, 0, 0, 3.48)
        hoop(top, 0, 2.13, 0.93)
      } else prize(top, true)
      if (mode === 'lock') {
        const rotate = lock(bottom, 0, 0, 3.48)
        const reward = hoop(bottom, 0, 0.67, 0.62, blue)
        hooks.push((r, t) => {
          const open = r.opened.has(g.i) ? clamp((t - r.lastBlast - 0.2) * 1.36) : 0
          rotate(open * open * (3 - 2 * open))
          reward.visible = open > 0.61
        })
      } else if (mode === 'pad') {
        const pad = obj(bottom)
        mesh(pad, new T.CylinderGeometry(1.04, 1.09, 0.32, 36), brass, 0, -0.1, 0)
        for (let j = 0; j < 3; j++) {
          const ring = disc(pad, 1 - 0.28 * j, j === 1 ? white : gold, 0, 0.046)
          ring.rotation.x = PI / 2
          ring.position.y = 0.109
        }
        pad.scale.set(1.52, 1, 2.35)
        let mark = obj(bottom, 0, 1.21, 0)
        for (let j = 0; j < 2; j++)
          for (let s of [-1, 1])
            box(mark, 0.23 * s, 0.39 * j, 0, 0.55, 0.13, 0.15, j ? gold : white).rotation.z = s * 0.6
        light(mark, 0xff9221, 2.4, 0, 0.3, 0, 0.7)
        hooks.push((r, t) => (mark.position.y = 1 + 0.23 * sin(t * 6)))
      } else if (mode === 'wake') {
        const wave = obj(bottom)
        for (let j = 0; j < 7; j++) {
          const b = box(wave, 0, 0.87 - 0.14 * j, j * 0.43, 3.42, 0.12, 0.51, j % 2 ? blue : white)
          b.rotation.x = 0.32
        }
        for (let j = 0; j < 3; j++)
          for (let s of [-1, 1])
            box(wave, 0.19 * s, 1.2 + j * 0.29, 0.3, 0.48, 0.102, 0.12, gold).rotation.z = s * 0.61
      } else prize(bottom, false)
      animate = (r, t) => hooks.forEach((h) => h(r, t))
    }
    things.push({ g, p, animate })
  }
  const lightHouse = asset(root, models, 'lighthouse', 12, 0, 0, 0)
  const boats = [-1, 1].map((s) => [s, asset(root, models, 'motorboat', 3.6, 0, 0, 0, 'z')])
  return (r, z, q) => {
    const t = r.time
    entry(r, z, q)

    for (const { g, group, x, y } of barriers) {
      const d = g.z - z
      group.visible = t - g.at < 0.44 && d < 38
      if (!group.visible) continue
      const f = q(d)
      group.position.set(f.x + x, f.y + y, Math.min(f.z, 3.26))
      group.scale.x = r.mirror
    }
    props.tick(r)
    for (const { s, b, x, y, dx } of sparks) {
      const d = s.z - z
      b.visible = d > 0 && d < 29
      if (!b.visible) continue
      const f = q(d)
      b.position.set(f.x + x + dx * r.mirror, f.y + y, f.z)
      b.rotation.y = 0.57 * sin(t * 5 + s.z)
      b.rotation.z = 0.17 * sin(t * 4 + s.z)
    }
    pool.position.set(r.screenX, -2.25 + r.screenY - r.alt, 3.23)
    shadow.position.copy(pool.position)
    shadow.scale.setScalar(1 + r.alt * 0.18)
    shadow.material = r.time - r.slam < 0.66 ? gold : blue
    for (let { g, p, animate } of things) {
      const d = g.z - z
      p.visible = d < 47 && r.gate <= g.i
      if (!p.visible) continue
      const v = q(d)
      p.position.set(v.x, v.y, v.z)
      animate(r, t)
    }
    const d = (t < 46 ? 357 : 505) - z
    lightHouse.visible = d > -7 && d < 82
    const f = q(d)
    lightHouse.position.set(f.x + (t < 46 ? 6.1 : -6.1), f.y + 0.38, f.z)
    for (let [s, b] of boats) {
      const dist = (t < 46 ? 294 : 435) - z + (t - (t < 46 ? 33 : 47)) * 4 + s * 6
      b.visible = dist > -6 && dist < 46
      const u = q(dist)
      b.position.set(u.x + s * 5.39, -5.7 - r.lift + 0.22 * sin(t * 4), u.z)
      b.rotation.z = 0.17 * cos(t * 3.1)
    }
  }
}

export function route(scene, models, sea) {
  const wash = new T.PointLight(0xffd64e, 0, 18)
  scene.add(wash)
  let wave = -50
  const root = obj(scene),
    roads = [-1, 1].map((s) => highway(root, s)),
    skyline = cityRun(root, models)
  const proto = obj(root)
  proto.visible = false
  const templates = Object.fromEntries(
    ['glass', 'bell', 'rocket', 'nova', 'red', 'bonus'].map((k) => [k, badge(proto, k, models, sea)]),
  )
  const mechanics = machinery(root, models, templates)
  const targets = gates
    .filter((g) => ['star', 'launch'].includes(kind(g.i)))
    .map((g) => {
      let p = obj(root),
        a = templates[g.type].clone(),
        b = null
      a.visible = !g.gate && g.low[g.lane + 1] === '.'
      p.add(a)
      if (b) p.add(b)
      let beam
      if (g.type === 'bell') {
        beam = box(p, 0, 2, 0, 0.032, 2, 0.03, gold)
        arch(p, 2.38, brass)
        arch(p, 2.29, gold)
      }
      if (g.gate) {
        wishGate(p, g.part)
        arch(p, 2.78, white)
        arch(p, 2.93, gold, -0.25)
        for (let i = 0; i <= 26; i++) {
          let a = (i * PI) / 26
          mesh(p, new T.OctahedronGeometry(0.09), i % 2 ? gold : blue, 2.65 * cos(a), 2.65 * sin(a), 0)
        }
      }
      return { p, a, b, beam, g }
    })
  const ribs = []
  for (let k = 0; k < 11; k++) {
    let p = obj(root)
    arch(p, 2.54, k % 2 ? blue : gold)
    for (let s of [-1, 1]) {
      box(p, 2.54 * s, -0.93, 0, 0.09, 1.86, 0.15, brass)
      light(p, k % 2 ? 0x3eefff : 0xffb223, 1.2, s * 2.53, 0, 0, 0.67)
    }
    ribs.push(p)
  }
  // Floating launch batteries unfold on both sides as the avenue drops into the bay.
  const piers = []
  const beacon = raw(0xffc158)
  const dark = new T.MeshStandardMaterial({ color: 0x162243, metalness: 0.55, roughness: 0.3 })
  for (let i = 0; i < 12; i++) {
    const p = obj(root)
    const side = i % 2 ? 1 : -1
    mesh(p, new T.CylinderGeometry(0.79, 1.03, 5.5, 16), dark, 0, -2.75, 0)
    for (let j of [0, -0.36])
      (disc(p, 0.83, j ? brass : beacon, j === 0 ? 0 : 0).rotation.x = PI / 2),
        (p.children.at(-1).position.y = j)
    for (let j of [-1, 0, 1]) {
      const a = mesh(p, new T.CylinderGeometry(0.126, 0.18, 0.83, 10), brass, j * 0.36, 0.38, 0)
      a.rotation.z = -0.29 * j
    }
    const plume = light(p, 0xffc842, 1, 0, 0.9, 0, 0.79)
    let jet = mesh(
      p,
      new T.ConeGeometry(0.22, 1, 8),
      raw(i % 4 < 2 ? 0xffd849 : 0xff3e89, {
        transparent: true,
        opacity: 0.79,
        blending: T.AdditiveBlending,
      }),
    )
    jet.geometry.translate(0, 0.5, 0)
    jet.position.y = 0.83
    piers.push({ i, side, p, jet, plume })
  }
  const tails = []
  for (let i = 0; i < 17; i++) {
    const halo = light(root, 0x00efff, 0.79, 0, 0, 0, 0.5)
    tails.push(halo)
  }
  const left = asset(root, models, 'art-deco-skyscraper', 16, 0, 0, 0)
  return {
    root,
    pulse(col, ts, x) {
      wave = ts
      wash.color.set(col)
      wash.intensity = 170
      wash.position.set(x, 0, 2)
    },
    update(r, dt) {
      const t = r.time,
        z = distance(t)
      const q = (d) => ({
        x: (cx(z + d) - cx(z)) * 0.65 - r.shift,
        y: -2.27 + (cy(z + d) - cy(z)) * 0.57 - r.lift,
        z: 3.23 - d,
      })
      mechanics(r, z, q)
      wash.intensity *= Math.exp(-dt * 3.1)
      wash.position.z -= dt * 14
      for (const { i, side, p, plume, jet } of piers) {
        let d = (((i >> 1) * 7.2 - z + 864) % 43.2) - 5.8
        p.visible = d + z > 227
        if (!p.visible) continue
        let f = q(d)
        p.position.set(f.x + side * (4.97 + 0.28 * sin((d + z) * 0.16)), f.y - 0.85, f.z)
        let k = Math.max(
          clamp(1 - Math.abs((t - wave) * 1.62 - d / 25) * 2.2),
          clamp(1 - Math.abs(t - r.lastBlast - d / 16 - 0.36) * 1.3) * 1.72,
        )
        p.position.y += 0.84 * k
        plume.scale.set(1.4 + k * 2.3, 1 + k * 7.4, 1)
        plume.position.y = 0.99 + k * 1.5
        jet.scale.y = 0.13 + 4.16 * k
        jet.rotation.z = -side * 0.25
      }
      for (let [i, halo] of tails.entries()) {
        let a = (i + 1) / 17
        let loc = q(-a * 2.54)
        halo.position.set(
          (r.screenX + 0.07 * sin(t * 6 + a * 5)) * (1 - a * 0.1),
          -2.13 + r.screenY - 0.33 * a - r.vy * 0.16 * a,
          loc.z,
        )
        halo.material.opacity = r.started ? 0.53 * (1 - a) : 0
        halo.material.color.setHex(r.shield ? 0xff7b16 : 0x0ecfff)
        halo.scale.setScalar(1.03 - a * 0.63)
      }
      roads.forEach((road) => road(z, q, Math.min(4, r.lit)))
      skyline(z, q, r)
      let temp = q(29 - z)
      left.position.set(temp.x + 6, temp.y - 1, temp.z)
      left.visible = z < 34
      ribs.forEach((b, i) => {
        const d = ((i * 4.5 + 792 - z) % 49.5) - 5,
          f = q(d)
        let m = z + d
        b.visible = d > 1 && ((m > 67 && m < 90) || (m > 539 && m < 550))
        b.position.set(f.x, f.y, f.z)
        b.rotation.z = 0.24 * sin(m * 0.26)
      })
      for (let { p, a, b, beam, g } of targets) {
        let d = g.z - z
        p.visible = d < 39 && g.i >= r.gate
        if (!p.visible) continue
        let f = q(d),
          [x, y] = place(g, t, r.mirror)
        p.position.set(f.x, f.y, f.z)
        a.position.set(x, 0.69 + 0.077 * cos(g.i + 4 * t), 0)
        a.rotation.y = 0.21 * sin(3 * t + g.i)
        if (b) b.position.set(y, 0.689, 0)
        if (beam) {
          beam.position.set(x / 2, 1.83, 0)
          beam.scale.y = Math.hypot(1.85, x) * 0.5
          beam.rotation.z = Math.atan2(x, 1.85)
        }
      }
    },
  }
}
