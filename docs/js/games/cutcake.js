// Cutcake (rules in rules/cutcake.js): Blue cuts pieces top to bottom, Red side to side. No cut left, you lose.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'
import * as rules from '../rules/cutcake.js'

const { COLS, ROWS } = rules

export class Cutcake extends Scene {
  get countdown() { return false }
  get hint() { return 'Blue cuts pieces top to bottom, Red side to side, along the grooves · whoever cannot cut loses' }

  build() {
    this.s = rules.initial(Math.random() < 0.5 ? 0 : 1)
    this.turn = this.s.turn
    this.k = Math.min((this.w - 60) / COLS, (this.field.h - 300) / ROWS, 56)
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  /** Screen rectangle of a piece; cut pieces drift apart a little. */
  rect(p) {
    const k = this.k, gap = 6, x0 = this.w / 2 - (COLS * k) / 2, y0 = this.midY - (ROWS * k) / 2
    return { x: x0 + p.x * k + (p.x + p.w / 2 - COLS / 2) * gap * 0.5, y: y0 + p.y * k + (p.y + p.h / 2 - ROWS / 2) * gap * 0.5, w: p.w * k, h: p.h * k }
  }

  /** The cut a tap means: the piece under it and the nearest groove the player may cut. */
  cutAt(x, y) {
    const s = this.s, k = this.k
    for (const [i, p] of s.pieces.entries()) {
      const r = this.rect(p)
      if (x < r.x - 8 || x > r.x + r.w + 8 || y < r.y - 8 || y > r.y + r.h + 8) continue
      const n = s.turn ? p.h : p.w, at = Math.round(s.turn ? (y - r.y) / k : (x - r.x) / k)
      if (at >= 1 && at < n) return { p: i, at }
    }
    return null
  }

  /** The bar spans both halves, so whoever's turn it is may cut anywhere on it. */
  touchDown(id, x, y) {
    if (!this.live || this.over) return
    const m = this.cutAt(x, y)
    if (!m) return
    sfx('splat')
    buzz(10)
    this.s = rules.play(this.s, m)
    this.turn = this.s.turn
    const w = rules.winner(this.s)
    if (w !== null) {
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[w], C.white, C.yellow], 30)
      this.finish(w)
    }
  }

  draw(ctx) {
    const s = this.s, k = this.k
    for (const p of s.pieces) {
      const r = this.rect(p)
      box(ctx, r.x, r.y + 5, r.w, r.h, '#4A2A1A', { r: 6 })
      box(ctx, r.x, r.y, r.w, r.h, '#7A4523', { stroke: C.ink, line: 3, r: 6 })
      for (let c = 1; c < p.w; c++) seg(ctx, r.x + c * k, r.y + 4, r.x + c * k, r.y + r.h - 4, s.turn === 0 && !this.over ? '#C98A4A' : '#5C321A', 2.5)
      for (let q = 1; q < p.h; q++) seg(ctx, r.x + 4, r.y + q * k, r.x + r.w - 4, r.y + q * k, s.turn === 1 && !this.over ? '#C98A4A' : '#5C321A', 2.5)
    }
    for (const pl of PLAYERS) {
      const a = this.angle(pl), t = this.sp(this.W / 2, 90, pl)
      const n = rules.moves({ ...s, turn: pl }).length
      label(ctx, `${pl ? 'You cut side to side' : 'You cut top to bottom'} · ${n} cuts open`, t.x, t.y, 15, { angle: a, alpha: 0.85 })
    }
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, 'Cut a piece')
  }
}
