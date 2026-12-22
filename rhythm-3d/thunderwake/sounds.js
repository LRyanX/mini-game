import { chart, needsHold, first } from './voyage.js'
import { beat, beats } from './race.js'
let ctx,
  bus,
  origin,
  group,
  rolls,
  ensemble,
  rolling = false,
  layers = 0,
  muted = false
const clips = {}
export async function load() {
  const decode = new OfflineAudioContext(2, 1, 44100)
  await Promise.all(
    ['viking', 'waves', 'thunder', 'spray', 'bass', 'stick', 'drum', 'crash'].map(async (n) => {
      const res = await fetch(
        'assets/' + n + (['viking', 'waves', 'thunder'].includes(n) ? '.mp3' : '.wav'),
      )
      if (!res.ok) throw Error(n)
      clips[n] = await decode.decodeAudioData(await res.arrayBuffer())
    }),
  )
}
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    bus = ctx.createGain()
    bus.gain.value = muted ? 0 : 0.81
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -9
    limit.ratio.value = 5
    limit.knee.value = 6
    limit.attack.value = 0.002
    bus.connect(limit).connect(ctx.destination)
  }
  ctx.resume()
}
export function mute() {
  muted = !muted
  if (ctx) bus.gain.setTargetAtTime(muted ? 0 : 0.81, ctx.currentTime, 0.015)
  return muted
}
function play(name, level, speed = 1, side = 0, at = ctx.currentTime, output = group) {
  let n = ctx.createBufferSource(),
    v = ctx.createGain(),
    p = ctx.createStereoPanner()
  n.buffer = clips[name]
  n.playbackRate.value = speed
  p.pan.value = side
  v.gain.value = level
  n.connect(v).connect(p).connect(output)
  n.start(at)
  return v
}
export function start() {
  unlock()
  if (group) {
    const old = group
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
    setTimeout(() => old.disconnect(), 150)
  }
  group = ctx.createGain()
  group.connect(bus)
  origin = ctx.currentTime + 0.025
  const music = play('viking', 0.89, 1, 0, origin)
  for (let i = 0; i < 5; i++) play('waves', 0.53, 1, 0, origin + 20.9 * i)
  for (const { at, side } of chart.filter((e) => e.type === 'fork')) {
    const a = origin + at * beat,
      pan = side * 0.62
    play('stick', 0.31, 1.12, pan, a - beat)
    play('stick', 0.34, 1.4, pan, a - beat * 0.5)
    play('drum', 0.62, 0.96, pan, a - beat)
    play('bass', 0.67, 0.73, -pan, a)
    play('drum', 0.49, 0.94, 0, a)
  }
  scoreFinale(music)
  for (let i = 1; i < beats; i++) {
    let a = origin + i * beat
    play('stick', 0.19, 1.25, 0, a - beat / 2)
    play('drum', i % 4 === 0 ? 0.31 : 0.21, 0.84, 0, a)
  }
}
// All parts share the start of the decoded song. The player owns the lead
// drum, the sustained roll and the answering strokes on the offbeats.
function scoreFinale(music) {
  const layer = () => {
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(group)
    return gain
  }
  rolls = layer()
  ensemble = layer()
  layers = 0
  rolling = false
  const at = (n) => origin + n * beat
  for (let n = 45; n <= 127; n++) {
    const air = (n > 52 && n < 56) || (n > 66 && n < 71)
    // Keep time across gaps, but leave space for the airborne solo.
    play('stick', air ? 0.14 : 0.22, n % 2 ? 1.14 : 0.98, 0, at(n))
    if (!air) {
      play('drum', n % 4 === 0 ? 0.26 : 0.15, 0.81, 0, at(n))
      if (n < 127) play('stick', 0.23, 1.52, n % 2 ? 0.42 : -0.42, at(n + 0.5), ensemble)
      if (n % 2 === 1) play('bass', 0.25, 1.2, 0.05, at(n), ensemble)
    }
  }
  for (const e of chart) {
    if (e.at < 45) continue
    const { type, side = 0, role } = e
    const pan = side * 0.7
    const n = e.at
    if (needsHold(e)) {
      const start = n - 3
      // Two pickups lead into the press. The roll changes subdivision
      // from eighths to sixteenths, leaving the downbeat to the release.
      play('stick', 0.41, 0.91, 0, at(start - 0.5))
      play('drum', 0.57, 0.86, 0, at(start))
      for (const step of [0, 0.5, 1, 1.5, 2, 2.25, 2.5, 2.75]) {
        play(
          'drum',
          0.28 + step * 0.1,
          0.8 + step * 0.19,
          Math.sin(step * 3) * 0.36,
          at(start + step),
          rolls,
        )
      }
      play('stick', 0.54, 1.72, 0, at(n - 0.5))
    } else {
      // Half a beat before each hit, the same drum sounds in miniature.
      // The two registers remain distinct on a mono phone speaker.
      const pitch = side < 0 ? 0.78 : side > 0 ? 1.55 : 1.08
      play('stick', 0.43, pitch, pan, at(n - 0.5))
      play('bass', 0.32, pitch, pan, at(n - 0.5))
      if (role === 'turn') play('drum', 0.39, pitch, pan, at(n - 1))
    }
    if (type === 'jump') {
      music.gain.setTargetAtTime(0.55, at(n), 0.1)
      music.gain.setTargetAtTime(0.89, at(n === 52 ? 55 : 70), 0.18)
      play('spray', 0.68, 0.47, 0, at(n))
    }
    if (type === 'land' || type === 'finish') play('spray', 0.88, 0.56, 0, at(n) - 0.04)
    if (type === 'brace' || type === 'dodge') play('thunder', 0.41, n % 2 ? 0.99 : 1.15, -pan, at(n))
  }
}
export function follow(r) {
  const held = !!r.hold
  if (held !== rolling) {
    rolling = held
    rolls.gain.setTargetAtTime(held ? 1 : 0, ctx.currentTime, 0.009)
  }
  const strength = r.chain >= 4 ? 1 : r.chain >= 2 ? 0.65 : 0
  if (strength !== layers) {
    layers = strength
    ensemble.gain.setTargetAtTime(layers, ctx.currentTime, 0.035)
  }
}
function perform(r, now) {
  const e = chart[r.next - first - 1]
  const pan = (e.side || 0) * 0.62
  const pitch = e.side < 0 ? 0.78 : e.side > 0 ? 1.55 : 1.08
  const a = Math.max(now, origin + e.at * beat)
  const heavy = e.type !== 'stroke'
  const volume = Math.abs(r.t - e.at * beat) < 0.135 ? 1 : 0.79
  play('stick', 0.35, pitch, pan, now)
  play('bass', 0.77 * volume, pitch, pan, a)
  play(
    'drum',
    (heavy ? 0.88 : 0.64) * volume,
    e.role === 'air' ? 1.43 : e.role === 'chase' ? 1.07 : 0.9,
    pan,
    a,
  )
  if (heavy) {
    play('crash', e.type === 'dodge' ? 0.27 : 0.53, 1.04, pan, a)
    play('spray', 0.85, 0.84, pan, a + 0.03)
  } else if (e.index === e.size - 1) {
    play('drum', 0.39, 1.38, -pan, a + beat * 0.25)
  }
}
export function clock() {
  const stamp = ctx.getOutputTimestamp?.()
  return Math.max(
    0,
    (stamp?.contextTime > 0
      ? Math.min(ctx.currentTime, stamp.contextTime + (performance.now() - stamp.performanceTime) * 0.001)
      : ctx.currentTime) - origin,
  )
}
export function pause() {
  ctx.suspend()
}
export function feedback(kind, side, r) {
  const now = ctx.currentTime,
    pan = side * 0.58
  if (r?.t > 45 * beat && ['perfect', 'good', 'surge', 'gate'].includes(kind)) return perform(r, now)
  if (kind === 'charge') {
    play('stick', 0.38, 0.88, pan)
    return
  }
  if (kind === 'pass') {
    play('spray', 0.96, 0.65, -pan)
    play('crash', 0.29, 1.27)
    return
  }
  if (kind === 'miss' || kind === 'off') {
    play('stick', 0.41, 0.43, pan)
    return
  }
  if (kind === 'crash') {
    play('stick', 1, 0.53)
    play('drum', 0.64, 0.49)
    play('spray', 1.5, 0.6)
    return
  }
  if (kind === 'gate' || kind === 'surge' || kind === 'win') play('crash', 0.61, 1)
  if (kind === 'lose') {
    play('drum', 0.65, 0.61)
    return
  }
  play('stick', 0.32, 1.13, pan)
  play(side === 1 ? 'drum' : 'bass', kind === 'good' ? 0.59 : 0.78, side === 1 ? 0.92 : 0.86, pan)
  play('spray', 0.65, 1.12, pan, now + 0.055)
  if (kind === 'surge' || kind === 'gate' || kind === 'win') {
    play('bass', 0.51, 0.64)
    play('spray', 0.76, 0.72)
  }
}
export function end(win) {
  group.gain.setTargetAtTime(0, ctx.currentTime + 0.26, 0.22)
  feedback(win ? 'win' : 'lose', 0)
}
