import * as T from 'three'
const v = (...p) => new T.Vector3(...p),
  PI = Math.PI
const sat = (x) => Math.min(1, Math.max(0, x))
// Isolate the central stalk from the five-culm GLB and straighten its slight natural bow.
function isolate(source) {
  const geo = source.geometry.toNonIndexed(),
    { position: p } = geo.attributes,
    attrs = {}
  for (const key of ['position', 'normal', 'uv']) attrs[key] = []
  for (let i = 0; i < p.count; i += 3) {
    const verts = [i, i + 1, i + 2].map((j) => {
      const a = v().fromBufferAttribute(p, j)
      a.x -= 0.0065 * a.y * a.y
      a.z -= 0.0044 * a.y * a.y
      return a
    })
    if (verts.some((a) => Math.hypot(a.x, a.z) > 0.042 || a.y < 0.049 || a.y > 1.932)) continue
    for (let k = 0; k < 3; k++) {
      const a = verts[k]
      attrs.position.push(a.x * 4.5, (a.y - 0.07) * 1.66, a.z * 4.5)
      for (const key of ['normal', 'uv']) {
        let b = geo.attributes[key],
          s = (i + k) * b.itemSize
        attrs[key].push(...b.array.subarray(s, s + b.itemSize))
      }
    }
  }
  geo.dispose()
  return makeGeo(attrs)
}
function makeGeo(attrs) {
  let g = new T.BufferGeometry()
  for (const [k, a] of Object.entries(attrs))
    g.setAttribute(k, new T.Float32BufferAttribute(a, k === 'uv' ? 2 : 3))
  return g
}
// Clip each triangle in object space. UVs and shading normals cross the same plane as the cut.
function split(g, y, slope) {
  const halves = [
    { position: [], normal: [], uv: [] },
    { position: [], normal: [], uv: [] },
  ]
  const { position: p, normal: n, uv: u } = g.attributes
  function read(i) {
    return [p.getX(i), p.getY(i) - y, p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), u.getX(i), u.getY(i)]
  }
  const add = (o, a) => {
    o.position.push(a[0], a[1], a[2])
    o.normal.push(a[3], a[4], a[5])
    o.uv.push(a[6], a[7])
  }
  for (let i = 0; i < p.count; i += 3) {
    let pts = [read(i), read(i + 1), read(i + 2)]
    const d = pts.map((a) => a[1] - a[0] * slope)
    for (let side = 0; side < 2; side++) {
      const tri = []
      for (let j = 0; j < 3; j++) {
        let k = (j + 1) % 3
        if (d[j] >= 0 === !!side) tri.push(pts[j])
        if (d[j] >= 0 !== d[k] >= 0) {
          const f = d[j] / (d[j] - d[k])
          tri.push(pts[j].map((x, l) => x + (pts[k][l] - x) * f))
        }
      }
      for (let j = 2; j < tri.length; j++) {
        add(halves[side], tri[0])
        add(halves[side], tri[j - 1])
        add(halves[side], tri[j])
      }
    }
  }
  return halves.map(makeGeo)
}
export function cedar(source, wood, scene, camera, sword, flash) {
  const stem = isolate(source),
    mat = source.material.clone()
  mat.color.set(0x7dc67d)
  mat.emissive.set(0x011509)
  mat.roughness = 0.46
  // Put longitudinal bamboo grain on the face without disturbing the asset's UV atlas.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: wood }
    shader.vertexShader =
      'varying vec3 localP;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localP=position;')
    shader.fragmentShader =
      'varying vec3 localP;uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 float s=atan(localP.z,localP.x)*.159155+.5;
 vec3 vein=texture2D(grain,fract(vec2(localP.y*.35,s*1.7))).rgb;
 float edge=abs(sin(6.28318*s));
 diffuseColor.rgb*=.55+vein*1.4;
 diffuseColor.rgb*=.82+.18*edge;
 `,
      )
  }
  const cutMat = new T.MeshStandardMaterial({ map: wood, side: T.DoubleSide, emissive: 0x6e4313 })
  const disk = new T.RingGeometry(0.079, 0.136, 28),
    inside = new T.CircleGeometry(0.082, 28)
  const dark = new T.MeshBasicMaterial({ color: 0x352410, side: T.DoubleSide })
  const gold = new T.MeshBasicMaterial({ color: 0xffcb53 }),
    red = new T.MeshBasicMaterial({ color: 0xf12c18 })
  const footprint = new T.PlaneGeometry(1.38, 1.08)
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;void main(){gl_FragColor=vec4(.002,.009,.012,.84*pow(max(0.,1.-2.*length(p)),2.));}`,
  })
  const band = new T.CylinderGeometry(0.155, 0.155, 0.064, 32)
  const trim = new T.TorusGeometry(0.156, 0.009, 6, 36)
  const all = new Set()
  // Compute matching caps during the approach, keeping clipping work off the impact frame.
  const cache = new Map()
  function sliced(height, slope) {
    const id = height.toFixed(4) + '/' + slope.toFixed(3)
    if (!cache.has(id)) cache.set(id, split(stem, height, slope))
    return cache.get(id)
  }
  function release(obj) {
    scene.remove(obj.group)
    all.delete(obj)
    if (obj.halves && !obj.c.draw) for (const mesh of obj.halves) mesh.geometry.dispose()
  }
  function create(c) {
    const group = new T.Group(),
      body = new T.Mesh(stem, mat)
    group.add(body)
    const shadow = new T.Mesh(footprint, shade)
    shadow.rotation.x = -PI / 2
    shadow.position.y = 0.011
    group.add(shadow)
    const ring = new T.Group(),
      m = c.red ? red : gold
    ring.add(new T.Mesh(band, m))
    for (const i of [-1, 1]) {
      const edge = new T.Mesh(trim, m)
      edge.rotation.x = Math.PI / 2
      edge.position.y = i * 0.068
      ring.add(edge)
    }
    group.add(ring)
    scene.add(group)
    const o = { group, body, ring, c }
    all.add(o)
    c.model = o
    return o
  }
  function cut(c, t, slope, dir) {
    const o = c.model
    if (!o || o.halves) return
    o.body.visible = o.ring.visible = false
    const parts = c.draw ? sliced(o.height, slope) : split(stem, o.height, slope)
    o.halves = parts.map((g) => {
      const mesh = new T.Mesh(g, mat)
      mesh.position.y = o.height
      for (const [geo, paint] of [
        [disk, cutMat],
        [inside, dark],
      ]) {
        const end = new T.Mesh(geo, paint)
        end.rotation.order = 'ZXY'
        end.rotation.x = -PI / 2
        end.rotation.z = Math.atan(slope)
        end.scale.x = Math.hypot(1, slope)
        mesh.add(end)
      }
      o.group.add(mesh)
      return mesh
    })
    o.born = t
    o.dir = dir
  }
  const blade = sword.clone()
  blade.material = sword.material.clone()
  blade.material.metalness = 0.37
  blade.material.roughness = 0.2
  blade.material.emissive.set(0x233039)
  blade.material.emissiveMap = blade.material.map
  const hilt = new T.Group()
  hilt.add(blade)
  camera.add(hilt)
  blade.position.set(0, -0.038, 0)
  blade.rotation.x = 1.15
  const axis = v(1, 0, 0)
  const edgeLight = new T.MeshBasicMaterial({
    color: 0xc4ffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const glint = new T.Mesh(blade.geometry, edgeLight)
  glint.scale.set(1.006, 1.06, 1.04)
  blade.add(glint)
  const waves = []
  for (let j = 0; j < 4; j++) {
    const rim = new T.Mesh(
      new T.RingGeometry(0.961, 1, 96),
      new T.MeshBasicMaterial({
        color: j % 2 ? 0xffb852 : 0x88fbff,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      }),
    )
    rim.rotation.order = 'ZXY'
    scene.add(rim)
    waves.push(rim)
  }
  function draw(rows, t, seconds, span, stroke, impact, w, h, state) {
    const z = camera.position.z
    const width = 2 * Math.tan((camera.fov * PI) / 360) * span
    const at = 2.55
    const ratio = Math.min(1, span / 0.5)
    for (const row of rows) {
      if (row.at - t > (row.type === 'draw' ? 2.55 : 1.62) || t - row.at > 1.15) continue
      for (const c of row.items) {
        if (c.expired) continue
        const o = c.model || create(c)
        const lead = row.at - t
        if (!o.halves) {
          const wind = c.wind ? Math.sin(lead * 4.6) * 0.125 : 0
          const dist = at + lead * 2.56 + (c.wave || 0) * 1.45
          const pos = o.group.position
          pos.set((c.x + wind) * width * at, 0, z - dist)
          o.body.material = mat
          if (c.draw) o.ring.visible = !c.wave && !row.hit && state.power < 0.3
          o.height = 1.54 - c.y * at * 1.131
          if (c.draw && lead > 0 && !c.prepared && lead < 2.3 - (c.wave * 0.27 + Math.abs(c.x) * 0.38)) {
            sliced(o.height, -c.slope)
            c.prepared = true
          }
          const scale = c.draw ? 0.628 : 1
          o.group.scale.set(ratio * scale, 1, ratio * scale)
          o.ring.position.y = o.height
          o.ring.rotation.z = -Math.atan(c.slope * ratio)
          o.ring.scale.x = Math.hypot(1, c.slope * ratio)
          if (row.resolved && !c.cut) {
            pos.x += (c.x > 0 ? 1 : -1) * sat((-lead - 0.2) * 3) ** 2 * 2.5
          }
          const p = v(pos.x, o.height, pos.z).project(camera)
          c.sx = ((p.x + 1) * w) / 2
          c.sy = ((1 - p.y) * h) / 2
          c.radius = (h * 0.155 * ratio) / (1.131 * Math.max(0.1, dist))
          c.depth = dist
        }
      }
    }
    for (const o of all) {
      if (o.halves) {
        const elapsed = seconds - o.born
        const age = o.c.draw ? Math.max(0, elapsed - 0.085) * 0.93 : elapsed,
          upper = o.halves[1],
          stump = o.halves[0]
        const fall = sat((age - 0.08) * 1.95) ** 2 * 1.45
        stump.rotation.z = (o.c.x > 0 ? -1 : 1) * fall
        stump.position.x = -Math.sin(stump.rotation.z) * o.height
        stump.position.y = o.height * Math.cos(fall)
        stump.rotation.x = -fall * 0.35
        const sign = o.c.draw ? Math.sign(o.c.x) || o.dir : o.dir
        upper.position.set(
          sign * age * (2.05 + o.c.x * 0.95),
          o.height + age * ((o.c.draw ? 4.6 : 2.9) - age * 6.1),
          -age * 2.1,
        )
        upper.rotation.set(-age * (2.45 + o.c.x), age * 1.9, -sign * age * (3.2 + o.c.x * 2))
        if (age > 0.72) {
          release(o)
          o.c.expired = true
        }
      } else if (o.group.position.z > z - 0.46 || o.c.expired) {
        release(o)
        o.c.expired = true
      }
    }
    const age = seconds - stroke.at
    const f = sat(1 - age / 0.43),
      mix = f * f * (3 - 2 * f),
      swing = sat(age / 0.16)
    const dir = stroke.dir || 1
    let start = v(width * 0.226, -0.171 + 0.004 * Math.sin(seconds * 2.6), -0.57)
    let tip = v(width * 0.147, 0.078 + 0.006 * Math.sin(seconds * 2.6), -0.997)
    if (mix > 0) {
      const slope = stroke.slope || 0
      const k = (swing - 0.53) * dir,
        level = (0.5 - stroke.height) * 0.65
      start.lerp(v(width * (k * 0.44), -0.096 - k * slope * 0.29 + level, -0.43), mix)
      tip.lerp(v(width * k * 1.7, 0.08 - k * slope * 0.8 + level, -0.91), mix)
    }
    if (state.catching) {
      const x = state.aim * 0.5
      start.set(width * (x + 0.155), -0.09, -0.56)
      tip.set(width * (x - 0.38), -0.081, -0.63)
    }
    if (state.power > 0) {
      const f = sat(state.power * 2.3)
      start.lerp(v(width * 0.084, -0.159, -0.52), f)
      tip.lerp(v(-width * 0.72, -0.21, -0.66), f)
    }
    if (state.age < 0.61) {
      const arc = sat((state.age + 0.023) / 0.165),
        side = state.dir
      const f = sat((0.61 - state.age) * 3.6)
      start.lerp(v(width * (arc - 0.5) * side * 0.48, -0.14 + 0.12 * arc, -0.5), f)
      tip.lerp(v(width * (arc - 0.5) * side * 1.64, 0.245 * arc - 0.084, -0.72), f)
    }
    edgeLight.opacity = state.power * 0.55 + state.shock * 0.45 + (state.catching ? 0.13 : 0)
    for (let i = 0; i < waves.length; i++) {
      const rim = waves[i],
        a = state.age - i * 0.18182
      rim.visible = a >= 0 && a < 0.58 && i < state.layers
      if (!rim.visible) continue
      rim.position.set(0, 1.5, z - 2.5 - i * 1.4 - a * 3)
      rim.scale.setScalar(0.25 + a * 11)
      rim.rotation.set(1.32 + a * 0.33, 0, -Math.atan(state.slope), 'ZXY')
      rim.material.opacity = 1 - a / 0.58
    }
    hilt.position.copy(start)
    const aim = tip.sub(start)
    hilt.scale.setScalar(Math.min(0.94, aim.length() / 0.68))
    hilt.quaternion.setFromUnitVectors(axis, aim.normalize())
    flash.position.set(0, 0, -1.65)
    flash.color.set(state.power || state.shock ? 0x5feaff : 0xffd575)
    flash.intensity = impact * 2.6 + state.power * 1.65 + state.shock * 9
  }
  return {
    cut,
    draw,
    reset() {
      for (const o of all) release(o)
    },
  }
}
