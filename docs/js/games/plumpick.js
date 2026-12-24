// Plum Pick (rules in rules/plumpick.js). Tap the plums you want, then Take; a plum that does not line up with the ones
// you picked starts a new pick.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg, shine } from '../draw.js'
import * as plums from '../rules/plumpick.js'

const { N } = plums

export class PlumPick extends Scene {
  get countdown() { return false }
  get hint() { return 'Take plums side by side from one row or column · whoever takes the last plum loses' }

  /** Daisy changes the rules, how many are missing at the start, the size of a touch and the drawing. */
  get rules() { return plums }
  get gone() { return 3 }
  get reach() { return this.cell / 2 }

  build() {
    this.s = this.rules.initial(Math.random() < 0.5 ? 0 : 1, [...Array(this.rules.SIZE).keys()].sort(() => Math.random() - 0.5).slice(0, this.gone))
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
    for (let i = 0; i < plums.SIZE; i++) {
      const p = this.at(i)
      disc(ctx, p.x, p.y, this.cell * 0.37, '#B98450', 0, false)
      disc(ctx, p.x, p.y + 3, this.cell * 0.34, '#D3A26C', 0, false)
    }
  }

  touchDown(id, x, y, pl) {
    const s = this.s
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl), b = this.takeAt
    if (pl === s.turn && this.picks.length && Math.abs(l.x - b.x) < 80 && Math.abs(l.y - b.y) < 32) return this.take()
    // The tray spans both halves, so a tap anywhere on it counts for the player to move.
    const far = s.board.map((there, j) => { const p = this.at(j); return there ? Math.hypot(p.x - x, p.y - y) : Infinity }), i = far.indexOf(Math.min(...far))
    if (far[i] >= this.reach) return
    const next = this.picks.includes(i) ? this.picks.filter(j => j !== i) : [...this.picks, i]
    this.picks = !next.length || this.rules.fits(s, next) ? next : [i]
    sfx(`note${this.picks.length % 4}`)
    buzz(6)
  }

  take() {
    this.off = this.picks.map((i, k) => ({ i, pl: this.s.turn, t: this.time + k * 0.05 }))
    this.s = this.rules.play(this.s, this.picks)
    this.picks = []
    sfx('pop')
    buzz(12)
    const won = this.rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  /** Plum i, right way up for whoever is to move. */
  piece(ctx, i, on) {
    const p = this.at(i), r = this.cell * 0.34, up = this.s.turn ? 1 : -1
    if (on) disc(ctx, p.x, p.y, r + 6, PLAYER_COLOR[this.s.turn], 3, false)
    this.plum(ctx, p.x, p.y - (on ? 5 + Math.sin(this.time * 9 + i) * 2 : 0), r, up < 0 ? 0 : Math.PI, on)
  }

  /** A ripe plum: its groove, a bloom of light, a stalk with a leaf. */
  plum(ctx, x, y, r, a, on = false) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    disc(ctx, 0, 0, r, on ? '#B565D8' : '#8E44AD', 4, !on)
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2)
    ctx.clip()
    disc(ctx, r * 0.3, r * 0.45, r * 0.95, 'rgba(60,16,90,0.28)', 0, false)
    disc(ctx, -r * 0.3, -r * 0.3, r * 0.62, 'rgba(255,190,255,0.28)', 0, false)
    ctx.beginPath()
    ctx.moveTo(1, -r)
    ctx.quadraticCurveTo(r * 0.55, 0, 2, r)
    ctx.lineWidth = 2.5
    ctx.strokeStyle = 'rgba(50,14,80,0.5)'
    ctx.stroke()
    ctx.restore()
    shine(ctx, 0, 0, r)
    seg(ctx, 0, -r * 0.8, 3, -r * 1.25, C.ink, 6)
    seg(ctx, 0, -r * 0.8, 3, -r * 1.22, '#8A5A34', 2.5)
    ctx.beginPath()
    ctx.ellipse(r * 0.42, -r * 1.05, r * 0.36, r * 0.17, -0.35, 0, Math.PI * 2)
    ctx.fillStyle = '#7BC46B'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  /** What the player to move reads, with `left` still there. */
  ask(left) { return left === 1 ? 'Only one left!' : 'Pick plums in a line' }

  draw(ctx) {
    const s = this.s
    s.board.forEach((there, i) => there && this.piece(ctx, i, this.picks.includes(i)))
    this.under?.(ctx)
    // What was picked flies over to whoever took it.
    for (const g of this.off ?? []) {
      const u = Math.max(0, (this.time - g.t) / 0.55), p = this.at(g.i), q = this.sp(this.W / 2, -30, g.pl)
      if (u >= 1) continue
      ctx.save()
      ctx.translate((q.x - p.x) * u * u, (q.y - p.y) * u * u - Math.sin(u * Math.PI) * 40)
      this.piece(ctx, g.i, false)
      ctx.restore()
    }
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
    if (this.over) return
    const left = s.board.filter(Boolean).length
    for (const pl of PLAYERS) {
      const mine = pl === s.turn, p = this.sp(this.W / 2, 104, pl)
      if (mine && this.picks.length) this.button(ctx, `Take ${this.picks.length}`, this.takeAt, pl, C.yellow, 140)
      label(ctx, mine ? this.ask(left) : 'Waiting…', p.x, p.y, 19, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
    }
  }
}
