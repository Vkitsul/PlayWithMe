// Four in a Row. The board lies sideways between the players so it looks the same from both ends:
// each column runs across the screen and discs slide in from the right and stop at the left.

import { Scene, PLAYERS, other, buzz } from '../engine.js'
import { C, PLAYER_COLOR, disc, box, shine, circle, label } from '../draw.js'
import { View3D, Pieces, puck } from '../three-kit.js'
import { COLS, ROWS, empty, drop, line, full } from '../rules/four.js'

export class FourInARow extends Scene {
  get countdown() { return false }
  get hint() { return 'Tap a row to slide in your disc · four in a line wins' }

  build() {
    this.cell = Math.min((this.W - 30) / ROWS, (this.field.h * 0.62) / COLS)
    this.bw = this.cell * ROWS
    this.bh = this.cell * COLS
    this.bx = this.field.x + (this.W - this.bw) / 2
    this.by = this.midY - this.bh / 2
    this.board = empty()
    this.turn = Math.random() < 0.5 ? 0 : 1
    this.falling = null
    this.win = null
  }

  /** Screen center of a cell: column -> screen row, row 0 -> leftmost. */
  center(i) {
    const col = Math.floor(i / ROWS), row = i % ROWS
    return { x: this.bx + (row + 0.5) * this.cell, y: this.by + (col + 0.5) * this.cell }
  }

  drawStatic(ctx) {
    this.tabletop(ctx, 'cafe')
    const { bx, by, bw, bh } = this
    box(ctx, bx - 10, by + 2, bw + 20, bh + 20, 'rgba(36,33,59,0.4)', { r: 18 })
    box(ctx, bx - 10, by - 10, bw + 20, bh + 20, '#5B3A78', { r: 18 })
  }

  drawDisc(ctx, pl, x, y, glow = false) {
    const r = this.cell * 0.4
    disc(ctx, x, y, r, PLAYER_COLOR[pl], 3, false)
    circle(ctx, x, y, r * 0.62)
    ctx.strokeStyle = 'rgba(36,33,59,0.3)'
    ctx.lineWidth = 2.5
    ctx.stroke()
    shine(ctx, x, y, r)
    if (glow) {
      circle(ctx, x, y, r + 4)
      ctx.strokeStyle = `rgba(255,201,61,${0.6 + 0.4 * Math.sin(this.time * 8)})`
      ctx.lineWidth = 5
      ctx.stroke()
    }
  }

  draw(ctx) {
    const { cell, bx, by, bw, bh } = this
    this.v3 ??= new View3D(this, { floor: false })
    const pool = (this.pool3 ??= new Pieces(this.v3, pl => puck(PLAYER_COLOR[pl], cell * 0.38, 10)))
    pool.begin()
    // The board is drawn flat; the discs sit in its holes in 3D. Winning discs bounce.
    this.board.forEach((pl, i) => {
      if (pl === -1 || this.falling?.i === i) return
      const won = this.win?.includes(i)
      pool.put(pl, this.center(i), won ? Math.abs(Math.sin(this.time * 6)) * 14 : 0)
    })
    if (this.falling) {
      const f = this.falling, k = Math.min(1, (this.time - f.t0) / f.dur)
      const c = this.center(f.i), startX = bx + bw + cell * 0.6
      pool.put(f.pl, { x: startX + (c.x - startX) * k * k, y: c.y }, (1 - k) * 20)
    }
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(bx - 10, by - 10, bw + 20, bh + 20, 18)
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = this.center(i)
      ctx.moveTo(c.x + cell * 0.42, c.y)
      ctx.arc(c.x, c.y, cell * 0.42, 0, Math.PI * 2, true)
    }
    const g = ctx.createLinearGradient(0, by - 10, 0, by + bh + 10)
    g.addColorStop(0, '#FFD95C')
    g.addColorStop(1, '#F5AE2B')
    ctx.fillStyle = g
    ctx.fill('evenodd')
    // Holes with a lit rim, like molded plastic.
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = this.center(i)
      circle(ctx, c.x, c.y, cell * 0.45)
      ctx.lineWidth = 3
      ctx.strokeStyle = '#D98A12'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(c.x, c.y, cell * 0.45, Math.PI * 0.15, Math.PI * 0.85)
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.roundRect(bx - 10, by - 10, bw + 20, bh + 20, 18)
    for (let i = 0; i < COLS * ROWS; i++) {
      const c = this.center(i)
      ctx.moveTo(c.x + cell * 0.42, c.y)
      ctx.arc(c.x, c.y, cell * 0.42, 0, Math.PI * 2, true)
    }
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.restore()
    // Little arrows on the open side show where discs go in.
    for (let col = 0; col < COLS; col++) {
      const y = by + (col + 0.5) * cell
      label(ctx, '◀\uFE0E', bx + bw + 22, y, 14, { fill: 'rgba(255,255,255,0.7)', outline: null })
    }
    // Info discs are queued in the loop below, so the 3D layer is drawn after it.
    for (const pl of PLAYERS) {
      const mine = pl === this.turn && !this.over
      const infoY = (this.H - bh / 2) / 2 + 10
      const dot = this.sp(this.W / 2 - 92, infoY, pl), text = this.sp(this.W / 2 + 14, infoY, pl)
      pool.put(pl, dot)
      if (!this.over) label(ctx, mine ? 'Your turn' : 'Waiting…', text.x, text.y, 24,
        { angle: this.angle(pl), alpha: mine ? 1 : 0.6 })
      this.local(ctx, pl, () => {
        ctx.globalAlpha = mine ? 0.75 + 0.25 * Math.sin(this.time * 5) : 0.15
        box(ctx, this.W * 0.25, 4, this.W * 0.5, 10, PLAYER_COLOR[pl], { stroke: C.ink, line: 2, r: 5 })
        ctx.globalAlpha = 1
      })
    }
    this.v3.draw(ctx)
    for (const pl of PLAYERS) this.drawMascot(ctx, pl, pl === this.turn && !this.over)
  }

  tick() {
    if (this.falling && this.time - this.falling.t0 >= this.falling.dur) this.land()
  }

  touchDown(id, x, y) {
    if (this.over || this.falling) return
    if (x < this.bx - 12 || x > this.bx + this.bw + 40) return
    const col = Math.floor((y - this.by) / this.cell)
    if (col < 0 || col >= COLS) return
    const i = drop(this.board, col, this.turn)
    if (i < 0) {
      buzz(30)
      return
    }
    // Longer slide for discs that travel further.
    this.falling = { i, pl: this.turn, t0: this.time, dur: 0.12 + 0.05 * (ROWS - (i % ROWS)) }
  }

  land() {
    const { i, pl } = this.falling
    this.falling = null
    buzz(15)
    const won = line(this.board, i)
    if (won) {
      this.win = won
      const c = this.center(i)
      this.confetti(c.x, c.y, [PLAYER_COLOR[pl], C.white, C.yellow], 44)
      this.pop('Four in a row!', { players: [pl], size: 38, color: C.yellow, hold: 1 })
      this.finish(pl)
    } else if (full(this.board)) {
      this.pop('Board full: draw', { size: 32, hold: 1 })
      this.finish(null)
    } else this.turn = other(this.turn)
  }
}
