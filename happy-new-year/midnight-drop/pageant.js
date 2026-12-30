import * as T from 'three'
import { obj, mesh } from './tower.js'
import { asset } from './festival.js'
import { light } from './city.js'
import { clamp, TAU, laneWidth } from './game.mjs'

const { sin, cos, PI } = Math
const metal = (color, emissive = 0) =>
  new T.MeshStandardMaterial({ color, emissive, metalness: 0.78, roughness: 0.21, envMapIntensity: 2.1 })
const neon = (color) => new T.MeshBasicMaterial({ color, toneMapped: false })
const gilt = metal(0xffba44, 0x5e2102),
  red = metal(0xdd1034, 0x740421),
  navy = metal(0x20173d),
  ivory = neon(0xffefcb),
  amber = neon(0xffb125),
  ruby = neon(0xff2141)
export const colors = [0xff3686, 0xffbd2d, 0x39eaff],
  symbols = ['♥', '★', '✦'],
  shapes = ['heart', 'star', 'diamond']
const ring = (p, r, t, m, x, y, z) => mesh(p, new T.TorusGeometry(r, t, 7, 56), m, x, y, z)
const bands = (p, r, y, m, t = 0.023) => (ring(p, r, t, m, 0, y, 0).rotation.x = Math.PI / 2)
const drum = (p, r, h, y, m) => mesh(p, new T.CylinderGeometry(r, r, h, 32), m, 0, y, 0)
const block = (p, x, y, z, w, h, d, m) => mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z)
function bulbs(p, n, r, start = 0, end = TAU, m = ivory) {
  const s = new T.InstancedMesh(new T.SphereGeometry(0.045, 6, 4), m, n)
  const matrix = new T.Matrix4()
  for (let j = 0; j < n; j++) {
    const a = start + ((end - start) * j) / n
    s.setMatrixAt(j, matrix.makeTranslation(r * cos(a), r * sin(a), 0))
  }
  p.add(s)
  return s
}
const labels = new Map()
function marquee(p, word, x, y, z, w, h, color = '#ffe291') {
  let key = word + color
  if (!labels.has(key)) {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 256
    const pen = c.getContext('2d')
    pen.font = '800 211px Marquee'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.shadowColor = '#ff8b03'
    pen.shadowBlur = 18
    pen.fillStyle = color
    pen.fillText(word, 256, 135, 470)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    labels.set(
      key,
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
    )
  }
  return mesh(p, new T.PlaneGeometry(w, h), labels.get(key), x, y, z)
}
export function pin(p, i, r) {
  const shape = new T.Shape()
  for (let n = 0; n < 80; n++) {
    const a = (TAU * n) / 80
    let x, y
    if (i === 0) {
      x = sin(a) ** 3
      y = (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2) / 16
    } else {
      const count = i === 1 ? 10 : 8
      const j = Math.floor(n / (80 / count)),
        angle = (j * TAU) / count,
        rad = j % 2 ? (i === 1 ? 0.5 : 0.36) : 1
      x = sin(angle) * rad
      y = cos(angle) * rad
    }
    shape[n ? 'lineTo' : 'moveTo'](x * r, y * r)
  }
  shape.closePath()
  return mesh(
    p,
    new T.ExtrudeGeometry(shape, {
      depth: 0.035,
      bevelThickness: 0.027,
      bevelSize: 0.018,
      bevelSegments: 2,
    }),
    [neon(colors[i]), gilt],
  )
}
export function wishGate(p, i) {
  const crown = obj(p, 0, 2.8, 0)
  ring(crown, 0.68, 0.085, gilt, 0, 0, 0)
  drumFace(crown, 0.645)
  bulbs(crown, 22, 0.64).position.z = 0.12
  marquee(crown, '2027'[i], 0, 0, 0.19, 2.32, 1.28)
  for (let j = 0; j < 3; j++) {
    const b = obj(p, (j - 1) * laneWidth, 0.83, 0)
    ring(b, 0.58, 0.054, gilt, 0, 0, 0)
    ring(b, 0.54, 0.029, neon(colors[j]), 0, 0, 0.059)
    bulbs(b, 14, 0.595).position.z = 0.055
    pin(b, j, 0.345)
    light(b, colors[j], 1.95, 0, 0.04, -0.08, 0.92)
  }
}
function drumFace(p, r) {
  mesh(p, new T.CircleGeometry(r, 56), navy, 0, 0, 0.034)
}
export function holidayProps(root, models) {
  const prototype = obj(root)
  prototype.visible = false
  const fireworks = obj(prototype)
  drum(fireworks, 0.6, 0.36, 0.18, navy)
  bands(fireworks, 0.58, 0.36, amber, 0.042)
  bands(fireworks, 0.59, 0.04, ruby)
  for (const j of [-1, 1, 0]) {
    const rocket = obj(fireworks, j * 0.35, 0.31, -0.19 * Math.abs(j))
    rocket.name = 'shell'
    const flame = light(rocket, 0xffcb48, 1.06, 0, -0.22, 0, 0.9)
    flame.name = 'flame'
    rocket.rotation.z = -j * 0.14
    rocket.scale.setScalar(j ? 0.64 : 1)
    drum(rocket, 0.276, 1.53, 1.08, red)
    for (let h of [0.37, 0.48, 1.59, 1.79]) bands(rocket, 0.28, h, gilt, 0.045)
    mesh(rocket, new T.ConeGeometry(0.405, 0.79, 32), red, 0, 2.215, 0)
    bands(rocket, 0.398, 1.83, ivory, 0.024)
    mesh(rocket, new T.SphereGeometry(0.06, 8, 5), amber, 0, 2.61, 0)
    for (let k = 0; k < 3; k++)
      block(rocket, 0, 0.7 + 0.147 * k, 0.273, 0.49, 0.066, 0.032, k === 1 ? ivory : amber).rotation.z =
        0.36
    drum(rocket, 0.09, 0.35, 0.17, gilt)
  }
  marquee(fireworks, '2027', 0, 1.61, 0.293, 0.57, 0.34, '#fffdd6').name = 'year'
  light(fireworks, 0xff123c, 1.54, 0, 0.47, 0.33, 0.96)
  const cluster = obj(prototype)
  for (let j of [1, -1, 0]) {
    const balloon = asset(
      cluster,
      models,
      'balloon',
      j ? 1.4 : 1.6,
      0.34 * j,
      j ? 1.84 : 2.14,
      -0.09 * Math.abs(j),
      'y',
    )
    balloon.rotation.z = -j * 0.26
    const foil = metal(j === 1 ? 0xffaf2c : j === 0 ? 0xe72e77 : 0x985aff, j === 1 ? 0x642304 : 0x540329)
    balloon.traverse((n) => {
      if (n.isMesh) n.material = foil
    })
    block(cluster, 0.092 * j, 1.12, 0, 0.012, 0.74, 0.014, gilt).rotation.z = -j * 0.31
  }
  const badge = obj(cluster, 0, 1.07, 0.32)
  drumFace(badge, 0.41)
  ring(badge, 0.42, 0.037, gilt, 0, 0, 0.05)
  for (let j = 0; j < 2; j++)
    for (let s of [-1, 1])
      block(badge, s * 0.1, -0.105 + 0.18 * j, 0.09, 0.27, 0.066, 0.05, ivory).rotation.z = s * 0.61
  light(badge, 0xff3694, 1.2, 0, 0.14, 0.13, 0.5)
  const jets = []
  function fountain(parent, x, y, w) {
    const b = obj(parent, x, y, 0)
    const n = Math.round(w / 0.47)
    block(b, 0, 0.14, 0, w, 0.28, 0.34, red)
    block(b, 0, 0.27, 0.17, w, 0.055, 0.04, amber)
    for (let j = 0; j < n; j++) {
      const u = obj(b, w * ((j + 0.5) / n - 0.5), 0, 0)
      drum(u, 0.114, 0.24, 0.257, gilt)
      bands(u, 0.109, 0.39, ivory)
      light(u, 0xff8221, 0.64, 0, 0.48, 0.025, 0.94)
    }
    const v = []
    for (let j = 0; j < 36 * n; j++)
      v.push(w * (((j % n) + 0.5) / n - 0.5), Math.random(), Math.random())
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time: { value: 0 } },
      vertexShader: `
    uniform float time;varying float life;
    void main(){
      float q=fract(position.y+time*(1.74+position.z));
      life=1.-q*q;
      vec3 p=vec3(position.x+q*(position.z-.5)*.51,.35+q*(.35+position.y*.36),.08*sin(31.*position.z));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(60./(-mv.z),1.5,6.)*life;
    }`,
      fragmentShader: `varying float life;void main(){gl_FragColor=vec4(1.,.32+.6*life,.08+life*.36,life);}`,
    })
    b.add(new T.Points(geo, mat))
    jets.push(mat)
    for (let s of [-1, 1])
      block(b, 0.106 * s, 0.19, 0.225, 0.26, 0.075, 0.05, ivory).rotation.z = s * 0.57
  }
  const balloons = [],
    tubes = []
  return {
    add(p, x, w, type, g) {
      const family = type === 'X' ? fireworks : cluster
      const clone = family.clone()
      p.add(clone)
      clone.position.x = x
      clone.scale.x = w / 1.29
      ;(type === 'X' ? tubes : balloons).push({ clone, g, x })
    },
    fountain,
    tick(r) {
      const t = r.time
      for (const m of jets) m.uniforms.time.value = t
      for (const { clone, g, x } of balloons) {
        if (!clone.parent.visible) continue
        const lift = r.failedAt === g.i ? 0 : clamp((t - g.at) * 2.4)
        clone.position.y = 0.065 * sin(4 * t + g.i + x) + lift * lift * 5.7
        clone.position.x = x + (x || 0.2) * lift * 0.5
        clone.children.at(-1).visible = lift === 0
        clone.visible = !(r.failedAt === g.i && t >= g.at)
        clone.rotation.z = 0.063 * sin(3 * t + g.i + x)
      }
      for (const { clone, g } of tubes) {
        if (!clone.parent.visible) continue
        const a = clamp((t - g.at) * 3.2)
        clone.visible = !(r.failedAt === g.i && t >= g.at)
        clone.position.y = 0.026 * sin(46 * t) * clamp(1.25 + t - g.at)
        for (const shell of clone.children) {
          if (shell.name === 'year') shell.visible = !a
          if (shell.name !== 'shell') continue
          shell.position.y = 0.31 + 6.6 * a * a
          const flame = shell.children[0]
          flame.visible = a > 0
          flame.scale.y = 2 + 3 * a
        }
      }
    },
  }
}
export function dial(parent) {
  const b = obj(parent)
  drumFace(b, 1.06)
  for (const rad of [1.18, 1.05, 0.88])
    ring(b, rad, rad > 1.1 ? 0.084 : 0.022, rad > 1.1 ? gilt : amber, 0, 0, 0.04)
  bulbs(b, 48, 1.13).position.z = 0.11
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    block(b, 0.79 * sin(a), 0.79 * cos(a), 0.1, 0.046, j % 3 ? 0.11 : 0.16, 0.046, ivory).rotation.z = -a
  }
  const arm = obj(b)
  block(arm, 0, 0.38, 0.14, 0.043, 0.79, 0.052, amber)
  block(b, 0, 0.255, 0.12, 0.073, 0.59, 0.045, ivory)
  mesh(b, new T.SphereGeometry(0.082, 8, 5), gilt, 0, 0, 0.17)
  return { b, arm }
}
export function grandEntry(root) {
  const arch = obj(root)
  const clock = dial(arch)
  clock.b.position.y = 3.28
  clock.b.scale.setScalar(0.72)
  for (let s of [-1, 1]) {
    const col = obj(arch, s * 2.4, 0, 0)
    for (const x of [-0.11, 0.11]) block(col, x, 1.55, 0, 0.09, 3.1, 0.095, gilt)
    block(col, 0, 1.55, 0, 0.04, 3.1, 0.055, ivory)
    for (let i = 0; i < 5; i++)
      mesh(col, new T.OctahedronGeometry(0.114), i % 2 ? amber : ivory, 0, 0.43 + i * 0.52, 0.14)
    for (let i = 0; i < 3; i++) {
      const beam = obj(arch, 1.33 * s, 3.1 + i * 0.19, -0.1)
      beam.rotation.z = s * (0.11 + 0.13 * i)
      block(beam, 0, 0, 0, 2.33, 0.105, 0.14, gilt)
      block(beam, 0, 0.04, 0.08, 2.33, 0.029, 0.03, amber)
    }
    light(col, 0xffaa25, 2.25, 0, 3, 0.2, 0.8)
  }
  return (r, z, q) => {
    arch.visible = z < 10.2
    const f = q(10.2 - z)
    arch.position.set(f.x, f.y, f.z)
    clock.arm.rotation.z = ((70 - r.time) / 60) * TAU
  }
}

