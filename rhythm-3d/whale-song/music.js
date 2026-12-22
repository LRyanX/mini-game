import { blooms, forks, crests } from './movements.js'
// Equal phrases with a single beat for each handoff.
// Use the same absolute audio clock for the score, prompts, animation and cues.
export const beat = 0.5
const phrases = [
  [4, [[0, 1]]],
  [4, [[0, -1]]],
  [
    4,
    [
      [0, -1],
      [1.5, -1],
      [2.5, 1],
    ],
  ],
  [
    4,
    [
      [0, 1],
      [1.5, 1],
      [2.5, -1],
    ],
  ],
  [
    6,
    [
      [0, 1],
      [1.5, 1],
      [4, -1],
    ],
  ],
  [4, [[0, 1]]],
]
let cursor = 0
export const chart = phrases.map(([n, steps]) => {
  const start = cursor,
    listenEnd = start + n * beat
  const answer = listenEnd + beat,
    end = answer + n * beat
  cursor = end + beat
  return { start, listenEnd, answer, end, next: cursor, n, steps }
})
export const intro = cursor
export const deepStart = 44
export const duet = [
  [34, -1],
  [35.5, 1],
  [37, -1],
  [39, 1],
  [40.5, 1],
  [42.5, -1],
]
export const duration = 90
export const archTime = chart[4].end - beat
export function phase(row, t) {
  if (t < row.listenEnd) return 'listen'
  if (t < row.answer) return 'prepare'
  if (t < row.end) return 'sing'
  return 'rest'
}
export function melody(row, t) {
  let b = t / beat,
    v = row.steps[0][1]
  for (let i = 1; i < row.steps.length; i++) {
    const [x, y] = row.steps[i],
      [prev, p] = row.steps[i - 1]
    if (b < x) return p + (y - p) * Math.max(0, (b - prev) / (x - prev))
    v = y
  }
  return v
}
const rate = (p) => (146.83 * Math.pow(2, (7 * (p + 1)) / 24)) / 179
let ctx,
  bus,
  startTime,
  session,
  player,
  volume,
  muted = false
