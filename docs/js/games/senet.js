// Senet (rules in rules/senet.js): throw the sticks, race your five pieces along the S and off the board.

import { buzz, sfx } from '../engine.js'
import { C, box, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/senet.js'

const { SQUARES, OFF, WATER, REBIRTH } = rules

export class Senet extends TurnBoard {
  get rules() { return rules }
  get count() { return SQUARES + 1 }
  get oneTap() { return true }
  get hint() { return 'Tap to throw, then tap a piece · land on a lone enemy to swap · 1, 4 and 5 throw again' }

  setup() {
    this.cell = Math.min((this.W - 40) / 3.4, (this.field.h - 250) / 11)
    this.r = this.cell * 0.36
    this.sticks = [true, false, true, false]
  }

  /** Square k: up the left column, down the middle, up the right; off the board above the right column. */
  spot(k) {
    if (k === OFF) return { x: this.w / 2 + this.cell * 1.1, y: this.midY - this.cell * 5.6 }
    const col = Math.floor(k / 10), row = col === 1 ? 9 - (k % 10) : k % 10
    return { x: this.w / 2 + (col - 1) * this.cell * 1.1, y: this.midY + (4.5 - row) * this.cell }
  }

  drawStatic(ctx) {
    this.ground(ctx, 'desert')
    const k = this.cell
    box(ctx, this.w / 2 - k * 1.75, this.midY - k * 5.2, k * 3.5, k * 10.4, '#C98B4F', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < SQUARES; i++) {
      const p = this.spot(i)
      box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, i === WATER ? '#7CC4F0' : i === REBIRTH || i === 25 ? '#F2D27A' : '#EBCB97', { stroke: 'rgba(36,33,59,0.35)', line: 2, r: 6 })
      const mark = { [REBIRTH]: '☥', 25: '✦', [WATER]: '≈', 27: 'III', 28: 'II', 29: 'I' }[i]
      if (mark) label(ctx, mark, p.x, p.y, k * 0.36, { fill: 'rgba(36,33,59,0.45)', outline: null })
    }
    const off = this.spot(OFF)
    label(ctx, '⬆', off.x, off.y, k * 0.6, { fill: C.white })
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.walk || this.s.roll) return super.touchDown(id, x, y, pl)
    const roll = rules.throwSticks(), light = roll === 5 ? 0 : roll
    this.sticks = [0, 1, 2, 3].map(k => k < light).sort(() => Math.random() - 0.5)
    this.s = { ...this.s, roll }
    sfx('roll')
    buzz(8)
    this.pop(String(roll), { players: [this.s.turn], size: 40, color: C.yellow, hold: 0.25, at: { x: this.W / 2, y: 130 } })
    if (!rules.moves(this.s).length) this.after(0.9, () => {
      this.pop('No move', { players: [this.s.turn], size: 26, color: C.white, hold: 0.2, at: { x: this.W / 2, y: 130 } })
      this.s = rules.pass(this.s)
    })
  }

  draw(ctx) {
    super.draw(ctx)
    // The four throwing sticks, on the side of whoever throws.
    const pl = this.s.turn, a = this.angle(pl)
    this.sticks.forEach((light, k) => {
      const p = this.sp(this.W - 60 + (k - 1.5) * 13, 120, pl)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(a)
      box(ctx, -5, -26, 10, 52, light ? '#FFF6E4' : '#6B4426', { stroke: C.ink, line: 2, r: 4 })
      ctx.restore()
    })
  }

  turnText() { return this.s.roll ? `Move ${this.s.roll}` : 'Tap to throw' }
  status(pl) { return `${this.s.off[pl]} of 5 off the board` }
}
