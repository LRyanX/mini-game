// Cue times are in beats of the same recording as the opening sprint.
export const beat = 60 / 85,
  first = 28,
  duration = 90
export const jumps = [
  { at: 52, land: 56, drop: 24 },
  { at: 66, land: 71, drop: 39 },
]
export const strikes = [
  [79, -1],
  [82, 1],
  [85, 1],
  [89, 0],
  [93, -1],
  [96, 1],
  [100, 0],
]
// Durations are in quarter notes. Keep the same rests and pickups in the
// playable part, the guide percussion, and the boat's response.
function phrase(role, notes, side = 0) {
  return notes.map((at, i) => ({ type: 'stroke', role, at, side, index: i, size: notes.length }))
}
// Finish the hit flash before signalling the next safe side.
export const boltTail = 0.46
export const chart = [
  ...[32, 38, 44].map((n, i) => ({ type: 'fork', at: n, side: i === 1 ? -1 : 1 })),
  ...phrase('rise', [46, 47, 48]),
  { type: 'jump', at: 52 },
  ...phrase('air', [54]),
  { type: 'land', at: 56 },
  ...phrase('rise', [57, 58]),
  { type: 'cut', at: 60, side: 1 },
  ...phrase('rise', [61, 62.5]),
  { type: 'jump', at: 66 },
  ...phrase('air', [68, 69.5]),
  { type: 'land', at: 71 },
  ...phrase('rise', [73, 74.5, 76]),
  // Each side plays the pickup and the resolving beat into a single bolt.
  ...strikes.flatMap(([at, bolt]) =>
    bolt ? phrase('turn', [at - ([85, 93].includes(at) ? 1.5 : 1)], -bolt) : [],
  ),
  ...strikes.map(([at, bolt]) => ({ type: bolt ? 'dodge' : 'brace', at, side: -bolt })),
  ...[108, 116].map((at, i) => ({ type: 'draft', at, side: i === 1 ? 1 : -1 })),
  ...phrase('chase', [101.5, 103, 104]),
  ...phrase('chase', [109, 110, 111.5]),
  ...phrase('chase', [117, 118, 119.5]),
  { type: 'wind', at: 124 },
  ...phrase('chase', [125]),
  { type: 'finish', at: 126 },
].sort((a, b) => a.at - b.at)
export const total = first + chart.length
export const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x))
export const mix = (a, b, f) => a + (b - a) * f
export function fade(a, b, x) {
  const v = clamp((x - a) / (b - a))
  return v * v * (3 - 2 * v)
}
export const storm = (b) => fade(67, 77, b) * (1 - fade(100, 107, b))
export function event(r) {
  return chart[r.next - first]
}
export function newVoyage() {
  return {
    target: 0,
    hold: null,
    prime: 0,
    early: -10,
    fail: -10,
    launches: [],
    drops: [9999, 9999],
    splash: -10,
    gold: 0,
    pass: -10,
    passSide: 1,
    passed: 0,
    kick: -10,
    run: 0,
    hits: 0,
    avoided: 0,
    escaped: 0,
    marks: [],
    burst: -10,
    ride: 0,
    swipe: 0,
    accent: -10,
    strokes: 0,
    approachMisses: 0,
    airHits: [],
    finals: 0,
  }
}
export function flight(r) {
  const b = r.t / beat
  for (let i = 0; i < jumps.length; i++) {
    const j = jumps[i]
    if (b >= j.at && b < j.land) {
      const u = (b - j.at) / (j.land - j.at)
      const lifted = r.launches[i] ? 1 : 0
      const lift = r.airHits.reduce(
        (n, at) => (at < j.at ? n : n + 2.4 * Math.sin(Math.PI * clamp((b - at) / (j.land - at)))),
        0,
      )
      return {
        i,
        u,
        lifted,
        height: lift + (lifted ? 26 : 4) * u * (1 - u) - j.drop * u * u - (i ? 24 : 0),
      }
    }
  }
  return null
}
export function height(r, d) {
  let h = 0
  for (let i = 0; i < 2; i++) h -= jumps[i].drop * fade(-1.5, 4.5, d - r.drops[i])
  return h
}
export const tolerance = 0.285
export const needsHold = (e) => ['jump', 'brace', 'draft', 'wind'].includes(e.type)
export function active(r) {
  const e = event(r)
  if (!e) return null
  const d = e.at * beat - r.t
  if (e.role === 'turn' && strikes.some(([at]) => at < e.at && r.t / beat < at + boltTail)) return null
  const lead = {
    fork: 4,
    stroke: 1.95,
    jump: 3,
    cut: 3,
    land: 3.35,
    dodge: 2.35,
    brace: 3,
    draft: 3,
    wind: 3,
    finish: 1.6,
  }[e.type]
  return d <= lead * beat ? e : null
}
export function holdReady(r, e) {
  const h = r.hold
  return !!(h && r.t - h.start >= (e.type === 'draft' ? 0.72 : 0.42))
}
function resolve(r, e, ok, side, offset, fx, why, bonus = false) {
  const exact = ok && Math.abs(offset) < 0.135
  const j = r.next++ - first
  r.hold = null
  r.prime = 0
  r.swipe = 0
  r.marks[j] = ok ? 1 : -1
  if (!ok && e.at < 73) r.approachMisses++
  if (e.type === 'jump') r.launches[e.at === 52 ? 0 : 1] = ok
  if (!ok) {
    if (e.type === 'stroke') {
      r.chain = 0
      r.run = 0
      r.kick = -10
      r.accent = -10
      r.v *= 0.92
      fx('miss', 0, why)
      return
    }
    r.v *= 0.65
    r.fail = r.crash = r.t
    r.chain = 0
    r.run = 0
    r.kick = -10
    r.boost = -10
    if (e.type === 'dodge') r.target = -e.side * 4
    if (e.type === 'fork') r.target = 0
    fx('crash', 0, why)
    return
  }
  r.good++
  r.hits++
  r.chain++
  r.perfect += Number(exact)
  r.best = Math.max(r.chain, r.best)
  r.hit[side < 0 ? 0 : 1] = r.t
  r.lastSide = side
  if (e.type === 'stroke') {
    r.accentPower = exact ? 1 : 0.84
    r.strokes++
    r.accent = r.t
    if (!e.side) r.hit.fill(r.t)
    if (e.role === 'turn') r.target = e.side * 3.5
    if (e.role === 'air') r.airHits.push(r.t / beat)
    fx(exact ? 'perfect' : 'good', side, exact ? 'Perfect' : 'Good')
    return
  }
  r.run = exact ? 1 : 0.7
  r.kick = r.t
  if (['jump', 'cut', 'land', 'finish'].includes(e.type) || bonus) r.boost = r.t
  const label = {
    fork: bonus ? 'Double boost' : 'In the flow',
    jump: 'Liftoff',
    land: 'Clean landing',
    cut: 'Into the rapids',
    dodge: 'Dodged',
    brace: 'Storm shield',
    draft: 'Slingshot',
    wind: 'Full sail',
    finish: 'Final sprint',
  }
  if (e.type === 'dodge' || e.type === 'brace') r.avoided++
  if (e.type === 'wind') {
    r.wind = r.t
    r.target = 0
  }
  if (e.type === 'draft') {
    r.burst = r.t
    r.finals++
    r.target = side * 7
  }
  if (e.type === 'dodge' || e.type === 'cut') r.target = side * 6
  if (e.type === 'fork') {
    r.target = side * 5.5
    if (bonus) r.gold++
  }
  if (e.type === 'brace') r.target = 0
  if (e.type === 'land') r.escaped++
  fx(
    ['jump', 'draft', 'land', 'brace', 'finish'].includes(e.type) ? 'surge' : bonus ? 'gate' : 'perfect',
    side,
    label[e.type],
  )
}
export function down(r, side, fx) {
  const e = active(r)
  if (!e || r.hold) return
  const offset = r.t - e.at * beat
  if (needsHold(e)) {
    r.hold = { start: r.t, side }
    if (e.type === 'wind') r.target = 0
    r.swipe = 0
    if (e.type === 'draft') {
      r.target = r.foes[e.side < 0 ? 0 : 1].x
      r.ride = r.t
    }
    if (e.type === 'brace') r.target = 0
    fx('charge', side, '')
    return
  }
  if (e.type === 'fork' && side === e.side && Math.abs(offset + beat) < tolerance && !r.prime) {
    r.prime = side
    r.target = side * 5.5
    r.hit[side < 0 ? 0 : 1] = r.t
    fx('good', side, 'One more beat')
    return
  }
  if (offset < -tolerance) {
    if (r.t - r.early > 0.33) {
      r.early = r.t
      fx('off', side, 'Too early')
    }
    return
  }
  if (e.type === 'stroke') {
    resolve(r, e, !e.side || side === e.side, side, offset, fx, 'Wrong side')
  } else if (e.type === 'fork') {
    const gold = e.side === side
    resolve(r, e, !gold || side === r.prime, side, offset, fx, 'Gold takes two', gold)
  } else if (e.type === 'dodge' || e.type === 'cut') {
    resolve(r, e, side === e.side, side, offset, fx, e.type === 'cut' ? 'Hit the reef' : 'Wrong side')
  } else resolve(r, e, true, side, offset, fx, '')
}
export function up(r, fx, cancel = false) {
  const h = r.hold,
    e = active(r)
  if (!h || !e) return
  const off = r.t - e.at * beat
  if (cancel || off < -tolerance || (e.type === 'brace' && off < 0)) {
    r.hold = null
    r.swipe = 0
    if (!cancel) {
      r.early = r.t
      fx('off', h.side, 'Released early')
    }
    return
  }
  if (e.type === 'brace') {
    r.hold = null
    return
  }
  const charged = holdReady(r, e)
  const cut = e.type !== 'draft' || Math.abs(r.swipe) >= 0.8
  resolve(
    r,
    e,
    charged && cut,
    e.type === 'draft' ? Math.sign(r.swipe) || h.side : h.side,
    off,
    fx,
    charged ? 'Swipe to pass' : 'Hold longer',
    true,
  )
}
const errors = {
  stroke: 'Miss',
  fork: 'Missed the wave',
  jump: 'Missed takeoff',
  land: 'Rough landing',
  cut: 'Missed the gap',
  dodge: 'Lightning hit',
  brace: 'Lost balance',
  draft: 'Missed the pass',
  wind: 'Lost the wind',
  finish: 'Missed the sprint',
}
export function sail(r, dt, fx) {
  const b = r.t / beat,
    e = event(r)
  if (!r.late) {
    r.late = true
    r.target = clamp(r.x, -6, 6)
  }
  if (e) {
    const off = r.t - e.at * beat
    if (e.type === 'brace' && off >= 0 && holdReady(r, e)) resolve(r, e, true, r.hold.side, 0, fx, '')
    else if (off > tolerance) resolve(r, e, false, 0, off, fx, errors[e.type])
  }
  const air = flight(r)
  const drafting = r.hold && event(r)?.type === 'draft'
  const dash = r.t - r.burst
  const drive = r.t - r.kick
  const boosting = dash < 1.83
  const pace = b < 47 ? 12.8 : b < 74 ? 14.2 : b < 102 ? 13.7 : 14
  const thrust = boosting ? 16 * (1 - fade(1.12, 1.84, dash)) : drive < 1.42 ? 4.4 * r.run : 0
  const speed =
    pace +
    (r.t - r.accent < 0.63 ? 2.8 * r.accentPower : 0) +
    thrust +
    (r.t - r.boost < 1.37 ? 2.3 : 0) +
    (air?.lifted ? 2 : 0) -
    (r.t - r.fail < 1.4 ? 5.25 : 0)
  r.v += (speed + (r.wind ? 6 : 0) - r.v) * (1 - Math.exp(-dt * 3.9))
  if (drafting) r.target = r.foes[e.side < 0 ? 0 : 1].x + 0.75 * r.swipe
  const last = r.x
  const ease = e?.type === 'draft' && !boosting ? 2.2 : 3.4
  r.x += (r.target - r.x) * (1 - Math.exp(-dt * ease))
  r.vx = clamp((r.x - last) / dt, -6, 6)
  r.d += r.v * dt
  for (const [i, j] of jumps.entries()) {
    if (b < j.at) r.drops[i] = r.d + (j.at * beat - r.t) * 14.4
    if (r.t - dt < j.at * beat && r.t >= j.at * beat) r.drops[i] = r.d
    if (r.t - dt < j.land * beat && r.t >= j.land * beat) r.splash = r.t
  }
  r.foes.forEach((f, i) => {
    const lead = f.d - r.d
    const side = i ? 1 : -1
    const chase = b > 94 && b < 102
    const stride = b >= 102 ? (i ? 16.15 : 15.35) : pace + (chase ? (i ? 7.6 : 4) : 1.2) + (i ? 0.3 : 0)
    // Keep rivals within sight early, then carry the earned lead into the unscripted sprint.
    const deficit =
      (first - r.good + r.hits) * 0.8 + (2 - r.bonus) * 1.6 + r.approachMisses * 1.65 - r.gold * 1.35
    const catchup = b >= 102 ? 0 : clamp(((chase ? (i ? 46 : 24) + deficit : 0) - lead) * 0.17, -5.8, 5.8)
    f.d += dt * (stride + catchup + Math.sin(b * Math.PI * 2) * 0.5)
    const goal = side * (b < 74 ? 9 : b < 102 ? 9.5 : 5.6)
    f.x += ((Math.abs(lead) < 19 ? side * 10.8 : goal) - f.x) * dt * 3
  })
  const old = r.rank
  r.rank = 1 + r.foes.filter((f) => f.d > r.d).length
  if (r.rank < old) {
    r.pass = r.t
    r.passed++
    r.passSide = Math.sign(r.foes.reduce((a, f) => (Math.abs(a.d - r.d) < Math.abs(f.d - r.d) ? a : f)).x)
    fx('pass', r.passSide, r.rank === 1 ? 'In the lead' : 'Overtake')
  }
}
