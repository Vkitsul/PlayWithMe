// Reversi with the standard rules. Blue moves first; legal moves are shown as dots.

import { other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, circle } from '../draw.js'
import { puck } from '../three-kit.js'
import { BoardScene } from './board.js'
import * as rules from '../rules/reversi.js'

export class Reversi extends BoardScene {
  get hint() { return 'Trap a line of the other color to flip it · most discs wins' }

  build() {
    super.build()
    this.state = rules.initial()
    this.turn = 0
    this.legal = rules.moves(this.state.board, 0)
    this.flip = new Map()
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#2B2D4F'
    ctx.fillRect(0, 0, this.w, this.h)
    this.drawBoard(ctx, '#3DAA6E', '#349A62')
  }

  draw(ctx) {
    const pool = this.pieces3D(pl => puck(PLAYER_COLOR[pl], this.cell * 0.4, 9))
    pool.begin()
    this.state.board.forEach((pl, i) => {
      if (pl === -1) return
      const c = this.center(i)
      // A flipping disc jumps up, turns over, and lands in the new color.
      const f = this.flip.get(i)
      const k = f ? Math.max(0, Math.min(1, (this.time - f.t0) / 0.35)) : 1
      const shown = k < 0.5 ? other(pl) : pl
      const m = pool.put(shown, c, Math.sin(k * Math.PI) * 26)
      m.rotation.x = k < 0.5 ? k * Math.PI : (k - 1) * Math.PI
      if (f && k >= 1) this.flip.delete(i)
    })
    if (!this.over) for (const i of this.legal) {
      const c = this.center(i)
      circle(ctx, c.x, c.y, this.cell * 0.14)
      ctx.fillStyle = 'rgba(36,33,59,0.4)'
      ctx.fill()
    }
    this.v3.draw(ctx)
    const counts = [0, 1].map(pl => rules.count(this.state.board, pl))
    this.drawScore(ctx, counts, this.infoY - 22, 28)
    this.drawTurn(ctx, pl => (this.over ? null : pl === this.turn ? 'Your move' : 'Waiting…'))
  }

  touchDown(id, x, y) {
    if (this.over || this.flip.size) return
    const i = this.cellAt(x, y)
    if (!this.legal.includes(i)) return
    const mover = this.turn
    const next = rules.play(this.state, i)
    next.flipped.forEach((j, k) => this.flip.set(j, { t0: this.time + k * 0.04 }))
    this.state = { board: next.board, turn: next.turn }
    this.turn = next.turn
    this.legal = rules.moves(next.board, next.turn)
    buzz(next.flipped.length > 3 ? 25 : 10)
    if (next.flipped.length >= 5) this.pop(`${next.flipped.length} flipped!`, { players: [mover], size: 30, color: C.yellow, hold: 0.3 })
    if (next.passed) this.pop('No moves: pass', { players: [other(mover)], size: 30 })
    if (next.over) {
      const counts = [0, 1].map(pl => rules.count(next.board, pl))
      this.finish(counts[0] === counts[1] ? null : counts[0] > counts[1] ? 0 : 1)
    }
  }
}
