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
    ;(this.pinned ??= [0, 0])[pl] = this.time
    sfx('tap')
    buzz(6)
    if (this.taps.some(t => t === null)) return
    this.reveal = true
    this.shownAt = this.time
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
      // A wooden ruler with a brass end at each side; the notches are cut along the edge that faces the middle.
      this.facing(ctx, (X0 + X1) / 2, LY, pl, () => {
        const L = X1 - X0
        box(ctx, -L / 2 - 20, -20, L + 40, 58, 'rgba(36,33,59,0.25)', { r: 10 })
        box(ctx, -L / 2 - 20, -26, L + 40, 58, '#E9BE7C', { stroke: C.ink, line: 4.5, r: 10 })
        for (const y of [8, 20]) seg(ctx, -L / 2 - 6, y, L / 2 + 6, y + 1.5, 'rgba(138,82,48,0.25)', 2.5)
        for (const e of [-1, 1]) box(ctx, e * (L / 2 + 13) - 5, -23, 10, 52, '#FFD24A', { stroke: C.ink, line: 2.5, r: 3 })
        for (let v = 0; v <= 100; v += 5) { const x = (v / 100 - 0.5) * L; seg(ctx, x, -24, x, v % 50 ? (v % 10 ? -16 : -11) : -2, C.ink, v % 50 ? 2.2 : 4) }
      })
      for (const v of [0, 50, 100]) {
        const q = this.sp(X0 + ((X1 - X0) * v) / MAX, LY - 15, pl)
        label(ctx, String(v), q.x, q.y, 19, { angle: a, fill: C.ink, outline: null })
      }
      this.facing(ctx, this.W / 2, 300, pl, () => {
        // The number to place, on a slate.
        box(ctx, -66, -42, 132, 92, 'rgba(36,33,59,0.3)', { r: 14 })
        box(ctx, -66, -48, 132, 92, '#A5693B', { stroke: C.ink, line: 4.5, r: 14 })
        box(ctx, -55, -38, 110, 72, '#2F5E50', { stroke: C.ink, line: 3, r: 7 })
        label(ctx, String(this.n), 0, -1, 54, { fill: '#FFFDF7', outline: null })
      })
      for (const who of PLAYERS) {
        const v = this.taps[who]
        if (v === null || (who !== pl && !this.reveal)) continue
        const m = at(v)
        // A pin dropped into the wood, standing above its exact spot.
        const u = Math.min(1, (this.time - this.pinned[who]) / 0.18)
        this.facing(ctx, X0 + ((X1 - X0) * v) / MAX, LY + 24 + (1 - u) * 60, pl, () => {
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.bezierCurveTo(-5, -14, -14, -18, -14, -29)
          ctx.arc(0, -29, 14, Math.PI, 0)
          ctx.bezierCurveTo(14, -18, 5, -14, 0, 0)
          ctx.closePath()
          ctx.fillStyle = PLAYER_COLOR[who]
          ctx.fill()
          ctx.lineWidth = 3.5
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          ctx.stroke()
          disc(ctx, 0, -29, 5.5, C.white, 2.5, false)
        })
      }
      if (this.reveal) {
        const m = at(this.n), age = this.time - this.shownAt, k = 1 + Math.sin(age * 18) * Math.exp(-age * 6) * 0.5
        seg(ctx, m.x, m.y - 26, m.x, m.y + 26, C.ink, 9)
        seg(ctx, m.x, m.y - 25, m.x, m.y + 25, C.yellow, 4)
        label(ctx, '★', this.sp(X0 + ((X1 - X0) * this.n) / MAX, LY - 14, pl).x, this.sp(0, LY - 14, pl).y, 26 * k, { angle: a, fill: C.yellow })
      }
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `${this.score[pl]} of ${GOAL} · them ${this.score[1 - pl]}${this.taps[pl] !== null && !this.reveal ? ' · waiting for them' : ''}`, t.x, t.y, 15, { angle: a })
    }
  }
}
