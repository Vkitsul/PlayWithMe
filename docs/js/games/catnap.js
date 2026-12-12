// Cat Nap (rules in rules/catnap.js). Tap a light cushion to lay your cat on it; dark ones are too close to another cat.

import { Scene, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc } from '../draw.js'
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
    sfx('pop')
    buzz(6)
    const won = rules.winner(this.s)
    if (won !== null) return this.finish(won)
    this.turn = this.s.turn
  }

  draw(ctx) {
    const s = this.s, k = this.cell, free = rules.moves(s)
    s.board.forEach((v, i) => {
      const p = this.at(i)
      box(ctx, p.x - k / 2 + 4, p.y - k / 2 + 4, k - 8, k - 8, v === 0 || v === 1 ? '#FFE2EC' : free.includes(i) ? '#FFF3D6' : '#7459A6', { stroke: C.ink, line: 3, r: 14 })
      if (v === 'pot') {
        for (const [dx, dy] of [[-8, -6], [8, -6], [0, 8]]) disc(ctx, p.x + dx, p.y + dy, 9, '#5FA35A', 3, false)
        disc(ctx, p.x, p.y, 7, '#FF9EC4', 3, false)
      } else if (v !== null) {
        const a = this.angle(v), up = v ? 1 : -1
        for (const e of [-1, 1]) {
          ctx.beginPath()
          ctx.moveTo(p.x + e * k * 0.3, p.y + up * k * 0.04)
          ctx.lineTo(p.x + e * k * 0.28, p.y + up * k * 0.38)
          ctx.lineTo(p.x + e * k * 0.06, p.y + up * k * 0.26)
          ctx.closePath()
          ctx.fillStyle = PLAYER_COLOR[v]
          ctx.fill()
          ctx.lineWidth = 4
          ctx.strokeStyle = C.ink
          ctx.stroke()
        }
        blob(ctx, p.x, p.y, k * 0.3, PLAYER_COLOR[v], { angle: a, blink: true })
      }
    })
    this.drawTurnText(ctx, s.turn, 60, `${free.length} cushion${free.length === 1 ? '' : 's'} left`)
    this.drawTurnBar(ctx, this.over ? -1 : s.turn)
  }
}
