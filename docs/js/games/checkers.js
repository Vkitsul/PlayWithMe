// Checkers with Italian rules (dama italiana). Blue starts from the bottom.

import { buzz } from '../engine.js'
import { C, PLAYER_COLOR, circle } from '../draw.js'
import { puck, topSticker } from '../three-kit.js'
import { BoardScene } from './board.js'
import * as rules from '../rules/checkers.js'

export class Checkers extends BoardScene {
  get hint() { return 'Italian rules · capturing is compulsory · men cannot take kings' }

  build() {
    super.build()
    this.state = rules.initial()
    this.fading = []
    this.refresh()
  }

  refresh() {
    const st = rules.status(this.state)
    this.turn = this.state.turn
    this.moves = st.moves || []
    this.mustCapture = this.moves.some(m => m.captured.length)
    return st
  }

  drawStatic(ctx) {
    ctx.fillStyle = '#2B2D4F'
    ctx.fillRect(0, 0, this.w, this.h)
    // Pieces live on the squares rules.dark() picks, so those get the dark color.
    this.drawBoard(ctx, '#4F9E7A', '#FBE6C2')
  }

  makePiece(p) {
    const pl = rules.owner(p), color = PLAYER_COLOR[pl], king = rules.isKing(p)
    const m = puck(color, this.cell * 0.4, king ? 20 : 11, topSticker(color, king ? '♛\uFE0E' : '', C.yellow, '900 150px "Apple Symbols", "Segoe UI Symbol", serif'))
    m.userData.yaw = this.angle(pl)
    return m
  }

  drawPiece(ctx, p, x, y, alpha = 1) {
    this.pieces3D(k => this.makePiece(k)).put(p, { x, y }, 0, Math.max(0.01, alpha))
  }

  draw(ctx) {
    this.pieces3D(k => this.makePiece(k)).begin()
    this.drawMarks(ctx)
    // When a capture is compulsory, ring the pieces that can make it.
    if (this.mustCapture && !this.over) {
      for (const from of new Set(this.moves.map(m => m.from))) {
        const c = this.center(from)
        circle(ctx, c.x, c.y, this.cell * 0.47)
        ctx.strokeStyle = `rgba(255,201,61,${0.55 + 0.45 * Math.sin(this.time * 6)})`
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
    this.fading = this.fading.filter(f => this.time - f.t0 < 0.6)
    for (const f of this.fading) {
      const c = this.center(f.i)
      this.drawPiece(ctx, f.p, c.x, c.y, f.t0 > this.time ? 1 : 1 - (this.time - f.t0) / 0.6)
    }
    this.state.board.forEach((p, i) => {
      if (!p) return
      const c = this.animated(i)
      this.drawPiece(ctx, p, c.x, c.y)
    })
    this.v3.draw(ctx)
    this.drawTurn(ctx, pl => {
      if (this.over) return null
      if (pl !== this.turn) return 'Waiting…'
      return this.mustCapture ? 'You must capture!' : 'Your move'
    })
  }

  commit(chosen) {
    const m = chosen[0]
    const before = this.state.board
    this.state = rules.apply(this.state, m)
    this.last = { from: m.from, to: m.to }
    this.anim = { to: m.to, path: m.path, t0: this.time }
    // Taken pieces fade out once the jumping piece has passed over them.
    m.captured.forEach((i, k) => this.fading.push({ i, p: before[i], t0: this.time + 0.14 * (k + 1) }))
    buzz(m.captured.length ? 25 : 10)
    if (m.captured.length > 1) this.pop(`${m.captured.length}x!`, { players: [1 - this.turn], size: 40, color: C.yellow, hold: 0.3 })
    if (!rules.isKing(before[m.from]) && rules.isKing(this.state.board[m.to])) {
      this.pop('Crowned!', { players: [1 - this.turn], size: 38, color: C.yellow })
    }
    const st = this.refresh()
    if (st.winner !== undefined) this.finish(st.winner)
    else if (st.draw) {
      this.pop('Draw', { size: 40, hold: 1 })
      this.finish(null)
    }
  }
}
