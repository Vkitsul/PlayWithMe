// Box Them: ladybirds all over the leaf. Draw a box with exactly as many in it as the number says. Who is first gets the point; a
// wrong box stops you for a moment. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, disc, label, seg } from '../draw.js'

export const GOAL = 7
const FREEZE = 1.5, AREA = { x: 22, y: 82, w: 334, h: 296 }

export const inside = (dots, a, b) => dots.filter(d => d.x > Math.min(a.x, b.x) && d.x < Math.max(a.x, b.x) && d.y > Math.min(a.y, b.y) && d.y < Math.max(a.y, b.y)).length

/** Ladybirds, and a number that some box really has. */
export function leaf(random = Math.random) {
  const dots = [], many = 18 + Math.floor(random() * 9)
  while (dots.length < many) {
    const d = { x: AREA.x + 18 + random() * (AREA.w - 36), y: AREA.y + 18 + random() * (AREA.h - 36), a: random() * 6.28 }
    if (dots.every(o => Math.hypot(o.x - d.x, o.y - d.y) > 31)) dots.push(d)
  }
  for (;;) {
    const spot = () => ({ x: AREA.x + random() * AREA.w, y: AREA.y + random() * AREA.h }), n = inside(dots, spot(), spot())
    if (n > 4 && n < 13) return { dots, n }
  }
}

export class BoxThem extends Scene {
  get hint() { return 'Drag a box round exactly as many ladybirds as it says · a wrong one stops you · first to seven' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  next() {
    this.q = leaf()
    this.won1 = null
    this.p = PLAYERS.map(() => ({ id: null, a: null, b: null, stop: -9, had: 0 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over || this.won1 !== null || me.id !== null || this.time < me.stop || l.y < AREA.y - 14) return
    Object.assign(me, { id, a: l, b: l })
  }

  touchMove(id, x, y, pl) { if (this.p[pl].id === id) this.p[pl].b = this.lp(x, y, pl) }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    me.id = null
    if (this.over || this.won1 !== null || Math.hypot(me.a.x - me.b.x, me.a.y - me.b.y) < 25) return (me.a = null)
    me.had = inside(this.q.dots, me.a, me.b)
    if (me.had !== this.q.n) {
      me.stop = this.time + FREEZE
      sfx('splat')
      return buzz(30)
    }
    this.won1 = pl
    sfx('pop')
    buzz(10)
    if (++this.score[pl] === GOAL) return this.finish(pl)
    this.pop(`${this.q.n}!`, { players: [pl], size: 44, color: PLAYER_COLOR[pl], hold: 0.2 })
    this.after(1.2, () => this.next())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), m = this.sp(this.W / 2, AREA.y + AREA.h / 2, pl), t = this.sp(this.W / 2, 50, pl), stop = this.time < me.stop && !this.over, s = this.sp(this.W / 2, 22, pl)
      box(ctx, m.x - AREA.w / 2, m.y - AREA.h / 2, AREA.w, AREA.h, '#8ED081', { stroke: C.ink, line: 5, r: 26 })
      if (me.a && (me.id !== null || stop || this.won1 === pl)) {
        const p = this.sp(me.a.x, me.a.y, pl), q = this.sp(me.b.x, me.b.y, pl)
        box(ctx, Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(p.x - q.x), Math.abs(p.y - q.y), 'rgba(255,255,255,0.3)', { stroke: stop ? '#FF5A5A' : this.won1 === pl ? C.yellow : C.white, line: 5, r: 8 })
      }
      if (this.live || this.over) for (const d of this.q.dots) {
        const p = this.sp(d.x, d.y, pl), u = d.a + a
        disc(ctx, p.x + Math.cos(u) * 8, p.y + Math.sin(u) * 8, 6, C.ink, 0, false)
        disc(ctx, p.x, p.y, 11, '#FF4F5F', 3, false)
        seg(ctx, p.x - Math.cos(u) * 9, p.y - Math.sin(u) * 9, p.x + Math.cos(u) * 9, p.y + Math.sin(u) * 9, C.ink, 2)
        for (const k of [-1, 1]) { circle(ctx, p.x - Math.sin(u) * 5 * k, p.y + Math.cos(u) * 5 * k, 2.2); ctx.fillStyle = C.ink; ctx.fill() }
      }
      label(ctx, !this.live && !this.over ? '' : stop ? `That was ${me.had}` : `Box exactly ${this.q.n}`, t.x, t.y, 25, { angle: a, fill: C.yellow })
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, s.x, s.y, 15, { angle: a })
    }
  }
}
