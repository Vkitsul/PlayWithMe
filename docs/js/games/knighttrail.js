// Knight's Trail (rules in rules/knighttrail.js). Tap a lit square to jump the knight there.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, seg } from '../draw.js'
import * as rules from '../rules/knighttrail.js'

const { N } = rules

export class KnightTrail extends Scene {
  get countdown() { return false }
  get hint() { return 'One knight for both: jump to a square it has not been on · no jump left and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 300) / N)
    this.horse = { ...this.at(this.s.at) }
  }

  at(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const s = N * this.cell + 16
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#5A4636', { stroke: C.ink, line: 5, r: 16 })
  }

  touchDown(id, x, y) {
    // The board spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over) return
    const i = rules.moves(this.s).find(j => { const p = this.at(j); return Math.abs(p.x - x) < this.cell / 2 && Math.abs(p.y - y) < this.cell / 2 })
    if (i === undefined) return
    const from = this.s.at
    this.s = rules.play(this.s, i)
    const p = this.at(i)
    this.hops = [...(this.hops ?? []), { from, to: i, pl: this.turn }]
    this.leapt = this.time
    this.tween(this.horse, 'x', p.x, 0.22)
    this.tween(this.horse, 'y', p.y, 0.22)
    sfx('tap')
    buzz(6)
    const won = rules.winner(this.s)
    if (won !== null) return this.after(0.5, () => this.finish(won))
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, k = this.cell, can = rules.moves(s)
    s.used.forEach((u, i) => {
      if (s.holes.includes(i)) return
      const p = this.at(i)
      // Used squares have sunk into the board.
      const x = p.x - k / 2 + 2, y = p.y - k / 2 + 2, col = u ? '#6B5342' : can.includes(i) ? C.yellow : (i + Math.floor(i / N)) % 2 ? '#E0B984' : '#FFF1D8'
      if (!u) box(ctx, x, y + 4, k - 4, k - 4, '#33261E', { r: 8 })
      box(ctx, x, y + (u ? 3 : 0), k - 4, k - 4, col, { stroke: 'rgba(36,33,59,0.55)', line: 2, r: 8 })
      box(ctx, x + 5, y + (u ? 6 : 3), k - 14, 4, u ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.55)', { r: 2 })
      if (!u && can.includes(i)) disc(ctx, p.x, p.y, 8, PLAYER_COLOR[s.turn], 3, false)
    })
    // Hoofprints where it has jumped, in the color of whoever sent it there.
    ;(this.hops ?? []).slice(-6).forEach((h, n, all) => {
      const p = this.at(h.from), q = this.at(h.to)
      for (const f of [0.25, 0.5, 0.75]) { const x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f, a = Math.atan2(q.y - p.y, q.x - p.x); ctx.beginPath(); ctx.arc(x, y, 5, a + 2.4, a + 2.4 + 4.6 - 1.2); ctx.lineCap = 'round'; ctx.lineWidth = 3.5; ctx.globalAlpha = 0.25 + (0.6 * (n + 1)) / all.length; ctx.strokeStyle = PLAYER_COLOR[h.pl]; ctx.stroke(); ctx.globalAlpha = 1 }
    })
    // The horse's head looks at whoever is to move; it leaps in an arc and stamps down.
    const u = Math.min(1, (this.time - (this.leapt ?? -9)) / 0.22), late = Math.min(1, Math.max(0, (this.time - (this.leapt ?? -9) - 0.22) / 0.3)), high = Math.sin(u * Math.PI) * 30, give = Math.sin(late * Math.PI * 2) * (1 - late) * 0.22
    disc(ctx, this.horse.x + high * 0.2, this.horse.y + 13 + high * 0.4, k * 0.3, 'rgba(36,24,16,0.35)', 0, false)
    ctx.save()
    ctx.translate(this.horse.x, this.horse.y - high)
    ctx.rotate(this.angle(s.turn) + Math.sin(u * Math.PI) * 0.25)
    ctx.scale((k / 60) * (1 + give), (k / 60) * (1 - give))
    ctx.beginPath()
    for (const [x, y] of [[-14, 22], [-12, 2], [-4, -14], [-2, -24], [6, -17], [16, -8], [22, 4], [16, 10], [6, 4], [10, 22]]) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = C.white
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.fill()
    // Mane, nostril and bridle.
    for (const [w, col] of [[9, C.ink], [5, '#B9794A']]) { ctx.beginPath(); ctx.moveTo(-3, -22); ctx.quadraticCurveTo(-15, -8, -14, 14); ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
    seg(ctx, 9, -13, 13, 9, '#FF7A6B', 3)
    disc(ctx, 5, -7, 2.8, C.ink, 0, false)
    disc(ctx, 18, 4, 1.4, C.ink, 0, false)
    ctx.restore()
    this.drawTurnText(ctx, s.turn, 60, `${can.length} jump${can.length === 1 ? '' : 's'} to choose from`)
    this.drawTurnBar(ctx, this.over || !can.length ? -1 : s.turn)
  }
}