const files = ['passage.mp3', 'voice.wav', 'water.wav']
let buffers
export async function prepare() {
  const raw = await Promise.all(
    files.map(async (f) => {
      const r = await fetch('assets/' + f)
      if (!r.ok) throw Error(f)
      return r.arrayBuffer()
    }),
  )
  const decoder = new OfflineAudioContext(1, 1, 44100)
  buffers = await Promise.all(raw.map((x) => decoder.decodeAudioData(x)))
}
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    bus = ctx.createGain()
    bus.gain.value = muted ? 0 : 1
    bus.connect(ctx.destination)
  }
  if (ctx.state !== 'running') ctx.resume()
}
export function setMuted(v) {
  muted = v
  if (bus) bus.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.012)
}
export function clock() {
  const ts = ctx.getOutputTimestamp?.()
  const wall =
    ts?.contextTime > 0
      ? Math.min(
          ctx.currentTime,
          ts.contextTime + Math.max(0, performance.now() - ts.performanceTime) / 1000,
        )
      : ctx.currentTime
  return Math.max(0, wall - startTime)
}
function sample(id, at, duration, speed, level, pan = 0, loop = true, attack = 0.07, tail = 0.14) {
  const node = ctx.createBufferSource(),
    gain = ctx.createGain(),
    stereo = ctx.createStereoPanner()
  node.buffer = buffers[id]
  node.loop = loop
  node.playbackRate.value = speed
  stereo.pan.value = pan
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + attack)
  gain.gain.setValueAtTime(level, at + duration - tail)
  gain.gain.linearRampToValueAtTime(0, at + duration)
  node.connect(gain).connect(stereo).connect(session.mix)
  node.start(at)
  node.stop(at + duration + 0.01)
  session.sources.push(node)
  return { node, gain: gain.gain }
}
export function begin() {
  stop()
  unlock()
  session = { sources: [], mix: ctx.createGain() }
  session.mix.connect(bus)
  startTime = ctx.currentTime + 0.075
  sample(0, startTime, duration, 1, 0.61, 0, false, 0.1, 0.75)
  sample(2, startTime, duration, 0.82, 0.077, 0, true, 0.34, 0.8)
  for (const row of chart) {
    const at = startTime + row.start,
      len = row.listenEnd - row.start
    const { node } = sample(1, at, len, 1, 0.175, row.start % 8 === 0 ? -0.26 : 0.26, true, 0.035, 0.06)
    const p = node.playbackRate
    p.setValueAtTime(rate(row.steps[0][1]), at)
    for (const [b, v] of row.steps.slice(1)) p.exponentialRampToValueAtTime(rate(v), at + b * beat)
    sample(2, startTime + row.listenEnd, 0.18, 2.7, 0.18, 0, true, 0.018, 0.145)
    sample(2, startTime + row.answer, 0.26, 3.4, 0.22, 0, true, 0.015, 0.22)
  }
  for (const [at, side] of duet) {
    const pan = side * 0.76
    sample(1, startTime + at - beat, 0.27, rate(side), 0.114, pan, true, 0.028, 0.16)
    sample(1, startTime + at, 0.42, rate(side) * 2, 0.163, pan, true, 0.016, 0.33)
    sample(2, startTime + at, 0.32, 3.6, 0.22, pan, true, 0.018, 0.27)
  }
  // Cues follow the second half of Safe Passage, with a brighter G above D at 54 s.
  for (const [i, t] of blooms.entries()) {
    const base = rate(-1) * (i >= 4 ? 8 / 3 : 2)
    const pan = [-0.38, 0.41, 0, 0.38, -0.4, 0.25, 0][i]
    sample(1, startTime + t - 0.5, 0.18, base * 0.75, 0.067, pan, true, 0.012, 0.15)
    sample(1, startTime + t, 0.39, base, 0.154, pan, true, 0.021, 0.34)
    sample(2, startTime + t, 0.26, 3, 0.18, pan, true, 0.013, 0.23)
  }
  for (const [a, b] of forks) {
    for (const t of [a, b]) {
      sample(1, startTime + t, 0.34, rate(-1) * (t === a ? 1 : 1.5), 0.168, -0.5, true, 0.02, 0.29)
      sample(1, startTime + t, 0.26, rate(-1) * (t === a ? 4 : 3), 0.101, 0.5, true, 0.012, 0.22)
    }
  }
  for (const t of crests) {
    const at = startTime + t
    sample(2, at - 2.45, 2.8, 1.85, 0.38, 0, true, 2.38, 0.39)
    for (const i of [0, 1, 2, 3])
      sample(
        1,
        at - 2 + i * 0.5,
        0.25,
        rate(-1) * [1, 1.5, 2, 3][i],
        0.06 + 0.016 * i,
        0,
        true,
        0.024,
        0.21,
      )
    sample(1, at, 0.76, rate(-1) * 4, 0.154, 0, true, 0.02, 0.66)
    sample(2, at, 0.94, 3.8, 0.52, 0, true, 0.06, 0.86)
  }
  // Two waves of foam, leaving the water and returning to it.
  for (const start of [86.43, 88.96]) {
    sample(2, startTime + start, 0.91, 5.3, 0.36, -0.36, true, 0.06, 0.77)
    sample(2, startTime + start + 0.075, 0.92, 2.45, 0.31, 0.38, true, 0.12, 0.72)
  }
  const tone = sample(1, startTime, duration + 0.1, 1, 0, 0.08)
  player = tone.node.playbackRate
  volume = tone.gain
  volume.cancelScheduledValues(startTime)
  volume.value = 0
}
export function sing(p, on) {
  if (!session) return
  const t = ctx.currentTime
  player.setTargetAtTime(rate(p) * 2, t, 0.027)
  volume.setTargetAtTime(on ? 0.157 : 0, t, on ? 0.027 : 0.045)
}
let lift
export function swell(type, len) {
  if (!session) return
  const now = ctx.currentTime
  if (type === 'pluck') {
    sample(1, now, 0.33, rate(-1) * 3, 0.12, 0.45, true, 0.01, 0.29)
    return
  }
  if (type === 'hush') {
    sample(2, now, 0.24, 2.8, 0.18, 0, true, 0.018, 0.21)
    return
  }
  if (lift) {
    lift.gain.cancelScheduledValues(now)
    lift.gain.setTargetAtTime(0, now, 0.04)
    lift = null
  }
  if (type === 'rise' && len > 0.12) {
    lift = sample(1, now, len + 0.34, rate(-1), 0.095, 0, true, len, 0.33)
    lift.node.playbackRate.exponentialRampToValueAtTime(rate(-1) * 2, now + len)
  }
}
export function chime(success) {
  const t = ctx.currentTime
  if (clock() < intro) {
    const ping = sample(1, t, 0.28, success ? rate(1) * 2 : 0.95, 0.1, 0, true, 0.012, 0.235)
    ping.node.playbackRate.exponentialRampToValueAtTime(success ? rate(1) * 3 : 0.5, t + 0.18)
    return
  }
  if (success) {
    for (const [i, p] of [1, 1.5, 2].entries())
      sample(1, t + i * 0.088, 0.48, rate(-1) * 4 * p, 0.053, 0, true, 0.011, 0.45)
  } else sample(1, t, 0.44, 0.95, 0.18).node.playbackRate.exponentialRampToValueAtTime(0.48, t + 0.42)
}
export function stop() {
  if (!session) return
  lift = null
  const { mix, sources } = session
  mix.gain.setTargetAtTime(0, ctx.currentTime, 0.045)
  for (const src of sources)
    try {
      src.stop(ctx.currentTime + 0.25)
    } catch {}
  setTimeout(() => mix.disconnect(), 350)
  session = null
}
export function suspend() {
  if (ctx) ctx.suspend()
}
