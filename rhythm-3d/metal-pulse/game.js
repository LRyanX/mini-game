import { buildFlight } from './flight.js'
import { loadMusic } from './music.js'
import { beat, chart, phaseAt, duration, isHold, gateSide, coreGoal } from './chart.js'
import { resizeHUD, hud, feedback } from './hud.js'

const get = (id) => document.getElementById(id)
const root = get('game')
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
let music,
  flight,
  s,
  pointer,
  muted = false,
  starting = false,
  lastFrame = 0

function reset() {
  s = {
    idle: true,
    time: 0,
    q: 0,
    phase: 'intro',
    index: 0,
    score: 0,
    combo: 0,
    best: 0,
    hits: 0,
    hp: 6,
    miss: 0,
    heat: 0,
    charge: 0,
    charging: false,
    broken: false,
    roll: 0,
    bank: 0,
    beat: 0,
    targets: [],
    done: false,
    lane: 0,
    laneX: 0,
    gates: 0,
    turrets: 0,
    locks: 0,
    coreHits: 0,
    doors: [],
    destroyed: false,
    queued: false,
  }
  get('judgment').textContent = ''
  root.dataset.mode = 'ready'
  pointer = null
  flight.reset()
}
function resize() {
  flight.resize(innerWidth, innerHeight)
  resizeHUD(innerWidth, innerHeight)
}
async function begin() {
  if (starting) return
  starting = true
  try {
    await music.start()
    reset()
    s.idle = false
    root.dataset.mode = 'play'
    get('result').hidden = true
  } finally {
    starting = false
  }
}
function finish() {
  s.done = true
  music.stop()
  pointer = null
  const won = s.hp > 0 && s.destroyed
  get('reason').textContent = won
    ? 'Carrier destroyed · You made it out'
    : s.hp <= 0
      ? 'Shields down'
      : 'Core HP remaining · ' + (coreGoal - s.coreHits)
  get('outcome').textContent = won ? 'Mission clear' : 'Mission failed'
  get('sum').textContent = String(s.score).padStart(6, '0')
  get('details').textContent =
    `Kills ${s.hits}   ·   Turrets ${s.turrets}\nGates ${s.gates}   ·   Best combo ${s.best}`
  get('scope').getContext('2d').clearRect(0, 0, innerWidth, innerHeight)
  get('result').hidden = false
  root.dataset.mode = 'done'
}
function mix() {
  music.mix(s.combo, ['evade', 'hold', 'finish'].includes(s.phase))
}
function success(perfect, bonus, word) {
  s.combo++
  s.best = Math.max(s.combo, s.best)
  s.heat = 0
  s.score += Math.round((perfect ? 900 : 540) * bonus * (1 + Math.min(10, s.combo - 1) * 0.1))
  mix()
  feedback(word || (perfect ? 'Perfect' : 'Hit'), perfect ? 'good' : 'close')
}
function repair(n = 1) {
  s.hp = Math.min(6, s.hp + n)
}
function damage() {
  s.hp = Math.max(0, s.hp - 1)
  music.play('boom', 0.37, 0, 0.9)
  flight.hit()
  const glass = get('glass')
  glass.classList.remove('hurt')
  void glass.offsetHeight
  glass.classList.add('hurt')
}
function miss(reason, hurt = false) {
  s.combo = 0
  mix()
  feedback(reason, 'miss')
  if (hurt) damage()
  else music.play('hit', 0.19, 0, 0.64)
}
function advance() {
  s.index++
  s.armed = false
  s.queued = false
  s.targets = []
  s.charge = 0
  s.charging = false
}
function missed(note) {
  if (note.type === 'hold') {
    miss('Armor intact · Pursue')
  } else if (note.type === 'doors') {
    s.doors[note.index] = { start: s.q, forced: true }
    miss('Door impact', true)
  } else if (note.type === 'finish') {
    miss('No charge')
  } else {
    s.miss++
    miss('Miss', s.miss % 3 === 0)
  }
  advance()
}
function fire(x, y, t, note) {
  if (!note || t < s.frozenUntil || !s.targets.length) return
  const diff = t - note.at
  if (diff < -note.window) {
    if (s.phase === 'intro') {
      feedback('Wait for blue', 'close')
      return
    }
    if (++s.heat >= 3) {
      s.frozenUntil = t + 0.48
      s.heat = 0
      miss('Overheated', true)
    } else miss('Too early')
    return
  }
  if (diff > note.window) return
  // One target auto-locks. When a pair arrives either half of the display selects its side.
  const target = s.targets[x < innerWidth / 2 ? 0 : s.targets.length - 1]
  const perfect = Math.abs(diff) < 0.11
  const pan = (target.screen.x / innerWidth) * 2 - 1
  const response = note.type === 'core' || note.type === 'echo'
  flight.shoot(target.point, perfect ? 1 : 0.8, true)
  if (response) music.answer(note.at, pan, perfect)
  music.play('shot', response ? 0.2 : 0.33, pan, perfect ? 1.08 : 0.93)
  music.play('burst', response ? 0.16 : 0.3, pan, 1.15)
  if (note.type === 'hull') {
    if (target.repair) {
      repair()
      success(perfect, 1, 'Shield +1')
    } else {
      s.turrets++
      success(perfect, 2, 'Turret down')
    }
  } else if (note.type === 'core') {
    s.coreHits++
    success(perfect, 1.5, s.coreHits === coreGoal ? 'Core overload' : '')
  } else {
    s.hits++
    success(perfect, s.broken ? 2 : 1)
  }
  s.lastShot = t
  advance()
}
function steer(sign, t) {
  if (s.phase === 'rings') {
    if (s.lane !== sign) {
      s.move = { sign, from: s.laneX, start: t }
      s.lane = sign
      music.play('roll', 0.32, sign * 0.75, 1.22)
    }
  } else if (s.phase === 'evade' && !s.dodge) {
    s.dodge = { sign, start: t }
    music.play('roll', 0.52, sign * 0.7)
    success(true, 1, 'Dodged')
  }
}
function judgeRing(note) {
  const safe = gateSide(note.index, s.turrets)
  const lane = Math.abs(s.laneX) > 0.46 ? Math.sign(s.laneX) : 0
  if (lane && (safe === 0 || lane === safe)) {
    const timed = Math.abs(s.move.start - note.at) < 0.61
    s.gates++
    if (!safe && lane < 0) repair()
    music.play('hit', 0.3, lane * 0.75, timed ? 1.55 : 1.2)
    success(
      timed,
      !safe && lane > 0 ? 3 : 1.5,
      !safe ? (lane < 0 ? 'Recharged' : 'Score ×3') : timed ? 'Perfect gate' : 'Gate cleared',
    )
  } else if (!safe) feedback('Tap left or right', 'close')
  else miss('Grid hit', true)
  s.crossing = { time: note.at, safe: !!lane && (!safe || lane === safe) }
  advance()
}
function startCharge(t, note) {
  if (s.charging || !note || note.type !== s.phase || t > note.at + note.window) return
  s.charging = true
  s.chargeStart = t
  music.sustain(true)
}
function release(t, note) {
  if (!s.charging || s.queued) return
  const delta = t - note.at
  if (delta < -note.window || t - s.chargeStart < 0.24) {
    music.sustain(false)
    s.charging = false
    s.charge = 0
    feedback('Hold a bit longer', 'close')
    return
  }
  // Buffer a slightly early release so the volley lands on the musical attack.
  s.queued = true
  s.perfectRelease = Math.abs(delta) < 0.15
  arm(note)
  if (delta >= 0) volley(t, note, s.perfectRelease)
}
// Once release is valid the shot is guaranteed. Schedule ahead of the output buffer.
function arm(note) {
  if (s.armed) return
  s.armed = true
  music.atBeat(note.at, 'cannon', 0.42, 0, 1.1)
  music.atBeat(note.at, 'boom', 0.32, 0, 0.86)
}
function volley(t, note, perfect) {
  music.sustain(false)
  flight.shoot(s.core.point, perfect ? 1.65 : 1.18, true)
  if (note.type === 'doors') {
    s.doors[note.index] = { start: t / beat }
    s.locks++
    success(perfect, 2, perfect ? 'Clean breach' : 'Door open')
  } else if (note.type === 'finish') {
    s.coreHits += perfect ? 5 : 3
    success(perfect, 4, 'Final blast')
  } else {
    s.broken = true
    success(perfect, 3, perfect ? 'Armor shattered' : 'Armor broken')
  }
  advance()
}
function press(x, y, id) {
  if (!s || s.done || starting || s.paused) return
  if (s.idle) {
    if (id === 'key') begin()
    return
  }
  if (pointer) return
  pointer = { x, id }
  const t = music.time()
  const note = chart[s.index]
  if (s.phase === 'rings') steer(x < innerWidth / 2 ? -1 : 1, t)
  else if (isHold(s.phase)) startCharge(t, note)
  else if (s.phase !== 'evade') fire(x, y, t, note)
}
function lift(id, cancel = false) {
  if (!pointer || pointer.id !== id) return
  pointer = null
  if (!s.charging || s.queued) return
  if (cancel && !s.armed) {
    music.sustain(false)
    s.charging = false
  } else if (cancel) {
    s.queued = true
    s.perfectRelease = false
  } else release(music.time(), chart[s.index])
}
root.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || e.button !== 0) return
  root.setPointerCapture(e.pointerId)
  press(e.clientX, e.clientY, e.pointerId)
})
root.addEventListener('pointermove', (e) => {
  if (pointer?.id !== e.pointerId || s.done) return
  const dx = e.clientX - pointer.x
  if (Math.abs(dx) > 26) {
    steer(Math.sign(dx), music.time())
    pointer.x = e.clientX
  }
})
root.addEventListener('pointerup', (e) => {
  if (s?.idle && !e.target.closest('button')) begin()
  else lift(e.pointerId)
})
root.addEventListener('pointercancel', (e) => lift(e.pointerId, true))
root.oncontextmenu = (e) => e.preventDefault()
addEventListener('keydown', (e) => {
  if (!s || e.repeat || s.paused) return
  if (e.code === 'Space') {
    e.preventDefault()
    if (s.done) {
      begin()
      return
    }
    const aim = s.targets.find((o) => !o.repair)?.screen
    press(aim?.x ?? innerWidth / 2, aim?.y ?? innerHeight / 2, 'key')
  }
  if (!s.idle && !s.done && ['ArrowLeft', 'ArrowRight'].includes(e.code))
    steer(e.code === 'ArrowLeft' ? -1 : 1, music.time())
})
addEventListener('keyup', (e) => {
  if (e.code === 'Space') lift('key')
})
document.addEventListener('visibilitychange', () => {
  if (!s || s.idle || s.done) return
  s.paused = document.hidden
  if (s.paused) {
    music.pause()
    if (pointer) lift(pointer.id, true)
  } else music.resume()
})
get('retry').onclick = begin
get('sound').onclick = () => {
  if (!music) return
  muted = !muted
  music.mute(muted)
  get('sound').classList.toggle('muted', muted)
  get('sound').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound')
}
function enter(phase) {
  s.phase = phase
  mix()
  if (phase === 'evade') music.play('charge', 0.2, 0, 1.28)
  if (phase === 'hold' && !s.dodge) miss('Cannon hit', true)
  if (phase === 'echo' && s.broken) repair()
  if (phase === 'rings') repair()
  if (phase === 'core') {
    repair(Math.min(2, s.locks))
    s.coreHits = s.locks >= 3 ? 2 : 0
  }
  if (phase === 'escape') {
    s.destroyed = s.coreHits >= coreGoal
    if (s.destroyed) {
      flight.explode(s.core.point, 1)
      music.play('boom', 0.6, 0, 0.75)
      music.play('roll', 0.5, 0.55)
    }
  }
  if (isHold(phase) && pointer) startCharge(s.time, chart[s.index])
}
function targets(note, t) {
  if (!note || note.type !== s.phase || isHold(note.type) || note.type === 'rings') return []
  const left = note.at - t
  if (left > 1.72 && !s.idle) return []
  const approach = smooth((1.65 - left) / 1.65)
  const age = s.index === 0 ? 1 : Math.min(approach, smooth((t - (s.lastShot ?? -1)) / 0.44))
  const side = [0, -1, 1, 0, 1, -1, 1][note.index % 7]
  const target = { at: note.at, age, side, solo: true, distance: 110 - 56 * age }
  if (note.type === 'hull') {
    if ([1, 3, 5].includes(note.index)) {
      return [-1, 1].map((side) => ({
        ...target,
        solo: false,
        side,
        repair: side === (note.index === 3 ? -1 : 1),
      }))
    }
    return [{ ...target, side: note.index % 4 === 0 ? -1 : 1 }]
  }
  return [target]
}
function update(t) {
  s.time = t
  const q = (s.q = t / beat)
  const phase = phaseAt(q)
  if (!s.cannonBlast && q > 28.5) {
    s.cannonBlast = true
    music.atBeat(29.5 * beat, 'cannon', 0.28, -s.roll * 0.92, 0.81)
  }
  if (s.dodge) {
    const a = clamp((t - s.dodge.start) / 0.74)
    s.roll = s.dodge.sign * smooth(a) * (1 - smooth((q - 40) / 10))
    s.bank = -s.dodge.sign * Math.sin(a * Math.PI) * 0.52
  }
  if (s.move) {
    const a = clamp((t - s.move.start) / 0.32)
    s.laneX = s.move.from + (s.move.sign - s.move.from) * smooth(a)
    s.bank = -s.move.sign * Math.sin(a * Math.PI) * 0.19
  }
  while (s.index < chart.length) {
    const note = chart[s.index]
    if (isHold(note.type) && s.charging && t >= note.at - note.window && t - s.chargeStart >= 0.24) {
      arm(note)
      if (t >= note.at) {
        volley(t, note, s.queued && s.perfectRelease)
        continue
      }
    }
    if (t <= note.at + note.window) break
    if (note.type === 'rings') judgeRing(note)
    else {
      if (s.charging) music.sustain(false)
      missed(note)
    }
  }
  if (phase !== s.phase) enter(phase)
  const note = chart[s.index]
  s.charge = s.charging ? clamp((t - s.chargeStart) / 0.38) : 0
  s.targets = targets(note, t)
  s.beat = s.idle
    ? 0
    : Math.exp(-11 * (t % (beat * 2))) * ((q >= 24 && q < 40) || (q >= 88 && q < 104) ? 0.22 : 1)
  if (phase === 'escape' && s.destroyed) {
    const step = Math.floor((q - 249) / 2)
    if (step !== s.burst) {
      s.burst = step
      flight.explode(flight.screenPos(step % 2 ? 0.78 : 0.22, 0.28 + step * 0.064, 46), 0.34)
      music.play('burst', 0.27, step % 2 ? 0.75 : -0.75, 0.77)
    }
  }
  return note?.type === phase ? [note.at] : []
}
function frame(ms) {
  const dt = Math.min(0.06, (ms - lastFrame) / 1000)
  lastFrame = ms
  if (!s.done && !s.paused) {
    const t = s.idle ? 0 : music.time()
    const upcoming = update(t)
    flight.draw(s, dt)
    hud(s, upcoming)
    if (t >= duration || s.hp <= 0 || (s.phase === 'escape' && !s.destroyed)) finish()
  }
  requestAnimationFrame(frame)
}
try {
  ;[flight, music] = await Promise.all([buildFlight(get('space')), loadMusic()])
  resize()
  addEventListener('resize', resize)
  reset()
  requestAnimationFrame(frame)
} catch (error) {
  console.error(error)
  get('label').textContent = 'Load failed · Tap to retry'
  root.onclick = () => location.reload()
}
