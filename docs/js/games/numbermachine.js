// Number Machine: three buttons that change the number. Press them in the right order until the goal shows. Tap the number to
// start over. The same machines for both. First to solve five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const STEPS = [2, 3, 3, 4, 5], MOST = 200
/** Seconds a press takes, so that thinking beats hammering. */
const WORK = 0.25
const PAINT = ['#FF8A3D', '#4C9BFF', '#7BD88F']

/** What a button such as ['×', 3] makes of v; null when the machine cannot show it. */
export function press(v, [op, n]) {
  const w = op === '+' ? v + n : op === '−' ? v - n : v * n
  return w < 0 || w > MOST ? null : w
}

/** Every number the machine can reach from `start` within n presses, with the fewest presses for it. */
export function reach(start, ops, n) {
  const far = new Map([[start, 0]])
  let row = [start]
  for (let k = 1; k <= n; k++) {
    row = row.flatMap(v => ops.map(o => press(v, o))).filter(w => w !== null && !far.has(w) && far.set(w, k))
  }
  return far
}

/** A machine whose goal needs exactly n presses. */
export function machine(n, random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1))
  for (;;) {
    const start = pick(1, 9), ops = [['+', pick(2, 9)], ['×', pick(2, 3)], ['−', pick(1, 8)]]
    if (ops[0][1] === ops[2][1]) continue
    const ends = [...reach(start, ops, n)].filter(([v, k]) => k === n && v > 9 && v < 100)
    if (ends.length) return { start, ops, goal: ends[Math.floor(random() * ends.length)][0] }
  }
}

export class NumberMachine extends Scene {
  get hint() { return 'Press the buttons until you reach the goal · tap the number to start over · first to solve five' }

  build() {
    this.all = STEPS.map(n => machine(n))
    this.p = PLAYERS.map(() => ({ k: 0, v: this.all[0].start, at: -1, hit: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'arcade') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), g = this.all[me.k], i = Math.round((l.x - this.W / 2) / 112) + 1
    if (!this.live || this.over) return
    if (l.y > 178 && l.y < 290) return (me.v = g.start), sfx('tick')
    if (l.y < 60 || l.y > 166 || i < 0 || i > 2 || this.time - me.hit < WORK) return
    const v = press(me.v, g.ops[i])
    if (v === null) return sfx('splat'), buzz(20)
    Object.assign(me, { v, at: i, hit: this.time })
    sfx('tap')
    buzz(5)
    if (v !== g.goal) return
    sfx('cheer')
    if (me.k === STEPS.length - 1) return this.finish(pl)
    me.k++
    me.v = this.all[me.k].start
    this.pop('Click!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], on = this.live || this.over, m = this.sp(this.W / 2, 234, pl), w = this.sp(this.W / 2, 326, pl)
      box(ctx, m.x - 100, m.y - 46, 200, 92, '#DDF3D4', { stroke: C.ink, line: 6, r: 18 })
      if (on) label(ctx, `${me.v}`, m.x, m.y, 56, { angle: a })
      if (on) label(ctx, `Goal: ${g.goal}`, w.x, w.y, 38, { angle: a, fill: C.yellow })
      g.ops.forEach(([op, n], i) => {
        const p = this.sp(this.W / 2 + (i - 1) * 112, 113, pl), hit = me.at === i && this.time - me.hit < 0.12
        box(ctx, p.x - 49, p.y - 44, 98, 88, hit ? C.yellow : PAINT[i], { stroke: C.ink, line: 5, r: 22 })
        if (on) label(ctx, `${op} ${n}`, p.x, p.y, 34, { angle: a })
      })
      const t = this.sp(this.W / 2, 34, pl)
      label(ctx, `Machine ${me.k + 1} of ${STEPS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
