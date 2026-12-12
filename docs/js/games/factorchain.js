// Factor Chain (rules in rules/factorchain.js). Tap a number that divides the last one taken, or that the last one
// divides; the numbers you may take glow and turn to face whoever is to move.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import * as rules from '../rules/factorchain.js'

const COLS = 5, ROWS = rules.N / COLS

export class FactorChain extends Scene {
  get countdown() { return false }
  get hint() { return 'Take a factor or a multiple of the last number · nothing left to take and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.taken = {}
    this.cell = Math.min((this.W - 30) / COLS, (this.field.h - 300) / ROWS)
  }

  at(n) { return { x: this.w / 2 + (((n - 1) % COLS) - (COLS - 1) / 2) * this.cell, y: this.midY + (Math.floor((n - 1) / COLS) - (ROWS - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const w = COLS * this.cell + 20, h = ROWS * this.cell + 20
    box(ctx, this.w / 2 - w / 2, this.midY - h / 2, w, h, '#2F6E5A', { stroke: C.ink, line: 5, r: 18 })
  }

  touchDown(id, x, y) {
    // The board spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over) return
    const n = this.s.left.find(n => { const p = this.at(n); return Math.hypot(p.x - x, p.y - y) < this.cell / 2 })
    if (!n) return
    if (!rules.moves(this.s).includes(n)) {
      buzz(15)
      return sfx('tick')
    }
    this.taken[n] = this.s.turn
    this.s = rules.play(this.s, n)
    sfx('pop')
    buzz(6)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, legal = this.over ? [] : rules.moves(s), r = this.cell * 0.4, a = this.angle(s.turn)
    for (let n = 1; n <= rules.N; n++) {
      const p = this.at(n), by = this.taken[n]
      if (n === s.last) disc(ctx, p.x, p.y, r + 5, C.yellow, 3, false)
      if (by !== undefined) ctx.globalAlpha = n === s.last ? 1 : 0.3
      disc(ctx, p.x, p.y, r, by !== undefined ? PLAYER_COLOR[by] : legal.includes(n) ? C.cream : '#A9C7B8', 3, false)
      label(ctx, `${n}`, p.x, p.y, 20, { angle: a })
      ctx.globalAlpha = 1
    }
    this.drawTurnText(ctx, s.turn, 60, s.last === null ? 'Start with an even number' : `A factor or multiple of ${s.last}`)
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
