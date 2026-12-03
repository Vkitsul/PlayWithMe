// Shared base for 8x8 board games. The board sits in the middle; each player's info area is
// between their edge and the board. Square index = row * 8 + col, row 0 nearest Blue.
// Taps anywhere on the board count for whoever's turn it is.

import { Scene, PLAYERS } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'
import { View3D, Pieces } from '../three-kit.js'

export class BoardScene extends Scene {
  get countdown() { return false }
  get coinToss() { return false }

  build() {
    this.size = Math.min(this.W, this.field.h * 0.6)
    this.cell = this.size / 8
    this.bx = this.field.x + (this.W - this.size) / 2
    this.by = this.midY - this.size / 2
    /** Local y of the middle of each player's info area. */
    this.infoY = (this.H - this.size / 2) / 2
    this.turn = 0
    this.moves = []
    this.selected = -1
    this.targets = []
    this.last = null
    this.anim = null
  }

  /** 3D pieces drawn over the 2D board (which keeps its highlights and move dots). Call `begin()` each frame. */
  pieces3D(make) {
    this.v3 ??= new View3D(this, { floor: false })
    this.pool3 ??= new Pieces(this.v3, make)
    return this.pool3
  }

  center(i) {
    return { x: this.bx + ((i % 8) + 0.5) * this.cell, y: this.by + (7 - (i >> 3) + 0.5) * this.cell }
  }

  cellAt(x, y) {
    const c = Math.floor((x - this.bx) / this.cell), r = 7 - Math.floor((y - this.by) / this.cell)
    return c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : -1
  }

  drawBoard(ctx, light, dark) {
    // A wooden frame with a lighter top edge, a shadow under it and brass studs in the corners.
    const pad = 10, full = this.size + pad * 2, x = this.bx - pad, y = this.by - pad
    box(ctx, x - 1, y + 9, full + 2, full, 'rgba(36,33,59,0.38)', { r: 16 })
    box(ctx, x, y, full, full, '#7A4A2A', { stroke: C.ink, line: 5, r: 14 })
    box(ctx, x + 3, y + 3, full - 6, 5, 'rgba(255,220,160,0.35)', { r: 3 })
    for (const i of [0, 1]) for (const j of [0, 1]) {
      circle(ctx, x + pad / 2 + 0.5 + i * (full - pad - 1), y + pad / 2 + 0.5 + j * (full - pad - 1), 3.4)
      ctx.fillStyle = '#FFC93D'
      ctx.fill()
    }
    for (let i = 0; i < 64; i++) {
      const c = this.center(i)
      ctx.fillStyle = ((i >> 3) + (i % 8)) % 2 ? light : dark
      ctx.fillRect(c.x - this.cell / 2, c.y - this.cell / 2, this.cell, this.cell)
      // A soft sheen on every square.
      box(ctx, c.x - this.cell / 2 + 3, c.y - this.cell / 2 + 3, this.cell - 6, (this.cell - 6) * 0.4, 'rgba(255,255,255,0.1)', { r: 5 })
      box(ctx, c.x - this.cell / 2, c.y + this.cell / 2 - 3, this.cell, 3, 'rgba(36,33,59,0.07)')
    }
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 2
    ctx.strokeRect(this.bx, this.by, this.size, this.size)
  }

  /** Last move, selection, and dots on the squares the selected piece can reach. */
  drawMarks(ctx) {
    const cell = this.cell
    if (this.last) for (const i of [this.last.from, this.last.to]) {
      const c = this.center(i)
      ctx.fillStyle = 'rgba(255,201,61,0.35)'
      ctx.fillRect(c.x - cell / 2, c.y - cell / 2, cell, cell)
    }
    if (this.selected >= 0) {
      const c = this.center(this.selected)
      box(ctx, c.x - cell / 2 + 2, c.y - cell / 2 + 2, cell - 4, cell - 4, null, { stroke: C.yellow, line: 4, r: 4 })
    }
    for (const m of this.targets) {
      const c = this.center(m.to)
      circle(ctx, c.x, c.y, cell * 0.16)
      ctx.fillStyle = 'rgba(36,33,59,0.45)'
      ctx.fill()
    }
  }

  /** Pulsing bar on the side of the player to move, plus a text line in each info area. */
  drawTurn(ctx, text) {
    for (const pl of PLAYERS) {
      const mine = pl === this.turn && !this.over
      this.local(ctx, pl, () => {
        ctx.globalAlpha = mine ? 0.75 + 0.25 * Math.sin(this.time * 5) : 0.15
        box(ctx, this.W * 0.25, 4, this.W * 0.5, 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 5 })
        ctx.globalAlpha = 1
      })
      this.drawMascot(ctx, pl, mine)
      const t = text(pl)
      if (!t) continue
      const p = this.sp(this.W / 2, this.infoY + 22, pl)
      label(ctx, t, p.x, p.y, 24, { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
    }
  }

  /** Where a sliding piece is drawn while it moves along `path` (square indices). */
  animated(i) {
    const a = this.anim
    if (!a || a.to !== i) return this.center(i)
    const steps = a.path.length - 1, k = Math.min(1, (this.time - a.t0) / (0.14 * steps))
    if (k >= 1) {
      this.anim = null
      return this.center(i)
    }
    const s = Math.min(steps - 1, Math.floor(k * steps)), f = k * steps - s
    const p = this.center(a.path[s]), q = this.center(a.path[s + 1])
    return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }
  }

  select(i) {
    this.selected = i
    this.targets = i >= 0 ? this.moves.filter(m => m.from === i) : []
  }

  touchDown(id, x, y, pl) {
    if (this.over || this.anim) return
    if (this.tapExtra(x, y, pl)) return
    const i = this.cellAt(x, y)
    const chosen = this.targets.filter(m => m.to === i)
    if (chosen.length) {
      this.select(-1)
      this.commit(chosen)
    } else this.select(this.moves.some(m => m.from === i) ? i : -1)
  }

  /** Hooks: extra buttons outside the board, and playing one of the moves to the tapped square. */
  tapExtra() { return false }
  commit(moves) {}
}
