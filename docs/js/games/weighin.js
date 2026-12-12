// Weigh In: a crate sits on one side of your seesaw. Tap the stones to put them on the other side, or to take them off
// again, until it is level. Bigger stones are heavier, but nobody tells you by how much: watch how far it tips. Same
// crate and stones for both. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, STONES = 6
const ARM = 118, HINGE = 200

/** Six different weights and a crate as heavy as two to four of them. */
export function puzzle(random = Math.random) {
  const stones = Array.from({ length: 14 }, (_, i) => i + 1).sort(() => random() - 0.5).slice(0, STONES)
  const crate = stones.slice(0, 2 + Math.floor(random() * 3)).reduce((s, w) => s + w, 0)
  return { stones: [...stones].sort(() => random() - 0.5), crate }
}

/** How far the seesaw tips: steeper for a bigger difference, but always with room for more. */
export const tip = diff => 0.42 * Math.tanh(diff / 9)

export class WeighIn extends Scene {
  get hint() { return 'Tap stones on or off until your seesaw is level with the crate · first to five' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.q = puzzle()
    this.p = PLAYERS.map(() => ({ on: new Set(), tilt: tip(this.q.crate), level: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'courtyard') }

  slot(i) { return { x: this.W / 2 + (i - (STONES - 1) / 2) * 58, y: 82 } }

  diff(me) { return this.q.crate - [...me.on].reduce((s, i) => s + this.q.stones[i], 0) }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = this.q.stones.findIndex((_, i) => Math.abs(this.slot(i).x - l.x) < 29 && Math.abs(this.slot(i).y - l.y) < 40)
    if (!this.live || this.over || this.hold || i < 0) return
    if (!me.on.delete(i)) me.on.add(i)
    sfx('tap')
    buzz(6)
    this.tween(me, 'tilt', tip(this.diff(me)), 0.3)
    // It has to stay level for a moment, so drumming on all stones wins nothing.
    me.level = this.diff(me) === 0 ? this.time : null
  }

  tick() {
    if (this.hold) return
    const pl = PLAYERS.find(pl => this.p[pl].level !== null && this.time - this.p[pl].level > 0.45)
    if (pl === undefined) return
    this.score[pl]++
    this.hold = true
    sfx('cheer')
    this.pop('Level!', { players: [pl], size: 36, color: PLAYER_COLOR[pl], hold: 0.4 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.4, () => {
      this.hold = false
      this.next()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, HINGE, pl), size = w => 9 + w * 1.05
      const foot = this.sp(this.W / 2, HINGE - 46, pl)
      seg(ctx, m.x, m.y, foot.x, foot.y, C.ink, 22)
      seg(ctx, m.x, m.y, foot.x, foot.y, '#8A93A8', 14)
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(a - me.tilt)
      seg(ctx, -ARM - 24, 0, ARM + 24, 0, C.ink, 14)
      seg(ctx, -ARM - 24, 0, ARM + 24, 0, PLAYER_COLOR[pl], 8)
      const c = 26 + this.q.crate * 0.55
      box(ctx, -ARM - c / 2, -7 - c, c, c, '#C98F5A', { stroke: C.ink, line: 4, r: 5 })
      let y = -7
      for (const i of me.on) {
        const r = size(this.q.stones[i])
        disc(ctx, ARM, y - r, r, '#B8BFCE', 4, false)
        y -= r * 1.5
      }
      ctx.restore()
      disc(ctx, m.x, m.y, 9, C.yellow, 3, false)
      this.q.stones.forEach((w, i) => {
        const p = this.sp(this.slot(i).x, this.slot(i).y, pl), on = me.on.has(i)
        ctx.globalAlpha = on ? 0.3 : 1
        disc(ctx, p.x, p.y, size(w), on ? PLAYER_COLOR[pl] : '#B8BFCE', 4, !on)
        ctx.globalAlpha = 1
      })
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 17, { angle: a })
    }
  }
}
