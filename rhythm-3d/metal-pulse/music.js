import { beat, answers, duration } from './chart.js'
const names = ['pulse', 'drive', 'voice', 'shot', 'hit', 'burst', 'boom', 'cannon', 'roll', 'charge']
export async function loadMusic() {
  const ctx = new AudioContext({ latencyHint: 'interactive' })
  const buffers = {}
  await Promise.all(
    names.map(async (name) => {
      const extension = ['pulse', 'drive', 'voice'].includes(name) ? '.mp3' : '.wav'
      const response = await fetch('assets/' + name + extension)
      if (!response.ok) throw Error(name)
      buffers[name] = await ctx.decodeAudioData(await response.arrayBuffer())
    }),
  )
  const master = ctx.createGain()
  master.gain.value = 0.83
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -7
  limiter.ratio.value = 6
  limiter.knee.value = 5
  limiter.attack.value = 0.002
  limiter.release.value = 0.12
  master.connect(limiter).connect(ctx.destination)
  let startTime = 0,
    session,
    drive,
    voice,
    charge
  const active = new Set()
  function sourceNode() {
    const source = ctx.createBufferSource()
    active.add(source)
    source.onended = () => active.delete(source)
    return source
  }
  function play(name, volume, pan = 0, speed = 1, at = ctx.currentTime) {
    const node = sourceNode()
    node.buffer = buffers[name]
    node.playbackRate.value = speed
    const gain = ctx.createGain(),
      balance = ctx.createStereoPanner()
    gain.gain.value = volume
    balance.pan.value = Math.max(-1, Math.min(1, pan))
    node.connect(gain).connect(balance).connect(session)
    if (name === 'voice') {
      const gate = ctx.createGain()
      gain.disconnect()
      gain.connect(gate).connect(balance)
      // Give the player the melody for both call-and-response passages.
      for (const [a, b] of [
        [41, 56],
        [186, 240],
      ]) {
        gate.gain.setValueAtTime(1, at + a * beat - 0.035)
        gate.gain.linearRampToValueAtTime(0, at + a * beat)
        gate.gain.setValueAtTime(0, at + b * beat)
        gate.gain.linearRampToValueAtTime(1, at + b * beat + 0.025)
      }
    }
    node.start(at)
    return gain.gain
  }
  function stop() {
    if (!session) return
    const old = session
    active.forEach((node) => node.stop(ctx.currentTime + 0.18))
    active.clear()
    old.gain.cancelScheduledValues(ctx.currentTime)
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
    setTimeout(() => old.disconnect(), 230)
  }
  function phrase(offset, at, level, pan, duration) {
    const source = sourceNode()
    source.buffer = buffers.voice
    const env = ctx.createGain()
    const balance = ctx.createStereoPanner()
    balance.pan.value = pan
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + 0.006)
    env.gain.setValueAtTime(level, at + duration * 0.66)
    env.gain.exponentialRampToValueAtTime(0.001, at + duration)
    source.connect(env).connect(balance).connect(session)
    source.start(at, offset - 0.012, duration)
  }
  function answer(offset, pan, perfect) {
    phrase(offset, Math.max(ctx.currentTime, startTime + offset), perfect ? 1.65 : 1.15, pan * 0.5, 0.36)
  }
  async function start() {
    await ctx.resume()
    stop()
    session = ctx.createGain()
    session.connect(master)
    startTime = ctx.currentTime + 0.055
    play('pulse', 0.91, 0, 1, startTime)
    drive = play('drive', 0.45, 0, 1, startTime)
    voice = play('voice', 0.49, 0, 1, startTime)
    for (const offset of answers) phrase(offset, startTime + offset - beat, 0.72, 0, 0.18)
    session.gain.setValueAtTime(1, startTime + duration - 0.8)
    session.gain.linearRampToValueAtTime(0, startTime + duration)
  }
  function time() {
    const stamp = ctx.getOutputTimestamp?.()
    const audible =
      stamp?.contextTime > 0 && ctx.state === 'running'
        ? Math.min(
            ctx.currentTime,
            stamp.contextTime + (performance.now() - stamp.performanceTime) / 1000,
          )
        : ctx.currentTime
    return Math.max(0, audible - startTime)
  }
  function mix(combo, breakdown) {
    drive.setTargetAtTime(combo >= 3 ? 0.93 : combo ? 0.66 : 0.4, ctx.currentTime, 0.055)
    voice.setTargetAtTime(
      breakdown ? 1.12 : combo >= 5 ? 1.05 : combo >= 2 ? 0.8 : 0.46,
      ctx.currentTime,
      0.055,
    )
  }
  function sustain(on) {
    if (charge) charge.setTargetAtTime(0, ctx.currentTime, 0.025)
    charge = on ? play('charge', 0.15, 0, 0.84) : null
  }
  return {
    start,
    atBeat: (offset, ...args) => play(...args, Math.max(ctx.currentTime, startTime + offset)),
    time,
    stop,
    play,
    mix,
    sustain,
    answer,
    mute(muted) {
      master.gain.setTargetAtTime(muted ? 0 : 0.83, ctx.currentTime, 0.018)
    },
    pause() {
      return ctx.suspend()
    },
    resume() {
      return ctx.resume()
    },
  }
}
