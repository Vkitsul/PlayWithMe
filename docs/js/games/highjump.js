// High Jump: your jumper runs up on their own; tap to take off as they cross the white mark. The nearer the mark,
// the higher the jump. Both jump at the same bar; three tries a height, and the bar goes up 5 cm once both are
// over. Knock it three times in a row and you are out: whoever lasts longer wins, fewer knocks if both go out at the
// same height.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, runner, seg } from '../draw.js'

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
    const scale = 70, base = 120, floor = -base + 22
    for (const pl of PLAYERS) this.facing(ctx, 0, 0, pl, () => {
      const r = this.run[pl], m = this.p[pl], y = -base - this.bar * scale + 18, off = r.off !== null && r.off !== Infinity
      // Seen from the side: the run-up, a soft mat behind the bar, and the take-off mark.
      box(ctx, 8, floor, this.W - 16, 24, '#D9744F', { stroke: C.ink, line: 4, r: 8 })
      box(ctx, MARK - 22, floor + 3, 44, 18, '#9BE37E', { r: 4 })
      seg(ctx, MARK, floor + 3, MARK, floor + 21, C.white, 5)
      box(ctx, BAR + 8, floor - 24, this.W - BAR - 18, 28, '#5B6CE0', { stroke: C.ink, line: 4, r: 8 })
      for (const [w, col] of [[9, C.ink], [4, C.white]]) seg(ctx, BAR, floor, BAR, y - 14, col, w)
      const fell = r.off === Infinity || (off && r.t - r.at > 0.45 && r.h < this.bar)
      ctx.save()
      ctx.translate(BAR, y)
      if (fell) (ctx.translate(16, 24), ctx.rotate(0.6))
      for (const [w, col] of [[12, C.ink], [6, '#FF5A6B']]) seg(ctx, -22, 0, 22, 0, col, w)
      seg(ctx, -6, 0, 6, 0, C.white, 6)
      ctx.restore()
      label(ctx, `${this.bar.toFixed(2)} m`, BAR - 54, y, 15)
      let x = this.xAt(r.t), up = 0, f = 0
      if (off) {
        f = Math.min(1, (r.t - r.at) / 0.9)
        x = this.xAt(r.at) + f * 90
        up = Math.sin(Math.PI * f) * r.h * scale
      } else if (r.off === Infinity) x = Math.min(x, BAR - 14)
      if (!this.go[pl]) x = X0
      // Over the bar on their back, the way high jumpers go.
      runner(ctx, x, -base - up, 20, PLAYER_COLOR[pl], { angle: off ? Math.sin(Math.PI * f) * 1.5 : 0.08, stride: off ? Math.PI / 2 : x / 9, mood: m.out || fell ? 'sad' : 'happy' })
      const st = m.out ? 'out' : m.over ? 'over, waiting' : `try ${m.tries + 1} of ${TRIES}`
      label(ctx, `Bar ${this.bar.toFixed(2)} m · ${st}`, this.W / 2, -34, 15)
    })
  }
}
