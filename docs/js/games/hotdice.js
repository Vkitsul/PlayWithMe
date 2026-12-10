// Hot Dice (scoring in rules/hotdice.js): roll six dice, set aside scoring ones, then roll the rest again or bank.
// A roll with nothing that scores is a bust and loses the turn's points. Set aside all six and you roll all six
// again. First to 4000 wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { pips } from '../dice3.js'
import { GOAL, DICE, score, scores } from '../rules/hotdice.js'

export class HotDice extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll, tap the dice that score to set them aside, then roll on or bank · nothing scores and you bust' }

  build() {
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.score = [0, 0]
    this.size = Math.min((this.W - 60) / 3.6, 70)
    this.fresh()
  }

  fresh() {
    this.dice = Array.from({ length: DICE }, () => ({ v: 1 + Math.floor(Math.random() * 6), kept: false, sel: false }))
    this.pot = 0
    this.rolled = false
    this.busy = false
  }

  get picked() { return this.dice.filter(d => d.sel).map(d => d.v) }

  /** Die k sits in two rows of three across the middle. */
  at(k) { return { x: this.w / 2 + ((k % 3) - 1) * this.size * 1.2, y: this.midY + (Math.floor(k / 3) - 0.5) * this.size * 1.25 } }
  buttons() { return { roll: { x: this.W * 0.28, y: 130 }, bank: { x: this.W * 0.72, y: 130 } } }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.busy) return
    const l = this.lp(x, y, pl), b = this.buttons()
    if (pl === this.turn && Math.abs(l.x - b.roll.x) < 60 && Math.abs(l.y - b.roll.y) < 24) return this.roll()
    if (pl === this.turn && Math.abs(l.x - b.bank.x) < 60 && Math.abs(l.y - b.bank.y) < 24) return this.bank()
    // The dice sit across the middle line, so a tap on them counts from either half.
    if (!this.rolled) return
    const k = this.dice.findIndex((d, i) => !d.kept && Math.hypot(this.at(i).x - x, this.at(i).y - y) < this.size * 0.6)
    if (k < 0) return
    this.dice[k].sel = !this.dice[k].sel
    sfx('tick')
    buzz(4)
  }

  roll() {
    const sel = this.picked
    if (this.rolled && !score(sel)) return this.pop('Set aside scoring dice', { players: [this.turn], size: 22, color: C.white, hold: 0.3, at: { x: this.W / 2, y: 190 } })
    this.pot += score(sel)
    for (const d of this.dice) if (d.sel) (d.kept = true), (d.sel = false)
    if (this.dice.every(d => d.kept)) {
      for (const d of this.dice) d.kept = false
      this.pop('Hot dice!', { players: PLAYERS, size: 32, color: C.yellow, hold: 0.4 })
    }
    for (const d of this.dice) if (!d.kept) d.v = 1 + Math.floor(Math.random() * 6)
    this.rolled = true
    this.rollT = this.time
    sfx('roll')
    buzz(10)
    if (scores(this.dice.filter(d => !d.kept).map(d => d.v))) return
    this.busy = true
    this.after(0.6, () => {
      sfx('splat')
      this.pop('Bust!', { players: PLAYERS, size: 40, color: '#FFB3BB', hold: 0.6 })
      this.after(1.4, () => this.next())
    })
  }

  bank() {
    if (!this.rolled) return
    const sel = this.picked
    if (sel.length && !score(sel)) return
    const gain = this.pot + score(sel)
    if (!gain) return
    this.score[this.turn] += gain
    sfx('cheer')
    this.pop(`+${gain}`, { players: PLAYERS, size: 36, color: PLAYER_COLOR[this.turn], hold: 0.4 })
    if (this.score[this.turn] >= GOAL) return this.finish(this.turn)
    this.busy = true
    this.after(1, () => this.next())
  }

  next() {
    this.turn = 1 - this.turn
    this.fresh()
  }

  draw(ctx) {
    const pl = this.turn, a = this.angle(pl), s = this.size, shaking = this.time - (this.rollT ?? -9) < 0.35
    this.dice.forEach((d, k) => {
      const p = this.at(k)
      ctx.save()
      ctx.translate(p.x, p.y - (d.sel ? 8 : 0))
      ctx.rotate(a + (shaking && !d.kept ? Math.sin(this.time * 40 + k) * 0.3 : 0))
      ctx.globalAlpha = d.kept ? 0.35 : 1
      box(ctx, -s / 2, -s / 2, s, s, d.sel ? '#FFE9A8' : '#FFFDF7', { stroke: d.sel ? PLAYER_COLOR[pl] : C.ink, line: d.sel ? 5 : 3, r: s * 0.2 })
      pips(ctx, d.v, 0, 0, s)
      ctx.restore()
    })
    if (!this.over && !this.busy) {
      const b = this.buttons(), sel = this.picked, ok = !this.rolled || score(sel) > 0
      this.button(ctx, this.rolled ? 'Roll the rest' : 'Roll', b.roll, pl, ok ? C.yellow : '#DDD', 130)
      if (this.rolled) this.button(ctx, `Bank ${this.pot + score(sel)}`, b.bank, pl, (!sel.length || score(sel)) && this.pot + score(sel) ? '#8FD46B' : '#DDD', 130)
    }
    for (const p of PLAYERS) {
      const t = this.sp(this.W / 2, 80, p)
      label(ctx, p === this.turn ? `This turn: ${this.pot + score(this.picked)}` : '', t.x, t.y, 16, { angle: this.angle(p), alpha: 0.9 })
      const sc = this.sp(this.W / 2, 172, p)
      label(ctx, `${this.score[p]} / ${GOAL}`, sc.x, sc.y, 18, { angle: this.angle(p), fill: PLAYER_COLOR[p] })
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, 'Your roll')
  }
}
