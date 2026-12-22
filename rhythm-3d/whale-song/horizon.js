import * as T from 'three'
import { blooms, forks, crests } from './movements.js'
const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
const clamp = (x) => Math.max(0, Math.min(1, x))
const up = new T.Vector3(0, 1, 0)
const vtx = `varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function glowCircle(color) {
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { tone: { value: new T.Color(color) }, alpha: { value: 0.85 }, solid: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: vtx,
      fragmentShader: `varying vec2 v;uniform vec3 tone;uniform float alpha,solid;
  void main(){float r=length(v-.5)*2.;float a=abs(r-.82);
  float k=mix(.9*exp(-110.*a)+.41*exp(-18.*a),pow(max(0.,1.-r),2.),solid);
  gl_FragColor=vec4(tone,alpha*k);}`,
    }),
  )
  return m
}
function lanterns(root, model, rand) {
  let src
  model.scene.traverse((m) => {
    if (m.isMesh) src = m
  })
  const bodies = Array.from({ length: 30 }, (_, i) => {
    const primary = i < blooms.length
    const tone = primary ? 0xff83de : i % 2 ? 0x7760fa : 0x22c7ef
    const material = new T.ShaderMaterial({
      uniforms: {
        tone: { value: new T.Color(tone) },
        skin: { value: src.material.map },
        strength: { value: 0 },
        fade: { value: 1 },
        tm: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;varying float edge;varying float height;uniform float tm;
    void main(){v=uv;vec3 p=position;height=p.y/.4;
    p.x+=.03*sin(12.*p.y+tm*1.85)*pow(1.-height,2.);
    vec4 pos=modelViewMatrix*vec4(p,1.);
    edge=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-pos.xyz))),1.8);
    gl_Position=projectionMatrix*pos;}`,
      fragmentShader: `varying vec2 v;varying float edge;varying float height;
    uniform float strength,fade;uniform vec3 tone;uniform sampler2D skin;
    void main(){vec3 albedo=texture2D(skin,v).rgb;float a=dot(albedo,vec3(.34,.45,.21));
    vec3 c=mix(tone,vec3(.86,1.,1.),edge*.69+strength*.46)*(.69+a+.65*strength);
    gl_FragColor=vec4(c+albedo*.56,(.65+.29*edge)*fade*smoothstep(.01,.36,height));}`,
    })
    const body = new T.Mesh(src.geometry, material),
      group = new T.Group()
    group.add(body)
    root.add(group)
    body.position.y = -0.31
    const halo = glowCircle(tone)
    halo.material.uniforms.solid.value = 1
    halo.scale.setScalar(0.36)
    group.add(halo)
    const ring = primary ? glowCircle(0xffdf86) : null
    if (ring) group.add(ring)
    return { group, body, ring, halo, u: material.uniforms, r: rand(), h: rand(), p: rand() }
  })
  return (t, z, fx) => {
    const phase = smooth(t, 44, 45.6) * (1 - smooth(t, 57.2, 60))
    for (const [i, j] of bodies.entries()) {
      const { group, body, ring, halo, u, r, h, p } = j
      const d = blooms[i] - t
      group.visible = phase > 0 && (!ring || (d < 2.55 && d > -0.94))
      if (!group.visible) continue
      const status = fx.flags[i]
      const hit = ring && status === 1
      const bright = ring ? Math.exp(-6 * Math.abs(d)) : 0.14 * (sin(i + t * 3) + 1)
      const fade =
        phase *
        (ring && !status && i !== fx.at ? 0.4 : 1) *
        (ring ? smooth(2.55 - d, 0, 0.7) * smooth(d, -0.94, -0.25) : 0.52)
      const stretch = 1 + 0.07 * sin(PI * t * 2 + i) + bright * 0.21
      const s = ring ? 7 : 3 + 8 * r
      const dist = (i * 5.73 - t * 3.2 + 180) % 29
      const lane = [-1, 1, 0, 1, -1, 1, 0][i]
      const x = ring
        ? lane * (1 + Math.max(0, d) * 0.64) + 0.2 * sin(t * 2)
        : Math.sign(0.5 - r) * (2.9 + 6 * p + sin(t + h))
      group.position.set(
        x,
        ring ? 1.36 + sin(t * 1.5) * 0.23 + (hit ? Math.max(0, -d) * 4 : 0) : h * 13 - 6 + sin(t * 0.9 + i),
        z - (ring ? 5.6 + d * 4 : dist - 3),
      )
      group.scale.setScalar(s)
      body.scale.set(stretch, 1.95 - stretch, stretch)
      body.position.y = -0.31 * body.scale.y
      body.rotation.z = 0.15 * sin(t + r * 40)
      u.tm.value = t + i
      u.fade.value = fade
      u.strength.value = hit ? 0.73 : bright
      halo.material.uniforms.alpha.value = fade * (0.82 + bright * 0.62)
      if (ring) {
        ring.visible = !status && i === fx.at
        ring.scale.setScalar(0.179 + clamp(d / 1.38) * 0.19)
        ring.material.uniforms.alpha.value = fade * (0.96 + bright)
        ring.material.uniforms.tone.value.set(d < 0.32 ? 0xfff7ad : 0xc582ff)
      }
    }
  }
}
function whirlpool(root, side, rand) {
  const flow = new T.Group()
  root.add(flow)
  const tint = side < 0 ? 0x3dffed : 0xffac4a
  const rim = glowCircle(tint),
    pulse = glowCircle(0xfff0be)
  flow.add(rim, pulse)
  const count = 2360,
    points = []
  for (let i = 0; i < count; i++) points.push(rand() * PI * 2, rand(), rand())
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const vort = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        tm: { value: 0 },
        tone: { value: new T.Color(tint) },
        side: { value: side },
        alpha: { value: 1 },
      },
      vertexShader: `uniform float tm,side;varying float f;
 void main(){
 float k=fract(position.y+tm*.48),d=1.-k;
 float a=position.x+side*(tm*1.9+d*4.);
 float r=1.31+position.z*.48+sin(a*6.+tm)*.103+d*.9;
 vec3 p=vec3(cos(a)*r+side*d*2.,sin(a)*r+side*d*2.,-d*11.);
 vec4 eye=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;gl_PointSize=clamp((19.+position.z*18.)/-eye.z,1.,11.);f=k;}`,
      fragmentShader: `uniform vec3 tone;uniform float alpha;varying float f;
 void main(){gl_FragColor=vec4(tone,.86*f*alpha*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  vort.frustumCulled = false
  flow.add(vort)
  // Water ribbons curl into the two channels. Keep their centres open for the whale.
  const tunnel = new T.CylinderGeometry(2.69, 1.55, 14, 56, 20, true)
  tunnel.rotateX(-PI / 2)
  const wall = new T.Mesh(
    tunnel,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: vort.material.uniforms,
      vertexShader: `uniform float side;varying vec2 v;void main(){
    v=uv;vec3 p=position;
    p.xy+=side*vec2(2.4,1.75)*smoothstep(-1.,6.9,-p.z);
    p.z-=7.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
      fragmentShader: `uniform vec3 tone;uniform float tm,side,alpha;varying vec2 v;
    void main(){
      float a=6.283185*v.x+side*(v.y*5.5-tm*1.8);
      float ribbons=sin(9.*a+.49*sin(3.*a+tm+v.y*17.));
      float l=pow(max(0.,ribbons),7.)*.4+.11+.16*sin(5.*a+tm);
      gl_FragColor=vec4(tone,max(0.,l)*alpha*smoothstep(0.,.16,v.y)*(1.-smoothstep(.73,1.,v.y)));
    }`,
    }),
  )
  flow.add(wall)
  return (t, z, fx) => {
    flow.visible = t >= 58 && t < 74
    if (!flow.visible) return
    const [a, b] = forks[fx.at],
      active = side === fx.route
    const blend = smooth(t, a - 3, a - 2.25) * (1 - smooth(t, b + 0.33, b + 1.55))
    const opacity = blend * (!fx.route || active ? 1 : 0.27)
    const rush = smooth(t, a - 0.2, b + 0.92)
    flow.position.set(side * (2.53 + 0.72 * rush), side * 1.08 * (1 + rush) + 0.37, z - 10 + 13 * rush)
    rim.scale.setScalar(1.87)
    pulse.scale.setScalar(1.87 + 1.32 * clamp((t < a + 0.33 ? a - t : b - t) / 1.15))
    const beat = Math.max(0, 1 - Math.min(Math.abs(a - t), Math.abs(b - t)) / 0.35)
    pulse.material.uniforms.alpha.value = opacity * (0.74 + beat)
    rim.material.uniforms.alpha.value = opacity * (0.84 + beat)
    vort.material.uniforms.tm.value = t
    vort.material.uniforms.alpha.value = opacity * (1 + beat + Number(active))
  }
}
// Reflect the HDR sky in a displaced water surface. World-space wave derivatives
// give the wave highlights a different shape as the camera clears the water.
function surface(root, map, rand) {
  const u = { sky: { value: map }, tm: { value: 0 } }
  const sampleSky = `uniform sampler2D sky;
 vec3 sunset(vec3 dir){
 vec2 p=vec2(.585+atan(dir.x,-dir.z)/6.283,.5+asin(clamp(dir.y,0.,1.))/3.142);
 vec3 c=texture2D(sky,p).rgb*vec3(1.61,.71,.45);
 return pow(c/(.82+c),vec3(.52));}`
  const sky = new T.Mesh(
    new T.SphereGeometry(78, 42, 25),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: sampleSky + `varying vec3 v;void main(){gl_FragColor=vec4(sunset(normalize(v)),1.);}`,
    }),
  )
  const geo = new T.PlaneGeometry(110, 110, 212, 212)
  geo.rotateX(-PI / 2)
  const ocean = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `varying vec3 p;uniform float tm;void main(){
 p=position;p.y+=.126*sin(p.x*1.72+p.z+tm*2.5)+.087*cos(2.55*p.z+tm*3.17)+.075*sin(p.x*.6-tm);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:
        sampleSky +
        `varying vec3 p;uniform float tm;
 void main(){
 vec3 n=normalize(vec3(-.21672*cos(p.x*1.72+p.z+tm*2.5)-.045*cos(p.x*.6-tm),1.,-.126*cos(p.x*1.72+p.z+tm*2.5)+.222*sin(2.55*p.z+tm*3.17)));
 n.xz+=vec2(.092*cos(p.z*11.+p.x*4.+tm*4.+sin(7.*p.x+p.z)),.135*sin(p.x*9.+p.z*6.-tm*5.+1.8*cos(p.x*4.-p.z*9.)));
 vec3 eye=normalize(p-cameraPosition),r=reflect(eye,normalize(n));
 vec3 c=mix(vec3(.035,.175,.23),sunset(r),.18+.56*pow(1.-abs(eye.y),3.));
 c+=vec3(1.,.76,.39)*pow(max(0.,dot(r,normalize(vec3(.094,.104,-1.)))),230.);
 gl_FragColor=vec4(c,1.);}`,
    }),
  )
  root.add(sky, ocean)
  const drops = new T.BufferGeometry(),
    arr = []
  for (let i = 0; i < 2100; i++) arr.push(rand() * PI * 2, rand(), rand())
  drops.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
  const spray = new T.Points(
    drops,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: u,
      vertexShader: `uniform float tm;varying float f;void main(){
 float s=tm-(position.z>.43?2.48:0.)-position.y*.36;
 float r=.65+max(s,0.)*(position.z*2.+1.);
 vec3 p=vec3(cos(position.x)*r+(position.z>.43?1.9:-1.8)+floor(3.*fract(position.z*8.)) * 3.1-3.1,s*(2.+position.y*6.4)-5.*s*s,sin(position.x)*r-4.*floor(3.*fract(position.z*8.)));
 f=s>0.&&p.y>0.?.56:0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=2.+position.z*6.;}`,
      fragmentShader: `varying float f;void main(){gl_FragColor=vec4(1.,.92,.73,f*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  spray.frustumCulled = false
  root.add(spray)
  return (t) => {
    u.tm.value = t - 86.36
  }
}
export function openSea({ scene, camera, models, Whales, sky, rand, sun, rim, glints, spark }) {
  const ocean = new T.Group(),
    air = new T.Group()
  scene.add(ocean, air)
  const skyMeshes = scene.children.filter(
    (c) => c.isMesh && c.material.isShaderMaterial && [12, -10].includes(c.renderOrder),
  )
  const jelly = lanterns(ocean, models[9], rand)
  const streams = [-1, 1].map((s) => whirlpool(ocean, s, rand))
  const surfaceTime = surface(air, models[10], rand)
  const pod = Whales.map((w) => w.group)
  const wave = glowCircle(0xffcf61),
    peak = glowCircle(0x80f9ff)
  ocean.add(wave, peak)
  let x = 0,
    y = 0
  return function update(t, fx, dt, flash, crash) {
    const above = t >= 86.46 && fx?.launches > 0
    air.visible = above
    ocean.visible = t >= 44 && !above
    for (const m of skyMeshes) m.visible = !above
    sun.color.set(above ? 0xffbe76 : 0xfff7d6)
    rim.color.set(above ? 0xff944f : 0x72eeff)
    if (t < 44) {
      x = y = 0
      pod[1].visible = true
      return
    }
    const [baby, mother, friend] = pod
    friend.visible = t >= 73
    if (above) {
      surfaceTime(t)
      glints.visible = spark.visible = false
      const time = t - 86.46
      camera.position.set(0, 1.72 + 0.22 * time, 14 + 0.36 * time)
      camera.lookAt(0, 2.55, 0)
      pod.forEach((w, i) => {
        const r = clamp((time - [0, 0.22, 0.46][i]) / [2.86, 2.64, 2.36][i])
        const h = i ? 3.55 : 3.7 + fx.launches * 0.75
        w.position.set(
          (i === 1 ? -3.4 : i === 2 ? 3.45 : 0) + 4.1 * (r - 0.5),
          -1.6 + 4 * h * r * (1 - r) - 3.4 * smooth(r, 0.855, 1),
          -i * 4.35,
        )
        w.rotation.set(1.08 - 2.24 * r, -1.13 + 0.12 * i, 0.42 * sin(r * PI), 'YXZ')
      })
      return
    }
    const z = -100 - (t - 44) * 4.55
    const pulse = Math.exp(-Math.max(0, t - fx.kick) * 2.58)
    const blend = smooth(t, 44, 45.6)
    const j = t >= 58 && t < 74 ? fx.at : -1
    const path = j >= 0 ? fx.route * (1 - smooth(t, forks[j][1] + 0.13, forks[j][1] + 1.55)) : 0
    const lift = t >= 74 ? smooth(t, 74, 76) : 0
    const crest = t >= 74 ? crests[fx.at] : 0
    const jump = t >= 74 && fx.flags[10 + fx.at] > 0 ? sin(PI * clamp((t - crest + 0.15) / 1.27)) : 0
    const accel = t >= 74 ? jump * 2.1 - fx.power * 0.98 : 0
    const desired = t < 58 ? 0.58 * sin((t - 44) * 1.26) + pulse * fx.lane * 1.3 : path * 3.24
    x = T.MathUtils.damp(x, desired, 4.5, dt)
    y = T.MathUtils.damp(y, path * 2.04 + accel + pulse * 0.92, 6, dt)
    const tilt = 0.18 * sin(t * 1.18)
    baby.position.set(x, y + 0.1 * sin(t * 2.1), z + 1.63 * crash - pulse * 2.15)
    baby.rotation.set(
      0.06 + lift * 0.46 + accel * 0.24,
      -0.146 * desired + tilt * 0.68,
      -0.11 * desired + crash * 0.5,
      'YXZ',
    )
    mother.position.set(4.6 * cos(t * 0.43), 1 + sin(t * 1.35) + lift * 3, z - 12.3)
    mother.rotation.set(lift * 0.5, 0.32 * sin(t * 0.43), 0.14 * sin(t * 1.31), 'YXZ')
    mother.visible = t < 46 || t > 72.6
    if (friend.visible) {
      friend.position.set(-4.2, 3.1 + cos(t), z - 15.4)
      friend.rotation.set(lift * 0.62, -0.21, 0.23, 'YXZ')
    }
    camera.position.set(x * 0.63 + 0.1 * sin(t), 2.43 + y * 0.6 - lift * 4.25, z + 9.35 + lift * 0.35)
    camera.rotation.set(-0.136 + lift * 0.54, -x * 0.012, blend * tilt * 0.19 + path * 0.07, 'YXZ')
    sky.pitch.value = camera.rotation.x * 0.7
    spark.material.uniforms.travel.value = -z
    glints.position.copy(baby.position)
    jelly(t, z, fx)
    streams.forEach((run) => run(t, z, fx))
    wave.visible = peak.visible = t >= 74 && t < 86.44
    if (wave.visible) {
      const progress = clamp((crest - t) / 2.45)
      wave.position.set(0, 6.35, z - 6)
      peak.position.copy(wave.position)
      wave.quaternion.copy(camera.quaternion)
      peak.quaternion.copy(camera.quaternion)
      wave.scale.setScalar(2.46 + progress * 3.85)
      peak.scale.setScalar(2.46)
      peak.material.uniforms.alpha.value = 0.49 + fx.power * 0.67
      const ready = Math.abs(crest - t) < 0.28
      wave.material.uniforms.tone.value.set(ready ? 0xffeba9 : 0xffae3d)
      wave.material.uniforms.alpha.value =
        (ready ? 2.8 : 1.07) * (1 - smooth(t, crest + 0.36, crest + 0.81))
      peak.material.uniforms.alpha.value *= 1 - smooth(t, crest + 0.36, crest + 0.81)
    }
  }
}
