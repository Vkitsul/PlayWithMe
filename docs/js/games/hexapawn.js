// Hexapawn (rules in rules/hexapawn.js): three pawns each on a 3 by 3 board. Reach the far row or leave them stuck.

import { C, PLAYER_COLOR, box, chessman } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/hexapawn.js'

const { N } = rules

export class Hexapawn extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get oneTap() { return true }
  get hint() { return 'Pawns step forward, take diagonally forward · reach the far row or leave them no move' }

  setup() {
    this.cell = Math.min((this.W - 60) / N, (this.field.h - 300) / N, 110)
    this.r = this.cell * 0.36
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - 1) * this.cell, y: this.midY + (1 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const k = this.cell, a = this.spot(N * (N - 1))
    box(ctx, a.x - k / 2 - 10, a.y - k / 2 - 10, N * k + 20, N * k + 20, '#7A4A26', { stroke: C.ink, line: 5, r: 16 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i), dark = (Math.floor(i / N) + (i % N)) % 2
      box(ctx, p.x - k / 2 + 3, p.y - k / 2 + 3, k - 6, k - 6, dark ? '#C98B4F' : '#F2D9AE', { r: 8 })
    }
  }

  piece(ctx, x, y, v) {
    const k = this.r / 21
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v))
    ctx.scale(k, k)
    chessman(ctx, 'p', PLAYER_COLOR[v])
    ctx.restore()
  }

  status(pl) { return pl === this.s.turn ? 'Forward, or take on a diagonal' : null }
}
