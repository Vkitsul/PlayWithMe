// High Jump: your jumper runs up on their own; tap to take off as they cross the white mark. The nearer the mark,
// the higher the jump. Both jump at the same bar; three tries a height, and the bar goes up 5 cm once both are
// over. Knock it three times in a row and you are out: whoever lasts longer wins, fewer knocks if both go out at the
// same height.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, label, seg } from '../draw.js'

export const START = 1.7, STEP = 0.05, BEST = 2.4, TOL = 60, RUN = 1.6, TRIES = 3
export const X0 = 30, MARK = 248, BAR = 300

/** How high a take-off `off` pixels from the mark jumps, in metres. */
export const jump = off => Math.max(0, BEST * (1 - Math.abs(off) / TOL))
/** The outcome of a height for both: 'next' (both over), 'wait' (someone still has tries), or a winner/null (done). */
export function settle(p) {
  const [a, b] = p
  if (a.out && b.out) return a.knocks === b.knocks ? null : a.knocks < b.knocks ? 0 : 1
  if (a.out && b.over) return 1
  if (b.out && a.over) return 0
  if (a.over && b.over) return 'next'
  return 'wait'
}

export class HighJump extends Scene {
  get hint() { return 'Tap to take off right on the white mark · the closer, the higher · three tries a height' }

  build() {
    this.bar = START
    this.p = PLAYERS.map(() => ({ tries: 0, knocks: 0, over: false, out: false }))
    this.attempt()
  }

  /** Everyone still trying at this height runs up again. */
  attempt() {
    this.go = this.p.map(m => !m.over && !m.out)
    this.run = this.p.map(() => ({ t: -0.8, off: null, h: 0 }))
    this.done = false
  }

  drawStatic(ctx) { this.ground(ctx, 'gym') }

  xAt(t) { return X0 + ((BAR - X0 + 10) * Math.max(0, t)) / RUN }

  touchDown(id, x, y, pl) {
    const r = this.run[pl]
    if (!this.live || this.over || !this.go[pl] || r.off !== null || r.t < 0) return
    r.off = this.xAt(r.t) - MARK
    r.h = jump(r.off)
    r.at = r.t
    sfx('tap')
    buzz(6)
  }

  tick(dt) {
    if (this.done) return
    for (const pl of PLAYERS) {
      const r = this.run[pl]
      r.t += dt
      // Never took off: ran into the bar.
      if (this.go[pl] && r.off === null && this.xAt(r.t) >= BAR) {
        r.off = Infinity
        r.h = 0
        r.at = r.t
      }
    }
    if (!PLAYERS.every(pl => !this.go[pl] || (this.run[pl].off !== null && this.run[pl].t - this.run[pl].at > 0.9))) return
    this.done = true
    for (const pl of PLAYERS) {
      if (!this.go[pl]) continue
      const m = this.p[pl], ok = this.run[pl].h >= this.bar
      if (ok) m.over = true
      else {
        m.tries++
        m.knocks++
        if (m.tries >= TRIES) m.out = true
      }
      this.pop(ok ? 'Over!' : m.out ? 'Out!' : 'Knocked it', { players: [pl], size: 28, color: ok ? C.yellow : '#FFB3BB', hold: 0.4 })
      sfx(ok ? 'cheer' : 'thud')
    }
    const next = settle(this.p)
    this.after(1.3, () => {
      if (next === 'wait') return this.attempt()
      if (next === 'next') {
        this.bar = Math.round((this.bar + STEP) * 100) / 100
        for (const m of this.p) Object.assign(m, { tries: 0, over: false })
        this.pop(`Bar up: ${this.bar.toFixed(2)} m`, { players: PLAYERS, size: 26, color: C.white, hold: 0.4 })
        return this.attempt()
      }
      this.finish(next)
    })
  }

  draw(ctx) {
    const scale = 70
    for (const pl of PLAYERS) {
      const a = this.angle(pl), r = this.run[pl], base = 120, m = this.p[pl]
      // The bar on its posts, and the take-off mark.
      const b0 = this.sp(BAR, base, pl), b1 = this.sp(BAR, base + this.bar * scale, pl)
      seg(ctx, b0.x, b0.y, b1.x, b1.y, C.ink, 5)
      const t0 = this.sp(BAR - 14, base + this.bar * scale, pl), t1 = this.sp(BAR + 14, base + this.bar * scale, pl)
      seg(ctx, t0.x, t0.y, t1.x, t1.y, '#E0364F', 7)
      const m0 = this.sp(MARK, base - 10, pl), m1 = this.sp(MARK, base + 10, pl)
      seg(ctx, m0.x, m0.y, m1.x, m1.y, C.white, 5)
      const g0 = this.sp(X0 - 20, base - 16, pl), g1 = this.sp(BAR + 60, base - 16, pl)
      seg(ctx, g0.x, g0.y, g1.x, g1.y, 'rgba(255,255,255,0.5)', 3)
      // The jumper: running, then a hop that peaks over the bar.
      let x = this.xAt(r.t), y = base
      if (r.off !== null && r.off !== Infinity) {
        const f = Math.min(1, (r.t - r.at) / 0.9)
        x = this.xAt(r.at) + f * 90
        y = base + Math.sin(Math.PI * f) * r.h * scale
      } else if (r.off === Infinity) x = Math.min(x, BAR - 14)
      if (!this.go[pl]) x = X0
      const p = this.sp(x, y, pl)
      blob(ctx, p.x, p.y, 16, PLAYER_COLOR[pl], { angle: a, mood: m.out ? 'sad' : undefined })
      const l = this.sp(this.W / 2, 22, pl), st = m.out ? 'out' : m.over ? 'over, waiting' : `try ${m.tries + 1} of ${TRIES}`
      label(ctx, `Bar ${this.bar.toFixed(2)} m · ${st}`, l.x, l.y, 15, { angle: a })
    }
  }
}
