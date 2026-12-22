import { chart } from './concert.js'
export const seconds = 60 / 96
export const tune = [0, 2, 4, 5, 7]
export const score = []
for (const [base, phrase] of [
  [0, [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1]],
  [16, [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 1, 0]],
]) {
  phrase.forEach((key, i) => {
    const start = i === 13 ? 13.5 : i
    const end = i === 13 ? (base ? 16 : 15) : i === 12 ? 13.5 : i + 1
    score.push({ key, start: start + base, end: end + base })
  })
  if (!base) score.push({ key: -1, start: 15, end: 16 })
}
const samples = {}
const loopEnd = 165126 / 44100
export async function prepare() {
  const offline = new OfflineAudioContext(1, 1, 44100)
  await Promise.all(
    'trumpet violin flute crash roll cello horn string bow bass harp kick snare bell shine'
      .split(' ')
      .map(async (name) => {
        const r = await fetch('./assets/' + name + '.mp3')
        if (!r.ok) throw Error(name)
        samples[name] = await offline.decodeAudioData(await r.arrayBuffer())
      }),
  )
  // Crossfade to the attack of the next cycle at a waveform-aligned splice.
  const end = Math.round(loopEnd * 44100)
  for (let i = 0; i < samples.horn.numberOfChannels; i++) {
    const data = samples.horn.getChannelData(i)
    for (let n = 1; n <= 1050; n++) {
      const mix = (1 + Math.cos((Math.PI * n) / 1050)) / 2
      data[end - n] += (data[44100 - n] - data[end - n]) * mix
    }
  }
}
let ctx, main, room, section, output, solo, session, zero
const ratio = (x) => 2 ** (x / 12)
const roots = {
  trumpet: 60,
  violin: 69,
  flute: 72,
  cello: 74,
  bass: 31,
  harp: 48,
  bow: 62,
  string: 62,
  bell: 79,
  horn: 60,
}
function sample(name, key, at, gain, length = 4, group = session, loop = false) {
  const src = ctx.createBufferSource(),
    amp = ctx.createGain()
  src.buffer = samples[name]
  src.playbackRate.value = ratio(key - (roots[name] || 0))
  src.connect(amp).connect(group)
  amp.gain.value = gain
  if (loop) {
    src.loop = true
    src.loopStart = 1
    src.loopEnd = loopEnd
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(gain, at + 0.022)
  } else {
    amp.gain.setValueAtTime(gain, at + length * 0.78)
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
  }
  src.start(at, loop ? 0.14 : 0)
  if (!loop) src.stop(at + length + 0.02)
  return { src, amp }
}
function arrange() {
  const C = [36, 48, 55, 60, 64],
    G = [31, 47, 53, 59, 62],
    F = [29, 48, 57, 60, 65],
    Am = [33, 52, 57, 60, 64]
  const chords = [C, G, C, G, C, G, C, G, C, G, Am, G, F, G, C, C]
  chords.forEach((c, i) => {
    const t = zero + i * 2 * seconds
    const strong = i % 2 === 0
    sample('bass', c[0], t, 0.55, 1.27)
    sample('kick', 0, t, strong ? 0.5 : 0.29)
    sample('snare', 0, t + seconds, 0.29, 0.4)
    sample('harp', c[2], t, 0.21, 1.8)
    sample('harp', c[3], t + 0.5 * seconds, 0.145, 1.45)
    sample('harp', c[4], t + seconds, 0.17, 1.3)
    sample('harp', c[3], t + 1.5 * seconds, 0.12, 0.99)
    sample('string', c[1] + 12, t, 0.18, 1.37)
    sample('string', c[2] + 12, t, 0.24, 1.32, section)
    for (const j of i >= 8 ? [0.5, 1, 1.5] : [1]) {
      sample('bow', c[j === 1 ? 4 : 3] + 12, t + j * seconds, 0.28, 0.39, section)
    }
    if (i === 0 || i === 8 || i === 15) sample('shine', 0, t, 0.65, 2)
  })
  for (const n of score) {
    if (!n.start || n.key < 0) continue
    const t = zero + n.start * seconds
    // Tongue each note without ever correcting a player's pitch.
    room.gain.setValueAtTime(1, t - 0.055)
    room.gain.linearRampToValueAtTime(0.29, t - 0.015)
    room.gain.linearRampToValueAtTime(1, t + 0.022)
  }
}
export function start(muted) {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    main = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -9
    limiter.ratio.value = 5
    limiter.attack.value = 0.005
    limiter.release.value = 0.17
    output = ctx.createGain()
    main.connect(limiter).connect(output).connect(ctx.destination)
    for (const [delay, level] of [
      [0.089, 0.11],
      [0.148, 0.09],
      [0.251, 0.045],
    ]) {
      const d = ctx.createDelay(),
        v = ctx.createGain()
      d.delayTime.value = delay
      v.gain.value = level
      main.connect(d).connect(v).connect(limiter)
    }
  }
  ctx.resume()
  output.gain.value = muted ? 0 : 0.82
  session?.disconnect()
  session = ctx.createGain()
  session.connect(main)
  stereo = [-0.63, 0.63, 0].map((pan) => {
    const node = ctx.createStereoPanner()
    node.pan.value = pan
    node.connect(session)
    return node
  })
  section = ctx.createGain()
  section.connect(session)
  section.gain.value = 0
  room = ctx.createGain()
  room.connect(session)
  zero = ctx.currentTime + 0.038 + seconds * 2
  sample('bass', 36, zero - 2 * seconds, 0.43, 0.72)
  sample('harp', 55, zero - 2 * seconds, 0.34, 0.9)
  sample('harp', 60, zero - seconds, 0.32, 1)
  sample('snare', 0, zero - seconds, 0.25, 0.41)
  arrange()
  orchestrate()
}
export function breath(on, midi) {
  if (!ctx) return
  if (on) {
    if (!solo) solo = sample('horn', midi, ctx.currentTime, 0.78, 0, room, true)
    solo.src.playbackRate.setTargetAtTime(ratio(midi - 60), ctx.currentTime, 0.018)
  } else if (solo) {
    solo.amp.gain.cancelScheduledValues(ctx.currentTime)
    solo.amp.gain.setTargetAtTime(0, ctx.currentTime, 0.019)
    solo.src.stop(ctx.currentTime + 0.09)
    solo = null
  }
}
export function streak(n, key) {
  section.gain.setTargetAtTime(n >= 4 ? 1 : 0, ctx.currentTime, 0.1)
  if (n > 0 && n % 4 === 0 && key >= 0) sample('bell', 72 + tune[key], ctx.currentTime, 0.32, 1.35)
}
export function close(pass) {
  breath(false)
  session.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.07)
  if (pass) {
    ;[60, 64, 67, 72, 76].forEach((k, i) => sample('harp', k, ctx.currentTime + i * 0.065, 0.31, 1.7, main))
    sample('shine', 0, ctx.currentTime, 0.74, 2, main)
  } else sample('bass', 36, ctx.currentTime, 0.5, 0.9, main)
}
export function beat() {
  return (ctx.currentTime - zero) / seconds
}
export function mute(off) {
  output?.gain.setTargetAtTime(off ? 0 : 0.82, ctx.currentTime, 0.012)
}
export function pause(off) {
  if (ctx) off ? ctx.suspend() : ctx.resume()
}

