// Long Scarf: the scarf repeats the same stripes over and over. Work out the pattern from what is already knitted and tap
// the wool for the next stripe. A wrong stripe has to be unravelled, with two good ones. The same scarves for both. First
// through four.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const LENGTHS = [3, 4, 5, 6], KNIT = 10, SEEN = 10, FREEZE = 0.8
const WOOL = ['#F0465A', '#FFC93D', '#4E8DFF', '#4DBB5F'], LOW = 152, STRIPE = 23

// Ten stripes in sight are just enough: with fewer, a pattern of six could be taken for one of five.
/** A pattern of n stripes: neighbours differ, round the corner too, and it is not itself a shorter pattern repeated. */
export function pattern(n, random = Math.random) {
  for (;;) {
    const p = Array.from({ length: n }, () => Math.floor(random() * 4)), turns = k => p.every((c, i) => c === p[(i + k) % n])
    if (p.every((c, i) => c !== p[(i + 1) % n]) && ![...Array(n - 1).keys()].some(k => turns(k + 1))) return p
  }
}

export class LongScarf extends Scene {
  get hint() { return 'Which wool comes next in the pattern? · first through four scarves' }

  build() {
    this.scarves = LENGTHS.map(n => pattern(n))
    this.p = PLAYERS.map(() => ({ k: 0, n: 0, frozen: -9 }))
  }

  /** Two whole patterns are knitted to begin with. */
  stripe(k, i) { const p = this.scarves[k]; return p[((i % p.length) + p.length) % p.length] }

  x(i) { return this.W / 2 + (i - 1.5) * 84 }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), i = [0, 1, 2, 3].find(i => Math.hypot(this.x(i) - l.x, 78 - l.y) < 42)
    if (!this.live || this.over || i === undefined || this.time - me.frozen < FREEZE) return
    if (i !== this.stripe(me.k, me.n)) {
      me.n = Math.max(0, me.n - 2)
      me.frozen = this.time
      sfx('splat')
      return buzz(25)
    }
    sfx(`note${i}`)
    buzz(5)
    if (++me.n < KNIT) return
    if (me.k === LENGTHS.length - 1) return this.finish(pl)
    me.k++
    me.n = 0
    sfx('cheer')
    this.pop('Cosy!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.2 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), wrong = this.time - me.frozen < FREEZE
      if (this.live || this.over) for (let s = SEEN - 1; s >= 0; s--) {
        const p = this.sp(this.W / 2, LOW + s * STRIPE + STRIPE / 2, pl)
        box(ctx, p.x - 62, p.y - STRIPE / 2, 124, STRIPE, WOOL[this.stripe(me.k, me.n - 1 - s)], { stroke: C.ink, line: 4, r: 5 })
      }
      const l = this.sp(this.W / 2 - 92, LOW - 5, pl), r = this.sp(this.W / 2 + 92, LOW - 5, pl)
      for (const [col, w] of [[C.ink, 11], ['#E8D3A8', 5]]) seg(ctx, l.x, l.y, r.x, r.y, col, w)
      WOOL.forEach((col, i) => {
        const p = this.sp(this.x(i), 78, pl)
        disc(ctx, p.x, p.y, 33, wrong ? '#A7A3B8' : col, 4)
        ctx.lineWidth = 2.5
        ctx.strokeStyle = 'rgba(36,33,59,0.35)'
        for (const q of [11, 20]) { ctx.beginPath(); ctx.arc(p.x - 6, p.y + 4, q, -1.2, 1.4); ctx.stroke() }
      })
      const t = this.sp(this.W / 2, 24, pl), them = this.p[1 - pl]
      label(ctx, `Scarf ${me.k + 1} of ${LENGTHS.length} · stripe ${me.n} of ${KNIT} · them ${them.k + 1}`, t.x, t.y, 16, { angle: a })
    }
  }
}
