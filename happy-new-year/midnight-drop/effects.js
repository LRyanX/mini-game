import * as T from 'three'
import { light } from './city.js'
import { TAU, clamp } from './game.mjs'
const { sin, cos, random } = Math
const colors = ['#ffc457', '#ff6199', '#58deff', '#ba87ff', '#ffad4b']
export function effects(scene) {
  const foil = [0xffc131, 0xff4a9e, 0x4fdfff].map((c) => new T.Color(c))
  const sky = new T.Group()
  scene.add(sky)
  let blasts = [],
    debris = [],
    trails = [],
    next = 0,
    side = 1,
    serial = 0
  const capacity = 31000,
    positions = new Float32Array(capacity * 3),
    rgb = new Float32Array(capacity * 3),
    geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3).setUsage(T.DynamicDrawUsage))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexColors: true,
    uniforms: { dpi: { value: 1 } },
    vertexShader: `varying vec3 tint;uniform float dpi;void main(){tint=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(78./-p.z,2.2,8.)*dpi;}`,
    fragmentShader: `varying vec3 tint;void main(){float f=1.-smoothstep(.08,.53,length(gl_PointCoord-vec2(.5)));gl_FragColor=vec4(tint,f);}`,
  })
  const particles = new T.Points(geo, mat)
  particles.frustumCulled = false
  particles.renderOrder = 4
  sky.add(particles)
  function burst(x, y, z, r, color, n = 100, delay = 0) {
    let c = new T.Color(color),
      arms = []
    for (let j = 0; j < n; j++) {
      let a = j * 2.39996,
        u = 1 - (2 * (j + 0.5)) / n,
        h = Math.sqrt(1 - u * u),
        s = r * (0.67 + 0.42 * random())
      arms.push([
        s * h * cos(a),
        s * u,
        s * h * sin(a),
        random() * 0.6 + 0.94,
        j % 6 === 0 ? new T.Color('#fff3b6') : c,
      ])
    }
    let lamp = light(sky, color, 3.9 * r, x, y, z, 0)
    blasts.push({ x, y, z, arms, lamp, t: -delay })
  }
  function show(full = false) {
    side = -side
    let x = side * (2.95 + random() * 2),
      y = 1.2 - random() * 2.5,
      z = -14 - random() * 6
    burst(x, y, z, 2.4 + random() * 1.6, colors[serial++ % 5], 114)
    if (full) burst(-x, y - 0.4, z, 3.17, '#ffbf54', 118, 0.18)
  }
  const conf = new T.InstancedMesh(
    new T.BoxGeometry(0.055, 0.134, 0.018),
    new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }),
    580,
  )
  conf.frustumCulled = false
  scene.add(conf)
  let temp = new T.Object3D()
  function shred(x, y, z, n, color, full = false) {
    for (let i = 0; i < n; i++) {
      let a = random() * TAU,
        s = 2 + random() * 3.5
      debris.push({
        x: x + sin(a) * 0.88,
        y,
        z: z + cos(a),
        a,
        vx: s * sin(a),
        vy: random() * 6,
        vz: s * cos(a),
        life: 0,
        full,
        col: new T.Color(i % 2 ? color : colors[i % 5]),
      })
    }
  }
  function update(t, dt, drop, run, finish, ball) {
    mat.uniforms.dpi.value = Math.min(2, devicePixelRatio)
    sky.position.y = -drop
    if (t >= next && !finish) {
      show(finish)
      next = t + (finish ? 0.42 : !run.started ? 0.66 : 1.75)
    }
    let n = 0
    function point(x, y, z, c, k) {
      if (n >= capacity) return
      let j = n++ * 3
      positions[j] = x
      positions[j + 1] = y
      positions[j + 2] = z
      rgb[j] = Math.min(1.8, c.r * 1.8 + 0.26) * k
      rgb[j + 1] = Math.min(1.8, c.g * 1.25 + 0.12) * k
      rgb[j + 2] = Math.min(1.8, c.b * 1.22 + 0.08) * k
    }
    for (let j = blasts.length - 1; j >= 0; j--) {
      let b = blasts[j],
        a = (b.t += dt)
      if (a > 2.12) {
        b.lamp.removeFromParent()
        b.lamp.material.dispose()
        blasts.splice(j, 1)
        continue
      }
      if (a < 0) continue
      b.lamp.material.opacity = 0.94 * Math.exp(-a * 4) + 0.18 * clamp(1 - a * 0.6)
      for (let [x, y, z, life, col] of b.arms) {
        let amp = clamp((life - a) * 1.77)
        if (amp <= 0) continue
        for (let k = 0; k < 11; k++) {
          let u = a - k * 0.024
          if (u < 0) break
          let s = (1 - Math.exp(-u * 2.9)) * (0.93 + 0.12 * life)
          point(
            b.x + s * x,
            b.y + s * y - 1.12 * u * u,
            b.z + s * z,
            col,
            amp * (1 - k * 0.087) * (k === 0 ? 1.7 : 0.86),
          )
        }
      }
    }
    // The foil rain stays near the edges, clear of the flight path and clock.
    for (let j = 0; j < 136; j++) {
      const phase = j * 34.436,
        dx = (j % 2 ? 1 : -1) * (2.35 + 1.82 * (0.5 + 0.5 * sin(phase)) + 0.23 * sin(phase + t))
      const dy = 7 - ((j * 2.343 + t * (0.78 + 0.31 * sin(phase))) % 15)
      const k = 0.42 + 0.46 * sin(phase + t * 3)
      if (k > 0.09) point(dx, dy, -2.54 + 1.2 * sin(phase + t * 0.35), foil[j % 3], k)
    }
    geo.setDrawRange(0, n)
    geo.attributes.position.needsUpdate = true
    geo.attributes.color.needsUpdate = true
    let amount = 0
    for (let p of debris) {
      p.life += dt
      let f = p.life
      temp.position.set(p.x + p.vx * f, p.y + p.vy * f - (p.full ? 2.3 : 8) * f * f, p.z + p.vz * f)
      temp.rotation.set(f * 9, p.a + f * 5, f * 13 + p.a)
      temp.scale.setScalar((p.full ? 1.45 : 1.12) * clamp((p.full ? 3.6 : 0.95) - f, 0, 1))
      temp.updateMatrix()
      conf.setMatrixAt(amount, temp.matrix)
      conf.setColorAt(amount++, p.col)
      if (amount >= 580) break
    }
    conf.count = amount
    conf.instanceMatrix.needsUpdate = true
    if (amount) conf.instanceColor.needsUpdate = true
    debris = debris.filter((p) => p.life < (p.full ? 3.6 : 1))
  }
  burst(-4.2, -0.45, -14, 3.12, '#ffad57', 138, -0.44)
  burst(4.9, 0.12, -17, 2.5, '#fc5fc8', 106, -0.29)
  next = 1
  return { show, update, shred, burst }
}
