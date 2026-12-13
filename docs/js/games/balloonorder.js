// Balloon Sums: every balloon carries a little sum. Pop them from the smallest answer to the biggest. A wrong one stops you for a
// moment. The same balloons for both; first through three skies.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, circle, disc, label, seg } from '../draw.js'

export const SKIES = 3, EACH = 6
const FREEZE = 1.5, COLORS = ['#FF8FA3', '#FFC24B', '#7FD6A2', '#7DB8FF', '#C39BF5', '#FFA46B']

/** A sum that comes to v. */
export function sumFor(v, random = Math.random) {
  const pick = (a, b) => a + Math.floor(random() * (b - a + 1)), kind = pick(0, 3), by = [2, 3, 4, 5].filter(k => v % k === 0 && v / k > 1 && v / k < 11)
  if (kind === 0 && v > 2) { const a = pick(1, v - 1); return `${a} + ${v - a}` }
  if (kind === 1 && by.length) { const a = by[pick(0, by.length - 1)]; return `${a} × ${v / a}` }
  if (kind === 2) { const a = pick(2, 5); return `${v * a} ÷ ${a}` }
  const a = pick(2, 9)
  return `${v + a} − ${a}`
}

/** Six different answers with their sums, in any order. */
export function sky(random = Math.random) {
  const set = new Set()
  while (set.size < EACH) set.add(2 + Math.floor(random() * 23))
  return [...set].map(v => ({ v, text: sumFor(v, random) }))
}

export class BalloonOrder extends Scene {
  get hint() { return 'Work out the sums and pop the smallest first, then up and up · a wrong one stops you · first through three skies' }

  build() {
    this.all = Array.from({ length: SKIES }, () => sky())
    this.p = PLAYERS.map(() => ({ k: 0, gone: new Set(), stop: -9 }))
  }

  at(i) { return { x: this.W / 2 + ((i % 3) - 1) * 118 + Math.sin(this.time * 1.1 + i * 2) * 5, y: 132 + (i < 3 ? 142 : 0) + Math.sin(this.time * 1.6 + i) * 6 } }

  drawStatic(ctx) { this.ground(ctx, 'sky') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), all = this.all[me.k]
    if (!this.live || this.over || this.time < me.stop) return
    const i = all.findIndex((_, j) => !me.gone.has(j) && Math.hypot(this.at(j).x - l.x, this.at(j).y - l.y) < 56)
    if (i < 0) return
    if (all.some((o, j) => !me.gone.has(j) && o.v < all[i].v)) {
      me.stop = this.time + FREEZE
      sfx('splat')
      return buzz(30)
    }
    const p = this.sp(this.at(i).x, this.at(i).y, pl)
    me.gone.add(i)
    this.puff(p.x, p.y, COLORS[i])
    sfx('pop')
    buzz(8)
    if (me.gone.size < EACH) return
    if (me.k === SKIES - 1) return (sfx('cheer'), this.finish(pl))
    Object.assign(me, { k: me.k + 1, gone: new Set() })
    this.pop('Next sky!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), stop = this.time < me.stop && !this.over, t = this.sp(this.W / 2, 32, pl)
      this.all[me.k].forEach((o, i) => {
        if (me.gone.has(i)) return
        const q = this.at(i), p = this.sp(q.x, q.y, pl), s = this.sp(q.x + Math.sin(this.time * 2 + i) * 5, q.y - 74, pl), e = this.sp(q.x, q.y - 46, pl), g = this.sp(q.x - 18, q.y + 22, pl)
        seg(ctx, e.x, e.y, s.x, s.y, C.ink, 3)
        disc(ctx, e.x, e.y, 7, COLORS[i], 4, false)
        disc(ctx, p.x, p.y, 49, stop ? '#B9B4C6' : COLORS[i], 5)
        circle(ctx, g.x, g.y, 9)
        ctx.fillStyle = 'rgba(255,255,255,0.55)'
        ctx.fill()
        if (this.live || this.over) label(ctx, o.text, p.x, p.y, 23, { angle: a })
      })
      label(ctx, stop ? 'There is a smaller one!' : `Sky ${me.k + 1} of ${SKIES} · smallest first · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 17, { angle: a, fill: stop ? C.yellow : C.white })
    }
  }
}
