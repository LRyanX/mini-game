import { duration, chart, isHold, coreGoal } from './chart.js'

const get = (id) => document.getElementById(id)
const aqua = '#72ffff',
  orange = '#ff9655',
  red = '#ff5b50'
const ctx = get('scope').getContext('2d')
const clamp = (n) => Math.min(1, Math.max(0, n))
let w, h
export function resizeHUD(width, height) {
  w = width
  h = height
  const ratio = Math.min(devicePixelRatio, 2)
  ctx.canvas.width = Math.round(width * ratio)
  ctx.canvas.height = Math.round(height * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
}
function text(id, value) {
  if (get(id).textContent !== value) get(id).textContent = value
}
export function feedback(word, color = 'good') {
  const el = get('judgment')
  el.style.color = { good: aqua, miss: red, close: '#fff2b9' }[color]
  el.textContent = word
  el.getAnimations().forEach((a) => a.cancel())
  el.animate(
    [
      { opacity: 0, scale: '1.32' },
      { opacity: 1, scale: '1', offset: 0.16 },
      { opacity: 1, offset: 0.65 },
      { opacity: 0, translate: '0 -12px' },
    ],
    { duration: 540, fill: 'forwards' },
  )
}
function stroke(points, color, width = 2, closed = false) {
  ctx.beginPath()
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.strokeStyle = color
  ctx.lineWidth = width
  if (closed) ctx.closePath()
  ctx.stroke()
}
function tag(str, x, y, color) {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.font = 'bold 13px system-ui'
  ctx.shadowColor = '#03111c'
  ctx.shadowBlur = 4
  ctx.fillText(str, x, y)
}
function frame(target, remaining, ready, aim) {
  const { x, y } = target.screen
  const r = Math.min(target.size * 0.56, w * 0.25)
  const extra = clamp(remaining / 0.82) * Math.min(36, w * 0.075)
  const color = ready
    ? orange
    : Math.abs(remaining) <= (target.window || 0.26)
      ? aqua
      : target.bonus
        ? '#ffe59c'
        : orange
  const dx = r + extra,
    dy = r * 0.59 + extra * 0.68
  ctx.save()
  ctx.translate(x, y)
  ctx.shadowColor = '#000c'
  ctx.shadowBlur = 5
  for (const s of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const corners = [
        [s * (dx - 13), sy * dy],
        [s * (dx - 5), sy * dy],
        [s * dx, sy * (dy - 6)],
        [s * dx, sy * (dy - 15)],
      ]
      stroke(corners, '#07131ac0', 4)
      stroke(corners, color, 2)
    }
    stroke(
      [
        [s * (dx + 8), -4],
        [s * (dx + 4), 0],
        [s * (dx + 8), 4],
      ],
      color,
      2,
    )
  }
  if (!ready) {
    const d = clamp(remaining / 0.62) * r * 0.85
    for (const side of [-1, 1]) {
      const edge = side * (d + 4)
      stroke(
        [
          [edge + side * 5, dy + 5],
          [edge, dy + 10],
          [edge + side * 5, dy + 15],
        ],
        '#040812bb',
        5,
      )
      stroke(
        [
          [edge + side * 5, dy + 5],
          [edge, dy + 10],
          [edge + side * 5, dy + 15],
        ],
        color,
        2.5,
      )
    }
  }
  if (ready || target.repair || aim)
    tag(ready ? 'TARGET' : target.repair ? 'SHIELD' : 'WEAK SPOT', 0, -dy - 11, '#fff')
  ctx.restore()
}
function ribbon(s, upcoming) {
  const y = h * 0.772,
    reach = Math.min(w * 0.38, h * 0.32),
    now = s.time
  const color = s.phase === 'hold' ? '#ffcd72' : aqua
  ctx.save()
  ctx.translate(w / 2, y)
  ctx.shadowColor = '#03101c'
  ctx.shadowBlur = 7
  for (const dir of [-1, 1]) {
    stroke(
      [
        [dir * 13, 0],
        [dir * reach, 0],
      ],
      '#cffbff88',
      1,
    )
    for (let i = 1; i <= 16; i++) {
      const x = (dir * reach * i) / 16
      const high = i % 4 === 0 ? 5 : 2
      stroke(
        [
          [x, -high],
          [x, high],
        ],
        '#c5eaff99',
        1,
      )
    }
    for (const t of upcoming) {
      const left = t - now
      if (left < -0.16 || left > 1.43) continue
      const x = (dir * Math.max(0, left) * reach) / 1.43
      ctx.globalAlpha = clamp((1.43 - left) * 4)
      stroke(
        [
          [x + dir * 6, -9],
          [x, 0],
          [x + dir * 6, 9],
        ],
        color,
        3,
      )
      ctx.globalAlpha = 1
    }
  }
  const r = 8 + s.beat * 3
  stroke(
    [
      [-r, 0],
      [0, r],
      [r, 0],
      [0, -r],
    ],
    color,
    2,
    true,
  )
  ctx.fillStyle = color
  ctx.fillRect(-2, -2, 4, 4)
  ctx.restore()
}
export function hud(s, upcoming) {
  ctx.clearRect(0, 0, w, h)
  if (s.done) return
  get('line').style.transform = 'scaleX(' + clamp(1 - s.time / duration) + ')'
  if (get('hp').childElementCount !== 6) get('hp').innerHTML = '<i></i>'.repeat(6)
  Array.from(get('hp').children).forEach((el, i) => el.classList.toggle('full', i < s.hp))
  const note = chart[s.index]
  const mode = s.phase
  const progress = {
    hull: 'GUNS ' + s.turrets,
    rings: 'GATES ' + s.gates,
    doors: 'DOORS ' + s.locks,
    core: 'CORE ' + Math.max(0, coreGoal - s.coreHits),
    finish: 'CORE ' + Math.max(0, coreGoal - s.coreHits),
    escape: 'ESCAPE',
  }
  text('kills', progress[mode] || 'KILLS ' + s.hits)
  text('score', String(s.score).padStart(6, '0'))
  const chain = s.combo > 1 ? '<strong>×' + s.combo + '</strong> COMBO' : ''
  if (get('chain').innerHTML !== chain) get('chain').innerHTML = chain
  let title = 'Fire on the beat',
    hint = 'Tap anywhere when the reticle turns blue'
  if (s.idle) {
    title = 'Tap to launch'
    hint = 'Tap on the beat · Auto-aim on'
  } else if (s.phase === 'evade') {
    title = s.roll ? 'Cannon dodged' : 'Dodge the blast'
    hint = s.roll ? 'Get ready to fire back' : 'Swipe left or right'
    const x = w / 2 - s.roll * w * 0.44
    if (!s.roll) {
      for (const d of [-1, 1]) {
        const a = x + d * w * 0.22,
          b = h * 0.53
        for (let i = 0; i < 2; i++)
          stroke(
            [
              [a + i * d * 12, b - 14],
              [a + (i * 12 + 10) * d, b],
              [a + i * d * 12, b + 14],
            ],
            aqua,
            4,
          )
      }
    }
    const danger = ctx.createLinearGradient(x - w * 0.28, 0, x + w * 0.28, 0)
    danger.addColorStop(0, '#ff240000')
    danger.addColorStop(0.5, '#ff25002a')
    danger.addColorStop(1, '#ff240000')
    ctx.fillStyle = danger
    ctx.fillRect(0, 0, w, h)
  } else if (isHold(mode)) {
    title = s.charging ? 'Release on the beat' : 'Hold to charge'
    hint = s.charging ? 'Release as arrows meet or hold for auto-fire' : 'Hold until the drums kick in'
    if (mode === 'doors') title = s.charging ? 'Release to breach' : 'Hold to breach'
    if (mode === 'finish') title = s.charging ? 'Release on the beat' : 'Hold for final blast'
    if (s.queued) {
      title = 'Beat locked'
      hint = 'Firing on the next beat'
    }
    if (note?.type !== mode) {
      title = mode === 'hold' ? 'Give chase' : mode === 'doors' ? 'Entering the core' : 'Final blast'
      hint = ''
    }
    if (note?.type === mode) {
      frame({ screen: s.core.screen, size: Math.min(w * 0.35, 130) }, note.at - s.time, false, true)
      const size = Math.min(192, w * 0.5)
      stroke(
        [
          [w / 2 - size / 2, h * 0.7],
          [w / 2 + size / 2, h * 0.7],
        ],
        '#526979',
        5,
      )
      stroke(
        [
          [w / 2 - size / 2, h * 0.7],
          [w / 2 - size / 2 + size * s.charge, h * 0.7],
        ],
        '#ffce76',
        5,
      )
    }
  } else if (mode === 'hull') {
    title = 'Take out the guns'
    hint = 'Destroy turrets to unlock more gates'
  } else if (mode === 'rings') {
    const practice = s.portals?.some((port) => port.freeChoice) || s.q < 103
    title = s.q > 146 ? 'Carrier ahead' : practice ? 'Pick a gate' : 'Take the blue gate'
    hint = s.q > 146 ? 'Get ready to hold and charge' : 'Tap a side to switch or stay in your lane'
    if (s.crossing && s.time - s.crossing.time < 0.44) {
      ctx.fillStyle = s.crossing.safe ? '#72ffff22' : '#ff421622'
      ctx.fillRect(0, 0, w, h)
    }
    for (const gate of s.portals || []) {
      const x = Math.min(w - 42, Math.max(42, gate.x))
      const y = Math.max(h * 0.36, Math.min(h * 0.61, gate.y))
      tag(gate.kind, x, y, '#' + gate.color.toString(16).padStart(6, '0'))
    }
    if (s.lane) tag(s.lane < 0 ? '◀ LEFT' : 'RIGHT ▶', w * (s.lane < 0 ? 0.26 : 0.74), h * 0.68, aqua)
  } else if (mode === 'escape') {
    title = 'Clearing the blast'
    hint = 'Core destroyed'
  } else if (mode === 'core') {
    title = s.coreHits >= coreGoal ? 'Core overloaded' : 'Destroy the core'
    hint = s.coreHits >= coreGoal ? 'Keep the beat to build your combo' : 'Hear the cue, then tap on the next beat'
  } else if (mode === 'echo') {
    title = 'Echo the melody'
    hint = 'Hear the cue, then tap on the next beat'
  } else if (s.time > 3) {
    title = s.combo >= 5 ? 'Full power' : 'Fire on the beat'
    hint = 'Tap anywhere on the beat'
  }
  if (s.targets.length > 1) hint = 'Tap a side · Destroy a turret or recharge'
  if (mode === 'escape' && s.q < 250.8) {
    ctx.fillStyle = 'rgba(255,237,211,' + clamp((250.8 - s.q) / 1.5) + ')'
    ctx.fillRect(0, 0, w, h)
  }
  if (!s.idle && upcoming.length) ribbon(s, upcoming)
  for (const target of s.targets)
    frame({ ...target, window: note?.window }, s.idle ? 0 : target.at - s.time, s.idle, false)
  text('label', title)
  text('hint', hint)
}
