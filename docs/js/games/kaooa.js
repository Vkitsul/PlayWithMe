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
    if (v === this.s.crows) return blob(ctx, x, y, this.r * 0.85, PLAYER_COLOR[v], { angle: this.angle(v), blink: (this.time + i * 0.37) % 4 > 3.88 })
    // The vulture: big, with a hooked orange beak.
    blob(ctx, x, y, this.r * 1.15, PLAYER_COLOR[v], { angle: this.angle(v), mood: 'happy' })
    const up = v ? -1 : 1
    disc(ctx, x, y + up * this.r * 0.55, this.r * 0.3, '#FF8F3A', 2.5)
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
