import * as T from 'three'
import { rings, locks, gateSide, chart } from './chart.js'
import { MeshoptDecoder } from '../rhythm-runtime/vendor/addons/libs/meshopt_decoder.module.js'
import { KTX2Loader } from '../rhythm-runtime/vendor/addons/loaders/KTX2Loader.js'

const smooth = (x) => {
  const k = Math.max(0, Math.min(1, x))
  return k * k * (3 - 2 * k)
}
const red = 0xff4016,
  cyan = 0x1ff8ff,
  gold = 0xffac28
const sides = [-1, 1]
export async function battlefield(
  renderer,
  gltf,
  scene,
  camera,
  glow,
  project,
  screenPos,
  spark,
  flare,
) {
  const decoder = new KTX2Loader()
    .setTranscoderPath('../rhythm-runtime/vendor/addons/libs/basis/')
    .detectSupport(renderer)
  gltf.setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(decoder)
  const [turret, gate, tunnel, door, hall] = await Promise.all(
    ['turret', 'gate', 'tunnel', 'door', 'reactor'].map(
      async (name) => (await gltf.loadAsync('assets/' + name + '.glb')).scene,
    ),
  )
  decoder.dispose()
  const mounts = sides.map(() => {
    const base = turret.clone()
    scene.add(base)
    const foundation = tunnel.clone()
    const bounds = new T.Box3().setFromObject(foundation)
    foundation.scale.set(0.7, 1.7, 0.68)
    foundation.position.y = -bounds.max.y * foundation.scale.y
    base.add(foundation)
    const lamp = glow(base, red, 1.55, flare)
    lamp.position.set(0, 1.48, 1)
    return { base, lamp, foundation }
  })
  const pairs = rings.map(() =>
    sides.map(() => {
      const arch = gate.clone()
      arch.scale.setScalar(0.0057)
      const field = arch.getObjectByName('gate_field')
      field.material = field.material.clone()
      field.material.transparent = true
      field.material.depthWrite = false
      field.material.opacity = 0.89
      field.material.emissiveIntensity = 2
      const light = glow(arch, cyan, 2590, spark)
      light.position.z = 86
      scene.add(arch)
      return { arch, field, light }
    }),
  )
  const hangar = new T.Group()
  scene.add(hangar)
  const doors = []
  for (let i = -1; i <= 8; i++) {
    const isDoor = i > 0 && i % 2 === 0
    const section = (isDoor ? door : tunnel).clone()
    section.position.z = -i * 4
    hangar.add(section)
    if (isDoor) doors.push(section)
  }
  hangar.scale.setScalar(10)
  const beam = glow(hangar, red, 1.8, flare)
  const backlight = new T.PointLight(cyan, 210, 70, 1.25)
  scene.add(backlight)
  hall.scale.setScalar(10)
  hall.getObjectByName('wall_front').visible = false
  scene.add(hall)
  const panels = []
  hall.traverse((node) => {
    if (node.isMesh && node.material.name.includes('glow')) {
      node.material = node.material.clone()
      panels.push(node.material)
    }
  })
  const heart = glow(hall, cyan, 7, flare)
  heart.position.set(0, 6, 2.1)
  const halo = glow(hall, cyan, 9)
  halo.position.copy(heart.position)
  const beacon = glow(hall, gold, 1.35, flare)
  beacon.material.depthTest = false
  beacon.renderOrder = 3
  const stationLights = []
  for (const sign of sides) {
    const light = new T.PointLight(sign > 0 ? 0x08deff : 0xff5033, 1000, 92, 1.38)
    scene.add(light)
    stationLights.push(light)
  }
  const contact = (object) => {
    const point = object.getWorldPosition(new T.Vector3())
    return { point, screen: project(point) }
  }
  function drawGates(s, z) {
    s.portals = []
    const note = chart[s.index]
    const aspect = Math.min(1, camera.aspect / 0.55)
    for (const [i, pair] of pairs.entries()) {
      const left = rings[i] - s.q
      for (const [j, { arch, field, light }] of pair.entries()) {
        arch.visible = left >= -1.1 && left < 7.1
        if (!arch.visible) continue
        const sign = sides[j]
        const hazard = gateSide(i, s.turrets) && gateSide(i, s.turrets) !== sign
        const color = hazard ? red : !gateSide(i, s.turrets) && sign === 1 ? gold : cyan
        field.material.emissive.set(color)
        light.material.color.set(color)
        light.material.opacity = 0.52 + s.beat * 0.38
        const depth = ((left + 0.68) * 14) / aspect
        arch.position.set(sign * 8.3, 0, z - depth)
        arch.rotation.z = sign * 0.12 * s.q
        if (note?.type === 'rings' && note.index === i) {
          const p = project(arch.position)
          s.portals.push({
            sign,
            x: p.x,
            y: p.y,
            freeChoice: !gateSide(i, s.turrets),
            kind: hazard ? 'DANGER' : !gateSide(i, s.turrets) ? (sign < 0 ? 'SHIELD' : '3× SCORE') : 'SAFE',
            color,
          })
        }
      }
    }
  }
  function draw(s, z) {
    const q = s.q
    const note = chart[s.index]
    const inHall = q >= 181 && q < 249.5
    const inTunnel = q > 144 && q < 187
    hangar.visible = inTunnel
    hall.visible = inHall
    backlight.visible = inTunnel || inHall
    backlight.position.set(camera.position.x, 6, z - 6)
    backlight.intensity = inHall ? 62 : 160 + s.beat * 94
    drawSentry(s)
    drawGates(s, z)
    if (inTunnel) {
      hangar.position.set(0, -13, z + (q - 154.36) * 10)
      for (const [i, leaf] of doors.entries()) {
        const entry = s.doors[i]
        const open = entry ? smooth((q - entry.start) / (entry.forced ? 0.4 : 0.95)) : 0
        leaf.visible = locks[i] - q < 13 && locks[i] - q > -4.6
        leaf.getObjectByName('door_left').position.x = 1.06 * open
        leaf.getObjectByName('door_right').position.x = -1.06 * open
      }
      beam.visible = note?.type === 'doors'
      if (beam.visible) {
        beam.position.set(0, 1.35, -8 * (note.index + 1) + 0.25)
        beam.scale.setScalar(1 + s.charge * 1.9)
        s.core = contact(beam)
      }
    }
    for (const [i, light] of stationLights.entries()) {
      light.visible = inHall || inTunnel
      light.position.set(sides[i] * 11, 5, z - 22)
      light.intensity = 115 + s.beat * 180 + s.charge * 190
    }
    if (inHall) {
      const enter = smooth((q - 181) / 6)
      const angle = 0.68 * Math.sin((q - 186) * 0.115) * enter
      const distance = 70 + (1 - enter) * 52 + 3 * Math.sin(q * 0.33)
      hall.rotation.y = angle
      hall.position.set(0, -60 + Math.sin(q * 0.17) * 5 * enter, z - distance)
      const heat = Math.min(1, s.coreHits / 10)
      for (const material of panels) {
        material.emissive.setRGB(0.3 + 0.7 * heat, 0.62 - 0.55 * heat, 1 - 0.91 * heat)
        material.emissiveIntensity = 0.54 + s.beat * 0.26 + s.charge * 0.2
      }
      for (const sprite of [heart, halo]) {
        sprite.material.color.set(cyan).lerp(new T.Color(red), heat)
        sprite.material.opacity = 0.52 + 0.25 * s.beat + 0.22 * s.charge
      }
      heart.scale.setScalar(5 + s.beat * 1.4 + s.charge * 4)
      heart.position.set(-Math.sin(angle) * 2.4, 6, Math.cos(angle) * 2.4)
      halo.position.copy(heart.position)
      s.core = contact(heart)
      beacon.visible = note?.type === 'core' && !!s.targets.length
      if (beacon.visible) {
        const a = [-0.185, 0.17, 0.05, -0.14, 0.21][note.index % 5] - angle
        beacon.position.set(Math.sin(a) * 2.6, 6 + Math.sin(note.index * 2.45) * 0.4, Math.cos(a) * 2.6)
        Object.assign(s.targets[0], contact(beacon), { size: Math.min(innerWidth * 0.29, 106) })
      }
    }
  }
  function drawSentry(s) {
    for (const [i, { base, lamp, foundation }] of mounts.entries()) {
      const target = s.targets[i]
      base.visible = s.phase === 'hull' && !!target
      if (!base.visible) continue
      const x = 0.5 + target.side * (target.solo ? 0.12 : 0.22)
      const depth = target.distance * 0.94
      const span = Math.min(innerWidth * (target.solo ? 0.53 : 0.37), innerHeight * 0.245)
      const scale = ((span * depth) / innerHeight / 2.15) * (0.69 + 0.31 * target.age)
      base.scale.setScalar(scale)
      base.position.copy(screenPos(x, 0.62 + 0.026 * target.side, depth))
      base.rotation.set(0.1, -target.side * 0.22, 0)
      foundation.rotation.y = 0.08 * s.q
      base.getObjectByName('yaw').rotation.y = target.side * 0.25 + Math.sin(s.q) * 0.13
      lamp.material.color.set(target.repair ? cyan : red)
      lamp.scale.setScalar(1.5 + s.beat * 0.72)
      base.updateMatrixWorld()
      target.point = base.localToWorld(new T.Vector3(0, 1.16, 0.3))
      target.screen = project(target.point)
      target.size = span * 0.82
    }
  }
  return draw
}
