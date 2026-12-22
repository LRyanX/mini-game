import { crossing, total, limit } from './movements.js'
import { build } from './sea.js'
import * as sound from './music.js'
const $ = (q) => document.querySelector(q)
const game = $('main'),
  title = $('#title'),
  hint = $('#hint'),
  wave = $('#wave'),
  grade = $('#grade'),
  chain = $('#chain')
const bars = Array.from({ length: 29 }, () => wave.appendChild(document.createElement('i')))
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
let state = 'loading',
  draw,
  id = null,
  base = 0,
  pitch = 0,
  held = false,
  muted = false
let t = 0,
  index = 0,
  y = 0,
  dive = 0,
  flash = 0,
  crash = 0,
  combo = 0,
  best = 0,
  score = 0,
  lives = 3,
  hits = 0,
  arch = null,
  since = -1
let graded = false,
  voiced = false,
  sceneTime = 0
let tried,
  slices,
  prev = 0,
  last = performance.now(),
  pending = false
const rows = sound.chart
let voyage, pod, lastMatch
function playPod(now, side = 0) {
  const event = sound.duet[pod.index]
  if (!event) return
  const [at, target] = event
  const delta = now - at
  if (delta < -limit) {
    if (side && delta > -1) pod.early = now
    return
  }
  if (!side && delta <= limit) return
  const ok = delta <= limit && side === target
  pod.index++
  if (ok) {
    pod.hits++
    pod.last = now
    pod.bank = side
  }
  judge(
    ok,
    ok
      ? Math.abs(delta) < 0.15
        ? 'In perfect sync'
        : 'On beat'
      : delta > limit
        ? 'Missed the beat'
        : 'Wrong side',
    Math.abs(delta) < 0.15 ? 520 : 320,
    true,
  )
}
function duetGuide() {
  if (game.dataset.phase !== 'duet') {
    game.dataset.phase = 'duet'
    game.style.setProperty('--accent', '#ffe19e')
    role.textContent = 'Duet'
    marks.innerHTML = ''
    hud()
  }
  playPod(t)
  const next = sound.duet[pod.index]
  notes.textContent = pod.hits + ' / ' + sound.duet.length
  if (!next) cue('Dive deeper', 'Light up jellyfish on the beat')
  else
    cue(
      'Tap as the rings meet',
      t - pod.early < 0.55 ? 'Too soon. Tap again!' : 'Tap the side of the glowing whale',
    )
}
function damage(reason) {
  lives = Math.max(0, lives - 1)
  crash = 1
  hud()
  if (!lives) result(false, reason)
}
function restore() {
  lives = Math.min(3, lives + 1)
  hud()
}
function judge(ok, msg, points, light) {
  if (ok) {
    combo++
    best = Math.max(best, combo)
    score += points + combo * 25
  } else combo = 0
  hud()
  feedback(msg, ok, light)
}
function mode(s) {
  state = game.dataset.state = s
}
function cue(a, b) {
  if (title.textContent !== a) title.textContent = a
  if (hint.textContent !== b) hint.textContent = b
}
function resetPhrase() {
  graded = false
  voiced = false
  tried = false
  lastMatch = -Infinity
  slices = [0, 0]
  since = held ? -10 : 0
  if (held) sound.sing(0, false)
}
function reset() {
  t = prev = index = y = dive = flash = crash = combo = best = score = hits = pitch = 0
  held = false
  id = null
  pod = { index: 0, hits: 0, bank: 0, last: -5, early: -5 }
  voyage = crossing({ cue, judge, damage, restore, swell: sound.swell })
  lives = 3
  game.dataset.phase = 'listen'
  arch = null
  resetPhrase()
  $('#finish').hidden = true
  $('#controls').hidden = false
  grade.textContent = ''
  grade.getAnimations().forEach((a) => a.cancel())
  mode('play')
  sound.begin()
  hud()
}
function hud() {
  $('#score').textContent = String(score).padStart(4, '0')
  chain.textContent = combo ? (t >= sound.intro ? 'Combo × ' : 'Echo streak × ') + combo : ''
  Array.from($('#hearts').children).forEach((v, i) => v.classList.toggle('lost', i >= lives))
}
function result(ok, reason) {
  mode('end')
  held = false
  id = null
  sound.stop()
  $('#finish').hidden = false
  $('#controls').hidden = true
  $('#badge').textContent = ok ? 'Coral Sea · Song complete' : 'Coral Sea · Song interrupted'
  $('h1').textContent = ok
    ? hits + pod.hits + voyage.hit === rows.length + sound.duet.length + total
      ? 'Perfect harmony'
      : 'Together again'
    : 'Try again'
  $('#reason').textContent = reason
  $('#stats').textContent =
    'Echoes ' +
    hits +
    '/6 · Beats ' +
    (pod.hits + voyage.hit) +
    '/' +
    (sound.duet.length + total) +
    ' · Best streak ' +
    best
}
function feedback(msg, ok, light = false) {
  grade.getAnimations().forEach((a) => a.cancel())
  grade.textContent = msg
  grade.style.color = ok ? '#fff1b4' : '#ffb69d'
  grade.animate(
    [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0, transform: 'translateY(-14px)' },
    ],
    { duration: t < sound.intro ? 460 : 850 },
  )
  if (ok) flash = 1
  if (light && ok) sound.swell('pluck')
  else sound.chime(ok)
}
// The two ends of a glide each have to be heard. Regripping can recover
// a missed part, but holding just one pitch cannot fill both ends.
function complete(row) {
  if (lastMatch < row.end - 0.26) return false
  if (row.steps.length === 1) return slices[0] >= row.n * sound.beat * 0.55
  return Math.min(...slices) >= 0.18 && slices[0] + slices[1] >= 0.75 && (index !== 4 || arch === true)
}
function gradePhrase(row) {
  const turns = row.steps.length > 1
  const fraction =
    (slices[0] + slices[1]) / (row.end - row.answer - (turns ? (index === 4 ? 0.82 : 0.42) : 0.15))
  const ok = complete(row)
  if (ok) {
    combo++
    hits++
    best = Math.max(best, combo)
    score += Math.round(Math.min(1, fraction) * 100) * 10 + combo * 50
    feedback(index === 4 ? 'Arch cleared!' : fraction > 0.81 ? 'Perfect harmony' : 'In tune', true)
  } else {
    lives--
    combo = 0
    const why =
      index === 4 && !arch
        ? 'Late dive'
        : since < 0
          ? 'Release to breathe'
          : !tried
            ? 'Hold and slide on your turn'
            : turns && slices[0] < 0.18
              ? 'Off pitch at the start'
              : turns && slices[1] < 0.18
                ? 'Missed the glide'
                : slices[0] + slices[1] > 0.06
                  ? 'Hold a little longer'
                  : 'Slide into the ring'
    feedback(why, false)
    if (!lives) {
      hud()
      result(false, why)
      return
    }
  }
  hud()
  graded = true
  if (held) since = -1
  if (voiced) sound.sing(0, false)
  voiced = false
}
function showWave(v, key) {
  for (let i = 0; i < bars.length; i++) {
    const x = (i - 14) / 14,
      amp = 0.1 + v * (1 - x * x) * (0.23 + 0.77 * Math.pow(Math.sin(key + i * 0.61), 2))
    bars[i].style.transform = 'scaleY(' + amp + ')'
  }
}
const meter = $('#pitch'),
  target = $('#goal'),
  pearl = $('#pearl'),
  finger = $('#finger')
