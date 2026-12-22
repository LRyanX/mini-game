import * as T from 'three'
import { bridges, draws, moment, beat } from './song.js'
const clamp = (x) => Math.max(0, Math.min(1, x)),
  pi = Math.PI
const ease = (x) => {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
const meshOf = (o) => o.getObjectByProperty('isMesh', true)
const ranges = bridges.map(({ start, end }) => [start / 2.56, end / 2.56])
export function elevation(t) {
  for (const [a, b] of ranges) {
    if (t < a || t > b) continue
    const k = (t - a) / (b - a)
    return 1.19 * 4 * k * (1 - k)
  }
  return 0
}
const color = (n) => new T.Color(n)
export async function journey(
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
) {
  const [bridge, rock, peak, falls, tree, stone] = await Promise.all(
    [
      'japanese-bridge',
      'cliff-face',
      'mountain-range',
      'waterfall',
      'sakura-tree-large',
      'stone-lantern',
    ].map(async (n) => (await loader.loadAsync('assets/' + n + '.glb')).scene),
  )
  const stage = []
  const place = (src, x, y, d, scale, angle = 0, far = 32) => {
    const o = src.clone()
    o.position.set(x, y, -d)
    o.rotation.y = angle
    if (Array.isArray(scale)) o.scale.set(...scale)
    else o.scale.setScalar(scale)
    scene.add(o)
    stage.push([o, d, far])
    return o
  }
  // End the stone road at the bridge abutments, leaving open water between.
  floor.position.z = -34
  place(floor, 0, 0, 171.9, [1, 1, 1]).rotation.x = -pi / 2
  const extension = stage[0][0]
  extension.scale.y = 1.49
  extension.position.z = -194.4
  stage[0][1] = 194.4
  stage[0][2] = 95
  for (const { start: a, end: b } of bridges) {
    place(bridge, 0, -0.085, (a + b) / 2, [(b - a) / 3.6, 2.54, 3.05], pi / 2, 44)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      place(rock, side * (5.6 + 0.7 * Math.cos(i * 3)), -1, 56 + i * 5.7, 1.57, -side * 1.42 + i * 0.12)
    for (let i = 0; i < 4; i++)
      place(rock, side * (19 - i * 1.3), -5.4, 88 + 12 * i, [3.5, 2.8, 2.7], -side * 1.18, 54)
    place(falls, side * 7.6, -3.4, side === 1 ? 100 : 118, 2.06, -side * 1.11, 42)
    for (let i = 0; i < 7; i++) place(rock, side * 6.2, -4.4, 132 + i * 7.4, 1.52, -side * 1.6)
    for (let i = 0; i < 12; i++) {
      const d = 127 + i * 4.3
      const o = place(stone, side * 1.54, 0, d, 1.22, -side * 0.18, 20)
      glow(o, 0, 0.8, 0.19, 1.32, 1.52)
    }
    for (let i = 0; i < 7; i++) {
      const d = 124 + i * 8.3 + (side > 0 ? 3 : 0)
      place(tree, side * 5.3, -0.08, d, 1.18, i * 2.44)
    }
    for (let i = 0; i < 12; i++) {
      const d = 180 + i * 5.6
      place(
        grove,
        side * (3.86 + 0.37 * Math.sin(i * 4)),
        -0.14,
        d,
        [1.14, 0.72 + 0.32 * Math.sin(i * 0.63), 1.32],
        i * 1.37,
      )
      if (i % 3 === 1) place(tree, side * 5, -0.46, d + 0.7, 1.13, i)
    }
    for (let i = 0; i < 5; i++)
      place(peak, side * (36 + (i % 2) * 6), -8, 185 + 20 * i, [3.7, 2.42, 2.9], side * 0.54, 68)
  }
  place(peak, 0, -7, 263, [5, 2.65, 2.4], 0, 68)
  for (const n of [83, 103, 124]) {
    for (const side of [-1, 1]) {
      const o = place(stone, side * 1.89, -0.25, n, 1.6, side * 0.1)
      glow(o, 0, 0.8, 0.27, 1.48, 1.51)
    }
  }
  // The wooden gates have separate hinge nodes. Failed draws punch through later than clean ones.
  const seals = []
  for (const q of draws.slice(0, 4)) {
    const d = moment(q) * 2.56 + 5.56
    const g = place(gate, 0, -0.1, d, 1.32, 0, 24),
      doors = []
    g.traverse((o) => {
      if (o.name.includes('door_')) doors.push(o)
    })
    for (const side of [-1, 1]) glow(g, side * 1.37, 2.12, 0.65, 1.84, 1.68)
    seals.push({ q, doors, g })
  }
  const body = meshOf(peak)
  body.material.color.set(0x748ba6)
  stone.traverse((o) => {
    if (o.name.includes('glow')) o.material.emissive.set(0xffaa34)
  })
  const water = new T.Mesh(
    new T.PlaneGeometry(74, 90),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform float t;
 void main(){float r=sin(p.z*24.+sin(p.x*8.+t*2.)*1.8+t*2.)+sin(p.z*13.-t*4.-p.x*1.5);
 vec3 c=mix(vec3(.007,.08,.14),vec3(.02,.35,.46),.5+.24*r);
 c+=vec3(.4,.9,1.)*smoothstep(1.75,2.,r)*exp(-abs(p.x-2.)) ;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  water.position.set(0, -2.1, -102)
  water.rotation.x = -pi / 2
  scene.add(water)
  const lantern =
    lights.getObjectByName('japanese-lantern_lamp_left') ||
    lights.children[0].children.find((n) => n.name.includes('lamp_left'))
  const falling = []
  for (let i = 0; i < 4; i++) {
    const root = new T.Group(),
      paper = lantern.clone()
    paper.material = paper.material.clone()
    paper.material.emissive.set(0xff8a32)
    paper.position.set(0, 0.32, 0)
    root.add(paper)
    scene.add(root)
    glow(root, 0, 0, 0.165, 1.1, 1.14)
    falling.push({ root, paper })
  }
  const drift = new T.InstancedMesh(lantern.geometry, lantern.material, 68)
  const obj = new T.Object3D()
  for (let i = 0; i < 68; i++) {
    obj.position.set(
      (i % 2 ? 1 : -1) * (1.85 + ((i * 19) % 7) * 0.7),
      2.7 + ((i * 13) % 6),
      -128 - i * 0.72,
    )
    obj.scale.setScalar(0.53 + (i % 5) * 0.1)
    obj.rotation.z = Math.sin(i) * 0.28
    obj.updateMatrix()
    drift.setMatrixAt(i, obj.matrix)
  }
  scene.add(drift)
  const petals = new T.BufferGeometry()
  const petalPos = new Float32Array(230 * 3)
  petals.setAttribute('position', new T.BufferAttribute(petalPos, 3))
  const scatter = new T.Points(
    petals,
    new T.PointsMaterial({ color: 0xffb4bd, size: 0.044, transparent: true, depthWrite: false }),
  )
  scatter.frustumCulled = false
  scene.add(scatter)
  scatter.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 vec2 v=gl_PointCoord-.5;v.x+=v.y*.53;diffuseColor.a*=1.-smoothstep(.3,.5,length(v*vec2(2.,1.)));`,
    )
  }
  const atmosphere = { dawn: { value: 0 }, rose: { value: 0 } }
  Object.assign(sky.material.uniforms, atmosphere)
  sky.material.fragmentShader =
    'uniform float dawn,rose;' +
    sky.material.fragmentShader.replace(
      'gl_FragColor=vec4(col,1.);',
      `
 col=mix(col,vec3(.46,.115,.21)*exp(-max(0.,n.y)*3.)+vec3(.047,.013,.11),rose);
 float clouds=.017*sin(n.x*47.+n.y*9.)+.012*sin(n.x*12.+n.z*23.);
 vec3 sunrise=mix(vec3(1.,.47,.16),vec3(.13,.36,.61),smoothstep(.05,.48,n.y+clouds));
 float s=length(n-normalize(vec3(-.098,.21,-1.)));
 sunrise+=vec3(1.,.55,.12)*exp(-s*11.)+vec3(1.,.94,.62)*(1.-smoothstep(.07,.074,s));
 gl_FragColor=vec4(mix(col,sunrise,dawn),1.);`,
    )
  const tint = [
    0x265e79, 0x437688, 0x9e5670, 0xffbf8d, 0x8cdcff, 0xffb976, 0xb0e9ff, 0xffe7d8, 0xffe1af, 0xffcbaa,
  ].map(color)
  function draw(t, state, camera, rows, w, h) {
    const d = t * 2.56
    for (const [o, z, far] of stage) o.visible = Math.abs(z - d) < far
    const valley = ease((t - 23) / 7),
      rose = ease((t - 44) / 5),
      dawn = ease((t - 63) / 10)
    scene.fog.color.copy(tint[0]).lerp(tint[1], valley).lerp(tint[2], rose).lerp(tint[3], dawn)
    scene.fog.density = 0.061 - 0.037 * valley + 0.025 * rose - 0.027 * dawn
    atmosphere.dawn.value = dawn
    atmosphere.rose.value = rose
    lunar.visible = t < 47
    blue.color.copy(tint[6]).lerp(tint[7], dawn)
    key.color.copy(tint[4]).lerp(tint[5], rose)
    fill.color.copy(tint[8]).lerp(tint[9], rose)
    blue.intensity = (1.01 + 0.61 * valley + 0.47 * dawn) * (1 - 0.71 * state.power)
    key.intensity = (2.25 + dawn * 1.1) * (1 - 0.7 * state.power)
    fill.intensity = 1.06 + 0.68 * dawn
    drift.visible = d > 105 && d < 180
    drift.position.y = Math.sin(t * 1.7) * 0.21
    water.visible = d > 51 && d < 132
    water.material.uniforms.t.value = t
    for (const { q, doors, g } of seals) {
      if (!g.visible) continue
      const hit = rows.find((r) => r.q === q)?.hit
      const f = ease((t - moment(q) - (hit ? 0.08 : 0.48)) / (hit ? 0.41 : 0.53))
      for (const door of doors) door.rotation.y = Math.sign(-door.position.x) * f * 1.56
    }
    let slot = 0
    for (const row of rows) {
      const dt = row.at - t
      if (row.type !== 'lamp' || dt > 1.75 || dt < -0.57 || slot >= falling.length) continue
      const { root, paper } = falling[slot++]
      root.visible = true
      const travel = clamp(dt / 1.75),
        depth = 2.52 + travel * 6
      const x = row.lane * 0.266 * 1.131 * Math.min(w / h, 1) * 2.52 + camera.position.x
      root.position.set(
        x * (1 + travel * 1.42) + Math.sin(dt * 5) * 0.075,
        camera.position.y - 0.275 + 2.22 * travel + (row.hit ? Math.max(0, -dt) * 7 : Math.min(0, dt) * 2),
        -d - depth,
      )
      root.rotation.z = 0.14 * Math.sin(t * 3.5 + row.q)
      root.scale.setScalar(0.78 + 0.18 * travel)
      paper.material.emissiveIntensity = row.hit ? 6 : 2.3
      const projected = root.position.clone().project(camera)
      row.sx = (w * (1 + projected.x)) / 2
      row.sy = (h * (1 - projected.y)) / 2
    }
    for (; slot < falling.length; slot++) falling[slot].root.visible = false
    scatter.visible = t > 45
    if (scatter.visible) {
      for (let i = 0; i < 230; i++) {
        petalPos[i * 3] = ((i * 13.23) % 12) - 6 + Math.sin(i + t * 1.4)
        petalPos[i * 3 + 1] = 7 - ((i * 11.11 + t * (1.2 + (i % 3) * 0.2)) % 7)
        petalPos[i * 3 + 2] = -d - 0.5 - ((i * 17.18) % 15)
      }
      petals.attributes.position.needsUpdate = true
    }
  }
  return draw
}
