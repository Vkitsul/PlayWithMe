// Hackenbush (rules in rules/hackenbush.js): snip a stem; whatever loses touch with the ground falls. Snip the last one.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/hackenbush.js'

export class Hackenbush extends TurnBoard {
  get rules() { return rules }
  get count() { return this.s.g.edges.length }
  get slides() { return false }
  get reach() { return 22 }
  get hint() { return 'Tap a stem to snip it · anything cut off from the ground falls · snip the last stem to win' }

  setup() {
    this.r = 13
    this.span = Math.min(this.H - 120, 330)
  }

  node(n) {
    const { x, y, side } = this.s.g.nodes[n]
    return { x: this.field.x + 24 + x * (this.W - 48), y: this.midY + (side ? 1 : -1) * y * this.span }
  }

  spot(i) {
    const [a, b] = this.s.g.edges[i], p = this.node(a), q = this.node(b)
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
  }

  /** A tap anywhere along a stem counts, not just near its middle. */
  near(x, y, ok) {
    let best = null
    this.s.g.edges.forEach(([a, b], i) => {
      if (!ok(i)) return
      const p = this.node(a), q = this.node(b), dx = q.x - p.x, dy = q.y - p.y
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1)))
      const d = Math.hypot(p.x + dx * t - x, p.y + dy * t - y)
      if (d < this.reach && (!best || d < best.d)) best = { i, d }
    })
    return best?.i ?? null
  }

  drawStatic(ctx) {
    this.ground(ctx, 'garden')
    box(ctx, this.field.x + 8, this.midY - 9, this.W - 16, 18, '#8A5A30', { stroke: C.ink, line: 4, r: 9 })
  }

  played(m, pl, before) {
    this.s.alive.forEach((a, k) => {
      if (before.alive[k] && !a) {
        const p = this.spot(k)
        this.puff(p.x, p.y, k === m.to ? '#FFFFFF' : '#8FD46B', 8, 4)
      }
    })
    sfx('pop')
    buzz(10)
  }

  draw(ctx) {
    const g = this.s.g
    g.edges.forEach(([a, b], k) => {
      if (!this.s.alive[k]) return
      const p = this.node(a), q = this.node(b)
      seg(ctx, p.x, p.y, q.x, q.y, C.ink, 11)
      seg(ctx, p.x, p.y, q.x, q.y, '#6CCB5F', 6)
    })
    g.nodes.forEach((n, i) => {
      if (!i || !g.edges.some(([a, b], k) => this.s.alive[k] && (a === i || b === i))) return
      const p = this.node(i), tip = !g.edges.some(([a], k) => this.s.alive[k] && a === i)
      // The end of a plant is a flower.
      if (tip) for (let k = 0; k < 5; k++) disc(ctx, p.x + Math.cos(k * 1.257 + i) * 8, p.y + Math.sin(k * 1.257 + i) * 8, 5.5, ['#FF7FA8', '#FFC93D', '#B98CFF'][i % 3], 2, false)
      circle(ctx, p.x, p.y, tip ? 5.5 : 4.5)
      ctx.fillStyle = tip ? C.white : '#3E8A3A'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    })
    super.draw(ctx)
  }

  turnText() { return 'Snip a stem' }
  status(pl) { return pl === this.s.turn ? `${this.s.alive.filter(a => a).length} stems left` : null }
}
