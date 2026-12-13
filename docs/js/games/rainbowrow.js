// Rainbow Row: every ribbon goes smoothly from one colour to another, but the squares in the middle are mixed up. Tap two to
// swap them. The ends are right already. The same ribbons for both; first to have all three smooth.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'

export const ROWS = 3, N = 8
const SIDE = 44, HIGH = 84

/** For each ribbon its two end colours [hue, light] and the order its squares begin in. */
export function ribbons(random = Math.random) {
  const first = random() * 360
  return Array.from({ length: ROWS }, (_, r) => {
    const h = first + r * 120, order = Array.from({ length: N }, (_, i) => i)
    do for (let i = N - 2; i > 1; i--) {
      const j = 1 + Math.floor(random() * i);
      [order[i], order[j]] = [order[j], order[i]]
    } while (order.filter((v, i) => v === i).length > 3)
    const up = random() < 0.5
    return { from: [h, up ? 42 : 74], to: [h + 100, up ? 74 : 42], order }
  })
}

export const shade = (o, i) => { const f = i / (N - 1), mix = k => o.from[k] + (o.to[k] - o.from[k]) * f; return `hsl(${mix(0) % 360} 78% ${mix(1)}%)` }
const smooth = row => row.every((v, i) => v === i)

export class RainbowRow extends Scene {
  get hint() { return 'Tap two squares to swap them · every ribbon should go smoothly from one end to the other · first with all three' }

  build() {
    this.all = ribbons()
    this.p = PLAYERS.map(() => ({ rows: this.all.map(o => [...o.order]), pick: null }))
  }

  cell(r, i) { return { x: this.W / 2 + (i - (N - 1) / 2) * SIDE, y: 112 + (ROWS - 1 - r) * HIGH } }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl)
    if (!this.live || this.over) return
    const r = me.rows.findIndex((_, k) => Math.abs(this.cell(k, 0).y - l.y) < HIGH / 2), i = Math.round((l.x - this.cell(0, 0).x) / SIDE)
    if (r < 0 || i < 1 || i > N - 2 || smooth(me.rows[r])) return
    sfx('tick')
    buzz(5)
    if (me.pick?.r !== r || me.pick.i === i) return (me.pick = me.pick?.r === r ? null : { r, i })
    const row = me.rows[r];
    [row[i], row[me.pick.i]] = [row[me.pick.i], row[i]]
    me.pick = null
    if (!smooth(row)) return
    sfx('pop')
    if (me.rows.every(smooth)) {
      sfx('cheer')
      this.finish(pl)
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), t = this.sp(this.W / 2, 34, pl), done = p => p.rows.filter(smooth).length
      me.rows.forEach((row, r) => {
        const m = this.sp(this.W / 2, this.cell(r, 0).y, pl)
        box(ctx, m.x - (N * SIDE) / 2 - 6, m.y - 36, N * SIDE + 12, 72, smooth(row) ? C.yellow : C.white, { stroke: C.ink, line: 4, r: 14 })
        row.forEach((v, i) => {
          const q = this.cell(r, i), on = me.pick?.r === r && me.pick.i === i, p = this.sp(q.x, q.y + (on ? 10 : 0), pl), fixed = i === 0 || i === N - 1
          box(ctx, p.x - SIDE / 2 + 1, p.y - 29, SIDE - 2, 58, this.live || this.over ? shade(this.all[r], v) : '#C9C4D6', { r: 7, ...(on ? { stroke: C.ink, line: 5 } : {}) })
          if (fixed) label(ctx, '•', p.x, p.y, 20, { angle: a, outline: null, fill: C.ink })
        })
      })
      label(ctx, `${done(me)} of ${ROWS} smooth · them ${done(this.p[1 - pl])}`, t.x, t.y, 18, { angle: a })
    }
  }
}
