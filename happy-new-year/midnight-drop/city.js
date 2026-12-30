import * as T from 'three'
import { obj, mesh } from './tower.js'
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js'
import { TAU } from './game.mjs'
const { random, cos, sin, PI } = Math
function texture(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d'), w, h)
  let tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const dot = texture(128, 128, (c, w, h) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;[1, 0.8, 0.45, 0.22, 0.11, 0.055, 0.025, 0.01, 0].forEach((x, i) =>
    g.addColorStop(i / 8, 'rgba(255,255,255,' + x + ')'),
  )
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
})
export function light(p, color, size, x, y, z, opacity = 1) {
  let s = new T.Sprite(
    new T.SpriteMaterial({
      map: dot,
      color,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      opacity,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  )
  p.add(s)
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  return s
}
export function billboard(title, sub, c1, c2, wide = false) {
  return texture(512, wide ? 256 : 768, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h)
    gr.addColorStop(0, c1)
    gr.addColorStop(0.64, c2)
    gr.addColorStop(1, '#100a3d')
    c.fillStyle = gr
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(w * 0.5, h * 0.5)
    for (let i = 0; i < 32; i++) {
      c.rotate(TAU / 32)
      c.fillStyle = '#ffffff18'
      c.fillRect(104, 0, 360, 9)
    }
    c.restore()
    c.fillStyle = 'white'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.shadowColor = '#300e4a'
    c.shadowBlur = 12
    c.font = '800 ' + (wide ? 114 : 183) + 'px Marquee'
    c.fillText(title, w / 2, h * 0.44, 466)
    c.font = '800 ' + (wide ? 39 : 60) + 'px Marquee'
    c.fillText(sub, w / 2, h * 0.78, 454)
    if (!wide) {
      c.font = '900 48px system-ui'
      c.fillText('✦   ✦   ✦', w / 2, 102)
    }
    c.shadowBlur = 0
    c.strokeStyle = '#ffffffe0'
    c.lineWidth = 6
    c.strokeRect(12, 12, 488, h - 24)
    c.fillStyle = '#03042240'
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2)
  })
}
const raw = (color, props) => new T.MeshBasicMaterial({ color, toneMapped: false, ...props })
function pane(p, w, h, m, x, y, z) {
  return mesh(p, new T.PlaneGeometry(w, h), m, x, y, z)
}
export function sky(scene) {
  const sk = new T.Mesh(
    new T.SphereGeometry(210, 44, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { hue: { value: new T.Color('#5b2468') } },
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;uniform vec3 hue;void main(){vec3 d=normalize(v);float a=smoothstep(-.48,.23,d.y);vec3 c=mix(hue,vec3(.004,.004,.036),a);c+=.029*vec3(.37,.65,1.)*pow(.5+.5*sin(16.*d.x+4.*d.y+sin(24.*d.y)),4.);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  scene.add(sk)
  scene.fog = new T.FogExp2('#251344', 0.0165)

  const hue = sk.material.uniforms.hue.value
  return (col) => hue.lerp(col, 0.08)
}
