import { beat } from './song.js'
const sat = (x) => Math.max(0, Math.min(1, x))
export const lampX = (lane, w, h) => 0.5 + lane * 0.266 * Math.min(1, h / w)
export function special(music, env, { grade, fail, reward, emit }) {
  let hold,
    aim = 0,
    charge = 0,
    burst,
    hitFlash = -10,
    lit = 0
  function cancel() {
    if (hold && !hold.locked) {
      music.cancel()
      hold = null
    }
  }
  function reset() {
    hold = null
    charge = aim = lit = 0
    burst = null
    hitFlash = -10
  }
  function down(row, t) {
    if (row?.type !== 'draw' || hold || row.hit || row.at - t > 2.48 || row.at - t < 0.19) return
    hold = { row, start: t }
    music.windUp(row)
  }
  function up(t) {
    if (!hold || hold.locked) return
    const row = hold.row,
      delta = row.at - t
    if (t - hold.start < 0.36 || delta > 0.46) {
      cancel()
      grade('Hold a little longer', '#ffc685')
      return
    }
    if (delta < -0.24) {
      cancel()
      return
    }
    hold.locked = true
    row.perfect = delta <= 0.29 && delta >= -0.105
    music.release(row)
  }
  function tick(row, t, pointer, w, h) {
    if (burst) {
      for (const c of burst.items) {
        const when = burst.at + c.wave * beat * 0.5
        if (c.flying || t < when || !c.model) continue
        c.flying = true
        env.cut(c, t, -c.slope, burst.slope > 0 ? -1 : 1)
        emit(c)
      }
    }
    const dt = row ? row.at - t : 10
    const catching = row?.type === 'lamp' && dt < 1.9
    if (catching) {
      if (pointer) aim = sat(pointer.x / w) - 0.5
      const target = lampX(row.lane, w, h)
      const error = Math.abs(aim + 0.5 - target) / Math.min(1, h / w)
      if (pointer && dt <= 0.12 && dt >= -0.16 && !row.hit && error < 0.149) {
        row.caught = true
        if (error < 0.085) row.center = true
      }
      if (dt <= 0 && !row.hit && row.caught) {
        row.hit = true
        row.perfect = !!row.center && dt >= -0.085
        music.bell(row, row.perfect)
        reward(row, 0, row.perfect ? 1200 : 720)
        grade(row.perfect ? 'Perfect catch' : 'Caught', '#a9ffff')
        hitFlash = t
        lit = row.sx / w
      }
    }
    if (hold && row !== hold.row) {
      music.cancel()
      hold = null
    }
    if (hold && dt <= 0 && hold.locked && !row.hit) {
      row.hit = true
      burst = row
      for (const c of row.items) c.cut = true
      reward(row, row.items.length, row.perfect ? 4200 : 2600)
      grade(row.perfect ? 'Perfect draw' : 'Quick draw', row.perfect ? '#fff5c3' : '#c7ffff')
      hold = null
      music.cancel()
    }
    if (hold && dt < -0.23 && !hold.locked) cancel()
    charge = hold ? sat((t - hold.start) * 1.65) : 0
    const age = burst ? t - burst.at : 100
    const shock = sat(1 - age / 0.53)
    return {
      catching,
      aim,
      contact: !!pointer,
      power: charge,
      locked: !!hold?.locked,
      age,
      shock,
      lit,
      flash: t - hitFlash,
      layers: burst ? burst.items.at(-1).wave + 1 : 0,
      dir: burst?.slope > 0 ? -1 : 1,
      slope: burst?.slope || 0,
    }
  }
  return { down, up, tick, cancel, reset }
}
function line(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}
export function spectacle(ctx, w, h, t, row, s, rows) {
  ctx.save()
  if (s.catching) {
    const x = w * (0.5 + s.aim),
      y = h * 0.64
    for (const r of rows) {
      if (r.type !== 'lamp' || r.resolved || r.at - t > 1.68 || !r.sx || r.hit) continue
      const f = sat((r.at - t) / 1.68)
      ctx.globalAlpha = r === row ? 0.92 : 0.4
      ctx.shadowBlur = 8
      ctx.shadowColor = '#57faff'
      const dest = lampX(r.lane, w, h) * w
      ctx.strokeStyle = '#fff2ad'
      ctx.beginPath()
      ctx.ellipse(dest, y, Math.min(w, h) * 0.111, 6 + f * 8, 0, 0, Math.PI * 2)
      ctx.stroke()
      if (r === row) {
        ctx.beginPath()
        ctx.arc(
          r.sx,
          r.sy,
          Math.min(w * 0.17, h * 0.08) * (0.58 + f * 0.62),
          -Math.PI * 0.5,
          Math.PI * (1.5 - f * 2),
        )
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    ctx.shadowBlur = 13
    ctx.shadowColor = '#36ecff'
    line(ctx, x - w * 0.14, y, x + w * 0.14, y, 4, s.contact ? '#d6ffff' : '#7fadb8')
    line(ctx, x - 6, y, x + 6, y, 10, '#fff')
  }
  if (s.flash >= 0 && s.flash < 0.34) {
    ctx.globalAlpha = 1 - s.flash / 0.34
    ctx.strokeStyle = '#94ffff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(s.lit * w, h * 0.64, 15 + s.flash * 245, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
  if (row?.type === 'draw' && !row.hit && row.at - t < 2.55) {
    const left = row.at - t,
      ready = left <= 0.45
    const x = w * 0.5,
      y = h * 0.496,
      R = Math.min(w * 0.275, h * 0.174)
    ctx.save()
    const g = ctx.createRadialGradient(x, y, R * 0.63, x, y, h * 0.6)
    g.addColorStop(0, 'rgba(5,7,21,0)')
    g.addColorStop(1, 'rgba(0,7,26,' + (0.22 + 0.67 * s.power) + ')')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.translate(x, y)
    ctx.fillStyle = 'rgba(3,12,25,.87)'
    ctx.beginPath()
    ctx.arc(0, 0, R * 0.4, 0, 2 * Math.PI)
    ctx.fill()
    ctx.globalCompositeOperation = 'lighter'
    const col = ready ? '#ffdc70' : '#7bf4ff'
    const radius = R * (0.49 + sat((left - 0.42) / 1.6) * 0.67)
    ctx.shadowBlur = 10
    ctx.shadowColor = col
    ctx.strokeStyle = col
    for (let k = 0; k < 2; k++) {
      ctx.save()
      ctx.rotate(k * Math.PI + t * 0.81)
      ctx.beginPath()
      ctx.lineWidth = 2.5
      ctx.arc(0, 0, radius, 0, Math.PI * 0.86)
      ctx.stroke()
      ctx.rotate(-t * 1.47)
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 12)
        line(ctx, 0, R * 0.49, 0, R * 0.49 + (i % 3 ? 4 : 10), i % 3 ? 1 : 2, ready ? '#fbaf29' : '#609eba')
      }
      ctx.restore()
    }
    if (s.power) {
      ctx.shadowBlur = 0
      for (let i = 0; i < 88; i++) {
        const k = (i * 0.619 + t * (1 + (i % 4) * 0.27)) % 1,
          a = i * 2.4 + t * 0.55 + k * 0.6
        const r = (1 - k) * R * 1.86 + R * 0.53,
          tail = r + 5 + k * k * 20
        ctx.globalAlpha = k * s.power * 0.96
        line(
          ctx,
          Math.cos(a) * r,
          Math.sin(a) * r,
          Math.cos(a - 0.046) * tail,
          Math.sin(a - 0.046) * tail,
          i % 3 === 1 ? 2 : 1,
          i % 5 ? '#7ed8ff' : '#edb34f',
        )
      }
    }
    ctx.globalAlpha = 1
    ctx.shadowBlur = 9
    ctx.fillStyle = '#ffedc1'
    ctx.shadowColor = '#602100'
    ctx.font = '900 ' + Math.round(R * 0.157) + 'px system-ui'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(s.locked ? 'CUT' : ready ? 'GO' : s.power ? 'HOLD' : 'PRESS', 0, 0, R * 0.69)
    ctx.restore()
  }
  if (s.age < 1.17) {
    ctx.save()
    const a = s.age
    ctx.fillStyle = 'rgba(0,4,19,' + 0.86 * sat(1 - a / 0.29) + ')'
    ctx.fillRect(0, 0, w, h)
    ctx.translate(w * 0.5, h * 0.5)
    ctx.globalCompositeOperation = 'lighter'
    const length = Math.hypot(w, h)
    // Filaments fly out from the cutting plane. Keep the centre clear for the next beat.
    const fade = sat(1 - a / 0.69)
    for (let i = 0; i < 60 && fade > 0; i++) {
      const u = i * 2.4,
        r = Math.min(w, h) * (0.16 + (1 - fade) * (0.38 + (i % 11) * 0.079))
      const tail = r * (1.18 + 0.25 * (i % 4))
      ctx.globalAlpha = fade * 0.67
      line(
        ctx,
        r * Math.cos(u),
        r * Math.sin(u),
        tail * Math.cos(u),
        tail * Math.sin(u),
        (i % 3) + 1,
        i % 2 ? '#f9cb67' : '#92eaff',
      )
    }
    for (let j = 0; j < s.layers; j++) {
      const p = (a - j * beat * 0.5) / 0.52
      if (p < 0 || p > 1) continue
      ctx.save()
      ctx.rotate(Math.atan(s.slope) + (j ? Math.sin(3.8 * j) * 0.64 : 0))
      const size = length * (0.25 + 0.75 * sat(p * 6))
      const alpha = (1 - p) ** 1.4
      const c = j % 2 ? '#ff8222' : '#12ccff'
      ctx.shadowColor = c
      ctx.shadowBlur = 25
      ctx.globalAlpha = alpha
      for (const [b, col] of [
        [29, c + '4f'],
        [12, c],
        [4, '#fffef6'],
      ])
        line(ctx, -size, 0, size, 0, b * (1 - p), col)
      for (let s of [-1, 1]) {
        ctx.globalAlpha = 0.91 * alpha
        ctx.beginPath()
        ctx.moveTo(-size, 0)
        for (let k = 1; k <= 40; k++) {
          const f = k / 40
          ctx.lineTo(
            (2 * f - 1) * size,
            Math.sin(f * Math.PI) * (s * 17 + Math.sin(k * 37 + j) * 12 + Math.cos(k * 17) * 9),
          )
        }
        ctx.strokeStyle = j % 2 ? '#ffce65' : '#9ff5ff'
        ctx.lineWidth = 1.85
        ctx.stroke()
      }
      for (let k = 0; k < 12; k++) {
        ctx.globalAlpha = alpha * 0.56
        const off = (k % 2 ? -1 : 1) * (5 + k * 5) * p
        const start = Math.sin(k * 5) * size * 0.6
        line(ctx, start, off, start + size * 0.22, off * (k % 3 ? 1 : 1.3), 1.1, colFor(k))
      }
      ctx.restore()
    }
    ctx.restore()
  }
}
function colFor(i) {
  return i % 3 ? '#94eaff' : '#ffd584'
}
