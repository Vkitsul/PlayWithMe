// Jeson Mor (rules in rules/jesonmor.js): knights only. Land on the star, then leave it, to win.

import { C, PLAYER_COLOR, box, disc, horse, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/jesonmor.js'

const { N, MID } = rules

export class JesonMor extends TurnBoard {
  get rules() { return rules }
  get count() { return N * N }
  get reach() { return this.cell * 0.6 }
  get hint() { return 'Knights jump in an L and capture by landing · reach the star, then leave it' }

  setup() {
    this.cell = Math.min((this.W - 16) / N, (this.field.h - 240) / N)
    this.r = this.cell * 0.4
  }

  spot(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + ((N - 1) / 2 - Math.floor(i / N)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'western')
    const k = this.cell, a = this.spot((N - 1) * N)
    box(ctx, a.x - k / 2 - 9, a.y - k / 2 - 9, N * k + 18, N * k + 18, '#7A4A2A', { stroke: C.ink, line: 5, r: 12 })
    for (let i = 0; i < N * N; i++) {
      const p = this.spot(i)
      ctx.fillStyle = (Math.floor(i / N) + (i % N)) % 2 ? '#F2D7A6' : '#D9AE72'
      ctx.fillRect(p.x - k / 2, p.y - k / 2, k, k)
    }
    const m = this.spot(MID)
    label(ctx, '★', m.x, m.y, k * 0.9, { fill: C.yellow })
  }

  /** Real knights, turned to their player; the rivals look at each other. */
  piece(ctx, x, y, v, i) {
    disc(ctx, x + 1.5, y + this.r * 0.45, this.r * 0.8, 'rgba(60,30,10,0.35)', 0, false)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(v))
    ctx.scale((i % N < N / 2 ? 1 : -1) * this.r / 23, this.r / 23)
    horse(ctx, PLAYER_COLOR[v])
    ctx.restore()
  }

  status(pl) { return `${this.s.board.filter(v => v === pl).length} knights` }
}
