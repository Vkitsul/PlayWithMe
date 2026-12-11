// Black Path (rules in rules/blackpath.js): lay a tile where the path points; the path runs on through it. Whoever
// runs it off the board loses.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label } from '../draw.js'
import * as rules from '../rules/blackpath.js'

const { N, TILES } = rules
const MID = [[0, -1], [1, 0], [0, 1], [-1, 0]]

export class BlackPath extends Scene {
  get countdown() { return false }
  get hint() { return 'Pick a tile for the glowing square · the path runs on through it · whoever runs it off the board loses' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.k = Math.min((this.W - 30) / N, 50)
  }

  drawStatic(ctx) { this.tabletop(ctx, 'cafe') }

  cellXY(i) { return { x: this.w / 2 + ((i % N) - (N - 1) / 2) * this.k, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.k } }

  /** One piece of path from side a to side b of a tile of size k at x, y. */
  arc(ctx, x, y, k, a, b, color, lw) {
    const h = k / 2
    ctx.beginPath()
    ctx.moveTo(x + MID[a][0] * h, y + MID[a][1] * h)
    ctx.quadraticCurveTo(x, y, x + MID[b][0] * h, y + MID[b][1] * h)
    ctx.lineWidth = lw
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    ctx.stroke()
  }

  tile(ctx, x, y, k, type, fill = '#FFF4DE') {
    box(ctx, x - k / 2 + 1, y - k / 2 + 1, k - 2, k - 2, fill, { stroke: C.ink, line: 2, r: 5 })
    for (const a of [0, 1, 2, 3]) if (a < TILES[type][a]) this.arc(ctx, x, y, k, a, TILES[type][a], '#C9B79C', 4)
  }

  /** The three choices sit in a row in the player's own half. */
  choice(pl, type) { return this.sp(this.W / 2 + (type - 1) * 90, 130, pl) }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || pl !== this.s.turn) return
    const type = [0, 1, 2].find(t => {
      const p = this.choice(pl, t)
      return Math.abs(p.x - x) < 40 && Math.abs(p.y - y) < 40
    })
    if (type === undefined) return
    sfx('tap')
    buzz(8)
    this.s = rules.play(this.s, rules.moves(this.s)[type])
    this.turn = this.s.turn
    const w = rules.winner(this.s)
    if (w === null) return
    sfx('boom')
    this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[w], C.white, C.yellow], 30)
    this.finish(w)
  }

  draw(ctx) {
    const s = this.s, k = this.k, t = this.time
    const S = N * k + 12
    box(ctx, this.w / 2 - S / 2, this.midY - S / 2, S, S, '#6B4A3A', { stroke: C.ink, line: 5, r: 14 })
    for (let i = 0; i < N * N; i++) {
      const p = this.cellXY(i)
      if (s.board[i] >= 0) this.tile(ctx, p.x, p.y, k, s.board[i])
      else box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, s.at?.cell === i ? `rgba(255,201,61,${0.55 + Math.sin(t * 6) * 0.25})` : 'rgba(255,255,255,0.12)', { r: 5 })
    }
    // Where the path comes in, then the path so far, the newest part on top.
    const start = this.cellXY(rules.START.cell)
    box(ctx, start.x - k / 2 - 14, start.y - 4, 16, 8, C.ink, { r: 4 })
    for (const p of s.trail) {
      const q = this.cellXY(p.cell)
      this.arc(ctx, q.x, q.y, k, p.enter, p.exit, C.ink, 7)
    }
    if (s.at) {
      const q = this.cellXY(s.at.cell), h = k / 2
      ctx.beginPath()
      ctx.arc(q.x + MID[s.at.enter][0] * h, q.y + MID[s.at.enter][1] * h, 6 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2)
      ctx.fillStyle = C.ink
      ctx.fill()
    }
    for (const pl of PLAYERS) {
      if (this.over || pl !== s.turn) continue
      for (const type of [0, 1, 2]) {
        const p = this.choice(pl, type)
        this.tile(ctx, p.x, p.y, 64, type, '#FFFDF7')
      }
    }
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, 'Pick a tile')
  }
}
