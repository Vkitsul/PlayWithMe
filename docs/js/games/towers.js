// Tower Race: both players get the same tower of discs on the left peg. Move it to the right peg one disc at a
// time, never a bigger disc on a smaller one. Tap a peg to lift its top disc, tap another to drop it. First done wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'

export const DISCS = 4
const COLORS = ['#FF8F3A', '#FFC93D', '#6CCB5F', '#4FB4FF', '#B98CFF']

/** Whether disc `d` (bigger number = bigger disc) may go on `peg`. */
export const fits = (peg, d) => !peg.length || peg[peg.length - 1] > d
export const done = pegs => pegs[2].length === DISCS

export class TowerRace extends Scene {
  get hint() { return 'Tap a peg to lift its top disc, tap another to drop it · no big disc on a small one' }

  build() {
    this.pegs = PLAYERS.map(() => [Array.from({ length: DISCS }, (_, i) => DISCS - 1 - i), [], []])
    this.held = [null, null]
    this.moves = [0, 0]
    this.gap = Math.min(120, this.W / 3.2)
    this.base = this.H * 0.3
    this.dh = Math.min(26, this.H * 0.07)
  }

  pegX(k) { return this.W / 2 + (k - 1) * this.gap }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const p = this.lp(x, y, pl), k = Math.max(0, Math.min(2, Math.round((p.x - this.W / 2) / this.gap) + 1)), pegs = this.pegs[pl]
    if (this.held[pl] === null) {
      if (!pegs[k].length) return
      this.held[pl] = { d: pegs[k].pop(), from: k }
      sfx('tick')
      buzz(5)
      return
    }
    const h = this.held[pl]
    if (!fits(pegs[k], h.d)) {
      buzz(20)
      sfx('thud')
      return this.pop('Too big!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.1, at: { x: this.W / 2, y: this.H * 0.75 } })
    }
    pegs[k].push(h.d)
    this.held[pl] = null
    if (k !== h.from) this.moves[pl]++
    sfx('tap')
    buzz(8)
    if (done(pegs)) {
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[pl], C.white, C.yellow], 30)
      this.finish(pl)
    }
  }

  disc(ctx, pl, d, lx, ly, a) {
    const w = 34 + d * 20, p = this.sp(lx, ly, pl)
    box(ctx, p.x - w / 2, p.y - this.dh / 2, w, this.dh - 2, COLORS[d], { stroke: C.ink, line: 3, r: this.dh / 2 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), pegs = this.pegs[pl]
      const fl = this.sp(this.W / 2, this.base - 8, pl)
      box(ctx, fl.x - this.gap * 1.5, fl.y - 7, this.gap * 3, 14, '#8A5A30', { stroke: C.ink, line: 3, r: 7 })
      for (let k = 0; k < 3; k++) {
        const top = this.sp(this.pegX(k), this.base + this.dh * (DISCS + 1.2), pl), bot = this.sp(this.pegX(k), this.base, pl)
        box(ctx, top.x - 5, Math.min(top.y, bot.y), 10, Math.abs(bot.y - top.y), '#B5794A', { stroke: C.ink, line: 2, r: 5 })
        pegs[k].forEach((d, i) => this.disc(ctx, pl, d, this.pegX(k), this.base + this.dh * (i + 0.5), a))
      }
      const goal = this.sp(this.pegX(2), this.base - 28, pl)
      label(ctx, 'Goal', goal.x, goal.y, 16, { angle: a, alpha: 0.8 })
      const h = this.held[pl]
      if (h) this.disc(ctx, pl, h.d, this.pegX(h.from), this.base + this.dh * (DISCS + 2.4) + Math.sin(this.time * 6) * 3, a)
      const q = this.sp(this.W / 2, 34, pl)
      label(ctx, `${this.moves[pl]} moves · best is ${2 ** DISCS - 1}`, q.x, q.y, 16, { angle: a, alpha: 0.85 })
    }
  }
}
