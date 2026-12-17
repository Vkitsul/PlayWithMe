// Cookie Cutter: cut as many cookies as you can from a round of dough. Put your finger down to see the cutter, lift it to cut.
// Cookies must not overlap or stick out. Three rounds with a smaller cutter each time; most cookies wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label } from '../draw.js'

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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, MID, pl), r = this.r, bad = this.time - me.bad < 0.7
      disc(ctx, m.x, m.y, DOUGH, '#F6DDAA', 6)
      // Flour on the dough, the same specks every time.
      for (let k = 0; k < 26; k++) { const u = k * 2.4, d = 14 + ((k * 37) % 122); disc(ctx, m.x + Math.cos(u) * d, m.y + Math.sin(u) * d, 1.5 + (k % 3), 'rgba(255,255,255,0.85)', 0, false) }
      circle(ctx, m.x, m.y, DOUGH - 9)
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(201,147,90,0.4)'
      ctx.stroke()
      for (const q of me.cut) {
        const p = this.sp(this.W / 2 + q.x, MID + q.y, pl)
        // A baked cookie with chips and a smile.
        disc(ctx, p.x, p.y, r - 1, '#C97F38', 3.5, false)
        disc(ctx, p.x, p.y, r - 6, '#E5A55C', 0, false)
        this.facing(ctx, this.W / 2 + q.x, MID + q.y, pl, () => {
          for (const [x, y] of [[-0.6, 0.15], [0.55, 0.3], [0.1, -0.62], [-0.35, -0.5], [0.62, -0.25], [-0.1, 0.66]]) disc(ctx, x * r, y * r, r * 0.11, '#6B4128', 0, false)
          for (const side of [-1, 1]) disc(ctx, side * r * 0.22, -r * 0.1, r * 0.09, C.ink, 0, false)
          ctx.beginPath()
          ctx.arc(0, r * 0.08, r * 0.2, 0.4, Math.PI - 0.4)
          ctx.lineWidth = 2.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
        })
      }
      if (me.id !== null || bad) {
        const p = this.sp(this.W / 2 + me.x, MID + me.y, pl)
        circle(ctx, p.x, p.y, r)
        ctx.fillStyle = bad ? 'rgba(224,54,79,0.25)' : 'rgba(255,255,255,0.3)'
        ctx.fill()
        for (const [w, col] of [[10, C.ink], [5, bad ? '#E0364F' : '#DCE3EA']]) {
          ctx.lineWidth = w
          ctx.strokeStyle = col
          ctx.stroke()
        }
        this.facing(ctx, this.W / 2 + me.x, MID + me.y, pl, () => box(ctx, -15, -r - 9, 30, 13, PLAYER_COLOR[pl], { stroke: C.ink, line: 3, r: 6 }))
      }
      const t = this.sp(this.W / 2, 34, pl), left = this.live && !this.shown ? Math.max(0, Math.ceil(TIME - this.time + this.t0)) : 0
      label(ctx, `Cookies ${this.total[pl]} · them ${this.total[1 - pl]}${left ? ` · ${left} s` : ''}`, t.x, t.y, 18, { angle: a })
    }
  }
}
