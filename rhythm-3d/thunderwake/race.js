import { beat, duration, first as beats, sail, down } from './voyage.js'
export { beat, duration, beats }
import { newVoyage } from './voyage.js'
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const gates = [
  { d: 92, x: -5 },
  { d: 179, x: 6 },
]
export const bend = (d) =>
  -6 * clamp((d - 42) / 48, 0, 1) + 13 * clamp((d - 114) / 60, 0, 1) - 10 * clamp((d - 202) / 60, 0, 1)
export function fresh() {
  return {
    ...newVoyage(),
    t: 0,
    d: 0,
    x: 0,
    v: 4.7,
    vx: 0,
    lastSide: 0,
    hit: [-10, -10],
    chain: 0,
    best: 0,
    good: 0,
    perfect: 0,
    power: 0,
    boost: -10,
    crash: -10,
    gate: 0,
    bonus: 0,
    rank: 3,
    next: 0,
    foes: [
      { x: -7, d: 22 },
      { x: 7, d: 31 },
    ],
  }
}
export function strike(r, t, side, fx) {
  if (t >= beats * beat) return down(r, side, fx)
  // Treat a near-simultaneous pair of keys as a single stroke.
  if (r.next === beats || t - Math.max(...r.hit) < 0.092) return
  const i = Math.round(t / beat),
    offset = t - i * beat
  const exact = Math.abs(offset) < 0.115
  const valid = i === r.next && i < beats && Math.abs(offset) < 0.218
  if (!valid) {
    if (t - (r.invalid ?? -1) < 0.17) return
    r.invalid = t
    r.chain = 0
    r.v = Math.max(3, r.v - 1.25)
    fx('off', side, i < r.next || offset < 0 ? 'Too early' : 'Too late')
    return
  }
  r.next++
  r.good++
  r.chain++
  r.best = Math.max(r.best, r.chain)
  r.perfect += Number(exact)
  const turn = r.lastSide === side
  r.lastSide = side
  r.hit[side < 0 ? 0 : 1] = t
  r.vx = clamp(r.vx * 0.46 + side * (turn ? 4.2 : 1.32), -6.5, 6.5)
  r.power = (exact ? 1 : 0.86) * (turn ? 0.85 : 1)
  r.v += 0.95
  if (r.chain % 4 === 0) r.boost = t
  fx(
    r.chain % 4 === 0 ? 'surge' : exact ? 'perfect' : 'good',
    side,
    r.chain % 4 === 0 ? 'Thunder boost' : exact ? 'Perfect' : 'Good',
  )
}
export function advance(r, to, fx) {
  while (r.t < to) {
    const dt = Math.min(1 / 90, to - r.t)
    r.t += dt
    if (r.t >= beats * beat) {
      sail(r, dt, fx)
      continue
    }
    if (r.next < beats && r.t > r.next * beat + 0.218) {
      r.chain = 0
      r.next++
      r.power *= 0.18
      r.v *= 0.82
      fx('miss', 0, 'Miss')
    }
    r.power *= Math.exp(-0.88 * dt)
    const goal = 4.15 + 8.3 * r.power + (r.t - r.boost < 1.37 ? 2.95 : 0)
    r.v += (goal - r.v) * (1 - Math.exp(-3 * dt))
    r.x += r.vx * dt
    r.vx *= Math.exp(-1.4 * dt)
    r.d += r.v * dt
    const bank = bend(r.d),
      gap = r.x - bank
    if (Math.abs(gap) > 12.3) {
      r.x = bank + Math.sign(gap) * 12.3
      r.vx = -Math.sign(gap) * 4
      if (r.t - r.crash > 0.85) {
        r.crash = r.t
        r.v *= 0.45
        r.chain = 0
        fx('crash', 0, 'Hit the rocks')
      }
    }
    const g = gates[r.gate]
    if (g && r.d >= g.d) {
      r.gate++
      if (Math.abs(r.x - g.x) < 4.35) {
        r.bonus++
        r.v += 2.7
        r.boost = r.t
        fx('gate', 0, 'Gate boost')
      } else if (Math.abs(r.x - g.x) < 8.85) {
        const push = Math.sign(r.x - g.x) * (Math.abs(r.x - g.x) < 6.55 ? -1 : 1)
        r.vx = push * 5.5
        r.v *= 0.53
        r.chain = 0
        r.crash = r.t
        fx('crash', 0, 'Clipped a tower')
      }
    }
    r.foes.forEach((f, i) => {
      f.d += dt * (i ? 9.25 : 8.96) + dt * 0.65 * Math.cos((2 * Math.PI * r.t) / beat)
      let want = bend(f.d) + (i ? 7.4 : -7.4)
      for (const gate of gates) {
        const w = clamp((38 - Math.abs(f.d - gate.d - 5)) / 22, 0, 1)
        want += (gate.x + (i ? 10.1 : -10.1) - want) * w
      }
      f.x += (want - f.x) * dt * 1.7
      const dx = r.x - f.x
      if (Math.abs(r.d - f.d) < 12 && Math.abs(dx) < 3.25) {
        r.x = f.x + (dx > 0 ? 1 : -1) * 3.26
        r.vx = (dx > 0 ? 1 : -1) * 3
        if (r.t - r.crash > 1) {
          r.v *= 0.7
          r.crash = r.t
          r.chain = 0
          fx('crash', 0, 'Collision')
        }
      }
    })
    r.rank = 1 + r.foes.filter((f) => f.d > r.d).length
  }
}
