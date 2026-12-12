// Flip the Stack, the puzzle of sorting pancakes: tap a pancake and the spatula turns over that one with all that lie on it.
// The biggest has to end up at the bottom, the smallest on top. The same stacks for both. First to sort four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const SIZES = [4, 5, 5, 6], TURN = 0.3
const HIGH = 42, FOOT = 92, PAINT = ['#FFE08A', '#FFD07A', '#F5BC68', '#E9A75A', '#D9924B', '#C57F3E']

/** Turns over everything from i upwards; the stack goes from the bottom to the top. */
export const flip = (s, i) => [...s.slice(0, i), ...s.slice(i).reverse()]
export const sorted = s => s.every((v, i) => !i || v < s[i - 1])

/** Neighbours in the stack (and the plate) that do not belong together: every flip mends one of them at most. */
export const breaks = s => [s.length, ...s].filter((v, i, all) => i < all.length - 1 && Math.abs(v - all[i + 1]) !== 1).length

/** A stack of n pancakes, 0 the smallest, that takes at least n - 1 flips. */
export function stack(n, random = Math.random) {
  for (;;) {
    const s = [...Array(n).keys()].map(i => [random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1])
    if (breaks(s) >= n - 1) return s
  }
}

export class FlipTheStack extends Scene {
  get hint() { return 'Tap a pancake to turn it over with all that lie on it · biggest at the bottom, smallest on top · first to sort four' }

  build() {
    this.all = SIZES.map(n => stack(n))
    this.p = PLAYERS.map(() => ({ k: 0, s: this.all[0], from: 0, t: -9 }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = Math.round((l.y - FOOT) / HIGH)
    if (!this.live || this.over || this.time - me.t < TURN || i < 0 || i >= me.s.length - 1 || Math.abs(l.x - this.W / 2) > 140) return
    Object.assign(me, { s: flip(me.s, i), from: i, t: this.time })
    sfx('tap')
    buzz(6)
    if (!sorted(me.s)) return
    sfx('cheer')
    if (me.k === SIZES.length - 1) return this.finish(pl)
    this.pop('Breakfast!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
    this.after(0.5, () => Object.assign(me, { k: me.k + 1, s: this.all[me.k + 1], t: -9 }))
    me.t = this.time + 0.3
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), n = me.s.length, turn = Math.max(0, Math.min(1, (this.time - me.t) / TURN)), pl0 = this.sp(this.W / 2, FOOT - 30, pl)
      box(ctx, pl0.x - 150, pl0.y - 10, 300, 20, C.white, { stroke: C.ink, line: 5, r: 10 })
      me.s.forEach((v, i) => {
        // While it turns, every pancake goes from its old place to the new one.
        const was = i < me.from ? i : n - 1 - (i - me.from), y = FOOT + (was + (i - was) * turn) * HIGH, w = 84 + v * 34, p = this.sp(this.W / 2 + (i < me.from ? 0 : Math.sin(turn * Math.PI) * 26), y, pl)
        box(ctx, p.x - w / 2, p.y - HIGH / 2 + 2, w, HIGH - 4, PAINT[v], { stroke: C.ink, line: 4.5, r: 16 })
      })
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `Stack ${me.k + 1} of ${SIZES.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 18, { angle: a })
    }
  }
}
