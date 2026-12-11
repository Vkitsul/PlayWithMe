// Hasami Shogi (rules in rules/hasami.js): slide a piece like a rook, trap enemy pieces between two of yours to take
// them. First to take five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, label } from '../draw.js'
import * as rules from '../rules/hasami.js'

const STEP = 0.22

export class HasamiShogi extends Scene {
  get countdown() { return false }
  get hint() { return 'Slide like a rook · trap enemy pieces between two of yours' }
  get rules() { return rules }

  status(pl) { return `Taken ${this.s.taken[pl]} of ${this.rules.GOAL}` }

  build() {
    this.s = this.rules.initial(Math.random() < 0.5 ? 0 : 1)
    const { N } = this.rules
    this.cell = Math.min((this.W - 20) / N, (this.field.h - 220) / N)
    this.pick = null
    this.walk = null
  }

  at(i) {
    const { N } = this.rules
    return { x: this.w / 2 + (i % N - (N - 1) / 2) * this.cell, y: this.midY + (Math.floor(i / N) - (N - 1) / 2) * this.cell }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'tea')
    const { N } = this.rules, k = this.cell, sw = N * k, x = this.w / 2 - sw / 2, y = this.midY - sw / 2
    box(ctx, x - 12, y - 2, sw + 24, sw + 24, 'rgba(20,20,50,0.4)', { r: 18 })
    box(ctx, x - 12, y - 12, sw + 24, sw + 24, '#E9C27A', { stroke: C.ink, line: 5, r: 18 })
    ctx.strokeStyle = 'rgba(90,55,20,0.55)'
    ctx.lineWidth = 2
    for (let j = 0; j <= N; j++) {
      ctx.beginPath()
      ctx.moveTo(x + j * k, y)
      ctx.lineTo(x + j * k, y + sw)
      ctx.moveTo(x, y + j * k)
      ctx.lineTo(x + sw, y + j * k)
      ctx.stroke()
    }
  }

  draw(ctx) {
    const t = this.time, k = this.cell, s = this.s, busy = this.walk || this.over
    if (!busy && this.pick !== null) for (const i of this.rules.moves(s, this.pick)) {
      const q = this.at(i)
      circle(ctx, q.x, q.y, k * 0.13 + Math.sin(t * 6 + i) * 1.2)
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.fill()
    }
    s.board.forEach((pl, i) => {
      if (pl < 0 || this.walk?.from === i) return
      const p = this.at(i), up = this.pick === i ? 6 + Math.sin(t * 8) * 3 : this.over && this.won === pl ? Math.abs(Math.sin(t * 7 + i)) * 8 : 0
      this.piece(ctx, p.x, p.y - up, pl, i)
    })
    const w = this.walk
    if (w) {
      const f = Math.min(1, (t - w.t0) / STEP), a = this.at(w.from), b = this.at(w.to)
      this.piece(ctx, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f - Math.sin(f * Math.PI) * 10, w.pl, w.from)
    }
    const turn = this.over ? -1 : s.turn
    this.drawTurnBar(ctx, turn)
    this.drawTurnText(ctx, turn, 46, this.pick === null ? 'Pick a piece' : 'Slide it')
    for (const pl of PLAYERS) {
      const p = this.sp(this.W / 2, 82, pl)
      label(ctx, this.status(pl), p.x, p.y, 16, { angle: this.angle(pl), alpha: 0.9, fill: s.taken?.[pl] >= this.rules.GOAL - 1 ? C.yellow : C.white })
    }
  }

  piece(ctx, x, y, pl, i) {
    blob(ctx, x, y, this.cell * 0.4, PLAYER_COLOR[pl], { angle: this.angle(pl), blink: (this.time + i * 0.37) % 4 > 3.88 })
  }

  near(x, y, ok) {
    let best = null
    for (let i = 0; i < this.rules.SIZE; i++) {
      const p = this.at(i), d = Math.hypot(p.x - x, p.y - y)
      if (d < this.cell * 0.72 && ok(i) && (!best || d < best.d)) best = { i, d }
    }
    return best?.i ?? null
  }

  touchDown(id, x, y) {
    if (this.over || this.walk) return
    const s = this.s
    if (this.pick !== null) {
      const to = this.near(x, y, j => this.rules.moves(s, this.pick).includes(j))
      if (to !== null) return this.move(this.pick, to)
    }
    const mine = this.near(x, y, j => this.rules.moves(s, j).length > 0)
    this.pick = mine === this.pick ? null : mine
    if (mine !== null) {
      sfx('tick')
      buzz(6)
    }
  }

  move(from, to) {
    const pl = this.s.turn
    this.pick = null
    this.walk = { pl: this.s.board[from], from, to, t0: this.time }
    sfx('tap')
    this.after(STEP, () => {
      this.walk = null
      this.s = this.rules.play(this.s, from, to)
      for (const k of this.s.hit) {
        const p = this.at(k)
        this.puff(p.x, p.y, PLAYER_COLOR[1 - pl], 10, 5)
      }
      if (this.s.hit.length) {
        sfx('splat')
        buzz(18)
        this.pop(this.s.hit.length > 1 ? `Sandwich ×${this.s.hit.length}!` : 'Sandwich!', { players: [pl], size: 30, color: C.yellow, hold: 0.3 })
      }
      const won = this.rules.winner(this.s)
      if (won === null) return
      if (won < 0) {
        this.pop('Draw', { players: PLAYERS, size: 40, color: C.white, hold: 1 })
        return this.finish(null)
      }
      this.confetti(this.w / 2, this.midY, [PLAYER_COLOR[won], C.white, C.yellow], 30)
      this.finish(won)
    })
  }
}
