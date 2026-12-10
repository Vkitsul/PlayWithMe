// Patolli (rules in rules/patolli.js): throw five beans, race three stones round the cross; land on a sun to go again.

import { buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/patolli.js'

const { TRACK, STONES, SUNS, HOME, DONE, COUNT, START } = rules

/** The cross: 36 squares round a plus shape, as (column, row) on a 7 by 7 grid going clockwise from the bottom. */
const PATH = (() => {
  const out = [], walk = (c, r, dc, dr, n) => { for (let k = 0; k < n; k++) out.push([c + dc * k, r + dr * k]) }
  walk(4, 6, 0, -1, 2); walk(4, 4, 1, 0, 2); walk(6, 4, 0, -1, 2); walk(6, 2, -1, 0, 2); walk(4, 2, 0, -1, 2)
  walk(4, 0, -1, 0, 2); walk(2, 0, 0, 1, 2); walk(2, 2, -1, 0, 2); walk(0, 2, 0, 1, 2); walk(0, 4, 1, 0, 2)
  walk(2, 4, 0, 1, 2); walk(2, 6, 1, 0, 2)
  return out
})()

export class Patolli extends TurnBoard {
  get rules() { return rules }
  get count() { return COUNT }
  get oneTap() { return true }
  get hint() { return 'Tap to throw the beans, then tap a stone · land on theirs to send it home · suns throw again' }

  setup() {
    this.cell = Math.min((this.W - 40) / 7, (this.field.h - 300) / 7, 52)
    this.r = this.cell * 0.36
    this.beans = []
  }

  spot(i) {
    if (i < TRACK) {
      // PATH has 24 cells; spread the 36 squares along it evenly.
      const f = (i / TRACK) * PATH.length, a = PATH[Math.floor(f) % PATH.length], b = PATH[(Math.floor(f) + 1) % PATH.length], t = f % 1
      return { x: this.w / 2 + (a[0] + (b[0] - a[0]) * t - 3) * this.cell, y: this.midY + (a[1] + (b[1] - a[1]) * t - 3) * this.cell }
    }
    const done = i >= DONE, k = (i - (done ? DONE : HOME)) % STONES, pl = Math.floor((i - (done ? DONE : HOME)) / STONES)
    const p = this.sp(this.W / 2 + (k - 1) * this.cell * 0.9 + (done ? this.W * 0.3 : -this.W * 0.3) * (pl ? -1 : 1), 120, pl)
    return p
  }

  drawStatic(ctx) {
    this.ground(ctx, 'jungle')
    for (let i = 0; i < TRACK; i++) {
      const p = this.spot(i), sun = SUNS.includes(i), start = START.indexOf(i)
      disc(ctx, p.x, p.y, this.r * 1.15, start >= 0 ? PLAYER_COLOR[start] : sun ? C.yellow : '#F2D9AE', 3)
      if (sun) label(ctx, '☀', p.x, p.y, this.r, { fill: C.orange, outline: null })
    }
    for (let i = HOME; i < COUNT; i++) {
      const p = this.spot(i)
      disc(ctx, p.x, p.y, this.r * 1.1, i >= DONE ? 'rgba(255,214,74,0.5)' : 'rgba(255,255,255,0.35)', 2)
    }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.walk || this.s.roll) return super.touchDown(id, x, y, pl)
    const roll = rules.throwBeans()
    this.beans = [0, 1, 2, 3, 4].map(k => k < (roll === 10 ? 5 : roll)).sort(() => Math.random() - 0.5)
    this.s = { ...this.s, roll }
    sfx('roll')
    buzz(8)
    this.pop(roll ? String(roll) : '0', { players: [this.s.turn], size: 40, color: C.yellow, hold: 0.25, at: { x: this.W / 2, y: 190 } })
    if (!rules.moves(this.s).length) this.after(0.9, () => {
      this.pop('No move', { players: [this.s.turn], size: 26, color: C.white, hold: 0.2, at: { x: this.W / 2, y: 190 } })
      this.s = rules.pass(this.s)
    })
  }

  draw(ctx) {
    super.draw(ctx)
    if (!this.beans.length || this.over) return
    const pl = this.s.turn
    this.beans.forEach((up, k) => {
      const p = this.sp(this.W / 2 + (k - 2) * 26, 160, pl)
      box(ctx, p.x - 9, p.y - 6, 18, 12, '#F7E3BC', { stroke: C.ink, line: 2, r: 6 })
      if (up) disc(ctx, p.x, p.y, 3, C.ink, 0)
    })
  }

  turnText() { return this.s.roll ? `Move ${this.s.roll}` : 'Tap to throw' }
  status(pl) { return `${this.s.pos[pl].filter(p => p >= TRACK).length} of ${STONES} home` }
}
