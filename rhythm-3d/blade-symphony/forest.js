import * as T from 'three'
import { GLTFLoader } from '../rhythm-runtime/vendor/addons/loaders/GLTFLoader.js'
import { journey, elevation } from './journey.js'
import { cedar } from './blade.js'
const V = (...a) => new T.Vector3(...a)
const PI = Math.PI
export const clamp = (x) => Math.min(1, Math.max(x, 0))
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
let seed = 328
function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export async function forest(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(59, 1, 0.025, 120)
  scene.add(camera)
  const loader = new GLTFLoader(),
    textures = new T.TextureLoader()
  const [grove, stalk, gate, lights, sword, stone, norm, arm, wood, moon] = await Promise.all([
    ...['bamboo-grove-cluster', 'bamboo-stalk', 'japanese-village-gate', 'japanese-lantern', 'katana'].map(
      (n) => loader.loadAsync('assets/' + n + '.glb').then((g) => g.scene),
    ),
    ...['diff', 'nor_gl', 'arm', 'bamboo', 'moon'].map((n) => textures.loadAsync('assets/' + n + '.jpg')),
  ])
  for (const m of [stone, norm, arm]) {
    m.wrapS = m.wrapT = T.RepeatWrapping
    m.repeat.set(5, 24)
    m.anisotropy = 4
  }
  for (const m of [stone, wood, moon]) m.colorSpace = T.SRGBColorSpace
  scene.background = new T.Color(0x224962)
  scene.fog = new T.FogExp2(0x265e79, 0.061)
  const blue = new T.HemisphereLight(0xb0e9ff, 0x33495a, 1.01)
  const key = new T.DirectionalLight(0x8cdcff, 2.25)
  key.position.set(4, 9, -6)
  const fill = new T.DirectionalLight(0xffe1af, 1.06)
  fill.position.set(-3, 6, 4)
  scene.add(blue, key, fill)
  const slash = new T.PointLight(0xffd575, 0, 4)
  camera.add(slash)
  const floor = new T.Mesh(
    new T.PlaneGeometry(18, 92),
    new T.MeshStandardMaterial({
      map: stone,
      normalMap: norm,
      roughnessMap: arm,
      roughness: 0.58,
      metalness: 0.24,
      color: 0x527b91,
    }),
  )
  floor.material.normalScale.set(0.65, 0.65)
  floor.rotation.x = -PI / 2
  floor.position.z = -36
  scene.add(floor)
  const lampLights = []
  for (const side of [-1, 1]) {
    const light = new T.PointLight(0xff7527, 13, 5.6, 1.7)
    scene.add(light)
    lampLights.push(light)
  }
  // A moon at optical infinity and a pale fog bank behind the trees.
  const sky = new T.Mesh(
    new T.SphereGeometry(89, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 varying vec3 dir; void main(){
 vec3 n=normalize(dir);float d=length(n-normalize(vec3(.074,.274,-1.)));
 vec3 col=mix(vec3(.085,.24,.32),vec3(.004,.012,.053),smoothstep(.04,.53,n.y));
 col+=vec3(.43,.77,.78)*exp(-d*11.)+vec3(.18,.40,.6)*exp(-d*4.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  scene.add(sky)
  const lunar = new T.Mesh(
    new T.SphereGeometry(2.58, 48, 24),
    new T.MeshBasicMaterial({ map: moon, color: new T.Color(2.7, 3.1, 3.35), fog: false }),
  )
  lunar.rotation.y = 1.65
  scene.add(lunar)
  const matGlow = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { power: { value: 0.9 } },
    vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float power;void main(){float a=max(0.,1.-length(p)*2.);gl_FragColor=vec4(1.,.32,.055,a*a*a*power);}`,
  })
  const plane = new T.PlaneGeometry(1, 1)
  const glow = (parent, x, y, z, w, h, flat = false) => {
    let m = new T.Mesh(plane, matGlow)
    m.position.set(x, y, z)
    m.scale.set(w, h, 1)
    parent.add(m)
    if (flat) m.rotation.x = -PI / 2
    return m
  }
  const trees = new T.Group()
  scene.add(trees)
  const findMesh = (root) => root.getObjectByProperty('isMesh', true)
  const trunk = findMesh(grove)
  trunk.material.color.set(0x488079)
  trunk.material.side = T.FrontSide
  const obj = new T.Object3D()
  // Recycle groves in short blocks, so the GPU never draws the full forest.
  const blocks = []
  for (let b = -1; b < 11; b++) {
    const mesh = new T.InstancedMesh(trunk.geometry, trunk.material, 6)
    for (let i = 0; i < 6; i++) {
      let side = i % 2 ? 1 : -1,
        layer = Math.floor(i / 2)
      obj.position.set(side * (2.9 + layer * 2.2 + random() * 0.9), -0.18, b * -6 - random() * 5)
      obj.scale.setScalar(1 + random() * 0.45 + layer * 0.16)
      obj.rotation.set(0, random() * 6.28, -side * (random() - 0.37) * 0.18)
      obj.updateMatrix()
      mesh.setMatrixAt(i, obj.matrix)
    }
    trees.add(mesh)
    blocks.push([mesh, -6 * b])
  }
  const bush = findMesh(stalk)
  const border = new T.InstancedMesh(bush.geometry, bush.material.clone(), 38)
  border.material.color.set(0x538562)
  border.material.side = T.FrontSide
  for (let i = 0; i < 38; i++) {
    obj.position.set(
      (i % 2 ? 1 : -1) * (1.38 + random() * 0.85),
      -0.04,
      -Math.floor(i / 2) * 3.6 - random() * 2,
    )
    obj.scale.setScalar(0.35 + random() * 0.58)
    obj.rotation.set(0, random() * 6.28, (i % 2 ? -1 : 1) * 0.17)
    obj.updateMatrix()
    border.setMatrixAt(i, obj.matrix)
  }
  scene.add(border)
  const gates = [],
    lanterns = []
  gate.traverse((m) => {
    if (!m.isMesh) return
    m.material.color.set(0xc7b5ab)
    if (m.name.includes('paper')) m.material.emissive.set(0xff6512)
  })
  for (const z of [-16, -35, -59]) {
    const g = gate.clone()
    g.scale.setScalar(1.23)
    g.position.set(0, -0.11, z)
    scene.add(g)
    const doors = []
    g.traverse((m) => {
      if (m.name.includes('door_')) doors.push(m)
    })
    gates.push({ g, doors, z })
    for (const x of [-1.4, 1.4]) glow(g, x, 2.1, 0.65, 1.55, 1.65)
  }
  lights.traverse((m) => {
    if (m.isMesh && m.name.includes('lamp_')) {
      m.material.emissive.set(0xff5c10)
      m.material.emissiveMap = m.material.map
      m.material.emissiveIntensity = 3.2
    }
  })
  for (let i = 0; i < 10; i++) {
    let z = -5.65 - i * 6.2
    for (const side of [-1, 1]) {
      const l = lights.clone()
      l.position.set(side * 1.49, 0, z)
      l.scale.setScalar(1.28)
      l.rotation.y = -side * 0.62
      scene.add(l)
      for (const x of [-0.4, 0.4]) glow(l, x, 1.11, 0.18, 1.85, 1.8)
      glow(l, 0, 0.016, 0.1, 1.9, 3, true)
      lanterns.push(l)
    }
  }
  const rain = new T.BufferGeometry(),
    drops = new Float32Array(320 * 6)
  rain.setAttribute('position', new T.BufferAttribute(drops, 3))
  const drizzle = new T.LineSegments(
    rain,
    new T.LineBasicMaterial({ transparent: true, color: 0xacf5ff, opacity: 0.21, depthWrite: false }),
  )
  drizzle.frustumCulled = false
  scene.add(drizzle)
  const seeds = Array.from({ length: drops.length / 6 }, () => [
    random() * 12 - 6,
    random() * 9,
    random() * 15,
    random(),
  ])
  const stars = new T.BufferGeometry()
  stars.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 570 }, () => [random() * 9 - 4.5, random() * 4, -random() * 74]).flat(),
      3,
    ),
  )
  const dustMat = new T.PointsMaterial({
    color: 0xffdb76,
    size: 0.024,
    transparent: true,
    opacity: 0.87,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  dustMat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 diffuseColor.a*=1.-smoothstep(.2,.49,length(gl_PointCoord-.5));`,
    )
  }
  const dust = new T.Points(stars, dustMat)
  scene.add(dust)
  let w, h, span
  const landscape = await journey(
    loader,
    scene,
    lights,
    gate,
    grove,
    floor,
    glow,
    sky,
    lunar,
    blue,
    key,
    fill,
  )
  const cutting = cedar(bush, wood, scene, camera, findMesh(sword), slash)
  function resize() {
    w = innerWidth
    h = innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(1900000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    span = Math.min(1, w / h)
  }
  let rainTime = 0,
    last = 0
  function draw(t, seconds, rows, pulse, stroke, impact, state) {
    const z = -t * 2.56,
      a = 0.025 * Math.sin(t * 1.15)
    const pan = state.catching ? state.aim * 0.095 : 0
    camera.position.set(a + pan, 1.52 + elevation(t) + Math.sin(seconds * 2.8) * 0.013, z)
    rainTime += Math.min(0.05, seconds - last) * (1 - 0.94 * state.power)
    last = seconds
    camera.rotation.set(0.013 + impact * 0.006, 0, 0.0035 * Math.sin(t * 2.3))
    camera.fov = 59 - state.power * 5 + state.shock * 7
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    landscape(t, state, camera, rows, w, h)
    sky.position.copy(camera.position)
    lunar.position.copy(camera.position).add(V(3.22, 11.9, -43.5))
    for (const [m, loc] of blocks) m.visible = loc < z + 8 && loc > z - 24
    for (const { doors, g, z: gz } of gates) {
      g.visible = gz < z + 3 && gz > z - 30
      const open = 0.24 + 0.76 * smooth((8.4 - (z - gz)) / 5.6)
      for (const d of doors) d.rotation.y = (d.position.x < 0 ? 1 : -1) * open * 1.56
    }
    let closest = 1e4
    for (const l of lanterns) {
      const d = z - l.position.z
      l.visible = d > -0.7 && d < 20
      if (Math.abs(d - 3) < closest) {
        closest = Math.abs(d - 3)
        lampLights.forEach((p, i) => p.position.set((i ? 1 : -1) * 1.46, 1.26, l.position.z + 0.3))
      }
    }
    matGlow.uniforms.power.value = 0.64 + pulse * 0.23
    for (const l of lampLights) l.intensity = (12 + pulse * 3) * clamp(1 - closest * 0.28)
    dust.position.set(Math.sin(seconds * 0.41) * 0.55, 0.12 * Math.sin(seconds), 0)
    for (let i = 0; i < seeds.length; i++) {
      const [x, y, d, s] = seeds[i],
        v = 9 - ((y + rainTime * (6 + s * 4)) % 9)
      const k = i * 6
      const wind = Math.sign(x) * impact * clamp(1 - d / 7)
      drops[k] = x + v * 0.12 + wind * 0.6
      drops[k + 1] = v
      drops[k + 2] = z - d
      drops[k + 3] = drops[k] - 0.014 + wind * 0.25
      drops[k + 4] = v - 0.11 - s * 0.09
      drops[k + 5] = z - d
    }
    rain.attributes.position.needsUpdate = true
    drizzle.material.opacity =
      (0.19 + smooth((t - 13) / 3) * 0.25) * (1 - smooth((t - 33) / 5)) + 0.2 * state.power
    cutting.draw(rows, t, seconds, span, stroke, impact, w, h, state)
    renderer.render(scene, camera)
  }
  return { resize, draw, cut: cutting.cut, reset: cutting.reset }
}
