// Daldøs (rules in rules/daldos.js): two fleets on a board like a ship.

import { buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, label } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/daldos.js'

const { L, SIZE, GOAL } = rules

export class Daldos extends TurnBoard {
  get rules() { return rules }
  get count() { return SIZE }
  get oneTap() { return true }
  get hint() { return `Tap to throw · a 1 wakes a man · sail along your row, back through the middle, then round theirs · take ${GOAL} men` }

  setup() {
    this.k = Math.min(36, (this.w - 34) / L)
    this.r = 14
    this.shown = null
  }

  spot(i) { return { x: this.w / 2 + ((i % L) - (L - 1) / 2) * this.k, y: this.midY - (Math.floor(i / L) - 1) * 62 } }

  drawStatic(ctx) {
    this.ground(ctx, 'sea')
    const w = L * this.k + 18, x = this.w / 2 - w / 2, y = this.midY
    ctx.beginPath()
    ctx.moveTo(x, y - 84)
    ctx.quadraticCurveTo(this.w / 2, y - 128, x + w, y - 84)
    ctx.lineTo(x + w, y + 84)
    ctx.quadraticCurveTo(this.w / 2, y + 128, x, y + 84)
    ctx.closePath()
    ctx.fillStyle = '#C98B4F'
    ctx.fill()
    ctx.lineWidth = 6
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (let i = 0; i < SIZE; i++) { const p = this.spot(i); circle(ctx, p.x, p.y, 8); ctx.fillStyle = '#7A4A26'; ctx.fill() }
    // Arrows between the holes show which way the middle row runs for each side of the board.
    for (const pl of [0, 1]) { const p = this.sp(this.W / 2, this.H - 32, pl); label(ctx, '←', p.x, p.y, 17, { angle: this.angle(pl), alpha: 0.6, outline: null, fill: '#5A3418' }) }
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.walk || this.s.dice) return super.touchDown(id, x, y, pl)
    if (pl !== this.s.turn || this.wait) return
    const who = this.s.turn, dice = rules.throwDice()
    this.shown = { dice, pl: who }
    this.s = rules.roll(this.s, dice)
    sfx('roll')
    buzz(8)
    if (!this.s.idle) return
    // Nothing to move: leave the dice in sight for a moment.
    this.wait = true
    this.after(0.7, () => { this.wait = false })
    this.pop(dice[0] === dice[1] ? 'No move, again' : 'No move', { players: [who], size: 26, color: C.white, hold: 0.2, at: { x: this.W / 2, y: 215 } })
  }

  played(m, pl, before) {
    if (before.board[m.to] === -1) return
    const p = this.spot(m.to)
    sfx('splash')
    this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 14, 9)
  }

  /** Men asleep are a little paler and keep their eyes shut. */
  piece(ctx, x, y, { pl, up }, i) {
    ctx.globalAlpha = up ? 1 : 0.72
    blob(ctx, x, y, this.r, PLAYER_COLOR[pl], { angle: this.angle(pl), blink: !up || (this.time + i * 0.37) % 4 > 3.88 })
    ctx.globalAlpha = 1
  }

  draw(ctx) {
    super.draw(ctx)
    if (!this.shown || this.over) return
    const { dice, pl } = this.shown, left = this.s.dice && this.s.turn === pl ? [...this.s.dice] : []
    dice.forEach((d, k) => {
      const p = this.sp(this.W / 2 + (k ? 34 : -34), 168, pl), i = left.indexOf(d)
      if (i >= 0) left.splice(i, 1)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(this.angle(pl))
      box(ctx, -26, -17, 52, 34, i >= 0 ? C.yellow : '#D8D2C4', { stroke: C.ink, line: 4, r: 9 })
      for (let j = 0; j < d; j++) box(ctx, (j - (d - 1) / 2) * 9 - 2, -9, 4, 18, C.ink, { r: 2 })
      ctx.restore()
    })
  }

  turnText() { return this.s.dice ? (this.pick === null ? 'Pick a man' : 'Where to?') : 'Tap to throw' }
  status(pl) { return `Taken ${this.s.took[pl]} of ${GOAL} · them ${this.s.took[1 - pl]}` }
}
