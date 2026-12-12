// Most Dots: four patches of dots, and no time to count them. Tap the one with the most. Dots come in different sizes, so
// the fullest-looking patch is not always it. First right answer scores, a wrong tap freezes you for three seconds, so
// guessing does not pay. First to seven.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, circle, label } from '../draw.js'

export const GOAL = 7, FREEZE = 3, SIZE = 124

/** Four patches: one has `most` dots, the others a fifth to a third fewer. Dots never overlap. */
export function patches(random = Math.random) {
  const most = 14 + Math.floor(random() * 17), answer = Math.floor(random() * 4)
  const counts = Array.from({ length: 4 }, (_, i) => (i === answer ? most : Math.round(most * (0.64 + random() * 0.15))))
  return { answer, counts, dots: counts.map(n => {
    const big = 2.6 + random() * 2.4, list = []
    while (list.length < n) {
      const d = { x: 10 + random() * (SIZE - 20), y: 10 + random() * (SIZE - 20), r: big * (0.8 + random() * 0.5) }
      if (list.every(o => Math.hypot(o.x - d.x, o.y - d.y) > o.r + d.r + 2)) list.push(d)
    }
    return list
  }) }
}

export class MostDots extends Scene {
  get hint() { return 'Tap the patch with the most dots, no time to count · first to seven' }

  build() {
    this.score = [0, 0]
    this.frozen = [-9, -9]
    this.q = patches()
  }

  drawStatic(ctx) { this.ground(ctx, 'lake') }

  slot(k) { return { x: this.W / 2 + (k % 2 ? 70 : -70), y: k < 2 ? 258 : 118 } }

  touchDown(id, x, y, pl) {
    const l = this.lp(x, y, pl), k = [0, 1, 2, 3].find(k => Math.abs(this.slot(k).x - l.x) < SIZE / 2 + 4 && Math.abs(this.slot(k).y - l.y) < SIZE / 2 + 4)
    if (!this.live || this.over || this.hold || k === undefined || this.time - this.frozen[pl] < FREEZE) return
    if (k !== this.q.answer) {
      this.frozen[pl] = this.time
      sfx('splat')
      return buzz(30)
    }
    this.score[pl]++
    this.hold = true
    sfx('pop')
    this.pop(`${this.q.counts[k]} dots!`, { players: [pl], size: 30, color: PLAYER_COLOR[pl], hold: 0.3 })
    if (this.score[pl] >= GOAL) return this.finish(pl)
    this.after(1.1, () => {
      this.hold = false
      this.q = patches()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), frozen = this.time - this.frozen[pl] < FREEZE
      for (let k = 0; k < 4; k++) {
        const s = this.slot(k), p = this.sp(s.x, s.y, pl)
        box(ctx, p.x - SIZE / 2, p.y - SIZE / 2, SIZE, SIZE, frozen ? '#E8B0B8' : this.hold && k === this.q.answer ? '#9BD37E' : '#FFFDF7', { stroke: C.ink, line: 4, r: 18 })
        if (this.live || this.over) for (const d of this.q.dots[k]) {
          const q = this.sp(s.x - SIZE / 2 + d.x, s.y - SIZE / 2 + d.y, pl)
          circle(ctx, q.x, q.y, d.r)
          ctx.fillStyle = '#5A3A8A'
          ctx.fill()
        }
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}`, t.x, t.y, 17, { angle: a })
    }
  }
}
