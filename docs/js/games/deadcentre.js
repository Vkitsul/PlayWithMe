// Dead Centre: a line, a ring or a crooked box. Tap where you think its middle is. One tap each, then the true middle
// shows, and whoever was nearer scores. Both see the same shape. First to five.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, disc, label, seg } from '../draw.js'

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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl), { pts, kind } = this.q
      if (this.live || this.over) {
        const path = pts.map(q => this.sp(q.x, q.y, pl))
        ctx.beginPath()
        for (const p of path) ctx.lineTo(p.x, p.y)
        if (kind !== 'line') {
          ctx.closePath()
          ctx.fillStyle = kind === 'ring' ? 'rgba(62,139,255,0.2)' : 'rgba(55,178,108,0.22)'
          ctx.fill()
        }
        ctx.lineCap = ctx.lineJoin = 'round'
        for (const [col, w] of [[C.ink, 15], [kind === 'line' ? '#E9A23B' : kind === 'ring' ? '#4FA0FF' : '#4CC17E', 9], ['rgba(255,255,255,0.45)', 2.5]]) {
          ctx.lineWidth = w
          ctx.strokeStyle = col
          ctx.stroke()
        }
        // Studs on the corners and the two ends; a ring has none to help.
        if (kind !== 'ring') for (const p of path) disc(ctx, p.x, p.y, 9, C.cream, 3, false)
      }
      if (me.tap) {
        const p = this.sp(me.tap.x, me.tap.y, pl), c = this.sp(this.q.x, this.q.y, pl)
        if (this.shown) {
          ctx.setLineDash([5, 6])
          seg(ctx, p.x, p.y, c.x, c.y, C.white, 3)
          ctx.setLineDash([])
        }
        this.facing(ctx, me.tap.x, me.tap.y, pl, () => {
          seg(ctx, 0, 0, 12, -24, C.ink, 6)
          seg(ctx, 0, 0, 12, -24, '#DCE3EA', 2.5)
          blob(ctx, 14, -30, 12, PLAYER_COLOR[pl], { mood: this.shown && this.off(me) > this.off(this.p[1 - pl]) ? 'sad' : 'happy' })
        })
      }
      if (this.shown) {
        const c = this.sp(this.q.x, this.q.y, pl)
        for (const [r, col] of [[13, C.white], [8.5, C.red], [4, C.white]]) disc(ctx, c.x, c.y, r, col, r > 12 ? 3 : 0, false)
      } else if (this.live) this.facing(ctx, this.W / 2, 48, pl, () => {
        box(ctx, -62, -5, 124, 10, C.ink, { r: 5 })
        box(ctx, -59, -2, Math.max(4, 118 * Math.max(0, 1 - (this.time - this.t0) / TIME)), 4, C.yellow, { r: 2 })
      })
      const t = this.sp(this.W / 2, 24, pl), off = this.off(me)
      label(ctx, this.shown ? (off < Infinity ? `${off.toFixed(0)} off · them ${this.off(this.p[1 - pl]) < Infinity ? this.off(this.p[1 - pl]).toFixed(0) : 'no tap'}` : 'Too late!') : `You ${this.score[pl]} · them ${this.score[1 - pl]}${me.tap ? ' · wait…' : ''}`, t.x, t.y, 17, { angle: a })
    }
  }
}