let stereo
const C = [36, 48, 55, 60, 64],
  G = [31, 47, 55, 59, 62],
  F = [29, 48, 53, 57, 60],
  Am = [33, 48, 52, 57, 60],
  Dm = [38, 50, 53, 57, 62],
  Em = [40, 47, 52, 55, 59]
const harmony = [
  G,
  C,
  G,
  C,
  Dm,
  Am,
  G,
  G,
  C,
  G,
  Am,
  G,
  F,
  G,
  C,
  C,
  Am,
  F,
  C,
  G,
  Am,
  F,
  Dm,
  G,
  F,
  C,
  Dm,
  Am,
  F,
  G,
  C,
  G,
  C,
  G,
  C,
  G,
  C,
  G,
  C,
  G,
  C,
  G,
  Am,
  G,
  F,
  G,
  C,
  C,
  F,
  Em,
  Dm,
  G,
  C,
  G,
  C,
  C,
]
const chord = (b) => harmony[Math.min(harmony.length - 1, Math.max(0, Math.floor((b - 32) / 2)))]
const at = (b) => zero + b * seconds
const timeFor = (b) => Math.max(ctx.currentTime, at(b))
const theme = [
  64,
  64,
  65,
  67,
  67,
  65,
  64,
  62,
  60,
  60,
  62,
  64,
  64,
  null,
  62,
  null,
  64,
  64,
  65,
  67,
  67,
  65,
  64,
  62,
  60,
  60,
  62,
  64,
  62,
  null,
  60,
  null,
]
const bridge = [62, 62, 64, 60, 62, 64, 65, 64, 60, 62, 64, 65, 64, 62, 60, 62, ...theme.slice(16)]
const nocturne = [
  69,
  null,
  72,
  69,
  67,
  64,
  62,
  null,
  64,
  69,
  72,
  null,
  69,
  65,
  67,
  null,
  69,
  72,
  67,
  null,
  65,
  62,
  64,
  null,
  65,
  69,
  67,
  65,
  64,
  60,
  62,
  null,
]
const finale = [...theme, 65, 69, 67, 64, 65, 62, 59, 62, 64, 67, 62, 59, 60, null, null, null]
function orchestrate() {
  const line = [...bridge, ...nocturne, ...finale]
  for (let b = 32; b < 144; b++) {
    const i = b - 32,
      c = chord(b),
      t = at(b),
      m = line[i],
      cloud = b >= 64 && b < 96,
      last = b >= 96
    if (b % 2 === 0) {
      sample('bass', c[0], t, cloud ? 0.27 : 0.49, 1.04)
      sample('string', c[2] + 12, t, cloud ? 0.22 : 0.31, 1.39)
      sample('cello', c[1], t, cloud ? 0.17 : 0.28, 1.38, stereo[0])
      if (last) sample('kick', 0, t, 0.39, 0.49)
    }
    if (m) {
      const d = (line[i + 1] ? 1 : b === 140 ? 4 : 2) * seconds
      sample(
        cloud ? 'flute' : last ? 'violin' : 'cello',
        m + (cloud ? 12 : 0),
        t,
        cloud ? 0.245 : last ? 0.48 : 0.43,
        d + 0.036,
      )
      if (last && b >= 128) sample('trumpet', m, t, 0.31, d)
    }
    if (cloud) {
      sample('harp', c[1] + (b % 2 ? 12 : 0), t, 0.13, 1.3)
      if (b % 4 === 0) sample('bell', c[3] + 12, t, 0.125, 2)
    } else {
      sample('bow', c[3], t + 0.5 * seconds, 0.25, 0.36)
      if (!last || b >= 112) sample('bow', c[2], t, 0.23, 0.32)
      if (last && b % 2) sample('snare', 0, t, 0.21, 0.3)
      if (last && b >= 120) sample('harp', c[4] + 12, t + 0.75 * seconds, 0.13, 0.52)
    }
  }
  for (const b of [32, 64, 96, 128, 140]) sample('shine', 0, at(b), 0.63, 2)
  for (const b of [32, 60, 94, 126, 138]) sample('roll', 0, at(b), 0.22, 1.24)
  for (const n of chart) {
    const { part, beat: b, lane } = n,
      c = chord(b)
    if (part === 1) {
      const name = ['kick', 'snare', 'crash'][lane]
      sample(name, 0, at(b - 0.65), lane === 2 ? 0.14 : 0.19, 0.23, stereo[lane])
    } else if (part === 2) {
      for (let k = 0; k < 3; k++)
        sample('bell', c[lane ? 4 - k : k + 2] + 12, at(b - 0.9 + k * 0.23), 0.235, 0.49, stereo[lane])
    } else {
      if (lane < 3)
        sample(
          ['bow', 'trumpet', 'roll'][lane],
          lane === 2 ? 0 : c[3],
          at(b - 0.78),
          0.35,
          0.36,
          stereo[lane],
        )
      else sample('shine', 0, at(b - 1.1), 0.58, 0.94)
    }
  }
}
export function drum(n, lane) {
  const t = n ? timeFor(n.beat) : ctx.currentTime
  sample(['kick', 'snare', 'crash'][lane], 0, t, n ? 0.85 : 0.24, lane === 2 ? 2 : 0.68, stereo[lane])
  if (n && lane === 0) sample('bass', chord(n.beat)[0], t, 0.67, 0.93, stereo[0])
  if (n && lane === 2) sample('trumpet', chord(n.beat)[3], t, 0.43, 0.55)
}
export function pluck(n, k) {
  const c = chord(n.beat),
    keys = [c[1], c[2], c[3], c[4], c[2] + 12, c[3] + 12, c[4] + 12]
  const order = n.lane ? 6 - k : k
  sample(
    'harp',
    keys[k],
    Math.max(ctx.currentTime, at(n.beat + order / 12)),
    0.345,
    1.42,
    stereo[k < 3 ? 0 : k > 3 ? 1 : 2],
  )
}
let voice
export function direct(n, lane) {
  cut()
  voice = ctx.createGain()
  voice.connect(stereo[lane] || session)
  const b = n.beat,
    t = timeFor(b)
  for (let j = 0; j < n.duration; j += 0.5) {
    const c = chord(b + j),
      m = finale[Math.floor(b + j) - 96] || 60,
      now = t + j * seconds
    if (lane === 0 || lane === 4) {
      sample('bow', j % 1 ? c[4] + 12 : c[3], now, 0.42, 0.35, voice)
      if (!(j % 1)) sample('violin', m + 12, now, 0.48, 0.67, voice)
    }
    if (lane === 1 || lane === 4) {
      if (!(j % 1)) sample('trumpet', m, now, 0.73, 0.68, voice)
      sample('horn', c[2], now, 0.34, 0.34, voice)
    }
    if (lane === 2 || lane === 4) {
      sample(j % 1 ? 'snare' : 'kick', 0, now, 0.58, 0.42, voice)
      if (j === 0) sample('crash', 0, now, 0.59, 1.7, voice)
    }
  }
}
export function cut() {
  if (voice) voice.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.045)
  voice = null
}
export function award(ok, b) {
  if (ok) {
    sample('shine', 0, ctx.currentTime, 0.48, 0.75)
    sample('bell', chord(b)[4] + 12, ctx.currentTime, 0.22, 0.7)
  } else sample('bass', 28, ctx.currentTime, 0.43, 0.28)
}
