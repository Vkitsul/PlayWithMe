// Peg Duel (rules in rules/pegduel.js). Tap a peg, then the hole it should jump to.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc } from '../draw.js'
import * as rules from '../rules/pegduel.js'

const { N } = rules

export class PegDuel extends Scene {
  get countdown() { return false }
  get hint() { return 'Jump a peg over its neighbour and take it · no jump left and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.pick = null
    this.cell = Math.min((this.W - 24) / N, (this.field.h - 300) / N)
  }

  at(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    disc(ctx, this.w / 2, this.midY, (N * this.cell) / 2 + 4, '#B9794A', 6, false)
    for (let i = 0; i < N * N; i++) if (rules.on(i)) disc(ctx, this.at(i).x, this.at(i).y, this.cell * 0.24, '#7A4B2A', 0, false)
  }

  touchDown(id, x, y) {
    // The board spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over) return
    const i = [...Array(N * N).keys()].find(j => rules.on(j) && Math.abs(this.at(j).x - x) < this.cell / 2 && Math.abs(this.at(j).y - y) < this.cell / 2)
    if (i === undefined) return
    const all = rules.moves(this.s), jump = all.find(m => m.from === this.pick && m.to === i)
    if (!jump) {
      this.pick = this.pick !== i && all.some(m => m.from === i) ? i : null
      return sfx('tick')
    }
    this.s = rules.play(this.s, jump)
    this.pick = null
    const p = this.at(jump.over)
    this.puff(p.x, p.y, C.cream, 10, 6)
    sfx('pop')
    buzz(8)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, all = rules.moves(s), k = this.cell
    s.pegs.forEach((peg, i) => {
      const p = this.at(i)
      if (peg) disc(ctx, p.x, p.y, k * 0.34, i === this.pick ? PLAYER_COLOR[s.turn] : all.some(m => m.from === i) ? C.yellow : '#E8D3A8', 4)
      else if (all.some(m => m.from === this.pick && m.to === i)) disc(ctx, p.x, p.y, k * 0.26, PLAYER_COLOR[s.turn], 3, false)
    })
    this.drawTurnText(ctx, s.turn, 60, `${all.length} jump${all.length === 1 ? '' : 's'} on the board`)
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
