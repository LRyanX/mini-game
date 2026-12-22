import {
  chart,
  parts,
  partAt,
  project,
  nearest,
  actionName,
  harpWidth,
  drums,
  instruments,
} from './concert.js'
import * as music from './music.js'
import { fire } from './band.js'
const $ = (s) => document.querySelector(s)
const spots = Array.from(document.querySelectorAll('.spot'))
const clamp = (x) => Math.min(1, Math.max(0, x))
let result, message
export function init(r, grade, text) {
  result = grade
  message = text
  Object.assign(r, {
    part: 0,
    cursor: 0,
    next: chart[0],
    held: false,
    lane: -1,
    lit: -1,
    creditTime: 0,
    plucks: Array(7).fill(-9),
    queue: [],
    strum: 0,
    drag: null,
    choice: -1,
    success: [0, 0, 0, 0],
  })
  $('#cues').hidden = true
  $('#aim').hidden = false
  $('#adjust').hidden = false
  $('header small').textContent = 'Beethoven · Ode to Joy'
}
function finish(r, hit, perfect, why = '', selected) {
  const n = r.next
  const lane = selected ?? (n.lane === 3 ? Math.max(0, r.choice) : n.lane)
  result(hit, perfect, why)
  fire(r, hit, lane)
  if (!hit || n.part !== 1) music.award(hit, n.beat)
  r.next = chart[++r.cursor]
  r.creditTime = 0
  r.choice = -1
  r.drag = null
  if (r.lit >= 0) {
    music.cut()
    r.lit = -1
  }
}
function updateLane(r, x, y) {
  r.lane = nearest(x / innerWidth, y / innerHeight, r.part)
}
function down(r, x, y) {
  updateLane(r, x, y)
  const b = r.beat,
    n = r.next
  if (!n || n.part !== r.part) return
  const dist = b - n.beat
  if (r.part === 1) {
    const inTime = Math.abs(dist) <= 0.39
    const ok = inTime && n.lane === r.lane
    music.drum(ok ? n : null, r.lane)
    if (ok) finish(r, true, Math.abs(dist) < 0.17)
    else if (inTime) finish(r, false, false, 'Wrong drum', r.lane)
    else if (dist < -0.39 && dist > -0.87) finish(r, false, false, 'Too early', r.lane)
  } else if (r.part === 2) {
    r.drag = { x, played: 0 }
  }
}
function drag(r, x, y) {
  updateLane(r, x, y)
  const n = r.next
  if (!n || n.part !== 2 || r.part !== 2 || !r.drag) return
  const b = r.beat,
    dist = b - n.beat
  const dx = ((x - r.drag.x) / harpWidth()) * (n.lane ? -1 : 1)
  if (dist < -0.4) {
    r.drag.x = x
    return
  }
  if (dx < -0.18) {
    finish(r, false, false, 'Wrong way')
    return
  }
  if (dx < 0.03) return
  const k = Math.min(7, 1 + Math.floor((dx - 0.03) * 13))
  while (r.drag.played < k) {
    if (r.drag.played === 0) r.drag.timing = dist
    const index = n.lane ? 6 - r.drag.played : r.drag.played
    music.pluck(n, index)
    r.plucks[index] = b
    r.drag.played++
  }
  if (k === 7) {
    r.strum = 1
    finish(r, true, Math.abs(r.drag.timing) < 0.26 && dist < 0.75)
  }
}
export function input(r, kind, x, y) {
  if (kind === 'up') {
    r.held = false
    r.drag = null
    r.lane = -1
    if (r.lit >= 0) {
      music.cut()
      r.lit = -1
    }
    return
  }
  if (kind === 'down') {
    r.held = true
    down(r, x, y)
  }
  if (kind === 'move' && r.held) drag(r, x, y)
}
function conduct(r, n, b, delta) {
  const t = b - n.beat
  if (t < 0) return
  const ok = r.held && (n.lane === r.lane || n.lane === 3 || n.lane === 4)
  const lane = n.lane === 4 ? 4 : r.lane
  if (ok) {
    if (r.lit !== lane) {
      if (r.choice < 0) {
        r.first = t
        fire(r, true, lane)
      }
      r.lit = lane
      r.choice = lane
      music.direct({ ...n, beat: b, duration: n.duration - t }, lane)
    }
    r.creditTime += Math.max(0, Math.min(delta, t, n.duration - t + delta))
  } else if (r.lit >= 0) {
    music.cut()
    r.lit = -1
  }
  if (t >= n.duration) {
    const hit = r.creditTime >= n.duration * 0.52
    finish(
      r,
      hit,
      hit && r.first < 0.205 && r.creditTime >= n.duration * 0.81,
      r.choice < 0 ? 'Missed cue' : 'Too short',
    )
  }
}
export function update(r, b, dt) {
  const part = partAt(b)
  if (part !== r.part) {
    r.part = part
    r.held = false
    r.lane = -1
    r.drag = null
    $('#aim').hidden = $('#adjust').hidden = true
    $('#cues').hidden = false
    $('header small').textContent = 'Act ' + (part+1) + ' · ' + parts[part]
    $('#feedback b').textContent = $('#feedback small').textContent = ''
  }
  r.strum = Math.max(0, r.strum - dt * 2.75)
  while (r.next && r.next.part < 3 && b > r.next.beat + (r.next.part === 1 ? 0.39 : 0.94)) {
    finish(r, false, false, r.next.part === 1 ? 'Miss' : r.drag?.played ? 'Strum farther' : 'Missed strum')
  }
  if (r.next?.part === 3) conduct(r, r.next, b, dt)
  const n = r.next,
    show = n?.part === part,
    delta = show ? n.beat - b : 12
  r.queue =
    part === 1 ? chart.slice(r.cursor, r.cursor + 4).filter((a) => a.part === 1 && a.beat - b < 1.7) : []
  for (let i = 0; i < 3; i++) {
    const el = spots[i],
      [x, y] = project(i, part)
    el.hidden = part === 2
    if (el.hidden) continue
    el.style.left = x * 100 + '%'
    el.style.top = y * 100 + '%'
    const lit = r.lit === i || r.lit === 4
    const call = delta < 1.95 && (i === n.lane || n.lane > 2)
    const time = call && delta <= (part === 1 ? 0.39 : 0.04)
    const name = (part === 1 ? drums : instruments)[i]
    el.className = 'spot' + (call ? ' cue' : '') + (time ? ' now' : '') + (lit ? ' live' : '')
    el.style.setProperty('--size', 1 + clamp(delta / 1.7) * 0.67)
    el.style.setProperty(
      '--fill',
      call && delta < 0 && part === 3 ? clamp(-delta / n.duration) * 360 + 'deg' : '0deg',
    )
    el.textContent = lit ? 'Live' : time && part === 1 ? 'Tap' : name
  }
  const sweep = $('#sweep')
  sweep.hidden = part !== 2 || !show
  if (part === 1) {
    if (b < 34) message('Lift to switch to drums', 'Tap the instrument as the note lands')
    else if (b > 62.43) message('Get ready to strum', 'Follow the rising or falling chimes')
    else message('Tap where the note lands', b < 41 ? 'Bass left · Snare right · Crash above' : '')
  } else if (part === 2) {
    if (!show) message('Time to conduct', 'Hold the glowing section for each phrase')
    else {
      const live = delta <= 0.4
      sweep.className = (n.lane ? 'reverse ' : '') + (live ? 'active' : '')
      sweep.style.width = harpWidth() + 'px'
      sweep.style.setProperty('--at', clamp((0.99 - delta) / 1.49) * 100 + '%')
      $('#sweep em').textContent = n.lane ? '‹ ‹ ‹' : '› › ›'
      if (b < 66) message('Swipe across the harp', 'Rising notes → right · Falling notes → left')
      else message(actionName(n), live ? 'Sweep halfway across' : 'Listen for chimes. Swipe on gold')
    }
  } else if (!show) message('Cut off', '')
  else if (b < 98.4) message('Hold the glowing section', 'Keep holding and follow the light')
  else if (n.lane === 4) message('Hold for the full orchestra', 'Stay on any section until the last note')
  else if (n.lane === 3) message('Pick a lead', 'Hold any section to bring it forward')
  else message(r.lit >= 0 ? 'Hold · ' + actionName(n) : 'Hold ' + actionName(n), 'Glide to the next section without lifting')
}
