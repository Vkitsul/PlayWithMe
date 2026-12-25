// High Jump: your jumper runs up on their own; tap to take off as they cross the white mark. The nearer the mark,
// the higher the jump. Both jump at the same bar; three tries a height, and the bar goes up 5 cm once both are
// over. Knock it three times in a row and you are out: whoever lasts longer wins, fewer knocks if both go out at the
// same height.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, runner, seg } from '../draw.js'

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

  drawStatic(ctx) {
    this.ground(ctx, 'gym')
    this.hall(ctx, 90)
  }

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
      // Seen a little from above: a lined run-up, the take-off board, a deep mat, and a bar between two posts.
      const fell = r.off === Infinity || (off && r.t - r.at > 0.45 && r.h < this.bar), drop = fell ? r.t - r.at - (off ? 0.45 : 0) : 0, soft = off && r.t - r.at > 0.88 ? Math.exp(-(r.t - r.at - 0.88) * 5) * Math.abs(Math.cos((r.t - r.at - 0.88) * 14)) * 9 : 0
      box(ctx, -this.field.x - 6, floor - 6, this.w + 12, 50, 'rgba(36,20,10,0.25)', { r: 0 })
      box(ctx, -this.field.x - 6, floor - 12, this.w + 12, 50, '#D9744F', { stroke: C.ink, line: 4, r: 0 })
      for (const y of [4, 21]) seg(ctx, -this.field.x, floor + y, BAR - 14, floor + y, 'rgba(255,255,255,0.55)', 2.5)
      box(ctx, MARK - 24, floor - 9, 48, 44, 'rgba(155,227,126,0.75)', { r: 5 })
      box(ctx, MARK - 4, floor - 9, 8, 44, C.white, { stroke: C.ink, line: 2, r: 2 })
      const post = dx => { for (const [w, col] of [[10, C.ink], [5, '#E8ECF7']]) seg(ctx, BAR + dx, floor + dx * 0.8 + 6, BAR + dx, y - 20 + dx * 0.8, col, w); box(ctx, BAR + dx - 9, floor + dx * 0.8 + 3, 18, 7, '#8A93A8', { stroke: C.ink, line: 2.5, r: 3 }) }
      post(-12)
      box(ctx, BAR + 6, floor - 26 + soft, this.W - BAR - 14, 48 - soft, '#4553C4', { stroke: C.ink, line: 4, r: 10 })
      box(ctx, BAR + 6, floor - 34 + soft, this.W - BAR - 14, 24, '#7484F2', { stroke: C.ink, line: 4, r: 10 })
      // Knocked, the bar comes down turning and bounces once.
      const k = Math.min(1, drop / 0.4), high = this.bar * scale, down = high * k * k - (k === 1 ? Math.max(0, Math.sin((drop - 0.4) * 9)) * Math.exp(-(drop - 0.4) * 6) * 22 : 0)
      ctx.save()
      ctx.translate(BAR + k * 10, y + down)
      ctx.rotate(Math.atan2(20, 26) + k * 1.1)
      for (const [w, col, l] of [[12, C.ink, 19], [6.5, C.white, 19]]) seg(ctx, -l, 0, l, 0, col, w)
      for (const x of [-16, 0, 16]) seg(ctx, x - 3, 0, x + 3, 0, '#FF5A6B', 6.5)
      ctx.restore()
      post(12)
      label(ctx, `${this.bar.toFixed(2)} m`, BAR - 52, y - 4, 17, { fill: C.yellow })
      let x = this.xAt(r.t), up = 0, f = 0
      if (off) {
        f = Math.min(1, (r.t - r.at) / 0.9)
        x = this.xAt(r.at) + f * 90
        up = Math.sin(Math.PI * f) * r.h * scale
      } else if (r.off === Infinity) x = Math.min(x, BAR - 14)
      if (!this.go[pl]) x = X0
      // Over the bar on their back, the way high jumpers go.
      if (off && f < 1) for (let n = 1; n < 5; n++) { const g = Math.max(0, f - n * 0.05); disc(ctx, this.xAt(r.at) + g * 90, -base - Math.sin(Math.PI * g) * r.h * scale, 12 - n * 2, `rgba(255,255,255,${0.4 - n * 0.08})`, 0, false) }
      runner(ctx, x, -base - up + soft, 23, PLAYER_COLOR[pl], { angle: off ? Math.sin(Math.PI * f) * 1.5 : 0.08, stride: off ? Math.PI / 2 : x / 9, mood: m.out || fell ? 'sad' : off && f < 1 ? 'wow' : 'happy' })
      const st = m.out ? 'out' : m.over ? 'over, waiting' : `try ${m.tries + 1} of ${TRIES}`
      label(ctx, `Bar ${this.bar.toFixed(2)} m · ${st}`, this.W / 2, -34, 15)
    })
  }
}
