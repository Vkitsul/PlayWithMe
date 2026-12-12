// Cookie Cutter: cut as many cookies as you can from a round of dough. Put your finger down to see the cutter, lift it to cut.
// Cookies must not overlap or stick out. Three rounds with a smaller cutter each time; most cookies wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label } from '../draw.js'

export const DOUGH = 146, CUTTERS = [45, 38, 32, 27], ROUNDS = 3, TIME = 11
const MID = 210

/** Whether a cookie of radius r fits at p next to the ones that are cut. */
export const fits = (cut, p, r) => Math.hypot(p.x, p.y) + r <= DOUGH && cut.every(q => Math.hypot(q.x - p.x, q.y - p.y) >= 2 * r)

export class CookieCutter extends Scene {
  get hint() { return 'Lift your finger to cut a cookie · no overlaps · most cookies after three rounds wins' }

  build() {
    this.total = [0, 0]
    this.round = -1
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    this.round++
    this.t0 = this.time
    this.shown = false
    this.p = PLAYERS.map(() => ({ cut: [], id: null, x: 0, y: 0, bad: -9 }))
  }

  get r() { return CUTTERS[Math.min(this.round, CUTTERS.length - 1)] }

  drawStatic(ctx) { this.ground(ctx, 'kitchen') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.shown || me.id !== null || this.time - me.bad < 0.7) return
    me.id = id
    this.touchMove(id, x, y, pl)
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (me.id === id) Object.assign(me, { x: l.x - this.W / 2, y: l.y - MID })
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.shown || this.over) return
    if (!fits(me.cut, me, this.r)) {
      me.bad = this.time
      sfx('splat')
      return buzz(25)
    }
    me.cut.push({ x: me.x, y: me.y })
    this.total[pl]++
    sfx('pop')
    buzz(6)
  }

  tick() {
    if (this.shown || this.time - this.t0 < TIME) return
    this.shown = true
    sfx('thud')
    const [a, b] = this.total
    // After three rounds a tie is settled with one more, up to the smallest cutter twice.
    if (this.round >= ROUNDS - 1 && (a !== b || this.round > CUTTERS.length)) return this.after(1.2, () => this.finish(a === b ? null : a > b ? 0 : 1))
    this.after(1.8, () => this.next())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), r = this.r, bad = this.time - me.bad < 0.7
      disc(ctx, m.x, m.y, DOUGH, '#F6DDAA', 6)
      for (const q of me.cut) {
        const p = this.sp(this.W / 2 + q.x, MID + q.y, pl)
        disc(ctx, p.x, p.y, r - 1, '#D9934B', 3.5, false)
        for (const [x, y] of [[-0.4, 0.2], [0.35, 0.35], [0.05, -0.45]]) disc(ctx, p.x + x * r, p.y + y * r, r * 0.12, '#6B4128', 0, false)
      }
      if (me.id !== null || bad) {
        const p = this.sp(this.W / 2 + me.x, MID + me.y, pl)
        circle(ctx, p.x, p.y, r)
        ctx.lineWidth = 5
        ctx.strokeStyle = bad ? '#E0364F' : PLAYER_COLOR[pl]
        ctx.stroke()
      }
      const t = this.sp(this.W / 2, 34, pl), left = this.live && !this.shown ? Math.max(0, Math.ceil(TIME - this.time + this.t0)) : 0
      label(ctx, `Cookies ${this.total[pl]} · them ${this.total[1 - pl]}${left ? ` · ${left} s` : ''}`, t.x, t.y, 18, { angle: a })
    }
  }
}
