// Code Breaker, after the old pencil game of bulls and cows: guess the hidden row of four colors (colors may
// repeat). After each guess, a dark peg means a right color in the right place, a light peg a right color in the
// wrong place. Ten guesses.

import { buzz, sfx } from '../engine.js'
import { C, box, circle, disc, label, shine } from '../draw.js'
import { Solo, face } from '../solo.js'

const COLORS = ['#FF5A6B', '#FFC93D', '#4FB4FF', '#6CCB5F', '#B98CFF', '#FF8F3A'], SLOTS = 4, TRIES = 10

/** [right place, right color elsewhere] for a guess against the code. */
export function score(code, guess) {
  let exact = 0
  const a = Array(COLORS.length).fill(0), b = Array(COLORS.length).fill(0)
  for (let k = 0; k < SLOTS; k++) {
    if (code[k] === guess[k]) exact++
    else {
      a[code[k]]++
      b[guess[k]]++
    }
  }
  return [exact, a.reduce((n, v, k) => n + Math.min(v, b[k]), 0)]
}

export class CodeBreaker extends Solo {
  get hint() { return 'Tap colors to fill the row, then Check · dark peg: right place' }
  get unit() { return 'moves' }

  build() {
    const a = this.area
    this.code = Array.from({ length: SLOTS }, () => Math.floor(Math.random() * COLORS.length))
    this.rows = []
    this.now = []
    this.rh = Math.floor(Math.min(46, (a.h - 120) / TRIES))
    this.bx = this.field.x + 30
    this.bw = this.field.w - 60
    this.by = a.y + 6
    this.paletteY = this.by + TRIES * this.rh + 40
    this.check = { x: this.w / 2, y: this.paletteY + 52 }
  }

  slotX(k) { return this.bx + 36 + k * (this.rh + 6) }
  rowY(r) { return this.by + (TRIES - 1 - r + 0.5) * this.rh }
  paletteX(k) { return this.w / 2 + (k - (COLORS.length - 1) / 2) * 52 }

  touchDown(id, x, y) {
    if (this.done) return
    for (let k = 0; k < COLORS.length; k++) if (Math.hypot(x - this.paletteX(k), y - this.paletteY) < 24) {
      if (this.now.length >= SLOTS) return buzz(4)
      this.now.push(k)
      this.placed = this.time
      return sfx('tick')
    }
    const r = this.rows.length
    for (let k = 0; k < this.now.length; k++) if (Math.hypot(x - this.slotX(k), y - this.rowY(r)) < this.rh / 2) {
      this.now.splice(k, 1)
      return sfx('tap')
    }
    if (Math.abs(x - this.check.x) < 70 && Math.abs(y - this.check.y) < 22) this.submit()
  }

  submit() {
    if (this.now.length < SLOTS) return buzz(6)
    const [exact, near] = score(this.code, this.now)
    this.rows.push({ guess: this.now, exact, near, t: this.time })
    this.now = []
    this.bumpHud()
    sfx(exact ? 'pop' : 'tap')
    buzz(12)
    if (exact === SLOTS) {
      this.done = this.time
      this.live = false
      this.confetti(this.w / 2, this.by + 30, [...COLORS, C.white], 46)
      this.say('Cracked it!', this.w / 2, this.h / 2, { size: 42, color: C.yellow, hold: 0.6 })
      sfx('cheer')
      this.after(1.6, () => this.finish(this.rows.length))
    } else if (this.rows.length >= TRIES) {
      this.done = this.time
      this.live = false
      this.say('Out of guesses', this.w / 2, this.h / 2, { size: 36, hold: 0.6 })
      this.after(2, () => this.finish(null))
    }
  }

  drawStatic(ctx) {
    this.backdrop(ctx, 'cafe', 'tables')
    const h = TRIES * this.rh + 12
    box(ctx, this.bx - 6, this.by - 4, this.bw + 12, h + 8, 'rgba(36,33,59,0.35)', { r: 18 })
    box(ctx, this.bx - 6, this.by - 10, this.bw + 12, h + 8, '#C98A4B', { stroke: C.ink, line: 4, r: 18 })
    for (let r = 0; r < TRIES; r++) {
      const y = this.rowY(r)
      label(ctx, String(r + 1), this.bx + 12, y, 13, { fill: 'rgba(36,33,59,0.6)', outline: null })
      for (let k = 0; k < SLOTS; k++) {
        circle(ctx, this.slotX(k), y, this.rh * 0.3)
        ctx.fillStyle = '#7A5032'
        ctx.fill()
      }
      for (let k = 0; k < SLOTS; k++) {
        circle(ctx, this.bx + this.bw - 44 + (k % 2) * 14, y - 6 + Math.floor(k / 2) * 12, 4)
        ctx.fillStyle = '#7A5032'
        ctx.fill()
      }
    }
  }

  peg(ctx, x, y, color, r, faces = false) {
    disc(ctx, x, y, r, COLORS[color], 2.5)
    shine(ctx, x, y, r)
    if (faces) face(ctx, x, y + r * 0.1, r * 0.95, { blink: (this.time + x * 0.01) % 4 > 3.88 })
  }

  draw(ctx) {
    const r = this.rh * 0.36
    this.rows.forEach((row, i) => {
      const y = this.rowY(i)
      row.guess.forEach((c, k) => this.peg(ctx, this.slotX(k), y, c, r))
      const pins = [...Array(row.exact).fill(C.ink), ...Array(row.near).fill(C.white)]
      pins.forEach((fill, k) => {
        const pop = Math.min(1, Math.max(0, (this.time - row.t - k * 0.08) / 0.12))
        circle(ctx, this.bx + this.bw - 44 + (k % 2) * 14, y - 6 + Math.floor(k / 2) * 12, 5 * pop)
        ctx.fillStyle = fill
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
      })
    })
    const cur = this.rows.length
    if (!this.done) {
      const y = this.rowY(cur)
      box(ctx, this.bx + 2, y - this.rh / 2 + 2, this.bw - 4, this.rh - 4, 'rgba(255,255,255,0.3)', { stroke: C.yellow, line: 3, r: 10 })
      this.now.forEach((c, k) => this.peg(ctx, this.slotX(k), y, c, r, true))
    }
    if (!this.done) for (let k = 0; k < COLORS.length; k++) this.peg(ctx, this.paletteX(k), this.paletteY, k, 20, true)
    const b = this.check, ready = this.now.length === SLOTS
    box(ctx, b.x - 70, b.y - 18, 140, 42, C.ink, { r: 21 })
    box(ctx, b.x - 70, b.y - 21, 140, 42, ready ? C.yellow : '#CFC8D8', { stroke: C.ink, line: 3, r: 21 })
    label(ctx, 'Check', b.x, b.y, 18, { fill: C.ink, outline: null })
    if (this.done) {
      // The hidden code, shown at the end where the colors were.
      const k = Math.min(1, (this.time - this.done) / 0.3), y = this.paletteY
      box(ctx, this.w / 2 - 110, y - 22, 220, 44, 'rgba(36,33,59,0.85)', { stroke: C.ink, line: 3, r: 22 })
      this.code.forEach((c, i) => this.peg(ctx, this.w / 2 - 66 + i * 44, y, c, 15 * k))
    }
    this.drawHud(ctx, String(this.rows.length), { title: 'GUESSES' })
  }
}
