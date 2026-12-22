// All times refer to the same 120 BPM recording. Measure from its first downbeat.
export const blooms = [47, 49, 50, 53, 54, 55.5, 57]
export const forks = [
  [61, 62],
  [66, 67.5],
  [71, 72],
]
export const crests = [78, 82, 86]
export const total = blooms.length + forks.length + crests.length
export const limit = 0.36
const clamp = (x) => Math.min(1, Math.max(0, x))
const $ = (q) => document.querySelector(q)

export function crossing({ cue, judge, damage, restore, swell }) {
  const role = $('#phrase span'),
    notes = $('#phrase strong'),
    game = $('main'),
    marks = $('#beats')
  const flags = Array(total).fill(0)
  let group = 0,
    press = -1,
    side = 0,
    selected = 0,
    firstTap = false,
    leg = -1,
    lastTap = -1,
    charged = false
  let launched = 0,
    hit = 0,
    early = false
  const fx = { flags, lane: 0, route: 0, power: 0, kick: -5, launches: 0, strike: -5, at: 0 }
  function resolve(i, ok, t, msg, points = 500) {
    if (flags[i]) return
    flags[i] = ok ? 1 : -1
    if (ok) {
      hit++
      fx.strike = t
      if (i < 7) {
        fx.kick = t
        fx.lane = [-1, 1, 0, 1, -1, 1, 0][i]
      }
      if (i >= 10) fx.launches = ++launched
    }
    judge(ok, msg, ok ? points : 0, i < 7)
  }
  function down(t, x) {
    if (t < 44 || t >= 86.4) return
    press = t
    side = x < 0.5 ? -1 : 1
    if (t < 58) {
      const i = blooms.findIndex((a, i) => !flags[i] && Math.abs(a - t) <= limit)
      if (i >= 0 && t - lastTap > 0.32) {
        const exact = Math.abs(t - blooms[i]) < 0.15
        resolve(i, true, t, exact ? 'Perfect pulse' : 'Jellyfish lit!', exact ? 520 : 360)
      } else if (t > 45.8 && t - lastTap > 0.4) fx.early = t
      lastTap = t
    } else if (t < 74) {
      const j = forks.findIndex(([a, b], i) => t >= [58, 63.8, 68.85][i] && t <= b + limit)
      if (j < 0 || flags[7 + j]) return
      if (j !== leg) {
        leg = j
        firstTap = false
        selected = 0
      }
      const [a, b] = forks[j]
      if (side < 0 && !firstTap && t <= a + limit) {
        selected = -1
        return
      }
      if (side < 0) return
      selected = 1
      if (Math.abs(t - a) <= limit && !firstTap) {
        firstTap = true
        fx.kick = t
        swell('pluck')
      } else if (firstTap && Math.abs(t - b) <= limit) resolve(7 + j, true, t, 'Double beat!', 1050)
    } else {
      const j = crests.findIndex((a, i) => !flags[10 + i] && t >= a - 3 && t <= a + limit)
      if (j < 0) return
      charged = true
      early = false
      swell('rise', crests[j] - t)
    }
  }
  function up(t, cancel = false) {
    if (charged) {
      const i = crests.findIndex((a, i) => !flags[10 + i] && Math.abs(t - a) <= 0.41)
      if (!cancel && i >= 0 && t - press >= 0.5) {
        const perfect = Math.abs(t - crests[i]) < 0.16
        resolve(10 + i, true, t, perfect ? 'Perfect leap!' : 'Riding the wave', perfect ? 1000 : 750)
      } else early = true
      swell('off')
      charged = false
    }
    if (selected === -1 && leg >= 0 && !flags[7 + leg] && t < forks[leg][1] - 0.08) selected = 0
    press = -1
    side = 0
  }
  function prompt(phase, label, detail, title, help, pct, accent) {
    if (game.dataset.phase !== phase) game.dataset.phase = phase
    if (role.textContent !== label) role.textContent = label
    if (notes.textContent !== detail) notes.textContent = detail
    cue(title, help)
    game.style.setProperty('--accent', accent)
    if (marks.childElementCount !== 1) marks.innerHTML = '<i></i>'
    marks.firstElementChild.style.setProperty('--fill', clamp(pct) * 100 + '%')
  }
  function update(t) {
    if (!group) {
      group = 1
      restore()
    }
    if (t < 58) {
      for (let i = 0; i < blooms.length; i++)
        if (!flags[i] && t > blooms[i] + limit) resolve(i, false, t, 'Missed the beat')
      if ((t >= 50.48 && group === 1) || (t >= 57.48 && group === 2)) {
        const sum = flags.slice(group === 1 ? 0 : 3, group === 1 ? 3 : 7).filter((x) => x > 0).length
        group++
        if (sum < 2) damage('Tap when the jellyfish glow')
      }
      const i = blooms.findIndex((a, i) => !flags[i])
      const wait = i < 0 ? 1 : blooms[i] - t
      fx.at = i
      const rest = (t > 50.4 && t < 51.6) || i < 0
      const count = flags
        .slice(i < 3 && i !== -1 ? 0 : 3, i < 3 && i !== -1 ? 3 : 7)
        .filter((x) => x > 0).length
      const action = rest
        ? 'Take a breath'
        : wait > 1.05
          ? 'Watch for the glow'
          : wait > 0.31
            ? 'Get ready to tap'
            : 'Tap now'
      prompt(
        'jelly',
        rest ? 'Rest' : 'Pulse',
        rest ? 'Up next' : count >= 2 ? 'Bonus beats!' : 'Lit ' + count + ' / 2',
        action,
        rest
          ? i < 0
            ? 'The current splits ahead'
            : 'The next group is faster'
          : t - fx.early < 0.45
            ? 'Wait for the rings to meet'
            : 'Tap anywhere as the rings meet',
        rest ? 1 : 1 - wait / 1.55,
        wait <= 0.31 ? '#fff2a5' : '#ffc5ff',
      )
    } else if (t < 74) {
      const j = t < 63.8 ? 0 : t < 68.85 ? 1 : 2
      if (j !== leg) {
        leg = j
        selected = 0
        firstTap = false
        press = -1
        side = 0
      }
      const [a, b] = forks[j]
      const ix = 7 + j
      if (!flags[ix]) {
        if (selected === -1 && side < 0 && press <= a + limit && t >= b - 0.08)
          resolve(ix, true, t, 'Smooth sailing', 650)
        else if ((t > a + limit && !firstTap && selected !== -1) || t > b + limit) {
          const reason = firstTap ? 'Missed beat two' : 'Missed the current'
          resolve(ix, false, t, reason)
          damage(firstTap ? 'Tap both beats on the gold current' : 'Hold the left side through beat two')
        }
      }
      const rest = t > b + 0.48
      fx.route = selected
      fx.at = j
      const due = firstTap ? b : a
      const title = rest
        ? j === 2
          ? 'Swim up for air'
          : 'Let go to breathe'
        : flags[ix]
          ? flags[ix] > 0
            ? 'Current cleared'
            : 'Catch your breath'
          : selected === -1
            ? 'Keep holding'
            : firstTap
              ? t >= b - 0.3
                ? 'Tap again'
                : 'Wait for beat two'
              : t >= a - 0.32
                ? 'Hit the first beat'
                : 'Pick a current'
      prompt(
        rest ? 'break' : 'fork',
        rest ? 'Rest' : 'Fork',
        j + 1 + ' / 3',
        title,
        rest
          ? j === 2
            ? 'Listen for the waves and get ready'
            : 'Choose again at the next fork'
          : flags[ix]
            ? 'Let go and wait for the next fork'
            : selected === -1
              ? 'Hold through beat two'
              : firstTap
                ? 'Tap right again as the gold rings meet'
                : 'Hold left or tap right twice for more',
        selected === -1 ? (t - a + 1) / (b - a + 1) : 1 - (due - t) / 1.4,
        selected === 1 ? '#ffda82' : '#86ffee',
      )
    } else {
      if (group < 4) {
        group = 4
        restore()
      }
      for (let i = 0; i < 3; i++)
        if (t > crests[i] + 0.41 && !flags[10 + i]) {
          resolve(
            10 + i,
            false,
            t,
            charged ? 'Released too late' : early ? 'Released too soon' : 'Hold to charge',
          )
          if (charged) swell('off')
          charged = false
          early = false
          damage('Hold, then let go as the crest lights up')
        }
      const j = t < 79 ? 0 : t < 83 ? 1 : 2
      const a = crests[j],
        d = a - t
      fx.at = j
      fx.power = charged ? clamp((t - press) / 1.3) : 0
      const landed = flags[10 + j] !== 0
      const waiting = d > 3
      const ready = charged && t - press >= 0.5
      const title = landed
        ? j === 2
          ? 'In harmony'
          : 'Take a breath'
        : waiting
          ? 'Listen to the waves'
          : !charged
            ? 'Hold to charge'
            : d <= 0.26 && ready
              ? 'Let go now!'
              : 'Hold for the crest'
      prompt(
        t >= 86.48 ? 'coda' : 'crest',
        'Leap',
        j + 1 + ' / 3',
        title,
        landed
          ? j === 2
            ? 'Catch up with the pod'
            : 'Another wave is coming'
          : waiting
            ? 'Let go as the crest lights up'
            : early && !charged
              ? 'Hold again. Let go a little later'
              : 'Hold until the rings meet, then let go',
        1 - d / 2.6,
        ready && d <= 0.3 ? '#fff1a2' : '#ffe2bb',
      )
    }
    return fx
  }
  return {
    update,
    down,
    up,
    fx,
    get hit() {
      return hit
    },
    get launches() {
      return launched
    },
  }
}
