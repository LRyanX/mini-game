import { guide, resetDeck } from './guide.js'
import { up, total, active } from './voyage.js'
import { build } from './world.js'
import * as audio from './sounds.js'
import { beat, beats, duration, advance, strike, fresh, gates, clamp } from './race.js'
const $ = (s) => document.querySelector(s),
  game = $('main'),
  drums = [$('#left'), $('#right')],
  pips = [...document.querySelectorAll('#pips i')]
let r = fresh(),
  state = 'loading',
  draw,
  then = performance.now(),
  pending = 0,
  tm = 0
function mode(name) {
  game.dataset.state = state = name
}
function put(q, text) {
  const el = $(q)
  if (el.textContent !== String(text)) el.textContent = text
}
function cue(a, b) {
  put('#cue', a)
  put('#help', b)
}
function pop(el, frames, ms) {
  el.getAnimations().forEach((a) => a.cancel())
  el.animate(frames, { duration: ms, easing: 'ease-out' })
}
// One suggestion per beat. Either side still scores, including a deliberate turn.
let suggestedBeat = -1,
  suggestedSide = -1,
  feedbackSide = 0,
  feedbackUntil = 0
function drumCue() {
  const ready = state === 'ready'
  const impact = !ready && r.t < feedbackUntil
  if (!impact && r.next !== suggestedBeat) {
    const gate = gates[r.gate]
    const offset = gate ? gate.x - r.x : 0
    const turning = gate && gate.d - r.d < 55 && Math.abs(offset) >= 3.7
    suggestedSide = turning ? Math.sign(offset) : -r.lastSide || -1
    suggestedBeat = r.next
  }
  const focus = impact ? feedbackSide : r.next < beats ? suggestedSide : 0
  const until = clamp((r.next * beat - r.t) / (beat - 0.23), 0, 1)
  for (const [i, drum] of drums.entries()) {
    const active = focus === (i ? 1 : -1)
    drum.classList.toggle('target', active && !impact)
    drum.classList.toggle('struck', active && impact)
    if (active && !impact && !ready) {
      const ring = drum.querySelector('i')
      ring.style.transform = 'scale(' + (1 + 0.25 * until) + ')'
      ring.style.opacity = 1 - 0.42 * until
    }
  }
}
function readyScreen() {
  r = fresh()
  resetDeck()
  put('#judge', '')
  suggestedBeat = -1
  feedbackUntil = 0
  $('#finish').hidden = true
  mode('ready')
  put('#rank b', 3)
  put('#count', '90.0s')
  put('#combo', '')
  put('#pace strong', 0)
  $('#bar i').style.width = '0%'
  pips.forEach((el) => el.classList.remove('lit'))
  drums.forEach((d) => d.querySelector('i').removeAttribute('style'))
  drumCue()
  cue('Tap left, then right', 'One tap per beat · Repeat a side to turn')
}
function fx(kind, side, text) {
  if (kind === 'charge') return audio.feedback(kind, side, r)
  const failed = ['miss', 'off', 'crash'].includes(kind),
    big = ['surge', 'gate', 'pass'].includes(kind)
  const color = failed ? '#ff9875' : big ? '#afffff' : '#ffe597'
  const grade = $('#judge')
  grade.style.color = color
  grade.textContent = text
  pop(
    grade,
    [
      { transform: 'translateY(9px) scale(.76)', opacity: 0 },
      { transform: 'scale(1.15)', opacity: 1, offset: 0.15 },
      { transform: 'scale(1)', opacity: 1, offset: 0.59 },
      { opacity: 0, transform: 'translateY(-22px)' },
    ],
    500,
  )
  if (side && !r.late) {
    feedbackSide = side
    feedbackUntil = r.t + (failed ? 0.14 : 0.23)
    for (const d of drums) {
      d.getAnimations({ subtree: true }).forEach((a) => a.cancel())
      d.classList.toggle('error', failed && d === (side < 0 ? drums[0] : drums[1]))
    }
    drumCue()
    const drum = drums[side < 0 ? 0 : 1]
    pop(
      drum,
      [
        { transform: 'scale(.88)', filter: 'brightness(1.8)' },
        { transform: 'scale(1.045)', offset: 0.39 },
        { transform: 'scale(1)' },
      ],
      210,
    )
    const boom = drum.querySelector('.shock')
    pop(
      boom,
      [
        { transform: 'scale(.65)', opacity: 0.98 },
        { transform: 'scale(1.48)', opacity: 0 },
      ],
      225,
    )
    pop(
      drum.querySelector('b'),
      [{ textShadow: '0 0 25px ' + color }, { textShadow: '0 2px 3px #210904' }],
      210,
    )
  }
  if (big || kind === 'crash') {
    $('#aura').style.background = 'radial-gradient(ellipse at center,transparent 54%,' + color + '77)'
    pop($('#aura'), [{ opacity: 0.85 }, { opacity: 0 }], 480)
    $('#aura').style.opacity = 0
  }
  if (navigator.userActivation?.hasBeenActive && navigator.vibrate && kind !== 'miss')
    navigator.vibrate(big ? [18, 18, 26] : failed ? 10 : 18)
  audio.feedback(kind, side, r)
}
function begin(side) {
  r = fresh()
  $('#finish').hidden = true
  mode('play')
  audio.start()
  strike(r, 0, side, fx)
}
function step() {
  const t = clamp(audio.clock(), r.t, duration)
  advance(r, t, fx)
  if (t >= duration) {
    mode('end')
    const win = r.rank === 1
    audio.end(win)
    $('#finish').hidden = false
    put('#place', 'VALHALLA · RESULTS')
    put('h1', win ? 'Victory' : r.rank === 2 ? '2nd place' : '3rd place')
    put(
      '#finish p',
      win
        ? 'Won by ' + Math.round(r.d - Math.max(...r.foes.map((f) => f.d))) + ' m'
        : r.good < 17
          ? 'Alternate sides as the rings close.'
          : r.finals < 2
            ? 'Hold to draft. Swipe out on the beat.'
            : 'Raise the sail and hit the final beat.',
    )
    put(
      '#stats',
      'Hits ' +
        r.good +
        ' / ' +
        total +
        '   Perfect ' +
        r.perfect +
        '   Best streak ' +
        r.best +
        '\nLandings ' +
        r.escaped +
        '/2   Storm ' +
        r.avoided +
        '/7   Drafts ' +
        r.finals +
        '/2',
    )
  }
}
function interact(side) {
  if (state === 'end' || state === 'error') return
  audio.unlock()
  if (state === 'loading') {
    pending ||= side
    return
  }
  if (state === 'ready') begin(side)
  else {
    step()
    if (state === 'play') strike(r, r.t, side, fx)
  }
}
let pointer = null,
  key = null,
  originX = 0
