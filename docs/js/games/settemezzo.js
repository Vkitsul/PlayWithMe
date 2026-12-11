// Sette e Mezzo (rules in rules/settemezzo.js). Your first card is hidden from the other player; take more cards or
// stop. Cards are drawn as in Scopa (games/scopa.js).

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { Scopa } from './scopa.js'
import * as rules from '../rules/settemezzo.js'

const fmt = n => (n % 1 ? `${Math.floor(n) || ''}½` : String(n))

export class SetteMezzo extends Scopa {
  get hint() { return 'Take cards to get close to seven and a half without going over · faces count a half · first to three hands' }

  build() {
    this.score = [0, 0]
    this.first = Math.random() < 0.5 ? 0 : 1
    this.hand()
  }

  hand() {
    this.s = rules.deal(this.first)
    this.turn = this.s.turn
    this.show = null
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.show || pl !== s.turn) return
    const l = this.lp(x, y, pl)
    if (Math.abs(l.y - 200) > 26) return
    const more = l.x < this.W / 2
    this.s = rules.play(s, more)
    sfx(more ? 'tap' : 'tick')
    buzz(6)
    if (this.s.result === null) return (this.turn = this.s.turn)
    const r = this.s.result
    if (r >= 0) this.score[r]++
    this.show = true
    this.turn = -1
    if (this.s.bust !== undefined) this.pop('Over seven and a half!', { players: [this.s.bust], size: 28, color: '#FFB3BB', hold: 0.8 })
    this.pop(r < 0 ? 'Same total · nobody' : 'Hand won!', { players: r < 0 ? PLAYERS : [r], size: 32, color: C.yellow, hold: 0.8 })
    this.after(2.8, () => {
      const w = this.score.findIndex(n => n >= rules.GOAL)
      if (w >= 0) return this.finish(w)
      this.first = 1 - this.first
      this.hand()
    })
  }

  draw(ctx) {
    const s = this.s
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), hand = s.hands[pl], mine = pl === s.turn && !this.show
      // Everyone sees the extra cards; the first one only its owner on their turn, and both at the end.
      hand.forEach((c, k) => {
        const p = this.sp(this.W / 2 + (k - (hand.length - 1) / 2) * 40, 100, pl)
        this.card(ctx, p.x, p.y, c, ang, k > 0 || mine || !!this.show)
      })
      const t = this.sp(this.W / 2, 22, pl), shownTotal = mine || this.show ? rules.total(hand) : rules.total(hand.slice(1))
      label(ctx, `Hands ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${rules.GOAL}`, t.x, t.y, 15, { angle: ang })
      const v = this.sp(this.W / 2, 160, pl)
      label(ctx, mine || this.show ? `Total ${fmt(shownTotal)}` : `Showing ${fmt(shownTotal)} + ?`, v.x, v.y, 18, { angle: ang, fill: C.yellow })
      if (mine) {
        this.button(ctx, 'Card', { x: this.W / 2 - 80, y: 200 }, pl, '#9BD37E', 130)
        this.button(ctx, 'Stop', { x: this.W / 2 + 80, y: 200 }, pl, '#FF8A8A', 130)
      } else if (s.stood[pl] && !this.show) {
        const q = this.sp(this.W / 2, 200, pl)
        label(ctx, 'Stopped', q.x, q.y, 18, { angle: ang, fill: PLAYER_COLOR[pl] })
      }
    }
    this.drawTurnBar(ctx, this.over || this.show ? -1 : s.turn)
  }
}