const role = $('#phrase span'),
  notes = $('#phrase strong'),
  marks = $('#beats')
function guide(row, phase, elapsed, goal, resonance) {
  const call = phase === 'listen',
    preparing = phase === 'prepare',
    resting = phase === 'rest'
  if (game.dataset.phase !== phase) game.dataset.phase = phase
  const barStart = call ? row.start : preparing ? row.listenEnd : resting ? row.end : row.answer
  const barsCount = call || phase === 'sing' ? row.n : 1
  if (marks.childElementCount !== barsCount) marks.innerHTML = '<i></i>'.repeat(barsCount)
  for (let i = 0; i < barsCount; i++)
    marks.children[i].style.setProperty('--fill', clamp((t - barStart) / sound.beat - i, 0, 1) * 100 + '%')
  if (resting) {
    role.textContent = 'Rest'
    notes.textContent = index + 1 + ' / ' + rows.length
    cue(
      held ? 'Let go to breathe' : index === rows.length - 1 ? 'Here comes the pod' : 'Take a breath',
      index === rows.length - 1 ? 'Tap left or right in the duet' : 'Listen for her next call',
    )
    return
  }
  const turns = row.steps.length > 1,
    first = row.steps[0][1],
    note = first > 0 ? 'High' : 'Low'
  const next = first > 0 ? 'Low' : 'High',
    shape = turns ? note + ' → ' + next : note
  const live = held && since >= 0,
    readyToRelease = complete(row)
  const ahead = sound.melody(row, elapsed)
  const changing = turns && elapsed >= row.steps[1][0] * sound.beat
  const direction = (changing ? -first : first) > 0 ? 'up' : 'down'
  const color = call ? '#ffe09a' : preparing ? '#c0e5ff' : '#8bffed'
  game.style.setProperty('--accent', color)
  meter.style.setProperty('--target', color)
  meter.classList.toggle('matched', resonance)
  meter.classList.toggle('complete', readyToRelease && resonance)
  // The outer halo is the scored pitch. The solid pearl is always the player's actual tone.
  target.style.top = (1 - goal) * 50 + '%'
  pearl.style.top = (1 - (live ? pitch : 0)) * 50 + '%'
  const demo = call && !held
  const slide = clamp((elapsed - 0.17) / 0.53, 0, 1)
  const demoPitch = goal * slide * slide * (3 - 2 * slide)
  finger.style.display = demo ? 'block' : 'none'
  finger.style.top = (1 - demoPitch) * 50 + '%'
  const label = call ? 'Listen' : preparing ? 'Ready' : 'Your turn'
  if (role.textContent !== label) role.textContent = label
  if (notes.textContent !== shape) notes.textContent = shape
  if (held && since < 0) cue('Let go to breathe', 'Release, then hold and slide')
  else if (preparing) {
    cue(
      'Start next beat',
      live ? 'Keep holding. Green means go!' : 'Hold and slide ' + direction + ' as it turns green',
    )
  } else if (call) {
    if (live) cue('Get ready', 'Green means go!')
    else if (turns) cue('Listen for the glide', first > 0 ? 'Slide up, then down' : 'Slide down, then up')
    else cue('Listen to her song', 'When green, hold and slide ' + direction)
  } else if (readyToRelease) cue('✓ In tune', live ? 'You can let go' : 'Wait for the next call')
  else if (index === 4 && arch === false) cue('Late dive', 'Slide down sooner on the glide')
  else if (changing && goal * first < -0.55 && slices[0] < 0.18)
    cue('Missed the start', 'Start with a steady ' + note.toLowerCase() + ' note')
  else if (!live) cue('Hold and slide ' + direction, 'Touch anywhere on the screen')
  else if (changing && pitch * first > -0.55) cue('Slide ' + direction, 'Follow the ring')
  else if (changing && !resonance && goal * first > -0.55) cue('Keep holding', 'Let the ring reach the dot')
  else if (resonance)
    cue(
      'Keep holding',
      turns && !changing
        ? 'Glide ' + (next === 'High' ? 'up' : 'down') + ' next. Keep holding!'
        : index === 4
          ? 'Stay low to dive under the arch'
          : 'Hold the note to the end',
    )
  else cue(pitch < ahead ? 'Slide higher' : 'Slide lower', 'Move the dot into the ring')
}
// Map the extended soundtrack onto the original camera path, locking the
// physical arch crossing to the low note. Music pulses still use real beats.
function pathTime(t) {
  if (t <= sound.archTime) return (t * 21.46) / sound.archTime
  return 21.46 + ((25 - 21.46) * (t - sound.archTime)) / (sound.intro - sound.archTime)
}
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.08)
  last = now
  const ready = state === 'ready'
  let goal = 0,
    call = false,
    resonance = false
  if (state === 'play') {
    t = Math.max(prev, sound.clock())
    const delta = Math.min(0.09, t - prev)
    prev = t
    const sheen = (center, width) => Math.max(0, 1 - Math.abs(t - center) / width) ** 2
    $('#foam').style.opacity = Math.max(sheen(44, 1.09), voyage.launches ? sheen(86.46, 0.76) : 0)
    sceneTime =
      pathTime(Math.min(t, sound.intro)) + clamp(t - sound.intro, 0, sound.deepStart - sound.intro) * 0.55
    if (t >= sound.intro) {
      if (voiced) {
        sound.sing(0, false)
        voiced = false
      }
      if (t < sound.deepStart) {
        y *= Math.exp(-dt * 4)
        dive *= Math.exp(-dt * 4)
        duetGuide()
      } else voyage.update(t)
    } else {
      if (graded && t >= rows[index].next && index + 1 < rows.length) {
        index++
        resetPhrase()
      }
      const row = rows[index]
      if (row) {
        const phase = sound.phase(row, t)
        call = phase === 'listen'
        const singing = phase === 'sing'
        const elapsed = call ? t - row.start : singing ? t - row.answer : 0
        goal = phase === 'rest' ? 0 : sound.melody(row, elapsed)
        const turns = row.steps.length > 1,
          arc = index === 4
        const breathing = since < 0
        const error = Math.abs(pitch - goal)
        resonance = held && !breathing && singing && error < 0.45
        const active = singing && held && !breathing
        if (active !== voiced) {
          voiced = active
          sound.sing(pitch, active)
        }
        const targetY =
          sceneTime >= 21.46 && sceneTime < 22.7 && arch !== null
            ? -2.22
            : held && !breathing && (singing || phase === 'prepare')
              ? pitch * 2.25
              : 0
        const old = y
        y += (targetY - y) * (1 - Math.exp(-dt * 7.8))
        dive += (clamp(((y - old) / Math.max(0.001, dt)) * 0.12, -1, 1) - dive) * (1 - Math.exp(-dt * 10))
        if (arc && arch === null && t >= sound.archTime) {
          arch = y < -0.95
          if (!arch) {
            crash = 1
          }
        }
        if (arc && arch === false) y += (-1.7 - y) * (1 - Math.exp(-dt * 23))
        if (active) tried = true
        if (resonance && (!turns || Math.abs(goal) > 0.55)) {
          lastMatch = t
          const second = turns && goal * row.steps[0][1] < 0
          slices[second ? 1 : 0] += Math.min(delta, t - row.answer)
        }
        if (phase === 'rest' && !graded) gradePhrase(row)
        guide(row, phase, elapsed, goal, resonance)
      }
    }
    $('#timeline div').style.width = Math.min((t * 100) / sound.duration, 100) + '%'
    const location =
      t >= 74
        ? 'Sunset Sea'
        : t >= 58
          ? 'Twin Currents'
          : t >= 44
            ? 'Starlit Deep'
            : t < rows[4].start
              ? 'Coral Reef'
              : t < rows[5].start
                ? 'Echo Canyon'
                : 'Crescent Bay'
    if ($('#place').textContent !== location) $('#place').textContent = location
    if (t >= sound.duration && state === 'play')
      result(
        voyage.launches > 0,
        voyage.launches
          ? voyage.launches + (voyage.launches === 1 ? ' leap' : ' leaps') + ' with the pod at sunset'
          : 'Let go on the crest to leap',
      )
  } else if (ready) showWave(0.69, now * 0.003)
  flash = Math.max(0, flash - dt * 1.32)
  crash = Math.max(0, crash - dt * 2)
  draw({
    t: sceneTime,
    musicTime: t,
    fx: voyage?.fx,
    pod:
      t >= sound.intro && t < sound.deepStart
        ? { ...pod, next: sound.duet[pod.index], elapsed: t - sound.intro }
        : null,
    dt,
    ready,
    y,
    dive,
    goal,
    call,
    holding: voiced,
    resonance,
    flash,
    crash,
    ended: state === 'end',
  })
  requestAnimationFrame(frame)
}
function start(e) {
  if (e.target.closest('button,a,#finish') || id !== null || e.button > 0) return
  sound.unlock()
  if (state === 'loading') {
    pending = true
    return
  }
  if (state === 'ready') {
    reset()
  }
  if (state === 'play' && sound.clock() >= sound.intro) {
    const now = sound.clock()
    if (now < sound.deepStart) {
      playPod(now, e.clientX < innerWidth * 0.5 ? -1 : 1)
      return
    }
    id = e.pointerId
    game.setPointerCapture(id)
    held = true
    voyage.down(sound.clock(), e.clientX / innerWidth)
    return
  }
  if (state !== 'play' || sound.phase(rows[index], t) === 'rest') return
  id = e.pointerId
  game.setPointerCapture(id)
  base = e.clientY
  held = true
  pitch = 0
  since = t
}
function move(e) {
  if (t >= sound.intro || e.pointerId !== id || !held || since < 0) return
  const unit = clamp(innerHeight * 0.032, 21, 30)
  const v = (base - e.clientY) / unit
  pitch = Math.sin((clamp(v, -1, 1) * Math.PI) / 2)
  if (Math.abs(v) > 1) base = e.clientY + pitch * unit
  if (voiced) sound.sing(pitch, true)
}
function up(e) {
  if (e && e.pointerId !== id) return
  if (state === 'play' && held && t >= sound.deepStart) voyage.up(sound.clock(), e?.type !== 'pointerup')
  id = null
  held = false
  since = 0
  pitch = 0
  voiced = false
  sound.sing(0, false)
}
game.addEventListener('pointerdown', start)
game.addEventListener('pointermove', move)
for (const type of ['pointercancel', 'pointerup', 'lostpointercapture']) game.addEventListener(type, up)
game.addEventListener(
  'touchend',
  () => {
    if (state !== 'end') sound.unlock()
  },
  { passive: true },
)
game.oncontextmenu = (e) => e.preventDefault()
$('#mute').onclick = () => {
  muted = !muted
  sound.setMuted(muted)
  $('#mute').classList.toggle('muted', muted)
  $('#mute').setAttribute('aria-label', muted ? 'Unmute' : 'Mute')
}
$('#retry').onclick = reset
document.addEventListener('visibilitychange', () => {
  if (state !== 'play') return
  if (document.hidden) {
    up()
    sound.suspend()
  } else sound.unlock()
})
async function load() {
  try {
    ;[draw] = await Promise.all([build($('#ocean')), sound.prepare()])
    mode('ready')
    cue('Tap to wake the sea', 'Listen, then hold and slide to echo')
    if (pending) reset()
    requestAnimationFrame(frame)
  } catch (e) {
    console.error(e)
    cue('Loading failed', 'Tap to reload')
    game.onclick = () => location.reload()
  }
}
load()
