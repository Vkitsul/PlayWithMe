// Toads & Frogs (rules in rules/toads.js): Blue's toads climb, Red's frogs come down. Step ahead or hop over one
// enemy. Whoever cannot move loses.

import { C, PLAYER_COLOR, blob, disc, seg } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/toads.js'

const { N } = rules

export class ToadsAndFrogs extends TurnBoard {
  get rules() { return rules }
  get count() { return N }
  get oneTap() { return true }
  get hint() { return 'Tap a piece to step ahead or hop over one enemy · leave them no move' }

  setup() {
    this.g = Math.min(62, (this.field.h - 230) / N)
    this.r = this.g * 0.5
  }

  /** Pads zigzag across the pond; the one numbered 0 is at the bottom. */
  spot(i) { return { x: this.w / 2 + (i % 2 ? 1 : -1) * this.g * 0.62, y: this.midY + ((N - 1) / 2 - i) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'lake')
    for (let i = 0; i < N; i++) {
      const p = this.spot(i)
      // A lily pad with its notch and veins, a ripple round it, here and there a flower.
      const R = this.g * 0.66, t = i * 1.9
      ctx.beginPath()
      ctx.ellipse(p.x, p.y + 3, R * 1.18, R * 1.12, 0, 0, Math.PI * 2)
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(p.x, p.y)
      ctx.arc(p.x, p.y, R, t + 0.28, t + Math.PI * 2 - 0.1)
      ctx.closePath()
      ctx.lineJoin = 'round'
      ctx.fillStyle = i % 2 ? '#5DB35F' : '#74C66C'
      ctx.fill()
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
      for (let k = 1; k < 7; k++) { const a = t + 0.1 + (k / 7) * Math.PI * 2; seg(ctx, p.x, p.y, p.x + Math.cos(a) * R * 0.78, p.y + Math.sin(a) * R * 0.78, 'rgba(30,100,50,0.35)', 2) }
      if (i % 4 === 1) { const x = p.x + this.g * 0.95, y = p.y - 6; for (let k = 0; k < 6; k++) disc(ctx, x + Math.cos(k * 1.05) * 6, y + Math.sin(k * 1.05) * 6, 5, '#FFC2DC', 2, false); disc(ctx, x, y, 4, C.yellow, 2, false) }
    }
  }

  /** A frog or a toad: feet out to the sides and eyes on top of the head. */
  piece(ctx, x, y, v, i) {
    const r = this.r, a = this.angle(v), stuck = !this.over && !this.walk && this.s.turn === v && !rules.moves(this.s).some(m => m.from === i)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(e * r * 0.85, r * 0.62, r * 0.42, r * 0.24, e * 0.5, 0, Math.PI * 2); ctx.fillStyle = PLAYER_COLOR[v]; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke(); disc(ctx, e * r * 0.5, -r * 0.72, r * 0.34, PLAYER_COLOR[v], 3, false) }
    ctx.restore()
    blob(ctx, x, y, r * 0.86, PLAYER_COLOR[v], { angle: a, mood: stuck ? 'sad' : 'happy', blink: (this.time + i * 0.37) % 4 > 3.88 })
  }

  status(pl) {
    const n = rules.moves({ ...this.s, turn: pl }).length
    return `${n} ${n === 1 ? 'piece' : 'pieces'} can move`
  }
}
