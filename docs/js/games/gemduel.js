// Gem Duel (rules in rules/gemduel.js): swap two gems to line up three; every gem cleared is yours. Eight turns each.

import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/gemduel.js'

const { COLS, ROWS } = rules, GEMS = ['#FF5A6B', '#FFD64A', '#6CCB5F', '#4FB4FF', '#B98CFF']

export class GemDuel extends TurnBoard {
  get rules() { return rules }
  get count() { return COLS * ROWS }
  get hint() { return 'Tap a gem, then the one next to it to swap · line up three or more · every gem cleared is a point' }

  setup() {
    this.cell = Math.min((this.W - 20) / COLS, (this.field.h - 260) / ROWS, 56)
    this.r = this.cell * 0.4
  }

  /** Row 0 is at the bottom of the screen, so gems fall towards Blue. */
  spot(i) { return { x: this.w / 2 + ((i % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + ((ROWS - 1) / 2 - Math.floor(i / COLS)) * this.cell } }

  drawStatic(ctx) {
    this.ground(ctx, 'candy')
    const k = this.cell, a = this.spot((ROWS - 1) * COLS)
    box(ctx, a.x - k / 2 - 6, a.y - k / 2 - 6, COLS * k + 12, ROWS * k + 12, 'rgba(36,33,59,0.55)', { stroke: C.ink, line: 4, r: 14 })
  }

  piece(ctx, x, y, v) {
    const r = this.r
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(Math.PI / 4)
    box(ctx, -r * 0.8, -r * 0.8, r * 1.6, r * 1.6, GEMS[v], { stroke: C.ink, line: 3, r: r * 0.35 })
    ctx.restore()
    disc(ctx, x - r * 0.25, y - r * 0.3, r * 0.18, 'rgba(255,255,255,0.8)', 0)
  }

  played(m, pl) {
    const got = this.s.last
    if (got) this.pop(`+${got}`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3, at: { x: this.W / 2, y: 130 } })
  }

  turnText() { return this.pick === null ? 'Pick a gem' : 'Swap with a neighbour' }
  status(pl) { return `${this.s.score[pl]} points · ${this.s.left[pl]} turns left` }
}
