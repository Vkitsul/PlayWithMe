// Coin Stairs (rules in rules/coinstairs.js). Tap a step to pick up one coin, again for one more, then tap the step below.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'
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
    for (let i = STEPS; i >= 0; i--) {
      const x = this.x(i) - this.cell / 2, y = this.midY - 125 - i * 11, h = 250 + i * 22
      box(ctx, x, y, this.cell, h, SHADE[i], { stroke: C.ink, line: 4, r: 8 })
      // Each step throws its shadow on the one below; carpet with gold edges runs down the middle.
      box(ctx, x + 4, y + 5, this.cell - 8, 6, 'rgba(255,255,255,0.35)', { r: 3 })
      if (i < STEPS) box(ctx, x + this.cell - 13, y + 5, 11, h - 10, 'rgba(36,33,59,0.18)', { r: 3 })
      if (i) for (const v of [0.16, 0.84]) seg(ctx, x + 6, y + h * v, x + this.cell - 8, y + h * v + 3, 'rgba(110,62,28,0.28)', 2.5)
    }
    const l = this.x(1) - this.cell / 2, full = this.cell * STEPS
    box(ctx, l + 3, this.midY - 92, full - 6, 184, 'rgba(224,54,79,0.55)', { r: 6 })
    for (const s of [-1, 1]) seg(ctx, l + 5, this.midY + s * 84, l + full - 5, this.midY + s * 84, '#F2C14E', 4)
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
    this.fell = { to: i, n: p.n, t: this.time }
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
        // The coins that were moved hop down one step, one after the other, and ring as they settle.
        const f = this.fell, late = f?.to === i && k >= n - f.n ? (this.time - f.t - (k - n + f.n) * 0.07) / 0.3 : 9, u = Math.max(0, Math.min(1, late)), wob = late > 1 && late < 2.2 ? Math.sin(late * 22) * (2.2 - late) * 0.14 : 0
        const x = this.x(i) + (1 - u) * this.cell, y = this.midY + (k - (n - 1) / 2) * gap - Math.sin(u * Math.PI) * 26 - (up ? 6 + Math.sin(this.time * 8 + k) * 2 : 0)
        ctx.save()
        ctx.translate(x, y)
        ctx.scale(1, 1 - Math.abs(wob))
        disc(ctx, 0, 0, 19, up ? PLAYER_COLOR[s.turn] : i ? '#FFC93D' : '#C9CEDB', 4)
        disc(ctx, 0, 0, 12.5, 'rgba(255,255,255,0.3)', 2, false)
        label(ctx, '★', 0, 0, 14, { fill: i || up ? '#A5701B' : '#6B7285', outline: null, angle: this.angle(s.turn) })
        shine(ctx, 0, 0, 19)
        ctx.restore()
      }
      if (p && i === p.from - 1) box(ctx, this.x(i) - this.cell / 2 + 4, this.midY - 121 - i * 11, this.cell - 8, 242 + i * 22, 'rgba(255,255,255,0.35)', { r: 6 })
    })
    this.drawTurnText(ctx, s.turn, 70, p ? `${p.n} up · now tap the ${p.from === 1 ? 'floor' : 'step below'}` : 'Pick up coins from a step')
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
