import * as T from 'three'
import { obj, mesh } from './tower.js'
import { light } from './city.js'
import { clamp, TAU } from './game.mjs'
import { asset, towers } from './festival.js'
const { sin, cos, PI, random } = Math
const tones = [0xffab37, 0x2afaff, 0xff419c, 0xb592ff, 0xffe89a]
const midway = (a, b, t) => a + (b - a) * t
function droneShow(p) {
  const canvas = document.createElement('canvas')
  canvas.width = 360
  canvas.height = 130
  const c = canvas.getContext('2d')
  c.font = '800 143px Marquee'
  c.textAlign = 'center'
  c.fillStyle = 'white'
  c.fillText('2027', 180, 113, 331)
  const data = c.getImageData(0, 0, 360, 130).data,
    v = [],
    seeds = []
  for (let i = 0; i < 360; i += 4)
    for (let j = 0; j < 130; j += 4)
      if (data[(j * 360 + i) * 4 + 3] > 100) {
        v.push((i - 180) * 0.032, (64 - j) * 0.032, 0)
        seeds.push(random())
      }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('dice', new T.Float32BufferAttribute(seeds, 1))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, dpi: { value: 1 } },
    vertexShader: `attribute float dice;uniform float time,dpi;varying vec3 col;void main(){
 float q=1.-smoothstep(.15,1.66,time-dice*.65);
 vec3 a=position;
 a.x+=q*sin(dice*723.)*9.;a.y-=q*(8.+dice*4.);a.z+=q*cos(dice*786.)*6.;
 col=mix(vec3(1.,.27,.03),vec3(1.,1.,.7),.5+.5*sin(time*5.+dice*55.));
 gl_PointSize=(5.5+sin(time*7.+dice*64.))*dpi;gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);}`,
    fragmentShader: `varying vec3 col;void main(){float d=length(gl_PointCoord-vec2(.5));gl_FragColor=vec4(col*(1.1+1.-smoothstep(.0,.2,d)),1.-smoothstep(.09,.5,d));}`,
  })
  const lights = new T.Points(geo, mat)
  p.add(lights)
  lights.position.set(0, 4.11, -12)
  return (t) => {
    lights.visible = t > 0
    mat.uniforms.time.value = t
    mat.uniforms.dpi.value = Math.min(2, devicePixelRatio)
  }
}
export function harbor(scene, models) {
  const root = obj(scene)
  const town = obj(root, 0, -9.3, -20)
  towers(town, models)
  const wheel = asset(root, models, 'ferris-wheel', 6.23, -3.42, -3.95, -11)
  const bells = asset(root, models, 'clock-tower', 7.45, 3.64, -3.63, -12)
  const bulb = obj(root, -3.42, -3.51, -10.18)
  for (let i = 0; i < 48; i++) {
    let a = (i * TAU) / 48
    mesh(
      bulb,
      new T.SphereGeometry(0.066, 6, 5),
      new T.MeshBasicMaterial({ color: tones[i % 5], toneMapped: false }),
      2.4 * sin(a),
      2.4 * cos(a),
      0,
    )
  }
  wheel.traverse((v) => {
    if (v.isMesh) {
      v.material = v.material.clone()
      v.material.emissive.setHex(0x421438)
    }
  })
  const lights = droneShow(root)
  for (let m of [wheel, bells])
    m.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone()
        o.material.color.multiply(new T.Color(0x946d9e))
        if (/glass|gold|bulb/.test(o.material.name)) o.material.emissive.setHex(0xff8629)
      }
    })
  for (let x of [-3.4, 3.65]) {
    mesh(
      root,
      new T.CylinderGeometry(2.1, 2.28, 0.62, 38),
      new T.MeshStandardMaterial({ color: 0x221638, roughness: 0.32 }),
      x,
      -6.59,
      -11,
    )
    mesh(
      root,
      new T.TorusGeometry(2.11, 0.036, 6, 52),
      new T.MeshBasicMaterial({ color: 0xffc16c }),
      x,
      -6.32,
      -11,
    ).rotation.x = PI / 2
  }

  const water = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, energy: { value: 0 }, tint: { value: new T.Color(0x2bddff) } },
    vertexShader: `varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
    fragmentShader: `varying vec3 v;uniform float time,energy;uniform vec3 tint;
 float hash(vec2 a){return fract(sin(dot(a,vec2(47.6,79.1)))*4782.);}
 void main(){
 vec2 p=v.xz;float k=sin(p.y*28.+time*4.+sin(p.x*6.+time))*sin(p.y*42.-time*6.);
 float f=hash(floor(p*vec2(4.,32.)+k*2.));float x=p.x+f*.95+k*.32;
 vec3 glow=.45*vec3(.38,.08,.95)+vec3(1.,.08,.34)*exp(-abs(x+3.)*2.)+vec3(1.,.52,.06)*exp(-abs(x-2.6)*1.5)+energy*tint*exp(-abs(x)*.48);
 vec3 co=vec3(.008,.009,.055)+glow*(.025+.9*pow(f,5.))*(.6+.35*k);
 gl_FragColor=vec4(co,1.);
 #include <colorspace_fragment>
 }`,
  })
  mesh(root, new T.PlaneGeometry(128, 90), water, 0, -6.7, -10).rotation.x = -PI / 2
  const fountains = []
  for (let i = 0; i < 15; i++) {
    let x = (i - 7) * 0.88
    const l = light(root, tones[i % 5], 1.04, x, -6.48, -9, 0.65)
    fountains.push(l)
  }
  // Isolate one shell from the three-rocket rack, keeping the original UVs and normals.
  const src = models['firework-rocket'].getObjectByName('firework-rocket_body')
  const geo = src.geometry.clone(),
    pts = geo.attributes.position,
    ids = []
  for (let i = 0; i < geo.index.count; i += 3) {
    const f = [0, 1, 2].map((j) => geo.index.getX(i + j))
    if (f.every((j) => Math.abs(pts.getX(j) - 0.055) < 0.0315 && pts.getY(j) > 0.104)) ids.push(...f)
  }
  geo.setIndex(ids)
  const single = geo.toNonIndexed()
  single.computeBoundingBox()
  const height = single.boundingBox.getSize(new T.Vector3()).y
  single.center()
  single.scale(1.84 / height, 1.14 / height, 1.84 / height)
  const rockets = [],
    ashes = []
  const pool = new T.BufferGeometry(),
    max = 18000,
    xyz = new Float32Array(max * 3),
    rgb = new Float32Array(max * 3)
  pool.setAttribute('position', new T.BufferAttribute(xyz, 3))
  pool.setAttribute('color', new T.BufferAttribute(rgb, 3))
  const sparks = new T.Points(
    pool,
    new T.PointsMaterial({
      size: 0.064,
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  )
  sparks.frustumCulled = false
  root.add(sparks)
  let energy = 0
  function flare(x, y, z, r, col, fx, shape = 'bloom') {
    energy = 1
    water.uniforms.tint.value.set(col)
    const wish = ['star', 'diamond', 'heart'].includes(shape)
    if (!wish) {
      fx.burst(x, y, z, r, col, 136)
      fx.burst(x, y, z, r * 0.54, 0xffdf81, 48, 0.075)
    } else fx.burst(x, y, z, r * 0.19, col, 19)

    let mix = new T.Color(col)
    for (let i = 0; i < 126; i++) {
      let a = (i * TAU) / 126,
        v = 1
      let dx = sin(a),
        dy = cos(a),
        dz = sin(13 * a) * 0.22
      if (shape === 'heart') {
        dx = sin(a) ** 3
        dy = (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16
        dz = 0
      }
      if (shape === 'diamond') {
        v = 0.53 + 0.49 * Math.cos(4 * a) * 0.9
        dz = 0
      }
      if (shape === 'star') {
        v = 0.48 + 0.52 * Math.pow(0.5 + 0.5 * cos(5 * a), 2.6)
        dz = 0
      }
      if (shape === 'willow') {
        v = 0.75 + random() * 0.41
        dy = 0.48 + random() * 0.56
        dz = cos(a)
      }
      let size = r * v
      ashes.push({
        x,
        y,
        z,
        dx: dx * size,
        dy: dy * size,
        dz: dz * size,
        t: 0,
        life: wish ? 1.41 : shape === 'willow' ? 2.9 : 1.75,
        wish,
        fall: shape === 'willow' ? 1.7 : 0.31,
        col: i % 4 ? mix : new T.Color('#fffbd6'),
      })
    }
  }
  function launch(x, y, col, shape = 'bloom', size = 3.5, delay = 0) {
    rockets.push({
      x,
      y,
      z: -7 - random() * 2,
      start: x * 0.8 + random() * 2 - 1,
      col,
      shape,
      size,
      t: -delay,
    })
  }
  function update(r, dt, cam, fx, sound) {
    const t = r.showTime,
      show = r.won
    water.uniforms.time.value = r.time
    energy *= Math.exp(-dt * 2.7)
    water.uniforms.energy.value = energy * 4.7
    lights(show ? t : 0)
    bulb.rotation.z = -r.time * 0.19
    for (let c of wheel.children[0].children) if (c.name.includes('rotor')) c.rotation.z = -r.time * 0.19
    fountains.forEach((l, i) => {
      let k = 0.3 + energy + Math.max(0, sin(t * 4 + i)) * 0.55
      l.scale.y = k * (show ? 4 : 1.45)
      l.position.y = -6.45 + l.scale.y * 0.22
    })
    let count = 0
    function dot(x, y, z, c, k) {
      if (count >= max) return
      if (!show) {
        // Retain full-size blooms in the sky but keep the runner's sightline clear.
        const center = clamp(1 - Math.abs(x) / 3.62) * clamp((3.9 - y) / 2.8)
        k *= 0.74 - 0.63 * center
      }
      let j = count++ * 3
      xyz[j] = x
      xyz[j + 1] = y
      xyz[j + 2] = z
      rgb[j] = c.r * k
      rgb[j + 1] = c.g * k
      rgb[j + 2] = c.b * k
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      let m = rockets[i],
        u = (m.t += dt) / 0.59
      if (u < 0) continue
      if (u >= 1) {
        flare(m.x, m.y, m.z, m.size, m.col, fx, m.shape)
        sound.hit('bang', show ? 0.22 : 0.32, 0.8 + random() * 0.48, m.x / 6)
        rockets.splice(i, 1)
        continue
      }
      for (let j = 0; j < 62; j++) {
        let a = Math.max(0, u - j * 0.005)
        dot(
          midway(m.start, m.x, a) + random() * 0.06,
          -6.5 + (m.y + 6.5) * (1 - (1 - a) ** 1.43),
          m.z,
          gold,
          1 - j / 65,
        )
      }
    }
    for (let i = ashes.length - 1; i >= 0; i--) {
      let b = ashes[i],
        u = (b.t += dt)
      if (u > b.life) {
        ashes.splice(i, 1)
        continue
      }
      let a = clamp((b.life - u) * (b.wish ? 3.6 : 1.5))
      for (let j = 0; j < (b.wish ? 4 : 7); j++) {
        let age = u - j * 0.034
        if (age < 0) break
        let v = 1 - Math.exp(-age * 3.5)
        dot(
          b.x + b.dx * v,
          b.y + b.dy * v - b.fall * age * age,
          b.z + b.dz * v,
          b.col,
          a * (1 - j / (b.wish ? 4 : 7)) * (0.57 + random() * 0.71),
        )
      }
    }
    pool.setDrawRange(0, count)
    pool.attributes.position.needsUpdate = pool.attributes.color.needsUpdate = true
  }
  const gold = new T.Color(0xffcc65)
  return {
    root,
    update,
    launch,
    flare,
    single,
    rocketMaterial: src.material,
    reset() {
      ashes.length = rockets.length = 0
    },
  }
}
