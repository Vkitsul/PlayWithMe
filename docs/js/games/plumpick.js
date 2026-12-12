// Plum Pick (rules in rules/plumpick.js). Tap the plums you want, then Take; a plum that does not line up with the ones
// you picked starts a new pick.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import * as rules from '../rules/plumpick.js'

const { N } = rules

export class PlumPick extends Scene {
  get countdown() { return false }
  get hint() { return 'Take plums side by side from one row or column · whoever takes the last plum loses' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1, [...Array(rules.SIZE).keys()].sort(() => Math.random() - 0.5).slice(0, 3))
    this.turn = this.s.turn
    this.picks = []
    this.cell = Math.min((this.W - 40) / N, (this.field.h - 360) / N)
  }

  at(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  get takeAt() { return { x: this.W / 2, y: 62 } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'picnic')
    const s = N * this.cell + 24
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#C98F5A', { stroke: C.ink, line: 5, r: 26 })
    box(ctx, this.w / 2 - s / 2 + 10, this.midY - s / 2 + 10, s - 20, s - 20, '#E8BE8A', { r: 18 })
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.at(i)
      disc(ctx, p.x, p.y, this.cell * 0.36, '#D3A26C', 0, false)
    }
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), b = this.takeAt
    if (pl === s.turn && this.picks.length && Math.abs(l.x - b.x) < 80 && Math.abs(l.y - b.y) < 32) return this.take()
    // The tray spans both halves, so a tap anywhere on it counts for the player to move.
    const i = s.board.findIndex((there, j) => { const p = this.at(j); return there && Math.hypot(p.x - x, p.y - y) < this.cell / 2 })
    if (i < 0) return
    const next = this.picks.includes(i) ? this.picks.filter(j => j !== i) : [...this.picks, i]
    this.picks = !next.length || rules.fits(s, next) ? next : [i]
    sfx(`note${this.picks.length % 4}`)
    buzz(6)
  }

  take() {
    this.s = rules.play(this.s, this.picks)
    this.picks = []
    sfx('pop')
    buzz(12)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, a = this.angle(s.turn), r = this.cell * 0.34
    s.board.forEach((there, i) => {
      if (!there) return
      const p = this.at(i), on = this.picks.includes(i), up = a ? 1 : -1
      if (on) disc(ctx, p.x, p.y, r + 6, PLAYER_COLOR[s.turn], 3, false)
      disc(ctx, p.x, p.y, r, on ? '#B565D8' : '#8E44AD', 4, !on)
      disc(ctx, p.x + up * r * 0.35, p.y + up * r * 0.35, r * 0.16, 'rgba(255,255,255,0.75)', 0, false)
      seg(ctx, p.x, p.y + up * r * 0.8, p.x - up * 4, p.y + up * r * 1.2, '#5B7A2E', 4)
    })
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
    if (this.over) return
    const left = s.board.filter(Boolean).length
    for (const pl of PLAYERS) {
      const mine = pl === s.turn, p = this.sp(this.W / 2, 104, pl)
      if (mine && this.picks.length) this.button(ctx, `Take ${this.picks.length}`, this.takeAt, pl, C.yellow, 140)
      label(ctx, mine ? (left === 1 ? 'Only one left!' : 'Pick plums in a line') : 'Waiting…', p.x, p.y, 19, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
    }
  }
}
