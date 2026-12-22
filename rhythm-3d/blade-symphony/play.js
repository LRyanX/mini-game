import { forest, clamp } from './forest.js'
import { special, spectacle } from './special.js'
import { beat, offset, orchestra, score, duration } from './song.js'
const $ = (id) => document.getElementById(id)
const root = $('game'),
  ctx = $('fx').getContext('2d')
let techniques,
  state,
  sequence = 0,
  missReason = '',
  env,
  music,
  w,
  h,
  rows,
  mode,
  t = 0,
  seconds = 0,
  combo,
  best,
  points,
  health,
  perfects,
  cuts,
  groups,
  muted = false,
  paused = false
let pointer,
  impactTime = -5,
  stroke = { at: -5 },
  particles = [],
  swipes = [],
  hurt = -5
const hp = [...document.querySelectorAll('#focus i')]
function resize() {
  w = innerWidth
  h = innerHeight
  const r = Math.min(2, devicePixelRatio)
  $('fx').width = w * r
  $('fx').height = h * r
  ctx.setTransform(r, 0, 0, r, 0, 0)
  env.resize()
}
const pad = (n) => String(n).padStart(6, '0')
function setMode(m) {
  mode = m
  root.dataset.mode = m
}
function update() {
  $('score').textContent = pad(points)
  hp.forEach((e, i) => e.classList.toggle('empty', i >= health))
  $('combo').innerHTML = combo >= 2 ? '<strong>' + combo + '</strong> COMBO' : ''
}
function reset() {
  setMode('ready')
  env.reset()
  techniques.reset()
  sequence = 0
  missReason = ''
  state = techniques.tick(null, 0, null, w, h)
  rows = score()
  t = points = cuts = combo = best = groups = perfects = 0
  health = 5
  pointer = null
  stroke = { at: -5 }
  swipes = []
  particles = []
  impactTime = hurt = -5
  $('grade').textContent = ''
  $('result').hidden = true
  update()
}
function begin() {
  if (mode !== 'ready') return
  seconds = 0
  music.start()
  setMode('play')
}
function grade(s, color = '#ffdc83') {
  const el = $('grade')
  el.textContent = s
  el.style.color = color
  el.getAnimations().forEach((a) => a.cancel())
  el.animate(
    [
      { opacity: 0, transform: 'scale(1.23)' },
      { opacity: 1, transform: 'scale(1)', offset: 0.14 },
      { opacity: 1, offset: 0.61 },
      { opacity: 0, transform: 'translateY(-15px)' },
    ],
    { duration: 490, fill: 'forwards' },
  )
}
function fail(message) {
  combo = 0
  health = Math.max(0, health - 1)
  missReason = message
  hurt = seconds
  music.miss()
  grade(message, '#ff8464')
  update()
}
function finish() {
  setMode('done')
  pointer = null
  music.stop()
  $('win').textContent = health > 0 ? 'Song clear' : 'Song failed'
  $('reason').textContent =
    health > 0
      ? 'Bamboo cut ' + cuts + ' · Hits ' + groups + ' / ' + rows.filter((r) => !r.red).length
      : 'Focus lost · ' + missReason
  $('total').textContent = pad(points)
  $('stats').textContent =
    'Perfect ' +
    perfects +
    ' · Best combo ' +
    best +
    ' · Draws ' +
    rows.filter((r) => r.type === 'draw' && r.hit).length +
    ' / 6'
  $('result').hidden = false
}
function reward(row, count, value) {
  groups++
  cuts += count
  combo++
  best = Math.max(best, combo)
  if (row.perfect) perfects++
  if (combo % 6 === 0) health = Math.min(5, health + 1)
  points += Math.round(value * (1 + Math.min(10, combo - 1) * 0.1))
  update()
}
function spray(c, dir, slope, quantity = 40) {
  for (let i = 0; i < quantity; i++) {
    const speed = 80 + Math.random() * 420,
      x = (Math.random() - 0.29) * dir * speed * 1.9
    particles.push({
      x: c.sx,
      y: c.sy,
      vx: x,
      vy: x * slope + (Math.random() - 0.63) * speed,
      age: seconds,
      life: 0.19 + Math.random() * 0.53,
      spin: Math.random() * 14,
      size: Math.random() * 3 + 1,
      chip: i % 5 === 0,
    })
  }
}
function swing(x, y, p) {
  const active = rows.find((r) => !r.resolved)
  if (p.penalty || active?.type === 'draw' || active?.type === 'lamp' || p.special) return
  const now = music.time(),
    dx = x - p.a,
    dy = y - p.b,
    length = Math.hypot(dx, dy)
  if (length < Math.min(w * 0.053, 24)) return
  const dir = Math.sign(dx) || 1,
    slope = Math.max(-1.25, Math.min(1.25, dy / (dx || 1)))
  if (!p.swung) {
    p.swung = true
    stroke = { at: seconds, dir, slope, height: y / h }
    music.sound('air', 0.47, 0.97 + Math.random() * 0.27, dir * 0.35)
    swipes.push({ points: [[p.a, p.b]], at: seconds })
  }
  if (seconds - stroke.at > 0.4 && !p.row) stroke.at = seconds
  const swipe = swipes[swipes.length - 1]
  swipe?.points.push([x, y])
  if (swipe) swipe.at = seconds
  stroke.slope = slope
  stroke.dir = dir
  stroke.height = (p.b + y) / 2 / h
  let row = p.row || rows.find((r) => !r.resolved)
  if (!row || row.resolved) return
  const d = now - row.at
  if (Math.abs(d) > row.window) {
    if (!p.warn && d < 0 && !p.penalty) {
      grade('Too early', '#f9c588')
      p.warn = true
    }
    return
  }
  if (Math.abs(dx) < Math.abs(dy) * 0.56) return
  const minX = Math.min(p.x, x),
    maxX = Math.max(p.x, x)
  for (const c of row.items) {
    if (c.cut || !c.model || c.depth > 3.49 || c.depth < 1.59) continue
    const rad = c.radius + Math.min(w * 0.042, 26)
    if (maxX < c.sx - rad || minX > c.sx + rad) continue
    const u = clamp((c.sx - p.x) / (x - p.x || 0.001)),
      cross = p.y + (y - p.y) * u
    const tolerance = h * (row.slope ? 0.061 : 0.092)
    if (Math.abs(cross - c.sy) > tolerance) continue
    // A glancing stroke still earns its first stalk, but only a matching angle can follow through.
    if (row.slope && row.hit && Math.abs(Math.atan(slope) - Math.atan(row.slope)) > 0.37) continue
    if (c.red) {
      row.resolved = true
      p.penalty = true
      fail('Red cord cut')
      return
    }
    if (!row.hit) {
      p.row = row
      row.hit = true
      groups++
      const perfect = row.q === 0 || Math.abs(d) < 0.126
      if (perfect) perfects++
      row.perfect = perfect
      combo++
      best = Math.max(best, combo)
      if (combo % 6 === 0) health = Math.min(5, health + 1)
      music.hit(row, perfect, combo, c.x * 2)
    }
    c.cut = true
    cuts++
    points += Math.round((row.perfect ? 800 : 510) * (1 + Math.min(10, combo - 1) * 0.1))
    env.cut(c, seconds, -slope, dir)
    spray(c, dir, slope)
    impactTime = seconds
    const all = row.items.every((o) => o.cut || o.red)
    if (all && row.items.length > 1 && row.type !== 'wind') {
      points += 500
      music.sound('clack', 0.34, 1.3)
    }
    grade(
      row.type === 'wind'
        ? 'Clean cut'
        : row.slope && !all
          ? 'Follow the angle'
          : all && row.items.length > 1
            ? row.slope
              ? 'Clean sweep'
              : row.items.length === 3
                ? 'Triple cut'
                : 'Double cut'
            : row.perfect
              ? 'Perfect'
              : 'Hit',
      row.perfect ? '#ffe2a0' : '#9ffce0',
    )
    update()
  }
}
root.addEventListener('pointerdown', (e) => {
  if (
    !['ready', 'play'].includes(mode) ||
    paused ||
    pointer ||
    e.target.closest('button') ||
    e.button !== 0
  )
    return
  if (mode === 'ready') begin()
  root.setPointerCapture(e.pointerId)
  const active = rows.find((r) => !r.resolved)
  techniques.down(active, music.time())
  pointer = {
    special: ['lamp', 'draw'].includes(active?.type),
    a: e.clientX,
    b: e.clientY,
    x: e.clientX,
    y: e.clientY,
    id: e.pointerId,
  }
})
function move(e) {
  const p = pointer
  if (!p || p.id !== e.pointerId || paused || mode !== 'play') return
  const x = e.clientX,
    y = e.clientY
  if (
    p.swung &&
    Math.sign(x - p.x) !== Math.sign(p.x - p.a) &&
    Math.abs(x - p.x) > 5 &&
    Math.abs(p.x - p.a) > w * 0.11
  ) {
    p.a = p.x
    p.b = p.y
    p.swung = false
    p.row = null
    p.warn = false
  }
  swing(x, y, p)
  if (p.swung || p.special) {
    p.x = x
    p.y = y
  }
}
root.addEventListener('pointermove', move)
root.addEventListener('pointerup', (e) => {
  if (mode === 'play' && !paused) music.resume()
  if (pointer?.id === e.pointerId) {
    techniques.up(music.time())
    if (pointer.x !== e.clientX || pointer.y !== e.clientY) move(e)
    pointer = null
  }
})
root.addEventListener(
  'touchend',
  () => {
    if (mode === 'play' && !paused) music.resume()
  },
  { passive: true },
)
root.addEventListener('pointercancel', () => {
  pointer = null
  techniques.cancel()
})
root.oncontextmenu = (e) => e.preventDefault()
$('sound').onclick = () => {
  if (!music) return
  muted = !muted
  music.mute(muted)
  $('sound').classList.toggle('off', muted)
  $('sound').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound')
}
$('retry').onclick = () => {
  reset()
  begin()
}
document.addEventListener('visibilitychange', () => {
  if (mode !== 'play') return
  paused = document.hidden
  if (paused) {
    techniques.cancel()
    music.pause()
    pointer = null
  } else music.resume()
})
function cue(title, hint) {
  if ($('action').textContent !== title) $('action').textContent = title
  if ($('guide').textContent !== hint) $('guide').textContent = hint
}
function paint(row) {
  ctx.clearRect(0, 0, w, h)
  $('bar').style.transform = 'scaleX(' + clamp(t / duration) + ')'
  const chapter = t < 20 ? 0 : t < 31.6 ? 1 : t < 47.6 ? 2 : t < 65.5 ? 3 : 4
  const stage = [
    'I · Moonlit Grove',
    'II · Windy Pass',
    'III · Lantern Bridge',
    'IV · Temple Gates',
    'V · First Light',
  ][chapter]
  if ($('chapter').textContent !== stage) $('chapter').textContent = stage
  if (mode === 'ready') cue('Swipe across the gold', 'Cut on the beat · Avoid red cords')
  else if (row?.type === 'lamp')
    cue(
      'Catch the lanterns',
      state.contact ? 'Keep holding and slide under each lantern' : 'Hold and slide under each lantern',
    )
  else if (row?.type === 'draw' && !row.hit) {
    const left = row.at - t
    if (left > 2.48) cue('Sheathe your blade', 'Get ready to hold')
    else if (state.locked) cue('Strike locked', '')
    else if (state.power && left <= 0.45) cue('Release!', '')
    else if (state.power) cue('Charging', 'Release when the rings turn gold')
    else cue('Hold to charge', 'Release on GO for a quick draw')
  } else if (row?.type === 'wind') cue('Cut only the gold', 'Swipe short to avoid the red cord')
  else if (row?.hit && row.items.every((c) => c.cut)) cue('', '')
  else if (!row) cue('Final echo', '')
  else if (row.red) cue('Red cord', 'Skip this beat and let it pass')
  else if (row.slope)
    cue(
      'Cut diagonally',
      row.q === 34 ? 'Cut, then skip the red cord' : 'Match the angle of the gold bands',
    )
  else if (row.q === 30) cue('Triple cut', 'The next row needs a diagonal cut')
  else if (row.q === 25 || row.q === 27 || (row.q >= 42 && row.q <= 49))
    cue('Alternate cuts', 'Swipe back and forth with the strings')
  else if (row.items.length > 1) cue('Sweep the row', 'Cut all gold bands in one swipe')
  else cue('Swipe as the lines meet', 'Follow the drumbeat')
  const near = rows.filter((r) => !r.resolved && r.at - t < 1.32).slice(0, 2)
  for (const r of near.reverse()) {
    const live = r === row,
      delay = r.at - t
    for (const c of r.items) {
      if (!c.model || c.cut || c.expired || !live || c.draw) continue
      const radius = c.radius,
        ready = delay <= r.window
      ctx.save()
      ctx.translate(c.sx, c.sy)
      ctx.rotate(Math.atan(c.slope))
      ctx.globalAlpha = live ? 1 : 0.38
      const col = c.red ? '#ff3920' : ready ? '#fffab0' : '#ffbc43'
      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, radius * 2.4)
      halo.addColorStop(0, c.red ? '#ff2b19b0' : ready ? '#ffce49bb' : '#ffac2840')
      halo.addColorStop(1, 'transparent')
      ctx.fillStyle = halo
      ctx.fillRect(-radius * 3, -radius * 3, radius * 6, radius * 6)
      ctx.shadowBlur = 9
      ctx.shadowColor = col
      ctx.lineWidth = ready ? 3.5 : 2
      ctx.strokeStyle = col
      ctx.fillStyle = col
      if (c.red) {
        ctx.font = '800 15px system-ui'
        ctx.textAlign = 'center'
        ctx.fillText(r.type === 'wind' ? 'AVOID' : 'STOP', 0, -radius - 10)
      } else if (live) {
        const l = radius * (ready ? 1.65 : 1.25)
        ctx.beginPath()
        ctx.moveTo(-l, 0)
        ctx.lineTo(l, 0)
        ctx.stroke()
        for (const side of [-1, 1]) {
          const y = side * clamp((delay - 0.035) / 0.88) * h * 0.094
          ctx.globalAlpha = ready ? 0.98 : 0.95
          ctx.beginPath()
          ctx.moveTo(-radius * 0.78, y)
          ctx.lineTo(radius * 0.78, y)
          ctx.stroke()
        }
        ctx.save()
        ctx.rotate(Math.PI / 4)
        ctx.fillRect(-4, -4, 8, 8)
        ctx.restore()
      }
      ctx.restore()
    }
  }
  spectacle(ctx, w, h, t, row, state, rows)
  swipes = swipes.filter((a) => seconds - a.at < 0.23)
  for (const a of swipes) {
    const f = 1 - (seconds - a.at) / 0.23
    ctx.save()
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.globalCompositeOperation = 'lighter'
    const first = a.points[0],
      last = a.points[a.points.length - 1]
    if (a.points.length > 1) {
      const span = Math.hypot(last[0] - first[0], last[1] - first[1]),
        arc = Math.min(span * 0.21, 70) * f
      ctx.save()
      ctx.translate(...first)
      ctx.rotate(Math.atan2(last[1] - first[1], last[0] - first[0]))
      const grad = ctx.createLinearGradient(0, 0, span, 0)
      grad.addColorStop(0, '#7effff00')
      grad.addColorStop(0.61, '#92efffcc')
      grad.addColorStop(0.93, '#ffffff')
      grad.addColorStop(1, '#fff5b100')
      ctx.globalAlpha = f
      ctx.fillStyle = grad
      ctx.shadowBlur = 10
      ctx.shadowColor = '#48f3ff'
      ctx.beginPath()
      ctx.moveTo(-14, 0)
      ctx.quadraticCurveTo(span * 0.55, arc * 0.42, span + 22, -arc * 0.35)
      ctx.quadraticCurveTo(span * 0.57, arc * 1.04, -14, 0)
      ctx.fill()
      ctx.restore()
    }
    for (const [width, color] of [
      [24, 'rgba(75,222,255,.14)'],
      [10, 'rgba(93,228,255,.38)'],
      [3, '#fffef4'],
    ]) {
      ctx.beginPath()
      ctx.strokeStyle = color
      ctx.lineWidth = width * f
      ctx.globalAlpha = f
      for (const [x, y] of a.points) ctx.lineTo(x, y)
      ctx.stroke()
    }
    ctx.restore()
  }
  particles = particles.filter((p) => seconds - p.age < p.life)
  for (const p of particles) {
    let a = seconds - p.age
    ctx.save()
    ctx.translate(p.x + p.vx * a, p.y + p.vy * a + 350 * a * a)
    ctx.globalAlpha = 1 - a / p.life
    ctx.rotate(p.chip ? a * p.spin : Math.atan2(p.vy, p.vx))
    ctx.fillStyle = p.chip ? '#dbb265' : '#fff2ac'
    if (!p.chip) {
      ctx.shadowColor = '#ff982a'
      ctx.shadowBlur = 5
    }
    ctx.fillRect(-p.size * 2, -1, p.size * 4, p.chip ? 4 : 1.6)
    ctx.restore()
  }
  if (seconds - hurt < 0.32) {
    const flash = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.62)
    flash.addColorStop(0, '#ff151500')
    flash.addColorStop(1, '#ff351daa')
    ctx.globalAlpha = 1 - (seconds - hurt) / 0.32
    ctx.fillStyle = flash
    ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = 1
  }
}
function render(ms) {
  if (mode === 'done' || paused) {
    requestAnimationFrame(render)
    return
  }
  seconds = mode === 'ready' ? ms / 1000 : t
  if (mode === 'play') {
    t = music.time()
    seconds = t
    const chapter = t < 20 ? 0 : t < 31.6 ? 1 : t < 47.6 ? 2 : t < 65.5 ? 3 : 4
    if (chapter > sequence) {
      sequence = chapter
      health = Math.min(5, health + 1)
      update()
    }
    state = techniques.tick(
      rows.find((r) => !r.resolved),
      t,
      pointer,
      w,
      h,
    )
    for (const row of rows) {
      if (row.resolved || t < row.at + row.window) continue
      row.resolved = true
      if (row.hit && row.slope && row.items.some((o) => !o.cut)) grade('Partial cut', '#ffe3b1')
      if (!row.hit && !row.red) {
        if (row.q === 0) grade('Swipe across')
        else
          fail(row.type === 'lamp' ? 'Lantern missed' : row.type === 'draw' ? 'Draw missed' : 'Missed beat')
      }
      if (row.red) {
        grade('Good rest', '#b6ffec')
        points += 500
        update()
      }
    }
  }
  const pulse = mode === 'ready' ? 0.3 : Math.exp(-7 * (((t - offset) / beat + 100) % 1))
  env.draw(t, seconds, rows, pulse, stroke, clamp(1 - (seconds - impactTime) / 0.22), state)
  paint(rows.find((r) => !r.resolved))
  if (t >= duration || health <= 0) finish()
  requestAnimationFrame(render)
}
try {
  ;[env, music] = await Promise.all([forest($('world')), orchestra()])
  techniques = special(music, env, {
    grade,
    fail,
    reward,
    emit: (c) => spray(c, Math.sign(c.x) || 1, c.slope, 10),
  })
  resize()
  addEventListener('resize', resize)
  reset()
  render(performance.now())
} catch (err) {
  console.error(err)
  cue('Loading failed', 'Tap to retry')
  root.onclick = () => location.reload()
}
