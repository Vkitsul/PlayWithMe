// Tic-Tac-Toe: Blue plays X, Red plays O. First to win 3 rounds; the starter alternates.

import { Scene, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, box, seg, circle } from '../draw.js'
import { winLine, full } from '../rules/tictactoe.js'

const WIN = 3

export class TicTacToe extends Scene {
  get countdown() { return false }
  get hint() { return `Three in a row · first to ${WIN} rounds` }

  build() {
    this.cell = Math.min(this.W - 60, this.field.h * 0.5) / 3
    this.bx = this.field.x + (this.W - this.cell * 3) / 2
    this.by = this.midY - this.cell * 1.5
    this.score = [0, 0]
    this.starter = Math.random() < 0.5 ? 0 : 1
    this.newRound()
  }

  newRound() {
    this.board = Array(9).fill(-1)
    this.grow = Array(9).fill(1)
    this.turn = this.starter
    this.line = null
    this.locked = false
  }

  center(i) { return { x: this.bx + ((i % 3) + 0.5) * this.cell, y: this.by + (Math.floor(i / 3) + 0.5) * this.cell } }

  drawStatic(ctx) {
    ctx.fillStyle = '#FFF3DE'
    ctx.fillRect(0, 0, this.w, this.h)
    box(ctx, this.bx - 14, this.by - 14, this.cell * 3 + 28, this.cell * 3 + 28, C.white, { stroke: C.ink, line: 4, r: 22 })
    for (let k = 1; k < 3; k++) {
      seg(ctx, this.bx + k * this.cell, this.by + 8, this.bx + k * this.cell, this.by + this.cell * 3 - 8, C.ink, 6)
      seg(ctx, this.bx + 8, this.by + k * this.cell, this.bx + this.cell * 3 - 8, this.by + k * this.cell, C.ink, 6)
    }
  }

  drawMark(ctx, pl, c, s) {
    const r = this.cell * 0.3 * s
    if (pl === 0) {
      for (const [w, col] of [[16, C.ink], [10, PLAYER_COLOR[0]]]) {
        seg(ctx, c.x - r, c.y - r, c.x + r, c.y + r, col, w)
        seg(ctx, c.x + r, c.y - r, c.x - r, c.y + r, col, w)
      }
    } else {
      circle(ctx, c.x, c.y, r)
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 16
      ctx.stroke()
      ctx.strokeStyle = PLAYER_COLOR[1]
      ctx.lineWidth = 10
      ctx.stroke()
    }
  }

  draw(ctx) {
    this.board.forEach((pl, i) => { if (pl !== -1) this.drawMark(ctx, pl, this.center(i), this.grow[i]) })
    if (this.line) {
      const a = this.center(this.line[0]), b = this.center(this.line[2])
      seg(ctx, a.x, a.y, b.x, b.y, `rgba(255,201,61,${0.7 + 0.3 * Math.sin(this.time * 8)})`, 12)
    }
    this.drawTurnBar(ctx, this.locked ? -1 : this.turn)
    this.drawTurnText(ctx, this.locked ? -1 : this.turn, (this.H - this.cell * 1.5) / 2 + 30)
    this.drawScore(ctx, this.score, (this.H - this.cell * 1.5) / 2 - 20, 30)
  }

  touchDown(id, x, y) {
    if (this.over || this.locked) return
    const c = Math.floor((x - this.bx) / this.cell), r = Math.floor((y - this.by) / this.cell)
    if (c < 0 || c > 2 || r < 0 || r > 2) return
    const i = r * 3 + c
    if (this.board[i] !== -1) return
    this.board[i] = this.turn
    this.grow[i] = 0.2
    this.tween(this.grow, i, 1, 0.18)
    buzz(10)
    const line = winLine(this.board)
    if (line) return this.roundOver(this.turn, line)
    if (full(this.board)) return this.roundOver(null)
    this.turn = other(this.turn)
  }

  roundOver(winner, line) {
    this.locked = true
    this.line = line
    if (winner === null) this.pop('Draw', { size: 40 })
    else {
      this.score[winner]++
      this.pop('Three in a row!', { players: [winner], size: 34, color: C.yellow })
      const c = this.center(line[1])
      this.confetti(c.x, c.y, [PLAYER_COLOR[winner], C.yellow, C.white])
      buzz(30)
      if (this.score[winner] >= WIN) return this.finish(winner)
    }
    this.starter = other(this.starter)
    this.after(1.4, () => this.newRound())
  }
}
