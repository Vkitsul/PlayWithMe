// Tower Race: both players get the same tower of discs on the left peg. Move it to the right peg one disc at a
// time, never a bigger disc on a smaller one. Tap a peg to lift its top disc, tap another to drop it. First done wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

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
    this.fall = [null, null]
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
    this.fall[pl] = { d: h.d, from: h.from, t: this.time }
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
    // A turned wooden ring, darker below, with a groove and a gleam.
    box(ctx, p.x - w / 2, p.y - this.dh / 2, w, this.dh - 1, COLORS[d], { stroke: C.ink, line: 3.5, r: this.dh / 2 })
    this.facing(ctx, lx, ly, pl, () => {
      box(ctx, -w / 2 + 5, this.dh * 0.12, w - 10, this.dh * 0.22, 'rgba(36,33,59,0.2)', { r: 3 })
      box(ctx, -w / 2 + 10, -this.dh * 0.33, w * 0.45, this.dh * 0.17, 'rgba(255,255,255,0.7)', { r: 3 })
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), pegs = this.pegs[pl]
      const fl = this.sp(this.W / 2, this.base - 8, pl)
      const g = this.sp(this.pegX(2), this.base + this.dh * 2.6, pl)
      box(ctx, g.x - this.gap / 2 + 4, g.y - this.dh * 3, this.gap - 8, this.dh * 6, 'rgba(255,211,77,0.28)', { stroke: 'rgba(255,211,77,0.7)', line: 3, r: 18 })
      box(ctx, fl.x - this.gap * 1.5, fl.y - 6, this.gap * 3, 24, 'rgba(36,20,10,0.35)', { r: 11 })
      box(ctx, fl.x - this.gap * 1.5, fl.y - 11, this.gap * 3, 22, '#A5693B', { stroke: C.ink, line: 4, r: 10 })
      box(ctx, fl.x - this.gap * 1.5 + 8, fl.y - 7, this.gap * 3 - 16, 4, 'rgba(255,230,190,0.45)', { r: 2 })
      for (let k = 0; k < 3; k++) {
        const top = this.sp(this.pegX(k), this.base + this.dh * (DISCS + 1.2), pl), bot = this.sp(this.pegX(k), this.base, pl)
        box(ctx, top.x - 6, Math.min(top.y, bot.y), 12, Math.abs(bot.y - top.y), '#D9A05F', { stroke: C.ink, line: 3, r: 6 })
        box(ctx, top.x - 3, Math.min(top.y, bot.y) + 5, 3, Math.abs(bot.y - top.y) - 10, 'rgba(255,255,255,0.45)', { r: 1.5 })
        disc(ctx, top.x, top.y, 8, '#FFD35C', 3, false)
        pegs[k].forEach((d, i) => {
          // A dropped disc swings across, falls down its peg and knocks once.
          const f = this.fall[pl], u = f?.d === d && i === pegs[k].length - 1 ? (this.time - f.t) / 0.4 : 1, across = Math.min(1, u / 0.4), down = Math.max(0, (u - 0.4) / 0.6), rest = this.base + this.dh * (i + 0.5), high = this.base + this.dh * (DISCS + 2.4)
          this.disc(ctx, pl, d, u < 1 ? this.pegX(f.from) + (this.pegX(k) - this.pegX(f.from)) * across : this.pegX(k), u < 1 ? (down < 0.7 ? high + (rest - high) * (down / 0.7) ** 2 : rest + Math.sin(((down - 0.7) / 0.3) * Math.PI) * 7) : rest, a)
        })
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
