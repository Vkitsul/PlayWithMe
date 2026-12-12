// Line Up: eight friends want their picture taken, from the smallest to the tallest. Tap two to make them change places.
// The same muddle for both. First to three pictures.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 3, FRIENDS = 8
const GAP = 43, FLOOR = 84

export const sorted = order => order.every((n, i) => !i || n > order[i - 1])

/** How many swaps the best player needs. */
export function swaps(order) {
  const seen = new Set()
  let rings = 0
  order.forEach((_, i) => { if (!seen.has(i)) for (rings++; !seen.has(i); i = order[i]) seen.add(i) })
  return order.length - rings
}

/** A muddle that takes at least five swaps. */
export function muddle(random = Math.random) {
  for (;;) {
    const order = [...Array(FRIENDS).keys()].sort(() => random() - 0.5)
    if (swaps(order) >= 5) return order
  }
}

export class LineUp extends Scene {
  get hint() { return 'Tap two to swap them · smallest on the left, tallest on the right · first to three' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    const order = muddle()
    // `x` glides after the order, so swaps can be seen.
    this.p = PLAYERS.map(() => ({ order: [...order], pick: null, x: Object.fromEntries(order.map((n, i) => [n, i])) }))
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  tall(n) { return 46 + n * 19 }

  x(i) { return this.W / 2 + (i - (FRIENDS - 1) / 2) * GAP }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = Math.round((l.x - this.x(0)) / GAP)
    if (!this.live || this.over || this.hold || i < 0 || i >= FRIENDS || l.y < 44 || l.y > 300) return
    sfx('tap')
    buzz(6)
    if (me.pick === null || me.pick === i) return void (me.pick = me.pick === i ? null : i)
    const o = me.order, j = me.pick
    ;[o[i], o[j]] = [o[j], o[i]]
    for (const k of [i, j]) this.tween(me.x, o[k], k, 0.18)
    me.pick = null
    if (!sorted(o)) return
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    this.pop('Smile!', { players: [pl], size: 38, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.5, () => {
      this.hold = false
      this.next()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      if (this.live || this.over) for (const n of me.order) {
        const p = this.sp(this.x(me.x[n]), FLOOR, pl), h = this.tall(n), on = me.order[me.pick] === n
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        box(ctx, -17, -h - (on ? 10 : 0), 34, h, on ? C.yellow : PLAYER_COLOR[pl], { stroke: C.ink, line: 4, r: 16 })
        for (const e of [-6, 6]) disc(ctx, e, -h + 17 - (on ? 10 : 0), 3, C.ink, 0, false)
        ctx.restore()
      }
      const t = this.sp(this.W / 2, 30, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · small left, tall right`, t.x, t.y, 17, { angle: a })
    }
  }
}
