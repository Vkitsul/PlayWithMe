// Number Line: a number comes up; tap where it belongs on the line from 0 to 100. Once both have tapped, the closer
// tap wins the round. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const GOAL = 5, X0 = 36, X1 = 366, LY = 170, MAX = 100

export const target = (random = Math.random) => 3 + Math.floor(random() * 95)
/** The value a tap at local x stands for. */
export const valueAt = x => Math.max(0, Math.min(MAX, ((x - X0) / (X1 - X0)) * MAX))
/** The round's winner from the two guesses: 0, 1, or null when they are equally close. */
export function closer(n, a, b) {
  const da = Math.abs(a - n), db = Math.abs(b - n)
  return Math.abs(da - db) < 0.5 ? null : da < db ? 0 : 1
}

export class NumberLine extends Scene {
  get hint() { return 'Tap where the number goes on the line · the closer tap wins the round · first to five' }

  build() {
    this.score = [0, 0]
    this.round()
  }

  round() {
    this.n = target()
    this.taps = [null, null]
    this.reveal = false
  }

  drawStatic(ctx) { this.ground(ctx, 'lab') }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over || this.reveal || this.taps[pl] !== null) return
    const l = this.lp(x, y, pl)
    if (Math.abs(l.y - LY) > 60) return
    this.taps[pl] = valueAt(l.x)
    sfx('tap')
    buzz(6)
    if (this.taps.some(t => t === null)) return
    this.reveal = true
    const w = closer(this.n, ...this.taps)
    if (w !== null) this.score[w]++
    sfx(w === null ? 'tick' : 'pop')
    this.pop(w === null ? 'Just as close!' : 'Closer!', { players: w === null ? PLAYERS : [w], size: 30, color: C.yellow, hold: 0.6 })
    this.after(1.8, () => {
      const win = this.score.findIndex(s => s >= GOAL)
      if (win >= 0) return this.finish(win)
      this.round()
    })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const a = this.angle(pl), at = v => this.sp(X0 + ((X1 - X0) * v) / MAX, LY, pl)
      const p0 = at(0), p1 = at(MAX)
      seg(ctx, p0.x, p0.y, p1.x, p1.y, C.ink, 6)
      for (const v of [0, 50, 100]) {
        const t = at(v), q = this.sp(X0 + ((X1 - X0) * v) / MAX, LY - 30, pl)
        seg(ctx, t.x, t.y - 12, t.x, t.y + 12, C.ink, 4)
        label(ctx, String(v), q.x, q.y, 16, { angle: a })
      }
      for (const v of [10, 20, 30, 40, 60, 70, 80, 90]) {
        const t = at(v)
        seg(ctx, t.x, t.y - 5, t.x, t.y + 5, 'rgba(36,33,59,0.5)', 2)
      }
      const big = this.sp(this.W / 2, 300, pl)
      label(ctx, String(this.n), big.x, big.y, 56, { angle: a, fill: C.yellow })
      for (const who of PLAYERS) {
        const v = this.taps[who]
        if (v === null || (who !== pl && !this.reveal)) continue
        const m = at(v)
        disc(ctx, m.x, m.y, 11, PLAYER_COLOR[who], 3)
      }
      if (this.reveal) {
        const m = at(this.n)
        box(ctx, m.x - 3, m.y - 20, 6, 40, C.yellow, { stroke: C.ink, line: 2, r: 3 })
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}${this.taps[pl] !== null && !this.reveal ? ' · waiting for them' : ''}`, t.x, t.y, 15, { angle: a })
    }
  }
}
