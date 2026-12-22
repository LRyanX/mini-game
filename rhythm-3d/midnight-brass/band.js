import * as T from 'three'
import { project, harpWidth } from './concert.js'
const { sin, cos, PI } = Math
const clamp = (x) => Math.min(1, Math.max(x, 0))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const rand = (i) => Math.abs(sin(i * 572.135 + 8.63) * 34137.45) % 1
const names = [
  'djembe-drum',
  'snare-drum',
  'crash-cymbal-stand',
  'concert-harp',
  'violin',
  'cello',
  'trumpet',
]
const colors = [0xff9742, 0x58dbff, 0xffe192]
let fountains
const strings = []
// Repair the missing spans on the scanned harp. Attach the vibrating strands to the neck and soundboard.
function restring(instrument) {
  const profile = [
    [-0.38, 0.2],
    [-0.22, 0.18],
    [-0.12, 0.205],
    [-0.04, 0.251],
    [0.05, 0.357],
    [0.15, 0.503],
    [0.245, 0.614],
    [0.32, 0.683],
    [0.415, 0.705],
  ]
  instrument.traverse((m) => {
    if (!m.isMesh) return
    const v = m.geometry.attributes.position
    const faces = m.geometry.index.array
    const keep = []
    for (let i = 0; i < faces.length; i += 3) {
      const j = faces[i],
        z = v.getZ(j),
        y = v.getY(j)
      const k = profile.findIndex((h) => h[0] > z)
      if (k > 0) {
        const [l, low] = profile[k - 1],
          [hi, high] = profile[k]
        const top = low + ((high - low) * (z - l)) / (hi - l)
        if (y < top - 0.05 && y > -z * 1.05 - 0.26) continue
      }
      keep.push(faces[i], faces[i + 1], faces[i + 2])
    }
    m.geometry.setIndex(keep)
  })
  for (let j = 0; j < 21; j++) {
    const z = -0.347 + j * 0.0376
    const k = profile.findIndex((h) => h[0] > z)
    const [l, low] = profile[k - 1],
      [hi, high] = profile[k]
    const top = low + ((high - low) * (z - l)) / (hi - l) + 0.036,
      bottom = -z * 1.055 - 0.34
    const p = new T.BufferAttribute(new Float32Array(17 * 3), 3)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', p)
    const mat = new T.LineBasicMaterial({ color: 0xffd9a1, toneMapped: false, transparent: true })
    const obj = new T.Line(geo, mat)
    obj.frustumCulled = false
    instrument.add(obj)
    strings.push({ z, p, mat, top, bottom })
  }
}
let stage,
  cam,
  place,
  sky,
  light,
  shine,
  world,
  root,
  sparks,
  trails,
  flashes,
  curtain,
  halo,
  drum = [],
  harp,
  band = [],
  voices = [],
  hits = [],
  flying = [],
  stellar = []
