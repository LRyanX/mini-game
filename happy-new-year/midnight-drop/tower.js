import * as T from 'three'
export function obj(p, x = 0, y = 0, z = 0) {
  let m = new T.Group()
  p.add(m)
  m.position.set(x, y, z)
  return m
}
export function mesh(p, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  p.add(m)
  return m
}
export function crystal(scene, gltf, light) {
  const holder = obj(scene),
    globe = gltf.getObjectByName('disco-ball_globe') || gltf.children[1]
  const b = new T.Box3().setFromObject(globe),
    s = b.getSize(new T.Vector3()),
    c = b.getCenter(new T.Vector3())
  let cap = globe.clone(),
    group = obj(holder),
    base = obj(group)
  globe.updateWorldMatrix(true, true)
  cap.matrix.copy(globe.matrixWorld)
  cap.matrix.decompose(cap.position, cap.quaternion, cap.scale)
  base.add(cap)
  base.position.sub(c)
  group.scale.setScalar(0.94 / Math.max(s.x, s.y, s.z))
  cap.traverse((o) => {
    if (o.isMesh) {
      o.material.metalness = 0.72
      o.material.roughness = 0.15
      o.material.envMapIntensity = 3.5
      o.material.emissive.set('#004668')
    }
  })
  const skin = new T.IcosahedronGeometry(0.495, 3),
    pos = skin.getAttribute('position')
  const colors = [],
    bary = []
  for (let i = 0; i < pos.count; i += 3) {
    let y = pos.getY(i) * 2,
      r = Math.random(),
      t = new T.Color(r > 0.86 ? '#fff8b7' : r > 0.66 ? '#71fff4' : y > 0 ? '#9deaff' : '#4c76ff')
    for (let j = 0; j < 3; j++) {
      colors.push(...t.toArray())
      bary.push(+(j === 0), +(j === 1), +(j === 2))
    }
  }
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  skin.setAttribute('corner', new T.Float32BufferAttribute(bary, 3))
  let shell = mesh(
    holder,
    skin,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 }, power: { value: 0 } },
      vertexShader: `attribute vec3 color;attribute vec3 corner;varying vec3 dye,B,N,E;varying float seed;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);dye=color;B=corner;N=normalMatrix*normal;E=-p.xyz;seed=dot(normal,vec3(86.16,55.7,18.2));gl_Position=projectionMatrix*p;}`,
      fragmentShader: `
 uniform float time,power;varying vec3 dye,B,N,E;varying float seed;
 void main(){vec3 n=normalize(N);float f=pow(1.-abs(dot(normalize(E),n)),2.);float line=1.-smoothstep(.015,.078,min(B.x,min(B.y,B.z)));float t=pow(abs(sin(time*1.8+seed)),14.);
 vec3 a=mix(dye,vec3(1.,.54,.035),power);vec3 c=a*(.35+t*1.7+f*2.)+vec3(.48,.88,1.)*line*.52;
 gl_FragColor=vec4(c,clamp(.36+line*.49+t*.46+f,.1,1.));
 #include <colorspace_fragment>
 }`,
    }),
  )
  let halo = light(holder, 0x5ae8ff, 2.65, 0, 0, -0.41, 0.64)

  const lamp = new T.PointLight(0x5cf1ff, 6, 4.7)
  holder.add(lamp)
  return {
    holder,
    update(t, power) {
      holder.rotation.x = -t * 3.9
      holder.rotation.y = Math.sin(t) * 0.53
      shell.material.uniforms.time.value = t
      shell.material.uniforms.power.value = power ? 1 : 0
      halo.material.color.setHex(power ? 0xffb022 : 0x58f8ff)
      lamp.color.copy(halo.material.color)
    },
  }
}
