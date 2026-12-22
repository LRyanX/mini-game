import { HDRLoader } from '../rhythm-runtime/vendor/addons/loaders/HDRLoader.js'
import { openSea } from './horizon.js'
import * as T from 'three'
import { GLTFLoader } from '../rhythm-runtime/vendor/addons/loaders/GLTFLoader.js'
const sin = Math.sin,
  cos = Math.cos,
  clamp = T.MathUtils.clamp
const abyss = { value: 0 },
  current = { value: 0 },
  rise = { value: 0 }
const time = { value: 0 },
  pulse = { value: 0 }
const ripples = `uniform float abyss,current,rise;
vec3 waterColor(float h){
 vec3 base=mix(vec3(.008,.11,.26),vec3(.04,.67,.81),smoothstep(-.41,.33,h));
 vec3 night=mix(vec3(.012,.012,.085),vec3(.215,.136,.47),smoothstep(-.4,.4,h));
 vec3 streams=mix(vec3(.008,.045,.134),vec3(.012,.4,.49),smoothstep(-.36,.3,h));
 vec3 dawn=mix(vec3(.01,.15,.27),vec3(.58,.36,.29),smoothstep(-.2,.42,h));
 return mix(mix(base,mix(night,streams,current),abyss),dawn,rise);
}
float caustic(vec2 p){
 vec2 n=p;
 n+=.24*sin(n*1.24+n.yx*.7+tm*.3);
 n+=.46*sin(n.yx*1.6+tm*.83)+.26*cos(n.yx*2.4-tm*.5);
 return pow(max(0.,1.-abs(sin(n.x+cos(n.y+tm*.48))+.68*sin(n.y+n.x*.3-tm*.33))),5.);
}
`
function underwater(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { abyss, current, rise })
    s.uniforms.tm = time
    s.uniforms.swell = pulse
    s.vertexShader =
      'varying vec3 oceanPos;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
  vec4 op=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    op=instanceMatrix*op;
  #endif
  oceanPos=(modelMatrix*op).xyz;
  #include <project_vertex>`,
      )
    s.fragmentShader =
      'varying vec3 oceanPos;uniform float tm,swell;\n' +
      ripples +
      s.fragmentShader
        .replace(
          '#include <opaque_fragment>',
          `
  vec2 uvp=oceanPos.xz+oceanPos.y*.35;
  float net=caustic(uvp*2.1)*.51+caustic(uvp*2.83+.5)*.24;
  float up=max(0.,dot(normal,mat3(viewMatrix)*vec3(.25,.95,.1)));
  float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
  outgoingLight*=vec3(.78,.98,1.)*(.92+net*up*(1.55+swell));
  outgoingLight+=vec3(.16,.59,.66)*edge*(.12+.24*up);
  #include <opaque_fragment>`,
        )
        .replace(
          '#include <fog_fragment>',
          `
 float elev=normalize(oceanPos-cameraPosition).y;
 float fogAmount=1.-exp(-.00152*vFogDepth*vFogDepth);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,waterColor(elev*.88)+vec3(.005,.024,.025),fogAmount);
 `,
        )
  }
}
const vert = `varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`
function atmosphere(scene) {
  const vs = { abyss, current, rise, tm: time, swell: pulse, ratio: { value: 1 }, pitch: { value: 0 } }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      uniforms: vs,
      vertexShader: vert,
      fragmentShader:
        `
 varying vec2 st;uniform float tm,ratio,pitch,swell;` +
        ripples +
        `
 void main(){
 vec2 p=(st-.5)*vec2(ratio,1.);p.y+=pitch;
 float sun=length(p-vec2(.066,.444));
 vec3 c=waterColor(p.y);
 c+=vec3(.20,.28,.21)*(1.-rise*.75)*exp(-sun*6.);
 if(p.y>.025){
 vec2 uv=vec2(p.x,.86)/p.y;
 float sea=caustic(uv*4.6)+.6*caustic(uv*8.+tm*.23)+.55*caustic(uv*13.3);
 c+=mix(1.,.08,abyss*(1.-.27*rise))*vec3(.39,.47,.42)*(sea-.44)*smoothstep(.08,.35,p.y);
 c+=vec3(1.,.92,.68)*(.55-rise*.28)*exp(-sun*12.);
 }
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  scene.add(sky)
  const rays = new T.Mesh(
    sky.geometry,
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
      uniforms: vs,
      vertexShader: vert,
      fragmentShader: `
 varying vec2 st;uniform float tm,ratio,pitch,swell;
 void main(){
 vec2 p=(st-.5)*vec2(ratio,1.);p.y+=pitch;
 float a=(p.x-.16)/max(.3,1.01-p.y);
 float f=sin(a*38.+tm*.31)+sin(a*84.-tm*.44)*.63+.33*sin(a*225.+tm*.45)+.28*sin(a*124.+tm*.12);
 float b=pow(max(0.,f*.39+.36),2.)*smoothstep(-.37,.34,p.y)*(.21+.075*swell)*(1.-smoothstep(.42,.75,p.y));
 gl_FragColor=vec4(.61,.97,1.,b);
 }`,
    }),
  )
  rays.frustumCulled = false
  rays.renderOrder = 12
  scene.add(rays)
  return vs
}
export async function build(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const camera = new T.PerspectiveCamera(60, 1, 0.09, 100),
    scene = new T.Scene()
  const sky = atmosphere(scene)
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.fov = clamp(60 + (0.5 - camera.aspect) * 46, 52, 74)
    camera.updateProjectionMatrix()
    sky.ratio.value = camera.aspect
    renderer.setPixelRatio(Math.min(1.7, devicePixelRatio))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  scene.fog = new T.FogExp2(0x097ea1, 0.047)
  scene.add(new T.HemisphereLight(0xc9faff, 0x4886b2, 1.43))
  const sun = new T.DirectionalLight(0xfff7d6, 2.5)
  sun.position.set(3, 10, -4)
  scene.add(sun)
  const rim = new T.DirectionalLight(0x72eeff, 2.3)
  rim.position.set(-5, 2, -7)
  scene.add(rim)
  const loader = new GLTFLoader()
  const names = [
    'blue',
    'clownfish',
    'coral-branch-pink',
    'coral-reef-cluster',
    'coral-table-orange',
    'kelp-forest-cluster',
    'reef-rock-cluster',
    'sea-rock-arch',
    'underwater-rock-pillar',
  ]
  const [sand, ...models] = await Promise.all([
    new T.TextureLoader().loadAsync('assets/sand.jpg'),
    ...names.map((n) => loader.loadAsync('assets/' + n + '.glb')),
    loader.loadAsync('assets/jellyfish.glb'),
    new HDRLoader().loadAsync('assets/sunset.hdr'),
    loader.loadAsync('assets/blue.glb'),
    loader.loadAsync('assets/blue.glb'),
  ])
  let seed = 438
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const Whales = [models[0], models.at(-1), models.at(-2)].map((g, i) => {
    const group = new T.Group(),
      whale = g.scene
    group.add(whale)
    scene.add(group)
    whale.rotation.y = -Math.PI / 2
    whale.scale.setScalar(i ? 8.9 : 5.75)
    whale.position.y = i ? -0.86 : -0.57
    whale.traverse((m) => {
      if (m.isMesh) {
        m.frustumCulled = false
        underwater(m.material)
        m.material.color.setScalar(i ? 1.45 : 1.82)
      }
    })
    const mixer = new T.AnimationMixer(whale)
    mixer.clipAction(g.animations[0]).play()
    mixer.setTime(i * 4)
    return { group, mixer }
  })
  sand.wrapS = sand.wrapT = T.RepeatWrapping
  sand.repeat.set(9, 26)
  sand.colorSpace = T.SRGBColorSpace
  const bed = new T.PlaneGeometry(90, 210, 60, 140)
  bed.rotateX(-Math.PI / 2)
  const v = bed.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i)
    v.setY(i, -6.35 + sin(z * 0.5 + x * 0.7) * 0.21 + cos(x * 0.94) * 0.26 + Math.min(2, x * x * 0.035))
  }
  bed.computeVertexNormals()
  const floor = new T.Mesh(bed, new T.MeshStandardMaterial({ map: sand, color: 0x79c4ce }))
  underwater(floor.material)
  floor.position.z = -54
  scene.add(floor)
  const object = new T.Object3D()
  function inst(i, count) {
    let model
    models[i].scene.traverse((m) => {
      if (m.isMesh) model = m
    })
    const mat = model.material
    underwater(mat)
    if (i === 2 || i === 3 || i === 4) {
      mat.color.setRGB(2.35, 1.24, 1.14)
      mat.emissive.set(i === 4 ? 0xff863c : 0xff4665)
      mat.emissiveIntensity = 0.21
    }
    if (i === 5) {
      mat.color.setRGB(0.98, 1.42, 0.87)
      const compile = mat.onBeforeCompile
      mat.customProgramCacheKey = () => 'kelp'
      mat.onBeforeCompile = (s) => {
        compile(s)
        s.vertexShader =
          'uniform float tm;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
 transformed.x+=.019*position.y*position.y*sin(instanceMatrix[3].z+tm*1.2+position.y);`,
          )
      }
    }
    const result = new T.InstancedMesh(model.geometry, mat, count)
    scene.add(result)
    return result
  }
  function place(mesh, i, x, y, z, sx, sy, sz, angle, roll = 0) {
    object.position.set(x, y, z)
    object.scale.set(sx, sy, sz)
    object.rotation.set(0, angle, roll)
    object.updateMatrix()
    mesh.setMatrixAt(i, object.matrix)
  }
  // Reef shelves narrow into the trench. Keep a clear channel for the calf.
  const batches = []
  function scatter(id, num, cb) {
    for (let j = 0; j < 7; j++) {
      const mesh = inst(id, num)
      for (let i = 0; i < num; i++) {
        const z = 10 - 22 * j - rand() * 22,
          side = i % 2 ? 1 : -1
        cb(mesh, i, z, side)
      }
      mesh.computeBoundingSphere()
      batches.push([mesh, 10 - 22 * j])
    }
  }
  scatter(8, 8, (m, i, z, d) => {
    const canyon = z < -58 && z > -97
    const s = 2 + rand() * 3
    place(
      m,
      i,
      d * (6 + s + rand() * (canyon ? 1.5 : 6)),
      -7.4,
      z,
      s,
      canyon ? 4 + rand() * 3 : 1 + rand() * 3.5,
      s,
      rand() * 6,
    )
  })
  scatter(6, 12, (m, i, z, d) => {
    const s = 1.7 + rand() * 2.1
    place(m, i, d * (4 + s * 0.9 + rand() * 2), -6.45, z, s, 1 + rand() * 4, s, rand() * 6)
  })
  for (const id of [2, 3, 4, 5])
    scatter(id, id === 5 ? 6 : 8, (m, i, z, d) => {
      const s = id === 5 ? 1 + rand() * 1.14 : 1.12 + rand() * 1.82
      const x = d * (id === 5 ? 4.7 + rand() * 2.7 : 2.83 + rand() * 2.2)
      place(
        m,
        i,
        x,
        -6.28 + Math.min(1.6, x * x * 0.035),
        z,
        s,
        s * (0.92 + rand() * 0.7),
        s,
        rand() * 6,
        d * rand() * 0.29,
      )
    })
  const arch = inst(7, 1)
  place(arch, 0, 0, -7.66, -87.5, 5.8, 4.9, 3.5, 0)
  const fish = inst(1, 46)
  fish.frustumCulled = false
  fish.material.emissive.set(0xff8426)
  fish.material.emissiveIntensity = 0.22
  const school = Array.from({ length: 46 }, () => [rand() * 6.28, 0.55 + rand() * 0.7, rand(), rand()])
  const shower = new T.BufferGeometry(),
    burst = []
  for (let i = 0; i < 180; i++) burst.push(rand() * 6.28, 0.84 + rand() * 1.4, rand())
  shower.setAttribute('position', new T.Float32BufferAttribute(burst, 3))
  const glints = new T.Points(
    shower,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { power: { value: 0 } },
      vertexShader: `uniform float power;varying float fade;
  void main(){
   float a=position.x,r=(.6+(1.-power)*3.5)*position.y;
   vec3 p=vec3(cos(a)*r,sin(a)*r*.51+(1.-power)*position.z*3.,-position.z*3.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=2.+7.*position.z;fade=power;}`,
      fragmentShader: `varying float fade;void main(){vec2 p=gl_PointCoord-.5;
  float a=1.-smoothstep(.0,.48,length(p));
  gl_FragColor=vec4(1.,.91,.48,fade*a);}`,
    }),
  )
  glints.frustumCulled = false
  scene.add(glints)
  const dust = new T.BufferGeometry(),
    a = []
  for (let i = 0; i < 2300; i++) a.push(rand() * 24 - 12, rand() * 18 - 8, rand() * 38)
  dust.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  const spark = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { tm: time, travel: { value: 0 }, swell: pulse },
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float tm,travel,swell; varying float k;
 void main(){vec3 p=position;p.z=mod(p.z+travel,38.)-travel-30.;p.y+=sin(tm*.7+p.x)*.32;p.x+=cos(tm+p.y)*.17;
 vec4 eye=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(24./-eye.z,1.,11.);
 k=(.43+.21*sin(tm*1.7+p.y*47.)+.14*swell)*smoothstep(0.,3.,-eye.z);}`,
      fragmentShader: `varying float k;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.76,1.,1.,k*(1.-smoothstep(.04,.48,r)));}`,
    }),
  )
  spark.frustumCulled = false
  scene.add(spark)
  // Travelling wave fronts on the whales. Keep the insides transparent.
  const rings = Array.from({ length: 6 }, (_, i) => {
    const m = new T.Mesh(
      new T.RingGeometry(0.91, 1, 96),
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { ink: { value: new T.Color() }, opacity: { value: 1 } },
        vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 p;uniform vec3 ink;uniform float opacity;void main(){float d=abs(length(p)-.953);gl_FragColor=vec4(ink,opacity*(.18+.82*exp(-d*130.))*(1.-smoothstep(.036,.046,d)));}`,
      }),
    )
    scene.add(m)
    return m
  })
  const late = openSea({ scene, camera, models, Whales, sky, rand, sun, rim, glints, spark })
  let parentY = 1,
    fishY = 0,
    swim = 0
  return function draw({
    t,
    musicTime,
    pod,
    fx,
    dt,
    ready,
    y,
    dive,
    goal,
    call,
    holding,
    resonance,
    flash,
    crash,
    ended,
  }) {
    swim += dt
    time.value = swim
    const travel = t * 4,
      z = -travel,
      beat = Math.exp(-7 * (musicTime % 0.5))
    pulse.value = beat * 0.4 + flash
    const channel = T.MathUtils.smoothstep(t, 16, 19) * (1 - T.MathUtils.smoothstep(t, 23, 25))
    const home = T.MathUtils.smoothstep(t, 22, 25)
    const prep = ready ? 1 : 1 - T.MathUtils.smoothstep(t, 0, 1.4)
    arch.visible = t > 10.8 && t < 24.72
    const pass = T.MathUtils.smoothstep(t, 21.5, 22.95) * (1 - T.MathUtils.smoothstep(t, 24.3, 25))
    const camH = 2.25 + 0.63 * y - channel * 0.98 - pass * (3.66 + 0.65 * y)
    camera.position.set(
      0.3 * sin(t * 0.67) + prep * 0.83,
      camH + 0.07 * sin(swim * 1.8),
      z + 8.55 + prep * 0.44 - pass * 1.35,
    )
    const through = Math.min(0.41, Math.atan2(y - camH, 8.55 - pass * 1.35) + 0.055)
    camera.rotation.set(
      T.MathUtils.lerp(-0.132 - 0.003 * prep + 0.006 * y, through, pass),
      0.012 * sin(t * 0.73) + 0.064 * prep,
      -0.012 * sin(t),
      'YXZ',
    )
    sky.pitch.value = camera.rotation.x * 0.71
    spark.material.uniforms.travel.value = travel
    for (const [m, at] of batches) m.visible = at + travel < 31 && at + travel > -43
    const baby = Whales[0].group,
      mother = Whales[1].group
    baby.position.set(
      -0.19 + 0.26 * sin(swim * 1.26) - home * 0.5,
      y + 0.087 * sin(swim * 1.8),
      z + crash * 1.2,
    )
    glints.position.copy(baby.position)
    glints.visible = flash > 0.01
    glints.material.uniforms.power.value = flash
    baby.rotation.set(
      dive * 0.23 + 0.031 * sin(swim * 2),
      0.18 + 0.14 * sin(swim * 1.17) - home * 0.37 + 0.39 * prep,
      0.09 * cos(swim * 1.24) + crash * 0.35,
      'YXZ',
    )
    parentY = T.MathUtils.damp(
      parentY,
      ready ? 1.67 : t > 17.55 && t < 22.32 ? -2.48 : goal * 1.82 + 1.17,
      5,
      dt,
    )
    mother.position.set(
      (1.78 * cos(t * 0.84) - 1.08 * prep) * (1 - channel) + home * 1.73,
      parentY + 0.16 * cos(swim),
      z - 10.6 + home * 4.4,
    )
    mother.rotation.set(
      0.075 * sin(t * 2),
      -0.45 * cos(t * 0.84) * (1 - channel) - 0.5 * prep + home * 0.5,
      0.15 * sin(swim * 0.81),
      'YXZ',
    )
    Whales.forEach(({ mixer }, i) => mixer.update(dt * (i ? 1.2 : 1.7 + Math.abs(dive))))
    fishY = T.MathUtils.damp(fishY, ready ? 0.26 : goal * 2.28, 7, dt)
    for (let i = 0; i < school.length; i++) {
      const [offset, r, b, c] = school[i],
        angle = offset + swim * (0.55 + 0.16 * c),
        s = 2 + b * 2.7
      const spread = 1 + flash * 0.66
      let x = cos(angle) * r * 3.35 * spread,
        fy = fishY + sin(angle * 2) * 0.28 + (c - 0.5) * 1.21,
        depth = z - 5.9 + sin(angle) * 2.6 * r
      if (i > 29) {
        x = sin(swim * 0.44 + offset) * 5
        fy = 2.5 + b * 4
        depth = z - 13 - c * 6
      }
      place(
        fish,
        i,
        x,
        fy,
        depth,
        s,
        s,
        s,
        angle + Math.PI + 0.19 * sin(9 * swim + i),
        sin(angle * 2) * 0.27,
      )
    }
    fish.instanceMatrix.needsUpdate = true
    for (let i = 0; i < 6; i++) {
      const m = rings[i],
        adult = i < 3,
        a = (musicTime * 0.82 + (i % 3) / 3) % 1
      m.visible = !ready && !ended && (adult ? call : holding || flash > 0.02)
      if (!m.visible) continue
      m.position.copy(adult ? mother.position : baby.position)
      m.position.z -= 0.8 + a * 2.7
      m.rotation.x = -0.28
      const radius = (0.65 + a * (adult ? 3.9 : 2.7)) * (1 + flash * 0.5)
      m.scale.set(radius, radius * 0.42, 1)
      m.material.uniforms.opacity.value = (1 - a) * (0.66 + 0.32 * beat)
      m.material.uniforms.ink.value.set(adult ? 0xffdc82 : resonance || flash > 0 ? 0x69ffeb : 0xff9768)
    }
    const extra = musicTime >= 44
    floor.visible = !extra
    Whales[2].group.visible = false
    spark.visible = true
    fish.visible = !extra
    abyss.value = T.MathUtils.smoothstep(musicTime, 43, 45.6)
    current.value = T.MathUtils.smoothstep(musicTime, 57.2, 59.8)
    rise.value = T.MathUtils.smoothstep(musicTime, 73.4, 80)
    if (extra) {
      for (const [mesh] of batches) mesh.visible = false
      rings.forEach((r) => (r.visible = false))
    }
    late(musicTime, fx, dt, flash, crash)
    if (pod) {
      const enter = T.MathUtils.smoothstep(pod.elapsed, 0, 1.1)
      const kick = Math.max(0, musicTime - pod.last)
      const bank = pod.bank * Math.sin(Math.min(1, kick / 1.25) * Math.PI)
      baby.position.x = T.MathUtils.lerp(baby.position.x, bank * 0.98, enter)
      baby.rotation.y = T.MathUtils.lerp(baby.rotation.y, -bank * 0.32, enter)
      baby.rotation.z += bank * 0.23
      glints.position.copy(baby.position)
      const friend = Whales[2].group
      friend.visible = true
      for (const side of [-1, 1]) {
        const whale = side === 1 ? mother : friend
        const blend = side === 1 ? enter : 1
        const offset = side < 0 ? (1 - enter) * 7 : 0
        const distance = pod.next ? pod.next[0] - musicTime : Infinity
        const active = pod.next?.[1] === side && distance <= 1.22
        const hit = pod.bank === side && kick < 0.56
        const arc = hit ? Math.sin((kick / 0.56) * Math.PI) : 0
        const x = side * (2.28 + offset + 0.1 * cos(swim))
        const h = 1.73 + 0.22 * sin(swim * 1.8 + side) + 0.36 * arc
        whale.position.lerp(new T.Vector3(x, h, z - 10.4 - 0.78 * arc), blend)
        whale.rotation.y = T.MathUtils.lerp(whale.rotation.y, side * (0.075 + 0.06 * sin(swim)), blend)
        whale.rotation.x = T.MathUtils.lerp(whale.rotation.x, 0.04 * sin(swim + side) + 0.13 * arc, blend)
        whale.rotation.z = side * (0.08 * cos(swim) + 0.22 * arc)
        for (let j = 0; j < 3; j++) {
          const ring = rings[(side > 0 ? 0 : 3) + j]
          ring.visible = active || hit
          if (!ring.visible) continue
          const remaining = T.MathUtils.clamp(distance / 1.22, 0, 1)
          const radius = hit
            ? 1.25 + kick * (3 + j * 1.9)
            : 1.36 + (j === 0 ? 0 : remaining * (j === 1 ? 1.08 : 1.22))
          ring.position.set(x, h, z - 8.2)
          ring.rotation.x = -0.14
          ring.scale.set(radius, radius, 1)
          const u = ring.material.uniforms
          u.ink.value.set(hit ? 0x65ffe9 : distance <= 0.1 ? 0xfffcea : 0xffd061)
          u.opacity.value = hit ? 1 - kick / 0.56 : j === 2 ? 0.36 : 1
        }
      }
    }
    renderer.render(scene, camera)
  }
}
