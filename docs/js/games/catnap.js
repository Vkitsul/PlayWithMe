// Cat Nap (rules in rules/catnap.js). Tap a light cushion to lay your cat on it; dark ones are too close to another cat.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'
import * as rules from '../rules/catnap.js'

const { N } = rules

export class CatNap extends Scene {
  get countdown() { return false }
  get hint() { return 'Lay a cat on a cushion that touches no other cat · no cushion left and you lose' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.cell = Math.min((this.W - 30) / N, (this.field.h - 300) / N)
  }

  at(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell } }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const s = N * this.cell + 20
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#8A6BBF', { stroke: C.ink, line: 5, r: 20 })
  }

  touchDown(id, x, y) {
    // The board spans both halves, so a tap anywhere on it counts for the player to move.
    if (!this.live || this.over) return
    const i = this.s.board.findIndex((_, j) => { const p = this.at(j); return Math.abs(p.x - x) < this.cell / 2 && Math.abs(p.y - y) < this.cell / 2 })
    if (i < 0) return
    if (!rules.moves(this.s).includes(i)) {
      buzz(15)
      return sfx('tick')
    }
    this.s = rules.play(this.s, i)
    this.lain = { i, t: this.time }
    sfx('pop')
    buzz(6)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  /** A cat curled up asleep, seen by its own player: the tail round its body, breathing slowly. */
  cat(ctx, i, v) {
    const k = this.cell, p = this.at(i), since = this.time - (this.lain?.i === i ? this.lain.t : -9), u = Math.min(1, since / 0.18)
    const flop = u < 1 ? 0 : Math.sin(Math.min(1, (since - 0.18) / 0.35) * Math.PI * 2) * Math.max(0, 1 - (since - 0.18) / 0.35) * 0.25, breath = Math.sin(this.time * 2.2 + i) * 0.025, col = PLAYER_COLOR[v]
    ctx.save()
    ctx.translate(p.x, p.y - (1 - u * u) * 46)
    ctx.rotate(this.angle(v))
    ctx.scale(k / 58 * (1 + flop + breath), k / 58 * (1 - flop + breath))
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.ellipse(0, 6, 22, 16, 0, 0, Math.PI * 2)
    ctx.fillStyle = col
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = C.ink
    ctx.stroke()
    for (const x of [6, 12]) seg(ctx, x, -6, x + 3, 0, 'rgba(36,33,59,0.3)', 3)
    for (const [w, c] of [[11, C.ink], [5.5, col]]) { ctx.beginPath(); ctx.moveTo(20, 8); ctx.quadraticCurveTo(18, 24, -2, 20); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke() }
    for (const e of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(-9 + e * 11, -2)
      ctx.lineTo(-9 + e * 11, -17)
      ctx.lineTo(-9 + e * 1.5, -9)
      ctx.closePath()
      ctx.fillStyle = col
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
    disc(ctx, -9, 0, 12.5, col, 3, false)
    ctx.beginPath()
    for (const e of [-1, 1]) { ctx.moveTo(-9 + e * 5 - 2.5, 0); ctx.quadraticCurveTo(-9 + e * 5, 3, -9 + e * 5 + 2.5, 0) }
    ctx.lineWidth = 2.2
    ctx.strokeStyle = C.ink
    ctx.stroke()
    disc(ctx, -9, 4.5, 1.8, '#FFC2CF', 0, false)
    for (const e of [-1, 1]) seg(ctx, -9 + e * 5, 5, -9 + e * 12, 4 + e, 'rgba(36,33,59,0.55)', 1.2)
    const z = (this.time * 0.5 + i * 0.37) % 1
    label(ctx, 'z', 4 + z * 8, -12 - z * 14, 9 + z * 6, { alpha: Math.sin(z * Math.PI) })
    ctx.restore()
  }

  draw(ctx) {
    const s = this.s, k = this.cell, free = rules.moves(s)
    s.board.forEach((v, i) => {
      const p = this.at(i), open = free.includes(i), w = k - 7, col = v === 0 || v === 1 ? '#FFD3E1' : open ? '#FFF0CC' : '#7459A6'
      // A fat cushion: corners pulled out, a button and four creases.
      box(ctx, p.x - w / 2, p.y - w / 2 + 3, w, w, 'rgba(36,33,59,0.3)', { r: 16 })
      box(ctx, p.x - w / 2, p.y - w / 2, w, w, col, { stroke: C.ink, line: 3, r: 16 })
      box(ctx, p.x - w / 2 + 7, p.y - w / 2 + 5, w - 14, 5, 'rgba(255,255,255,0.5)', { r: 2.5 })
      if (v === null) {
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) seg(ctx, p.x + dx * 5, p.y + dy * 5, p.x + dx * 13, p.y + dy * 13, 'rgba(36,33,59,0.18)', 3)
        disc(ctx, p.x, p.y, 4, open ? '#F2B632' : '#5A4388', 2, false)
      } else if (v === 'pot') {
        for (let q = 0; q < 7; q++) { const a = q * 0.9 + Math.sin(this.time * 1.2 + q) * 0.06; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(k * 0.2, 0, k * 0.17, k * 0.085, 0, 0, Math.PI * 2); ctx.fillStyle = q % 2 ? '#5FA35A' : '#7BC46B'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore() }
        disc(ctx, p.x, p.y, 7, '#FF9EC4', 3, false)
        disc(ctx, p.x, p.y, 3, C.yellow, 0, false)
      }
    })
    // Cats last, they hang over the edges of their cushions.
    s.board.forEach((v, i) => { if (v === 0 || v === 1) this.cat(ctx, i, v) })
    this.drawTurnText(ctx, s.turn, 60, `${free.length} cushion${free.length === 1 ? '' : 's'} left`)
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
