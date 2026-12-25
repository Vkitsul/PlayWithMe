// Atom Burst (rules in rules/atoms.js): add atoms; a full cell bursts into its neighbors and takes them over.

import { buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, shine } from '../draw.js'
import { TurnBoard } from './turnboard.js'
import * as rules from '../rules/atoms.js'

const { COLS, ROWS } = rules

export class AtomBurst extends TurnBoard {
  get rules() { return rules }
  get count() { return rules.SIZE }
  get hint() { return 'Tap an empty cell or yours · a full cell bursts and takes its neighbors' }

  setup() {
    this.g = Math.min((this.W - 20) / COLS, (this.field.h - 230) / ROWS)
    this.r = this.g * 0.4
  }

  spot(i) { return { x: this.w / 2 + ((i % COLS) - (COLS - 1) / 2) * this.g, y: this.midY + ((ROWS - 1) / 2 - Math.floor(i / COLS)) * this.g } }

  drawStatic(ctx) {
    this.ground(ctx, 'lab')
    const a = this.spot((ROWS - 1) * COLS), g = this.g
    box(ctx, a.x - g / 2 - 8, a.y - g / 2 - 8, COLS * g + 16, ROWS * g + 16, '#2A2850', { stroke: C.ink, line: 5, r: 16 })
    for (let i = 0; i < rules.SIZE; i++) {
      const p = this.spot(i)
      box(ctx, p.x - g / 2 + 3, p.y - g / 2 + 3, g - 6, g - 6, 'rgba(255,255,255,0.08)', { r: 8 })
    }
  }

  /** A nucleus with one electron per atom, each on its own ring; one short of bursting, it glows and trembles. */
  piece(ctx, x, y, v, i) {
    const full = v.n === rules.cap(i) - 1, j = full ? Math.sin(this.time * 40 + i) * 1.6 : 0
    const r = this.r, col = PLAYER_COLOR[v.pl]
    if (full) disc(ctx, x, y, r * (1.12 + Math.sin(this.time * 9 + i) * 0.07), `${col}66`, 0, false)
    const orbit = k => {
      ctx.save()
      ctx.translate(x + j, y)
      ctx.rotate((k / Math.max(1, v.n)) * Math.PI + 0.5)
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 1.02, r * 0.42, 0, 0, Math.PI * 2)
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'
      ctx.stroke()
      ctx.restore()
    }
    for (let k = 0; k < v.n; k++) orbit(k)
    disc(ctx, x + j, y, r * 0.52, col, 3, false)
    shine(ctx, x + j, y, r * 0.52)
    for (let k = 0; k < v.n; k++) {
      const a = this.time * (full ? 6 : 2.4) + k * 2.1, w = (k / v.n) * Math.PI + 0.5, u = Math.cos(a) * r * 1.02, q = Math.sin(a) * r * 0.42
      disc(ctx, x + j + u * Math.cos(w) - q * Math.sin(w), y + u * Math.sin(w) + q * Math.cos(w), r * 0.2, C.yellow, 2.2, false)
    }
  }

  turnText() { return 'Add an atom' }

  played(m, pl, before) {
    let burst = 0
    this.s.board.forEach((v, i) => {
      const was = before.board[i]
      if (v !== -1 && was !== -1 && was.pl !== v.pl) {
        burst++
        const p = this.spot(i)
        this.puff(p.x, p.y, PLAYER_COLOR[pl], 6, 4)
      }
    })
    if (burst) {
      sfx('pop')
      buzz(Math.min(40, 8 + burst * 3))
      this.shake(Math.min(6, burst))
    }
  }

  status(pl) { return `${rules.count(this.s, pl)} cells` }
}