const tmp = new T.Vector3()
export async function setup(scene, camera, loader, onStage, dots, icon, hall, cloth) {
  stage = scene
  cam = camera
  place = onStage
  world = hall
  curtain = cloth
  root = new T.Group()
  stage.add(root)
  const meshes = await Promise.all(names.map((name) => loader.loadAsync('./assets/' + name + '.glb')))
  sky = await new T.TextureLoader().loadAsync('./assets/night.jpg')
  sky.mapping = T.EquirectangularReflectionMapping
  sky.colorSpace = T.SRGBColorSpace
  function model(i, group = root) {
    const g = meshes[i].scene.clone()
    g.traverse((m) => {
      if (!m.isMesh) return
      m.material = m.material.clone()
      m.material.envMapIntensity = 0.77
      if (i === 4 || i === 5) m.material.color.set(0xad623e)
      if (i < 3) m.material.color.set(0xe8d2bd)
      m.material.fog = false
    })
    group.add(g)
    return g
  }
  for (let i = 0; i < 3; i++) {
    drum.push(model(i))
    let lamp = new T.PointLight(colors[i], 0, 3)
    root.add(lamp)
    voices.push(lamp)
  }
  harp = model(3)
  restring(harp)
  const note = icon(false)
  for (let i = 0; i < 4; i++) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: note,
        toneMapped: false,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    )
    sprite.renderOrder = 9
    root.add(sprite)
    flying.push(sprite)
  }
  light = new T.PointLight(0xffddb0, 1.2, 4)
  root.add(light)
  shine = new T.PointLight(0x839cff, 1, 7)
  root.add(shine)
  for (let i = 0; i < 3; i++) {
    const g = new T.Group()
    root.add(g)
    band.push(g)
    for (let j = 0; j < 5; j++) {
      const id = i === 0 ? (j % 2 ? 4 : 5) : i === 1 ? 6 : [2, 0, 0, 1, 1, 2, 2][j]
      const m = model(id, g)
      const row = Math.ceil(j / 2),
        s = j % 2 ? 1 : -1
      m.position.set(s * row * 0.47, row * 0.33, -row * 0.61)
      m.rotation.set(id === 6 ? -0.58 : id === 0 ? 0.36 : 0, id === 6 ? 2.66 : 0, s * row * -0.17)
      m.scale.setScalar(j === 0 ? 1 : id === 1 || id === 0 ? 0.42 : 0.7)
    }
  }
  for (let j = 0; j < 12; j++) stellar.push(model([4, 6, 5][j % 3]))
  sparks = dots(1024)
  trails = dots(380)
  flashes = dots(720)
  halo = dots(84)
  fountains = dots(960)
}
export function clear() {
  hits = []
  if (stage) {
    world.visible = curtain.visible = true
    root.visible = false
    stage.background = new T.Color(0x293e84)
    stage.fog.density = 0.043
    stage.fog.color.set(0x422047)
    for (const g of [sparks, trails, flashes, halo, fountains]) g.show(false)
  }
}
function put(m, x, y, d, scale, rx = 0, ry = 0, rz = 0) {
  place(x, y, d, m.position)
  m.quaternion.copy(cam.quaternion)
  m.rotateZ(rz)
  m.rotateY(ry)
  m.rotateX(rx)
  m.scale.setScalar(scale * d * 0.601)
}
export function fire(r, ok, lane) {
  hits.push({ at: r.beat, ok, lane, part: r.part, combo: r.combo })
  if (hits.length > 8) hits.shift()
}
function pin(set, i, x, y, d, s, r, g, b) {
  place(x, y, d, tmp)
  set.put(i, tmp.x, tmp.y, tmp.z, s * d, r, g, b)
}
function cascade(r, b, swell) {
  // Spherical star shells with ballistic falloff and coloured trails, behind the players.
  for (let i = 0; i < 1024; i++) {
    const set = i >> 8,
      j = i % 256 >> 2,
      t = (i % 4) * 0.025
    const cycle = (b - 96 - set * 1.2) / 4.8,
      seed = Math.floor(cycle) * 7 + set
    const a = clamp(cycle - Math.floor(cycle) - t)
    const u = rand(j + 13 * seed),
      p = rand(j + 90) * PI * 2,
      z = rand(j + 29) * 2 - 1
    const rad = (1 - (1 - a) ** 4) * Math.sqrt(1 - z * z) * (0.21 + 0.18 * u)
    const x = (set % 2 ? 0.84 : 0.16) + cos(p) * rad
    const y = 0.23 + 0.32 * rand(seed + 4) + a * a * 0.24 + sin(p) * rad * 0.54
    const energy = (1 - a) ** 1.65 * (i % 4 === 0 ? 1.4 : 0.53) * clamp((b - 96) / 3) * swell
    const cool = seed % 3 === 0,
      red = seed % 3 === 1
    pin(
      sparks,
      i,
      x,
      y,
      1.85 + z * 0.43,
      0.011 + 0.012 * u,
      energy * (cool ? 0.24 : 1.45),
      energy * (red ? 0.25 : 0.78),
      energy * (cool ? 1.5 : red ? 0.48 : 0.26),
    )
  }
  sparks.draw()
}
function impacts(r, b) {
  for (let i = 0; i < 720; i++) {
    const h = hits[hits.length - 1 - Math.floor(i / 180)]
    if (!h || b - h.at > 1.5) {
      flashes.put(i, 0, 0, 0, 0, 0, 0, 0)
      continue
    }
    const a = clamp((b - h.at) / 1.5),
      j = i % 180,
      angle = j * 2.4
    const [ox, oy] = h.part === 2 || h.lane === 4 ? [0.5, 0.52] : project(h.lane, h.part)
    const radius = (1 - (1 - a) ** 3) * (j < 82 ? 0.22 : 0.27 * rand(j))
    const x = ox + radius * cos(angle),
      y = oy + radius * sin(angle) * 0.47 - (j < 82 ? 0 : 0.26 * rand(j + 3) * a) + 0.06 * a * a
    const force = (1 - a) ** 2 * (h.ok ? 1.45 : 1)
    pin(
      flashes,
      i,
      x,
      y,
      0.78 + rand(j + 20) * 0.16,
      0.013 + 0.024 * rand(j + 20),
      force,
      h.ok ? force * 0.8 : force * 0.08,
      h.ok ? force * 0.36 : force * 0.05,
    )
  }
  flashes.draw()
}
function orchestra(r, b, pulse, inout) {
  const l = r.lit,
    all = l === 4
  for (let k = 0; k < 3; k++) {
    const g = band[k],
      active = all || l === k,
      call = r.next?.lane === k,
      boom = active ? pulse : 0
    const [x, y] = project(k, 3)
    const a = k === 0 ? -1 : 1
    put(
      g,
      x + (k < 2 ? a : -0.28) * 0.44 * (1 - inout),
      y + 0.008 * sin(b * 2 + k) + 0.025 - 0.025 * boom,
      1.23 + 0.055 * cos(0.7 * b + k) + (k === 2 ? 0.28 : 0),
      (0.188 + boom * 0.018) * Math.min(1, cam.aspect / 0.46),
      -0.13,
      -a * 0.19,
      k === 2 ? 0 : a * 0.21,
    )
    for (const [j, m] of g.children.entries()) {
      m.position.y = Math.ceil(j / 2) * 0.33 + 0.16 * sin(PI * b - j * 0.52) * (active ? 1 : 0.25)
      m.rotation.z =
        (j % 2 ? 1 : -1) * Math.ceil(j / 2) * -0.17 + sin(b * PI + j * 0.4) * (active ? 0.24 : 0.067)
      m.position.z = -Math.ceil(j / 2) * 0.61 + (active ? 0.35 : 0.06) * sin(b * PI - j * 0.5)
    }
    const p = voices[k]
    place(x, y - 0.055, k === 2 ? 1.21 : 0.9, p.position)
    p.intensity = active ? 0.45 + 0.27 * pulse : call ? 0.15 : 0.02
  }
}
export function draw(r, perch, pulse) {
  const b = r.beat,
    part = r.part,
    n = r.next,
    delta = n ? n.beat - b : 10
  const q = Math.min(1, cam.aspect / 0.465)
  root.visible = true
  for (const g of [sparks, trails, flashes, halo, fountains]) g.show(true)
  const up = ease((b - 61) / 6) - ease((b - 93) / 6) + ease((b - 134) / 6)
  const turn = ease((b - 68) / 23)
  const reveal = ease((b - 32) / 2)
  const x = 5.11 - 0.28 * (Math.min(64, b) - 32) + 0.119 * Math.max(0, b - 96)
  cam.position.set(
    x,
    (1.62 + perch) * (1 - reveal) + (3.65 + sin(b * 0.17)) * reveal + up * 15,
    0.2 * sin(b * 0.18),
  )
  cam.rotation.set(
    -0.265 * (1 - reveal) + 0.105 * reveal + 0.16 * up,
    PI / 2 - turn * PI + 0.09 * sin(b * 0.19),
    0.019 * sin(b * 0.51),
    'YXZ',
  )
  world.visible = curtain.visible = up < 0.91
  stage.background = sky
  stage.backgroundRotation.y = 0.43 + turn * PI
  stage.backgroundRotation.x = -0.13 * up
  stage.fog.density = 0.043 + 0.03 * up
  stage.fog.color.set(part === 1 ? 0x122555 : part === 2 ? 0x554196 : 0x742553)
  const wind = ease((b - 95) / 3)
  place(0.35, 0.295, 0.45, light.position)
  light.intensity = part === 2 ? 0.78 : part === 3 ? 0.28 : 0.64
  place(0.78, 0.38, 2.3, shine.position)
  shine.intensity = part === 3 ? 1 + pulse : 3 + pulse * 1.3
  for (let i = 0; i < 3; i++) {
    const m = drum[i]
    m.visible = part === 1
    band[i].visible = part === 3
    if (part !== 1) continue
    const [x, y] = project(i, 1)
    const h = hits.findLast((a) => a.lane === i),
      recoil = h ? Math.exp(-9 * (b - h.at)) : 0
    const d = i === 2 ? 1.57 : 1.18
    const size = [0.266, 0.203, 0.28][i] * q
    put(
      m,
      x,
      y + size * (i === 2 ? 0.38 : 0.3) + 0.022 * recoil + 0.5 * (1 - reveal),
      d,
      size,
      i === 2 ? 0.4 : 0.7 + recoil * 0.15,
      0.1 * sin(b * 0.5),
      i === 2 ? recoil * 0.25 : 0,
    )
    const p = voices[i]
    place(x, y - 0.03, d - 0.37, p.position)
    p.intensity = (n?.lane === i ? 0.24 * clamp(2 - delta) : 0.035) + 1.5 * recoil
  }
  const active = part === 1 ? r.queue : []
  for (let i = 0; i < flying.length; i++) {
    const m = flying[i],
      note = active[i]
    m.visible = !!note
    if (!note) continue
    const [x, y] = project(note.lane, 1),
      a = clamp((note.beat - b) / 1.7)
    put(
      m,
      x + (0.5 - x) * a * 0.74,
      y - (note.lane === 2 ? 0.16 : 0.34) * a,
      1.01 + 1.6 * a,
      (0.25 - 0.13 * a) * q,
    )
    m.material.opacity = clamp((1 - a) * 5)
  }
  harp.visible = part === 2
  if (part === 2) {
    strings.forEach(({ z, p, mat, top, bottom }, j) => {
      const age = b - r.plucks[Math.floor(j / 3)]
      const gain = clamp(1 - age * 1.68)
      mat.color.set(gain > 0.19 ? 0xfffdf4 : j % 3 ? 0xffcc71 : 0x91e8ff)
      mat.opacity = 0.78 + 0.22 * gain
      for (let k = 0; k < 17; k++) {
        const u = k / 16
        p.setXYZ(k, -0.018, bottom + u * (top - bottom), z + gain * 0.019 * sin(PI * u) * sin(age * 59))
      }
      p.needsUpdate = true
    })
    const lift = ease((b - 64) / 1.65) * ease((96 - b) / 1.48)
    put(
      harp,
      0.5,
      0.523,
      1.37,
      0.593 * q * lift,
      0.025,
      PI / 2 + 0.115 * sin(b * 0.55),
      0.026 * cos(b * 0.95),
    )
    for (let i = 0; i < 3; i++) {
      const p = voices[i]
      place(0.25 + 0.25 * i, 0.413, 0.95, p.position)
      p.intensity = 0.19 + (0.15 + 0.72 * r.strum) * (0.5 + 0.5 * sin(b * 4 + i))
    }
  }
  if (part === 3) orchestra(r, b, pulse, wind)
  const big = part === 3 ? (r.lit === 4 ? 2.2 : r.lit >= 0 ? 1.38 : 0.27) : 0
  for (let j = 0; j < stellar.length; j++) {
    const m = stellar[j]
    m.visible = part === 2 && up > 0.21 && j % 2 === 0
    if (!m.visible) continue
    const a = b * 0.235 + (j * PI) / 6
    put(
      m,
      0.5 + cos(a) * 0.57,
      0.49 + sin(a) * 0.26,
      2.86 + 0.8 * sin(a),
      (0.072 + 0.023 * cos(a)) * q * clamp(up + wind),
      0.15 * sin(b),
      a * 0.54,
      0.62 * cos(a),
    )
  }
  // The bright end of a ribbon follows the hand. Coloured tails bend toward the live section.
  const beam = part === 3 && r.held && r.playing
  for (let j = 0; j < 380; j++) {
    const u = (j % 95) / 95,
      k = Math.floor(j / 95),
      a = b * 0.74 + u * 6 + k * 1.6
    let x = u,
      y = 0.42 + 0.28 * sin(a * 0.63) + k * 0.027,
      d = 2.3 + 0.55 * cos(a),
      s = 0.013
    let gain = part === 2 ? 0.58 : 0.07
    if (beam) {
      const lane = r.lit === 4 ? k % 3 : r.lane
      const [tx, ty] = project(Math.max(0, lane), 3)
      x = 0.5 + (tx - 0.5) * u + 0.045 * sin(a * 2) * (1 - u)
      y = 0.92 + (ty - 0.92) * u - 0.055 * sin(u * PI)
      d = 0.6 + 0.26 * u
      s = 0.02
      gain = (0.41 + 0.72 * u) * (r.lit >= 0 ? 1 : 0.32)
    } else if (part === 3) {
      x = 0.5 + 0.48 * cos(a)
      y = 0.47 + 0.25 * sin(a)
      gain = 0.43 * big
    }
    pin(trails, j, x, y, d, s, gain * (k % 2 ? 0.47 : 1.23), gain * 0.64, gain * (k % 2 ? 1.5 : 0.22))
  }
  trails.draw()
  for (let i = 0; i < 84; i++) {
    const k = i % 7,
      u = Math.floor(i / 7) / 11
    const v = part === 2 ? clamp(1 - (b - r.plucks[k]) * 3) : 0
    pin(
      halo,
      i,
      0.5 + ((k - 3) * harpWidth()) / innerWidth / 8,
      0.47 + u * 0.21,
      0.97,
      0.035,
      v * 1.8,
      v * 1.37,
      v * 0.45,
    )
  }
  halo.draw()
  impacts(r, b)
  if (part === 3) cascade(r, b, big)
  const volume =
    part === 3 ? (b > 139 ? 1 : clamp((b - 98) / 24)) * big : part === 1 ? ease((b - 33) / 24) * pulse : 0
  fountains.show(volume > 0)
  if (volume > 0) {
    // Symmetric banks of coloured pyrotechnics crest on the downbeats.
    for (let i = 0; i < 960; i++) {
      const side = i % 2 === 0 ? -1 : 1,
        u = rand(i + 3),
        t = (b * 0.41 + rand(i + 99)) % 1
      const d = 0.92 + u * 1.2
      const f = (1 - t) * volume * (0.6 + 0.4 * sin(i))
      const x = 0.5 + side * (0.435 + 0.088 * rand(i * 4) - t * (u * 0.234 - 0.06))
      const y = 0.984 - t * (1 - t) * (0.96 + u * 0.86 + 0.35 * pulse)
      pin(fountains, i, x, y, d, 0.009 + u * 0.018, f * 1.3, f * (0.25 + u * 0.59), f * 0.21)
    }
    fountains.draw()
  }
}
