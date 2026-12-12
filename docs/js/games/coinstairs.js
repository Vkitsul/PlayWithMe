// Coin Stairs (rules in rules/coinstairs.js). Tap a step to pick up one coin, again for one more, then tap the step below.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc } from '../draw.js'
import * as rules from '../rules/coinstairs.js'

const { STEPS } = rules
const SHADE = ['#8A8FA3', '#E8D3A8', '#E2BE86', '#D9A968', '#CB9350', '#B97E3C']

export class CoinStairs extends Scene {
  get countdown() { return false }
  get hint() { return 'Move any number of coins one step down · whoever makes the last move wins' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.pick = null
    this.cell = (this.field.w - 10) / (STEPS + 1)
  }

  x(i) { return this.w / 2 + (i - STEPS / 2) * this.cell }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    // The higher the step, the taller: both players see the stairs from the side.
    for (let i = STEPS; i >= 0; i--) box(ctx, this.x(i) - this.cell / 2, this.midY - 125 - i * 11, this.cell, 250 + i * 22, SHADE[i], { stroke: C.ink, line: 4, r: 8 })
  }

  touchDown(id, x, y) {
    // The stairs span both halves, so a tap anywhere on them counts for the player to move.
    if (!this.live || this.over || Math.abs(y - this.midY) > 190) return
    const i = [...Array(STEPS + 1).keys()].find(i => Math.abs(this.x(i) - x) < this.cell / 2), p = this.pick, s = this.s
    if (i === undefined) return
    if (!p || i !== p.from - 1) {
      if (!i || !s.coins[i]) return
      this.pick = { from: i, n: p?.from === i ? (p.n % s.coins[i]) + 1 : 1 }
      return sfx('tick')
    }
    this.s = rules.play(s, p)
    this.pick = null
    sfx('tap')
    buzz(7)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, p = this.pick
    s.coins.forEach((n, i) => {
      for (let k = 0; k < n; k++) {
        const up = p?.from === i && k < p.n, gap = Math.min(40, 230 / n)
        disc(ctx, this.x(i), this.midY + (k - (n - 1) / 2) * gap, 19, up ? PLAYER_COLOR[s.turn] : i ? '#FFC93D' : '#C9CEDB', 4)
      }
      if (p && i === p.from - 1) box(ctx, this.x(i) - this.cell / 2 + 4, this.midY - 121 - i * 11, this.cell - 8, 242 + i * 22, 'rgba(255,255,255,0.35)', { r: 6 })
    })
    this.drawTurnText(ctx, s.turn, 70, p ? `${p.n} up · now tap the ${p.from === 1 ? 'floor' : 'step below'}` : 'Pick up coins from a step')
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
