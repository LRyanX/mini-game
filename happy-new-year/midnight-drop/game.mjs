export const TAU = Math.PI * 2,
  clamp = (n, l = 0, h = 1) => Math.min(h, Math.max(l, n))
export const duration = 70,
  laneWidth = 1.34
// The same world distance drives the rails, architecture, targets and collision tests.
export const distance = (t) => t * (6.5 + 0.039 * t)
// Left, centre, right. X blocks a lane, ^ is a hurdle, v a suspended shutter.
// A fork's second layout is the bridge alternative. Extras fill gaps in later sprints.
const route = [
  [-1, '.X.'],
  [-1, 'vvv'],
  [0, '^^^'],
  [1, 'XX.'],
  [0, 'X.^'],
  [0, '^^^'],
  [0, '...'],
  [-1, '..X'],
  [1, '...'],
  [0, 'X.v'],
  [0, '^.X'],
  [1, '...'],
  [0, '^vX'],
  [0, '...'],
  [1, 'X..', '...'],
  [-1, '.vX', '^^^'],
  [0, '...', 'X.X'],
  [0, '...', '^^^'],
  [0, '...', 'v.X'],
  [1, 'XX.', '^X.'],
  [0, '...'],
  [-1, '..X', '.^X'],
  [0, 'Xv.', '^^^'],
  [1, '...', 'XX.'],
  [0, '...', '^^^'],
  [0, '...', 'X.v'],
  [-1, '.Xv', '.XX'],
  [0, '...'],
  [1, 'X^.'],
  [0, '^^^'],
  [-1, 'vXX'],
]
export const gates = route.map(([lane, low, top = low], i) => {
  const part = Math.floor(i / 7),
    at = [0, 17, 33, 47, 60][part] + ((i % 7) + 1) * [2.4, 2.25, 1.99, 1.83, 1.86][part]
  return {
    i,
    at,
    z: distance(at),
    part,
    lane,
    low,
    top,
    type: [7, 10].includes(i)
      ? 'bell'
      : part === 2 || part === 3
        ? 'rocket'
        : part === 4
          ? 'nova'
          : 'glass',
    gate: [6, 13, 20, 27].includes(i),
  }
})
export const place = (g, t, mirror) => [
  (g.lane * laneWidth + (g.type === 'bell' ? 0.25 * Math.sin((t - g.at) * 2.6) : 0)) * mirror,
  0,
]
// The mesh and the simulation sample this same cross-section in world space.
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const forks = [
  { start: 33, end: 46.65, sign: -1 },
  { start: 47, end: 59.45, sign: 1 },
].map((f) => ({ ...f, lo: distance(f.start), hi: distance(f.end) }))
export function section(z) {
  const f = forks.find((f) => z >= f.lo && z < f.hi)
  if (!f) return { k: 0, sign: 0 }
  const k = ease(Math.min((z - f.lo) / 13, (f.hi - z) / 12))
  return { k, sign: f.sign }
}
export const deck = (k, level) => k * (-1.28 + 2.93 * level)
export const offset = (k, sign, level) => k * sign * 2.21 * (2 * level - 1)
export const width = (k) => 1 - 0.21 * k
export const kind = (i) =>
  [2, 5, 29].includes(i)
    ? 'jump'
    : [7, 10].includes(i)
      ? 'launch'
      : [8, 11].includes(i)
        ? 'sky'
        : [14, 21].includes(i)
          ? 'entry'
          : [15, 22].includes(i)
            ? 'hurdle'
            : [16, 23].includes(i)
              ? 'wake'
              : [17, 24].includes(i)
                ? 'pad'
                : [18, 25].includes(i)
                  ? 'lock'
                  : [19, 26].includes(i)
                    ? 'exit'
                    : 'star'
export const rows = gates
  .concat(
    [
      [8.42, '..X'],
      [10.84, 'X..'],
      [15.61, '..X'],
      [24.87, '.X.'],
      [30.47, '..X'],
      [35.99, 'X..', '..X'],
      [43.95, 'X..', 'X..'],
      [49.74, '..X', 'X..'],
      [56.97, '..X', '..X'],
      [60.67, '.X.'],
      [62.79, 'X..'],
    ].map(([at, low, top = low], i) => ({
      at,
      z: distance(at),
      low,
      top,
      i: 33 + i,
      extra: true,
      type: 'glass',
    })),
  )
  .sort((a, b) => a.at - b.at)
