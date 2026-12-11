// Mail Sort: letters land on your desk one at a time. Swipe each one toward the bin of its colour: left, right or
// up. A wrong bin and you fumble for a moment. Both desks get the same letters; first to sort 25 wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const GOAL = 25, FUMBLE = 0.8, SWIPE = 30
const COLORS = ['#E0364F', '#3FBF5A', '#FFC93D'], MARKS = ['●', '▲', '■']

/** The bin a swipe of (dx, dy) in local space points at: 0 left, 1 right, 2 up the desk, or null. */
export function aim(dx, dy) {
  if (Math.hypot(dx, dy) < SWIPE) return null
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 1) : dy > 0 ? 2 : null
}

export class MailSort extends Scene {
  get hint() { return 'Swipe each letter toward the bin of its colour: left, right or up · wrong bins fumble · first to 25' }

  build() {
    // Which colour goes in which bin, and the letters, are the same for both.
    this.bins = [0, 1, 2].sort(() => Math.random() - 0.5)
    this.mail = Array.from({ length: 80 }, () => Math.floor(Math.random() * 3))
    this.p = PLAYERS.map(() => ({ k: 0, done: 0, fumble: -9, swipe: null, fly: null }))
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  binAt(b) { return [{ x: 50, y: 200 }, { x: this.W - 50, y: 200 }, { x: this.W / 2, y: this.H - 50 }][b] }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.time - me.fumble < FUMBLE) return
    me.swipe = { id, ...this.lp(x, y, pl) }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl], s = me.swipe
    if (s?.id !== id) return
    me.swipe = null
    const l = this.lp(x, y, pl), b = aim(l.x - s.x, l.y - s.y)
    if (b === null || this.over) return
    const colour = this.mail[me.k % this.mail.length]
    me.fly = { b, colour, t0: this.time }
    me.k++
    if (this.bins[b] !== colour) {
      me.fumble = this.time
      sfx('splat')
      return buzz(30)
    }
    me.done++
    sfx('tap')
    buzz(6)
    if (me.done >= GOAL) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      for (const b of [0, 1, 2]) {
        const q = this.binAt(b), p = this.sp(q.x, q.y, pl)
        box(ctx, p.x - 34, p.y - 26, 68, 52, COLORS[this.bins[b]], { stroke: C.ink, line: 3, r: 10 })
        label(ctx, MARKS[this.bins[b]], p.x, p.y, 22, { angle: a })
      }
      const fumbling = this.time - me.fumble < FUMBLE
      if (me.fly && this.time - me.fly.t0 < 0.25) {
        const k = (this.time - me.fly.t0) / 0.25, q = this.binAt(me.fly.b), p = this.sp(this.W / 2 + (q.x - this.W / 2) * k, 200 + (q.y - 200) * k, pl)
        box(ctx, p.x - 22, p.y - 15, 44, 30, C.white, { stroke: COLORS[me.fly.colour], line: 4, r: 4 })
      }
      if (!this.over) {
        const colour = this.mail[me.k % this.mail.length], p = this.sp(this.W / 2 + (fumbling ? Math.sin(this.time * 50) * 4 : 0), 200, pl)
        box(ctx, p.x - 40, p.y - 27, 80, 54, '#FFFDF7', { stroke: C.ink, line: 3, r: 6 })
        disc(ctx, p.x, p.y, 15, COLORS[colour], 2.5, false)
        label(ctx, MARKS[colour], p.x, p.y, 14, { angle: a })
      }
      const t = this.sp(this.W / 2, 40, pl)
      label(ctx, fumbling ? 'Oops, wrong bin!' : `${me.done} of ${GOAL} · them ${this.p[1 - pl].done}`, t.x, t.y, 17, { angle: a, fill: fumbling ? '#FFB3BB' : C.white })
      const tag = this.sp(this.W - 40, 40, pl)
      disc(ctx, tag.x, tag.y, 10, PLAYER_COLOR[pl], 2, false)
    }
  }
}
