import * as band from './band.js'
import * as T from 'three'
import { GLTFLoader } from '../rhythm-runtime/vendor/addons/loaders/GLTFLoader.js'
import { HDRLoader } from '../rhythm-runtime/vendor/addons/loaders/HDRLoader.js'
import { MeshoptDecoder } from '../rhythm-runtime/vendor/addons/libs/meshopt_decoder.module.js'
import { score } from './music.js'
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, 1, 0.035, 68)
const mount = new T.Group(),
  vec = new T.Vector3(),
  aim = new T.Vector3()
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(v, b))
const cos = Math.cos,
  sin = Math.sin,
  pi = Math.PI
let render,
  horn,
  light,
  candles = [],
  fire,
  motes,
  burst,
  perch = 0,
  glitter,
  notes = [],
  flare = 0
const nWax = 212,
  nDust = 290
const dummy = new T.Object3D()
function resize() {
  const w = innerWidth,
    h = innerHeight
  render.setPixelRatio(Math.min(devicePixelRatio, 1.7, Math.sqrt(1100000 / (w * h))))
  render.setSize(w, h, false)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
}
function point(color, intensity, x, y, z, distance) {
  const p = new T.PointLight(color, intensity, distance)
  scene.add(p)
  p.position.set(x, y, z)
  return p
}
function dots(n) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('size', new T.BufferAttribute(new Float32Array(n), 1))
  g.setAttribute('tint', new T.BufferAttribute(new Float32Array(n * 3), 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { pixels: { value: 1 } },
    vertexShader: `attribute float size;attribute vec3 tint;varying vec3 glow; uniform float pixels;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(pixels*size/max(.01,-p.z),0.,230.);glow=tint;}`,
    fragmentShader: `varying vec3 glow;void main(){vec2 xy=gl_PointCoord-0.5;float r=dot(xy,xy);
 gl_FragColor=vec4(glow,exp(-17.*r)*.22+exp(-90.*r)*.44+exp(-590.*r)*.77);}`,
  })
  const pts = new T.Points(g, mat)
  pts.frustumCulled = false
  pts.renderOrder = 4
  scene.add(pts)
  const { position, size, tint } = g.attributes
  return {
    show(on) {
      pts.visible = on
    },
    put(i, x, y, z, s, r, g, b) {
      position.setXYZ(i, x, y, z)
      size.setX(i, s)
      tint.setXYZ(i, r, g, b)
    },
    draw() {
      mat.uniforms.pixels.value = render.domElement.height * 0.83
      position.needsUpdate = size.needsUpdate = tint.needsUpdate = true
    },
  }
}
function setupBrass(src) {
  src.traverse((m) => {
    if (m.isMesh) horn = m
  })
  const g = horn.geometry,
    p = g.attributes.position,
    alt = p.clone()
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (p.getZ(i) < -0.21) alt.setY(i, y - 0.78 * clamp((-y - 0.26) / 0.39))
  }
  g.morphAttributes.position = [alt]
  horn.updateMorphTargets()
  const m = horn.material
  m.color.set(0xffdc88)
  m.metalness = 0.91
  m.roughness = 0.205
  m.roughnessMap = m.metalnessMap = null
  m.envMapIntensity = 1.3
  m.fog = false
  horn.position.set(0, 0, 0)
  horn.scale.setScalar(0.6)
  horn.rotation.set(pi / 2, 0, 0)
  mount.add(horn)
  cam.add(mount)
}
function icon(rest) {
  const cvs = document.createElement('canvas')
  cvs.width = cvs.height = 256
  const c = cvs.getContext('2d')
  c.translate(128, 128)
  const aura = c.createRadialGradient(0, 0, 4, 0, 0, 120)
  aura.addColorStop(0, '#281208')
  aura.addColorStop(0.44, '#562508ce')
  aura.addColorStop(1, '#b6570000')
  c.fillStyle = aura
  c.fillRect(-128, -128, 256, 256)
  c.shadowColor = rest ? '#75dcff' : '#ff9d16'
  c.shadowBlur = 17
  const g = c.createLinearGradient(0, -54, 0, 60)
  g.addColorStop(0, '#ffffda')
  g.addColorStop(0.55, rest ? '#89faff' : '#ffc12c')
  g.addColorStop(1, '#fff3ae')
  c.fillStyle = g
  c.strokeStyle = '#fffada'
  c.lineWidth = 3
  if (rest) {
    for (let x of [-25, 8]) {
      c.fillRect(x, -32, 17, 64)
      c.strokeRect(x, -32, 17, 64)
    }
  } else {
    const path = new Path2D(
      'M-1 18 L-1 -60 C18 -42 66 -40 34 8 C38 -18 24 -21 9 -26 L9 29 C9 58 -48 65 -48 42 C-48 27 -24 13 -1 18 Z',
    )
    c.fill(path)
    c.stroke(path)
  }
  const tex = new T.CanvasTexture(cvs)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function flight() {
  const gold = icon(false),
    rest = icon(true)
  notes = score.map((n) => {
    const obj = new T.Sprite(
      new T.SpriteMaterial({
        map: n.key < 0 ? rest : gold,
        transparent: true,
        toneMapped: false,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    )
    obj.renderOrder = 6
    scene.add(obj)
    return obj
  })
}
export async function build(canvas) {
  render = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  render.toneMapping = T.ACESFilmicToneMapping
  render.toneMappingExposure = 1.04
  resize()
  window.addEventListener('resize', resize)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [hall, cloth, wax, brass, hdr] = await Promise.all([
    ...['ultra-light', 'curtains', 'candles', 'trombone'].map((x) =>
      loader.loadAsync('./assets/' + x + '.glb'),
    ),
    new HDRLoader().loadAsync('./assets/royal.hdr'),
  ])
  hdr.mapping = T.EquirectangularReflectionMapping
  scene.environment = hdr
  scene.environmentIntensity = 0.23
  scene.background = new T.Color(0x293e84)
  scene.fog = new T.FogExp2(0x422047, 0.043)
  scene.add(cam, hall.scene, cloth.scene)
  setupBrass(brass.scene)
  const sky = new T.HemisphereLight(0x91baff, 0xe58299, 0.75)
  scene.add(sky)
  const sun = new T.DirectionalLight(0xffe7bc, 1.3)
  sun.position.set(4, 9, -7)
  scene.add(sun)
  point(0xff8031, 130, -4, 3, 0, 10)
  point(0xff4a1d, 145, 5, 4, 1, 11)
  point(0x4684ff, 220, 1, 9, -1, 12)
  point(0xffb846, 260, 11, 3, 0, 11)
  light = point(0xffb665, 18, 0, 0, 0, 7)
  wax.scene.traverse((m) => {
    if (!m.isMesh) return
    const mat = m.material.name.toLowerCase().includes('flame')
      ? new T.MeshBasicMaterial({ color: 0xfff7a6 })
      : m.material
    const inst = new T.InstancedMesh(m.geometry, mat, nWax)
    inst.frustumCulled = false
    scene.add(inst)
    candles.push(inst)
  })
  fire = dots(nWax)
  motes = dots(nDust)
  burst = dots(50)
  glitter = dots(176)
  flight()
  await band.setup(scene, cam, loader, onStage, dots, icon, hall.scene, cloth.scene)
}
const fract = (v) => v - Math.floor(v)
const rand = (i) => fract(sin(i * 53.13 + 9) * 1997)
function chandelier(t, beat, pulse, lift) {
  for (let i = 0; i < nWax; i++) {
    const side = i % 2 ? 1 : -1,
      u = rand(i),
      a = i * 0.83 + t * 0.22
    const x = -8 + 20 * u,
      y = 0.45 + rand(i + 112) * 9.8 + 0.14 * sin(a) + lift * 0.19
    const z = side * (1.28 + 1.37 * rand(i + 215) + 0.18 * cos(a))
    const s = 0.088 + 0.118 * rand(i + 456)
    dummy.position.set(x, y, z)
    dummy.scale.setScalar(s)
    dummy.updateMatrix()
    for (const m of candles) m.setMatrixAt(i, dummy.matrix)
    const v = 0.84 + 0.15 * sin(t * 7 + i * 9) + pulse * 0.22
    fire.put(i, x, y + s * 0.91, z, 5.6 * s * v, 1.42 * v, 0.79 * v, 0.28 * v)
  }
  for (const m of candles) m.instanceMatrix.needsUpdate = true
  for (let i = 0; i < nDust; i++) {
    const x = -8 + rand(i + 29) * 19,
      y = fract(rand(i + 441) + t * 0.024) * 11,
      z = rand(i + 235) * 7 - 3.5 + 0.4 * sin(i + t * 0.5)
    const a = 0.6 + 0.35 * sin(i + 3 * t)
    motes.put(i, x, y, z, 0.085 * rand(i + 36) + 0.026, a, 0.78 * a, 0.42 * a)
  }
  fire.draw()
  motes.draw()
}
function onStage(x, y, d, v) {
  v.set((x - 0.5) * d * cam.aspect * 1.20172, (0.5 - y) * d * 1.20172, -d)
    .applyQuaternion(cam.quaternion)
    .add(cam.position)
}
let particles = null
export function strike(hit) {
  particles = { time: performance.now(), position: aim.clone(), ok: hit }
  if (hit) flare = 1
}
export function reset() {
  band.clear()
  perch = flare = 0
  particles = null
}
export function draw(r, dt) {
  const t = performance.now() / 1000,
    b = r.beat,
    pulse = r.playing ? Math.exp(-fract(b) * 5) : 0
  flare *= Math.exp(-dt * 6)
  mount.visible = b < 32
  burst.show(b < 32)
  glitter.show(b < 32)
  if (b >= 32) {
    light.intensity = 0
    for (const m of notes) m.visible = false
    band.draw(r, perch, pulse)
    chandelier(t, b, pulse, perch)
    render.render(scene, cam)
    return perch
  }
  // Forward motion follows the score. Only notes held in tune power the ascent.
  const height = Math.min(6.3, r.hits * 0.285)
  perch += (height - perch) * (1 - Math.exp(-dt * 1.8))
  const turn = clamp((b - 9.5) / 12)
  const swivel = pi * (turn * turn * (3 - 2 * turn))
  const x = -8.65 + 0.43 * b
  cam.position.set(x, 1.62 + perch + 0.027 * sin(t * 1.6), -0.25 + 0.26 * sin(b * 0.23))
  cam.rotation.order = 'YXZ'
  cam.rotation.set(
    0.13 - (0.38 * perch) / 6,
    -pi / 2 + swivel + 0.028 * cos(t * 0.24),
    0.004 * sin(t * 0.7),
  )
  light.position.set(x + 1.2 * cos(swivel), cam.position.y + 0.74, cam.position.z + 1.2 * sin(swivel))
  light.intensity = 12 + flare * 24
  const pitch = r.pitch - 2
  mount.rotation.order = 'YXZ'
  mount.rotation.set(
    0.06 + pitch * 0.073 + 0.012 * cos(t * 1.5) + 0.016 * flare,
    -0.13 + 0.02 * sin(t) - 0.036 * pitch,
    -1.86 + 0.04 * sin(t * 1.4) - 0.035 * pitch,
  )
  mount.scale.setScalar(Math.min(1.35, cam.aspect / 0.465))
  mount.position.set(
    -0.045 * mount.scale.x,
    (-0.43 + 0.018 * pitch + 0.009 * sin(t * 2) + 0.009 * pulse - Math.max(0, b - 31) * 0.37) *
      mount.scale.x,
    -1.02 * mount.scale.x,
  )
  horn.morphTargetInfluences[0] = clamp(1 - r.pitch / 4)
  chandelier(t, b, pulse, perch)
  for (let i = 0; i < notes.length; i++) {
    const n = score[i],
      obj = notes[i],
      delta = Math.max(0, n.start - b)
    obj.visible = (i === r.index || (i > r.index && delta < 2.58)) && r.index < score.length
    if (!obj.visible) continue
    const current = i === r.index
    const dist = 1 - 0.61 * sin(swivel)
    const depth = (2.05 + delta * 1.34) * dist
    const px = 0.43 + Math.min(0.52, delta * 0.207) / Math.max(1, cam.aspect / 0.55)
    const py = 0.404 - (n.key < 0 ? 0 : n.key - 2) * 0.074
    onStage(px, py, depth, obj.position)
    if (current) aim.copy(obj.position)
    obj.renderOrder = current ? 8 : 7
    const k = Math.min(1, cam.aspect / 0.45)
    obj.scale.setScalar(0.296 * k * dist * (1 + 0.12 * delta) * (current ? 1 + pulse * 0.09 : 1))
    obj.material.opacity = current ? 1 : clamp((2.58 - delta) * 1.35) * 0.86
  }
  for (let i = 0; i < 50; i++) {
    if (!particles) {
      burst.put(i, 0, 0, 0, 0, 0, 0, 0)
      continue
    }
    const { time, position, ok } = particles
    const age = (performance.now() - time) / 630,
      a = clamp(1 - age) ** 2
    const rad = 0.05 + 0.28 * (1 - a) * rand(i),
      angle = i * 2.4
    vec
      .set(cos(angle) * rad, sin(angle) * rad - 0.1 * age * age, rand(223 + i) * 0.26)
      .applyQuaternion(cam.quaternion)
      .add(position)
    burst.put(
      i,
      vec.x,
      vec.y,
      vec.z,
      0.037 + 0.08 * rand(21 + i),
      a * 1.6,
      ok ? a * 1.25 : a * 0.12,
      ok ? a * 0.49 : a * 0.1,
    )
  }
  burst.draw()
  // A pair of fountains on the stage flanks on each four-note streak.
  const celebration = r.combo >= 4 && r.playing ? clamp(1 - (b % 4) / 2.75) : 0
  for (let i = 0; i < 176; i++) {
    const life = fract(t * 0.77 + rand(i)),
      height = life * (2 - life) * rand(i + 512),
      side = i % 2 ? 1 : -1
    const radius = 0.42 + life * (rand(i + 141) - 0.3) * 0.4
    const depth = 1.35 + 1.24 * rand(i + 8)
    onStage(0.5 + side * radius, 0.86 - height * 0.81, depth, vec)
    const opacity = celebration * (1 - life) * 1.8
    glitter.put(
      i,
      vec.x,
      vec.y,
      vec.z,
      0.024 + rand(i) * 0.044,
      opacity,
      opacity * (0.4 + rand(i + 6) * 0.52),
      opacity * 0.36,
    )
  }
  glitter.draw()
  render.render(scene, cam)
  return perch
}
