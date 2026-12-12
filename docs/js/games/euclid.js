// Euclid (rules in rules/euclid.js). The two numbers stand as towers; tap how much to take off the taller one. First to
// three rounds, and whoever lost the last one starts.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import * as euclid from '../rules/euclid.js'

const GOAL = 3

export class Euclid extends Scene {
  get countdown() { return false }
  get hint() { return 'Take the small number, or a multiple of it, off the big one · make a zero to win · first to three' }

  /** Square Take and Thirty-One change the rules, the buttons, the prompt and the drawing in the middle. */
  get rules() { return euclid }
  get cheer() { return 'Zero!' }
  may(k) { return true }
  tag(k) { return `−${(k + 1) * Math.min(...this.s.nums)}` }
  ask() { return `Take from ${Math.max(...this.s.nums)}` }

  build() {
    this.score = [0, 0]
    this.deal(Math.random() < 0.5 ? 0 : 1)
  }

  deal(turn) {
    this.s = this.rules.deal(turn)
    this.turn = turn
    this.tall = [...this.s.nums]
  }

  /** Where button k of n goes: rows of three, each in the middle. */
  slot(k, n) { return { x: this.W / 2 + ((k % 3) - (Math.min(3, k < 3 ? n : n - 3) - 1) / 2) * 112, y: k < 3 ? 122 : 72 } }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over || this.hold || pl !== s.turn) return
    const l = this.lp(x, y, pl), n = this.rules.times(s), k = Array.from({ length: n }, (_, k) => k).find(k => Math.abs(this.slot(k, n).x - l.x) < 54 && Math.abs(this.slot(k, n).y - l.y) < 24)
    if (k === undefined || !this.may(k)) return
    this.s = this.rules.play(s, k + 1)
    this.s.nums.forEach((n, i) => this.tween(this.tall, i, n, 0.35))
    sfx('pop')
    buzz(8)
    const won = this.rules.winner(this.s)
    if (won === null) return (this.turn = this.s.turn)
    this.score[won]++
    this.hold = true
    this.pop(this.cheer, { players: [won], size: 38, color: PLAYER_COLOR[won], hold: 0.6 })
    sfx('cheer')
    if (this.score[won] >= GOAL) return this.after(0.6, () => this.finish(won))
    this.after(1.6, () => {
      this.hold = false
      this.deal(1 - won)
    })
  }

  /** Two bars, split into blocks as long as the smaller number. */
  middle(ctx, a) {
    const s = this.s, low = Math.min(...s.nums), long = Math.min(300, this.W - 60)
    s.nums.forEach((n, i) => {
      const y = this.midY + (i ? 38 : -38), w = (Math.max(0, this.tall[i]) / 100) * long, x0 = this.w / 2 - long / 2, unit = (low / 100) * long
      box(ctx, x0 - 6, y - 30, long + 12, 60, 'rgba(36,33,59,0.35)', { r: 12 })
      if (w > 2) box(ctx, x0, y - 24, w, 48, i ? '#FFC93D' : '#7BD88F', { stroke: C.ink, line: 4, r: 8 })
      if (low) for (let x = unit; x < w - 3; x += unit) box(ctx, x0 + x - 1.5, y - 20, 3, 40, 'rgba(36,33,59,0.45)')
      label(ctx, `${n}`, this.w / 2, y, 30, { angle: a })
    })
  }

  draw(ctx) {
    const s = this.s, n = this.over || this.hold ? 0 : this.rules.times(s)
    this.middle(ctx, this.angle(s.turn))
    for (const pl of PLAYERS) {
      const mine = pl === s.turn && n > 0, p = this.sp(this.W / 2, 172, pl), t = this.sp(this.W / 2, 34, pl)
      if (mine) for (let k = 0; k < n; k++) this.button(ctx, this.tag(k), this.slot(k, n), pl, this.may(k) ? C.yellow : '#B8BFCE', 100)
      label(ctx, mine ? this.ask() : 'Waiting…', p.x, p.y, 20, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
      label(ctx, `You ${this.score[pl]} · them ${this.score[1 - pl]} · first to ${GOAL}`, t.x, t.y, 15, { angle: this.angle(pl) })
    }
    this.drawTurnBar(ctx, this.over || this.hold ? -1 : s.turn)
  }
}
