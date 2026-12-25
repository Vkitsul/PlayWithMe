// Leapfrog (rules in rules/leapfrog.js): jump any frog over another and take it. The last to jump wins.

import { C, box, disc, seg, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/leapfrog.js'

const { N } = rules

export class Leapfrog extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get hint() { return 'Jump any frog over the next one onto an empty square, and take it · whoever makes the last jump wins' }

  setup() {
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 260) / N, 62)
    this.r = this.cell * 0.36
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const k = this.cell, s = N * k + 18
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2 + 8, s, s, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#4FB0D9', { stroke: C.ink, line: 5, r: 18 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      // A lily pad for each, its notch turned another way every time.
      const R = this.r * 1.08, w = i * 2.3
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.arc(p.x, p.y, R, w + 0.28, w + Math.PI * 2 - 0.12)
      ctx.closePath()
      ctx.fillStyle = i % 2 ? '#5DB35F' : '#74C66C'
      ctx.fill()
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3
      ctx.strokeStyle = '#2F7A48'
      ctx.stroke()
      for (let k = 1; k < 6; k++) { const q = w + (k / 6) * Math.PI * 2; seg(ctx, p.x, p.y, p.x + Math.cos(q) * R * 0.7, p.y + Math.sin(q) * R * 0.7, 'rgba(30,100,50,0.35)', 2) }
    }
  }

  piece(ctx, x, y, v, i) {
    // A frog from above, nobody's: each sits its own way round and puffs its cheeks now and then.
    const r = this.r * 0.8, tone = ['#B7DE4C', '#FFC24A', '#FF9F6B'][i % 3], breath = 1 + Math.max(0, Math.sin(this.time * 1.4 + i * 1.9)) ** 6 * 0.12
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((i * 5) % 8 * 0.785)
    for (const e of [-1, 1]) for (const [u, v2, w] of [[0.85, 0.55, 0.5], [0.8, -0.35, 0.9]]) { ctx.beginPath(); ctx.ellipse(e * u * r, v2 * r, r * 0.4, r * 0.2, e * w, 0, Math.PI * 2); ctx.fillStyle = tone; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke() }
    disc(ctx, 0, 0, r * 0.82 * breath, tone, 3, false)
    shine(ctx, 0, 0, r * 0.8)
    for (const e of [-1, 1]) { disc(ctx, e * r * 0.42, -r * 0.62, r * 0.27, C.white, 2.5, false); disc(ctx, e * r * 0.42, -r * 0.68, r * 0.12, C.ink, 0, false) }
    ctx.beginPath()
    ctx.arc(0, -r * 0.3, r * 0.3, 0.3, Math.PI - 0.3)
    ctx.lineWidth = 2.2
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  played(m) {
    const p = this.spot(m.over)
    this.puff(p.x, p.y, '#E9DCC5', 12, 6)
  }

  turnText() { return this.pick === null ? 'Pick a frog' : 'Jump it' }
  status(pl) { return `You took ${this.s.taken[pl]} · ${rules.moves(this.s).length} jumps open` }
}
