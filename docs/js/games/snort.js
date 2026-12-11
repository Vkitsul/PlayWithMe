// Snort (rules in rules/snort.js). Tap a field to put one of your animals there; the glowing fields are the ones you
// may use. Never next to one of theirs. No field left on your turn and you lose.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label } from '../draw.js'
import * as rules from '../rules/snort.js'

const { N } = rules

export class Snort extends Scene {
  get countdown() { return false }
  get hint() { return 'Put an animal in a field, never next to one of theirs · no field left and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 260) / N)
  }

  at(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const k = this.cell, s = N * k
    box(ctx, this.w / 2 - s / 2 - 10, this.midY - s / 2 - 10, s + 20, s + 20, '#7A5A3A', { stroke: C.ink, line: 5, r: 16 })
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, (i + Math.floor(i / N)) % 2 ? '#8CC56A' : '#9BD37E', { r: 6 })
    }
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    // The board spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over) return
    const i = [...Array(rules.SIZE).keys()].find(j => { const p = this.at(j); return Math.abs(p.x - x) < this.cell / 2 && Math.abs(p.y - y) < this.cell / 2 })
    if (i === undefined) return
    if (!rules.moves(s).includes(i)) {
      buzz(15)
      return sfx('tick')
    }
    this.s = rules.play(s, i)
    sfx('pop')
    buzz(6)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, k = this.cell, legal = this.over ? [] : rules.moves(s)
    for (const i of legal) {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 6, p.y - k / 2 + 6, k - 12, k - 12, PLAYER_COLOR[s.turn] + '55', { r: 6 })
    }
    s.board.forEach((v, i) => {
      const p = this.at(i)
      if (v === 'rock') return disc(ctx, p.x, p.y, k * 0.33, '#9A9AA8', 3)
      if (v !== null) blob(ctx, p.x, p.y, k * 0.34, PLAYER_COLOR[v], { angle: this.angle(v) })
    })
    for (const pl of PLAYERS) {
      const t = this.sp(this.W / 2, 60, pl), mine = pl === s.turn ? legal.length : rules.moves({ ...s, turn: pl }).length
      label(ctx, `${mine} field${mine === 1 ? '' : 's'} you could use`, t.x, t.y, 16, { angle: this.angle(pl), fill: PLAYER_COLOR[pl] })
    }
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