// A single camera carries the actual player mesh from the avenue to the drop mast.
export function ceremony(scene) {
  const stage = obj(scene, 0, -2.24, 0.2)
  const clock = dial(stage)
  clock.b.scale.setScalar(2.05)
  clock.b.position.set(0, 2.76, -3.1)
  drum(stage, 1.14, 0.57, 0, navy)
  for (const y of [-0.24, 0.01, 0.29]) bands(stage, 1.13, y, y === 0.01 ? gilt : amber, 0.038)
  drum(stage, 0.72, 0.21, 0.36, gilt)
  bands(stage, 0.73, 0.47, ivory)
  const jewels = colors.map((c, i) => {
    const mark = pin(stage, i, 0.133)
    mark.position.set((i - 1) * 0.47, 0.04, 1.16)
    return mark
  })
  const mast = obj(stage, 0, 0.27, -0.48)
  drum(mast, 0.064, 4.51, 2.19, gilt)
  for (const s of [-1, 1]) block(mast, 0.073 * s, 2.21, 0, 0.021, 4.41, 0.02, ivory)
  const dots = []
  for (let i = 0; i < 10; i++) {
    const a = ring(mast, 0.16, 0.033, ivory, 0, 0.43 * i + 0.27, 0)
    a.rotation.x = PI / 2
    dots.push(a)
  }
  const searchlights = []
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const b = obj(stage, s * 1.04, -0.07, -1.1)
      const cone = new T.ConeGeometry(0.53, 11, 20, 1, true)
      cone.translate(0, -5.5, 0)
      cone.rotateX(PI)
      mesh(
        b,
        cone,
        new T.MeshBasicMaterial({
          color: j === 1 ? 0x80eaff : 0xffbb56,
          transparent: true,
          opacity: 0.115,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      )
      searchlights.push([b, s, j])
    }
  return (r, hero, now) => {
    stage.visible = r.time >= 66 && r.showTime < 1.34
    if (!stage.visible) return
    const progress = clamp((r.time - 66) / 1.12),
      up = progress * progress * (3 - 2 * progress)
    const start = r.releaseAt ?? 69.29
    const fall = clamp((r.time - start) / Math.max(0.001, 70 - start))
    const travel = fall * fall * (1.72 - 0.72 * fall)
    const end = clamp(r.showTime / 1.34)
    stage.position.y = -2.24 - (1 - up) * 5.8 - 9 * end * end
    stage.rotation.y = 0.12 * sin(2 * now) * (1 - up)
    clock.arm.rotation.z = (70 - r.time) * 0.38
    for (const [b, s, j] of searchlights)
      b.rotation.z = s * (0.31 + j * 0.27 + 0.17 * sin(j * 2.5 + now * 1.94))
    for (const [i, d] of dots.entries()) d.material = i / 10 < 1 - travel ? ivory : amber
    hero.position.lerp(new T.Vector3(0, 1.81 - travel * 3.05, 0.2), up)
    hero.scale.setScalar(0.86 + up * 0.53)
    hero.visible = r.showTime < 0.14
    for (let i = 0; i < 3; i++) jewels[i].rotation.z = now * 0.53
  }
}
