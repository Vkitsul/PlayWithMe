// Chess with full rules. Blue plays the bottom (moves first), Red the top. Pieces face their owner.

import { PLAYERS, buzz } from '../engine.js'
import { C, PLAYER_COLOR } from '../draw.js'
import { puck, topSticker } from '../three-kit.js'
import { BoardScene } from './board.js'
import * as rules from '../rules/chess.js'

const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟', e: '♝', m: '♛' }
const PROMOS = ['q', 'r', 'b', 'n']

export class Chess extends BoardScene {
  get hint() { return 'Tap a piece, then where it goes · Blue starts' }

  build() {
    super.build()
    this.state = rules.fromFEN(rules.START)
    this.taken = [[], []]
    this.promo = null
    this.refresh()
  }

  refresh() {
    const st = rules.status(this.state)
    this.turn = this.state.turn
    this.moves = st.moves || []
    this.check = !!st.check
    return st
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'room')
    this.drawBoard(ctx, '#F4DDB4', '#B98A5E')
  }

  makePiece(p) {
    const pl = rules.colorOf(p), color = PLAYER_COLOR[pl]
    const glyph = GLYPH[rules.typeOf(p)] + '\uFE0E'
    // Taller pieces for the important ones, so the board reads at a glance.
    const height = { k: 22, q: 20, r: 16, b: 16, n: 16, p: 12, e: 16, m: 16 }[rules.typeOf(p)]
    const m = puck(color, this.cell * 0.4, height, topSticker(color, glyph, '#FFFFFF', '900 170px "Apple Symbols", "Segoe UI Symbol", serif'))
    m.userData.yaw = this.angle(pl)
    return m
  }

  drawPiece(ctx, p, x, y, scale = 1) {
    this.pieces3D(k => this.makePiece(k)).put(p, { x, y }, 0, scale)
  }

  draw(ctx) {
    this.pieces3D(k => this.makePiece(k)).begin()
    this.drawMarks(ctx)
    if (this.check && !this.over) {
      const k = this.center(rules.kingOf(this.state.board, this.turn))
      ctx.fillStyle = `rgba(255,90,107,${0.35 + 0.2 * Math.sin(this.time * 8)})`
      ctx.fillRect(k.x - this.cell / 2, k.y - this.cell / 2, this.cell, this.cell)
    }
    this.state.board.forEach((p, i) => {
      if (!p) return
      const c = this.animated(i)
      this.drawPiece(ctx, p, c.x, c.y)
    })
    for (const pl of PLAYERS) {
      // Pieces this player has captured, in a row in their info area.
      this.taken[pl].forEach((p, k) => {
        const c = this.sp(this.W / 2 + (k % 8 - 3.5) * 24, this.infoY - 18 - Math.floor(k / 8) * 24, pl)
        this.drawPiece(ctx, p, c.x, c.y, 0.45)
      })
    }
    if (this.promo) {
      PROMOS.forEach((t, k) => {
        const c = this.promoAt(k)
        this.drawPiece(ctx, this.turn === 0 ? t.toUpperCase() : t, c.x, c.y, 1.15)
      })
    }
    this.v3.draw(ctx)
    this.drawTurn(ctx, pl => {
      if (this.over) return null
      if (pl !== this.turn) return 'Waiting…'
      if (this.promo) return 'Promote to:'
      return this.check ? 'Check! Your move' : 'Your move'
    })
  }

  promoAt(k) { return this.sp(this.W / 2 + (k - 1.5) * 60, this.infoY - 26, this.turn) }

  tapExtra(x, y) {
    if (!this.promo) return false
    const k = PROMOS.findIndex((_, i) => {
      const c = this.promoAt(i)
      return Math.hypot(c.x - x, c.y - y) < 28
    })
    if (k >= 0) {
      const m = this.promo.find(m => m.promo === PROMOS[k])
      this.promo = null
      this.play(m)
    }
    return true
  }

  commit(chosen) {
    if (chosen.length > 1) this.promo = chosen
    else this.play(chosen[0])
  }

  play(m) {
    const mover = this.turn
    this.state = rules.play(this.state, m)
    if (this.state.captured) this.taken[mover].push(this.state.captured)
    this.last = m
    this.anim = { to: m.to, path: [m.from, m.to], t0: this.time }
    buzz(this.state.captured ? 25 : 10)
    const st = this.refresh()
    if (st.winner !== undefined) {
      this.pop(st.text ?? 'Checkmate!', { size: 44, color: C.yellow, hold: 1 })
      this.finish(st.winner)
    } else if (st.draw) {
      this.pop(st.draw, { size: 34, hold: 1 })
      this.finish(null)
    } else if (st.check) this.pop('Check!', { players: [this.turn], size: 40, color: C.yellow })
    if (m.castle) this.pop('Castle!', { players: [mover], size: 30, hold: 0.3 })
  }
}
