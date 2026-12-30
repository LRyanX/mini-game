const stems = [
  'drive',
  'tick',
  'finale',
  'crowd',
  'wind',
  'tok',
  'hit',
  'bell',
  'bang',
  'gong',
  'barrage',
]
export function mixer() {
  const samples = new Uint8Array(256)
  let analyser,
    ctx,
    main,
    music,
    bed,
    silent = false,
    phase = 'ready',
    loading,
    clips = {}
  const files = stems.map((n) =>
    fetch('./assets/' + n + '.wav')
      .then((r) => r.arrayBuffer())
      .catch(() => null),
  )
  function hit(name, gain = 1, rate = 1, pan = 0, loop = false, offset = 0, dur) {
    if (!ctx || !clips[name]) return
    const s = ctx.createBufferSource(),
      p = ctx.createStereoPanner(),
      v = ctx.createGain()
    s.buffer = clips[name]
    s.playbackRate.value = rate
    p.pan.value = Math.max(-1, Math.min(1, pan))
    v.gain.value = gain
    s.connect(p).connect(v).connect(main)
    s.loop = loop
    if (name === 'crowd' && loop) {
      s.loopStart = 0.05
      s.loopEnd = 3.62
    }
    if (dur) s.start(0, offset, dur)
    else s.start(0, offset)
    return {
      stop(sec = 0.25) {
        let t = ctx.currentTime
        v.gain.setValueAtTime(v.gain.value, t)
        v.gain.linearRampToValueAtTime(0, t + sec)
        s.stop(t + sec)
      },
    }
  }
  function wake() {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      main = ctx.createGain()
      main.gain.value = silent ? 0 : 0.76
      analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      main.connect(ctx.createDynamicsCompressor()).connect(analyser).connect(ctx.destination)
      loading = Promise.all(
        files.map(async (f, i) => {
          let a = await f
          if (a) clips[stems[i]] = await ctx.decodeAudioData(a)
        }),
      )
        .then(() => track(phase))
        .catch(() => {})
    }
    ctx.resume()
  }
  function track(n) {
    phase = n
    music?.stop()
    bed?.stop()
    if (n === 'play' || n === 'flight' || n === 'clock' || n === 'port') {
      music = hit(
        'drive',
        n === 'clock' ? 0.23 : 0.44,
        n === 'flight' ? 1.08 : n === 'clock' ? 0.9 : n === 'port' ? 1.13 : 1,
        0,
        true,
      )
      bed = hit('crowd', 0.17, 1, 0, true)
    }
    if (n === 'final') {
      music = hit('tick', 0.65, 1, 0, true)
      bed = hit('crowd', 0.37, 1, 0, true)
    }
    if (n === 'win') {
      music = hit('finale', 0.63, 1, 0, false, 1.15)
      bed = hit('crowd', 0.63, 1, 0, false, 4.22)
    }
    if (n === 'over') hit('hit', 0.55, 0.61)
  }
  return {
    wake,
    hit,
    track,
    level() {
      if (!analyser || silent) return 0
      analyser.getByteTimeDomainData(samples)
      let v = 0
      for (let n of samples) v = Math.max(v, Math.abs(n - 128))
      return v / 128
    },
    toggle() {
      silent = !silent
      if (main) main.gain.value = silent ? 0 : 0.76
      return silent
    },
    pause(b) {
      if (ctx) b ? ctx.suspend() : ctx.resume()
    },
  }
}
