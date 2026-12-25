// Kaooa (rules in rules/kaooa.js): seven crows against a vulture on a five-pointed star.

import { C, PLAYER_COLOR, blob, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/kaooa.js'

const { SPOTS, LINES, CROWS, MEALS } = rules

export class Kaooa extends TurnBoard {
  get rules() { return rules }
  get count() { return SPOTS.length }
  get hint() { return 'Crows: drop all seven, then step along the lines and trap the vulture · vulture: step, or jump a crow to take it · four crows wins' }

  setup() {
    this.R = Math.min(this.W / 2 - 40, this.field.h / 2 - 150)
    this.r = Math.min(26, this.R * 0.16)
  }

  spot(i) { return { x: this.w / 2 + SPOTS[i].x * this.R, y: this.midY + SPOTS[i].y * this.R } }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    for (const l of LINES) {
      const a = this.spot(l[0]), b = this.spot(l[3])
      seg(ctx, a.x, a.y, b.x, b.y, C.ink, 9)
      seg(ctx, a.x, a.y, b.x, b.y, '#F2D9AE', 5)
    }
    for (let i = 0; i < SPOTS.length; i++) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, this.r * 0.5, '#C98A4A', 3)
    }
  }

  piece(ctx, x, y, v, i) {
    // Birds: wings that beat now and then, a tuft or a ruff, and a beak over the blob's mouth.
    const crow = v === this.s.crows, r = this.r * (crow ? 0.85 : 1.15), beat = Math.max(0, Math.sin(this.time * 1.3 + i * 2)) ** 8 * Math.sin(this.time * 22) * 0.35
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v))
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    for (const e of [-1, 1]) {
      ctx.save()
      ctx.scale(e, 1)
      ctx.rotate(beat)
      ctx.beginPath()
      ctx.moveTo(r * 0.5, -r * 0.4)
      for (const [u, w] of [[1.75, -0.65], [1.6, -0.1], [1.4, 0.3], [1.05, 0.65], [0.5, 0.6]]) ctx.lineTo(r * u, r * w)
      ctx.closePath()
      ctx.fillStyle = crow ? '#3B3654' : '#7A4A2A'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()
    }
    if (crow) for (const u of [-0.25, 0, 0.25]) seg(ctx, 0, -r * 0.8, u * r, -r * 1.35, C.ink, 3.5)
    else for (let k = 0; k < 9; k++) { const w = Math.PI * (0.08 + k * 0.105); disc(ctx, Math.cos(w) * r * 0.95, Math.sin(w) * r * 0.95, r * 0.26, '#FFF6E4', 2.5, false) }
    ctx.restore()
    blob(ctx, x, y, r, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v))
    ctx.beginPath()
    ctx.moveTo(-r * 0.24, r * 0.16)
    ctx.lineTo(r * 0.24, r * 0.16)
    ctx.quadraticCurveTo(r * 0.2, r * 0.6, crow ? 0 : -r * 0.12, r * (crow ? 0.62 : 0.8))
    ctx.closePath()
    ctx.fillStyle = '#FF9F3A'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()
  }

  played(m) {
    if (m.over === undefined) return
    const p = this.spot(m.over)
    this.puff(p.x, p.y, C.white, 14, 8)
  }

  turnText() {
    const s = this.s
    if (s.turn === s.crows && s.dropped < CROWS) return 'Drop a crow'
    if (s.turn !== s.crows && s.board.indexOf(1 - s.crows) < 0) return 'Drop the vulture'
    return super.turnText()
  }

  status(pl) {
    const s = this.s
    return pl === s.crows ? `Crows · ${CROWS - s.dropped} to drop · ${s.eaten} lost` : `Vulture · ${s.eaten} of ${MEALS} crows taken`
  }
}
