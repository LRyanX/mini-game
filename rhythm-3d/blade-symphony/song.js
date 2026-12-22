export const beat = 60 / 165
export const offset = 0.234
// Row definitions are in quarter notes. x is a fraction of the portrait play field.
// One horizontal or tilted plane cuts the whole row. Short alternating notes occupy separate depths.
export const duration = 90
export const moment = (q) => offset + q * beat
export const bridges = [
  { start: 80, end: 103 },
  { start: 103, end: 126 },
]
export const draws = [138, 146, 154, 162, 218, 242]
export function score() {
  const rows = [
    [0, [0], 0.035],
    [3, [-0.12], 0.015],
    [6, [0.12], -0.04],
    [10, [-0.16, 0.16], 0.03],
    [14, [-0.225, 0, 0.225], 0.01],
    [18, [0.16], 0.06],
    [22, [-0.18, 0.15], 0],
    [25, [-0.2], 0.04],
    [27, [0.2], -0.045],
    [30, [-0.21, 0, 0.21], 0.02],
    [34, [-0.17, 0.18], 0.005, -0.58],
    [37, [0], 0, 0, true],
    [39, [-0.17, 0.17], 0.01, 0.62],
    [42, [-0.2], -0.045],
    [44, [0.16], 0.06],
    [47, [0.15], -0.06],
    [49, [-0.16], 0.045],
    [52, [-0.24, 0, 0.24], 0, -0.61],
  ].map(([q, xs, y, slope = 0, red = false]) => ({
    q,
    at: offset + q * beat,
    red,
    slope,
    window: q < 14 ? 0.35 : q < 25 ? 0.315 : 0.282,
    items: xs.map((x) => ({ x, y: y + x * slope * 0.48, red, slope })),
  }))
  const add = (q, type, items, options = {}) =>
    rows.push({ q, type, items, at: moment(q), window: 0.28, ...options })
  const sweep = (q, slope = 0, y = 0, xs = [-0.19, 0.19]) =>
    add(
      q,
      'sweep',
      xs.map((x) => ({ x, y: y + x * slope * 0.48, slope })),
      { slope },
    )
  // Sheltered shoots sway toward the centre. A short cut must end before the red binding.
  function wind(q, side, y = 0) {
    const x = 0.206 * side
    add(q, 'wind', [
      { x, y, slope: 0, wind: side },
      { x: -x, y, slope: 0, wind: side, red: true },
    ])
  }
  const lantern = (q, lane) => add(q, 'lamp', [], { lane, window: 0.17 })
  function draw(q, waves, slope) {
    const items = []
    for (let wave = 0; wave < waves; wave++) {
      const count = wave ? 6 : 5
      for (let j = 0; j < count; j++) {
        const x = (j - (count - 1) / 2) * 0.192
        items.push({ x, y: x * slope * 0.48, slope, draw: true, wave })
      }
    }
    add(q, 'draw', items, { slope, window: 0.32 })
  }
  // Highland pass
  sweep(58, 0.51)
  wind(62, 1)
  wind(66, -1)
  sweep(70, -0.64)
  wind(74, 1, 0.04)
  wind(77, 1, -0.07)
  wind(80, -1)
  sweep(84, 0, 0, [-0.22, 0, 0.22])
  // The bridge motif follows the kick, then the more widely spaced string attacks.
  ;[90, 94, 98, 100, 103, 106, 110, 113, 118, 121, 126, 129].forEach((q, i) =>
    lantern(q, [0, -1, 1, 1, 0, -1, 1, 0, -1, 1, 0, 1][i]),
  )
  // Four gate seals. Each draw has a different recovery phrase.
  draw(138, 2, -0.22)
  sweep(141, 0, -0.06)
  draw(146, 2, 0.38)
  wind(149, -1)
  draw(154, 3, -0.39)
  sweep(157, 0.6)
  draw(162, 3, 0.22)
  sweep(165, -0.57)
  // Break above the clouds: the lantern melody returns, then a short string solo.
  wind(168, 1)
  sweep(171, 0.61)
  wind(175, -1)
  ;[179, 182, 185, 187, 191, 194].forEach((q, i) => lantern(q, [-1, 0, 1, 1, -1, 0][i]))
  sweep(198, -0.64)
  wind(201, -1)
  wind(204, 1)
  sweep(207, 0, 0.05, [-0.17])
  sweep(210, 0.62)
  draw(218, 3, -0.44)
  sweep(222, 0, -0.05, [0.16])
  sweep(225, 0, 0.05, [-0.18])
  wind(228, -1)
  sweep(230, 0.55)
  sweep(233, -0.58, 0, [-0.21, 0, 0.21])
  draw(242, 4, -0.28)
  return rows
}
export async function orchestra() {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const buffers = {},
    master = ctx.createGain(),
    compressor = ctx.createDynamicsCompressor()
  master.connect(compressor).connect(ctx.destination)
  compressor.threshold.value = -8
  compressor.knee.value = 6
  compressor.ratio.value = 6
  await Promise.all(
    ['kengeki', 'don', 'ton', 'sub', 'clack', 'crash', 'air', 'rise'].map(async (key) => {
      const f = await fetch('assets/' + key + (key === 'kengeki' ? '.mp3' : '.wav'))
      if (!f.ok) throw Error(key)
      buffers[key] = await ctx.decodeAudioData(await f.arrayBuffer())
    }),
  )
  let origin,
    session,
    backing,
    swell,
    clock = 0
  const playing = new Set()
  function sound(key, volume, pitch = 1, pan = 0, when = 0) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      space = ctx.createStereoPanner()
    src.buffer = buffers[key]
    src.playbackRate.value = pitch
    gain.gain.value = volume
    space.pan.value = pan
    src.connect(gain).connect(space).connect(session)
    playing.add(src)
    src.onended = () => playing.delete(src)
    src.start(Math.max(ctx.currentTime, origin + when))
    return gain.gain
  }
  function stop() {
    if (!session) return
    const old = session
    for (const src of playing) src.stop(ctx.currentTime + 0.17)
    playing.clear()
    swell = null
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
    setTimeout(() => old.disconnect(), 250)
  }
  function start() {
    ctx.resume()
    stop()
    session = ctx.createGain()
    session.connect(master)
    clock = 0
    origin = ctx.currentTime + 0.025
    backing = sound('kengeki', 0.66)
  }
  function time() {
    const stamp = ctx.getOutputTimestamp?.()
    const audible =
      stamp?.contextTime > 0 && ctx.state === 'running'
        ? Math.min(ctx.currentTime, stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000)
        : ctx.currentTime
    // On route changes the platform output timestamp may briefly regress.
    clock = Math.max(clock, audible - origin)
    return clock
  }
  function hit(row, perfect, combo, x) {
    // The drums are silent holes in the arrangement unless the player supplies them.
    const at = row.at
    sound(row.items.length > 1 ? 'don' : 'sub', perfect ? 0.97 : 0.8, row.slope ? 1.16 : 1, x * 0.8, at)
    sound('clack', 0.42, 0.82 + (row.q % 3) * 0.12, x, at)
    if (combo >= 3) sound('ton', 0.54, row.q % 2 ? 1.18 : 0.95, -x, at + beat * 0.5)
    if ((row.q === 52 || row.q === 14 || row.q === 30) && perfect) sound('crash', 0.36, 1, 0, at)
  }
  return {
    start,
    stop,
    time,
    sound,
    hit,
    bell(row, perfect) {
      const pan = row.lane * 0.62,
        pitch = [1.125, 1.34, 1.5][row.lane + 1]
      sound('ton', perfect ? 0.97 : 0.65, pitch, pan, row.at)
      sound('sub', 0.77, pitch, pan, row.at)
      sound('clack', 0.29, pitch * 1.4, -pan, row.at + beat * 0.5)
    },
    windUp(row) {
      const remain = row.at - time()
      swell = sound('rise', 0.57, Math.min(2.2, 1.68 / Math.max(0.2, remain)))
      sound('clack', 0.48, 0.8)
    },
    cancel() {
      swell?.setTargetAtTime(0, ctx.currentTime, 0.02)
      swell = null
    },
    release(row) {
      const at = row.at
      // The attack, its sub octave and each receding impact share the backing track clock.
      sound('air', 0.5, 1.7, -0.45, at - 0.087)
      sound('don', 1.05, 0.82, 0, at)
      sound('crash', 0.73, 1.1, 0.25, at)
      sound('clack', 0.69, 1.48, 0, at)
      for (let i = 1; i <= row.items.at(-1).wave; i++)
        sound('ton', 0.77, 1.24 - i * 0.16, i % 2 ? 0.62 : -0.62, at + beat * i * 0.5)
      sound('sub', 0.88, 0.62, 0, at + beat)
      const dip = Math.max(ctx.currentTime, origin + at - 0.19)
      backing.setTargetAtTime(0.29, dip, 0.029)
      backing.setTargetAtTime(0.66, Math.max(ctx.currentTime, origin + at), 0.018)
    },
    miss() {
      sound('clack', 0.7, 0.48)
      backing.setTargetAtTime(0.34, ctx.currentTime, 0.012)
      backing.setTargetAtTime(0.66, ctx.currentTime + 0.13, 0.049)
    },
    mute(m) {
      master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.015)
    },
    pause() {
      ctx.suspend()
    },
    resume() {
      ctx.resume()
    },
  }
}
