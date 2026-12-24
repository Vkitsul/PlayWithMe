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

  shape(ctx, k, x, y) {
    const col = ['#E0364F', '#3F7FE0', '#FFC93D'][k]
    if (k === 0) return disc(ctx, x, y, 10, col, 3, false)
    if (k === 1) return box(ctx, x - 9.5, y - 9.5, 19, 19, col, { stroke: C.ink, line: 3, r: 4 })
    ctx.save()
    ctx.translate(x, y)
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(0, -11)
    ctx.lineTo(11, 9)
    ctx.lineTo(-11, 9)
    ctx.closePath()
    ctx.fillStyle = col
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = C.ink
    ctx.stroke()
    ctx.restore()
  }

  scale(ctx, [l, r], y, tilt, pl) {
    this.facing(ctx, this.W / 2, y, pl, () => {
      const lean = -tilt * 0.2, arm = 108
      // A stand, and a beam that pans hang from on strings; they stay upright whatever the beam does.
      seg(ctx, 0, 0, 0, 34, C.ink, 11)
      seg(ctx, 0, 0, 0, 34, '#C98A4B', 5.5)
      box(ctx, -26, 32, 52, 9, '#8A5A34', { stroke: C.ink, line: 3, r: 4 })
      const ends = [-1, 1].map(s => [s * arm * Math.cos(lean), s * arm * Math.sin(lean)])
      seg(ctx, ...ends[0], ...ends[1], C.ink, 11)
      seg(ctx, ...ends[0], ...ends[1], '#F2B632', 5.5)
      disc(ctx, 0, 0, 9, '#FF7A6B', 3.5, false)
      ;[l, r].forEach((items, i) => {
        const [x, dy] = ends[i], w = 40
        for (const s of [-1, 1]) seg(ctx, x, dy, x + s * w, dy + 30, C.ink, 2.5)
        ctx.beginPath()
        ctx.moveTo(x - w - 5, dy + 30)
        ctx.quadraticCurveTo(x, dy + 48, x + w + 5, dy + 30)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.fillStyle = '#C9D0E4'
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.strokeStyle = C.ink
        ctx.stroke()
        items.forEach((k, j) => this.shape(ctx, k, x + (j - (items.length - 1) / 2) * 23, dy + 19))
      })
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
    this.told = this.time
    this.after(1.2, () => {
      this.wait = false
      this.pz = puzzle()
    })
  }

  draw(ctx) {
    // Level scales tremble a little; the third one drops to its answer and swings to rest.
    const u = this.wait || this.over ? this.time - (this.told ?? this.time) : 0, drop = this.pz.answer * (1 - Math.exp(-u * 4) * Math.cos(u * 10)), idle = k => Math.sin(this.time * 1.7 + k * 2) * 0.05
    for (const pl of this.halves(ctx)) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE
      this.facing(ctx, this.W / 2, 0, pl, () => { box(ctx, -this.W / 2 + 14, -146, this.W - 28, 118, frozen ? 'rgba(255,150,165,0.55)' : 'rgba(255,243,184,0.75)', { stroke: C.ink, line: 4, r: 18 }) })
      this.scale(ctx, this.pz.level[0], 338, idle(0), pl)
      this.scale(ctx, this.pz.level[1], 246, idle(1), pl)
      this.scale(ctx, this.pz.q, 112, u ? drop : idle(2), pl)
      for (const [lx, txt] of [[this.W / 2 - 110, 'left'], [this.W / 2, 'level'], [this.W / 2 + 110, 'right']]) {
        const p = this.sp(lx, 46, pl)
        label(ctx, txt, p.x, p.y, 14, { angle: a, alpha: 0.75, fill: frozen ? '#FFB3BB' : C.white })
      }
      const t = this.sp(this.W / 2, 172, pl)
      label(ctx, `?  ·  ${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 15, { angle: a })
    }
  }
}
