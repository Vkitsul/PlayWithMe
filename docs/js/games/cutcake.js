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
    // Crumbs fly along the cut.
    const cut = this.rect(this.s.pieces[m.p])
    for (let k = 0; k < 6; k++) { const v = (k + 0.5) / 6; this.puff(this.s.turn ? cut.x + cut.w * v : cut.x + m.at * this.k, this.s.turn ? cut.y + m.at * this.k : cut.y + cut.h * v, '#8A5230', 5, 3) }
    this.knife = { ...cut, at: m.at, pl: this.s.turn, t: this.time }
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
      // A new piece starts where it was cut and slides to its place on a spring.
      const to = this.rect(p), key = `${p.x},${p.y},${p.w},${p.h}`, at = (this.slid ??= new Map()), q = at.get(key) ?? { x: to.x + (this.w / 2 - to.x - to.w / 2) * 0.09, y: to.y + (this.midY - to.y - to.h / 2) * 0.05, vx: 0, vy: 0, t: this.time }, dt = Math.min(0.03, Math.max(0, this.time - q.t))
      at.set(key, q)
      q.t = this.time
      q.vx += ((to.x - q.x) * 190 - q.vx * 11) * dt
      q.vy += ((to.y - q.y) * 190 - q.vy * 11) * dt
      q.x += q.vx * dt
      q.y += q.vy * dt
      const r = { x: q.x, y: q.y, w: to.w, h: to.h }
      box(ctx, r.x, r.y + 6, r.w, r.h, '#4A2A1A', { stroke: C.ink, line: 3, r: 7 })
      box(ctx, r.x, r.y, r.w, r.h, '#7A4523', { stroke: C.ink, line: 3, r: 7 })
      // Every square is a raised block that catches the light at the top and left.
      for (let c = 0; c < p.w; c++) for (let q = 0; q < p.h; q++) {
        const x = r.x + c * k + 5, y = r.y + q * k + 5, s = k - 10
        box(ctx, x, y, s, s, '#5E3218', { r: 5 })
        box(ctx, x, y, s - 2.5, s - 2.5, '#A2643A', { r: 5 })
        box(ctx, x + 3, y + 3, s - 6, s - 6, '#8A5029', { r: 3.5 })
        box(ctx, x + 6, y + 6, s * 0.4, 3, 'rgba(255,230,200,0.45)', { r: 1.5 })
      }
      for (let c = 1; c < p.w; c++) seg(ctx, r.x + c * k, r.y + 4, r.x + c * k, r.y + r.h - 4, s.turn === 0 && !this.over ? '#FFC98A' : '#4A2814', 2.5)
      for (let q = 1; q < p.h; q++) seg(ctx, r.x + 4, r.y + q * k, r.x + r.w - 4, r.y + q * k, s.turn === 1 && !this.over ? '#FFC98A' : '#4A2814', 2.5)
    }
    // The knife goes through and away.
    const n = this.knife, u = n ? (this.time - n.t) / 0.4 : 1
    if (u < 1) {
      ctx.save()
      ctx.globalAlpha = 1 - u
      ctx.translate(n.pl ? n.x + n.w * u * 1.1 : n.x + n.at * k, n.pl ? n.y + n.at * k : n.y + n.h * u * 1.1)
      ctx.rotate(n.pl ? 0 : Math.PI / 2)
      box(ctx, -62, -7, 62, 14, '#E4E9F4', { stroke: C.ink, line: 3.5, r: 7 })
      box(ctx, -100, -6, 40, 12, PLAYER_COLOR[n.pl], { stroke: C.ink, line: 3.5, r: 6 })
      ctx.restore()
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
