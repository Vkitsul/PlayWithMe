// Bigger Slice: two pies, each cut into equal slices with some of them filled. Tap the pie with more filling. First
// right answer scores, a wrong tap freezes you for a while. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label } from '../draw.js'

export const GOAL = 7, FREEZE = 2.5, GAP = 0.06

/** Two fractions [top, bottom] that differ by at least GAP, and which one is bigger (0 or 1). */
export function pair(random = Math.random) {
  const one = () => { const d = 2 + Math.floor(random() * 11); return [1 + Math.floor(random() * (d - 1)), d] }
  for (;;) {
    const a = one(), b = one(), x = a[0] / a[1], y = b[0] / b[1]
    if (Math.abs(x - y) >= GAP && a[1] !== b[1]) return { pies: [a, b], answer: x > y ? 0 : 1 }
  }
}

export class BiggerSlice extends Scene {
  get hint() { return 'Tap the pie with more filling · first to seven' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.q = pair()
  }

  drawStatic(ctx) { this.tabletop(ctx, 'picnic') }

  side(k) { return { x: this.W / 2 + (k ? 95 : -95), y: 190 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.wait || this.time - this.frozen[pl] < FREEZE) return
    const l = this.lp(x, y, pl), k = [0, 1].find(j => Math.hypot(this.side(j).x - l.x, this.side(j).y - l.y) < 90)
    if (k === undefined) return
    if (k !== this.q.answer) {
      this.frozen[pl] = this.time
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    sfx('pop')
    this.pop('Yum!', { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.wait = true
    this.after(1.1, () => {
      this.wait = false
      this.frozen = [-9, -9]
      this.q = pair()
    })
  }

  pie(ctx, x, y, [n, d], a, r) {
    disc(ctx, x, y, r + 6, '#E9B26B', 4)
    disc(ctx, x, y, r, '#FFF1D6', 0, false)
    for (let k = 0; k < d; k++) {
      const s = a - Math.PI / 2 + (k / d) * Math.PI * 2, e = s + (Math.PI * 2) / d
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.arc(x, y, r, s, e)
      ctx.closePath()
      if (k < n) {
        ctx.fillStyle = '#D9405A'
        ctx.fill()
      }
      ctx.lineWidth = 2.5
      ctx.strokeStyle = C.ink
      ctx.stroke()
    }
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE
      this.q.pies.forEach((f, k) => {
        const p = this.sp(this.side(k).x, this.side(k).y, pl)
        this.pie(ctx, p.x, p.y, f, a, 74)
        if (this.wait) {
          const q = this.sp(this.side(k).x, 90, pl)
          label(ctx, `${f[0]}/${f[1]}`, q.x, q.y, 22, { angle: a, fill: k === this.q.answer ? C.yellow : C.white })
        }
      })
      const t = this.sp(this.W / 2, 22, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}${frozen ? ' · oops!' : ''}`, t.x, t.y, 15, { angle: a })
    }
  }
}