function release(cancel = false) {
  if (state === 'play' && r.hold) {
    step()
    if (state === 'play') up(r, fx, cancel)
  }
  pointer = key = null
}
game.addEventListener('pointermove', (e) => {
  if (e.pointerId === pointer && r.hold)
    r.swipe = clamp((e.clientX - originX) / Math.min(innerWidth * 0.085, 42), -1, 1)
})
game.addEventListener('pointerup', (e) => {
  if (e.pointerId === pointer) release()
})
game.addEventListener('pointercancel', (e) => {
  if (e.pointerId === pointer) release(true)
})
game.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,a,#finish') || e.button > 0 || !e.isPrimary) return
  pointer = e.pointerId
  originX = e.clientX
  game.setPointerCapture(pointer)
  interact(e.clientX < innerWidth * 0.5 ? -1 : 1)
})
game.addEventListener(
  'touchend',
  () => {
    if (state === 'play' || pending) audio.unlock()
  },
  { passive: true },
)
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (['KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'].includes(e.code)) {
    e.preventDefault()
    const side = ['KeyA', 'ArrowLeft'].includes(e.code) ? -1 : 1
    if (r.hold) {
      if (active(r)?.type === 'draft' && side !== r.hold.side) {
        r.swipe = side
        release()
      }
      return
    }
    key = e.code
    interact(side)
  }
})
window.addEventListener('keyup', (e) => {
  if (e.code === key) release()
})
game.oncontextmenu = () => false
$('#retry').onclick = readyScreen
$('#audio').onclick = () => {
  const m = audio.mute()
  $('#audio').classList.toggle('muted', m)
  $('#audio').setAttribute('aria-label', m ? 'Unmute' : 'Mute')
}
document.addEventListener('visibilitychange', () => {
  if (state === 'play') {
    if (document.hidden) {
      release(true)
      audio.pause()
    } else audio.unlock()
  }
})
function update() {
  put('#rank b', r.rank)
  put('#count', (duration - r.t).toFixed(1) + 's')
  put('#combo', r.chain ? 'Streak × ' + r.chain : '')
  put('#pace strong', Math.round(r.v * 3.6))
  $('#bar i').style.width = (r.t * 100) / duration + '%'
  if (r.late) {
    audio.follow(r)
    return guide(r, cue, key !== null)
  }
  drumCue()
  pips.forEach((el, i) =>
    el.classList.toggle('lit', r.chain > 0 && ((r.chain - 1) % 4 >= i || r.t - r.boost < 0.75)),
  )
  const g = gates[r.gate]
  if (r.next === beats) cue('Fork ahead', 'Blue takes one beat · Gold takes two')
  else if (r.t < 3) cue('One tap per beat', 'Tap as the ring closes. Alternate sides.')
  else if (g && g.d - r.d < 55) {
    const offset = g.x - r.x
    cue(
      Math.abs(offset) < 3.7 ? 'Stay on course' : offset < 0 ? 'Steer left' : 'Steer right',
      Math.abs(offset) < 3.7
        ? 'Alternate taps between the fires'
        : 'Keep tapping ' + (offset < 0 ? 'left' : 'right') + ' to turn',
    )
  } else if (r.t > 16)
    cue(r.rank === 1 ? 'Keep the lead' : 'Make your move', 'Hit four beats in a row to boost')
  else if (r.t - r.boost < 1.3) cue('Ride the surge', 'Alternate sides to stay on course')
  else cue('Alternate for speed', 'Tap one side twice to turn')
}
function frame(now) {
  const dt = clamp((now - then) / 1000, 0, 0.06)
  then = now
  if (state === 'play') {
    step()
    update()
  }
  if (state !== 'end') {
    tm += dt
    draw(r, tm, dt, state === 'ready')
  }
  requestAnimationFrame(frame)
}
try {
  ;[draw] = await Promise.all([build($('#sea')), audio.load()])
  draw(r, 0, 0, true)
  readyScreen()
  if (pending) begin(pending)
  requestAnimationFrame(frame)
} catch (e) {
  console.error(e)
  mode('error')
  cue('Could not load the race', 'Tap to retry')
  game.onclick = () => location.reload()
}
