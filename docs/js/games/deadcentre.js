// Dead Centre: a line, a ring or a crooked box. Tap where you think its middle is. One tap each, then the true middle
// shows, and whoever was nearer scores. Both see the same shape. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const GOAL = 5, TIME = 6

/** A shape round the point x, y: its corners, joined in a ring, or two ends. */
export function shape(W, H, random = Math.random) {
  const kind = ['line', 'ring', 'box'][Math.floor(random() * 3)], turn = random() * Math.PI, big = 60 + random() * 60, flat = 0.35 + random() * 0.5
  const x = big + 18 + random() * (W - 2 * big - 36), y = big + 66 + random() * (H - 2 * big - 88)
  const at = (u, v) => ({ x: x + u * Math.cos(turn) - v * Math.sin(turn), y: y + u * Math.sin(turn) + v * Math.cos(turn) })
  const pts = kind === 'line' ? [at(-big, 0), at(big, 0)] : kind === 'box' ? [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => at(a * big * 0.85, b * big * flat * 0.6)) : Array.from({ length: 32 }, (_, i) => at(Math.cos((i * Math.PI) / 16) * big, Math.sin((i * Math.PI) / 16) * big * flat))
  return { kind, x, y, pts }
}

export class DeadCentre extends Scene {
  get hint() { return 'One tap: where is the exact middle? · the nearer one scores · first to five' }

  build() {
    this.score = [0, 0]
    this.next()
  }

  begin() { this.t0 = this.time }

  next() {
    this.q = shape(this.W, this.H)
    this.t0 = this.time
    this.shown = false
    this.p = PLAYERS.map(() => ({ tap: null }))
  }

  drawStatic(ctx) { this.ground(ctx, 'dojo') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || this.shown || me.tap) return
    me.tap = this.lp(x, y, pl)
    sfx('tap')
    buzz(6)
  }

  off(me) { return me.tap ? Math.hypot(me.tap.x - this.q.x, me.tap.y - this.q.y) : Infinity }

  tick() {
    if (this.shown || (this.time - this.t0 < TIME && this.p.some(me => !me.tap))) return
    this.shown = true
    const [a, b] = this.p.map(me => this.off(me)), won = a === b ? null : a < b ? 0 : 1
    sfx(won === null ? 'thud' : 'cheer')
    if (won !== null) {
      this.score[won]++
      this.pop('Nearer!', { players: [won], size: 32, color: PLAYER_COLOR[won], hold: 0.3 })
      if (this.score[won] >= GOAL) return this.after(1.4, () => this.finish(won))
    }
    this.after(2, () => this.next())
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), { pts, kind } = this.q
      if (this.live || this.over) for (const [col, w] of [[C.ink, 12], [C.yellow, 6]]) pts.forEach((q, i) => {
        if (kind === 'line' && i) return
        const n = pts[(i + 1) % pts.length], p = this.sp(q.x, q.y, pl), o = this.sp(n.x, n.y, pl)
        seg(ctx, p.x, p.y, o.x, o.y, col, w)
      })
      if (me.tap) { const p = this.sp(me.tap.x, me.tap.y, pl); disc(ctx, p.x, p.y, 8, PLAYER_COLOR[pl], 3, false) }
      if (this.shown) { const p = this.sp(this.q.x, this.q.y, pl); disc(ctx, p.x, p.y, 5, C.white, 3, false) }
      const t = this.sp(this.W / 2, 24, pl), off = this.off(me)
      label(ctx, this.shown ? (off < Infinity ? `${off.toFixed(0)} off · them ${this.off(this.p[1 - pl]) < Infinity ? this.off(this.p[1 - pl]).toFixed(0) : 'no tap'}` : 'Too late!') : `You ${this.score[pl]} · them ${this.score[1 - pl]}${me.tap ? ' · wait…' : ''}`, t.x, t.y, 17, { angle: a })
    }
  }
}
