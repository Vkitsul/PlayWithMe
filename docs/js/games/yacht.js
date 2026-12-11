// Yacht (scoring in rules/yacht.js). On your turn roll five dice up to three times, tapping dice to hold them, then
// tap one of your twelve boxes to score the dice in it. Every box is filled once; the higher total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import { pips } from '../dice3.js'
import { CATS, score, total } from '../rules/yacht.js'

export const ROLLS = 3, SIZE = 50

export class Yacht extends Scene {
  get countdown() { return false }
  get hint() { return 'Roll up to three times, tap dice to hold them · then tap a box to score · each box once, highest total wins' }

  build() {
    this.cards = PLAYERS.map(() => Array(CATS.length).fill(null))
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.fresh()
  }

  fresh() {
    this.dice = [0, 0, 0, 0, 0].map(() => ({ v: 0, hold: false }))
    this.rolls = 0
  }

  drawStatic(ctx) { this.tabletop(ctx, 'room') }

  die(k) { return { x: this.W / 2 + (k - 2) * (SIZE + 8), y: 118 } }
  cat(c) { return { x: this.W / 2 + (c < 6 ? -96 : 96), y: 172 + (c % 6) * 36 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || pl !== this.turn || this.wait) return
    const l = this.lp(x, y, pl)
    if (Math.abs(l.y - 62) < 24 && Math.abs(l.x - this.W / 2) < 85 && this.rolls < ROLLS) {
      for (const d of this.dice) if (!d.hold) d.v = 1 + Math.floor(Math.random() * 6)
      this.rolls++
      this.rollT = this.time
      sfx('roll')
      return buzz(10)
    }
    if (!this.rolls) return
    const k = this.dice.findIndex((_, j) => Math.abs(this.die(j).x - l.x) < SIZE / 2 + 3 && Math.abs(this.die(j).y - l.y) < SIZE / 2 + 6)
    if (k >= 0) {
      this.dice[k].hold = !this.dice[k].hold
      return sfx('tick')
    }
    const c = CATS.findIndex((_, j) => this.cards[pl][j] === null && Math.abs(this.cat(j).x - l.x) < 92 && Math.abs(this.cat(j).y - l.y) < 16)
    if (c < 0) return
    const got = score(c, this.dice.map(d => d.v))
    this.cards[pl][c] = got
    sfx(got >= 30 ? 'cheer' : got ? 'pop' : 'thud')
    buzz(8)
    if (CATS[c] === 'Yacht' && got) this.pop('Yacht!', { players: PLAYERS, size: 40, color: C.yellow, hold: 0.6 })
    this.wait = true
    this.after(0.5, () => {
      this.wait = false
      if (this.cards.every(card => card.every(v => v !== null))) {
        const [a, b] = this.cards.map(total)
        return this.finish(a === b ? null : a > b ? 0 : 1)
      }
      this.turn = 1 - pl
      this.fresh()
    })
  }

  draw(ctx) {
    const values = this.dice.map(d => d.v)
    for (const pl of PLAYERS) {
      const a = this.angle(pl), card = this.cards[pl], mine = pl === this.turn && !this.over
      if (mine) {
        if (this.rolls < ROLLS && !this.wait) this.button(ctx, this.rolls ? `Roll again (${ROLLS - this.rolls})` : 'Roll the dice', { x: this.W / 2, y: 62 }, pl, C.yellow, 170)
        else this.button(ctx, 'Pick a box', { x: this.W / 2, y: 62 }, pl, '#DDD', 170)
        const shaking = this.time - (this.rollT ?? -9) < 0.3
        this.dice.forEach((d, k) => {
          const l = this.die(k), p = this.sp(l.x, l.y - (d.hold ? 8 : 0), pl)
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(a + (shaking && !d.hold ? Math.sin(this.time * 40 + k) * 0.3 : 0))
          box(ctx, -SIZE / 2, -SIZE / 2, SIZE, SIZE, d.hold ? '#FFE9A8' : '#FFFDF7', { stroke: d.hold ? PLAYER_COLOR[pl] : C.ink, line: d.hold ? 5 : 3, r: SIZE * 0.2 })
          if (d.v) pips(ctx, d.v, 0, 0, SIZE)
          ctx.restore()
        })
      } else {
        const p = this.sp(this.W / 2, 90, pl)
        label(ctx, this.over ? '' : 'Their turn', p.x, p.y, 18, { angle: a, alpha: 0.8 })
      }
      CATS.forEach((name, c) => {
        const l = this.cat(c), p = this.sp(l.x, l.y, pl), v = card[c], maybe = mine && this.rolls && v === null ? score(c, values) : null
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(a)
        box(ctx, -88, -15, 176, 30, v !== null ? 'rgba(255,255,255,0.35)' : maybe !== null ? '#FFF4CC' : 'rgba(255,253,247,0.85)', { stroke: C.ink, line: 2, r: 8 })
        ctx.restore()
        const n = this.sp(l.x - 30, l.y, pl), s = this.sp(l.x + 66, l.y, pl)
        label(ctx, name, n.x, n.y, 13, { angle: a, fill: C.ink, outline: null })
        label(ctx, v !== null ? String(v) : maybe !== null ? String(maybe) : '', s.x, s.y, 15, { angle: a, fill: v !== null ? C.ink : '#B07A00', outline: null })
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `Total ${total(card)} · them ${total(this.cards[1 - pl])}`, t.x, t.y, 15, { angle: a, fill: PLAYER_COLOR[pl] })
    }
    const turn = this.over ? -1 : this.turn
    this.drawTurnBar(ctx, turn)
  }
}
