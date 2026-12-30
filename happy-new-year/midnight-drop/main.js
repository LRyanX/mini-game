import { ceremony, colors, symbols, shapes } from './pageant.js'
import { route } from './route.js'
import { shock } from './impact.js'
import { harbor } from './harbor.js'
import { rows, kind } from './game.mjs'
import * as T from 'three'
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js'
import { HDRLoader } from './vendor/addons/loaders/HDRLoader.js'
import { Run, clamp, gates, duration } from './game.mjs'
import { crystal } from './tower.js'
import { sky, light } from './city.js'
import { effects } from './effects.js'
import { mixer } from './audio.js'
const $ = (s) => document.getElementById(s)
const canvas = $('world'),
  boot = $('boot')
let loaded = 0
function progress() {
  boot.querySelector('i').style.transform = 'scaleX(' + ++loaded / 12 + ')'
}
async function init() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(54, 1, 0.12, 310),
    loader = new GLTFLoader(),
    models = {}
  let w, h, dpi
  function resize() {
    w = innerWidth
    h = innerHeight
    dpi = Math.min(devicePixelRatio, 2, 1536 / h, 1800 / w)
    renderer.setPixelRatio(dpi)
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.fov = (Math.atan(Math.max(0.49, 0.227 / cam.aspect)) * 360) / Math.PI
    cam.updateProjectionMatrix()
  }
  resize()
  addEventListener('resize', resize)
  const names = [
    'disco-ball',
    'art-deco-skyscraper',
    'office-building',
    'skyscraper',
    'firework-rocket',
    'clock-tower',
    'ferris-wheel',
    'motorboat',
    'lighthouse',
    'balloon',
  ]
  const hdr = new HDRLoader().loadAsync('assets/city.hdr').then((tex) => {
    tex.mapping = T.EquirectangularReflectionMapping
    scene.environment = tex
    scene.environmentIntensity = 1.15
    progress()
  })
  await Promise.all([
    hdr,
    document.fonts.load('800 24px Marquee').then(progress),
    ...names.map(async (n) => {
      models[n] = (await loader.loadAsync('assets/' + n + '.glb')).scene
      progress()
    }),
  ])
  scene.add(new T.HemisphereLight(0xb9caff, 0xff73ac, 1.08))
  let key = new T.DirectionalLight(0xffdc98, 2.15),
    fill = new T.DirectionalLight(0x7870ff, 2.1)
  key.position.set(5, 7, 2)
  fill.position.set(-4, 2, -3)
  scene.add(key, fill)
  const sound = mixer(),
    back = sky(scene),
    fx = effects(scene),
    ball = crystal(scene, models['disco-ball'], light)
  const drop = ceremony(scene),
    sea = harbor(scene, models),
    track = route(scene, models, sea),
    burst = shock(scene),
    hero = ball.holder
  const year = [...$('year').children],
    finger = document.querySelector('.finger')
  const hues = [0xffbd37, 0x54faff, 0xff4d93, 0xbc99ff, 0xffee94]
  const skyColors = [0x842178, 0xef5042, 0x2357ed, 0x8910a8, 0xee2881].map((a) => new T.Color(a))
  let seed = 0,
    r,
    now = 0,
    last = 0,
    jolt = 0,
    punch = 0,
    down = null,
    ready = true,
    lastBeat,
    stop = 0,
    paused = false

  function text(id, s) {
    if ($(id).textContent !== s) $(id).textContent = s
  }
  function flash(color, f) {
    $('flash').style.background = 'radial-gradient(ellipse at 50% 65%,transparent 11%,' + color + ')'
    $('flash').animate([{ opacity: f }, { opacity: 0.12, offset: 0.44 }, { opacity: 0 }], {
      duration: 475,
    })
  }
  function say(s, c = '#fff1ba') {
    const a = $('call')
    a.textContent = s
    a.style.color = c
    a.getAnimations().forEach((v) => v.cancel())
    a.animate(
      [
        { opacity: 0, transform: 'scale(.5)' },
        { opacity: 1, transform: 'scale(1.2)', offset: 0.13 },
        { opacity: 1, transform: 'scale(1)', offset: 0.45 },
        { opacity: 1, offset: 0.75 },
        { opacity: 0, transform: 'translateY(-12px)' },
      ],
      { duration: 940 },
    )
  }
  function reset() {
    sound.track('ready')
    r = new Run(seed++)
    down = null
    jolt = punch = stop = 0
    sea.reset()
    lastBeat = -1
    finger.hidden = false
    hero.visible = track.root.visible = true
    $('result').hidden = true
    document.body.className = ''
    text('call', '')
    text('timeTitle', 'TO MIDNIGHT')
    text('scoreTag', 'SCORE')
    $('call')
      .getAnimations()
      .forEach((a) => a.cancel())
  }
  function steer(dx) {
    if (r.done) return
    if (!r.started) {
      sound.wake()
      sound.track('play')
      finger.hidden = true
    }
    r.steer(dx)
  }
  function release() {
    if (!r.release()) return
    sound.hit('wind', 0.67, 0.77)
    sound.hit('bell', 0.85, 0.87)
    fx.shred(0, 1.81, 0.2, 65, 0xffcf68)
  }
  function moveVertical(up) {
    if (r.time >= 67) {
      release()
      return
    }
    steer(0)
    if (!r.action(up)) return
    sound.hit('wind', 0.51, up ? 1.15 : 0.76)
    if (!up) sound.hit('tok', 0.5, 0.67)
    fx.burst(r.screenX, -1.86 + r.screenY, 3.16, 0.78, up ? 0x64ffee : 0xffbf26, 26)
  }
  canvas.onpointerdown = (e) => {
    if (down || r.done) return
    if (r.time >= 67) {
      release()
      return
    }
    canvas.setPointerCapture(e.pointerId)
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, used: false }
    steer(0)
  }
  canvas.onpointermove = (e) => {
    if (down?.id !== e.pointerId || down.used) return
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < clamp(Math.min(w, h) * 0.066, 18, 36)) return
    down.used = true
    if (Math.abs(dx) > Math.abs(dy)) steer(Math.sign(dx))
    else moveVertical(dy < 0)
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (e.type === 'pointerup') canvas.onpointermove(e)
        if (down?.id === e.pointerId) down = null
      }
  addEventListener('keydown', (e) => {
    if (e.code === 'Enter' && !$('result').hidden) {
      reset()
      return
    }
    if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'Space'].includes(e.code)) {
      e.preventDefault()
      if (!e.repeat) moveVertical(!['ArrowDown', 'KeyS'].includes(e.code))
    }
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
      e.preventDefault()
      if (!e.repeat) steer(['ArrowLeft', 'KeyA'].includes(e.code) ? -1 : 1)
    }
  })

  addEventListener('blur', () => {
    down = null
  })
  document.addEventListener('visibilitychange', () => {
    last = 0
    paused = document.hidden
    sound.pause(paused)
  })
  $('again').onclick = reset
  $('mute').onclick = () => {
    $('waves').setAttribute(
      'd',
      sound.toggle() ? 'M15 9L21 15M15 15L21 9' : 'M15 9q3 3 0 6m3-9q6 6 0 12',
    )
  }
  const pan = (x) => clamp(x / 1.54, -0.9, 0.9)
  function hit({ g, hit, damage, bonus, power, wall, at, event, gain, task, coin, fresh, rack }) {
    if (rack) {
      sound.hit('wind', 0.32, 1.31, pan(at))
      const s = at < 0 ? -1 : 1
      sea.launch(s * 3.57, 2.34, colors[r.wishes.at(-1) ?? 1], 'bloom', 1.89, 0.025)
      return
    }
    if (coin) {
      sound.hit('tok', 0.21, 1.42, pan(at))
      fx.burst(r.screenX, -1.84 + r.screenY, 3.12, 0.5, 0xffca33, 9)
      if (fresh) {
        say('SHIELD READY')
        sound.hit('bell', 0.45, 1.07)
        burst.fire(r.screenX, -1.84 + r.screenY, 3.18, 0xffc539, 0.55)
      }
      return
    }
    if (hit) {
      const k =
        event === 'blast'
          ? 1.74
          : event === 'launch'
            ? 1.42
            : damage
              ? 1
              : power
                ? 1.46
                : g.gate || bonus
                  ? 1.23
                  : 1
      const col =
        event === 'wish'
          ? colors[r.wishes.at(-1)]
          : damage
            ? 0xff1541
            : power || bonus
              ? 0xffbd19
              : g.type === 'glass'
                ? 0x4cffff
                : g.type === 'bell'
                  ? 0xffba35
                  : hues[g.i % 5]
      let x = r.screenX,
        y = -1.8 + r.screenY,
        z = 3.15
      const heavy = power || damage || g.gate || event === 'launch' || event === 'blast'
      burst.fire(x, y, z, col, heavy ? k : k * 0.66)
      track.pulse(col, r.time, x)
      fx.shred(x, y, z, Math.round(80 * k), col)
      fx.burst(x, y, z - 0.5, 1.95 * k, col, 68)
      flash('#' + col.toString(16).padStart(6, '0'), power ? 0.75 : 0.39)
      punch = k
      jolt = 0.102 * k
      stop = power ? 0.115 : 0.062
      sound.hit('hit', 0.56, damage ? 0.76 : 1.06, pan(at))
      sound.hit('bang', 0.49 * k, power ? 0.75 : 1.31, pan(at))
      if (damage) {
        say(
          {
            slide: 'Slide under',
            jump: 'Jump over',
            dodge: 'Switch lanes',
          }[r.reason] + '  −1 ♥',
          '#ffb1ae',
        )
      } else {
        if (g.type === 'bell') sound.hit('gong', 0.76, 1, pan(at))
        else sound.hit('bell', 0.35, 1.12, pan(at))
        let n =
          event === 'wish' || event === 'blast'
            ? 0
            : power
              ? 3
              : event === 'slide' || event === 'leap'
                ? 2
                : g.type === 'rocket'
                  ? 1
                  : 0
        for (let i = 0; i < n; i++) {
          const side = (i % 2 ? -1 : 1) * (at > 0 ? 1 : -1)
          sea.launch(
            side * (2.8 + 1.07 * Math.sin(i * 5)),
            0.7 + Math.sin(g.i + i) * 1.65,
            i ? hues[(g.i + i) % 5] : col,
            ['star', 'willow', 'heart'][g.i % 3],
            i ? 2.54 : 3.32,
            i * 0.105,
          )
        }
        if (event === 'blast') {
          sound.hit('barrage', 0.52, 0.96)
          for (let i = 0; i < 8; i++) {
            const s = i % 2 ? 1 : -1
            sea.launch(s * (3.6 + 0.12 * i), 0.5 + i * 0.42, hues[i % 5], 'willow', 3.25, i * 0.136)
          }
        }
        if (event === 'launch' || event === 'wake') sound.hit('wind', 0.57, 0.84)
        const label = {
          slide: 'BALLOONS AWAY!',
          shield: 'SHIELD SAVE!',
          launch: 'LIFTOFF!',
          sky: 'SKY RING!',
          tunnel: 'LOW PASS!',
          blast: 'GATES OPEN!',
          clear: 'SURF!',
          leap: 'SPARK JUMP!',
          wake: 'CATCH AIR!',
        }[event]
        say(
          (label || (g.type === 'rocket' ? 'SALVO' : '×' + r.chain + ' STREAK')) +
            '  +' +
            (gain * 150 + r.chain * 25),
        )
      }
    } else if (task === 'pad') {
      sound.hit('wind', 0.4, 1.16, pan(at))
      say(task === 'pad' && !r.high ? 'Jump the lock gate!' : 'MISSED!', '#ffc4b2')
    }
    if (g.gate) {
      const index = r.wishes.at(-1),
        col = colors[index]
      for (const s of [-1, 1]) sea.launch(2.91 * s, 2.48, col, shapes[index], 1.9, s > 0 ? 0.16 : 0)
      sound.hit('gong', 0.6, 1)
      say(symbols[index] + '  Lit up ' + '2027'[g.part], ['#ff94cb', '#ffe48b', '#90faff'][index])
      fx.show(true)
      sound.hit('crowd', 0.3, 1, 0, false, 4.2, 2.2)
    }
  }
  function end() {
    down = null
    if (!r.won) {
      sound.track('over')
      document.body.className = 'lost'
      return
    }
    sound.track('win')
    document.body.className = 'won'
    flash('#ffd997', 0.83)
    burst.fire(0, -1.32, 0.2, 0xffdf73, r.releaseAt !== null ? 1.85 : 1.05)
    if (r.releaseAt !== null)
      for (let j = 0; j < 6; j++)
        sea.launch((j % 2 ? 1 : -1) * (2.7 + 0.22 * j), 0.52 * j, 0xffda79, 'willow', 2.91, 0.13 * j)
    sound.hit('gong', 0.51)
    sound.hit('barrage', 0.61)
    for (let s of [-1, 1]) sea.flare(s * 2.55, 1, -10, 3.53, 0xffcf35, fx, 'willow')
    fx.shred(0, 4, 2, 204, 0xffc841, true)
  }
  function finale() {
    const t = r.showTime
    if (!r.won) return
    // Replay the four wishes in the exact order in which the runner chose them.
    const k = Math.floor((t - 0.49) / 1.39)
    if (k >= 0 && k !== r.salvo && k < 4) {
      r.salvo = k
      const index = r.wishes[k],
        col = colors[index]
      if (k) sound.hit('bang', 0.62, 0.85)
      sea.flare(0, 0.11, -7.8, 2.39, col, fx, shapes[index])
      fx.shred(0, 4, 2, 82, col, true)
      for (const s of [-1, 1]) {
        sea.launch(s * 3.76, 1.55, col, shapes[index], 1.69, 0.13)
        if (r.novas > 0) sea.launch(s * 3.1, -2.3, 0xffad34, 'willow', 2.08, 0.32)
      }
    }
    if (t >= 6.04 && r.salvo < 4) {
      r.salvo = 4
      sound.hit('barrage', 0.64)
      for (let i = 0; i < 12; i++)
        sea.launch(
          (i % 2 ? 1 : -1) * (1.8 + 1.44 * Math.abs(Math.sin(i))),
          2.4 * Math.cos(i),
          colors[r.wishes[i % 4]],
          i % 3 ? 'willow' : 'bloom',
          3.43,
          i * 0.083,
        )
    }
  }
  function hud() {
    let left = Math.ceil(duration - r.time)
    text(
      'clock',
      String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'),
    )
    const power = sound.level()
    $('mute').style.boxShadow =
      '0 0 ' + Math.round(power * 30) + 'px rgba(255,205,90,' + Math.min(1, power * 3) + ')'
    text('score', String(r.score).padStart(5, '0'))
    text(
      'streak',
      (r.shield ? 'SHIELD  ' : '') +
        '★ ' +
        r.coins +
        '   ' +
        '♥'.repeat(r.lives) +
        '♡'.repeat(3 - r.lives),
    )
    year.forEach((b, i) => {
      const w = r.wishes[i]
      b.classList.toggle('lit', i < r.lit)
      const a = $('wishes').children[i]
      if (a.textContent !== (symbols[w] || '◇')) {
        a.textContent = symbols[w] || '◇'
        a.style.color = w == null ? '#fff4c19c' : '#' + colors[w].toString(16).padStart(6, '0')
      }
      a.classList.toggle('active', r.won && r.salvo === i)
    })

    $('streak').classList.toggle('charged', r.shield)
    const tip = (a, b) => {
      text('tip', a)
      text('detail', b)
    }
    if (left <= 10 && !r.done) {
      if (!document.body.classList.contains('final')) {
        document.body.className = 'final'
        sound.track('final')
      }
      if (lastBeat !== left) {
        lastBeat = left
        text('count', String(left))
        $('count').animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], 325)
        sound.hit(left <= 3 ? 'gong' : 'tok', left <= 3 ? 0.6 : 0.46, 1)
        if (left > 4) sea.launch(left % 2 ? 3 : -3, 1, hues[left % 5], 'bloom', 1.87)
      }
    }
    const row = rows[r.nextRow],
      layout = row ? (r.high ? row.top : row.low) : '...',
      obs = layout[1 + r.dest * r.mirror],
      next = kind(r.gate),
      leftGold = r.time < 40
    const basics = '← → Lanes   ↑ Jump   ↓ Slide'
    if (r.time >= 66) {
      if (r.releaseAt !== null) tip('Wish sent!', 'Here comes midnight')
      else if (r.time >= 67) tip('Tap to drop the ball', 'Tap or press Space for +2,027')
      else tip('The ball is rising', 'Tap when the clock hits 3')
    } else if (row?.gate && [1, 2].includes(row.part)) {
      tip(row.part === 1 ? 'Left for the bridge' : 'Right for the bridge', 'Other lanes take the canal')
    } else if (row?.gate) {
      tip('Pick a midnight firework', '♥ Heart      ★ Star      ✦ Spark')
    } else if (!r.started || r.time < 2.4) {
      tip('Swipe to dodge the rockets', 'Light up 2027 at four wish gates')
    } else if (r.gate === 1 || (obs === 'v' && row.at - r.time < 1.65)) {
      tip('Swipe down to slide', 'Duck under the balloons')
    } else if (obs === 'X' && row.at - r.time < 1.55) {
      tip('Switch lanes', basics)
    } else if ((r.time >= 30.72 && r.time < 33) || (r.time >= 44.93 && r.time < 47)) {
      tip(leftGold ? 'Left for the bridge' : 'Right for the bridge', 'Jump on gold · Surf on blue')
    } else if (next === 'pad' && r.high) {
      tip('Jump through or dive', 'Dive onto the pad to open the gate')
    } else if (
      obs === '^' ||
      next === 'jump' ||
      (next === 'hurdle' && r.high) ||
      (next === 'lock' && !r.high && !r.opened.has(r.gate))
    ) {
      tip('Swipe up to jump', r.shield ? 'Gold breaks through' : 'Clear the sparks')
    } else if (next === 'launch') {
      tip('Ring the bell to fly', basics)
    } else if (next === 'sky') {
      tip('High ring pays triple', 'Swipe down for the low ring')
    } else if (next === 'pad') {
      tip(
        r.slam >= gates[r.gate - 1].at ? 'Dive ready' : 'Swipe down to dive',
        'Hit the pad to open the gate',
      )
    } else if (r.fork) {
      if (r.high) tip('Bridge · Twin stars', 'Swipe down in the air to dive')
      else if (next === 'wake') tip('Ride the wave', 'Dive after the crest')
      else tip('Hit the rocket rings', 'Stay on the blue waterway')
    } else if (r.time > 60) tip('Race to midnight!', basics)
    else tip(basics, r.shield ? 'Shield blocks one crash' : 'Collect 20 stars for a shield')
  }
  function frame(ts) {
    requestAnimationFrame(frame)
    if (paused) return
    let dt = last ? clamp((ts - last) / 1000, 0, 0.1) : 0
    last = ts
    now += dt
    let prev = r.done
    const sl = stop > 0 ? 0.12 : 1
    stop = Math.max(0, stop - dt)
    const landed = r.landed
    r.tick(dt * sl, hit)
    if (r.landed !== landed) {
      const hard = r.time - r.slam < 0.55
      sound.hit('tok', hard ? 0.6 : 0.32, hard ? 0.68 : 1.17)
      fx.burst(
        r.screenX,
        -2.09 + r.screenY,
        3.18,
        hard ? 1.55 : 0.69,
        hard ? 0xffc12e : 0x60eeff,
        hard ? 56 : 24,
      )
      if (hard) {
        punch = 0.61
        jolt = 0.048
      }
    }
    if (!prev && r.done) end()
    const t = r.time,
      open = clamp(r.showTime * 0.62),
      k = r.won ? open : 0
    let shake = jolt * Math.sin(now * 71)
    jolt *= Math.exp(-dt * 11.3)
    punch *= Math.exp(-dt * 7.7)
    const sway = 0.11 * Math.sin(t * 0.84)
    cam.position.set(
      sway + shake + r.x * 0.11,
      0.13 + shake * 0.41 + 0.12 * Math.sin(t * 0.87),
      12 +
        r.alt * 0.46 +
        Math.abs(r.shift) * 0.43 +
        punch * 1.05 +
        1.37 * k * Math.sin(r.showTime * 0.88),
    )
    cam.lookAt(0.09 * Math.sin(t * 0.5), 0, 0)
    cam.rotation.z += -0.045 * r.x + 0.027 * Math.sin(t * 0.67) + shake * 0.26
    hero.position.set(
      r.screenX * (1 - k),
      -1.84 + r.screenY - 0.26 * r.flat + Math.sin(now * 6) * 0.033 + k * 6.7,
      3.23 - k * 12,
    )
    hero.scale.setScalar(0.86 + 0.12 * punch + 0.07 * Math.sin(t * 3) * Number(r.shield))
    hero.scale.y *= 1 - 0.64 * r.flat
    hero.scale.x *= 1 + 0.14 * r.flat
    hero.visible = k < 0.99
    ball.update(now, r.shield || r.won)
    drop(r, hero, now)
    const exit = clamp((r.time - 66) / 1.07)
    track.root.position.y = -exit * exit * 14
    track.root.visible = exit < 1
    if (track.root.visible) track.update(r, dt)
    back(skyColors[r.lit])
    burst.update(dt)
    sea.update(r, dt, cam, fx, sound)
    finale()
    fx.update(now, dt, 0, r, r.time > 58, hero.position)
    hud()
    renderer.render(scene, cam)
    if (ready) {
      ready = false
      boot.style.opacity = 0
      boot.style.pointerEvents = 'none'
      setTimeout(() => (boot.hidden = true), 350)
    }
    if (r.done && $('result').hidden && r.showTime > (r.won ? 8.14 : 0.55)) {
      $('result').hidden = false
      $('result').querySelector('h1').textContent = r.won
        ? 'Happy New Year!'
        : {
            slide: 'Slide under the balloons',
            jump: 'Jump over the sparks',
            dodge: 'Dodge the rockets',
          }[r.reason]
      text(
        'report',
        (r.won
          ? r.wishes.map((i) => symbols[i]).join('  ') +
            (r.releaseAt !== null ? '  Drop bonus +2,027' : '') +
            '\n'
          : '') +
          'Stars  ' +
          r.coins +
          '   ·   Best streak ' +
          r.best +
          '\n' +
          'Score ' +
          r.score,
      )
      text('again', r.won ? 'Play again' : 'Try again')
    }
  }
  reset()
  requestAnimationFrame(frame)
}
init().catch((e) => {
  console.error(e)
  boot.innerHTML = '<button style="width:200px">' + 'Reload game' + '</button>'
  boot.onclick = () => location.reload()
})
