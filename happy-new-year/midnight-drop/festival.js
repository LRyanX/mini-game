import * as T from 'three'
import { obj, mesh } from './tower.js'
import { light } from './city.js'
import { TAU } from './game.mjs'
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js'
const { cos, sin, PI, abs } = Math
const raw = (color, o = {}) => new T.MeshBasicMaterial({ color, toneMapped: false, ...o })
const gilt = new T.MeshStandardMaterial({
  color: 0xffbf58,
  roughness: 0.26,
  metalness: 0.71,
  envMapIntensity: 2.5,
})
const night = new T.MeshStandardMaterial({ color: 0x20234d, roughness: 0.26, metalness: 0.61 })
const gold = raw(0xffdf6a),
  cyan = raw(0x65fffc),
  pink = raw(0xff3057),
  cream = raw(0xfffced)
const block = (p, x, y, z, w, h, d, m) => mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z)
const ring = (p, r, t, z, m) => mesh(p, new T.TorusGeometry(r, t, 8, 96), m, 0, 0, z)
function art(p, w, h, fn) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  fn(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return raw(0xffffff, { map, transparent: true, depthWrite: false })
}
export function asset(p, models, k, length, x, y, z, axis = 'y') {
  let base = obj(p, x, y, z),
    m = models[k].clone(),
    box = new T.Box3().setFromObject(m)
  m.position.sub(box.getCenter(new T.Vector3()))
  base.add(m)
  base.scale.setScalar(length / box.getSize(new T.Vector3())[axis])
  return base
}
export function star(p, r) {
  let s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    let a = (i * PI) / 5,
      v = i % 2 ? 0.49 : 1
    s[i ? 'lineTo' : 'moveTo'](sin(a) * r * v, cos(a) * r * v)
  }
  s.closePath()
  let g = obj(p)
  mesh(
    g,
    new T.ExtrudeGeometry(s, { depth: 0.06, bevelSize: 0.025, bevelThickness: 0.038, bevelSegments: 2 }),
    [gold, gilt],
  )
  light(g, 0xff9d1a, r * 6, 0, 0, -0.12, 0.85)
  return g
}
export function towers(p, models) {
  const mat = art(p, 256, 768, (c, w, h) => {
    c.fillStyle = '#0c1131'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 52; j++) {
        let n = Math.random()
        c.fillStyle =
          n > 0.91
            ? '#ffc155'
            : n > 0.84
              ? '#ffd9a0'
              : n > 0.73
                ? '#97beff'
                : n > 0.61
                  ? '#2960aa'
                  : '#152242'
        c.fillRect(i * 21 + 2, j * 15 + 1, 16, 9)
      }
  })
  mat.transparent = false
  mat.depthWrite = true
  const g = []
  for (let i = -24; i <= 24; i++) {
    let h = 4 + Math.sin(i * 5.6) * 2 + Math.random() * 3.2
    g.push(new T.BoxGeometry(1.53, h, 1.7).translate(i * 1.44, h * 0.5, -Math.random() * 4))
  }
  mesh(p, mergeGeometries(g), mat)
  for (let i of [-10, -6, 1.5, 8, 12]) {
    let h = i === 1.5 ? 7 : 8 + Math.random() * 3
    let b = asset(p, models, i === 1.5 ? 'skyscraper' : 'art-deco-skyscraper', h, i, h * 0.5, 1)
    b.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone()
        o.material.color.multiply(new T.Color('#596291'))
        if (o.material.name.includes('glass')) o.material.emissive.setHex(0xff9445)
      }
    })
    light(p, 0xff5566, 1.1, i, h, 1)
  }
  return mat
}
