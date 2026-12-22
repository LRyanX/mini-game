import { beat, active, event, holdReady, clamp, storm, needsHold, tolerance } from './voyage.js'
const $ = (s) => document.querySelector(s)
const deck = $('#deck'),
  action = $('#action'),
  sustain = $('#sustain'),
  tip = $('#sustain b'),
  title = $('#track small')
export function resetDeck() {
  deck.className = ''
  action.hidden = sustain.hidden = true
  title.textContent = 'Crimson Fjord · Race to win'
  $('main').classList.remove('rain', 'atSea')
}
const ahead = {
  stroke: ['Follow the drums', 'Tap when the gold ring closes'],
  jump: ['Falls ahead', 'Get ready to hold'],
  land: ['Airborne', 'Get ready to tap on landing'],
  draft: ['Close the gap', 'Get ready to hold and draft'],
  wind: ['Catch the wind', 'Get ready to hold and raise sail'],
  fork: ['Fork ahead', 'Blue takes one beat · Gold takes two'],
  cut: ['Opening on the right', 'Get ready to tap right'],
  brace: ['Twin bolts', 'Get ready to hold and brace'],
  finish: ['Final beat', 'Get ready to tap for the finish'],
  dodge: ['Watch the water', 'Get ready to tap the safe side'],
}
const holds = {
  jump: 'Leap over the falls',
  wind: 'Raise the sail',
  brace: 'Brace for lightning',
  draft: 'Draft to overtake',
}
function holdGuide(r, e, t, cue, keyboard) {
  const held = !!r.hold,
    draft = e.type === 'draft',
    brace = e.type === 'brace'
  const ready = held && holdReady(r, e),
    swiped = Math.abs(r.swipe) >= 0.8
  // This meter reaches the far end on the musical accent, never on minimum charge.
  const remain = held ? e.at * beat - r.hold.start : 0
  const progress = held ? clamp(1 - t / Math.max(0.001, remain)) : 0
  const release = ready && !brace && t <= 0.17 && t >= -tolerance
  let verb = 'Hold',
    line = 'Hold now',
    sub = 'Hold anywhere · ' + holds[e.type]
  if (!held && r.t - r.early < 0.48) line = 'Hold again'
  if (held) {
    verb = 'Keep holding'
    line = holds[e.type]
    sub = brace ? 'Release after the thunder' : 'Release on the beat after the roll'
    if (draft && !swiped) {
      sub = keyboard ? 'Wait, then press the opposite key' : 'Get ready to swipe · Keep holding'
      if (ready && !keyboard && t < 0.78) {
        verb = 'Swipe & hold'
        sub = 'Swipe either way · Wait for Release'
      }
    }
    if (release) {
      verb = draft && !swiped ? (keyboard ? 'Switch keys' : 'Swipe & release') : 'Release'
      line = verb === 'Release' ? 'Release now' : keyboard ? 'Press the other key' : 'Swipe out now'
      sub = holds[e.type]
    }
  }
  deck.className = 'voyage hold' + (held ? ' held' : '') + (release ? ' release' : '')
  if (tip.textContent !== verb) tip.textContent = verb
  sustain.style.setProperty('--fill', progress)
  const roll = 3 - t / beat
  const phase = roll * (roll >= 2 ? 4 : 2)
  sustain.style.setProperty('--drum', held ? Math.pow(1 - (phase - Math.floor(phase)), 3) : 0)
  cue(line, sub)
}
export function guide(r, cue, keyboard = false) {
  const b = r.t / beat,
    e = active(r),
    next = event(r),
    game = $('main')
  game.classList.add('atSea')
  game.classList.toggle('rain', storm(b) > 0.45)
  const place =
    b < 47 ? 'Twin Tides' : b < 74 ? 'Raven Falls' : b < 102 ? 'Thunder Strait' : 'Valhalla Gate'
  if (title.textContent !== place) title.textContent = place
  const hold = e && needsHold(e)
  action.hidden = !e || hold
  sustain.hidden = !hold
  if (!e) {
    deck.className = 'voyage'
    if (r.t - r.kick < 0.73 && r.avoided && b < 102) {
      cue(
        r.target === 0 ? 'Safe! Release now' : 'Clear!',
        b > 99 ? 'Get ready to pass' : 'Watch for the next strike',
      )
    } else cue(...(next ? ahead[next.type] : ['Race to Valhalla', '']))
    return
  }
  let when = e.at * beat - r.t
  if (hold) return holdGuide(r, e, when, cue, keyboard)
  let side = 0,
    line = '',
    sub = ''
  switch (e.type) {
    case 'fork': {
      const gold = e.side === 1 ? 'right' : 'left',
        blue = e.side === 1 ? 'left' : 'right'
      if (!r.prime && when > beat - tolerance) {
        when -= beat
        side = e.side
        line = 'Gold · Tap ' + gold + ' twice'
        sub = 'Or wait one beat and tap ' + blue + ' for blue'
      } else {
        side = r.prime || -e.side
        line = r.prime ? 'Gold · Tap again' : 'Blue · Tap ' + blue
        sub = r.prime ? 'Same side on the next beat' : 'Tap when the ring closes'
      }
      break
    }
    case 'stroke': {
      side = e.side
      const desc = { rise: 'Power strokes', air: 'Lift the bow', chase: 'Chase boost' }
      if (side) {
        line = 'Tap ' + (side < 0 ? 'left' : 'right') + ' on beat one'
        sub = 'Low drum left · High drum right'
      } else {
        line = desc[e.role] + (e.size > 1 ? ' ' + (e.index + 1) + ' / ' + e.size : '')
        sub = 'Tap half a beat after the soft drum'
      }
      break
    }
    case 'land':
      line = 'Tap on landing'
      sub = 'Tap when the ring closes'
      break
    case 'cut':
    case 'dodge':
      side = e.side
      line = (e.type === 'cut' ? 'Tap ' : 'Dodge ') + (side === 1 ? 'right' : 'left')
      sub = e.type === 'cut' ? 'Cut into the bright current' : 'Low drum left · High drum right'
      break
    case 'finish':
      line = 'Final beat'
      sub = 'Tap on the beat to finish'
  }
  if (r.t - r.early < 0.48) sub = 'Wait for the ring to close'
  deck.className = ['voyage', side < 0 ? 'port' : side ? 'starboard' : '', when < 0.17 ? 'now' : ''].join(
    ' ',
  )
  // On faster phrases the last full beat always closes at the same rate.
  const span = e.at > 44 ? beat : 1.28
  action.style.setProperty('--s', 1 + 0.42 * clamp(when / span))
  action.style.setProperty('--load', clamp(1 - when / span) * 360 + 'deg')
  cue(line, sub)
}
