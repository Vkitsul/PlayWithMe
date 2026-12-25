// Fox & Geese (rules in rules/foxgeese.js): the starting player is the fox, the other leads thirteen geese.

import { C, PLAYER_COLOR, blob, box, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/foxgeese.js'

const { N, onBoard, MEALS } = rules

export class FoxGeese extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Fox: jump geese, take four · geese: step forward or sideways and trap the fox' }

  setup() {
    this.cell = Math.min((this.W - 40) / N, (this.field.h - 270) / N, 62)
    this.r = this.cell * 0.36
  }

  /** Geese start on the side of the player who leads them. */
  spot(i) {
    const flip = this.s.fox === 1 ? -1 : 1
    return { x: this.w / 2 + ((i % N) - 3) * this.cell, y: this.midY + (Math.floor(i / N) - 3) * this.cell * flip }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'meadow')
    const k = this.cell
    box(ctx, this.w / 2 - 3.5 * k, this.midY - 1.5 * k, 7 * k, 3 * k, '#E9D3A6', { stroke: C.ink, line: 4, r: 14 })
    box(ctx, this.w / 2 - 1.5 * k, this.midY - 3.5 * k, 3 * k, 7 * k, '#E9D3A6', { stroke: C.ink, line: 4, r: 14 })
    box(ctx, this.w / 2 - 3.5 * k + 3, this.midY - 1.5 * k + 3, 7 * k - 6, 3 * k - 6, '#E9D3A6', { r: 12 })
    for (let i = 0; i < N * N; i++) {
      if (!onBoard(i)) continue
      const p = this.spot(i)
      for (const j of [i + 1, i + N]) if (onBoard(j) && (j !== i + 1 || j % N)) {
        const q = this.spot(j)
        seg(ctx, p.x, p.y, q.x, q.y, '#A8632F', 4)
      }
    }
    for (let i = 0; i < N * N; i++) if (onBoard(i)) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, 5, '#A8632F', 0)
    }
  }

  piece(ctx, x, y, v, i) {
    const r = this.r, a = this.angle(v), fox = v === this.s.fox, shape = (pts, fill, w = 2.5) => { ctx.beginPath(); for (const [u, k] of pts) ctx.lineTo(u * r, k * r); ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = w; ctx.strokeStyle = C.ink; ctx.stroke() }
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    if (fox) {
      // A brush of a tail, ears, and a scarf in its player's color.
      ctx.save()
      ctx.translate(r * 0.8, r * 0.5)
      ctx.rotate(Math.sin(this.time * 3) * 0.2)
      ctx.beginPath()
      ctx.ellipse(r * 0.55, 0, r * 0.75, r * 0.36, -0.5, 0, Math.PI * 2)
      ctx.fillStyle = '#FF8F3A'
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      disc(ctx, r * 1.05, -r * 0.3, r * 0.24, C.white, 2, false)
      ctx.restore()
      for (const e of [-1, 1]) { shape([[e * 0.25, -0.8], [e * 0.95, -1.5], [e * 1, -0.4]], '#FF8F3A'); shape([[e * 0.5, -0.85], [e * 0.83, -1.2], [e * 0.85, -0.65]], '#5A3420', 0.1) }
      disc(ctx, 0, r * 0.3, r * 1.15, PLAYER_COLOR[v], 2.5, false)
    } else for (const e of [-1, 1]) {
      // Orange feet and white wings.
      seg(ctx, e * r * 0.4, r * 0.8, e * r * 0.6, r * 1.2, '#FF9F3A', 4)
      ctx.beginPath()
      ctx.ellipse(e * r * 0.95, r * 0.1, r * 0.32, r * 0.62, e * -0.35, 0, Math.PI * 2)
      ctx.fillStyle = C.white
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    ctx.restore()
    blob(ctx, x, y, r * (fox ? 1 : 0.92), fox ? '#FF8F3A' : PLAYER_COLOR[v], { angle: a, blink: (this.time + i * 0.37) % 4 > 3.88 })
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    if (fox) { ctx.beginPath(); ctx.ellipse(0, r * 0.5, r * 0.42, r * 0.28, 0, 0, Math.PI * 2); ctx.fillStyle = C.white; ctx.fill(); disc(ctx, 0, r * 0.3, r * 0.15, C.ink, 0, false) }
    else { ctx.beginPath(); ctx.ellipse(0, r * 0.32, r * 0.36, r * 0.2, 0, 0, Math.PI * 2); ctx.fillStyle = '#FF9F3A'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.ink; ctx.stroke(); seg(ctx, -r * 0.26, r * 0.32, r * 0.26, r * 0.32, C.ink, 1.6) }
    ctx.restore()
  }

  played(m) {
    if (m.over === undefined) return
    const p = this.spot(m.over)
    this.puff(p.x, p.y, C.white, 14, 8)
  }

  status(pl) { return pl === this.s.fox ? `Fox · ${this.s.eaten} of ${MEALS} geese taken` : 'Geese · never step back' }
}
