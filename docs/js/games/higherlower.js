// Higher or Lower with the forty Italian cards (drawn as in Scopa, games/scopa.js). On your turn, guess whether the
// next card is higher or lower than the one showing. Each right guess adds a point to the pot; the same value is a
// free pass. Bank the pot to keep it, or keep guessing: one wrong guess loses the pot and the turn. First to 15.

import { PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, label } from '../draw.js'
import { Scopa } from './scopa.js'
import { valueOf } from '../rules/scopa.js'

export const GOAL = 15

/** 'right', 'same' or 'wrong' for guessing `up` (higher) from card a to card b. */
export function guess(a, b, up) {
  const d = valueOf(b) - valueOf(a)
  return !d ? 'same' : d > 0 === up ? 'right' : 'wrong'
}

export class HigherLower extends Scopa {
  get hint() { return 'Higher or lower than the card showing? · right adds to the pot, wrong loses it · bank to keep it · first to 15' }

  build() {
    this.score = [0, 0]
    this.pot = 0
    this.deck = []
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.cur = this.draw1()
    this.wait = false
  }

  draw1() {
    if (!this.deck.length) this.deck = [...Array(40).keys()].sort(() => Math.random() - 0.5)
    return this.deck.pop()
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || pl !== this.turn) return
    const l = this.lp(x, y, pl)
    if (Math.abs(l.y - 90) < 24 && Math.abs(l.x - this.W / 2) < 80) return this.bank(pl)
    if (Math.abs(l.y - 160) > 26) return
    const up = l.x > this.W / 2, next = this.draw1(), r = guess(this.cur, next, up)
    this.prev = this.cur
    this.cur = next
    if (r === 'right') {
      this.pot++
      sfx('pop')
      return buzz(6)
    }
    if (r === 'same') {
      this.pop('Same · free pass', { players: [pl], size: 24, color: C.white, hold: 0.3 })
      return sfx('tick')
    }
    sfx('splat')
    buzz(30)
    this.pop(this.pot ? `Lost ${this.pot}!` : 'Wrong!', { players: [pl], size: 30, color: '#FFB3BB', hold: 0.4 })
    this.pass(pl)
  }

  bank(pl) {
    if (!this.pot) return
    this.score[pl] += this.pot
    sfx('cheer')
    this.pop(`+${this.pot}`, { players: [pl], size: 34, color: C.yellow, hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.pass(pl)
  }

  pass(pl) {
    this.pot = 0
    this.wait = true
    this.after(1, () => {
      this.wait = false
      this.turn = 1 - pl
    })
  }

  draw(ctx) {
    const a = this.angle(this.turn)
    if (this.prev !== undefined) this.card(ctx, this.w / 2 - 70, this.midY, this.prev, a, true)
    this.card(ctx, this.w / 2, this.midY, this.cur, a, true, true)
    for (const pl of PLAYERS) {
      const ang = this.angle(pl), mine = pl === this.turn && !this.over && !this.wait
      if (mine) {
        this.button(ctx, 'Lower', { x: this.W / 2 - 80, y: 160 }, pl, '#8FB8E0', 130)
        this.button(ctx, 'Higher', { x: this.W / 2 + 80, y: 160 }, pl, '#FF9F7A', 130)
        if (this.pot) this.button(ctx, `Bank ${this.pot}`, { x: this.W / 2, y: 90 }, pl, '#9BD37E', 140)
      }
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 15, { angle: ang, fill: PLAYER_COLOR[pl] })
      if (pl === this.turn && this.pot) {
        const q = this.sp(this.W / 2, 220, pl)
        label(ctx, `Pot ${this.pot}`, q.x, q.y, 22, { angle: ang, fill: C.yellow })
      }
    }
    this.drawTurnBar(ctx, this.over || this.wait ? -1 : this.turn)
  }
}
