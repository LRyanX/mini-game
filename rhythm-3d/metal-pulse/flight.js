import * as T from 'three'
import { battlefield } from './battlefield.js'
import { GLTFLoader } from '../rhythm-runtime/vendor/addons/loaders/GLTFLoader.js'

const vec = (...v) => new T.Vector3(...v)
const clamp = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const amber = 0xff7d2d,
  ice = 0x36e5ff
const flightHeight = 2 * Math.tan((54 * Math.PI) / 360)
export async function buildFlight(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.25
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.05, 9000)
  const gltf = new GLTFLoader(),
    textures = new T.TextureLoader()
  const [carrier, ring, hunter, frigate, station, sky, earth, clouds, spark, flare] = await Promise.all([
    ...['carrier', 'ring', 'hunter', 'frigate', 'station'].map(
      async (file) => (await gltf.loadAsync('assets/' + file + '.glb')).scene,
    ),
    ...['sky.png', 'earth.jpg', 'clouds.png', 'spark.png', 'flare.png'].map((file) =>
      textures.loadAsync('assets/' + file),
    ),
  ])
  for (const texture of [sky, earth, clouds, spark, flare]) texture.colorSpace = T.SRGBColorSpace
  sky.mapping = T.EquirectangularReflectionMapping
  scene.background = sky
  scene.backgroundIntensity = 1.45
  scene.backgroundRotation.y = 2.2
  scene.environment = sky
  scene.environmentIntensity = 1.8
  scene.add(camera, new T.HemisphereLight(0xceeaff, 0x615284, 1.2))
  function sun(color, intensity, x, y, z) {
    const light = new T.DirectionalLight(color, intensity)
    light.position.set(x, y, z)
    scene.add(light)
    return light
  }
  const key = sun(0xffdbac, 4.3, -4, 4, -2)
  sun(0x6bc5ff, 3.1, 4, -1, 2)
  const flash = new T.PointLight(amber, 0, 120, 1.5)
  scene.add(flash)
  const shape = new T.SphereGeometry(1, 96, 64)
  // Atmospheric scattering at the grazing angle keeps the limb thin at every distance.
  const world = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      uniforms: { land: { value: earth }, clouds: { value: clouds } },
      vertexShader: `varying vec2 vUv;varying vec3 normalView,eye;
    void main(){vUv=uv;normalView=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform sampler2D land,clouds;varying vec2 vUv;varying vec3 normalView,eye;
    void main(){
      vec3 N=normalize(normalView);
      float edge=pow(1.-max(0.,dot(N,normalize(eye))),3.);
      float light=smoothstep(-.32,.68,dot(N,normalize(vec3(-.85,.8,-.26))));
      vec3 ocean=texture2D(land,vUv).rgb*vec3(.3,.52,.86)+vec3(.004,.016,.043);
      float vapor=texture2D(clouds,vUv).a;
      vec3 surface=mix(ocean,vec3(.82,.94,1.),vapor*.56);
      gl_FragColor=vec4(surface*(.025+light*1.26)+vec3(.07,.44,1.)*edge*(.3+light*3.)+vec3(.92,.94,1.)*pow(edge,4.)*light,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  world.scale.setScalar(2280)
  world.position.set(1920, -1370, -3200)
  world.rotation.set(0.21, 1.95, 0.5)
  scene.add(world)
  function glow(parent, color, size, texture = spark) {
    const mat = new T.SpriteMaterial({
      map: texture,
      blending: T.AdditiveBlending,
      color,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
    const sprite = new T.Sprite(mat)
    sprite.scale.set(size, size, 1)
    parent.add(sprite)
    return sprite
  }
  const star = glow(scene, 0xffd4a1, 1000, flare)
  star.position.set(-407, 487, -2600)
  const halo = glow(scene, 0xffad68, 1800)
  halo.position.copy(star.position)
  const streak = glow(scene, 0xffc075, 2000)
  streak.position.copy(star.position)
  streak.scale.y = 40
  function tint(group, warm) {
    const converted = new Map()
    group.traverse((node) => {
      if (!node.isMesh) return
      const source = node.material
      if (!converted.has(source)) {
        const m = source.clone(),
          tag = m.name
        if (/Engine|Reactor|Beacon|Diffuser/.test(tag)) {
          m.emissive.set(warm ? 0xff4714 : ice)
          m.emissiveIntensity = warm ? 1.45 : 2.1
        } else if (/Accent|Gold|Olive/.test(tag)) {
          m.color.set(warm ? 0xe63810 : 0x2397bf)
        }
        m.metalness = Math.min(m.metalness, 0.63)
        converted.set(source, m)
      }
      node.material = converted.get(source)
    })
  }
  tint(carrier, true)
  tint(frigate, false)
  tint(hunter, true)
  hunter.traverse((o) => {
    if (!o.isMesh) return
    if (/ArmorLight|Accent/.test(o.material.name)) {
      o.material.color.set(0xff7820)
      o.material.emissive.set(0x530c00)
      o.material.roughness = 0.32
    }
  })
  sun(0xcad9ff, 1.55, -0.3, 0.5, 1)
  scene.add(carrier, ring, station)
  // Clear the central plug and struts to open the dock for flight.
  ring.traverse((node) => {
    if (!node.isMesh) return
    const g = node.geometry,
      pos = g.attributes.position,
      keep = []
    for (let i = 0; i < g.index.count; i += 3) {
      const triangle = [0, 1, 2].map((k) => g.index.getX(i + k))
      if (triangle.every((n) => Math.hypot(pos.getX(n), pos.getY(n)) > 101)) keep.push(...triangle)
    }
    g.setIndex(keep)
    node.visible = keep.length > 0
  })
  const dock = ring.clone()
  scene.add(dock)
  const pair = [-1, 1]
  const enemies = pair.map((sign) => {
    const ship = sign === -1 ? frigate.clone() : hunter.clone()
    tint(ship, true)
    ship.traverse((mesh) => {
      if (/ArmorLight|ShipAccent/.test(mesh.material?.name)) {
        mesh.material.color.set(0xff6826)
        mesh.material.emissive.set(0x8d1b02)
      }
    })
    scene.add(ship)
    const exhaust = pair.map((side) => {
      const light = glow(ship, 0xff5917, 46)
      light.position.set(side * 14, 1, 53)
      return light
    })
    const lamp = glow(ship, 0xff3714, 47)
    lamp.position.set(0, -2, 56)
    const hot = glow(ship, 0xff9761, 93)
    hot.position.copy(lamp.position)
    hot.scale.y = 2.7
    if (sign === 1)
      for (const glow of [lamp, hot, ...exhaust]) {
        glow.position.multiplyScalar(0.21)
        glow.scale.multiplyScalar(0.21)
      }
    return { ship, lamp }
  })
  // The two auxiliary hulls fly just under the camera. Their inner tips are the muzzle origins.
  const weapons = pair.map((sign) => {
    const gun = frigate.clone()
    gun.scale.setScalar(0.012)
    camera.add(gun)
    const vent = glow(camera, ice, 0.22)
    return { gun, sign, vent }
  })
  const allies = pair.map((sign) => {
    const ship = frigate.clone()
    ship.scale.setScalar(0.35)
    scene.add(ship)
    const lamp = glow(ship, ice, 20)
    lamp.position.z = 52
    return ship
  })
  const reactor = glow(carrier, 0xff5415, 84)
  reactor.position.set(0, 1, 130)
  const core = glow(carrier, 0xffddb0, 36, flare)
  core.position.copy(reactor.position)
  const portLights = []
  for (const x of [-20, 20])
    for (const y of [-12, 5]) {
      const port = glow(carrier, 0xff6322, 53)
      port.position.set(x, y, 129)
      portLights.push(port)
    }
  const beamLayers = [0xff2510, 0xff521a, 0xffefcd].map((color) => {
    const beam = glow(camera, color, 1)
    beam.material.depthTest = false
    beam.renderOrder = 5
    return beam
  })
  // Use the pack's armour meshes again as ballistic debris.
  const debris = []
  hunter.traverse((mesh) => {
    if (
      !mesh.isMesh ||
      !/HullTrim|BoltSteel|ShipArmorDark|Hazard|GrateSteel|ShipAccent/.test(mesh.material.name)
    )
      return
    for (let i = 0; i < 3; i++) {
      const part = mesh.clone()
      part.material = mesh.material.clone()
      scene.add(part)
      part.visible = false
      debris.push({ part, velocity: vec() })
    }
  })
  const dustGeometry = new T.BufferGeometry()
  const dust = new Float32Array(3 * 950)
  for (let i = 0; i < dust.length; i += 3) {
    dust[i] = 160 * (Math.random() - 0.5)
    dust[i + 1] = 160 * (Math.random() - 0.5)
    dust[i + 2] = Math.random() * 170
  }
  dustGeometry.setAttribute('position', new T.BufferAttribute(dust, 3))
  const motes = new T.Points(
    dustGeometry,
    new T.PointsMaterial({
      color: 0xe3f7ff,
      size: 0.39,
      map: spark,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  motes.frustumCulled = false
  scene.add(motes)
  const effects = []
  const pool = []
  const v = vec()
  function effect(color, duration, where, size, velocity = vec(), texture = spark) {
    const sprite = pool.pop() || glow(scene, color, size)
    sprite.visible = true
    sprite.material.map = texture
    sprite.material.color.set(color)
    sprite.material.rotation = 0
    sprite.position.copy(where)
    sprite.scale.set(size, size, 1)
    sprite.material.opacity = 1
    const fx = { sprite, duration, age: 0, size, velocity }
    effects.push(fx)
    return fx
  }
  function explode(where, power) {
    const size = where.distanceTo(camera.position) * power
    debris.forEach((d, i) => {
      const angle = ((i + Math.random()) * 2 * Math.PI) / debris.length
      d.life = 0.45 + Math.random() * 0.55
      d.part.visible = true
      d.part.position.copy(where)
      d.part.scale.setScalar(size * (0.002 + 0.005 * Math.random()))
      d.velocity
        .set(Math.cos(angle), Math.sin(angle), 0.26)
        .multiplyScalar(size * (0.4 + Math.random() * 0.8))
    })
    const ball = effect(0xff7722, 0.42, where, size * 1.55, vec(), flare)
    ball.flame = true
    for (let i = 0; i < 12; i++) {
      const dir = vec(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.4).normalize()
      const puff = effect(
        i % 3 ? 0xff5517 : 0xffd674,
        0.2 + Math.random() * 0.43,
        where,
        size * (0.3 + Math.random() * 0.56),
        dir.multiplyScalar(size * 0.43),
      )
      puff.flame = true
    }
    const shock = effect(0xffbb79, 0.28, where, size * 3)
    shock.thin = 0.028
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * 2 * Math.PI
      const dir = vec(Math.cos(angle), Math.sin(angle), Math.random() - 0.3)
      const p = effect(
        i % 3 ? 0xff9223 : 0xffeeca,
        0.21 + Math.random() * 0.65,
        where,
        size * (0.09 + Math.random() * 0.25),
        dir.multiplyScalar(size * (0.32 + Math.random() * 1.6)),
      )
      p.thin = 0.05
      p.sprite.material.rotation = angle
    }
    flash.position.copy(where)
    flash.position.z += 4
    flash.intensity = 5000
  }
  let width,
    height,
    recoil = 0,
    damage = 0
  const screenPos = (x, y, z) =>
    vec((x - 0.5) * camera.aspect * flightHeight * z, (0.5 - y) * flightHeight * z, -z).applyMatrix4(
      camera.matrixWorld,
    )
  const project = (point) => {
    const p = point.clone().project(camera)
    return { x: (p.x + 1) * 0.5 * width, y: (1 - p.y) * 0.5 * height }
  }
  const drawBattle = await battlefield(
    renderer,
    gltf,
    scene,
    camera,
    glow,
    project,
    screenPos,
    spark,
    flare,
  )
  const corePos = () => core.getWorldPosition(vec())
  function shoot(point, strength, hit) {
    recoil = strength
    const distance = point.distanceTo(camera.position)
    for (const { vent } of weapons) {
      const origin = vent.getWorldPosition(vec())
      const f = effect(ice, 0.14, origin, 0.43 * strength)
      f.flame = true
      // Tracers are projected between the muzzle and the actual 3D contact.
      for (const color of [ice, 0xffffff]) {
        const beam = effect(
          color,
          strength > 1 ? 0.42 : 0.16,
          point,
          distance * (color === ice ? 0.036 : 0.008) * strength,
        )
        beam.to = point
        beam.gun = vent
      }
    }
    if (hit) explode(point, 0.29 * strength)
    else effect(0x43caff, 0.13, point, distance * 0.05)
  }
  function updateFX(dt) {
    flash.intensity *= Math.exp(-17 * dt)
    for (const d of debris) {
      if (!d.part.visible) continue
      d.life -= dt
      d.part.visible = d.life > 0
      d.part.rotation.x += dt * 6
      d.part.rotation.z += dt * 9
      d.part.material.emissive.setRGB(1, 0.22, 0.019).multiplyScalar(d.life * d.life)
      d.part.position.addScaledVector(d.velocity, dt)
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      const fx = effects[i],
        s = fx.sprite
      const t = (fx.age += dt) / fx.duration
      if (t >= 1) {
        s.visible = false
        effects.splice(i, 1)
        pool.push(s)
        continue
      }
      s.material.opacity = Math.min(1, (1 - t) * 1.65)
      if (fx.to) {
        const a = project(fx.gun.getWorldPosition(v)),
          b = project(fx.to)
        const dx = (b.x - a.x) / height,
          dy = (b.y - a.y) / height
        s.position.copy(screenPos(((a.x + b.x) * 0.5) / width, ((a.y + b.y) * 0.5) / height, 0.45))
        s.scale.set(
          Math.hypot(dx, dy) * 1.15,
          (fx.size / fx.to.distanceTo(camera.position)) * (1 - t),
          1,
        )
        s.material.rotation = Math.atan2(-dy, dx)
      } else {
        s.position.addScaledVector(fx.velocity, dt)
        const k = fx.size * (fx.flame ? 0.55 + 1.05 * t : 1 + t)
        s.scale.set(k, k * (fx.thin || 1), 1)
      }
    }
  }
  function resize(w, h) {
    width = w
    height = h
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2300000 / (w * h))))
    renderer.setSize(w, h, false)
  }
  function reset() {
    recoil = damage = 0
    updateFX(2)
  }
  function draw(state, dt) {
    const { time, roll, charge, beat, idle, targets, broken } = state
    const t = idle ? 0 : time
    const sway = performance.now() * 0.0006
    const aspect = Math.min(1, camera.aspect / 0.6)
    recoil *= Math.exp(-12 * dt)
    damage *= Math.exp(-9 * dt)
    const flight = t * 23 + smooth((t - 8) / 4) * 55 + smooth((t - 14) / 6) * 55
    const side = smooth((t - 7.55) / 2.9)
    const travel = smooth((t - 14) / 6)
    camera.position.set(
      roll * 43 + Math.sin(t * 0.5) * 4 + damage * Math.sin(80 * t),
      Math.cos(t * 0.65) * 5 - 16 * side + 12 * travel,
      -flight,
    )
    camera.rotation.set(
      0.014 * Math.sin(t * 0.8) + 0.009 * recoil,
      0.03 * Math.sin(0.6 * t) - roll * 0.04,
      -0.085 + 0.035 * Math.sin(t * 0.9) + state.bank,
    )
    const q = state.q
    const flyby = smooth((q - 56) / 6)
    const approach = smooth((q - 80) / 9)
    const exit = q >= 249.3
    renderer.toneMappingExposure = q >= 180 && q < 249.5 ? 0.54 : 1.25
    const drift = smooth((q - 54) / 6)
    camera.position.x = camera.position.x * (1 - drift) + state.laneX * 8.3 * smooth((150 - q) / 4)
    camera.position.y *= 1 - drift
    camera.rotation.x *= 1 - drift
    camera.rotation.y *= 1 - drift
    camera.rotation.z =
      camera.rotation.z * (1 - drift) + drift * (state.bank + 0.035 * Math.sin(q * 0.32))
    if (exit) camera.rotation.z = 0.35 * Math.sin((q - 249.3) * 0.6)
    camera.fov = 54 + recoil * 1.4 + Math.abs(state.bank) * 10 + beat * 0.32
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    world.position.z = -3200 - Math.max(0, flight - 570)
    for (const flare of [star, halo, streak]) flare.position.z = -2600 - Math.max(0, flight - 570)
    world.rotation.y = 1.95 + t * 0.004
    key.intensity = 4.1 + beat * 0.6
    ring.position.set(-7, 12, -156)
    ring.rotation.set(-0.25, 0.42, -0.32 + t * 0.039)
    ring.scale.setScalar(0.96)
    dock.position.set(-22, -6, -528)
    dock.rotation.set(0.2, -0.32, 0.47 - t * 0.046)
    dock.scale.setScalar(1.51)
    station.position.set(255 * aspect + 145 * side, 148, -860)
    station.rotation.set(0.22, -0.42, 0.2 + t * 0.035)
    station.scale.setScalar(0.46)
    if (q > 65) {
      const reveal = smooth((q - 80) / 17)
      station.position.set(230 - 290 * reveal, 105 - 80 * reveal, -flight - 630)
      station.scale.setScalar(0.46 + reveal * 0.62)
    }
    station.visible = q < 151 || exit
    ring.visible = q < 46
    dock.visible = q < 72 || (q > 125 && q < 157)
    if (q > 125) {
      dock.position.set(0, 0, -flight - ((150 - q) * 10 + 35))
      dock.scale.setScalar(0.42)
      dock.rotation.set(0, 0, q * 0.047)
    }
    carrier.position.set(-45 * aspect + 46 * side, 98 - 126 * side, -644 - 180 * travel)
    carrier.rotation.set(
      -0.14 + 0.09 * side,
      -0.12 * (1 - side) + 0.26 * roll - 0.58 * travel,
      0.27 + 0.08 * Math.sin(t * 0.4),
    )
    carrier.scale.setScalar(1.12)
    carrier.visible = q < 104 || exit
    if (q >= 56 && !exit) {
      carrier.position.lerp(vec(0, -101 - approach * 170, -flight - 130 - 24 * Math.cos(q * 0.2)), flyby)
      carrier.rotation.y *= 1 - flyby
      carrier.rotation.x *= 1 - flyby
      carrier.rotation.z *= 1 - flyby
      carrier.scale.setScalar(1.12 + 0.14 * flyby)
    }
    if (exit) {
      const out = smooth((q - 249.3) / 10)
      carrier.position.set(-out * 105, -out * 98, -flight - 250 - out * 250)
      carrier.rotation.set(0.12 + out * 0.6, -0.23 - out * 0.83, 0.32 + out)
      carrier.scale.setScalar(1.13)
    }
    // Separate the freighter's original armour and drive assemblies during the escape.
    const breakup = exit ? smooth((q - 250) / 9) : 0
    carrier.children[0].children.forEach((part, i) => {
      if (!part.isMesh) return
      part.position.set(
        Math.sin(i * 3.75) * 74 * breakup,
        Math.cos(i * 3.75) * 68 * breakup,
        Math.sin(i) * 80 * breakup,
      )
      part.rotation.set(
        0.33 * Math.cos(i) * breakup,
        0.55 * Math.sin(i) * breakup,
        0.34 * Math.sin(i * 2) * breakup,
      )
    })
    carrier.updateMatrixWorld()
    reactor.material.opacity = broken ? 0 : 0.64 + 0.28 * beat
    core.material.opacity = broken ? 0 : 0.8 + 0.2 * beat
    reactor.scale.setScalar((46 + beat * 17 + charge * 60) * aspect)
    core.scale.setScalar(26 + charge * 25)
    for (const { gun, sign, vent } of weapons) {
      const x = 0.29 * camera.aspect + 0.17
      gun.position.set(sign * x, -0.33 - recoil * 0.017, -0.69 + recoil * 0.046)
      gun.rotation.set(-0.014, sign * (0.18 + 0.15 * camera.aspect), sign * -0.24)
      vent.position.set(sign * (0.27 * camera.aspect + 0.041), -0.282, -1.14 + recoil * 0.045)
      vent.material.opacity = 0.5 + charge * 0.42 + beat * 0.32
      vent.scale.setScalar(0.15 + charge * 0.28 + beat * 0.045)
    }
    allies.forEach((ship, i) => {
      ship.visible = q < 85 || exit
      const sign = pair[i],
        progress = (t + i * 3.2) % 6.3
      ship.position.set(
        sign * (37 + progress * 11) * aspect,
        20 + progress * 8,
        -flight - 65 - progress * 68,
      )
      ship.rotation.set(0.08, -sign * 0.12, sign * 0.45)
    })
    for (const [i, enemy] of enemies.entries()) {
      const target = targets[i]
      enemy.ship.visible = !!target && (state.phase === 'intro' || state.phase === 'echo')
      if (!enemy.ship.visible) continue
      const { age, side, distance, solo } = target
      const x =
        0.5 + side * (solo ? 0.095 : 0.235) + 0.028 * Math.sin(sway * 2 + i) + side * 0.09 * (1 - age)
      const y = 0.505 + side * 0.054 + 0.02 * Math.sin(2 * sway + i) - 0.09 * (1 - age)
      enemy.ship.position.copy(screenPos(x, y, distance))
      const span = Math.min(width * 0.42, height * 0.246) * (solo ? 1.14 : 0.77)
      const scale = ((((span * flightHeight) / height) * distance) / 21) * (0.68 + 0.32 * age)
      enemy.ship.scale.setScalar(scale * (i ? 1 : 0.255))
      enemy.ship.rotation.set(
        (i ? 0.62 : 0.39) + 0.08 * Math.cos(sway),
        -0.2 * side + 0.09 * Math.sin(sway) - 0.39,
        side * -0.21 + 0.12 * Math.cos(sway + i) + 0.28,
      )
      enemy.lamp.material.opacity = 0.72 + 0.28 * beat
      target.point = enemy.ship.position.clone()
      target.screen = project(target.point)
      target.size = span * (0.68 + 0.32 * age)
    }
    for (let i = 0; i < dust.length; i += 3) {
      dust[i + 2] += dt * (idle ? 3 : 36 + beat * 14)
      if (dust[i + 2] > 170) dust[i + 2] -= 170
    }
    motes.position.set(camera.position.x, 0, -flight - 170)
    dustGeometry.attributes.position.needsUpdate = true
    const point = corePos()
    const ramp = smooth((t - 8.32) / 1.82) * (1 - smooth((t - 10.83) / 0.56))
    const discharge = smooth((t - 10.2) / 0.23) * (1 - smooth((t - 10.84) / 0.4))
    const portCharge = state.phase === 'hold' ? charge : 0
    for (const port of portLights) {
      port.material.opacity = broken ? 0.06 : 0.47 + beat * 0.22 + ramp * 0.55
      port.scale.setScalar(47 + beat * 9 + ramp * 52)
    }
    for (const mesh of carrier.children[0].children) {
      if (mesh.material?.name === 'EF_EngineCyan')
        mesh.material.emissiveIntensity = broken ? 0.03 : 1.25 + beat * 0.58 + discharge * 2
    }
    const origin = project(point)
    const aim = project(vec(0, -34, camera.position.z - 67))
    for (const [i, beam] of beamLayers.entries()) {
      beam.visible = ramp > 0
      if (!beam.visible) continue
      const dx = (aim.x - origin.x) / height,
        dy = (aim.y - origin.y) / height
      beam.position.set(
        ((origin.x + aim.x - width) * 0.23 * flightHeight) / height,
        ((height - origin.y - aim.y) * 0.23 * flightHeight) / height,
        -0.46,
      )
      beam.scale.set(1.52 * Math.hypot(dx, dy) + 0.16, (0.03 + discharge * 0.28) * [1, 0.36, 0.1][i], 1)
      beam.material.rotation = Math.atan2(-dy, dx)
      beam.material.opacity = ramp
    }
    if (ramp > 0 || portCharge > 0) {
      reactor.scale.setScalar(75 + 130 * ramp + portCharge * 40)
      core.scale.setScalar(42 + 70 * ramp + portCharge * 26)
    }
    state.core = { point, screen: project(point) }
    drawBattle(state, -flight)
    updateFX(dt)
    renderer.render(scene, camera)
  }
  return {
    draw,
    resize,
    reset,
    shoot,
    explode,
    hit() {
      damage = 1
    },
    project,
    screenPos,
  }
}
