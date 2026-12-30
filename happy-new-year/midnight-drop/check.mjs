// Offline tests. No browser time, input or game parameters are overridden.
import assert from 'node:assert/strict'
import { Run, rows, stars } from './game.mjs'
for (const s of stars) {
  for (const g of rows.filter((g) => g.extra && Math.abs(s.at - g.at) < 0.46)) {
    assert.notEqual(g.low[s.lane + 1], 'X')
    assert.notEqual(g.top[s.lane + 1], 'X')
  }
}
for (const fps of [20, 60, 120]) {
  for (const seed of [0, 1]) {
    for (const bridge of [false, true]) {
      const r = new Run(seed),
        events = []
      let index = -1
      r.steer(0)
      while (!r.done) {
        if (seed === 1 && r.time >= 67.3 && r.releaseAt === null) {
          assert.equal(r.release(), true)
          assert.equal(r.release(), false)
        }
        const g = rows[r.nextRow]
        const sign = r.time < 40 ? -1 : 1
        const atFork = (r.time >= 31 && r.time < 33) || (r.time >= 45.5 && r.time < 47)
        if (atFork) r.steer((bridge ? sign : -sign) - r.dest)
        else if (g && g.at - r.time < 0.66 && index !== r.nextRow) {
          index = r.nextRow
          const layout = r.high ? g.top : g.low
          let lane = g.extra ? r.dest * r.mirror : g.lane
          if (layout[lane + 1] === 'X') lane = layout.indexOf('.') - 1
          while (r.dest !== lane * r.mirror) r.steer(lane * r.mirror - r.dest)
          const obstacle = layout[lane + 1]
          if (obstacle === '^') r.action(true)
          if (obstacle === 'v' || ([17, 24].includes(g.i) && !r.high)) r.action(false)
        }
        r.tick(1 / fps, (e) => {
          if (e.event) events.push(e.event)
        })
      }
      assert.ok(r.won)
      assert.equal(r.lives, 3)
      assert.equal(r.lit, 4)
      assert.equal(r.wishes.length, 4)
      assert.equal(r.wishes[1], bridge ? 0 : 2)
      assert.equal(r.wishes[2], bridge ? 2 : 0)
      assert.equal(r.releaseAt !== null, seed === 1)
      assert.equal(events.filter((s) => s === 'launch').length, 2)
      assert.equal(events.filter((s) => s === 'blast').length, bridge ? 0 : 2)
      assert.ok(events.includes('slide') && events.includes('leap'))
      assert.equal(r.nextRow, rows.length)
      assert.equal(r.nextStar, stars.length)
    }
  }
}
const idle = new Run()
idle.steer(0)
while (!idle.done) idle.tick(0.02, () => {})
assert.equal(idle.won, false)
assert.equal(idle.lives, 0)
assert.equal(idle.reason, 'jump')
console.log('OK: 12 full runs, idle failure, star clearance')
