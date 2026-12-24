// Dice Poker (hands in rules/dicepoker.js): each round both players get up to three rolls of five dice, holding the
// ones they like between rolls. The better hand takes the round. First to three rounds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { thrownDie } from '../dice3.js'
import { NAMES, hand, compare } from '../rules/dicepoker.js'

export const ROLLS = 3, GOAL = 3

export class DicePoker extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll up to three times · tap dice to hold them · the better hand takes the round' }

  build() {
    this.first = Math.random() < 0.5 ? 0 : 1
    this.wins = [0, 0]
    this.size = Math.min((this.W - 40) / 6.1, 60)
    this.deal()
  }

  deal() {
    this.turn = this.first
    this.hands = PLAYERS.map(() => ({ dice: [1, 2, 3, 4, 5].map(() => ({ v: 0, hold: false })), rolls: 0, done: false }))
    this.busy = false
  }

  /** Die k of a player's hand, in their own coordinates. */
  at(k) { return { x: this.W / 2 + (k - 2) * this.size * 1.12, y: this.H * 0.55 } }
  buttons() { return { roll: { x: this.W * 0.28, y: 120 }, stand: { x: this.W * 0.72, y: 120 } } }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.busy || pl !== this.turn) return
    const me = this.hands[pl], l = this.lp(x, y, pl), b = this.buttons()
    if (Math.abs(l.x - b.roll.x) < 60 && Math.abs(l.y - b.roll.y) < 24 && me.rolls < ROLLS) return this.roll(pl)
    if (Math.abs(l.x - b.stand.x) < 60 && Math.abs(l.y - b.stand.y) < 24 && me.rolls) return this.stand(pl)
    if (!me.rolls) return
    const k = me.dice.findIndex((_, i) => Math.abs(this.at(i).x - l.x) < this.size * 0.55 && Math.abs(this.at(i).y - l.y) < this.size * 0.6)
    if (k < 0) return
    me.dice[k].hold = !me.dice[k].hold
    sfx('tick')
    buzz(4)
  }

  roll(pl) {
    const me = this.hands[pl]
    for (const d of me.dice) if (!d.hold || !me.rolls) d.v = 1 + Math.floor(Math.random() * 6)
    me.rolls++
    this.rollT = this.time
    sfx('roll')
    buzz(10)
    if (me.rolls >= ROLLS) this.after(0.6, () => this.stand(pl))
  }

  stand(pl) {
    const me = this.hands[pl]
    if (me.done) return
    me.done = true
    for (const d of me.dice) d.hold = false
    sfx('tap')
    if (!this.hands[1 - pl].done) return void (this.turn = 1 - pl)
    this.busy = true
    const c = compare(...this.hands.map(q => q.dice.map(d => d.v))), won = c > 0 ? 0 : c < 0 ? 1 : null
    this.after(0.6, () => {
      if (won === null) this.pop('Tie', { players: PLAYERS, size: 36, color: C.white, hold: 0.6 })
      else {
        this.wins[won]++
        sfx('cheer')
        this.pop(`${NAMES[hand(this.hands[won].dice.map(d => d.v)).rank]} wins`, { players: PLAYERS, size: 30, color: PLAYER_COLOR[won], hold: 0.8 })
        if (this.wins[won] >= GOAL) return this.after(1, () => this.finish(won))
      }
      this.first = 1 - this.first
      this.after(1.8, () => this.deal())
    })
  }

  draw(ctx) {
    const s = this.size
    for (const pl of PLAYERS) {
      const me = this.hands[pl], a = this.angle(pl), since = pl === this.turn ? this.time - (this.rollT ?? -9) : 9
      // A felt tray for the hand.
      this.facing(ctx, this.W / 2, this.H * 0.55, pl, () => {
        box(ctx, -s * 2.95, -s * 0.85, s * 5.9, s * 1.75, '#8A5230', { stroke: C.ink, line: 4, r: 20 })
        box(ctx, -s * 2.95 + 8, -s * 0.85 + 8, s * 5.9 - 16, s * 1.75 - 16, pl === this.turn && !this.over ? '#3F9468' : '#2F6E50', { stroke: 'rgba(36,33,59,0.5)', line: 3, r: 14 })
      })
      me.dice.forEach((d, k) => {
        const l = this.at(k), p = this.sp(l.x, l.y + (d.hold ? 10 : 0), pl)
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        if (!d.v) ctx.globalAlpha = 0.45
        thrownDie(ctx, d.v, s, { since: d.hold ? 9 : since, k, held: d.hold ? PLAYER_COLOR[pl] : null })
        ctx.restore()
      })
      const t = this.sp(this.W / 2, this.H * 0.55 + s * 1.25, pl)
      label(ctx, me.rolls ? NAMES[hand(me.dice.map(d => d.v)).rank] : '', t.x, t.y, 18, { angle: a, fill: C.white })
      if (pl === this.turn && !me.done && !this.over && !this.busy) {
        const b = this.buttons()
        this.button(ctx, me.rolls < ROLLS ? `Roll (${ROLLS - me.rolls} left)` : 'No rolls left', b.roll, pl, me.rolls < ROLLS ? C.yellow : '#DDD', 140)
        if (me.rolls) this.button(ctx, 'Stand', b.stand, pl, '#8FD46B', 110)
      }
      const w = this.sp(this.W / 2, this.H - 24, pl)
      label(ctx, `Rounds ${this.wins[pl]} – ${this.wins[1 - pl]}`, w.x, w.y, 16, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    const turn = this.over || this.busy ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 30, 'Your hand')
  }
}
