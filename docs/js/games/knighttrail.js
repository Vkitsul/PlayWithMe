// Knight's Trail (rules in rules/knighttrail.js). Tap a lit square to jump the knight there.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc } from '../draw.js'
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
    this.s = rules.play(this.s, i)
    const p = this.at(i)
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
      box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, u ? '#7A6250' : can.includes(i) ? C.yellow : (i + Math.floor(i / N)) % 2 ? '#E8C79A' : '#FFF1D8', { r: 8 })
      if (!u && can.includes(i)) disc(ctx, p.x, p.y, 8, PLAYER_COLOR[s.turn], 3, false)
    })
    // The horse's head looks at whoever is to move.
    ctx.save()
    ctx.translate(this.horse.x, this.horse.y)
    ctx.rotate(this.angle(s.turn))
    ctx.scale(k / 60, k / 60)
    ctx.beginPath()
    for (const [x, y] of [[-14, 22], [-12, 2], [-4, -14], [-2, -24], [6, -17], [16, -8], [22, 4], [16, 10], [6, 4], [10, 22]]) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = C.white
    ctx.lineJoin = 'round'
    ctx.lineWidth = 5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.fill()
    disc(ctx, 5, -7, 2.5, C.ink, 0, false)
    ctx.restore()
    this.drawTurnText(ctx, s.turn, 60, `${can.length} jump${can.length === 1 ? '' : 's'} to choose from`)
    this.drawTurnBar(ctx, this.over || !can.length ? -1 : s.turn)
  }
}