export const stars = gates.flatMap((g) => {
  const task = kind(g.i)
  if (g.gate || ['sky', 'pad', 'lock'].includes(task)) return []
  return Array.from({ length: g.i === 0 ? 6 : 4 }, (_, n) => {
    const ahead = (n + 1) * 0.28,
      at = g.at - ahead,
      z = distance(at)
    const lane = g.i === 0 && n >= 4 ? 0 : g.lane
    function height(top) {
      const hazard = (top ? g.top : g.low)[lane + 1]
      if (hazard === '^') return 0.47 + 1.76 * clamp(1 - ((ahead - 0.09) / 0.91) ** 2)
      if (hazard === 'v' && ahead < 0.72) return 0.25
      return 0.5
    }
    return { at, z, lane, lo: height(false), hi: height(true) }
  })
    .reverse()
    .filter(
      (s) =>
        !rows.some(
          (row) =>
            row.extra &&
            Math.abs(s.at - row.at) < 0.46 &&
            (row.low[s.lane + 1] === 'X' || row.top[s.lane + 1] === 'X'),
        ),
    )
})
export class Run {
  constructor(seed = 0) {
    Object.assign(this, {
      time: 0,
      showTime: 0,
      started: false,
      done: false,
      won: false,
      mirror: seed % 2 ? -1 : 1,
      score: 0,
      x: 0,
      dest: 0,
      lives: 3,
      wishes: [],
      releaseAt: null,

      coins: 0,
      slideAt: -5,
      nextRow: 0,
      nextStar: 0,
      shield: false,
      reason: '',

      energy: 0,
      chain: 0,
      best: 0,
      gate: 0,
      lit: 0,

      novas: 0,
      alt: 0,
      vy: 0,
      gravity: 8,
      high: false,
      level: 0,
      fork: null,
      slam: -10,
      switchAt: -10,
      opened: new Set(),
      lastBell: -10,
      lastBlast: -10,
      landed: -10,
      screenX: 0,
      screenY: 0,
      shift: 0,
      lift: 0,
    })
  }
  steer(amount) {
    if (this.done) return
    if (this.time >= 66) return
    this.started = true
    this.dest = clamp(this.dest + Math.sign(amount), -1, 1)
  }
  get slide() {
    return this.alt < 0.08 && this.time - this.slideAt < 1.02
  }
  get flat() {
    return this.slide
      ? ease(Math.min((this.time - this.slideAt) / 0.09, (1.02 - this.time + this.slideAt) / 0.13))
      : 0
  }
  launch(v = 6.35, gravity = 8.7) {
    this.slideAt = -5
    this.vy = v
    this.gravity = gravity
  }
  release() {
    if (this.done || this.time < 67 || this.releaseAt !== null) return false
    this.releaseAt = this.time
    return true
  }
  action(up) {
    if (!this.started || this.done || this.time >= 66) return false
    if (up) {
      if (this.alt > 0.04 || this.vy > 0 || (this.level > 0 && !this.high)) return false
      this.slideAt = -5
      this.launch()
    } else {
      if (this.time - this.slam < 0.45) return false
      if (this.high && (this.alt > 0.15 || kind(this.gate) === 'pad')) {
        this.high = false
        this.switchAt = this.time
      }
      this.slideAt = this.time
      this.slam = this.time
      this.vy = -9
    }
    return true
  }
  move(dt) {
    const z = distance(this.time),
      { k, sign } = section(z)
    if (sign !== this.fork) {
      this.fork = sign
      this.high = !!sign && this.wishes[sign < 0 ? 1 : 2] === (sign < 0 ? 0 : 2)
      this.switchAt = -10
    }
    this.level = this.high ? 1 : 1 - ease((this.time - this.switchAt) / 0.54)
    const wasAir = this.alt > 0.001
    this.alt = Math.max(0, this.alt + dt * (this.vy - 0.5 * this.gravity * dt))
    this.vy = this.alt > 0 ? this.vy - this.gravity * dt : 0
    if (wasAir && !this.alt) this.landed = this.time
    const cx = offset(k, sign, this.level),
      cy = deck(k, this.level)
    this.shift = cx * 0.81
    this.lift = cy * 0.76 + this.alt * 0.42
    this.screenX = cx - this.shift + this.x * width(k)
    this.screenY = cy - this.lift + this.alt
  }
  tick(dt, notify) {
    if (this.done) {
      this.showTime += dt
      return
    }
    if (!this.started) return
    this.time = Math.min(duration, this.time + dt)
    const dx = this.dest * laneWidth - this.x
    this.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 8.9)
    this.move(dt)
    while (this.nextStar < stars.length && this.time >= stars[this.nextStar].at) {
      const s = stars[this.nextStar++]
      if (
        Math.abs(this.x - s.lane * laneWidth * this.mirror) < 0.8 &&
        Math.abs((this.high ? s.hi : s.lo) - (this.alt + 0.43)) < 0.8
      ) {
        this.coins++
        this.score += 35
        const fresh = !this.shield && this.coins % 20 === 0
        this.shield ||= fresh

        notify({ coin: true, at: this.x, fresh })
      }
    }
    const g = rows[this.nextRow]
    if (!g || this.time < g.at) {
      if (this.time < duration) return
    } else {
      this.nextRow++
      const task = g.extra ? 'extra' : kind(g.i)
      const lane = clamp(Math.round(this.x / laneWidth) * this.mirror, -1, 1)
      const hazard = (this.high ? g.top : g.low)[lane + 1]
      const air = this.alt > 0.73,
        clear = this.opened.has(g.i)
      const blocked =
        hazard === 'X' ||
        (hazard === '^' && !air) ||
        (hazard === 'v' && !this.slide) ||
        (task === 'lock' && !this.high && !air && !clear)
      const power = blocked && this.shield,
        damage = blocked && !power
      let event = '',
        gain = this.high ? 2 : 1,
        hit = lane === g.lane && this.alt < 1.23
      if (g.gate) {
        // Wish icons are in screen order even on a mirrored replay.
        this.wishes.push(lane * this.mirror + 1)
        event = 'wish'
        hit = true
        gain = 3
      } else if (blocked) {
        hit = true
        this.shield = false

        if (damage) {
          this.failedAt = g.i
          this.lives--
          this.chain = 0
          this.reason = hazard === 'X' ? 'dodge' : hazard === 'v' ? 'slide' : 'jump'
          if (!this.lives) this.done = true
        } else {
          gain = 3
          event = 'shield'
        }
      } else if (task === 'launch' && hit) {
        this.launch(4.19, 2.85)
        this.lastBell = g.at
        this.opened.add(g.i + 1)
        event = 'launch'
      } else if (task === 'sky') {
        hit = lane === (air ? g.lane : -g.lane)
        gain = air ? 3 : 1
        event = air ? 'sky' : 'tunnel'
      } else if (task === 'pad' && !this.high) {
        hit = this.slam >= gates[g.i - 1].at
        if (hit) {
          this.opened.add(g.i + 1)
          this.lastBlast = g.at
          gain = 4
          event = 'blast'
          this.launch(3.3, 9)
        }
      } else if (task === 'lock' && !this.high) {
        hit = true
        gain = clear ? 2 : 1
        event = clear ? 'clear' : 'leap'
      } else if (task === 'wake' && !this.high) {
        hit = true
        this.launch(5.4, 4.25)
        event = 'wake'
      } else if (hazard === '^' || hazard === 'v') {
        hit = true
        gain = task === 'pad' ? 3 : 2
        event = hazard === '^' ? 'leap' : 'slide'
      }
      if (!g.extra) {
        this.gate++
        if (g.gate) this.lit++
      }
      if (hit && !damage) {
        this.chain++
        this.best = Math.max(this.chain, this.best)
        this.energy += gain
        this.score += gain * 150 + this.chain * 25
        if (g.part === 4) this.novas++
      }
      if (!blocked && (this.high ? g.top : g.low).includes('X')) {
        const rack = (this.high ? g.top : g.low).indexOf('X') - 1
        notify({ rack: true, at: (rack || -lane) * this.mirror, g })
      }
      if (hit || g.gate || task === 'pad')
        notify({ g, hit, damage, bonus: gain > 1, power, wall: blocked, at: this.x, event, gain, task })
    }
    if (this.time === duration) {
      this.done = true
      this.won = this.lives > 0
      if (this.won) this.score += this.energy * 50 + (this.releaseAt !== null ? 2027 : 0)
    }
  }
}
