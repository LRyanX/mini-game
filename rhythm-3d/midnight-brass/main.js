import * as play from './play.js'
import { total, passMark, length } from './concert.js'
import * as music from './music.js'
import * as stage from './stage.js'
const $ = (s) => document.querySelector(s),
  root = $('main')
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const { score, tune } = music
const r = {}
let pointer = null,
  anchor,
  raw,
  dragStart,
  muted = false,
  prev = performance.now()
function message(a, b = '') {
  if ($('#hint').textContent !== a) $('#hint').textContent = a
  if ($('#sub').textContent !== b) $('#sub').textContent = b
}
function display() {
  $('#total').textContent = r.points
  $('#aim').style.top = $('#adjust').style.top = 40.4 - (r.pitch - 2) * 7.4 + '%'
}
function reset() {
  Object.assign(r, {
    beat: 0,
    index: 0,
    points: 0,
    hits: 0,
    combo: 0,
    best: 0,
    blow: false,
    playing: false,
    pitch: 2,
    credit: 0,
    quality: 0,
    done: false,
  })
  raw = 2
  pointer = null
  play.init(r, grade, message)
  stage.reset()
  display()
  root.dataset.beat = '0'
  root.dataset.state = 'ready'
  $('#result').hidden = true
  $('#bar i').style.width = '0%'
  $('#feedback b').textContent = $('#feedback small').textContent = $('#adjust').textContent = ''
  $('#duration').style.strokeDashoffset = 0
  $('#aim').className = ''
  message('Tap to play', 'Hold and slide up or down to tune')
}
function tuneTo(v) {
  raw = clamp(v, 0, 4)
  const lo = Math.floor(raw),
    frac = raw - lo
  const t = clamp((frac - 0.18) / 0.64)
  r.pitch = lo + t * t * (3 - 2 * t)
  const midi = 60 + tune[lo] + (r.pitch - lo) * ((tune[lo + 1] ?? 7) - tune[lo])
  music.breath(r.blow, midi)
  display()
}
function start(id, y, x = innerWidth / 2) {
  if (pointer !== null || !['ready', 'playing'].includes(root.dataset.state)) return
  if (!r.playing) return
  tick()
  if (!r.playing) return
  pointer = id
  if (r.part) {
    play.input(r, 'down', x, y)
    return
  }
  anchor = y
  dragStart = raw
  r.blow = true
  tuneTo(raw)
}
function stop(id) {
  if (id !== pointer) return
  if (r.playing) tick()
  if (r.part) play.input(r, 'up')
  r.blow = false
  pointer = null
  music.breath(false)
}
function begin() {
  if (root.dataset.state !== 'ready') return
  music.start(muted)
  r.playing = true
  root.dataset.state = 'playing'
}
let opening = null
root.addEventListener('pointerup', (e) => {
  if (e.pointerId === opening && !e.target.closest('button,section') && e.button === 0) begin()
  opening = null
})
root.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,section') || e.button !== 0 || pointer !== null) return
  if (!r.playing && root.dataset.state === 'ready') opening = e.pointerId
  e.preventDefault()
  root.setPointerCapture(e.pointerId)
  start(e.pointerId, e.clientY, e.clientX)
})
root.addEventListener('pointermove', (e) => {
  if (pointer !== e.pointerId || !r.playing) return
  tick()
  if (r.part) {
    play.input(r, 'move', e.clientX, e.clientY)
    return
  }
  const d = innerHeight * 0.074
  const v = dragStart + (anchor - e.clientY) / d
  if (v < 0 || v > 4) {
    anchor = e.clientY
    dragStart = clamp(v, 0, 4)
  }
  tuneTo(v)
})
for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
  root.addEventListener(evt, (e) => stop(e.pointerId))
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.target.closest('button')) return
  if (e.code === 'Space') {
    e.preventDefault()
    begin()
    start('key', 0)
  } else if (r.playing && !r.part && ['ArrowUp', 'ArrowDown'].includes(e.code)) {
    tick()
    tuneTo(Math.round(raw) + (e.code === 'ArrowUp' ? 1 : -1))
  }
})
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') stop('key')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && pointer !== null) stop(pointer)
  music.pause(document.hidden)
})
$('#mute').onclick = (e) => {
  muted = !muted
  music.mute(muted)
  e.currentTarget.classList.toggle('off', muted)
  e.currentTarget.setAttribute('aria-label', muted ? 'Unmute' : 'Mute')
  e.currentTarget.blur()
}
// A touch held through the final chord may release over the newly visible button.
let retryPointer = null
$('#retry').addEventListener('pointerdown', (e) => {
  if (root.dataset.state === 'ended') retryPointer = e.pointerId
})
$('#retry').addEventListener('pointercancel', () => { retryPointer = null })
$('#retry').addEventListener('click', (e) => {
  if (root.dataset.state === 'ended' && (retryPointer !== null || e.detail === 0)) reset()
  retryPointer = null
})
function judge(n) {
  const ratio = r.credit / (n.end - n.start)
  const hit = ratio >= 0.47,
    perfect = ratio >= 0.755 && r.quality / r.credit > 0.82
  r.done = true
  grade(hit, perfect, n.key < 0 ? 'Missed rest' : !r.blow ? 'Silent' : 'Off key', n.key)
}
function grade(hit, perfect, why, key = -2) {
  r.combo = hit ? r.combo + 1 : 0
  if (hit) {
    r.hits++
    r.success[r.part]++
  }
  r.best = Math.max(r.best, r.combo)
  r.points += hit ? (perfect ? 100 : 65) + Math.min(10, r.combo) * 5 : 0
  if (!r.part) {
    music.streak(r.combo, key)
    stage.strike(hit)
  }
  $('#feedback').className = hit ? '' : 'bad'
  $('#feedback b').textContent = hit ? (key === -1 ? 'Good rest' : perfect ? 'Perfect' : 'Hit') : why
  $('#feedback small').textContent = hit
    ? !r.part && r.combo === 4
      ? 'Strings join · Streak 4'
      : 'Streak ' + r.combo
    : 'Streak broken'
  $('#feedback').animate(
    [
      { opacity: 0, transform: 'translate(-50%,6px) scale(.94)' },
      { opacity: 1, transform: 'translate(-50%,0) scale(1)' },
    ],
    { duration: 145 },
  )
  display()
}
function end() {
  r.playing = false
  r.blow = false
  pointer = null
  root.dataset.state = 'ended'
  $('#cues').hidden = true
  r.held = false
  const pass = r.hits >= passMark && r.success[3] >= 6
  music.close(pass)
  $('#result').hidden = false
  $('h2').textContent = pass ? (r.hits === total ? 'Standing Ovation' : 'Bravo!') : 'Try Again'
  $('#points').textContent = r.points + ' pts'
  $('#details').textContent = r.hits + ' / ' + total + ' hits · Best streak ' + r.best
  $('#comment').textContent = pass
    ? 'Solo ' +
      r.success[0] +
      ' · Drums ' +
      r.success[1] +
      ' · Harp ' +
      r.success[2] +
      ' · Finale ' +
      r.success[3]
    : 'Get ' + passMark + ' hits, including 6 in the finale'
}
function tick() {
  const time = music.beat()
  if (time < 0) {
    message(r.blow ? 'Keep holding' : 'Hold to play', 'Slide up for higher notes, down for lower')
    $('#duration').style.strokeDashoffset = 232.5 * clamp(-time / 2)
    $('#aim').className = r.blow ? 'match' : ''
    return
  }
  const b = clamp(time, 0, length),
    dt = b - r.beat
  // Integrate the previous input right up to each event, including between frames.
  while (r.index < score.length) {
    const n = score[r.index],
      duration = n.end - n.start
    const delta = Math.max(0, Math.min(b, n.end) - Math.max(r.beat, n.start))
    const err = Math.abs(n.key - r.pitch)
    if (n.key === -1 ? !r.blow : r.blow && err < 0.56) {
      r.credit += delta
      r.quality += delta * (n.key === -1 ? 1 : 1 - err)
    }
    if (!r.done && (b >= n.end || r.credit >= duration * 0.76)) judge(n)
    if (b < n.end) break
    r.index++
    r.credit = r.quality = 0
    r.done = false
  }
  r.beat = b
  root.dataset.beat = b.toFixed(3)
  $('#bar i').style.width = (100 * b) / length + '%'
  if (b >= 32) {
    if (!r.part) {
      music.breath(false)
      r.blow = false
      pointer = null
    }
    play.update(r, b, dt)
    if (b >= length) end()
    return
  }
  const n = score[r.index],
    diff = n.key - r.pitch,
    rest = n.key === -1
  if (rest && !r.blow && raw !== 2) tuneTo(2)
  const match = rest ? !r.blow : Math.abs(diff) < 0.56 && r.blow
  $('#duration').style.strokeDashoffset = (232.5 * (b - n.start)) / (n.end - n.start)
  $('#aim').className = match ? 'match' : ''
  $('#adjust').textContent = rest ? '' : !r.blow ? 'Hold' : match ? '' : diff > 0 ? '↑ Higher' : '↓ Lower'
  if (b >= 13.5 && b < 15) message('Get ready to rest', 'Lift when the blue bars reach the ring')
  else if (rest) message(r.blow ? 'Lift to breathe' : 'Ready…', 'Hold again when the gold note returns')
  else if (!r.blow) message('Hold to resume', 'Slide up for higher notes, down for lower')
  else if (b < 4) message('Match the large gold note', 'Slide up for higher notes, down for lower')
  else if (b >= 29.5) message('Hold this note, then drums')
  else message('', '')
}
let perch = 0
function frame(now) {
  const dt = clamp((now - prev) / 1000, 0, 0.12)
  prev = now
  if (r.playing) tick()
  perch = stage.draw(r, dt)
  requestAnimationFrame(frame)
}
Promise.all([music.prepare(), stage.build($('canvas'))])
  .then(() => {
    reset()
    frame(performance.now())
  })
  .catch((e) => {
    console.error(e)
    message('Could not load the orchestra', 'Tap to reload')
    document
      .querySelector('canvas')
      .parentNode.addEventListener('click', () => location.reload(), { once: true })
  })


