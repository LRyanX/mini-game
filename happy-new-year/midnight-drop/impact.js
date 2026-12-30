import * as T from 'three'
import { light } from './city.js'
import { mesh, obj } from './tower.js'
import { clamp, TAU } from './game.mjs'
const { random, sin, cos } = Math
const add = (color) =>
  new T.MeshBasicMaterial({
    color,
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  })
export function shock(scene) {
  const root = obj(scene),
    center = light(root, 0xffef87, 9, 0, 0, 0)
  const flash = new T.PointLight(0xffcf39, 0, 17)
  root.add(flash)
  const rims = Array.from({ length: 4 }, (_, i) => {
    const m = mesh(root, new T.RingGeometry(i % 2 ? 0.975 : 0.92, 1, 112), add(0xffd427))
    m.rotation.x = i === 2 ? 1.23 : 0.08 * i
    return m
  })
  const rays = mesh(root, new T.BufferGeometry(), add(0xffec77))
  const verts = []
  for (let j = 0; j < 126; j++) {
    let a = random() * TAU,
      w = random() * 0.03 + 0.004,
      r = random() * 0.28 + 0.09,
      k = r + random() * 0.75 + 0.17
    for (let [r1, a1] of [
      [r, a],
      [k, a - w],
      [k, a + w],
    ])
      verts.push(r1 * cos(a1), r1 * sin(a1), -0.3 * r1)
  }
  rays.geometry.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  const geom = new T.OctahedronGeometry(1, 0),
    mat = new T.MeshStandardMaterial({
      flatShading: true,
      roughness: 0.15,
      metalness: 0.46,
      envMapIntensity: 2.3,
      emissive: 0x342a24,
    })
  const shards = new T.InstancedMesh(geom, mat, 260)
  root.add(shards)
  shards.frustumCulled = false
  const data = Array.from({ length: 260 }, (_, j) => {
    let a = j * 2.39996,
      f = 1.2 + random() * 6
    return [
      f * cos(a),
      f * sin(a) + 1.24,
      random() * 9 - 3.2,
      0.027 + random() ** 2 * 0.17,
      0.38 + random() * 0.8,
    ]
  })
  const temp = new T.Object3D(),
    bolts = []
  for (let i = 0; i < 7; i++) {
    const vec = []
    for (let j = 0; j < 16; j++) {
      let a = (i * TAU) / 7,
        r = 0.23 + j * 0.37
      vec.push(
        new T.Vector3(
          cos(a) * r + 0.36 * (random() - 0.5),
          sin(a) * r + 0.36 * (random() - 0.5),
          -0.18 * j,
        ),
      )
    }
    const bolt = mesh(
      root,
      new T.TubeGeometry(new T.CatmullRomCurve3(vec), 45, 0.019, 4, false),
      add(0xffbd55),
    )
    bolts.push(bolt)
  }
  let t = 2,
    power = 1
  root.visible = false
  return {
    fire(x, y, z, col, force) {
      t = 0
      power = force
      root.visible = true
      root.position.set(x, y, z)
      center.material.color.set(col)
      flash.color.set(col)
      rims.forEach((m, j) => m.material.color.set(j % 2 ? 0xfff6d4 : col))
      rays.rotation.z = random() * TAU
      rays.material.color.set(col)
      bolts.forEach((m, i) => m.material.color.set(i % 2 ? 0xffe48d : col))
      shards.count = force > 1 ? 252 : 153
      for (let i = 0; i < shards.count; i++)
        shards.setColorAt(i, new T.Color([col, 0xfffece, 0x73faff, col, 0xffb51d][i % 5]))
      shards.instanceColor.needsUpdate = true
    },
    update(dt) {
      t += dt
      if (t > 1.26) {
        root.visible = false
        return
      }
      const k = 1 - Math.exp(-t * 6.6)
      center.material.opacity = 1.6 * Math.exp(-t * 11)
      center.scale.setScalar((5 + k * 6) * power)
      flash.intensity = 155 * power * Math.exp(-t * 7.6)
      rays.scale.setScalar((0.6 + k * 6.3) * power)
      rays.material.opacity = 0.98 * clamp(1 - t * 2.82)
      rims.forEach((m, j) => {
        let u = t - j * 0.047
        m.visible = u >= 0
        m.scale.setScalar((0.22 + (1 - Math.exp(-u * 4)) * 4.8) * power)
        m.material.opacity = 0.94 * clamp(1 - u * 1.8)
      })
      bolts.forEach((m, j) => {
        m.scale.setScalar(k * power)
        m.material.opacity = clamp(1 - t * 2.25) * (0.67 + 0.33 * sin(32 * t + j * 3))
      })
      for (let j = 0; j < shards.count; j++) {
        const [x, y, z, r, l] = data[j],
          p = (1 - Math.exp(-t * 2.47)) * power
        temp.position.set(x * p, y * p - 7.8 * t * t, z * p)
        temp.rotation.set(t * 13 + j, t * 17 + j * 3, t * 8 - j)
        const v = r * power * clamp((l - t) * 1.9)
        temp.scale.set(v * 0.6, v * 1.27, v * 0.23)
        temp.updateMatrix()
        shards.setMatrixAt(j, temp.matrix)
      }
      shards.instanceMatrix.needsUpdate = true
    },
  }
}
