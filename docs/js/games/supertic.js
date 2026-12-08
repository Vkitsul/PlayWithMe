// Super Tic-Tac-Toe (rules in rules/supertic.js): nine little boards in one big one. Where you play sends your
// opponent to that little board. Win three little boards in a row.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, seg } from '../draw.js'
import * as rules from '../rules/supertic.js'

export class SuperTicTacToe extends Scene {
  get countdown() { return false }
  get hint() { return 'Your square sends them to that little board · win three boards in a row' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    const size = Math.min(this.W - 16, this.field.h - 220)
    this.big = size / 3
    this.gap = Math.max(6, size * 0.03)
    this.k = (this.big - this.gap) / 3
    this.last = -1
  }

  /** Center of square k of little board b. */
  at(b, k) {
    const bx = this.w / 2 + (b % 3 - 1) * this.big, by = this.midY + (Math.floor(b / 3) - 1) * this.big
    return { x: bx + (k % 3 - 1) * this.k, y: by + (Math.floor(k / 3) - 1) * this.k }
  }

  boardCenter(b) { return this.at(b, 4) }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    const s = this.big * 3 + 16
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2 + 6, s, s, 'rgba(10,10,30,0.4)', { r: 20 })
    box(ctx, this.w / 2 - s / 2, this.midY - s / 2, s, s, '#F7F1E3', { stroke: C.ink, line: 5, r: 20 })
  }

  mark(ctx, x, y, r, pl, alpha = 1) {
    ctx.globalAlpha = alpha
    if (pl === 0) {
      seg(ctx, x - r, y - r, x + r, y + r, C.ink, r * 0.5 + 3)
      seg(ctx, x - r, y + r, x + r, y - r, C.ink, r * 0.5 + 3)
      seg(ctx, x - r, y - r, x + r, y + r, PLAYER_COLOR[0], r * 0.5)
      seg(ctx, x - r, y + r, x + r, y - r, PLAYER_COLOR[0], r * 0.5)
    } else {
      circle(ctx, x, y, r)
      ctx.lineWidth = r * 0.5 + 3
      ctx.strokeStyle = C.ink
      ctx.stroke()
      ctx.lineWidth = r * 0.5
      ctx.strokeStyle = PLAYER_COLOR[1]
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  draw(ctx) {
    const s = this.s, t = this.time, k = this.k, live = new Set(this.over ? [] : rules.moves(s).map(i => Math.floor(i / 9)))
    for (let b = 0; b < 9; b++) {
      const c = this.boardCenter(b), half = (this.big - this.gap) / 2
      const glow = live.has(b) ? 0.5 + 0.5 * Math.sin(t * 5) : 0
      box(ctx, c.x - half, c.y - half, half * 2, half * 2, live.has(b) ? `rgba(255,201,61,${0.25 + glow * 0.25})` : 'rgba(36,33,59,0.05)', { r: 10 })
      for (const d of [-0.5, 0.5]) {
        seg(ctx, c.x + d * k, c.y - half + 6, c.x + d * k, c.y + half - 6, 'rgba(36,33,59,0.55)', 3)
        seg(ctx, c.x - half + 6, c.y + d * k, c.x + half - 6, c.y + d * k, 'rgba(36,33,59,0.55)', 3)
      }
      for (let q = 0; q < 9; q++) {
        const v = s.cells[b * 9 + q]
        if (v < 0) continue
        const p = this.at(b, q), pop = b * 9 + q === this.last ? 1 + Math.max(0, 0.4 - (t - this.lastAt) * 2) : 1
        this.mark(ctx, p.x, p.y, k * 0.26 * pop, v, s.boards[b] >= 0 ? 0.35 : 1)
      }
      if (s.boards[b] === 0 || s.boards[b] === 1) this.mark(ctx, c.x, c.y, half * 0.7, s.boards[b])
    }
    // The big grid between the little boards.
    for (const d of [-0.5, 0.5]) {
      const L = this.big * 1.5 - 4
      seg(ctx, this.w / 2 + d * this.big, this.midY - L, this.w / 2 + d * this.big, this.midY + L, C.ink, 5)
      seg(ctx, this.w / 2 - L, this.midY + d * this.big, this.w / 2 + L, this.midY + d * this.big, C.ink, 5)
    }
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 56, s.next >= 0 ? 'Play in the glowing board' : 'Play in any glowing board')
    for (const pl of PLAYERS) {
      const p = this.sp(34, 56, pl)
      this.mark(ctx, p.x, p.y, 11, pl)
    }
  }

  touchDown(id, x, y) {
    if (this.over) return
    const s = this.s
    const i = rules.moves(s).find(i => {
      const p = this.at(Math.floor(i / 9), i % 9)
      return Math.abs(p.x - x) < this.k / 2 + 2 && Math.abs(p.y - y) < this.k / 2 + 2
    })
    if (i === undefined) return
    const b = Math.floor(i / 9), pl = s.turn, had = s.boards[b]
    this.s = rules.play(s, i)
    this.last = i
    this.lastAt = this.time
    sfx('tap')
    buzz(8)
    if (had === -1 && this.s.boards[b] === pl) {
      const c = this.boardCenter(b)
      this.confetti(c.x, c.y, [PLAYER_COLOR[pl], C.white, C.yellow], 16)
      sfx('pop')
    }
    const won = rules.winner(this.s)
    if (won === null) return
    if (won < 0) {
      this.pop('A draw', { size: 36, hold: 1 })
      return this.finish(null)
    }
    this.pop('Three boards!', { players: [won], size: 36, color: C.yellow, hold: 1 })
    this.finish(won)
  }
}
