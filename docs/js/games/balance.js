// Balance Puzzle: two scales hang level, each with some shapes on both pans. From them, work out what the third
// scale does: tap the heavier side, or the middle if it stays level. First right answer scores; first to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, FREEZE = 1.2, SHAPES = 3

const weigh = (pan, w) => pan.reduce((s, k) => s + w[k], 0)
const pan = (random, n) => Array.from({ length: n }, () => Math.floor(random() * SHAPES)).sort()

/** Two level scales and a question whose answer follows from them for every weighting (1 to 9) that fits. */
export function puzzle(random = Math.random) {
  for (;;) {
    const w = [0, 1, 2].map(() => 1 + Math.floor(random() * 6))
    const level = []
    for (let n = 0; level.length < 2 && n < 400; n++) {
      const l = pan(random, 1 + Math.floor(random() * 3)), r = pan(random, 1 + Math.floor(random() * 3))
      if (weigh(l, w) === weigh(r, w) && l.join() !== r.join() && !l.some(k => r.includes(k))) level.push([l, r])
    }
    if (level.length < 2) continue
    const q = [pan(random, 1 + Math.floor(random() * 3)), pan(random, 1 + Math.floor(random() * 3))]
    const side = v => Math.sign(weigh(q[0], v) - weigh(q[1], v))
    // Every weighting that keeps both scales level must tip the third the same way.
    const answers = new Set()
    for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) for (let c = 1; c <= 9; c++) {
      const v = [a, b, c]
      if (level.every(([l, r]) => weigh(l, v) === weigh(r, v))) answers.add(side(v))
    }
    if (answers.size === 1) return { level, q, answer: [...answers][0] }
  }
}

export class BalancePuzzle extends Scene {
  get hint() { return 'Both top scales are level · work out the bottom one: tap its heavier side, or the middle if it stays level' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.pz = puzzle()
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  shape(ctx, k, x, y, pl) {
    const col = ['#E0364F', '#3F7FE0', '#FFC93D'][k]
    if (k === 0) return disc(ctx, x, y, 9, col, 2, false)
    if (k === 1) return box(ctx, x - 9, y - 9, 18, 18, col, { stroke: C.ink, line: 2, r: 2 })
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle(pl))
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(10, 8)
    ctx.lineTo(-10, 8)
    ctx.closePath()
    ctx.fillStyle = col
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  scale(ctx, [l, r], y, tilt, pl) {
    const c = this.sp(this.W / 2, y, pl), a0 = this.sp(this.W / 2 - 110, y + tilt * 12, pl), b0 = this.sp(this.W / 2 + 110, y - tilt * 12, pl)
    seg(ctx, a0.x, a0.y, b0.x, b0.y, '#6B4A3A', 5)
    disc(ctx, c.x, c.y, 6, C.ink, 0, false)
    for (const [items, lx, dy] of [[l, this.W / 2 - 110, tilt * 12], [r, this.W / 2 + 110, -tilt * 12]]) items.forEach((k, j) => {
      const p = this.sp(lx + (j - (items.length - 1) / 2) * 22, y + dy + 14, pl)
      this.shape(ctx, k, p.x, p.y, pl)
    })
  }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl)
    if (Math.abs(l.y - 90) > 50) return
    const pick = l.x < this.W / 2 - 50 ? 1 : l.x > this.W / 2 + 50 ? -1 : 0
    if (pick !== this.pz.answer) {
      this.frozen[pl] = this.time
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    sfx('pop')
    this.pop('Right!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = true
    this.after(1.2, () => {
      this.wait = false
      this.pz = puzzle()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE
      this.scale(ctx, this.pz.level[0], 320, 0, pl)
      this.scale(ctx, this.pz.level[1], 230, 0, pl)
      this.scale(ctx, this.pz.q, 90, this.wait ? this.pz.answer : 0, pl)
      for (const [lx, txt] of [[this.W / 2 - 110, 'left'], [this.W / 2, 'level'], [this.W / 2 + 110, 'right']]) {
        const p = this.sp(lx, 45, pl)
        label(ctx, txt, p.x, p.y, 14, { angle: a, alpha: 0.75, fill: frozen ? '#FFB3BB' : C.white })
      }
      const t = this.sp(this.W / 2, 160, pl)
      label(ctx, `?  ·  ${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 15, { angle: a })
    }
  }
}
