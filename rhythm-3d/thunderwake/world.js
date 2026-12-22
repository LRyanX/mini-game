import { spectacle } from './spectacle.js'
import { flight, height, fade, storm } from './voyage.js'
import * as T from 'three'
import { GLTFLoader } from '../rhythm-runtime/vendor/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from '../rhythm-runtime/vendor/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from '../rhythm-runtime/vendor/addons/libs/meshopt_decoder.module.js'
import { mergeGeometries } from '../rhythm-runtime/vendor/addons/utils/BufferGeometryUtils.js'
import { beat, clamp, bend, gates } from './race.js'
import { wave, ocean } from './ocean.js'
const { sin, cos, PI } = Math
let seed = 1515
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const V = () => new T.Vector3()
const tex = new T.TextureLoader()
async function texture(f, color = true) {
  const t = await tex.loadAsync('assets/' + f + '.jpg')
  if (color) t.colorSpace = T.SRGBColorSpace
  return t
}
async function cliff(i) {
  const name = typeof i === 'string' ? i : 'cliff' + i
  const id = typeof i === 'string' ? 1 : i
  const [b, map, normalMap] = await Promise.all([
    fetch('assets/' + name + '.bin').then((r) => r.arrayBuffer()),
    texture('rock' + id),
    texture('normal' + id, false),
  ])
  const n = new Uint32Array(b, 0, 1)[0],
    geo = new T.BufferGeometry(),
    data = new T.InterleavedBuffer(new Float32Array(b, 4, n * 8), 8)
  geo.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  geo.setAttribute('uv', new T.InterleavedBufferAttribute(data, 2, 3))
  geo.setAttribute('normal', new T.InterleavedBufferAttribute(data, 3, 5))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(b, 4 + n * 32), 1))
  geo.computeVertexNormals()
  map.wrapS = map.wrapT = normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map, normalMap, roughness: 0.78, side: T.DoubleSide, color: 0xaca29b }),
  )
}
function rower(g) {
  const mixer = new T.AnimationMixer(g.scene)
  const a = mixer.clipAction(g.animations[0])
  a.play()
  mixer.update(0)
  g.scene.updateMatrixWorld(true)
  const parts = []
  let mat
  g.scene.traverse((m) => {
    if (!m.isMesh || !/Barbarian_(Arm|Body|Head|Hat)/.test(m.name)) return
    let geo = m.geometry.clone(),
      p = geo.attributes.position,
      v = V()
    if (m.isSkinnedMesh)
      for (let i = 0; i < p.count; i++) {
        m.applyBoneTransform(i, v.fromBufferAttribute(p, i))
        p.setXYZ(i, v.x, v.y, v.z)
      }
    geo.applyMatrix4(m.matrixWorld)
    geo.computeVertexNormals()
    for (let att in geo.attributes)
      if (!['normal', 'uv', 'position'].includes(att)) geo.deleteAttribute(att)
    parts.push(geo.toNonIndexed())
    mat = m.material
  })
  const geo = mergeGeometries(parts)
  geo.computeBoundingBox()
  geo.translate(0, -geo.boundingBox.min.y, 0)
  const s = 1.57 / geo.boundingBox.max.y
  geo.scale(s, s, s)
  mat = mat.clone()
  mat.color.set(0xcf967e)
  return new T.InstancedMesh(geo, mat, 32)
}
function vessel(hull, index, crew) {
  const root = new T.Group(),
    player = index === 0
  root.scale.setScalar(player ? 1 : 0.78)
  const boat = hull.clone(true)
  root.add(boat)
  boat.getObjectByName('sail_furled').visible = false
  if (player) {
    boat.getObjectByName('sail_set').visible = false
    // Lower the mast and stow the sail so the channel remains visible.
    for (const name of ['body', 'fittings']) {
      const m = boat.getObjectByName(name)
      m.userData.raised = m.geometry
      m.geometry = m.geometry.clone()
      m.userData.stowed = m.geometry
      const p = m.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) * m.scale.y + m.position.y
        if (y > 2.3 && Math.abs(p.getZ(i) * m.scale.z) < 8.3) p.setY(i, (2.3 - m.position.y) / m.scale.y)
      }
    }
  } else {
    const sail = boat.getObjectByName('sail_set')
    sail.traverse((m) => {
      if (m.material) {
        m.material = m.material.clone()
        m.material.color.set(0xffffff)
        m.material.customProgramCacheKey = () => String(index)
        m.material.onBeforeCompile = (s) => {
          s.fragmentShader = s.fragmentShader.replace(
            '#include <map_fragment>',
            '#include <map_fragment>\n diffuseColor.rgb=mix(' +
              (index === 1 ? 'vec3(.59,.022,.008)' : 'vec3(.008,.21,.42)') +
              ',vec3(1.,.78,.52),smoothstep(.05,.25,diffuseColor.g));',
          )
        }
      }
    })
  }
  const oars = []
  for (const side of [-1, 1]) {
    for (let j = 0; j < 16; j++) {
      const m = boat.getObjectByName('oar_' + (side < 0 ? 'L' : 'R') + (j + 1))
      oars.push({ m, side, j })
    }
  }
  if (crew) root.add(crew)
  return { root, crew, oars, person: new T.Object3D(), sail: boat.getObjectByName('sail_set') }
}
function paintBoat(f, i, q, t, r, idle) {
  const { root, oars, person, crew } = f
  const player = !i
  const z = -q.d,
    x = q.x
  if (!player) f.sail.scale.y = 0.22 + 0.78 * T.MathUtils.smoothstep(q.d - r.d, -13, 10)
  if (player) {
    f.sail.visible = !!r.wind
    if (r.wind) f.sail.scale.y = fade(0, 0.52, r.t - r.wind)
    for (const name of ['body', 'fittings']) {
      const m = root.getObjectByName(name)
      m.geometry = r.wind ? m.userData.raised : m.userData.stowed
    }
  }
  const lean = player ? r.vx * 0.027 : 0
  const hit = player ? Math.exp(-Math.max(0, r.t - Math.max(...r.hit)) * 6) : 0
  const boost = player && r.t - r.boost < 1.37
  root.position.set(x, wave(x, z, t) * 0.48 + 0.135 + hit * 0.065, z)
  root.rotation.set(
    0.022 * sin(z * 0.32 + t * 2.2) + hit * 0.019,
    PI - lean,
    0.032 * sin(z * 0.5 + t * 2.7) + lean * 0.72,
    'YXZ',
  )
  const air = player ? flight(r) : null
  let y = height(r, q.d)
  if (air) {
    y = air.height
    root.rotation.x += sin(air.u * PI) * (air.u * 0.93 - 0.34)
    root.rotation.x -= 0.15 * hit * sin(air.u * PI)
    root.rotation.z += sin(air.u * PI) * (air.i ? -0.15 : 0.12)
  } else if (!player) {
    y = -24 * fade(-4, 35, q.d - r.drops[0]) - 39 * fade(-4, 44, q.d - r.drops[1])
  }
  root.position.y += y
  const others = i ? [r, r.foes[2 - i]] : r.foes
  const space = [-1, 1].map((s) => {
    let a = 1
    for (const other of others) {
      const gap = (other.x - x) * s
      if (gap > 0) {
        const fold =
          clamp((10.9 - gap) * 0.154, 0, 0.85) * clamp((19 - Math.abs(other.d - q.d)) * 0.155, 0, 1)
        a = Math.min(a, 1 - fold)
      }
    }
    return a
  })
  oars.forEach(({ m, side, j }, idx) => {
    let free = space[side < 0 ? 0 : 1]
    for (const g of gates) {
      const dz = Math.abs(q.d + m.position.z - g.d - 8),
        dx = Math.abs(x + side * 4 - g.x - side * 6.55)
      if (dz < 4 && dx < 3.6) free = Math.min(free, 0.25 + 0.75 * Math.max(dz / 4, dx / 3.6))
    }
    m.scale.x += (free - m.scale.x) * 0.28

    const since = player
      ? r.late && !air && (r.t < 45 * beat || r.hold)
        ? Math.min(r.t - r.hit[side < 0 ? 0 : 1], (r.t + (side > 0 ? beat : 0)) % (2 * beat))
        : r.t - r.hit[side < 0 ? 0 : 1]
      : (t + i * 0.21 + (side > 0 ? beat : 0)) % (2 * beat)
    const cycle = player ? (boost ? 0.52 : 0.61) : 0.9
    const s = clamp((since - j * 0.0025) / cycle, 0, 1)
    const pull = s < 0.44 ? s / 0.44 : 1 - (s - 0.44) / 0.56
    const sw = 0.37 - 0.76 * pull
    const lift =
      s < 0.43
        ? -0.21 + 0.03 * cos(s * PI * 4)
        : -0.18 + 0.29 * T.MathUtils.smoothstep(s, 0.43, 0.62) - 0.11 * T.MathUtils.smoothstep(s, 0.7, 1)
    m.rotation.set(0, side * sw, -side * (lift + 0.093 + 0.012 * sin(t * 3 + j)), 'YXZ')
    if (crew) {
      person.position.set(-side * 0.89, 0.75, m.position.z - 0.02)
      person.rotation.set(0.19 - 0.53 * pull, PI + side * 0.61, 0.035 * side)
      person.updateMatrix()
      crew.setMatrixAt(idx, person.matrix)
    }
  })
  if (crew) crew.instanceMatrix.needsUpdate = true
}
function spray(scene) {
  const length = 2750,
    geo = new T.BufferGeometry(),
    data = new Float32Array(length * 3),
    attrs = new Float32Array(length * 2),
    vel = new Float32Array(length * 3)
  let cursor = 0
  const tip = V()
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  geo.setAttribute('lifeSize', new T.BufferAttribute(attrs, 2))
  const mist = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
 attribute vec2 lifeSize; varying float life;
 void main(){life=lifeSize.x;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(lifeSize.y*260./max(1.,-p.z),1.,36.);}`,
      fragmentShader: `varying float life;void main(){float a=1.-smoothstep(.08,.5,length(gl_PointCoord-vec2(.5)));gl_FragColor=vec4(.87,.98,1.,a*min(1.,life*3.)*.79);}`,
    }),
  )
  mist.frustumCulled = false
  scene.add(mist)
  let surface = 0
  function drop(x, z, vx, vz, speed, size) {
    let k = cursor % length
    cursor++
    data[k * 3] = x
    data[k * 3 + 1] = surface + 0.12 + rand() * 0.22
    data[k * 3 + 2] = z
    attrs[k * 2] = 0.29 + rand() * 0.36
    attrs[k * 2 + 1] = size
    vel[k * 3] = vx
    vel[k * 3 + 1] = speed
    vel[k * 3 + 2] = vz
  }
  return (dt, r, fleet, ready) => {
    for (let i = 0; i < length; i++) {
      if (attrs[i * 2] <= 0) continue
      attrs[i * 2] -= dt
      for (let j = 0; j < 3; j++) data[i * 3 + j] += vel[i * 3 + j] * dt
      vel[i * 3 + 1] -= 13 * dt
    }
    fleet.forEach(({ root, oars }, i) => {
      const p = root.position
      surface = height(r, -p.z)
      if (Math.abs(surface - p.y) > 1 || (!i && flight(r))) return
      for (const side of [-1, 1]) {
        for (let j = 0; j < (i ? 3 : ready ? 3 : r.t - r.boost < 1.37 ? 14 : 7); j++) {
          const dz = rand() * 9
          drop(
            p.x + side * (0.86 + dz * 0.18),
            p.z - 8 + dz,
            side * (rand() * 2.8),
            rand() * 3,
            rand() * 2.9,
            0.3 + rand() * 1.1,
          )
        }
        if (!i && !ready && r.t - r.hit[side < 0 ? 0 : 1] < 0.24) {
          for (let j = 0; j < 16; j++) {
            const oar = oars[j + (side > 0 ? 16 : 0)].m
            tip
              .set(-side * 4.05, -1.04, 0.04)
              .multiply(oar.scale)
              .applyQuaternion(oar.quaternion)
              .add(oar.position)
            tip.applyQuaternion(root.quaternion).add(p)
            for (let k = 0; k < 2; k++)
              drop(
                tip.x + side * rand() * 0.25,
                tip.z + rand() * 0.45,
                side * (rand() * 4 - 0.6),
                rand() * 5,
                1.55 + rand() * 4.1,
                0.32 + rand() * 1.26,
              )
          }
        }
      }
    })
    geo.attributes.position.needsUpdate = geo.attributes.lifeSize.needsUpdate = true
  }
}
function beacon(scene) {
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { t: { value: 0 } },
      vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float t;
 void main(){
 float rr=length(p);
 vec2 q=p;
 q.x+=.012*sin(52.*q.y-8.*t)+.009*cos(84.*q.y-11.*t)+.006*cos(157.*q.y-7.*t)-.13*q.y;
 float flame=1.-smoothstep(.014,.086,length(vec2(q.x*(1.+q.y*4.),(q.y-.064)*.57)));
 flame*=smoothstep(-.04,.017,q.y);float glow=pow(max(0.,1.-rr*2.),3.);
 vec3 c=mix(vec3(1.,.31,.01),vec3(1.,.98,.72),flame*max(0.,1.-length(q)*5.));
 gl_FragColor=vec4(c,min(1.,flame+glow*.74));
 }`,
    }),
  )
  scene.add(m)
  return m
}
export async function build(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(53, 1, 0.22, 520)
  const resize = () => {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(2, Math.sqrt(1250000 / (w * h))))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize)
  const ktx = new KTX2Loader()
    .setTranscoderPath('../rhythm-runtime/vendor/addons/libs/basis/')
    .detectSupport(renderer)
  const glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx)
  const load = (n) => glb.loadAsync('assets/' + n + '.glb')
  const [ship, folk, tower, rocks, rock2, sky, norm, ridge, arch, clouds, keep] = await Promise.all([
    load('ship'),
    load('crew'),
    load('tower'),
    cliff(1),
    cliff(2),
    texture('dusk'),
    texture('ocean', false),
    cliff('ridge'),
    cliff('arch'),
    texture('tempest'),
    load('keep'),
  ])
  ktx.dispose()
  scene.fog = new T.FogExp2(0xe0aa85, 0.0072)
  scene.add(new T.HemisphereLight(0xfff3dc, 0x94afcc, 1.32))
  const sun = new T.DirectionalLight(0xffcf89, 3.65)
  sun.position.set(53, 54, -52)
  scene.add(sun)
  const fill = new T.DirectionalLight(0xc6e1fc, 1.33)
  fill.position.set(-3, 6, 8)
  scene.add(fill)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 1, far: 133 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.046
  sun.shadow.bias = -0.00042
  scene.add(sun.target)
  const sea = ocean(scene, norm, sky, clouds),
    drops = spray(scene)
  const warrior = rower(folk)
  const fleet = [0, 1, 2].map((i) =>
    vessel(ship.scene, i, i === 0 ? warrior : new T.InstancedMesh(warrior.geometry, warrior.material, 32)),
  )
  fleet.forEach((f) => {
    scene.add(f.root)
    f.root.traverse((o) => {
      if (o.isMesh) {
        o.receiveShadow = true
        o.castShadow = !o.name.includes('oar') && (!o.isInstancedMesh || f === fleet[0])
      }
    })
  })
  const scenery = [],
    fires = []
  const far = new T.Group()
  scene.add(far)
  for (const [x, z, s, sy] of [
    [-115, -156, 13, 5],
    [118, -155, 12, 6],
    [-4, -182, 16, 2.7],
  ]) {
    const peak = ridge.clone()
    peak.scale.set(s, sy, s)
    peak.position.set(x, -8, z)
    far.add(peak)
  }
  for (let side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const peak = ridge.clone()
      peak.position.set(side * (64 + rand() * 20), -9, -i * 62 - 21)
      peak.scale.set(5 + rand(), 4 + rand() * 2.8, 8)
      peak.rotation.y = side * 0.86
      scene.add(peak)
      scenery.push(peak)
    }
  const entrance = arch
  entrance.scale.set(20, 11, 12)
  entrance.position.set(-1, -1.6, -236)
  scene.add(entrance)

  for (const side of [-1, 1])
    for (let i = -1; i < 11; i++) {
      const d = i * 36,
        m = rock2.clone()
      m.rotation.y = (-side * PI) / 2 + (rand() - 0.5) * 0.14
      m.scale.set(1.34, 1.05 + rand() * 1.22, 1.73)
      m.position.set(bend(d) + side * (22 + rand() * 3), -2, -d)
      scene.add(m)
      scenery.push(m)
      if (i % 2 === 0) {
        const peak = rocks.clone()
        peak.rotation.y = (-side * PI) / 2 + 0.23
        peak.scale.set(1.35, 1.86 + rand() * 1.6, 3.5)
        peak.position.set(side * (42 + rand() * 6), -3, -d - 54)
        scene.add(peak)
        scenery.push(peak)
      }
    }
  const tw = tower.scene,
    box = new T.Box3().setFromObject(tw),
    size = box.getSize(V())
  function placeTower(x, d, h, fire) {
    const m = tw.clone()
    m.scale.setScalar(h / size.y)
    m.position.set(x, (-h * box.min.y) / size.y - 0.48, -d)
    scene.add(m)
    scenery.push(m)
    if (fire) {
      const glow = beacon(scene)
      glow.position.set(x, h + 0.03, -d)
      fires.push(glow)
    }
  }
  for (const s of [-1, 1]) {
    placeTower(s * 11.2, 9, 11, true)
    placeTower(s * 14, 35, 13, true)
    for (const g of gates) placeTower(g.x + s * 6.55, g.d + 8, 7.3, true)
  }
  const effects = spectacle(scene, norm, rock2, keep.scene, arch, beacon)
  const warm = new T.Color(0xe0aa85),
    cool = new T.Color(0x426491)
  const sunset = new T.Color(0xffcf89),
    moon = new T.Color(0x97bcff)
  let camX = 0
  return (r, t, dt, idle) => {
    const burst = Math.max(0, 1 - (r.t - r.boost) / 1.37)
    const hit = Math.exp(-Math.max(0, r.t - Math.max(...r.hit)) * 8)
    const bump = Math.exp(-Math.max(0, r.t - r.crash) * 6)
    fleet.forEach((f, i) => paintBoat(f, i, i ? r.foes[i - 1] : r, t, r, idle))
    sun.position.set(r.x + 42, 55, -r.d - 38)
    sun.target.position.set(r.x, 0, -r.d)
    far.position.z = -r.d
    const air = flight(r),
      h = air?.height ?? height(r, r.d)
    const { flash, dash, overtake, wind, rainy } = effects(r, t, h)
    sun.target.position.y = h
    sun.position.y += h
    sun.color.copy(sunset).lerp(moon, rainy)
    sun.intensity = 3.65 - rainy * 1.9 + flash * 5
    scene.fog.color.copy(warm).lerp(cool, rainy)
    scene.fog.density = 0.0072 + rainy * 0.004
    // Anchor the horizon to the downstream basin throughout the jump.
    far.position.y = -24 * fade(30, 48, r.t / beat) - 39 * fade(48, 61, r.t / beat)
    far.scale.y = 1 + 0.68 * fade(35, 48, r.t / beat) * (1 - fade(66, 74, r.t / beat))
    sea(t, r, fleet, flash)
    drops(dt, r, fleet, idle)
    if (r.t === 0) camX = 0
    camX += (r.x - camX) * (1 - Math.exp(-dt * 6))
    const back = 30 + Math.max(0, 0.46 - camera.aspect) * 25
    camera.position.set(
      camX + bump * 0.42 * sin(t * 62),
      12.5 + sin(t * 1.6) * 0.1 - hit * 0.19,
      back - r.d + burst * 1.26,
    )
    camera.rotation.set(
      -0.219 + hit * 0.005 - r.v * 0.001,
      -r.vx * 0.006,
      -0.007 * sin(t * 2) - r.vx * 0.003 + bump * 0.02 * sin(42 * t),
      'YXZ',
    )
    camera.fov = 53 + burst * 3.4 + Math.min(2, r.v * 0.14)
    camera.position.y += h
    const swing = air ? Math.sin(air.u * PI) ** 2 : 0
    const wide = fade(27, 30, r.t / beat) * (1 - fade(46, 48, r.t / beat)) + rainy
    const pass = overtake * fade(0, 0.32, r.t - r.pass)
    const duel =
      fade(107, 109, r.t / beat) * (1 - fade(111, 113, r.t / beat)) +
      fade(115, 117, r.t / beat) * (1 - fade(119, 121, r.t / beat)) +
      fade(123, 125, r.t / beat)
    const orbit = (air?.i ? -1 : 1) * swing * 11.5 + pass * r.passSide * 3.8 + wind * 3.5
    camera.position.x += orbit - camX * (wide * 0.98 + duel * 0.99)
    camera.position.y +=
      wide * 4.2 + swing * 5.7 + wind * 3.2 + duel * 4.8 - Math.exp(-Math.max(0, r.t - r.splash) * 6) * 1.3
    camera.position.z += wide * 5 + dash * 3 + swing * 4 + duel * 10
    const rivalSide = r.t / beat < 113 ? -1 : 1
    camera.position.x += duel * (rivalSide * 2.35 + camX * 0.25)
    camera.rotation.x -= wide * 0.064 + swing * 0.16 + duel * 0.05
    camera.rotation.y += Math.atan2(orbit, 32 + duel * 8) + r.vx * 0.006 * Math.max(wide, duel)
    camera.rotation.z += swing * 0.054 + pass * r.passSide * 0.044
    camera.fov += dash * 6 + swing * 9 + pass * 4
    camera.updateProjectionMatrix()
    entrance.visible = r.d < 253 && r.drops[0] > 247
    scenery.forEach((m) => {
      const d = -m.position.z - r.d
      m.visible = d > -56 && d < 174 && -m.position.z < r.drops[0] + 1
    })
    fires.forEach((m) => {
      m.material.uniforms.t.value = t + m.position.x
      m.scale.setScalar(10.4 + sin(t * 16) * 0.51 + hit)
    })
    renderer.render(scene, camera)
  }
}
